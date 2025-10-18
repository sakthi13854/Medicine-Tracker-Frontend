import 'react-native-gesture-handler';
import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";


import Signup from "./app/Signup";
import SplashPage from "./app/SplashPage";
import Login from "./app/Login";
import Homepage from "./app/Homepage";
import Profile from "./app/Profile";
import TodayMedicine from './app/TodayMedicine';
import  AddMedicine from './app/AddMedicine';
import MyMedicine from './app/MyMedicine';
import ExpiryTracker from './app/ExpiryTracker';
import AdherenceInsights from './app/AdherenceInsights';
import AddSchedule from './app/AddSchedule';

const Stack = createStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown:false}}>
        <Stack.Screen name="SplashPage" component={SplashPage} />
        <Stack.Screen name="Login" component={Login} />
        <Stack.Screen name="Signup" component={Signup} />
        <Stack.Screen name="Homepage" component={Homepage} />
        <Stack.Screen name="Profile" component={Profile}/>
        <Stack.Screen name="TodayMedicine" component={TodayMedicine}/>
        <Stack.Screen name="AddMedicine" component={AddMedicine}/>
        <Stack.Screen name="MyMedicine" component={MyMedicine}/>
        <Stack.Screen name="ExpiryTracker" component={ExpiryTracker}/>
        <Stack.Screen name="AdherenceInsights" component={AdherenceInsights}/>
        <Stack.Screen name="AddSchedule" component={AddSchedule}/>
      </Stack.Navigator>
    </NavigationContainer>
  );
}


