import { io, type Socket } from 'socket.io-client';

const URL = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:5000';

let _socket: Socket | null = null;

export function getSocket(): Socket {
  if (!_socket) {
    _socket = io(URL, {
      autoConnect:         false,
      reconnection:        true,
      reconnectionDelay:   1_000,
      reconnectionAttempts: 10,
      transports: ['websocket', 'polling'],
    });
  }
  return _socket;
}

/** Call this when logging out / page unmounts to allow a clean fresh socket next time. */
export function destroySocket() {
  if (_socket) {
    _socket.disconnect();
    _socket = null;
  }
}
