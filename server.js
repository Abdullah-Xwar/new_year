const http = require("http");
const { Server } = require("socket.io");

const PORT = process.env.PORT || 3000;

const server = http.createServer((req, res) => {
    res.writeHead(200, {
        "Content-Type": "text/plain; charset=utf-8"
    });

    res.end("New Year 2027 Multiplayer Server Online");
});

const io = new Server(server, {
    cors: {
        origin: process.env.CLIENT_ORIGIN
            ? process.env.CLIENT_ORIGIN.split(",")
            : "*",
        methods: ["GET", "POST"]
    },
    transports: ["websocket", "polling"]
});

const players = new Map();

const MAX_PLAYERS = 50;
const MAX_CHAT_LENGTH = 180;
const MAX_NAME_LENGTH = 18;

const TARGET_TIME = Date.UTC(2026, 11, 31, 21, 0, 0);

let celebrationStarted = false;

function cleanText(value, maxLength) {
    return String(value || "")
        .replace(/[<>]/g, "")
        .trim()
        .slice(0, maxLength);
}

function validNumber(value, fallback = 0) {
    const number = Number(value);

    if (!Number.isFinite(number)) {
        return fallback;
    }

    return Math.max(-1000, Math.min(1000, number));
}

function publicPlayer(player) {
    return {
        id: player.id,
        name: player.name,
        x: player.x,
        y: player.y,
        z: player.z,
        rotation: player.rotation
    };
}

function broadcastPlayers() {
    io.emit(
        "players",
        Array.from(players.values()).map(publicPlayer)
    );
}

function startCelebration() {
    if (celebrationStarted) return;

    celebrationStarted = true;

    io.emit("celebration", {
        timestamp: Date.now(),
        message: "Mutlu yıllar 2027!"
    });
}

io.on("connection", (socket) => {
    if (players.size >= MAX_PLAYERS) {
        socket.emit("serverFull");
        socket.disconnect(true);
        return;
    }

    socket.on("join", (data) => {
        if (players.has(socket.id)) return;

        const name = cleanText(
            data && data.name,
            MAX_NAME_LENGTH
        ) || "Misafir";

        const player = {
            id: socket.id,
            name,
            x: 0,
            y: 0,
            z: 0,
            rotation: 0
        };

        players.set(socket.id, player);

        socket.emit("welcome", {
            id: socket.id,
            players: Array.from(players.values()).map(publicPlayer),
            targetTime: TARGET_TIME,
            celebrationStarted
        });

        socket.broadcast.emit(
            "playerJoined",
            publicPlayer(player)
        );

        broadcastPlayers();

        io.emit("systemMessage", {
            message: `${name} oyuna katıldı.`
        });
    });

    socket.on("move", (data) => {
        const player = players.get(socket.id);

        if (!player || !data) return;

        player.x = validNumber(data.x, player.x);
        player.y = validNumber(data.y, player.y);
        player.z = validNumber(data.z, player.z);
        player.rotation = validNumber(
            data.rotation,
            player.rotation
        );

        socket.broadcast.emit(
            "playerMoved",
            publicPlayer(player)
        );
    });

    socket.on("chat", (data) => {
        const player = players.get(socket.id);

        if (!player) return;

        const message = cleanText(
            data && data.message,
            MAX_CHAT_LENGTH
        );

        if (!message) return;

        io.emit("chat", {
            id: socket.id,
            name: player.name,
            message,
            timestamp: Date.now()
        });
    });

    socket.on("confetti", (data) => {
        const player = players.get(socket.id);

        if (!player) return;

        const x = validNumber(data && data.x, player.x);
        const y = validNumber(data && data.y, player.y);
        const z = validNumber(data && data.z, player.z);

        io.emit("confetti", {
            id: socket.id,
            name: player.name,
            x,
            y,
            z,
            timestamp: Date.now()
        });
    });

    socket.on("firework", (data) => {
        const player = players.get(socket.id);

        if (!player) return;

        const x = validNumber(data && data.x, player.x);
        const y = validNumber(data && data.y, 0);
        const z = validNumber(data && data.z, player.z);

        io.emit("firework", {
            id: socket.id,
            x,
            y,
            z,
            timestamp: Date.now()
        });
    });

    socket.on("disconnect", () => {
        const player = players.get(socket.id);

        if (!player) return;

        players.delete(socket.id);

        io.emit("playerLeft", {
            id: socket.id,
            name: player.name
        });

        broadcastPlayers();
    });
});

setInterval(() => {
    if (!celebrationStarted && Date.now() >= TARGET_TIME) {
        startCelebration();
    }
}, 500);

server.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
});