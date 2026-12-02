import api from './api';

export const chatService = {
  getConversations: () => api.get('/chat/conversations').then((res) => res.data),
  getMessages: (conversationId) =>
    api.get(`/chat/conversations/${conversationId}/messages`).then((res) => res.data),
  sendMessage: (conversationId, text) =>
    api.post(`/chat/conversations/${conversationId}/messages`, { text }).then((res) => res.data),
};

