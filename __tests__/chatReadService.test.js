import axios from 'axios';
import {
  buildReadUnreadPayload,
  markGroupMessagesAsRead,
  markMessagesAsRead,
  normalizeSenderId,
} from '../src/services/chatReadService';
import { getAuthToken } from '../src/services/SecureTokenStorage';

jest.mock('axios', () => ({
  post: jest.fn(),
}));

jest.mock('../src/services/SecureTokenStorage', () => ({
  getAuthToken: jest.fn(),
}));

describe('chatReadService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('normalizes numeric sender_id strings to numbers', () => {
    expect(normalizeSenderId('2467')).toBe(2467);
    expect(normalizeSenderId(2467)).toBe(2467);
    expect(normalizeSenderId('user_abc')).toBe('user_abc');
    expect(normalizeSenderId('')).toBeNull();
    expect(normalizeSenderId(null)).toBeNull();
  });

  it('builds normal chat and group chat payloads cleanly', () => {
    expect(buildReadUnreadPayload('2467')).toEqual({ sender_id: 2467 });
    expect(buildReadUnreadPayload({ senderId: 2467 })).toEqual({
      sender_id: 2467,
    });
    expect(
      buildReadUnreadPayload({ isGroupChat: true, chatGroupId: '891793' }),
    ).toEqual({
      is_group_chat: 1,
      chat_group_id: '891793',
    });
    expect(
      buildReadUnreadPayload({ isGroupChat: true, chatGroupId: 891793 }),
    ).toEqual({
      is_group_chat: 1,
      chat_group_id: '891793',
    });
    expect(
      buildReadUnreadPayload({ isGroupChat: true, chatGroupId: '' }),
    ).toBeNull();
  });

  it('posts { sender_id } for normal chat', async () => {
    getAuthToken.mockResolvedValue('test-token');
    axios.post.mockResolvedValue({ data: { success: true } });

    const res = await markMessagesAsRead('2467');

    expect(res).toEqual({ success: true });
    expect(axios.post).toHaveBeenCalledTimes(1);
    expect(axios.post).toHaveBeenCalledWith(
      'https://leafcom.us/backend/api/chat-application/readUnreadMessage',
      { sender_id: 2467 },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer test-token',
        },
      },
    );
  });

  it('posts { is_group_chat: 1, chat_group_id } for group chat', async () => {
    getAuthToken.mockResolvedValue('test-token');
    axios.post.mockResolvedValue({ data: { success: true } });

    const res = await markGroupMessagesAsRead('891793');

    expect(res).toEqual({ success: true });
    expect(axios.post).toHaveBeenCalledTimes(1);
    expect(axios.post).toHaveBeenCalledWith(
      'https://leafcom.us/backend/api/chat-application/readUnreadMessage',
      {
        is_group_chat: 1,
        chat_group_id: '891793',
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer test-token',
        },
      },
    );
  });

  it('skips API call when sender_id, chat_group_id, or token is missing', async () => {
    getAuthToken.mockResolvedValue('test-token');
    expect(await markMessagesAsRead('')).toBeNull();
    expect(await markGroupMessagesAsRead('')).toBeNull();
    expect(axios.post).not.toHaveBeenCalled();

    getAuthToken.mockResolvedValue(null);
    expect(await markMessagesAsRead(2467)).toBeNull();
    expect(await markGroupMessagesAsRead('891793')).toBeNull();
    expect(axios.post).not.toHaveBeenCalled();
  });

  it('handles API errors safely without throwing', async () => {
    getAuthToken.mockResolvedValue('test-token');
    axios.post.mockRejectedValue(new Error('Network Error'));

    const res = await markMessagesAsRead(2467);
    expect(res).toBeNull();
  });
});
