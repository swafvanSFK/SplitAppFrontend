import React, { useState, useEffect, useCallback, useContext, useRef } from 'react';
import { View, Text, StyleSheet, SafeAreaView, FlatList, ActivityIndicator, TouchableOpacity, Linking, Alert, Animated } from 'react-native';
import { API_BASE_URL } from '../utils/api';
import { UserContext } from '../contexts/UserContext';
import { ThemeContext } from '../contexts/ThemeContext';
import { LinearGradient } from 'expo-linear-gradient';
import { SIZES, FONTS, RADIUS } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import moment from 'moment';

const formatActivityDate = (dateValue) => {
  const m = moment(dateValue, [moment.ISO_8601, 'DD/MM/YYYY', 'DD-MM-YYYY', 'YYYY-MM-DD']);
  if (!m.isValid()) return '';
  let datePart = '';
  if (m.isSame(moment(), 'day')) {
    datePart = 'Today';
  } else if (m.isSame(moment().subtract(1, 'day'), 'day')) {
    datePart = 'Yesterday';
  } else {
    datePart = m.format('DD-MM-YYYY');
  }
  return `${datePart} at ${m.format('hh:mm A')}`;
};

const AnimatedActivityCard = ({ item, onPress }) => {
  const { colors, theme } = useContext(ThemeContext);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      })
    ]).start();
  }, []);

  const isPayment = item.category === 'Settlement';
  
  return (
    <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
      <TouchableOpacity style={[styles.activityCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]} onPress={onPress}>
        <View style={[styles.iconContainer, { backgroundColor: isPayment ? 'rgba(16, 185, 129, 0.12)' : 'rgba(139, 92, 246, 0.12)' }]}>
          <Text style={styles.icon}>{isPayment ? '💸' : '🛒'}</Text>
        </View>
        <View style={styles.contentContainer}>
          <Text style={[styles.title, { color: colors.textLight }]}>
            <Text style={[styles.bold, { color: colors.text }]}>{item.Payer?.name || 'Someone'}</Text> {isPayment ? 'paid' : 'added'} <Text style={[styles.boldAmount, { color: colors.text }]}>AED {parseFloat(item.amount).toFixed(2)}</Text>
          </Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            {isPayment ? 'Settle Up' : (item.description || item.category)}
          </Text>
          <Text style={[styles.date, { color: colors.textMuted }]}>{formatActivityDate(item.createdAt)}</Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

const ActivityFeedScreen = ({ navigation }) => {
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  const { user, activeGroup } = useContext(UserContext);
  const { colors, theme } = useContext(ThemeContext);
  const groupId = activeGroup?.id;

  // Screen entrance transitions
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  const fetchActivity = useCallback(async () => {
    if (!groupId) return;
    try {
      const response = await fetch(`${API_BASE_URL}/groups/${groupId}/activity`);
      const json = await response.json();
      setActivity(json.activity || []);
    } catch (error) {
      console.error('Failed to fetch activity:', error);
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();

    if (groupId) {
      fetchActivity();
    }
  }, [groupId, fetchActivity]);

  const confirmDelete = async (id) => {
    try {
      const response = await fetch(`${API_BASE_URL}/expenses/${id}`, { method: 'DELETE' });
      if (response.ok) {
        fetchActivity();
      } else {
        Alert.alert('Error', 'Failed to delete expense');
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Network error');
    }
  };

  const handleExpensePress = (item) => {
    if (item.category === 'Settlement') {
      Alert.alert('Notice', 'Settlements cannot be edited. Please delete and recreate if necessary.');
      return;
    }

    if (item.paid_by_user_id !== user.id) {
      Alert.alert('Permission Denied', 'Only the person who paid this expense can edit or delete it.');
      return;
    }

    Alert.alert(
      'Manage Expense',
      `What would you like to do with "${item.description || item.category}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Edit', onPress: () => navigation.navigate('AddExpense', { groupId, expenseId: item.id }) },
        { text: 'Delete', style: 'destructive', onPress: () => {
            Alert.alert('Confirm', 'Are you sure you want to delete this expense?', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Delete', style: 'destructive', onPress: () => confirmDelete(item.id) }
            ]);
          } 
        }
      ]
    );
  };

  const handleExport = () => {
    Linking.openURL(`${API_BASE_URL}/groups/${groupId}/export`).catch(err => console.error("Couldn't load page", err));
  };

  const gradientColors = theme === 'dark' ? ['#0F0C20', '#070913'] : ['#E0E7FF', '#F8FAFC'];

  if (!activeGroup) {
    return (
      <LinearGradient colors={gradientColors} style={styles.linearContainer}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.placeholderContainer}>
            <Ionicons name="people-outline" size={64} color={colors.textMuted} style={{ marginBottom: 16, opacity: 0.5 }} />
            <Text style={[styles.placeholderText, { color: colors.text }]}>No Room Selected</Text>
            <Text style={[styles.placeholderSubtitle, { color: colors.textLight }]}>Go to the Rooms tab to select or create a room.</Text>
          </View>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={gradientColors} style={styles.linearContainer}>
      <SafeAreaView style={styles.safeArea}>
        <Animated.View style={[styles.container, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <View style={styles.header}>
            <View>
              <Text style={[styles.headerTitle, { color: colors.text }]}>Room History</Text>
              <Text style={[styles.headerSubtitle, { color: colors.textLight }]}>{activeGroup.name}</Text>
            </View>
            <TouchableOpacity onPress={handleExport} style={[styles.exportButton, { backgroundColor: 'rgba(139, 92, 246, 0.12)', borderColor: 'rgba(139, 92, 246, 0.25)' }]}>
              <Text style={[styles.exportButtonText, { color: colors.primary }]}>Export CSV</Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
          ) : (
            <FlatList
              data={activity}
              keyExtractor={item => item.id}
              renderItem={({ item }) => (
                <AnimatedActivityCard 
                  item={item} 
                  onPress={() => handleExpensePress(item)} 
                />
              )}
              contentContainerStyle={styles.listContainer}
              ListEmptyComponent={<Text style={[styles.emptyText, { color: colors.textMuted }]}>No activity in this room yet.</Text>}
            />
          )}
        </Animated.View>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  linearContainer: {
    flex: 1,
  },
  safeArea: { flex: 1, backgroundColor: 'transparent' },
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10 },
  headerTitle: { fontSize: 20, fontWeight: '700', letterSpacing: -0.3 },
  headerSubtitle: {
    fontSize: 14,
    fontWeight: '400',
    marginTop: 2,
  },
  exportButton: { 
    paddingHorizontal: 16, 
    paddingVertical: 10, 
    borderRadius: 10,
    borderWidth: 1,
  },
  exportButtonText: { fontWeight: '600', fontSize: FONTS.small },
  placeholderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  placeholderText: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  placeholderSubtitle: {
    fontSize: 14,
    textAlign: 'center',
    fontWeight: '500',
  },
  listContainer: { padding: 20, paddingBottom: 110 },
  activityCard: { 
    flexDirection: 'row', 
    padding: 16, 
    borderRadius: 16, 
    marginBottom: 12, 
    borderWidth: 1, 
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
  },
  iconContainer: { 
    width: 44, 
    height: 44, 
    borderRadius: 12, 
    justifyContent: 'center', 
    alignItems: 'center', 
    marginRight: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.02)',
  },
  icon: { fontSize: 20 },
  contentContainer: { flex: 1, justifyContent: 'center' },
  title: { fontSize: FONTS.p, marginBottom: 4 },
  bold: { fontWeight: '600' },
  boldAmount: { fontWeight: '600' },
  subtitle: { fontSize: FONTS.small, fontWeight: '500', marginBottom: 4 },
  date: { fontSize: FONTS.tiny, fontWeight: '400' },
  emptyText: { textAlign: 'center', marginTop: 40, fontStyle: 'italic', fontSize: FONTS.small }
});

export default ActivityFeedScreen;
