import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../services/firebase';

export default function RegisterScreen({ navigation }) {
  const [nom, setNom] = useState('');
  const [telephone, setTelephone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('client');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!nom.trim() || !email.trim() || password.length < 6) {
      Alert.alert(
        'Champs invalides',
        'Veuillez renseigner votre nom, un email valide et un mot de passe (min. 6 caractères).'
      );
      return;
    }

    setLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await setDoc(doc(db, 'users', cred.user.uid), {
        nom: nom.trim(),
        telephone: telephone.trim(),
        email: email.trim(),
        role,
        favoris: [],
        createdAt: serverTimestamp(),
      });
    } catch (e) {
      Alert.alert('Inscription impossible', e.message || 'Vérifiez vos informations.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBlock}>
          <Text style={styles.brand}>BarberQueue</Text>
          <Text style={styles.subtitle}>Créez votre compte en quelques secondes</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Inscription</Text>

          <Text style={styles.label}>Je suis...</Text>
          <View style={styles.roleRow}>
            <TouchableOpacity
              style={[styles.roleBtn, role === 'client' && styles.roleBtnActif]}
              onPress={() => setRole('client')}
            >
              <Ionicons
                name="person-outline"
                size={18}
                color={role === 'client' ? '#1E1E24' : '#64748B'}
              />
              <Text style={[styles.roleText, role === 'client' && styles.roleTextActif]}>
                Client
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.roleBtn, role === 'barbier' && styles.roleBtnActif]}
              onPress={() => setRole('barbier')}
            >
              <Ionicons
                name="cut-outline"
                size={18}
                color={role === 'barbier' ? '#1E1E24' : '#64748B'}
              />
              <Text style={[styles.roleText, role === 'barbier' && styles.roleTextActif]}>
                Barbier
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>Nom complet</Text>
          <View style={styles.inputWrap}>
            <Ionicons name="person-outline" size={18} color="#64748B" />
            <TextInput
              style={styles.input}
              placeholder="Ex: Marwan..."
              placeholderTextColor="#94A3B8"
              value={nom}
              onChangeText={setNom}
            />
          </View>

          <Text style={styles.label}>Téléphone</Text>
          <View style={styles.inputWrap}>
            <Ionicons name="call-outline" size={18} color="#64748B" />
            <TextInput
              style={styles.input}
              placeholder="06 XX XX XX XX"
              placeholderTextColor="#94A3B8"
              value={telephone}
              onChangeText={setTelephone}
              keyboardType="phone-pad"
            />
          </View>

          <Text style={styles.label}>Adresse email</Text>
          <View style={styles.inputWrap}>
            <Ionicons name="mail-outline" size={18} color="#64748B" />
            <TextInput
              style={styles.input}
              placeholder="exemple@email.com"
              placeholderTextColor="#94A3B8"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
          </View>

          <Text style={styles.label}>Mot de passe</Text>
          <View style={styles.inputWrap}>
            <Ionicons name="lock-closed-outline" size={18} color="#64748B" />
            <TextInput
              style={styles.input}
              placeholder="Min. 6 caractères"
              placeholderTextColor="#94A3B8"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
          </View>

          <TouchableOpacity
            style={styles.btn}
            onPress={handleRegister}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#1E1E24" />
            ) : (
              <Text style={styles.btnText}>CRÉER MON COMPTE</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.linkBtn}
            onPress={() => navigation.navigate('Login')}
          >
            <Text style={styles.linkText}>
              Déjà inscrit ? <Text style={styles.linkBold}>Se connecter</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: '#1E1E24' },
  container: { flexGrow: 1, justifyContent: 'center', padding: 22 },
  topBlock: { alignItems: 'center', marginBottom: 20 },
  brand: { fontSize: 28, fontWeight: '800', color: '#F2C94C' },
  subtitle: { fontSize: 13, color: '#CBD5E1', marginTop: 4 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 22,
    elevation: 6,
  },
  cardTitle: { fontSize: 20, fontWeight: '800', color: '#17375E', marginBottom: 6 },
  label: { fontSize: 13, fontWeight: '600', color: '#334155', marginTop: 12, marginBottom: 6 },
  roleRow: { flexDirection: 'row', gap: 10 },
  roleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    gap: 6,
  },
  roleBtnActif: { backgroundColor: '#F2C94C', borderColor: '#F2C94C' },
  roleText: { fontSize: 14, fontWeight: '700', color: '#64748B' },
  roleTextActif: { color: '#1E1E24' },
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
  input: { flex: 1, paddingVertical: 11, fontSize: 15, color: '#0F172A' },
  btn: {
    backgroundColor: '#F2C94C',
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 22,
  },
  btnText: { color: '#1E1E24', fontWeight: '800', fontSize: 15, letterSpacing: 0.5 },
  linkBtn: { marginTop: 16, alignItems: 'center' },
  linkText: { fontSize: 14, color: '#64748B' },
  linkBold: { color: '#17375E', fontWeight: '700' },
});