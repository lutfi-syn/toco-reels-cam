import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView, ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SCENARIOS } from './src/constants/scenarios';
import CameraGuide from './src/components/CameraGuide';

export default function App() {
  const [selectedType, setSelectedType] = useState(null);
  const [portfolioName, setPortfolioName] = useState('');

  if (selectedType) {
    return (
      <CameraGuide
        scenario={SCENARIOS[selectedType]}
        portfolioName={portfolioName.trim().replace(/\s+/g, '_')}
        onExit={() => setSelectedType(null)}
      />
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <Text style={styles.brand}>TOCO</Text>
          <Text style={styles.subBrand}>TİCARET OFİSİ • REELS ÇEKİM ASİSTANI</Text>
        </View>

        <View style={styles.inputCard}>
          <Text style={styles.label}>Portföy Adı / Klasör Etiketi</Text>
          <TextInput
            style={styles.input}
            placeholder="Örn: Oren_3arti1_DenizManzarali"
            placeholderTextColor="#737373"
            value={portfolioName}
            onChangeText={setPortfolioName}
          />
        </View>

        <Text style={styles.sectionTitle}>Çekim Modu Seçin (9:16 Reels)</Text>

        {Object.entries(SCENARIOS).map(([key, item]) => (
          <TouchableOpacity
            key={key}
            style={styles.card}
            onPress={() => setSelectedType(key)}
          >
            <View>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardSub}>{item.subtitle}</Text>
            </View>
            <Text style={styles.cardArrow}>BAŞLA →</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a0a' },
  scroll: { padding: 20, paddingTop: 40 },
  header: { marginBottom: 28, borderLeftWidth: 4, borderLeftColor: '#881337', paddingLeft: 14 },
  brand: { color: '#fff', fontSize: 32, fontWeight: '900', letterSpacing: 2 },
  subBrand: { color: '#fda4af', fontSize: 12, fontWeight: '700', marginTop: 4 },
  inputCard: {
    backgroundColor: '#171717',
    padding: 16,
    borderRadius: 14,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#262626',
  },
  label: { color: '#d4d4d4', fontSize: 13, fontWeight: '700', marginBottom: 8 },
  input: {
    backgroundColor: '#0a0a0a',
    color: '#fff',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#404040',
    fontSize: 15,
  },
  sectionTitle: { color: '#fff', fontSize: 16, fontWeight: '800', marginBottom: 14 },
  card: {
    backgroundColor: '#171717',
    borderWidth: 1,
    borderColor: '#881337',
    borderRadius: 16,
    padding: 20,
    marginBottom: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: { color: '#fff', fontSize: 18, fontWeight: '800' },
  cardSub: { color: '#a3a3a3', fontSize: 13, marginTop: 4 },
  cardArrow: { color: '#fb7185', fontWeight: '900', fontSize: 14 },
});
