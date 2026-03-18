/**
 * MenuScreen — neon arcade main menu
 */

import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Easing,
  StatusBar,
  Dimensions,
} from 'react-native';
import { Canvas, Circle, RadialGradient, vec, BlurMask, Rect, Fill } from '@shopify/react-native-skia';
import { COLORS, SKINS } from '../game/config';
import type { Skin } from '../game/types';

const { width: W, height: H } = Dimensions.get('window');

interface MenuScreenProps {
  onSettings: () => void;
  onPlay: () => void;
  onSkins: () => void;
  onLeaderboard: () => void;
  bestScore: number;
  selectedSkin: Skin;
}

export const MenuScreen: React.FC<MenuScreenProps> = ({
  onPlay, onSkins, onLeaderboard, onSettings, bestScore, selectedSkin,
}) => {
  const titleGlow   = useRef(new Animated.Value(0)).current;
  const ballFloat   = useRef(new Animated.Value(-18)).current;
  const playPulse   = useRef(new Animated.Value(1)).current;
  const fadeIn      = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Fade in
    Animated.timing(fadeIn, { toValue: 1, duration: 600, useNativeDriver: true }).start();

    // Title glow pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(titleGlow, { toValue: 1, duration: 1400, useNativeDriver: true }),
        Animated.timing(titleGlow, { toValue: 0, duration: 1400, useNativeDriver: true }),
      ])
    ).start();

    // Full round-trip so Animated.loop reset (-18 → start) is a no-op — no jerk
    Animated.loop(
      Animated.sequence([
        Animated.timing(ballFloat, { toValue: 18,  duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(ballFloat, { toValue: -18, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();

    // Play button pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(playPulse, { toValue: 1.06, duration: 700, useNativeDriver: true }),
        Animated.timing(playPulse, { toValue: 1.0,  duration: 700, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const titleOpacity = titleGlow.interpolate({
    inputRange: [0, 1],
    outputRange: [0.7, 1],
  });

  const ballY = W * 0.32;

  return (
    <View style={styles.root}>
      <StatusBar hidden />

      {/* Skia background */}
      <Canvas style={StyleSheet.absoluteFill}>
        <Fill color={COLORS.background} />
        {/* Center glow */}
        <Rect x={0} y={0} width={W} height={H}>
          <RadialGradient
            c={vec(W * 0.5, H * 0.38)}
            r={H * 0.5}
            colors={['#1a0840', COLORS.background]}
          />
        </Rect>
        {/* Decorative lines */}
        {[0.1, 0.3, 0.7, 0.9].map((frac, i) => (
          <Rect key={i} x={0} y={H * frac} width={W} height={0.5} color="rgba(100,0,255,0.2)" />
        ))}
      </Canvas>

      {/* Animated floating ball preview */}
      <Animated.View style={[styles.ballContainer, { transform: [{ translateY: ballFloat }] }]}>
        <Canvas style={{ width: 110, height: 110 }}>
          {/* Glow */}
          <Circle cx={55} cy={55} r={50} color="rgba(0,100,200,0.15)">
            <BlurMask blur={20} style="outer" />
          </Circle>
          {/* Ball */}
          <Circle cx={55} cy={55} r={34}>
            <RadialGradient
              c={vec(42, 40)}
              r={40}
              colors={[selectedSkin.innerColor, selectedSkin.color, selectedSkin.glow]}
            />
          </Circle>
          {/* Highlight */}
          <Circle cx={42} cy={40} r={9} color="rgba(255,255,255,0.45)" />
        </Canvas>
      </Animated.View>

      <Animated.View style={[styles.content, { opacity: fadeIn }]}>
        {/* Title */}
        <Animated.View style={{ opacity: titleOpacity }}>
          <Text style={styles.titleShadow}>GRAVITY FLIP</Text>
          <Text style={styles.title}>GRAVITY FLIP</Text>
        </Animated.View>

        {bestScore > 0 && (
          <Text style={styles.bestScore}>BEST: {bestScore}</Text>
        )}

        {/* PLAY button */}
        <Animated.View style={{ transform: [{ scale: playPulse }] }}>
          <TouchableOpacity style={styles.playBtn} onPress={onPlay} activeOpacity={0.85}>
            <Text style={styles.playText}>PLAY</Text>
          </TouchableOpacity>
        </Animated.View>

        {/* Secondary buttons */}
        <View style={styles.secondRow}>
          <TouchableOpacity style={styles.secBtn} onPress={onSkins} activeOpacity={0.8}>
            <Text style={styles.secText}>SKINS</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secBtn} onPress={onLeaderboard} activeOpacity={0.8}>
            <Text style={styles.secText}>SCORE</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={[styles.secBtn, { alignSelf: 'center', paddingHorizontal: 36 }]} onPress={onSettings} activeOpacity={0.8}>
          <Text style={styles.secText}>SETTINGS</Text>
        </TouchableOpacity>

        {/* Tagline */}
        <Text style={styles.tagline}>TAP TO FLIP GRAVITY</Text>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 60,
  },
  ballContainer: {
    position: 'absolute',
    top: H * 0.2,
    alignSelf: 'center',
  },
  content: {
    width: '100%',
    alignItems: 'center',
    gap: 14,
  },
  titleShadow: {
    position: 'absolute',
    fontSize: 42,
    fontWeight: '900',
    letterSpacing: 5,
    color: COLORS.spikeNeon,
    textAlign: 'center',
    opacity: 0.25,
    textShadowColor: COLORS.spikeNeon,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 30,
    transform: [{ scaleY: 1.04 }, { translateY: 4 }],
  },
  title: {
    fontSize: 42,
    fontWeight: '900',
    letterSpacing: 5,
    color: '#ffffff',
    textAlign: 'center',
    textShadowColor: COLORS.ballNeon,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 18,
    marginBottom: 4,
  },
  bestScore: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.5)',
    letterSpacing: 3,
    marginBottom: 6,
  },
  playBtn: {
    backgroundColor: COLORS.uiPrimary,
    paddingHorizontal: 70,
    paddingVertical: 18,
    borderRadius: 6,
    shadowColor: COLORS.uiPrimary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 18,
    elevation: 12,
  },
  playText: {
    fontSize: 26,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 5,
    textShadowColor: '#fff',
    textShadowRadius: 4,
    textShadowOffset: { width: 0, height: 0 },
  },
  secondRow: {
    flexDirection: 'row',
    gap: 14,
  },
  secBtn: {
    borderColor: 'rgba(255,255,255,0.35)',
    borderWidth: 1.5,
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 4,
    backgroundColor: 'rgba(20,6,50,0.6)',
  },
  secText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 3,
  },
  tagline: {
    marginTop: 8,
    fontSize: 11,
    color: 'rgba(255,255,255,0.3)',
    letterSpacing: 4,
  },
});