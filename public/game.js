const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const socket = io();
const overlay = document.getElementById('overlay');
const death = document.getElementById('death');
const form = document.getElementById('join-form');
const nickname = document.getElementById('nickname');
let myId = null, world = {width:5000,height:5000}, players = [], food = [], leaderboard = [];
let mouse = {x:innerWidth/2,y:innerHeight/2}, camera = {x:2500,y:2500}, joined = false;
function resize(){canvas.width=innerWidth*devicePixelRatio;canvas.height=innerHeight*devicePixelRatio;ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0)}
addEventListener('resize',resize);resize();
form.addEventListener('submit',e=>{e.preventDefault();socket.emit('join',nickname.value.trim()||'Player');overlay.classList.add('hidden');joined=true});
document.getElementById('again').addEventListener('click',()=>{death.classList.add('hidden');overlay.classList.remove('hidden');joined=false;myId=null});
socket.on('joined',data=>{myId=data.id;world.width=data.width;world.height=data.height});
socket.on('state',data=>{players=data.players;food=data.food;leaderboard=data.leaderboard;document.getElementById('online').textContent=`${players.length} PLAYERS ONLINE`;const me=players.find(p=>p.id===myId);if(me)document.getElementById('mass').textContent=Math.floor(me.mass);renderLeaders()});
socket.on('eaten',()=>{const me=players.find(p=>p.id===myId);document.getElementById('final-score').textContent=`Final mass: ${me?Math.floor(me.mass):'—'}. Enter the arena again!`;death.classList.remove('hidden');joined=false;myId=null});
function renderLeaders(){const el=document.getElementById('leaders');el.innerHTML='';if(!leaderboard.length){el.innerHTML='<li class="empty">Waiting for players...</li>';return}leaderboard.forEach((p,i)=>{const li=document.createElement('li');const name=document.createElement('span');name.textContent=`${i+1}. ${p.name}${p.id===myId?' (you)':''}`;const score=document.createElement('b');score.textContent=p.mass;li.append(name,score);el.append(li)})}
addEventListener('mousemove',e=>{mouse.x=e.clientX;mouse.y=e.clientY});
function radius(mass){return Math.sqrt(mass)*4}
function drawGrid(){const left=camera.x-innerWidth/2,top=camera.y-innerHeight/2;ctx.fillStyle='#0b1224';ctx.fillRect(0,0,innerWidth,innerHeight);ctx.strokeStyle='rgba(120,160,210,.075)';ctx.lineWidth=1;const step=50;for(let x=Math.floor(left/step)*step;x<left+innerWidth;x+=step){ctx.beginPath();ctx.moveTo(x-left,0);ctx.lineTo(x-left,innerHeight);ctx.stroke()}for(let y=Math.floor(top/step)*step;y<top+innerHeight;y+=step){ctx.beginPath();ctx.moveTo(0,y-top);ctx.lineTo(innerWidth,y-top);ctx.stroke()}}
function circle(x,y,r,color,stroke='#ffffff35'){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();ctx.lineWidth=2;ctx.strokeStyle=stroke;ctx.stroke()}
function frame(){requestAnimationFrame(frame);const me=players.find(p=>p.id===myId);if(me){camera.x+=(me.x-camera.x)*.12;camera.y+=(me.y-camera.y)*.12;if(joined){const wx=camera.x+(mouse.x-innerWidth/2),wy=camera.y+(mouse.y-innerHeight/2);socket.emit('move',{x:wx,y:wy})}}drawGrid();const ox=camera.x-innerWidth/2,oy=camera.y-innerHeight/2;
// Arena boundary
ctx.strokeStyle='#38bdf866';ctx.lineWidth=5;ctx.strokeRect(-ox,-oy,world.width,world.height);
for(const f of food){const x=f.x-ox,y=f.y-oy;if(x < -15||y < -15||x>innerWidth+15||y>innerHeight+15)continue;circle(x,y,f.r,f.color,'#ffffff22')}
const visible=players.slice().sort((a,b)=>a.mass-b.mass);for(const p of visible){const x=p.x-ox,y=p.y-oy,r=radius(p.mass);if(x < -r-20||y < -r-20||x>innerWidth+r+20||y>innerHeight+r+20)continue;ctx.save();ctx.shadowColor=p.color;ctx.shadowBlur=p.id===myId?22:10;circle(x,y,r,p.color,'#ffffffaa');ctx.restore();ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff';ctx.font=`700 ${Math.max(11,Math.min(18,r*.42))}px Inter, sans-serif`;ctx.shadowColor='#0008';ctx.shadowBlur=4;ctx.fillText(p.name,x,y);ctx.shadowBlur=0}
}
frame();
