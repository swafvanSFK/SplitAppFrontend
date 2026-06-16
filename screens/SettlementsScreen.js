import React, { useState, useEffect, useContext } from 'react';
import { View, Text, StyleSheet, SafeAreaView, FlatList, ActivityIndicator, TouchableOpacity, Modal, TextInput, Alert } from 'react-native';
import { API_BASE_URL } from '../utils/api';
import { UserContext } from '../contexts/UserContext';
import { COLORS, SIZES, FONTS, RADIUS } from '../constants/theme';
const SettlementsScreen = ({ route, navigation }) => {
  const [settlements, setSettlements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedSettlement, setSelectedSettlement] = useState(null);
  const [payAmount, setPayAmount] = useState('');

  const { groupId } = route.params || {};
  const { user } = useContext(UserContext);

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
    const unsubscribe = navigation.addListener('focus', () => {
      fetchSettlements();
    });
    return unsubscribe;
  }, [navigation, groupId]);

  const handleSettleUpPress = (item) => {
    // Determine if the current user is involved
    if (user.id !== item.from_user_id && user.id !== item.to_user_id) {
      Alert.alert("Notice", "You are not involved in this debt.");
      return;
    }

    // The debtor (from_user_id) is always the payer of the settlement
    // The creditor (to_user_id) is always the payee of the settlement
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

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.amountText}>AED {parseFloat(item.amount).toFixed(2)}</Text>
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.debtText}>
          <Text style={styles.bold}>{item.from}</Text> owes <Text style={styles.bold}>{item.to}</Text>
        </Text>
      </View>
      <TouchableOpacity style={styles.settleButton} onPress={() => handleSettleUpPress(item)}>
        <Text style={styles.settleButtonText}>Settle Up</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {loading ? (
          <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 40 }} />
        ) : (
          <FlatList
            data={settlements}
            keyExtractor={(item, index) => index.toString()}
            renderItem={renderItem}
            contentContainerStyle={styles.listContainer}
            ListEmptyComponent={<Text style={styles.emptyText}>Everyone is settled up!</Text>}
          />
        )}
      </View>

      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Record Payment</Text>
            {selectedSettlement && (
              <Text style={styles.modalSubtitle}>
                {user.id === selectedSettlement.payer_id 
                  ? `How much did you pay ${selectedSettlement.payee_name}?`
                  : `How much did ${selectedSettlement.payer_name} pay you?`
                }
              </Text>
            )}
            <TextInput
              style={styles.modalInput}
              keyboardType="decimal-pad"
              value={payAmount}
              onChangeText={setPayAmount}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity style={[styles.modalButton, styles.cancelButton]} onPress={() => setModalVisible(false)}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalButton, styles.confirmButton]} onPress={submitPayment}>
                <Text style={styles.confirmButtonText}>Pay</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  container: { flex: 1 },
  listContainer: { padding: 20 },
  card: { backgroundColor: COLORS.card, padding: 20, borderRadius: 16, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2, borderWidth: 1, borderColor: '#E8EAED' },
  cardHeader: { alignItems: 'center', marginBottom: 12 },
  amountText: { fontSize: FONTS.h1, fontWeight: '800', color: COLORS.primary },
  cardBody: { alignItems: 'center', marginBottom: 16 },
  debtText: { fontSize: FONTS.p, color: COLORS.textLight, textAlign: 'center' },
  bold: { fontWeight: 'bold', color: COLORS.text },
  emptyText: { fontSize: FONTS.p, color: COLORS.textMuted, textAlign: 'center', marginTop: 40, fontStyle: 'italic' },
  settleButton: { backgroundColor: '#F3E8FF', paddingVertical: 12, borderRadius: RADIUS.sm, alignItems: 'center' },
  settleButtonText: { color: COLORS.primary, fontWeight: 'bold', fontSize: FONTS.small },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: COLORS.card, padding: 24, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  modalTitle: { fontSize: FONTS.h3, fontWeight: 'bold', marginBottom: 8 },
  modalSubtitle: { fontSize: FONTS.small, color: COLORS.textLight, marginBottom: 16 },
  modalInput: { fontSize: FONTS.h1, fontWeight: 'bold', color: COLORS.primary, borderBottomWidth: 2, borderBottomColor: COLORS.primary, paddingVertical: 8, marginBottom: 24 },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between' },
  modalButton: { flex: 1, paddingVertical: 16, borderRadius: RADIUS.sm, alignItems: 'center', marginHorizontal: 8 },
  cancelButton: { backgroundColor: '#F1F3F4' },
  cancelButtonText: { color: COLORS.textLight, fontWeight: 'bold' },
  confirmButton: { backgroundColor: COLORS.primary },
  confirmButtonText: { color: COLORS.card, fontWeight: 'bold' },
});

export default SettlementsScreen;
