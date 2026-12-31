// ---------- cartoon environments for "Kutukan Air" (stick-figure style) ----------
const HERO_STYLE = {
  hat: 'none', cols: ['#9ea5b0', '#9ea5b0'], legCol: '#416da8', shoeCol: '#f2f0ec', belt: false,
};
const DRIVER_STYLE = {
  hat: 'none', cols: ['#c94c3d', '#c94c3d'], plaid: 'rgba(30,40,70,.38)', glasses: true, belt: false,
};
const POOR_STYLE = {
  hat: 'none', cols: ['#9e8368', '#9e8368'], legCol: '#59483b', belt: false,
};
const WOMAN_STYLE = {
  hat: 'none', cols: ['#ffffff', '#ffffff'], vest: '#ee5c98', shades: true, belt: false,
};

function drawSkyGrad(ctx, c1, c2, c3) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, c1);
  if (c3) { g.addColorStop(.55, c2); g.addColorStop(1, c3); }
  else g.addColorStop(1, c2);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

// 1. Pale sky, grey canyon cliffs, wet pebble bank & clear shallow river
function drawRiverCanyon(ctx, t) {
  drawSkyGrad(ctx, '#c8dff0', '#e4eff7', '#f5f2ea');
  drawCloud(ctx, 210 + t * 8, 220, 95, 11, .85);
  drawCloud(ctx, 840 + t * 6, 310, 80, 17, .8);

  // Grey stone cliffs left & right
  path(ctx, [[-40, 260], [290, 380], [340, 760], [200, 1120], [-40, 1180]]);
  fillStroke(ctx, '#8b929c', 7);
  path(ctx, [[1120, 220], [740, 360], [690, 740], [820, 1080], [1120, 1140]]);
  fillStroke(ctx, '#7e8690', 7);

  // Distant pale hills
  path(ctx, [[220, 820], [540, 690], [860, 820], [860, 1140], [220, 1140]]);
  fillStroke(ctx, '#aeb7c2', 6);

  // Clear blue shallow river flowing down left-center
  const rg = ctx.createLinearGradient(0, 860, 0, H);
  rg.addColorStop(0, '#5ac4eb'); rg.addColorStop(1, '#2689bf');
  path(ctx, [[320, 880], [640, 880], [580, 1340], [490, H + 40], [-40, H + 40], [-40, 1120]]);
  fillStroke(ctx, rg, 7);

  // Animated water current lines
  for (let i = 0; i < 16; i++) {
    const u = (t * .55 + i * .17) % 1;
    const ry = lerp(920, 1880, u);
    const rx = lerp(420, 180, u) + Math.sin(i * 3.1) * 140;
    line(ctx, rx - 36, ry, rx + 36, ry - 4, 5, 'rgba(255,255,255,.7)');
  }

  // Wet pebble bank on right
  path(ctx, [[610, 960], [1120, 920], [1120, H + 40], [460, H + 40], [540, 1320]]);
  fillStroke(ctx, '#a49b8f', 7);

  // Wet pebbles & smooth stones
  const R = rng(42);
  for (let i = 0; i < 24; i++) {
    const px = 560 + R() * 480, py = 1040 + R() * 780;
    ellipse(ctx, px, py, 20 + R() * 26, 12 + R() * 14, (R() - .5) * .4);
    fillStroke(ctx, i % 3 === 0 ? '#7d7872' : '#beb6aa', 4);
  }
}

// 2. Scorching yellow desert dunes under blazing sun
function drawDesert(ctx, t, wind = 1) {
  drawSkyGrad(ctx, '#f29f4b', '#f8c86a', '#fde4a6');
  // Blazing sun with pulsing halo
  const sx = 820, sy = 310;
  circle(ctx, sx, sy, 145 + Math.sin(t * 3) * 10);
  ctx.fillStyle = 'rgba(255,248,200,.35)'; ctx.fill();
  circle(ctx, sx, sy, 86); fillStroke(ctx, '#fff6c2', 7);

  // Far dunes
  path(ctx, [[-40, 980], [260, 820], [640, 920], [980, 800], [1120, 920], [1120, H + 40], [-40, H + 40]]);
  fillStroke(ctx, '#e8a84a', 7);

  // Mid sweeping dune ridge
  path(ctx, [[-40, 1140], [380, 980], [780, 1120], [1120, 1020], [1120, H + 40], [-40, H + 40]]);
  fillStroke(ctx, '#f4be5e', 7);

  // Foreground hot yellow sand slope
  path(ctx, [[-40, 1340], [320, 1260], [760, 1340], [1120, 1240], [1120, H + 40], [-40, H + 40]]);
  fillStroke(ctx, '#f9d078', 7);

  // Blowing dry sand wind streaks
  for (let i = 0; i < 24; i++) {
    const spd = (550 + (i % 5) * 140) * wind;
    const x = ((i * 197 - t * spd) % (W + 300) + (W + 300)) % (W + 300) - 150;
    const y = 420 + (i * 79) % 1350;
    line(ctx, x, y, x + 75, y - 6, 4, 'rgba(255,240,190,.65)');
  }
}

// 3. Straight desert asphalt highway + barren hills
function drawHighway(ctx, t) {
  drawSkyGrad(ctx, '#7ec4eb', '#f5d292', '#fce4b0');
  drawCloud(ctx, 250 + t * 10, 260, 90, 21, .85);
  path(ctx, [[-40, 940], [240, 810], [560, 880], [880, 790], [1120, 910], [1120, 1300], [-40, 1300]]);
  fillStroke(ctx, '#d49a56', 7);
  ctx.fillStyle = '#e8b66b'; ctx.fillRect(0, 1060, W, H - 1060);
  // Asphalt road
  rrect(ctx, -20, 1180, W + 40, 320, 0); fillStroke(ctx, '#494d58', 7);
  for (let i = 0; i < 8; i++) {
    rrect(ctx, i * 165 - 20, 1330, 95, 16, 6); fillStroke(ctx, '#ffd24c', 4);
  }
  // Dry scrub tufts
  for (const [bx, by] of [[180, 1130], [840, 1120], [320, 1590]]) {
    path(ctx, [[bx - 26, by], [bx - 16, by - 38], [bx, by - 12], [bx + 12, by - 44], [bx + 26, by]]);
    fillStroke(ctx, '#8e9650', 5);
  }
}

// 4. Car cabin interior (driver in glasses & plaid flannel!)
function drawCarCabin(ctx, t) {
  // Moving desert view outside windshield
  drawSkyGrad(ctx, '#9dd4f2', '#f7d89c', '#f5be6b');
  const shift = (t * 280) % 420;
  for (let i = -1; i < 4; i++) {
    const x = i * 420 - shift;
    path(ctx, [[x, 900], [x + 180, 760], [x + 360, 900]]);
    fillStroke(ctx, '#d49650', 6);
  }
  // Car roof & pillars
  path(ctx, [[0, 0], [W, 0], [W, 440], [920, 440], [840, 1060], [1080, 1060], [1080, H], [0, H], [0, 1060], [200, 1060], [140, 440], [0, 440]]);
  fillStroke(ctx, '#383d4a', 8);
  // Windshield frame
  rrect(ctx, 110, 410, 860, 660, 32); ctx.lineWidth = 10; ctx.strokeStyle = INK; ctx.stroke();
  // Car seats
  rrect(ctx, 120, 940, 340, 560, 48); fillStroke(ctx, '#585c6b', 7);
  rrect(ctx, 610, 940, 340, 560, 48); fillStroke(ctx, '#585c6b', 7);
  // Rearview mirror
  rrect(ctx, 430, 460, 220, 64, 18); fillStroke(ctx, '#737c8c', 6);
  // Steering wheel (left side)
  circle(ctx, 290, 1210, 125); ctx.lineWidth = 22; ctx.strokeStyle = '#25262e'; ctx.stroke();
  circle(ctx, 290, 1210, 125); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
}

// 5. Dim living room with cream fabric sofa
function drawLivingRoom(ctx) {
  drawSkyGrad(ctx, '#5a5266', '#3d3748', '#2a2433');
  // Wainscot wall & closed front door on left
  ctx.fillStyle = '#484054'; ctx.fillRect(0, 1060, W, 380);
  rrect(ctx, 60, 540, 230, 740, 8); fillStroke(ctx, '#6e4e3a', 7);
  circle(ctx, 250, 930, 14); fillStroke(ctx, '#e8c04a', 4);
  // Floor
  ctx.fillStyle = '#4a3529'; ctx.fillRect(0, 1280, W, H - 1280);
  line(ctx, 0, 1280, W, 1280, 7);
  // Cream fabric sofa
  rrect(ctx, 320, 1010, 680, 320, 38); fillStroke(ctx, '#e8dcc8', 7);
  rrect(ctx, 300, 1130, 90, 230, 26); fillStroke(ctx, '#dfd0b8', 7);
  rrect(ctx, 930, 1130, 90, 230, 26); fillStroke(ctx, '#dfd0b8', 7);
  rrect(ctx, 380, 1210, 560, 120, 24); fillStroke(ctx, '#f2e7d5', 7);
}

// 6. Warm sunlit kitchen + dark speckled granite counter + stemmed glass of ice water
function drawKitchen(ctx, t, showGlass = true, waterLvl = 0.85, rippleT = -1) {
  drawSkyGrad(ctx, '#f6dfb8', '#ebc999', '#d9b07e');
  // Sunlit window on right
  rrect(ctx, 610, 240, 380, 480, 14); fillStroke(ctx, '#fff7dc', 8);
  line(ctx, 800, 240, 800, 720, 8); line(ctx, 610, 480, 990, 480, 8);
  // Warm sunbeam
  ctx.save(); ctx.globalAlpha = .24;
  path(ctx, [[610, 240], [990, 240], [990, 720], [240, 1520], [0, 1140]]);
  ctx.fillStyle = '#fff0b8'; ctx.fill(); ctx.restore();
  // Teal cabinets on left
  rrect(ctx, 40, 220, 460, 320, 10); fillStroke(ctx, '#4f827c', 7);
  line(ctx, 270, 220, 270, 540, 6);
  // Metal faucet
  path(ctx, [[860, 1120], [860, 910], [770, 910], [770, 960]], false);
  ctx.lineWidth = 22; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.stroke();
  ctx.lineWidth = 12; ctx.strokeStyle = '#c8d2dc'; ctx.stroke();

  // Dark speckled granite counter
  rrect(ctx, -20, 1120, W + 40, H - 1100, 0); fillStroke(ctx, '#4a4e57', 8);
  const R = rng(99);
  for (let i = 0; i < 65; i++) {
    circle(ctx, R() * W, 1145 + R() * 480, 3 + R() * 5);
    ctx.fillStyle = i % 2 ? '#6e737f' : '#2d3038'; ctx.fill();
  }

  if (showGlass) drawStemmedGlass(ctx, 730, 1170, 1.0, waterLvl, rippleT, t);
}

function drawStemmedGlass(ctx, x, y, s, waterLvl, rippleT, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // Contact shadow
  ellipse(ctx, 0, 140, 92, 22); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fill();
  // Base & stem
  ellipse(ctx, 0, 134, 72, 16); fillStroke(ctx, '#d8eef8', 6);
  rrect(ctx, -11, 20, 22, 112, 6); fillStroke(ctx, '#e2f4fc', 6);
  // Clear bowl
  const bowl = () => {
    ctx.beginPath();
    ctx.moveTo(-104, -185); ctx.lineTo(104, -185);
    ctx.quadraticCurveTo(106, 25, 0, 32);
    ctx.quadraticCurveTo(-106, 25, -104, -185);
    ctx.closePath();
  };
  bowl(); ctx.fillStyle = 'rgba(225,246,255,.42)'; ctx.fill();
  if (waterLvl > .02) {
    ctx.save(); bowl(); ctx.clip();
    const wy = lerp(25, -155, clamp(waterLvl));
    ctx.fillStyle = 'rgba(92,198,242,.72)'; ctx.fillRect(-120, wy, 240, 220);
    // Ice cubes bobbing
    const bob = Math.sin(t * 2.5) * 4;
    ctx.save(); ctx.translate(-34, wy + 34 + bob); ctx.rotate(-.22);
    rrect(ctx, -28, -28, 56, 56, 10); fillStroke(ctx, 'rgba(242,252,255,.88)', 4); ctx.restore();
    ctx.save(); ctx.translate(38, wy + 44 - bob); ctx.rotate(.28);
    rrect(ctx, -26, -26, 52, 52, 10); fillStroke(ctx, 'rgba(242,252,255,.88)', 4); ctx.restore();
    if (rippleT >= 0) {
      for (let k = 0; k < 2; k++) {
        const p = (rippleT * 1.1 + k * .5) % 1;
        ellipse(ctx, 0, wy, lerp(12, 86, p), lerp(4, 14, p));
        ctx.strokeStyle = `rgba(255,255,255,${(1 - p) * .9})`; ctx.lineWidth = 4; ctx.stroke();
      }
    }
    ctx.restore();
  }
  bowl(); fillStroke(ctx, null, 7);
  // Condensation droplets on outside of glass
  for (const [dx, dy] of [[-62, -90], [-48, -40], [56, -72], [44, -22]]) {
    circle(ctx, dx, dy, 5); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fill();
  }
  ctx.restore();
}

// 7. Terracotta backyard + brown iron gate + sparkling blue swimming pool
function drawPoolYard(ctx, t, vortex = 0) {
  drawSkyGrad(ctx, '#7ecbf2', '#bde8fa', '#e5f6fc');
  // Warm house wall & brown iron side gate on top-left
  rrect(ctx, -20, 220, 560, 460, 0); fillStroke(ctx, '#ebd4b0', 7);
  rrect(ctx, 320, 350, 180, 330, 8); fillStroke(ctx, '#6e452c', 7);
  for (let i = 1; i < 5; i++) line(ctx, 320 + i * 36, 350, 320 + i * 36, 680, 5);
  // Lush green trees
  for (const [tx, ty, tr] of [[720, 380, 130], [940, 430, 120], [120, 270, 110]]) {
    circle(ctx, tx, ty, tr); fillStroke(ctx, '#4da352', 7);
    circle(ctx, tx - 24, ty - 22, tr * .65); ctx.fillStyle = '#6ec26b'; ctx.fill();
  }
  // Terracotta paved patio
  rrect(ctx, -20, 660, W + 40, H - 640, 0); fillStroke(ctx, '#cf7d52', 7);
  ctx.strokeStyle = 'rgba(95,44,20,.32)'; ctx.lineWidth = 4;
  for (let y = 660; y < H; y += 95) line(ctx, 0, y, W, y, 3, 'rgba(95,44,20,.3)');
  for (let x = 0; x < W; x += 95) line(ctx, x, 660, x, H, 3, 'rgba(95,44,20,.3)');

  // Sparkling rectangular swimming pool
  rrect(ctx, 130, 860, 820, 680, 26); fillStroke(ctx, '#f0e4cc', 7);
  rrect(ctx, 165, 895, 750, 610, 16); fillStroke(ctx, '#33b5e5', 7);
  ctx.save(); rrect(ctx, 165, 895, 750, 610, 16); ctx.clip();
  for (let i = 0; i < 12; i++) {
    ellipse(ctx, 260 + (i * 137) % 580 + Math.sin(t * 2 + i) * 14, 960 + (i * 97) % 480, 48, 22);
    ctx.strokeStyle = 'rgba(220,248,255,.55)'; ctx.lineWidth = 4; ctx.stroke();
  }
  if (vortex > .01) {
    const rMax = lerp(40, 460, easeOut(vortex));
    circle(ctx, 540, 1200, rMax); fillStroke(ctx, '#ebb25c', 6);
    for (let k = 0; k < 6; k++) {
      ctx.beginPath();
      for (let s = 0; s <= 18; s++) {
        const u = s / 18, r = lerp(rMax * .9, 14, u), a = t * 6 + k * (TAU / 6) + u * 3.8;
        s ? ctx.lineTo(540 + Math.cos(a) * r, 1200 + Math.sin(a) * r) : ctx.moveTo(540 + Math.cos(a) * r, 1200 + Math.sin(a) * r);
      }
      ctx.strokeStyle = k % 2 ? '#fff0c2' : '#b86c22'; ctx.lineWidth = 10 * vortex; ctx.stroke();
    }
  }
  ctx.restore();
}

// 8. Golden-hour cream brick wall, red-curb sidewalk, tall palm trees
function drawCityStreet(ctx, t, sepia = false) {
  drawSkyGrad(ctx, sepia ? '#9a846b' : '#f0a663', sepia ? '#bfa98d' : '#f7cf8e', sepia ? '#d9c6ad' : '#fce8bd');
  // Tall palm trees in background
  for (const [px, ps] of [[860, 1.0], [680, .72]]) {
    const sway = Math.sin(t * 1.6 + px) * 10;
    line(ctx, px, 1280, px + sway, 1280 - 760 * ps, 28 * ps, sepia ? '#78624b' : '#8f5e34');
    const tx = px + sway, ty = 1280 - 760 * ps;
    for (const ang of [-2.6, -2.0, -1.3, -.5, .2, 2.5]) {
      ctx.beginPath(); ctx.moveTo(tx, ty);
      ctx.quadraticCurveTo(tx + Math.cos(ang) * 120 * ps, ty + Math.sin(ang) * 90 * ps - 25, tx + Math.cos(ang) * 230 * ps, ty + Math.sin(ang) * 180 * ps + 45);
      ctx.lineWidth = 16 * ps; ctx.strokeStyle = sepia ? '#646e52' : '#4d823e'; ctx.lineCap = 'round'; ctx.stroke();
    }
  }
  // Cream brick wall on left
  path(ctx, [[-20, 120], [450, 290], [450, 1290], [-20, 1480]]);
  fillStroke(ctx, sepia ? '#b8a48c' : '#e3cdb0', 7);
  for (let r = 0; r < 14; r++) line(ctx, 0, 200 + r * 86, 450, 340 + r * 68, 3, 'rgba(90,65,45,.28)');

  // Sidewalk & red curb + road
  path(ctx, [[-20, 1480], [450, 1290], [W + 20, 1290], [W + 20, H + 20], [-20, H + 20]]);
  fillStroke(ctx, sepia ? '#c4b199' : '#e0c6a4', 7);
  // Red curb stripe along right sidewalk edge
  path(ctx, [[740, 1290], [830, 1290], [1080, 1740], [970, 1740]]);
  fillStroke(ctx, sepia ? '#9c5c54' : '#d6453a', 6);
  // Asphalt road right of curb
  path(ctx, [[830, 1290], [W + 20, 1290], [W + 20, 1740], [1080, 1740]]);
  fillStroke(ctx, '#585c66', 6);
}

// Small dark-furred dog on leash
function drawDarkDog(ctx, x, y, s, flip, phase, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * flip, s);
  const s1 = Math.sin(phase) * 14, s2 = Math.sin(phase + Math.PI) * 14;
  ellipse(ctx, 0, 44, 42, 10); ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fill();
  line(ctx, -22, 16, -24 + s1, 44, 9); line(ctx, -10, 16, -8 + s2, 44, 9);
  line(ctx, 16, 16, 14 + s2, 44, 9); line(ctx, 26, 16, 28 + s1, 44, 9);
  // Wagging tail
  const wag = Math.sin(t * 14) * 10;
  ctx.beginPath(); ctx.moveTo(-34, 4); ctx.quadraticCurveTo(-48, -12 + wag, -40, -22 + wag);
  ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke();
  rrect(ctx, -36, -10, 68, 30, 14); fillStroke(ctx, '#383034', 6);
  circle(ctx, 34, -12, 18); fillStroke(ctx, '#383034', 6);
  ellipse(ctx, 24, -20, 7, 12, -.35); fillStroke(ctx, '#262024', 5);
  circle(ctx, 41, -15, 3.5); ctx.fillStyle = '#fff'; ctx.fill();
  line(ctx, 20, -2, 32, 6, 6, '#ee5c98');
  ctx.restore();
}

function drawWhiteSedan(ctx, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  path(ctx, [[-170, 35], [-165, -16], [-95, -22], [-50, -82], [66, -82], [116, -20], [174, -10], [180, 35]]);
  fillStroke(ctx, '#f2efe9', 7);
  path(ctx, [[-76, -22], [-42, -68], [58, -68], [92, -22]]); fillStroke(ctx, '#9ad0eb', 5);
  for (const wx of [-102, 102]) { circle(ctx, wx, 38, 32); fillStroke(ctx, '#2b2c33', 6); circle(ctx, wx, 38, 14); fillStroke(ctx, '#cfd4dc', 4); }
  ctx.restore();
}
