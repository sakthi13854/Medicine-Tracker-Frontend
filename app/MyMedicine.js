import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/FontAwesome';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';

const STORAGE_KEY = '@medicines';
const PENDING_ACTIONS_KEY = '@pending_actions';

const MyMedicine = () => {
  const navigation = useNavigation();
  const [userId, setUserId] = useState("");
  const [medicines, setMedicines] = useState([]);
  const [isOnline, setIsOnline] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [pendingActions, setPendingActions] = useState([]);
  
const getUserStorageKey = (key) => {
    return userId ? `${key}_user_${userId}` : key;
  };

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
        Alert.alert('Error', 'Failed to load user information.');
      }
    };
    fetchUserId();
  }, []);
  // Load data on mount
  useEffect(() => {
  if (userId) {
    initializeData();
    loadPendingActions();
  }
}, [userId]);


  // Monitor network connectivity
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      const wasOffline = !isOnline;
      setIsOnline(state.isConnected);
      
      // If coming back online, fetch fresh data and sync pending actions
      if (state.isConnected && wasOffline) {
        fetchMedicinesFromServer();
        syncPendingActions();
      }
    });

    return () => unsubscribe();
  }, [isOnline, pendingActions]);

  // Initialize data - try server first, then AsyncStorage
  const initializeData = async () => {
    setIsLoading(true);
    const netInfo = await NetInfo.fetch();
    
    if (netInfo.isConnected) {
      // Online: Fetch from server
      await fetchMedicinesFromServer();
    } else {
      // Offline: Load from AsyncStorage
      await loadMedicinesFromStorage();
    }
    setIsLoading(false);
  };

  // Fetch medicines from server
  const fetchMedicinesFromServer = async () => {
    try {
      const response = await fetch(
        `https://medicine-tracker1.onrender.com/Medicine/my_medicines?user_id=${userId}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch medicines');
      }

      const result = await response.json();
      
      if (result.success && result.data) {
        // Transform API data to match your component structure
        const transformedMedicines = result.data.map(med => ({
          id: med.id,
          name: med.MedicineName || med.name,
          dosage: med.dosage,
          frequency: med.routine || med.frequency,
          time: med.time || 'Not set',
          duration: med.expiry_date ? `Until ${med.expiry_date}` : 'Ongoing',
        }));
        
        setMedicines(transformedMedicines);
        // Cache in AsyncStorage for offline use
        await saveMedicinesToStorage(transformedMedicines);
      } else {
        // If no data from server, try loading from cache
        await loadMedicinesFromStorage();
      }
    } catch (error) {
      console.error('Error fetching medicines:', error);
      // On error, fall back to cached data
      await loadMedicinesFromStorage();
    }
  };

  // Load medicines from AsyncStorage (offline fallback)
  const loadMedicinesFromStorage = async () => {
    try {
      const storedMedicines = await AsyncStorage.getItem(STORAGE_KEY);
      if (storedMedicines) {
        setMedicines(JSON.parse(storedMedicines));
      } else {
        // No cached data available
        setMedicines([]);
      }
    } catch (error) {
      console.error('Error loading medicines from storage:', error);
      setMedicines([]);
    }
  };

  // Save medicines to AsyncStorage
  const saveMedicinesToStorage = async (medicineData) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(medicineData));
    } catch (error) {
      console.error('Error saving medicines:', error);
    }
  };

  // Load pending actions from AsyncStorage
  const loadPendingActions = async () => {
    try {
      const stored = await AsyncStorage.getItem(PENDING_ACTIONS_KEY);
      if (stored) {
        setPendingActions(JSON.parse(stored));
      }
    } catch (error) {
      console.error('Error loading pending actions:', error);
    }
  };

  // Save pending action
  const savePendingAction = async (action) => {
    try {
      const newPendingActions = [...pendingActions, action];
      setPendingActions(newPendingActions);
      await AsyncStorage.setItem(PENDING_ACTIONS_KEY, JSON.stringify(newPendingActions));
    } catch (error) {
      console.error('Error saving pending action:', error);
    }
  };

  // Sync pending actions with server
  const syncPendingActions = async () => {
    if (pendingActions.length === 0 || isSyncing || !isOnline) return;

    setIsSyncing(true);
    const successfulActions = [];

    try {
      for (const action of pendingActions) {
        try {
          if (action.type === 'delete') {
            const response = await fetch(
              `http://localhost:8000/Medicine/delete_medicine?user_id=${userId}&medicine_id=${action.medicineId}`,
              {
                method: 'DELETE',
                headers: {
                  'Content-Type': 'application/json',
                },
              }
            );

            if (response.ok) {
              successfulActions.push(action);
            }
          } else if (action.type === 'add') {
            const response = await fetch(
              `http://localhost:8000/Medicine/add_medicine`,
              {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  user_id: userId,
                  ...action.medicine,
                }),
              }
            );

            if (response.ok) {
              successfulActions.push(action);
            }
          } else if (action.type === 'update') {
            const response = await fetch(
              `http://localhost:8000/Medicine/update_medicine`,
              {
                method: 'PUT',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  user_id: userId,
                  medicine_id: action.medicineId,
                  ...action.updates,
                }),
              }
            );

            if (response.ok) {
              successfulActions.push(action);
            }
          }
        } catch (error) {
          console.error('Error syncing action:', error);
        }
      }

      // Remove successfully synced actions
      if (successfulActions.length > 0) {
        const remainingActions = pendingActions.filter(
          action => !successfulActions.includes(action)
        );
        setPendingActions(remainingActions);
        await AsyncStorage.setItem(PENDING_ACTIONS_KEY, JSON.stringify(remainingActions));
        
        // Refresh data from server after sync
        await fetchMedicinesFromServer();
        
        if (remainingActions.length === 0) {
          Alert.alert('Success', 'All changes synced successfully!');
        } else {
          Alert.alert('Partial Sync', `${successfulActions.length} changes synced. ${remainingActions.length} failed.`);
        }
      }
    } catch (error) {
      console.error('Error syncing:', error);
    } finally {
      setIsSyncing(false);
    }
  };

  // Delete medicine with offline support
  const deleteMedicine = (id, name) => {
    Alert.alert(
      'Delete Medicine',
      `Are you sure you want to delete ${name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            // Update local state immediately
            const updatedMedicines = medicines.filter(med => med.id !== id);
            setMedicines(updatedMedicines);
            await saveMedicinesToStorage(updatedMedicines);

            const action = {
              type: 'delete',
              medicineId: id,
              timestamp: Date.now(),
            };

            if (isOnline) {
              // Try to sync immediately if online
              try {
                const response = await fetch(
                  ` https://medicine-tracker1.onrender.com/Medicine/my_medicines?user_id=${userId}`,
                  {
                    method: 'DELETE',
                    headers: {
                      'Content-Type': 'application/json',
                    },
                  }
                );

                if (!response.ok) {
                  throw new Error('Failed to delete');
                }
                
                // Refresh from server after successful delete
                await fetchMedicinesFromServer();
              } catch (error) {
                // If sync fails, save for later
                await savePendingAction(action);
              }
            } else {
              // If offline, save for later
              await savePendingAction(action);
            }
          }
        }
      ]
    );
  };

  // Manual refresh
  const handleRefresh = async () => {
    if (!isOnline) {
      Alert.alert('Offline', 'Please connect to the internet to refresh.');
      return;
    }
    
    setIsLoading(true);
    await fetchMedicinesFromServer();
    await syncPendingActions();
    setIsLoading(false);
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={[styles.container, styles.centerContent]}>
          <ActivityIndicator size="large" color="#fff" />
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
        <Text style={styles.headerText}>My Medicine</Text>
        <TouchableOpacity onPress={handleRefresh} disabled={isSyncing}>
          <Icon 
            name={isSyncing ? "spinner" : "refresh"} 
            size={24} 
            color={isOnline ? "#fff" : "#FFD700"} 
          />
        </TouchableOpacity>
      </View>

      {/* Connection Status Banner */}
      {!isOnline && (
        <View style={styles.offlineBanner}>
          <Icon name="wifi" size={14} color="#fff" />
          <Text style={styles.offlineBannerText}>
            Offline Mode - Showing cached data
          </Text>
        </View>
      )}

      {/* Pending Actions Indicator */}
      {pendingActions.length > 0 && (
        <View style={styles.pendingBanner}>
          <Icon name="clock-o" size={14} color="#fff" />
          <Text style={styles.pendingBannerText}>
            {pendingActions.length} pending change{pendingActions.length > 1 ? 's' : ''} to sync
          </Text>
        </View>
      )}

      <View style={styles.countContainer}>
        <Text style={styles.countText}>
          {medicines.length} Active Medicine{medicines.length !== 1 ? 's' : ''}
        </Text>
      </View>

      <ScrollView style={styles.scrollView}>
        {medicines.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Icon name="medkit" size={50} color="#ccc" />
            <Text style={styles.emptyText}>No medicines found</Text>
            <Text style={styles.emptySubText}>
              {isOnline ? 'Add medicines to get started' : 'Connect to internet to load your medicines'}
            </Text>
          </View>
        ) : (
          medicines.map((medicine) => (
            <View key={medicine.id} style={styles.medicineCard}>
              <View style={styles.medicineHeader}>
                <Text style={styles.medicineName}>{medicine.name}</Text>
                <TouchableOpacity onPress={() => deleteMedicine(medicine.id, medicine.name)}>
                  <Icon name="trash" size={20} color="#FF6B6B" />
                </TouchableOpacity>
              </View>
              
              <View style={styles.detailRow}>
                <Icon name="medkit" size={14} color="#666" />
                <Text style={styles.detailText}>{medicine.dosage}</Text>
              </View>

              <View style={styles.detailRow}>
                <Icon name="repeat" size={14} color="#666" />
                <Text style={styles.detailText}>{medicine.frequency}</Text>
              </View>

              <View style={styles.detailRow}>
                <Icon name="clock-o" size={14} color="#666" />
                <Text style={styles.detailText}>{medicine.time}</Text>
              </View>

              <View style={styles.detailRow}>
                <Icon name="calendar" size={14} color="#666" />
                <Text style={styles.detailText}>{medicine.duration}</Text>
              </View>

              <TouchableOpacity style={styles.editButton}>
                <Text style={styles.editButtonText}>Edit</Text>
              </TouchableOpacity>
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
    marginTop: 10,
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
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
  offlineBanner: {
    backgroundColor: '#FF6B6B',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 8,
    gap: 8,
  },
  offlineBannerText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 8,
  },
  pendingBanner: {
    backgroundColor: '#FFA500',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 8,
    gap: 8,
  },
  pendingBannerText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 8,
  },
  countContainer: {
    backgroundColor: '#ADD8E6',
    marginHorizontal: 20,
    marginVertical: 10,
    padding: 15,
    borderRadius: 10,
  },
  countText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginTop: 15,
  },
  emptySubText: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
    textAlign: 'center',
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
  medicineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  medicineName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 10,
  },
  editButton: {
    backgroundColor: '#87CEEB',
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 5,
    marginTop: 10,
    alignSelf: 'flex-start',
  },
  editButtonText: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '600',
  },
});

export default MyMedicine;