import React, {useEffect, useState} from 'react';
import {StatusBar, ActivityIndicator, View} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {NavigationContainer} from '@react-navigation/native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';

import LoginScreen from './src/screens/LoginScreen';
import TimerScreen from './src/screens/TimerScreen';
import LeavesScreen from './src/screens/LeavesScreen';
import AnnouncementsScreen from './src/screens/AnnouncementsScreen';

import {getSession, getStoredUser} from './src/lib/auth';
import {configurePushNotifications, requestPermissions} from './src/lib/notifications';
import {useSocketNotifications} from './src/hooks/useSocketNotifications';
import {connectSocket, disconnectSocket} from './src/lib/socket';

const Tab = createBottomTabNavigator();

function MainTabs() {
  useSocketNotifications();

  return (
    <Tab.Navigator
      screenOptions={{
        headerStyle: {backgroundColor: '#fff', elevation: 1, shadowOpacity: 0.1},
        headerTitleStyle: {fontWeight: '600'},
        tabBarActiveTintColor: '#2563eb',
        tabBarInactiveTintColor: '#999',
        tabBarStyle: {borderTopWidth: 1, borderTopColor: '#eee'},
      }}>
      <Tab.Screen
        name="Timer"
        component={TimerScreen}
        options={{title: 'Timer', tabBarLabel: 'Timer'}}
      />
      <Tab.Screen
        name="Leaves"
        component={LeavesScreen}
        options={{title: 'My Leaves', tabBarLabel: 'Leaves'}}
      />
      <Tab.Screen
        name="Announcements"
        component={AnnouncementsScreen}
        options={{title: 'Announcements', tabBarLabel: 'News'}}
      />
    </Tab.Navigator>
  );
}

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    configurePushNotifications();
    requestPermissions();
    initSession();
  }, []);

  const initSession = async () => {
    // Try stored user first, then verify with server
    const stored = await getStoredUser();
    if (stored) {
      setUser(stored);
      connectSocket();
    }
    // Verify session with server
    const session = await getSession();
    if (session?.user) {
      setUser(session.user);
      connectSocket();
    } else if (!stored) {
      setUser(null);
    }
    setLoading(false);
  };

  const handleLogin = (loggedInUser) => {
    setUser(loggedInUser);
    connectSocket();
  };

  const handleLogout = async () => {
    const {logout} = await import('./src/lib/auth');
    await logout();
    disconnectSocket();
    setUser(null);
  };

  if (loading) {
    return (
      <View style={{flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff'}}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      {user ? (
        <NavigationContainer>
          <MainTabs />
        </NavigationContainer>
      ) : (
        <LoginScreen onLogin={handleLogin} />
      )}
    </SafeAreaProvider>
  );
}

export default App;
