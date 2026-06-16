import React, { useState, useContext } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView, Alert, KeyboardAvoidingView, Platform, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as AppleAuthentication from 'expo-apple-authentication';
import { API_BASE_URL } from '../utils/api';
import { UserContext } from '../contexts/UserContext';
import { COLORS, SIZES, FONTS, RADIUS } from '../constants/theme';

let GoogleSignin;
try {
  const GoogleSigninModule = require('@react-native-google-signin/google-signin');
  GoogleSignin = GoogleSigninModule.GoogleSignin;
  if (GoogleSignin) {
    GoogleSignin.configure({
      webClientId: '450688025638-3t0jaj26q7erq9hq7itnaqsj5frg1jgj.apps.googleusercontent.com',
    });
  }
} catch (error) {
  console.warn('Google Sign-In is not supported in this client environment.');
}
const LoginScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login } = useContext(UserContext);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (response.ok) {
        login(data.user);
      } else {
        Alert.alert('Login Failed', data.error || 'Invalid credentials');
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Network error. Make sure your backend is running!');
    }
  };

  const handleGoogleLogin = async () => {
    try {
      if (!GoogleSignin) {
        throw new Error('Google Sign-In is not supported in this client environment.');
      }
      await GoogleSignin.hasPlayServices();
      const userInfo = await GoogleSignin.signIn();
      const idToken = userInfo.data.idToken;
      await sendSocialLoginToBackend({ idToken, provider: 'google' });
    } catch (error) {
      console.warn('Google Sign-In failed or not configured:', error);
      if (__DEV__) {
        Alert.alert(
          'Simulate Google Login',
          'Google Sign-in keys are not configured yet. Would you like to simulate a successful Google sign-in for testing?',
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'Simulate Safwan (Google)', 
              onPress: () => sendSocialLoginToBackend({ 
                idToken: 'mock-google-safwan', 
                provider: 'google', 
                mockProfile: { email: 'safwan.google@example.com', name: 'Safwan Google' } 
              }) 
            },
            { 
              text: 'Simulate Alex (Google)', 
              onPress: () => sendSocialLoginToBackend({ 
                idToken: 'mock-google-alex', 
                provider: 'google', 
                mockProfile: { email: 'alex.google@example.com', name: 'Alex Google' } 
              }) 
            }
          ]
        );
      } else {
        Alert.alert('Login Failed', 'Google authentication is currently unavailable.');
      }
    }
  };

  const handleAppleLogin = async () => {
    try {
      const isAvailable = await AppleAuthentication.isAvailableAsync();
      if (!isAvailable) {
        throw new Error('Apple Authentication not available');
      }
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });
      await sendSocialLoginToBackend({ 
        identityToken: credential.identityToken, 
        provider: 'apple',
        name: credential.fullName
      });
    } catch (error) {
      console.warn('Apple Authentication failed or not configured:', error);
      if (__DEV__) {
        Alert.alert(
          'Simulate Apple Login',
          'Apple Sign-In keys are not configured yet. Would you like to simulate a successful Apple sign-in for testing?',
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'Simulate Safwan (Apple)', 
              onPress: () => sendSocialLoginToBackend({ 
                identityToken: 'mock-apple-safwan', 
                provider: 'apple', 
                mockProfile: { email: 'safwan.apple@example.com', name: 'Safwan Apple' } 
              }) 
            },
            { 
              text: 'Simulate Alex (Apple)', 
              onPress: () => sendSocialLoginToBackend({ 
                identityToken: 'mock-apple-alex', 
                provider: 'apple', 
                mockProfile: { email: 'alex.apple@example.com', name: 'Alex Apple' } 
              }) 
            }
          ]
        );
      } else {
        Alert.alert('Login Failed', 'Apple authentication is currently unavailable.');
      }
    }
  };

  const sendSocialLoginToBackend = async ({ idToken, identityToken, provider, name, mockProfile }) => {
    try {
      const endpoint = provider === 'google' ? 'google' : 'apple';
      const body = provider === 'google' 
        ? { idToken, mockProfile } 
        : { identityToken, name, mockProfile };

      const response = await fetch(`${API_BASE_URL}/auth/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      const data = await response.json();

      if (response.ok) {
        login(data.user);
      } else {
        Alert.alert('Authentication Failed', data.error || 'Failed to authenticate on backend');
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Network error. Make sure your backend is running!');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
        <View style={styles.header}>
          <Image source={require('../assets/logo.png')} style={styles.logo} />
          <Text style={styles.title}>Splitly</Text>
          <Text style={styles.subtitle}>Sign in to manage your shared expenses</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>Email</Text>
          <TextInput 
            style={styles.input} 
            placeholder="safwan@example.com" 
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />

          <Text style={styles.label}>Password</Text>
          <TextInput 
            style={styles.input} 
            placeholder="••••••••" 
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          <TouchableOpacity style={styles.loginButton} onPress={handleLogin}>
            <Text style={styles.loginButtonText}>Login</Text>
          </TouchableOpacity>

          {/* Social Sign-In Divider */}
          <View style={styles.dividerContainer}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or continue with</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Social Sign-In Buttons */}
          <View style={styles.socialButtonsContainer}>
            <TouchableOpacity style={styles.googleButton} onPress={handleGoogleLogin}>
              <Ionicons name="logo-google" size={18} color="#EA4335" style={{ marginRight: 8 }} />
              <Text style={styles.googleButtonText}>Google</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.appleButton} onPress={handleAppleLogin}>
              <Ionicons name="logo-apple" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
              <Text style={styles.appleButtonText}>Apple</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.linkButton} onPress={() => navigation.navigate('Register')}>
            <Text style={styles.linkText}>Don't have an account? <Text style={styles.linkTextBold}>Sign Up</Text></Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  container: { flex: 1, padding: 24, justifyContent: 'center' },
  header: { marginBottom: 40, alignItems: 'center' },
  logo: { width: 80, height: 80, marginBottom: 16, borderRadius: 20 },
  title: { fontSize: 36, fontWeight: '900', color: COLORS.text, marginBottom: 8, letterSpacing: -1 },
  subtitle: { fontSize: FONTS.p, color: COLORS.textLight },
  form: { backgroundColor: COLORS.card, padding: 24, borderRadius: 20, shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.1, shadowRadius: 24, elevation: 5, borderWidth: 1, borderColor: '#F1F5F9' },
  label: { fontSize: FONTS.small, fontWeight: '600', color: COLORS.textLabel, marginBottom: 8, marginTop: 16 },
  input: { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, padding: 14, fontSize: FONTS.p, color: COLORS.text },
  loginButton: { backgroundColor: COLORS.primary, paddingVertical: 16, borderRadius: 12, alignItems: 'center', marginTop: 32, shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 3 },
  loginButtonText: { color: COLORS.card, fontSize: FONTS.p, fontWeight: '700' },
  linkButton: { marginTop: 24, alignItems: 'center' },
  linkText: { color: COLORS.textLight, fontSize: FONTS.small },
  linkTextBold: { color: '#EC4899', fontWeight: '700' },
  dividerContainer: { flexDirection: 'row', alignItems: 'center', marginVertical: 20 },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#F1F5F9' },
  dividerText: { color: COLORS.textLight, paddingHorizontal: 10, fontSize: 12, fontWeight: '600' },
  socialButtonsContainer: { flexDirection: 'row', gap: 12, justifyContent: 'space-between', marginBottom: 8 },
  googleButton: { flex: 1, flexDirection: 'row', backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', paddingVertical: 14, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  googleButtonText: { color: COLORS.text, fontSize: FONTS.small, fontWeight: '700' },
  appleButton: { flex: 1, flexDirection: 'row', backgroundColor: '#000000', paddingVertical: 14, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  appleButtonText: { color: '#FFFFFF', fontSize: FONTS.small, fontWeight: '700' }
});

export default LoginScreen;
