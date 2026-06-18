import React, { useState, useEffect, useContext, useRef } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Image, ScrollView, SafeAreaView, Switch, Alert, Animated, TouchableWithoutFeedback, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { API_BASE_URL } from '../utils/api';
import { UserContext } from '../contexts/UserContext';
import { ThemeContext } from '../contexts/ThemeContext';
import { SIZES, FONTS, RADIUS } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';

const SpringButton = ({ onPress, style, children }) => {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scale, {
      toValue: 0.95,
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
  const { colors, theme } = useContext(ThemeContext);
  const isEditMode = !!expenseId;

  const categories = ['Food', 'Rent', 'Utilities', 'Misc'];

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const inputLineGlow = useRef(new Animated.Value(0)).current;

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
      })
    ]).start();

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

  const triggerShake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  const handleInputFocus = () => {
    Animated.timing(inputLineGlow, {
      toValue: 1,
      duration: 300,
      useNativeDriver: false,
    }).start();
  };

  const handleInputBlur = () => {
    Animated.timing(inputLineGlow, {
      toValue: 0,
      duration: 300,
      useNativeDriver: false,
    }).start();
  };

  const activeUnderlineColor = inputLineGlow.interpolate({
    inputRange: [0, 1],
    outputRange: [theme === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.1)', colors.primary],
  });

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
      triggerShake();
      Alert.alert("Error", "No group selected!");
      return;
    }
    
    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      triggerShake();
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
      if (Math.abs(sum - parsedAmount) > 0.01) {
        triggerShake();
        Alert.alert("Invalid Split", `The custom amounts (AED ${sum.toFixed(2)}) must add up exactly to the total expense amount (AED ${parsedAmount.toFixed(2)}).`);
        return;
      }
    } else {
      if (selectedMembers.length === 0) {
        triggerShake();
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
        triggerShake();
        console.error('Failed to save expense');
        Alert.alert("Error", "Failed to save expense to the server.");
      }
    } catch (error) {
      triggerShake();
      console.error('Error saving expense:', error);
      Alert.alert("Error", "A network error occurred.");
    }
  };

  const containerBg = theme === 'dark' ? '#0F1225' : '#FFFFFF';

  return (
    <View style={[styles.linearContainer, { backgroundColor: containerBg }]}>
      <SafeAreaView style={styles.safeArea}>
        <Animated.View style={{ flex: 1, opacity: fadeAnim, transform: [{ translateY: slideAnim }, { translateX: shakeAnim }] }}>
          <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
            
            <Text style={[styles.label, { color: colors.textLabel }]}>Amount</Text>
            <Animated.View style={[styles.amountInputWrapper, { borderBottomColor: activeUnderlineColor }]}>
              <TextInput 
                style={[styles.amountInput, { color: colors.text }]} 
                placeholder="AED 0.00" 
                placeholderTextColor={colors.textMuted}
                keyboardType="decimal-pad"
                value={amount}
                onChangeText={setAmount}
                onFocus={handleInputFocus}
                onBlur={handleInputBlur}
              />
            </Animated.View>

            <Text style={[styles.label, { color: colors.textLabel }]}>Description</Text>
            <View style={[styles.inputWrapper, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
              <TextInput 
                style={[styles.input, { color: colors.text }]} 
                placeholder="e.g. Groceries at Whole Foods" 
                placeholderTextColor={colors.textMuted}
                value={description}
                onChangeText={setDescription}
              />
            </View>

            <Text style={[styles.label, { color: colors.textLabel }]}>Category</Text>
            <View style={styles.categoryContainer}>
              {categories.map(cat => (
                <TouchableOpacity 
                  key={cat} 
                  style={[styles.categoryPill, { backgroundColor: theme === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.03)', borderColor: colors.cardBorder }, category === cat && [styles.categoryPillActive, { borderColor: colors.primary, backgroundColor: theme === 'dark' ? 'rgba(139,92,246,0.15)' : 'rgba(124,58,237,0.1)' }]]}
                  onPress={() => setCategory(cat)}
                >
                  <Text style={[styles.categoryText, { color: colors.textLight }, category === cat && { color: colors.primary }]}>{cat}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.splitToggleContainer}>
              <Text style={[styles.label, { color: colors.textLabel, marginTop: 0 }]}>Custom Split?</Text>
              <Switch 
                value={isCustomSplit} 
                onValueChange={setIsCustomSplit} 
                trackColor={{ false: theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)', true: colors.primary }}
                thumbColor={Platform.OS === 'ios' ? undefined : (isCustomSplit ? '#FFFFFF' : '#E2E8F0')}
              />
            </View>

            <View style={[styles.splitMembersContainer, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
              {groupMembers.map(user => {
                if (isCustomSplit) {
                  return (
                    <View key={user.id} style={[styles.memberRow, { borderBottomColor: theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)' }]}>
                      <Text style={[styles.memberName, { color: colors.textLight }]}>{user.name}</Text>
                      <View style={{flexDirection: 'row', alignItems: 'center'}}>
                        <Text style={{fontSize: 14, color: colors.textMuted, marginRight: 6}}>AED</Text>
                        <TextInput
                          style={[styles.customAmountInput, { borderColor: colors.cardBorder, color: colors.text }]}
                          placeholder="0.00"
                          placeholderTextColor={colors.textMuted}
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
                      style={[styles.memberRow, { borderBottomColor: theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(15, 23, 42, 0.04)' }, isSelected ? styles.memberRowSelected : null]}
                      onPress={() => toggleMemberSelection(user.id)}
                    >
                      <View style={styles.checkboxContainer}>
                        <View style={[styles.checkbox, { borderColor: theme === 'dark' ? 'rgba(255,255,255,0.15)' : 'rgba(15,23,42,0.15)' }, isSelected && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
                          {isSelected && <Text style={[styles.checkmark, { color: theme === 'dark' ? colors.text : '#FFFFFF' }]}>✓</Text>}
                        </View>
                        <Text style={[styles.memberName, { color: colors.textLight }, isSelected && { fontWeight: '700', color: colors.text }]}>{user.name}</Text>
                      </View>
                      {isSelected && <Text style={[styles.splitAmountText, { color: colors.primary }]}>AED {splitVal}</Text>}
                    </TouchableOpacity>
                  );
                }
              })}
              {groupMembers.length === 0 && <Text style={[styles.loadingMembersText, { color: colors.textMuted }]}>Loading members...</Text>}
            </View>

            <Text style={[styles.label, { color: colors.textLabel }]}>Receipt</Text>
            <TouchableOpacity style={[styles.imagePicker, { borderColor: colors.cardBorder }]} onPress={pickImage}>
              {receiptImage ? (
                <Image source={{ uri: receiptImage }} style={styles.receiptPreview} />
              ) : (
                <View style={styles.pickerContent}>
                  <Ionicons name="image-outline" size={36} color={colors.textMuted} style={{ opacity: 0.5, marginBottom: 8 }} />
                  <Text style={[styles.imagePickerText, { color: colors.primary }]}>Tap to Upload Receipt</Text>
                </View>
              )}
            </TouchableOpacity>

            <SpringButton style={[styles.saveButton, { backgroundColor: colors.primary, shadowColor: colors.primary }]} onPress={handleSave}>
              <Text style={[styles.saveButtonText, { color: colors.text }]}>{isEditMode ? 'Save Changes' : 'Add Expense'}</Text>
            </SpringButton>

          </ScrollView>
        </Animated.View>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  linearContainer: {
    flex: 1,
  },
  safeArea: { flex: 1, backgroundColor: 'transparent' },
  container: { padding: 20, paddingBottom: 40 },
  label: { fontSize: FONTS.small, fontWeight: '600', marginTop: 20, marginBottom: SIZES.sm },
  amountInputWrapper: {
    borderBottomWidth: 2,
    marginBottom: 12,
  },
  amountInput: { 
    fontSize: 32, 
    fontWeight: '700', 
    paddingVertical: 10,
    letterSpacing: -1,
  },
  inputWrapper: {
    borderWidth: 1, 
    borderRadius: 14, 
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  input: { 
    fontSize: FONTS.p,
  },
  categoryContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 },
  categoryPill: { 
    paddingVertical: 10, 
    paddingHorizontal: 16, 
    borderRadius: 20, 
    borderWidth: 1, 
  },
  categoryPillActive: {},
  categoryText: { fontWeight: '600', fontSize: FONTS.small },
  splitToggleContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 },
  splitMembersContainer: { 
    marginTop: 12, 
    borderRadius: 16, 
    borderWidth: 1, 
    padding: 10, 
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
  },
  memberRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 12, borderBottomWidth: 1 },
  memberRowSelected: { backgroundColor: 'rgba(255, 255, 255, 0.02)' },
  checkboxContainer: { flexDirection: 'row', alignItems: 'center' },
  checkbox: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  checkmark: { fontSize: 12, fontWeight: '600' },
  memberName: { fontSize: FONTS.p },
  splitAmountText: { fontSize: FONTS.p, fontWeight: '600' },
  customAmountInput: { 
    borderWidth: 1, 
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderRadius: 8, 
    paddingHorizontal: 12, 
    paddingVertical: 8, 
    width: 90, 
    textAlign: 'right', 
    fontSize: FONTS.p,
  },
  imagePicker: { 
    backgroundColor: 'rgba(255, 255, 255, 0.02)', 
    borderWidth: 2, 
    borderStyle: 'dashed', 
    borderRadius: 16, 
    height: 150, 
    justifyContent: 'center', 
    alignItems: 'center', 
    overflow: 'hidden', 
    marginTop: 10,
  },
  pickerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  receiptPreview: { width: '100%', height: '100%', resizeMode: 'cover' },
  imagePickerText: { fontWeight: '600', fontSize: FONTS.small },
  saveButton: { 
    paddingVertical: 16, 
    borderRadius: 14, 
    alignItems: 'center', 
    marginTop: 40, 
    shadowOffset: { width: 0, height: 6 }, 
    shadowOpacity: 0.35, 
    shadowRadius: 12, 
    elevation: 6,
  },
  saveButtonText: { fontSize: 15, fontWeight: '700' },
  loadingMembersText: { padding: 12, fontStyle: 'italic', fontSize: FONTS.small },
});

export default AddExpenseScreen;
