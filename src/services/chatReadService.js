import axios from 'axios';
import { getAuthToken } from './SecureTokenStorage';

const READ_UNREAD_MESSAGE_URL =
  'https://leafcom.us/backend/api/chat-application/readUnreadMessage';

export const normalizeSenderId = senderId => {
  if (senderId === undefined || senderId === null) {
    return null;
  }

  const trimmed = String(senderId).trim();
  if (!trimmed) {
    return null;
  }

  if (/^\d+$/.test(trimmed)) {
    return Number(trimmed);
  }

  return trimmed;
};

export const buildReadUnreadPayload = input => {
  if (input && typeof input === 'object' && input.isGroupChat) {
    const groupId =
      input.chatGroupId === undefined || input.chatGroupId === null
        ? ''
        : String(input.chatGroupId).trim();
    if (!groupId) {
      return null;
    }
    return {
      is_group_chat: 1,
      chat_group_id: groupId,
    };
  }

  const rawSenderId =
    input && typeof input === 'object' ? input.senderId : input;
  const normalizedSenderId = normalizeSenderId(rawSenderId);
  if (normalizedSenderId === null) {
    return null;
  }

  return {
    sender_id: normalizedSenderId,
  };
};

/**
 * Mark unread messages as read on the backend.
 * - Normal chat: { sender_id }
 * - Group chat: { is_group_chat: 1, chat_group_id }
 */
export const markMessagesAsRead = async input => {
  const payload = buildReadUnreadPayload(input);
  if (!payload) {
    return null;
  }

  try {
    const token = await getAuthToken();
    if (!token) {
      return null;
    }

    console.log('readUnreadMessage REQUEST:', {
      url: READ_UNREAD_MESSAGE_URL,
      payload,
    });

    const response = await axios.post(READ_UNREAD_MESSAGE_URL, payload, {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    console.log('readUnreadMessage RESPONSE:', response?.data);

    return response?.data || null;
  } catch (error) {
    console.log(
      'readUnreadMessage API error:',
      error?.response?.data || error?.message || error,
    );
    return null;
  }
};

export const markGroupMessagesAsRead = chatGroupId =>
  markMessagesAsRead({
    isGroupChat: true,
    chatGroupId,
  });
