// ============================================================================
// KETIKA KAMU MINUM — 2.5D Living Stickman Characters in REAL 3D Worlds
// 1080x1920 (9:16) @ 30fps | Duration: 64.5s | 16 Animated Shots
// Real Three.js 3D worlds + real-time soft shadows + atmospheric fog +
// dynamic 2.5D white-outlined stickman characters + 3D particles + captions!
// ============================================================================
(() => {
  const T = window.THREE;
  const W = 1080, H = 1920, FPS = 30, DURATION = 64.5;

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, u) => a + (b - a) * u;
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
  const easeOut = (u) => 1 - Math.pow(1 - clamp(u), 3);
  const backOut = (t) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123; return x - Math.floor(x); }

  function makeTex(w, h, fn) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    fn(c.getContext("2d"), w, h);
    const tx = new T.CanvasTexture(c);
    tx.anisotropy = 4;
    return tx;
  }

  // ==========================================================================
  // THREE.JS RENDERER, LIGHTING & SOFT SHADOWS
  // ==========================================================================
  const glCanvas = document.getElementById("c");
  const renderer = new T.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(W, H, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputEncoding = T.sRGBEncoding;

  const sc = new T.Scene();
  const cam = new T.PerspectiveCamera(42, W / H, 0.1, 120);

  // Warm sun directional light casting real 3D soft shadows + sky/ground hemisphere fill
  const hemi = new T.HemisphereLight(0xfff4e0, 0x8a6d56, 0.78);
  sc.add(hemi);

  const sun = new T.DirectionalLight(0xffe6bd, 0.92);
  sun.position.set(8, 14, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.width = 1024;
  sun.shadow.mapSize.height = 1024;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 42;
  const dCam = 10;
  sun.shadow.camera.left = -dCam; sun.shadow.camera.right = dCam;
  sun.shadow.camera.top = dCam; sun.shadow.camera.bottom = -dCam;
  sun.shadow.bias = -0.0008;
  sc.add(sun);

  // ==========================================================================
  // BUILD ALL 6 REAL 3D WORLDS (With painted textures + 3D geometry + shadows!)
  // ==========================================================================
  const box = (w, h, d, col, opts = {}) => {
    const m = new T.Mesh(
      new T.BoxGeometry(w, h, d),
      new T.MeshLambertMaterial({ color: col, ...opts })
    );
    m.castShadow = opts.cast !== false;
    m.receiveShadow = opts.recv !== false;
    return m;
  };

  // --- WORLD 1: 3D RIVER CANYON & WET PEBBLE BANK ---
  const wRiver = new T.Group();
  sc.add(wRiver);
  {
    const pebTex = makeTex(512, 512, (x, w, h) => {
      x.fillStyle = "#a69c8e"; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 180; i++) {
        x.fillStyle = i % 3 === 0 ? "#857d72" : i % 3 === 1 ? "#bfb6a8" : "#6c665f";
        x.beginPath();
        x.ellipse(hash(i * 2.1) * w, hash(i * 4.3) * h, 8 + hash(i * 6.7) * 18, 5 + hash(i * 8.1) * 12, hash(i) * 3, 0, Math.PI * 2);
        x.fill();
      }
    });
    pebTex.wrapS = pebTex.wrapT = T.RepeatWrapping; pebTex.repeat.set(6, 6);
    const bank = new T.Mesh(new T.PlaneGeometry(30, 30), new T.MeshLambertMaterial({ map: pebTex }));
    bank.rotation.x = -Math.PI / 2; bank.receiveShadow = true;
    wRiver.add(bank);

    // Grey 3D canyon rock cliffs on left & right
    const cliffMat = new T.MeshLambertMaterial({ color: 0x878f99 });
    [[-6.5, 4.5, -6, 6, 10, 14], [7.2, 5, -7, 6.5, 11, 14], [-5.2, 2.2, -13, 8, 6, 5], [4.8, 2.6, -14, 9, 7, 5]].forEach(([x, y, z, sx, sy, sz]) => {
      const c = new T.Mesh(new T.DodecahedronGeometry(1, 0), cliffMat);
      c.position.set(x, y * 0.5, z); c.scale.set(sx * 0.5, sy * 0.5, sz * 0.5);
      c.castShadow = true; c.receiveShadow = true;
      wRiver.add(c);
    });
  }
  const riverTex = makeTex(256, 512, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, "#2474a6"); g.addColorStop(0.5, "#5ac8ed"); g.addColorStop(1, "#2a84b8");
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.strokeStyle = "rgba(255,255,255,0.65)"; x.lineWidth = 4;
    for (let i = 0; i < 34; i++) {
      const rx = hash(i * 3.1) * (w - 30) + 15, ry = hash(i * 5.7) * h;
      x.beginPath(); x.moveTo(rx, ry); x.lineTo(rx, ry + 34); x.stroke();
    }
  });
  riverTex.wrapS = riverTex.wrapT = T.RepeatWrapping;
  const riverPlane = new T.Mesh(
    new T.PlaneGeometry(4.2, 32),
    new T.MeshLambertMaterial({ map: riverTex, transparent: true, opacity: 0.92 })
  );
  riverPlane.rotation.x = -Math.PI / 2; riverPlane.position.set(-2.3, 0.04, -3); riverPlane.receiveShadow = true;
  wRiver.add(riverPlane);

  // --- WORLD 2: 3D SCORCHING YELLOW DESERT DUNES ---
  const wDesert = new T.Group();
  sc.add(wDesert);
  {
    const dGeo = new T.PlaneGeometry(44, 44, 42, 42);
    dGeo.rotateX(-Math.PI / 2);
    const pos = dGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i), pz = pos.getZ(i);
      const flat = ease(seg(Math.hypot(px, pz), 1.4, 5.2));
      pos.setY(i, (Math.sin(px * 0.34 + pz * 0.2) * 0.95 + Math.cos(pz * 0.28) * 0.65) * flat);
    }
    dGeo.computeVertexNormals();
    const dune = new T.Mesh(dGeo, new T.MeshLambertMaterial({ color: 0xf0b85c }));
    dune.receiveShadow = true;
    wDesert.add(dune);

    // Distant sandstone mesas
    const mesaMat = new T.MeshLambertMaterial({ color: 0xc97b42 });
    [[-9, 3, -15, 5, 6], [8.5, 3.5, -17, 6, 7], [0, 2.2, -20, 7, 4.5]].forEach(([x, y, z, r, h]) => {
      const m = new T.Mesh(new T.CylinderGeometry(r * 0.6, r, h, 7), mesaMat);
      m.position.set(x, h * 0.4, z); m.receiveShadow = true;
      wDesert.add(m);
    });
  }

  // --- WORLD 3: 3D DESERT HIGHWAY & SEDAN CAR ---
  const wHighway = new T.Group();
  sc.add(wHighway);
  {
    const sand = new T.Mesh(new T.PlaneGeometry(50, 40), new T.MeshLambertMaterial({ color: 0xe6af60 }));
    sand.rotation.x = -Math.PI / 2; sand.receiveShadow = true; wHighway.add(sand);
    const rdTex = makeTex(512, 128, (x, w, h) => {
      x.fillStyle = "#3f424d"; x.fillRect(0, 0, w, h);
      x.fillStyle = "#ffd24c";
      for (let i = 0; i < 6; i++) x.fillRect(i * 90 + 10, h * 0.46, 52, 8);
    });
    rdTex.wrapS = T.RepeatWrapping; rdTex.repeat.set(7, 1);
    const road = new T.Mesh(new T.PlaneGeometry(46, 3.4), new T.MeshLambertMaterial({ map: rdTex }));
    road.rotation.x = -Math.PI / 2; road.position.set(0, 0.03, 1.0); road.receiveShadow = true;
    wHighway.add(road);

    // 3D Cacti
    const cacMat = new T.MeshLambertMaterial({ color: 0x5c8549 });
    [[-3.8, -2.2], [2.9, -2.6], [6.4, -3.2]].forEach(([cx, cz]) => {
      const g = new T.Group(); g.position.set(cx, 0, cz);
      const tr = new T.Mesh(new T.CapsuleGeometry(0.16, 1.4, 6, 10), cacMat); tr.position.y = 0.8; tr.castShadow = true;
      const ar = new T.Mesh(new T.CapsuleGeometry(0.11, 0.6, 6, 10), cacMat); ar.position.set(0.32, 0.9, 0); ar.rotation.z = -0.4; ar.castShadow = true;
      g.add(tr, ar); wHighway.add(g);
    });
  }
  // 3D White Sedan (reused in Highway & City!)
  function buildSedan3D(col = 0xf4f1ea) {
    const G = new T.Group();
    const body = box(2.8, 0.6, 1.35, col); body.position.y = 0.54;
    const cabin = box(1.45, 0.52, 1.2, col); cabin.position.set(-0.1, 1.06, 0);
    const win = box(1.26, 0.36, 1.24, 0x9cd4ed, { cast: false }); win.position.set(-0.1, 1.06, 0);
    const hl = box(0.08, 0.14, 1.05, 0xffe896, { cast: false }); hl.position.set(1.4, 0.56, 0);
    G.add(body, cabin, win, hl);
    for (const wx of [-0.85, 0.85]) for (const wz of [-0.68, 0.68]) {
      const w = new T.Mesh(new T.CylinderGeometry(0.29, 0.29, 0.18, 18), new T.MeshLambertMaterial({ color: 0x202229 }));
      w.rotation.x = Math.PI / 2; w.position.set(wx, 0.29, wz); w.castShadow = true; G.add(w);
    }
    return G;
  }
  const roadCar = buildSedan3D(0x2f8f8f);
  wHighway.add(roadCar);

  // --- WORLD 4: 3D LIVING ROOM (Cream Sofa) & WARM KITCHEN (Granite + Stemmed Ice Glass!) ---
  const wRoom = new T.Group();
  sc.add(wRoom);
  {
    const floor = new T.Mesh(new T.PlaneGeometry(16, 16), new T.MeshLambertMaterial({ color: 0x5c4334 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; wRoom.add(floor);
    const wall = box(14, 7, 0.3, 0x4b4259, { cast: false }); wall.position.set(0, 3.5, -2.5); wRoom.add(wall);
    // Cream fabric 3D sofa
    const seat = box(3.2, 0.52, 1.15, 0xebe0cc); seat.position.set(0.3, 0.42, -1.4);
    const back = box(3.2, 0.88, 0.32, 0xe0d2ba); back.position.set(0.3, 0.96, -1.85);
    const armL = box(0.32, 0.72, 1.15, 0xdfd0b8); armL.position.set(-1.25, 0.62, -1.4);
    const armR = box(0.32, 0.72, 1.15, 0xdfd0b8); armR.position.set(1.85, 0.62, -1.4);
    wRoom.add(seat, back, armL, armR);
  }

  const wKitchen = new T.Group();
  sc.add(wKitchen);
  {
    const wallTex = makeTex(1024, 640, (x, w, h) => {
      x.fillStyle = "#f2dec0"; x.fillRect(0, 0, w, h);
      const cols = ["#4c7c8a", "#c97d4b", "#e8c488", "#5e8b78", "#b85c44"];
      for (let r = 0; r < 5; r++) for (let c = 0; c < 18; c++) {
        x.fillStyle = cols[(r * 5 + c * 3) % cols.length];
        x.fillRect(c * 58, 260 + r * 58, 54, 54);
      }
      x.fillStyle = "#487673"; x.fillRect(0, 0, 560, 250);
      x.fillStyle = "#fff6d8"; x.fillRect(620, 24, 360, 360);
      x.strokeStyle = "#8a5a32"; x.lineWidth = 16; x.strokeRect(620, 24, 360, 360);
    });
    const kWall = new T.Mesh(new T.PlaneGeometry(11, 6.8), new T.MeshLambertMaterial({ map: wallTex }));
    kWall.position.set(0, 3.2, -2.5); kWall.receiveShadow = true; wKitchen.add(kWall);
    const kFloor = new T.Mesh(new T.PlaneGeometry(14, 14), new T.MeshLambertMaterial({ color: 0x704a34 }));
    kFloor.rotation.x = -Math.PI / 2; kFloor.receiveShadow = true; wKitchen.add(kFloor);

    // Dark speckled 3D granite counter
    const granTex = makeTex(512, 256, (x, w, h) => {
      x.fillStyle = "#484c54"; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 420; i++) {
        x.fillStyle = i % 2 ? "#6d727e" : "#2c2f36";
        x.fillRect(hash(i * 1.9) * w, hash(i * 3.7) * h, 4, 4);
      }
    });
    const counter = new T.Mesh(new T.BoxGeometry(3.8, 0.14, 1.35), new T.MeshLambertMaterial({ map: granTex }));
    counter.position.set(0.2, 0.92, 0.35); counter.castShadow = true; counter.receiveShadow = true;
    const base = box(3.5, 0.88, 1.15, 0x3b4d4c); base.position.set(0.2, 0.44, 0.35);
    wKitchen.add(counter, base);

    // Metal faucet
    const fM = new T.MeshLambertMaterial({ color: 0xc2ccd6 });
    const fp = new T.Mesh(new T.CylinderGeometry(0.032, 0.036, 0.45, 12), fM); fp.position.set(1.35, 1.2, -0.05);
    const fs = new T.Mesh(new T.CylinderGeometry(0.026, 0.026, 0.28, 12), fM); fs.rotation.z = Math.PI / 2; fs.position.set(1.22, 1.42, -0.05);
    wKitchen.add(fp, fs);
  }
  // Translucent 3D Stemmed Glass with floating 3D ice cubes!
  const kGlass = new T.Group();
  kGlass.position.set(0.68, 0.99, 0.48);
  const gMat = new T.MeshPhongMaterial({ color: 0xdcf4ff, transparent: true, opacity: 0.42, shininess: 90, side: T.DoubleSide });
  const gFoot = new T.Mesh(new T.CylinderGeometry(0.14, 0.15, 0.02, 22), gMat); gFoot.position.y = 0.01;
  const gStem = new T.Mesh(new T.CylinderGeometry(0.024, 0.024, 0.18, 14), gMat); gStem.position.y = 0.10;
  const gBowl = new T.Mesh(new T.CylinderGeometry(0.19, 0.14, 0.34, 24, 1, true), gMat); gBowl.position.y = 0.36;
  const gWater = new T.Mesh(new T.CylinderGeometry(0.175, 0.13, 0.28, 22), new T.MeshPhongMaterial({ color: 0x64c8f0, transparent: true, opacity: 0.72, shininess: 60 }));
  gWater.position.y = 0.34;
  const iceMat = new T.MeshPhongMaterial({ color: 0xf0fbff, transparent: true, opacity: 0.88, shininess: 100 });
  const ice1 = new T.Mesh(new T.BoxGeometry(0.10, 0.10, 0.10), iceMat); ice1.position.set(-0.05, 0.43, 0.02); ice1.rotation.set(0.3, 0.4, 0.2);
  const ice2 = new T.Mesh(new T.BoxGeometry(0.09, 0.09, 0.09), iceMat); ice2.position.set(0.05, 0.41, -0.03); ice2.rotation.set(-0.2, 0.7, 0.4);
  kGlass.add(gFoot, gStem, gWater, ice1, ice2, gBowl);
  wKitchen.add(kGlass);

  // --- WORLD 5: 3D TERRACOTTA BACKYARD + BROWN IRON GATE + SWIMMING POOL -> SAND VORTEX ---
  const wPool = new T.Group();
  sc.add(wPool);
  {
    const tileTex = makeTex(512, 512, (x, w, h) => {
      x.fillStyle = "#cc7b50"; x.fillRect(0, 0, w, h);
      x.strokeStyle = "rgba(85,40,18,0.38)"; x.lineWidth = 4;
      for (let i = 0; i <= 8; i++) {
        x.beginPath(); x.moveTo(0, i * 64); x.lineTo(w, i * 64); x.stroke();
        x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, h); x.stroke();
      }
    });
    tileTex.wrapS = tileTex.wrapT = T.RepeatWrapping; tileTex.repeat.set(6, 6);
    const patio = new T.Mesh(new T.PlaneGeometry(26, 26), new T.MeshLambertMaterial({ map: tileTex }));
    patio.rotation.x = -Math.PI / 2; patio.receiveShadow = true; wPool.add(patio);

    // Warm backyard house wall + brown iron side gate
    const hWall = box(10, 4.5, 0.4, 0xebd5b2); hWall.position.set(-2.5, 2.25, -4.6); wPool.add(hWall);
    const gate = box(1.8, 2.6, 0.14, 0x6b4128); gate.position.set(1.2, 1.3, -4.35); wPool.add(gate);

    // Lush green 3D trees
    const treeM = new T.MeshLambertMaterial({ color: 0x4b994f });
    [[-4.2, -3.5], [4.2, -3.4], [-4.5, 2.8], [4.4, 2.6]].forEach(([tx, tz]) => {
      const tr = new T.Mesh(new T.SphereGeometry(1.15, 14, 12), treeM);
      tr.position.set(tx, 1.1, tz); tr.castShadow = true; wPool.add(tr);
    });

    // Pool coping border & sparkling blue water
    const coping = box(5.0, 0.12, 6.4, 0xede0c8); coping.position.set(0, 0.05, 0); wPool.add(coping);
    const poolW = new T.Mesh(new T.PlaneGeometry(4.4, 5.8), new T.MeshPhongMaterial({ color: 0x2fb4e0, shininess: 80 }));
    poolW.rotation.x = -Math.PI / 2; poolW.position.set(0, 0.125, 0); poolW.receiveShadow = true;
    wPool.add(poolW);
  }
  const vortexTex = makeTex(512, 512, (x, w, h) => {
    const cx = w / 2, cy = h / 2;
    const g = x.createRadialGradient(cx, cy, 12, cx, cy, w * 0.48);
    g.addColorStop(0, "#381e09"); g.addColorStop(0.22, "#9a5a20"); g.addColorStop(0.62, "#ebb460"); g.addColorStop(1, "rgba(245,204,132,0)");
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let k = 0; k < 8; k++) {
      x.strokeStyle = k % 2 ? "rgba(255,235,180,0.8)" : "rgba(165,96,32,0.75)"; x.lineWidth = 14;
      x.beginPath();
      for (let s = 0; s <= 24; s++) {
        const u = s / 24, r = lerp(225, 12, u), a = k * (Math.PI / 4) + u * 4.2;
        s ? x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) : x.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
      x.stroke();
    }
  });
  const poolVortex = new T.Mesh(
    new T.CircleGeometry(2.6, 36),
    new T.MeshBasicMaterial({ map: vortexTex, transparent: true })
  );
  poolVortex.rotation.x = -Math.PI / 2; poolVortex.position.set(0, 0.145, 0);
  wPool.add(poolVortex);

  // --- WORLD 6: 3D GOLDEN-HOUR CREAM BRICK STREET + RED CURB + PALM TREES ---
  const wCity = new T.Group();
  sc.add(wCity);
  {
    const brickTex = makeTex(1024, 512, (x, w, h) => {
      x.fillStyle = "#e0caa8"; x.fillRect(0, 0, w, h);
      x.strokeStyle = "rgba(105,78,52,0.28)"; x.lineWidth = 4;
      for (let r = 0; r < 16; r++) {
        x.beginPath(); x.moveTo(0, r * 32); x.lineTo(w, r * 32); x.stroke();
        for (let c = 0; c < 14; c++) {
          const ox = (r % 2) * 36 + c * 74;
          x.beginPath(); x.moveTo(ox, r * 32); x.lineTo(ox, (r + 1) * 32); x.stroke();
        }
      }
      x.fillStyle = "#2e5c5a"; x.fillRect(580, 180, 150, 332);
      x.strokeStyle = "#4a3322"; x.lineWidth = 10; x.strokeRect(580, 180, 150, 332);
    });
    const wall = new T.Mesh(new T.BoxGeometry(20, 6.8, 0.4), new T.MeshLambertMaterial({ map: brickTex }));
    wall.position.set(0, 3.4, -1.7); wall.receiveShadow = true; wCity.add(wall);

    const sidewalk = new T.Mesh(new T.PlaneGeometry(26, 16), new T.MeshLambertMaterial({ color: 0xdec29b }));
    sidewalk.rotation.x = -Math.PI / 2; sidewalk.receiveShadow = true; wCity.add(sidewalk);

    // Red-painted curb + asphalt street in foreground
    const curb = box(26, 0.16, 0.35, 0xd4463b); curb.position.set(0, 0.08, 2.05); wCity.add(curb);
    const street = new T.Mesh(new T.PlaneGeometry(26, 8), new T.MeshLambertMaterial({ color: 0x4b4e57 }));
    street.rotation.x = -Math.PI / 2; street.position.set(0, 0.01, 6.2); street.receiveShadow = true; wCity.add(street);

    // 3D Swaying Palm Trees
    const trunkM = new T.MeshLambertMaterial({ color: 0x8a5b32 });
    const frondM = new T.MeshLambertMaterial({ color: 0x4c823c });
    [[3.0, -0.4], [5.8, -0.6], [-4.2, -0.5]].forEach(([px, pz]) => {
      const p = new T.Group(); p.position.set(px, 0, pz);
      const tr = new T.Mesh(new T.CylinderGeometry(0.11, 0.18, 4.8, 10), trunkM); tr.position.y = 2.4; tr.castShadow = true; p.add(tr);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const fr = new T.Mesh(new T.ConeGeometry(0.36, 2.1, 5), frondM);
        fr.position.set(Math.cos(a) * 0.8, 4.7, Math.sin(a) * 0.8);
        fr.rotation.z = -Math.cos(a) * 1.15; fr.rotation.x = Math.sin(a) * 1.15; fr.castShadow = true;
        p.add(fr);
      }
      wCity.add(p);
    });
  }
  const citySedan = buildSedan3D(0xf5f2eb);
  wCity.add(citySedan);

  // ==========================================================================
  // 2.5D LIVING CHARACTERS & 3D PARTICLE CLOUD
  // ==========================================================================
  const hero = new window.SpriteChar(sc, 2.05);
  const driver = new window.SpriteChar(sc, 2.0);
  const poor = new window.SpriteChar(sc, 2.0);
  const woman = new window.SpriteChar(sc, 1.98);
  const dog = new window.SpriteDog(sc, 0.92);

  const leashGeo = new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]);
  const leash = new T.Line(leashGeo, new T.LineBasicMaterial({ color: 0x16141a }));
  sc.add(leash);

  // 3D Instanced Sand / Water / Golden Curse Particles
  const pCount = 90;
  const pMat = new T.MeshBasicMaterial({ color: 0xf2bf66 });
  const pMesh = new T.InstancedMesh(new T.SphereGeometry(0.055, 6, 5), pMat, pCount);
  pMesh.frustumCulled = false;
  sc.add(pMesh);
  const pDummy = new T.Object3D();
  function clearParticles() {
    for (let i = 0; i < pCount; i++) { pDummy.position.set(0, -50, 0); pDummy.scale.setScalar(0.001); pDummy.updateMatrix(); pMesh.setMatrixAt(i, pDummy.matrix); }
    pMesh.instanceMatrix.needsUpdate = true;
  }

  // ==========================================================================
  // 2D OVERLAY HUD: 1-2 WORD POPPINS CAPTIONS + WHIP FLASH + WARM GRADE
  // ==========================================================================
  const hud = document.getElementById("hud");
  const hctx = hud.getContext("2d");

  const CHUNKS = (() => {
    const ch = []; let cur = null;
    WORDS.forEach((w, i) => {
      const prev = WORDS[i - 1];
      const brk = !cur || cur.words.length >= 2 || (cur.text + " " + w.w).length > 13 || /[.,?!]$/.test(prev ? prev.w : "") || (prev && prev.line !== w.line);
      if (brk) { cur = { words: [w], text: w.w, s: w.s, e: w.e }; ch.push(cur); }
      else { cur.words.push(w); cur.text += " " + w.w; cur.e = w.e; }
    });
    ch.forEach((c, i) => { const n = ch[i + 1]; c.e = n && n.s - c.e < 0.5 ? n.s : c.e + 0.25; });
    return ch;
  })();
  const capText = (s) => s.toLowerCase().replace(/[-\u2013\u2014]/g, " ").replace(/[^\p{L}\p{N}% ]/gu, "").replace(/\s+/g, " ").trim();

  function drawHud(t, isFlashback) {
    hctx.clearRect(0, 0, W, H);

    // Subtle warm sepia memory tint during flashback
    if (isFlashback) {
      hctx.fillStyle = "rgba(110, 72, 34, 0.28)";
      hctx.fillRect(0, 0, W, H);
      hctx.save();
      hctx.fillStyle = "rgba(24, 18, 14, 0.78)";
      hctx.beginPath(); hctx.roundRect(W * 0.5 - 165, 130, 330, 58, 29); hctx.fill();
      hctx.fillStyle = "#ffd166"; hctx.font = "700 28px Poppins, sans-serif";
      hctx.textAlign = "center"; hctx.textBaseline = "middle";
      hctx.fillText("ingatan lalu", W * 0.5, 159);
      hctx.restore();
    }

    // Sandstorm teleport flashes
    for (const [tc, hd] of [[2.05, 0.28], [10.95, 0.28], [40.4, 0.30], [42.65, 0.32]]) {
      const d = Math.abs(t - tc);
      if (d < hd) {
        const p = Math.pow(Math.cos((d / hd) * Math.PI * 0.5), 2);
        hctx.fillStyle = `rgba(242, 194, 108, ${(p * 0.90).toFixed(3)})`;
        hctx.fillRect(0, 0, W, H);
      }
    }

    // Soft cinema vignette
    const vg = hctx.createRadialGradient(W * 0.5, H * 0.48, 460, W * 0.5, H * 0.5, 1220);
    vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(14, 10, 18, 0.32)");
    hctx.fillStyle = vg; hctx.fillRect(0, 0, W, H);

    // Intro/outro fade
    const fade = Math.max(1 - seg(t, 0, 0.4), seg(t, DURATION - 0.6, DURATION));
    if (fade > 0.005) { hctx.fillStyle = `rgba(10,10,14,${fade.toFixed(3)})`; hctx.fillRect(0, 0, W, H); }

    // 1-2 word lowercase Poppins Bold captions
    const c = CHUNKS.find((c) => t >= c.s && t < c.e);
    if (!c) return;
    const k = clamp((t - c.s) / 0.1);
    const scVal = 0.84 + 0.16 * backOut(k);
    hctx.save();
    hctx.translate(W * 0.5, 1420);
    hctx.scale(scVal, scVal);
    hctx.font = "700 72px Poppins, 'DejaVu Sans', sans-serif";
    hctx.textAlign = "center"; hctx.textBaseline = "middle";
    hctx.shadowColor = "rgba(0,0,0,0.58)"; hctx.shadowBlur = 18; hctx.shadowOffsetY = 5;
    hctx.lineWidth = 14; hctx.strokeStyle = "#18141a"; hctx.lineJoin = "round";
    hctx.strokeText(capText(c.text), 0, 0);
    hctx.shadowColor = "transparent";
    hctx.fillStyle = "#fff8eb";
    hctx.fillText(capText(c.text), 0, 0);
    hctx.restore();
  }

  // ==========================================================================
  // MAIN 16-SHOT 2.5D CHOREOGRAPHY: window.renderAt(t)
  // ==========================================================================
  function renderScene(t) {
    t = clamp(Number(t) || 0, 0, DURATION);

    wRiver.visible = wDesert.visible = wHighway.visible = wRoom.visible = wKitchen.visible = wPool.visible = wCity.visible = false;
    hero.setVisible(true);
    driver.setVisible(false);
    poor.setVisible(false);
    woman.setVisible(false);
    dog.setVisible(false);
    leash.visible = false;
    clearParticles();

    let camPos = [0, 1.8, 5.2], camLook = [0, 1.0, 0], fov = 42, isFlashback = false;
    sc.background = new T.Color(0xc9e2f2);
    sc.fog = new T.FogExp2(0xd8e8f2, 0.022);

    // SHOT 1 (0.00 - 2.05): Prone on wet pebbles by 3D canyon river, lips touching water
    if (t < 2.05) {
      wRiver.visible = true;
      riverTex.offset.y = -t * 0.55;
      const dip = ease(seg(t, 0.2, 1.65));
      hero.setTransform(0.35, 0.02, 0, 0.2, 1.0);
      hero.update({ facing: -1, pose: "prone", lean: lerp(0.55, 0.85, dip), expr: dip > 0.6 ? "drink" : "exhausted", t, sweat: 1 });
      camPos = [lerp(1.4, 0.7, t / 2.05), lerp(1.85, 1.35, t / 2.05), lerp(4.6, 3.6, t / 2.05)];
      camLook = [-0.25, 0.75, 0];
    }

    // SHOT 2 (2.05 - 6.90): Teleported onto 3D yellow desert dunes, spitting 3D sand particles!
    else if (t < 6.90) {
      wDesert.visible = true;
      sc.background = new T.Color(0xf6c46a);
      sc.fog = new T.FogExp2(0xf5c874, 0.026);
      const u = seg(t, 2.05, 6.90);
      const spit = seg(t, 4.2, 4.65);
      const hy = lerp(1.4, 0.0, easeOut(seg(t, 2.05, 2.55)));
      hero.setTransform(0.2, hy, 0, -0.25, 1.05);
      hero.update({ facing: -1, pose: "kneel", lean: lerp(0.25, 0.42, spit), expr: spit > 0.2 ? "spit" : "shock", t, sweat: 1 });

      pMat.color.setHex(0xebb65e);
      for (let i = 0; i < pCount; i++) {
        if (i < 50 && spit > 0.05) {
          const life = (t * (1.3 + hash(i * 3.1) * 0.8) + hash(i * 5.7)) % 1;
          pDummy.position.set(0.0 - life * 2.2, 1.05 + (hash(i * 7) - 0.45) * life - 0.9 * life * life, (hash(i * 9) - 0.5) * 0.9 * life);
          pDummy.scale.setScalar((1 - life * 0.4) * 1.4 * spit);
        } else {
          const lx = ((hash(i * 2.3) * 14 - t * 5.0) % 14 + 14) % 14 - 7;
          pDummy.position.set(lx, 0.3 + hash(i * 4.1) * 2.8, -2 + hash(i * 6.7) * 5);
          pDummy.scale.setScalar(0.75);
        }
        pDummy.updateMatrix(); pMesh.setMatrixAt(i, pDummy.matrix);
      }
      pMesh.instanceMatrix.needsUpdate = true;

      const sh = t < 2.7 ? Math.sin(t * 50) * 0.14 * (1 - seg(t, 2.05, 2.7)) : 0;
      camPos = [lerp(-1.8, 1.2, ease(u)) + sh, lerp(1.65, 1.25, u), lerp(4.6, 3.6, u)];
      camLook = [-0.1, 0.85, 0];
    }

    // SHOT 3 (6.90 - 10.95): Kneeling at 3D river canyon, cupping water with both hands!
    else if (t < 10.95) {
      wRiver.visible = true;
      riverTex.offset.y = -t * 0.55;
      const scoop = ease(seg(t, 8.8, 10.3));
      hero.setTransform(0.3, 0, 0, 0.15, 1.05);
      hero.update({
        facing: -1, pose: "kneel", lean: lerp(0.55, 0.20, scoop), expr: scoop > 0.6 ? "drink" : "nervous", t, sweat: 0.7,
        rHand: { x: lerp(96, 54, scoop), y: lerp(65, -72, scoop) },
        lHand: { x: lerp(88, 46, scoop), y: lerp(70, -68, scoop) },
      });
      camPos = [lerp(1.6, 0.8, seg(t, 6.9, 10.95)), 1.75, lerp(4.4, 3.6, seg(t, 6.9, 10.95))];
      camLook = [-0.25, 0.8, 0];
    }

    // SHOT 4 (10.95 - 15.20): Back kneeling in 3D desert, sand puffing from empty hands!
    else if (t < 15.20) {
      wDesert.visible = true;
      sc.background = new T.Color(0xf5bf62);
      sc.fog = new T.FogExp2(0xf5c46c, 0.028);
      const colU = ease(seg(t, 12.6, 13.8));
      hero.setTransform(0, 0, 0, -0.2, 1.05);
      hero.update({ facing: -1, pose: colU > 0.5 ? "collapse" : "kneel", lean: lerp(0.35, 0.55, colU), expr: "squint", t, sweat: 1 });
      pMat.color.setHex(0xeec06e);
      for (let i = 0; i < pCount; i++) {
        const lx = ((hash(i * 2.1) * 14 - t * 5.8) % 14 + 14) % 14 - 7;
        pDummy.position.set(lx, 0.25 + hash(i * 4.7) * 2.6, -2 + hash(i * 6.3) * 5);
        pDummy.scale.setScalar(0.85); pDummy.updateMatrix(); pMesh.setMatrixAt(i, pDummy.matrix);
      }
      pMesh.instanceMatrix.needsUpdate = true;
      const u = seg(t, 10.95, 15.20);
      camPos = [lerp(0.8, -1.4, u), lerp(1.4, 2.5, u), lerp(3.8, 5.2, u)];
      camLook = [0, 0.7, 0];
    }

    // SHOT 5 (15.20 - 18.80): Dusty shirt & torn knee, resists river & wades straight across!
    else if (t < 18.80) {
      wRiver.visible = true;
      riverTex.offset.y = -t * 0.55;
      const step = ease(seg(t, 16.0, 18.7));
      const hx = lerp(0.9, -2.5, step);
      hero.setTransform(hx, 0, 0, 0, 1.0);
      hero.update({ facing: -1, pose: step > 0.02 ? "walk" : "stand", walkPhase: (t - 15.2) * 7.5, lean: 0.14, expr: "exhausted", t, tornKnee: true, dusty: true });
      camPos = [lerp(1.4, -1.2, step), 1.65, 4.8];
      camLook = [hx, 0.9, 0];
    }

    // SHOT 6 (18.80 - 21.40): Hitchhiking on 3D desert highway -> riding with plaid-flannel driver!
    else if (t < 21.40) {
      wHighway.visible = true;
      sc.background = new T.Color(0xf4cf8e);
      sc.fog = new T.FogExp2(0xf5d49a, 0.02);
      const inCar = t >= 20.1;
      const carX = t < 20.1 ? lerp(-8.5, -0.3, easeOut(seg(t, 18.8, 19.9))) : lerp(-0.3, 9.5, Math.pow(seg(t, 20.1, 21.4), 1.6));
      roadCar.position.set(carX, 0, 0.5);
      hero.setVisible(!inCar);
      if (!inCar) {
        hero.setTransform(0.55, 0, 1.85, 0, 0.95);
        hero.update({ facing: 1, pose: "stand", expr: "relieved", t, tornKnee: true, dusty: true, rHand: { x: 82, y: -115 } });
      }
      driver.setVisible(true);
      driver.setTransform(carX - 0.15, 0.52, 0.55, 0, 0.72);
      driver.update({ facing: 1, role: "driver", pose: "sit", expr: "neutral", t });
      camPos = [lerp(-0.8, 2.0, seg(t, 18.8, 21.4)), 1.75, 6.4];
      camLook = [inCar ? Math.min(carX, 3.2) : 0.15, 0.95, 0.6];
    }

    // SHOT 7 (21.40 - 23.30): Collapsing on 3D cream sofa in dim living room -> hears faucet drip!
    else if (t < 23.30) {
      wRoom.visible = true;
      sc.background = new T.Color(0x2d2638);
      sc.fog = new T.FogExp2(0x2d2638, 0.04);
      hero.setTransform(0.2, 0.22, -1.1, 0, 1.05);
      hero.update({ facing: -1, pose: "slump", expr: t > 22.3 ? "shock" : "exhausted", t, tornKnee: true, dusty: true });
      camPos = [lerp(-0.8, 0.4, seg(t, 21.4, 23.3)), 1.45, lerp(3.4, 2.7, seg(t, 21.4, 23.3))];
      camLook = [0.2, 0.95, -1.1];
    }

    // SHOT 8-10 (23.30 - 34.80): 3D Kitchen! Pouring into 3D stemmed ice glass, trembling finger dip, chugging!
    else if (t < 34.80) {
      wKitchen.visible = true;
      sc.background = new T.Color(0xf2dec0);
      sc.fog = new T.FogExp2(0xf2dec0, 0.025);
      const isPour = t < 25.3;
      const isTest = t >= 25.3 && t < 29.1;

      if (isPour) {
        gWater.scale.y = lerp(0.15, 1.0, ease(seg(t, 23.4, 24.9)));
        hero.setTransform(-0.42, 0.36, -0.35, 0.15, 1.15);
        hero.update({ facing: 1, pose: "stand", lean: 0.14, expr: "nervous", t, sweat: 0.7, rHand: { x: 115, y: -55 } });
        camPos = [lerp(1.2, 0.45, seg(t, 23.3, 25.3)), 1.65, 3.85];
        camLook = [0.15, 1.25, 0.15];
      } else if (isTest) {
        gWater.scale.y = 1.0;
        const toMouth = ease(seg(t, 26.8, 28.3));
        const wait = t > 28.1;
        const jit = Math.sin(t * 56) * 0.02;
        hero.setTransform(-0.42 + jit, 0.36, -0.35, 0.18, 1.15);
        hero.update({
          facing: 1, pose: "stand", lean: lerp(0.20, 0.04, toMouth),
          expr: wait ? "squint" : "nervous", t, sweat: 1,
          rHand: { x: lerp(185, 42, toMouth), y: lerp(-58, -118, toMouth) },
        });
        camPos = [lerp(0.45, 0.2, seg(t, 25.3, 29.1)), 1.62, lerp(3.7, 3.3, seg(t, 25.3, 29.1))];
        camLook = [0.15, 1.28, 0.1];
      } else {
        const gulp = ease(seg(t, 31.1, 32.3));
        kGlass.visible = gulp < 0.08;
        hero.setTransform(-0.12, 0.38, -0.35, 0.12, 1.15);
        hero.update({
          facing: 1, pose: "stand", lean: lerp(0, -0.16, gulp), headTilt: lerp(0, -0.32, gulp),
          expr: gulp > 0.4 ? "drink" : "relieved", t,
          rHand: { x: lerp(96, 46, gulp), y: lerp(12, -135, gulp) },
        });
        camPos = [lerp(-0.2, 0.65, seg(t, 29.1, 34.8)), 1.65, 3.55];
        camLook = [0.0, 1.32, -0.2];
      }
    }

    // SHOT 11-12 (34.80 - 42.65): Joyful dive into 3D backyard pool -> swirling 3D sand vortex -> slammed to 3D desert!
    else if (t < 42.65) {
      if (t < 38.45) {
        wPool.visible = true;
        poolVortex.visible = false;
        sc.background = new T.Color(0x9ed9f5);
        sc.fog = new T.FogExp2(0xbfe6f8, 0.015);
        const u = seg(t, 34.8, 38.45);
        const dz = lerp(-2.4, 0.1, easeOut(u));
        const dy = lerp(0.45, 0.15, u) + Math.sin(u * Math.PI) * 1.05;
        hero.setTransform(0, dy, dz, 0.4, 1.02, lerp(-0.15, -0.75, u));
        hero.update({ facing: 1, pose: "dive", lean: 0.6, expr: "ecstatic", t });
        camPos = [lerp(3.2, 2.3, u), lerp(4.0, 3.2, u), lerp(5.2, 4.2, u)];
        camLook = [0, 0.85, dz * 0.4];
      } else if (t < 40.4) {
        wPool.visible = true;
        poolVortex.visible = true;
        sc.background = new T.Color(0xecc578);
        sc.fog = new T.FogExp2(0xecc578, 0.02);
        const vu = seg(t, 38.45, 40.4);
        poolVortex.scale.setScalar(lerp(0.18, 1.3, easeOut(vu)));
        poolVortex.rotation.z = -t * 6.2;
        hero.setTransform(Math.cos(vu * 9) * lerp(0.6, 0.05, vu), lerp(0.4, -0.6, vu * vu), Math.sin(vu * 9) * lerp(0.6, 0.05, vu), vu * 6, lerp(1.0, 0.35, vu));
        hero.update({ facing: 1, pose: "dive", expr: "shock", t, sweat: 1 });
        camPos = [Math.cos(vu * 1.4) * 3.0, lerp(3.8, 2.6, vu), Math.sin(vu * 1.4) * 3.0 + 2.8];
        camLook = [0, 0.3, 0];
      } else {
        wDesert.visible = true;
        sc.background = new T.Color(0xf5bf62);
        sc.fog = new T.FogExp2(0xf5c46c, 0.028);
        const du = easeOut(seg(t, 40.4, 41.1));
        hero.setTransform(0, lerp(1.8, 0, du), 0, 0.2, 1.05);
        hero.update({ facing: 1, pose: "collapse", lean: 0.5, expr: "squint", t, sweat: 1 });
        camPos = [0.8, 1.75, 4.4];
        camLook = [0, 0.7, 0];
      }
    }

    // SHOT 13-16 (42.65 - 64.50): 3D Golden-Hour City Street! Slumped -> Sepia Flashback -> Woman + Dog -> Smirk!
    else {
      wCity.visible = true;
      sc.background = new T.Color(0xf5c27a);
      sc.fog = new T.FogExp2(0xf7cc8c, 0.018);

      if (t < 47.55) {
        citySedan.visible = true;
        citySedan.position.set(lerp(11, -12, seg(t, 42.65, 45.8)), 0, 4.2);
        hero.setTransform(-1.25, 0, -1.05, 0.25, 1.05);
        hero.update({ facing: 1, pose: "slump", lean: -0.1, expr: t > 45.3 ? "shock" : "exhausted", t, tornKnee: true, dusty: true });
        camPos = [lerp(0.8, -0.4, seg(t, 42.65, 47.55)), 1.45, lerp(4.4, 3.2, seg(t, 42.65, 47.55))];
        camLook = [-0.9, 0.85, -0.9];
      } else if (t < 51.55) {
        isFlashback = true;
        citySedan.visible = false;
        poor.setVisible(true);
        poor.setTransform(-0.85, 0, 0.1, 0.15, 1.02);
        poor.update({ facing: 1, role: "poor", pose: "kneel", lean: 0.22, expr: "beg", t, rHand: { x: 96, y: -38 } });
        const ref = ease(seg(t, 49.7, 50.8));
        hero.setTransform(lerp(0.8, 1.5, ref), 0, 0.1, -0.15, 1.05);
        hero.update({ facing: ref > 0.55 ? 1 : -1, pose: ref > 0.55 ? "walk" : "stand", walkPhase: (t - 50) * 6, expr: "cold", t, rHand: { x: 78, y: -62 } });
        camPos = [lerp(-0.4, 0.6, seg(t, 47.55, 51.55)), 1.55, 5.4];
        camLook = [0.0, 0.9, 0.1];
      } else if (t < 58.80) {
        citySedan.visible = false;
        woman.setVisible(true);
        dog.setVisible(true);
        leash.visible = true;
        const u = seg(t, 51.55, 58.80);
        const beg = ease(seg(t, 54.8, 55.6)) * (1 - ease(seg(t, 57.8, 58.6)));
        hero.setTransform(-1.15, 0, -1.05, 0.25, 1.02);
        hero.update({
          facing: 1, pose: "slump", lean: lerp(-0.1, 0.12, beg), expr: beg > 0.2 ? "beg" : "exhausted", t, tornKnee: true, dusty: true,
          rHand: beg > 0.05 ? { x: 132, y: -72 } : null,
        });
        const wx = lerp(1.9, 0.05, u), wz = 0.65;
        woman.setTransform(wx, 0, wz, 0, 1.0);
        woman.update({ facing: -1, role: "woman", pose: "walk", walkPhase: (t - 51.55) * 6.8, t, rHand: { x: 42, y: 24 } });
        dog.setTransform(wx - 0.85, 0, wz + 0.15, 0);
        dog.update(-1, (t - 51.55) * 9.0, t);
        const lp = leashGeo.attributes.position;
        lp.setXYZ(0, wx - 0.22, 0.72, wz); lp.setXYZ(1, wx - 0.75, 0.34, wz + 0.15); lp.needsUpdate = true;

        camPos = [lerp(0.8, -0.25, u), 1.65, 6.2];
        camLook = [lerp(0.1, -0.35, u), 0.85, -0.2];
      } else {
        citySedan.visible = false;
        woman.setVisible(true);
        dog.setVisible(true);
        leash.visible = true;
        const u = seg(t, 58.80, DURATION);
        hero.setTransform(-1.25, 0, -1.05, 0.25, 1.06);
        hero.update({ facing: 1, pose: "slump", lean: -0.1, expr: u > 0.25 ? "smirk" : "exhausted", t, tornKnee: true, dusty: true });

        const wx = lerp(0.35, 1.85, u), wz = 0.65;
        woman.setTransform(wx, 0, wz, 0, 1.02);
        woman.update({ facing: 1, role: "woman", pose: "walk", walkPhase: (t - 58.8) * 6.4, t, rHand: { x: 42, y: 24 } });
        dog.setTransform(wx + 0.92, 0, wz + 0.15, 0);
        dog.update(1, (t - 58.8) * 8.5, t);
        const lp = leashGeo.attributes.position;
        lp.setXYZ(0, wx + 0.22, 0.72, wz); lp.setXYZ(1, wx + 0.82, 0.34, wz + 0.15); lp.needsUpdate = true;

        // 3D golden sand-curse stream transferring from hero -> woman!
        pMat.color.setHex(0xffd25c);
        for (let i = 0; i < 55; i++) {
          const pu = ((t - 58.8) * (0.45 + hash(i * 2.1) * 0.2) + hash(i * 4.3)) % 1;
          const bx = lerp(-1.1, wx, pu);
          const by = lerp(0.95, 1.05, pu) + Math.sin(pu * Math.PI) * 0.55 + Math.sin(pu * 10 + t * 5 + i) * 0.12;
          const bz = lerp(-1.0, wz, pu) + Math.cos(pu * 9 + i) * 0.12;
          pDummy.position.set(bx, by, bz);
          pDummy.scale.setScalar(Math.sin(pu * Math.PI) * 1.15);
          pDummy.updateMatrix(); pMesh.setMatrixAt(i, pDummy.matrix);
        }
        pMesh.instanceMatrix.needsUpdate = true;

        camPos = [lerp(-0.2, -0.55, ease(u)), lerp(1.52, 1.25, ease(u)), lerp(4.8, 3.3, ease(u))];
        camLook = [lerp(-0.4, -0.55, ease(u)), 0.88, -0.45];
      }
    }

    // Subtle living 3D motion: bobbing ice cubes + organic handheld camera breathing
    ice1.position.y = 0.43 + Math.sin(t * 2.6) * 0.014;
    ice1.rotation.y = 0.4 + Math.sin(t * 1.4) * 0.12;
    ice2.position.y = 0.41 + Math.cos(t * 2.3) * 0.014;
    ice2.rotation.y = 0.7 - Math.cos(t * 1.2) * 0.12;

    const camDriftX = Math.sin(t * 1.3) * 0.04;
    const camDriftY = Math.cos(t * 1.1) * 0.03;

    cam.fov = fov;
    cam.position.set(camPos[0] + camDriftX, camPos[1] + camDriftY, camPos[2]);
    cam.lookAt(...camLook);
    cam.updateProjectionMatrix();

    renderer.render(sc, cam);
    drawHud(t, isFlashback);
  }

  window.renderAt = function (t) {
    const ui = document.getElementById("preview-ui");
    if (ui && !ui.classList.contains("hidden")) ui.classList.add("hidden");
    renderScene(t);
  };

  renderScene(0);

  // Interactive browser preview controls
  const playBtn = document.getElementById("play-btn");
  const scrubber = document.getElementById("scrubber");
  const timeLabel = document.getElementById("time-label");
  const audio = document.getElementById("vo-audio");
  let playing = false, rafId = null;

  function fmtTime(sec) {
    const m = Math.floor(sec / 60);
    const s = (sec % 60).toFixed(1).padStart(4, "0");
    return `${String(m).padStart(2, "0")}:${s}`;
  }
  function tick() {
    if (!playing) return;
    const t = audio.currentTime;
    scrubber.value = t; timeLabel.textContent = fmtTime(t); renderScene(t);
    if (t >= DURATION || audio.ended) { playing = false; playBtn.textContent = "Play"; return; }
    rafId = requestAnimationFrame(tick);
  }
  playBtn.addEventListener("click", () => {
    if (playing) { audio.pause(); playing = false; playBtn.textContent = "Play"; cancelAnimationFrame(rafId); }
    else { audio.currentTime = parseFloat(scrubber.value) || 0; audio.play().catch(() => {}); playing = true; playBtn.textContent = "Pause"; tick(); }
  });
  scrubber.addEventListener("input", () => {
    const t = parseFloat(scrubber.value); audio.currentTime = t; timeLabel.textContent = fmtTime(t); renderScene(t);
  });
})();
