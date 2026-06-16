import React, { useContext } from 'react';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { UserProvider, UserContext } from './contexts/UserContext';

import DashboardScreen from './screens/DashboardScreen';
import AddExpenseScreen from './screens/AddExpenseScreen';
import SettlementsScreen from './screens/SettlementsScreen';
import GroupsScreen from './screens/GroupsScreen';
import LoginScreen from './screens/LoginScreen';
import RegisterScreen from './screens/RegisterScreen';
import ActivityFeedScreen from './screens/ActivityFeedScreen';

const Stack = createNativeStackNavigator();

function NavigationWrapper() {
  const { user, loading } = useContext(UserContext);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#7C3AED" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator>
        {user ? (
          // Main App Stack
          <>
            <Stack.Screen 
              name="Dashboard" 
              component={DashboardScreen} 
              options={{ headerShown: false }} 
            />
            <Stack.Screen 
              name="Groups" 
              component={GroupsScreen} 
              options={{ title: 'My Rooms', headerBackTitle: 'Back' }} 
            />
            <Stack.Screen 
              name="AddExpense" 
              component={AddExpenseScreen} 
              options={{ title: 'New Expense', headerBackTitle: 'Back' }} 
            />
            <Stack.Screen 
              name="Settlements" 
              component={SettlementsScreen} 
              options={{ title: 'Settlements', headerBackTitle: 'Back' }} 
            />
            <Stack.Screen 
              name="ActivityFeed" 
              component={ActivityFeedScreen} 
              options={{ title: 'Activity', headerBackTitle: 'Back' }} 
            />
          </>
        ) : (
          // Auth Stack
          <>
            <Stack.Screen 
              name="Login" 
              component={LoginScreen} 
              options={{ headerShown: false }} 
            />
            <Stack.Screen 
              name="Register" 
              component={RegisterScreen} 
              options={{ headerShown: false }} 
            />
          </>
        )}
      </Stack.Navigator>
      <StatusBar style="auto" />
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
});

export default function App() {
  return (
    <UserProvider>
      <NavigationWrapper />
    </UserProvider>
  );
}

