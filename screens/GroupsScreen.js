import React, { useState, useEffect, useContext, useRef } from 'react';
import { View, Text, StyleSheet, SafeAreaView, FlatList, TouchableOpacity, TextInput, ActivityIndicator, Alert, Modal, KeyboardAvoidingView, Platform, Animated, TouchableWithoutFeedback } from 'react-native';
import * as Clipboard from 'expo-clipboard';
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

const getInitials = (name) => {
  if (!name) return '?';
  const parts = name.trim().split(' ');
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
};

const getAvatarColor = (name) => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const colorsList = [
    '#EC4899', // Pink
    '#F59E0B', // Amber
    '#10B981', // Emerald
    '#3B82F6', // Blue
    '#6366F1', // Indigo
    '#8B5CF6', // Purple
    '#EF4444', // Red
    '#06B6D4', // Cyan
  ];
  const index = Math.abs(hash) % colorsList.length;
  return colorsList[index];
};

const AnimatedGroupCard = ({ item, onPress, copyToClipboard, copiedId, onEditPress }) => {
  const { colors, theme } = useContext(ThemeContext);
  const { user, activeGroup } = useContext(UserContext);
  const [membersExpanded, setMembersExpanded] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 450,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 450,
        useNativeDriver: true,
      })
    ]).start();
  }, []);

  const isAdmin = user && item.admin_user_id === user.id;
  const isActive = activeGroup && activeGroup.id === item.id;
  const members = item.Users || [];
  const displayMembers = members.slice(0, members.length > 3 ? 2 : 3);
  const remainingCount = members.length - displayMembers.length;

  return (
    <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
      <View style={[styles.groupCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        
        {/* Card Header Row with Home Icon on Left, Text Details (Name + Active members) stacked vertically next to it */}
        <View style={styles.cardHeaderRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
            {/* Home Icon Container */}
            <View style={[styles.homeIconContainer, { backgroundColor: 'rgba(139, 92, 246, 0.15)', marginRight: 12 }]}>
              <Ionicons name="home" size={22} color="#8B5CF6" />
            </View>
            
            {/* Text details stacked vertically */}
            <View style={{ flex: 1 }}>
              <Text style={[styles.groupCardTitle, { color: colors.text, marginBottom: 2 }]} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={[styles.groupCardSubtitle, { color: colors.textMuted, marginBottom: 0 }]}>
                {members.length} {members.length === 1 ? 'Active' : 'Active'}
              </Text>
            </View>
          </View>
          
          {/* Top Right Actions & Indicators */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {isActive && (
              <View style={[styles.topRightActiveBadge, { backgroundColor: 'rgba(16, 185, 129, 0.15)', borderColor: 'rgba(16, 185, 129, 0.3)' }]}>
                <Ionicons name="checkmark-circle" size={10} color="#10B981" style={{ marginRight: 3 }} />
                <Text style={styles.topRightActiveBadgeText}>Active</Text>
              </View>
            )}
            {isAdmin && (
              <TouchableOpacity onPress={() => onEditPress(item)} style={styles.editButton}>
                <Ionicons name="pencil-outline" size={18} color={colors.primary} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Avatar Stack Row (Below the header details) */}
        {members.length > 0 && (
          <View style={[styles.avatarRowContainer, { marginBottom: (membersExpanded || isAdmin) ? 14 : 0 }]}>
            <TouchableOpacity 
              style={styles.avatarStackTouchable} 
              onPress={() => setMembersExpanded(!membersExpanded)}
              activeOpacity={0.7}
            >
              <View style={styles.avatarStack}>
                {displayMembers.map((member, index) => {
                  const initials = getInitials(member.name);
                  const bgColor = getAvatarColor(member.name);
                  return (
                    <View 
                      key={member.id || index} 
                      style={[
                        styles.avatarCircle, 
                        { 
                          backgroundColor: bgColor, 
                          borderColor: colors.card,
                          marginLeft: index === 0 ? 0 : -10,
                          zIndex: 10 - index
                        }
                      ]}
                    >
                      <Text style={styles.avatarText}>{initials}</Text>
                    </View>
                  );
                })}
                {remainingCount > 0 && (
                  <View 
                    style={[
                      styles.avatarCircle, 
                      styles.avatarMore, 
                      { 
                        backgroundColor: theme === 'dark' ? '#1E293B' : '#E2E8F0', 
                        borderColor: colors.card,
                        marginLeft: -10,
                        zIndex: 0
                      }
                    ]}
                  >
                    <Text style={[styles.avatarMoreText, { color: colors.textMuted }]}>+{remainingCount}</Text>
                  </View>
                )}
              </View>
              <View style={styles.expandLabelRow}>
                <Text style={[styles.expandHintText, { color: colors.textMuted }]}>
                  {membersExpanded ? 'Hide names' : 'Show names'}
                </Text>
                <Ionicons 
                  name={membersExpanded ? "chevron-up" : "chevron-down"} 
                  size={12} 
                  color={colors.textMuted} 
                  style={{ marginLeft: 2 }}
                />
              </View>
            </TouchableOpacity>
          </View>
        )}

        {/* Expanded Members Names List */}
        {membersExpanded && (
          <View style={[
            styles.expandedMembersList, 
            { 
              backgroundColor: theme === 'dark' ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)', 
              borderColor: colors.cardBorder,
              marginBottom: isAdmin ? 10 : 0
            }
          ]}>
            {members.map((member, idx) => {
              const isMemberAdmin = member.id === item.admin_user_id;
              return (
                <View key={member.id || idx} style={styles.expandedMemberRow}>
                  <View style={[styles.memberStatusDot, { backgroundColor: isMemberAdmin ? '#F59E0B' : '#10B981' }]} />
                  <Text style={[styles.expandedMemberName, { color: colors.text }]} numberOfLines={1}>
                    {member.name}
                    {member.id === user?.id ? ' (You)' : ''}
                  </Text>
                  {isMemberAdmin && (
                    <View style={[styles.adminBadge, { backgroundColor: 'rgba(245, 158, 11, 0.12)' }]}>
                      <Ionicons name="shield-checkmark" size={10} color="#F59E0B" style={{ marginRight: 2 }} />
                      <Text style={styles.adminBadgeText}>Admin</Text>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}

        {/* Invite Code Block (Only for Admin, and tightly conditional so no empty space) */}
        {isAdmin && (
          <View style={[styles.inviteCodeContainer, { borderTopColor: colors.cardBorder }]}>
            <Text style={[styles.inviteCode, { color: colors.textLight }]}>
              Invite Code: <Text style={styles.bold}>{item.invite_code}</Text>
            </Text>
            <TouchableOpacity 
              onPress={() => copyToClipboard(item.invite_code, item.id)} 
              style={[styles.copyIconWrapper, { backgroundColor: theme === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(15, 23, 42, 0.03)' }]}
            >
              <Ionicons 
                name={copiedId === item.id ? "checkmark-circle" : "copy-outline"} 
                size={18} 
                color={copiedId === item.id ? colors.positive : colors.primary} 
              />
            </TouchableOpacity>
          </View>
        )}

        {/* Action Button Footer Block */}
        {!isActive && (
          <View style={styles.cardFooter}>
            <TouchableOpacity 
              style={[styles.openRoomButton, { backgroundColor: colors.primary }]} 
              onPress={onPress}
              activeOpacity={0.8}
            >
              <Text style={styles.openRoomButtonText}>Open Room</Text>
              <Ionicons name="arrow-forward" size={14} color="#FFFFFF" style={{ marginLeft: 6 }} />
            </TouchableOpacity>
          </View>
        )}

      </View>
    </Animated.View>
  );
};

const GroupsScreen = ({ navigation }) => {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newGroupName, setNewGroupName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  // Rename Room State
  const [renameModalVisible, setRenameModalVisible] = useState(false);
  const [selectedGroupToRename, setSelectedGroupToRename] = useState(null);
  const [renamedRoomName, setRenamedRoomName] = useState('');

  const { user, activeGroup, setActiveGroup } = useContext(UserContext);
  const { colors, theme } = useContext(ThemeContext);

  // Screen entrance transitions
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  const fetchGroups = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/groups/user/${user.id}`);
      const json = await response.json();
      setGroups(json.groups || []);
    } catch (error) {
      console.error('Failed to fetch groups:', error);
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

    const unsubscribe = navigation.addListener('focus', () => {
      fetchGroups();
    });
    return unsubscribe;
  }, [navigation]);

  const handleCreateGroup = async () => {
    if (!newGroupName.trim()) return;
    try {
      const response = await fetch(`${API_BASE_URL}/groups`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newGroupName, user_id: user.id })
      });
      if (response.ok) {
        const json = await response.json();
        setNewGroupName('');
        fetchGroups();
        if (!activeGroup) {
          setActiveGroup(json.group);
        }
        setModalVisible(false);
        Alert.alert("Success", "Room created successfully!");
      }
    } catch (error) {
      console.error('Error creating group:', error);
    }
  };

  const handleJoinGroup = async () => {
    if (!inviteCode.trim()) return;
    try {
      const response = await fetch(`${API_BASE_URL}/groups/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invite_code: inviteCode, user_id: user.id })
      });
      
      const json = await response.json();
      if (response.ok) {
        setInviteCode('');
        fetchGroups();
        if (!activeGroup) {
          setActiveGroup(json.group);
        }
        setModalVisible(false);
        Alert.alert("Success", "Joined room successfully!");
      } else {
        Alert.alert("Error", json.error || "Failed to join room");
      }
    } catch (error) {
      console.error('Error joining group:', error);
    }
  };

  const handleRenamePress = (group) => {
    setSelectedGroupToRename(group);
    setRenamedRoomName(group.name);
    setRenameModalVisible(true);
  };

  const submitRename = async () => {
    if (!renamedRoomName.trim()) return;
    try {
      const response = await fetch(`${API_BASE_URL}/groups/${selectedGroupToRename.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: renamedRoomName.trim(), userId: user.id })
      });

      const json = await response.json();
      if (response.ok) {
        setRenameModalVisible(false);
        fetchGroups();
        if (activeGroup && activeGroup.id === selectedGroupToRename.id) {
          setActiveGroup(json.group);
        }
        Alert.alert("Success", "Room renamed successfully!");
      } else {
        Alert.alert("Error", json.error || "Failed to rename room");
      }
    } catch (error) {
      console.error('Error renaming group:', error);
      Alert.alert("Error", "Network error occurred.");
    }
  };

  const selectGroup = (group) => {
    setActiveGroup(group);
    navigation.navigate('Home');
  };

  const copyToClipboard = async (code, groupId) => {
    await Clipboard.setStringAsync(code);
    setCopiedId(groupId);
    setTimeout(() => {
      setCopiedId(null);
    }, 2000);
  };

  const gradientColors = theme === 'dark' ? ['#0F0C20', '#070913'] : ['#E0E7FF', '#F8FAFC'];

  return (
    <LinearGradient colors={gradientColors} style={styles.linearContainer}>
      <SafeAreaView style={styles.safeArea}>
        <Animated.View style={[styles.container, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          
          {/* Header */}
          <View style={styles.header}>
            <Text style={[styles.headerTitle, { color: colors.text }]}>Rooms</Text>
          </View>

          {loading ? (
            <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
          ) : (
            <FlatList
              data={groups}
              keyExtractor={item => item.id}
              renderItem={({ item }) => (
                <AnimatedGroupCard 
                  item={item} 
                  onPress={() => selectGroup(item)} 
                  copyToClipboard={copyToClipboard} 
                  copiedId={copiedId} 
                  onEditPress={handleRenamePress}
                />
              )}
              contentContainerStyle={styles.listContainer}
              ListEmptyComponent={<Text style={[styles.emptyText, { color: colors.textMuted }]}>You are not in any rooms yet.</Text>}
            />
          )}

          {/* Floating Add Room Button */}
          <SpringButton style={[styles.fab, { backgroundColor: colors.primary, shadowColor: colors.primary }]} onPress={() => setModalVisible(true)}>
            <Text style={[styles.fabIcon, { color: colors.text }]}>+</Text>
          </SpringButton>

          {/* Create/Join Modal bottom sheet */}
          <Modal visible={modalVisible} animationType="slide" transparent={true}>
            <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.modalOverlay}>
              <View style={[
                styles.modalContent, 
                { 
                  backgroundColor: theme === 'dark' ? '#0F1225' : '#FFFFFF', 
                  borderColor: colors.cardBorder,
                  minHeight: 380
                }
              ]}>
                <View style={styles.modalHeader}>
                  <Text style={[styles.modalTitle, { color: colors.text }]}>Add a Room</Text>
                  <TouchableOpacity onPress={() => setModalVisible(false)} style={[styles.closeButton, { backgroundColor: theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(15, 23, 42, 0.04)' }]}>
                    <Text style={[styles.closeText, { color: colors.primary }]}>Close</Text>
                  </TouchableOpacity>
                </View>

                {/* Create Group Section */}
                <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                  <Text style={[styles.sectionSubtitle, { color: colors.textLight }]}>Create a new room</Text>
                  <View style={styles.inputRow}>
                    <TextInput 
                      style={[styles.input, { borderColor: colors.cardBorder, color: colors.text }]} 
                      placeholder="e.g. Beach House" 
                      placeholderTextColor={colors.textMuted}
                      value={newGroupName}
                      onChangeText={setNewGroupName}
                    />
                    <SpringButton style={[styles.actionButton, { backgroundColor: colors.primary, shadowColor: colors.primary }]} onPress={handleCreateGroup}>
                      <Text style={[styles.actionButtonText, { color: colors.text }]}>Create</Text>
                    </SpringButton>
                  </View>
                </View>

                {/* Join Group Section */}
                <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                  <Text style={[styles.sectionSubtitle, { color: colors.textLight }]}>Join existing room</Text>
                  <View style={styles.inputRow}>
                    <TextInput 
                      style={[styles.input, { borderColor: colors.cardBorder, color: colors.text }]} 
                      placeholder="Enter Invite Code" 
                      placeholderTextColor={colors.textMuted}
                      value={inviteCode}
                      onChangeText={setInviteCode}
                      autoCapitalize="characters"
                    />
                    <SpringButton style={[styles.actionButton, { backgroundColor: colors.primary, shadowColor: colors.primary }]} onPress={handleJoinGroup}>
                      <Text style={[styles.actionButtonText, { color: colors.text }]}>Join</Text>
                    </SpringButton>
                  </View>
                </View>

              </View>
            </KeyboardAvoidingView>
          </Modal>

          {/* Rename Room Modal bottom sheet */}
          <Modal visible={renameModalVisible} animationType="slide" transparent={true}>
            <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.modalOverlay}>
              <View style={[styles.modalContent, { backgroundColor: theme === 'dark' ? '#0F1225' : '#FFFFFF', borderColor: colors.cardBorder, minHeight: 220 }]}>
                <View style={styles.modalHeader}>
                  <Text style={[styles.modalTitle, { color: colors.text }]}>Rename Room</Text>
                  <TouchableOpacity onPress={() => setRenameModalVisible(false)} style={[styles.closeButton, { backgroundColor: theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(15, 23, 42, 0.04)' }]}>
                    <Text style={[styles.closeText, { color: colors.primary }]}>Cancel</Text>
                  </TouchableOpacity>
                </View>

                <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                  <Text style={[styles.sectionSubtitle, { color: colors.textLight }]}>Enter new room name</Text>
                  <View style={styles.inputRow}>
                    <TextInput 
                      style={[styles.input, { borderColor: colors.cardBorder, color: colors.text }]} 
                      placeholder="e.g. Apartment 101" 
                      placeholderTextColor={colors.textMuted}
                      value={renamedRoomName}
                      onChangeText={setRenamedRoomName}
                    />
                    <SpringButton style={[styles.actionButton, { backgroundColor: colors.primary, shadowColor: colors.primary }]} onPress={submitRename}>
                      <Text style={[styles.actionButtonText, { color: colors.text }]}>Save</Text>
                    </SpringButton>
                  </View>
                </View>
              </View>
            </KeyboardAvoidingView>
          </Modal>

        </Animated.View>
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
  container: {
    flex: 1,
    padding: 20,
  },
  header: {
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  section: {
    padding: 18,
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 16,
    letterSpacing: -0.3,
  },
  sectionSubtitle: {
    fontSize: FONTS.small,
    fontWeight: '500',
    marginBottom: 10,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 10,
  },
  input: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: FONTS.small,
  },
  actionButton: {
    paddingHorizontal: 20,
    justifyContent: 'center',
    borderRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 3,
  },
  actionButtonText: {
    fontWeight: '600',
    fontSize: FONTS.small,
  },
  listContainer: {
    paddingBottom: 110, // clear of absolute bottom tab bar
  },
  groupCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 14,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
  groupName: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 6,
  },
  inviteCode: {
    fontSize: FONTS.small,
    fontWeight: '500',
  },
  bold: {
    fontWeight: '500',
    color: '#8B5CF6',
  },
  copyIconWrapper: {
    padding: 6,
    borderRadius: 8,
  },
  emptyText: {
    fontSize: FONTS.small,
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 40,
  },
  fab: {
    position: 'absolute',
    bottom: 96, // Elevated FAB above tab bar
    right: 24,
    width: 60,
    height: 60,
    borderRadius: RADIUS.round,
    justifyContent: 'center',
    alignItems: 'center',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
    zIndex: 10,
  },
  fabIcon: {
    fontSize: 28,
    fontWeight: '300',
    marginTop: -3,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(7, 9, 19, 0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    padding: 24,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    minHeight: 380,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  closeButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  closeText: {
    fontSize: FONTS.small,
    fontWeight: '500',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  homeIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  editButton: {
    padding: 8,
  },
  groupCardTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 2,
    letterSpacing: -0.2,
  },
  groupCardSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 16,
  },
  avatarRowContainer: {
    marginBottom: 14,
  },
  avatarStackTouchable: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarStack: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  avatarMore: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarMoreText: {
    fontSize: 11,
    fontWeight: '600',
  },
  expandLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  expandHintText: {
    fontSize: 11,
    fontWeight: '600',
  },
  expandedMembersList: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    gap: 8,
  },
  expandedMemberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
  },
  memberStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 8,
  },
  expandedMemberName: {
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
  },
  adminBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  adminBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#F59E0B',
  },
  inviteCodeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 12,
  },
  cardFooter: {
    marginTop: 4,
  },
  activeBadgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  activeBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  openRoomButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 2,
  },
  openRoomButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  topRightActiveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  topRightActiveBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#10B981',
  }
});

export default GroupsScreen;
