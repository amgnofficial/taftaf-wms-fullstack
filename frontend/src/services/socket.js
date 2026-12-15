import { io } from 'socket.io-client';

const rawSocketUrl =
  import.meta.env.VITE_SOCKET_URL ||
  (import.meta.env.VITE_API_URL
    ? import.meta.env.VITE_API_URL.replace(/\/api\/?$/, '')
    : 'http://localhost:5000');

const SOCKET_URL = rawSocketUrl.replace(/\/$/, '');

export function createSocket() {
  return io(SOCKET_URL, {
    transports: ['websocket', 'polling'],
    withCredentials: true,
  });
}
