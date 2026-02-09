import {io} from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SERVER_URL = __DEV__
  ? 'http://localhost:3000'
  : 'https://tracker-api.forrof.io';

let socket = null;

export function getSocket() {
  if (!socket) {
    socket = io(SERVER_URL, {
      autoConnect: false,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      transports: ['websocket'],
    });
  }
  return socket;
}

export async function connectSocket() {
  const s = getSocket();
  const token = await AsyncStorage.getItem('session_token');
  if (token) {
    s.io.opts.extraHeaders = {
      Cookie: `better-auth.session_token=${token}`,
    };
  }
  if (!s.connected) {
    s.connect();
  }
}

export function disconnectSocket() {
  if (socket?.connected) {
    socket.disconnect();
  }
}
