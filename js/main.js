/**
 * Alien Invasion - Main Entry Point
 */
import * as THREE from 'three';
import { CONFIG, GAME_CONSTANTS, keys } from './config.js';
import { initScene } from './scene.js';
import { initAudio } from './audio.js';
import { UI } from './ui.js';
import * as Entities from './entities/index.js';
import * as Systems from './systems/index.js';

// Global State
const state = {
    isGameOver: false,
    isVictory: false,
    isBossWave: false,
    isEndlessMode: false,
    currentWave: 1,
    waveKills: 0,
    ufoKills: 0,
    enemiesRequiredForNextWave: 5,
    difficultyFactor: 1.0,
    armorHealth: 100,
    speed: 0,
    turnVelocity: 0,
    activeWeapon: 1,
    isInsideTank: true,
    isFPSMode: false,
    isPointerLocked: false,
    isMouseDown: false,
    mgHeat: 0,
    shakeIntensity: 0,
    lockQuality: 1.0,
    playerPos: new THREE.Vector3(0, 0, 0),
    playerYaw: 0,
    // Add other state variables as needed
};

// Application context
let scene, camera, renderer, composer;
const pools = {
    bulletPool: [],
    shellPool: [],
    sparkPool: [],
    miniOrbPool: [],
    radarBlipPool: []
};

const entities = {
    bullets: [],
    miniOrbs: [],
    skyShips: [],
    skyTracers: [],
    mothershipParts: [],
    wrecks: [],
    // ...
};

async function init() {
    // 1. Scene Setup
    const sceneContext = initScene();
    scene = sceneContext.scene;
    camera = sceneContext.camera;
    renderer = sceneContext.renderer;
    composer = sceneContext.composer;

    // 2. Audio Setup
    const audio = initAudio();

    // 3. Entity Initialization
    Entities.initPools(scene, pools, GAME_CONSTANTS);

    // Create Gepard
    state.gepardData = Entities.createGepard(scene, sceneContext.envCubeMap);
    state.gepardGroup = state.gepardData.group;

    // Create UFOs/Sky
    const skyBattle = Entities.initSkyBattle(scene, GAME_CONSTANTS.SHIP_COUNT_PER_SIDE, entities.skyShips, entities.skyTracers);
    if (skyBattle) {
        entities.ufoInstancedMesh = skyBattle.ufoInstancedMesh;
        entities.planeInstancedMesh = skyBattle.planeInstancedMesh;
    }
    entities.ufoData = Entities.createUfoPrototype(scene, sceneContext.envCubeMap);
    entities.enemyOrb = Entities.createEnemyOrb(scene, sceneContext.envCubeMap);

    // 4. Start Game Loop
    animate();
}

function animate() {
    requestAnimationFrame(animate);

    const THREE_LOCAL = THREE; // Use the imported THREE

    // Run Systems
    Systems.updateWaveSystem(state, entities, audio, UI, scene);

    if (entities.ufoInstancedMesh && entities.planeInstancedMesh) {
        Entities.updateSkyBattle(entities, state, camera, audio);
    }

    Entities.updateWrecks(entities.wrecks);

    // Update Entities (Movement, Animation)
    if (state.gepardData) {
        Entities.updateGepard(state.gepardData, state, CONFIG, keys, THREE_LOCAL);
    }

    if (entities.ufoData) {
        Entities.updateUfo(entities.ufoData, state, THREE_LOCAL);
    }

    Systems.checkCollisions(state, entities, audio, Entities);

    // Render
    if (composer) {
        composer.render();
    } else {
        renderer.render(scene, camera);
    }
}

// Event Listeners for Input
window.addEventListener('keydown', (e) => {
    if (keys.hasOwnProperty(e.key.toLowerCase())) keys[e.key.toLowerCase()] = true;
});
window.addEventListener('keyup', (e) => {
    if (keys.hasOwnProperty(e.key.toLowerCase())) keys[e.key.toLowerCase()] = false;
});

// Initialize on Load
window.onload = init;
