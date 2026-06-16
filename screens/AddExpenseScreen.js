import React, { useState, useEffect, useContext } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Image, ScrollView, SafeAreaView, Switch, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { API_BASE_URL } from '../utils/api';
import { UserContext } from '../contexts/UserContext';
import { COLORS, SIZES, FONTS, RADIUS } from '../constants/theme';
const AddExpenseScreen = ({ route, navigation }) => {
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [description, setDescription] = useState('');
  const [receiptImage, setReceiptImage] = useState(null);
  
  const [groupMembers, setGroupMembers] = useState([]);
  const [isCustomSplit, setIsCustomSplit] = useState(false);
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [customAmounts, setCustomAmounts] = useState({});

  const { groupId, expenseId } = route.params || {};
  const { user } = useContext(UserContext);
  const isEditMode = !!expenseId;

  const categories = ['Food', 'Rent', 'Utilities', 'Misc'];

  useEffect(() => {
    const fetchMembers = async () => {
      if (!groupId) return;
      try {
        const response = await fetch(`${API_BASE_URL}/groups/${groupId}/users`);
        const json = await response.json();
        const users = json.users || [];
        setGroupMembers(users);
        if (!isEditMode) {
          setSelectedMembers(users.map(u => u.id));
        }
      } catch (error) {
        console.error('Failed to fetch group members:', error);
      }
    };

    const fetchExpenseDetails = async () => {
      if (!expenseId) return;
      try {
        const response = await fetch(`${API_BASE_URL}/expenses/${expenseId}`);
        const json = await response.json();
        if (json.expense) {
          const exp = json.expense;
          setAmount(exp.amount.toString());
          setCategory(exp.category);
          setDescription(exp.description || '');
          if (exp.receipt_url) {
            setReceiptImage(`${API_BASE_URL.replace('/api', '')}${exp.receipt_url}`);
          }
          
          if (exp.ExpenseSplits && exp.ExpenseSplits.length > 0) {
            // Determine if it's a custom split
            const selected = exp.ExpenseSplits.map(s => s.user_id);
            setSelectedMembers(selected);
            
            const expectedEvenSplit = parseFloat(exp.amount) / selected.length;
            const isCustom = exp.ExpenseSplits.some(s => Math.abs(parseFloat(s.amount_owed) - expectedEvenSplit) > 0.01);
            
            if (isCustom) {
              setIsCustomSplit(true);
              const customAmts = {};
              exp.ExpenseSplits.forEach(s => customAmts[s.user_id] = s.amount_owed);
              setCustomAmounts(customAmts);
            }
          }
        }
      } catch (error) {
        console.error('Failed to fetch expense details:', error);
      }
    };

    fetchMembers().then(fetchExpenseDetails);
  }, [groupId, expenseId]);

  const toggleMemberSelection = (userId) => {
    if (selectedMembers.includes(userId)) {
      setSelectedMembers(selectedMembers.filter(id => id !== userId));
    } else {
      setSelectedMembers([...selectedMembers, userId]);
    }
  };

  const handleCustomAmountChange = (userId, value) => {
    setCustomAmounts({
      ...customAmounts,
      [userId]: value
    });
  };

  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled) {
      setReceiptImage(result.assets[0].uri);
    }
  };

  const handleSave = async () => {
    if (!groupId) {
      Alert.alert("Error", "No group selected!");
      return;
    }
    
    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      Alert.alert("Error", "Please enter a valid amount");
      return;
    }

    let finalSplits = [];

    if (isCustomSplit) {
      let sum = 0;
      for (const userId of groupMembers.map(u=>u.id)) {
        const userAmt = parseFloat(customAmounts[userId]) || 0;
        if (userAmt > 0) {
          sum += userAmt;
          finalSplits.push({ user_id: userId, amount_owed: userAmt });
        }
      }
      // Strict validation
      if (Math.abs(sum - parsedAmount) > 0.01) {
        Alert.alert("Invalid Split", `The custom amounts (AED ${sum.toFixed(2)}) must add up exactly to the total expense amount (AED ${parsedAmount.toFixed(2)}).`);
        return;
      }
    } else {
      if (selectedMembers.length === 0) {
        Alert.alert("Error", "Please select at least one person for the split.");
        return;
      }
      const splitAmount = parsedAmount / selectedMembers.length;
      finalSplits = selectedMembers.map(userId => ({
        user_id: userId,
        amount_owed: splitAmount
      }));
    }

    try {
      const formData = new FormData();
      formData.append('amount', parsedAmount.toString());
      formData.append('category', category);
      formData.append('description', description);
      formData.append('group_id', groupId);
      formData.append('paid_by_user_id', user.id);
      formData.append('splits', JSON.stringify(finalSplits));

      if (receiptImage && !receiptImage.startsWith('http')) {
        const filename = receiptImage.split('/').pop();
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : `image`;
        formData.append('receipt', {
          uri: receiptImage,
          name: filename,
          type
        });
      }

      const url = isEditMode ? `${API_BASE_URL}/expenses/${expenseId}` : `${API_BASE_URL}/expenses`;
      const method = isEditMode ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'multipart/form-data',
        },
        body: formData
      });

      if (response.ok) {
        navigation.goBack();
      } else {
        console.error('Failed to save expense');
        Alert.alert("Error", "Failed to save expense to the server.");
      }
    } catch (error) {
      console.error('Error saving expense:', error);
      Alert.alert("Error", "A network error occurred.");
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        
        <Text style={styles.label}>Amount</Text>
        <TextInput 
          style={styles.amountInput} 
          placeholder="AED 0.00" 
          keyboardType="decimal-pad"
          value={amount}
          onChangeText={setAmount}
        />

        <Text style={styles.label}>Description</Text>
        <TextInput 
          style={styles.input} 
          placeholder="e.g. Groceries at Whole Foods" 
          value={description}
          onChangeText={setDescription}
        />

        <Text style={styles.label}>Category</Text>
        <View style={styles.categoryContainer}>
          {categories.map(cat => (
            <TouchableOpacity 
              key={cat} 
              style={[styles.categoryPill, category === cat && styles.categoryPillActive]}
              onPress={() => setCategory(cat)}
            >
              <Text style={[styles.categoryText, category === cat && styles.categoryTextActive]}>{cat}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.splitToggleContainer}>
          <Text style={styles.label}>Custom Split?</Text>
          <Switch 
            value={isCustomSplit} 
            onValueChange={setIsCustomSplit} 
            trackColor={{ false: '#D9D9D9', true: COLORS.primary }}
          />
        </View>

        <View style={styles.splitMembersContainer}>
          {groupMembers.map(user => {
            if (isCustomSplit) {
              return (
                <View key={user.id} style={styles.memberRow}>
                  <Text style={styles.memberName}>{user.name}</Text>
                  <View style={{flexDirection: 'row', alignItems: 'center'}}>
                    <Text style={{fontSize: 16, color: '#5F6368', marginRight: 4}}>AED</Text>
                    <TextInput
                      style={styles.customAmountInput}
                      placeholder="0.00"
                      keyboardType="decimal-pad"
                      value={customAmounts[user.id] || ''}
                      onChangeText={(val) => handleCustomAmountChange(user.id, val)}
                    />
                  </View>
                </View>
              );
            } else {
              const isSelected = selectedMembers.includes(user.id);
              const splitVal = (parseFloat(amount) && selectedMembers.length > 0) ? (parseFloat(amount) / selectedMembers.length).toFixed(2) : '0.00';
              return (
                <TouchableOpacity 
                  key={user.id} 
                  style={[styles.memberRow, isSelected ? styles.memberRowSelected : null]}
                  onPress={() => toggleMemberSelection(user.id)}
                >
                  <View style={styles.checkboxContainer}>
                    <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                      {isSelected && <Text style={styles.checkmark}>✓</Text>}
                    </View>
                    <Text style={[styles.memberName, isSelected && styles.memberNameSelected]}>{user.name}</Text>
                  </View>
                  {isSelected && <Text style={styles.splitAmountText}>AED {splitVal}</Text>}
                </TouchableOpacity>
              );
            }
          })}
          {groupMembers.length === 0 && <Text style={{padding: 10, color: '#80868B', fontStyle: 'italic'}}>Loading members...</Text>}
        </View>

        <Text style={styles.label}>Receipt</Text>
        <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
          {receiptImage ? (
            <Image source={{ uri: receiptImage }} style={styles.receiptPreview} />
          ) : (
            <Text style={styles.imagePickerText}>Tap to Upload Receipt</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
          <Text style={styles.saveButtonText}>{isEditMode ? 'Save Changes' : 'Add Expense'}</Text>
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  container: { padding: 20, paddingBottom: 40 },
  label: { fontSize: FONTS.small, fontWeight: 'bold', color: COLORS.textLight, marginTop: 20, marginBottom: SIZES.sm },
  amountInput: { fontSize: 48, fontWeight: '800', color: COLORS.text, borderBottomWidth: 2, borderBottomColor: COLORS.primary, paddingVertical: 10, marginBottom: 10 },
  input: { backgroundColor: COLORS.card, borderWidth: 1, borderColor: '#E8EAED', borderRadius: RADIUS.sm, padding: SIZES.md, fontSize: FONTS.p },
  categoryContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  categoryPill: { backgroundColor: '#F1F3F4', paddingVertical: 10, paddingHorizontal: SIZES.md, borderRadius: 20, borderWidth: 1, borderColor: '#E8EAED', marginRight: SIZES.sm, marginBottom: SIZES.sm },
  categoryPillActive: { backgroundColor: '#F3E8FF', borderColor: COLORS.primary },
  categoryText: { color: COLORS.textLight, fontWeight: '600' },
  categoryTextActive: { color: COLORS.primary },
  splitToggleContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  splitMembersContainer: { marginTop: 10, backgroundColor: COLORS.card, borderRadius: RADIUS.sm, borderWidth: 1, borderColor: '#E8EAED', padding: 10, overflow: 'hidden' },
  memberRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: '#F1F3F4' },
  memberRowSelected: { backgroundColor: '#F8F9FA', borderRadius: RADIUS.sm, borderBottomWidth: 0 },
  checkboxContainer: { flexDirection: 'row', alignItems: 'center' },
  checkbox: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#DADCE0', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  checkboxSelected: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  checkmark: { color: '#FFF', fontSize: FONTS.small, fontWeight: 'bold' },
  memberName: { fontSize: FONTS.p, color: '#3C4043' },
  memberNameSelected: { fontWeight: '600', color: COLORS.text },
  splitAmountText: { fontSize: FONTS.p, fontWeight: 'bold', color: COLORS.primary },
  customAmountInput: { borderWidth: 1, borderColor: '#E8EAED', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 8, width: 80, textAlign: 'right', fontSize: FONTS.p },
  imagePicker: { backgroundColor: '#F8F9FA', borderWidth: 2, borderColor: '#DADCE0', borderStyle: 'dashed', borderRadius: 12, height: 150, justifyContent: 'center', alignItems: 'center', overflow: 'hidden', marginTop: 10 },
  receiptPreview: { width: '100%', height: '100%', resizeMode: 'cover' },
  imagePickerText: { color: COLORS.primary, fontWeight: '600' },
  saveButton: { backgroundColor: COLORS.primary, paddingVertical: 16, borderRadius: 12, alignItems: 'center', marginTop: 40, shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6 },
  saveButtonText: { color: COLORS.card, fontSize: 18, fontWeight: 'bold' },
});

export default AddExpenseScreen;
