import { io as ioClient } from 'socket.io-client';

let socket = null;

export const connectSocket = (user) => {
  if (!user) return null;
  if (socket) return socket;

  // Connect to backend Socket.IO
  socket = ioClient('http://localhost:4000', {
    transports: ['websocket'],
    reconnectionAttempts: 5,
    auth: {},
  });

  socket.on('connect', () => {
    // Join room by role so server can emit to role rooms
    try {
      if (user && user.userType) {
        socket.emit('join', user.userType);
      }
    } catch (e) {
      console.error('Socket join error', e);
    }
  });

  socket.on('disconnect', () => {
    // Keep socket reference for reconnection logic handled by socket.io-client
  });

  return socket;
};

export const getSocket = () => socket;

export default { connectSocket, getSocket };
