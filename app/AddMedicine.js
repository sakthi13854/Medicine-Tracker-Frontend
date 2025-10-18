import React, { useState, useEffect } from "react";
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  ScrollView, 
  Alert,
  Modal,
  Platform
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Icon from "react-native-vector-icons/FontAwesome";
import { useNavigation } from "@react-navigation/native";
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import DateTimePicker from '@react-native-community/datetimepicker';

// ✅ CENTRALIZED API CONFIGURATION
const API_CONFIG = {
  BASE_URL:'https://medicine-tracker1.onrender.com'
};

const medicineTypes = ["Tablet", "Syrup", "Injection"];
const routineOptions = ["6hours", "8hours", "12hours", "24hours"];

const AddMedicine = ({ route }) => {
  const navigation = useNavigation();
  
  const [userId, setUserId] = useState("");
  const [medicineName, setMedicineName] = useState("");
  const [dosage, setDosage] = useState("");
  const [routine, setRoutine] = useState(routineOptions[0]);
  const [startDate, setStartDate] = useState(new Date());
  const [endDate, setEndDate] = useState(new Date());
  const [expiryDate, setExpiryDate] = useState(new Date());
  const [type, setType] = useState(medicineTypes[0]);
  const [loading, setLoading] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [showExpiryDatePicker, setShowExpiryDatePicker] = useState(false);
  const [showTypeDropdown, setShowTypeDropdown] = useState(false);
  const [showRoutineDropdown, setShowRoutineDropdown] = useState(false);

  // ✅ USER-SPECIFIC STORAGE KEY HELPER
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

  // ✅ Update pending count when userId changes
  useEffect(() => {
    if (userId) {
      updatePendingCount();
    }
  }, [userId]);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      const wasOffline = !isOnline;
      setIsOnline(state.isConnected);
      
      if (wasOffline && state.isConnected && userId) {
        console.log('📡 Back online - attempting sync...');
        syncPendingMedicines();
      }
    });

    return () => unsubscribe();
  }, [isOnline, userId]);

  // ✅ USER-SPECIFIC PENDING COUNT
  const updatePendingCount = async () => {
    if (!userId) return;
    
    try {
      const storageKey = getUserStorageKey('pendingMedicines');
      const pending = await AsyncStorage.getItem(storageKey);
      if (pending) {
        const medicines = JSON.parse(pending);
        setPendingCount(medicines.length);
        console.log(`📊 Pending medicines count for user ${userId}: ${medicines.length}`);
      } else {
        setPendingCount(0);
        console.log(`📊 No pending medicines for user ${userId}`);
      }
    } catch (error) {
      console.error('❌ Error counting pending medicines:', error);
      setPendingCount(0);
    }
  };

  // ✅ USER-SPECIFIC OFFLINE SAVE
  const saveMedicineOffline = async (medicineData) => {
    if (!userId) {
      console.error('❌ Cannot save offline without user ID');
      return false;
    }

    try {
      const storageKey = getUserStorageKey('pendingMedicines');
      const pending = await AsyncStorage.getItem(storageKey);
      const medicines = pending ? JSON.parse(pending) : [];
      
      const newMedicine = {
        ...medicineData,
        id: Date.now().toString(),
        timestamp: new Date().toISOString(),
        status: 'pending'
      };
      
      medicines.push(newMedicine);
      await AsyncStorage.setItem(storageKey, JSON.stringify(medicines));
      
      console.log(`💾 Medicine saved offline for user ${userId}:`, newMedicine);
      return true;
    } catch (error) {
      console.error('❌ Error saving medicine offline:', error);
      return false;
    }
  };

  // ✅ USER-SPECIFIC SYNC
  const syncPendingMedicines = async () => {
    if (!userId) {
      console.log('⚠️ Cannot sync without user ID');
      return;
    }

    try {
      const storageKey = getUserStorageKey('pendingMedicines');
      const pending = await AsyncStorage.getItem(storageKey);
      
      if (!pending) {
        console.log(`ℹ️ No pending medicines to sync for user ${userId}`);
        return;
      }

      const medicines = JSON.parse(pending);
      if (medicines.length === 0) {
        console.log(`ℹ️ Pending medicines array is empty for user ${userId}`);
        return;
      }

      console.log(`🔄 Syncing ${medicines.length} pending medicines for user ${userId}...`);
      
      const failedMedicines = [];
      let successCount = 0;

      for (const medicine of medicines) {
        try {
          const url = `${API_CONFIG.BASE_URL}/Medicine/add?user_id=${medicine.user_id}`;
          console.log(`📤 Syncing medicine to: ${url}`);
          
          const response = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(medicine.payload),
          });

          if (response.ok) {
            successCount++;
            console.log(`✅ Medicine synced successfully for user ${userId}:`, medicine.id);
          } else {
            const errorData = await response.json();
            console.error(`❌ Failed to sync medicine for user ${userId}:`, medicine.id, errorData);
            failedMedicines.push(medicine);
          }
        } catch (error) {
          console.error(`❌ Error syncing medicine for user ${userId}:`, medicine.id, error);
          failedMedicines.push(medicine);
        }
      }

      // ✅ Update USER-SPECIFIC storage with failed medicines only
      if (failedMedicines.length > 0) {
        await AsyncStorage.setItem(storageKey, JSON.stringify(failedMedicines));
        console.log(`⚠️ ${failedMedicines.length} medicines failed to sync for user ${userId}`);
      } else {
        await AsyncStorage.removeItem(storageKey);
        console.log(`✅ All pending medicines synced successfully for user ${userId}`);
      }

      await updatePendingCount();

      if (successCount > 0) {
        Alert.alert(
          'Sync Complete',
          `${successCount} medicine(s) synced successfully!${
            failedMedicines.length > 0 ? `\n${failedMedicines.length} failed to sync.` : ''
          }`
        );
      }
    } catch (error) {
      console.error('❌ Error during sync:', error);
      Alert.alert('Sync Error', 'Failed to sync pending medicines. Will retry later.');
    }
  };

  const formatDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const onStartDateChange = (event, selectedDate) => {
    setShowStartDatePicker(Platform.OS === 'ios');
    if (selectedDate) {
      setStartDate(selectedDate);
    }
  };

  const onEndDateChange = (event, selectedDate) => {
    setShowEndDatePicker(Platform.OS === 'ios');
    if (selectedDate) {
      setEndDate(selectedDate);
    }
  };

  const onExpiryDateChange = (event, selectedDate) => {
    setShowExpiryDatePicker(Platform.OS === 'ios');
    if (selectedDate) {
      setExpiryDate(selectedDate);
    }
  };

  const handleOnlineSubmit = async (payload) => {
    try {
      const url = `${API_CONFIG.BASE_URL}/Medicine/add?user_id=${userId}`;
      console.log(`📤 Submitting to: ${url} for user ${userId}`);
      console.log('📦 Payload:', payload);
      
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      
      if (response.ok) {
        const result = await response.json();
        console.log(`✅ Medicine added successfully for user ${userId}:`, result);
        Alert.alert("Success", "Medicine added successfully!");
        navigation.goBack();
        return true;
      } else {
        const err = await response.json();
        console.error('❌ Server error:', err);
        Alert.alert("Error", err.detail || "Failed to add medicine");
        return false;
      }
    } catch (error) {
      console.error('❌ Online submission error:', error);
      throw error;
    }
  };

  const handleSubmit = async () => {
    // ✅ Validate user ID
    if (!userId) {
      Alert.alert("Error", "User ID not found. Please login again.");
      navigation.navigate('Login');
      return;
    }

    if (!medicineName || !dosage || !routine || !type) {
      Alert.alert("Validation Error", "Please fill all required fields.");
      return;
    }

    // Date validation
    if (endDate < startDate) {
      Alert.alert("Validation Error", "End date cannot be before start date.");
      return;
    }

    setLoading(true);
    const payload = {
      MedicineName: medicineName,
      dosage: dosage,
      routine: routine,
      start_date: formatDate(startDate),
      end_date: formatDate(endDate),
      expiry_date: formatDate(expiryDate),
      Type: type,
    };

    console.log(`📋 Submitting medicine for user ${userId}`);

    try {
      if (isOnline) {
        try {
          await handleOnlineSubmit(payload);
        } catch (error) {
          console.log(`⚠️ Online submission failed for user ${userId}, saving offline...`);
          const saved = await saveMedicineOffline({
            user_id: userId,
            payload
          });
          
          if (saved) {
            await updatePendingCount();
            Alert.alert(
              "Saved Offline",
              "Medicine saved locally. It will be synced when connection is restored.",
              [{ text: "OK", onPress: () => navigation.goBack() }]
            );
          } else {
            Alert.alert("Error", "Failed to save medicine. Please try again.");
          }
        }
      } else {
        const saved = await saveMedicineOffline({
          user_id: userId,
          payload
        });
        
        if (saved) {
          await updatePendingCount();
          Alert.alert(
            "Saved Offline",
            "You are offline. Medicine saved locally and will be synced when you're back online.",
            [{ text: "OK", onPress: () => navigation.goBack() }]
          );
        } else {
          Alert.alert("Error", "Failed to save medicine offline. Please try again.");
        }
      }
    } catch (error) {
      console.error('❌ Submit error:', error);
      Alert.alert("Error", "An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleManualSync = async () => {
    if (!isOnline) {
      Alert.alert("Offline", "Cannot sync while offline. Please connect to the internet.");
      return;
    }
    
    if (pendingCount === 0) {
      Alert.alert("Info", "No pending medicines to sync.");
      return;
    }

    Alert.alert(
      "Sync Pending Medicines",
      `Sync ${pendingCount} pending medicine(s) for your account?`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Sync Now", onPress: syncPendingMedicines }
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerText}>Add Medicine</Text>
        <TouchableOpacity onPress={handleManualSync}>
          <View style={styles.syncButton}>
            <Icon name="refresh" size={20} color="#fff" />
            {pendingCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{pendingCount}</Text>
              </View>
            )}
          </View>
        </TouchableOpacity>
      </View>

      <View style={[styles.statusBanner, isOnline ? styles.onlineBanner : styles.offlineBanner]}>
        <Icon 
          name={isOnline ? "wifi" : "times-circle"} 
          size={14} 
          color="#fff" 
        />
        <Text style={styles.statusText}>
          {isOnline ? "Online" : "Offline - Medicines will be saved locally"}
        </Text>
      </View>

      {pendingCount > 0 && (
        <TouchableOpacity 
          style={styles.pendingBanner} 
          onPress={handleManualSync}
        >
          <Icon name="cloud-upload" size={16} color="#FF9800" />
          <Text style={styles.pendingText}>
            {pendingCount} medicine(s) waiting to sync
          </Text>
          <Icon name="chevron-right" size={14} color="#FF9800" />
        </TouchableOpacity>
      )}

      <ScrollView contentContainerStyle={styles.form}>
        <View style={styles.formGroup}>
          <Text style={styles.label}>Medicine Name</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter medicine name"
            placeholderTextColor="#aaa"
            value={medicineName}
            onChangeText={setMedicineName}
          />
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Dosage</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., 400mg"
            placeholderTextColor="#aaa"
            value={dosage}
            onChangeText={setDosage}
          />
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Type</Text>
          <TouchableOpacity
            style={styles.dropdown}
            onPress={() => setShowTypeDropdown(true)}
          >
            <Text style={styles.dropdownText}>{type}</Text>
            <Icon name="chevron-down" size={16} color="#11576b" />
          </TouchableOpacity>
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Routine</Text>
          <TouchableOpacity
            style={styles.dropdown}
            onPress={() => setShowRoutineDropdown(true)}
          >
            <Text style={styles.dropdownText}>{routine}</Text>
            <Icon name="chevron-down" size={16} color="#11576b" />
          </TouchableOpacity>
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Start Date</Text>
          <TouchableOpacity
            style={styles.dateInput}
            onPress={() => setShowStartDatePicker(true)}
          >
            <Icon name="calendar" size={18} color="#11576b" />
            <Text style={styles.dateText}>{formatDate(startDate)}</Text>
          </TouchableOpacity>
          {showStartDatePicker && (
            <DateTimePicker
              value={startDate}
              mode="date"
              display="default"
              onChange={onStartDateChange}
            />
          )}
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>End Date</Text>
          <TouchableOpacity
            style={styles.dateInput}
            onPress={() => setShowEndDatePicker(true)}
          >
            <Icon name="calendar" size={18} color="#11576b" />
            <Text style={styles.dateText}>{formatDate(endDate)}</Text>
          </TouchableOpacity>
          {showEndDatePicker && (
            <DateTimePicker
              value={endDate}
              mode="date"
              display="default"
              onChange={onEndDateChange}
            />
          )}
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Expiry Date</Text>
          <TouchableOpacity
            style={styles.dateInput}
            onPress={() => setShowExpiryDatePicker(true)}
          >
            <Icon name="calendar" size={18} color="#11576b" />
            <Text style={styles.dateText}>{formatDate(expiryDate)}</Text>
          </TouchableOpacity>
          {showExpiryDatePicker && (
            <DateTimePicker
              value={expiryDate}
              mode="date"
              display="default"
              onChange={onExpiryDateChange}
            />
          )}
        </View>

        <TouchableOpacity
          style={styles.addButton}
          onPress={handleSubmit}
          disabled={loading}
        >
          <Text style={styles.addButtonText}>
            {loading ? "Processing..." : isOnline ? "Add Medicine" : "Save Offline"}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal
        visible={showTypeDropdown}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowTypeDropdown(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowTypeDropdown(false)}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Medicine Type</Text>
              <TouchableOpacity onPress={() => setShowTypeDropdown(false)}>
                <Icon name="times" size={24} color="#11576b" />
              </TouchableOpacity>
            </View>
            {medicineTypes.map((item) => (
              <TouchableOpacity
                key={item}
                style={[
                  styles.modalItem,
                  type === item && styles.selectedModalItem
                ]}
                onPress={() => {
                  setType(item);
                  setShowTypeDropdown(false);
                }}
              >
                <Text style={[
                  styles.modalItemText,
                  type === item && styles.selectedModalItemText
                ]}>
                  {item}
                </Text>
                {type === item && (
                  <Icon name="check" size={18} color="#87CEEB" />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal
        visible={showRoutineDropdown}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowRoutineDropdown(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowRoutineDropdown(false)}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Routine</Text>
              <TouchableOpacity onPress={() => setShowRoutineDropdown(false)}>
                <Icon name="times" size={24} color="#11576b" />
              </TouchableOpacity>
            </View>
            {routineOptions.map((item) => (
              <TouchableOpacity
                key={item}
                style={[
                  styles.modalItem,
                  routine === item && styles.selectedModalItem
                ]}
                onPress={() => {
                  setRoutine(item);
                  setShowRoutineDropdown(false);
                }}
              >
                <Text style={[
                  styles.modalItemText,
                  routine === item && styles.selectedModalItemText
                ]}>
                  {item}
                </Text>
                {routine === item && (
                  <Icon name="check" size={18} color="#87CEEB" />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#87CEEB" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingVertical: 15 },
  headerText: { fontSize: 20, fontWeight: "bold", color: "#fff" },
  syncButton: { position: 'relative' },
  badge: { position: 'absolute', top: -8, right: -8, backgroundColor: '#FF5252', borderRadius: 10, minWidth: 20, height: 20, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 4 },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: 'bold' },
  statusBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 8, paddingHorizontal: 15 },
  onlineBanner: { backgroundColor: '#4CAF50' },
  offlineBanner: { backgroundColor: '#FF9800' },
  statusText: { color: '#fff', fontSize: 13, fontWeight: '600', marginLeft: 8 },
  pendingBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF3E0', paddingVertical: 12, paddingHorizontal: 20, gap: 10 },
  pendingText: { flex: 1, color: '#E65100', fontSize: 14, fontWeight: '600' },
  form: { padding: 20, flexGrow: 1 },
  formGroup: { marginBottom: 20 },
  label: { fontWeight: "bold", marginBottom: 7, color: "#11576b", fontSize: 16 },
  input: { backgroundColor: "#fff", borderRadius: 10, borderWidth: 1, borderColor: "#ADD8E6", padding: 12, fontSize: 16, color: "#222" },
  dropdown: { backgroundColor: "#fff", borderRadius: 10, borderWidth: 1, borderColor: "#ADD8E6", padding: 12, fontSize: 16, color: "#222", flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dropdownText: { fontSize: 16, color: "#222" },
  dateInput: { backgroundColor: "#fff", borderRadius: 10, borderWidth: 1, borderColor: "#ADD8E6", padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  dateText: { fontSize: 16, color: "#222" },
  addButton: { backgroundColor: "#fff", paddingVertical: 16, alignItems: "center", borderRadius: 30, marginTop: 30, elevation: 3, shadowColor: "#ADD8E6", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.12, shadowRadius: 4 },
  addButtonText: { color: "#87CEEB", fontSize: 18, fontWeight: "bold" },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingBottom: 30 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#E0E0E0' },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#11576b' },
  modalItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#F5F5F5' },
  selectedModalItem: { backgroundColor: '#E3F2FD' },
  modalItemText: { fontSize: 16, color: '#222' },
  selectedModalItemText: { color: '#87CEEB', fontWeight: '600' }
});

export default AddMedicine;