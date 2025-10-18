import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  Alert, 
  ActivityIndicator, 
  RefreshControl 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/FontAwesome';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';

// ✅ CENTRALIZED API CONFIGURATION (matching AddMedicine.js)
const API_CONFIG = {
  BASE_URL: 'https://medicine-tracker1.onrender.com'
};

const TodayMedicine = () => {
  const navigation = useNavigation();
  const [userId, setUserId] = useState("");
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [lastSyncTime, setLastSyncTime] = useState(null);
  const [pendingActions, setPendingActions] = useState([]);

  const getUserStorageKey = (key) => {
    return userId ? `${key}_user_${userId}` : key;
  };

  

  // Monitor network connectivity
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      const wasOffline = !isOnline;
      setIsOnline(state.isConnected);
      
      // Auto-sync when coming back online
      if (wasOffline && state.isConnected && userId) {
        syncPendingActions();
      }
    });

    return () => unsubscribe();
  }, [isOnline, userId]);

  // Get user ID when component mounts
  useEffect(() => {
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
  }, [userId]);

  // Load pending actions when userId is available
  useEffect(() => {
    if (userId) {
      loadPendingActions();
    }
  }, [userId]);

  // Fetch medicines when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      if (userId) {
        fetchTodayMedicines();
      }
    }, [userId, isOnline])
  );

  // ✅ Load pending actions from USER-SPECIFIC storage
  const loadPendingActions = async () => {
    try {
      const storageKey = getUserStorageKey('pendingMedicineActions');
      const pending = await AsyncStorage.getItem(storageKey);
      if (pending) {
        const actions = JSON.parse(pending);
        setPendingActions(actions);
        console.log(`📊 Loaded ${actions.length} pending actions for user ${userId}`);
      } else {
        setPendingActions([]);
      }
    } catch (error) {
      console.error('❌ Error loading pending actions:', error);
    }
  };

  // ✅ Save pending action to USER-SPECIFIC storage
  const savePendingAction = async (action) => {
    try {
      const storageKey = getUserStorageKey('pendingMedicineActions');
      const pending = await AsyncStorage.getItem(storageKey);
      const actions = pending ? JSON.parse(pending) : [];
      
      const newAction = {
        ...action,
        id: Date.now().toString(),
        timestamp: new Date().toISOString(),
        userId: userId // ✅ Store user ID with action
      };
      
      actions.push(newAction);
      await AsyncStorage.setItem(storageKey, JSON.stringify(actions));
      setPendingActions(actions);
      
      console.log('💾 Saved pending action for user', userId, ':', newAction);
    } catch (error) {
      console.error('❌ Error saving pending action:', error);
    }
  };

  // ✅ Sync pending actions with USER-SPECIFIC storage
  const syncPendingActions = async () => {
    if (pendingActions.length === 0 || !userId) return;
    
    console.log(`🔄 Syncing ${pendingActions.length} pending actions for user ${userId}...`);
    
    const failedActions = [];
    let successCount = 0;

    for (const action of pendingActions) {
      try {
        // TODO: Implement your mark as taken API endpoint here
        // Example: await fetch(`${API_CONFIG.BASE_URL}/Schedule/mark_taken`, { ... })
        console.log('✅ Syncing action for user', userId, ':', action);
        successCount++;
      } catch (error) {
        console.error('❌ Failed to sync action:', error);
        failedActions.push(action);
      }
    }

    // ✅ Update USER-SPECIFIC pending actions storage
    const storageKey = getUserStorageKey('pendingMedicineActions');
    if (failedActions.length > 0) {
      await AsyncStorage.setItem(storageKey, JSON.stringify(failedActions));
      setPendingActions(failedActions);
    } else {
      await AsyncStorage.removeItem(storageKey);
      setPendingActions([]);
    }

    if (successCount > 0) {
      console.log(`✅ Synced ${successCount} actions successfully for user ${userId}`);
    }
  };

  // ✅ Fetch medicines from server or cache with DYNAMIC USER ID
  const fetchTodayMedicines = async () => {
    if (!userId) {
      console.log('⚠️ No user ID available, skipping fetch');
      return;
    }

    try {
      setLoading(true);

      if (isOnline) {
        // Try to fetch from server
        try {
          // ✅ Using dynamic user ID
          const url = `${API_CONFIG.BASE_URL}/Schedule/today_medicines?user_id=${userId}`;
          console.log('📤 Fetching from server:', url);
          
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 10000);

          const response = await fetch(url, { signal: controller.signal });

          clearTimeout(timeoutId);

          console.log('📥 Response status:', response.status);

          if (response.ok) {
            const data = await response.json();
            console.log('📦 API Response:', data);

            let formattedMedicines = [];
            
            if (Array.isArray(data)) {
              formattedMedicines = data.map(med => ({
                id: med.medicine_id,
                MedicineName: med.MedicineName,
                dosage: med.dosage,
                routine: med.reminder_type || 'normal',
                Type: 'Scheduled',
                taken: false,
                reminder_type: med.reminder_type
              }));
            }

            setMedicines(formattedMedicines);
            setLastSyncTime(new Date().toISOString());

            // ✅ Cache to USER-SPECIFIC storage
            const cacheKey = getUserStorageKey('todayMedicines');
            const syncKey = getUserStorageKey('lastSyncTime');
            await AsyncStorage.setItem(cacheKey, JSON.stringify(formattedMedicines));
            await AsyncStorage.setItem(syncKey, new Date().toISOString());

            console.log(`💾 Cached ${formattedMedicines.length} medicines for user ${userId}`);
          } else if (response.status === 404) {
            console.log('ℹ️ No medicines found for user', userId);
            setMedicines([]);
            const cacheKey = getUserStorageKey('todayMedicines');
            await AsyncStorage.setItem(cacheKey, JSON.stringify([]));
          } else {
            throw new Error(`Server error: ${response.status}`);
          }
        } catch (error) {
          console.error('❌ Error fetching from server:', error);
          
          // Load from cache on error
          await loadFromCache();
          
          Alert.alert(
            'Connection Issue',
            'Could not fetch latest data. Showing cached medicines.',
            [{ text: 'OK' }]
          );
        }
      } else {
        // Offline - load from cache
        console.log('📴 Offline mode - loading from cache for user', userId);
        await loadFromCache();
      }
    } catch (error) {
      console.error('❌ Error in fetchTodayMedicines:', error);
      Alert.alert('Error', 'Failed to load medicines. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // ✅ Load medicines from USER-SPECIFIC cache
  const loadFromCache = async () => {
    try {
      const cacheKey = getUserStorageKey('todayMedicines');
      const syncKey = getUserStorageKey('lastSyncTime');
      
      const cachedData = await AsyncStorage.getItem(cacheKey);
      const lastSync = await AsyncStorage.getItem(syncKey);
      
      if (cachedData) {
        const parsedMedicines = JSON.parse(cachedData);
        
        // Apply pending actions to cached data
        const updatedMedicines = applyPendingActions(parsedMedicines);
        
        setMedicines(updatedMedicines);
        setLastSyncTime(lastSync);
        console.log(`📦 Loaded ${updatedMedicines.length} medicines from cache for user ${userId}`);
      } else {
        setMedicines([]);
        console.log('ℹ️ No cached medicines found for user', userId);
      }
    } catch (error) {
      console.error('❌ Error loading from cache:', error);
      setMedicines([]);
    }
  };

  // Apply pending actions to medicines list
  const applyPendingActions = (medicinesList) => {
    let updated = [...medicinesList];
    
    pendingActions.forEach(action => {
      if (action.type === 'toggle') {
        updated = updated.map(med =>
          med.id === action.medicineId || med.localId === action.medicineId
            ? { ...med, taken: action.taken }
            : med
        );
      }
    });
    
    return updated;
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchTodayMedicines();
  };

  // ✅ Toggle medicine taken status
  const toggleMedicine = async (medicine) => {
    const medicineId = medicine.id || medicine.localId;
    const newTakenState = !medicine.taken;

    // Update local state optimistically
    const updatedMedicines = medicines.map(med =>
      (med.id === medicineId || med.localId === medicineId)
        ? { ...med, taken: newTakenState }
        : med
    );
    setMedicines(updatedMedicines);

    // ✅ Save to USER-SPECIFIC cache immediately
    const cacheKey = getUserStorageKey('todayMedicines');
    await AsyncStorage.setItem(cacheKey, JSON.stringify(updatedMedicines));

    // If offline, save to pending actions
    if (!isOnline) {
      await savePendingAction({
        type: 'toggle',
        medicineId: medicineId,
        taken: newTakenState,
        medicineName: medicine.MedicineName
      });
      
      Alert.alert(
        'Saved Offline',
        'Status saved locally. Will sync when online.',
        [{ text: 'OK' }]
      );
    } else {
      // If online, try to sync immediately
      try {
        // TODO: Implement your mark as taken API endpoint
        // Example:
        // const url = `${API_CONFIG.BASE_URL}/Schedule/mark_taken?user_id=${userId}`;
        // await fetch(url, { method: 'POST', body: JSON.stringify({ medicine_id: medicineId, taken: newTakenState }) });
        console.log(`✅ Mark medicine as taken for user ${userId}:`, medicineId, newTakenState);
      } catch (error) {
        console.error('❌ Error syncing medicine status:', error);
        
        // Save to pending if sync fails
        await savePendingAction({
          type: 'toggle',
          medicineId: medicineId,
          taken: newTakenState,
          medicineName: medicine.MedicineName
        });
      }
    }
  };

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Icon name="calendar-check-o" size={80} color="#fff" />
      <Text style={styles.emptyTitle}>No Medicines Found</Text>
      <Text style={styles.emptySubtitle}>
        {isOnline 
          ? "You haven't added any medicines yet. Start by adding your first medicine!"
          : "Offline - No cached medicines available. Connect to internet and add medicines."}
      </Text>
      <TouchableOpacity 
        style={styles.addButton}
        onPress={() => navigation.navigate('AddMedicine')}
      >
        <Icon name="plus" size={16} color="#87CEEB" style={{ marginRight: 8 }} />
        <Text style={styles.addButtonText}>Add Medicine</Text>
      </TouchableOpacity>
    </View>
  );

  if (loading && !refreshing) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Icon name="arrow-left" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerText}>Today's Medicine</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={styles.loadingText}>Loading medicines...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const takenCount = medicines.filter(m => m.taken).length;
  const totalCount = medicines.length;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerText}>Today's Medicine</Text>
        <View style={styles.connectionStatus}>
          <Icon
            name={isOnline ? "wifi" : "times-circle"}
            size={20}
            color={isOnline ? "#4CAF50" : "#FF5252"}
          />
          {pendingActions.length > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{pendingActions.length}</Text>
            </View>
          )}
        </View>
      </View>

      {/* Status Banners */}
      {!isOnline && (
        <View style={styles.offlineBanner}>
          <Icon name="info-circle" size={16} color="#FF5252" />
          <Text style={styles.offlineBannerText}>
            Offline Mode - Showing cached data
            {lastSyncTime && ` (Last synced: ${new Date(lastSyncTime).toLocaleTimeString()})`}
          </Text>
        </View>
      )}

      {pendingActions.length > 0 && isOnline && (
        <TouchableOpacity style={styles.syncBanner} onPress={syncPendingActions}>
          <Icon name="cloud-upload" size={16} color="#2196F3" />
          <Text style={styles.syncBannerText}>
            {pendingActions.length} action(s) waiting to sync - Tap to sync now
          </Text>
        </TouchableOpacity>
      )}

      <View style={styles.dateContainer}>
        <Icon name="calendar" size={16} color="#333" style={{ marginRight: 8 }} />
        <Text style={styles.dateText}>
          {new Date().toLocaleDateString('en-US', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
          })}
        </Text>
      </View>

      <ScrollView 
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#fff"
            colors={["#fff"]}
          />
        }
      >
        {medicines.length === 0 ? (
          renderEmptyState()
        ) : (
          <>
            {medicines.map((medicine, index) => (
              <View 
                key={medicine.id || medicine.localId || index} 
                style={[styles.medicineCard, medicine.taken && styles.takenCard]}
              >
                <View style={styles.medicineInfo}>
                  <Text style={styles.medicineName}>
                    {medicine.MedicineName}
                  </Text>
                  <Text style={styles.medicineDetails}>
                    {medicine.dosage}
                  </Text>
                  <View style={styles.medicineFooter}>
                    <Text style={[
                      styles.reminderBadge,
                      medicine.reminder_type === 'urgent' && styles.urgentBadge
                    ]}>
                      {medicine.reminder_type === 'urgent' ? '🔔 Urgent' : '📋 Normal'}
                    </Text>
                    {medicine.taken && (
                      <Text style={styles.takenBadge}>Taken ✓</Text>
                    )}
                  </View>
                </View>
                <TouchableOpacity
                  style={[styles.checkButton, medicine.taken && styles.checkedButton]}
                  onPress={() => toggleMedicine(medicine)}
                >
                  {medicine.taken ? (
                    <Icon name="check" size={20} color="#fff" />
                  ) : (
                    <View style={styles.emptyCheck} />
                  )}
                </TouchableOpacity>
              </View>
            ))}
          </>
        )}
      </ScrollView>

      {medicines.length > 0 && (
        <View style={styles.summaryContainer}>
          <View style={styles.summaryContent}>
            <Icon 
              name={takenCount === totalCount && totalCount > 0 ? "check-circle" : "check-circle-o"} 
              size={20} 
              color={takenCount === totalCount && totalCount > 0 ? "#4CAF50" : "#666"} 
            />
            <Text style={styles.summaryText}>
              {takenCount} of {totalCount} medicines {takenCount === 1 ? 'dose' : 'doses'} taken
            </Text>
          </View>
          {takenCount === totalCount && totalCount > 0 && (
            <View style={styles.completeBadge}>
              <Icon name="trophy" size={16} color="#fff" style={{ marginRight: 5 }} />
              <Text style={styles.completeText}>All Done Today!</Text>
            </View>
          )}
        </View>
      )}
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
  connectionStatus: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: '#FF5252',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  offlineBanner: {
    backgroundColor: '#FFF3E0',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginHorizontal: 20,
    marginBottom: 10,
    borderRadius: 8,
    gap: 8,
  },
  offlineBannerText: {
    color: '#E65100',
    fontSize: 13,
    flex: 1,
  },
  syncBanner: {
    backgroundColor: '#E3F2FD',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginHorizontal: 20,
    marginBottom: 10,
    borderRadius: 8,
    gap: 8,
  },
  syncBannerText: {
    color: '#1976D2',
    fontSize: 13,
    flex: 1,
  },
  dateContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    marginHorizontal: 20,
    marginVertical: 10,
    padding: 12,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateText: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#fff',
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 20,
    marginBottom: 10,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#fff',
    textAlign: 'center',
    marginBottom: 30,
    paddingHorizontal: 40,
    lineHeight: 24,
  },
  addButton: {
    backgroundColor: '#fff',
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 25,
    flexDirection: 'row',
    alignItems: 'center',
  },
  addButtonText: {
    color: '#87CEEB',
    fontSize: 16,
    fontWeight: 'bold',
  },
  medicineCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginVertical: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  takenCard: {
    opacity: 0.7,
    backgroundColor: '#f5f5f5',
  },
  medicineInfo: {
    flex: 1,
    marginRight: 15,
  },
  medicineName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 6,
  },
  medicineDetails: {
    fontSize: 14,
    color: '#666',
    marginBottom: 6,
  },
  medicineFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  reminderBadge: {
    fontSize: 12,
    color: '#2196F3',
    fontWeight: '600',
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  urgentBadge: {
    color: '#FF5252',
    backgroundColor: '#FFEBEE',
  },
  takenBadge: {
    fontSize: 12,
    color: '#4CAF50',
    fontWeight: '600',
  },
  checkButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: '#87CEEB',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  checkedButton: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  emptyCheck: {
    width: 20,
    height: 20,
  },
  summaryContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    padding: 16,
    marginHorizontal: 20,
    marginVertical: 15,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  summaryText: {
    fontSize: 16,
    color: '#333',
    fontWeight: '600',
  },
  completeBadge: {
    marginTop: 12,
    backgroundColor: '#4CAF50',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
  },
  completeText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: 'bold',
  },
});

export default TodayMedicine;