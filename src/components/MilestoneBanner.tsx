/**
 * MilestoneBanner
 *
 * Floating overlay that shows zone-change and score milestone messages.
 * Animates: fade in → hold → slide up + fade out.
 */

import React, { useEffect, useRef } from 'react';
import { Animated, Text, StyleSheet, View } from 'react-native';
import { COLORS } from '../game/config';
import type { MilestoneEvent } from '../game/types';

interface MilestoneBannerProps {
  event: MilestoneEvent | null;
  zoneName?: string;
  zoneChangedAt?: number;
}

export const MilestoneBanner: React.FC<MilestoneBannerProps> = ({
  event,
  zoneName,
  zoneChangedAt,
}) => {
  const milestoneOpacity = useRef(new Animated.Value(0)).current;
  const milestoneY       = useRef(new Animated.Value(0)).current;
  const zoneOpacity      = useRef(new Animated.Value(0)).current;
  const prevEventRef     = useRef<number | null>(null);
  const prevZoneRef      = useRef<number | null>(null);

  // Milestone trigger
  useEffect(() => {
    if (!event || event.timestamp === prevEventRef.current) return;
    prevEventRef.current = event.timestamp;

    milestoneOpacity.setValue(0);
    milestoneY.setValue(0);

    Animated.sequence([
      Animated.timing(milestoneOpacity, { toValue: 1, duration: 240, useNativeDriver: true }),
      Animated.delay(1400),
      Animated.parallel([
        Animated.timing(milestoneOpacity, { toValue: 0, duration: 500, useNativeDriver: true }),
        Animated.timing(milestoneY, { toValue: -28, duration: 500, useNativeDriver: true }),
      ]),
    ]).start();
  }, [event]);

  // Zone change trigger
  useEffect(() => {
    if (!zoneChangedAt || zoneChangedAt === prevZoneRef.current) return;
    prevZoneRef.current = zoneChangedAt;

    zoneOpacity.setValue(0);

    Animated.sequence([
      Animated.timing(zoneOpacity, { toValue: 1, duration: 250, useNativeDriver: true }),
      Animated.delay(1800),
      Animated.timing(zoneOpacity, { toValue: 0, duration: 600, useNativeDriver: true }),
    ]).start();
  }, [zoneChangedAt]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Zone name banner */}
      {zoneName && (
        <Animated.View style={[styles.zoneBanner, { opacity: zoneOpacity }]}>
          <View style={styles.zoneLine} />
          <Text style={styles.zoneText}>{zoneName.toUpperCase()}</Text>
          <View style={styles.zoneLine} />
        </Animated.View>
      )}

      {/* Milestone event */}
      {event && (
        <Animated.View
          style={[
            styles.milestone,
            {
              opacity: milestoneOpacity,
              transform: [{ translateY: milestoneY }],
            },
          ]}
        >
          <Text style={styles.milestoneText}>{event.label}</Text>
        </Animated.View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  zoneBanner: {
    position: 'absolute',
    top: '42%',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    paddingHorizontal: 24,
  },
  zoneLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  zoneText: {
    fontSize: 14,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.85)',
    letterSpacing: 5,
    textShadowColor: COLORS.ballNeon,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  milestone: {
    position: 'absolute',
    top: '32%',
    alignSelf: 'center',
    backgroundColor: 'rgba(10,5,30,0.75)',
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,45,126,0.4)',
  },
  milestoneText: {
    fontSize: 18,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 2,
    textShadowColor: COLORS.uiPrimary,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
});