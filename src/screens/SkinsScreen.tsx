import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS, SKINS } from '../game/config';

interface SkinsScreenProps {
  selectedSkin: string;
  unlockedSkins: string[];
  bestScore: number;
  totalCoins: number;
  onSelect: (id: string) => void;
  onBack: () => void;
}

export const SkinsScreen: React.FC<SkinsScreenProps> = ({
  selectedSkin, unlockedSkins, bestScore, totalCoins, onSelect, onBack,
}) => {
  return (
    <View style={styles.root}>
      <Text style={styles.title}>SKINS</Text>
      <Text style={styles.stats}>Coins: {totalCoins}</Text>
      
      {SKINS.map((skin) => {
        const isUnlocked = unlockedSkins.includes(skin.id);
        const isSelected = selectedSkin === skin.id;
        return (
          <TouchableOpacity
            key={skin.id}
            style={[
              styles.skinCard,
              isSelected && styles.skinCardSelected,
              !isUnlocked && styles.skinCardLocked
            ]}
            disabled={!isUnlocked}
            onPress={() => onSelect(skin.id)}
          >
            <View style={[styles.colorPreview, { backgroundColor: skin.color }]} />
            <View style={styles.skinInfo}>
              <Text style={styles.skinName}>{skin.name}</Text>
              {!isUnlocked && <Text style={styles.unlockReq}>Unlock at {skin.unlockScore} score</Text>}
            </View>
            {isSelected && <Text style={styles.selectedText}>SELECTED</Text>}
          </TouchableOpacity>
        );
      })}

      <TouchableOpacity style={styles.backBtn} onPress={onBack}>
        <Text style={styles.backText}>BACK</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background, padding: 20, paddingTop: 60 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#fff', marginBottom: 10, textAlign: 'center' },
  stats: { color: COLORS.coinGold, textAlign: 'center', marginBottom: 20 },
  skinCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.1)', padding: 15, borderRadius: 10, marginBottom: 10 },
  skinCardSelected: { borderColor: '#fff', borderWidth: 2 },
  skinCardLocked: { opacity: 0.5 },
  colorPreview: { width: 30, height: 30, borderRadius: 15, marginRight: 15 },
  skinInfo: { flex: 1 },
  skinName: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  unlockReq: { color: '#ff4444', fontSize: 12, marginTop: 4 },
  selectedText: { color: '#fff', fontWeight: 'bold' },
  backBtn: { marginTop: 'auto', padding: 15, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 10, alignItems: 'center' },
  backText: { color: '#fff', fontWeight: 'bold' },
});