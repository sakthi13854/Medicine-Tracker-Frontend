import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/FontAwesome';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';

const CACHE_KEY = 'expiry_medicines_cache';
const CACHE_TIMESTAMP_KEY = 'expiry_medicines_timestamp';
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

// ✅ CENTRALIZED API CONFIGURATION
const API_CONFIG = {
  BASE_URL: 'https://medicine-tracker1.onrender.com',
};

const ExpiryTracker = () => {
  const navigation = useNavigation();
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [userId, setUserId] = useState('');

  useEffect(() => {
    // Get user ID
    const fetchUserId = async () => {
      try {
        const id = await AsyncStorage.getItem('user_id');
        if (id) {
          setUserId(id);
          console.log('✅ User ID loaded:', id);
        } else {
          Alert.alert('Error', 'User not logged in. Please login again.');
          navigation.navigate('Login');
        }
      } catch (error) {
        console.error('❌ Error fetching user ID:', error);
      }
    };

    fetchUserId();
  }, []);

  useEffect(() => {
    if (userId) {
      // Check network status
      const unsubscribe = NetInfo.addEventListener(state => {
        setIsOffline(!state.isConnected);
      });

      loadMedicines();

      return () => unsubscribe();
    }
  }, [userId]);

  const loadMedicines = async () => {
    try {
      const cached = await getCachedData();
      
      if (cached.isValid) {
        // Use cached data
        console.log('✅ Using cached data');
        setMedicines(calculateDaysLeft(cached.data));
        setLastUpdated(cached.timestamp);
        setLoading(false);
        
        // Try to refresh in background if online
        const netInfo = await NetInfo.fetch();
        if (netInfo.isConnected) {
          fetchFromAPI(true);
        }
      } else {
        // Fetch from API
        console.log('📡 Cache invalid or expired, fetching from API');
        await fetchFromAPI(false);
      }
    } catch (error) {
      console.error('❌ Error loading medicines:', error);
      Alert.alert('Error', 'Failed to load medicines data');
      setLoading(false);
    }
  };

  const getCachedData = async () => {
    try {
      const cachedData = await AsyncStorage.getItem(CACHE_KEY);
      const cachedTimestamp = await AsyncStorage.getItem(CACHE_TIMESTAMP_KEY);
      
      if (cachedData && cachedTimestamp) {
        const timestamp = parseInt(cachedTimestamp, 10);
        const now = Date.now();
        const isValid = (now - timestamp) < CACHE_DURATION;
        
        const parsedData = JSON.parse(cachedData);
        console.log('📦 Cached data found:', parsedData);
        
        // ✅ Extract array from cached data if it's an object
        let dataArray = parsedData;
        if (!Array.isArray(parsedData)) {
          if (parsedData.data && Array.isArray(parsedData.data)) {
            dataArray = parsedData.data;
          } else if (parsedData.medicines && Array.isArray(parsedData.medicines)) {
            dataArray = parsedData.medicines;
          } else if (parsedData.results && Array.isArray(parsedData.results)) {
            dataArray = parsedData.results;
          } else {
            dataArray = [];
          }
        }
        
        return {
          isValid,
          data: dataArray,
          timestamp: new Date(timestamp)
        };
      }
      
      return { isValid: false, data: null, timestamp: null };
    } catch (error) {
      console.error('❌ Error reading cache:', error);
      return { isValid: false, data: null, timestamp: null };
    }
  };

  const fetchFromAPI = async (background = false) => {
    try {
      if (!background) setLoading(true);
      
      // Check if online
      const netInfo = await NetInfo.fetch();
      if (!netInfo.isConnected) {
        throw new Error('No internet connection');
      }

      if (!userId) {
        throw new Error('User ID not available');
      }

      const url = `${API_CONFIG.BASE_URL}/Medicine/expiry_medicines?user_id=${userId}`;
      console.log('📤 Fetching from:', url);
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      console.log('📥 Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ API Error:', errorText);
        throw new Error(`Failed to fetch medicines: ${response.status}`);
      }

      const data = await response.json();
      console.log('📦 Raw API response:', data);
      
      // ✅ Handle different response formats
      let medicinesArray = [];
      
      if (Array.isArray(data)) {
        // Response is directly an array
        medicinesArray = data;
      } else if (data && typeof data === 'object') {
        // Response is an object, check for common keys
        if (Array.isArray(data.medicines)) {
          medicinesArray = data.medicines;
        } else if (Array.isArray(data.data)) {
          medicinesArray = data.data;
        } else if (Array.isArray(data.results)) {
          medicinesArray = data.results;
        } else if (data.detail) {
          // API returned a message (like "You have no medicines that is expired")
          console.log('ℹ️ API message:', data.detail);
          medicinesArray = [];
        } else {
          console.warn('⚠️ Unexpected response format:', data);
          medicinesArray = [];
        }
      }

      console.log('✅ Processed medicines array:', medicinesArray);
      
      // ✅ Cache the processed array (not the full response object)
      await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(medicinesArray));
      await AsyncStorage.setItem(CACHE_TIMESTAMP_KEY, Date.now().toString());
      
      setMedicines(calculateDaysLeft(medicinesArray));
      setLastUpdated(new Date());
    } catch (error) {
      console.error('❌ Error fetching medicines:', error);
      
      if (!background) {
        // Try to use cache as fallback
        const cached = await getCachedData();
        if (cached.data && Array.isArray(cached.data)) {
          setMedicines(calculateDaysLeft(cached.data));
          setLastUpdated(cached.timestamp);
          Alert.alert('Offline Mode', 'Showing cached data. Please connect to internet for latest updates.');
        } else {
          setMedicines([]);
          Alert.alert('Error', 'Unable to load medicines. Please check your internet connection.');
        }
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const calculateDaysLeft = (medicinesData) => {
    // ✅ Ensure we have an array
    if (!Array.isArray(medicinesData)) {
      console.warn('⚠️ calculateDaysLeft received non-array:', medicinesData);
      return [];
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return medicinesData.map(med => {
      // Handle different field name formats
      const expiryDateString = med.expiry_date || med.expiryDate || med.ExpiryDate;
      
      if (!expiryDateString) {
        console.warn('⚠️ Medicine missing expiry date:', med);
        return {
          ...med,
          daysLeft: 0,
          status: 'unknown',
          expiryDate: 'N/A'
        };
      }

      const expiryDate = new Date(expiryDateString);
      expiryDate.setHours(0, 0, 0, 0);
      
      const diffTime = expiryDate - today;
      const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      let status;
      if (daysLeft < 0) {
        status = 'expired';
      } else if (daysLeft <= 10) {
        status = 'critical';
      } else if (daysLeft <= 30) {
        status = 'warning';
      } else {
        status = 'safe';
      }

      return {
        ...med,
        daysLeft,
        status,
        expiryDate: expiryDateString
      };
    });
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchFromAPI(false);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'safe': return '#4CAF50';
      case 'warning': return '#FFA726';
      case 'critical': return '#FF6B6B';
      case 'expired': return '#9E9E9E';
      default: return '#4CAF50';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'safe': return 'Good';
      case 'warning': return 'Expiring Soon';
      case 'critical': return 'Critical';
      case 'expired': return 'Expired';
      default: return 'Unknown';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'safe': return 'check-circle';
      case 'warning': return 'exclamation-circle';
      case 'critical': return 'exclamation-triangle';
      case 'expired': return 'times-circle';
      default: return 'question-circle';
    }
  };

  const getMedicineName = (medicine) => {
    return medicine.MedicineName || medicine.medicineName || medicine.name || 'Unknown Medicine';
  };

  if (loading && medicines.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Icon name="arrow-left" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerText}>Expiry Tracker</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={[styles.container, styles.centerContent]}>
          <Icon name="spinner" size={40} color="#fff" />
          <Text style={styles.loadingText}>Loading medicines...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerText}>Expiry Tracker</Text>
          {isOffline && (
            <View style={styles.offlineBadge}>
              <Icon name="wifi" size={12} color="#fff" />
              <Text style={styles.offlineText}>Offline</Text>
            </View>
          )}
        </View>
        <TouchableOpacity onPress={onRefresh}>
          <Icon name="refresh" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {lastUpdated && (
        <Text style={styles.lastUpdatedText}>
          Last updated: {lastUpdated.toLocaleTimeString()}
        </Text>
      )}

      <View style={styles.summaryContainer}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryNumber}>
            {medicines.filter(m => m.status === 'expired').length}
          </Text>
          <Text style={styles.summaryLabel}>Expired</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryNumber}>
            {medicines.filter(m => m.status === 'critical').length}
          </Text>
          <Text style={styles.summaryLabel}>Critical</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryNumber}>
            {medicines.filter(m => m.status === 'warning').length}
          </Text>
          <Text style={styles.summaryLabel}>Warning</Text>
        </View>
      </View>

      <ScrollView 
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#87CEEB']}
          />
        }
      >
        {medicines.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Icon name="inbox" size={60} color="#ccc" />
            <Text style={styles.emptyText}>No medicines found</Text>
            <Text style={styles.emptySubText}>
              {isOffline ? 'You are offline. Connect to see your medicines.' : 'Add medicines to track their expiry dates'}
            </Text>
          </View>
        ) : (
          medicines.map((medicine, index) => (
            <View key={medicine.id || index} style={styles.medicineCard}>
              <View style={styles.cardContent}>
                <View style={styles.medicineInfo}>
                  <Text style={styles.medicineName}>{getMedicineName(medicine)}</Text>
                  <Text style={styles.expiryDate}>Expires: {medicine.expiryDate}</Text>
                  <Text style={styles.daysText}>
                    {medicine.daysLeft >= 0 
                      ? `${medicine.daysLeft} days remaining` 
                      : `Expired ${Math.abs(medicine.daysLeft)} days ago`}
                  </Text>
                </View>
                <View style={styles.statusContainer}>
                  <Icon 
                    name={getStatusIcon(medicine.status)} 
                    size={30} 
                    color={getStatusColor(medicine.status)} 
                  />
                  <Text style={[styles.statusText, { color: getStatusColor(medicine.status) }]}>
                    {getStatusText(medicine.status)}
                  </Text>
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#87CEEB',
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#fff',
    marginTop: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  offlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginTop: 4,
  },
  offlineText: {
    fontSize: 10,
    color: '#fff',
    marginLeft: 4,
  },
  lastUpdatedText: {
    textAlign: 'center',
    fontSize: 12,
    color: '#fff',
    marginBottom: 5,
    opacity: 0.8,
  },
  summaryContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginHorizontal: 20,
    marginVertical: 10,
  },
  summaryCard: {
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
  summaryNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  summaryLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 5,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    color: '#fff',
    marginTop: 15,
    fontWeight: '600',
  },
  emptySubText: {
    fontSize: 14,
    color: '#fff',
    marginTop: 8,
    opacity: 0.8,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  medicineCard: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  medicineInfo: {
    flex: 1,
  },
  medicineName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  expiryDate: {
    fontSize: 14,
    color: '#666',
    marginBottom: 3,
  },
  daysText: {
    fontSize: 14,
    color: '#666',
  },
  statusContainer: {
    alignItems: 'center',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 5,
  },
});

export default ExpiryTracker;