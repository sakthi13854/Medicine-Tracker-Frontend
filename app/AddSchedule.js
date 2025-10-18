import React, { useState, useEffect } from "react";
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  ScrollView, 
  Alert 
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Icon from "react-native-vector-icons/FontAwesome";
import { useNavigation } from "@react-navigation/native";
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';

const daysOfWeek = [
  "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"
];

const reminderTypes = ["normal", "urgent"];

export default function AddSchedule({ route }) {
  const navigation = useNavigation();
  
  const [userId, setUserId] = useState("");
  const [medicineId, setMedicineId] = useState("");
  const [timeOfData, setTimeOfData] = useState("");
  const [dayOfWeek, setDayOfWeek] = useState(daysOfWeek[0]);
  const [dosage, setDosage] = useState("");
  const [reminderType, setReminderType] = useState(reminderTypes[0]);
  const [loading, setLoading] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    const fetchUserId = async () => {
      const id = await AsyncStorage.getItem('user_id');
      if (id) {
        setUserId(id);
      } else {
        Alert.alert('Error', 'User not logged in. Please login again.');
        navigation.navigate('Login');
      }
    };
    fetchUserId();
    updatePendingCount();
  }, []);

  // Monitor network connectivity
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      const wasOffline = !isOnline;
      setIsOnline(state.isConnected);
      
      // If just came back online, sync pending schedules
      if (wasOffline && state.isConnected) {
        syncPendingSchedules();
      }
    });

    return () => unsubscribe();
  }, [isOnline]);

  // Count pending schedules
  const updatePendingCount = async () => {
    try {
      const pending = await AsyncStorage.getItem('pendingSchedules');
      if (pending) {
        const schedules = JSON.parse(pending);
        setPendingCount(schedules.length);
      } else {
        setPendingCount(0);
      }
    } catch (error) {
      console.error('Error counting pending schedules:', error);
    }
  };

  // Save schedule offline
  const saveScheduleOffline = async (scheduleData) => {
    try {
      const pending = await AsyncStorage.getItem('pendingSchedules');
      const schedules = pending ? JSON.parse(pending) : [];
      
      const newSchedule = {
        ...scheduleData,
        id: Date.now().toString(), // Temporary ID
        timestamp: new Date().toISOString(),
        status: 'pending'
      };
      
      schedules.push(newSchedule);
      await AsyncStorage.setItem('pendingSchedules', JSON.stringify(schedules));
      
      console.log('Schedule saved offline:', newSchedule);
      return true;
    } catch (error) {
      console.error('Error saving schedule offline:', error);
      return false;
    }
  };

  // Sync pending schedules when online
  const syncPendingSchedules = async () => {
    try {
      const pending = await AsyncStorage.getItem('pendingSchedules');
      if (!pending) return;

      const schedules = JSON.parse(pending);
      if (schedules.length === 0) return;

      console.log(`Syncing ${schedules.length} pending schedules...`);
      
      const failedSchedules = [];
      let successCount = 0;

      for (const schedule of schedules) {
        try {
          const response = await fetch(
            `https://medicine-tracker-1-lqs0.onrender.com/Schedule/add_schedule?user_id=${schedule.user_id}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(schedule.payload),
            }
          );

          if (response.ok) {
            successCount++;
            console.log('Schedule synced successfully:', schedule.id);
          } else {
            failedSchedules.push(schedule);
            console.error('Failed to sync schedule:', schedule.id);
          }
        } catch (error) {
          failedSchedules.push(schedule);
          console.error('Error syncing schedule:', error);
        }
      }

      // Update storage with only failed schedules
      if (failedSchedules.length > 0) {
        await AsyncStorage.setItem('pendingSchedules', JSON.stringify(failedSchedules));
      } else {
        await AsyncStorage.removeItem('pendingSchedules');
      }

      await updatePendingCount();

      if (successCount > 0) {
        Alert.alert(
          'Sync Complete',
          `${successCount} schedule(s) synced successfully!${
            failedSchedules.length > 0 ? `\n${failedSchedules.length} failed to sync.` : ''
          }`
        );
      }
    } catch (error) {
      console.error('Error during sync:', error);
    }
  };

  // Handle online submission
  const handleOnlineSubmit = async (payload) => {
    try {
      const response = await fetch(
        ` https://medicine-tracker1.onrender.com/Schedule/add_schedule?user_id=${userId}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      
      if (response.ok) {
        Alert.alert("Success", "Schedule created successfully!");
        navigation.goBack();
        return true;
      } else {
        const err = await response.json();
        Alert.alert("Error", err.detail || "Failed to add schedule");
        return false;
      }
    } catch (error) {
      console.error('Online submission error:', error);
      throw error;
    }
  };

  const handleSubmit = async () => {
    if (!medicineId || !timeOfData || !dosage) {
      Alert.alert("Validation Error", "Please fill all required fields.");
      return;
    }

    setLoading(true);
    const payload = {
      Medicine_id: Number(medicineId),
      time_of_data: timeOfData,
      Day_of_week: dayOfWeek,
      Total_dosage_today: dosage,
      reminder_type: reminderType,
    };

    try {
      if (isOnline) {
        // Try online submission
        try {
          await handleOnlineSubmit(payload);
        } catch (error) {
          // If online fails, save offline
          console.log('Online submission failed, saving offline...');
          const saved = await saveScheduleOffline({
            user_id: userId,
            payload
          });
          
          if (saved) {
            await updatePendingCount();
            Alert.alert(
              "Saved Offline",
              "Schedule saved locally. It will be synced when connection is restored.",
              [{ text: "OK", onPress: () => navigation.goBack() }]
            );
          } else {
            Alert.alert("Error", "Failed to save schedule. Please try again.");
          }
        }
      } else {
        // Device is offline - save locally
        const saved = await saveScheduleOffline({
          user_id: userId,
          payload
        });
        
        if (saved) {
          await updatePendingCount();
          Alert.alert(
            "Saved Offline",
            "You are offline. Schedule saved locally and will be synced when you're back online.",
            [{ text: "OK", onPress: () => navigation.goBack() }]
          );
        } else {
          Alert.alert("Error", "Failed to save schedule offline. Please try again.");
        }
      }
    } catch (error) {
      console.error('Submit error:', error);
      Alert.alert("Error", "An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Manual sync trigger
  const handleManualSync = async () => {
    if (!isOnline) {
      Alert.alert("Offline", "Cannot sync while offline. Please connect to the internet.");
      return;
    }
    
    if (pendingCount === 0) {
      Alert.alert("Info", "No pending schedules to sync.");
      return;
    }

    Alert.alert(
      "Sync Pending Schedules",
      `Sync ${pendingCount} pending schedule(s)?`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Sync Now", onPress: syncPendingSchedules }
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerText}>Add Schedule</Text>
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

      {/* Connection Status Banner */}
      <View style={[styles.statusBanner, isOnline ? styles.onlineBanner : styles.offlineBanner]}>
        <Icon 
          name={isOnline ? "wifi" : "times-circle"} 
          size={14} 
          color="#fff" 
        />
        <Text style={styles.statusText}>
          {isOnline ? "Online" : "Offline - Schedules will be saved locally"}
        </Text>
      </View>

      {pendingCount > 0 && (
        <TouchableOpacity 
          style={styles.pendingBanner} 
          onPress={handleManualSync}
        >
          <Icon name="cloud-upload" size={16} color="#FF9800" />
          <Text style={styles.pendingText}>
            {pendingCount} schedule(s) waiting to sync
          </Text>
          <Icon name="chevron-right" size={14} color="#FF9800" />
        </TouchableOpacity>
      )}

      <ScrollView contentContainerStyle={styles.form}>
        <View style={styles.formGroup}>
          <Text style={styles.label}>Medicine ID</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter Medicine ID"
            placeholderTextColor="#aaa"
            keyboardType="numeric"
            value={medicineId}
            onChangeText={setMedicineId}
          />
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Time (HH:MM:SS)</Text>
          <TextInput
            style={styles.input}
            placeholder="08:00:00"
            placeholderTextColor="#aaa"
            value={timeOfData}
            onChangeText={setTimeOfData}
          />
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Day of Week</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
            {daysOfWeek.map(day => (
              <TouchableOpacity
                key={day}
                style={[
                  styles.chip,
                  dayOfWeek === day && styles.selectedChip,
                ]}
                onPress={() => setDayOfWeek(day)}
              >
                <Text style={dayOfWeek === day ? styles.selectedChipText : styles.chipText}>
                  {day}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Total Dosage Today</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., 3tablet"
            placeholderTextColor="#aaa"
            value={dosage}
            onChangeText={setDosage}
          />
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>Reminder Type</Text>
          <View style={styles.row}>
            {reminderTypes.map(type => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.chip,
                  reminderType === type && styles.selectedChip,
                ]}
                onPress={() => setReminderType(type)}
              >
                <Text style={reminderType === type ? styles.selectedChipText : styles.chipText}>
                  {type}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <TouchableOpacity
          style={styles.addButton}
          onPress={handleSubmit}
          disabled={loading}
        >
          <Text style={styles.addButtonText}>
            {loading ? "Processing..." : isOnline ? "Add Schedule" : "Save Offline"}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#87CEEB",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  headerText: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
  },
  syncButton: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#FF5252',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: 'bold',
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 15,
  },
  onlineBanner: {
    backgroundColor: '#4CAF50',
  },
  offlineBanner: {
    backgroundColor: '#FF9800',
  },
  statusText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 8,
  },
  pendingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF3E0',
    paddingVertical: 12,
    paddingHorizontal: 20,
    gap: 10,
  },
  pendingText: {
    flex: 1,
    color: '#E65100',
    fontSize: 14,
    fontWeight: '600',
  },
  form: {
    padding: 20,
    flexGrow: 1,
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    fontWeight: "bold",
    marginBottom: 7,
    color: "#11576b",
    fontSize: 16,
  },
  input: {
    backgroundColor: "#fff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#ADD8E6",
    padding: 12,
    fontSize: 16,
    color: "#222",
  },
  chipScroll: {
    flexDirection: "row",
  },
  chip: {
    backgroundColor: "#fff",
    borderColor: "#ADD8E6",
    borderWidth: 1,
    borderRadius: 18,
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginRight: 10,
    marginVertical: 2,
  },
  selectedChip: {
    backgroundColor: "#ADD8E6",
    borderColor: "#87CEEB",
  },
  chipText: {
    color: "#11576b",
    fontSize: 15,
    fontWeight: "500",
  },
  selectedChipText: {
    color: "#045784",
    fontWeight: "bold",
  },
  row: {
    flexDirection: "row",
    marginTop: 2,
  },
  addButton: {
    backgroundColor: "#fff",
    paddingVertical: 16,
    alignItems: "center",
    borderRadius: 30,
    marginTop: 30,
    elevation: 3,
    shadowColor: "#ADD8E6",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
  },
  addButtonText: {
    color: "#87CEEB",
    fontSize: 18,
    fontWeight: "bold",
  },
});