import React, {useEffect, useState, useCallback} from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  TextInput,
  Alert,
  Modal,
} from 'react-native';
import api from '../lib/api';

export default function ChatListScreen({navigation}) {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showNewChat, setShowNewChat] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  const loadConversations = useCallback(async () => {
    try {
      const {data} = await api.get('/chat/conversations');
      setConversations(data.data || []);
    } catch {}
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  const onRefresh = () => {
    setRefreshing(true);
    loadConversations();
  };

  const openNewChat = async () => {
    try {
      const {data} = await api.get('/user/employees?limit=100');
      setEmployees(data.data || []);
      setShowNewChat(true);
    } catch {
      Alert.alert('Error', 'Failed to load employees');
    }
  };

  const startConversation = async (employeeId) => {
    try {
      const {data} = await api.post('/chat/conversations', {participantId: employeeId});
      setShowNewChat(false);
      navigation.navigate('ChatRoom', {conversationId: data.data.id});
      loadConversations();
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to create conversation');
    }
  };

  const filteredEmployees = employees.filter(e =>
    e.name?.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const formatTime = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const now = new Date();
    const diff = now - d;
    if (diff < 60000) return 'now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h`;
    return d.toLocaleDateString(undefined, {month: 'short', day: 'numeric'});
  };

  const renderConversation = ({item}) => (
    <TouchableOpacity
      style={styles.convItem}
      onPress={() => navigation.navigate('ChatRoom', {conversationId: item.id})}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>
          {(item.otherParticipant?.name || item.name || 'C')[0].toUpperCase()}
        </Text>
      </View>
      <View style={styles.convInfo}>
        <View style={styles.convHeader}>
          <Text style={styles.convName} numberOfLines={1}>
            {item.otherParticipant?.name || item.name || 'Conversation'}
          </Text>
          <Text style={styles.convTime}>{formatTime(item.lastMessageAt)}</Text>
        </View>
        <Text style={styles.convPreview} numberOfLines={1}>
          {item.lastMessage?.content || 'No messages yet'}
        </Text>
      </View>
      {item.unreadCount > 0 && (
        <View style={styles.unreadBadge}>
          <Text style={styles.unreadText}>{item.unreadCount}</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header with New Chat button */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Messages</Text>
        <TouchableOpacity style={styles.newChatBtn} onPress={openNewChat}>
          <Text style={styles.newChatBtnText}>+ New</Text>
        </TouchableOpacity>
      </View>

      {conversations.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyText}>No conversations yet</Text>
          <TouchableOpacity style={styles.startBtn} onPress={openNewChat}>
            <Text style={styles.startBtnText}>Start a conversation</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={item => item.id}
          renderItem={renderConversation}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        />
      )}

      {/* New Chat Modal */}
      <Modal visible={showNewChat} animationType="slide" onRequestClose={() => setShowNewChat(false)}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowNewChat(false)}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>New Message</Text>
            <View style={{width: 50}} />
          </View>
          <TextInput
            style={styles.searchInput}
            placeholder="Search employees..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          <FlatList
            data={filteredEmployees}
            keyExtractor={item => item.id}
            renderItem={({item}) => (
              <TouchableOpacity
                style={styles.employeeItem}
                onPress={() => startConversation(item.id)}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{item.name[0].toUpperCase()}</Text>
                </View>
                <View>
                  <Text style={styles.employeeName}>{item.name}</Text>
                  <Text style={styles.employeeEmail}>{item.email}</Text>
                </View>
              </TouchableOpacity>
            )}
          />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#fff'},
  center: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerTitle: {fontSize: 20, fontWeight: '700'},
  newChatBtn: {backgroundColor: '#2563eb', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6},
  newChatBtnText: {color: '#fff', fontWeight: '600', fontSize: 13},
  convItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#dbeafe',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {color: '#2563eb', fontWeight: '700', fontSize: 16},
  convInfo: {flex: 1},
  convHeader: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  convName: {fontSize: 15, fontWeight: '600', flex: 1},
  convTime: {fontSize: 12, color: '#9ca3af', marginLeft: 8},
  convPreview: {fontSize: 13, color: '#6b7280', marginTop: 2},
  unreadBadge: {
    backgroundColor: '#2563eb',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  unreadText: {color: '#fff', fontSize: 11, fontWeight: '700'},
  emptyText: {color: '#9ca3af', fontSize: 15, marginBottom: 12},
  startBtn: {backgroundColor: '#2563eb', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8},
  startBtnText: {color: '#fff', fontWeight: '600'},
  modalContainer: {flex: 1, backgroundColor: '#fff', paddingTop: 50},
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  cancelText: {color: '#2563eb', fontSize: 15},
  modalTitle: {fontSize: 16, fontWeight: '600'},
  searchInput: {
    margin: 12,
    padding: 10,
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    fontSize: 14,
  },
  employeeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  employeeName: {fontSize: 15, fontWeight: '500'},
  employeeEmail: {fontSize: 12, color: '#9ca3af'},
});
