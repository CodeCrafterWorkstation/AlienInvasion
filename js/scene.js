/**
 * Alien Invasion - Three.js Scene Setup and Environment
 */

import * as THREE from 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.module.js';

export let scene, camera, renderer, composer, bloomPass, envCubeMap;
export let planetGroup, energyPillar, holoRings, bunkerGroup;

export function initScene() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000002);

    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 4000);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ReinhardToneMapping;
    document.body.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);
    const dirLight = new THREE.DirectionalLight(0x00f0ff, 2.5);
    dirLight.position.set(100, 200, 100);
    scene.add(dirLight);
    const dirLight2 = new THREE.DirectionalLight(0xff00aa, 1.5);
    dirLight2.position.set(-100, -50, -100);
    scene.add(dirLight2);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    pmremGenerator.compileCubemapShader();
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x050515);
    const envLight1 = new THREE.PointLight(0x00ffff, 50, 500);
    envLight1.position.set(0, 100, 0);
    envScene.add(envLight1);
    const envLight2 = new THREE.PointLight(0xff00aa, 50, 500);
    envLight2.position.set(0, -100, 0);
    envScene.add(envLight2);
    envCubeMap = pmremGenerator.fromScene(envScene).texture;

    scene.add(new THREE.GridHelper(5000, 200, 0x004488, 0x001122));

    createStarfield();
    createPlanet();
    createCitadel();
    initGroundDetails();

    window.addEventListener('resize', onWindowResize);
}

export function initPostProcessing() {
    try {
        const renderScene = new THREE.RenderPass(scene, camera);
        bloomPass = new THREE.UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 1.3, 0.4, 0.05);
        composer = new THREE.EffectComposer(renderer);
        composer.addPass(renderScene);
        composer.addPass(bloomPass);

        const ppStatus = document.getElementById('pp-status');
        if (ppStatus) {
            ppStatus.innerText = "OK";
            ppStatus.style.color = "#30d060";
        }
    } catch (e) {
        console.warn("Post-Processing Init Failed - Using Standard Renderer:", e.message);
        const ppStatus = document.getElementById('pp-status');
        if (ppStatus) {
            ppStatus.innerText = "FAILED - FALLBACK ACTIVE";
            ppStatus.style.color = "#ff0055";
        }
        composer = null;
    }
}

function createStarfield() {
    const starCount = 3000;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(starCount * 3);
    const cols = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
        const radius = 1000 + Math.random() * 800;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(Math.random() * 0.9);
        pos[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
        pos[i * 3 + 1] = Math.max(80, radius * Math.cos(phi));
        pos[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
        cols[i * 3] = Math.random() * 0.3 + 0.7;
        cols[i * 3 + 1] = Math.random() * 0.3 + 0.7;
        cols[i * 3 + 2] = 1.0;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    scene.add(new THREE.Points(geo, new THREE.PointsMaterial({
        size: 1.6,
        vertexColors: true,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    })));
}

function createPlanet() {
    planetGroup = new THREE.Group();
    planetGroup.position.set(-400, 300, -900);
    const planetMesh = new THREE.Mesh(
        new THREE.SphereGeometry(120, 32, 32),
        new THREE.MeshStandardMaterial({ color: 0x0044aa, roughness: 0.8, emissive: 0x001133 })
    );
    planetGroup.add(planetMesh);
    const ringMesh = new THREE.Mesh(
        new THREE.RingGeometry(150, 240, 64),
        new THREE.MeshBasicMaterial({ color: 0x00f0ff, side: THREE.DoubleSide, transparent: true, opacity: 0.4 })
    );
    ringMesh.rotation.x = Math.PI / 3;
    planetGroup.add(ringMesh);
    scene.add(planetGroup);
}

function createCitadel() {
    bunkerGroup = new THREE.Group();
    bunkerGroup.position.set(500, 0, 500);
    scene.add(bunkerGroup);

    const citColor = 0x00ffcc;
    const bW = 300, bH = 80, bD = 250;

    const megaPlatform = createGlowComponent(new THREE.BoxGeometry(bW + 200, 10, bD + 200), citColor, 0x000805);
    megaPlatform.position.y = 5;
    bunkerGroup.add(megaPlatform);

    const reactorDome = createGlowComponent(new THREE.SphereGeometry(bW/2.5, 32, 16, 0, Math.PI*2, 0, Math.PI/2), 0x00ffff, 0x000508);
    reactorDome.position.y = 10;
    bunkerGroup.add(reactorDome);

    energyPillar = createGlowComponent(new THREE.CylinderGeometry(15, 25, bH + 100, 16), 0x00ffff, 0x001122);
    energyPillar.position.y = (bH + 100) / 2;
    bunkerGroup.add(energyPillar);

    [[-1,-1], [1,-1], [1,1], [-1,1]].forEach(([sx, sz]) => {
        const beam = createGlowComponent(new THREE.CylinderGeometry(2, 5, 2000, 12), 0x00ffff);
        beam.position.set(sx * (bW/2 + 50), 1000, sz * (bD/2 + 50));
        bunkerGroup.add(beam);

        const baseTower = createGlowComponent(new THREE.BoxGeometry(40, bH + 20, 40), citColor, 0x000000);
        baseTower.position.set(sx * (bW/2 + 50), (bH+20)/2 + 10, sz * (bD/2 + 50));
        bunkerGroup.add(baseTower);
    });

    holoRings = [];
    for(let i=0; i<3; i++) {
        const hRing = createGlowComponent(new THREE.TorusGeometry(bW/1.8 + i*15, 0.5, 16, 100), 0xff00aa);
        hRing.rotation.x = Math.PI/2;
        hRing.position.y = bH + 40 + i*20;
        bunkerGroup.add(hRing);
        holoRings.push(hRing);
    }

    const arch = createGlowComponent(new THREE.TorusGeometry(60, 5, 16, 32, Math.PI), citColor);
    arch.position.set(0, 10, bD/2 + 80);
    bunkerGroup.add(arch);
}

function createGlowComponent(geometry, lineColor = 0x00f0ff, fillColor = 0x020a15, wireframe = false, opacity = 1.0) {
    const group = new THREE.Group();
    group.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
        color: fillColor,
        transparent: opacity < 1.0,
        opacity: opacity,
        wireframe: wireframe
    })));
    group.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry), new THREE.LineBasicMaterial({
        color: lineColor,
        linewidth: 4.0
    })));
    return group;
}

function initGroundDetails() {
    const groundDetails = new THREE.Group();
    scene.add(groundDetails);

    const craterGeo = new THREE.CircleGeometry(4, 16);
    craterGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 150; i++) {
        const mat = new THREE.MeshBasicMaterial({ color: 0x0a0a0a, transparent: true, opacity: 0.8 });
        const crater = new THREE.Mesh(craterGeo, mat);
        crater.position.set((Math.random() - 0.5) * 5000, 0.02, (Math.random() - 0.5) * 5000);
        crater.rotation.y = Math.random() * Math.PI * 2;
        crater.scale.setScalar(0.5 + Math.random() * 2.5);
        groundDetails.add(crater);
    }

    const debrisGeo = new THREE.BoxGeometry(1, 1, 1);
    for (let i = 0; i < 300; i++) {
        const mat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
        const mesh = new THREE.Mesh(debrisGeo, mat);
        mesh.position.set((Math.random() - 0.5) * 5000, 0.2, (Math.random() - 0.5) * 5000);
        mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
        mesh.scale.set(0.5 + Math.random(), 0.2 + Math.random() * 0.5, 0.5 + Math.random());
        groundDetails.add(mesh);
    }

    const shardGeo = new THREE.ConeGeometry(0.5, 2, 4);
    for (let i = 0; i < 100; i++) {
        const mat = new THREE.MeshStandardMaterial({
            color: 0x00ffff,
            emissive: 0x00ffff,
            emissiveIntensity: 0.5,
            transparent: true,
            opacity: 0.7
        });
        const mesh = new THREE.Mesh(shardGeo, mat);
        mesh.position.set((Math.random() - 0.5) * 5000, 1.0, (Math.random() - 0.5) * 5000);
        mesh.rotation.set(Math.random() * 0.5, Math.random() * Math.PI, Math.random() * 0.5);
        groundDetails.add(mesh);
    }
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (composer) composer.setSize(window.innerWidth, window.innerHeight);
}
