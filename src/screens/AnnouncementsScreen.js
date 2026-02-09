import React, {useEffect, useState} from 'react';
import {View, Text, FlatList, StyleSheet, ActivityIndicator, RefreshControl} from 'react-native';
import api from '../lib/api';

const CATEGORY_COLORS = {
  holiday: '#f59e0b',
  update: '#2563eb',
  urgent: '#dc2626',
  birthday: '#ec4899',
  policy: '#6b7280',
};

export default function AnnouncementsScreen() {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadAnnouncements = async () => {
    try {
      const {data} = await api.get('/announcements');
      setAnnouncements(data.data || []);
    } catch {}
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    loadAnnouncements();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadAnnouncements();
  };

  const renderItem = ({item}) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={[styles.categoryBadge, {backgroundColor: (CATEGORY_COLORS[item.category] || '#6b7280') + '20'}]}>
          <Text style={[styles.categoryText, {color: CATEGORY_COLORS[item.category] || '#6b7280'}]}>
            {item.category?.toUpperCase()}
          </Text>
        </View>
        <Text style={styles.date}>{new Date(item.createdAt).toLocaleDateString()}</Text>
      </View>
      <Text style={styles.announcementTitle}>{item.title}</Text>
      <Text style={styles.description}>{item.description}</Text>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <FlatList
      style={styles.container}
      data={announcements}
      keyExtractor={item => item.id}
      renderItem={renderItem}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2563eb" />}
      ListEmptyComponent={<Text style={styles.empty}>No announcements</Text>}
      contentContainerStyle={{paddingBottom: 20}}
    />
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#fff', padding: 16},
  center: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  card: {backgroundColor: '#f9fafb', borderRadius: 8, padding: 14, marginBottom: 10},
  cardHeader: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8},
  categoryBadge: {paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12},
  categoryText: {fontSize: 10, fontWeight: '700'},
  date: {fontSize: 11, color: '#999'},
  announcementTitle: {fontSize: 16, fontWeight: '600', color: '#111', marginBottom: 4},
  description: {fontSize: 13, color: '#555', lineHeight: 18},
  empty: {textAlign: 'center', color: '#999', marginTop: 40},
});
