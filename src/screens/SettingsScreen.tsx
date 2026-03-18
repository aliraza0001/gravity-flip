import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Switch,
  StyleSheet,
  Animated,
  Dimensions,
} from 'react-native';
import {
  Canvas, Fill, Rect, RadialGradient, vec,
} from '@shopify/react-native-skia';
import { COLORS } from '../game/config';
import type { Settings } from '../game/types';

const { width: W, height: H } = Dimensions.get('window');

interface SettingsScreenProps {
  settings: Settings;
  onToggle: (key: keyof Settings, value: boolean) => void;
  onBack: () => void;
  onResetData: () => void;
}

const ToggleRow: React.FC<{
  label: string;
  subtitle?: string;
  icon: string;
  value: boolean;
  onToggle: (v: boolean) => void;
  delay: number;
}> = ({ label, subtitle, icon, value, onToggle, delay }) => {
  const slideIn = useRef(new Animated.Value(30)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideIn, { toValue: 0, duration: 300, delay, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 280, delay, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <Animated.View
      style={[styles.row, { opacity, transform: [{ translateY: slideIn }] }]}
    >
      <View style={styles.rowIcon}>
        <Text style={styles.rowIconText}>{icon}</Text>
      </View>
      <View style={styles.rowLabels}>
        <Text style={styles.rowLabel}>{label}</Text>
        {subtitle && <Text style={styles.rowSubtitle}>{subtitle}</Text>}
      </View>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{ false: 'rgba(80,0,150,0.4)', true: COLORS.uiPrimary }}
        thumbColor={value ? '#ffffff' : 'rgba(255,255,255,0.4)'}
        ios_backgroundColor="rgba(80,0,150,0.4)"
      />
    </Animated.View>
  );
};

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  settings, onToggle, onBack, onResetData,
}) => {
  const fadeIn = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeIn, { toValue: 1, duration: 350, useNativeDriver: true }).start();
  }, []);

  return (
    <View style={styles.root}>
      <Canvas style={StyleSheet.absoluteFill}>
        <Fill color={COLORS.background} />
        <Rect x={0} y={0} width={W} height={H}>
          <RadialGradient
            c={vec(W * 0.5, H * 0.3)}
            r={H * 0.65}
            colors={['#1a0840', COLORS.background]}
          />
        </Rect>
      </Canvas>

      <Animated.View style={[styles.content, { opacity: fadeIn }]}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLine} />
          <Text style={styles.headerTitle}>SETTINGS</Text>
          <View style={styles.headerLine} />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>AUDIO</Text>

          <ToggleRow
            label="Music"
            subtitle="Background electronic track"
            icon="🎵"
            value={settings.musicEnabled}
            onToggle={(v) => onToggle('musicEnabled', v)}
            delay={50}
          />
          <ToggleRow
            label="Sound Effects"
            subtitle="Flips, coins, collisions"
            icon="🔊"
            value={settings.sfxEnabled}
            onToggle={(v) => onToggle('sfxEnabled', v)}
            delay={100}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>CONTROLS</Text>

          <ToggleRow
            label="Haptic Feedback"
            subtitle="Vibrations on flip & impact"
            icon="📳"
            value={settings.hapticsEnabled}
            onToggle={(v) => onToggle('hapticsEnabled', v)}
            delay={150}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>DATA</Text>

          <TouchableOpacity
            style={styles.dangerRow}
            onPress={onResetData}
            activeOpacity={0.8}
          >
            <Text style={styles.dangerIcon}>🗑️</Text>
            <View style={styles.rowLabels}>
              <Text style={[styles.rowLabel, { color: '#ff4444' }]}>Reset All Data</Text>
              <Text style={styles.rowSubtitle}>Clears scores, coins, unlocks</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Version */}
        <Text style={styles.version}>Gravity Flip v1.0.0</Text>

        {/* Back */}
        <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.8}>
          <Text style={styles.backText}>BACK</Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
    paddingTop: 56,
    paddingHorizontal: 22,
    gap: 6,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 20,
  },
  headerLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 6,
    textShadowColor: COLORS.ballNeon,
    textShadowRadius: 12,
    textShadowOffset: { width: 0, height: 0 },
  },
  section: {
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.3)',
    letterSpacing: 4,
    fontWeight: '700',
    marginBottom: 8,
    marginLeft: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(20,6,50,0.6)',
    borderRadius: 10,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(100,0,255,0.2)',
    gap: 14,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: 'rgba(100,0,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  rowIconText: {
    fontSize: 18,
  },
  rowLabels: {
    flex: 1,
    gap: 2,
  },
  rowLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: 0.5,
  },
  rowSubtitle: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.35)',
    letterSpacing: 0.3,
  },
  dangerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(40,0,0,0.6)',
    borderRadius: 10,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,0,0,0.2)',
    gap: 14,
  },
  dangerIcon: {
    fontSize: 20,
    width: 36,
    textAlign: 'center',
  },
  version: {
    textAlign: 'center',
    fontSize: 11,
    color: 'rgba(255,255,255,0.18)',
    letterSpacing: 2,
    marginTop: 'auto',
    marginBottom: 12,
  },
  backBtn: {
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.25)',
    paddingVertical: 14,
    borderRadius: 6,
    alignItems: 'center',
    backgroundColor: 'rgba(20,6,50,0.4)',
    marginBottom: 32,
  },
  backText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 4,
  },
});