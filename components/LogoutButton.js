// File: C:\Users\Sakthi\OneDrive\Desktop\frontend\MEDICINE_APP\components\LogoutButton.js

import React from 'react';
import { TouchableOpacity, Text, Alert, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { clearUserData } from '../utils';
import Icon from 'react-native-vector-icons/FontAwesome';

const LogoutButton = ({ style, textStyle, iconOnly = false }) => {
  const navigation = useNavigation();

  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Logout',
          onPress: async () => {
            const success = await clearUserData();
            if (success) {
              // Reset navigation stack to Login screen
              navigation.reset({
                index: 0,
                routes: [{ name: 'Login' }],
              });
            } else {
              Alert.alert('Error', 'Failed to logout. Please try again.');
            }
          },
          style: 'destructive',
        },
      ]
    );
  };

  if (iconOnly) {
    return (
      <TouchableOpacity onPress={handleLogout} style={[styles.iconButton, style]}>
        <Icon name="sign-out" size={24} color="#FF5252" />
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity style={[styles.logoutButton, style]} onPress={handleLogout}>
      <Icon name="sign-out" size={18} color="#fff" style={styles.icon} />
      <Text style={[styles.logoutButtonText, textStyle]}>Logout</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  logoutButton: {
    backgroundColor: '#FF5252',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  icon: {
    marginRight: 8,
  },
  iconButton: {
    padding: 8,
  },
});

export default LogoutButton;