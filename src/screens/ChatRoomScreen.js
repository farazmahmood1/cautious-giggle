import React, {useEffect, useState, useRef, useCallback} from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import api from '../lib/api';
import {getSocket} from '../lib/socket';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function ChatRoomScreen({route}) {
  const {conversationId} = route.params;
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [currentUserId, setCurrentUserId] = useState(null);
  const flatListRef = useRef(null);

  useEffect(() => {
    AsyncStorage.getItem('user').then(u => {
      if (u) {
        try {
          const parsed = JSON.parse(u);
          setCurrentUserId(parsed.id);
        } catch {}
      }
    });
  }, []);

  const loadMessages = useCallback(async () => {
    try {
      const {data} = await api.get(`/chat/conversations/${conversationId}/messages`);
      setMessages((data.data || []).reverse());
    } catch {}
    setLoading(false);
  }, [conversationId]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  // Socket.IO real-time messages
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleNewMessage = (msg) => {
      if (msg.conversationId === conversationId) {
        setMessages(prev => [...prev, msg]);
      }
    };

    socket.on('chat:message', handleNewMessage);
    socket.emit('chat:join', conversationId);

    return () => {
      socket.off('chat:message', handleNewMessage);
      socket.emit('chat:leave', conversationId);
    };
  }, [conversationId]);

  const handleSend = async () => {
    if (!text.trim()) return;
    setSending(true);
    try {
      await api.post(`/chat/conversations/${conversationId}/messages`, {
        content: text.trim(),
      });
      setText('');
    } catch {}
    setSending(false);
  };

  const formatTime = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleTimeString(undefined, {hour: '2-digit', minute: '2-digit'});
  };

  const renderMessage = ({item}) => {
    const isMe = item.senderId === currentUserId || item.sender?.id === currentUserId;
    return (
      <View style={[styles.msgRow, isMe && styles.msgRowMe]}>
        {!isMe && (
          <View style={styles.msgAvatar}>
            <Text style={styles.msgAvatarText}>
              {(item.sender?.name || 'U')[0].toUpperCase()}
            </Text>
          </View>
        )}
        <View style={[styles.msgBubble, isMe ? styles.bubbleMe : styles.bubbleOther]}>
          {!isMe && (
            <Text style={styles.senderName}>{item.sender?.name || 'User'}</Text>
          )}
          <Text style={[styles.msgText, isMe && {color: '#fff'}]}>{item.content}</Text>
          <Text style={[styles.msgTime, isMe && {color: '#93bbfd'}]}>
            {formatTime(item.createdAt)}
          </Text>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}>
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item, i) => item.id || String(i)}
        renderItem={renderMessage}
        contentContainerStyle={styles.messagesList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({animated: false})}
      />
      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={setText}
          placeholder="Type a message..."
          multiline
          maxLength={1000}
        />
        <TouchableOpacity
          style={[styles.sendBtn, !text.trim() && styles.sendBtnDisabled]}
          onPress={handleSend}
          disabled={sending || !text.trim()}>
          {sending ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.sendBtnText}>Send</Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f8f9fa'},
  center: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  messagesList: {padding: 12, paddingBottom: 4},
  msgRow: {flexDirection: 'row', marginBottom: 8, alignItems: 'flex-end'},
  msgRowMe: {flexDirection: 'row-reverse'},
  msgAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#dbeafe',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 6,
  },
  msgAvatarText: {color: '#2563eb', fontWeight: '700', fontSize: 12},
  msgBubble: {
    maxWidth: '75%',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  bubbleMe: {backgroundColor: '#2563eb', borderBottomRightRadius: 4},
  bubbleOther: {backgroundColor: '#fff', borderBottomLeftRadius: 4, borderWidth: 1, borderColor: '#e5e7eb'},
  senderName: {fontSize: 11, fontWeight: '600', color: '#6b7280', marginBottom: 2},
  msgText: {fontSize: 14, lineHeight: 20},
  msgTime: {fontSize: 10, color: '#9ca3af', marginTop: 2, alignSelf: 'flex-end'},
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 8,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  input: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 14,
    maxHeight: 100,
  },
  sendBtn: {
    backgroundColor: '#2563eb',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginLeft: 8,
  },
  sendBtnDisabled: {backgroundColor: '#93bbfd'},
  sendBtnText: {color: '#fff', fontWeight: '600', fontSize: 14},
});
