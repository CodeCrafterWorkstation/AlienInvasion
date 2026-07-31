/**
 * Alien Invasion - Wave System
 */
import * as THREE from 'three';

export function updateWaveSystem(state, entities, audio, ui, scene) {
    if (state.isGameOver || state.isVictory) return;

    // Difficulty scaling
    state.difficultyFactor = 1.0 + (state.currentWave - 1) * 0.08;

    if (state.isBossWave) {
        if (!entities.mothership) {
            entities.mothership = entities.createMothership();

            // Scale boss stats based on wave
            const bossNum = Math.floor(state.currentWave / 5);
            const hpScale = 1.0 + (bossNum - 1) * 0.4;
            const fireRateScale = 1.0 + (bossNum - 1) * 0.15;

            entities.mothershipParts.forEach(p => {
                if (p.type === 'turret') {
                    p.maxHealth = 100 * hpScale;
                    p.health = p.maxHealth;
                    p.fireInterval = (2000 + Math.random() * 2000) / fireRateScale;
                }
            });

            ui.showBossUI(true);
            ui.setObjective("DESTROY THE VOID STAR");
            audio.playSkyExplosion(new THREE.Vector3(0, 400, -1500), false);
        }

        // Mothership Movement
        const t = Date.now() * 0.0005;
        entities.mothership.position.x = Math.sin(t) * 300;
        entities.mothership.position.z = -1200 + Math.cos(t * 0.5) * 400;
        entities.mothership.position.y = 350 + Math.sin(t * 0.8) * 50;
        entities.mothership.rotation.y += 0.002;

        // Boss Health Update & Firing
        let currentBossHealth = 0;
        let maxBossHealth = 0;
        const now = Date.now();

        entities.mothershipParts.forEach(p => {
            if (p.type === 'turret') {
                maxBossHealth += p.maxHealth;
                if (p.health > 0) {
                    currentBossHealth += p.health;

                    // Turret Firing Logic
                    if (now - p.lastFire > p.fireInterval) {
                        p.lastFire = now;
                        const worldPos = new THREE.Vector3().setFromMatrixPosition(p.mesh.matrixWorld);
                        entities.spawnMiniOrbs(worldPos, new THREE.Vector3(0, -0.5, 0), false, 1);
                        audio.playSkyFire(worldPos, false);
                    }
                }
            } else if (p.type === 'decorative') {
                p.mesh.rotation.z += 0.01 * (entities.mothershipParts.indexOf(p) + 1);
            }
        });

        ui.updateBossHealth(currentBossHealth, maxBossHealth);

        if (currentBossHealth <= 0) {
            // Boss Defeated
            audio.playShipExplosion(entities.mothership.position.clone(), 'boss', new THREE.Vector3(0,-1,0));
            scene.remove(entities.mothership);
            entities.mothership = null;
            state.isBossWave = false;

            // Reward: Full Health on Boss Victory
            state.armorHealth = 100;

            if (state.currentWave === 20 && !state.isEndlessMode) {
                ui.showVictory();
            } else {
                state.currentWave++;
                state.waveKills = 0;
                state.enemiesRequiredForNextWave = 5 + Math.floor(state.currentWave * 3.5);
                ui.showBossUI(false);
                ui.setObjective("BOSS DEFEATED - SYSTEMS RESTORED", 4000);
            }
        }
    } else {
        if (state.waveKills >= state.enemiesRequiredForNextWave) {
            if (state.currentWave % 5 === 0) {
                state.isBossWave = true;
            } else {
                state.currentWave++;
                state.waveKills = 0;
                state.enemiesRequiredForNextWave = 5 + Math.floor(state.currentWave * 3.5);

                // Reward: Partial Health on Wave Clear
                state.armorHealth = Math.min(100, state.armorHealth + 15);

                ui.updateWaveDisplay(state.currentWave, state.isEndlessMode);
                ui.setObjective("WAVE COMPLETE - ARMOR REPAIRED", 2500);
            }
        }
        ui.updateWaveDisplay(state.currentWave, state.isEndlessMode);
    }
}
