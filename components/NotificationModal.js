import React, { useContext, useEffect, useState } from 'react';
import { View, Text, StyleSheet, Modal, FlatList, TouchableOpacity, ActivityIndicator, Alert, Dimensions, Platform } from 'react-native';
import { ThemeContext } from '../contexts/ThemeContext';
import { UserContext } from '../contexts/UserContext';
import { API_BASE_URL } from '../utils/api';
import { SIZES, FONTS, RADIUS } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import moment from 'moment';

const NotificationModal = ({ visible, onClose, onUpdateBadge }) => {
  const { colors, theme } = useContext(ThemeContext);
  const { user } = useContext(UserContext);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchNotifications = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/notifications/user/${user.id}`);
      const json = await response.json();
      if (response.ok) {
        setNotifications(json.notifications || []);
        if (onUpdateBadge) {
          const unreadCount = (json.notifications || []).filter(n => !n.is_read).length;
          onUpdateBadge(unreadCount);
        }
      }
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (visible) {
      fetchNotifications();
    }
  }, [visible]);

  const handleMarkAsRead = async (id, isRead) => {
    if (isRead) return;
    try {
      const response = await fetch(`${API_BASE_URL}/notifications/${id}/read`, {
        method: 'PUT',
      });
      if (response.ok) {
        setNotifications(prev => 
          prev.map(n => n.id === id ? { ...n, is_read: true } : n)
        );
        if (onUpdateBadge) {
          onUpdateBadge(prev => Math.max(0, prev - 1));
        }
      }
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    if (!user || notifications.length === 0) return;
    try {
      const response = await fetch(`${API_BASE_URL}/notifications/user/${user.id}/read-all`, {
        method: 'PUT',
      });
      if (response.ok) {
        setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
        if (onUpdateBadge) {
          onUpdateBadge(0);
        }
        Alert.alert("Success", "All notifications marked as read.");
      }
    } catch (error) {
      console.error('Failed to mark all as read:', error);
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'EXPENSE_ADDED':
        return { name: 'card-outline', color: colors.primary };
      case 'SETTLEMENT_PAID':
        return { name: 'cash-outline', color: colors.positive };
      case 'MEMBER_JOINED':
        return { name: 'people-outline', color: colors.iconDark };
      default:
        return { name: 'notifications-outline', color: colors.primary };
    }
  };

  const renderItem = ({ item }) => {
    const iconConfig = getIcon(item.type);
    
    return (
      <TouchableOpacity 
        style={[
          styles.card, 
          { 
            backgroundColor: item.is_read ? colors.card : 'rgba(139, 92, 246, 0.04)',
            borderColor: item.is_read ? colors.cardBorder : 'rgba(139, 92, 246, 0.2)'
          }
        ]}
        onPress={() => handleMarkAsRead(item.id, item.is_read)}
        activeOpacity={0.8}
      >
        <View style={[styles.iconContainer, { backgroundColor: theme === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(15, 23, 42, 0.03)' }]}>
          <Ionicons name={iconConfig.name} size={20} color={iconConfig.color} />
        </View>

        <View style={styles.cardContent}>
          <View style={styles.cardHeader}>
            <Text style={[styles.title, { color: colors.text }]}>{item.title}</Text>
            {!item.is_read && <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />}
          </View>
          <Text style={[styles.message, { color: colors.textLight }]}>{item.message}</Text>
          
          <View style={styles.cardFooter}>
            <Text style={[styles.dateText, { color: colors.textMuted }]}>
              {moment(item.createdAt).fromNow()}
            </Text>
            {item.Group && (
              <View style={[styles.groupBadge, { backgroundColor: theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(15, 23, 42, 0.04)' }]}>
                <Text style={[styles.groupBadgeText, { color: colors.primary }]}>{item.Group.name}</Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme === 'dark' ? '#0F1225' : '#FFFFFF', borderColor: colors.cardBorder }]}>
          
          {/* Header */}
          <View style={styles.modalHeader}>
            <View>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Notifications</Text>
              <Text style={[styles.modalSubtitle, { color: colors.textMuted }]}>Stay updated on all activities</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={[styles.closeButton, { backgroundColor: theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(15, 23, 42, 0.04)' }]}>
              <Ionicons name="close" size={20} color={colors.text} />
            </TouchableOpacity>
          </View>

          {/* Quick Actions */}
          {notifications.length > 0 && notifications.some(n => !n.is_read) && (
            <TouchableOpacity style={styles.readAllButton} onPress={handleMarkAllAsRead}>
              <Ionicons name="checkmark-done" size={16} color={colors.primary} style={{ marginRight: 6 }} />
              <Text style={[styles.readAllText, { color: colors.primary }]}>Mark all as read</Text>
            </TouchableOpacity>
          )}

          {/* Body */}
          {loading && notifications.length === 0 ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          ) : (
            <FlatList
              data={notifications}
              keyExtractor={item => item.id}
              renderItem={renderItem}
              contentContainerStyle={styles.listContainer}
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <Ionicons name="notifications-off-outline" size={48} color={colors.textMuted} style={{ marginBottom: 12, opacity: 0.5 }} />
                  <Text style={[styles.emptyText, { color: colors.textLight }]}>All caught up!</Text>
                  <Text style={[styles.emptySubtitle, { color: colors.textMuted }]}>No notifications in this account.</Text>
                </View>
              }
            />
          )}

        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(7, 9, 19, 0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    padding: 24,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    height: Dimensions.get('window').height * 0.75,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  modalSubtitle: {
    fontSize: FONTS.small,
    marginTop: 2,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  readAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    marginBottom: 16,
  },
  readAllText: {
    fontSize: FONTS.small,
    fontWeight: '600',
  },
  listContainer: {
    paddingBottom: 24,
  },
  card: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  cardContent: {
    flex: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  message: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
    marginBottom: 8,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dateText: {
    fontSize: FONTS.tiny,
    fontWeight: '500',
  },
  groupBadge: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  groupBadgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 80,
  },
  emptyText: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 12,
  }
});

export default NotificationModal;
