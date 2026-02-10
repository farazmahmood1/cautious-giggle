import React, {useEffect, useState, useCallback} from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import api from '../lib/api';

const TABS = ['Leaves', 'Timesheets'];

const STATUS_COLORS = {
  PENDING: '#f59e0b',
  APPROVED: '#16a34a',
  REJECTED: '#dc2626',
};

export default function ApprovalsScreen() {
  const [activeTab, setActiveTab] = useState('Leaves');
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(null);

  const loadData = useCallback(async () => {
    try {
      if (activeTab === 'Leaves') {
        const res = await api.get('/leaves?status=PENDING');
        setData(res.data.data || []);
      } else if (activeTab === 'Timesheets') {
        const res = await api.get('/timesheet-submissions?status=PENDING');
        setData(res.data.data || []);
      }
    } catch {}
    setLoading(false);
    setRefreshing(false);
  }, [activeTab]);

  useEffect(() => {
    setLoading(true);
    loadData();
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleAction = async (id, action) => {
    setActionLoading(id);
    try {
      if (activeTab === 'Leaves') {
        await api.patch(`/leaves/${id}/status`, {status: action === 'approve' ? 'APPROVED' : 'REJECTED'});
      } else if (activeTab === 'Timesheets') {
        await api.patch(`/timesheet-submissions/${id}/status`, {status: action === 'approve' ? 'APPROVED' : 'REJECTED'});
      }
      Alert.alert('Success', `${activeTab.slice(0, -1)} ${action}d`);
      await loadData();
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Action failed');
    }
    setActionLoading(null);
  };

  const renderLeaveItem = ({item}) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.employeeName}>{item.user?.name || 'Employee'}</Text>
        <View style={[styles.badge, {backgroundColor: (STATUS_COLORS[item.status] || '#999') + '20'}]}>
          <Text style={[styles.badgeText, {color: STATUS_COLORS[item.status] || '#999'}]}>
            {item.status}
          </Text>
        </View>
      </View>
      <Text style={styles.leaveType}>{(item.leaveType || '').replace(/_/g, ' ')}</Text>
      <Text style={styles.dates}>
        {item.startDate?.split('T')[0]} → {item.endDate?.split('T')[0]}
      </Text>
      {item.reason ? <Text style={styles.reason}>{item.reason}</Text> : null}
      {item.status === 'PENDING' && (
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.approveBtn]}
            onPress={() => handleAction(item.id, 'approve')}
            disabled={actionLoading === item.id}>
            {actionLoading === item.id ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.actionBtnText}>Approve</Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, styles.rejectBtn]}
            onPress={() => handleAction(item.id, 'reject')}
            disabled={actionLoading === item.id}>
            <Text style={[styles.actionBtnText, {color: '#dc2626'}]}>Reject</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  const renderTimesheetItem = ({item}) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.employeeName}>{item.user?.name || 'Employee'}</Text>
        <View style={[styles.badge, {backgroundColor: (STATUS_COLORS[item.status] || '#999') + '20'}]}>
          <Text style={[styles.badgeText, {color: STATUS_COLORS[item.status] || '#999'}]}>
            {item.status}
          </Text>
        </View>
      </View>
      <Text style={styles.dates}>
        Week: {item.weekStartDate?.split('T')[0]} - {item.weekEndDate?.split('T')[0]}
      </Text>
      <Text style={styles.hours}>{item.totalHours || 0}h total</Text>
      {item.status === 'PENDING' && (
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.approveBtn]}
            onPress={() => handleAction(item.id, 'approve')}
            disabled={actionLoading === item.id}>
            {actionLoading === item.id ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.actionBtnText}>Approve</Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, styles.rejectBtn]}
            onPress={() => handleAction(item.id, 'reject')}
            disabled={actionLoading === item.id}>
            <Text style={[styles.actionBtnText, {color: '#dc2626'}]}>Reject</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Tabs */}
      <View style={styles.tabs}>
        {TABS.map(tab => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.activeTab]}
            onPress={() => setActiveTab(tab)}>
            <Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>
              {tab}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#2563eb" />
        </View>
      ) : data.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyText}>No pending {activeTab.toLowerCase()}</Text>
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={item => item.id}
          renderItem={activeTab === 'Leaves' ? renderLeaveItem : renderTimesheetItem}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          contentContainerStyle={{padding: 16}}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f8f9fa'},
  center: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  tabs: {flexDirection: 'row', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee'},
  tab: {flex: 1, paddingVertical: 12, alignItems: 'center'},
  activeTab: {borderBottomWidth: 2, borderBottomColor: '#2563eb'},
  tabText: {fontSize: 14, color: '#6b7280'},
  activeTabText: {color: '#2563eb', fontWeight: '600'},
  card: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6},
  employeeName: {fontSize: 15, fontWeight: '600'},
  badge: {borderRadius: 4, paddingHorizontal: 8, paddingVertical: 2},
  badgeText: {fontSize: 11, fontWeight: '600'},
  leaveType: {fontSize: 13, color: '#4b5563', marginBottom: 2},
  dates: {fontSize: 13, color: '#6b7280'},
  hours: {fontSize: 13, color: '#4b5563', marginTop: 2},
  reason: {fontSize: 12, color: '#9ca3af', marginTop: 4, fontStyle: 'italic'},
  actions: {flexDirection: 'row', marginTop: 10, gap: 8},
  actionBtn: {flex: 1, paddingVertical: 8, borderRadius: 6, alignItems: 'center'},
  approveBtn: {backgroundColor: '#16a34a'},
  rejectBtn: {backgroundColor: '#fee2e2', borderWidth: 1, borderColor: '#fecaca'},
  actionBtnText: {color: '#fff', fontWeight: '600', fontSize: 13},
  emptyText: {color: '#9ca3af', fontSize: 14},
});
