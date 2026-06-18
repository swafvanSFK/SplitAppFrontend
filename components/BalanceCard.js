import React, { useContext } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SIZES, FONTS, RADIUS } from '../constants/theme';
import { ThemeContext } from '../contexts/ThemeContext';

const BalanceCard = ({ title, amount, isPositive }) => {
  const { colors } = useContext(ThemeContext);

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
      <Ionicons 
        name={isPositive ? "wallet-outline" : "stats-chart-outline"} 
        size={24} 
        color={isPositive ? colors.positive : colors.negative} 
        style={styles.icon} 
      />
      <Text style={[styles.title, { color: colors.textLabel }]}>{title}</Text>
      <Text style={[styles.amount, { color: colors.text }]}>AED {amount.toFixed(2)}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flex: 1,
    padding: 20,
    borderRadius: RADIUS.lg,
    marginHorizontal: SIZES.sm,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
  icon: {
    marginBottom: 16,
  },
  title: {
    fontSize: FONTS.tiny,
    fontWeight: '700',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  amount: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
});

export default BalanceCard;
