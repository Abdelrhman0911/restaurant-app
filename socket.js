import { io } from 'socket.io-client';

// في dev: يتصل على نفس الـ origin (127.0.0.1:3000) والـ proxy يوجهه للـ backend
// في production: يستخدم REACT_APP_SOCKET_URL
const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || window.location.origin;

let socket = null;

export const initSocket = () => {
  if (!socket) {
    socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 10,
      timeout: 10000,
    });

    socket.on('connect', () => {
      console.log('🔌 Socket connected:', socket.id);
    });

    socket.on('disconnect', (reason) => {
      console.log('❌ Socket disconnected:', reason);
    });

    socket.on('connect_error', (err) => {
      console.warn('Socket error:', err.message);
    });

    // Force logout handler
    socket.on('forceLogout', ({ userId }) => {
      const savedUser = localStorage.getItem('user');
      if (savedUser) {
        try {
          const u = JSON.parse(savedUser);
          if (u._id === userId) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/login';
          }
        } catch {}
      }
    });
  }
  return socket;
};

export const getSocket = () => socket;

export const joinRoom = (userId, role) => {
  if (socket && socket.connected) {
    socket.emit('join', { userId, role });
  } else if (socket) {
    socket.once('connect', () => socket.emit('join', { userId, role }));
  }
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
