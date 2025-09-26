import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';

const Signup= ({ navigation }) => {
const [name, setName] = useState('');
const [email, setEmail] = useState('');
const [Age, setAge] = useState('');
const [password, setPassword] = useState('');

const handleSignup = () => {
if (!email|| !password || !name || !Age) {
  Alert.alert('Error', 'Please enter all details');
  return;
}

// Implement your signup logic here (e.g., API call)
Alert.alert('Success', 'Signup successful!');

// Optionally navigate to another screen after signup

};

return (
<View style={styles.container}>
<View style={styles.header}>
 <TouchableOpacity onPress={() => navigation.navigate('Login')}>
 <Text style={styles.headerText}>LOG IN</Text>
 </TouchableOpacity>
  <Text style={[styles.headerText, styles.activeHeaderText]}>SIGN UP</Text>
</View>



  <TextInput
    style={styles.input}
    placeholder="Name"
    value={name}
    onChangeText={setName}
  />

  <TextInput
    style={styles.input}
    placeholder="Email"
    keyboardType="email-address"
    value={email}
    onChangeText={setEmail}
  />

  <TextInput
    style={styles.input}
    placeholder="Age"
    keyboardType="phone-pad"
    value={Age}
    onChangeText={setAge}
  />

  <TextInput
    style={styles.input}
    placeholder="Password"
    secureTextEntry
    value={password}
    onChangeText={setPassword}
  />

  
<TouchableOpacity style={styles.SubmitButton} onPress={handleSignup}>
   <Text style={styles.SubmitButtonText}>SUBMIT</Text>
  </TouchableOpacity>

</View>

);

};

const styles = StyleSheet.create({
container: {
flex: 1,
backgroundColor: '#ADD8E6', // Light blue background
padding: 20,
justifyContent: 'center',

},

header: {
flexDirection: 'row',
justifyContent: 'space-around',
marginBottom: 40,
},

headerText: {
fontSize: 20,
color: '#333',
fontWeight: 'bold',

},

activeHeaderText: {
color: '#000',
borderBottomWidth: 2,
borderColor: '#000',

},

input: {
backgroundColor: '#fff',
padding: 15,
borderRadius: 5,
marginBottom: 15,
borderBottomWidth: 1,
borderColor: '#ccc',

},

SubmitButton: {
backgroundColor: '#4682B4', // Steel blue for contrast
padding: 15,
borderRadius: 5,
alignItems: 'center',
marginTop: 20,

},

SubmitButtonText: {
color: '#fff',
fontSize: 18,
fontWeight: 'bold',

},

});

export default Signup;

      