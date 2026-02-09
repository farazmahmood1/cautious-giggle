import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  TextInput,
  Alert,
  Modal,
} from 'react-native';
import api from '../lib/api';

const LEAVE_TYPES = ['ANNUAL_LEAVE', 'SICK_LEAVE', 'CASUAL_LEAVE', 'PERSONAL_LEAVE', 'UNPAID_LEAVE'];
const STATUS_COLORS = {PENDING: '#f59e0b', APPROVED: '#16a34a', REJECTED: '#dc2626'};

export default function LeavesScreen() {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({leaveType: 'ANNUAL_LEAVE', startDate: '', endDate: '', reason: ''});
  const [submitting, setSubmitting] = useState(false);

  const loadLeaves = async () => {
    try {
      const {data} = await api.get('/leaves/my-leaves');
      setLeaves(data.data || []);
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    loadLeaves();
  }, []);

  const handleSubmit = async () => {
    if (!form.startDate || !form.endDate) {
      Alert.alert('Error', 'Please fill start and end dates (YYYY-MM-DD)');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/leaves', form);
      setShowModal(false);
      setForm({leaveType: 'ANNUAL_LEAVE', startDate: '', endDate: '', reason: ''});
      await loadLeaves();
      Alert.alert('Success', 'Leave request submitted');
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to submit');
    }
    setSubmitting(false);
  };

  const renderItem = ({item}) => (
    <View style={styles.card}>
      <View style={styles.cardRow}>
        <Text style={styles.leaveType}>{item.leaveType.replace(/_/g, ' ')}</Text>
        <View style={[styles.statusBadge, {backgroundColor: STATUS_COLORS[item.status] + '20'}]}>
          <Text style={[styles.statusText, {color: STATUS_COLORS[item.status]}]}>{item.status}</Text>
        </View>
      </View>
      <Text style={styles.dates}>
        {new Date(item.startDate).toLocaleDateString()} — {new Date(item.endDate).toLocaleDateString()}
      </Text>
      <Text style={styles.duration}>{item.duration} day{item.duration > 1 ? 's' : ''}</Text>
      {item.reason && <Text style={styles.reason}>{item.reason}</Text>}
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>My Leaves</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowModal(true)}>
          <Text style={styles.addBtnText}>+ Apply</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#2563eb" style={{marginTop: 40}} />
      ) : (
        <FlatList
          data={leaves}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          ListEmptyComponent={<Text style={styles.empty}>No leave requests</Text>}
          contentContainerStyle={{paddingBottom: 20}}
        />
      )}

      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Apply for Leave</Text>

            <Text style={styles.label}>Leave Type</Text>
            <View style={styles.typeRow}>
              {LEAVE_TYPES.map(t => (
                <TouchableOpacity
                  key={t}
                  style={[styles.typeChip, form.leaveType === t && styles.typeChipActive]}
                  onPress={() => setForm(p => ({...p, leaveType: t}))}>
                  <Text style={[styles.typeChipText, form.leaveType === t && styles.typeChipTextActive]}>
                    {t.split('_')[0]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Start Date (YYYY-MM-DD)</Text>
            <TextInput
              style={styles.input}
              value={form.startDate}
              onChangeText={v => setForm(p => ({...p, startDate: v}))}
              placeholder="2026-02-10"
              placeholderTextColor="#999"
            />

            <Text style={styles.label}>End Date (YYYY-MM-DD)</Text>
            <TextInput
              style={styles.input}
              value={form.endDate}
              onChangeText={v => setForm(p => ({...p, endDate: v}))}
              placeholder="2026-02-12"
              placeholderTextColor="#999"
            />

            <Text style={styles.label}>Reason (optional)</Text>
            <TextInput
              style={[styles.input, {height: 60}]}
              value={form.reason}
              onChangeText={v => setForm(p => ({...p, reason: v}))}
              multiline
              placeholder="Reason for leave..."
              placeholderTextColor="#999"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowModal(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={submitting}>
                {submitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>Submit</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#fff', padding: 16},
  header: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16},
  title: {fontSize: 22, fontWeight: 'bold', color: '#111'},
  addBtn: {backgroundColor: '#2563eb', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8},
  addBtnText: {color: '#fff', fontWeight: '600'},
  card: {backgroundColor: '#f9fafb', borderRadius: 8, padding: 14, marginBottom: 10},
  cardRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4},
  leaveType: {fontSize: 14, fontWeight: '600', color: '#333'},
  statusBadge: {paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12},
  statusText: {fontSize: 11, fontWeight: '600'},
  dates: {fontSize: 13, color: '#555'},
  duration: {fontSize: 12, color: '#888', marginTop: 2},
  reason: {fontSize: 12, color: '#666', marginTop: 4, fontStyle: 'italic'},
  empty: {textAlign: 'center', color: '#999', marginTop: 40},
  modalOverlay: {flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end'},
  modal: {backgroundColor: '#fff', borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 20, maxHeight: '80%'},
  modalTitle: {fontSize: 18, fontWeight: 'bold', marginBottom: 16, color: '#111'},
  label: {fontSize: 13, fontWeight: '500', color: '#555', marginBottom: 6, marginTop: 10},
  input: {borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 12, fontSize: 15, color: '#111'},
  typeRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  typeChip: {paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: '#ddd'},
  typeChipActive: {backgroundColor: '#2563eb', borderColor: '#2563eb'},
  typeChipText: {fontSize: 12, color: '#555'},
  typeChipTextActive: {color: '#fff'},
  modalActions: {flexDirection: 'row', gap: 12, marginTop: 20},
  cancelBtn: {flex: 1, padding: 14, borderRadius: 8, borderWidth: 1, borderColor: '#ddd', alignItems: 'center'},
  cancelBtnText: {color: '#555', fontWeight: '600'},
  submitBtn: {flex: 1, padding: 14, borderRadius: 8, backgroundColor: '#2563eb', alignItems: 'center'},
  submitBtnText: {color: '#fff', fontWeight: '600'},
});
