import React, { useContext, useEffect } from 'react';
import { ActivityIndicator, View, StyleSheet, Platform, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { UserProvider, UserContext } from './contexts/UserContext';
import { ThemeProvider, ThemeContext } from './contexts/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import { API_BASE_URL } from './utils/api';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

import DashboardScreen from './screens/DashboardScreen';
import AddExpenseScreen from './screens/AddExpenseScreen';
import SettlementsScreen from './screens/SettlementsScreen';
import GroupsScreen from './screens/GroupsScreen';
import LoginScreen from './screens/LoginScreen';
import RegisterScreen from './screens/RegisterScreen';
import ActivityFeedScreen from './screens/ActivityFeedScreen';
import ProfileScreen from './screens/ProfileScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabNavigator() {
  const { colors, theme } = useContext(ThemeContext);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;
          if (route.name === 'Home') {
            iconName = focused ? 'wallet' : 'wallet-outline';
          } else if (route.name === 'Settlements') {
            iconName = focused ? 'cash' : 'cash-outline';
          } else if (route.name === 'Activity') {
            iconName = focused ? 'time' : 'time-outline';
          } else if (route.name === 'Rooms') {
            iconName = focused ? 'people' : 'people-outline';
          } else if (route.name === 'User') {
            iconName = focused ? 'person' : 'person-outline';
          }
          return <Ionicons name={iconName} size={size - 2} color={color} />;
        },
        tabBarStyle: {
          backgroundColor: theme === 'dark' ? 'rgba(18, 24, 43, 0.95)' : 'rgba(255, 255, 255, 0.95)',
          borderTopWidth: 1,
          borderTopColor: colors.cardBorder,
          height: Platform.OS === 'ios' ? 88 : 68,
          paddingBottom: Platform.OS === 'ios' ? 28 : 12,
          paddingTop: 10,
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          elevation: 10,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.12,
          shadowRadius: 16,
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
        },
        headerShown: false,
      })}
    >
      <Tab.Screen name="Home" component={DashboardScreen} options={{ title: 'Home' }} />
      <Tab.Screen name="Rooms" component={GroupsScreen} options={{ title: 'Rooms' }} />
      <Tab.Screen name="Settlements" component={SettlementsScreen} options={{ title: 'Settlement' }} />
      <Tab.Screen name="Activity" component={ActivityFeedScreen} options={{ title: 'History' }} />
      <Tab.Screen name="User" component={ProfileScreen} options={{ title: 'User' }} />
    </Tab.Navigator>
  );
}

function NavigationWrapper() {
  const { user, loading } = useContext(UserContext);
  const { colors, theme } = useContext(ThemeContext);

  const registerForPushNotifications = async () => {
    if (Platform.OS === 'web') return;
    try {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      if (finalStatus !== 'granted') {
        console.log('Failed to get push token for push notification!');
        return;
      }

      let token;
      try {
        token = (await Notifications.getExpoPushTokenAsync()).data;
      } catch (err) {
        console.warn('Expo push token lookup failed: ', err.message);
      }

      if (token && user) {
        await fetch(`${API_BASE_URL}/notifications/token`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: user.id, token })
        });
        console.log('Registered device push token: ', token);
      }
    } catch (error) {
      console.warn('Failed to register push token: ', error);
    }
  };

  useEffect(() => {
    if (user) {
      registerForPushNotifications();

      const notificationListener = Notifications.addNotificationReceivedListener(notification => {
        const { title, body } = notification.request.content;
        Alert.alert(title || "Update", body || "Something changed in your room.");
      });

      const responseListener = Notifications.addNotificationResponseReceivedListener(response => {
        console.log('Tapped on push notification:', response);
      });

      return () => {
        notificationListener.remove();
        responseListener.remove();
      };
    }
  }, [user]);

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const NavigationTheme = {
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      primary: colors.primary,
      background: colors.background,
      card: theme === 'dark' ? '#0C1122' : '#FFFFFF',
      text: colors.text,
      border: colors.cardBorder,
      notification: colors.primary,
    },
  };

  return (
    <NavigationContainer theme={NavigationTheme}>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          headerTitleStyle: { fontWeight: '700' },
          headerShadowVisible: false,
        }}
      >
        {user ? (
          // Main App Stack
          <>
            <Stack.Screen 
              name="Main" 
              component={MainTabNavigator} 
              options={{ headerShown: false }} 
            />
            <Stack.Screen 
              name="AddExpense" 
              component={AddExpenseScreen} 
              options={{ 
                title: 'New Expense', 
                headerBackTitle: 'Back',
                presentation: 'modal',
                headerShown: true,
                headerStyle: { backgroundColor: theme === 'dark' ? '#0F1225' : '#FFFFFF' },
              }} 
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
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default function App() {
  return (
    <UserProvider>
      <ThemeProvider>
        <NavigationWrapper />
      </ThemeProvider>
    </UserProvider>
  );
}
