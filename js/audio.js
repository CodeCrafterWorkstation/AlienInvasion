/**
 * Alien Invasion - Web Audio API Audio Engine
 */

export let audioCtx = null;
export let masterReverb = null;
export let enemyPanner = null;
export let enemyAudioOsc = null;
export let enemyAudioGain = null;
export let turretServoOsc = null;
export let turretServoGain = null;
export let turretServoFilter = null;
export let trackRattleNode = null;
export let trackRattleGain = null;
export let engineBassOsc = null;
export let engineBassGain = null;
export let enginePanner = null, trackPanner = null, turretPanner = null;
export let vehicleFilter = null;
export let engineBassOsc2 = null, engineBassGain2 = null;
export let engineWaveshaper = null;
export let trackClackTimer = 0;

function makeDistortionCurve(amount) {
    const n = 44100;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
        const x = (i * 2) / n - 1;
        curve[i] = ((3 + amount) * x * 20 * Math.PI / 180) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
}

function makePanner(ctx) {
    const p = ctx.createPanner();
    p.panningModel = 'HRTF';
    p.distanceModel = 'inverse';
    p.refDistance = 8;
    p.maxDistance = 1000;
    p.rolloffFactor = 1;
    return p;
}

export function initContinuousAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }

    const now = audioCtx.currentTime;

    masterReverb = audioCtx.createConvolver();
    const rate = audioCtx.sampleRate;
    const length = rate * 1.5;
    const impulse = audioCtx.createBuffer(2, length, rate);
    const left = impulse.getChannelData(0);
    const right = impulse.getChannelData(1);
    for (let i = 0; i < length; i++) {
        const decay = Math.exp(-i / (rate * 0.3));
        left[i] = (Math.random() * 2 - 1) * decay;
        right[i] = (Math.random() * 2 - 1) * decay;
    }
    masterReverb.buffer = impulse;
    const reverbGain = audioCtx.createGain();
    reverbGain.gain.setValueAtTime(0.4, now);
    masterReverb.connect(reverbGain);
    reverbGain.connect(audioCtx.destination);

    vehicleFilter = audioCtx.createBiquadFilter();
    vehicleFilter.type = 'lowpass';
    vehicleFilter.frequency.setValueAtTime(5000, now);
    vehicleFilter.Q.setValueAtTime(0.5, now);
    vehicleFilter.connect(audioCtx.destination);
    vehicleFilter.connect(masterReverb);

    enemyPanner = audioCtx.createPanner();
    enemyPanner.panningModel = 'HRTF';
    enemyPanner.distanceModel = 'inverse';
    enemyPanner.refDistance = 10;
    enemyPanner.maxDistance = 1000;
    enemyPanner.rolloffFactor = 1;

    enemyAudioOsc = audioCtx.createOscillator();
    enemyAudioOsc.type = 'sawtooth';
    enemyAudioOsc.frequency.setValueAtTime(70, now);
    const enemyFilter = audioCtx.createBiquadFilter();
    enemyFilter.type = 'lowpass';
    enemyFilter.frequency.setValueAtTime(300, now);
    enemyAudioGain = audioCtx.createGain();
    enemyAudioGain.gain.setValueAtTime(0.2, now);
    enemyAudioOsc.connect(enemyFilter);
    enemyFilter.connect(enemyPanner);
    enemyPanner.connect(audioCtx.destination);
    enemyPanner.connect(masterReverb);
    enemyAudioOsc.start();

    turretServoOsc = audioCtx.createOscillator();
    turretServoOsc.type = 'sawtooth';
    turretServoOsc.frequency.setValueAtTime(95, now);
    turretServoFilter = audioCtx.createBiquadFilter();
    turretServoFilter.type = 'bandpass';
    turretServoFilter.frequency.setValueAtTime(350, now);
    turretServoFilter.Q.setValueAtTime(6.0, now);
    turretServoGain = audioCtx.createGain();
    turretServoGain.gain.setValueAtTime(0, now);
    turretPanner = makePanner(audioCtx);
    turretServoOsc.connect(turretServoFilter);
    turretServoFilter.connect(turretServoGain);
    turretServoGain.connect(turretPanner);
    turretPanner.connect(vehicleFilter);
    turretServoOsc.start();

    const bufSize = audioCtx.sampleRate * 2;
    const noiseBuffer = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
        output[i] = (Math.random() * 2 - 1) * Math.sin(i * 0.1);
    }
    trackRattleNode = audioCtx.createBufferSource();
    trackRattleNode.buffer = noiseBuffer;
    trackRattleNode.loop = true;
    const trackFilter = audioCtx.createBiquadFilter();
    trackFilter.type = 'bandpass';
    trackFilter.frequency.setValueAtTime(800, now);
    trackFilter.Q.setValueAtTime(3.0, now);
    trackRattleGain = audioCtx.createGain();
    trackRattleGain.gain.setValueAtTime(0, now);
    trackPanner = makePanner(audioCtx);
    trackRattleNode.connect(trackFilter);
    trackFilter.connect(trackRattleGain);
    trackRattleGain.connect(trackPanner);
    trackPanner.connect(vehicleFilter);
    trackRattleNode.start();

    engineWaveshaper = audioCtx.createWaveShaper();
    engineWaveshaper.curve = makeDistortionCurve(6);
    engineWaveshaper.oversample = '2x';
    enginePanner = makePanner(audioCtx);

    engineBassOsc = audioCtx.createOscillator();
    engineBassOsc.type = 'triangle';
    engineBassOsc.frequency.setValueAtTime(45, now);
    const engineFilter = audioCtx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.setValueAtTime(120, now);
    engineBassGain = audioCtx.createGain();
    engineBassGain.gain.setValueAtTime(0.12, now);
    engineBassOsc.connect(engineFilter);
    engineFilter.connect(engineBassGain);
    engineBassGain.connect(engineWaveshaper);
    engineBassOsc.start();

    engineBassOsc2 = audioCtx.createOscillator();
    engineBassOsc2.type = 'sawtooth';
    engineBassOsc2.detune.setValueAtTime(9, now);
    engineBassOsc2.frequency.setValueAtTime(45, now);
    const engineFilter2 = audioCtx.createBiquadFilter();
    engineFilter2.type = 'lowpass';
    engineFilter2.frequency.setValueAtTime(90, now);
    engineBassGain2 = audioCtx.createGain();
    engineBassGain2.gain.setValueAtTime(0.05, now);
    engineBassOsc2.connect(engineFilter2);
    engineFilter2.connect(engineBassGain2);
    engineBassGain2.connect(engineWaveshaper);
    engineBassOsc2.start();

    engineWaveshaper.connect(enginePanner);
    enginePanner.connect(vehicleFilter);
}

export function playTrackClack(intensity) {
    if (!audioCtx || !trackPanner) return;
    const now = audioCtx.currentTime;
    const dur = 0.045;
    const buf = audioCtx.createBuffer(1, audioCtx.sampleRate * dur, audioCtx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (d.length * 0.3));
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    const filt = audioCtx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(500 + Math.random() * 500, now);
    filt.Q.setValueAtTime(2.0, now);
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0.18 * intensity, now);
    src.connect(filt);
    filt.connect(g);
    g.connect(trackPanner);
    src.start(now);
    src.stop(now + dur);
}

export function playHitRumble() {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const o = audioCtx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(95, now);
    o.frequency.exponentialRampToValueAtTime(28, now + 0.25);
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0.5, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    o.connect(g);
    g.connect(audioCtx.destination);
    if (masterReverb) g.connect(masterReverb);
    o.start(now);
    o.stop(now + 0.3);
}

export function playSwitchClick() {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const o = audioCtx.createOscillator();
    o.type = 'square';
    o.frequency.setValueAtTime(1400, now);
    o.frequency.exponentialRampToValueAtTime(350, now + 0.03);
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    o.connect(g);
    g.connect(audioCtx.destination);
    o.start(now);
    o.stop(now + 0.045);
}

export function playHullBreachAlarm(isCritical) {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const count = isCritical ? 3 : 1;
    for (let i = 0; i < count; i++) {
        const timeOffset = i * 0.25;
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = isCritical ? 'sawtooth' : 'sine';
        o.frequency.setValueAtTime(isCritical ? 150 : 1200, now + timeOffset);
        o.frequency.exponentialRampToValueAtTime(isCritical ? 300 : 800, now + timeOffset + 0.15);
        g.gain.setValueAtTime(isCritical ? 0.4 : 0.3, now + timeOffset);
        g.gain.exponentialRampToValueAtTime(0.001, now + timeOffset + 0.2);
        o.connect(g);
        g.connect(audioCtx.destination);
        o.start(now + timeOffset);
        o.stop(now + timeOffset + 0.25);
    }

    if (isCritical) {
        const rumble = audioCtx.createOscillator();
        const rumbleG = audioCtx.createGain();
        rumble.type = 'triangle';
        rumble.frequency.setValueAtTime(45, now);
        rumble.frequency.linearRampToValueAtTime(30, now + 1.5);
        rumbleG.gain.setValueAtTime(0.4, now);
        rumbleG.gain.linearRampToValueAtTime(0, now + 1.5);
        rumble.connect(rumbleG);
        rumbleG.connect(audioCtx.destination);
        rumble.start(now);
        rumble.stop(now + 1.5);
    }
}

export function playPlayerHitSounds() {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;

    // 1. Armor Puncture Spike
    const spike = audioCtx.createOscillator();
    const spikeGain = audioCtx.createGain();
    spike.type = 'sine';
    spike.frequency.setValueAtTime(6000, now);
    spike.frequency.exponentialRampToValueAtTime(2000, now + 0.03);
    spikeGain.gain.setValueAtTime(0.8, now);
    spikeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    spike.connect(spikeGain);
    spikeGain.connect(audioCtx.destination);
    spike.start(now);
    spike.stop(now + 0.04);

    // 2. Concussive Sub-Boom
    const boom = audioCtx.createOscillator();
    const boomGain = audioCtx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(80, now);
    boom.frequency.exponentialRampToValueAtTime(20, now + 0.6);
    boomGain.gain.setValueAtTime(1.2, now);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
    boom.connect(boomGain);
    boomGain.connect(audioCtx.destination);
    boom.start(now);
    boom.stop(now + 0.8);

    // 3. Armor Tearing
    const tear = audioCtx.createOscillator();
    const tearGain = audioCtx.createGain();
    const tearFilter = audioCtx.createBiquadFilter();
    tear.type = 'sawtooth';
    tear.frequency.setValueAtTime(400, now);
    tear.frequency.exponentialRampToValueAtTime(900, now + 0.15);
    tearFilter.type = 'bandpass';
    tearFilter.frequency.setValueAtTime(2000, now);
    tearFilter.Q.value = 8;
    tearGain.gain.setValueAtTime(0.6, now);
    tearGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    tear.connect(tearFilter);
    tearFilter.connect(tearGain);
    tearGain.connect(audioCtx.destination);
    tear.start(now);
    tear.stop(now + 0.3);

    // 4. Inharmonic Hull Resonance
    [185.3, 311.7, 466.2, 831.4].forEach(freq => {
        const ring = audioCtx.createOscillator();
        const ringGain = audioCtx.createGain();
        ring.type = 'triangle';
        ring.frequency.setValueAtTime(freq, now);
        ringGain.gain.setValueAtTime(0.12, now);
        ringGain.gain.exponentialRampToValueAtTime(0.001, now + 2.5);
        ring.connect(ringGain);
        ringGain.connect(audioCtx.destination);
        ring.start(now);
        ring.stop(now + 2.5);
    });

    // 5. High-Velocity Shrapnel
    for (let i = 0; i < 15; i++) {
        const sDelay = Math.random() * 0.3;
        const shrap = audioCtx.createOscillator();
        const shrapG = audioCtx.createGain();
        shrap.type = 'square';
        shrap.frequency.setValueAtTime(4000 + Math.random() * 5000, now + sDelay);
        shrap.frequency.exponentialRampToValueAtTime(800, now + sDelay + 0.08);
        shrapG.gain.setValueAtTime(0, now);
        shrapG.gain.setValueAtTime(0.15, now + sDelay);
        shrapG.gain.exponentialRampToValueAtTime(0.001, now + sDelay + 0.12);
        shrap.connect(shrapG);
        shrapG.connect(audioCtx.destination);
        shrap.start(now + sDelay);
        shrap.stop(now + sDelay + 0.15);
    }

    // 6. Impact Noise & Debris
    const noise = audioCtx.createBufferSource();
    const dur = 1.0;
    const noiseBuf = audioCtx.createBuffer(1, audioCtx.sampleRate * dur, audioCtx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
        const env = Math.exp(-i / (audioCtx.sampleRate * 0.15));
        d[i] = (Math.random() * 2 - 1) * env;
        if (Math.random() > 0.985) d[i] *= 3.5;
    }
    noise.buffer = noiseBuf;
    const noiseFilter = audioCtx.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.setValueAtTime(2500, now);
    const noiseGain = audioCtx.createGain();
    noiseGain.gain.setValueAtTime(1.5, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(audioCtx.destination);
    noise.start(now);
}

export function playGameOverSound() {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(60, now);
    o.frequency.exponentialRampToValueAtTime(1, now + 2);
    g.gain.setValueAtTime(0.5, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 2);
    o.connect(g);
    g.connect(audioCtx.destination);
    o.start(now);
    o.stop(now + 2);
}

export function playShotSound(type) {
    if (!audioCtx) initContinuousAudio();
    const now = audioCtx.currentTime;
    if (type === 'flak') {
        const bass = audioCtx.createOscillator();
        const bassG = audioCtx.createGain();
        bass.type = 'sine';
        bass.frequency.setValueAtTime(320, now);
        bass.frequency.exponentialRampToValueAtTime(15, now + 0.15);
        bassG.gain.setValueAtTime(1.6, now);
        bassG.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
        bass.connect(bassG);
        bassG.connect(audioCtx.destination);
        bassG.connect(masterReverb);
        bass.start(now);
        bass.stop(now + 0.4);

        const noise = audioCtx.createBufferSource();
        const buf = audioCtx.createBuffer(1, audioCtx.sampleRate * 0.5, audioCtx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < buf.length; i++) data[i] = Math.random() * 2 - 1;
        noise.buffer = buf;
        const fil = audioCtx.createBiquadFilter();
        fil.type = 'lowpass';
        fil.frequency.setValueAtTime(1600, now);
        fil.frequency.exponentialRampToValueAtTime(110, now + 0.35);
        const noiseG = audioCtx.createGain();
        noiseG.gain.setValueAtTime(1.1, now);
        noiseG.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
        noise.connect(fil);
        fil.connect(noiseG);
        noiseG.connect(audioCtx.destination);
        noiseG.connect(masterReverb);
        noise.start(now);
        noise.stop(now + 0.5);
    } else {
        const sub = audioCtx.createOscillator();
        const subG = audioCtx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(150, now);
        sub.frequency.exponentialRampToValueAtTime(30, now + 0.03);
        subG.gain.setValueAtTime(0.5, now);
        subG.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
        sub.connect(subG);
        subG.connect(audioCtx.destination);
        subG.connect(masterReverb);
        sub.start(now);
        sub.stop(now + 0.03);

        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(850, now);
        osc.frequency.exponentialRampToValueAtTime(100, now + 0.04);
        g.gain.setValueAtTime(0.6, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
        osc.connect(g);
        g.connect(audioCtx.destination);
        g.connect(masterReverb);
        osc.start(now);
        osc.stop(now + 0.045);

        const noiseBuf = audioCtx.createBuffer(1, audioCtx.sampleRate * 0.04, audioCtx.sampleRate);
        const noiseData = noiseBuf.getChannelData(0);
        for (let i = 0; i < noiseBuf.length; i++) noiseData[i] = Math.random() * 2 - 1;
        const noiseSrc = audioCtx.createBufferSource();
        noiseSrc.buffer = noiseBuf;
        const filter = audioCtx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.setValueAtTime(1000, now);
        const noiseG = audioCtx.createGain();
        noiseG.gain.setValueAtTime(0.5, now);
        noiseG.gain.exponentialRampToValueAtTime(0.01, now + 0.04);
        noiseSrc.connect(filter);
        filter.connect(noiseG);
        noiseG.connect(audioCtx.destination);
        noiseG.connect(masterReverb);
        noiseSrc.start(now);
    }
}

export function playSkyFire(pos, isMG, camera) {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const dist = pos.distanceTo(camera.position);
    if (dist > 3000) return;

    const volume = Math.max(0, 1.0 - (dist / 3000)) * 0.5;
    const panner = audioCtx.createPanner();
    panner.panningModel = 'HRTF';
    panner.positionX.setValueAtTime(pos.x, now);
    panner.positionY.setValueAtTime(pos.y, now);
    panner.positionZ.setValueAtTime(pos.z, now);
    panner.connect(masterReverb);

    if (isMG) {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(400 + Math.random() * 200, now);
        osc.frequency.exponentialRampToValueAtTime(100, now + 0.05);
        g.gain.setValueAtTime(volume, now);
        g.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
        osc.connect(g);
        g.connect(panner);
        osc.start(now);
        osc.stop(now + 0.05);
    } else {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.exponentialRampToValueAtTime(400, now + 0.1);
        g.gain.setValueAtTime(volume * 0.5, now);
        g.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        osc.connect(g);
        g.connect(panner);
        osc.start(now);
        osc.stop(now + 0.1);
    }
}

export function playSkyExplosion(pos, isAmbient = false, camera) {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const dist = pos.distanceTo(camera.position);
    if (dist > 2500) return;

    const panner = audioCtx.createPanner();
    panner.panningModel = 'HRTF';
    panner.positionX.setValueAtTime(pos.x, now);
    panner.positionY.setValueAtTime(pos.y, now);
    panner.positionZ.setValueAtTime(pos.z, now);
    panner.connect(masterReverb);

    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(40 + Math.random() * 20, now);
    osc.frequency.exponentialRampToValueAtTime(10, now + 1.5);

    const volume = Math.max(0, 1.0 - (dist / 2000));
    g.gain.setValueAtTime(isAmbient ? volume * 0.4 : volume * 2.5, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 2.0);

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.max(100, 3000 - dist * 1.5), now);

    osc.connect(filter);
    filter.connect(g);
    g.connect(panner);
    osc.start(now);
    osc.stop(now + 2.0);

    if (!isAmbient || dist < 400) {
        const crack = audioCtx.createOscillator();
        const crackG = audioCtx.createGain();
        crack.type = 'sawtooth';
        crack.frequency.setValueAtTime(120, now);
        crack.frequency.exponentialRampToValueAtTime(40, now + 0.1);
        crackG.gain.setValueAtTime(volume * 0.8, now);
        crackG.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
        crack.connect(crackG);
        crackG.connect(panner);
        crack.start(now);
        crack.stop(now + 0.15);

        const noise = audioCtx.createBufferSource();
        const noiseBuf = audioCtx.createBuffer(1, audioCtx.sampleRate * 0.1, audioCtx.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (audioCtx.sampleRate * 0.02));
        noise.buffer = noiseBuf;
        const noiseG = audioCtx.createGain();
        noiseG.gain.setValueAtTime(volume * 0.5, now);
        noise.connect(noiseG);
        noiseG.connect(panner);
        noise.start(now);
    }

    if (volume > 0.2) {
        const noise = audioCtx.createBufferSource();
        const buf = audioCtx.createBuffer(1, audioCtx.sampleRate * 1.0, audioCtx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (audioCtx.sampleRate * 0.15));
        noise.buffer = buf;
        const noiseG = audioCtx.createGain();
        noiseG.gain.setValueAtTime(volume * 0.3, now);
        noiseG.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
        noise.connect(noiseG);
        noiseG.connect(panner);
        noise.start(now);
    }
}

export function playFlyBy(shipPos, velocity, camera) {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;

    const panner = audioCtx.createPanner();
    panner.panningModel = 'HRTF';
    panner.positionX.setValueAtTime(shipPos.x, now);
    panner.positionY.setValueAtTime(shipPos.y, now);
    panner.positionZ.setValueAtTime(shipPos.z, now);
    panner.connect(audioCtx.destination);
    panner.connect(masterReverb);

    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const g = audioCtx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'sine';

    const freq = 160 + Math.random() * 80;
    osc1.frequency.setValueAtTime(freq * 2.5, now);
    osc2.frequency.setValueAtTime(freq * 0.5, now);
    osc1.frequency.exponentialRampToValueAtTime(freq * 0.2, now + 1.8);
    osc2.frequency.exponentialRampToValueAtTime(freq * 0.1, now + 1.8);

    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(0.4, now + 0.2);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.8);

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(4000, now);
    filter.frequency.exponentialRampToValueAtTime(1000, now + 1.8);

    osc1.connect(g);
    osc2.connect(g);
    g.connect(filter);
    filter.connect(panner);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 1.8);
    osc2.stop(now + 1.8);
}

export function playMiniExplosion(pos, camera) {
    if (audioCtx) {
        const now = audioCtx.currentTime;
        const dist = pos.distanceTo(camera.position);
        if (dist > 3500) return;

        const panner = audioCtx.createPanner();
        panner.panningModel = 'HRTF';
        panner.positionX.setValueAtTime(pos.x, now);
        panner.positionY.setValueAtTime(pos.y, now);
        panner.positionZ.setValueAtTime(pos.z, now);
        panner.connect(masterReverb);

        const volume = Math.max(0, 1.0 - (dist / 3500)) * 0.6;

        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(150 + Math.random() * 100, now);
        osc.frequency.exponentialRampToValueAtTime(40, now + 0.15);
        g.gain.setValueAtTime(volume, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.connect(g);
        g.connect(panner);
        osc.start(now);
        osc.stop(now + 0.15);
    }
}
