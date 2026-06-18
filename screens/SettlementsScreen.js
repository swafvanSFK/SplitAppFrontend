import React, { useState, useEffect, useContext, useRef } from 'react';
import { View, Text, StyleSheet, SafeAreaView, FlatList, ActivityIndicator, TouchableOpacity, Modal, TextInput, Alert, Animated, TouchableWithoutFeedback } from 'react-native';
import { API_BASE_URL } from '../utils/api';
import { UserContext } from '../contexts/UserContext';
import { ThemeContext } from '../contexts/ThemeContext';
import { LinearGradient } from 'expo-linear-gradient';
import { SIZES, FONTS, RADIUS } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';

const SpringButton = ({ onPress, style, children }) => {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scale, {
      toValue: 0.96,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      friction: 4,
      tension: 40,
      useNativeDriver: true,
    }).start();
  };

  return (
    <TouchableWithoutFeedback
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
    >
      <Animated.View style={[style, { transform: [{ scale }] }]}>
        {children}
      </Animated.View>
    </TouchableWithoutFeedback>
  );
};

const AnimatedSettlementCard = ({ item, onPress }) => {
  const { colors } = useContext(ThemeContext);
  const { user } = useContext(UserContext);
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

  const isInvolved = user && (user.id === item.from_user_id || user.id === item.to_user_id);

  return (
    <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <View style={styles.cardHeader}>
          <Text style={[styles.amountText, { color: colors.primary }]}>AED {parseFloat(item.amount).toFixed(2)}</Text>
        </View>
        <View style={styles.cardBody}>
          <Text style={[styles.debtText, { color: colors.textLight }]}>
            <Text style={[styles.bold, { color: colors.text }]}>{item.from}</Text> owes <Text style={[styles.bold, { color: colors.text }]}>{item.to}</Text>
          </Text>
        </View>
        {isInvolved && (
          <SpringButton style={[styles.settleButton, { backgroundColor: 'rgba(139, 92, 246, 0.12)', borderColor: 'rgba(139, 92, 246, 0.25)' }]} onPress={onPress}>
            <Text style={[styles.settleButtonText, { color: colors.primary }]}>Settle Up</Text>
          </SpringButton>
        )}
      </View>
    </Animated.View>
  );
};

const SettlementsScreen = ({ navigation }) => {
  const [settlements, setSettlements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedSettlement, setSelectedSettlement] = useState(null);
  const [payAmount, setPayAmount] = useState('');

  const { user, activeGroup } = useContext(UserContext);
  const { colors, theme } = useContext(ThemeContext);
  const groupId = activeGroup?.id;

  // Screen entrance transitions
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  const fetchSettlements = async () => {
    if (!groupId) return;
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/settlements/${groupId}`);
      const json = await response.json();
      setSettlements(json.settlements || []);
    } catch (error) {
      console.error('Failed to fetch settlements:', error);
    } finally {
      setLoading(false);
    }
  };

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
      fetchSettlements();
    }
  }, [groupId]);

  const handleSettleUpPress = (item) => {
    if (user.id !== item.from_user_id && user.id !== item.to_user_id) {
      Alert.alert("Notice", "You are not involved in this debt.");
      return;
    }

    setSelectedSettlement({ 
      ...item, 
      payer_id: item.from_user_id, 
      payee_id: item.to_user_id, 
      payer_name: item.from,
      payee_name: item.to 
    });
    setPayAmount(item.amount.toString());
    setModalVisible(true);
  };

  const submitPayment = async () => {
    if (!payAmount || isNaN(payAmount) || parseFloat(payAmount) <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid amount.");
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/settlements/pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          groupId,
          payer_id: selectedSettlement.payer_id,
          payee_id: selectedSettlement.payee_id,
          amount: parseFloat(payAmount)
        })
      });

      if (response.ok) {
        setModalVisible(false);
        fetchSettlements();
        Alert.alert("Success", "Payment recorded successfully!");
      } else {
        Alert.alert("Error", "Failed to record payment.");
      }
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "Network error occurred.");
    }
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
          
          {/* Header */}
          <View style={styles.header}>
            <Text style={[styles.headerTitle, { color: colors.text }]}>Settlements</Text>
            <Text style={[styles.headerSubtitle, { color: colors.textLight }]}>{activeGroup.name}</Text>
          </View>

          {loading ? (
            <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
          ) : (
            <FlatList
              data={settlements}
              keyExtractor={(item, index) => index.toString()}
              renderItem={({ item }) => (
                <AnimatedSettlementCard 
                  item={item} 
                  onPress={() => handleSettleUpPress(item)} 
                />
              )}
              contentContainerStyle={styles.listContainer}
              ListEmptyComponent={<Text style={[styles.emptyText, { color: colors.textMuted }]}>Everyone is settled up!</Text>}
            />
          )}
        </Animated.View>
      </SafeAreaView>

      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme === 'dark' ? '#0F1225' : '#FFFFFF', borderColor: colors.cardBorder }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Record Payment</Text>
            {selectedSettlement && (
              <Text style={[styles.modalSubtitleLabel, { color: colors.textLight }]}>
                {user.id === selectedSettlement.payer_id 
                  ? `How much did you pay ${selectedSettlement.payee_name}?`
                  : `How much did ${selectedSettlement.payer_name} pay you?`
                }
              </Text>
            )}
            <TextInput
              style={[styles.modalInput, { color: colors.primary, borderBottomColor: colors.primary }]}
              keyboardType="decimal-pad"
              value={payAmount}
              onChangeText={setPayAmount}
            />
            <View style={styles.modalButtons}>
              <SpringButton style={[styles.modalButton, styles.cancelButton, { backgroundColor: theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(15, 23, 42, 0.04)' }]} onPress={() => setModalVisible(false)}>
                <Text style={[styles.cancelButtonText, { color: colors.textLight }]}>Cancel</Text>
              </SpringButton>
              <SpringButton style={[styles.modalButton, styles.confirmButton, { backgroundColor: colors.primary }]} onPress={submitPayment}>
                <Text style={[styles.confirmButtonText, { color: colors.text }]}>Pay</Text>
              </SpringButton>
            </View>
          </View>
        </View>
      </Modal>

    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  linearContainer: {
    flex: 1,
  },
  safeArea: { flex: 1, backgroundColor: 'transparent' },
  container: { flex: 1 },
  header: { 
    paddingHorizontal: 20, 
    paddingTop: 20, 
    paddingBottom: 10 
  },
  headerTitle: { 
    fontSize: 20, 
    fontWeight: '700', 
    letterSpacing: -0.3 
  },
  headerSubtitle: {
    fontSize: 14,
    fontWeight: '400',
    marginTop: 2,
  },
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
  card: { 
    padding: 20, 
    borderRadius: 20, 
    marginBottom: 16, 
    borderWidth: 1, 
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
  cardHeader: { alignItems: 'center', marginBottom: 12 },
  amountText: { fontSize: FONTS.h2, fontWeight: '700', letterSpacing: -0.3 },
  cardBody: { alignItems: 'center', marginBottom: 16 },
  debtText: { fontSize: FONTS.p, textAlign: 'center', fontWeight: '500' },
  bold: { fontWeight: '600' },
  emptyText: { fontSize: FONTS.p, textAlign: 'center', marginTop: 40, fontStyle: 'italic' },
  settleButton: { 
    paddingVertical: 14, 
    borderRadius: 12, 
    alignItems: 'center',
    borderWidth: 1,
  },
  settleButtonText: { fontWeight: '600', fontSize: FONTS.small },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(7, 9, 19, 0.7)', justifyContent: 'flex-end' },
  modalContent: { 
    padding: 24, 
    borderTopLeftRadius: 24, 
    borderTopRightRadius: 24,
    borderWidth: 1,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 8 },
  modalSubtitleLabel: { fontSize: FONTS.small, fontWeight: '500', marginBottom: 20 },
  modalInput: { 
    fontSize: FONTS.h1, 
    fontWeight: '600', 
    borderBottomWidth: 2, 
    paddingVertical: 8, 
    marginBottom: 28,
  },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  modalButton: { flex: 1, paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  cancelButton: {},
  cancelButtonText: { fontWeight: '500' },
  confirmButton: {},
  confirmButtonText: { fontWeight: '600' },
});

export default SettlementsScreen;
