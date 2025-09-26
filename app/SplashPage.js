import React from 'react';
import { StyleSheet, Text, View, StatusBar, Pressable } from 'react-native';

export default function SplashPage({ navigation }) {   // ✅ accept navigation as a prop
  return (
    <View style={styles.container}>
      <Text style={styles.title}>MEDICINE TRACKER</Text>
      <StatusBar style="auto" />
      <Text style={styles.Subtitle}>Mobile App</Text>
      <Text style={styles.description}>
        Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor
      </Text>

      {/* ✅ navigate to Homepage when button is pressed */}
      <Pressable 
        style={styles.button} 
        onPress={() => navigation.navigate("Signup")}
      >
        <Text style={styles.buttonText}>GET STARTED</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#87CEEB',
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 150,
    paddingHorizontal: 20
  },
  title: {
    fontSize: 30,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 300,
  },
  Subtitle: {
    fontSize: 28,
    fontWeight: '600',
    color: 'white',
    marginBottom: 20,
  },
  description: {
    fontSize: 16,
    color: 'white',
    textAlign: 'center',
    marginBottom: 50,
    marginHorizontal: 30,
  },
   button: {
    backgroundColor: 'white',
    paddingVertical: 15,
    paddingHorizontal: 40,
    borderRadius: 5,
    marginBottom: 20,
  },
  buttonText: {
    color: '#87CEEB', // Match button text to background color
    fontSize: 18,
    fontWeight: 'bold',
  },
})