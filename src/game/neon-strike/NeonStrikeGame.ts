/**
 * NeonStrikeGame
 *
 * Orchestrates the whole game using the engine:
 *  - World (ECS) for all entities
 *  - GameLoop for fixed-timestep RAF
 *  - EventBus for game events
 *  - TimerSystem for wave spawning
 *  - ParticleManager for death explosions
 *
 * Exposes a simple snapshot for React to render.
 */
import { World, GameLoop, EventBus, TimerSystem, ParticleManager, ParticleEmitter } from 'rn-game-engine';
import { TransformComponent } from 'rn-game-engine';

import { WAVES, ARENA, NS_COLORS } from './config';
import type { PlayerComp, NSGameSnapshot } from './types';
import { spawnPlayer, spawnEnemy } from './entities/factories';
import { PlayerSystem } from './systems/PlayerSystem';
import { EnemySystem } from './systems/EnemySystem';
import { BulletSystem } from './systems/BulletSystem';
import { RenderSystem } from './systems/RenderSystem';

export class NeonStrikeGame {
    // Engine subsystems
    readonly world = new World();
    readonly loop = new GameLoop({ fixedStep: 1 / 60, maxDelta: 0.05 });
    readonly events = new EventBus();
    readonly timers = new TimerSystem();
    readonly particles = new ParticleManager();

    // Game systems
    readonly playerSys = new PlayerSystem();
    readonly enemySys = new EnemySystem();
    readonly bulletSys = new BulletSystem();
    readonly renderSys = new RenderSystem();

    // Game state
    private _score = 0;
    private _wave = 0;
    private _status: NSGameSnapshot['status'] = 'countdown';
    private _countdown = 3;
    private _waveClearTimer = 0;
    private _countdownTimer = 0;
    private _W = 0;
    private _H = 0;

    // Callback so React can re-render
    onSnapshot?: (snap: NSGameSnapshot) => void;

    constructor(W: number, H: number) {
        this._W = W;
        this._H = H;

        // Pass screen size to systems that need it
        this.playerSys.setScreenSize(W, H);
        this.enemySys.setScreenSize(W, H);
        this.bulletSys.setScreenSize(W, H);
        this.renderSys.setScreenSize(W, H);

        // Wire bullet kill callbacks
        this.bulletSys.onEnemyKilled = (score, x, y) => {
            this._score += score;
            this._spawnDeathBurst(x, y);
            this.events.emit('enemy:killed', { score, x, y });
        };
        this.bulletSys.onPlayerHurt = () => {
            this.events.emit('player:hurt');
        };

        // Add systems to world
        this.world.addSystem(this.playerSys);
        this.world.addSystem(this.enemySys);
        this.world.addSystem(this.bulletSys);
        this.world.addSystem(this.renderSys);

        // Spawn player in arena centre
        spawnPlayer(this.world, W / 2, H / 2);

        // Start countdown
        this._status = 'countdown';
        this._countdown = 3;

        // Game loop
        this.loop.onUpdate = (delta) => this._tick(delta);
    }

    // ── Input passthrough ─────────────────────────────────────────────────────

    setJoystick(x: number, y: number): void {
        this.playerSys.setInput(x, y);
    }

    setFirePressed(v: boolean): void {
        this.playerSys.setFirePressed(v);
    }

    start(): void {
        this.loop.start();
    }

    stop(): void {
        this.loop.stop();
    }

    // ── Main tick ─────────────────────────────────────────────────────────────

    private _tick(delta: number): void {
        const dt = Math.min(delta, 0.05);
        this.timers.update(dt);

        switch (this._status) {
            case 'countdown': {
                this._countdownTimer += dt;
                if (this._countdownTimer >= 1) {
                    this._countdownTimer = 0;
                    this._countdown--;
                    if (this._countdown <= 0) {
                        this._status = 'playing';
                        this._startWave(1);
                    }
                }
                break;
            }

            case 'playing': {
                // Update all ECS systems
                this.world.update(dt);
                this.particles.update(dt, { add: () => { } } as any);

                // Check player death
                const players = this.world.getEntitiesByTag('player');
                if (players.length) {
                    const player = this.world.getComponent<PlayerComp>(players[0], 'Player');
                    if (player && player.hp <= 0) {
                        player.state = 'dead';
                        player.hp = 0;
                        this._status = 'dead';
                    }
                }

                // Check wave clear
                const enemiesLeft = this.world.getEntitiesByTag('enemy').length;
                if (enemiesLeft === 0 && this._status === 'playing') {
                    if (this._wave >= WAVES.length) {
                        this._status = 'victory';
                    } else {
                        this._status = 'wave_clear';
                        this._waveClearTimer = 2.5;
                    }
                }
                break;
            }

            case 'wave_clear': {
                this._waveClearTimer -= dt;
                // Keep rendering
                this.world.update(dt);
                if (this._waveClearTimer <= 0) {
                    this._status = 'playing';
                    this._startWave(this._wave + 1);
                }
                break;
            }

            case 'dead':
            case 'victory':
                // Final render frame
                this.renderSys.update(this.world, dt);
                break;
        }

        // Emit snapshot every frame for React
        this.onSnapshot?.(this._buildSnapshot());
    }

    // ── Wave management ──────────────────────────────────────────────────────

    private _startWave(waveNumber: number): void {
        this._wave = waveNumber;

        const waveIndex = Math.min(waveNumber - 1, WAVES.length - 1);
        const waveDef = WAVES[waveIndex];

        // Scale up for endless waves beyond defined waves
        const scaleFactor = waveNumber > WAVES.length ? (waveNumber - WAVES.length) * 0.4 + 1 : 1;

        let spawnIndex = 0;
        for (const { kind, count } of waveDef) {
            const actualCount = Math.ceil(count * scaleFactor);
            for (let i = 0; i < actualCount; i++) {
                // Delay spawning to spread enemies around arena edges
                const delay = spawnIndex * 0.3;
                const idx = spawnIndex;
                this.timers.delay(delay, () => {
                    const pos = this._edgeSpawnPosition(idx);
                    spawnEnemy(this.world, kind, pos.x, pos.y);
                });
                spawnIndex++;
            }
        }
    }

    private _edgeSpawnPosition(index: number): { x: number; y: number } {
        const W = this._W, H = this._H;
        const pad = ARENA.padding + ARENA.wallThickness + 20;
        const edge = index % 4;

        switch (edge) {
            case 0: return { x: pad + Math.random() * (W - pad * 2), y: pad + 10 };
            case 1: return { x: W - pad - 10, y: pad + Math.random() * (H - pad * 2) };
            case 2: return { x: pad + Math.random() * (W - pad * 2), y: H - pad - 10 };
            default: return { x: pad + 10, y: pad + Math.random() * (H - pad * 2) };
        }
    }

    // ── Death particles ──────────────────────────────────────────────────────

    private _spawnDeathBurst(x: number, y: number): void {
        // Uses engine's ParticleEmitter for visual feedback
        const emitter = new ParticleEmitter(x, y, {
            emissionRate: 0,
            burstCount: 16,
            lifetime: [0.3, 0.7],
            speed: [80, 220],
            gravityX: 0, gravityY: 0,
            drag: 0.4,
            size: [3, 10],
            endScale: 0,
            startColor: '#ff2d7e',
            endColor: '#ffaa00',
            startAlpha: 1, endAlpha: 0,
            layer: 8,
        });
        emitter.burst();
        emitter.active = false;
        this.particles.addEmitter(emitter);
    }

    // ── Snapshot for React ────────────────────────────────────────────────────

    private _buildSnapshot(): NSGameSnapshot {
        const players = this.world.getEntitiesByTag('player');
        let playerHp = 0, playerMaxHp = 100;
        if (players.length) {
            const p = this.world.getComponent<PlayerComp>(players[0], 'Player');
            if (p) { playerHp = Math.max(0, p.hp); playerMaxHp = p.maxHp; }
        }

        return {
            status: this._status,
            score: this._score,
            wave: this._wave,
            totalWaves: WAVES.length,
            playerHp,
            playerMaxHp,
            enemiesLeft: this.world.getEntitiesByTag('enemy').length,
            countdown: this._countdown,
            waveClearTimer: this._waveClearTimer,
            items: this.renderSys.items,
        };
    }

    destroy(): void {
        this.loop.stop();
        this.world.clear();
        this.particles.clear();
        this.timers.clear();
        this.events.clear();
    }
}