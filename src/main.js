import * as THREE from 'three';
import { World } from './world/World.js';
import { TextureGen } from './utils/TextureGen.js';
import { Player } from './player/Player.js';

let scene, camera, renderer, world, player;
let prevTime = performance.now();

function init() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87CEEB);
    scene.fog = new THREE.Fog(0x87CEEB, 10, 60);

    // Camera
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 30, 0);
    // Rotation is handled by PointerLockControls

    // Renderer
    renderer = new THREE.WebGLRenderer({ antialias: false });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.body.appendChild(renderer.domElement);

    // Light
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight.position.set(50, 80, 50);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 0.1;
    dirLight.shadow.camera.far = 200;
    dirLight.shadow.camera.left = -50;
    dirLight.shadow.camera.right = 50;
    dirLight.shadow.camera.top = 50;
    dirLight.shadow.camera.bottom = -50;
    scene.add(dirLight);

    // Generate Textures
    const texGen = new TextureGen();
    const matGrassTop = new THREE.MeshLambertMaterial({ map: texGen.generateTexture('grass_top') });
    const matGrassSide = new THREE.MeshLambertMaterial({ map: texGen.generateTexture('grass_side') });
    const matDirt = new THREE.MeshLambertMaterial({ map: texGen.generateTexture('dirt') });
    const matStone = new THREE.MeshLambertMaterial({ map: texGen.generateTexture('stone') });
    const matWoodSide = new THREE.MeshLambertMaterial({ map: texGen.generateTexture('wood_side') });
    const matWoodTop = new THREE.MeshLambertMaterial({ map: texGen.generateTexture('wood_top') });
    const matLeaves = new THREE.MeshLambertMaterial({ map: texGen.generateTexture('leaves') });

    // Materials mapping
    const materials = {
        1: [matGrassSide, matGrassSide, matGrassTop, matDirt, matGrassSide, matGrassSide], // Grass Block
        2: matDirt,
        3: matStone,
        4: [matWoodSide, matWoodSide, matWoodTop, matWoodTop, matWoodSide, matWoodSide], // Wood Log
        5: matLeaves
    };

    // World
    world = new World();
    world.setMaterials(materials);
    world.generate();
    world.buildMeshes(scene);

    // Player
    player = new Player(camera, document.body, world, scene);

    window.addEventListener('resize', onWindowResize);
    animate();
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
    requestAnimationFrame(animate);

    const time = performance.now();
    const delta = (time - prevTime) / 1000;
    prevTime = time;

    player.update(delta);

    renderer.render(scene, camera);
}

init();
