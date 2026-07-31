/**
 * Alien Invasion - Configuration and Global Constants
 */

export const CONFIG = {
    mouseSensitivity: 0.0025,
    controllerSensitivity: 0.035,
    deadzone: 0.15,
    acceleration: 0.015,       // Etwas langsamer für mehr "Gewicht"
    maxSpeed: 0.54,            // Entspricht ca. 65 km/h (0.54 * 120)
    friction: 0.96,            // Rollt etwas länger aus
    turnSpeed: 0.035,
    turretInertia: 0.045,
    mgInertia: 0.12,
    recoilReturnFlak: 0.88,
    recoilReturnMg: 0.96,
    lockQualityRise: 0.04,
    lockQualityFall: 0.015,
};

export const GAME_CONSTANTS = {
    MAX_WRECKS: 40,
    SHIP_COUNT_PER_SIDE: 100,
    MAX_SHELLS: 100,
    MAX_SPARKS: 1500,
    MAX_MINI_ORBS: 100,
    MAX_BULLETS: 200,
    MOTHERSHIP_MAX_HEALTH: 1000,
};

// Keys state
export const keys = { w: false, a: false, s: false, d: false };
export const prevGamepadButtons = {};
