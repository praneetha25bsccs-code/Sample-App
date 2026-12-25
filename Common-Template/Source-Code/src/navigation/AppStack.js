import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AddTaskScreen from '../screens/AddTaskScreen';
import AddressUtilitiesScreen from '../screens/AddressUtilitiesScreen';
import DashboardScreen from '../screens/DashboardScreen';
import MovingDayScreen from '../screens/MovingDayScreen';
import PackingInventoryScreen from '../screens/PackingInventoryScreen';
import theme from '../theme';

const Stack = createNativeStackNavigator();

export default function AppStack() {
  return (
    <Stack.Navigator
      initialRouteName="Dashboard"
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.colors.background },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="Dashboard" component={DashboardScreen} />
      <Stack.Screen name="AddTask" component={AddTaskScreen} />
      <Stack.Screen
        name="PackingInventory"
        component={PackingInventoryScreen}
      />
      <Stack.Screen
        name="AddressUtilities"
        component={AddressUtilitiesScreen}
      />
      <Stack.Screen name="MovingDay" component={MovingDayScreen} />
    </Stack.Navigator>
  );
}
