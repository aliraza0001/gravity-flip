import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Animated,
  Dimensions,
} from 'react-native';
import {
  Canvas,
  Rect,
  Fill,
  RadialGradient,
  vec,
  Circle,
  BlurMask,
} from '@shopify/react-native-skia';
import { COLORS, SKINS } from '../game/config';
import type { LeaderboardEntry } from '../game/types';

const { width: W, height: H } = Dimensions.get('window');

const RANK_COLORS = ['#ffd700', '#c0c0c0', '#cd7f32'];
const RANK_LABELS = ['🥇', '🥈', '🥉'];

interface LeaderboardScreenProps {
  entries: LeaderboardEntry[];
  playerBest: number;
  onBack: () => void;
  onPlay: () => void;
}

const EntryRow: React.FC<{ entry: LeaderboardEntry; delay: number }> = ({ entry, delay }) => {
  const slideIn = useRef(new Animated.Value(40)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const skin    = SKINS.find((s) => s.id === entry.skinId) ?? SKINS[0];

  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideIn, { toValue: 0, duration: 320, delay, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 280, delay, useNativeDriver: true }),
    ]).start();
  }, []);

  const isTop3 = entry.rank <= 3;
  const rankColor = isTop3 ? RANK_COLORS[entry.rank - 1] : 'rgba(255,255,255,0.35)';

  return (
    <Animated.View
      style={[
        styles.row,
        isTop3 && styles.topRow,
        { opacity, transform: [{ translateX: slideIn }] },
      ]}
    >
      {/* Rank */}
      <View style={styles.rankBox}>
        {isTop3
          ? <Text style={styles.rankEmoji}>{RANK_LABELS[entry.rank - 1]}</Text>
          : <Text style={[styles.rankNum, { color: rankColor }]}>{entry.rank}</Text>
        }
      </View>

      {/* Skin dot */}
      <View style={[styles.skinDot, { backgroundColor: skin.color, shadowColor: skin.glow }]} />

      {/* Score */}
      <Text style={[styles.entryScore, isTop3 && { color: rankColor }]}>
        {entry.score.toString().padStart(5, '0')}
      </Text>

      {/* Date */}
      <Text style={styles.entryDate}>{entry.date}</Text>
    </Animated.View>
  );
};

export const LeaderboardScreen: React.FC<LeaderboardScreenProps> = ({
  entries, playerBest, onBack, onPlay,
}) => {
  const fadeIn = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeIn, { toValue: 1, duration: 350, useNativeDriver: true }).start();
  }, []);

  const isEmpty = entries.length === 0;

  return (
    <View style={styles.root}>
      <Canvas style={StyleSheet.absoluteFill}>
        <Fill color={COLORS.background} />
        <Rect x={0} y={0} width={W} height={H}>
          <RadialGradient
            c={vec(W * 0.5, H * 0.28)}
            r={H * 0.6}
            colors={['#1a0840', COLORS.background]}
          />
        </Rect>
      </Canvas>

      <Animated.View style={[styles.content, { opacity: fadeIn }]}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLine} />
          <Text style={styles.headerTitle}>TOP SCORES</Text>
          <View style={styles.headerLine} />
        </View>

        {playerBest > 0 && (
          <Text style={styles.personalBest}>
            Your best: <Text style={{ color: '#fff', fontWeight: '800' }}>{playerBest}</Text>
          </Text>
        )}

        {/* Column labels */}
        {!isEmpty && (
          <View style={styles.colLabels}>
            <Text style={[styles.colLabel, { width: 44 }]}>#</Text>
            <Text style={[styles.colLabel, { flex: 1 }]}>SCORE</Text>
            <Text style={[styles.colLabel, { minWidth: 90 }]}>DATE</Text>
          </View>
        )}

        {/* Entries */}
        {isEmpty ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🎮</Text>
            <Text style={styles.emptyTitle}>No runs yet</Text>
            <Text style={styles.emptySubtitle}>Play your first game to see scores here</Text>
          </View>
        ) : (
          <FlatList
            data={entries}
            keyExtractor={(e) => `${e.rank}-${e.score}`}
            scrollEnabled={entries.length > 7}
            style={styles.list}
            renderItem={({ item, index }) => (
              <EntryRow entry={item} delay={index * 55} />
            )}
          />
        )}

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity style={styles.playBtn} onPress={onPlay} activeOpacity={0.85}>
            <Text style={styles.playText}>PLAY</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.8}>
            <Text style={styles.backText}>BACK</Text>
          </TouchableOpacity>
        </View>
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
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    width: '100%',
    marginBottom: 6,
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
  personalBest: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.38)',
    letterSpacing: 2,
    marginBottom: 18,
  },
  colLabels: {
    flexDirection: 'row',
    width: '100%',
    paddingHorizontal: 12,
    marginBottom: 6,
  },
  colLabel: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.3)',
    letterSpacing: 3,
    fontWeight: '700',
  },
  list: {
    width: '100%',
    maxHeight: H * 0.55,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(20,6,50,0.55)',
    borderWidth: 1,
    borderColor: 'rgba(100,0,255,0.2)',
    gap: 12,
  },
  topRow: {
    borderColor: 'rgba(255,200,0,0.25)',
    backgroundColor: 'rgba(30,15,60,0.7)',
  },
  rankBox: {
    width: 32,
    alignItems: 'center',
  },
  rankEmoji: {
    fontSize: 18,
  },
  rankNum: {
    fontSize: 15,
    fontWeight: '900',
  },
  skinDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
    elevation: 4,
  },
  entryScore: {
    flex: 1,
    fontSize: 20,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 2,
    fontVariant: ['tabular-nums'],
  },
  entryDate: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.35)',
    letterSpacing: 0.5,
    minWidth: 90,
    textAlign: 'right',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    marginTop: 40,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.5)',
    letterSpacing: 2,
  },
  emptySubtitle: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.25)',
    textAlign: 'center',
    letterSpacing: 1,
  },
  actions: {
    width: '100%',
    gap: 12,
    paddingVertical: 20,
  },
  playBtn: {
    backgroundColor: COLORS.uiPrimary,
    paddingVertical: 16,
    borderRadius: 6,
    alignItems: 'center',
    shadowColor: COLORS.uiPrimary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 14,
    elevation: 10,
  },
  playText: {
    fontSize: 20,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 4,
  },
  backBtn: {
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.25)',
    paddingVertical: 13,
    borderRadius: 6,
    alignItems: 'center',
    backgroundColor: 'rgba(20,6,50,0.4)',
  },
  backText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 4,
  },
});