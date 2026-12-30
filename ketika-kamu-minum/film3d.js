// ============================================================================
// KETIKA KAMU MINUM — /stickman 3D World + Flat-Shaded Stickman Short Film
// 1080x1920 (9:16) @ 30 fps | Duration: 64.5s | 14 Animated Shots
// Uses the official /stickman flat-toon rim shader, 3D IK Person rig,
// planted-foot walk3(), soft blob shadows, and cinematic DoF/grain post shader.
// ============================================================================
(() => {
  const T = window.THREE;
  const W = 1080;
  const H = 1920;
  const FPS = 30;
  const DURATION = 64.5;

  // ==========================================================================
  // CORE MATH & HELPERS (100% deterministic, zero Math.random / Date.now)
  // ==========================================================================
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
  const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const smoothstep = (a, b, x) => ease(seg(x, a, b));
  function kf(t, k) {
    if (t <= k[0][0]) return k[0][1];
    for (let i = 1; i < k.length; i++) {
      if (t < k[i][0]) {
        return lerp(k[i - 1][1], k[i][1], ease((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0])));
      }
    }
    return k[k.length - 1][1];
  }
  function hash(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }
  function bl(t, list) {
    for (const b of list) {
      if (t > b && t < b + 0.16) return Math.sin(((t - b) / 0.16) * Math.PI);
    }
    return 0;
  }

  // ==========================================================================
  // OFFICIAL /stickman FLAT-TOON + WARM RIM SHADER & POST PIPELINE
  // ==========================================================================
  const LOOK = {
    L: { value: V(0.45, 0.72, 0.53).normalize() },
    R: { value: V(0.82, 0.25, 0.5).normalize() },
    rimC: { value: new T.Color("#ffc496") },
    rimK: { value: 1.0 },
    shade: { value: new T.Color("#c9b4d6") },
  };

  const VS = `
    varying vec3 vN, vP;
    varying vec2 vU;
    void main() {
      vU = uv;
      vec4 w = modelMatrix * vec4(position, 1.0);
      vP = w.xyz;
      vN = normalize(mat3(modelMatrix) * normal);
      gl_Position = projectionMatrix * viewMatrix * w;
    }
  `;
  const FS = `
    uniform vec3 col, L, R, rimC, shade;
    uniform float rimK, form, opacity;
    uniform sampler2D map;
    uniform bool hasMap;
    varying vec3 vN, vP;
    varying vec2 vU;
    void main() {
      vec3 c = col;
      float a = opacity;
      if (hasMap) {
        vec4 t = texture2D(map, vU);
        if (t.a < 0.08) discard;
        c = t.rgb;
        a *= t.a;
      }
      vec3 N = normalize(vN), Vw = normalize(cameraPosition - vP);
      float s = smoothstep(-0.12, 0.2, dot(N, L));
      c = mix(c, c * mix(shade, vec3(1.0), s), form);
      float f = 1.0 - max(dot(N, Vw), 0.0);
      float r = smoothstep(0.70, 0.74, f) * smoothstep(-0.1, 0.35, dot(N, R));
      c = mix(c, rimC, r * rimK * form);
      gl_FragColor = vec4(c, a);
    }
  `;

  function mat(c, o = {}) {
    return new T.ShaderMaterial({
      vertexShader: VS,
      fragmentShader: FS,
      side: o.side || T.FrontSide,
      transparent: !!o.transparent,
      depthWrite: o.depthWrite !== undefined ? o.depthWrite : !o.transparent,
      uniforms: {
        col: { value: new T.Color(c || "#ffffff") },
        map: { value: o.map || null },
        hasMap: { value: !!o.map },
        form: { value: o.form !== undefined ? o.form : 1.0 },
        opacity: { value: o.opacity !== undefined ? o.opacity : 1.0 },
        L: LOOK.L,
        R: LOOK.R,
        rimC: LOOK.rimC,
        rimK: LOOK.rimK,
        shade: LOOK.shade,
      },
    });
  }

  function mesh(g, m) {
    return new T.Mesh(g, m);
  }

  function texture(w, h, fn) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    fn(c.getContext("2d"), w, h);
    const tx = new T.CanvasTexture(c);
    tx.anisotropy = 4;
    return tx;
  }

  // Soft blob contact shadow (painted like 2D)
  const blobT = texture(128, 128, (x, w) => {
    const g = x.createRadialGradient(w / 2, w / 2, 4, w / 2, w / 2, w / 2);
    g.addColorStop(0, "rgba(18, 10, 28, 0.58)");
    g.addColorStop(0.6, "rgba(18, 10, 28, 0.30)");
    g.addColorStop(1, "rgba(18, 10, 28, 0)");
    x.fillStyle = g;
    x.fillRect(0, 0, w, w);
  });
  function blob(parent, w = 1.1, d = 0.6) {
    const m = new T.Mesh(
      new T.PlaneGeometry(w, d),
      new T.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.015;
    m.renderOrder = 2;
    parent.add(m);
    return m;
  }

  // Renderer + Depth-of-Field / Warm Dusk Soft-Light / Grain / Vignette Post Pass
  const glCanvas = document.getElementById("c");
  const R = new T.WebGLRenderer({ canvas: glCanvas, antialias: false, preserveDrawingBuffer: true });
  R.setSize(W, H, false);
  R.setPixelRatio(1);
  R.toneMapping = T.NoToneMapping;

  function makePost() {
    const dt = new T.DepthTexture(W, H, T.UnsignedIntType);
    const rt = new T.WebGLRenderTarget(W, H, { depthTexture: dt });
    const qs = new T.Scene();
    const qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const qm = new T.Mesh(new T.PlaneGeometry(2, 2));
    qs.add(qm);

    const P = {
      c: { value: rt.texture },
      dp: { value: dt },
      focus: { value: 4.0 },
      ap: { value: 0.14 },
      near: { value: 0.08 },
      far: { value: 90.0 },
      fade: { value: 0.0 },
      sepia: { value: 0.0 },
      time: { value: 0.0 },
    };

    qm.material = new T.ShaderMaterial({
      uniforms: P,
      depthTest: false,
      depthWrite: false,
      vertexShader: `
        varying vec2 v;
        void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
      `,
      fragmentShader: `
        uniform sampler2D c, dp;
        uniform float focus, ap, near, far, fade, sepia, time;
        varying vec2 v;
        float lz(vec2 u) {
          float d = texture2D(dp, u).x * 2.0 - 1.0;
          return 2.0 * near * far / (far + near - d * (far - near));
        }
        float h(vec2 p) {
          return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
        }
        void main() {
          float z = lz(v);
          float coc = clamp(abs(z - focus) / max(z, 0.1) * ap, 0.0, 1.0);
          vec2 px = vec2(1.0 / 1080.0, 1.0 / 1920.0);
          vec3 s = texture2D(c, v).rgb;
          float n = 1.0;
          if (coc > 0.02) {
            float rad = coc * 16.0;
            for (float i = 1.0; i <= 14.0; i++) {
              float a = i * 2.39996;
              float r = sqrt(i / 14.0) * rad;
              vec2 o = vec2(cos(a), sin(a)) * r * px;
              float zz = lz(v + o);
              float k = zz < z - 0.06 ? clamp(abs(zz - focus) / max(zz, 0.1) * ap * 1.5, 0.0, 1.0) : 1.0;
              s += texture2D(c, v + o).rgb * k;
              n += k;
            }
            s /= n;
          }
          vec3 col = s;
          // Optional sepia memory wash for flashback
          if (sepia > 0.005) {
            float lum = dot(col, vec3(0.299, 0.587, 0.114));
            vec3 sep = vec3(lum * 1.08, lum * 0.90, lum * 0.68);
            col = mix(col, sep, sepia * 0.78);
          }
          // /stickman warm soft-light grade + dusk vignette + fine film grain
          vec2 q = (v - 0.5) * vec2(1080.0, 1920.0);
          float vg = smoothstep(520.0, 1180.0, length(q));
          col = mix(col, vec3(0.078, 0.031, 0.133), vg * 0.52);
          vec3 b = vec3(1.0, 0.72, 0.59);
          col = mix(col, (1.0 - 2.0 * b) * col * col + 2.0 * b * col, 0.42);
          col += (h(v * vec2(1080.0, 1920.0) + time) - 0.5) * 0.020;
          col *= 1.0 - fade;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    return {
      P,
      render(sc, cam) {
        R.setRenderTarget(rt);
        R.clear();
        R.render(sc, cam);
        R.setRenderTarget(null);
        R.render(qs, qc);
      },
    };
  }
  const post = makePost();

  // ==========================================================================
  // 3D ARTICULATED STICKMAN RIG (Official /stickman Person with 3D IK!)
  // ==========================================================================
  const UP = V(0, 1, 0);
  const THIGH = 0.33, SHIN = 0.33, SPINE = 0.52, UA = 0.27, FA = 0.26, HR = 0.23, STAND = 0.72, ANK = 0.07;

  function setLimb(o, a, b, L) {
    o.position.copy(a).add(b).multiplyScalar(0.5);
    const d = b.clone().sub(a);
    const l = d.length() || 1e-4;
    o.quaternion.setFromUnitVectors(UP, d.divideScalar(l));
    o.scale.y = l / L;
  }

  function ik3(a, t, l1, l2, pole) {
    const dv = t.clone().sub(a);
    let d = dv.length();
    d = clamp(d, Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.002);
    const dir = dv.normalize();
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const pp = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
    return {
      e: a.clone().add(dir.clone().multiplyScalar(x)).add(pp.multiplyScalar(h)),
      h: a.clone().add(dir.clone().multiplyScalar(d)),
    };
  }

  // Character palettes matching the 4 reference images + /stickman warmth!
  const HERO_PAL = { skin: "#F8E9CC", cloth: "#A2A8B2", hood: "#7F8691", face: "#1C1A2B", leg: "#3E6599", shoe: "#17141F" };
  const WOMAN_PAL = { skin: "#F8E9CC", cloth: "#E8528E", hood: "#C03970", face: "#1C1A2B", leg: "#231F33", shoe: "#F2EDE4", shades: true };
  const POOR_PAL = { skin: "#E5D2B5", cloth: "#9A7D5E", hood: "#785E45", face: "#1C1A2B", leg: "#3D322A", shoe: "#261E19" };

  class Person {
    constructor(parent, c) {
      this.c = c;
      const g = (this.g = new T.Group());
      parent.add(g);
      const cl = mat(c.cloth), hd = mat(c.hood), lg = mat(c.leg), sk = mat(c.skin), sh = mat(c.shoe);
      const ink = new T.MeshBasicMaterial({ color: c.face });
      const cap = (r, L, m) => { const o = mesh(new T.CapsuleGeometry(r, L, 6, 14), m); g.add(o); return o; };

      this.torso = mesh(new T.CapsuleGeometry(0.21, 0.30, 8, 20), cl);
      g.add(this.torso);
      this.hoodM = mesh(new T.TorusGeometry(0.13, 0.058, 10, 22), hd);
      g.add(this.hoodM);
      this.back = mesh(new T.SphereGeometry(0.15, 14, 10), hd);
      g.add(this.back);

      this.limbs = {};
      for (const k of ["l", "r"]) {
        const L = (this.limbs[k] = {
          th: cap(0.084, THIGH, lg),
          sh: cap(0.068, SHIN, lg),
          ua: cap(0.066, UA, cl),
          fa: cap(0.054, FA, cl),
          shoe: mesh(new T.CapsuleGeometry(0.056, 0.15, 4, 10), sh),
          fist: mesh(new T.SphereGeometry(0.062, 12, 10), sk),
        });
        g.add(L.shoe, L.fist);
      }

      const Head = (this.head = new T.Group());
      g.add(Head);
      Head.add(mesh(new T.SphereGeometry(HR, 28, 20), sk));
      this.eyes = [];
      this.brows = [];
      const eG = new T.SphereGeometry(1, 10, 8);
      const bG = new T.CapsuleGeometry(0.011, 0.062, 3, 6);
      for (const s of [-1, 1]) {
        const e = new T.Mesh(eG, ink);
        e.rotation.y = s * 0.38;
        Head.add(e);
        this.eyes.push(e);
        const b = new T.Mesh(bG, ink);
        b.position.z = 0.205;
        b.rotation.y = s * 0.4;
        Head.add(b);
        this.brows.push(b);
      }
      this.mouth = new T.Mesh(new T.BufferGeometry(), ink);
      Head.add(this.mouth);

      if (c.shades) {
        const gm = new T.MeshBasicMaterial({ color: "#12101A" });
        for (const s of [-1, 1]) {
          const l = new T.Mesh(new T.CapsuleGeometry(0.048, 0.048, 6, 12), gm);
          l.rotation.z = Math.PI / 2;
          l.scale.set(0.95, 1.0, 0.24);
          l.position.set(s * 0.088, 0.036, 0.226);
          l.rotation.y = s * 0.34;
          Head.add(l);
        }
        const br = new T.Mesh(new T.BoxGeometry(0.07, 0.014, 0.02), gm);
        br.position.set(0, 0.042, 0.228);
        Head.add(br);
      }
    }

    pose(p) {
      const yaw = p.yaw || 0, lean = p.lean || 0;
      const F = V(Math.sin(yaw), 0, Math.cos(yaw));
      const S = V(Math.cos(yaw), 0, -Math.sin(yaw));
      const P = V(...p.pos);
      const U = UP.clone().multiplyScalar(Math.cos(lean)).add(F.clone().multiplyScalar(Math.sin(lean))).normalize();
      const Fd = F.clone().sub(U.clone().multiplyScalar(F.dot(U))).normalize();
      const Sd = U.clone().cross(Fd).normalize();
      const C = P.clone().add(U.clone().multiplyScalar(SPINE));
      const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(Sd, U, Fd));
      const br = Math.sin(p.breath || 0) * 0.006;

      this.torso.position.copy(P).add(U.clone().multiplyScalar(0.24));
      this.torso.quaternion.copy(q);
      this.torso.scale.set(1.22, 1 + br, 0.9);
      const nk = C.clone().add(U.clone().multiplyScalar(0.05));
      this.hoodM.position.copy(nk).add(Fd.clone().multiplyScalar(-0.01));
      this.hoodM.quaternion.copy(q).multiply(new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2 - 0.2, 0, 0)));
      this.back.position.copy(nk).add(Fd.clone().multiplyScalar(-0.1)).add(U.clone().multiplyScalar(-0.03));
      this.back.scale.set(1.12, 0.8, 0.7);
      this.back.quaternion.copy(q);

      for (const k of ["l", "r"]) {
        const s = k === "l" ? 1 : -1;
        const L = this.limbs[k];
        const hip = P.clone().add(Sd.clone().multiplyScalar(s * 0.115));
        const ft = V(...p.feet[k]);
        const kneePole = p.kneePole ? V(...p.kneePole) : F.clone().add(V(0, 0.15, 0));
        const ki = ik3(hip, ft, THIGH, SHIN, kneePole);
        setLimb(L.th, hip, ki.e, THIGH);
        setLimb(L.sh, ki.e, ki.h, SHIN);
        L.shoe.position.copy(ft).add(V(Math.sin(yaw) * 0.055, -0.012, Math.cos(yaw) * 0.055));
        L.shoe.quaternion.setFromUnitVectors(UP, V(Math.sin(yaw), 0, Math.cos(yaw)));

        const sh = C.clone().add(U.clone().multiplyScalar(-0.07)).add(Sd.clone().multiplyScalar(s * 0.25));
        const ht = p.hands && p.hands[k]
          ? V(...p.hands[k])
          : sh.clone().add(U.clone().multiplyScalar(-0.48)).add(Sd.clone().multiplyScalar(s * 0.05)).add(Fd.clone().multiplyScalar(0.03));
        const pole = p.pole && p.pole[k]
          ? V(...p.pole[k])
          : Fd.clone().multiplyScalar(-1).add(Sd.clone().multiplyScalar(s * 0.5)).add(U.clone().multiplyScalar(-0.25));
        const ar = ik3(sh, ht, UA, FA, pole);
        setLimb(L.ua, sh, ar.e, UA);
        setLimb(L.fa, ar.e, ar.h, FA);
        L.fist.visible = !!(p.hand && p.hand[k] === "fist");
        L.fist.position.copy(ar.h).add(ar.h.clone().sub(ar.e).normalize().multiplyScalar(0.032));
      }

      this.head.position.copy(C).add(U.clone().multiplyScalar(0.07 + HR - 0.02));
      this.head.quaternion.copy(q).multiply(new T.Quaternion().setFromEuler(new T.Euler(p.hp || 0, p.hy || 0, p.hr || 0, "YXZ")));

      const f = p.face || {};
      const blv = f.blink || 0;
      const lx = (f.look || 0) * 0.03;
      const ly = (f.lookY || 0) * 0.018;
      this.eyes.forEach((e, i) => {
        const s = i ? 1 : -1;
        e.position.set(s * 0.085 + lx, 0.035 + ly, 0.214);
        const wide = f.wide ? 1.35 : 1.0;
        e.scale.set(0.019 * wide, lerp(0.034 * wide, 0.004, blv), 0.008);
      });
      // Remember /stickman 3D rule: positive sad = angry, negative sad = worried/sad!
      this.brows.forEach((b, i) => {
        const s = i ? 1 : -1;
        b.position.y = 0.115 + (f.brow || 0) * 0.022 + ly;
        b.position.x = s * 0.085 + lx;
        b.rotation.z = Math.PI / 2 + s * (f.sad || 0) * 0.32;
      });
      const m = f.mouth || 0;
      const mw = f.open ? 0.055 : 0.072;
      const cp = (x, y) => {
        const v = V(x + lx, y, 0);
        v.z = Math.sqrt(Math.max(0.001, 0.0545 - x * x - y * y));
        return v;
      };
      const cv = new T.QuadraticBezierCurve3(
        cp(-mw, -0.092 + m * 0.022),
        cp(0, -0.092 - m * 0.055),
        cp(mw, -0.092 + m * 0.022)
      );
      this.mouth.geometry.dispose();
      this.mouth.geometry = new T.TubeGeometry(cv, 8, f.open ? 0.024 : 0.009, 6, false);
    }
  }

  // Foot-locked 3D gait along a path (feet never slide!)
  function gait(s, L) {
    const p = s / L, n = Math.floor(p), u = p - n;
    const st = (n + 0.5) * L, a = (n - 0.5) * L, b = (n + 1.5) * L;
    const sx = lerp(a, b, ease(u)), lift = Math.sin(u * Math.PI) * 0.1;
    const even = n % 2 === 0, pl = [st, 0], pr = [sx, lift];
    return { l: even ? pl : pr, r: even ? pr : pl, bob: Math.abs(Math.sin(u * Math.PI)) * 0.018 };
  }
  function walk3(o) {
    const pts = o.pts, Ls = [0];
    for (let i = 1; i < pts.length; i++) Ls.push(Ls[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const T_ = Ls[Ls.length - 1], st = o.stride || 0.62;
    const P = (d) => {
      d = clamp(d, -1, T_ + 1);
      let i = 1;
      while (i < pts.length - 1 && Ls[i] < d) i++;
      const k = (d - Ls[i - 1]) / (Ls[i] - Ls[i - 1] || 1);
      const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
      return { x: lerp(a[0], b[0], k), z: lerp(a[1], b[1], k), dx: dx / l, dz: dz / l };
    };
    const dist = (t) => {
      const u = seg(t, o.t0, o.t1), r = 0.12;
      return T_ * (u < r ? (u * u) / (2 * r * (1 - r)) : u > 1 - r ? 1 - ((1 - u) * (1 - u)) / (2 * r * (1 - r)) : (u - r / 2) / (1 - r));
    };
    return {
      at(t, y0 = STAND) {
        const s = dist(t), g = gait(s, st), c = P(s);
        const walking = ease(seg(t, o.t0, o.t0 + 0.25)) * (1 - ease(seg(t, o.t1 - 0.25, o.t1)));
        const nx = c.dz, nz = -c.dx, yaw = Math.atan2(c.dx, c.dz);
        const foot = (k, sd) => {
          const f = g[k], q = P(f[0]);
          const w = [q.x + nx * sd * 0.115, ANK + f[1], q.z + nz * sd * 0.115];
          const stand = [c.x + nx * sd * 0.13, ANK, c.z + nz * sd * 0.13];
          return [lerp(stand[0], w[0], walking), lerp(stand[1], w[1], walking), lerp(stand[2], w[2], walking)];
        };
        const l = foot("l", 1), r = foot("r", -1);
        const sw = (l[0] - r[0]) * c.dx + (l[2] - r[2]) * c.dz;
        const hand = (sd, q) => [c.x + nx * sd * 0.32 + c.dx * q * 0.48 * walking, y0 - 0.03, c.z + nz * sd * 0.32 + c.dz * q * 0.48 * walking];
        return { pos: [c.x, y0 - g.bob * walking, c.z], yaw, feet: { l, r }, hands: { l: hand(1, -sw), r: hand(-1, sw) }, x: c.x, z: c.z, walking };
      },
    };
  }

  // ==========================================================================
  // 3D PROPS: Cup, Glass w/ Ice Cubes, Car, Cute 3D White Dog, Sand Particles
  // ==========================================================================
  function makeIceGlass3D(parent, scale = 1.0) {
    const G = new T.Group();
    const glassMat = mat("#D9F2FF", { transparent: true, opacity: 0.38, form: 0.4, side: T.DoubleSide });
    const waterMat = mat("#64C6EB", { transparent: true, opacity: 0.72, form: 0.3 });
    const iceMat = mat("#ECF9FF", { transparent: true, opacity: 0.85, form: 0.8 });

    const wall = mesh(new T.CylinderGeometry(0.11, 0.088, 0.25, 24, 1, true), glassMat);
    wall.position.y = 0.125;
    const base = mesh(new T.CylinderGeometry(0.088, 0.088, 0.015, 24), glassMat);
    base.position.y = 0.008;
    const water = mesh(new T.CylinderGeometry(0.10, 0.082, 0.20, 22), waterMat);
    water.position.y = 0.11;
    const ice1 = mesh(new T.BoxGeometry(0.062, 0.062, 0.062), iceMat);
    ice1.position.set(-0.025, 0.175, 0.015);
    ice1.rotation.set(0.3, 0.4, 0.2);
    const ice2 = mesh(new T.BoxGeometry(0.058, 0.058, 0.058), iceMat);
    ice2.position.set(0.032, 0.155, -0.02);
    ice2.rotation.set(-0.2, 0.8, 0.4);
    G.add(water, ice1, ice2, wall, base);
    G.scale.setScalar(scale);
    parent.add(G);
    return { G, water, ice1, ice2 };
  }

  function makeCar3D(parent) {
    const G = new T.Group();
    const bodyM = mat("#2B8A8A");
    const cabinM = mat("#247474");
    const winM = mat("#CBEAF7", { form: 0.2 });
    const tireM = mat("#1C1A24");
    const rimM = mat("#D6DCE4");

    const lower = mesh(new T.BoxGeometry(2.6, 0.56, 1.25), bodyM);
    lower.position.y = 0.52;
    const upper = mesh(new T.BoxGeometry(1.35, 0.48, 1.12), cabinM);
    upper.position.set(-0.1, 0.98, 0);
    const winSide = mesh(new T.BoxGeometry(1.15, 0.34, 1.16), winM);
    winSide.position.set(-0.1, 0.98, 0);
    const headL = mesh(new T.BoxGeometry(0.08, 0.14, 0.96), mat("#FFE58F", { form: 0 }));
    headL.position.set(1.3, 0.54, 0);
    const tailL = mesh(new T.BoxGeometry(0.08, 0.14, 0.96), mat("#E63946", { form: 0 }));
    tailL.position.set(-1.3, 0.54, 0);

    const wheels = [];
    for (const wx of [-0.78, 0.78]) {
      for (const wz of [-0.64, 0.64]) {
        const w = new T.Group();
        w.position.set(wx, 0.28, wz);
        const tire = mesh(new T.CylinderGeometry(0.28, 0.28, 0.16, 20), tireM);
        tire.rotation.x = Math.PI / 2;
        const hub = mesh(new T.CylinderGeometry(0.13, 0.13, 0.18, 14), rimM);
        hub.rotation.x = Math.PI / 2;
        w.add(tire, hub);
        G.add(w);
        wheels.push(w);
      }
    }
    G.add(lower, upper, winSide, headL, tailL);
    const sh = blob(G, 3.0, 1.6);
    sh.position.y = 0.02;
    parent.add(G);
    return { G, wheels };
  }

  function makeDog3D(parent) {
    const G = new T.Group();
    const wM = mat("#F8F6F1");
    const inkM = new T.MeshBasicMaterial({ color: "#17141F" });
    const collarM = mat("#E8528E");

    const body = mesh(new T.CapsuleGeometry(0.11, 0.26, 6, 12), wM);
    body.rotation.z = Math.PI / 2;
    body.position.set(0, 0.26, 0);
    const head = mesh(new T.SphereGeometry(0.12, 16, 12), wM);
    head.position.set(0.22, 0.36, 0);
    const snout = mesh(new T.BoxGeometry(0.12, 0.08, 0.09), wM);
    snout.position.set(0.32, 0.34, 0);
    const nose = mesh(new T.SphereGeometry(0.026, 8, 8), inkM);
    nose.position.set(0.38, 0.35, 0);
    const collar = mesh(new T.TorusGeometry(0.09, 0.022, 8, 14), collarM);
    collar.position.set(0.14, 0.31, 0);
    collar.rotation.y = Math.PI / 2;
    const earL = mesh(new T.CapsuleGeometry(0.035, 0.08, 4, 8), wM);
    earL.position.set(0.18, 0.41, 0.1);
    const earR = earL.clone();
    earR.position.z = -0.1;
    const tail = mesh(new T.CapsuleGeometry(0.022, 0.14, 4, 8), wM);
    tail.position.set(-0.22, 0.35, 0);
    tail.rotation.z = 0.7;

    const legs = [];
    const legPos = [[-0.12, 0.06], [-0.12, -0.06], [0.12, 0.06], [0.12, -0.06]];
    for (const [lx, lz] of legPos) {
      const lg = mesh(new T.CapsuleGeometry(0.026, 0.16, 4, 8), inkM);
      lg.position.set(lx, 0.11, lz);
      G.add(lg);
      legs.push(lg);
    }
    G.add(body, head, snout, nose, collar, earL, earR, tail);
    blob(G, 0.65, 0.32);
    parent.add(G);
    return {
      G,
      animate(t, walkPhase) {
        G.position.y = Math.abs(Math.sin(walkPhase)) * 0.035;
        tail.rotation.x = Math.sin(t * 14) * 0.45;
        legs[0].rotation.z = Math.sin(walkPhase) * 0.55;
        legs[3].rotation.z = Math.sin(walkPhase) * 0.55;
        legs[1].rotation.z = -Math.sin(walkPhase) * 0.55;
        legs[2].rotation.z = -Math.sin(walkPhase) * 0.55;
      },
    };
  }

  // Reusable 3D particle cloud (sand spray, blowing desert sand, curse transfer)
  function makeParticleSystem(parent, count, color, size = 0.05) {
    const geom = new T.SphereGeometry(size, 6, 5);
    const m = mat(color, { form: 0.3 });
    const inst = new T.InstancedMesh(geom, m, count);
    inst.frustumCulled = false;
    parent.add(inst);
    const dummy = new T.Object3D();
    return {
      inst,
      set(i, x, y, z, s = 1) {
        dummy.position.set(x, y, z);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      },
      commit() {
        inst.instanceMatrix.needsUpdate = true;
      },
    };
  }

  // ==========================================================================
  // BUILD ALL 5 3D WORLDS (Toggled cleanly by scene visibility)
  // ==========================================================================
  const sc = new T.Scene();
  const cam = new T.PerspectiveCamera(42, W / H, 0.08, 90);

  // --- WORLD 1: 3D DESERT & RIVER CANYON ---
  const wDesert = new T.Group();
  sc.add(wDesert);
  {
    // Painted warm desert sky dome backdrop plane
    const skyT = texture(512, 512, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#5E4378");
      g.addColorStop(0.35, "#E0845C");
      g.addColorStop(0.7, "#F5B86E");
      g.addColorStop(1, "#FBE0AE");
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
      const sg = x.createRadialGradient(w * 0.72, h * 0.32, 10, w * 0.72, h * 0.32, 130);
      sg.addColorStop(0, "rgba(255,252,232,0.95)");
      sg.addColorStop(1, "rgba(255,220,145,0)");
      x.fillStyle = sg;
      x.fillRect(0, 0, w, h);
    });
    const skyP = mesh(new T.PlaneGeometry(46, 28), mat(null, { map: skyT, form: 0 }));
    skyP.position.set(0, 7, -18);
    wDesert.add(skyP);

    // Sculpted 3D rolling sand terrain
    const dGeo = new T.PlaneGeometry(36, 26, 36, 26);
    dGeo.rotateX(-Math.PI / 2);
    const pos = dGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i), pz = pos.getZ(i);
      const distCenter = Math.hypot(px, pz);
      const flatCenter = smoothstep(1.2, 4.5, distCenter);
      const y = (Math.sin(px * 0.38 + pz * 0.22) * 0.65 + Math.cos(pz * 0.32) * 0.45) * flatCenter;
      pos.setY(i, y);
    }
    dGeo.computeVertexNormals();
    const duneM = mesh(dGeo, mat("#EAA85C", { form: 0.75 }));
    wDesert.add(duneM);

    // 3D rocky mesas in the distance
    const mesaM = mat("#B86538");
    [[-6.5, 1.8, -10, 4.2, 3.6, 2.8], [5.8, 2.2, -12, 5.2, 4.4, 3.2], [0.5, 1.4, -14, 6.0, 2.8, 2.4]].forEach(([x, y, z, sx, sy, sz]) => {
      const m = mesh(new T.CylinderGeometry(sx * 0.55, sx * 0.8, sy, 7), mesaM);
      m.position.set(x, y * 0.5, z);
      wDesert.add(m);
    });
  }
  // 3D River strip (shown in Shot 3-4, fades out when river turns to desert!)
  const riverTex = texture(256, 512, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, "#245F8C");
    g.addColorStop(0.5, "#3FA3D1");
    g.addColorStop(1, "#245F8C");
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    x.strokeStyle = "rgba(225,248,255,0.55)";
    x.lineWidth = 4;
    for (let i = 0; i < 24; i++) {
      const rx = hash(i * 3.1) * (w - 40) + 20;
      const ry = hash(i * 7.3) * h;
      x.beginPath();
      x.moveTo(rx, ry);
      x.lineTo(rx, ry + 36);
      x.stroke();
    }
  });
  riverTex.wrapS = T.RepeatWrapping;
  riverTex.wrapT = T.RepeatWrapping;
  const riverMat = mat(null, { map: riverTex, form: 0.2, transparent: true, opacity: 1.0 });
  const riverMesh = mesh(new T.PlaneGeometry(3.2, 24), riverMat);
  riverMesh.rotation.x = -Math.PI / 2;
  riverMesh.position.set(-1.95, 0.04, -2);
  wDesert.add(riverMesh);

  // --- WORLD 2: 3D DESERT HIGHWAY (Shot 5) ---
  const wHighway = new T.Group();
  sc.add(wHighway);
  {
    const hSkyT = texture(256, 512, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#4F376B");
      g.addColorStop(0.45, "#E08458");
      g.addColorStop(1, "#FAD89E");
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
    });
    const hSky = mesh(new T.PlaneGeometry(46, 28), mat(null, { map: hSkyT, form: 0 }));
    hSky.position.set(0, 7, -18);
    wHighway.add(hSky);

    const sandGround = mesh(new T.PlaneGeometry(46, 30), mat("#E6A75C", { form: 0.2 }));
    sandGround.rotation.x = -Math.PI / 2;
    wHighway.add(sandGround);

    const roadTex = texture(512, 128, (x, w, h) => {
      x.fillStyle = "#3A3945";
      x.fillRect(0, 0, w, h);
      x.fillStyle = "#F4C44E";
      for (let i = 0; i < 6; i++) x.fillRect(i * 90 + 10, h * 0.46, 52, 8);
    });
    roadTex.wrapS = T.RepeatWrapping;
    roadTex.repeat.set(6, 1);
    const road = mesh(new T.PlaneGeometry(42, 3.2), mat(null, { map: roadTex, form: 0 }));
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.02, 0.9);
    wHighway.add(road);

    // 3D Cacti along the highway
    const cacM = mat("#587D48");
    [[-3.6, -2.2], [2.8, -2.5], [6.2, -3.1]].forEach(([cx, cz]) => {
      const cg = new T.Group();
      cg.position.set(cx, 0, cz);
      const trunk = mesh(new T.CapsuleGeometry(0.14, 1.3, 6, 10), cacM);
      trunk.position.y = 0.72;
      const arm = mesh(new T.CapsuleGeometry(0.10, 0.55, 6, 10), cacM);
      arm.position.set(0.28, 0.85, 0);
      arm.rotation.z = -0.35;
      cg.add(trunk, arm);
      wHighway.add(cg);
    });
  }
  const car3d = makeCar3D(wHighway);

  // --- WORLD 3: 3D WARM SUNLIT KITCHEN (Shots 6-8) ---
  const wKitchen = new T.Group();
  sc.add(wKitchen);
  {
    // Painted backsplash & sunlit window wall
    const wallT = texture(1024, 640, (x, w, h) => {
      x.fillStyle = "#ECD3B2";
      x.fillRect(0, 0, w, h);
      const cols = ["#4C7C8A", "#C97D4B", "#E8C488", "#5E8B78", "#B85C44"];
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 18; c++) {
          x.fillStyle = cols[(r * 5 + c * 3) % cols.length];
          x.fillRect(c * 58, 250 + r * 58, 54, 54);
        }
      }
      // Upper cabinets on left
      x.fillStyle = "#487673";
      x.fillRect(0, 0, 560, 240);
      x.strokeStyle = "#2A4745";
      x.lineWidth = 6;
      x.strokeRect(18, 18, 250, 204);
      x.strokeRect(290, 18, 250, 204);
      // Bright sunlit window on right
      x.fillStyle = "#FFF5D6";
      x.fillRect(620, 24, 360, 360);
      x.strokeStyle = "#8A5A32";
      x.lineWidth = 16;
      x.strokeRect(620, 24, 360, 360);
      x.beginPath();
      x.moveTo(800, 24); x.lineTo(800, 384);
      x.moveTo(620, 204); x.lineTo(980, 204);
      x.stroke();
    });
    const kWall = mesh(new T.PlaneGeometry(10, 6.2), mat(null, { map: wallT, form: 0 }));
    kWall.position.set(0, 2.8, -2.4);
    wKitchen.add(kWall);

    const kFloor = mesh(new T.PlaneGeometry(12, 10), mat("#6B4636", { form: 0 }));
    kFloor.rotation.x = -Math.PI / 2;
    wKitchen.add(kFloor);

    // 3D Wooden kitchen counter/table in front of hero
    const kTable = mesh(new T.BoxGeometry(2.6, 0.08, 1.05), mat("#B57440"));
    kTable.position.set(0.35, 0.82, 0.15);
    wKitchen.add(kTable);
    const kBase = mesh(new T.BoxGeometry(2.3, 0.8, 0.85), mat("#7A4925"));
    kBase.position.set(0.35, 0.4, 0.15);
    wKitchen.add(kBase);

    // Metal faucet on counter right
    const fM = mat("#B8C4CE");
    const fPipe = mesh(new T.CylinderGeometry(0.028, 0.032, 0.42, 12), fM);
    fPipe.position.set(1.25, 1.05, -0.15);
    const fSpout = mesh(new T.CylinderGeometry(0.024, 0.024, 0.24, 12), fM);
    fSpout.rotation.z = Math.PI / 2;
    fSpout.position.set(1.13, 1.24, -0.15);
    wKitchen.add(fPipe, fSpout);
  }
  const kitchenGlass = makeIceGlass3D(wKitchen, 1.65);
  kitchenGlass.G.position.set(0.45, 0.86, 0.25);
  const faucetDrop = mesh(new T.SphereGeometry(0.026, 8, 8), mat("#8CE0FF", { form: 0.2 }));
  wKitchen.add(faucetDrop);

  // --- WORLD 4: 3D BACKYARD SWIMMING POOL -> SAND VORTEX (Shots 9-10) ---
  const wPool = new T.Group();
  sc.add(wPool);
  {
    const tileT = texture(512, 512, (x, w, h) => {
      x.fillStyle = "#C97B53";
      x.fillRect(0, 0, w, h);
      x.strokeStyle = "rgba(92,46,24,0.38)";
      x.lineWidth = 4;
      for (let i = 0; i <= 8; i++) {
        x.beginPath(); x.moveTo(0, i * 64); x.lineTo(w, i * 64); x.stroke();
        x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, h); x.stroke();
      }
    });
    tileT.wrapS = T.RepeatWrapping;
    tileT.wrapT = T.RepeatWrapping;
    tileT.repeat.set(6, 6);
    const patio = mesh(new T.PlaneGeometry(28, 28), mat(null, { map: tileT, form: 0.15 }));
    patio.rotation.x = -Math.PI / 2;
    wPool.add(patio);

    // Pool coping stone rim
    const rim = mesh(new T.BoxGeometry(4.6, 0.12, 6.2), mat("#E8DCC4", { form: 0.4 }));
    rim.position.set(0, 0.04, 0);
    wPool.add(rim);

    // Surrounding garden shrubs
    const shM = mat("#4A8A4E");
    [[-3.6, -3.4], [3.6, -3.2], [-3.8, 2.8], [3.8, 3.0], [0, -4.4]].forEach(([sx, sz]) => {
      const s = mesh(new T.SphereGeometry(0.95, 14, 12), shM);
      s.position.set(sx, 0.55, sz);
      wPool.add(s);
    });
  }
  // Pool water surface
  const poolWaterMat = mat("#2FA3CE", { form: 0.15 });
  const poolWater = mesh(new T.PlaneGeometry(4.0, 5.6), poolWaterMat);
  poolWater.rotation.x = -Math.PI / 2;
  poolWater.position.set(0, 0.115, 0);
  wPool.add(poolWater);

  // Swirling 3D sand vortex disc that expands & spins over the pool!
  const vortexT = texture(512, 512, (x, w, h) => {
    const cx = w / 2, cy = h / 2;
    const g = x.createRadialGradient(cx, cy, 12, cx, cy, w * 0.48);
    g.addColorStop(0, "#3D210B");
    g.addColorStop(0.2, "#9A5B22");
    g.addColorStop(0.6, "#EBB260");
    g.addColorStop(0.88, "#F7CF88");
    g.addColorStop(1, "rgba(247,207,136,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    for (let k = 0; k < 8; k++) {
      x.strokeStyle = k % 2 === 0 ? "rgba(255,235,180,0.75)" : "rgba(165,96,32,0.7)";
      x.lineWidth = 14;
      x.beginPath();
      for (let s = 0; s <= 24; s++) {
        const u = s / 24, r = lerp(225, 12, u), a = k * (Math.PI / 4) + u * 4.2;
        if (s === 0) x.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        else x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
      x.stroke();
    }
  });
  const vortexMesh = mesh(
    new T.CircleGeometry(2.5, 36),
    mat(null, { map: vortexT, form: 0, transparent: true, opacity: 1.0 })
  );
  vortexMesh.rotation.x = -Math.PI / 2;
  vortexMesh.position.set(0, 0.135, 0);
  wPool.add(vortexMesh);

  // --- WORLD 5: 3D GOLDEN-HOUR BRICK CITY STREET (Shots 11-14) ---
  const wCity = new T.Group();
  sc.add(wCity);
  {
    const cSkyT = texture(256, 512, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#6E4B7B");
      g.addColorStop(0.42, "#E89A64");
      g.addColorStop(0.75, "#F6C88B");
      g.addColorStop(1, "#FCE6BC");
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
    });
    const cSky = mesh(new T.PlaneGeometry(40, 26), mat(null, { map: cSkyT, form: 0 }));
    cSky.position.set(0, 7, -16);
    wCity.add(cSky);

    // Brick building wall along z = -1.6
    const brickT = texture(1024, 512, (x, w, h) => {
      x.fillStyle = "#BD5E3A";
      x.fillRect(0, 0, w, h);
      x.strokeStyle = "rgba(62,26,14,0.32)";
      x.lineWidth = 4;
      for (let r = 0; r < 16; r++) {
        x.beginPath(); x.moveTo(0, r * 32); x.lineTo(w, r * 32); x.stroke();
        for (let c = 0; c < 14; c++) {
          const ox = (r % 2) * 36 + c * 74;
          x.beginPath(); x.moveTo(ox, r * 32); x.lineTo(ox, (r + 1) * 32); x.stroke();
        }
      }
      // Teal storefront door & window
      x.fillStyle = "#2E5A58";
      x.fillRect(580, 180, 150, 332);
      x.fillStyle = "#FFD69C";
      x.fillRect(220, 130, 140, 140);
      x.strokeStyle = "#3D2418";
      x.lineWidth = 10;
      x.strokeRect(580, 180, 150, 332);
      x.strokeRect(220, 130, 140, 140);
    });
    const bWall = mesh(new T.PlaneGeometry(18, 6.4), mat(null, { map: brickT, form: 0.2 }));
    bWall.position.set(0, 3.2, -1.6);
    wCity.add(bWall);

    // Sidewalk & street floor
    const sw = mesh(new T.PlaneGeometry(24, 14), mat("#D9A773", { form: 0.1 }));
    sw.rotation.x = -Math.PI / 2;
    wCity.add(sw);

    // Red fire hydrant
    const hyd = mesh(new T.CylinderGeometry(0.11, 0.13, 0.56, 12), mat("#C93B2B"));
    hyd.position.set(2.3, 0.28, 1.4);
    wCity.add(hyd);

    // 3D Palm tree
    const trunk = mesh(new T.CylinderGeometry(0.11, 0.18, 4.4, 10), mat("#8A5B32"));
    trunk.position.set(2.9, 2.2, -0.5);
    wCity.add(trunk);
    const frondM = mat("#4C7F3C");
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const fr = mesh(new T.ConeGeometry(0.35, 1.9, 5), frondM);
      fr.position.set(2.9 + Math.cos(a) * 0.75, 4.3, -0.5 + Math.sin(a) * 0.75);
      fr.rotation.z = -Math.cos(a) * 1.15;
      fr.rotation.x = Math.sin(a) * 1.15;
      wCity.add(fr);
    }
  }

  // ==========================================================================
  // SHARED 3D ACTORS & PARTICLE CLOUDS
  // ==========================================================================
  const hero = new Person(sc, HERO_PAL);
  const woman = new Person(sc, WOMAN_PAL);
  const poor = new Person(sc, POOR_PAL);
  const heroShadow = blob(sc, 1.0, 0.6);
  const womanShadow = blob(sc, 0.9, 0.5);
  const poorShadow = blob(sc, 0.9, 0.5);
  const dog3d = makeDog3D(sc);
  const handCup = makeIceGlass3D(sc, 0.68);
  const sandParticles = makeParticleSystem(sc, 80, "#F0BE6E", 0.045);

  // Leash line between woman & dog
  const leashGeo = new T.BufferGeometry().setFromPoints([V(0, 0, 0), V(1, 0, 0)]);
  const leashLine = new T.Line(leashGeo, new T.LineBasicMaterial({ color: "#17141F" }));
  sc.add(leashLine);

  // Planted-foot 3D walks
  const wHeroRoad = walk3({ pts: [[-3.2, 0.1], [0.6, 0.1]], t0: 15.2, t1: 18.8, stride: 0.58 });
  const wWomanPast = walk3({ pts: [[3.6, 0.65], [-2.8, 0.65]], t0: 51.55, t1: 64.5, stride: 0.58 });
  const wHeroRefuse = walk3({ pts: [[0.8, 0.2], [2.4, 0.2]], t0: 50.1, t1: 51.55, stride: 0.58 });

  // ==========================================================================
  // SUBTITLE TIMELINE & 2D OVERLAY HUD (Balanced Kinetic Karaoke)
  // ==========================================================================
  const hud = document.getElementById("hud");
  const hctx = hud.getContext("2d");

  const SUBTITLES = [
    { s: 0.00,  e: 1.85,  text: "Setiap kali saya mencoba minum air," },
    { s: 2.00,  e: 4.05,  text: "tubuh saya langsung terlempar ke padang pasir," },
    { s: 4.40,  e: 6.45,  text: "dan air di mulut saya berubah menjadi pasir kering." },
    { s: 6.90,  e: 8.95,  text: "Saya sudah mencoba minum langsung dari sungai," },
    { s: 9.10,  e: 10.70, text: "lalu menyendoknya dengan tangan." },
    { s: 10.95, e: 12.45, text: "Hasilnya selalu sama," },
    { s: 12.70, e: 14.55, text: "saya kembali terdampar di gurun." },

    { s: 15.50, e: 16.70, text: "Untuk ketiga kalinya," },
    { s: 16.80, e: 18.80, text: "saya menahan haus dan terus berjalan" },
    { s: 19.00, e: 20.95, text: "hingga mendapat tumpangan mobil pulang ke rumah." },
    { s: 21.55, e: 23.25, text: "Melihat air menetes dari keran," },
    { s: 23.40, e: 24.95, text: "saya menuang segelas air es." },
    { s: 25.45, e: 26.95, text: "Dengan gemetar, saya meneteskan" },
    { s: 27.00, e: 28.55, text: "satu tetes saja ke mulut saya." },
    { s: 29.20, e: 30.65, text: "Anehnya, tidak terjadi apa-apa." },
    { s: 31.05, e: 32.25, text: "Mengira kutukan ini hilang," },
    { s: 32.35, e: 34.55, text: "saya langsung menghabiskan seluruh isi gelas itu." },

    { s: 35.18, e: 35.90, text: "Penuh lega," },
    { s: 35.95, e: 38.15, text: "saya berlari keluar dan melompat ke kolam renang." },
    { s: 38.48, e: 40.08, text: "Namun sedetik setelah masuk ke air," },
    { s: 40.25, e: 42.25, text: "saya kembali terhempas ke tengah padang pasir." },

    { s: 42.72, e: 44.45, text: "Saat berhasil kembali ke kota dengan lemas," },
    { s: 44.50, e: 47.05, text: "saya baru teringat awal kutukan ini." },
    { s: 47.68, e: 49.95, text: "Dulu seorang pria miskin meminta air kepada saya," },
    { s: 50.20, e: 51.25, text: "dan saya menolaknya." },
    { s: 51.70, e: 54.45, text: "Tepat saat itu, seorang wanita melintas bersama anjingnya." },
    { s: 54.92, e: 56.38, text: "Saya memohon seteguk air," },
    { s: 56.65, e: 58.40, text: "tapi ia mengabaikan saya begitu saja." },
    { s: 58.95, e: 60.35, text: "Saya pun tersenyum pelan," },
    { s: 60.62, e: 61.55, text: "karena sekarang," },
    { s: 61.80, e: 63.85, text: "kutukan itu resmi berpindah kepadanya." },
  ];
  SUBTITLES.forEach((sub) => {
    const words = sub.text.split(" ");
    const weights = words.map((w) => Math.max(2, w.replace(/[.,!?]/g, "").length));
    const total = weights.reduce((a, b) => a + b, 0);
    let acc = 0;
    sub.words = words.map((w, i) => {
      const r0 = acc / total;
      acc += weights[i];
      return { text: w, r0, r1: acc / total };
    });
  });

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y); c.closePath();
  }

  function drawHud(t) {
    hctx.clearRect(0, 0, W, H);

    // Sandstorm transition flashes on teleport cuts
    const flashes = [[2.06, 0.30], [15.20, 0.42], [40.55, 0.32], [42.65, 0.36]];
    for (const [tc, hd] of flashes) {
      const d = Math.abs(t - tc);
      if (d < hd) {
        const p = Math.pow(Math.cos((d / hd) * Math.PI * 0.5), 2);
        hctx.fillStyle = `rgba(235, 184, 102, ${(p * 0.90).toFixed(3)})`;
        hctx.fillRect(0, 0, W, H);
      }
    }

    // Flashback badge in Shot 12
    if (t >= 47.50 && t < 51.55) {
      hctx.save();
      hctx.fillStyle = "rgba(22, 16, 14, 0.72)";
      roundRect(hctx, W * 0.5 - 170, 120, 340, 60, 30);
      hctx.fill();
      hctx.fillStyle = "#FFD166";
      hctx.font = "800 28px 'DejaVu Sans', sans-serif";
      hctx.textAlign = "center";
      hctx.textBaseline = "middle";
      hctx.fillText("INGATAN LALU", W * 0.5, 150);
      hctx.restore();
    }

    // Balanced kinetic karaoke subtitle
    const sub = SUBTITLES.find((s) => t >= s.s && t <= s.e);
    if (!sub) return;
    const prog = clamp((t - sub.s) / Math.max(0.05, sub.e - sub.s), 0, 1);
    const alpha = Math.min(seg(t, sub.s, sub.s + 0.12), 1 - seg(t, sub.e - 0.12, sub.e));

    hctx.save();
    hctx.globalAlpha = alpha;
    hctx.font = `800 50px "DejaVu Sans", "Liberation Sans", sans-serif`;
    hctx.textBaseline = "middle";
    hctx.textAlign = "left";

    const maxWidth = W - 130;
    const spaceW = hctx.measureText(" ").width;
    const measured = sub.words.map((w) => ({ ...w, width: hctx.measureText(w.text).width }));
    const totalW = measured.reduce((s, w, i) => s + w.width + (i > 0 ? spaceW : 0), 0);
    const lines = [];
    if (totalW <= maxWidth || measured.length <= 2) {
      lines.push({ words: measured, width: totalW });
    } else {
      let bestIdx = Math.ceil(measured.length / 2), bestDiff = Infinity;
      for (let i = 1; i < measured.length; i++) {
        const w1 = measured.slice(0, i).reduce((s, w, k) => s + w.width + (k > 0 ? spaceW : 0), 0);
        const w2 = measured.slice(i).reduce((s, w, k) => s + w.width + (k > 0 ? spaceW : 0), 0);
        if (w1 <= maxWidth && w2 <= maxWidth && Math.abs(w1 - w2) < bestDiff) {
          bestDiff = Math.abs(w1 - w2);
          bestIdx = i;
        }
      }
      const l1 = measured.slice(0, bestIdx), l2 = measured.slice(bestIdx);
      lines.push({ words: l1, width: l1.reduce((s, w, k) => s + w.width + (k > 0 ? spaceW : 0), 0) });
      lines.push({ words: l2, width: l2.reduce((s, w, k) => s + w.width + (k > 0 ? spaceW : 0), 0) });
    }

    const lh = 68, padX = 36, padY = 24;
    const boxW = Math.max(...lines.map((l) => l.width)) + padX * 2;
    const boxH = lines.length * lh + padY * 2 - 12;
    const boxX = (W - boxW) * 0.5, boxY = 1565 - boxH * 0.5;

    hctx.fillStyle = "rgba(12, 14, 22, 0.76)";
    hctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    hctx.lineWidth = 2.5;
    roundRect(hctx, boxX, boxY, boxW, boxH, 26);
    hctx.fill();
    hctx.stroke();

    lines.forEach((line, li) => {
      let x = (W - line.width) * 0.5;
      const y = boxY + padY + li * lh + (lh - 12) * 0.5;
      for (const w of line.words) {
        const isActive = prog >= w.r0 && prog <= w.r1;
        const isPast = prog > w.r1;
        hctx.save();
        hctx.translate(x + w.width * 0.5, y);
        if (isActive) hctx.scale(1.06, 1.06);
        hctx.lineWidth = 10;
        hctx.lineJoin = "round";
        hctx.strokeStyle = "rgba(0, 0, 0, 0.92)";
        hctx.strokeText(w.text, -w.width * 0.5, 0);
        hctx.fillStyle = isActive ? "#FFD166" : isPast ? "#FFFFFF" : "rgba(255, 255, 255, 0.85)";
        hctx.fillText(w.text, -w.width * 0.5, 0);
        hctx.restore();
        x += w.width + spaceW;
      }
    });
    hctx.restore();
  }

  // ==========================================================================
  // MAIN 14-SHOT 3D CHOREOGRAPHY: window.renderAt(t)
  // ==========================================================================
  function hideAllParticles() {
    for (let i = 0; i < 80; i++) sandParticles.set(i, 0, -50, 0, 0.001);
    sandParticles.commit();
  }

  function render3D(t) {
    t = clamp(Number(t) || 0, 0, DURATION);
    const f = Math.round(t * FPS);

    // Reset visibility each frame
    wDesert.visible = false;
    wHighway.visible = false;
    wKitchen.visible = false;
    wPool.visible = false;
    wCity.visible = false;
    hero.g.visible = true;
    heroShadow.visible = true;
    woman.g.visible = false;
    womanShadow.visible = false;
    poor.g.visible = false;
    poorShadow.visible = false;
    dog3d.G.visible = false;
    leashLine.visible = false;
    handCup.G.visible = false;
    hideAllParticles();

    let camPos = [0, 1.4, 4.2];
    let camLook = [0, 1.0, 0];
    let fov = 42, focus = 4.2, ap = 0.14, sepia = 0;

    // -----------------------------------------------------------------------
    // SHOT 1 (0.00 - 2.06s): Lifting cup of water to drink in kitchen
    // -----------------------------------------------------------------------
    if (t < 2.06) {
      wKitchen.visible = true;
      kitchenGlass.G.visible = false;
      faucetDrop.visible = false;
      handCup.G.visible = true;

      const lift = ease(seg(t, 0.15, 1.65));
      const hx = 0, hz = 0.9;
      const cupPos = [lerp(0.28, 0.04, lift), lerp(0.95, 1.38, lift), lerp(1.18, 1.15, lift)];
      handCup.G.position.set(...cupPos);
      handCup.G.rotation.z = lift * 0.65;

      hero.pose({
        pos: [hx, STAND, hz],
        yaw: 0.12,
        lean: lerp(0.02, -0.08, lift),
        breath: t * 2.2,
        feet: { l: [hx + 0.14, ANK, hz], r: [hx - 0.14, ANK, hz] },
        hands: { r: [cupPos[0] - 0.04, cupPos[1] + 0.04, cupPos[2] - 0.05] },
        hand: { r: "fist" },
        hp: lerp(0, -0.25, lift),
        face: { mouth: lift > 0.6 ? -0.1 : 0.65, open: lift > 0.6, blink: bl(t, [0.9]) },
      });
      heroShadow.position.set(hx, 0.02, hz);

      camPos = [lerp(0.7, 0.35, t / 2.06), 1.45, lerp(3.4, 2.75, t / 2.06)];
      camLook = [0.02, 1.22, 0.9];
      fov = 38; focus = 2.4; ap = 0.22;
    }

    // -----------------------------------------------------------------------
    // SHOT 2 (2.06 - 6.90s): Blasted onto desert dunes, spitting dry sand!
    // -----------------------------------------------------------------------
    else if (t < 6.90) {
      wDesert.visible = true;
      riverMesh.visible = false;
      const u = seg(t, 2.06, 6.90);
      const spit = seg(t, 4.2, 4.65);

      const hy = lerp(1.2, 0.44, easeOut(seg(t, 2.06, 2.55)));
      hero.pose({
        pos: [0, hy, 0],
        yaw: -0.35,
        lean: lerp(0.2, 0.48, spit),
        breath: t * 4,
        feet: { l: [0.22, ANK, -0.38], r: [-0.22, ANK, -0.38] },
        hands: { l: [0.26, 0.14, 0.38], r: [-0.26, 0.14, 0.38] },
        hp: lerp(-0.1, 0.15, spit),
        face: { mouth: -0.7, open: true, wide: true, sad: -0.9, brow: 0.8 },
      });
      heroShadow.position.set(0, 0.02, 0);

      // 3D sand spray shooting out of hero's mouth + blowing desert sand!
      for (let i = 0; i < 80; i++) {
        if (i < 48 && spit > 0.05) {
          const life = (t * (1.3 + hash(i * 3.1) * 0.8) + hash(i * 5.7)) % 1;
          const spreadX = (hash(i * 7.3) - 0.5) * 0.9;
          const spreadY = (hash(i * 9.1) - 0.5) * 0.65;
          const px = -0.15 + (-0.65 + spreadX * 0.5) * life * 2.1;
          const py = 0.98 + spreadY * life - 0.95 * life * life;
          const pz = 0.35 + life * 1.9;
          sandParticles.set(i, px, py, pz, (1 - life * 0.5) * 1.3 * spit);
        } else {
          const lx = ((hash(i * 2.3) * 12 - t * 4.5) % 12 + 12) % 12 - 6;
          const ly = 0.3 + hash(i * 4.1) * 2.6;
          const lz = -2 + hash(i * 6.7) * 5;
          sandParticles.set(i, lx, ly, lz, 0.7);
        }
      }
      sandParticles.commit();

      const shake = t < 2.8 ? Math.sin(t * 48) * 0.12 * (1 - seg(t, 2.06, 2.8)) : 0;
      camPos = [lerp(-1.6, 0.9, ease(u)) + shake, lerp(1.35, 1.05, u), lerp(3.4, 2.65, u)];
      camLook = [-0.08, 0.85, 0.1];
      fov = 40; focus = 3.0; ap = 0.18;
    }

    // -----------------------------------------------------------------------
    // SHOT 3 (6.90 - 10.95s): Kneeling by 3D river canyon, scooping water!
    // -----------------------------------------------------------------------
    else if (t < 10.95) {
      wDesert.visible = true;
      riverMesh.visible = true;
      riverMat.uniforms.opacity.value = 1.0;
      riverTex.offset.y = -t * 0.45;

      const scoop = ease(seg(t, 8.85, 10.35));
      const hx = -0.15, hz = 0;
      hero.pose({
        pos: [hx, 0.44, hz],
        yaw: -Math.PI / 2 + 0.18,
        lean: lerp(0.72, 0.25, scoop),
        breath: t * 2.8,
        feet: { l: [hx + 0.42, ANK, hz + 0.16], r: [hx + 0.42, ANK, hz - 0.16] },
        hands: {
          l: [lerp(-0.92, -0.56, scoop), lerp(0.12, 0.84, scoop), hz + 0.08],
          r: [lerp(-0.92, -0.56, scoop), lerp(0.12, 0.84, scoop), hz - 0.08],
        },
        hp: lerp(0.35, 0.05, scoop),
        face: { mouth: scoop > 0.5 ? -0.1 : -0.45, open: scoop > 0.5, sad: -0.6, blink: bl(t, [7.8]) },
      });
      heroShadow.position.set(hx, 0.02, hz);

      camPos = [lerp(1.4, 0.6, seg(t, 6.9, 10.95)), 1.65, lerp(3.4, 2.85, seg(t, 6.9, 10.95))];
      camLook = [-0.55, 0.72, 0];
      fov = 42; focus = 3.2; ap = 0.16;
    }

    // -----------------------------------------------------------------------
    // SHOT 4 (10.95 - 15.20s): River vanishes -> desert, collapsing in despair!
    // -----------------------------------------------------------------------
    else if (t < 15.20) {
      wDesert.visible = true;
      const vanish = seg(t, 11.1, 12.6);
      riverMesh.visible = vanish < 0.99;
      riverMat.uniforms.opacity.value = 1 - vanish;
      riverTex.offset.y = -t * 0.45;

      const collapse = ease(seg(t, 12.5, 13.9));
      hero.pose({
        pos: [0, lerp(0.44, 0.34, collapse), 0],
        yaw: -0.6,
        lean: lerp(0.35, 0.78, collapse),
        breath: t * 3.5,
        feet: { l: [0.35, ANK, -0.32], r: [-0.25, ANK, -0.42] },
        hands: { l: [-0.28, 0.12, 0.42], r: [0.22, 0.12, 0.45] },
        hp: 0.25,
        face: { mouth: -0.75, sad: -0.95, wide: collapse < 0.5, open: collapse < 0.5 },
      });
      heroShadow.position.set(0, 0.02, 0);

      for (let i = 0; i < 80; i++) {
        const lx = ((hash(i * 2.1) * 12 - t * 5.2) % 12 + 12) % 12 - 6;
        sandParticles.set(i, lx, 0.25 + hash(i * 4.7) * 2.8, -2 + hash(i * 6.3) * 5, 0.85);
      }
      sandParticles.commit();

      const u = seg(t, 10.95, 15.20);
      camPos = [lerp(0.5, -1.2, u), lerp(1.25, 2.35, u), lerp(2.8, 4.4, u)];
      camLook = [0, 0.55, 0];
      fov = 44; focus = 3.8; ap = 0.14;
    }

    // -----------------------------------------------------------------------
    // SHOT 5 (15.20 - 21.20s): Trudging desert highway & getting a car ride!
    // -----------------------------------------------------------------------
    else if (t < 21.20) {
      wHighway.visible = true;
      const inCar = t >= 19.45;
      const q = wHeroRoad.at(t);

      hero.g.visible = !inCar;
      heroShadow.visible = !inCar;
      if (!inCar) {
        const wave = ease(seg(t, 18.0, 18.6));
        hero.pose({
          ...q,
          lean: 0.14,
          breath: t * 3.5,
          hands: {
            l: q.hands.l,
            r: wave > 0.05 ? [q.x + 0.18, lerp(0.7, 1.52, wave), q.z + 0.24] : q.hands.r,
          },
          hy: wave * 0.5,
          face: { mouth: wave > 0.4 ? 0.45 : -0.5, sad: wave > 0.4 ? 0 : -0.7, blink: bl(t, [16.5, 18.2]) },
        });
        heroShadow.position.set(q.x, 0.02, q.z);
      }

      let carX = -9;
      let wRot = 0;
      if (t >= 17.8 && t < 19.45) {
        const cu = easeOut(seg(t, 17.8, 19.15));
        carX = lerp(-8.5, 0.4, cu);
        wRot = -cu * 24;
      } else if (t >= 19.45) {
        const du = seg(t, 19.45, 21.2);
        carX = lerp(0.4, 12.5, du * du);
        wRot = -24 - du * du * 34;
      }
      car3d.G.position.set(carX, 0, 1.15);
      car3d.wheels.forEach((w) => { w.rotation.z = wRot; });

      camPos = [lerp(-2.2, 1.6, seg(t, 15.2, 21.2)), 1.45, 5.2];
      camLook = [inCar ? Math.min(carX, 3.5) : q.x + 0.3, 0.85, 0.5];
      fov = 44; focus = 4.6; ap = 0.12;
    }

    // -----------------------------------------------------------------------
    // SHOT 6 (21.20 - 25.20s): Dripping faucet & pouring glass of ice water
    // -----------------------------------------------------------------------
    else if (t < 25.20) {
      wKitchen.visible = true;
      kitchenGlass.G.visible = true;
      faucetDrop.visible = true;

      const dl = (t * 1.4) % 1;
      faucetDrop.position.set(1.02, lerp(1.22, 0.88, dl * dl), -0.15);

      const fill = seg(t, 22.4, 24.8);
      kitchenGlass.water.scale.y = lerp(0.15, 1.0, fill);
      kitchenGlass.water.position.y = lerp(0.03, 0.11, fill);

      hero.pose({
        pos: [-0.35, STAND, -0.45],
        yaw: 0.45,
        lean: 0.1,
        breath: t * 2.5,
        feet: { l: [-0.22, ANK, -0.45], r: [-0.48, ANK, -0.45] },
        hands: { r: [0.22, 1.24, 0.15] },
        hand: { r: "fist" },
        face: { mouth: -0.2, sad: -0.35, blink: bl(t, [22.8]) },
      });
      heroShadow.position.set(-0.35, 0.02, -0.45);

      const u = seg(t, 21.2, 25.2);
      camPos = [lerp(1.4, 0.25, u), 1.42, lerp(2.85, 2.5, u)];
      camLook = [0.2, 1.08, 0.1];
      fov = 40; focus = 2.4; ap = 0.20;
    }

    // -----------------------------------------------------------------------
    // SHOT 7 (25.20 - 29.10s): Trembling finger dip & single drop to mouth!
    // -----------------------------------------------------------------------
    else if (t < 29.10) {
      wKitchen.visible = true;
      kitchenGlass.G.visible = true;
      kitchenGlass.water.scale.y = 1.0;
      kitchenGlass.water.position.y = 0.11;
      faucetDrop.visible = false;

      const toMouth = ease(seg(t, 26.8, 28.4));
      const jitX = Math.sin(t * 58) * 0.015;
      const jitY = Math.cos(t * 52) * 0.012;

      hero.pose({
        pos: [-0.35 + jitX, STAND + jitY, -0.45],
        yaw: 0.55,
        lean: lerp(0.18, 0.04, toMouth),
        breath: t * 5.2,
        feet: { l: [-0.22, ANK, -0.45], r: [-0.48, ANK, -0.45] },
        hands: {
          r: [lerp(0.36, -0.14, toMouth) + jitX, lerp(1.18, 1.38, toMouth) + jitY, lerp(0.22, -0.15, toMouth)],
        },
        hy: lerp(0.15, -0.05, toMouth),
        hp: lerp(0.12, -0.15, toMouth),
        face: { mouth: -0.35, wide: true, sad: -0.85, brow: 0.7 },
      });
      heroShadow.position.set(-0.35, 0.02, -0.45);

      const u = seg(t, 25.2, 29.1);
      camPos = [lerp(0.35, 0.18, u), 1.38, lerp(3.05, 2.55, u)];
      camLook = [0.10, 1.18, -0.05];
      fov = 38; focus = 2.6; ap = 0.28;
    }

    // -----------------------------------------------------------------------
    // SHOT 8 (29.10 - 34.80s): Nothing happens! Relieved, chugs the whole glass!
    // -----------------------------------------------------------------------
    else if (t < 34.80) {
      wKitchen.visible = true;
      faucetDrop.visible = false;
      const gulp = ease(seg(t, 31.2, 32.3));
      const drain = 1 - seg(t, 32.0, 34.4);
      kitchenGlass.G.visible = gulp < 0.05;
      handCup.G.visible = gulp >= 0.05;

      const hx = -0.1, hz = -0.45;
      const gp = [lerp(0.25, 0.02, gulp), lerp(1.02, 1.44, gulp), lerp(0.05, -0.18, gulp)];
      handCup.G.position.set(...gp);
      handCup.G.rotation.z = gulp * 0.95;
      handCup.water.scale.y = clamp(drain, 0.05, 1);

      hero.pose({
        pos: [hx, STAND, hz],
        yaw: 0.2,
        lean: lerp(0, -0.14, gulp),
        breath: t * 2.4,
        feet: { l: [hx + 0.14, ANK, hz], r: [hx - 0.14, ANK, hz] },
        hands: { r: [gp[0] - 0.04, gp[1] + 0.02, gp[2] - 0.04] },
        hand: { r: "fist" },
        hp: lerp(0, -0.35, gulp),
        face: { mouth: gulp > 0.4 ? -0.1 : 0.85, open: gulp > 0.4, brow: 0.4, blink: bl(t, [30.1]) },
      });
      heroShadow.position.set(hx, 0.02, hz);

      const u = seg(t, 29.1, 34.8);
      camPos = [lerp(-0.3, 0.75, u), 1.42, lerp(2.5, 2.9, u)];
      camLook = [-0.05, 1.28, -0.4];
      fov = 40; focus = 2.6; ap = 0.22;
    }

    // -----------------------------------------------------------------------
    // SHOT 9 (34.80 - 38.45s): Joyful dive into the 3D backyard swimming pool!
    // -----------------------------------------------------------------------
    else if (t < 38.45) {
      wPool.visible = true;
      vortexMesh.visible = false;
      const u = seg(t, 34.8, 38.45);

      const diveZ = lerp(-2.6, 0.15, easeOut(u));
      const diveY = lerp(0.85, 0.45, u) + Math.sin(u * Math.PI) * 1.45;
      hero.pose({
        pos: [0, diveY, diveZ],
        yaw: 0,
        lean: lerp(0.45, 1.35, u),
        breath: t * 3,
        feet: { l: [0.14, diveY - 0.15, diveZ - 0.62], r: [-0.14, diveY - 0.15, diveZ - 0.62] },
        hands: { l: [0.22, diveY + 0.1, diveZ + 0.78], r: [-0.22, diveY + 0.1, diveZ + 0.78] },
        face: { mouth: 0.95, brow: 0.5 },
      });
      heroShadow.position.set(0, 0.14, diveZ);

      camPos = [lerp(2.6, 1.8, u), lerp(3.4, 2.8, u), lerp(4.2, 3.4, u)];
      camLook = [0, 0.65, diveZ * 0.4];
      fov = 44; focus = 4.4; ap = 0.14;
    }

    // -----------------------------------------------------------------------
    // SHOT 10 (38.45 - 42.65s): Pool becomes swirling sand vortex -> blasted back to desert!
    // -----------------------------------------------------------------------
    else if (t < 42.65) {
      if (t < 40.55) {
        wPool.visible = true;
        vortexMesh.visible = true;
        const vu = seg(t, 38.45, 40.55);
        vortexMesh.scale.setScalar(lerp(0.15, 1.25, easeOut(vu)));
        vortexMesh.rotation.z = -t * 5.8;

        const ang = vu * 10.5;
        const rad = lerp(0.55, 0.04, vu);
        const hy = lerp(0.55, -0.35, vu * vu);
        hero.pose({
          pos: [Math.cos(ang) * rad, hy, Math.sin(ang) * rad],
          yaw: ang,
          lean: 0.6,
          feet: { l: [0.18, hy - 0.4, -0.2], r: [-0.18, hy - 0.4, 0.2] },
          hands: { l: [0.35, hy + 0.6, 0.2], r: [-0.35, hy + 0.6, -0.2] },
          face: { mouth: -0.8, open: true, wide: true, sad: -0.95 },
        });
        heroShadow.visible = false;

        camPos = [Math.cos(vu * 1.4) * 2.4, lerp(3.2, 2.2, vu), Math.sin(vu * 1.4) * 2.4 + 2.4];
        camLook = [0, 0.25, 0];
        fov = 44; focus = 3.6; ap = 0.16;
      } else {
        wDesert.visible = true;
        riverMesh.visible = false;
        const du = easeOut(seg(t, 40.55, 41.3));
        const hy = lerp(1.6, 0.35, du);
        hero.pose({
          pos: [0, hy, 0],
          yaw: 0.3,
          lean: 0.72,
          feet: { l: [-0.35, ANK, -0.38], r: [0.22, ANK, -0.45] },
          hands: { l: [0.28, 0.12, 0.45], r: [-0.28, 0.12, 0.42] },
          face: { mouth: -0.75, sad: -0.95, wide: true },
        });
        heroShadow.position.set(0, 0.02, 0);

        for (let i = 0; i < 80; i++) {
          const lx = ((hash(i * 2.7) * 12 - t * 6.0) % 12 + 12) % 12 - 6;
          sandParticles.set(i, lx, 0.2 + hash(i * 5.1) * 2.6, -2 + hash(i * 7.3) * 5, 0.9);
        }
        sandParticles.commit();

        camPos = [0.6, 1.55, 3.8];
        camLook = [0, 0.55, 0];
        fov = 44; focus = 3.7; ap = 0.16;
      }
    }

    // -----------------------------------------------------------------------
    // SHOT 11 (42.65 - 47.50s): Slumped exhausted against brick city wall
    // -----------------------------------------------------------------------
    else if (t < 47.50) {
      wCity.visible = true;
      const hx = -1.2, hz = -1.1;
      hero.pose({
        pos: [hx, 0.28, hz],
        yaw: 0.35,
        lean: -0.14,
        breath: t * 1.9,
        feet: { l: [hx + 0.18, ANK, hz + 0.58], r: [hx - 0.12, ANK, hz + 0.64] },
        kneePole: [0, 1, 0.3],
        hands: { l: [hx + 0.28, 0.16, hz + 0.18], r: [hx - 0.24, 0.16, hz + 0.22] },
        hp: kf(t, [[42.65, 0.22], [45.0, 0.22], [45.6, -0.05]]),
        face: { mouth: -0.45, sad: -0.6, blink: bl(t, [44.1, 46.2]) },
      });
      heroShadow.position.set(hx, 0.02, hz + 0.15);

      const u = seg(t, 42.65, 47.5);
      camPos = [lerp(0.6, -0.35, u), 1.15, lerp(3.1, 2.2, u)];
      camLook = [hx + 0.1, 0.72, hz];
      fov = 40; focus = 2.8; ap = 0.20;
    }

    // -----------------------------------------------------------------------
    // SHOT 12 (47.50 - 51.55s): Sepia 3D Flashback — refusing the poor man!
    // -----------------------------------------------------------------------
    else if (t < 51.55) {
      wCity.visible = true;
      sepia = 1.0;
      poor.g.visible = true;
      poorShadow.visible = true;
      handCup.G.visible = true;

      // Poor man kneeling on left holding out cup
      poor.pose({
        pos: [-0.75, 0.44, 0.2],
        yaw: Math.PI / 2,
        lean: 0.24,
        breath: t * 2.2,
        feet: { l: [-1.15, ANK, 0.32], r: [-1.15, ANK, 0.08] },
        hands: { r: [-0.22, 0.88, 0.22], l: [-0.25, 0.82, 0.34] },
        hand: { r: "fist" },
        face: { mouth: -0.55, sad: -0.9, blink: bl(t, [48.6]) },
      });
      poorShadow.position.set(-0.75, 0.02, 0.2);
      handCup.G.position.set(-0.16, 0.84, 0.22);
      handCup.G.rotation.set(0, 0, 0);
      handCup.water.scale.y = 0.02;

      // Past hero coldly waves him off and walks away!
      const refuse = seg(t, 49.6, 50.2);
      if (t < 50.1) {
        hero.pose({
          pos: [0.68, STAND, 0.2],
          yaw: -Math.PI / 2,
          lean: -0.05,
          breath: t * 2,
          feet: { l: [0.68, ANK, 0.34], r: [0.68, ANK, 0.06] },
          hands: { r: [lerp(0.45, 0.25, refuse), lerp(0.95, 1.18, refuse), 0.12] },
          face: { mouth: -0.45, sad: 0.75, brow: -0.3 },
        });
        heroShadow.position.set(0.68, 0.02, 0.2);
      } else {
        const q = wHeroRefuse.at(t);
        hero.pose({ ...q, lean: 0.02, breath: t * 2, face: { mouth: -0.35, sad: 0.6 } });
        heroShadow.position.set(q.x, 0.02, q.z);
      }

      const u = seg(t, 47.5, 51.55);
      camPos = [lerp(-0.3, 0.45, u), 1.38, lerp(5.4, 4.9, u)];
      camLook = [0.0, 0.82, 0.2];
      fov = 46; focus = 4.9; ap = 0.14;
    }

    // -----------------------------------------------------------------------
    // SHOT 13 (51.55 - 58.80s): Woman with dog walks past & ignores hero's plea!
    // -----------------------------------------------------------------------
    else if (t < 58.80) {
      wCity.visible = true;
      woman.g.visible = true;
      womanShadow.visible = true;
      dog3d.G.visible = true;
      leashLine.visible = true;

      const hx = -1.1, hz = -1.05;
      const beg = ease(seg(t, 54.8, 55.6)) * (1 - ease(seg(t, 57.8, 58.6)));
      hero.pose({
        pos: [hx, 0.28, hz],
        yaw: 0.35,
        lean: lerp(-0.14, 0.12, beg),
        breath: t * 2.2,
        feet: { l: [hx + 0.18, ANK, hz + 0.58], r: [hx - 0.12, ANK, hz + 0.64] },
        kneePole: [0, 1, 0.3],
        hands: {
          l: [hx + 0.25, 0.16, hz + 0.2],
          r: beg > 0.05 ? [hx + 0.28 + beg * 0.28, lerp(0.18, 0.88, beg), hz + 0.45] : [hx - 0.24, 0.16, hz + 0.22],
        },
        face: { mouth: -0.55, sad: -0.85, blink: bl(t, [53.4, 56.8]) },
      });
      heroShadow.position.set(hx, 0.02, hz + 0.15);

      const qw = wWomanPast.at(t);
      const dogX = qw.x - 0.95;
      const dogZ = qw.z + 0.22;
      woman.pose({
        ...qw,
        lean: -0.02,
        breath: t * 2.3,
        hp: -0.1,
        hands: { l: [qw.x - 0.28, 0.72, qw.z + 0.24], r: qw.hands.r },
        face: { mouth: 0.2 },
      });
      womanShadow.position.set(qw.x, 0.02, qw.z);

      dog3d.G.position.set(dogX, 0, dogZ);
      dog3d.G.rotation.y = Math.PI;
      dog3d.animate(t, (t - 51.55) * 9.0);

      const lPos = leashGeo.attributes.position;
      lPos.setXYZ(0, qw.x - 0.28, 0.72, qw.z + 0.24);
      lPos.setXYZ(1, dogX + 0.14, 0.32, dogZ);
      lPos.needsUpdate = true;

      const u = seg(t, 51.55, 58.8);
      camPos = [lerp(1.4, -0.3, u), 1.48, lerp(5.6, 5.1, u)];
      camLook = [lerp(0.4, -0.35, u), 0.78, -0.2];
      fov = 48; focus = 5.2; ap = 0.14;
    }

    // -----------------------------------------------------------------------
    // SHOT 14 (58.80 - 64.50s): Slow chilling smirk as golden curse transfers!
    // -----------------------------------------------------------------------
    else {
      wCity.visible = true;
      woman.g.visible = true;
      womanShadow.visible = true;
      dog3d.G.visible = true;
      leashLine.visible = true;

      const u = seg(t, 58.8, DURATION);
      const hx = -1.2, hz = -1.05;
      const smirk = ease(seg(t, 58.9, 60.4));

      hero.pose({
        pos: [hx, 0.28, hz],
        yaw: 0.38,
        lean: -0.15,
        breath: t * 1.8,
        feet: { l: [hx + 0.18, ANK, hz + 0.58], r: [hx - 0.12, ANK, hz + 0.64] },
        kneePole: [0, 1, 0.3],
        hands: { l: [hx + 0.25, 0.16, hz + 0.2], r: [hx - 0.24, 0.16, hz + 0.22] },
        hp: -0.05,
        face: { mouth: lerp(-0.2, 0.85, smirk), brow: lerp(0, 0.25, smirk), blink: bl(t, [61.2]) },
      });
      heroShadow.position.set(hx, 0.02, hz + 0.15);

      const qw = wWomanPast.at(t);
      const dogX = qw.x - 0.95;
      const dogZ = qw.z + 0.22;
      woman.pose({ ...qw, lean: -0.02, breath: t * 2.3, face: { mouth: 0.2 } });
      womanShadow.position.set(qw.x, 0.02, qw.z);
      dog3d.G.position.set(dogX, 0, dogZ);
      dog3d.G.rotation.y = Math.PI;
      dog3d.animate(t, (t - 51.55) * 9.0);
      const lPos = leashGeo.attributes.position;
      lPos.setXYZ(0, qw.x - 0.28, 0.72, qw.z + 0.24);
      lPos.setXYZ(1, dogX + 0.14, 0.32, dogZ);
      lPos.needsUpdate = true;

      // Glowing 3D golden sand-curse stream transferring from hero -> woman!
      for (let i = 0; i < 60; i++) {
        const pu = ((t - 58.8) * (0.45 + hash(i * 2.1) * 0.2) + hash(i * 4.3)) % 1;
        const bx = lerp(hx, qw.x, pu);
        const by = lerp(0.95, 1.05, pu) + Math.sin(pu * Math.PI) * 0.55 + Math.sin(pu * 10 + t * 5 + i) * 0.12;
        const bz = lerp(hz, qw.z, pu) + Math.cos(pu * 9 + i) * 0.14;
        sandParticles.set(i, bx, by, bz, Math.sin(pu * Math.PI) * 1.15 * smirk);
      }
      sandParticles.commit();

      // Dramatic slow shallow-DOF push-in toward hero's knowing smirk!
      camPos = [lerp(-0.4, -0.78, ease(u)), lerp(1.22, 0.98, ease(u)), lerp(2.8, 1.25, ease(u))];
      camLook = [lerp(-0.95, hx + 0.04, ease(u)), lerp(0.84, 0.92, ease(u)), hz];
      fov = lerp(38, 30, ease(u));
      focus = lerp(2.8, 2.2, ease(u));
      ap = lerp(0.18, 0.42, ease(u));
    }

    cam.fov = fov;
    cam.position.set(...camPos);
    cam.lookAt(...camLook);
    cam.updateProjectionMatrix();

    post.P.focus.value = focus;
    post.P.ap.value = ap;
    post.P.sepia.value = sepia;
    post.P.time.value = (f * 0.137) % 17;
    post.P.fade.value = Math.max(1 - seg(t, 0, 0.45), seg(t, DURATION - 0.65, DURATION - 0.03));
    post.render(sc, cam);

    drawHud(t);
  }

  window.renderAt = function (t) {
    const ui = document.getElementById("preview-ui");
    if (ui && !ui.classList.contains("hidden")) ui.classList.add("hidden");
    render3D(t);
  };

  render3D(0);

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
    scrubber.value = t;
    timeLabel.textContent = fmtTime(t);
    render3D(t);
    if (t >= DURATION || audio.ended) {
      playing = false;
      playBtn.textContent = "Play";
      return;
    }
    rafId = requestAnimationFrame(tick);
  }
  playBtn.addEventListener("click", () => {
    if (playing) {
      audio.pause(); playing = false; playBtn.textContent = "Play"; cancelAnimationFrame(rafId);
    } else {
      audio.currentTime = parseFloat(scrubber.value) || 0;
      audio.play().catch(() => {});
      playing = true; playBtn.textContent = "Pause"; tick();
    }
  });
  scrubber.addEventListener("input", () => {
    const t = parseFloat(scrubber.value);
    audio.currentTime = t;
    timeLabel.textContent = fmtTime(t);
    render3D(t);
  });
})();
