import { setup, createScene, loadOBJAsync } from './js/setup.js';
import * as THREE from './js/three.module.js';
import { SourceLoader } from './js/SourceLoader.js';
import { createDrops } from './js/accessoryDrops.js';


// Setup the renderer
const { renderer, canvas } = setup();

// Uniforms - Pass these into the appropriate vertex and fragment shader files
const spherePosition = { type: 'v3', value: new THREE.Vector3(0.0, 0.0, 0.0) };

const ambientColor = { type: 'c', value: new THREE.Color(0.85, 0.90, 1.0) };
const diffuseColor = { type: 'c', value: new THREE.Color(1.0, 1.0, 1.0) };
const specularColor = { type: 'c', value: new THREE.Color(1.0, 1.0, 1.0) };

const kAmbient = { type: "f", value: 0.5 };
const kDiffuse = { type: "f", value: 0.5 };
const kSpecular = { type: "f", value: 0.02 };
const shininess = { type: "f", value: 10.0 };

const snowMaterial = new THREE.MeshBasicMaterial({
    color: 0xffffff
});

const eyeMaterial = new THREE.MeshBasicMaterial({
    color: 0x111111
});

const mouthMaterial = new THREE.MeshBasicMaterial({
    color: 0x111111
});

const noseMaterial = new THREE.MeshBasicMaterial({
    color: 0xff8800
});

const buttonMaterial = new THREE.MeshBasicMaterial({
    color: 0x333333
});
const armMaterial = new THREE.MeshBasicMaterial({
    color: 0x895129
});

const snowTexture = new THREE.TextureLoader().load('textures/snow.png');

snowTexture.colorSpace = THREE.SRGBColorSpace;
snowTexture.wrapS = THREE.RepeatWrapping;
snowTexture.wrapT = THREE.RepeatWrapping;
snowTexture.repeat.set(2, 2);

const bodyMaterial = new THREE.MeshStandardMaterial({
    map: snowTexture,
    color: 0xf5f8ff,
    roughness: 1.0,
    metalness: 0.0,
    flatShading: false
});


const blinnPhongMaterial = new THREE.ShaderMaterial({
  uniforms: {
    spherePosition: spherePosition,
    ambientColor: ambientColor,
    diffuseColor: diffuseColor,
    specularColor: specularColor,
    kAmbient: kAmbient,
    kDiffuse: kDiffuse,
    kSpecular: kSpecular,
    shininess: shininess
  }
});


// Load shaders
const shaderFiles = [
  'glsl/blinn_phong.vs.glsl',
  'glsl/blinn_phong.fs.glsl',
];

new SourceLoader().load(shaderFiles, function(shaders) {
    blinnPhongMaterial.vertexShader = shaders['glsl/blinn_phong.vs.glsl'];
    blinnPhongMaterial.fragmentShader = shaders['glsl/blinn_phong.fs.glsl'];
    blinnPhongMaterial.needsUpdate = true;
});

const { scene, camera, controls } = createScene(canvas, renderer);

const skybox = new THREE.CubeTextureLoader()
    .setPath('textures/skybox/')
    .load([
        'px.png', 'nx.png',
        'py.png', 'ny.png',
        'pz.png', 'nz.png'
    ]);

skybox.colorSpace = THREE.SRGBColorSpace;
scene.background = skybox;

camera.position.set(0, 50, 70);

controls.target.set(0, 8, -10);
controls.enabled = true;
controls.enableZoom = false;
controls.update();

let targetDistance = camera.position.distanceTo(controls.target);

renderer.domElement.addEventListener('wheel', function(event) {
    event.preventDefault();

    targetDistance *= Math.exp(event.deltaY * 0.001);
    targetDistance = THREE.MathUtils.clamp(targetDistance, 35, 150);
}, { passive: false });

const ambientLight = new THREE.AmbientLight(0xffffff, 1.5);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 2.0);
directionalLight.position.set(5, 10, 5);
scene.add(directionalLight);

// Victorian snow globe base
const woodMaterial = new THREE.MeshStandardMaterial({
    color: 0xB00028,
    metalness: 0.05,
    roughness: 0.45
});

const carvingMaterial1 = new THREE.MeshStandardMaterial({
    color: 0xF5DCA5,
    metalness: 0.55,
    roughness: 0.35
});

const carvingMaterial2 = new THREE.MeshStandardMaterial({
    color: 0xEFC35B,
    metalness: 0.65,
    roughness: 0.25
});


await loadOBJAsync(['obj/base.obj'], function(models) {

    const victorianBase = models[0];

    victorianBase.traverse(function(child) {

        if (child instanceof THREE.Mesh) {

            if (child.name.includes("Wood")) {
                child.material = woodMaterial;
            }
            else if (child.name.includes("Carvings1")) {
                child.material = carvingMaterial1;
            }
            else if (child.name.includes("Carvings2")) {
                child.material = carvingMaterial2;
            }

            child.castShadow = true;
            child.receiveShadow = true;
        }
    });

    victorianBase.scale.setScalar(1.0);

    victorianBase.position.set(0, -0.45, -10);

    scene.add(victorianBase);
});

const snowFloorGeometry = new THREE.CylinderGeometry(
    16,    // Top radius
    16,    // Bottom radius
    0.8,   // Height
    64
);

const snowFloorTexture = snowTexture.clone();
snowFloorTexture.colorSpace = THREE.SRGBColorSpace;
snowFloorTexture.wrapS = THREE.RepeatWrapping;
snowFloorTexture.wrapT = THREE.RepeatWrapping;
snowFloorTexture.repeat.set(8, 8);

const snowFloorMaterial = new THREE.MeshStandardMaterial({
    map: snowFloorTexture,
    color: 0xffffff,
    roughness: 1.0,
    metalness: 0.0
});

const snowFloor = new THREE.Mesh(snowFloorGeometry, snowFloorMaterial);

snowFloor.position.set(0, 1.36, -10);

scene.add(snowFloor);

const positions = snowFloorGeometry.attributes.position;

for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);

    if (y > 0.05) {
        const bump =
            0.2 * Math.sin(x * 0.8) * Math.cos(z * 0.8) +
            0.08 * Math.sin(x * 2 + z * 1.5);

        positions.setY(i, y + bump);
    }
}

snowFloorGeometry.computeVertexNormals();


const globeGeometry = new THREE.SphereGeometry(
    18,                         // Radius
    64,                         // Horizontal segments
    64,                         // Vertical segments
    0,                          // Horizontal start
    Math.PI * 2,                // Full circumference
    0,                          // Vertical start (top)
    Math.acos((1.3 - 8) / 18)    // Vertical cutoff
);

const globeMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.15,
    roughness: 0.0,
    metalness: 0.0,
    side: THREE.FrontSide,
    depthWrite: false
});

const globe = new THREE.Mesh(globeGeometry, globeMaterial);

globe.position.set(0, 8, -10);

scene.add(globe);



// Globe dimensions
const globeRadius = 18;
const globeCenterY = 8;
const globeCenterZ = -10;

const snowGroundY = 2.2;
const snowflakeMargin = 0.5;

// Place a snowflake at a random position inside the globe
function resetSnowflake(snowflake, initial = false) {

    // Random starting height
    const y = initial
        ? snowGroundY + Math.random() * 22
        : 19 + Math.random() * 5;

    // Maximum horizontal radius at this height
    const maxRadius = Math.sqrt(
        Math.max(0, globeRadius ** 2 - (y - globeCenterY) ** 2)
    ) - snowflakeMargin;

    const angle = Math.random() * Math.PI * 2;
    const radius = Math.sqrt(Math.random()) * Math.max(0, maxRadius);

    snowflake.position.set(
        Math.cos(angle) * radius,
        y,
        globeCenterZ + Math.sin(angle) * radius
    );
}




// Snow particles
const snowflakes = [];

const snowflakeGeometry = new THREE.SphereGeometry(0.08, 8, 8);

const snowflakeMaterial = new THREE.MeshBasicMaterial({
    color: 0xffffff
});

const snowflakeCount = 150;

// Create snowflakes
for (let i = 0; i < snowflakeCount; i++) {

    const snowflake = new THREE.Mesh(
        snowflakeGeometry,
        snowflakeMaterial
    );

    resetSnowflake(snowflake, true);

    // Each snowflake falls at a slightly different speed
    snowflake.userData.speed = 2 + Math.random() * 3;

    snowflakes.push(snowflake);
    scene.add(snowflake);
}


let snowman;

await loadOBJAsync(['obj/snowmanupdated.obj'], function(models) {
    snowman = models[0];

    snowman.traverse(function(child) {
        if (child instanceof THREE.Mesh) {

            console.log(child.name);

            if (child.name.includes("Body")) {
                child.material = bodyMaterial;
            }
            else if (child.name.includes("Eye")) {
                child.material = eyeMaterial;
            }
            else if (child.name.includes("Mouth")) {
                child.material = mouthMaterial;
            }
            else if (child.name.includes("Nose")) {
                child.material = noseMaterial;
            }
            else if (child.name.includes("Button")) {
                child.material = buttonMaterial;
            }
            else if (child.name.includes("Arms")) {
                child.material = armMaterial;
            }
        }
    });

    snowman.position.set(0.0, 0.0, -10.0);
    snowman.rotation.y = Math.PI;
    snowman.scale.set(2.0, 2.0, 2.0);

    scene.add(snowman);
});

const knitTexture = new THREE.TextureLoader().load('textures/pinkknit.jpg');

knitTexture.colorSpace = THREE.SRGBColorSpace;
knitTexture.wrapS = THREE.RepeatWrapping;
knitTexture.wrapT = THREE.RepeatWrapping;
knitTexture.repeat.set(2, 2);

const knitMaterial = new THREE.MeshStandardMaterial({
    map: knitTexture,
    color: 0xc77dba,
    roughness: 1.0,
    side: THREE.DoubleSide
});

const fluffMaterial = new THREE.MeshStandardMaterial({
    color: 0xf2d5eb,
    roughness: 1.0
});

const bonbonMaterial = new THREE.MeshStandardMaterial({
    color: 0xf2d5eb,
    roughness: 1.0,
    side: THREE.DoubleSide
});

const topHatMaterial = new THREE.MeshStandardMaterial({
    color: 0x111111,
    roughness: 1.0
});

const ribbonMaterial = new THREE.MeshStandardMaterial({
    color: 0x228b22,
    roughness: 1.0
});

const greenMaterial = new THREE.MeshStandardMaterial({
    color: 0x37af37,
    roughness: 1.0,
    side: THREE.DoubleSide
});

const petalMaterial = new THREE.MeshStandardMaterial({
    color: 0xffcc66,
    roughness: 1.0
});

const centerMaterial = new THREE.MeshStandardMaterial({
    color: 0x895129,
    roughness: 1.0
});

const fMaterial = new THREE.MeshStandardMaterial({
    color: 0xffcc66,
    roughness: 1.0,
});

const fhatMaterial = new THREE.MeshStandardMaterial({
    color: 0x895129,
    roughness: 1.0,
    side: THREE.DoubleSide
});

// Top of the snowy floor
const floorY =
    snowFloor.position.y +
    snowFloorGeometry.parameters.height / 2;


// Find the top of the snowman's body
const bodyBounds = new THREE.Box3();

snowman.traverse(function(child) {
    if (child instanceof THREE.Mesh && child.name.includes("Body")) {
        child.updateWorldMatrix(true, false);
        bodyBounds.expandByObject(child);
    }
});

const headPosition = new THREE.Vector3(
    0,
    bodyBounds.max.y,
    -10
);

const neckPosition = new THREE.Vector3(
    0,
    headPosition.y - 4,
    -10
);

const leftHandPosition = new THREE.Vector3(-5, 3.5, -9.3);
const rightHandPosition = new THREE.Vector3(5, 3.7, -9.7);

const accessories = [];
const equipped = {
    hat: null,
    scarf: null,
    leftGlove: null,
    rightGlove: null
};

addAccessory('obj/knithat.obj', {
    Knit: knitMaterial,
    Fluff: fluffMaterial,
    Bonbon: bonbonMaterial
}, 8, -10, 2.0, -1.1);

addAccessory('obj/tophat.obj', {
    Ribbon: ribbonMaterial,
    Hat: topHatMaterial
}, -8, -10, 2.0, -1.0);

addAccessory('obj/flowerhat.obj', {
    Petal: petalMaterial,
    Center: centerMaterial,
    Green: greenMaterial
}, -4, -2, 2.0, -1.0);

addAccessory('obj/featherhat.obj', {
    Hat: fhatMaterial,
    Leaf: fMaterial,
}, 2, 1, 2.0, -1.0);


const pscarfMaterial = new THREE.MeshStandardMaterial({
    color: 0xc75b8d,
    roughness: 1.0,
    side: THREE.DoubleSide
});

const knitTextureGreen = new THREE.TextureLoader().load('textures/greenknit.png');

knitTextureGreen.colorSpace = THREE.SRGBColorSpace;
knitTextureGreen.wrapS = THREE.RepeatWrapping;
knitTextureGreen.wrapT = THREE.RepeatWrapping;
knitTextureGreen.repeat.set(2, 2);

const lscarfMaterial = new THREE.MeshStandardMaterial({
    map: knitTextureGreen,
    color: 0xffffff,
    roughness: 1.0,
    side: THREE.DoubleSide
});

addAccessory('obj/scarfpink.obj', {
    Scarf: pscarfMaterial
}, 8, -5, 2.0, 0, 'scarf');

addAccessory('obj/longscarf.obj', {
    Scarf: lscarfMaterial
}, 5, -15, 2.0, 0, 'scarf');

const crownPetalMaterial = new THREE.MeshStandardMaterial({
    color: 0x349beb,
    roughness: 0.85,
    side: THREE.DoubleSide
});

const crownCenterMaterial = new THREE.MeshStandardMaterial({
    color: 0xE9AE38,
    roughness: 0.9
});

const crownLeafMaterial = new THREE.MeshStandardMaterial({
    color: 0x477A3C,
    roughness: 0.9,
    side: THREE.DoubleSide
});

const crownVineMaterial = new THREE.MeshStandardMaterial({
    color: 0x34552D,
    roughness: 1.0
});


const redGloveMaterial = new THREE.MeshStandardMaterial({
    color: 0xcc2222,
    roughness: 1.0,
    side: THREE.DoubleSide
});

const yellowMittenMaterial = new THREE.MeshStandardMaterial({
    color: 0xffcc66,
    roughness: 1.0,
    side: THREE.DoubleSide
});

addAccessory('obj/MittenL.obj', {
    Mitten: redGloveMaterial
}, -12, -6, 1.5, 0, 'leftGlove');

addAccessory('obj/MittenR.obj', {
    Mitten: redGloveMaterial
}, 12, -6, 1.5, 0, 'rightGlove');

addAccessory('obj/MittenL.obj', {
    Mitten: yellowMittenMaterial
}, -8, -1, 1.5, 0, 'leftGlove');

addAccessory('obj/MittenR.obj', {
    Mitten: yellowMittenMaterial
}, 5, -7, 1.5, 0, 'rightGlove');

addAccessory('obj/flowerCrown.obj', {
    Petals: crownPetalMaterial,
    Centers: crownCenterMaterial,
    Leaves: crownLeafMaterial,
    Vine: crownVineMaterial
}, 4, -3, 2.0, -1.2);



function addAccessory(path, materials, startX, startZ, scale = 2, yOffset = -0.5, type = 'hat') {
    const hat = new THREE.Group();

    loadOBJAsync([path], function(models) {
        const model = models[0];

        model.traverse(function(child) {
            if (child instanceof THREE.Mesh) {
                const name = child.name.toLowerCase();

                for (const part in materials) {
                    if (name.includes(part.toLowerCase())) {
                        child.material = materials[part];
                        break;
                    }
                }
            }
        });

        model.scale.set(scale, scale, scale);

        hat.add(model);

        // Centre the model and place its bottom at the origin
        const bounds = new THREE.Box3().setFromObject(model);
        const centre = bounds.getCenter(new THREE.Vector3());

        model.position.x -= centre.x;
        model.position.z -= centre.z;
        model.position.y -= type === 'hat' ? bounds.min.y : centre.y;
    });

    hat.position.set(startX, floorY, startZ);

    hat.userData.startPosition = hat.position.clone();
    hat.userData.velocity = 0;
    hat.userData.attached = false;
    hat.userData.yOffset = yOffset;
    hat.userData.type = type;

    accessories.push(hat);

    return hat;
}

const drops = createDrops(
    THREE,
    scene,
    accessories,
    floorY,
    globe,
    snowFloor
);

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

const dragPlane = new THREE.Plane();
const dragPoint = new THREE.Vector3();
const dragOffset = new THREE.Vector3();

let draggedAccessory = null;

let sidebarDrag = null;
let sidebarAccessory = null;

const trashBin = document.getElementById('trash-bin');
const dragPreview = document.getElementById('drag-preview');
const accessoryPanel = document.getElementById('accessory-panel');

// Match each 3D accessory with its 2D icon
const previewIcons = [
    'pinkhat.png',
    'greenhat.png',
    'flowerhat.png',
    'brownhat.png',
    'pinkscarf.png',
    'greenscarf.png',
    'redgloves.png',
    'redgloves.png',
    'yellowgloves.png',
    'yellowgloves.png',
    'crown.png'
];

// Check whether the cursor is inside an element
function isOverElement(event, element) {
    const rect = element.getBoundingClientRect();

    return (
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom
    );
}

function createStarGlow() {

    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = 256;
    glowCanvas.height = 256;

    const ctx = glowCanvas.getContext('2d');

    const gradient = ctx.createRadialGradient(
        128, 128, 0,
        128, 128, 128
    );

    gradient.addColorStop(0.0, 'rgba(255, 248, 190, 0.9)');
    gradient.addColorStop(0.2, 'rgba(255, 240, 160, 0.5)');
    gradient.addColorStop(0.5, 'rgba(255, 230, 130, 0.15)');
    gradient.addColorStop(1.0, 'rgba(255, 230, 130, 0.0)');

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 256);

    const glowTexture = new THREE.CanvasTexture(glowCanvas);
    glowTexture.colorSpace = THREE.SRGBColorSpace;

    const glowMaterial = new THREE.SpriteMaterial({
        map: glowTexture,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.8
    });

    const glow = new THREE.Sprite(glowMaterial);

    glow.scale.set(2.5, 2.5, 1);

    return glow;
}

const treeTexture = new THREE.TextureLoader().load(
    'textures/treeleaves.png'
);

treeTexture.colorSpace = THREE.SRGBColorSpace;
treeTexture.wrapS = THREE.RepeatWrapping;
treeTexture.wrapT = THREE.RepeatWrapping;
treeTexture.repeat.set(2, 2);

// Christmas tree
await loadOBJAsync(['obj/Tree.obj'], function (models) {

    const christmasTree = models[0];

    christmasTree.traverse(function (child) {

        if (child instanceof THREE.Mesh) {

            console.log(child.name);

            if (child.name.includes("Tree")) {
                child.material = new THREE.MeshStandardMaterial({
                    map: treeTexture,
                    color: 0xffffff,
                    roughness: 0.85,
                    metalness: 0.0,
                });
                console.log(child.geometry.attributes.uv);
            }
            else if (child.name.includes("Snow")) {
                child.material = new THREE.MeshStandardMaterial({
                    color: 0xF5FAFF,
                    roughness: 1.0
                });
            }
            else if (child.name.includes("Trunk")) {
                child.material = new THREE.MeshStandardMaterial({
                    color: 0x62412B,
                    roughness: 1.0
                });
            }
            else if (child.name.includes("Ornaments")) {
                child.material = new THREE.MeshStandardMaterial({
                    color: 0xB52232,
                    metalness: 0.4,
                    roughness: 0.2
                });
            }
            else if (child.name.includes("Lights")) {
                child.material = new THREE.MeshStandardMaterial({
                    color: 0xFFE3A1,
                    emissive: 0xFFD580,
                    emissiveIntensity: 1.5
                });
            }
            else if (child.name.includes("Star")) {

                child.material = new THREE.MeshStandardMaterial({
                    color: 0xFFF2A6,
                    emissive: 0xFFE680,
                    emissiveIntensity: 1.5,
                    metalness: 0.2,
                    roughness: 0.15
                });

                // Find the centre of the star
                child.geometry.computeBoundingBox();

                const starCenter = child.geometry.boundingBox.getCenter(
                    new THREE.Vector3()
                );

                // Add a soft glowing halo
                const glow = createStarGlow();

                glow.position.copy(starCenter);

                child.add(glow);
            }
        }
    });

    christmasTree.scale.setScalar(2.8);
    christmasTree.position.set(-7.5, floorY, -16);
    christmasTree.rotation.y = Math.PI / 8;

    scene.add(christmasTree);
});

function updateMouse(event) {
    const rect = renderer.domElement.getBoundingClientRect();

    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);
}

renderer.domElement.addEventListener('pointerdown', function(event) {
    updateMouse(event);

    const hits = raycaster.intersectObjects(drops.pickable(), true);

    if (hits.length === 0) return;

    let selected = hits[0].object;

    while (selected && !accessories.includes(selected)) {
        selected = selected.parent;
    }

    if (!selected) return;

    draggedAccessory = selected;

    const type = draggedAccessory.userData.type;

    // Remove from equipped slot if it was being worn
    if (equipped[type] === draggedAccessory) {
        equipped[type] = null;
    }

    draggedAccessory.userData.attached = false;
    draggedAccessory.userData.velocity = 0;

    controls.enabled = false;

    const direction = camera.getWorldDirection(new THREE.Vector3());

    dragPlane.setFromNormalAndCoplanarPoint(
        direction,
        draggedAccessory.position
    );

    if (raycaster.ray.intersectPlane(dragPlane, dragPoint)) {
        dragOffset.copy(draggedAccessory.position).sub(dragPoint);
    }
});

await loadOBJAsync(['obj/Presents.obj'], function(models) {

    const presents = models[0];

    presents.traverse(function(child) {

        if (child instanceof THREE.Mesh) {

            // Red wrapping paper
            if (child.name.includes("Boxes1")) {
                child.material = new THREE.MeshStandardMaterial({
                    color: 0xB51D32,
                    metalness: 0.15,
                    roughness: 0.4
                });
            }

            // Champagne gold wrapping paper
            else if (child.name.includes("Boxes2")) {
                child.material = new THREE.MeshStandardMaterial({
                    color: 0xF5DCA5,
                    metalness: 0.25,
                    roughness: 0.4
                });
            }

            // Golden satin ribbons
            else if (child.name.includes("Bows1")) {
                child.material = new THREE.MeshStandardMaterial({
                    color: 0xEFC35B,
                    metalness: 0.4,
                    roughness: 0.25
                });
            }

            // Red satin ribbons
            else if (child.name.includes("Bows2")) {
                child.material = new THREE.MeshStandardMaterial({
                    color: 0xC51B30,
                    metalness: 0.3,
                    roughness: 0.25
                });
            }
        }
    });

    presents.scale.setScalar(2);
    presents.position.set(-11, floorY, -8.5);
    presents.rotation.y = Math.PI/12;

    scene.add(presents);
});

window.addEventListener('pointermove', function(event) {

    // Dragging an icon from the sidebar
    if (sidebarDrag && !draggedAccessory) {

        const distance = Math.hypot(
            event.clientX - sidebarDrag.x,
            event.clientY - sidebarDrag.y
        );

        // Distinguish dragging from clicking
        if (distance < 6 && !sidebarDrag.moved) return;

        sidebarDrag.moved = true;

        const overPanel = isOverElement(
            event, accessoryPanel
        );

        dragPreview.src = sidebarDrag.src;
        dragPreview.style.display = 'block';
        dragPreview.style.left = event.clientX + 'px';
        dragPreview.style.top = event.clientY + 'px';

        // Entering the 3D scene
        if (!overPanel &&
            isOverElement(event, renderer.domElement)) {

            const item = drops.take(sidebarDrag.filename);

            if (!item) return;

            draggedAccessory = item;
            sidebarAccessory = item;

            controls.enabled = false;

            const direction = camera.getWorldDirection(
                new THREE.Vector3()
            );

            dragPlane.setFromNormalAndCoplanarPoint(
                direction,
                headPosition
            );

            dragOffset.set(0, 0, 0);

            dragPreview.style.display = 'none';
        }
    }

    if (!draggedAccessory) return;

    const overPanel =
        accessoryPanel.classList.contains('open') &&
        isOverElement(event, accessoryPanel);

    const overTrash =
        overPanel && isOverElement(event, trashBin);

    if (overPanel) {

        // Hide the 3D accessory
        draggedAccessory.visible = false;

        const index = accessories.indexOf(draggedAccessory);

        const iconMapping = [1, 0, 2, 3, 5, 4, 6, 6, 7, 7, 8];

        const sidebarIcons = document.querySelectorAll('.accessory-icon');

        dragPreview.src = sidebarIcons[iconMapping[index]].src;

        dragPreview.style.display = 'block';
        dragPreview.style.left = event.clientX + 'px';
        dragPreview.style.top = event.clientY + 'px';

    } else {

        // Return to the 3D accessory
        draggedAccessory.visible = true;
        dragPreview.style.display = 'none';

        updateMouse(event);

        if (raycaster.ray.intersectPlane(dragPlane, dragPoint)) {
            draggedAccessory.position
                .copy(dragPoint)
                .add(dragOffset);
        }
    }

    trashBin.classList.toggle('drag-over', overTrash);
});

window.addEventListener('pointerup', function(event) {

    const wasSidebarDrag = sidebarDrag;

    sidebarDrag = null;

    // A regular click on a sidebar icon
    if (!draggedAccessory) {

        dragPreview.style.display = 'none';

        if (wasSidebarDrag && !wasSidebarDrag.moved) {
            drops.request(wasSidebarDrag.filename);
        }

        controls.enabled = true;

        return;
    }

    // Cancel a new accessory dragged back into the menu
    if (sidebarAccessory === draggedAccessory) {

        sidebarAccessory = null;

        if (isOverElement(event, accessoryPanel)) {

            scene.remove(draggedAccessory);

            draggedAccessory.visible = true;
            draggedAccessory = null;

            dragPreview.style.display = 'none';
            trashBin.classList.remove('drag-over');

            controls.enabled = true;

            return;
        }

        draggedAccessory.userData.startPosition.set(
            draggedAccessory.position.x,
            draggedAccessory.userData.restY,
            draggedAccessory.position.z
        );
    }

    controls.enabled = true;

    const type = draggedAccessory.userData.type;

    const overPanel =
        accessoryPanel.classList.contains('open') &&
        isOverElement(event, accessoryPanel);

    const overTrash =
        overPanel && isOverElement(event, trashBin);

    // Reset the visual preview
    dragPreview.style.display = 'none';
    trashBin.classList.remove('drag-over');

    draggedAccessory.visible = true;

    // Remove accessory from the globe
    if (overTrash) {

        scene.remove(draggedAccessory);

        draggedAccessory.userData.attached = false;
        draggedAccessory.userData.velocity = 0;
        draggedAccessory.userData.fall = null;

        if (equipped[type] === draggedAccessory) {
            equipped[type] = null;
        }

        draggedAccessory = null;
        return;
    }

    // Return accessory to the snow if released
    // over the menu but outside the garbage can
    if (overPanel) {
        draggedAccessory.position.copy(
            draggedAccessory.userData.startPosition
        );

        draggedAccessory.userData.velocity = 0;
        draggedAccessory = null;
        return;
    }

    let targetPosition;

    if (type === 'scarf') {
        targetPosition = neckPosition;
    }
    else if (type === 'leftGlove') {
        targetPosition = leftHandPosition;
    }
    else if (type === 'rightGlove') {
        targetPosition = rightHandPosition;
    }
    else {
        targetPosition = headPosition;
    }

    const snapRadius = 7.0;

    if (draggedAccessory.position.distanceTo(targetPosition) < snapRadius) {

        // Only replace an accessory of the same type
        const previous = equipped[type];

        if (previous && previous !== draggedAccessory) {
            previous.position.copy(previous.userData.startPosition);
            previous.userData.attached = false;
            previous.userData.velocity = 0;
        }

        draggedAccessory.position.copy(targetPosition);
        draggedAccessory.position.y += draggedAccessory.userData.yOffset;

        draggedAccessory.userData.attached = true;
        draggedAccessory.userData.velocity = 0;

        equipped[type] = draggedAccessory;
    }

    draggedAccessory = null;
});

const clock = new THREE.Clock();

function update() {
    requestAnimationFrame(update);

    const delta = Math.min(clock.getDelta(), 0.05);
    
    drops.update(delta, draggedAccessory);

    // Animate the snowflakes
    snowflakes.forEach(function(snowflake) {

        snowflake.position.y -= snowflake.userData.speed * delta;

        snowflake.position.x += Math.sin(
            snowflake.position.y * 2 + snowflake.position.z
        ) * 0.15 * delta;

        const yOffset = snowflake.position.y - globeCenterY;

        const allowedRadius = Math.sqrt(
            Math.max(0, globeRadius ** 2 - yOffset ** 2)
        ) - snowflakeMargin;

        const dx = snowflake.position.x;
        const dz = snowflake.position.z - globeCenterZ;

        const distance = Math.sqrt(dx * dx + dz * dz);

        if (distance > allowedRadius && distance > 0) {
            const scale = Math.max(0, allowedRadius) / distance;

            snowflake.position.x = dx * scale;
            snowflake.position.z = globeCenterZ + dz * scale;
        }


        if (snowflake.position.y <= snowGroundY) {
            resetSnowflake(snowflake);
        }
    });

    const direction = camera.position.clone()
        .sub(controls.target)
        .normalize();

    const currentDistance = camera.position.distanceTo(controls.target);

    const newDistance = THREE.MathUtils.lerp(
        currentDistance,
        targetDistance,
        1 - Math.exp(-8 * delta)
    );

    camera.position.copy(controls.target)
        .addScaledVector(direction, newDistance);

    controls.update();

    renderer.render(scene, camera);
}

update();

const panel = document.getElementById('accessory-panel');
const toggleButton = document.getElementById('panel-toggle');

toggleButton.addEventListener('click', function() {
    panel.classList.toggle('open');

    toggleButton.innerHTML = panel.classList.contains('open')
        ? '&#10095;'
        : '&#10094;';
});

const accessoryIcons = [
    'greenhat.png',
    'pinkhat.png',
    'flowerhat.png',
    'brownhat.png',
    'greenscarf.png',
    'pinkscarf.png',
    'redgloves.png',
    'yellowgloves.png',
    'crown.png'
];

const panelContent = document.getElementById('panel-content');

accessoryIcons.forEach(function(filename) {

    const icon = document.createElement('img');

    icon.src = 'textures/placeholders/' + filename;
    icon.alt = filename.split('.')[0];
    icon.classList.add('accessory-icon');

    // Disable the browser's default image dragging
    icon.draggable = false;
    icon.style.touchAction = 'none';
    icon.style.cursor = 'grab';

    icon.addEventListener('pointerdown', function(event) {

        if (event.button !== 0) return;

        event.preventDefault();
        event.stopPropagation();

        sidebarDrag = {
            filename: filename,
            src: icon.src,
            x: event.clientX,
            y: event.clientY,
            moved: false
        };
    });

    panelContent.appendChild(icon);
});
