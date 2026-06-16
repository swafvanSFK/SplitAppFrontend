import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SIZES, FONTS, RADIUS } from '../constants/theme';
import CurrencySymbol from './CurrencySymbol';
import moment from 'moment';

const formatDate = (dateValue) => {
  const m = moment(dateValue, [moment.ISO_8601, 'DD/MM/YYYY', 'DD-MM-YYYY', 'YYYY-MM-DD']);
  if (!m.isValid()) return dateValue;
  if (m.isSame(moment(), 'day')) {
    return 'Today';
  } else if (m.isSame(moment().subtract(1, 'day'), 'day')) {
    return 'Yesterday';
  } else {
    return m.format('DD-MM-YYYY');
  }
};

const DUMMY_EXPENSES = [
  { id: '1', description: 'Groceries at Whole Foods', amount: 85.50, category: 'Food', paidBy: 'You', date: 'Oct 24' },
  { id: '2', description: 'Electric Bill', amount: 120.00, category: 'Utilities', paidBy: 'Alex', date: 'Oct 22' },
  { id: '3', description: 'Pizza Night', amount: 45.00, category: 'Food', paidBy: 'Sarah', date: 'Oct 20' },
];

const RecentExpenses = ({ expenses }) => {
  const [showAll, setShowAll] = useState(false);
  const data = expenses && expenses.length > 0 ? expenses : DUMMY_EXPENSES;
  
  // Limit to 4 items if not showing all
  const dataToRender = showAll ? data : data.slice(0, 4);

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.headerTitle}>Recent Expenses</Text>
        {data.length > 4 && (
          <TouchableOpacity onPress={() => setShowAll(!showAll)}>
            <Text style={styles.viewAllText}>{showAll ? 'Show Less' : 'View All'}</Text>
          </TouchableOpacity>
        )}
      </View>
      {dataToRender.map((item, index) => {
        // Just alternating colors for dummy aesthetics
        const colors = ['#EBE5FC', '#FCE7E7', '#E5F0FF'];
        const iconColors = ['#4C1D95', '#BE123C', '#1E3A8A'];
        const icons = ['basket-outline', 'restaurant-outline', 'wine-outline'];
        const bgColor = colors[index % colors.length];
        const iconColor = iconColors[index % iconColors.length];
        const iconName = icons[index % icons.length];

        return (
          <View key={item.id} style={styles.expenseItem}>
            <View style={[styles.iconContainer, { backgroundColor: bgColor }]}>
              <Ionicons name={iconName} size={20} color={iconColor} />
            </View>
            <View style={styles.expenseDetails}>
              <Text style={styles.expenseDescription}>{item.description}</Text>
              <Text style={styles.expenseMeta}>Paid by {item.paidBy === 'You' ? 'You' : item.paidBy} • {formatDate(item.date)}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <CurrencySymbol size={16} color={COLORS.primaryDark} style={{ marginRight: 2 }} />
              <Text style={styles.expenseAmount}>{parseFloat(item.amount).toFixed(2)}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 10,
    paddingHorizontal: SIZES.xl,
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SIZES.md,
  },
  headerTitle: {
    fontSize: FONTS.h3,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  viewAllText: {
    fontSize: FONTS.small,
    fontWeight: 'bold',
    color: COLORS.primaryDark,
    textDecorationLine: 'underline',
  },
  expenseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.lg,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SIZES.md,
  },
  expenseDetails: {
    flex: 1,
  },
  expenseDescription: {
    fontSize: FONTS.p,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 4,
  },
  expenseMeta: {
    fontSize: FONTS.tiny,
    fontWeight: '600',
    color: COLORS.textLight,
  },
  expenseAmount: {
    fontSize: FONTS.p,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
});

export default RecentExpenses;
