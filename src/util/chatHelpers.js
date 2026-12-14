const SERVER_TIMEZONE = 'America/New_York';

const hasExplicitTimezone = raw =>
  /(?:Z|[+-]\d{2}:?\d{2}|GMT|UTC)$/i.test(raw.trim());

const getNthWeekdayOfMonth = (year, monthIndex, weekday, nth) => {
  const firstDayWeekday = new Date(Date.UTC(year, monthIndex, 1)).getUTCDay();
  const offset = (weekday - firstDayWeekday + 7) % 7;
  return 1 + offset + (nth - 1) * 7;
};

const getUsEasternOffsetMinutesFallback = (year, month, day, hour) => {
  const dstStartDay = getNthWeekdayOfMonth(year, 2, 0, 2); // 2nd Sunday in March
  const dstEndDay = getNthWeekdayOfMonth(year, 10, 0, 1); // 1st Sunday in November

  const currentVal = month * 10000 + day * 100 + hour;
  const startVal = 3 * 10000 + dstStartDay * 100 + 2;
  const endVal = 11 * 10000 + dstEndDay * 100 + 2;

  const isDst = currentVal >= startVal && currentVal < endVal;
  return isDst ? -240 : -300;
};

const getTimeZoneParts = (utcMs, timeZone) => {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(new Date(utcMs));
  const map = {};
  parts.forEach(part => {
    if (part.type !== 'literal') {
      map[part.type] = Number(part.value);
    }
  });

  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour: map.hour === 24 ? 0 : map.hour,
    minute: map.minute,
    second: map.second,
  };
};

const easternWallClockToDate = (year, month, day, hour, minute, second) => {
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, second);

  try {
    const first = getTimeZoneParts(utcGuess, SERVER_TIMEZONE);
    const firstAsUtc = Date.UTC(
      first.year,
      first.month - 1,
      first.day,
      first.hour,
      first.minute,
      first.second,
    );
    const offset1 = utcGuess - firstAsUtc;
    const candidate = utcGuess + offset1;

    const secondPass = getTimeZoneParts(candidate, SERVER_TIMEZONE);
    const secondAsUtc = Date.UTC(
      secondPass.year,
      secondPass.month - 1,
      secondPass.day,
      secondPass.hour,
      secondPass.minute,
      secondPass.second,
    );
    const offset2 = candidate - secondAsUtc;
    return new Date(utcGuess + offset2);
  } catch (_err) {
    const offsetMinutes = getUsEasternOffsetMinutesFallback(
      year,
      month,
      day,
      hour,
    );
    return new Date(utcGuess - offsetMinutes * 60 * 1000);
  }
};

const parseNaiveWallClock = raw => {
  // Match "YYYY-MM-DD[T ]HH:mm(:ss(.sss)?)?( AM|PM)?"
  const ymdMatch = raw.match(
    /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?\s*(AM|PM)?)?$/i,
  );
  if (ymdMatch) {
    const [, yStr, mStr, dStr, hStr, minStr, secStr, meridiem] = ymdMatch;
    let hour = Number(hStr || 0);
    if (meridiem) {
      const upper = meridiem.toUpperCase();
      if (upper === 'PM' && hour < 12) hour += 12;
      if (upper === 'AM' && hour === 12) hour = 0;
    }
    const parsed = easternWallClockToDate(
      Number(yStr),
      Number(mStr),
      Number(dStr),
      hour,
      Number(minStr || 0),
      Number(secStr || 0),
    );
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }

  // Match "DD-MM-YYYY ..." or "DD/MM/YYYY ..."
  const dmyMatch = raw.match(
    /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?)?/i,
  );
  if (dmyMatch) {
    const [, dayStr, monthStr, yearStr, hourStr, minStr, secStr, meridiem] =
      dmyMatch;
    let hour = Number(hourStr || 0);
    if (meridiem) {
      const upper = meridiem.toUpperCase();
      if (upper === 'PM' && hour < 12) hour += 12;
      if (upper === 'AM' && hour === 12) hour = 0;
    }
    const parsed = easternWallClockToDate(
      Number(yearStr),
      Number(monthStr),
      Number(dayStr),
      hour,
      Number(minStr || 0),
      Number(secStr || 0),
    );
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }

  return null;
};

/**
 * Parse a backend/Firebase timestamp string into a Date, returning null if empty/invalid.
 * Naive timestamps without a timezone offset are interpreted in America/New_York (server time).
 */
export const parseServerDateTime = (
  value,
  fallbackDate = '',
  fallbackTime = '',
) => {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    const ms = value < 1e12 ? value * 1000 : value;
    const parsed = new Date(ms);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const primary = String(value || '').trim();
  const combinedFallback = `${String(fallbackDate || '').trim()} ${String(
    fallbackTime || '',
  ).trim()}`.trim();
  const raw = primary || combinedFallback;

  if (!raw) {
    return null;
  }

  if (/^\d+$/.test(raw)) {
    const num = Number(raw);
    const ms = num < 1e12 ? num * 1000 : num;
    const parsed = new Date(ms);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  if (hasExplicitTimezone(raw)) {
    const direct = new Date(raw);
    return Number.isNaN(direct.getTime()) ? null : direct;
  }

  const naiveParsed = parseNaiveWallClock(raw);
  if (naiveParsed) {
    return naiveParsed;
  }

  const isoCandidate = /^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}/.test(raw)
    ? raw.replace(/\s+/, 'T')
    : raw;
  const fallback = new Date(isoCandidate);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
};

export const parseChatDate = value => {
  return parseServerDateTime(value) || new Date();
};

export const buildOptimisticMessage = ({
  message,
  type = 'inapp',
  senderId,
  receiverId,
  emailTo = '',
  emailSubject = '',
  emailBody = '',
  preExistingKeys = null,
}) => {
  const now = new Date();
  const normalizedType = String(type || 'inapp')
    .trim()
    .toLowerCase();

  return {
    id: `local-${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
    _optimistic: true,
    _createdAtMs: now.getTime(),
    _preExistingKeys: preExistingKeys || new Set(),
    senderId: 'me',
    receiverId: String(receiverId || ''),
    firebaseSenderId: String(senderId || ''),
    firebaseReceiverId: String(receiverId || ''),
    message: String(message || ''),
    type: normalizedType,
    dateTime: now,
    firebaseDateTime: '',
    date: '',
    time: '',
    isRead: false,
    senderName: '',
    senderImage: '',
    receiverName: '',
    receiverImage: '',
    senderType: '',
    receiverType: '',
    emailFrom: '',
    emailTo: String(emailTo || ''),
    emailSubject: String(emailSubject || ''),
    emailBody: String(emailBody || ''),
    reactions: {},
    translatedText: null,
    translatedLang: null,
    firebaseKey: null,
    originalData: null,
  };
};

export const doesMessageMatchPayload = (msg, candidate, myUserId) => {
  if (!msg || !candidate) return false;

  const msgIsMe =
    msg.senderId === 'me' ||
    String(msg.firebaseSenderId || '') === String(myUserId || '');
  if (!msgIsMe) return false;

  const msgType = String(msg.type || 'inapp')
    .trim()
    .toLowerCase();
  const candType = String(candidate.type || 'inapp')
    .trim()
    .toLowerCase();
  if (msgType !== candType) return false;

  const msgText = String(msg.message || '').trim();
  const candText = String(candidate.message || '').trim();
  if (msgText === candText) return true;

  if (candType === 'email') {
    const msgSubj = String(msg.emailSubject || '').trim();
    const candSubj = String(candidate.emailSubject || '').trim();
    const msgBody = String(msg.emailBody || '').trim();
    const candBody = String(candidate.emailBody || '').trim();
    return msgSubj === candSubj && msgBody === candBody;
  }

  return false;
};

export const mergeFirebaseWithOptimistic = (
  firebaseMessages,
  optimisticMessages,
  myUserId,
) => {
  if (!optimisticMessages || optimisticMessages.length === 0) {
    return {
      mergedMessages: firebaseMessages,
      remainingOptimistic: [],
    };
  }

  const usedFirebaseIndices = new Set();
  const remainingOptimistic = [];

  for (const opt of optimisticMessages) {
    const preKeys = opt._preExistingKeys;
    let matchedIndex = -1;

    for (let i = 0; i < firebaseMessages.length; i++) {
      if (usedFirebaseIndices.has(i)) continue;
      const fb = firebaseMessages[i];

      if (preKeys && preKeys.has(fb.id)) {
        continue;
      }

      if (!doesMessageMatchPayload(fb, opt, myUserId)) {
        continue;
      }

      if (preKeys) {
        matchedIndex = i;
        break;
      }

      const timeDiff = Math.abs(
        (fb.dateTime instanceof Date ? fb.dateTime.getTime() : 0) -
          (opt._createdAtMs || 0),
      );
      if (timeDiff <= 5 * 60 * 1000) {
        matchedIndex = i;
        break;
      }
    }

    if (matchedIndex !== -1) {
      usedFirebaseIndices.add(matchedIndex);
    } else {
      remainingOptimistic.push(opt);
    }
  }

  if (remainingOptimistic.length === 0) {
    return {
      mergedMessages: firebaseMessages,
      remainingOptimistic,
    };
  }

  const mergedMessages = [...firebaseMessages, ...remainingOptimistic].sort(
    (a, b) => a.dateTime.getTime() - b.dateTime.getTime(),
  );

  return {
    mergedMessages,
    remainingOptimistic,
  };
};
