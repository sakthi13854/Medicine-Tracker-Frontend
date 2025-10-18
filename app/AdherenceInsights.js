import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/FontAwesome';
import { useNavigation } from '@react-navigation/native';

const AdherenceInsights = () => {
  const navigation = useNavigation();

  const stats = {
    weeklyAdherence: 85,
    monthlyAdherence: 78,
    totalDoses: 84,
    takenDoses: 66,
    missedDoses: 18,
    streak: 5,
  };

  const weeklyData = [
    { day: 'Mon', percentage: 100 },
    { day: 'Tue', percentage: 75 },
    { day: 'Wed', percentage: 100 },
    { day: 'Thu', percentage: 50 },
    { day: 'Fri', percentage: 100 },
    { day: 'Sat', percentage: 100 },
    { day: 'Sun', percentage: 75 },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerText}>Adherence Insights</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.scrollView}>
        {/* Overall Stats */}
        <View style={styles.overallCard}>
          <Text style={styles.cardTitle}>Overall Adherence</Text>
          <View style={styles.percentageContainer}>
            <Text style={styles.percentageText}>{stats.monthlyAdherence}%</Text>
            <Text style={styles.percentageLabel}>This Month</Text>
          </View>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${stats.monthlyAdherence}%` }]} />
          </View>
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Icon name="check-circle" size={30} color="#4CAF50" />
            <Text style={styles.statNumber}>{stats.takenDoses}</Text>
            <Text style={styles.statLabel}>Taken</Text>
          </View>
          <View style={styles.statCard}>
            <Icon name="times-circle" size={30} color="#FF6B6B" />
            <Text style={styles.statNumber}>{stats.missedDoses}</Text>
            <Text style={styles.statLabel}>Missed</Text>
          </View>
          <View style={styles.statCard}>
            <Icon name="fire" size={30} color="#FFA726" />
            <Text style={styles.statNumber}>{stats.streak}</Text>
            <Text style={styles.statLabel}>Day Streak</Text>
          </View>
        </View>

        {/* Weekly Chart */}
        <View style={styles.chartCard}>
          <Text style={styles.cardTitle}>This Week</Text>
          <View style={styles.chartContainer}>
            {weeklyData.map((data, index) => (
              <View key={index} style={styles.barContainer}>
                <View style={styles.barWrapper}>
                  <View 
                    style={[
                      styles.bar, 
                      { 
                        height: `${data.percentage}%`,
                        backgroundColor: data.percentage === 100 ? '#4CAF50' : 
                                       data.percentage >= 75 ? '#FFA726' : '#FF6B6B'
                      }
                    ]} 
                  />
                </View>
                <Text style={styles.dayLabel}>{data.day}</Text>
                <Text style={styles.percentLabel}>{data.percentage}%</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Tips Card */}
        <View style={styles.tipsCard}>
          <View style={styles.tipsHeader}>
            <Icon name="lightbulb-o" size={24} color="#87CEEB" />
            <Text style={styles.cardTitle}>Tips to Improve</Text>
          </View>
          <View style={styles.tipItem}>
            <Icon name="bell" size={16} color="#666" />
            <Text style={styles.tipText}>Set reminders 15 minutes before dose time</Text>
          </View>
          <View style={styles.tipItem}>
            <Icon name="calendar-check-o" size={16} color="#666" />
            <Text style={styles.tipText}>Keep medicines in visible locations</Text>
          </View>
          <View style={styles.tipItem}>
            <Icon name="users" size={16} color="#666" />
            <Text style={styles.tipText}>Ask family members to remind you</Text>
          </View>
        </View>

        {/* Achievements */}
        <View style={styles.achievementsCard}>
          <Text style={styles.cardTitle}>Achievements</Text>
          <View style={styles.achievementItem}>
            <View style={styles.badge}>
              <Icon name="star" size={24} color="#FFD700" />
            </View>
            <View style={styles.achievementInfo}>
              <Text style={styles.achievementTitle}>5-Day Streak!</Text>
              <Text style={styles.achievementDesc}>Keep it up!</Text>
            </View>
          </View>
          <View style={styles.achievementItem}>
            <View style={styles.badge}>
              <Icon name="trophy" size={24} color="#C0C0C0" />
            </View>
            <View style={styles.achievementInfo}>
              <Text style={styles.achievementTitle}>75% Weekly Adherence</Text>
              <Text style={styles.achievementDesc}>Great progress!</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#87CEEB',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  headerText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  overallCard: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 20,
    marginVertical: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  percentageContainer: {
    alignItems: 'center',
    marginVertical: 15,
  },
  percentageText: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#87CEEB',
  },
  percentageLabel: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  progressBar: {
    height: 10,
    backgroundColor: '#E0E0E0',
    borderRadius: 5,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#87CEEB',
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 10,
  },
  statCard: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 10,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 5,
  },
  chartCard: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 20,
    marginVertical: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  chartContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 150,
    marginTop: 10,
  },
  barContainer: {
    flex: 1,
    alignItems: 'center',
  },
  barWrapper: {
    width: '70%',
    height: 100,
    justifyContent: 'flex-end',
    marginBottom: 5,
  },
  bar: {
    width: '100%',
    borderRadius: 5,
  },
  dayLabel: {
    fontSize: 12,
    color: '#333',
    fontWeight: '600',
    marginTop: 5,
  },
  percentLabel: {
    fontSize: 10,
    color: '#666',
    marginTop: 2,
  },
  tipsCard: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 20,
    marginVertical: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  tipsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 8,
  },
  tipText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 10,
    flex: 1,
  },
  achievementsCard: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 20,
    marginVertical: 10,
    marginBottom: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  achievementItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 10,
  },
  badge: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#F8F8F8',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  achievementInfo: {
    flex: 1,
  },
  achievementTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  achievementDesc: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
});

export default AdherenceInsights;