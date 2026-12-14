import { io } from 'socket.io-client';

let socketInstance = null;

export function getSocket() {
  if (!socketInstance) {
    socketInstance = io(typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000', {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 20,
      reconnectionDelay: 1000,
      auth: (cb) => {
        const token = typeof window !== 'undefined' ? localStorage.getItem('pulseflow_token') : null;
        cb({ token });
      },
    });
  }
  return socketInstance;
}
