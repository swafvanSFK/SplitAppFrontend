import React, { useState, useEffect, useCallback, useContext, useRef } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, ActivityIndicator, Dimensions, ScrollView, Image, Animated, ImageBackground, RefreshControl, TouchableWithoutFeedback, Platform } from 'react-native';
import { PieChart } from 'react-native-gifted-charts';
import BalanceCard from '../components/BalanceCard';
import RecentExpenses from '../components/RecentExpenses';
import CurrencySymbol from '../components/CurrencySymbol';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { API_BASE_URL } from '../utils/api';
import { UserContext } from '../contexts/UserContext';
import { ThemeContext } from '../contexts/ThemeContext';
import { SIZES, FONTS, RADIUS } from '../constants/theme';
import NotificationModal from '../components/NotificationModal';

const AnimatedLinearGradient = Animated.createAnimatedComponent(LinearGradient);

const AnimatedPercentageText = ({ value, style, duration = 1000 }) => {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let startTimestamp = null;
    let animationFrameId;

    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      
      const easeProgress = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.floor(easeProgress * value));
      
      if (progress < 1) {
        animationFrameId = requestAnimationFrame(step);
      }
    };
    
    animationFrameId = requestAnimationFrame(step);
    
    return () => cancelAnimationFrame(animationFrameId);
  }, [value, duration]);

  return <Text style={style}>{displayValue}%</Text>;
};

const SpringFAB = ({ onPress, style, children }) => {
  const scale = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(scale, {
      toValue: 1,
      friction: 5,
      tension: 40,
      useNativeDriver: true,
    }).start();
  }, []);

  const handlePressIn = () => {
    Animated.spring(scale, {
      toValue: 0.9,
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


const DashboardScreen = ({ navigation }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [chartKey, setChartKey] = useState(Date.now());
  const [notificationModalVisible, setNotificationModalVisible] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const { user, activeGroup, setActiveGroup } = useContext(UserContext);
  const { colors, theme, toggleTheme } = useContext(ThemeContext);

  const screenWidth = Dimensions.get('window').width;
  const chartAnimation = useRef(new Animated.Value(0)).current;
  const glareAnimation = useRef(new Animated.Value(-1)).current;

  // Screen entrance transitions
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  // Theme Toggle Animations
  const themeAnim = useRef(new Animated.Value(1)).current;
  const themeRotate = useRef(new Animated.Value(0)).current;

  const handleThemeToggle = () => {
    Animated.parallel([
      Animated.timing(themeAnim, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(themeRotate, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      })
    ]).start(() => {
      toggleTheme();
      themeRotate.setValue(0);
      Animated.spring(themeAnim, {
        toValue: 1,
        friction: 4,
        tension: 40,
        useNativeDriver: true,
      }).start();
    });
  };

  const spin = themeRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(glareAnimation, {
          toValue: 2,
          duration: 3000,
          useNativeDriver: false,
        }),
        Animated.delay(5000)
      ])
    ).start();
  }, []);

  const fetchDashboardData = useCallback(async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    try {
      let currentGroup = activeGroup;

      if (!currentGroup) {
        const groupRes = await fetch(`${API_BASE_URL}/groups/user/${user.id}`);
        const groupJson = await groupRes.json();
        
        if (groupJson.groups && groupJson.groups.length > 0) {
          currentGroup = groupJson.groups[0];
          setActiveGroup(currentGroup);
        } else {
          navigation.navigate('Rooms');
          if (!isRefresh) setLoading(false);
          return;
        }
      }

      const response = await fetch(`${API_BASE_URL}/dashboard/${user.id}/${currentGroup.id}`);
      const json = await response.json();
      setData(json);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      if (!isRefresh) setLoading(false);
    }
  }, [activeGroup, navigation, user.id]);

  const fetchUnreadCount = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/notifications/user/${user.id}`);
      if (response.ok) {
        const json = await response.json();
        const unread = (json.notifications || []).filter(n => !n.is_read).length;
        setUnreadCount(unread);
      }
    } catch (error) {
      console.error('Failed to fetch unread notification count:', error);
    }
  }, [user.id]);

  useEffect(() => {
    fetchDashboardData();
    fetchUnreadCount();

    const unsubscribe = navigation.addListener('focus', () => {
      fetchDashboardData();
      fetchUnreadCount();
    });
    return unsubscribe;
  }, [navigation, fetchDashboardData, fetchUnreadCount]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchDashboardData(true);
    setChartKey(Date.now());
    setRefreshing(false);
  }, [fetchDashboardData]);

  useEffect(() => {
    if (data && data.categoryBreakdown && data.categoryBreakdown.length > 0) {
      chartAnimation.setValue(0);
      Animated.spring(chartAnimation, {
        toValue: 1,
        friction: 5,
        tension: 40,
        useNativeDriver: true,
      }).start();
    }
  }, [data, chartAnimation]);

  const gradientColors = theme === 'dark' ? ['#0F0C20', '#070913'] : ['#E0E7FF', '#F8FAFC'];

  if (loading || !data || !activeGroup) {
    return (
      <LinearGradient colors={gradientColors} style={styles.linearContainer}>
        <SafeAreaView style={styles.safeArea}>
          <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  const { currentMonthlyBalance, totalIPaid, totalMyShare, categoryBreakdown } = data;

  const sortedBreakdown = categoryBreakdown 
    ? [...categoryBreakdown].sort((a, b) => b.amount - a.amount)
    : [];

  return (
    <LinearGradient colors={gradientColors} style={styles.linearContainer}>
      <SafeAreaView style={styles.safeArea}>
        <Animated.View style={{ flex: 1, opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          <ScrollView 
            style={styles.container}
            contentContainerStyle={styles.scrollContent}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />
            }
          >
            
            {/* Brand Header */}
            <View style={styles.brandHeader}>
              <View>
                <Text style={[styles.greeting, { color: colors.textLight }]}>Hello, {user.name.split(' ')[0]}</Text>
                <View style={{flexDirection: 'row', alignItems: 'center'}}>
                  <Text style={[styles.groupName, { color: colors.text }]}>{activeGroup.name}</Text>
                </View>
              </View>
              <View style={styles.headerRightButtons}>
                <TouchableOpacity 
                  style={[styles.headerIconButton, { backgroundColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.03)' : 'rgba(15, 23, 42, 0.03)', borderColor: colors.cardBorder }]} 
                  onPress={handleThemeToggle}
                >
                  <Animated.View style={{ transform: [{ scale: themeAnim }, { rotate: spin }] }}>
                    <Ionicons 
                      name={theme === 'dark' ? "sunny" : "moon-outline"} 
                      size={20} 
                      color={theme === 'dark' ? '#FBBF24' : colors.iconDark} 
                    />
                  </Animated.View>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.headerIconButton, { backgroundColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.03)' : 'rgba(15, 23, 42, 0.03)', borderColor: colors.cardBorder }]} 
                  onPress={() => setNotificationModalVisible(true)}
                >
                  <Ionicons 
                    name="notifications-outline" 
                    size={20} 
                    color={colors.textLight} 
                  />
                  {unreadCount > 0 && (
                    <View style={[styles.badgeContainer, { backgroundColor: colors.negative }]}>
                      <Text style={styles.badgeText}>{unreadCount}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              </View>
            </View>

            {/* Holographic Balance Card */}
            <View style={styles.gradientCardWrapper}>
              <ImageBackground
                source={require('../assets/card-bg.png')}
                style={styles.gradientCard}
                imageStyle={{ borderRadius: 24 }}
              >
                {/* Overlay shadow for dark premium look */}
                <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(7, 9, 19, 0.3)', borderRadius: 24 }]} />

                {/* Top Row: Title & Card Icon */}
                <View style={styles.gradientCardHeader}>
                  <Text style={styles.gradientCardTitle}>CURRENT BALANCE</Text>
                  <Ionicons name="card-outline" size={28} color="#C084FC" />
                </View>

                {/* Main Balance */}
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
                  <Text style={[styles.gradientMainBalance, { marginBottom: 0 }]}>
                    {currentMonthlyBalance < 0 ? '-' : ''}
                  </Text>
                  <CurrencySymbol size={38} color="#FFFFFF" style={{ marginRight: 8 }} />
                  <Text style={[styles.gradientMainBalance, { marginBottom: 0 }]}>
                    {Math.abs(currentMonthlyBalance).toFixed(2)}
                  </Text>
                </View>

                {/* Bottom Section: Total I Paid & My Share */}
                <View style={styles.gradientCardBottom}>
                  <View style={styles.gradientCardStatBox}>
                    <Text style={styles.gradientCardStatLabel}>Total I Paid</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <CurrencySymbol size={20} color="#FFFFFF" style={{ marginRight: 6 }} />
                      <Text style={styles.gradientCardStatValue}>{totalIPaid.toFixed(2)}</Text>
                    </View>
                  </View>
                  <View style={styles.gradientCardStatBox}>
                    <Text style={styles.gradientCardStatLabel}>My Share</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <CurrencySymbol size={20} color="#FFFFFF" style={{ marginRight: 6 }} />
                      <Text style={styles.gradientCardStatValue}>{totalMyShare.toFixed(2)}</Text>
                    </View>
                  </View>
                </View>

                {/* Glare Effect Clipped to Card */}
                <View style={[StyleSheet.absoluteFill, { overflow: 'hidden', borderRadius: 24 }]} pointerEvents="none">
                  <AnimatedLinearGradient
                    colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.05)', 'rgba(255,255,255,0.22)', 'rgba(255,255,255,0.05)', 'rgba(255,255,255,0)']}
                    locations={[0, 0.2, 0.5, 0.8, 1]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={[
                      StyleSheet.absoluteFill,
                      {
                        width: 150,
                        transform: [
                          {
                            translateX: glareAnimation.interpolate({
                              inputRange: [-1, 2],
                              outputRange: [-350, screenWidth + 350]
                            })
                          },
                          { skewX: '-30deg' }
                        ],
                      }
                    ]}
                  />
                </View>
              </ImageBackground>
            </View>

            {/* Analytics Pie Chart */}
            {categoryBreakdown && categoryBreakdown.length > 0 && (
              <View key={chartKey} style={styles.chartContainerWrapper}>
                <Text style={[styles.chartTitle, { color: colors.text }]}>Overview</Text>
                <View style={[styles.chartContainer, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%', paddingHorizontal: 10 }}>
                    <PieChart
                      donut
                      isAnimated
                      animationDuration={1000}
                      radius={70}
                      innerRadius={52}
                      innerCircleColor={theme === 'dark' ? '#12182B' : '#FFFFFF'}
                      focusOnPress
                      extraRadius={4}
                      inwardExtraLengthForFocused={4}
                      data={sortedBreakdown.map((item, index) => {
                        const totalAmt = categoryBreakdown.reduce((sum, x) => sum + parseFloat(x.amount), 0);
                        const percentage = Math.round((parseFloat(item.amount) / totalAmt) * 100);
                        return {
                          value: parseFloat(item.amount),
                          color: item.color || colors.primary,
                          focused: index === 0,
                          text: `${percentage}%`,
                          name: item.name
                        };
                      })}
                      centerLabelComponent={() => {
                        const topItem = sortedBreakdown[0];
                        if (!topItem) return null;
                        const totalAmt = categoryBreakdown.reduce((sum, x) => sum + parseFloat(x.amount), 0);
                        const topPercentage = Math.round((parseFloat(topItem.amount) / totalAmt) * 100);
                        return (
                          <View style={{justifyContent: 'center', alignItems: 'center'}}>
                            <AnimatedPercentageText 
                              value={topPercentage} 
                              style={{fontSize: 22, color: colors.text, fontWeight: '800'}} 
                            />
                            <Text style={{fontSize: 10, color: colors.textLight, marginTop: -2, fontWeight: '600'}}>
                              {topItem.name}
                            </Text>
                          </View>
                        );
                      }}
                    />
                    
                    {/* Legend on the Right */}
                    <View style={{ flexDirection: 'column', justifyContent: 'center', marginLeft: 20, flex: 1 }}>
                      {sortedBreakdown.map((item, index) => {
                        const totalAmt = categoryBreakdown.reduce((sum, x) => sum + parseFloat(x.amount), 0);
                        const percentage = Math.round((parseFloat(item.amount) / totalAmt) * 100);
                        return (
                          <View key={index} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                            <View style={{ height: 10, width: 10, borderRadius: 5, backgroundColor: item.color || colors.primary, marginRight: 8 }} />
                            <Text style={{ color: colors.textLight, fontSize: 13, fontWeight: '600' }}>
                              {item.name}: 
                            </Text>
                            <AnimatedPercentageText value={percentage} style={{ color: colors.text, fontSize: 13, fontWeight: '700', marginLeft: 4 }} />
                          </View>
                        );
                      })}
                    </View>

                  </View>
                </View>
              </View>
            )}

            {/* Recent Expenses List */}
            <RecentExpenses expenses={data.recentExpenses} />


          </ScrollView>

          {/* Floating Action Button */}
          <SpringFAB style={[styles.fab, { backgroundColor: colors.primary, shadowColor: colors.primary }]} onPress={() => navigation.navigate('AddExpense', { groupId: activeGroup.id })}>
            <Text style={[styles.fabIcon, { color: colors.text }]}>+</Text>
          </SpringFAB>

          <NotificationModal 
            visible={notificationModalVisible} 
            onClose={() => setNotificationModalVisible(false)} 
            onUpdateBadge={setUnreadCount}
          />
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
  },
  scrollContent: {
    paddingBottom: 110, // Margin to keep clear of absolute floating bottom tab bar
  },
  brandHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SIZES.xl,
    paddingTop: 20,
    paddingBottom: SIZES.md,
  },
  headerRightButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  headerIconButton: {
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
    position: 'relative',
  },
  badgeContainer: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  greeting: {
    fontSize: FONTS.p,
    fontWeight: '500',
    marginBottom: 4,
  },
  groupName: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  gradientCardWrapper: {
    paddingHorizontal: SIZES.xl,
    marginVertical: SIZES.lg,
  },
  gradientCard: {
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 8,
  },
  gradientCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SIZES.sm,
    zIndex: 1,
  },
  gradientCardTitle: {
    fontSize: FONTS.small - 2,
    fontWeight: '600',
    color: '#D8B4FE',
    letterSpacing: 1.5,
  },
  gradientMainBalance: {
    fontSize: 36,
    fontWeight: '300',
    color: '#FFFFFF',
    letterSpacing: -1,
    zIndex: 1,
  },
  gradientCardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    paddingTop: SIZES.md,
    zIndex: 1,
  },
  gradientCardStatBox: {
    flex: 1,
  },
  gradientCardStatLabel: {
    fontSize: FONTS.tiny,
    color: '#C084FC',
    fontWeight: '500',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  gradientCardStatValue: {
    fontSize: FONTS.h2,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  fab: {
    position: 'absolute',
    bottom: 96, // Elevated FAB to keep it clear of the bottom tab bar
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

  chartContainerWrapper: {
    marginHorizontal: SIZES.xl,
    marginBottom: 20,
  },
  chartContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    paddingVertical: 20,
    paddingHorizontal: SIZES.lg,
    marginTop: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
  chartTitle: {
    fontSize: FONTS.h3,
    fontWeight: '700',
    letterSpacing: -0.5,
  }
});

export default DashboardScreen;
