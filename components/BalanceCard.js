import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SIZES, FONTS, RADIUS } from '../constants/theme';
const BalanceCard = ({ title, amount, isPositive }) => {
  return (
    <View style={styles.card}>
      <Ionicons 
        name={isPositive ? "wallet-outline" : "stats-chart-outline"} 
        size={20} 
        color={isPositive ? COLORS.primaryDark : COLORS.negative} 
        style={styles.icon} 
      />
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.amount}>AED {amount.toFixed(2)}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flex: 1,
    padding: 20,
    borderRadius: RADIUS.lg,
    marginHorizontal: SIZES.sm,
    backgroundColor: COLORS.card,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 8,
    elevation: 1,
  },
  icon: {
    marginBottom: 20,
  },
  title: {
    fontSize: FONTS.tiny,
    color: COLORS.textLabel,
    fontWeight: '700',
    marginBottom: 4,
  },
  amount: {
    fontSize: FONTS.h2,
    color: COLORS.text,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
});

export default BalanceCard;
