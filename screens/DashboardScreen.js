import React, { useState, useEffect, useCallback, useContext, useRef } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, ActivityIndicator, Dimensions, ScrollView, Image, Animated, ImageBackground, RefreshControl } from 'react-native';
import { PieChart } from 'react-native-gifted-charts';
import BalanceCard from '../components/BalanceCard';
import RecentExpenses from '../components/RecentExpenses';
import CurrencySymbol from '../components/CurrencySymbol';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { API_BASE_URL } from '../utils/api';
import { UserContext } from '../contexts/UserContext';
import { COLORS, SIZES, FONTS, RADIUS } from '../constants/theme';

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

const DashboardScreen = ({ route, navigation }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [chartKey, setChartKey] = useState(Date.now());
  const [activeGroup, setActiveGroup] = useState(route.params?.activeGroup || null);

  const { user } = useContext(UserContext);
  const screenWidth = Dimensions.get('window').width;
  const chartAnimation = useRef(new Animated.Value(0)).current;
  const glareAnimation = useRef(new Animated.Value(-1)).current;

  useEffect(() => {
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

    if (route.params?.activeGroup) {
      setActiveGroup(route.params.activeGroup);
    }
  }, [route.params?.activeGroup]);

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
          navigation.navigate('Groups');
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

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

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

  if (loading || !data || !activeGroup) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      </SafeAreaView>
    );
  }

  const { currentMonthlyBalance, totalIPaid, totalMyShare, categoryBreakdown } = data;

  const sortedBreakdown = categoryBreakdown 
    ? [...categoryBreakdown].sort((a, b) => b.amount - a.amount)
    : [];

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView 
        style={styles.container}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} colors={[COLORS.primary]} />
        }
      >
        
        {/* Brand Header */}
        <View style={styles.brandHeader}>
          <View>
          <Text style={styles.greeting}>Hello, {user.name.split(' ')[0]}</Text>
          <View style={{flexDirection: 'row', alignItems: 'center'}}>
            <Text style={styles.groupName}>{activeGroup.name}</Text>
          </View>
        </View>
          <TouchableOpacity onPress={() => navigation.navigate('Groups')}>
            <Ionicons name="people" size={24} color={COLORS.iconDark} />
          </TouchableOpacity>
        </View>

        {/* Unified Image Background Balance Card */}
        <View style={styles.gradientCardWrapper}>
          <ImageBackground
            source={require('../assets/card-bg.png')}
            style={styles.gradientCard}
            imageStyle={{ borderRadius: 24 }}
          >
            {/* Top Row: Title & Card Icon */}
            <View style={styles.gradientCardHeader}>
              <Text style={styles.gradientCardTitle}>CURRENT BALANCE</Text>
              <Ionicons name="card-outline" size={28} color="#A78BFA" />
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
                  <CurrencySymbol size={22} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={styles.gradientCardStatValue}>{totalIPaid.toFixed(2)}</Text>
                </View>
              </View>
              <View style={styles.gradientCardStatBox}>
                <Text style={styles.gradientCardStatLabel}>My Share</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <CurrencySymbol size={22} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={styles.gradientCardStatValue}>{totalMyShare.toFixed(2)}</Text>
                </View>
              </View>
            </View>

            {/* Glare Effect Clipped to Card */}
            <View style={[StyleSheet.absoluteFill, { overflow: 'hidden', borderRadius: 24 }]} pointerEvents="none">
              <AnimatedLinearGradient
                colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.05)', 'rgba(255,255,255,0.2)', 'rgba(255,255,255,0.05)', 'rgba(255,255,255,0)']}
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
            <Text style={styles.chartTitle}>Overview</Text>
            <View style={[styles.chartContainer, { paddingVertical: 20, backgroundColor: COLORS.card }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%', paddingHorizontal: 10 }}>
                <PieChart
                  donut
                  isAnimated
                  animationDuration={1000}
                  radius={70}
                  innerRadius={50}
                  focusOnPress
                  extraRadius={4}
                  inwardExtraLengthForFocused={4}
                  data={sortedBreakdown.map((item, index) => {
                    const totalAmt = categoryBreakdown.reduce((sum, x) => sum + parseFloat(x.amount), 0);
                    const percentage = Math.round((parseFloat(item.amount) / totalAmt) * 100);
                    return {
                      value: parseFloat(item.amount),
                      color: item.color || COLORS.primary,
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
                          style={{fontSize: 22, color: COLORS.text, fontWeight: 'bold'}} 
                        />
                        <Text style={{fontSize: 10, color: COLORS.textLight, marginTop: -2}}>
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
                        <View style={{ height: 10, width: 10, borderRadius: 5, backgroundColor: item.color || COLORS.primary, marginRight: 8 }} />
                        <Text style={{ color: COLORS.text, fontSize: 13, fontWeight: '500' }}>
                          {item.name}: 
                        </Text>
                        <AnimatedPercentageText value={percentage} style={{ color: COLORS.text, fontSize: 13, fontWeight: '500', marginLeft: 4 }} />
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

        {/* Actions Row */}
        <View style={{flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 100, marginTop : 16}}>
          <TouchableOpacity style={[styles.actionButton, {flex: 1, marginRight: 8}]} onPress={() => navigation.navigate('Settlements', { groupId: activeGroup.id })}>
            <Text style={styles.actionButtonText}>Settlements</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionButton, {flex: 1, marginLeft: 8}]} onPress={() => navigation.navigate('ActivityFeed', { groupId: activeGroup.id })}>
            <Text style={styles.actionButtonText}>Activity Feed</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>

      {/* Floating Action Button */}
      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('AddExpense', { groupId: activeGroup.id })}>
        <Text style={styles.fabIcon}>+</Text>
      </TouchableOpacity>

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
  },
  brandHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SIZES.xl,
    paddingTop: 20,
    paddingBottom: SIZES.md,
  },
  brandLogoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 10,
  },
  brandText: {
    fontSize: FONTS.h2,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  header: {
    paddingHorizontal: SIZES.xl,
    paddingTop: 10,
    paddingBottom: 10,
  },
  greeting: {
    fontSize: FONTS.p,
    color: COLORS.textLight,
    marginBottom: 4,
  },
  groupName: {
    fontSize: FONTS.h4,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  gradientCardWrapper: {
    paddingHorizontal: SIZES.xl,
    marginVertical: SIZES.lg,
  },
  gradientCard: {
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  gradientCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SIZES.sm,
  },
  gradientCardTitle: {
    fontSize: FONTS.small,
    fontWeight: '700',
    color: '#D8B4FE', // Light purple
    letterSpacing: 1,
  },
  gradientMainBalance: {
    fontSize: 48,
    fontWeight: '200',
    color: '#FFFFFF',
    marginBottom: SIZES.xl,
    letterSpacing: -1,
  },
  gradientCardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    paddingTop: SIZES.md,
  },
  gradientCardStatBox: {
    flex: 1,
  },
  gradientCardStatLabel: {
    fontSize: FONTS.small,
    color: '#A78BFA',
    fontWeight: '600',
    marginBottom: 4,
  },
  gradientCardStatValue: {
    fontSize: FONTS.h2,
    color: '#FFFFFF',
    fontWeight: '700',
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
    fontSize: 32,
    color: '#FFFFFF',
    fontWeight: '300',
    marginTop: -2,
  },
  actionButton: {
    backgroundColor: COLORS.card,
    paddingVertical: 14,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  actionButtonText: {
    color: COLORS.text,
    fontWeight: '600',
    fontSize: FONTS.small,
  },
  chartContainerWrapper: {
    marginHorizontal: SIZES.xl,
    marginBottom: 20,
  },
  chartContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    paddingVertical: 20,
    paddingHorizontal: SIZES.lg,
    marginTop: 10,
  },
  customLegendContainer: {
    marginLeft: SIZES.lg,
    justifyContent: 'center',
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SIZES.sm,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: SIZES.sm,
  },
  legendText: {
    fontSize: FONTS.small,
    color: COLORS.textLight,
    fontWeight: '500',
  },
  chartTitle: {
    fontSize: FONTS.h3,
    fontWeight: 'bold',
    color: COLORS.text,
  }
});

export default DashboardScreen;
