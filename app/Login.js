// LoginScreen.js
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const Login = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async () => {
    // Trim inputs to remove accidental spaces
    const trimmedEmail = email.trim();
    const trimmedPassword = password.trim();

    if (!trimmedEmail || !trimmedPassword) {
      Alert.alert('Error', 'Please enter both email and password');
      return;
    }

    try {
      const storedUser = await AsyncStorage.getItem('userData');

      if (storedUser) {
        const userData = JSON.parse(storedUser);

        console.log('Stored userData:', userData);
        console.log('Entered email:', trimmedEmail, 'Entered password:', trimmedPassword);

        if (trimmedEmail === userData.email && trimmedPassword === userData.password) {
          Alert.alert('Success', 'Logged in successfully!');
          navigation.navigate('Homepage'); // Navigate to Homepage
        } else {
          Alert.alert('Error', 'Invalid email or password.');
        }
      } else {
        Alert.alert('Error', 'No account found. Please sign up first.');
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Something went wrong.');
    }
  };

  return (
    <View style={styles.container}>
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
      />

      <TextInput
        style={styles.input}
        placeholder="Password"
        secureTextEntry
        value={password}
        onChangeText={(text) => setPassword(text)}
      />

      <TouchableOpacity style={styles.SubmitButton} onPress={handleLogin}>
        <Text style={styles.SubmitButtonText}>LOGIN</Text>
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
  SubmitButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold'
  }
});

export default Login;
