import React, { useState, useEffect, useRef } from 'react';
import { useQuery } from 'react-query';
import axios from 'axios';
import { useSocket } from '../contexts/SocketContext';
import { useAuth } from '../contexts/AuthContext';
import { formatDistanceToNow } from 'date-fns';
import { Send, Users } from 'lucide-react';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const Chat = () => {
  const [message, setMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const { user } = useAuth();
  const { 
    messages, 
    onlineUsers, 
    typingUsers, 
    sendMessage, 
    startTyping, 
    stopTyping,
    setMessages 
  } = useSocket();

  // Fetch initial messages
  const { data: messagesData } = useQuery(
    'messages',
    async () => {
      const response = await axios.get(`${API_URL}/api/messages?limit=50`);
      return response.data;
    },
    {
      onSuccess: (data) => {
        setMessages(data.messages || []);
      },
    }
  );

  // Auto scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (message.trim()) {
      sendMessage(message);
      setMessage('');
      handleStopTyping();
    }
  };

  const handleTyping = (e) => {
    setMessage(e.target.value);
    
    if (!isTyping) {
      setIsTyping(true);
      startTyping();
    }

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set new timeout to stop typing
    typingTimeoutRef.current = setTimeout(() => {
      handleStopTyping();
    }, 1000);
  };

  const handleStopTyping = () => {
    if (isTyping) {
      setIsTyping(false);
      stopTyping();
    }
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-4">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[calc(100vh-8rem)]">
        {/* Online Users Sidebar */}
        <div className="lg:col-span-1">
          <div className="card h-full">
            <div className="flex items-center space-x-2 mb-4 pb-4 border-b">
              <Users size={20} className="text-primary-600" />
              <h3 className="font-semibold text-gray-900">
                Online Users ({onlineUsers.length})
              </h3>
            </div>
            
            <div className="space-y-2 overflow-y-auto">
              {onlineUsers.map((onlineUser) => (
                <div key={onlineUser.userId} className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-50">
                  <div className="relative">
                    <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                      <span className="text-primary-600 text-sm font-medium">
                        {onlineUser.username.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
                  </div>
                  <span className="text-sm font-medium text-gray-900">
                    {onlineUser.username}
                  </span>
                </div>
              ))}
              
              {onlineUsers.length === 0 && (
                <p className="text-sm text-gray-500 text-center py-4">
                  No users online
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Chat Area */}
        <div className="lg:col-span-3">
          <div className="card h-full flex flex-col">
            {/* Chat Header */}
            <div className="flex items-center justify-between pb-4 border-b mb-4">
              <h2 className="text-xl font-semibold text-gray-900">General Chat</h2>
              <span className="text-sm text-gray-500">
                {messages.length} messages
              </span>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto space-y-4 mb-4">
              {messages.length === 0 ? (
                <div className="text-center py-12">
                  <div className="text-gray-400 mb-2">💬</div>
                  <p className="text-gray-500">No messages yet. Start the conversation!</p>
                </div>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${
                      msg.sender.id === user?.id ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    <div
                      className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                        msg.sender.id === user?.id
                          ? 'bg-primary-600 text-white'
                          : 'bg-gray-200 text-gray-900'
                      }`}
                    >
                      {msg.sender.id !== user?.id && (
                        <p className="text-xs font-medium mb-1 opacity-75">
                          {msg.sender.username}
                        </p>
                      )}
                      <p className="text-sm">{msg.content}</p>
                      <p
                        className={`text-xs mt-1 ${
                          msg.sender.id === user?.id
                            ? 'text-primary-200'
                            : 'text-gray-500'
                        }`}
                      >
                        {formatDistanceToNow(new Date(msg.createdAt), {
                          addSuffix: true,
                        })}
                      </p>
                    </div>
                  </div>
                ))
              )}

              {/* Typing Indicators */}
              {typingUsers.length > 0 && (
                <div className="flex justify-start">
                  <div className="bg-gray-200 text-gray-900 px-4 py-2 rounded-lg">
                    <p className="text-sm">
                      {typingUsers.map(u => u.username).join(', ')} 
                      {typingUsers.length === 1 ? ' is' : ' are'} typing...
                    </p>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <form onSubmit={handleSendMessage} className="flex space-x-2">
              <input
                type="text"
                value={message}
                onChange={handleTyping}
                onBlur={handleStopTyping}
                placeholder="Type a message..."
                className="flex-1 input"
                maxLength={500}
              />
              <button
                type="submit"
                disabled={!message.trim()}
                className="btn btn-primary flex items-center space-x-2"
              >
                <Send size={16} />
                <span className="hidden sm:inline">Send</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Chat;