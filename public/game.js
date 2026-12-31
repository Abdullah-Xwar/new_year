import * as THREE from "three";

// --------------------------------------------------
// AYARLAR
// --------------------------------------------------

const SERVER_URL = "https://SUNUCU-ADRESIN.onrender.com";

const socket = io(SERVER_URL, {
    transports: ["websocket", "polling"],
    reconnection: true
});

const scene = new THREE.Scene();

scene.background = new THREE.Color(0x7898b5);
scene.fog = new THREE.Fog(0x7898b5, 35, 190);

const camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    500
);

const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance"
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 1.7)
);

renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

document.body.appendChild(renderer.domElement);

// --------------------------------------------------
// OYUN DEĞİŞKENLERİ
// --------------------------------------------------

let myId = null;
let myName = "Misafir";
let joined = false;

let targetTime = Date.UTC(2026, 11, 31, 21, 0, 0);

let soundEnabled = false;
let celebrationDone = false;

let yaw = 0;
let pitch = 0;

let velocityY = 0;
let grounded = true;

const movement = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    jump: false
};

const playerPosition = new THREE.Vector3(0, 0, 8);

const remotePlayers = new Map();

const confettiParticles = [];
const fireworkParticles = [];

const clock = new THREE.Clock();

let lastMoveSent = 0;
let lastFirework = 0;

// --------------------------------------------------
// IŞIKLANDIRMA
// --------------------------------------------------

const ambientLight = new THREE.HemisphereLight(
    0xb8d9ff,
    0x30432b,
    1.3
);

scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(
    0xffe5b0,
    2
);

sunLight.position.set(40, 60, 20);
sunLight.castShadow = true;

sunLight.shadow.mapSize.width = 1024;
sunLight.shadow.mapSize.height = 1024;

scene.add(sunLight);

// --------------------------------------------------
// ZEMİN
// --------------------------------------------------

const groundGeometry = new THREE.PlaneGeometry(
    500,
    500
);

const groundMaterial = new THREE.MeshStandardMaterial({
    color: 0x284d32,
    roughness: 1
});

const ground = new THREE.Mesh(
    groundGeometry,
    groundMaterial
);

ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;

scene.add(ground);

// --------------------------------------------------
// YOL
// --------------------------------------------------

const path = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 180),
    new THREE.MeshStandardMaterial({
        color: 0x66513b,
        roughness: 1
    })
);

path.rotation.x = -Math.PI / 2;
path.position.set(0, 0.025, -35);

scene.add(path);

// --------------------------------------------------
// GÖL
// --------------------------------------------------

const lakeGeometry = new THREE.CircleGeometry(
    28,
    64
);

const lakeMaterial = new THREE.MeshStandardMaterial({
    color: 0x235b79,
    roughness: 0.25,
    metalness: 0.2
});

const lake = new THREE.Mesh(
    lakeGeometry,
    lakeMaterial
);

lake.rotation.x = -Math.PI / 2;
lake.position.set(0, 0.04, -55);

scene.add(lake);

// --------------------------------------------------
// AĞAÇ OLUŞTURMA
// --------------------------------------------------

function createTree(x, z, scale = 1) {
    const group = new THREE.Group();

    const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(
            0.2 * scale,
            0.35 * scale,
            3 * scale,
            8
        ),
        new THREE.MeshStandardMaterial({
            color: 0x563721
        })
    );

    trunk.position.y = 1.5 * scale;
    trunk.castShadow = true;

    group.add(trunk);

    for (let i = 0; i < 3; i++) {
        const leaves = new THREE.Mesh(
            new THREE.ConeGeometry(
                (2.1 - i * 0.35) * scale,
                3.2 * scale,
                8
            ),
            new THREE.MeshStandardMaterial({
                color: i === 0
                    ? 0x174d2c
                    : 0x21633a,
                roughness: 1
            })
        );

        leaves.position.y =
            (3 + i * 1.5) * scale;

        leaves.castShadow = true;

        group.add(leaves);
    }

    group.position.set(x, 0, z);

    scene.add(group);
}

for (let i = 0; i < 65; i++) {
    const side = Math.random() > 0.5 ? 1 : -1;

    const x = side * (
        13 + Math.random() * 70
    );

    const z = -100 + Math.random() * 180;

    const scale = 0.8 + Math.random() * 1.6;

    createTree(x, z, scale);
}

// --------------------------------------------------
// KAR TANESİ / ATMOSFER
// --------------------------------------------------

const snowGeometry = new THREE.BufferGeometry();

const snowCount = 900;

const snowPositions = new Float32Array(
    snowCount * 3
);

for (let i = 0; i < snowCount; i++) {
    snowPositions[i * 3] =
        (Math.random() - 0.5) * 150;

    snowPositions[i * 3 + 1] =
        Math.random() * 50;

    snowPositions[i * 3 + 2] =
        (Math.random() - 0.5) * 150;
}

snowGeometry.setAttribute(
    "position",
    new THREE.BufferAttribute(snowPositions, 3)
);

const snow = new THREE.Points(
    snowGeometry,
    new THREE.PointsMaterial({
        color: 0xffffff,
        size: 0.12,
        transparent: true,
        opacity: 0.8
    })
);

scene.add(snow);

// --------------------------------------------------
// YILBAŞI AĞACI
// --------------------------------------------------

function createChristmasTree() {
    const group = new THREE.Group();

    const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.5, 0.7, 3, 10),
        new THREE.MeshStandardMaterial({
            color: 0x704225
        })
    );

    trunk.position.y = 1.5;
    group.add(trunk);

    for (let i = 0; i < 5; i++) {
        const layer = new THREE.Mesh(
            new THREE.ConeGeometry(
                5 - i * 0.75,
                4,
                12
            ),
            new THREE.MeshStandardMaterial({
                color: 0x07522f,
                roughness: 0.8
            })
        );

        layer.position.y = 3 + i * 2.3;

        group.add(layer);
    }

    const star = new THREE.Mesh(
        new THREE.SphereGeometry(0.65, 16, 16),
        new THREE.MeshStandardMaterial({
            color: 0xffd700,
            emissive: 0xffaa00,
            emissiveIntensity: 2
        })
    );

    star.position.y = 15;
    group.add(star);

    group.position.set(8, 0, -15);

    scene.add(group);

    return group;
}

const christmasTree = createChristmasTree();

// --------------------------------------------------
// YERE YERLEŞTİRİLEN KONFETİ TÜPLERİ
// --------------------------------------------------

function createConfettiCannon(x, z) {
    const group = new THREE.Group();

    const body = new THREE.Mesh(
        new THREE.CylinderGeometry(
            0.35,
            0.35,
            1.5,
            16
        ),
        new THREE.MeshStandardMaterial({
            color: 0xe7a52e,
            metalness: 0.6,
            roughness: 0.3
        })
    );

    body.rotation.z = Math.PI / 2;
    body.position.y = 0.75;

    group.add(body);

    const ring = new THREE.Mesh(
        new THREE.TorusGeometry(
            0.36,
            0.08,
            8,
            20
        ),
        new THREE.MeshStandardMaterial({
            color: 0xffe6a0,
            metalness: 0.8
        })
    );

    ring.rotation.y = Math.PI / 2;
    ring.position.y = 0.75;

    group.add(ring);

    group.position.set(x, 0, z);

    scene.add(group);

    return group;
}

const cannons = [];

for (let i = 0; i < 8; i++) {
    const side = i % 2 === 0 ? -1 : 1;

    cannons.push(
        createConfettiCannon(
            side * (4 + Math.random() * 3),
            -20 - Math.random() * 15
        )
    );
}

// --------------------------------------------------
// HAVAİ FİŞEK KUTULARI
// --------------------------------------------------

function createFireworkBox(x, z) {
    const group = new THREE.Group();

    const box = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.8, 1.5),
        new THREE.MeshStandardMaterial({
            color: 0x9a2633,
            roughness: 0.8
        })
    );

    box.position.y = 0.4;
    box.castShadow = true;

    group.add(box);

    const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(1.55, 0.12, 1.55),
        new THREE.MeshStandardMaterial({
            color: 0xffd56d,
            metalness: 0.5
        })
    );

    stripe.position.y = 0.6;

    group.add(stripe);

    group.position.set(x, 0, z);

    scene.add(group);

    return group;
}

const fireworkBoxes = [];

for (let i = 0; i < 8; i++) {
    fireworkBoxes.push(
        createFireworkBox(
            (i % 2 === 0 ? -1 : 1) *
                (6 + Math.random() * 3),
            -30 - Math.random() * 20
        )
    );
}

// --------------------------------------------------
// KAMP ATEŞİ
// --------------------------------------------------

const fire = new THREE.Group();

const fireBase = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1.2, 0.3, 12),
    new THREE.MeshStandardMaterial({
        color: 0x4c3022
    })
);

fireBase.position.y = 0.15;

fire.add(fireBase);

for (let i = 0; i < 5; i++) {
    const flame = new THREE.Mesh(
        new THREE.ConeGeometry(
            0.45,
            1.6 + Math.random(),
            8
        ),
        new THREE.MeshBasicMaterial({
            color: i % 2 === 0
                ? 0xff6b18
                : 0xffcf32
        })
    );

    flame.position.set(
        (Math.random() - 0.5) * 0.5,
        0.9,
        (Math.random() - 0.5) * 0.5
    );

    fire.add(flame);
}

fire.position.set(-7, 0, -12);

scene.add(fire);

const fireLight = new THREE.PointLight(
    0xff7628,
    4,
    18
);

fireLight.position.set(-7, 3, -12);

scene.add(fireLight);

// --------------------------------------------------
// YEREL OYUNCU KAMERASI
// --------------------------------------------------

camera.position.set(
    playerPosition.x,
    1.7,
    playerPosition.z
);

// --------------------------------------------------
// UZAK OYUNCU KARAKTERİ
// --------------------------------------------------

function createNameLabel(name) {
    const canvas = document.createElement("canvas");

    canvas.width = 512;
    canvas.height = 128;

    const context = canvas.getContext("2d");

    context.fillStyle = "rgba(4, 15, 25, 0.75)";

    context.roundRect(
        10,
        10,
        492,
        108,
        25
    );

    context.fill();

    context.font = "bold 44px Arial";
    context.textAlign = "center";
    context.fillStyle = "#ffffff";

    context.fillText(
        name.slice(0, 18),
        256,
        77
    );

    const texture = new THREE.CanvasTexture(canvas);

    const material = new THREE.SpriteMaterial({
        map: texture,
        transparent: true
    });

    const sprite = new THREE.Sprite(material);

    sprite.scale.set(3.2, 0.8, 1);

    return sprite;
}

function createRemotePlayer(data) {
    const group = new THREE.Group();

    const body = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.35, 0.9, 4, 8),
        new THREE.MeshStandardMaterial({
            color: 0x3c8bd8
        })
    );

    body.position.y = 1;

    group.add(body);

    const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 16, 16),
        new THREE.MeshStandardMaterial({
            color: 0xf1c6a2
        })
    );

    head.position.y = 1.85;

    group.add(head);

    const label = createNameLabel(data.name);

    label.position.y = 2.5;

    group.add(label);

    group.position.set(
        data.x,
        data.y,
        data.z
    );

    scene.add(group);

    remotePlayers.set(data.id, {
        group,
        target: new THREE.Vector3(
            data.x,
            data.y,
            data.z
        ),
        rotation: data.rotation || 0
    });
}

function updateRemotePlayer(data) {
    let player = remotePlayers.get(data.id);

    if (!player) {
        createRemotePlayer(data);
        player = remotePlayers.get(data.id);
    }

    player.target.set(
        data.x,
        data.y,
        data.z
    );

    player.rotation = data.rotation || 0;
}

function removeRemotePlayer(id) {
    const player = remotePlayers.get(id);

    if (!player) return;

    scene.remove(player.group);

    player.group.traverse((object) => {
        if (object.geometry) object.geometry.dispose();

        if (object.material) {
            if (Array.isArray(object.material)) {
                object.material.forEach(m => m.dispose());
            } else {
                object.material.dispose();
            }
        }
    });

    remotePlayers.delete(id);
}

// --------------------------------------------------
// KONFETİ SİSTEMİ
// --------------------------------------------------

const confettiColors = [
    0xff3d5a,
    0xffd43b,
    0x36d9ff,
    0x63ff8b,
    0xd16bff,
    0xffffff,
    0xff8b36
];

function createConfettiBurst(position, amount = 100) {
    for (let i = 0; i < amount; i++) {
        const color = confettiColors[
            Math.floor(Math.random() * confettiColors.length)
        ];

        const geometry = new THREE.BoxGeometry(
            0.08,
            0.16,
            0.025
        );

        const material = new THREE.MeshBasicMaterial({
            color,
            side: THREE.DoubleSide
        });

        const piece = new THREE.Mesh(
            geometry,
            material
        );

        piece.position.copy(position);

        const direction = new THREE.Vector3(
            (Math.random() - 0.5) * 2,
            Math.random() * 1.8 + 0.4,
            (Math.random() - 0.5) * 2
        ).normalize();

        const speed = 3 + Math.random() * 9;

        piece.userData.velocity =
            direction.multiplyScalar(speed);

        piece.userData.rotationSpeed =
            (Math.random() - 0.5) * 12;

        piece.userData.life =
            3 + Math.random() * 3;

        scene.add(piece);

        confettiParticles.push(piece);
    }
}

// --------------------------------------------------
// HAVAİ FİŞEK EFEKTİ
// --------------------------------------------------

function createFirework(position) {
    const color = confettiColors[
        Math.floor(Math.random() * confettiColors.length)
    ];

    const light = new THREE.PointLight(
        color,
        7,
        25
    );

    light.position.copy(position);

    scene.add(light);

    setTimeout(() => {
        scene.remove(light);
    }, 350);

    for (let i = 0; i < 65; i++) {
        const particle = new THREE.Mesh(
            new THREE.SphereGeometry(
                0.07 + Math.random() * 0.04,
                6,
                6
            ),
            new THREE.MeshBasicMaterial({
                color,
                transparent: true
            })
        );

        particle.position.copy(position);

        const direction = new THREE.Vector3(
            Math.random() * 2 - 1,
            Math.random() * 2 - 1,
            Math.random() * 2 - 1
        ).normalize();

        particle.userData.velocity =
            direction.multiplyScalar(
                4 + Math.random() * 8
            );

        particle.userData.life =
            1.5 + Math.random();

        scene.add(particle);

        fireworkParticles.push(particle);
    }

    playPopSound();
}

// --------------------------------------------------
// PARÇACIK GÜNCELLEME
// --------------------------------------------------

function updateParticles(delta) {
    for (let i = confettiParticles.length - 1; i >= 0; i--) {
        const particle = confettiParticles[i];

        particle.userData.life -= delta;

        particle.userData.velocity.y -= 5 * delta;

        particle.position.addScaledVector(
            particle.userData.velocity,
            delta
        );

        particle.rotation.x +=
            particle.userData.rotationSpeed * delta;

        particle.rotation.y +=
            particle.userData.rotationSpeed * delta;

        if (particle.userData.life <= 0) {
            scene.remove(particle);
            particle.geometry.dispose();
            particle.material.dispose();

            confettiParticles.splice(i, 1);
        }
    }

    for (let i = fireworkParticles.length - 1; i >= 0; i--) {
        const particle = fireworkParticles[i];

        particle.userData.life -= delta;

        particle.userData.velocity.y -= 2.5 * delta;

        particle.position.addScaledVector(
            particle.userData.velocity,
            delta
        );

        particle.material.opacity = Math.max(
            0,
            particle.userData.life / 2
        );

        if (particle.userData.life <= 0) {
            scene.remove(particle);
            particle.geometry.dispose();
            particle.material.dispose();

            fireworkParticles.splice(i, 1);
        }
    }
}

// --------------------------------------------------
// SES SİSTEMİ
// --------------------------------------------------

let audioContext = null;

function enableSound() {
    if (!audioContext) {
        audioContext = new (
            window.AudioContext ||
            window.webkitAudioContext
        )();
    }

    if (audioContext.state === "suspended") {
        audioContext.resume();
    }

    soundEnabled = true;

    document.getElementById("soundButton").textContent =
        "Ses Açık";
}

function playPopSound() {
    if (!soundEnabled || !audioContext) return;

    const oscillator = audioContext.createOscillator();

    const gain = audioContext.createGain();

    oscillator.type = "sine";

    oscillator.frequency.setValueAtTime(
        700,
        audioContext.currentTime
    );

    oscillator.frequency.exponentialRampToValueAtTime(
        120,
        audioContext.currentTime + 0.15
    );

    gain.gain.setValueAtTime(
        0.3,
        audioContext.currentTime
    );

    gain.gain.exponentialRampToValueAtTime(
        0.001,
        audioContext.currentTime + 0.2
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.2);
}

function speakNewYear() {
    if (!soundEnabled) return;

    const utterance = new SpeechSynthesisUtterance(
        "Mutlu yıllar 2027!"
    );

    utterance.lang = "tr-TR";
    utterance.rate = 0.9;
    utterance.pitch = 1.1;
    utterance.volume = 1;

    speechSynthesis.cancel();
    speechSynthesis.speak(utterance);
}

// --------------------------------------------------
// GÜNDÜZ VE GECE
// --------------------------------------------------

function updateDayNight() {
    const now = new Date();

    const seconds =
        now.getHours() * 3600 +
        now.getMinutes() * 60 +
        now.getSeconds();

    const angle =
        (seconds / 86400) * Math.PI * 2 -
        Math.PI / 2;

    const sunY = Math.sin(angle) * 70;

    const sunX = Math.cos(angle) * 100;

    sunLight.position.set(
        sunX,
        sunY,
        30
    );

    const daylight = THREE.MathUtils.clamp(
        (sunY + 15) / 70,
        0.12,
        1
    );

    ambientLight.intensity =
        0.35 + daylight * 1.1;

    sunLight.intensity =
        0.2 + daylight * 1.8;

    const nightColor = new THREE.Color(0x071323);

    const dayColor = new THREE.Color(0x7898b5);

    scene.background = nightColor.clone().lerp(
        dayColor,
        daylight
    );

    scene.fog.color.copy(scene.background);

    fireLight.intensity =
        3 + Math.random() * 1.5;
}

// --------------------------------------------------
// HAREKET
// --------------------------------------------------

function updateMovement(delta) {
    if (!joined || !document.pointerLockElement) {
        return;
    }

    const speed = 8;

    const direction = new THREE.Vector3();

    if (movement.forward) direction.z -= 1;
    if (movement.backward) direction.z += 1;
    if (movement.left) direction.x -= 1;
    if (movement.right) direction.x += 1;

    if (direction.lengthSq() > 0) {
        direction.normalize();

        direction.applyAxisAngle(
            new THREE.Vector3(0, 1, 0),
            yaw
        );

        playerPosition.addScaledVector(
            direction,
            speed * delta
        );
    }

    if (movement.jump && grounded) {
        velocityY = 7;
        grounded = false;
    }

    velocityY -= 18 * delta;

    playerPosition.y += velocityY * delta;

    if (playerPosition.y <= 0) {
        playerPosition.y = 0;
        velocityY = 0;
        grounded = true;
    }

    camera.position.set(
        playerPosition.x,
        playerPosition.y + 1.7,
        playerPosition.z
    );

    camera.rotation.order = "YXZ";

    camera.rotation.y = yaw;
    camera.rotation.x = pitch;

    const now = performance.now();

    if (now - lastMoveSent > 50) {
        socket.emit("move", {
            x: playerPosition.x,
            y: playerPosition.y,
            z: playerPosition.z,
            rotation: yaw
        });

        lastMoveSent = now;
    }
}

// --------------------------------------------------
// TUŞLAR
// --------------------------------------------------

window.addEventListener("keydown", (event) => {
    switch (event.code) {
        case "KeyW":
            movement.forward = true;
            break;

        case "KeyS":
            movement.backward = true;
            break;

        case "KeyA":
            movement.left = true;
            break;

        case "KeyD":
            movement.right = true;
            break;

        case "Space":
            movement.jump = true;
            event.preventDefault();
            break;

        case "KeyE":
            launchConfettiCapsule();
            break;
    }
});

window.addEventListener("keyup", (event) => {
    switch (event.code) {
        case "KeyW":
            movement.forward = false;
            break;

        case "KeyS":
            movement.backward = false;
            break;

        case "KeyA":
            movement.left = false;
            break;

        case "KeyD":
            movement.right = false;
            break;

        case "Space":
            movement.jump = false;
            break;
    }
});

// --------------------------------------------------
// FARE KAMERASI
// --------------------------------------------------

renderer.domElement.addEventListener("click", () => {
    if (joined) {
        renderer.domElement.requestPointerLock();
    }
});

document.addEventListener("mousemove", (event) => {
    if (!document.pointerLockElement) return;

    const sensitivity = 0.002;

    yaw -= event.movementX * sensitivity;

    pitch -= event.movementY * sensitivity;

    pitch = THREE.MathUtils.clamp(
        pitch,
        -1.45,
        1.45
    );

    camera.rotation.order = "YXZ";
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
});

// --------------------------------------------------
// KONFETİ KAPSÜLÜ
// --------------------------------------------------

function launchConfettiCapsule() {
    if (!joined) return;

    const direction = new THREE.Vector3();

    camera.getWorldDirection(direction);

    const start = camera.position.clone();

    const end = start.clone().add(
        direction.multiplyScalar(8)
    );

    end.y = Math.max(1, end.y);

    const capsule = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 12, 12),
        new THREE.MeshStandardMaterial({
            color: 0xffd34e,
            emissive: 0xff7a22,
            emissiveIntensity: 1.5
        })
    );

    capsule.position.copy(start);

    scene.add(capsule);

    const startTime = performance.now();

    const duration = 3000;

    const animateCapsule = () => {
        const progress = Math.min(
            1,
            (performance.now() - startTime) / duration
        );

        capsule.position.lerpVectors(
            start,
            end,
            progress
        );

        capsule.position.y +=
            Math.sin(progress * Math.PI) * 2;

        if (progress < 1) {
            requestAnimationFrame(animateCapsule);
            return;
        }

        scene.remove(capsule);
        capsule.geometry.dispose();
        capsule.material.dispose();

        createConfettiBurst(end, 160);

        socket.emit("confetti", {
            x: end.x,
            y: end.y,
            z: end.z
        });
    };

    animateCapsule();
}

// --------------------------------------------------
// SOHBET
// --------------------------------------------------

function addChatMessage(name, message) {
    const container = document.getElementById("chatMessages");

    const line = document.createElement("div");

    line.className = "chatLine";

    const nameElement = document.createElement("span");

    nameElement.className = "chatName";
    nameElement.textContent = name + ": ";

    const messageElement = document.createElement("span");

    messageElement.textContent = message;

    line.appendChild(nameElement);
    line.appendChild(messageElement);

    container.appendChild(line);

    container.scrollTop = container.scrollHeight;

    while (container.children.length > 40) {
        container.removeChild(container.firstChild);
    }
}

document.getElementById("chatForm").addEventListener(
    "submit",
    (event) => {
        event.preventDefault();

        const input = document.getElementById("chatInput");

        const message = input.value.trim();

        if (!message) return;

        socket.emit("chat", { message });

        input.value = "";
    }
);

// --------------------------------------------------
// BİLDİRİM
// --------------------------------------------------

let notificationTimeout = null;

function notify(message) {
    const element = document.getElementById("notification");

    element.textContent = message;
    element.style.opacity = "1";

    clearTimeout(notificationTimeout);

    notificationTimeout = setTimeout(() => {
        element.style.opacity = "0";
    }, 2500);
}

// --------------------------------------------------
// SUNUCU BAĞLANTISI
// --------------------------------------------------

socket.on("connect", () => {
    document.getElementById("connectionStatus").textContent =
        "Sunucuya bağlandı. Oyuna katılabilirsin.";
});

socket.on("connect_error", () => {
    document.getElementById("connectionStatus").textContent =
        "Sunucuya bağlanılamadı. Sunucu adresini kontrol et.";
});

socket.on("disconnect", () => {
    notify("Sunucu bağlantısı kesildi.");
});

socket.on("serverFull", () => {
    notify("Sunucu dolu!");
});

socket.on("welcome", (data) => {
    myId = data.id;
    targetTime = data.targetTime;

    for (const player of data.players) {
        if (player.id !== myId) {
            createRemotePlayer(player);
        }
    }

    if (data.celebrationStarted) {
        startCelebration();
    }

    notify("Dünyaya hoş geldin!");
});

socket.on("players", (players) => {
    document.getElementById("playersNumber").textContent =
        players.length;

    for (const player of players) {
        if (player.id !== myId) {
            updateRemotePlayer(player);
        }
    }

    const activeIds = new Set(
        players.map(player => player.id)
    );

    for (const [id] of remotePlayers) {
        if (!activeIds.has(id)) {
            removeRemotePlayer(id);
        }
    }
});

socket.on("playerMoved", updateRemotePlayer);

socket.on("playerJoined", (player) => {
    if (player.id !== myId) {
        createRemotePlayer(player);
    }
});

socket.on("playerLeft", (data) => {
    removeRemotePlayer(data.id);

    notify(`${data.name} oyundan ayrıldı.`);
});

socket.on("chat", (data) => {
    addChatMessage(data.name, data.message);
});

socket.on("systemMessage", (data) => {
    addChatMessage("SİSTEM", data.message);
});

socket.on("confetti", (data) => {
    if (data.id === myId) return;

    createConfettiBurst(
        new THREE.Vector3(data.x, data.y, data.z),
        160
    );
});

socket.on("firework", (data) => {
    createFirework(
        new THREE.Vector3(data.x, data.y, data.z)
    );
});

socket.on("celebration", () => {
    startCelebration();
});

// --------------------------------------------------
// GERİ SAYIM
// --------------------------------------------------

function updateCountdown() {
    const remaining = Math.max(
        0,
        targetTime - Date.now()
    );

    const totalSeconds = Math.floor(
        remaining / 1000
    );

    const days = Math.floor(
        totalSeconds / 86400
    );

    const hours = Math.floor(
        (totalSeconds % 86400) / 3600
    );

    const minutes = Math.floor(
        (totalSeconds % 3600) / 60
    );

    const seconds = totalSeconds % 60;

    const timer = document.getElementById("timer");

    if (days > 0) {
        timer.textContent =
            `${days}g ${hours.toString().padStart(2, "0")}:` +
            `${minutes.toString().padStart(2, "0")}:` +
            `${seconds.toString().padStart(2, "0")}`;
    } else {
        timer.textContent =
            `${hours.toString().padStart(2, "0")}:` +
            `${minutes.toString().padStart(2, "0")}:` +
            `${seconds.toString().padStart(2, "0")}`;
    }

    if (remaining <= 0 && !celebrationDone) {
        startCelebration();
    }
}

// --------------------------------------------------
// YENİ YIL KUTLAMASI
// --------------------------------------------------

function startCelebration() {
    if (celebrationDone) return;

    celebrationDone = true;

    const text = document.getElementById("celebrationText");

    text.classList.add("show");

    speakNewYear();

    notify("MUTLU YILLAR 2027!");

    for (let i = 0; i < 8; i++) {
        setTimeout(() => {
            createConfettiBurst(
                new THREE.Vector3(
                    (Math.random() - 0.5) * 20,
                    8 + Math.random() * 8,
                    -20 - Math.random() * 20
                ),
                180
            );
        }, i * 350);
    }

    for (let i = 0; i < 12; i++) {
        setTimeout(() => {
            createFirework(
                new THREE.Vector3(
                    (Math.random() - 0.5) * 35,
                    10 + Math.random() * 20,
                    -20 - Math.random() * 35
                )
            );
        }, i * 450);
    }

    cannons.forEach((cannon, index) => {
        setTimeout(() => {
            const position = cannon.position.clone();

            position.y += 2;

            createConfettiBurst(position, 240);
        }, index * 300);
    });

    fireworkBoxes.forEach((box, index) => {
        setTimeout(() => {
            const position = box.position.clone();

            position.y += 12;

            createFirework(position);
        }, index * 250);
    });
}

// --------------------------------------------------
// SES BUTONU
// --------------------------------------------------

document.getElementById("soundButton").addEventListener(
    "click",
    enableSound
);

// --------------------------------------------------
// OYUNA KATIL
// --------------------------------------------------

document.getElementById("startButton").addEventListener(
    "click",
    () => {
        const input = document.getElementById("playerName");

        myName = input.value.trim().slice(0, 18) || "Misafir";

        if (!socket.connected) {
            notify("Sunucu bağlantısı bekleniyor.");
            return;
        }

        socket.emit("join", {
            name: myName
        });

        joined = true;

        document.getElementById("startScreen").style.display =
            "none";

        document.getElementById("gameUI").style.display =
            "block";

        document.getElementById("loading").style.display =
            "none";

        renderer.domElement.requestPointerLock();
    }
);

// --------------------------------------------------
// PENCERE BOYUTU
// --------------------------------------------------

window.addEventListener("resize", () => {
    camera.aspect =
        window.innerWidth / window.innerHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(
        window.innerWidth,
        window.innerHeight
    );

    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio, 1.7)
    );
});

// --------------------------------------------------
// OYUN DÖNGÜSÜ
// --------------------------------------------------

function animate() {
    requestAnimationFrame(animate);

    const delta = Math.min(
        clock.getDelta(),
        0.05
    );

    updateMovement(delta);

    updateParticles(delta);

    updateCountdown();

    updateDayNight();

    // Diğer oyuncuları yumuşak hareket ettir.
    for (const player of remotePlayers.values()) {
        player.group.position.lerp(
            player.target,
            Math.min(1, delta * 12)
        );

        player.group.rotation.y = player.rotation;
    }

    // Kar taneleri.
    const positions = snow.geometry.attributes.position;

    for (let i = 0; i < snowCount; i++) {
        positions.array[i * 3 + 1] -= delta * 2;

        if (positions.array[i * 3 + 1] < 0) {
            positions.array[i * 3 + 1] = 50;
        }
    }

    positions.needsUpdate = true;

    // Kamp ateşi hareketi.
    fire.rotation.y += delta * 0.3;

    fireLight.intensity =
        3.5 + Math.sin(performance.now() * 0.01) * 0.6;

    // Noel ağacının yıldızı.
    christmasTree.rotation.y =
        Math.sin(performance.now() * 0.0004) * 0.05;

    renderer.render(scene, camera);
}

animate();
