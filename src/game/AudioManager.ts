/**
 * AudioManager — expo-av wrapper
 * SFX pooling + background music + mute controls
 */
import { Audio } from 'expo-av';

type SoundPool = Array<{ sound: Audio.Sound; busy: boolean }>;

class GravityFlipAudio {
  private _pools: Map<string, SoundPool> = new Map();
  private _music: Audio.Sound | null = null;
  private _sfxEnabled:   boolean = true;
  private _musicEnabled: boolean = true;
  private _ready:        boolean = false;

  async init(): Promise<void> {
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
      });
      this._ready = true;
    } catch {
      console.warn('[Audio] expo-av unavailable — silent mode');
    }
  }

  async preloadSfx(key: string, uri: string, poolSize = 3): Promise<void> {
    if (!this._ready) return;
    try {
      const pool: SoundPool = [];
      for (let i = 0; i < poolSize; i++) {
        const { sound } = await Audio.Sound.createAsync({ uri }, { volume: 0.7 });
        pool.push({ sound, busy: false });
      }
      this._pools.set(key, pool);
    } catch {}
  }

  async playSfx(key: string, vol = 1): Promise<void> {
    if (!this._sfxEnabled || !this._ready) return;
    const pool = this._pools.get(key);
    if (!pool) return;
    const slot = pool.find((s) => !s.busy) ?? pool[0];
    if (!slot) return;
    try {
      slot.busy = true;
      await slot.sound.setPositionAsync(0);
      await slot.sound.setVolumeAsync(Math.min(1, 0.7 * vol));
      await slot.sound.playAsync();
      slot.sound.setOnPlaybackStatusUpdate((st) => {
        if (st.isLoaded && !st.isPlaying) slot.busy = false;
      });
    } catch {}
  }

  async startMusic(uri: string): Promise<void> {
    if (!this._musicEnabled || !this._ready) return;
    try {
      if (this._music) {
        await this._music.stopAsync();
        await this._music.unloadAsync();
      }
      const { sound } = await Audio.Sound.createAsync(
        { uri }, { isLooping: true, volume: 0.35, shouldPlay: true }
      );
      this._music = sound;
    } catch {}
  }

  async stopMusic(): Promise<void> {
    try { await this._music?.stopAsync(); } catch {}
  }

  setSfxEnabled(v: boolean):   void { this._sfxEnabled   = v; }
  setMusicEnabled(v: boolean): void { this._musicEnabled = v; if (!v) this.stopMusic(); }
  get sfxEnabled():   boolean { return this._sfxEnabled;   }
  get musicEnabled(): boolean { return this._musicEnabled; }

  async destroy(): Promise<void> {
    await this.stopMusic();
    for (const pool of this._pools.values())
      for (const s of pool) try { await s.sound.unloadAsync(); } catch {}
    this._pools.clear();
  }
}

export const AudioManager = new GravityFlipAudio();

export const SFX = {
  FLIP:      'flip',
  COIN:      'coin',
  DEATH:     'death',
  MILESTONE: 'milestone',
  MENU_TAP:  'menu_tap',
} as const;

/**
 * Call once at startup. Paths can be require() or remote URIs.
 * Game runs silently if this is never called.
 *
 * Example:
 *   await initAudio({
 *     FLIP:  require('./assets/sounds/flip.mp3'),
 *     COIN:  require('./assets/sounds/coin.mp3'),
 *     DEATH: require('./assets/sounds/death.mp3'),
 *   });
 */
export async function initAudio(
  assets: Partial<Record<keyof typeof SFX, string>>
): Promise<void> {
  await AudioManager.init();
  const pools: Record<string, number> = { flip: 4, coin: 6, death: 1, milestone: 1, menu_tap: 2 };
  for (const [rawKey, uri] of Object.entries(assets)) {
    if (!uri) continue;
    await AudioManager.preloadSfx(rawKey.toLowerCase(), uri, pools[rawKey.toLowerCase()] ?? 2);
  }
}