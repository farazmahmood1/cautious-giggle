import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import api from '../lib/api';

export default function StandupScreen() {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [existingStandup, setExistingStandup] = useState(null);
  const [form, setForm] = useState({
    yesterday: '',
    today: '',
    blockers: '',
  });

  const today = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  useEffect(() => {
    loadTodayStandup();
  }, []);

  const loadTodayStandup = async () => {
    try {
      const {data} = await api.get('/standups/my?limit=1');
      const standups = data.data || [];
      if (standups.length > 0) {
        const latest = standups[0];
        const standupDate = new Date(latest.createdAt).toDateString();
        const todayDate = new Date().toDateString();
        if (standupDate === todayDate) {
          setExistingStandup(latest);
        }
      }
    } catch {}
    setLoading(false);
  };

  const handleSubmit = async () => {
    if (!form.yesterday.trim() || !form.today.trim()) {
      Alert.alert('Required', 'Please fill in yesterday and today fields');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/standups', {
        yesterday: form.yesterday.trim(),
        today: form.today.trim(),
        blockers: form.blockers.trim() || null,
      });
      Alert.alert('Success', 'Standup submitted!');
      setForm({yesterday: '', today: '', blockers: ''});
      await loadTodayStandup();
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to submit');
    }
    setSubmitting(false);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  // Show read-only view if already submitted today
  if (existingStandup) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Text style={styles.dateText}>{today}</Text>
        <View style={styles.submittedBadge}>
          <Text style={styles.submittedText}>Submitted</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Yesterday</Text>
          <View style={styles.readOnlyBox}>
            <Text style={styles.readOnlyText}>{existingStandup.yesterday}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Today</Text>
          <View style={styles.readOnlyBox}>
            <Text style={styles.readOnlyText}>{existingStandup.today}</Text>
          </View>
        </View>

        {existingStandup.blockers ? (
          <View style={styles.section}>
            <Text style={styles.label}>Blockers</Text>
            <View style={[styles.readOnlyBox, styles.blockerBox]}>
              <Text style={styles.readOnlyText}>{existingStandup.blockers}</Text>
            </View>
          </View>
        ) : null}
      </ScrollView>
    );
  }

  // Show form
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.dateText}>{today}</Text>
      <Text style={styles.subtitle}>What's your update for today?</Text>

      <View style={styles.section}>
        <Text style={styles.label}>What did you do yesterday? *</Text>
        <TextInput
          style={styles.textArea}
          value={form.yesterday}
          onChangeText={v => setForm(f => ({...f, yesterday: v}))}
          placeholder="Describe what you accomplished..."
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>What will you do today? *</Text>
        <TextInput
          style={styles.textArea}
          value={form.today}
          onChangeText={v => setForm(f => ({...f, today: v}))}
          placeholder="Describe your plans for today..."
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Any blockers?</Text>
        <TextInput
          style={styles.textArea}
          value={form.blockers}
          onChangeText={v => setForm(f => ({...f, blockers: v}))}
          placeholder="Describe any blockers or challenges..."
          multiline
          numberOfLines={3}
          textAlignVertical="top"
        />
      </View>

      <TouchableOpacity
        style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
        onPress={handleSubmit}
        disabled={submitting}>
        {submitting ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.submitBtnText}>Submit Standup</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f8f9fa'},
  content: {padding: 16},
  center: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  dateText: {fontSize: 16, fontWeight: '600', color: '#111827'},
  subtitle: {fontSize: 14, color: '#6b7280', marginTop: 4, marginBottom: 16},
  section: {marginBottom: 16},
  label: {fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6},
  textArea: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    minHeight: 80,
  },
  submitBtn: {
    backgroundColor: '#2563eb',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  submitBtnDisabled: {opacity: 0.6},
  submitBtnText: {color: '#fff', fontWeight: '700', fontSize: 15},
  submittedBadge: {
    backgroundColor: '#dcfce7',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    alignSelf: 'flex-start',
    marginTop: 8,
    marginBottom: 16,
  },
  submittedText: {color: '#16a34a', fontWeight: '600', fontSize: 13},
  readOnlyBox: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 12,
  },
  blockerBox: {borderColor: '#fecaca', backgroundColor: '#fef2f2'},
  readOnlyText: {fontSize: 14, color: '#374151', lineHeight: 20},
});
