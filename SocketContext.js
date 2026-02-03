import React, { createContext, useContext, useEffect, useState } from 'react';
import io from 'socket.io-client';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

const SocketContext = createContext();

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      const token = localStorage.getItem('token');
      
      const newSocket = io(SOCKET_URL, {
        auth: {
          token,
        },
      });

      newSocket.on('connect', () => {
        console.log('Connected to server');
        setSocket(newSocket);
      });

      newSocket.on('connect_error', (error) => {
        console.error('Connection error:', error);
        toast.error('Failed to connect to chat server');
      });

      // Handle receiving messages
      newSocket.on('receive_message', (message) => {
        setMessages(prev => [...prev, message]);
      });

      // Handle user status changes
      newSocket.on('user_online', (userData) => {
        setOnlineUsers(prev => {
          const filtered = prev.filter(u => u.userId !== userData.userId);
          return [...filtered, userData];
        });
        
        if (userData.userId !== user.id) {
          toast.success(`${userData.username} is online`);
        }
      });

      newSocket.on('user_offline', (userData) => {
        setOnlineUsers(prev => prev.filter(u => u.userId !== userData.userId));
        
        if (userData.userId !== user.id) {
          toast(`${userData.username} went offline`, { icon: '👋' });
        }
      });

      // Handle typing indicators
      newSocket.on('user_typing', (data) => {
        if (data.userId !== user.id) {
          setTypingUsers(prev => {
            const filtered = prev.filter(u => u.userId !== data.userId);
            return [...filtered, data];
          });
        }
      });

      newSocket.on('user_stop_typing', (data) => {
        setTypingUsers(prev => prev.filter(u => u.userId !== data.userId));
      });

      return () => {
        newSocket.close();
        setSocket(null);
        setOnlineUsers([]);
        setMessages([]);
        setTypingUsers([]);
      };
    }
  }, [user]);

  const sendMessage = (content, roomId = 'general') => {
    if (socket && content.trim()) {
      socket.emit('send_message', {
        content: content.trim(),
        roomId,
      });
    }
  };

  const joinRoom = (roomId) => {
    if (socket) {
      socket.emit('join_room', roomId);
    }
  };

  const startTyping = (roomId = 'general') => {
    if (socket) {
      socket.emit('typing_start', { roomId });
    }
  };

  const stopTyping = (roomId = 'general') => {
    if (socket) {
      socket.emit('typing_stop', { roomId });
    }
  };

  const value = {
    socket,
    onlineUsers,
    messages,
    typingUsers,
    sendMessage,
    joinRoom,
    startTyping,
    stopTyping,
    setMessages,
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};