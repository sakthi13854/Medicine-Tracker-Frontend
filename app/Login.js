// LoginScreen.js - Fixed offline-capable version
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import Icon from 'react-native-vector-icons/FontAwesome';
import base64 from 'react-native-base64';

const Login = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [isOnline, setIsOnline] = useState(true);

  // Monitor network connectivity
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      setIsOnline(state.isConnected);
    });

    return () => unsubscribe();
  }, []);

  // Check if user has cached credentials
  const checkCachedLogin = async (trimmedEmail, trimmedPassword) => {
    try {
      const cachedUser = await AsyncStorage.getItem('cachedUserCredentials');
      
      if (!cachedUser) {
        console.log('No cached credentials found');
        return null;
      }

      const { email: savedEmail, passwordHash, userData } = JSON.parse(cachedUser);
      
      // Create hash from input password using base64
      const inputHash = base64.encode(trimmedPassword);
      
      console.log('Comparing credentials...');
      console.log('Saved email:', savedEmail);
      console.log('Input email:', trimmedEmail);
      console.log('Passwords match:', passwordHash === inputHash);
      
      if (savedEmail === trimmedEmail && passwordHash === inputHash) {
        // Restore user session
        await AsyncStorage.setItem('user_id', userData.user_id.toString());
        await AsyncStorage.setItem('userEmail', trimmedEmail);
        await AsyncStorage.setItem('userData', JSON.stringify(userData));
        
        console.log('Offline login successful');
        return userData;
      }
      
      console.log('Cached credentials do not match');
      return null;
    } catch (error) {
      console.error('Error checking cached login:', error);
      return null;
    }
  };

  // Cache user credentials for offline login
  const cacheUserCredentials = async (email, password, userData) => {
    try {
      // Create hash using base64
      const passwordHash = base64.encode(password);
      
      const cacheData = {
        email,
        passwordHash,
        userData,
        lastLogin: new Date().toISOString()
      };
      
      await AsyncStorage.setItem('cachedUserCredentials', JSON.stringify(cacheData));
      console.log('Credentials cached successfully');
    } catch (error) {
      console.error('Error caching credentials:', error);
    }
  };

  const handleOnlineLogin = async (trimmedEmail, trimmedPassword) => {
    try {
      console.log('Attempting online login with:', { email: trimmedEmail });
      
      const response = await fetch('https://medicine-tracker1.onrender.com/Auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: trimmedEmail,
          password: trimmedPassword,
        }),
        timeout: 10000, // 10 second timeout
      });

      console.log('Response status:', response.status);
      const data = await response.json();
      console.log('Response data:', data);

      if (data.success === true && data.id) {
        // Store user data
        const userData = {
          user_id: data.id,
          email: trimmedEmail,
          name: data.name || data.username || '',
        };

        await AsyncStorage.setItem('user_id', data.id.toString());
        await AsyncStorage.setItem('userEmail', trimmedEmail);
        await AsyncStorage.setItem('userData', JSON.stringify(userData));
        
        // Cache credentials for offline access
        await cacheUserCredentials(trimmedEmail, trimmedPassword, userData);

        console.log('Login successful, user_id stored:', data.id);
        return { success: true, userData };
      } else {
        const errorMessage = data.message || data.error || data.msg || 'Invalid email or password.';
        console.log('Login failed:', errorMessage);
        return { success: false, error: errorMessage };
      }
    } catch (error) {
      console.error('Online login error:', error);
      throw error;
    }
  };

  const handleLogin = async () => {
    const trimmedEmail = email.trim();
    const trimmedPassword = password.trim();

    if (!trimmedEmail || !trimmedPassword) {
      Alert.alert('Error', 'Please enter both email and password');
      return;
    }

    setLoading(true);

    try {
      if (isOnline) {
        // Try online login first
        try {
          const result = await handleOnlineLogin(trimmedEmail, trimmedPassword);
          
          if (result.success) {
            Alert.alert('Success', 'Logged in successfully!');
            navigation.navigate('Homepage');
          } else {
            Alert.alert('Error', result.error);
          }
        } catch (error) {
          // If online login fails due to network, try offline
          console.log('Online login failed, trying offline...');
          const cachedUser = await checkCachedLogin(trimmedEmail, trimmedPassword);
          
          if (cachedUser) {
            Alert.alert(
              'Offline Login',
              'Logged in using cached credentials. Some features may be limited.',
              [{ text: 'OK', onPress: () => navigation.navigate('Homepage') }]
            );
          } else {
            Alert.alert(
              'Connection Error',
              'Unable to connect to server and no cached credentials found. Please check your internet connection.',
              [{ text: 'OK' }]
            );
          }
        }
      } else {
        // Offline mode - use cached credentials
        console.log('Device is offline, attempting cached login');
        const cachedUser = await checkCachedLogin(trimmedEmail, trimmedPassword);
        
        if (cachedUser) {
          Alert.alert(
            'Offline Login',
            'You are offline. Logged in using cached credentials. Data will sync when online.',
            [{ text: 'OK', onPress: () => navigation.navigate('Homepage') }]
          );
        } else {
          Alert.alert(
            'Offline Mode',
            'You are offline and no cached credentials were found.\n\nTo use offline login, you must first login while connected to the internet.',
            [{ text: 'OK' }]
          );
        }
      }
    } catch (error) {
      console.error('Login error:', error);
      Alert.alert('Error', 'An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Connection status indicator */}
      <View style={styles.connectionBanner}>
        <Icon 
          name={isOnline ? "wifi" : "times-circle"} 
          size={16} 
          color={isOnline ? "#4CAF50" : "#FF5252"} 
        />
        <Text style={[styles.connectionText, { color: isOnline ? "#4CAF50" : "#FF5252" }]}>
          {isOnline ? "Online" : "Offline - Using cached data"}
        </Text>
      </View>

      <View style={styles.header}>
        <Text style={[styles.headerText, styles.activeHeaderText]}>LOG IN</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
          <Text style={styles.headerText}>SIGN UP</Text>
        </TouchableOpacity>
      </View>

      <TextInput
        style={styles.input}
        placeholder="Email"
        keyboardType="email-address"
        value={email}
        onChangeText={(text) => setEmail(text)}
        autoCapitalize="none"
        editable={!loading}
      />

      <TextInput
        style={styles.input}
        placeholder="Password"
        secureTextEntry
        value={password}
        onChangeText={(text) => setPassword(text)}
        editable={!loading}
      />

      <TouchableOpacity 
        style={[styles.SubmitButton, loading && styles.disabledButton]} 
        onPress={handleLogin}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.SubmitButtonText}>LOGIN</Text>
        )}
      </TouchableOpacity>

      {!isOnline && (
        <Text style={styles.offlineNote}>
          💡 Offline mode: You can login with previously used credentials
        </Text>
      )}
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
  connectionBanner: {
    position: 'absolute',
    top: 50,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  connectionText: {
    marginLeft: 6,
    fontSize: 12,
    fontWeight: '600',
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
  },
  offlineNote: {
    marginTop: 20,
    textAlign: 'center',
    color: '#555',
    fontSize: 14,
    fontStyle: 'italic',
  }
});

export default Login;