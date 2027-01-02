import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View, Text, Button } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from '../services/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../services/firebase';

import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import SalonsScreen from '../screens/SalonsScreen';
import SalonDetailScreen from '../screens/SalonDetailScreen';
import MesRdvScreen from '../screens/MesRdvScreen';
import FavorisScreen from '../screens/FavorisScreen';
import ProfilScreen from '../screens/ProfilScreen';
import BarberDashboardScreen from '../screens/BarberDashboardScreen';
import BarberServicesScreen from '../screens/BarberServicesScreen';
import BarberSalonScreen from '../screens/BarberSalonScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();


// Écrans temporaires en attendant de coder les écrans 4 à 7
function PlaceholderScreen({ titre }) {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#E6F0FA' }}>
      <Text style={{ fontSize: 18, fontWeight: 'bold' }}>{titre}</Text>
    </View>
  );
}

function ProfilTemp() {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#E6F0FA', gap: 16 }}>
      <Text style={{ fontSize: 18, fontWeight: 'bold' }}>Mon Profil</Text>
      <Button title="Se déconnecter" color="#C00000" onPress={() => signOut(auth)} />
    </View>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: { backgroundColor: '#2B2B2B', borderTopWidth: 0, height: 60, paddingBottom: 8 },
        tabBarActiveTintColor: '#F2C94C',
        tabBarInactiveTintColor: '#FFFFFF',
        tabBarIcon: ({ color, size }) => {
          const icons = {
            Accueil: 'home-outline',
            'Mes RDV': 'calendar-outline',
            Favoris: 'heart-outline',
            Profil: 'person-outline',
          };
          return <Ionicons name={icons[route.name]} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Accueil" component={SalonsScreen} />
<Tab.Screen name="Mes RDV" component={MesRdvScreen} />
<Tab.Screen name="Favoris" component={FavorisScreen} />
<Tab.Screen name="Profil" component={ProfilScreen} />
    </Tab.Navigator>
  );
}

function BarberTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: '#F2C94C',
        tabBarInactiveTintColor: '#FFFFFF',
        tabBarStyle: { backgroundColor: '#2B2B2B', height: 60, paddingBottom: 6 },
        tabBarIcon: ({ color, size }) => {
          const icons = {
            File: 'people-outline',
            Services: 'cut-outline',
            Salon: 'storefront-outline',
            Profil: 'person-outline',
          };
          return <Ionicons name={icons[route.name]} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="File" component={BarberDashboardScreen} />
      <Tab.Screen name="Services" component={BarberServicesScreen} />
      <Tab.Screen name="Salon" component={BarberSalonScreen} />
      <Tab.Screen name="Profil" component={ProfilScreen} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const [user, setUser] = useState(null);
const [role, setRole] = useState('client');
const [initialising, setInitialising] = useState(true);

  useEffect(() => {
  const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
    setUser(currentUser);
    if (currentUser) {
      try {
        const snap = await getDoc(doc(db, 'users', currentUser.uid));
        setRole(snap.exists() ? snap.data().role || 'client' : 'client');
      } catch (e) {
        setRole('client');
      }
    } else {
      setRole('client');
    }
    setInitialising(false);
  });
  return () => unsubscribe();
}, []);

  if (initialising) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#E6F0FA' }}>
        <ActivityIndicator size="large" color="#17375E" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!user ? (
  <>
    <Stack.Screen name="Login" component={LoginScreen} />
    <Stack.Screen name="Register" component={RegisterScreen} />
  </>
) : role === 'barbier' ? (
  <Stack.Screen name="BarberDashboard" component={BarberTabs}  />
) : (
  <>
    <Stack.Screen name="Main" component={MainTabs} />
    <Stack.Screen
      name="SalonDetail"
      component={SalonDetailScreen}
      options={{
        headerShown: true,
        title: 'Détail du salon',
        headerStyle: { backgroundColor: '#2B2B2B' },
        headerTintColor: '#fff',
      }}
    />
    
  </>
)}
      </Stack.Navigator>
    </NavigationContainer>
  );
}