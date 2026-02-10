import React, {useEffect, useState, useCallback} from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import api from '../lib/api';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function getWeekDates() {
  const today = new Date();
  const dayOfWeek = today.getDay();
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((dayOfWeek + 6) % 7));
  const dates = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    dates.push(d);
  }
  return dates;
}

function formatDate(d) {
  return d.toISOString().split('T')[0];
}

function formatTime(t) {
  if (!t) return '';
  return t.slice(0, 5);
}

export default function ShiftsScreen() {
  const [currentShift, setCurrentShift] = useState(null);
  const [schedule, setSchedule] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const weekDates = getWeekDates();
      const startDate = formatDate(weekDates[0]);
      const endDate = formatDate(weekDates[6]);

      const [shiftRes, scheduleRes] = await Promise.all([
        api.get('/shifts/my-shift').catch(() => ({data: {data: null}})),
        api
          .get(`/shifts/schedule?startDate=${startDate}&endDate=${endDate}`)
          .catch(() => ({data: {data: []}})),
      ]);

      setCurrentShift(shiftRes.data.data);
      setSchedule(scheduleRes.data.data || []);
    } catch {}
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const weekDates = getWeekDates();
  const today = formatDate(new Date());

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={[{key: 'content'}]}
        renderItem={() => (
          <View>
            {/* Current Shift Card */}
            {currentShift && (
              <View style={styles.shiftCard}>
                <Text style={styles.shiftCardTitle}>My Current Shift</Text>
                <Text style={styles.shiftName}>{currentShift.name}</Text>
                <Text style={styles.shiftTime}>
                  {formatTime(currentShift.startTime)} -{' '}
                  {formatTime(currentShift.endTime)}
                </Text>
                {currentShift.timezone && (
                  <Text style={styles.shiftTimezone}>
                    {currentShift.timezone}
                  </Text>
                )}
              </View>
            )}

            {!currentShift && (
              <View style={[styles.shiftCard, styles.noShiftCard]}>
                <Text style={styles.noShiftText}>
                  No shift currently assigned
                </Text>
              </View>
            )}

            {/* Weekly Schedule */}
            <Text style={styles.sectionTitle}>This Week's Schedule</Text>
            <View style={styles.weekGrid}>
              {weekDates.map((date, i) => {
                const dateStr = formatDate(date);
                const isToday = dateStr === today;
                const dayEntries = schedule.filter(
                  e =>
                    e.date?.split('T')[0] === dateStr ||
                    e.date === dateStr,
                );

                return (
                  <View
                    key={dateStr}
                    style={[
                      styles.dayColumn,
                      isToday && styles.todayColumn,
                    ]}>
                    <Text
                      style={[
                        styles.dayName,
                        isToday && styles.todayText,
                      ]}>
                      {DAY_NAMES[date.getDay()]}
                    </Text>
                    <Text
                      style={[
                        styles.dayDate,
                        isToday && styles.todayText,
                      ]}>
                      {date.getDate()}
                    </Text>
                    {dayEntries.length > 0 ? (
                      dayEntries.map(entry => (
                        <View key={entry.id} style={styles.entryBadge}>
                          <Text style={styles.entryText} numberOfLines={1}>
                            {entry.shift?.name || 'Shift'}
                          </Text>
                          <Text style={styles.entryTime}>
                            {formatTime(entry.startTime)}
                          </Text>
                        </View>
                      ))
                    ) : (
                      <Text style={styles.offText}>Off</Text>
                    )}
                  </View>
                );
              })}
            </View>
          </View>
        )}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f8f9fa'},
  center: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  shiftCard: {
    margin: 16,
    padding: 16,
    backgroundColor: '#2563eb',
    borderRadius: 12,
  },
  shiftCardTitle: {color: '#93bbfd', fontSize: 12, marginBottom: 4},
  shiftName: {color: '#fff', fontSize: 20, fontWeight: '700'},
  shiftTime: {color: '#dbeafe', fontSize: 16, marginTop: 4},
  shiftTimezone: {color: '#93bbfd', fontSize: 12, marginTop: 2},
  noShiftCard: {backgroundColor: '#e5e7eb'},
  noShiftText: {color: '#6b7280', textAlign: 'center'},
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 12,
  },
  weekGrid: {
    flexDirection: 'row',
    marginHorizontal: 8,
    marginBottom: 16,
  },
  dayColumn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    marginHorizontal: 2,
    borderRadius: 8,
    backgroundColor: '#fff',
    minHeight: 100,
  },
  todayColumn: {backgroundColor: '#eff6ff', borderWidth: 1, borderColor: '#2563eb'},
  dayName: {fontSize: 12, color: '#6b7280', fontWeight: '500'},
  dayDate: {fontSize: 14, fontWeight: '600', marginTop: 2, marginBottom: 6},
  todayText: {color: '#2563eb'},
  entryBadge: {
    backgroundColor: '#dbeafe',
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 2,
    marginTop: 2,
    width: '90%',
    alignItems: 'center',
  },
  entryText: {fontSize: 10, fontWeight: '600', color: '#1d4ed8'},
  entryTime: {fontSize: 9, color: '#3b82f6'},
  offText: {fontSize: 11, color: '#9ca3af', marginTop: 4},
});
