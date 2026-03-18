import React, { useEffect, useRef } from 'react';
import { Animated, Text, View, StyleSheet } from 'react-native';
import { COLORS } from '../game/config';

interface CoinCounterProps {
  count: number;
}

export const CoinCounter: React.FC<CoinCounterProps> = ({ count }) => {
  const scale   = useRef(new Animated.Value(1)).current;
  const prevRef = useRef(count);

  useEffect(() => {
    if (count !== prevRef.current) {
      prevRef.current = count;
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.5, duration: 60, useNativeDriver: true }),
        Animated.spring(scale,  { toValue: 1.0, useNativeDriver: true, tension: 200, friction: 8 }),
      ]).start();
    }
  }, [count]);

  return (
    <View style={styles.row}>
      <Animated.Text style={[styles.icon, { transform: [{ scale }] }]}>●</Animated.Text>
      <Text style={styles.count}>{count}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  icon: {
    fontSize: 14,
    color: '#ffd700',
    textShadowColor: '#ffd700',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 6,
  },
  count: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffd700',
    letterSpacing: 1,
  },
});