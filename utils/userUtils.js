// utils/userUtils.js
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Get the current user's ID from AsyncStorage
 * @returns {Promise<string|null>} User ID or null if not found
 */
export const getUserId = async () => {
  try {
    const userId = await AsyncStorage.getItem('user_id');
    return userId;
  } catch (error) {
    console.error('Error getting user ID:', error);
    return null;
  }
};

/**
 * Get the complete user data from AsyncStorage
 * @returns {Promise<object|null>} User data object or null if not found
 */
export const getUserData = async () => {
  try {
    const userData = await AsyncStorage.getItem('userData');
    return userData ? JSON.parse(userData) : null;
  } catch (error) {
    console.error('Error getting user data:', error);
    return null;
  }
};

/**
 * Clear all user data (for logout)
 * @returns {Promise<boolean>} Success status
 */
export const clearUserData = async () => {
  try {
    await AsyncStorage.multiRemove(['user_id', 'userEmail', 'userData']);
    return true;
  } catch (error) {
    console.error('Error clearing user data:', error);
    return false;
  }
};

/**
 * Check if user is logged in
 * @returns {Promise<boolean>} Login status
 */
export const isUserLoggedIn = async () => {
  try {
    const userId = await AsyncStorage.getItem('user_id');
    return userId !== null;
  } catch (error) {
    console.error('Error checking login status:', error);
    return false;
  }
};