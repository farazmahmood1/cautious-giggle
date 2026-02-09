import {useEffect} from 'react';
import {getSocket, connectSocket} from '../lib/socket';
import {showLocalNotification} from '../lib/notifications';

/**
 * Listen for real-time socket events and show push notifications
 */
export function useSocketNotifications() {
  useEffect(() => {
    connectSocket();
    const socket = getSocket();

    const onLeaveStatus = data => {
      const status = data.status === 'APPROVED' ? 'approved' : 'rejected';
      showLocalNotification(
        `Leave ${status.charAt(0).toUpperCase() + status.slice(1)}`,
        `Your leave request has been ${status}`,
        'forrof-leave',
      );
    };

    const onAnnouncement = data => {
      showLocalNotification(
        'New Announcement',
        data.title || 'A new announcement was posted',
        'forrof-default',
      );
    };

    const onChatMessage = data => {
      showLocalNotification(
        `New Message`,
        data.message?.content?.slice(0, 80) || 'You have a new message',
        'forrof-default',
      );
    };

    socket.on('leave:statusChanged', onLeaveStatus);
    socket.on('announcement:new', onAnnouncement);
    socket.on('chat:message', onChatMessage);

    return () => {
      socket.off('leave:statusChanged', onLeaveStatus);
      socket.off('announcement:new', onAnnouncement);
      socket.off('chat:message', onChatMessage);
    };
  }, []);
}
