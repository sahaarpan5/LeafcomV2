export const parseChatDate = value => {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? new Date() : value;
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    const ms = value < 1e12 ? value * 1000 : value;
    const parsed = new Date(ms);
    return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  }

  const raw = String(value || '').trim();
  if (!raw) {
    return new Date();
  }

  if (/^\d+$/.test(raw)) {
    const num = Number(raw);
    const ms = num < 1e12 ? num * 1000 : num;
    const parsed = new Date(ms);
    return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  }

  // Convert "YYYY-MM-DD HH:mm:ss" into ISO-like string for iOS JSC/Hermes.
  const isoCandidate = /^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}/.test(raw)
    ? raw.replace(/\s+/, 'T')
    : raw;

  const direct = new Date(isoCandidate);
  if (!Number.isNaN(direct.getTime())) {
    return direct;
  }

  // Fallback for "DD-MM-YYYY ..." or "DD/MM/YYYY ...".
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
    const parsed = new Date(
      Number(yearStr),
      Number(monthStr) - 1,
      Number(dayStr),
      hour,
      Number(minStr || 0),
      Number(secStr || 0),
    );
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }

  return new Date();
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
