
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: '*' }
});

app.use(express.static(path.join(__dirname, 'public')));

const WIDTH = 5000;
const HEIGHT = 5000;
const FOOD_COUNT = 400;
const TICK_RATE = 20;

const players = new Map();
const food = [];

const colors = [
    '#38bdf8',
    '#fb7185',
    '#a78bfa',
    '#34d399',
    '#fbbf24',
    '#f97316',
    '#e879f9'
];

const rand = n => Math.random() * n;

function makeFood() {
    return {
        id: Math.random().toString(36).slice(2),
        x: rand(WIDTH),
        y: rand(HEIGHT),
        r: 4 + rand(4),
        color: colors[Math.floor(rand(colors.length))]
    };
}

for (let i = 0; i < FOOD_COUNT; i++) {
    food.push(makeFood());
}

function radius(mass) {
    return Math.sqrt(mass) * 4;
}

function cleanName(name) {
    return String(name || 'Player')
        .replace(/[<>]/g, '')
        .trim()
        .slice(0, 16) || 'Player';
}

// Health check for Render
app.get('/healthz', (req, res) => {
    res.status(200).send('OK');
});

io.on('connection', socket => {

    // PLAYER JOIN
    socket.on('join', name => {
        if (players.has(socket.id)) return;

        const x = rand(WIDTH);
        const y = rand(HEIGHT);

        players.set(socket.id, {
            id: socket.id,
            name: cleanName(name),
            x,
            y,
            mass: 25,
            color: colors[Math.floor(rand(colors.length))],

            // Important: target equals spawn position
            // Player will not move automatically.
            targetX: x,
            targetY: y
        });

        socket.emit('joined', {
            id: socket.id,
            width: WIDTH,
            height: HEIGHT
        });
    });

    // MOUSE MOVEMENT
    socket.on('move', pos => {
        const p = players.get(socket.id);

        if (
            !p ||
            !pos ||
            !Number.isFinite(pos.x) ||
            !Number.isFinite(pos.y)
        ) return;

        p.targetX = Math.max(0, Math.min(WIDTH, pos.x));
        p.targetY = Math.max(0, Math.min(HEIGHT, pos.y));
    });

    // PLAYER DISCONNECT
    socket.on('disconnect', () => {
        players.delete(socket.id);
    });
});

// GAME LOOP
setInterval(() => {

    // PLAYER MOVEMENT
    for (const p of players.values()) {

        const dx = p.targetX - p.x;
        const dy = p.targetY - p.y;

        const distance = Math.hypot(dx, dy);

        if (distance > 1) {

            const speed = Math.max(
                1.5,
                7 - radius(p.mass) * 0.035
            );

            const step = Math.min(distance, speed);

            p.x += (dx / distance) * step;
            p.y += (dy / distance) * step;
        }

        const r = radius(p.mass);

        p.x = Math.max(r, Math.min(WIDTH - r, p.x));
        p.y = Math.max(r, Math.min(HEIGHT - r, p.y));
    }

    // FOOD COLLECTION
    for (const p of players.values()) {

        const r = radius(p.mass);

        for (let i = food.length - 1; i >= 0; i--) {

            const f = food[i];

            const dx = p.x - f.x;
            const dy = p.y - f.y;
            const distanceSquared = dx * dx + dy * dy;
            const collisionDistance = r + f.r;

            if (
                distanceSquared <
                collisionDistance * collisionDistance
            ) {
                p.mass += 0.7;

                food.splice(i, 1);
                food.push(makeFood());
            }
        }
    }

    // PLAYER EATING
    const list = [...players.values()];

    for (let i = 0; i < list.length; i++) {

        const a = list[i];

        if (!players.has(a.id)) continue;

        for (let j = i + 1; j < list.length; j++) {

            const b = list[j];

            if (!players.has(b.id)) continue;

            const dx = a.x - b.x;
            const dy = a.y - b.y;
            const distanceSquared = dx * dx + dy * dy;

            const ra = radius(a.mass);
            const rb = radius(b.mass);

            if (
                a.mass > b.mass * 1.18 &&
                distanceSquared <
                (ra - rb * 0.25) ** 2
            ) {
                a.mass += b.mass * 0.75;

                players.delete(b.id);
                io.to(b.id).emit('eaten');

            } else if (
                b.mass > a.mass * 1.18 &&
                distanceSquared <
                (rb - ra * 0.25) ** 2
            ) {
                b.mass += a.mass * 0.75;

                players.delete(a.id);
                io.to(a.id).emit('eaten');

                break;
            }
        }
    }

    // GAME STATE
    const snapshot = [...players.values()].map(p => ({
        id: p.id,
        name: p.name,
        x: p.x,
        y: p.y,
        mass: p.mass,
        color: p.color
    }));

    // LEADERBOARD
    const leaderboard = snapshot
        .slice()
        .sort((a, b) => b.mass - a.mass)
        .slice(0, 8)
        .map(p => ({
            id: p.id,
            name: p.name,
            mass: Math.floor(p.mass)
        }));

    // BROADCAST
    io.emit('state', {
        players: snapshot,
        food,
        leaderboard
    });

}, 1000 / TICK_RATE);

// START SERVER
const PORT = process.env.PORT || 3000;

server.listen(PORT, '0.0.0.0', () => {
    console.log(`Cell Wars running on port ${PORT}`);
});
