import React, { useState, useContext, useRef, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView, Alert, KeyboardAvoidingView, Platform, Image, Animated, TouchableWithoutFeedback } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as AppleAuthentication from 'expo-apple-authentication';
import { API_BASE_URL } from '../utils/api';
import { UserContext } from '../contexts/UserContext';
import { ThemeContext } from '../contexts/ThemeContext';
import { SIZES, FONTS, RADIUS } from '../constants/theme';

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

const LoginScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login } = useContext(UserContext);
  const { colors, theme } = useContext(ThemeContext);

  // Focus and Entrance Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;
  const emailGlow = useRef(new Animated.Value(0)).current;
  const passGlow = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handleFocus = (glowVar) => {
    Animated.timing(glowVar, {
      toValue: 1,
      duration: 250,
      useNativeDriver: false,
    }).start();
  };

  const handleBlur = (glowVar) => {
    Animated.timing(glowVar, {
      toValue: 0,
      duration: 250,
      useNativeDriver: false,
    }).start();
  };

  const emailBorderColor = emailGlow.interpolate({
    inputRange: [0, 1],
    outputRange: [colors.cardBorder, colors.primary],
  });

  const passBorderColor = passGlow.interpolate({
    inputRange: [0, 1],
    outputRange: [colors.cardBorder, colors.primary],
  });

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
                mockProfile: { email: 'alex.apple@example.com', name: 'Alex Google' } 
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

  const gradientColors = theme === 'dark' ? ['#0F0C20', '#070913'] : ['#E0E7FF', '#F8FAFC'];

  return (
    <LinearGradient colors={gradientColors} style={styles.linearContainer}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
          <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }], width: '100%' }}>
            
            {/* Header */}
            <View style={styles.header}>
              <View style={[styles.logoContainer, { backgroundColor: theme === 'dark' ? 'rgba(139, 92, 246, 0.15)' : 'rgba(124, 58, 237, 0.12)', borderColor: theme === 'dark' ? 'rgba(139, 92, 246, 0.3)' : 'rgba(124, 58, 237, 0.2)' }]}>
                <Image source={require('../assets/logo.png')} style={styles.logo} />
              </View>
              <Text style={[styles.title, { color: colors.text }]}>Splitly</Text>
              <Text style={[styles.subtitle, { color: colors.textLight }]}>Sign in to manage your shared expenses</Text>
            </View>

            {/* Glass Form */}
            <View style={[styles.form, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
              <Text style={[styles.label, { color: colors.textLabel }]}>Email</Text>
              <Animated.View style={[styles.inputWrapper, { borderColor: emailBorderColor }]}>
                <TextInput 
                  style={[styles.input, { color: colors.text }]} 
                  placeholder="safwan@example.com" 
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  value={email}
                  onChangeText={setEmail}
                  onFocus={() => handleFocus(emailGlow)}
                  onBlur={() => handleBlur(emailGlow)}
                />
              </Animated.View>

              <Text style={[styles.label, { color: colors.textLabel }]}>Password</Text>
              <Animated.View style={[styles.inputWrapper, { borderColor: passBorderColor }]}>
                <TextInput 
                  style={[styles.input, { color: colors.text }]} 
                  placeholder="••••••••" 
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry
                  value={password}
                  onChangeText={setPassword}
                  onFocus={() => handleFocus(passGlow)}
                  onBlur={() => handleBlur(passGlow)}
                />
              </Animated.View>

              <SpringButton style={[styles.loginButton, { backgroundColor: colors.primary, shadowColor: colors.primary }]} onPress={handleLogin}>
                <Text style={[styles.loginButtonText, { color: colors.text }]}>Login</Text>
              </SpringButton>

              {/* Social Sign-In Divider */}
              <View style={styles.dividerContainer}>
                <View style={[styles.dividerLine, { backgroundColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.08)' }]} />
                <Text style={[styles.dividerText, { color: colors.textMuted }]}>or continue with</Text>
                <View style={[styles.dividerLine, { backgroundColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.08)' }]} />
              </View>

              {/* Social Sign-In Buttons */}
              <View style={styles.socialButtonsContainer}>
                <SpringButton style={[styles.googleButton, { backgroundColor: theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(15, 23, 42, 0.04)', borderColor: colors.cardBorder }]} onPress={handleGoogleLogin}>
                  <Ionicons name="logo-google" size={18} color="#EA4335" style={{ marginRight: 8 }} />
                  <Text style={[styles.googleButtonText, { color: colors.text }]}>Google</Text>
                </SpringButton>

                <SpringButton style={[styles.appleButton, { backgroundColor: theme === 'dark' ? '#000000' : '#1E293B', borderColor: colors.cardBorder }]} onPress={handleAppleLogin}>
                  <Ionicons name="logo-apple" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
                  <Text style={styles.appleButtonText}>Apple</Text>
                </SpringButton>
              </View>

              <TouchableOpacity style={styles.linkButton} onPress={() => navigation.navigate('Register')}>
                <Text style={[styles.linkText, { color: colors.textLight }]}>Don't have an account? <Text style={[styles.linkTextBold, { color: colors.primary }]}>Sign Up</Text></Text>
              </TouchableOpacity>
            </View>

          </Animated.View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  linearContainer: { flex: 1 },
  safeArea: { flex: 1 },
  container: { flex: 1, padding: SIZES.xl, justifyContent: 'center', alignItems: 'center' },
  header: { marginBottom: 32, alignItems: 'center' },
  logoContainer: {
    padding: 6,
    borderRadius: 24,
    borderWidth: 1,
    marginBottom: 16,
  },
  logo: { width: 72, height: 72, borderRadius: 18 },
  title: { fontSize: 28, fontWeight: '700', marginBottom: 8, letterSpacing: -1.0 },
  subtitle: { fontSize: FONTS.p, textAlign: 'center' },
  form: { 
    padding: SIZES.xl, 
    borderRadius: RADIUS.lg, 
    borderWidth: 1, 
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.4,
    shadowRadius: 24,
    elevation: 8,
  },
  label: { fontSize: FONTS.small, fontWeight: '600', marginBottom: 8, marginTop: 16 },
  inputWrapper: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderRadius: 14,
    overflow: 'hidden',
  },
  input: { 
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: FONTS.p, 
  },
  loginButton: { 
    paddingVertical: 16, 
    borderRadius: 14, 
    alignItems: 'center', 
    marginTop: 32, 
    shadowOffset: { width: 0, height: 6 }, 
    shadowOpacity: 0.3, 
    shadowRadius: 12, 
    elevation: 5 
  },
  loginButtonText: { fontSize: 15, fontWeight: '600' },
  linkButton: { marginTop: 24, alignItems: 'center' },
  linkText: { fontSize: FONTS.small },
  linkTextBold: { fontWeight: '600' },
  dividerContainer: { flexDirection: 'row', alignItems: 'center', marginVertical: 20 },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { paddingHorizontal: 10, fontSize: 12, fontWeight: '500' },
  socialButtonsContainer: { flexDirection: 'row', gap: 12, justifyContent: 'space-between', marginBottom: 8 },
  googleButton: { flex: 1, flexDirection: 'row', borderWidth: 1, paddingVertical: 14, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  googleButtonText: { fontSize: FONTS.small, fontWeight: '600' },
  appleButton: { flex: 1, flexDirection: 'row', borderWidth: 1, paddingVertical: 14, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  appleButtonText: { color: '#FFFFFF', fontSize: FONTS.small, fontWeight: '600' }
});

export default LoginScreen;
