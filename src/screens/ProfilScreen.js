import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { auth, db } from '../services/firebase';

export default function ProfilScreen() {
  const [nom, setNom] = useState('');
  const [telephone, setTelephone] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('client');
  const [photo, setPhoto] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const chargerProfil = async () => {
      const user = auth.currentUser;
      if (!user) return;
      setEmail(user.email || '');
      try {
        const snap = await getDoc(doc(db, 'users', user.uid));
        if (snap.exists()) {
          const data = snap.data();
          setNom(data.nom || '');
          setTelephone(data.telephone || '');
          setRole(data.role || 'client');
          if (data.photoBase64) setPhoto(data.photoBase64);
        }
      } catch (e) {
        console.log('Erreur profil:', e.message);
      } finally {
        setLoading(false);
      }
    };
    chargerProfil();
  }, []);

  const choisirPhoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission refusée', "Autorisez l'accès à la galerie pour changer votre photo.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.4,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      const uriBase64 = `data:image/jpeg;base64,${result.assets[0].base64}`;
      setPhoto(uriBase64);
      try {
        await updateDoc(doc(db, 'users', auth.currentUser.uid), {
          photoBase64: uriBase64,
        });
      } catch {
        Alert.alert('Erreur', 'Impossible de sauvegarder la photo.');
      }
    }
  };

  const sauvegarder = async () => {
    const user = auth.currentUser;
    if (!user) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        nom: nom.trim(),
        telephone: telephone.trim(),
      });
      Alert.alert('Succès', 'Votre profil a été mis à jour.');
    } catch {
      Alert.alert('Erreur', 'Impossible de mettre à jour le profil.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centre}>
        <ActivityIndicator size="large" color="#17375E" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 32 }}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Mon profil</Text>
      </View>

      <View style={styles.profileTop}>
        <TouchableOpacity onPress={choisirPhoto} style={styles.avatarContainer} activeOpacity={0.85}>
          {photo ? (
            <Image source={{ uri: photo }} style={styles.avatarImg} />
          ) : (
            <View style={styles.avatar}>
              <Ionicons name="person" size={44} color="#1E1E24" />
            </View>
          )}
          <View style={styles.editBadge}>
            <Ionicons name="camera" size={16} color="#FFFFFF" />
          </View>
        </TouchableOpacity>
        <Text style={styles.email}>{email}</Text>
        <View style={styles.roleBadge}>
          <Text style={styles.role}>{role.toUpperCase()}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Nom complet</Text>
        <View style={styles.inputWrap}>
          <Ionicons name="person-outline" size={18} color="#64748B" />
          <TextInput
            style={styles.input}
            value={nom}
            onChangeText={setNom}
            placeholder="Votre nom"
            placeholderTextColor="#94A3B8"
          />
        </View>

        <Text style={styles.label}>Téléphone</Text>
        <View style={styles.inputWrap}>
          <Ionicons name="call-outline" size={18} color="#64748B" />
          <TextInput
            style={styles.input}
            value={telephone}
            onChangeText={setTelephone}
            keyboardType="phone-pad"
            placeholder="06 XX XX XX XX"
            placeholderTextColor="#94A3B8"
          />
        </View>

        <TouchableOpacity style={styles.saveBtn} onPress={sauvegarder} disabled={saving}>
          {saving ? (
            <ActivityIndicator color="#1E1E24" />
          ) : (
            <Text style={styles.saveText}>ENREGISTRER LES MODIFICATIONS</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.logoutBtn} onPress={() => signOut(auth)}>
          <Ionicons name="log-out-outline" size={18} color="#DC2626" />
          <Text style={styles.logoutText}>SE DÉCONNECTER</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F5F9' },
  centre: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F1F5F9' },
  header: {
    backgroundColor: '#1E1E24',
    paddingTop: 50,
    paddingBottom: 16,
    paddingHorizontal: 18,
  },
  headerTitle: { color: '#FFFFFF', fontSize: 22, fontWeight: '800' },
  profileTop: { alignItems: 'center', paddingVertical: 24 },
  avatarContainer: { position: 'relative', marginBottom: 12 },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#F2C94C',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarImg: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: '#F2C94C',
  },
  editBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    backgroundColor: '#17375E',
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  email: { fontSize: 15, color: '#334155', fontWeight: '600' },
  roleBadge: {
    marginTop: 6,
    backgroundColor: '#17375E',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  role: { fontSize: 11, color: '#F2C94C', fontWeight: '800', letterSpacing: 0.8 },
  card: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    borderRadius: 20,
    padding: 20,
    elevation: 2,
  },
  label: { fontSize: 13, fontWeight: '600', color: '#334155', marginBottom: 6, marginTop: 12 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 8,
  },
  input: { flex: 1, paddingVertical: 12, fontSize: 15, color: '#0F172A' },
  saveBtn: {
    backgroundColor: '#F2C94C',
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 24,
  },
  saveText: { color: '#1E1E24', fontWeight: '800', fontSize: 14 },
  logoutBtn: {
    flexDirection: 'row',
    backgroundColor: '#FEF2F2',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#FECACA',
    gap: 8,
  },
  logoutText: { color: '#DC2626', fontWeight: '800', fontSize: 14 },
});