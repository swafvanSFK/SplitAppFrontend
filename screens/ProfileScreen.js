import React, { useState, useContext, useRef, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, SafeAreaView, Alert, KeyboardAvoidingView, Platform, ScrollView, Animated, TouchableWithoutFeedback } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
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

const ProfileScreen = ({ navigation }) => {
  const { user, login, logout, activeGroup, setActiveGroup } = useContext(UserContext);
  const { colors, theme } = useContext(ThemeContext);
  const [name, setName] = useState(user?.name || '');
  const [adminName, setAdminName] = useState('Loading...');
  
  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;
  const nameGlow = useRef(new Animated.Value(0)).current;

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

    if (user) {
      setName(user.name);
    }
  }, [user]);

  useEffect(() => {
    const fetchAdminName = async () => {
      if (!activeGroup) return;
      if (activeGroup.admin_user_id === user?.id) {
        setAdminName(user.name + ' (You)');
        return;
      }
      
      // Try finding from activeGroup.Users
      const found = activeGroup.Users?.find(u => u.id === activeGroup.admin_user_id);
      if (found) {
        setAdminName(found.name);
        return;
      }

      // Or call API to get group members
      try {
        const response = await fetch(`${API_BASE_URL}/groups/${activeGroup.id}/users`);
        if (response.ok) {
          const data = await response.json();
          const adminObj = data.users?.find(u => u.id === activeGroup.admin_user_id);
          if (adminObj) {
            setAdminName(adminObj.name);
          } else {
            setAdminName('Unknown Admin');
          }
        } else {
          setAdminName('Unknown Admin');
        }
      } catch (err) {
        console.error('Failed to fetch group members:', err);
        setAdminName('Unknown Admin');
      }
    };

    fetchAdminName();
  }, [activeGroup, user]);

  const handleFocus = () => {
    Animated.timing(nameGlow, {
      toValue: 1,
      duration: 250,
      useNativeDriver: false,
    }).start();
  };

  const handleBlur = () => {
    Animated.timing(nameGlow, {
      toValue: 0,
      duration: 250,
      useNativeDriver: false,
    }).start();
  };

  const nameBorderColor = nameGlow.interpolate({
    inputRange: [0, 1],
    outputRange: [colors.cardBorder, colors.primary],
  });

  const handleUpdateName = async () => {
    if (!name.trim()) {
      Alert.alert("Error", "Username cannot be empty.");
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/auth/update`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, name: name.trim() })
      });

      const data = await response.json();
      if (response.ok) {
        login(data.user);
        Alert.alert("Success", "Username updated successfully!");
      } else {
        Alert.alert("Failed", data.error || "Could not update username.");
      }
    } catch (err) {
      console.error(err);
      Alert.alert("Error", "Network error occurred.");
    }
  };

  const handleDeleteRoom = () => {
    if (!activeGroup) return;

    Alert.alert(
      "Delete Room",
      `Are you sure you want to delete "${activeGroup.name}" and all its expenses? This action cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive",
          onPress: async () => {
            try {
              const response = await fetch(`${API_BASE_URL}/groups/${activeGroup.id}`, {
                method: 'DELETE',
                headers: { 
                  'Content-Type': 'application/json',
                  'x-user-id': user.id
                },
                body: JSON.stringify({ userId: user.id })
              });

              const data = await response.json();
              if (response.ok) {
                setActiveGroup(null);
                Alert.alert("Deleted", "Room deleted successfully.");
              } else {
                Alert.alert("Failed", data.error || "Could not delete room.");
              }
            } catch (err) {
              console.error(err);
              Alert.alert("Error", "Network error occurred.");
            }
          }
        }
      ]
    );
  };

  const isAdminOfActiveRoom = activeGroup && activeGroup.admin_user_id === user?.id;
  const gradientColors = theme === 'dark' ? ['#0F0C20', '#070913'] : ['#E0E7FF', '#F8FAFC'];

  if (!user) return null;

  return (
    <LinearGradient colors={gradientColors} style={styles.linearContainer}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
            <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }], width: '100%' }}>
              
              {/* Header */}
              <View style={styles.header}>
                <Text style={[styles.headerTitle, { color: colors.text }]}>Profile</Text>
              </View>

              {/* Profile Card */}
              <View style={[styles.profileHeaderCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                <View style={[styles.avatarContainer, { backgroundColor: theme === 'dark' ? 'rgba(139, 92, 246, 0.15)' : 'rgba(124, 58, 237, 0.12)' }]}>
                  <Ionicons name="person" size={38} color={colors.primary} />
                </View>
                <View style={styles.profileDetails}>
                  <Text style={[styles.profileName, { color: colors.text }]}>{user.name}</Text>
                  <Text style={[styles.profileEmail, { color: colors.textLight }]}>{user.email}</Text>
                </View>
              </View>

              {/* Edit Username form */}
              <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Change User Name</Text>
                <Animated.View style={[styles.inputWrapper, { borderColor: nameBorderColor }]}>
                  <TextInput 
                    style={[styles.input, { color: colors.text }]} 
                    placeholder="Enter Username" 
                    placeholderTextColor={colors.textMuted}
                    value={name}
                    onChangeText={setName}
                    onFocus={handleFocus}
                    onBlur={handleBlur}
                  />
                </Animated.View>
                <SpringButton style={[styles.saveButton, { backgroundColor: colors.primary, shadowColor: colors.primary }]} onPress={handleUpdateName}>
                  <Text style={[styles.saveButtonText, { color: colors.text }]}>Save Changes</Text>
                </SpringButton>
              </View>

              {/* Admin Panel / Active Room info */}
              {activeGroup ? (
                isAdminOfActiveRoom ? (
                  <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>Room Administration</Text>
                    <Text style={[styles.sectionSubtitle, { color: colors.textLight }]}>
                      Active Room: <Text style={{ fontWeight: '600', color: colors.text }}>{activeGroup.name}</Text>
                    </Text>
                    <Text style={[styles.sectionSubtitle, { color: colors.textLight, marginTop: 4 }]}>
                      Room Admin: <Text style={{ fontWeight: '600', color: colors.primary }}>{adminName}</Text>
                    </Text>
                    <Text style={[styles.infoText, { color: colors.textMuted, marginTop: 8 }]}>
                      As the room admin, you can delete this room entirely. This will erase all history and expenses.
                    </Text>
                    <SpringButton style={[styles.deleteButton, { backgroundColor: 'rgba(239, 68, 68, 0.1)', borderColor: 'rgba(239, 68, 68, 0.25)' }]} onPress={handleDeleteRoom}>
                      <Ionicons name="trash-outline" size={16} color="#EF4444" style={{ marginRight: 6 }} />
                      <Text style={styles.deleteButtonText}>Delete Room</Text>
                    </SpringButton>
                  </View>
                ) : (
                  <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>Active Room Info</Text>
                    <Text style={[styles.sectionSubtitle, { color: colors.textLight }]}>
                      Active Room: <Text style={{ fontWeight: '600', color: colors.text }}>{activeGroup.name}</Text>
                    </Text>
                    <Text style={[styles.sectionSubtitle, { color: colors.textLight, marginTop: 4 }]}>
                      Room Admin: <Text style={{ fontWeight: '600', color: colors.primary }}>{adminName}</Text>
                    </Text>
                    <Text style={[styles.infoText, { color: colors.textMuted, marginTop: 8 }]}>
                      Only the designated Room Admin has edit and delete permissions for this room.
                    </Text>
                  </View>
                )
              ) : null}

              {/* Log Out Button */}
              <SpringButton onPress={logout} style={styles.logoutButton}>
                <Ionicons name="log-out-outline" size={18} color="#EF4444" style={{ marginRight: 8 }} />
                <Text style={styles.logoutText}>Log Out</Text>
              </SpringButton>

            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  linearContainer: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  scrollContainer: {
    padding: 20,
    paddingBottom: 110,
  },
  header: {
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  profileHeaderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 4,
  },
  avatarContainer: {
    width: 68,
    height: 68,
    borderRadius: RADIUS.lg,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  profileDetails: {
    flex: 1,
  },
  profileName: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  profileEmail: {
    fontSize: FONTS.small,
    fontWeight: '500',
  },
  section: {
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 4,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 16,
    letterSpacing: -0.2,
  },
  sectionSubtitle: {
    fontSize: FONTS.small,
    fontWeight: '500',
    marginBottom: 8,
  },
  infoText: {
    fontSize: FONTS.small - 1,
    lineHeight: 16,
    marginBottom: 16,
  },
  inputWrapper: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 14,
  },
  input: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: FONTS.small,
  },
  saveButton: {
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  saveButtonText: {
    fontWeight: '600',
    fontSize: FONTS.small,
  },
  deleteButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  deleteButtonText: {
    color: '#EF4444',
    fontWeight: '600',
    fontSize: FONTS.small,
  },
  logoutButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 14,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.25)',
    marginTop: 10,
  },
  logoutText: {
    color: '#EF4444',
    fontWeight: '600',
    fontSize: FONTS.small,
  },
});

export default ProfileScreen;
