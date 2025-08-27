// Single player polished canvas game
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const W = canvas.width;
const H = canvas.height;

// HUD elements
const scoreEl = document.getElementById('score');
const highEl = document.getElementById('high');
const overlay = document.getElementById('overlay');
const finalText = document.getElementById('finalText');
const restartBtn = document.getElementById('restart');
const homeBtn = document.getElementById('home');

let last = 0;
let elapsed = 0;
let gameSpeed = 4.2;
let spawnTimer = 0;
let obstacles = [];
let running = true;
let score = 0;
let high = parseInt(localStorage.getItem('gd_high_single') || '0', 10);

// player
const player = {
  x: 90,
  y: H - 60,
  size: 32,
  dy: 0,
  gravity: 0.9,
  jumpPower: -14,
  grounded: true,
  alive: true
};

highEl.textContent = high;

// background scrolling (parallax)
let bgOffset = 0;

// helper: draw spike (triangle)
function drawSpike(x, size) {
  ctx.fillStyle = '#ff4b4b';
  ctx.beginPath();
  ctx.moveTo(x, H - 16);
  ctx.lineTo(x + size / 2, H - 16 - size);
  ctx.lineTo(x + size, H - 16);
  ctx.closePath();
  ctx.fill();
}

// spawn obstacle
function spawnObstacle() {
  const size = 32 + Math.floor(Math.random() * 28); // variable size
  obstacles.push({ x: W + 40, size, passed: false });
}

// simple AABB collision vs spike bounding rectangle (works well)
function collides(p, obs) {
  const left = obs.x;
  const right = obs.x + obs.size;
  const top = H - 16 - obs.size; // top of spike (approx)
  const bottom = H - 16;         // ground line
  return (p.x < right && p.x + p.size > left && p.y + p.size > top + 6);
}

// draw player with bobbing "running" animation when grounded
function drawPlayer(t) {
  ctx.save();
  const bob = player.grounded && player.alive ? Math.sin(t * 0.02) * 3 : 0;
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(player.x + player.size/2, H - 8, player.size/1.2, 6, 0, 0, Math.PI*2);
  ctx.fill();

  // body
  ctx.fillStyle = '#00e5a8';
  ctx.fillRect(player.x, Math.round(player.y - bob), player.size, player.size);

  // small eye for personality
  ctx.fillStyle = '#012';
  ctx.fillRect(player.x + 6, Math.round(player.y - bob) + 8, 6, 6);

  ctx.restore();
}

// draw parallax ground & background
function drawBackground(t) {
  // sky gradient already; create repeating ground stripes
  bgOffset = (bgOffset - gameSpeed * 0.6) % 40;
  ctx.fillStyle = '#0f1724';
  ctx.fillRect(0, H - 40, W, 40);

  // stripes
  for (let i = bgOffset; i < W + 40; i += 40) {
    ctx.fillStyle = 'rgba(255,255,255,0.02)';
    ctx.fillRect(i, H - 40, 20, 40);
  }
}

// main loop
function loop(ts) {
  if (!last) last = ts;
  const dt = ts - last;
  last = ts;
  if (!player.alive) return;

  // update score/time
  elapsed += dt;
  spawnTimer += dt;

  // spawn obstacles at variable intervals
  if (spawnTimer > 800 + Math.random() * 700) {
    spawnObstacle();
    spawnTimer = 0;
  }

  // physics
  player.dy += player.gravity;
  player.y += player.dy;
  if (player.y + player.size >= H - 16) {
    player.y = H - 16 - player.size;
    player.dy = 0;
    player.grounded = true;
  } else {
    player.grounded = false;
  }

  // move obstacles
  for (let i = obstacles.length - 1; i >= 0; i--) {
    obstacles[i].x -= gameSpeed;
    // scoring for passing obstacles
    if (!obstacles[i].passed && obstacles[i].x + obstacles[i].size < player.x) {
      obstacles[i].passed = true;
      score += 10;
    }
    if (obstacles[i].x + obstacles[i].size < -50) obstacles.splice(i, 1);
  }

  // collision check
  for (let obs of obstacles) {
    if (collides(player, obs)) {
      endGame();
      break;
    }
  }

  // slowly ramp difficulty
  if (Math.floor(elapsed / 5000) > 0) {
    gameSpeed = 4.2 + Math.min(6.5, Math.floor(elapsed / 5000) * 0.25);
  }

  // draw
  ctx.clearRect(0, 0, W, H);
  drawBackground(elapsed);
  // draw obstacles
  for (let obs of obstacles) {
    drawSpike(obs.x, obs.size);
  }
  // player
  drawPlayer(elapsed);

  // update HUD every frame moderately
  scoreEl.textContent = score;
  last = ts;
  requestAnimationFrame(loop);
}

// end game
function endGame() {
  player.alive = false;
  // update high score
  if (score > high) {
    high = score;
    localStorage.setItem('gd_high_single', String(high));
  }
  document.getElementById('high').textContent = high;
  // show overlay
  finalText.textContent = `Your score: ${score}`;
  overlay.style.display = 'block';
}

// controls
function jump() {
  if (!player.alive) return;
  if (player.grounded) {
    player.dy = player.jumpPower;
    player.grounded = false;
  }
}

document.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    jump();
  }
});

// Restart & home
restartBtn.addEventListener('click', () => {
  // reset state
  overlay.style.display = 'none';
  obstacles = [];
  last = 0;
  elapsed = 0;
  spawnTimer = 0;
  score = 0;
  player.y = H - 60;
  player.dy = 0;
  player.grounded = true;
  player.alive = true;
  gameSpeed = 4.2;
  requestAnimationFrame(loop);
});
homeBtn.addEventListener('click', () => location.href = 'index.html');

// start
requestAnimationFrame(loop);
