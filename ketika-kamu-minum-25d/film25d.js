// ============================================================================
// KETIKA KAMU MINUM — 2.5D Living Stickman in Cinematic 3D Worlds (v2)
// 1080x1920 (9:16) @ 30fps | Duration: 64.5s | 16 Animated Shots
// Includes: Procedural fBM Noise, Softbox Key Light, Bump Mapping,
// Instance Scattering, Roughness Variation, Water Refraction,
// Practical Lights, Volumetric Steam/Mist, and GLSL Bloom + Color Grade!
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

  // ==========================================================================
  // 1. PROCEDURAL NOISE (Deterministic 2D Value Noise & Multi-Octave fBM)
  // ==========================================================================
  function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123; return x - Math.floor(x); }
  function hash2(x, y) { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123; return n - Math.floor(n); }
  function noise2D(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy), b = hash2(ix + 1, iy);
    const c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
    return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
  }
  function fbm2D(x, y, oct = 4) {
    let val = 0, amp = 0.5, freq = 1;
    for (let i = 0; i < oct; i++) { val += amp * noise2D(x * freq, y * freq); freq *= 2.03; amp *= 0.5; }
    return val;
  }

  function makeTex(w, h, fn, repeatX = 1, repeatY = 1) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    fn(c.getContext("2d"), w, h);
    const tx = new T.CanvasTexture(c);
    tx.anisotropy = 4;
    if (repeatX > 1 || repeatY > 1) {
      tx.wrapS = tx.wrapT = T.RepeatWrapping;
      tx.repeat.set(repeatX, repeatY);
    }
    return tx;
  }

  // Shared Procedural Bump Map & Roughness Variation Map (fBM Noise)
  const noiseBumpTex = makeTex(256, 256, (ctx, w, h) => {
    const img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const n = fbm2D(x * 0.06, y * 0.06, 4);
        const v = Math.floor(clamp(n, 0, 1) * 255);
        const i = (y * w + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, 5, 5);

  const roughVarTex = makeTex(256, 256, (ctx, w, h) => {
    const img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const n = fbm2D(x * 0.045 + 17, y * 0.045 + 31, 4);
        const v = Math.floor(lerp(65, 240, clamp(n, 0, 1)));
        const i = (y * w + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, 4, 4);

  const waterBumpTex = makeTex(256, 256, (ctx, w, h) => {
    const img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const n = fbm2D(x * 0.08, y * 0.05, 3) * 0.7 + Math.sin(y * 0.18 + x * 0.06) * 0.15 + 0.15;
        const v = Math.floor(clamp(n, 0, 1) * 255);
        const i = (y * w + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, 3, 6);

  // ==========================================================================
  // RENDERER + 2. SOFTBOX KEY LIGHT + 9. GLSL BLOOM & COLOR GRADE POST PASS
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

  // Softbox Key Light rig: broad soft key + cool sky hemisphere + warm bounce rim
  const hemi = new T.HemisphereLight(0xeef6ff, 0x7c5f48, 0.68);
  sc.add(hemi);

  const softboxKey = new T.DirectionalLight(0xfff0d4, 1.08);
  softboxKey.position.set(7.5, 13.5, 8.5);
  softboxKey.castShadow = true;
  softboxKey.shadow.mapSize.width = 1024;
  softboxKey.shadow.mapSize.height = 1024;
  softboxKey.shadow.radius = 4.5; // softbox penumbra blur!
  softboxKey.shadow.camera.near = 1;
  softboxKey.shadow.camera.far = 42;
  const dCam = 10;
  softboxKey.shadow.camera.left = -dCam; softboxKey.shadow.camera.right = dCam;
  softboxKey.shadow.camera.top = dCam; softboxKey.shadow.camera.bottom = -dCam;
  softboxKey.shadow.bias = -0.0007;
  sc.add(softboxKey);

  const softboxRim = new T.DirectionalLight(0xffb87a, 0.42);
  softboxRim.position.set(-8, 6, -6);
  sc.add(softboxRim);

  // GLSL Post-Processing: Bright-Pass Bloom + Filmic Color Grade + Vignette + Film Grain
  const rt = new T.WebGLRenderTarget(W, H, { minFilter: T.LinearFilter, magFilter: T.LinearFilter });
  const postScene = new T.Scene();
  const postCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const postUniforms = {
    tDiffuse: { value: rt.texture },
    uTime: { value: 0 },
    uBloomStrength: { value: 0.38 },
    uWarmth: { value: 0.14 },
    uSepia: { value: 0.0 },
    uFade: { value: 0.0 },
  };
  const postQuad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: postUniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform float uTime, uBloomStrength, uWarmth, uSepia, uFade;
        varying vec2 vUv;
        float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
        void main(){
          vec3 base = texture2D(tDiffuse, vUv).rgb;
          // Multi-tap bright-pass Bloom
          vec2 px = vec2(1.0 / 1080.0, 1.0 / 1920.0);
          vec3 bloom = vec3(0.0);
          float wSum = 0.0;
          for(float i = 0.0; i < 12.0; i++){
            float a = i * 2.39996;
            float r = (2.5 + i * 1.6);
            vec2 o = vec2(cos(a), sin(a)) * r * px * 2.4;
            vec3 s = texture2D(tDiffuse, vUv + o).rgb;
            float lum = dot(s, vec3(0.2126, 0.7152, 0.0722));
            vec3 hi = max(s - vec3(0.68), vec3(0.0)) * smoothstep(0.65, 1.0, lum);
            bloom += hi;
            wSum += 1.0;
          }
          bloom /= wSum;
          vec3 col = base + bloom * uBloomStrength;

          // Cinematic Color Grade (warm golden highlights, cool deep shadows, filmic S-curve)
          col = pow(max(col, vec3(0.0)), vec3(1.04));
          col = aces(col * 1.08);
          float l = dot(col, vec3(0.299, 0.587, 0.114));
          vec3 shadowTint = vec3(0.94, 0.96, 1.06);
          vec3 hiTint = vec3(1.0 + uWarmth, 1.0 + uWarmth * 0.35, 1.0 - uWarmth * 0.45);
          col *= mix(shadowTint, hiTint, smoothstep(0.18, 0.85, l));

          if(uSepia > 0.01){
            vec3 sep = vec3(l * 1.12, l * 0.92, l * 0.68);
            col = mix(col, sep, uSepia * 0.76);
          }

          // Subtle cinematic vignette + procedural film grain
          vec2 q = (vUv - 0.5) * vec2(1.0, 1.77);
          float vig = smoothstep(0.55, 1.18, length(q));
          col = mix(col, vec3(0.06, 0.04, 0.09), vig * 0.36);
          col += (rnd(vUv * vec2(1080.0, 1920.0) + uTime) - 0.5) * 0.018;
          col *= (1.0 - uFade);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  postScene.add(postQuad);

  // ==========================================================================
  // MATERIAL HELPERS (Bump Mapping + Roughness Variation + Water Refraction)
  // ==========================================================================
  function stdMat(col, opts = {}) {
    return new T.MeshStandardMaterial({
      color: col,
      roughness: opts.roughness !== undefined ? opts.roughness : 0.78,
      metalness: opts.metalness !== undefined ? opts.metalness : 0.04,
      bumpMap: opts.bump !== false ? noiseBumpTex : null,
      bumpScale: opts.bumpScale !== undefined ? opts.bumpScale : 0.04,
      roughnessMap: opts.roughMap !== false ? roughVarTex : null,
      map: opts.map || null,
      emissive: opts.emissive || 0x000000,
      emissiveIntensity: opts.emissiveIntensity || 0,
    });
  }

  const box = (w, h, d, col, opts = {}) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), stdMat(col, opts));
    m.castShadow = opts.cast !== false;
    m.receiveShadow = opts.recv !== false;
    return m;
  };

  // Water Refraction Material (MeshPhysicalMaterial + animated bump ripple + clear depth)
  function makeWaterMat(colorHex, opacity = 0.74) {
    return new T.MeshPhysicalMaterial({
      color: colorHex,
      roughness: 0.08,
      metalness: 0.02,
      transmission: 0.55,
      ior: 1.33,
      thickness: 0.6,
      transparent: true,
      opacity,
      bumpMap: waterBumpTex,
      bumpScale: 0.055,
      reflectivity: 0.85,
    });
  }

  // Instance Scattering helper (scatters rocks, grass tufts, pebbles cleanly in 3D)
  function scatterInstances(parent, geo, mat, count, placeFn) {
    const inst = new T.InstancedMesh(geo, mat, count);
    inst.castShadow = true;
    inst.receiveShadow = true;
    const d = new T.Object3D();
    for (let i = 0; i < count; i++) {
      placeFn(d, i);
      d.updateMatrix();
      inst.setMatrixAt(i, d.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    parent.add(inst);
    return inst;
  }

  // Volumetric Steam / Mist Plume System (soft radial billboards rising & drifting in 3D)
  const steamTex = makeTex(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    g.addColorStop(0, "rgba(255, 250, 240, 0.42)");
    g.addColorStop(0.5, "rgba(255, 248, 236, 0.18)");
    g.addColorStop(1, "rgba(255, 248, 236, 0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
  function makeVolumetricSteam(parent, count, color = 0xfff8ee) {
    const group = new T.Group();
    const mat = new T.SpriteMaterial({ map: steamTex, color, transparent: true, opacity: 0.55, depthWrite: false });
    const sprites = [];
    for (let i = 0; i < count; i++) {
      const sp = new T.Sprite(mat.clone());
      group.add(sp);
      sprites.push(sp);
    }
    parent.add(group);
    return {
      group,
      update(t, cx, cy, cz, spreadX, height, scaleMin, scaleMax, speed = 0.35, opacity = 0.5) {
        for (let i = 0; i < sprites.length; i++) {
          const u = (t * speed + hash(i * 3.7)) % 1;
          const sp = sprites[i];
          sp.position.set(
            cx + (hash(i * 5.1) - 0.5) * spreadX + Math.sin(t * 1.4 + i) * 0.18,
            cy + u * height,
            cz + (hash(i * 7.3) - 0.5) * spreadX * 0.5
          );
          const scVal = lerp(scaleMin, scaleMax, u);
          sp.scale.set(scVal, scVal, 1);
          sp.material.opacity = Math.sin(u * Math.PI) * opacity;
        }
      },
    };
  }

  // ==========================================================================
  // BUILD ALL 6 CINEMATIC 3D WORLDS (With Bump, Roughness, Scatter, Practical Lights)
  // ==========================================================================

  // --- WORLD 1: 3D RIVER CANYON & DRY GRASS/PEBBLE TRAIL ---
  const wRiver = new T.Group();
  sc.add(wRiver);
  {
    const pebTex = makeTex(512, 512, (x, w, h) => {
      x.fillStyle = "#a69c8e"; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 220; i++) {
        const n = fbm2D(i * 0.3, i * 0.7, 2);
        x.fillStyle = n > 0.55 ? "#c2b8a8" : n > 0.35 ? "#8b8276" : "#6c655d";
        x.beginPath();
        x.ellipse(hash(i * 2.1) * w, hash(i * 4.3) * h, 8 + hash(i * 6.7) * 18, 5 + hash(i * 8.1) * 12, hash(i) * 3, 0, Math.PI * 2);
        x.fill();
      }
    }, 6, 6);
    const bank = new T.Mesh(new T.PlaneGeometry(34, 34), stdMat(0xffffff, { map: pebTex, roughness: 0.65, bumpScale: 0.06 }));
    bank.rotation.x = -Math.PI / 2; bank.receiveShadow = true;
    wRiver.add(bank);

    // Submerged riverbed stones visible through refracting water!
    scatterInstances(wRiver, new T.DodecahedronGeometry(0.18, 0), stdMat(0x52646b, { roughness: 0.35 }), 36, (d, i) => {
      d.position.set(-4.0 + hash(i * 2.3) * 3.2, -0.05, -9 + hash(i * 4.7) * 16);
      d.scale.set(1 + hash(i) * 1.4, 0.5, 1 + hash(i * 3) * 1.2);
      d.rotation.set(hash(i) * 3, hash(i * 2) * 3, 0);
    });

    // Instance Scattering: 3D pebbles & dry grass tufts along the dry right-hand trail!
    scatterInstances(wRiver, new T.DodecahedronGeometry(0.12, 0), stdMat(0x948a7e, { roughness: 0.45 }), 48, (d, i) => {
      d.position.set(0.2 + hash(i * 3.1) * 7.5, 0.04, -8 + hash(i * 5.9) * 15);
      d.scale.set(0.8 + hash(i) * 1.5, 0.45, 0.8 + hash(i * 2) * 1.3);
    });
    scatterInstances(wRiver, new T.ConeGeometry(0.09, 0.48, 5), stdMat(0x999156, { roughness: 0.9 }), 42, (d, i) => {
      d.position.set(1.4 + hash(i * 4.1) * 6.5, 0.22, -7 + hash(i * 6.3) * 14);
      d.rotation.set((hash(i) - 0.5) * 0.3, hash(i * 2) * 3, (hash(i * 3) - 0.5) * 0.3);
      d.scale.setScalar(0.7 + hash(i * 5) * 0.8);
    });

    // Grey 3D canyon stone cliffs with bump mapping
    const cliffMat = stdMat(0x878f99, { roughness: 0.88, bumpScale: 0.12 });
    [[-6.5, 4.5, -6, 6, 10, 14], [7.6, 5, -7, 6.5, 11, 14], [-5.2, 2.2, -13, 8, 6, 5], [4.8, 2.6, -14, 9, 7, 5]].forEach(([x, y, z, sx, sy, sz]) => {
      const c = new T.Mesh(new T.DodecahedronGeometry(1, 0), cliffMat);
      c.position.set(x, y * 0.5, z); c.scale.set(sx * 0.5, sy * 0.5, sz * 0.5);
      c.castShadow = true; c.receiveShadow = true; wRiver.add(c);
    });
  }
  // Refracting 3D river water surface
  const riverMat = makeWaterMat(0x3baad9, 0.72);
  const riverPlane = new T.Mesh(new T.PlaneGeometry(4.2, 32), riverMat);
  riverPlane.rotation.x = -Math.PI / 2; riverPlane.position.set(-2.3, 0.08, -3); riverPlane.receiveShadow = true;
  wRiver.add(riverPlane);

  // --- WORLD 2: 3D SCORCHING YELLOW DESERT DUNES (Procedural fBM Terrain + Bump + Scatter) ---
  const wDesert = new T.Group();
  sc.add(wDesert);
  {
    const dGeo = new T.PlaneGeometry(44, 44, 46, 46);
    dGeo.rotateX(-Math.PI / 2);
    const pos = dGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i), pz = pos.getZ(i);
      const flat = ease(seg(Math.hypot(px, pz), 1.4, 5.2));
      const n = fbm2D(px * 0.14 + 5, pz * 0.14 + 9, 3);
      pos.setY(i, (Math.sin(px * 0.34 + pz * 0.2) * 0.85 + (n - 0.5) * 1.4) * flat);
    }
    dGeo.computeVertexNormals();
    const dune = new T.Mesh(dGeo, stdMat(0xf0b85c, { roughness: 0.92, bumpScale: 0.08 }));
    dune.receiveShadow = true; wDesert.add(dune);

    // Instance Scattering: dry desert rocks & scrub bushes
    scatterInstances(wDesert, new T.DodecahedronGeometry(0.18, 0), stdMat(0xc48244, { roughness: 0.9 }), 32, (d, i) => {
      const ang = hash(i * 2.1) * Math.PI * 2, rad = 2.2 + hash(i * 4.3) * 9;
      d.position.set(Math.cos(ang) * rad, 0.05, Math.sin(ang) * rad);
      d.scale.set(1 + hash(i), 0.55, 1 + hash(i * 3));
    });

    // Blazing glowing sun sphere (triggers Bloom!)
    const sunOrb = new T.Mesh(new T.SphereGeometry(1.8, 18, 14), new T.MeshBasicMaterial({ color: 0xfff9d6 }));
    sunOrb.position.set(6.5, 11.5, -24);
    wDesert.add(sunOrb);

    const mesaMat = stdMat(0xc97b42, { roughness: 0.9, bumpScale: 0.14 });
    [[-9, 3, -15, 5, 6], [8.5, 3.5, -17, 6, 7], [0, 2.2, -20, 7, 4.5]].forEach(([x, y, z, r, h]) => {
      const m = new T.Mesh(new T.CylinderGeometry(r * 0.6, r, h, 7), mesaMat);
      m.position.set(x, h * 0.4, z); m.receiveShadow = true; wDesert.add(m);
    });
  }

  // --- WORLD 3: 3D DESERT HIGHWAY & PRACTICAL HEADLIGHT SEDAN ---
  const wHighway = new T.Group();
  sc.add(wHighway);
  {
    const sand = new T.Mesh(new T.PlaneGeometry(50, 40), stdMat(0xe6af60, { roughness: 0.9, bumpScale: 0.07 }));
    sand.rotation.x = -Math.PI / 2; sand.receiveShadow = true; wHighway.add(sand);
    const rdTex = makeTex(512, 128, (x, w, h) => {
      x.fillStyle = "#3c3f49"; x.fillRect(0, 0, w, h);
      x.fillStyle = "#ffd24c";
      for (let i = 0; i < 6; i++) x.fillRect(i * 90 + 10, h * 0.46, 52, 8);
    }, 7, 1);
    const road = new T.Mesh(new T.PlaneGeometry(46, 3.4), stdMat(0xffffff, { map: rdTex, roughness: 0.72, bumpScale: 0.05 }));
    road.rotation.x = -Math.PI / 2; road.position.set(0, 0.03, 1.0); road.receiveShadow = true; wHighway.add(road);

    // Instance Scattering: desert rocks & cacti
    scatterInstances(wHighway, new T.DodecahedronGeometry(0.16, 0), stdMat(0xc07e42, { roughness: 0.92 }), 30, (d, i) => {
      d.position.set(-12 + hash(i * 2.7) * 24, 0.06, -1.5 - hash(i * 4.9) * 8);
      d.scale.set(1 + hash(i), 0.5, 1 + hash(i * 2));
    });
    const cacMat = stdMat(0x5c8549, { roughness: 0.85 });
    [[-3.8, -2.2], [2.9, -2.6], [6.4, -3.2]].forEach(([cx, cz]) => {
      const g = new T.Group(); g.position.set(cx, 0, cz);
      const tr = new T.Mesh(new T.CapsuleGeometry(0.16, 1.4, 6, 10), cacMat); tr.position.y = 0.8; tr.castShadow = true;
      const ar = new T.Mesh(new T.CapsuleGeometry(0.11, 0.6, 6, 10), cacMat); ar.position.set(0.32, 0.9, 0); ar.rotation.z = -0.4; ar.castShadow = true;
      g.add(tr, ar); wHighway.add(g);
    });
  }
  function buildSedan3D(col = 0xf4f1ea) {
    const G = new T.Group();
    const body = box(2.8, 0.6, 1.35, col, { roughness: 0.32, metalness: 0.25, bump: false }); body.position.y = 0.54;
    const cabin = box(1.45, 0.52, 1.2, col, { roughness: 0.32, metalness: 0.25, bump: false }); cabin.position.set(-0.1, 1.06, 0);
    const win = box(1.26, 0.36, 1.24, 0x9cd4ed, { roughness: 0.1, metalness: 0.1, cast: false, bump: false }); win.position.set(-0.1, 1.06, 0);
    // Glowing practical headlights (triggers Bloom!)
    const hl = new T.Mesh(new T.BoxGeometry(0.08, 0.15, 1.06), new T.MeshBasicMaterial({ color: 0xfff5c0 })); hl.position.set(1.4, 0.56, 0);
    G.add(body, cabin, win, hl);
    for (const wx of [-0.85, 0.85]) for (const wz of [-0.68, 0.68]) {
      const w = new T.Mesh(new T.CylinderGeometry(0.29, 0.29, 0.18, 18), stdMat(0x202229, { roughness: 0.85 }));
      w.rotation.x = Math.PI / 2; w.position.set(wx, 0.29, wz); w.castShadow = true; G.add(w);
    }
    return G;
  }
  const roadCar = buildSedan3D(0x2f8f8f);
  wHighway.add(roadCar);

  // --- WORLD 4: 3D LIVING ROOM (Practical Floor Lamp!) & 3D KITCHEN (Granite + Refracting Ice Glass + Practical Window Light!) ---
  const wRoom = new T.Group();
  sc.add(wRoom);
  {
    const floor = new T.Mesh(new T.PlaneGeometry(16, 16), stdMat(0x5c4334, { roughness: 0.68, bumpScale: 0.04 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; wRoom.add(floor);
    const wall = box(14, 7, 0.3, 0x4b4259, { cast: false, roughness: 0.9 }); wall.position.set(0, 3.5, -2.5); wRoom.add(wall);
    const seat = box(3.2, 0.52, 1.15, 0xebe0cc, { roughness: 0.92, bumpScale: 0.05 }); seat.position.set(0.3, 0.42, -1.4);
    const back = box(3.2, 0.88, 0.32, 0xe0d2ba, { roughness: 0.92 }); back.position.set(0.3, 0.96, -1.85);
    const armL = box(0.32, 0.72, 1.15, 0xdfd0b8, { roughness: 0.92 }); armL.position.set(-1.25, 0.62, -1.4);
    const armR = box(0.32, 0.72, 1.15, 0xdfd0b8, { roughness: 0.92 }); armR.position.set(1.85, 0.62, -1.4);
    // Warm practical floor lamp next to sofa (emissive shade + PointLight!)
    const lPole = new T.Mesh(new T.CylinderGeometry(0.03, 0.04, 1.85, 10), stdMat(0x3a2e28, { metalness: 0.5, roughness: 0.4 }));
    lPole.position.set(-1.85, 0.92, -1.55);
    const lShade = new T.Mesh(new T.CylinderGeometry(0.18, 0.32, 0.38, 18, 1, true), new T.MeshBasicMaterial({ color: 0xffe4a8, side: T.DoubleSide }));
    lShade.position.set(-1.85, 1.88, -1.55);
    const roomLamp = new T.PointLight(0xffcb78, 1.8, 7.5, 1.6);
    roomLamp.position.set(-1.85, 1.75, -1.4);
    wRoom.add(seat, back, armL, armR, lPole, lShade, roomLamp);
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
      x.fillStyle = "#fff9e6"; x.fillRect(620, 24, 360, 360);
      x.strokeStyle = "#8a5a32"; x.lineWidth = 16; x.strokeRect(620, 24, 360, 360);
    });
    const kWall = new T.Mesh(new T.PlaneGeometry(11, 6.8), stdMat(0xffffff, { map: wallTex, roughness: 0.6, bumpScale: 0.03 }));
    kWall.position.set(0, 3.2, -2.5); kWall.receiveShadow = true; wKitchen.add(kWall);
    const kFloor = new T.Mesh(new T.PlaneGeometry(14, 14), stdMat(0x704a34, { roughness: 0.62 }));
    kFloor.rotation.x = -Math.PI / 2; kFloor.receiveShadow = true; wKitchen.add(kFloor);

    // Dark speckled granite counter with polished low-roughness reflection!
    const granTex = makeTex(512, 256, (x, w, h) => {
      x.fillStyle = "#464a52"; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 500; i++) {
        x.fillStyle = i % 2 ? "#707582" : "#262930";
        x.fillRect(hash(i * 1.9) * w, hash(i * 3.7) * h, 4, 4);
      }
    });
    const counter = new T.Mesh(new T.BoxGeometry(3.8, 0.14, 1.35), stdMat(0xffffff, { map: granTex, roughness: 0.28, metalness: 0.12, bumpScale: 0.02 }));
    counter.position.set(0.2, 0.92, 0.35); counter.castShadow = true; counter.receiveShadow = true;
    const base = box(3.5, 0.88, 1.15, 0x3b4d4c, { roughness: 0.72 }); base.position.set(0.2, 0.44, 0.35);
    // Warm practical light from sunlit kitchen window
    const winLight = new T.PointLight(0xffe9b5, 1.5, 8.5, 1.5);
    winLight.position.set(1.6, 2.3, -1.2);
    wKitchen.add(counter, base, winLight);

    const fM = stdMat(0xc8d2dc, { roughness: 0.18, metalness: 0.85, bump: false });
    const fp = new T.Mesh(new T.CylinderGeometry(0.032, 0.036, 0.45, 12), fM); fp.position.set(1.35, 1.2, -0.05);
    const fs = new T.Mesh(new T.CylinderGeometry(0.026, 0.026, 0.28, 12), fM); fs.rotation.z = Math.PI / 2; fs.position.set(1.22, 1.42, -0.05);
    wKitchen.add(fp, fs);
  }
  // Translucent Refracting 3D Stemmed Glass with floating 3D ice cubes!
  const kGlass = new T.Group();
  kGlass.position.set(0.68, 0.99, 0.48);
  const gMat = new T.MeshPhysicalMaterial({ color: 0xe8f8ff, roughness: 0.05, metalness: 0.0, transmission: 0.82, ior: 1.5, transparent: true, opacity: 0.45, side: T.DoubleSide });
  const gFoot = new T.Mesh(new T.CylinderGeometry(0.14, 0.15, 0.02, 22), gMat); gFoot.position.y = 0.01;
  const gStem = new T.Mesh(new T.CylinderGeometry(0.024, 0.024, 0.18, 14), gMat); gStem.position.y = 0.10;
  const gBowl = new T.Mesh(new T.CylinderGeometry(0.19, 0.14, 0.34, 24, 1, true), gMat); gBowl.position.y = 0.36;
  const gWater = new T.Mesh(new T.CylinderGeometry(0.175, 0.13, 0.28, 22), makeWaterMat(0x6ad0f5, 0.72));
  gWater.position.y = 0.34;
  const iceMat = new T.MeshPhysicalMaterial({ color: 0xf4fcff, roughness: 0.12, transmission: 0.65, ior: 1.31, transparent: true, opacity: 0.88 });
  const ice1 = new T.Mesh(new T.BoxGeometry(0.10, 0.10, 0.10), iceMat); ice1.position.set(-0.05, 0.43, 0.02); ice1.rotation.set(0.3, 0.4, 0.2);
  const ice2 = new T.Mesh(new T.BoxGeometry(0.09, 0.09, 0.09), iceMat); ice2.position.set(0.05, 0.41, -0.03); ice2.rotation.set(-0.2, 0.7, 0.4);
  kGlass.add(gFoot, gStem, gWater, ice1, ice2, gBowl);
  wKitchen.add(kGlass);

  // --- WORLD 5: 3D TERRACOTTA BACKYARD + REFRACTING POOL -> SAND VORTEX ---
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
    }, 6, 6);
    const patio = new T.Mesh(new T.PlaneGeometry(26, 26), stdMat(0xffffff, { map: tileTex, roughness: 0.52, bumpScale: 0.05 }));
    patio.rotation.x = -Math.PI / 2; patio.receiveShadow = true; wPool.add(patio);

    const hWall = box(10, 4.5, 0.4, 0xebd5b2, { roughness: 0.85, bumpScale: 0.06 }); hWall.position.set(-2.5, 2.25, -4.6); wPool.add(hWall);
    const gate = box(1.8, 2.6, 0.14, 0x6b4128, { roughness: 0.5, metalness: 0.35 }); gate.position.set(1.2, 1.3, -4.35); wPool.add(gate);

    // Instance Scattering: lush patio plants around courtyard
    scatterInstances(wPool, new T.SphereGeometry(0.45, 10, 8), stdMat(0x4b994f, { roughness: 0.82 }), 18, (d, i) => {
      const side = i % 2 === 0 ? -1 : 1;
      d.position.set(side * (3.3 + hash(i * 2.1) * 1.6), 0.4, -3.5 + hash(i * 5.3) * 7.2);
      d.scale.set(1 + hash(i) * 0.9, 0.9 + hash(i * 3) * 0.7, 1 + hash(i * 2) * 0.8);
    });

    // Pool coping border + visible mosaic pool floor beneath refracting water!
    const coping = box(5.0, 0.12, 6.4, 0xede0c8, { roughness: 0.72 }); coping.position.set(0, 0.05, 0); wPool.add(coping);
    const poolFloor = new T.Mesh(new T.PlaneGeometry(4.4, 5.8), stdMat(0x166d91, { roughness: 0.4, bumpScale: 0.02 }));
    poolFloor.rotation.x = -Math.PI / 2; poolFloor.position.set(0, 0.09, 0); wPool.add(poolFloor);
    const poolW = new T.Mesh(new T.PlaneGeometry(4.4, 5.8), makeWaterMat(0x36c2eb, 0.68));
    poolW.rotation.x = -Math.PI / 2; poolW.position.set(0, 0.14, 0); poolW.receiveShadow = true;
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
  const poolVortex = new T.Mesh(new T.CircleGeometry(2.6, 36), new T.MeshBasicMaterial({ map: vortexTex, transparent: true }));
  poolVortex.rotation.x = -Math.PI / 2; poolVortex.position.set(0, 0.16, 0);
  wPool.add(poolVortex);

  // --- WORLD 6: 3D GOLDEN-HOUR BRICK STREET + PRACTICAL STREETLAMP + PALM TREES ---
  const wCity = new T.Group();
  sc.add(wCity);
  {
    const brickTex = makeTex(1024, 512, (x, w, h) => {
      x.fillStyle = "#e0caa8"; x.fillRect(0, 0, w, h);
      x.strokeStyle = "rgba(105,78,52,0.30)"; x.lineWidth = 4;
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
    const wall = new T.Mesh(new T.BoxGeometry(20, 6.8, 0.4), stdMat(0xffffff, { map: brickTex, roughness: 0.88, bumpScale: 0.08 }));
    wall.position.set(0, 3.4, -1.7); wall.receiveShadow = true; wCity.add(wall);

    const sidewalk = new T.Mesh(new T.PlaneGeometry(26, 16), stdMat(0xdec29b, { roughness: 0.78, bumpScale: 0.05 }));
    sidewalk.rotation.x = -Math.PI / 2; sidewalk.receiveShadow = true; wCity.add(sidewalk);

    const curb = box(26, 0.16, 0.35, 0xd4463b, { roughness: 0.65 }); curb.position.set(0, 0.08, 2.05); wCity.add(curb);
    const street = new T.Mesh(new T.PlaneGeometry(26, 8), stdMat(0x4b4e57, { roughness: 0.74, bumpScale: 0.05 }));
    street.rotation.x = -Math.PI / 2; street.position.set(0, 0.01, 6.2); street.receiveShadow = true; wCity.add(street);

    // Practical glowing golden streetlamp
    const lampPost = new T.Mesh(new T.CylinderGeometry(0.05, 0.07, 4.2, 10), stdMat(0x282a30, { metalness: 0.7, roughness: 0.35 }));
    lampPost.position.set(-2.6, 2.1, 1.75); lampPost.castShadow = true;
    const lampBulb = new T.Mesh(new T.SphereGeometry(0.18, 12, 10), new T.MeshBasicMaterial({ color: 0xfff0b8 }));
    lampBulb.position.set(-2.6, 4.25, 1.75);
    const streetLight = new T.PointLight(0xffcf7a, 1.4, 9.5, 1.5);
    streetLight.position.set(-2.6, 4.0, 1.75);
    wCity.add(lampPost, lampBulb, streetLight);

    // 3D Swaying Palm Trees
    const trunkM = stdMat(0x8a5b32, { roughness: 0.9, bumpScale: 0.09 });
    const frondM = stdMat(0x4c823c, { roughness: 0.75 });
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
  // 2.5D LIVING CHARACTERS, VOLUMETRIC STEAM & 3D PARTICLE CLOUD
  // ==========================================================================
  const hero = new window.SpriteChar(sc, 2.05);
  const driver = new window.SpriteChar(sc, 2.0);
  const poor = new window.SpriteChar(sc, 2.0);
  const woman = new window.SpriteChar(sc, 1.98);
  const dog = new window.SpriteDog(sc, 0.92);

  const leashGeo = new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]);
  const leash = new T.Line(leashGeo, new T.LineBasicMaterial({ color: 0x16141a }));
  sc.add(leash);

  // Volumetric steam / mist / heat-haze plume system
  const steamSys = makeVolumetricSteam(sc, 16, 0xfff8ec);

  // 3D Instanced Sand / Golden Curse Particles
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
  // 2D OVERLAY HUD: 1-2 WORD POPPINS CAPTIONS + TELEPORT FLASH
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
    if (isFlashback) {
      hctx.save();
      hctx.fillStyle = "rgba(24, 18, 14, 0.78)";
      hctx.beginPath(); hctx.roundRect(W * 0.5 - 165, 130, 330, 58, 29); hctx.fill();
      hctx.fillStyle = "#ffd166"; hctx.font = "700 28px Poppins, sans-serif";
      hctx.textAlign = "center"; hctx.textBaseline = "middle";
      hctx.fillText("ingatan lalu", W * 0.5, 159);
      hctx.restore();
    }
    for (const [tc, hd] of [[2.05, 0.28], [10.95, 0.28], [40.4, 0.30], [42.65, 0.32]]) {
      const d = Math.abs(t - tc);
      if (d < hd) {
        const p = Math.pow(Math.cos((d / hd) * Math.PI * 0.5), 2);
        hctx.fillStyle = `rgba(242, 194, 108, ${(p * 0.90).toFixed(3)})`;
        hctx.fillRect(0, 0, W, H);
      }
    }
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
  // MAIN 16-SHOT 2.5D + CINEMATIC 3D CHOREOGRAPHY: window.renderAt(t)
  // ==========================================================================
  function renderScene(t) {
    t = clamp(Number(t) || 0, 0, DURATION);

    // Animate procedural water bump ripple UV every frame!
    waterBumpTex.offset.set(t * 0.06, -t * 0.42);

    wRiver.visible = wDesert.visible = wHighway.visible = wRoom.visible = wKitchen.visible = wPool.visible = wCity.visible = false;
    hero.setVisible(true);
    driver.setVisible(false);
    poor.setVisible(false);
    woman.setVisible(false);
    dog.setVisible(false);
    leash.visible = false;
    steamSys.group.visible = false;
    clearParticles();

    let camPos = [0, 1.8, 5.2], camLook = [0, 1.0, 0], fov = 42, isFlashback = false;
    let bloomStr = 0.36, warmth = 0.14;
    sc.background = new T.Color(0xc9e2f2);
    sc.fog = new T.FogExp2(0xd8e8f2, 0.022);

    // SHOT 1 (0.00 - 2.05): Prone on wet pebbles by 3D canyon river + subtle river mist
    if (t < 2.05) {
      wRiver.visible = true;
      steamSys.group.visible = true;
      steamSys.update(t, -2.0, 0.1, -1.5, 3.0, 1.8, 1.4, 2.8, 0.22, 0.28);
      const dip = ease(seg(t, 0.2, 1.65));
      hero.setTransform(0.35, 0.02, 0, 0.2, 1.0);
      hero.update({ facing: -1, pose: "prone", lean: lerp(0.55, 0.85, dip), expr: dip > 0.6 ? "drink" : "exhausted", t, sweat: 1 });
      camPos = [lerp(1.4, 0.7, t / 2.05), lerp(1.85, 1.35, t / 2.05), lerp(4.6, 3.6, t / 2.05)];
      camLook = [-0.25, 0.75, 0];
    }

    // SHOT 2 (2.05 - 6.90): Teleported onto 3D yellow desert dunes, spitting 3D sand + heat haze!
    else if (t < 6.90) {
      wDesert.visible = true;
      steamSys.group.visible = true;
      steamSys.update(t, 0, 0.2, -1.2, 5.0, 2.2, 1.8, 3.4, 0.35, 0.22);
      bloomStr = 0.52; warmth = 0.24;
      sc.background = new T.Color(0xf6c46a);
      sc.fog = new T.FogExp2(0xf5c874, 0.024);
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
      steamSys.group.visible = true;
      steamSys.update(t, -2.0, 0.1, -1.0, 2.8, 1.6, 1.2, 2.4, 0.25, 0.26);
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
      bloomStr = 0.48; warmth = 0.22;
      sc.background = new T.Color(0xf5bf62);
      sc.fog = new T.FogExp2(0xf5c46c, 0.026);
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

    // SHOT 5 (15.20 - 18.80): FIXED! Pauses at dry riverbank, resists drinking,
    // TURNS BACK RIGHT onto dry pebble/grass trail & walks away looking for the way home!
    else if (t < 18.80) {
      wRiver.visible = true;
      steamSys.group.visible = true;
      steamSys.update(t, -2.0, 0.1, -1.2, 2.6, 1.5, 1.2, 2.4, 0.22, 0.22);

      // 15.20 - 16.25: pauses on dry pebble bank (x = 0.45) staring left at river, resisting thirst
      // 16.25 - 18.80: turns back RIGHT (facing = 1) and walks away along the dry trail (x = 0.45 -> 3.85)!
      const turnDone = t >= 16.25;
      const walkU = ease(seg(t, 16.25, 18.80));
      const hx = lerp(0.45, 3.85, walkU);
      const hz = lerp(0.1, -1.2, walkU);
      hero.setTransform(hx, 0, hz, turnDone ? -0.15 : 0.15, 1.0);
      hero.update({
        facing: turnDone ? 1 : -1,
        pose: turnDone ? "walk" : "stand",
        walkPhase: (t - 16.25) * 7.2,
        lean: turnDone ? 0.14 : 0.08,
        expr: "exhausted",
        t,
        tornKnee: true,
        dusty: true,
      });

      // Camera follows him turning away from the river along the dry trail!
      camPos = [lerp(1.3, 3.4, walkU), 1.65, lerp(4.6, 3.9, walkU)];
      camLook = [hx, 0.92, hz];
    }

    // SHOT 6 (18.80 - 21.40): Hitchhiking on 3D desert highway -> riding with plaid-flannel driver!
    else if (t < 21.40) {
      wHighway.visible = true;
      bloomStr = 0.44; warmth = 0.18;
      sc.background = new T.Color(0xf4cf8e);
      sc.fog = new T.FogExp2(0xf5d49a, 0.018);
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

    // SHOT 7 (21.40 - 23.30): Collapsing on 3D cream sofa next to practical warm floor lamp!
    else if (t < 23.30) {
      wRoom.visible = true;
      bloomStr = 0.52; warmth = 0.16;
      sc.background = new T.Color(0x2d2638);
      sc.fog = new T.FogExp2(0x2d2638, 0.036);
      hero.setTransform(0.2, 0.22, -1.1, 0, 1.05);
      hero.update({ facing: -1, pose: "slump", expr: t > 22.3 ? "shock" : "exhausted", t, tornKnee: true, dusty: true });
      camPos = [lerp(-0.8, 0.4, seg(t, 21.4, 23.3)), 1.45, lerp(3.4, 2.7, seg(t, 21.4, 23.3))];
      camLook = [0.1, 0.95, -1.1];
    }

    // SHOT 8-10 (23.30 - 34.80): 3D Kitchen + Volumetric Cold Vapor around Refracting Ice Glass!
    else if (t < 34.80) {
      wKitchen.visible = true;
      bloomStr = 0.44; warmth = 0.16;
      sc.background = new T.Color(0xf2dec0);
      sc.fog = new T.FogExp2(0xf2dec0, 0.022);
      const isPour = t < 25.3;
      const isTest = t >= 25.3 && t < 29.1;

      // Volumetric cool vapor mist curling gently off the ice-cold stemmed glass!
      steamSys.group.visible = kGlass.visible;
      steamSys.update(t, 0.68, 1.42, 0.48, 0.36, 0.68, 0.28, 0.65, 0.38, 0.42);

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

    // SHOT 11-12 (34.80 - 42.65): Joyful dive into refracting 3D pool -> sand vortex -> 3D desert!
    else if (t < 42.65) {
      if (t < 38.45) {
        wPool.visible = true;
        poolVortex.visible = false;
        bloomStr = 0.42; warmth = 0.12;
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
        bloomStr = 0.50; warmth = 0.20;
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
        bloomStr = 0.48; warmth = 0.22;
        sc.background = new T.Color(0xf5bf62);
        sc.fog = new T.FogExp2(0xf5c46c, 0.026);
        const du = easeOut(seg(t, 40.4, 41.1));
        hero.setTransform(0, lerp(1.8, 0, du), 0, 0.2, 1.05);
        hero.update({ facing: 1, pose: "collapse", lean: 0.5, expr: "squint", t, sweat: 1 });
        camPos = [0.8, 1.75, 4.4];
        camLook = [0, 0.7, 0];
      }
    }

    // SHOT 13-16 (42.65 - 64.50): 3D Golden-Hour City Street + Practical Streetlamp + Curse Transfer!
    else {
      wCity.visible = true;
      bloomStr = 0.48; warmth = 0.22;
      sc.background = new T.Color(0xf5c27a);
      sc.fog = new T.FogExp2(0xf7cc8c, 0.016);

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
        bloomStr = 0.58;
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

        pMat.color.setHex(0xffdf78);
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

    // Living 3D details: bobbing ice cubes + organic handheld camera breathing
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

    // Render 3D scene -> offscreen target -> GLSL Bloom + Filmic Color Grade!
    postUniforms.uTime.value = (Math.round(t * FPS) * 0.137) % 17;
    postUniforms.uBloomStrength.value = bloomStr;
    postUniforms.uWarmth.value = warmth;
    postUniforms.uSepia.value = isFlashback ? 1.0 : 0.0;
    postUniforms.uFade.value = Math.max(1 - seg(t, 0, 0.4), seg(t, DURATION - 0.6, DURATION));

    renderer.setRenderTarget(rt);
    renderer.clear();
    renderer.render(sc, cam);
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);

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
