import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = __DEV__
  ? 'http://localhost:3000/api'
  : 'https://tracker-api.forrof.io/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

// Attach auth token to requests
api.interceptors.request.use(async config => {
  const token = await AsyncStorage.getItem('session_token');
  if (token) {
    config.headers.Cookie = `better-auth.session_token=${token}`;
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  response => response,
  async error => {
    if (error.response?.status === 401) {
      await AsyncStorage.removeItem('session_token');
      await AsyncStorage.removeItem('user');
    }
    return Promise.reject(error);
  },
);

export default api;
