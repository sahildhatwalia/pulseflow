import { io } from 'socket.io-client';

let socketInstance = null;
let publicSocketInstance = null;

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

export function getPublicSocket() {
  if (!publicSocketInstance) {
    const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
    publicSocketInstance = io(`${baseUrl}/public`, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 20,
      reconnectionDelay: 1200,
    });
  }
  return publicSocketInstance;
}
