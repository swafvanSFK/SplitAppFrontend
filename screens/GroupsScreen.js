import React, { useState, useEffect, useContext } from 'react';
import { View, Text, StyleSheet, SafeAreaView, FlatList, TouchableOpacity, TextInput, ActivityIndicator, Alert, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { API_BASE_URL } from '../utils/api';
import { UserContext } from '../contexts/UserContext';
import { COLORS, SIZES, FONTS, RADIUS } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';
const GroupsScreen = ({ navigation }) => {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newGroupName, setNewGroupName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  const { user, logout } = useContext(UserContext);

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
        setNewGroupName('');
        fetchGroups();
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
      
      const data = await response.json();
      if (response.ok) {
        setInviteCode('');
        fetchGroups();
        setModalVisible(false);
        Alert.alert("Success", "Joined room successfully!");
      } else {
        Alert.alert("Error", data.error || "Failed to join room");
      }
    } catch (error) {
      console.error('Error joining group:', error);
    }
  };

  const selectGroup = (group) => {
    navigation.navigate('Dashboard', { activeGroup: group });
  };

  const copyToClipboard = async (code, groupId) => {
    await Clipboard.setStringAsync(code);
    setCopiedId(groupId);
    setTimeout(() => {
      setCopiedId(null);
    }, 2000);
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity style={styles.groupCard} onPress={() => selectGroup(item)}>
      <Text style={styles.groupName}>{item.name}</Text>
      <View style={{flexDirection: 'row', alignItems: 'center'}}>
        <Text style={styles.inviteCode}>Invite Code: <Text style={styles.bold}>{item.invite_code}</Text></Text>
        <TouchableOpacity onPress={() => copyToClipboard(item.invite_code, item.id)} style={{ padding: 6 }}>
          <Ionicons 
            name={copiedId === item.id ? "checkmark-circle" : "copy-outline"} 
            size={20} 
            color={copiedId === item.id ? "#10B981" : COLORS.primary} 
          />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        
        <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20}}>
          <Text style={{fontSize: 24, fontWeight: 'bold'}}>Settings</Text>
          <TouchableOpacity onPress={logout} style={{padding: 8, backgroundColor: '#FCE8E6', borderRadius: 8}}>
            <Text style={{color: '#D93025', fontWeight: 'bold'}}>Log Out</Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.sectionTitle, { marginTop: 10, fontSize: 20 }]}>My Rooms</Text>
        {loading ? (
          <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 40 }} />
        ) : (
          <FlatList
            data={groups}
            keyExtractor={item => item.id}
            renderItem={renderItem}
            contentContainerStyle={styles.listContainer}
            ListEmptyComponent={<Text style={styles.emptyText}>You are not in any rooms yet.</Text>}
          />
        )}

        <TouchableOpacity style={styles.fab} onPress={() => setModalVisible(true)}>
          <Text style={styles.fabIcon}>+</Text>
        </TouchableOpacity>

        <Modal visible={modalVisible} animationType="slide" transparent={true}>
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Add a Room</Text>
                <TouchableOpacity onPress={() => setModalVisible(false)}>
                  <Text style={styles.closeText}>Close</Text>
                </TouchableOpacity>
              </View>

              {/* Create Group Section */}
              <View style={styles.section}>
                <Text style={styles.sectionSubtitle}>Create a new room</Text>
                <View style={styles.inputRow}>
                  <TextInput 
                    style={styles.input} 
                    placeholder="e.g. Beach House" 
                    value={newGroupName}
                    onChangeText={setNewGroupName}
                  />
                  <TouchableOpacity style={styles.actionButton} onPress={handleCreateGroup}>
                    <Text style={styles.actionButtonText}>Create</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Join Group Section */}
              <View style={styles.section}>
                <Text style={styles.sectionSubtitle}>Join existing room</Text>
                <View style={styles.inputRow}>
                  <TextInput 
                    style={styles.input} 
                    placeholder="Enter Invite Code" 
                    value={inviteCode}
                    onChangeText={setInviteCode}
                    autoCapitalize="characters"
                  />
                  <TouchableOpacity style={styles.actionButton} onPress={handleJoinGroup}>
                    <Text style={styles.actionButtonText}>Join</Text>
                  </TouchableOpacity>
                </View>
              </View>

            </View>
          </KeyboardAvoidingView>
        </Modal>

      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    flex: 1,
    padding: 20,
  },
  section: {
    backgroundColor: COLORS.card,
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#E8EAED',
  },
  sectionTitle: {
    fontSize: FONTS.p,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 12,
  },
  sectionSubtitle: {
    fontSize: FONTS.small,
    fontWeight: '600',
    color: COLORS.textLight,
    marginBottom: 8,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 10,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E8EAED',
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: FONTS.small,
  },
  actionButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    justifyContent: 'center',
    borderRadius: RADIUS.sm,
  },
  actionButtonText: {
    color: COLORS.card,
    fontWeight: 'bold',
  },
  listContainer: {
    paddingBottom: 20,
    paddingTop: 10,
  },
  groupCard: {
    backgroundColor: COLORS.card,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#E8EAED',
  },
  groupName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 4,
  },
  inviteCode: {
    fontSize: FONTS.small,
    color: COLORS.textLight,
  },
  bold: {
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  emptyText: {
    fontSize: FONTS.small,
    color: COLORS.textMuted,
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 20,
  },
  copyButton: {
    backgroundColor: '#F1F3F4',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  copyButtonText: {
    color: COLORS.primary,
    fontWeight: 'bold',
    fontSize: 12,
  },
  fab: {
    position: 'absolute',
    bottom: 30,
    right: 30,
    backgroundColor: COLORS.primary,
    width: 60,
    height: 60,
    borderRadius: RADIUS.round,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  fabIcon: {
    fontSize: FONTS.h1,
    color: COLORS.card,
    fontWeight: '300',
    marginTop: -2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.background,
    padding: 24,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    minHeight: 400,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: FONTS.h2,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  closeText: {
    fontSize: FONTS.p,
    color: COLORS.primary,
    fontWeight: 'bold',
  }
});

export default GroupsScreen;
