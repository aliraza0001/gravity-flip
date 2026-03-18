import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Share,
  Dimensions,
} from 'react-native';
import { Canvas, Fill, Rect, RadialGradient, vec } from '@shopify/react-native-skia';
import { COLORS } from '../game/config';

const { width: W, height: H } = Dimensions.get('window');

interface GameOverScreenProps {
  score: number;
  bestScore: number;
  coinsEarned: number;
  isNewBest: boolean;
  onRetry: () => void;
  onMenu: () => void;
  onSkins: () => void;
  onLeaderboard: () => void;
}

export const GameOverScreen: React.FC<GameOverScreenProps> = ({
  score, bestScore, coinsEarned, isNewBest,
  onRetry, onMenu, onSkins, onLeaderboard,
}) => {
  const fadeIn    = useRef(new Animated.Value(0)).current;
  const slideUp   = useRef(new Animated.Value(70)).current;
  const scorePop  = useRef(new Animated.Value(0.4)).current;
  const coinScale = useRef(new Animated.Value(0)).current;
  const glowAnim  = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeIn,   { toValue: 1, duration: 450,  useNativeDriver: true }),
      Animated.spring(slideUp,  { toValue: 0, useNativeDriver: true, tension: 55, friction: 9 }),
      Animated.spring(scorePop, { toValue: 1, useNativeDriver: true, tension: 70, friction: 7, delay: 150 }),
    ]).start(() => {
      // Coin pop after score appears
      Animated.spring(coinScale, { toValue: 1, useNativeDriver: true, tension: 120, friction: 7 }).start();
    });

    if (isNewBest) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnim, { toValue: 1, duration: 550, useNativeDriver: true }),
          Animated.timing(glowAnim, { toValue: 0, duration: 550, useNativeDriver: true }),
        ])
      ).start();
    }
  }, []);

  const handleShare = async () => {
    try {
      await Share.share({
        message: `I scored ${score} in Gravity Flip! 🚀 Beat me if you can!`,
      });
    } catch {}
  };

  const newBestOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.6, 1],
  });

  return (
    <View style={styles.root}>
      <Canvas style={StyleSheet.absoluteFill}>
        <Fill color={COLORS.background} />
        <Rect x={0} y={0} width={W} height={H}>
          <RadialGradient
            c={vec(W * 0.5, H * 0.38)}
            r={H * 0.58}
            colors={['#200830', COLORS.background]}
          />
        </Rect>
      </Canvas>

      <Animated.View
        style={[styles.card, { opacity: fadeIn, transform: [{ translateY: slideUp }] }]}
      >
        {/* Title */}
        <View>
          <Text style={styles.titleShadow}>GAME OVER</Text>
          <Text style={styles.title}>GAME OVER</Text>
        </View>

        {/* Score */}
        <Animated.View style={[styles.scoreBlock, { transform: [{ scale: scorePop }] }]}>
          <Text style={styles.scoreLabel}>SCORE</Text>
          <Text style={styles.scoreValue}>{score}</Text>
        </Animated.View>

        {/* Best */}
        {isNewBest ? (
          <Animated.View style={[styles.newBestBadge, { opacity: newBestOpacity }]}>
            <Text style={styles.newBestText}>🏆 NEW BEST!</Text>
          </Animated.View>
        ) : (
          <Text style={styles.bestLabel}>
            Best: <Text style={styles.bestValue}>{bestScore}</Text>
          </Text>
        )}

        {/* Coins earned this run */}
        {coinsEarned > 0 && (
          <Animated.View style={[styles.coinsRow, { transform: [{ scale: coinScale }] }]}>
            <Text style={styles.coinIcon}>●</Text>
            <Text style={styles.coinEarned}>+{coinsEarned} coins collected</Text>
          </Animated.View>
        )}

        {/* Divider */}
        <View style={styles.divider} />

        {/* Actions */}
        <TouchableOpacity style={styles.retryBtn} onPress={onRetry} activeOpacity={0.85}>
          <Text style={styles.retryText}>RETRY</Text>
        </TouchableOpacity>

        <View style={styles.secondRow}>
          <TouchableOpacity style={[styles.outlineBtn, { flex: 1 }]} onPress={handleShare} activeOpacity={0.8}>
            <Text style={styles.outlineBtnText}>SHARE</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.outlineBtn, { flex: 1 }]} onPress={onLeaderboard} activeOpacity={0.8}>
            <Text style={styles.outlineBtnText}>SCORES</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.outlineBtn} onPress={onSkins} activeOpacity={0.8}>
          <Text style={styles.outlineBtnText}>SKINS</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.ghostBtn} onPress={onMenu} activeOpacity={0.8}>
          <Text style={styles.ghostText}>MAIN MENU</Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    alignItems: 'center',
    gap: 12,
    paddingVertical: 36,
    paddingHorizontal: 26,
    backgroundColor: 'rgba(12,4,32,0.94)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(100,0,255,0.35)',
  },
  titleShadow: {
    position: 'absolute',
    fontSize: 36,
    fontWeight: '900',
    letterSpacing: 4,
    color: COLORS.spikeNeon,
    opacity: 0.18,
    textShadowColor: COLORS.spikeNeon,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 28,
    alignSelf: 'center',
    transform: [{ translateY: 4 }],
  },
  title: {
    fontSize: 36,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 4,
    textShadowColor: COLORS.spikeNeon,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
  scoreBlock: {
    alignItems: 'center',
    marginTop: 6,
  },
  scoreLabel: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.4)',
    letterSpacing: 4,
    marginBottom: 2,
  },
  scoreValue: {
    fontSize: 64,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 2,
    textShadowColor: COLORS.ballNeon,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 18,
    lineHeight: 68,
  },
  bestLabel: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.5)',
    fontWeight: '600',
    letterSpacing: 1,
  },
  bestValue: {
    color: '#ffffff',
    fontWeight: '900',
  },
  newBestBadge: {
    paddingHorizontal: 18,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: 'rgba(255,200,0,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,200,0,0.3)',
  },
  newBestText: {
    fontSize: 17,
    fontWeight: '900',
    color: '#ffd700',
    letterSpacing: 2,
    textShadowColor: '#ffd700',
    textShadowRadius: 10,
    textShadowOffset: { width: 0, height: 0 },
  },
  coinsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(255,215,0,0.08)',
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,215,0,0.2)',
  },
  coinIcon: {
    fontSize: 14,
    color: '#ffd700',
    textShadowColor: '#ffd700',
    textShadowRadius: 5,
    textShadowOffset: { width: 0, height: 0 },
  },
  coinEarned: {
    fontSize: 13,
    color: '#ffd700',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  divider: {
    width: '100%',
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    marginVertical: 2,
  },
  retryBtn: {
    width: '100%',
    backgroundColor: COLORS.uiPrimary,
    paddingVertical: 15,
    borderRadius: 7,
    alignItems: 'center',
    shadowColor: COLORS.uiPrimary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.75,
    shadowRadius: 14,
    elevation: 10,
  },
  retryText: {
    fontSize: 20,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 4,
  },
  secondRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 10,
  },
  outlineBtn: {
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.28)',
    paddingVertical: 12,
    borderRadius: 7,
    alignItems: 'center',
    backgroundColor: 'rgba(20,6,50,0.4)',
  },
  outlineBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 3,
  },
  ghostBtn: {
    paddingVertical: 8,
  },
  ghostText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.38)',
    letterSpacing: 3,
  },
});