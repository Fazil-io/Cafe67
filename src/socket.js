import { io } from 'socket.io-client';

const serverUrl = (import.meta.env.VITE_API_URL || (typeof window !== 'undefined' ? window.location.origin : '')).replace(/\/+$/, '');
const enableSocket = import.meta.env.VITE_ENABLE_SOCKET === 'true';

// Local Hono + SQLite REST backend uses REST polling instead of Socket.IO; avoid spurious /socket.io 404 requests.
const noopSocket = {
  connected: false,
  on() {},
  off() {},
  once() {},
  emit() {},
  connect() {},
  disconnect() {},
};

export const socket = enableSocket
  ? io(serverUrl, {
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      transports: ['websocket', 'polling'],
    })
  : noopSocket;

export function getSocket() {
  return socket;
}
