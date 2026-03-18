// /**
//  * Gravity Flip — Root App
//  * Screen router + save orchestration + audio/haptics init
//  */
// import React, { useState, useEffect, useCallback, useRef } from 'react';
// import { StyleSheet, Animated, Alert } from 'react-native';
// import { GestureHandlerRootView } from 'react-native-gesture-handler';

// import { MenuScreen } from './src/screens/MenuScreen';
// import { GameScreen } from './src/screens/GameScreen';
// import { GameOverScreen } from './src/screens/GameOverScreen';
// import { SkinsScreen } from './src/screens/SkinsScreen';
// import { LeaderboardScreen } from './src/screens/LeaderboardScreen';
// import { SettingsScreen } from './src/screens/SettingsScreen';

// import {
//     loadSaveData, writeSaveData,
//     getUnlockedSkins, addLeaderboardEntry,
//     DEFAULT_SAVE,
// } from './src/game/storage';
// import { COLORS, SKINS } from './src/game/config';
// import { resetSession } from './src/game/engine';
// import { AudioManager } from './src/game/AudioManager';
// import { HapticsManager } from './src/game/HapticsManager';
// import type { GameScreen as ScreenType, SaveData, Settings } from './src/game/types';

// interface RunResult { score: number; coins: number; }

// export default function App() {
//     const [screen, setScreen] = useState<ScreenType>('menu');
//     const [saveData, setSaveData] = useState<SaveData>(DEFAULT_SAVE);
//     const [lastResult, setLastResult] = useState<RunResult>({ score: 0, coins: 0 });
//     const [isNewBest, setIsNewBest] = useState(false);
//     const [loading, setLoading] = useState(true);
//     const [gameKey, setGameKey] = useState(0);
//     const opacity = useRef(new Animated.Value(1)).current;

//     useEffect(() => {
//         (async () => {
//             const data = await loadSaveData();
//             setSaveData(data);
//             AudioManager.setSfxEnabled(data.settings.sfxEnabled);
//             AudioManager.setMusicEnabled(data.settings.musicEnabled);
//             HapticsManager.setEnabled(data.settings.hapticsEnabled);
//             await AudioManager.init();
//             setLoading(false);
//         })();
//     }, []);

//     const goTo = useCallback((to: ScreenType, action?: () => void) => {
//         Animated.timing(opacity, { toValue: 0, duration: 160, useNativeDriver: true }).start(() => {
//             action?.();
//             setScreen(to);
//             Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }).start();
//         });
//     }, [opacity]);

//     const persist = useCallback(async (next: SaveData) => {
//         setSaveData(next);
//         await writeSaveData(next);
//     }, []);

//     const handlePlay = useCallback(() => {
//         resetSession(0);
//         goTo('playing', () => setGameKey((k) => k + 1));
//     }, [goTo]);

//     const handleGameOver = useCallback(async (score: number, best: number, coins: number) => {
//         const newBest = score > saveData.bestScore;
//         const unlocked = getUnlockedSkins(best, saveData.unlockedSkins);
//         const leaderboard = addLeaderboardEntry(saveData.leaderboard, score, saveData.selectedSkin);
//         const next: SaveData = {
//             ...saveData,
//             bestScore: best,
//             totalCoins: saveData.totalCoins + coins,
//             unlockedSkins: unlocked,
//             leaderboard,
//         };
//         await persist(next);
//         setLastResult({ score, coins });
//         setIsNewBest(newBest);
//         goTo('gameover');
//     }, [saveData, persist, goTo]);

//     const handleRetry = useCallback(() => {
//         resetSession(0);
//         goTo('playing', () => setGameKey((k) => k + 1));
//     }, [goTo]);

//     const handleSkinSelect = useCallback(async (id: string) => {
//         await persist({ ...saveData, selectedSkin: id });
//         HapticsManager.selection();
//     }, [saveData, persist]);

//     const handleSettingToggle = useCallback(async (key: keyof Settings, val: boolean) => {
//         const settings = { ...saveData.settings, [key]: val };
//         await persist({ ...saveData, settings });
//         if (key === 'sfxEnabled') AudioManager.setSfxEnabled(val);
//         if (key === 'musicEnabled') AudioManager.setMusicEnabled(val);
//         if (key === 'hapticsEnabled') HapticsManager.setEnabled(val);
//         HapticsManager.selection();
//     }, [saveData, persist]);

//     const handleResetData = useCallback(() => {
//         Alert.alert('Reset All Data', 'Erase scores, coins and unlocks?', [
//             { text: 'Cancel', style: 'cancel' },
//             {
//                 text: 'Reset', style: 'destructive',
//                 onPress: async () => { await persist({ ...DEFAULT_SAVE }); goTo('menu'); },
//             },
//         ]);
//     }, [persist, goTo]);

//     const currentSkin = SKINS.find((s) => s.id === saveData.selectedSkin) ?? SKINS[0];

//     if (loading) return <GestureHandlerRootView style={styles.root} />;

//     return (
//         <GestureHandlerRootView style={styles.root}>
//             <Animated.View style={[styles.root, { opacity }]}>
//                 {screen === 'menu' && (
//                     <MenuScreen
//                         onPlay={handlePlay}
//                         onSkins={() => goTo('skins')}
//                         onLeaderboard={() => goTo('leaderboard')}
//                         onSettings={() => goTo('settings')}
//                         bestScore={saveData.bestScore}
//                         selectedSkin={currentSkin}
//                     />
//                 )}
//                 {screen === 'playing' && (
//                     <GameScreen
//                         key={gameKey}
//                         skin={currentSkin}
//                         bestScore={saveData.bestScore}
//                         sfxEnabled={saveData.settings.sfxEnabled}
//                         hapticsEnabled={saveData.settings.hapticsEnabled}
//                         onGameOver={handleGameOver}
//                     />
//                 )}
//                 {screen === 'gameover' && (
//                     <GameOverScreen
//                         score={lastResult.score}
//                         bestScore={saveData.bestScore}
//                         coinsEarned={lastResult.coins}
//                         isNewBest={isNewBest}
//                         onRetry={handleRetry}
//                         onMenu={() => goTo('menu')}
//                         onSkins={() => goTo('skins')}
//                         onLeaderboard={() => goTo('leaderboard')}
//                     />
//                 )}
//                 {screen === 'skins' && (
//                     <SkinsScreen
//                         selectedSkin={saveData.selectedSkin}
//                         unlockedSkins={saveData.unlockedSkins}
//                         bestScore={saveData.bestScore}
//                         totalCoins={saveData.totalCoins}
//                         onSelect={handleSkinSelect}
//                         onBack={() => goTo('menu')}
//                     />
//                 )}
//                 {screen === 'leaderboard' && (
//                     <LeaderboardScreen
//                         entries={saveData.leaderboard}
//                         playerBest={saveData.bestScore}
//                         onBack={() => goTo('menu')}
//                         onPlay={handlePlay}
//                     />
//                 )}
//                 {screen === 'settings' && (
//                     <SettingsScreen
//                         settings={saveData.settings}
//                         onToggle={handleSettingToggle}
//                         onBack={() => goTo('menu')}
//                         onResetData={handleResetData}
//                     />
//                 )}
//             </Animated.View>
//         </GestureHandlerRootView>
//     );
// }

// const styles = StyleSheet.create({
//     root: { flex: 1, backgroundColor: COLORS.background },
// });

/**
 * App.tsx — Root navigator
 * Switches between: Gravity Flip game, Neon Strike mini game, and main hub
 */
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

// Gravity Flip screens (existing)
import { MenuScreen } from './src/screens/MenuScreen';
import { GameScreen } from './src/screens/GameScreen';
import { GameOverScreen } from './src/screens/GameOverScreen';
import { SkinsScreen } from './src/screens/SkinsScreen';
import { LeaderboardScreen } from './src/screens/LeaderboardScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';

// Neon Strike (new mini game using rn-game-engine)
import { NeonStrikeScreen } from './src/screens/NeonStrikeScreen';

// Gravity Flip game logic (unchanged)
import { useState as useGFState, useEffect, useCallback, useRef } from 'react';
import { Animated, Alert } from 'react-native';
import { loadSaveData, writeSaveData, getUnlockedSkins, addLeaderboardEntry, DEFAULT_SAVE } from './src/game/storage';
import { COLORS, SKINS } from './src/game/config';
import { resetSession } from './src/game/engine';
import { AudioManager } from './src/game/AudioManager';
import { HapticsManager } from './src/game/HapticsManager';
import type { GameScreen as GFScreen, SaveData, Settings } from './src/game/types';

type RootScreen = 'hub' | 'gravity-flip' | 'neon-strike';

// ─────────────────────────────────────────────────────────────────────────────
// Hub — game selection screen
// ─────────────────────────────────────────────────────────────────────────────

const HubScreen: React.FC<{
    onGravityFlip: () => void;
    onNeonStrike: () => void;
}> = ({ onGravityFlip, onNeonStrike }) => (
    <View style={hub.root}>
        <StatusBar hidden />
        <Text style={hub.title}>GAMES</Text>
        <Text style={hub.sub}>Pick a game to play</Text>

        <TouchableOpacity style={hub.card} onPress={onGravityFlip} activeOpacity={0.85}>
            <Text style={hub.cardTitle}>GRAVITY FLIP</Text>
            <Text style={hub.cardDesc}>Tap to flip gravity — avoid spikes</Text>
            <Text style={hub.cardTag}>ENDLESS · ARCADE</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[hub.card, hub.nsCard]} onPress={onNeonStrike} activeOpacity={0.85}>
            <Text style={hub.cardTitle}>NEON STRIKE</Text>
            <Text style={hub.cardDesc}>Arena shooter — move + auto-aim enemies</Text>
            <Text style={hub.cardTag}>WAVES · ACTION</Text>
        </TouchableOpacity>
    </View>
);

const hub = StyleSheet.create({
    root: { flex: 1, backgroundColor: '#080612', justifyContent: 'center', alignItems: 'center', gap: 20, padding: 32 },
    title: { fontSize: 36, fontWeight: '900', color: '#fff', letterSpacing: 5 },
    sub: { fontSize: 12, color: 'rgba(255,255,255,0.35)', letterSpacing: 3, marginBottom: 10 },
    card: { width: '100%', backgroundColor: 'rgba(20,6,50,0.9)', borderRadius: 12, borderWidth: 1.5, borderColor: 'rgba(0,230,255,0.35)', padding: 24, gap: 6 },
    nsCard: { borderColor: 'rgba(255,45,126,0.45)' },
    cardTitle: { fontSize: 22, fontWeight: '900', color: '#fff', letterSpacing: 3 },
    cardDesc: { fontSize: 13, color: 'rgba(255,255,255,0.55)' },
    cardTag: { fontSize: 10, color: 'rgba(255,255,255,0.28)', letterSpacing: 3, marginTop: 4 },
});

// ─────────────────────────────────────────────────────────────────────────────
// Gravity Flip wrapper (unchanged logic from before)
// ─────────────────────────────────────────────────────────────────────────────

const GravityFlipFlow: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const [screen, setScreen] = useGFState<GFScreen>('menu');
    const [saveData, setSaveData] = useGFState<SaveData>(DEFAULT_SAVE);
    const [lastScore, setLastScore] = useGFState(0);
    const [lastCoins, setLastCoins] = useGFState(0);
    const [isNewBest, setIsNewBest] = useGFState(false);
    const [loading, setLoading] = useGFState(true);
    const [gameKey, setGameKey] = useGFState(0);
    const opacity = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        (async () => {
            const data = await loadSaveData();
            setSaveData(data);
            AudioManager.setSfxEnabled(data.settings.sfxEnabled);
            AudioManager.setMusicEnabled(data.settings.musicEnabled);
            HapticsManager.setEnabled(data.settings.hapticsEnabled);
            await AudioManager.init();
            setLoading(false);
        })();
    }, []);

    const goTo = useCallback((to: GFScreen, action?: () => void) => {
        Animated.timing(opacity, { toValue: 0, duration: 150, useNativeDriver: true }).start(() => {
            action?.(); setScreen(to);
            Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }).start();
        });
    }, [opacity]);

    const persist = useCallback(async (next: SaveData) => {
        setSaveData(next); await writeSaveData(next);
    }, []);

    const handlePlay = useCallback(() => {
        resetSession(0); goTo('playing', () => setGameKey((k) => k + 1));
    }, [goTo]);

    const handleGameOver = useCallback(async (score: number, best: number, coins: number) => {
        const newBest = score > saveData.bestScore;
        const unlocked = getUnlockedSkins(best, saveData.unlockedSkins);
        const leaderboard = addLeaderboardEntry(saveData.leaderboard, score, saveData.selectedSkin);
        await persist({ ...saveData, bestScore: best, totalCoins: saveData.totalCoins + coins, unlockedSkins: unlocked, leaderboard });
        setLastScore(score); setLastCoins(coins); setIsNewBest(newBest);
        goTo('gameover');
    }, [saveData, persist, goTo]);

    const currentSkin = SKINS.find((s) => s.id === saveData.selectedSkin) ?? SKINS[0];
    if (loading) return <View style={{ flex: 1, backgroundColor: COLORS.background }} />;

    return (
        <Animated.View style={{ flex: 1, backgroundColor: COLORS.background, opacity }}>
            {screen === 'menu' && (
                <MenuScreen onPlay={handlePlay} onSkins={() => goTo('skins')}
                    onLeaderboard={() => goTo('leaderboard')} onSettings={() => goTo('settings')}
                    bestScore={saveData.bestScore} selectedSkin={currentSkin} />
            )}
            {screen === 'playing' && (
                <GameScreen key={gameKey} skin={currentSkin} bestScore={saveData.bestScore}
                    sfxEnabled={saveData.settings.sfxEnabled} hapticsEnabled={saveData.settings.hapticsEnabled}
                    onGameOver={handleGameOver} />
            )}
            {screen === 'gameover' && (
                <GameOverScreen score={lastScore} bestScore={saveData.bestScore}
                    coinsEarned={lastCoins} isNewBest={isNewBest}
                    onRetry={() => { resetSession(0); goTo('playing', () => setGameKey((k) => k + 1)); }}
                    onMenu={() => goTo('menu')} onSkins={() => goTo('skins')}
                    onLeaderboard={() => goTo('leaderboard')} />
            )}
            {screen === 'skins' && (
                <SkinsScreen selectedSkin={saveData.selectedSkin} unlockedSkins={saveData.unlockedSkins}
                    bestScore={saveData.bestScore} totalCoins={saveData.totalCoins}
                    onSelect={async (id) => { await persist({ ...saveData, selectedSkin: id }); HapticsManager.selection(); }}
                    onBack={() => goTo('menu')} />
            )}
            {screen === 'leaderboard' && (
                <LeaderboardScreen entries={saveData.leaderboard} playerBest={saveData.bestScore}
                    onBack={() => goTo('menu')} onPlay={handlePlay} />
            )}
            {screen === 'settings' && (
                <SettingsScreen settings={saveData.settings}
                    onToggle={async (key, val) => {
                        const settings = { ...saveData.settings, [key]: val };
                        await persist({ ...saveData, settings });
                        if (key === 'sfxEnabled') AudioManager.setSfxEnabled(val);
                        if (key === 'musicEnabled') AudioManager.setMusicEnabled(val);
                        if (key === 'hapticsEnabled') HapticsManager.setEnabled(val);
                    }}
                    onBack={() => goTo('menu')}
                    onResetData={() => Alert.alert('Reset All Data', 'Erase scores, coins and unlocks?', [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Reset', style: 'destructive', onPress: async () => { await persist({ ...DEFAULT_SAVE }); goTo('menu'); } },
                    ])} />
            )}
            {/* Back to hub button on menu */}
            {screen === 'menu' && (
                <TouchableOpacity
                    style={{ position: 'absolute', top: 16, left: 16, padding: 8 }}
                    onPress={onBack}
                >
                    <Text style={{ color: 'rgba(255,255,255,0.3)', fontSize: 11, letterSpacing: 2 }}>← HUB</Text>
                </TouchableOpacity>
            )}
        </Animated.View>
    );
};

// ─────────────────────────────────────────────────────────────────────────────
// Root App
// ─────────────────────────────────────────────────────────────────────────────

export default function App() {
    const [root, setRoot] = useState<RootScreen>('hub');

    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
            {root === 'hub' && (
                <HubScreen
                    onGravityFlip={() => setRoot('gravity-flip')}
                    onNeonStrike={() => setRoot('neon-strike')}
                />
            )}
            {root === 'gravity-flip' && (
                <GravityFlipFlow onBack={() => setRoot('hub')} />
            )}
            {root === 'neon-strike' && (
                <NeonStrikeScreen onExit={() => setRoot('hub')} />
            )}
        </GestureHandlerRootView>
    );
}
