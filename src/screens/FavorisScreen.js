import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { doc, onSnapshot, updateDoc, arrayRemove } from 'firebase/firestore';
import { auth, db } from '../services/firebase';

export default function FavorisScreen({ navigation }) {
  const [favoris, setFavoris] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;
    const unsubscribe = onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        setFavoris(snap.data()?.favoris || []);
        setLoading(false);
      },
      () => setLoading(false)
    );
    return () => unsubscribe();
  }, []);

  const retirerFavori = async (salon) => {
    const user = auth.currentUser;
    if (!user) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        favoris: arrayRemove(salon),
      });
    } catch {}
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.85}
      onPress={() => navigation.navigate('SalonDetail', { salon: item })}
    >
      <View style={styles.iconCircle}>
        <Ionicons name="cut-outline" size={22} color="#1E1E24" />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.nom}>{item.nom}</Text>
        <Text style={styles.quartier}>
          <Ionicons name="location-outline" size={13} color="#64748B" />{' '}
          {item.quartier || 'Quartier non précisé'}
        </Text>
      </View>
      <TouchableOpacity onPress={() => retirerFavori(item)} hitSlop={10}>
        <Ionicons name="heart" size={24} color="#E11D48" />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerSub}>BarberQueue</Text>
        <Text style={styles.headerTitle}>Mes favoris</Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#17375E" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={favoris}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 16 }}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="heart-outline" size={50} color="#94A3B8" />
              <Text style={styles.emptyText}>Aucun salon en favori pour le moment.</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F5F9' },
  header: {
    backgroundColor: '#1E1E24',
    paddingTop: 50,
    paddingBottom: 16,
    paddingHorizontal: 18,
  },
  headerSub: { color: '#F2C94C', fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  headerTitle: { color: '#FFFFFF', fontSize: 22, fontWeight: '800', marginTop: 2 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    gap: 12,
    elevation: 2,
  },
  iconCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#F2C94C',
    justifyContent: 'center',
    alignItems: 'center',
  },
  nom: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
  quartier: { fontSize: 13, color: '#64748B', marginTop: 2 },
  emptyBox: { alignItems: 'center', marginTop: 70 },
  emptyText: { color: '#64748B', fontSize: 14, marginTop: 10 },
});