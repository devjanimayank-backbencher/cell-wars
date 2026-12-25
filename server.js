const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static(path.join(__dirname, 'public')));

const WIDTH = 5000, HEIGHT = 5000, FOOD_COUNT = 900;
const players = new Map();
const food = [];
const colors = ['#38bdf8','#fb7185','#a78bfa','#34d399','#fbbf24','#f97316','#e879f9'];
const rand = n => Math.random() * n;
function makeFood() { return { id: Math.random().toString(36).slice(2), x: rand(WIDTH), y: rand(HEIGHT), r: 4 + rand(4), color: colors[Math.floor(rand(colors.length))] }; }
for (let i = 0; i < FOOD_COUNT; i++) food.push(makeFood());
function radius(mass) { return Math.sqrt(mass) * 4; }
function cleanName(name) { return String(name || 'Player').replace(/[<>]/g, '').trim().slice(0, 16) || 'Player'; }

io.on('connection', socket => {
  socket.on('join', name => {
    if (players.has(socket.id)) return;
    players.set(socket.id, { id: socket.id, name: cleanName(name), x: rand(WIDTH), y: rand(HEIGHT), mass: 25, color: colors[Math.floor(rand(colors.length))], targetX: WIDTH/2, targetY: HEIGHT/2 });
    socket.emit('joined', { id: socket.id, width: WIDTH, height: HEIGHT });
  });
  socket.on('move', pos => {
    const p = players.get(socket.id);
    if (!p || !pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.y)) return;
    p.targetX = Math.max(0, Math.min(WIDTH, pos.x));
    p.targetY = Math.max(0, Math.min(HEIGHT, pos.y));
  });
  socket.on('disconnect', () => players.delete(socket.id));
});

setInterval(() => {
  for (const p of players.values()) {
    const dx = p.targetX - p.x, dy = p.targetY - p.y;
    const distance = Math.hypot(dx, dy) || 1;
    const speed = Math.max(1.5, 7 - radius(p.mass) * 0.035);
    const step = Math.min(distance, speed);
    p.x += dx / distance * step;
    p.y += dy / distance * step;
    p.x = Math.max(radius(p.mass), Math.min(WIDTH-radius(p.mass), p.x));
    p.y = Math.max(radius(p.mass), Math.min(HEIGHT-radius(p.mass), p.y));
  }
  // Food collection
  for (const p of players.values()) {
    const r = radius(p.mass);
    for (let i = food.length - 1; i >= 0; i--) {
      const f = food[i];
      if (Math.hypot(p.x-f.x, p.y-f.y) < r + f.r) {
        p.mass += 0.7;
        food.splice(i, 1);
        food.push(makeFood());
      }
    }
  }
  // Player eating: a cell must be meaningfully larger and close enough.
  const list = [...players.values()];
  for (let i = 0; i < list.length; i++) {
    const a = list[i]; if (!players.has(a.id)) continue;
    for (let j = i + 1; j < list.length; j++) {
      const b = list[j]; if (!players.has(b.id)) continue;
      const d = Math.hypot(a.x-b.x, a.y-b.y);
      const ra = radius(a.mass), rb = radius(b.mass);
      if (a.mass > b.mass * 1.18 && d < ra - rb * 0.25) { a.mass += b.mass * 0.75; players.delete(b.id); io.to(b.id).emit('eaten'); }
      else if (b.mass > a.mass * 1.18 && d < rb - ra * 0.25) { b.mass += a.mass * 0.75; players.delete(a.id); io.to(a.id).emit('eaten'); break; }
    }
  }
  const snapshot = [...players.values()].map(p => ({ id:p.id, name:p.name, x:p.x, y:p.y, mass:p.mass, color:p.color }));
  const leaderboard = snapshot.slice().sort((a,b) => b.mass-a.mass).slice(0,8).map(p => ({ id:p.id, name:p.name, mass:Math.floor(p.mass) }));
  io.emit('state', { players:snapshot, food, leaderboard });
}, 1000/30);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Cell Wars running at http://localhost:${PORT}`));
