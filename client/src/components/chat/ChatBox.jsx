import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Send } from 'lucide-react';
import { chatService } from '../../services/chatService';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useToast } from '../../context/ToastContext';
import { Button, Loader } from '../common';
import { formatDateTime } from '../../utils/formatters';

function ChatBox({ showList = true }) {
  const { user } = useAuth();
  const socket = useSocket();
  const toast = useToast();

  const [conversations, setConversations] = useState([]);
  const [selectedConv, setSelectedConv] = useState(null);
  const [mobileShowThread, setMobileShowThread] = useState(false);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const bottomRef = useRef(null);

  useEffect(() => {
    loadConversations();
  }, []);

  async function loadConversations() {
    try {
      const res = await chatService.getConversations();
      const list = res.data.conversations || [];
      setConversations(list);
      if (list.length > 0 && !selectedConv) {
        setSelectedConv(list[0]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!selectedConv) return;

    loadMessages(selectedConv._id);

    if (socket) {
      socket.emit('join_conversation', selectedConv._id);
    }
  }, [selectedConv?._id, socket]);

  useEffect(() => {
    if (!socket) return;

    function handleNewMessage(msg) {
      if (selectedConv && msg.conversation === selectedConv._id) {
        setMessages((prev) => {
          const exists = prev.some((m) => m._id === msg._id);
          return exists ? prev : [...prev, msg];
        });
      }
      loadConversations();
    }

    socket.on('new_message', handleNewMessage);
    return () => {
      socket.off('new_message', handleNewMessage);
    };
  }, [socket, selectedConv?._id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function loadMessages(conversationId) {
    try {
      const res = await chatService.getMessages(conversationId);
      setMessages(res.data.messages || []);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleSend(e) {
    e.preventDefault();
    if (!text.trim() || !selectedConv) return;

    setSending(true);
    try {
      const res = await chatService.sendMessage(selectedConv._id, text.trim());
      const newMsg = res.data.message;
      setMessages((prev) => {
        const exists = prev.some((m) => m._id === newMsg._id);
        return exists ? prev : [...prev, newMsg];
      });
      setText('');
      loadConversations();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  }

  if (loading) return <Loader text="Loading conversations..." />;

  const showListOnMobile = showList && !mobileShowThread;
  const showThreadOnMobile = !showList || mobileShowThread;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-3 h-full">
      {showList && (
        <div
          className={`${
            showListOnMobile ? 'flex flex-col' : 'hidden md:flex md:flex-col'
          } border-b md:border-b-0 md:border-r border-slate-200 h-full min-h-0`}
        >
          <div className="px-4 py-3 border-b border-slate-100 font-semibold text-sm text-slate-800 shrink-0">
            Conversations
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {conversations.length === 0 && (
              <p className="p-4 text-sm text-slate-500">No conversations available.</p>
            )}
            {conversations.map((conv) => {
              const isSelected = selectedConv?._id === conv._id;
              const initial = conv.participant?.name?.charAt(0)?.toUpperCase() || '?';
              return (
                <button
                  key={conv._id}
                  type="button"
                  onClick={() => {
                    setSelectedConv(conv);
                    setMobileShowThread(true);
                  }}
                  className={`w-full text-left px-4 py-3.5 transition cursor-pointer flex items-center gap-3 ${
                    isSelected ? 'bg-amber-50' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-slate-900 text-amber-400 flex items-center justify-center font-semibold text-sm shrink-0">
                    {initial}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-sm text-slate-900 truncate">
                        {conv.participant?.name}
                      </span>
                      {conv.unreadCount > 0 && (
                        <span className="px-2 py-0.5 text-xs bg-amber-500 text-white rounded-full shrink-0">
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {conv.lastMessage || 'No messages yet'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div
        className={`${
          showThreadOnMobile ? 'flex' : 'hidden md:flex'
        } ${showList ? 'md:col-span-2' : 'md:col-span-3'} flex-col h-full min-h-0`}
      >
        {selectedConv ? (
          <>
            <div className="px-3.5 sm:px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                {showList && (
                  <button
                    type="button"
                    onClick={() => setMobileShowThread(false)}
                    className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-200 md:hidden cursor-pointer"
                    title="Back to chats"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                )}
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-slate-900 truncate">
                    {selectedConv.participant?.name}
                  </h3>
                  <p className="text-xs text-slate-500 truncate">{selectedConv.participant?.email}</p>
                </div>
              </div>
              <span className="text-[11px] text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full shrink-0">
                Private Chat
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-3 bg-slate-50/50 min-h-0">
              {messages.length === 0 && (
                <p className="text-center text-sm text-slate-400 mt-10">
                  No messages yet. Say hello!
                </p>
              )}

              {messages.map((msg) => {
                const isMine = msg.sender?._id === user?.id || msg.sender?._id === user?._id;
                return (
                  <div key={msg._id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[82%] sm:max-w-[75%] rounded-2xl px-3.5 py-2 text-sm ${
                        isMine
                          ? 'bg-slate-900 text-white rounded-br-xs'
                          : 'bg-white border border-slate-200 text-slate-800 rounded-bl-xs'
                      }`}
                    >
                      <p>{msg.text}</p>
                      <p
                        className={`text-[10px] mt-1 ${
                          isMine ? 'text-slate-300' : 'text-slate-400'
                        }`}
                      >
                        {formatDateTime(msg.createdAt)}
                      </p>
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            <form
              onSubmit={handleSend}
              className="p-2.5 sm:p-3 border-t border-slate-200 bg-white flex gap-2 shrink-0"
            >
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Type a private message..."
                className="flex-1 px-3.5 py-2 text-sm border border-slate-300 rounded-full outline-none focus:border-slate-900"
              />
              <Button type="submit" loading={sending} className="rounded-full px-4">
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Send</span>
              </Button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-sm text-slate-500">
            Select a conversation to start messaging.
          </div>
        )}
      </div>
    </div>
  );
}

export default ChatBox;
