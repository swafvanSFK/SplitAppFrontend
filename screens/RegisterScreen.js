import React, { useState, useContext, useRef, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView, Alert, KeyboardAvoidingView, Platform, Image, Animated, TouchableWithoutFeedback } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { API_BASE_URL } from '../utils/api';
import { UserContext } from '../contexts/UserContext';
import { ThemeContext } from '../contexts/ThemeContext';
import { SIZES, FONTS, RADIUS } from '../constants/theme';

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

const RegisterScreen = ({ navigation }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login } = useContext(UserContext);
  const { colors, theme } = useContext(ThemeContext);

  // Focus and Entrance Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;
  const nameGlow = useRef(new Animated.Value(0)).current;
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

  const nameBorderColor = nameGlow.interpolate({
    inputRange: [0, 1],
    outputRange: [colors.cardBorder, colors.primary],
  });

  const emailBorderColor = emailGlow.interpolate({
    inputRange: [0, 1],
    outputRange: [colors.cardBorder, colors.primary],
  });

  const passBorderColor = passGlow.interpolate({
    inputRange: [0, 1],
    outputRange: [colors.cardBorder, colors.primary],
  });

  const handleRegister = async () => {
    if (!name || !email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password })
      });

      const data = await response.json();

      if (response.ok) {
        login(data.user);
      } else {
        Alert.alert('Registration Failed', data.error || 'Something went wrong');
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
              <Text style={[styles.title, { color: colors.text }]}>Join Splitly</Text>
              <Text style={[styles.subtitle, { color: colors.textLight }]}>Sign up to settle up with friends easily</Text>
            </View>

            {/* Glass Form */}
            <View style={[styles.form, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
              <Text style={[styles.label, { color: colors.textLabel }]}>Full Name</Text>
              <Animated.View style={[styles.inputWrapper, { borderColor: nameBorderColor }]}>
                <TextInput 
                  style={[styles.input, { color: colors.text }]} 
                  placeholder="John Doe" 
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="words"
                  value={name}
                  onChangeText={setName}
                  onFocus={() => handleFocus(nameGlow)}
                  onBlur={() => handleBlur(nameGlow)}
                />
              </Animated.View>

              <Text style={[styles.label, { color: colors.textLabel }]}>Email</Text>
              <Animated.View style={[styles.inputWrapper, { borderColor: emailBorderColor }]}>
                <TextInput 
                  style={[styles.input, { color: colors.text }]} 
                  placeholder="john@example.com" 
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

              <SpringButton style={[styles.loginButton, { backgroundColor: colors.primary, shadowColor: colors.primary }]} onPress={handleRegister}>
                <Text style={[styles.loginButtonText, { color: colors.text }]}>Sign Up</Text>
              </SpringButton>

              <TouchableOpacity style={styles.linkButton} onPress={() => navigation.navigate('Login')}>
                <Text style={[styles.linkText, { color: colors.textLight }]}>Already have an account? <Text style={[styles.linkTextBold, { color: colors.primary }]}>Log In</Text></Text>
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
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 12,
  },
  logo: { width: 64, height: 64, borderRadius: 16 },
  title: { fontSize: 26, fontWeight: '700', marginBottom: 8, letterSpacing: -1.0 },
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
  linkTextBold: { fontWeight: '600' }
});

export default RegisterScreen;
