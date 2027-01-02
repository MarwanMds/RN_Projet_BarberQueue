import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  collection,
  query,
  where,
  onSnapshot,
  doc,
  updateDoc,
  increment,
} from 'firebase/firestore';
import { auth, db } from '../services/firebase';

const STATUTS = {
  en_attente: { label: 'En attente', bg: '#FEF3C7', color: '#92400E', border: '#F2C94C' },
  termine: { label: 'Terminé', bg: '#D1FAE5', color: '#065F46', border: '#10B981' },
  absent: { label: 'Absent', bg: '#FEE2E2', color: '#991B1B', border: '#EF4444' },
  annule: { label: 'Annulé', bg: '#E2E8F0', color: '#475569', border: '#94A3B8' },
};

export default function MesRdvScreen() {
  const [rdvs, setRdvs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    const q = query(collection(db, 'reservations'), where('userId', '==', user.uid));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const data = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        data.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
        setRdvs(data);
        setLoading(false);
      },
      () => setLoading(false)
    );
    return () => unsubscribe();
  }, []);

  const annulerTicket = (item) => {
    Alert.alert(
      'Annuler le ticket',
      `Voulez-vous annuler votre ticket #${item.numeroTicket} chez ${item.salonNom} ?`,
      [
        { text: 'Non', style: 'cancel' },
        {
          text: 'Oui, annuler',
          style: 'destructive',
          onPress: async () => {
            try {
              await updateDoc(doc(db, 'reservations', item.id), { statut: 'annule' });
              if (item.salonId) {
                try {
                  await updateDoc(doc(db, 'salons', item.salonId), {
                    enAttente: increment(-1),
                    tempsEstime: increment(-(Number(item.duree) || 0)),
                  });
                } catch {}
              }
            } catch {
              Alert.alert('Erreur', 'Impossible d’annuler ce ticket.');
            }
          },
        },
      ]
    );
  };

  const renderItem = ({ item }) => {
    const st = STATUTS[item.statut] || STATUTS.en_attente;
    return (
      <View style={[styles.card, { borderLeftColor: st.border }]}>
        <View style={styles.topRow}>
          <View style={styles.ticketBadge}>
            <Text style={styles.ticketBadgeText}>Ticket #{item.numeroTicket}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: st.bg }]}>
            <Text style={[styles.statusText, { color: st.color }]}>{st.label}</Text>
          </View>
        </View>

        <Text style={styles.salonNom}>{item.salonNom}</Text>
        <Text style={styles.info}>
          <Ionicons name="cut-outline" size={14} color="#64748B" /> {item.prestation} •{' '}
          {item.duree} min • {item.prix} DH
        </Text>

        {item.statut === 'en_attente' && (
          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={() => annulerTicket(item)}
          >
            <Ionicons name="close-circle-outline" size={16} color="#DC2626" />
            <Text style={styles.cancelText}>Annuler mon ticket</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerSub}>BarberQueue</Text>
        <Text style={styles.headerTitle}>Mes rendez-vous</Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#17375E" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={rdvs}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="calendar-outline" size={48} color="#94A3B8" />
              <Text style={styles.emptyText}>Vous n'avez encore aucun ticket.</Text>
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
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 5,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  ticketBadge: {
    backgroundColor: '#1E1E24',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
  },
  ticketBadgeText: { color: '#F2C94C', fontSize: 12, fontWeight: '800' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  statusText: { fontSize: 11, fontWeight: '800' },
  salonNom: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  info: { fontSize: 13, color: '#475569', marginTop: 4 },
  cancelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    gap: 6,
  },
  cancelText: { color: '#DC2626', fontWeight: '700', fontSize: 13 },
  emptyBox: { alignItems: 'center', marginTop: 70 },
  emptyText: { color: '#64748B', fontSize: 14, marginTop: 10 },
});