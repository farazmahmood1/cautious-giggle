import AsyncStorage from '@react-native-async-storage/async-storage';
import api from './api';

export async function login(email, password) {
  try {
    const response = await api.post('/auth/sign-in/email', {email, password});
    const {token, user} = response.data;

    // Store session
    if (token) {
      await AsyncStorage.setItem('session_token', token);
    }
    if (user) {
      await AsyncStorage.setItem('user', JSON.stringify(user));
    }

    // Also try to extract cookie from response headers
    const setCookie = response.headers['set-cookie'];
    if (setCookie) {
      const sessionCookie = setCookie
        .find(c => c.includes('better-auth.session_token'));
      if (sessionCookie) {
        const tokenValue = sessionCookie.split('=')[1]?.split(';')[0];
        if (tokenValue) {
          await AsyncStorage.setItem('session_token', tokenValue);
        }
      }
    }

    return {success: true, user};
  } catch (error) {
    return {
      success: false,
      error: error.response?.data?.message || 'Login failed',
    };
  }
}

export async function logout() {
  try {
    await api.post('/auth/sign-out');
  } catch {}
  await AsyncStorage.removeItem('session_token');
  await AsyncStorage.removeItem('user');
}

export async function getSession() {
  try {
    const response = await api.get('/auth/get-session');
    if (response.data?.user) {
      await AsyncStorage.setItem('user', JSON.stringify(response.data.user));
      return response.data;
    }
    return null;
  } catch {
    return null;
  }
}

export async function getStoredUser() {
  try {
    const raw = await AsyncStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
