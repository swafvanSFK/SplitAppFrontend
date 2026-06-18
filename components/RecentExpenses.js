import React, { useState, useContext } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SIZES, FONTS, RADIUS } from '../constants/theme';
import { ThemeContext } from '../contexts/ThemeContext';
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

const RecentExpenses = ({ expenses }) => {
  const [showAll, setShowAll] = useState(false);
  const { colors, theme } = useContext(ThemeContext);
  const data = expenses || [];
  
  // Limit to 4 items if not showing all
  const dataToRender = showAll ? data : data.slice(0, 4);

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Recent Expenses</Text>
        {data.length > 4 && (
          <TouchableOpacity onPress={() => setShowAll(!showAll)}>
            <Text style={[styles.viewAllText, { color: colors.primary }]}>{showAll ? 'Show Less' : 'View All'}</Text>
          </TouchableOpacity>
        )}
      </View>
      {data.length === 0 ? (
        <Text style={[styles.emptyText, { color: colors.textMuted }]}>No recent expenses in this room.</Text>
      ) : (
        dataToRender.map((item, index) => {
          // High fidelity alternating transparent backgrounds
          const backdropColors = theme === 'dark' ? [
            'rgba(139, 92, 246, 0.12)', // Violet
            'rgba(239, 68, 68, 0.12)',   // Red
            'rgba(59, 130, 246, 0.12)'   // Blue
          ] : [
            'rgba(124, 58, 237, 0.08)',
            'rgba(239, 68, 68, 0.08)',
            'rgba(59, 130, 246, 0.08)'
          ];
          const iconColors = [
            colors.primary,
            colors.negative,
            '#3B82F6'
          ];
          const icons = ['basket-outline', 'restaurant-outline', 'wine-outline'];
          const bgColor = backdropColors[index % backdropColors.length];
          const iconColor = iconColors[index % iconColors.length];
          const iconName = icons[index % icons.length];

          return (
            <View key={item.id} style={[styles.expenseItem, { borderBottomColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.06)' : 'rgba(15, 23, 42, 0.06)' }]}>
              <View style={[styles.iconContainer, { backgroundColor: bgColor }]}>
                <Ionicons name={iconName} size={20} color={iconColor} />
              </View>
              <View style={styles.expenseDetails}>
                <Text style={[styles.expenseDescription, { color: colors.text }]}>{item.description}</Text>
                <Text style={[styles.expenseMeta, { color: colors.textLight }]}>Paid by {item.paidBy === 'You' ? 'You' : item.paidBy} • {formatDate(item.date)}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <CurrencySymbol size={12} color={colors.text} style={{ marginRight: 2 }} />
                <Text style={[styles.expenseAmount, { color: colors.text }]}>{parseFloat(item.amount).toFixed(2)}</Text>
              </View>
            </View>
          );
        })
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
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
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  viewAllText: {
    fontSize: FONTS.small,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  expenseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.md,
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
    marginBottom: 4,
  },
  expenseMeta: {
    fontSize: FONTS.tiny,
    fontWeight: '400',
  },
  expenseAmount: {
    fontSize: FONTS.p,
    fontWeight: '600',
  },
  emptyText: {
    fontSize: FONTS.small,
    color: '#94A3B8',
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: 20,
  },
});

export default RecentExpenses;
