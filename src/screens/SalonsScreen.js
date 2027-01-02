import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../services/firebase';

const CLE_FILTRE = 'barberqueue:filtre';

const SALONS_DEMO = [
  {
    id: 'demo-1',
    nom: 'Barber King',
    quartier: 'Maârif, Casablanca',
    distance: 0.8,
    note: 4.8,
    enAttente: 2,
    tempsEstime: 25,
    ouvert: true,
    horaires: '09:30 - 21:00',
    imageUrl: 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=600',
  },
  {
    id: 'demo-2',
    nom: 'Le Gentleman',
    quartier: 'Gauthier, Casablanca',
    distance: 1.5,
    note: 4.6,
    enAttente: 5,
    tempsEstime: 60,
    ouvert: true,
    horaires: '10:00 - 20:30',
    imageUrl: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=600',
  },
];

const FILTRES = ['Tous', 'Ouverts', 'Proches'];

export default function SalonsScreen({ navigation }) {
  const [salons, setSalons] = useState([]);
  const [recherche, setRecherche] = useState('');
  const [filtre, setFiltre] = useState('Tous');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(CLE_FILTRE)
      .then((f) => {
        if (f && FILTRES.includes(f)) setFiltre(f);
      })
      .catch(() => {});
  }, []);

  const changerFiltre = (f) => {
    setFiltre(f);
    AsyncStorage.setItem(CLE_FILTRE, f).catch(() => {});
  };

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'salons'),
      (snapshot) => {
        const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        setSalons(data.length > 0 ? data : SALONS_DEMO);
        setLoading(false);
      },
      () => {
        setSalons(SALONS_DEMO);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const salonsFiltres = useMemo(() => {
    const mot = recherche.trim().toLowerCase();
    let res = salons.filter((s) => {
      const nom = (s.nom || '').toLowerCase();
      const quartier = (s.quartier || '').toLowerCase();
      const matchTexte = nom.includes(mot) || quartier.includes(mot);
      const matchFiltre =
        filtre === 'Tous' || (filtre === 'Ouverts' ? s.ouvert !== false : true);
      return matchTexte && matchFiltre;
    });
    if (filtre === 'Proches') {
      res = [...res].sort((a, b) => (a.distance ?? 99) - (b.distance ?? 99));
    }
    return res;
  }, [salons, recherche, filtre]);

  const renderSalon = ({ item }) => {
    const estOuvert = item.ouvert !== false;
    const fluide = (item.enAttente || 0) <= 3;

    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.9}
        onPress={() => navigation.navigate('SalonDetail', { salon: item })}
      >
        <View style={styles.imageWrap}>
          {item.imageUrl ? (
            <Image source={{ uri: item.imageUrl }} style={styles.image} />
          ) : (
            <View style={[styles.image, styles.imagePlaceholder]}>
              <Ionicons name="cut-outline" size={40} color="#64748B" />
            </View>
          )}
          <View
            style={[
              styles.statusOverlay,
              { backgroundColor: estOuvert ? '#10B981' : '#EF4444' },
            ]}
          >
            <Text style={styles.statusOverlayText}>{estOuvert ? 'OUVERT' : 'FERMÉ'}</Text>
          </View>
          <View style={styles.ratingOverlay}>
            <Ionicons name="star" size={13} color="#F2C94C" />
            <Text style={styles.ratingText}>{item.note || '4.8'}</Text>
          </View>
        </View>

        <View style={styles.cardBody}>
          <Text style={styles.nom}>{item.nom || 'Salon'}</Text>
          <Text style={styles.quartier}>
            <Ionicons name="location-outline" size={13} color="#64748B" />{' '}
            {item.quartier || 'Quartier non précisé'}
            {item.distance ? ` • ${item.distance} km` : ''}
          </Text>

          <View style={styles.footerRow}>
            <View style={styles.queuePill}>
              <View
                style={[styles.dot, { backgroundColor: fluide ? '#10B981' : '#F59E0B' }]}
              />
              <Text style={styles.queueText}>
                {item.enAttente || 0} en attente • ~{item.tempsEstime || 0} min
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#17375E" />
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerSub}>BarberQueue</Text>
        <Text style={styles.headerTitle}>Trouver un salon</Text>
      </View>

      <View style={styles.controls}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color="#64748B" />
          <TextInput
            style={styles.searchInput}
            placeholder="Rechercher un salon ou quartier..."
            placeholderTextColor="#94A3B8"
            value={recherche}
            onChangeText={setRecherche}
          />
          {recherche.length > 0 && (
            <TouchableOpacity onPress={() => setRecherche('')}>
              <Ionicons name="close-circle" size={18} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.filtresRow}>
          {FILTRES.map((f) => {
            const actif = filtre === f;
            return (
              <TouchableOpacity
                key={f}
                style={[styles.filtreBtn, actif && styles.filtreBtnActif]}
                onPress={() => changerFiltre(f)}
              >
                <Text style={[styles.filtreText, actif && styles.filtreTextActif]}>{f}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#17375E" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={salonsFiltres}
          keyExtractor={(item) => item.id}
          renderItem={renderSalon}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="storefront-outline" size={48} color="#94A3B8" />
              <Text style={styles.emptyText}>Aucun salon ne correspond à votre recherche.</Text>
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
  controls: { padding: 16, paddingBottom: 10 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 10,
    elevation: 1,
  },
  searchInput: { flex: 1, paddingVertical: 11, paddingHorizontal: 8, fontSize: 15, color: '#0F172A' },
  filtresRow: { flexDirection: 'row', gap: 8 },
  filtreBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filtreBtnActif: { backgroundColor: '#17375E', borderColor: '#17375E' },
  filtreText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  filtreTextActif: { color: '#FFFFFF' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    marginBottom: 16,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  imageWrap: { position: 'relative' },
  image: { width: '100%', height: 155 },
  imagePlaceholder: {
    backgroundColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusOverlay: {
    position: 'absolute',
    top: 10,
    left: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  statusOverlayText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  ratingOverlay: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(30,30,36,0.85)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    gap: 4,
  },
  ratingText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  cardBody: { padding: 14 },
  nom: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  quartier: { fontSize: 13, color: '#64748B', marginTop: 4, marginBottom: 12 },
  footerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  queuePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
  queueText: { fontSize: 12, color: '#1E293B', fontWeight: '600' },
  emptyBox: { alignItems: 'center', marginTop: 60 },
  emptyText: { color: '#64748B', fontSize: 14, marginTop: 10 },
});