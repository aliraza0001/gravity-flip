/**
 * Entity factories — use the engine's World + TransformComponent + VelocityComponent
 */
import { World, TransformComponent, VelocityComponent } from 'rn-game-engine';
import { PLAYER_CFG, ENEMY_CONFIGS, NS_COLORS } from '../config';
import type { EnemyKind } from '../config';
import type { PlayerComp, EnemyComp, BulletComp } from '../types';

// ─────────────────────────────────────────────────────────────────────────────
// Player
// ─────────────────────────────────────────────────────────────────────────────

export function spawnPlayer(world: World, x: number, y: number): number {
    const entity = world.createEntity();

    const playerComp: PlayerComp = {
        type: 'Player',
        hp: PLAYER_CFG.maxHp,
        maxHp: PLAYER_CFG.maxHp,
        speed: PLAYER_CFG.speed,
        invincible: 0,
        fireTimer: 0,
        facingX: 1,
        facingY: 0,
        state: 'idle',
    };

    world
        .addComponent(entity, new TransformComponent(x, y))
        .addComponent(entity, new VelocityComponent(0, 0))
        .addComponent(entity, playerComp as any)
        .addTag(entity, 'player');

    return entity;
}

// ─────────────────────────────────────────────────────────────────────────────
// Enemy
// ─────────────────────────────────────────────────────────────────────────────

export function spawnEnemy(
    world: World,
    kind: EnemyKind,
    x: number, y: number
): number {
    const entity = world.createEntity();
    const cfg = ENEMY_CONFIGS[kind];

    const enemyComp: EnemyComp = {
        type: 'Enemy',
        kind,
        hp: cfg.hp,
        maxHp: cfg.hp,
        speed: cfg.speed,
        damage: cfg.damage,
        score: cfg.score,
        radius: cfg.radius,
        detectionRadius: cfg.detectionR,
        attackRadius: cfg.attackR,
        fireRate: cfg.fireRate,
        fireTimer: Math.random() * cfg.fireRate,
        bulletSpeed: (cfg as any).bulletSpeed,
        bulletLife: (cfg as any).bulletLife,
        state: 'patrol',
        dyingTimer: 0,
        patrolAngle: Math.random() * Math.PI * 2,
        patrolTimer: Math.random() * 2,
    };

    world
        .addComponent(entity, new TransformComponent(x, y))
        .addComponent(entity, new VelocityComponent(0, 0))
        .addComponent(entity, enemyComp as any)
        .addTag(entity, 'enemy');

    return entity;
}

// ─────────────────────────────────────────────────────────────────────────────
// Bullet
// ─────────────────────────────────────────────────────────────────────────────

export function spawnBullet(
    world: World,
    x: number, y: number,
    vx: number, vy: number,
    damage: number,
    life: number,
    fromPlayer: boolean
): number {
    const entity = world.createEntity();

    const bulletComp: BulletComp = {
        type: 'Bullet',
        fromPlayer,
        damage,
        life,
        vx, vy,
    };

    world
        .addComponent(entity, new TransformComponent(x, y))
        .addComponent(entity, bulletComp as any)
        .addTag(entity, fromPlayer ? 'player_bullet' : 'enemy_bullet');

    return entity;
}