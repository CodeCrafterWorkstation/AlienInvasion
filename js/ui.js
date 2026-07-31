/**
 * Alien Invasion - UI Management
 */

export const UI = {
    updateWaveDisplay(wave, isEndless) {
        const waveEl = document.getElementById('wave-display');
        if (waveEl) {
            waveEl.innerText = (isEndless ? "ENDLESS WAVE " : "WAVE ") + wave;
        }
    },

    setObjective(text, duration = null) {
        const objectiveEl = document.getElementById('mission-objective');
        if (objectiveEl) {
            objectiveEl.style.display = 'block';
            objectiveEl.innerText = text;
            if (duration) {
                setTimeout(() => {
                    if (objectiveEl.innerText === text) {
                        objectiveEl.style.display = 'none';
                    }
                }, duration);
            }
        }
    },

    showBossUI(show) {
        const bossUI = document.getElementById('boss-health-container');
        const objectiveEl = document.getElementById('mission-objective');
        if (bossUI) bossUI.style.display = show ? 'flex' : 'none';
        if (objectiveEl) objectiveEl.style.display = show ? 'block' : 'none';
    },

    updateBossHealth(current, max) {
        const healthPercent = (current / max) * 100;
        const bar = document.getElementById('boss-health-bar');
        if (bar) bar.style.width = healthPercent + "%";
    },

    showVictory() {
        const victoryEl = document.getElementById('victory-screen');
        if (victoryEl) victoryEl.style.display = 'flex';
        document.exitPointerLock();
    },

    updateHUD(state, gepardData) {
        // Implement HUD update logic extracted from animate loop
        // (Compass, Tank Orientation, Heat, Speed, Radar, System Status, Crosshair)
    }
};
