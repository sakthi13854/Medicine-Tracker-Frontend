import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import Icon from 'react-native-vector-icons/FontAwesome';

const Signup = ({ navigation }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [age, setAge] = useState('');
  const [password, setPassword] = useState('');
  const [isOnline, setIsOnline] = useState(true);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      const online = state.isConnected && state.isInternetReachable !== false;
      setIsOnline(online);
      
      if (online) {
        syncSignupWithServer();
      }
    });
    
    // Check for pending signup on component mount
    syncSignupWithServer();
    
    return () => unsubscribe();
  }, []);

  const handleSignup = async () => {
    // Trim inputs
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedAge = age.trim();
    const trimmedPassword = password.trim();

    // Validation
    if (!trimmedName || !trimmedEmail || !trimmedAge || !trimmedPassword) {
      Alert.alert('Error', 'Please enter all details');
      return;
    }

    // Validate age
    const ageNum = parseInt(trimmedAge);
    if (isNaN(ageNum) || ageNum < 1 || ageNum > 120) {
      Alert.alert('Error', 'Please enter a valid age');
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      Alert.alert('Error', 'Please enter a valid email address');
      return;
    }

    setLoading(true);

    try {
      const userData = { 
        name: trimmedName, 
        email: trimmedEmail, 
        age: ageNum, 
        password: trimmedPassword 
      };

      if (isOnline) {
        // If online, try to register directly
        console.log('Attempting online signup...');
        const success = await registerWithServer(userData);
        
        if (success) {
          Alert.alert(
            'Success', 
            'Account created successfully! Please login.',
            [{ text: 'OK', onPress: () => navigation.navigate('Login') }]
          );
        } else {
          // If server registration fails, save locally
          console.log('Server registration failed, saving locally...');
          await saveSignupLocally(userData);
          Alert.alert(
            'Saved Locally', 
            'Your signup will sync when connection is stable.',
            [{ text: 'OK', onPress: () => navigation.navigate('Login') }]
          );
        }
      } else {
        // If offline, save locally
        console.log('Offline - saving locally...');
        await saveSignupLocally(userData);
        Alert.alert(
          'Saved Locally', 
          'Your signup will sync when you are online.',
          [{ text: 'OK', onPress: () => navigation.navigate('Login') }]
        );
      }
    } catch (error) {
      console.error('Signup error:', error);
      Alert.alert('Error', 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const saveSignupLocally = async (userData) => {
    try {
      await AsyncStorage.setItem('pendingSignup', JSON.stringify(userData));
      console.log('Signup saved locally:', userData.email);
    } catch (error) {
      console.error('Error saving locally:', error);
      throw error;
    }
  };

  const registerWithServer = async (userData) => {
    try {
      console.log('Sending signup request to server...');
      const response = await fetch('https://medicine-tracker1.onrender.com/Auth/signup', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json' 
        },
        body: JSON.stringify(userData),
      });

      console.log('Signup response status:', response.status);
      const data = await response.json();
      console.log('Signup response data:', data);

      if (response.ok && data.success) {
        console.log('Registration successful');
        return true;
      } else {
        console.log('Registration failed:', data.message || 'Unknown error');
        return false;
      }
    } catch (error) {
      console.error('Server registration error:', error);
      return false;
    }
  };

  const syncSignupWithServer = async () => {
    try {
      const stored = await AsyncStorage.getItem('pendingSignup');
      if (!stored) {
        console.log('No pending signup to sync');
        return;
      }

      console.log('Found pending signup, attempting to sync...');
      const userData = JSON.parse(stored);

      const success = await registerWithServer(userData);

      if (success) {
        await AsyncStorage.removeItem('pendingSignup');
        console.log('✅ Pending signup synced successfully');
        Alert.alert('Sync Complete', 'Your account has been created on the server!');
      } else {
        console.log('❌ Sync failed, will retry later');
      }
    } catch (err) {
      console.error('Sync failed:', err);
    }
  };

  return (
    <View style={styles.container}>
      {/* Connection Status Banner */}
      {!isOnline && (
        <View style={styles.offlineBanner}>
          <Icon name="wifi" size={16} color="#fff" />
          <Text style={styles.offlineText}> You are offline</Text>
        </View>
      )}

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.navigate('Login')}>
          <Text style={styles.headerText}>LOG IN</Text>
        </TouchableOpacity>
        <Text style={[styles.headerText, styles.activeHeaderText]}>
          SIGN UP
        </Text>
      </View>

      <TextInput
        style={styles.input}
        placeholder="Name"
        value={name}
        onChangeText={setName}
        editable={!loading}
      />

      <TextInput
        style={styles.input}
        placeholder="Email"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        editable={!loading}
      />

      <TextInput
        style={styles.input}
        placeholder="Age"
        keyboardType="numeric"
        value={age}
        onChangeText={setAge}
        editable={!loading}
      />

      <TextInput
        style={styles.input}
        placeholder="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        editable={!loading}
      />

      <TouchableOpacity 
        style={[styles.SubmitButton, loading && styles.disabledButton]} 
        onPress={handleSignup}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.SubmitButtonText}>SUBMIT</Text>
        )}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ADD8E6',
    padding: 20,
    justifyContent: 'center'
  },
  offlineBanner: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FF5252',
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  offlineText: {
    color: '#fff',
    fontWeight: 'bold',
    marginLeft: 5,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 40
  },
  headerText: {
    fontSize: 20,
    color: '#333',
    fontWeight: 'bold'
  },
  activeHeaderText: {
    color: '#000',
    borderBottomWidth: 2,
    borderColor: '#000'
  },
  input: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 5,
    marginBottom: 15,
    borderBottomWidth: 1,
    borderColor: '#ccc'
  },
  SubmitButton: {
    backgroundColor: '#4682B4',
    padding: 15,
    borderRadius: 5,
    alignItems: 'center',
    marginTop: 20
  },
  disabledButton: {
    backgroundColor: '#6B9AC4',
  },
  SubmitButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold'
  }
});

export default Signup;