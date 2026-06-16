import React, { useState, useEffect, useCallback, useContext } from 'react';
import { View, Text, StyleSheet, SafeAreaView, FlatList, ActivityIndicator, TouchableOpacity, Linking, Alert } from 'react-native';
import { API_BASE_URL } from '../utils/api';
import { UserContext } from '../contexts/UserContext';
import { COLORS, SIZES, FONTS, RADIUS } from '../constants/theme';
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

const ActivityFeedScreen = ({ route, navigation }) => {
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  const { groupId } = route.params || {};
  const { user } = useContext(UserContext);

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
    const unsubscribe = navigation.addListener('focus', () => {
      fetchActivity();
    });
    return unsubscribe;
  }, [navigation, fetchActivity]);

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

  const renderItem = ({ item }) => {
    const isPayment = item.category === 'Settlement';
    
    return (
      <TouchableOpacity style={styles.activityCard} onPress={() => handleExpensePress(item)}>
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>{isPayment ? '💸' : '🛒'}</Text>
        </View>
        <View style={styles.contentContainer}>
          <Text style={styles.title}>
            <Text style={styles.bold}>{item.Payer?.name || 'Someone'}</Text> {isPayment ? 'paid' : 'added'} <Text style={styles.bold}>AED {parseFloat(item.amount).toFixed(2)}</Text>
          </Text>
          <Text style={styles.subtitle}>
            {isPayment ? 'Settle Up' : (item.description || item.category)}
          </Text>
          <Text style={styles.date}>{formatActivityDate(item.createdAt)}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  const handleExport = () => {
    // Open URL in device browser to trigger download
    Linking.openURL(`${API_BASE_URL}/groups/${groupId}/export`).catch(err => console.error("Couldn't load page", err));
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Room History</Text>
          <TouchableOpacity onPress={handleExport} style={styles.exportButton}>
            <Text style={styles.exportButtonText}>Export CSV</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 40 }} />
        ) : (
          <FlatList
            data={activity}
            keyExtractor={item => item.id}
            renderItem={renderItem}
            contentContainerStyle={styles.listContainer}
            ListEmptyComponent={<Text style={styles.emptyText}>No activity in this room yet.</Text>}
          />
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10 },
  headerTitle: { fontSize: FONTS.h2, fontWeight: 'bold', color: COLORS.text },
  exportButton: { backgroundColor: '#F3E8FF', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6 },
  exportButtonText: { color: COLORS.primary, fontWeight: 'bold', fontSize: FONTS.small },
  listContainer: { padding: 20 },
  activityCard: { flexDirection: 'row', backgroundColor: COLORS.card, padding: 16, borderRadius: 12, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2, borderWidth: 1, borderColor: '#E8EAED' },
  iconContainer: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F1F3F4', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  icon: { fontSize: FONTS.h3 },
  contentContainer: { flex: 1, justifyContent: 'center' },
  title: { fontSize: FONTS.p, color: COLORS.text, marginBottom: 4 },
  bold: { fontWeight: 'bold' },
  subtitle: { fontSize: FONTS.small, color: COLORS.textLight, marginBottom: 4 },
  date: { fontSize: FONTS.tiny, color: COLORS.textMuted },
  emptyText: { textAlign: 'center', color: COLORS.textMuted, marginTop: 40, fontStyle: 'italic' }
});

export default ActivityFeedScreen;
