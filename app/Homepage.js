import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/FontAwesome'; 
import { SafeAreaView } from 'react-native-safe-area-context';// Or any other icon library you prefer

const Homepage = () => {
  const navigation = useNavigation();

  const navigateToProfile = () => {
    navigation.navigate('Profile'); // 'Profile' should be the name of your ProfileScreen in the navigator
  };

  const navigateToPage = (pageName) => {
    navigation.navigate(pageName);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.welcomeText}>WELCOME!</Text>
        <TouchableOpacity onPress={navigateToProfile} style={styles.profileIconContainer}>
          <Icon name="user-circle" size={30} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardHeaderText}>SMART REMINDER</Text>
        </View>
        <TouchableOpacity style={styles.optionButton} onPress={() => navigateToPage('TodayMedicine')}>
          <Text style={styles.optionButtonText}>Today's Medicine</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.optionButton} onPress={() => navigateToPage('AddMedicine')}>
          <Text style={styles.optionButtonText}>Add Medicine</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.optionButton} onPress={() => navigateToPage('MyMedicine')}>
          <Text style={styles.optionButtonText}>My Medicine</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.optionButton} onPress={() => navigateToPage('ExpiryTracker')}>
          <Text style={styles.optionButtonText}>Expiry Tracker</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.optionButton} onPress={() => navigateToPage('AdherenceInsights')}>
          <Text style={styles.optionButtonText}>Adherence Insights</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.optionButton} onPress={() => navigateToPage('AddSchedule')}>
          <Text style={styles.optionButtonText}>Add Schedule</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#87CEEB', // Light blue background
    paddingTop: 0, // SafeAreaView handles padding
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 120,
    paddingVertical: 50,
    marginBottom: 100,
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    fontFamily: 'Cursive', // You might need to import a custom font for this style
  },
  profileIconContainer: {
    paddingVertical: 10,
    paddingHorizontal: 70, // Styles for the touchable area around the icon
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 15,
    marginHorizontal: 20,
    marginTop: 30,
    paddingBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  cardHeader: {
    backgroundColor: '#ADD8E6', // Lighter blue for card header
    borderTopLeftRadius: 15,
    borderTopRightRadius: 15,
    paddingVertical: 15,
    paddingHorizontal: 40,
   
  },
  cardHeaderText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    paddingHorizontal:50,
    paddingVertical:10,
  },
  optionButton: {
    backgroundColor: '#F8F8F8', // Off-white for buttons
    paddingVertical: 15,
    paddingHorizontal: 90,
    marginHorizontal: 15,
    marginVertical: 10,
    borderRadius: 10,
    
  },
  optionButtonText: {
    fontSize: 16,
    color: '#333',
    fontWeight: 'semi-bold',
  },
});

export default Homepage;