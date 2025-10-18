// MedicineSyncService.js - Unified sync manager for medicines and schedules
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';

class MedicineSyncService {
  constructor() {
    this.syncInProgress = false;
    this.listeners = [];
    this.autoSyncUnsubscribe = null;
  }

  // ============ LISTENER MANAGEMENT ============
  addListener(callback) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter(cb => cb !== callback);
    };
  }

  notifyListeners(event, data) {
    this.listeners.forEach(callback => {
      try {
        callback(event, data);
      } catch (error) {
        console.error('Error in sync listener:', error);
      }
    });
  }

  // ============ MEDICINE OPERATIONS ============
  async getPendingMedicines() {
    try {
      const pending = await AsyncStorage.getItem('pendingMedicines');
      return pending ? JSON.parse(pending) : [];
    } catch (error) {
      console.error('Error getting pending medicines:', error);
      return [];
    }
  }

  async getPendingMedicineCount() {
    const medicines = await this.getPendingMedicines();
    return medicines.length;
  }

  async saveMedicineOffline(medicineData) {
    try {
      const medicines = await this.getPendingMedicines();
      
      const newMedicine = {
        ...medicineData,
        localId: `medicine_${Date.now()}`,
        timestamp: new Date().toISOString(),
        status: 'pending',
        retryCount: 0,
        type: 'medicine'
      };
      
      medicines.push(newMedicine);
      await AsyncStorage.setItem('pendingMedicines', JSON.stringify(medicines));
      
      // Also save to local medicines list for offline viewing
      await this.saveToLocalMedicines(newMedicine);
      
      this.notifyListeners('medicine_saved_offline', newMedicine);
      console.log('Medicine saved offline:', newMedicine.MedicineName);
      
      return { success: true, medicine: newMedicine };
    } catch (error) {
      console.error('Error saving medicine offline:', error);
      return { success: false, error };
    }
  }

  async saveToLocalMedicines(medicineData) {
    try {
      const existing = await AsyncStorage.getItem('localMedicines');
      const medicines = existing ? JSON.parse(existing) : [];
      medicines.push(medicineData);
      await AsyncStorage.setItem('localMedicines', JSON.stringify(medicines));
    } catch (error) {
      console.error('Error saving to local medicines:', error);
    }
  }

  async syncMedicine(medicine) {
    try {
      const response = await fetch(
        `https://medicine-tracker-1-lqs0.onrender.com/Medicine/add?user_id=${medicine.UserId}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            MedicineName: medicine.MedicineName,
            dosage: medicine.dosage,
            routine: medicine.routine,
            start_date: medicine.start_date,
            end_date: medicine.end_date,
            expiry_date: medicine.expiry_date,
            Type: medicine.Type
          }),
          timeout: 15000,
        }
      );

      if (response.ok) {
        const data = await response.json();
        return { success: true, data };
      } else {
        const error = await response.json();
        return { success: false, error: error.detail || 'Server error' };
      }
    } catch (error) {
      console.error('Error syncing medicine:', error);
      return { success: false, error: error.message };
    }
  }

  // ============ SCHEDULE OPERATIONS ============
  async getPendingSchedules() {
    try {
      const pending = await AsyncStorage.getItem('pendingSchedules');
      return pending ? JSON.parse(pending) : [];
    } catch (error) {
      console.error('Error getting pending schedules:', error);
      return [];
    }
  }

  async getPendingScheduleCount() {
    const schedules = await this.getPendingSchedules();
    return schedules.length;
  }

  async saveScheduleOffline(scheduleData) {
    try {
      const schedules = await this.getPendingSchedules();
      
      const newSchedule = {
        ...scheduleData,
        localId: `schedule_${Date.now()}`,
        timestamp: new Date().toISOString(),
        status: 'pending',
        retryCount: 0,
        type: 'schedule'
      };
      
      schedules.push(newSchedule);
      await AsyncStorage.setItem('pendingSchedules', JSON.stringify(schedules));
      
      this.notifyListeners('schedule_saved_offline', newSchedule);
      console.log('Schedule saved offline:', newSchedule.localId);
      
      return { success: true, schedule: newSchedule };
    } catch (error) {
      console.error('Error saving schedule offline:', error);
      return { success: false, error };
    }
  }

  async syncSchedule(schedule) {
    try {
      const response = await fetch(
        `https://medicine-tracker-1-lqs0.onrender.com/Schedule/add_schedule?user_id=${schedule.user_id}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(schedule.payload),
          timeout: 15000,
        }
      );

      if (response.ok) {
        const data = await response.json();
        return { success: true, data };
      } else {
        const error = await response.json();
        return { success: false, error: error.detail || 'Server error' };
      }
    } catch (error) {
      console.error('Error syncing schedule:', error);
      return { success: false, error: error.message };
    }
  }

  // ============ UNIFIED SYNC ============
  async syncAllPending() {
    if (this.syncInProgress) {
      console.log('Sync already in progress');
      return { success: false, message: 'Sync already in progress' };
    }

    // Check if online
    const netInfo = await NetInfo.fetch();
    if (!netInfo.isConnected) {
      return { success: false, message: 'Device is offline' };
    }

    this.syncInProgress = true;
    this.notifyListeners('sync_started', {});

    try {
      const medicines = await this.getPendingMedicines();
      const schedules = await this.getPendingSchedules();
      const totalItems = medicines.length + schedules.length;

      if (totalItems === 0) {
        this.syncInProgress = false;
        return { success: true, synced: 0, failed: 0 };
      }

      console.log(`Starting sync of ${medicines.length} medicines and ${schedules.length} schedules...`);
      
      let successCount = 0;
      let failedMedicines = [];
      let failedSchedules = [];

      // Sync medicines
      for (const medicine of medicines) {
        this.notifyListeners('sync_progress', {
          current: successCount + failedMedicines.length + failedSchedules.length + 1,
          total: totalItems,
          item: medicine,
          itemType: 'medicine'
        });

        const result = await this.syncMedicine(medicine);
        
        if (result.success) {
          successCount++;
          console.log(`✓ Synced medicine: ${medicine.MedicineName}`);
        } else {
          medicine.retryCount = (medicine.retryCount || 0) + 1;
          medicine.lastError = result.error;
          
          if (medicine.retryCount < 3) {
            failedMedicines.push(medicine);
            console.log(`✗ Failed to sync ${medicine.MedicineName} (retry ${medicine.retryCount}/3)`);
          } else {
            console.log(`✗ Medicine ${medicine.MedicineName} exceeded retry limit`);
          }
        }
      }

      // Sync schedules
      for (const schedule of schedules) {
        this.notifyListeners('sync_progress', {
          current: successCount + failedMedicines.length + failedSchedules.length + 1,
          total: totalItems,
          item: schedule,
          itemType: 'schedule'
        });

        const result = await this.syncSchedule(schedule);
        
        if (result.success) {
          successCount++;
          console.log(`✓ Synced schedule: ${schedule.localId}`);
        } else {
          schedule.retryCount = (schedule.retryCount || 0) + 1;
          schedule.lastError = result.error;
          
          if (schedule.retryCount < 3) {
            failedSchedules.push(schedule);
            console.log(`✗ Failed to sync schedule (retry ${schedule.retryCount}/3)`);
          } else {
            console.log(`✗ Schedule exceeded retry limit`);
          }
        }
      }

      // Update storage with only failed items
      if (failedMedicines.length > 0) {
        await AsyncStorage.setItem('pendingMedicines', JSON.stringify(failedMedicines));
      } else {
        await AsyncStorage.removeItem('pendingMedicines');
      }

      if (failedSchedules.length > 0) {
        await AsyncStorage.setItem('pendingSchedules', JSON.stringify(failedSchedules));
      } else {
        await AsyncStorage.removeItem('pendingSchedules');
      }

      const result = {
        success: true,
        synced: successCount,
        failedMedicines: failedMedicines.length,
        failedSchedules: failedSchedules.length,
        discarded: (medicines.length + schedules.length) - successCount - failedMedicines.length - failedSchedules.length
      };

      this.notifyListeners('sync_completed', result);
      this.syncInProgress = false;

      return result;
    } catch (error) {
      console.error('Error during sync:', error);
      this.syncInProgress = false;
      this.notifyListeners('sync_error', { error: error.message });
      return { success: false, error: error.message };
    }
  }

  // ============ UTILITY METHODS ============
  async getTotalPendingCount() {
    const medicineCount = await this.getPendingMedicineCount();
    const scheduleCount = await this.getPendingScheduleCount();
    return medicineCount + scheduleCount;
  }

  async clearAllPending() {
    try {
      await AsyncStorage.removeItem('pendingMedicines');
      await AsyncStorage.removeItem('pendingSchedules');
      this.notifyListeners('all_pending_cleared', {});
      return { success: true };
    } catch (error) {
      console.error('Error clearing pending items:', error);
      return { success: false, error };
    }
  }

  async getSyncStats() {
    try {
      const medicines = await this.getPendingMedicines();
      const schedules = await this.getPendingSchedules();
      
      return {
        medicines: {
          total: medicines.length,
          retrying: medicines.filter(m => m.retryCount > 0).length
        },
        schedules: {
          total: schedules.length,
          retrying: schedules.filter(s => s.retryCount > 0).length
        },
        totalPending: medicines.length + schedules.length
      };
    } catch (error) {
      console.error('Error getting sync stats:', error);
      return null;
    }
  }

  // Start automatic sync when online
  startAutoSync() {
    if (this.autoSyncUnsubscribe) {
      console.log('Auto-sync already running');
      return;
    }

    this.autoSyncUnsubscribe = NetInfo.addEventListener(state => {
      if (state.isConnected) {
        console.log('Device came online, auto-syncing...');
        this.syncAllPending();
      }
    });

    console.log('Auto-sync started');
  }

  stopAutoSync() {
    if (this.autoSyncUnsubscribe) {
      this.autoSyncUnsubscribe();
      this.autoSyncUnsubscribe = null;
      console.log('Auto-sync stopped');
    }
  }
}

// Export singleton instance
export default new MedicineSyncService();