import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  doc,
  getDoc,
  onSnapshot,
  addDoc,
  updateDoc,
  collection,
  serverTimestamp,
  increment,
  arrayUnion,
  arrayRemove,
} from 'firebase/firestore';
import { auth, db } from '../services/firebase';

const PRESTATIONS_DEFAUT = [
  { id: 'coupe', nom: 'Coupe classique', duree: 20, prix: 60 },
  { id: 'barbe', nom: 'Taille de barbe', duree: 15, prix: 40 },
  { id: 'complet', nom: 'Coupe + Barbe', duree: 35, prix: 90 },
];

export default function SalonDetailScreen({ route, navigation }) {
  const initialSalon = route.params?.salon;
  const [salon, setSalon] = useState(initialSalon);
  const [estFavori, setEstFavori] = useState(false);
  const [loading, setLoading] = useState(false);

  const listePrestations =
    salon?.services && salon.services.length > 0 ? salon.services : PRESTATIONS_DEFAUT;

  const [prestationChoisie, setPrestationChoisie] = useState(listePrestations[0]);

  useEffect(() => {
    if (
      listePrestations.length > 0 &&
      !listePrestations.some((p) => p.id === prestationChoisie?.id)
    ) {
      setPrestationChoisie(listePrestations[0]);
    }
  }, [salon?.services]);

  useEffect(() => {
    if (!initialSalon?.id) return;
    const unsubscribe = onSnapshot(doc(db, 'salons', initialSalon.id), (snap) => {
      if (snap.exists()) setSalon({ id: snap.id, ...snap.data() });
    });
    return () => unsubscribe();
  }, [initialSalon?.id]);

  useEffect(() => {
    const user = auth.currentUser;
    if (!user || !initialSalon?.id) return;
    getDoc(doc(db, 'users', user.uid))
      .then((snap) => {
        const favs = snap.data()?.favoris || [];
        setEstFavori(favs.some((f) => f.id === initialSalon.id));
      })
      .catch(() => {});
  }, [initialSalon?.id]);

  const toggleFavori = async () => {
    const user = auth.currentUser;
    if (!user) return;
    const ref = doc(db, 'users', user.uid);
    const salonLight = {
      id: salon.id,
      nom: salon.nom,
      quartier: salon.quartier || '',
    };
    try {
      await updateDoc(ref, {
        favoris: estFavori ? arrayRemove(salonLight) : arrayUnion(salonLight),
      });
      setEstFavori(!estFavori);
    } catch {
      Alert.alert('Erreur', 'Impossible de mettre à jour les favoris.');
    }
  };

  const prendreTicket = async () => {
    const user = auth.currentUser;
    if (!user) {
      Alert.alert('Connexion requise', 'Veuillez vous connecter pour prendre un ticket.');
      return;
    }
    if (salon.ouvert === false) {
      Alert.alert('Salon fermé', 'Ce salon est actuellement fermé.');
      return;
    }

    setLoading(true);
    try {
      const numeroTicket = (salon.enAttente || 0) + 1;
      const userSnap = await getDoc(doc(db, 'users', user.uid));
      const userData = userSnap.exists() ? userSnap.data() : {};
      const clientNom = userData.nom || user.email?.split('@')[0] || 'Client';
      const clientPhoto = userData.photoBase64 || null;

      await addDoc(collection(db, 'reservations'), {
        userId: user.uid,
        clientNom,
        clientPhoto,
        salonId: salon.id,
        salonNom: salon.nom,
        quartier: salon.quartier || '',
        prestation: prestationChoisie.nom,
        prix: prestationChoisie.prix,
        duree: prestationChoisie.duree,
        statut: 'en_attente',
        numeroTicket,
        createdAt: serverTimestamp(),
      });

      try {
        await updateDoc(doc(db, 'salons', salon.id), {
          enAttente: increment(1),
          tempsEstime: increment(prestationChoisie.duree),
        });
      } catch {
        setSalon((prev) => ({
          ...prev,
          enAttente: (prev.enAttente || 0) + 1,
          tempsEstime: (prev.tempsEstime || 0) + prestationChoisie.duree,
        }));
      }

      Alert.alert(
        'Ticket confirmé !',
        `Vous êtes n°${numeroTicket} en attente chez ${salon.nom} (${prestationChoisie.nom}).`,
        [
          {
            text: 'Voir Mes RDV',
            onPress: () => navigation.navigate('Main', { screen: 'Mes RDV' }),
          },
          { text: 'OK' },
        ]
      );
    } catch {
      Alert.alert('Erreur', 'Impossible de prendre un ticket pour le moment.');
    } finally {
      setLoading(false);
    }
  };

  if (!salon) {
    return (
      <View style={styles.centre}>
        <Text>Salon introuvable.</Text>
      </View>
    );
  }

  const fluide = (salon.enAttente || 0) <= 3;
  const estOuvert = salon.ouvert !== false;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 34 }}>
      <View style={styles.bannerWrap}>
        {salon.imageUrl ? (
          <Image source={{ uri: salon.imageUrl }} style={styles.banner} />
        ) : (
          <View style={[styles.banner, styles.bannerPlaceholder]}>
            <Ionicons name="cut-outline" size={50} color="#64748B" />
          </View>
        )}
        <TouchableOpacity onPress={toggleFavori} style={styles.favFloating}>
          <Ionicons
            name={estFavori ? 'heart' : 'heart-outline'}
            size={24}
            color={estFavori ? '#E11D48' : '#1E1E24'}
          />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <View style={styles.headerRow}>
          <Text style={styles.nom}>{salon.nom}</Text>
          <View style={styles.notePill}>
            <Ionicons name="star" size={15} color="#F2C94C" />
            <Text style={styles.note}>{salon.note || '4.8'}</Text>
          </View>
        </View>

        <Text style={styles.adresse}>
          <Ionicons name="location-outline" size={15} color="#64748B" /> {salon.quartier || 'Quartier'}
          {salon.adresse ? ` • ${salon.adresse}` : ''}
        </Text>

        <View style={styles.metaRow}>
          <View style={[styles.statusBadge, { backgroundColor: estOuvert ? '#D1FAE5' : '#FEE2E2' }]}>
            <Text style={[styles.statusText, { color: estOuvert ? '#065F46' : '#991B1B' }]}>
              {estOuvert ? 'OUVERT' : 'FERMÉ'}
            </Text>
          </View>
          {salon.horaires ? (
            <Text style={styles.horaires}>
              <Ionicons name="time-outline" size={14} color="#64748B" /> {salon.horaires}
            </Text>
          ) : null}
        </View>

        <View
          style={[
            styles.queueCard,
            { borderLeftColor: fluide ? '#10B981' : '#F59E0B' },
          ]}
        >
          <View style={styles.queueRow}>
            <View
              style={[styles.dot, { backgroundColor: fluide ? '#10B981' : '#F59E0B' }]}
            />
            <Text style={styles.queueTitle}>File d'attente en direct</Text>
          </View>
          <Text style={styles.queueInfo}>
            <Text style={styles.bold}>{salon.enAttente || 0}</Text> personne(s) • Environ{' '}
            <Text style={styles.bold}>{salon.tempsEstime || 0} min</Text> d'attente
          </Text>
        </View>

        <Text style={styles.sectionTitle}>Choisir une prestation</Text>
        {listePrestations.map((p) => {
          const actif = prestationChoisie?.id === p.id;
          return (
            <TouchableOpacity
              key={p.id}
              style={[styles.prestaCard, actif && styles.prestaCardActif]}
              onPress={() => setPrestationChoisie(p)}
              activeOpacity={0.8}
            >
              <View>
                <Text style={[styles.prestaNom, actif && { color: '#17375E' }]}>{p.nom}</Text>
                <Text style={styles.prestaDuree}>{p.duree} min</Text>
              </View>
              <View style={styles.prestaRight}>
                <Text style={styles.prestaPrix}>{p.prix} DH</Text>
                <Ionicons
                  name={actif ? 'checkmark-circle' : 'ellipse-outline'}
                  size={22}
                  color={actif ? '#17375E' : '#CBD5E1'}
                />
              </View>
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity
          style={[styles.btn, !estOuvert && styles.btnDisabled]}
          onPress={prendreTicket}
          disabled={loading || !estOuvert}
          activeOpacity={0.85}
        >
          {loading ? (
            <ActivityIndicator color="#1E1E24" />
          ) : (
            <Text style={styles.btnText}>
              {estOuvert
                ? `PRENDRE UN TICKET • ${prestationChoisie?.prix || 0} DH`
                : 'SALON ACTUELLEMENT FERMÉ'}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F5F9' },
  centre: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  bannerWrap: { position: 'relative' },
  banner: { width: '100%', height: 230 },
  bannerPlaceholder: { backgroundColor: '#E2E8F0', justifyContent: 'center', alignItems: 'center' },
  favFloating: {
    position: 'absolute',
    bottom: 14,
    right: 16,
    backgroundColor: '#FFFFFF',
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
  },
  content: { padding: 18 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  nom: { fontSize: 24, fontWeight: '800', color: '#0F172A', flex: 1 },
  notePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E1E24',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    gap: 4,
  },
  note: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  adresse: { fontSize: 14, color: '#64748B', marginTop: 6 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10, marginBottom: 16 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  statusText: { fontSize: 12, fontWeight: '800' },
  horaires: { fontSize: 13, color: '#475569', fontWeight: '500' },
  queueCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderLeftWidth: 5,
    marginBottom: 22,
    elevation: 2,
  },
  queueRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
  queueTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  queueInfo: { fontSize: 14, color: '#334155' },
  bold: { fontWeight: '800', color: '#0F172A' },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: '#17375E', marginBottom: 12 },
  prestaCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 15,
    marginBottom: 10,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  prestaCardActif: { borderColor: '#17375E', backgroundColor: '#EFF6FF' },
  prestaNom: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  prestaDuree: { fontSize: 13, color: '#64748B', marginTop: 2 },
  prestaRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  prestaPrix: { fontSize: 16, fontWeight: '800', color: '#17375E' },
  btn: {
    backgroundColor: '#F2C94C',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 18,
  },
  btnDisabled: { backgroundColor: '#CBD5E1' },
  btnText: { color: '#1E1E24', fontWeight: '800', fontSize: 15, letterSpacing: 0.5 },
});