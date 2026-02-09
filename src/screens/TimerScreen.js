import React, {useEffect, useState, useCallback} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import api from '../lib/api';
import {getSocket, connectSocket} from '../lib/socket';

export default function TimerScreen() {
  const [timer, setTimer] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const loadTimer = useCallback(async () => {
    try {
      const {data} = await api.get('/timer/active');
      if (data.success && data.data?.timer) {
        setTimer(data.data.timer);
        const secs = data.data.elapsed?.elapsedSeconds || 0;
        const projHours = (data.data.timesheet?.totalHours || 0) * 3600;
        setElapsed(secs + projHours);
      } else {
        setTimer(null);
        setElapsed(0);
      }
    } catch {
      setTimer(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadTimer();
    connectSocket();
    const socket = getSocket();
    const sync = () => loadTimer();
    socket.on('timer:checkin', sync);
    socket.on('timer:checkout', sync);
    socket.on('timer:pause', sync);
    socket.on('timer:resume', sync);
    return () => {
      socket.off('timer:checkin', sync);
      socket.off('timer:checkout', sync);
      socket.off('timer:pause', sync);
      socket.off('timer:resume', sync);
    };
  }, [loadTimer]);

  // Increment elapsed every second when running
  useEffect(() => {
    if (!timer || timer.status !== 'checked_in') return;
    const interval = setInterval(() => setElapsed(e => e + 1), 1000);
    return () => clearInterval(interval);
  }, [timer]);

  const formatTime = secs => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = Math.floor(secs % 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleCheckIn = async () => {
    setActionLoading(true);
    try {
      const {data} = await api.post('/timer/checkin');
      if (data.success) {
        await loadTimer();
      } else {
        Alert.alert('Error', data.message || 'Failed to check in');
      }
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to check in');
    }
    setActionLoading(false);
  };

  const handlePause = async () => {
    setActionLoading(true);
    try {
      await api.post('/timer/pause');
      await loadTimer();
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed');
    }
    setActionLoading(false);
  };

  const handleResume = async () => {
    setActionLoading(true);
    try {
      await api.post('/timer/resume');
      await loadTimer();
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed');
    }
    setActionLoading(false);
  };

  const handleCheckOut = () => {
    Alert.alert('Check Out', 'End your current session?', [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Check Out',
        style: 'destructive',
        onPress: async () => {
          setActionLoading(true);
          try {
            await api.post('/timer/checkout');
            await loadTimer();
          } catch (err) {
            Alert.alert('Error', err.response?.data?.message || 'Failed');
          }
          setActionLoading(false);
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  const isRunning = timer?.status === 'checked_in';
  const isPaused = timer?.status === 'paused';
  const hasTimer = !!timer;

  return (
    <View style={styles.container}>
      <Text style={styles.elapsed}>{formatTime(elapsed)}</Text>
      <Text style={styles.label}>HH : MM : SS</Text>

      {/* Status badge */}
      <View style={styles.statusRow}>
        {isRunning && (
          <View style={[styles.badge, styles.badgeRunning]}>
            <Text style={styles.badgeText}>Running</Text>
          </View>
        )}
        {isPaused && (
          <View style={[styles.badge, styles.badgePaused]}>
            <Text style={styles.badgeText}>Paused</Text>
          </View>
        )}
        {!hasTimer && (
          <View style={[styles.badge, styles.badgeIdle]}>
            <Text style={[styles.badgeText, {color: '#666'}]}>Not Checked In</Text>
          </View>
        )}
      </View>

      {/* Action buttons */}
      <View style={styles.actions}>
        {!hasTimer && (
          <TouchableOpacity
            style={styles.btnPrimary}
            onPress={handleCheckIn}
            disabled={actionLoading}>
            {actionLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.btnPrimaryText}>Check In</Text>
            )}
          </TouchableOpacity>
        )}

        {isRunning && (
          <TouchableOpacity
            style={styles.btnOutline}
            onPress={handlePause}
            disabled={actionLoading}>
            <Text style={styles.btnOutlineText}>Pause</Text>
          </TouchableOpacity>
        )}

        {isPaused && (
          <TouchableOpacity
            style={styles.btnPrimary}
            onPress={handleResume}
            disabled={actionLoading}>
            <Text style={styles.btnPrimaryText}>Resume</Text>
          </TouchableOpacity>
        )}

        {hasTimer && (
          <TouchableOpacity
            style={styles.btnDanger}
            onPress={handleCheckOut}
            disabled={actionLoading}>
            <Text style={styles.btnDangerText}>Check Out</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', padding: 24},
  center: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  elapsed: {fontSize: 56, fontWeight: 'bold', fontVariant: ['tabular-nums'], color: '#111'},
  label: {fontSize: 12, color: '#999', marginBottom: 20},
  statusRow: {flexDirection: 'row', marginBottom: 32},
  badge: {paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16},
  badgeRunning: {backgroundColor: '#dcfce7'},
  badgePaused: {backgroundColor: '#fef3c7'},
  badgeIdle: {backgroundColor: '#f3f4f6'},
  badgeText: {fontSize: 13, fontWeight: '600', color: '#16a34a'},
  actions: {width: '100%', gap: 12},
  btnPrimary: {backgroundColor: '#2563eb', borderRadius: 8, padding: 16, alignItems: 'center'},
  btnPrimaryText: {color: '#fff', fontSize: 16, fontWeight: '600'},
  btnOutline: {borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 16, alignItems: 'center'},
  btnOutlineText: {color: '#333', fontSize: 16, fontWeight: '600'},
  btnDanger: {backgroundColor: '#fee2e2', borderRadius: 8, padding: 16, alignItems: 'center'},
  btnDangerText: {color: '#dc2626', fontSize: 16, fontWeight: '600'},
});
