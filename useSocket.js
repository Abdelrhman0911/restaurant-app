import { useEffect, useRef } from 'react';
import { getSocket } from '../services/socket';

export const useSocket = (events) => {
  const socketRef = useRef(null);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    socketRef.current = socket;
    Object.entries(events).forEach(([event, handler]) => {
      socket.on(event, handler);
    });
    return () => {
      Object.entries(events).forEach(([event, handler]) => {
        socket.off(event, handler);
      });
    };
  }); // eslint-disable-line react-hooks/exhaustive-deps

  return socketRef.current;
};

export default useSocket;
