// ============================================================================
// KETIKA KAMU MINUM — Mixed-Media 2.5D: 3D Rendered Backgrounds + 2D Stickman
// 1080x1920 (9:16) @ 30 fps | Duration: 64.5s | 14 Animated Shots
// Rich 3D background plates composited with articulated 2D white-outlined
// paper-cutout stickman characters, grounded contact shadows, VFX & subtitles.
// ============================================================================
(() => {
  const W = 1080;
  const H = 1920;
  const DURATION = 64.5;

  const canvas = document.getElementById("stage");
  const ctx = canvas.getContext("2d");

  const BG = {
    river: document.getElementById("bg-river"),
    desert: document.getElementById("bg-desert"),
    highway: document.getElementById("bg-highway"),
    kitchen: document.getElementById("bg-kitchen"),
    pool: document.getElementById("bg-pool"),
    city: document.getElementById("bg-city"),
  };

  // Offscreen canvases for crisp white paper-cutout sticker border around 2D characters
  const charCanvas = document.createElement("canvas");
  charCanvas.width = 760;
  charCanvas.height = 860;
  const cctx = charCanvas.getContext("2d");

  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = charCanvas.width;
  maskCanvas.height = charCanvas.height;
  const mctx = maskCanvas.getContext("2d");

  // ==========================================================================
  // DETERMINISTIC MATH & EASING HELPERS (Zero Math.random / Date.now!)
  // ==========================================================================
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, u) => a + (b - a) * u;
  const smoothstep = (a, b, x) => {
    const u = clamp((x - a) / (b - a), 0, 1);
    return u * u * (3 - 2 * u);
  };
  const easeOut = (u) => 1 - Math.pow(1 - clamp(u, 0, 1), 3);
  const easeInOut = (u) => -(Math.cos(Math.PI * clamp(u, 0, 1)) - 1) / 2;

  function hash(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y); c.closePath();
  }

  function solveIK(sx, sy, tx, ty, l1, l2, bendDir) {
    let dx = tx - sx;
    let dy = ty - sy;
    let d = Math.hypot(dx, dy);
    const maxR = (l1 + l2) * 0.995;
    const minR = Math.abs(l1 - l2) + 2;
    if (d < minR) d = minR;
    if (d > maxR) {
      dx = (dx / d) * maxR;
      dy = (dy / d) * maxR;
      d = maxR;
    }
    const baseAngle = Math.atan2(dy, dx);
    const cosA = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
    const angleA = Math.acos(cosA);
    const jointAngle = baseAngle + bendDir * angleA;
    return {
      jx: sx + Math.cos(jointAngle) * l1,
      jy: sy + Math.sin(jointAngle) * l1,
      ex: sx + dx,
      ey: sy + dy,
    };
  }

  function shakeAt(t, t0, t1, amp, freq = 42) {
    if (t < t0 || t > t1) return { dx: 0, dy: 0 };
    const u = (t - t0) / (t1 - t0);
    const env = Math.sin(Math.min(1, u * 5) * Math.PI * 0.5) * Math.pow(1 - u, 1.5);
    return {
      dx: Math.sin(t * freq * 1.13 + 0.7) * amp * env,
      dy: Math.cos(t * freq * 0.97 + 1.9) * amp * 0.8 * env,
    };
  }

  // ==========================================================================
  // SUBTITLES (Synced to kutukan_air_pov_saya_v2.mp3)
  // ==========================================================================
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

  // ==========================================================================
  // 3D BACKGROUND PLATE DRAWER (Cover-fit 9:16 with subtle 2.5D camera motion)
  // ==========================================================================
  function drawBG(img, opts = {}) {
    if (!img || !img.complete || img.naturalWidth === 0) return;
    const scale = opts.scale || 1.04;
    const fx = clamp(opts.fx ?? 0.5, 0, 1);
    const fy = clamp(opts.fy ?? 0.5, 0, 1);
    const alpha = opts.alpha ?? 1.0;

    ctx.save();
    ctx.globalAlpha = alpha;
    if (opts.sepia) ctx.filter = `sepia(${opts.sepia}) contrast(0.95) brightness(0.88)`;
    ctx.translate(W * 0.5 + (opts.dx || 0), H * 0.5 + (opts.dy || 0));
    ctx.scale(scale, scale);

    // Cover-fit image to 1080x1920
    const ir = img.naturalWidth / img.naturalHeight;
    const sr = W / H;
    let dw = W, dh = H;
    if (ir > sr) dw = H * ir;
    else dh = W / ir;

    const maxPanX = Math.max(0, (dw * scale - W) / (2 * scale));
    const maxPanY = Math.max(0, (dh * scale - H) / (2 * scale));
    const panX = clamp((0.5 - fx) * dw, -maxPanX, maxPanX);
    const panY = clamp((0.5 - fy) * dh, -maxPanY, maxPanY);

    ctx.drawImage(img, -dw * 0.5 + panX, -dh * 0.5 + panY, dw, dh);
    ctx.restore();
  }

  function drawGroundShadow(x, y, rx, ry, alpha = 0.42) {
    ctx.save();
    const g = ctx.createRadialGradient(x, y, 4, x, y, rx);
    g.addColorStop(0, `rgba(18, 12, 8, ${alpha})`);
    g.addColorStop(0.65, `rgba(18, 12, 8, ${alpha * 0.45})`);
    g.addColorStop(1, "rgba(18, 12, 8, 0)");
    ctx.fillStyle = g;
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ==========================================================================
  // 2D HAND-DRAWN WHITE-OUTLINED STICKER STICKMAN RIG
  // Matches the exact paper-cutout 2D stickman aesthetic of the 4 references!
  // ==========================================================================
  function drawWithStickerOutline(targetCtx, x, y, scale, rot, drawFn) {
    const ox = charCanvas.width * 0.5;
    const oy = charCanvas.height * 0.62;

    cctx.clearRect(0, 0, charCanvas.width, charCanvas.height);
    cctx.save();
    cctx.translate(ox, oy);
    drawFn(cctx);
    cctx.restore();

    mctx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
    mctx.globalCompositeOperation = "source-over";
    mctx.drawImage(charCanvas, 0, 0);
    mctx.globalCompositeOperation = "source-in";
    mctx.fillStyle = "#ffffff";
    mctx.fillRect(0, 0, maskCanvas.width, maskCanvas.height);
    mctx.globalCompositeOperation = "source-over";

    targetCtx.save();
    targetCtx.translate(x, y);
    if (rot) targetCtx.rotate(rot);
    targetCtx.scale(scale, scale);

    // Subtle paper-cutout shadow on the 3D world behind it
    targetCtx.save();
    targetCtx.shadowColor = "rgba(12, 8, 6, 0.36)";
    targetCtx.shadowBlur = 18;
    targetCtx.shadowOffsetX = 6;
    targetCtx.shadowOffsetY = 12;
    targetCtx.drawImage(maskCanvas, -ox, -oy);
    targetCtx.restore();

    // Crisp thick white paper-cutout sticker border
    const r = 10;
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      targetCtx.drawImage(maskCanvas, -ox + Math.cos(a) * r, -oy + Math.sin(a) * r);
    }

    targetCtx.drawImage(charCanvas, -ox, -oy);
    targetCtx.restore();
  }

  function drawStickman(targetCtx, opts) {
    const {
      x = 540, y = 1100, scale = 1.0, rot = 0, facing = 1,
      role = "hero", pose = "stand", walkPhase = 0, lean = 0, headTilt = 0,
      expr = "neutral", t = 0, lHand = null, rHand = null,
      tremble = 0, sweat = 0, propFn = null,
    } = opts;

    const jitterX = tremble ? Math.sin(t * 58) * 5 * tremble : 0;
    const jitterY = tremble ? Math.cos(t * 51) * 4 * tremble : 0;

    drawWithStickerOutline(targetCtx, x + jitterX, y + jitterY, scale, rot, (c) => {
      c.scale(facing, 1);
      c.lineCap = "round";
      c.lineJoin = "round";

      const breathe = Math.sin(t * 2.6) * 2.5;
      const hipX = 0, hipY = 0, torsoLen = 104;
      const shX = hipX + Math.sin(lean) * torsoLen;
      const shY = hipY - Math.cos(lean) * torsoLen + breathe;
      const headR = 54;
      const headX = shX + Math.sin(lean * 0.7 + headTilt) * (headR + 8);
      const headY = shY - Math.cos(lean * 0.7 + headTilt) * (headR + 8);

      let lFoot, rFoot;
      const thigh = 76, shin = 76;
      let kneeDir = -1; // bends forward (+x) in canvas +Y down coords

      if (pose === "walk") {
        const s1 = Math.sin(walkPhase), s2 = Math.sin(walkPhase + Math.PI);
        const lLift = Math.max(0, -Math.cos(walkPhase)) * 24;
        const rLift = Math.max(0, -Math.cos(walkPhase + Math.PI)) * 24;
        lFoot = { x: s1 * 54, y: 144 - lLift };
        rFoot = { x: s2 * 54, y: 144 - rLift };
      } else if (pose === "kneel") {
        lFoot = { x: -58, y: 82 };
        rFoot = { x: -42, y: 86 };
        kneeDir = -1;
      } else if (pose === "sit" || pose === "slump") {
        lFoot = { x: 92, y: 84 };
        rFoot = { x: 158, y: 84 };
        kneeDir = -1;
      } else if (pose === "dive") {
        lFoot = { x: -128, y: -42 };
        rFoot = { x: -112, y: -62 };
        kneeDir = 1;
      } else if (pose === "collapse") {
        lFoot = { x: -96, y: 66 };
        rFoot = { x: -72, y: 74 };
        kneeDir = -1;
      } else {
        lFoot = { x: -20, y: 148 };
        rFoot = { x: 22, y: 148 };
      }

      const lLeg = solveIK(hipX - 10, hipY + 4, lFoot.x, lFoot.y, thigh, shin, kneeDir);
      const rLeg = solveIK(hipX + 10, hipY + 4, rFoot.x, rFoot.y, thigh, shin, kneeDir);

      const uArm = 62, fArm = 62;
      let lhTarget = lHand, rhTarget = rHand;
      if (!lhTarget || !rhTarget) {
        if (pose === "walk") {
          const swing = Math.sin(walkPhase) * 44;
          lhTarget = lhTarget || { x: -swing - 8, y: shY + 108 };
          rhTarget = rhTarget || { x: swing + 8, y: shY + 108 };
        } else if (pose === "dive") {
          lhTarget = lhTarget || { x: shX + 106, y: shY + 46 };
          rhTarget = rhTarget || { x: shX + 114, y: shY + 24 };
        } else if (pose === "slump") {
          lhTarget = lhTarget || { x: 24, y: 78 };
          rhTarget = rhTarget || { x: 96, y: 12 };
        } else if (pose === "kneel") {
          lhTarget = lhTarget || { x: shX + 74, y: shY + 76 };
          rhTarget = rhTarget || { x: shX + 86, y: shY + 64 };
        } else {
          lhTarget = lhTarget || { x: shX - 38, y: shY + 108 };
          rhTarget = rhTarget || { x: shX + 38, y: shY + 108 };
        }
      }

      const lArm = solveIK(shX - 14, shY + 12, lhTarget.x, lhTarget.y, uArm, fArm, -1);
      const rArm = solveIK(shX + 14, shY + 12, rhTarget.x, rhTarget.y, uArm, fArm, -1);

      const drawLeg = (leg, footX, footY, isBack) => {
        if (role === "hero") {
          c.strokeStyle = "#141418";
          c.lineWidth = 28;
          c.beginPath();
          c.moveTo(hipX + (isBack ? -8 : 8), hipY + 4);
          c.lineTo(leg.jx, leg.jy);
          c.lineTo(leg.ex, leg.ey);
          c.stroke();
          c.strokeStyle = isBack ? "#3c6191" : "#4e7ab5";
          c.lineWidth = 18;
          c.stroke();
        } else {
          c.strokeStyle = "#141418";
          c.lineWidth = 12;
          c.beginPath();
          c.moveTo(hipX + (isBack ? -6 : 6), hipY + 4);
          c.lineTo(leg.jx, leg.jy);
          c.lineTo(leg.ex, leg.ey);
          c.stroke();
        }
        c.fillStyle = role === "hero" ? "#1d1e24" : "#f7f5f0";
        c.strokeStyle = "#141418";
        c.lineWidth = 5;
        c.beginPath();
        c.ellipse(footX + 10, footY + 4, 18, 8, 0, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      };

      const drawArm = (arm, sx, sy, drawHand) => {
        c.strokeStyle = "#141418";
        c.lineWidth = 12;
        c.beginPath();
        c.moveTo(sx, sy);
        c.lineTo(arm.jx, arm.jy);
        c.lineTo(arm.ex, arm.ey);
        c.stroke();

        if (role === "woman") {
          c.strokeStyle = "#141418";
          c.lineWidth = 24;
          c.beginPath();
          c.moveTo(sx, sy);
          c.lineTo(arm.jx, arm.jy);
          c.lineTo(lerp(arm.jx, arm.ex, 0.8), lerp(arm.jy, arm.ey, 0.8));
          c.stroke();
          c.strokeStyle = "#e8528e";
          c.lineWidth = 15;
          c.stroke();
        }

        if (drawHand) {
          c.fillStyle = "#f7f5f0";
          c.strokeStyle = "#141418";
          c.lineWidth = 4.5;
          c.beginPath();
          c.arc(arm.ex, arm.ey, 9.5, 0, Math.PI * 2);
          c.fill();
          c.stroke();
        }
      };

      drawArm(lArm, shX - 12, shY + 12, Boolean(lHand));
      drawLeg(lLeg, lFoot.x, lFoot.y, true);

      // Torso / Outfit
      c.save();
      c.translate(hipX, hipY);
      c.rotate(lean);
      if (role === "hero") {
        c.fillStyle = "#a8adb5";
        c.strokeStyle = "#141418";
        c.lineWidth = 6.5;
        c.beginPath();
        c.moveTo(-26, -torsoLen + 4);
        c.lineTo(26, -torsoLen + 4);
        c.lineTo(31, 10);
        c.quadraticCurveTo(0, 18, -31, 10);
        c.closePath();
        c.fill();
        c.stroke();
        c.beginPath();
        c.moveTo(18, -torsoLen + 4);
        c.lineTo(44, -torsoLen + 26);
        c.lineTo(28, -torsoLen + 42);
        c.lineTo(14, -torsoLen + 28);
        c.closePath();
        c.fill();
        c.stroke();
        c.strokeStyle = "rgba(20, 20, 24, 0.35)";
        c.lineWidth = 3.5;
        c.beginPath();
        c.moveTo(-12, -32);
        c.quadraticCurveTo(4, -22, 16, -34);
        c.stroke();
      } else if (role === "woman") {
        c.fillStyle = "#ffffff";
        c.strokeStyle = "#141418";
        c.lineWidth = 6;
        c.beginPath();
        c.moveTo(-24, -torsoLen + 4);
        c.lineTo(24, -torsoLen + 4);
        c.lineTo(26, 8);
        c.lineTo(-26, 8);
        c.closePath();
        c.fill();
        c.stroke();
        c.fillStyle = "#e8528e";
        c.beginPath();
        c.moveTo(-26, -torsoLen + 4); c.lineTo(-6, -torsoLen + 4); c.lineTo(-10, 12); c.lineTo(-30, 10);
        c.closePath(); c.fill(); c.stroke();
        c.beginPath();
        c.moveTo(6, -torsoLen + 4); c.lineTo(26, -torsoLen + 4); c.lineTo(30, 10); c.lineTo(10, 12);
        c.closePath(); c.fill(); c.stroke();
      } else {
        c.fillStyle = "#9c8267";
        c.strokeStyle = "#141418";
        c.lineWidth = 6;
        c.beginPath();
        c.moveTo(-25, -torsoLen + 4); c.lineTo(25, -torsoLen + 4); c.lineTo(32, 14); c.lineTo(-32, 14);
        c.closePath(); c.fill(); c.stroke();
      }
      c.restore();

      drawLeg(rLeg, rFoot.x, rFoot.y, false);
      if (propFn) propFn(c, { lArm, rArm, headX, headY, shX, shY });
      drawArm(rArm, shX + 12, shY + 12, Boolean(rHand));

      // Head & Face
      c.save();
      c.translate(headX, headY);
      c.rotate(headTilt);

      c.fillStyle = "#f8f6f1";
      c.strokeStyle = "#141418";
      c.lineWidth = 6.5;
      c.beginPath();
      c.arc(0, 0, headR, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      c.fillStyle = "rgba(0, 0, 0, 0.06)";
      c.beginPath();
      c.arc(-8, 4, headR - 4, Math.PI * 0.65, Math.PI * 1.45);
      c.fill();

      const blinkCycle = (t * 0.35 + hash(x + role.length)) % 1;
      const isBlinking = blinkCycle > 0.96 && expr !== "shock" && expr !== "spit";

      if (role === "woman") {
        c.fillStyle = "#18181f";
        c.strokeStyle = "#141418";
        c.lineWidth = 4;
        roundRect(c, -26, -16, 30, 22, 9); c.fill();
        roundRect(c, 10, -16, 30, 22, 9); c.fill();
        c.beginPath(); c.moveTo(4, -8); c.lineTo(10, -8); c.stroke();
        c.strokeStyle = "rgba(255,255,255,0.45)";
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(-20, -11); c.lineTo(-10, -2);
        c.moveTo(16, -11); c.lineTo(26, -2);
        c.stroke();
        c.strokeStyle = "#141418";
        c.lineWidth = 4.5;
        c.beginPath(); c.moveTo(-4, 22); c.quadraticCurveTo(10, 27, 22, 20); c.stroke();
      } else {
        const ex1 = -4, ex2 = 24, ey = -8;
        if (expr === "shock" || expr === "spit" || expr === "nervous") {
          c.fillStyle = "#ffffff";
          c.strokeStyle = "#141418";
          c.lineWidth = 4;
          c.beginPath();
          c.arc(ex1, ey, 11, 0, Math.PI * 2);
          c.arc(ex2, ey, 11, 0, Math.PI * 2);
          c.fill(); c.stroke();
          c.fillStyle = "#141418";
          const pxOff = expr === "nervous" ? 3 : 1;
          c.beginPath();
          c.arc(ex1 + pxOff, ey + 1, 3.8, 0, Math.PI * 2);
          c.arc(ex2 + pxOff, ey + 1, 3.8, 0, Math.PI * 2);
          c.fill();
          c.strokeStyle = "#141418";
          c.lineWidth = 4.5;
          c.beginPath();
          c.moveTo(ex1 - 12, ey - 16); c.quadraticCurveTo(ex1, ey - 24, ex1 + 9, ey - 22);
          c.moveTo(ex2 - 9, ey - 22); c.quadraticCurveTo(ex2, ey - 24, ex2 + 12, ey - 16);
          c.stroke();
        } else if (expr === "exhausted" || expr === "smirk") {
          c.fillStyle = "#ffffff";
          c.strokeStyle = "#141418";
          c.lineWidth = 4;
          c.beginPath(); c.arc(ex1, ey + 2, 10, 0, Math.PI); c.closePath(); c.fill(); c.stroke();
          c.beginPath(); c.arc(ex2, ey + 2, 10, 0, Math.PI); c.closePath(); c.fill(); c.stroke();
          c.fillStyle = "#141418";
          c.beginPath();
          c.arc(ex1 + 3, ey + 6, 3.5, 0, Math.PI * 2);
          c.arc(ex2 + 3, ey + 6, 3.5, 0, Math.PI * 2);
          c.fill();
          c.strokeStyle = "#141418";
          c.lineWidth = 4;
          c.beginPath();
          c.moveTo(ex1 - 10, ey - 12); c.lineTo(ex1 + 8, ey - 15);
          c.moveTo(ex2 - 8, ey - 15); c.lineTo(ex2 + 10, ey - 12);
          c.stroke();
        } else if (isBlinking) {
          c.strokeStyle = "#141418";
          c.lineWidth = 4.5;
          c.beginPath();
          c.moveTo(ex1 - 7, ey); c.lineTo(ex1 + 7, ey);
          c.moveTo(ex2 - 7, ey); c.lineTo(ex2 + 7, ey);
          c.stroke();
        } else {
          c.fillStyle = "#141418";
          c.beginPath();
          c.ellipse(ex1, ey, 4.8, 8.2, 0, 0, Math.PI * 2);
          c.ellipse(ex2, ey, 4.8, 8.2, 0, 0, Math.PI * 2);
          c.fill();
          if (expr === "beg" || expr === "despair") {
            c.strokeStyle = "#141418";
            c.lineWidth = 4;
            c.beginPath();
            c.moveTo(ex1 - 10, ey - 14); c.lineTo(ex1 + 8, ey - 19);
            c.moveTo(ex2 - 8, ey - 19); c.lineTo(ex2 + 10, ey - 14);
            c.stroke();
          } else if (expr === "cold") {
            c.strokeStyle = "#141418";
            c.lineWidth = 4.5;
            c.beginPath();
            c.moveTo(ex1 - 10, ey - 15); c.lineTo(ex1 + 8, ey - 11);
            c.moveTo(ex2 - 8, ey - 11); c.lineTo(ex2 + 10, ey - 15);
            c.stroke();
          }
        }

        c.strokeStyle = "#141418";
        c.lineWidth = 4.8;
        if (expr === "spit") {
          c.fillStyle = "#2b1216";
          c.beginPath(); c.ellipse(12, 22, 18, 15, 0, 0, Math.PI * 2); c.fill(); c.stroke();
          c.fillStyle = "#d95b66";
          c.beginPath(); c.ellipse(14, 30, 11, 6, 0, 0, Math.PI * 2); c.fill();
        } else if (expr === "shock") {
          c.fillStyle = "#2b1216";
          c.beginPath(); c.ellipse(12, 22, 13, 14, 0, 0, Math.PI * 2); c.fill(); c.stroke();
        } else if (expr === "nervous") {
          c.beginPath();
          c.moveTo(-8, 22); c.quadraticCurveTo(0, 15, 8, 22);
          c.quadraticCurveTo(16, 28, 24, 21); c.quadraticCurveTo(30, 17, 34, 22);
          c.stroke();
        } else if (expr === "ecstatic" || expr === "happy" || expr === "relieved") {
          c.fillStyle = "#2b1216";
          c.beginPath(); c.arc(10, 16, 17, 0.08 * Math.PI, 0.92 * Math.PI); c.closePath(); c.fill(); c.stroke();
          c.fillStyle = "#e06c75";
          c.beginPath(); c.arc(10, 26, 9, Math.PI, 0); c.fill();
        } else if (expr === "smirk") {
          c.beginPath(); c.moveTo(-8, 21); c.quadraticCurveTo(10, 32, 28, 17); c.stroke();
        } else if (expr === "drink") {
          c.fillStyle = "#2b1216";
          c.beginPath(); c.arc(14, 20, 9, 0, Math.PI * 2); c.fill();
        } else if (expr === "despair" || expr === "beg" || expr === "exhausted") {
          c.beginPath(); c.moveTo(-4, 26); c.quadraticCurveTo(10, 16, 24, 26); c.stroke();
        } else {
          c.beginPath(); c.moveTo(-2, 22); c.quadraticCurveTo(10, 24, 22, 20); c.stroke();
        }

        if (sweat > 0) {
          c.fillStyle = "#8ce0ff";
          c.strokeStyle = "#141418";
          c.lineWidth = 2.6;
          const drops = [{ bx: -34, by: -22, s: 0.78 }, { bx: -26, by: 4, s: 0.65 }, { bx: 40, by: -20, s: 0.72 }];
          const count = sweat > 0.6 ? 3 : 2;
          for (let i = 0; i < count; i++) {
            const d = drops[i];
            const bob = Math.sin(t * 7 + i * 2.1) * 3;
            c.save();
            c.translate(d.bx, d.by + bob);
            c.scale(d.s, d.s);
            c.beginPath();
            c.moveTo(0, -10);
            c.bezierCurveTo(7, 2, 6, 10, 0, 10);
            c.bezierCurveTo(-6, 10, -7, 2, 0, -10);
            c.fill(); c.stroke();
            c.restore();
          }
        }
      }
      c.restore();
    });
  }

  function drawDog(targetCtx, x, y, scale, facing, walkPhase, t) {
    drawWithStickerOutline(targetCtx, x, y, scale, 0, (c) => {
      c.scale(facing, 1);
      c.lineCap = "round";
      c.lineJoin = "round";
      const s1 = Math.sin(walkPhase) * 14, s2 = Math.sin(walkPhase + Math.PI) * 14;
      const bob = Math.abs(Math.sin(walkPhase)) * 5;
      c.translate(0, -bob);

      c.strokeStyle = "#141418";
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(-22, 16); c.lineTo(-24 + s1, 44);
      c.moveTo(-12, 16); c.lineTo(-10 + s2, 44);
      c.moveTo(18, 16); c.lineTo(16 + s2, 44);
      c.moveTo(28, 16); c.lineTo(30 + s1, 44);
      c.stroke();

      const wag = Math.sin(t * 14) * 10;
      c.beginPath(); c.moveTo(-34, 2); c.quadraticCurveTo(-48, -14 + wag, -42, -24 + wag); c.stroke();

      c.fillStyle = "#f8f6f1";
      c.strokeStyle = "#141418";
      c.lineWidth = 5.5;
      roundRect(c, -36, -10, 70, 32, 15); c.fill(); c.stroke();
      c.beginPath(); c.arc(36, -14, 20, 0, Math.PI * 2); c.fill(); c.stroke();
      roundRect(c, 46, -16, 18, 13, 6); c.fill(); c.stroke();
      c.fillStyle = "#141418";
      c.beginPath(); c.arc(62, -13, 3.8, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#f8f6f1";
      c.beginPath(); c.ellipse(26, -24, 8, 13, -0.35, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = "#141418";
      c.beginPath(); c.arc(41, -18, 3.2, 0, Math.PI * 2); c.fill();
      c.strokeStyle = "#e8528e";
      c.lineWidth = 6;
      c.beginPath(); c.moveTo(22, -2); c.lineTo(34, 6); c.stroke();
    });
  }

  function drawCar2D(x, y, rot, wheelRot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    drawGroundShadow(0, 62, 205, 24, 0.45);
    ctx.fillStyle = "#2d8a8a";
    ctx.strokeStyle = "#141418";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-180, 40); ctx.lineTo(-175, -18); ctx.lineTo(-105, -24);
    ctx.lineTo(-55, -88); ctx.lineTo(68, -88); ctx.lineTo(120, -22);
    ctx.lineTo(180, -12); ctx.lineTo(186, 40); ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#cbe8f6";
    ctx.beginPath(); ctx.moveTo(-88, -24); ctx.lineTo(-48, -74); ctx.lineTo(2, -74); ctx.lineTo(2, -24); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(16, -24); ctx.lineTo(16, -74); ctx.lineTo(60, -74); ctx.lineTo(100, -24); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ffe58f"; ctx.fillRect(164, -4, 18, 16);
    ctx.fillStyle = "#e63946"; ctx.fillRect(-178, -6, 14, 18);

    [-108, 108].forEach((wx) => {
      ctx.save();
      ctx.translate(wx, 42);
      ctx.rotate(wheelRot);
      ctx.fillStyle = "#1c1d22"; ctx.strokeStyle = "#141418"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, 0, 36, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#cfd4dc";
      ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#6c727d"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(12, 0); ctx.moveTo(0, -12); ctx.lineTo(0, 12); ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
  }

  // ==========================================================================
  // VFX OVERLAYS (Sand spray, blowing desert sand, pool sand vortex, flashes)
  // ==========================================================================
  function drawSandSpray(x, y, dir, t, intensity = 1) {
    ctx.save();
    const plumeLen = 310 * intensity;
    const g = ctx.createLinearGradient(x, y, x + dir * plumeLen, y + 40);
    g.addColorStop(0, `rgba(218, 156, 68, ${(0.92 * intensity).toFixed(3)})`);
    g.addColorStop(0.58, `rgba(244, 200, 120, ${(0.72 * intensity).toFixed(3)})`);
    g.addColorStop(1, "rgba(244, 200, 120, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, y - 12);
    ctx.quadraticCurveTo(x + dir * plumeLen * 0.5, y - 82, x + dir * plumeLen, y - 105);
    ctx.lineTo(x + dir * plumeLen * 0.96, y + 96);
    ctx.quadraticCurveTo(x + dir * plumeLen * 0.5, y + 65, x, y + 14);
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < 80; i++) {
      const life = (t * (1.25 + hash(i * 4.3) * 0.95) + hash(i * 2.1)) % 1;
      const baseAng = dir > 0 ? 0.08 : Math.PI - 0.08;
      const ang = baseAng + (hash(i * 6.9) - 0.5) * 0.78;
      const spd = lerp(190, 560, hash(i * 3.7));
      const px = x + Math.cos(ang) * spd * life;
      const py = y + Math.sin(ang) * spd * life + 160 * life * life;
      const r = lerp(4, 12, hash(i * 8.1)) * (1 - life * 0.4);
      const a = Math.sin(life * Math.PI) * 0.94 * intensity;
      ctx.fillStyle = i % 3 === 0 ? `rgba(252, 222, 154, ${a.toFixed(3)})` : `rgba(196, 134, 52, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(px, py, r * 1.5, r * 0.9, ang, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSandWind(t, power = 1) {
    ctx.save();
    for (let i = 0; i < 55; i++) {
      const spd = lerp(420, 960, hash(200 + i * 1.9)) * power;
      const x = ((hash(200 + i * 3.7) * (W + 400) - t * spd) % (W + 400) + (W + 400)) % (W + 400) - 200;
      const y = hash(200 + i * 6.1) * H + Math.sin(t * 3 + i) * 20;
      const sz = lerp(2.5, 6.5, hash(200 + i * 8.3));
      const a = lerp(0.18, 0.55, hash(200 + i * 4.5)) * clamp(power, 0, 1.4);
      ctx.fillStyle = `rgba(255, 224, 158, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(x, y, sz * 2.8, sz * 0.7, -0.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPoolVortex(t, amt) {
    if (amt <= 0.01) return;
    // Matches the exact isometric diamond center of bg5_pool_backyard.jpg!
    const vx = 495, vy = 1105;
    ctx.save();
    ctx.translate(vx, vy);
    ctx.scale(1.0, 0.68); // perspective foreshortening onto pool water plane!
    const maxR = lerp(40, 440, easeOut(amt));
    const vg = ctx.createRadialGradient(0, 0, 14, 0, 0, maxR);
    vg.addColorStop(0, "rgba(56, 28, 8, 0.96)");
    vg.addColorStop(0.22, "rgba(156, 94, 34, 0.92)");
    vg.addColorStop(0.58, "rgba(236, 178, 92, 0.88)");
    vg.addColorStop(0.85, "rgba(248, 212, 138, 0.65)");
    vg.addColorStop(1, "rgba(248, 212, 138, 0)");
    ctx.fillStyle = vg;
    ctx.beginPath();
    ctx.arc(0, 0, maxR, 0, Math.PI * 2);
    ctx.fill();

    const spin = t * 5.8;
    for (let k = 0; k < 8; k++) {
      ctx.strokeStyle = k % 2 === 0
        ? `rgba(255, 236, 185, ${(0.75 * amt).toFixed(3)})`
        : `rgba(176, 108, 38, ${(0.75 * amt).toFixed(3)})`;
      ctx.lineWidth = 12 * amt;
      ctx.lineCap = "round";
      ctx.beginPath();
      for (let s = 0; s <= 24; s++) {
        const u = s / 24;
        const r = lerp(maxR * 0.92, 14, u);
        const a = spin + k * (Math.PI / 4) + u * 4.0;
        if (s === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSandstormFlash(t, tCenter, halfDur) {
    const d = Math.abs(t - tCenter);
    if (d >= halfDur) return;
    const p = Math.pow(Math.cos((d / halfDur) * Math.PI * 0.5), 2);
    ctx.save();
    ctx.fillStyle = `rgba(232, 180, 96, ${(p * 0.92).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
    drawSandWind(t * 2.5, p * 1.8);
    ctx.restore();
  }

  // ==========================================================================
  // 14 ANIMATED SHOTS: 3D BACKGROUNDS + 2D STICKER STICKMAN
  // ==========================================================================
  function renderShots(t) {
    // SHOT 1 (0.00 - 2.06s): Lifting cup of water to drink in 3D sunlit kitchen
    if (t < 2.06) {
      const u = clamp(t / 2.06, 0, 1);
      drawBG(BG.kitchen, { scale: lerp(1.03, 1.10, u), fx: 0.42, fy: 0.52 });

      const lift = easeInOut(smoothstep(0.15, 1.55, t));
      const cupX = lerp(95, 42, lift);
      const cupY = lerp(-35, -132, lift);
      drawGroundShadow(370, 1445, 130, 32, 0.35);
      drawStickman(ctx, {
        x: 370, y: 1200, scale: 1.62, facing: 1, role: "hero", pose: "stand",
        lean: lerp(0.02, -0.08, lift), headTilt: lerp(0, -0.22, lift),
        expr: lift > 0.65 ? "drink" : "happy", t,
        rHand: { x: cupX, y: cupY }, lHand: { x: -42, y: 12 },
        propFn: (c) => {
          c.save();
          c.translate(cupX + 8, cupY - 6);
          c.rotate(lerp(0, -0.65, lift));
          c.fillStyle = "rgba(130, 210, 250, 0.85)";
          c.strokeStyle = "#141418"; c.lineWidth = 4.5;
          roundRect(c, -18, -28, 36, 48, 6); c.fill(); c.stroke();
          c.restore();
        },
      });
    }

    // SHOT 2 (2.06 - 6.90s): Blasted onto 3D desert dunes, spitting dry sand!
    else if (t < 6.90) {
      const sh = shakeAt(t, 2.06, 2.9, 24, 44);
      const landU = easeOut(clamp((t - 2.06) / 0.55, 0, 1));
      const spitOn = smoothstep(4.2, 4.65, t);

      ctx.save();
      ctx.translate(sh.dx, sh.dy);
      drawBG(BG.desert, { scale: lerp(1.04, 1.12, (t - 2.06) / 4.84), fx: 0.52, fy: 0.56 });
      drawSandWind(t, 1.1);

      const heroY = lerp(860, 1275, landU);
      drawGroundShadow(610, 1415, 165, 40, 0.44 * landU);
      drawStickman(ctx, {
        x: 610, y: heroY, scale: 1.58, facing: -1, role: "hero", pose: "kneel",
        lean: lerp(0.15, 0.34, spitOn), headTilt: lerp(-0.1, 0.14, spitOn),
        expr: spitOn > 0.2 ? "spit" : "shock", t, sweat: 1, tremble: spitOn * 0.4,
        lHand: { x: 64, y: 58 }, rHand: { x: 84, y: 48 },
      });

      if (spitOn > 0.05) {
        drawSandSpray(505, 1045, -1, t, spitOn);
      }
      ctx.restore();
    }

    // SHOT 3 (6.90 - 10.95s): Kneeling by 3D canyon river, scooping water with hands!
    else if (t < 10.95) {
      const u = clamp((t - 6.9) / 4.05, 0, 1);
      drawBG(BG.river, { scale: lerp(1.03, 1.10, u), fx: 0.48, fy: 0.55 });

      const scoopU = easeInOut(smoothstep(8.9, 10.3, t));
      const handY = lerp(68, -62, scoopU);
      const handX = lerp(96, 62, scoopU);
      drawGroundShadow(680, 1340, 155, 38, 0.42);
      drawStickman(ctx, {
        x: 680, y: 1205, scale: 1.52, facing: -1, role: "hero", pose: "kneel",
        lean: lerp(0.55, 0.22, scoopU), headTilt: lerp(0.32, 0.06, scoopU),
        expr: scoopU > 0.55 ? "drink" : "despair", t, sweat: 0.7,
        lHand: { x: handX - 8, y: handY + 4 }, rHand: { x: handX + 6, y: handY },
        propFn: (c) => {
          c.fillStyle = "rgba(130, 222, 255, 0.85)";
          c.beginPath(); c.ellipse(handX, handY - 4, 22, 11, 0, 0, Math.PI * 2); c.fill();
          for (let d = 0; d < 4; d++) {
            const dl = (t * 2.1 + d * 0.25) % 1;
            c.fillStyle = `rgba(170, 236, 255, ${(1 - dl) * 0.88})`;
            c.beginPath(); c.arc(handX + (d - 1.5) * 9, handY + 8 + dl * 65, 4.5, 0, Math.PI * 2); c.fill();
          }
        },
      });
    }

    // SHOT 4 (10.95 - 15.20s): River vanishes into 3D desert dunes as he collapses!
    else if (t < 15.20) {
      const takeover = smoothstep(11.1, 12.6, t);
      const sh = shakeAt(t, 11.1, 11.9, 22, 40);
      ctx.save();
      ctx.translate(sh.dx, sh.dy);
      drawBG(BG.river, { scale: 1.06, fx: 0.48, fy: 0.55 });
      if (takeover > 0.01) {
        drawBG(BG.desert, { scale: lerp(1.08, 1.03, takeover), fx: 0.5, fy: 0.55, alpha: takeover });
      }
      drawSandWind(t, 0.6 + takeover * 0.9);

      const collapseU = smoothstep(12.6, 13.8, t);
      const hx = lerp(680, 560, collapseU);
      const hy = lerp(1205, 1310, collapseU);
      drawGroundShadow(hx, hy + 135, 165, 40, 0.44);
      drawStickman(ctx, {
        x: hx, y: hy, scale: 1.52, facing: -1, role: "hero",
        pose: collapseU > 0.5 ? "collapse" : "kneel",
        lean: lerp(0.32, 0.52, collapseU), headTilt: lerp(0.1, 0.26, collapseU),
        expr: collapseU > 0.5 ? "despair" : "spit", t, sweat: 1,
      });
      if (collapseU < 0.7) {
        drawSandSpray(hx - 105, hy - 210, -1, t, 1 - collapseU);
      }
      ctx.restore();
    }

    // SHOT 5 (15.20 - 21.20s): Trudging 3D desert highway & getting a car ride!
    else if (t < 21.20) {
      drawBG(BG.highway, { scale: lerp(1.03, 1.08, (t - 15.2) / 6.0), fx: 0.5, fy: 0.56 });

      const walkProg = clamp((t - 15.2) / 3.6, 0, 1);
      const heroX = lerp(190, 620, walkProg);
      const heroY = lerp(1320, 1215, walkProg); // follows diagonal highway slope!
      const inCar = t >= 19.45;

      let carX = -320, carY = 1520, wheelRot = 0;
      if (t >= 18.0 && t < 19.45) {
        const cu = easeOut((t - 18.0) / 1.15);
        carX = lerp(-260, 440, cu);
        carY = lerp(1580, 1445, cu);
        wheelRot = cu * 18;
      } else if (t >= 19.45) {
        const du = clamp((t - 19.45) / 1.55, 0, 1);
        carX = lerp(440, 1420, du * du);
        carY = lerp(1445, 1235, du * du);
        wheelRot = 18 + du * du * 26;
      }

      if (!inCar) {
        drawGroundShadow(heroX, heroY + 195, 100, 26, 0.42);
        drawStickman(ctx, {
          x: heroX, y: heroY, scale: 1.28, facing: 1, role: "hero",
          pose: t < 18.7 ? "walk" : "stand",
          walkPhase: (t - 15.2) * 5.2, lean: 0.16, headTilt: 0.1,
          expr: t > 18.4 ? "relieved" : "exhausted", t, sweat: 0.85,
          rHand: t > 18.1 ? { x: 74, y: -115 } : null,
        });
      }
      if (carX > -280 && carX < W + 320) {
        drawCar2D(carX, carY, -0.18, wheelRot);
      }
    }

    // SHOT 6 (21.20 - 25.20s): Dripping faucet & pouring water into real 3D ice glass!
    else if (t < 25.20) {
      drawBG(BG.kitchen, { scale: lerp(1.03, 1.07, (t - 21.2) / 4.0), fx: 0.5, fy: 0.52 });

      // Animated dripping water droplets from the real kitchen faucet (x=425, y=875)
      for (let i = 0; i < 3; i++) {
        const dl = (t * 1.4 + i * 0.33) % 1;
        const dy = lerp(885, 980, dl * dl);
        ctx.fillStyle = `rgba(180, 238, 255, ${(1 - dl * 0.45).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(426, dy - 10);
        ctx.bezierCurveTo(434, dy + 3, 432, dy + 11, 426, dy + 11);
        ctx.bezierCurveTo(420, dy + 11, 418, dy + 3, 426, dy - 10);
        ctx.fill();
      }

      const isPouring = t >= 22.4 && t <= 24.85;
      drawGroundShadow(335, 1445, 125, 30, 0.36);
      drawStickman(ctx, {
        x: 335, y: 1205, scale: 1.56, facing: 1, role: "hero", pose: "stand",
        lean: 0.1, expr: "nervous", t, sweat: 0.6,
        rHand: { x: 118, y: -62 }, lHand: { x: -34, y: 24 },
        propFn: (c) => {
          c.save();
          c.translate(142, -74);
          c.rotate(isPouring ? 0.68 : 0.1);
          c.fillStyle = "rgba(155, 226, 252, 0.85)";
          c.strokeStyle = "#141418"; c.lineWidth = 4.5;
          roundRect(c, -26, -38, 52, 72, 10); c.fill(); c.stroke();
          c.beginPath(); c.arc(-26, -2, 16, Math.PI * 0.5, Math.PI * 1.5); c.stroke();
          c.restore();
        },
      });

      if (isPouring) {
        ctx.strokeStyle = "rgba(185, 238, 255, 0.82)";
        ctx.lineWidth = 14;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(600, 1070);
        ctx.quadraticCurveTo(735, 1055, 790, 1135);
        ctx.stroke();
      }
    }

    // SHOT 7 (25.20 - 29.10s): EXACT MATCH TO REFERENCE #2!
    // Trembling 2D sticker stickman dips finger into the REAL 3D glass of ice water!
    else if (t < 29.10) {
      const u = clamp((t - 25.2) / 3.9, 0, 1);
      drawBG(BG.kitchen, { scale: lerp(1.06, 1.12, u), fx: 0.52, fy: 0.55 });

      const toMouth = easeInOut(smoothstep(26.8, 28.4, t));
      const fingerX = lerp(215, 42, toMouth);
      const fingerY = lerp(-80, -116, toMouth);

      drawGroundShadow(365, 1455, 135, 32, 0.38);
      drawStickman(ctx, {
        x: 365, y: 1200, scale: 1.66, facing: 1, role: "hero", pose: "stand",
        lean: lerp(0.18, 0.04, toMouth), expr: "nervous", t, sweat: 1, tremble: 1,
        rHand: { x: fingerX, y: fingerY }, lHand: { x: -58, y: 18 },
        propFn: (c) => {
          if (toMouth > 0.15) {
            c.fillStyle = "#8ce0ff"; c.strokeStyle = "#141418"; c.lineWidth = 2.5;
            c.beginPath(); c.arc(fingerX + 8, fingerY + 12, 8, 0, Math.PI * 2); c.fill(); c.stroke();
          }
        },
      });

      // Expanding animated water ripples right on the REAL 3D ice glass surface!
      if (toMouth < 0.35) {
        ctx.save();
        for (let k = 0; k < 3; k++) {
          const p = ((t - 25.2) * 0.95 + k / 3) % 1;
          ctx.strokeStyle = `rgba(235, 250, 255, ${(1 - p) * 0.85})`;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.ellipse(760, 1020, lerp(12, 125, p), lerp(4, 24, p), 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Heartbeat tension vignette
      const beat = 0.5 + 0.5 * Math.pow(Math.sin(t * 7.5), 4);
      const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, 240, W * 0.5, H * 0.5, 1150);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, `rgba(14, 10, 20, ${(0.24 + 0.16 * beat).toFixed(3)})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
    }

    // SHOT 8 (29.10 - 34.80s): Relieved! Gulps the entire glass down!
    else if (t < 34.80) {
      drawBG(BG.kitchen, { scale: lerp(1.10, 1.04, (t - 29.1) / 5.7), fx: 0.45, fy: 0.52 });

      const gulpU = easeInOut(smoothstep(31.2, 32.3, t));
      const drain = 1 - smoothstep(32.0, 34.4, t);
      drawGroundShadow(430, 1455, 135, 32, 0.36);
      drawStickman(ctx, {
        x: 430, y: 1200, scale: 1.66, facing: 1, role: "hero", pose: "stand",
        lean: lerp(0, -0.14, gulpU), headTilt: lerp(0, -0.35, gulpU),
        expr: gulpU > 0.45 ? "drink" : "relieved", t,
        rHand: { x: lerp(96, 46, gulpU), y: lerp(18, -135, gulpU) },
        lHand: { x: lerp(-40, 32, gulpU), y: lerp(22, -120, gulpU) },
        propFn: (c) => {
          const gx = lerp(115, 58, gulpU), gy = lerp(10, -146, gulpU);
          c.save();
          c.translate(gx, gy);
          c.rotate(lerp(0, -1.05, gulpU));
          c.fillStyle = "rgba(130, 215, 250, 0.85)";
          const hf = 62 * clamp(drain, 0.05, 1);
          c.fillRect(-20, 30 - hf, 40, hf);
          c.strokeStyle = "#141418"; c.lineWidth = 4.5;
          roundRect(c, -22, -36, 44, 68, 6); c.stroke();
          c.restore();
        },
      });
    }

    // SHOT 9 (34.80 - 38.45s): EXACT MATCH TO REFERENCE #3!
    // Joyful 2D sticker stickman dives straight into the 3D isometric pool!
    else if (t < 38.45) {
      const u = clamp((t - 34.8) / 3.65, 0, 1);
      drawBG(BG.pool, { scale: lerp(1.03, 1.09, u), fx: 0.48, fy: 0.54 });

      const diveX = lerp(220, 515, easeOut(u));
      const diveY = lerp(690, 995, u) - Math.sin(u * Math.PI) * 230;
      const diveRot = lerp(-0.1, 0.58, u);

      drawGroundShadow(diveX, 1120, lerp(110, 75, Math.sin(u * Math.PI)), 28, 0.25);
      drawStickman(ctx, {
        x: diveX, y: diveY, scale: 1.42, rot: diveRot, facing: 1, role: "hero",
        pose: "dive", lean: 0.72, expr: "ecstatic", t,
      });

      if (u > 0.65) {
        const sp = (u - 0.65) / 0.35;
        ctx.save();
        for (let i = 0; i < 22; i++) {
          const ang = lerp(-2.8, -0.3, hash(500 + i * 3.1));
          const dist = lerp(25, 250, sp);
          ctx.fillStyle = `rgba(225, 248, 255, ${(1 - sp * 0.45).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(510 + Math.cos(ang) * dist, 1085 + Math.sin(ang) * dist, 10 * (1 - sp * 0.4), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // SHOT 10 (38.45 - 42.65s): Pool twists into swirling sand vortex -> blasted to 3D desert!
    else if (t < 42.65) {
      const sh = shakeAt(t, 38.5, 42.2, 24, 46);
      ctx.save();
      ctx.translate(sh.dx, sh.dy);
      if (t < 40.55) {
        const vu = clamp((t - 38.45) / 2.1, 0, 1);
        drawBG(BG.pool, { scale: lerp(1.08, 1.22, vu), fx: 0.48, fy: 0.56 });
        drawPoolVortex(t, vu);

        const spinScale = lerp(1.38, 0.35, vu * vu);
        const spinRot = 0.55 + vu * 8.5;
        drawStickman(ctx, {
          x: 495 + Math.cos(vu * 9) * lerp(80, 6, vu),
          y: 1095 + Math.sin(vu * 9) * lerp(55, 6, vu),
          scale: spinScale, rot: spinRot, facing: 1, role: "hero",
          pose: "dive", lean: 0.4, expr: "shock", t, sweat: 1,
        });
      } else {
        const du = easeOut(clamp((t - 40.55) / 0.7, 0, 1));
        drawBG(BG.desert, { scale: 1.06, fx: 0.5, fy: 0.56 });
        drawSandWind(t, 1.4);
        const hy = lerp(740, 1300, du);
        drawGroundShadow(540, 1435, 165, 40, 0.45 * du);
        drawStickman(ctx, {
          x: 540, y: hy, scale: 1.5, rot: lerp(-0.6, 0, du), facing: 1, role: "hero",
          pose: "collapse", lean: 0.45, expr: "despair", t, sweat: 1,
        });
      }
      ctx.restore();
    }

    // SHOT 11 (42.65 - 47.50s): EXACT MATCH TO REFERENCE #4!
    // Exhausted 2D stickman slumped against the real 3D red-brick wall!
    else if (t < 47.50) {
      drawBG(BG.city, { scale: lerp(1.03, 1.09, (t - 42.65) / 4.85), fx: 0.42, fy: 0.56 });
      drawGroundShadow(310, 1475, 185, 40, 0.45);
      drawStickman(ctx, {
        x: 270, y: 1345, scale: 1.48, facing: 1, role: "hero", pose: "slump",
        lean: -0.08, expr: "exhausted", t, sweat: 0.5,
      });

      const spark = smoothstep(45.1, 45.6, t) * (1 - smoothstep(46.8, 47.4, t));
      if (spark > 0.02) {
        ctx.save();
        ctx.globalAlpha = spark;
        ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 7; ctx.lineCap = "round";
        for (let i = 0; i < 5; i++) {
          const a = -Math.PI * 0.85 + i * 0.35;
          ctx.beginPath();
          ctx.moveTo(270 + Math.cos(a) * 105, 1050 + Math.sin(a) * 105);
          ctx.lineTo(270 + Math.cos(a) * 145, 1050 + Math.sin(a) * 145);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // SHOT 12 (47.50 - 51.55s): Sepia Flashback on 3D city sidewalk!
    else if (t < 51.55) {
      drawBG(BG.city, { scale: 1.05, fx: 0.5, fy: 0.55, sepia: 0.88 });

      const refuseU = easeInOut(smoothstep(49.7, 50.8, t));
      drawGroundShadow(335, 1455, 145, 36, 0.42);
      drawStickman(ctx, {
        x: 335, y: 1320, scale: 1.44, facing: 1, role: "poor", pose: "kneel",
        lean: 0.25, expr: "beg", t,
        rHand: { x: 96, y: -38 }, lHand: { x: 84, y: -24 },
        propFn: (c) => {
          c.fillStyle = "#d9c2a3"; c.strokeStyle = "#141418"; c.lineWidth = 4;
          roundRect(c, 92, -62, 28, 36, 4); c.fill(); c.stroke();
        },
      });

      const hx = lerp(690, 790, refuseU);
      drawGroundShadow(hx, 1460, 115, 30, 0.42);
      drawStickman(ctx, {
        x: hx, y: 1245, scale: 1.46, facing: refuseU > 0.55 ? 1 : -1, role: "hero",
        pose: refuseU > 0.55 ? "walk" : "stand", walkPhase: (t - 50.0) * 6,
        expr: "cold", t, rHand: { x: 78, y: -62 },
      });

      ctx.save();
      ctx.fillStyle = "rgba(24, 18, 14, 0.76)";
      roundRect(ctx, W * 0.5 - 170, 120, 340, 62, 31); ctx.fill();
      ctx.fillStyle = "#ffd166";
      ctx.font = "800 28px 'DejaVu Sans', sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("INGATAN LALU", W * 0.5, 151);
      ctx.restore();
    }

    // SHOT 13 (51.55 - 58.80s): EXACT MATCH TO REFERENCE #4!
    // Woman in pink jacket + sunglasses walks her white dog past begging hero!
    else if (t < 58.80) {
      drawBG(BG.city, { scale: lerp(1.04, 1.08, (t - 51.55) / 7.25), fx: 0.52, fy: 0.56 });

      const walkU = clamp((t - 51.55) / 7.25, 0, 1);
      const womanX = lerp(900, 610, walkU);
      const dogX = womanX - 165;
      const begReach = smoothstep(54.8, 55.6, t) * (1 - smoothstep(57.8, 58.5, t));

      drawGroundShadow(310, 1475, 185, 40, 0.45);
      drawStickman(ctx, {
        x: 265, y: 1345, scale: 1.46, facing: 1, role: "hero", pose: "slump",
        lean: lerp(-0.08, 0.14, begReach), expr: begReach > 0.2 ? "beg" : "exhausted", t,
        rHand: begReach > 0.05 ? { x: lerp(96, 132, begReach), y: lerp(12, -72, begReach) } : null,
      });

      // Leash
      ctx.save();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(womanX - 42, 1230);
      ctx.quadraticCurveTo(lerp(womanX - 42, dogX + 26, 0.5), 1370, dogX + 26, 1365);
      ctx.stroke();
      ctx.strokeStyle = "#141418"; ctx.lineWidth = 4.5; ctx.stroke();
      ctx.restore();

      drawGroundShadow(dogX, 1445, 78, 20, 0.36);
      drawDog(ctx, dogX, 1385, 1.32, -1, (t - 51.55) * 8.5, t);

      drawGroundShadow(womanX, 1405, 105, 28, 0.40);
      drawStickman(ctx, {
        x: womanX, y: 1195, scale: 1.40, facing: -1, role: "woman", pose: "walk",
        walkPhase: (t - 51.55) * 6.2, headTilt: -0.08, t, rHand: { x: 42, y: 24 },
      });
    }

    // SHOT 14 (58.80 - 64.50s): Slow chilling smirk as golden curse transfers to her!
    else {
      const u = clamp((t - 58.8) / (DURATION - 58.8), 0, 1);
      const zoom = lerp(1.0, 1.22, easeInOut(u));
      const panX = lerp(0, 115, easeInOut(u));
      const panY = lerp(0, -75, easeInOut(u));

      ctx.save();
      ctx.translate(W * 0.5 + panX, H * 0.5 + panY);
      ctx.scale(zoom, zoom);
      ctx.translate(-W * 0.5, -H * 0.5);

      drawBG(BG.city, { scale: 1.06, fx: 0.48, fy: 0.56 });

      const womanX = lerp(590, 735, u);
      const dogX = womanX + 135;

      ctx.save();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(womanX + 42, 1225);
      ctx.quadraticCurveTo(lerp(womanX + 42, dogX - 26, 0.5), 1365, dogX - 26, 1365);
      ctx.stroke();
      ctx.strokeStyle = "#141418"; ctx.lineWidth = 4; ctx.stroke();
      ctx.restore();

      drawGroundShadow(dogX, 1445, 76, 20, 0.36);
      drawDog(ctx, dogX, 1385, 1.28, 1, (t - 58.8) * 7.8, t);

      drawGroundShadow(womanX, 1405, 102, 26, 0.40);
      drawStickman(ctx, {
        x: womanX, y: 1195, scale: 1.38, facing: 1, role: "woman", pose: "walk",
        walkPhase: (t - 58.8) * 6.0, t, rHand: { x: 42, y: 24 },
      });

      drawGroundShadow(310, 1475, 185, 40, 0.45);
      drawStickman(ctx, {
        x: 265, y: 1345, scale: 1.48, facing: 1, role: "hero", pose: "slump",
        lean: -0.1, expr: "smirk", t,
      });

      // Glowing golden sand-curse stream transferring from hero -> woman!
      const p0x = 290, p0y = 1170, cpx = lerp(450, 560, u), cpy = 935, p1x = womanX, p1y = 1110;
      for (let i = 0; i < 55; i++) {
        const seed = 800 + i;
        const pu = ((t - 58.8) * (0.42 + hash(seed * 1.9) * 0.2) + hash(seed * 3.3)) % 1;
        const inv = 1 - pu;
        const bx = inv * inv * p0x + 2 * inv * pu * cpx + pu * pu * p1x;
        const by = inv * inv * p0y + 2 * inv * pu * cpy + pu * pu * p1y;
        const wob = Math.sin(pu * 14 + t * 5 + i) * lerp(10, 32, hash(seed * 5.7));
        const r = lerp(3, 7.5, hash(seed * 7.1));
        const a = Math.sin(pu * Math.PI) * 0.88 * smoothstep(58.8, 59.8, t);
        ctx.fillStyle = i % 2 === 0 ? `rgba(255, 218, 118, ${a.toFixed(3)})` : `rgba(232, 158, 62, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(bx + wob * 0.4, by + wob, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawSandstormFlash(t, 2.06, 0.34);
    drawSandstormFlash(t, 15.20, 0.44);
    drawSandstormFlash(t, 40.55, 0.36);
    drawSandstormFlash(t, 42.65, 0.38);
  }

  // ==========================================================================
  // BALANCED KINETIC KARAOKE SUBTITLES & CINEMATIC FINISH
  // ==========================================================================
  function drawSubtitles(t) {
    const sub = SUBTITLES.find((s) => t >= s.s && t <= s.e);
    if (!sub) return;
    const prog = clamp((t - sub.s) / Math.max(0.05, sub.e - sub.s), 0, 1);
    const fadeIn = smoothstep(sub.s, sub.s + 0.12, t);
    const fadeOut = 1 - smoothstep(sub.e - 0.12, sub.e, t);
    const alpha = Math.min(fadeIn, fadeOut);
    const popY = (1 - easeOut(fadeIn)) * 16;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `800 50px "DejaVu Sans", "Liberation Sans", sans-serif`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";

    const maxWidth = W - 130;
    const spaceW = ctx.measureText(" ").width;
    const measured = sub.words.map((w) => ({ ...w, width: ctx.measureText(w.text).width }));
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
    const boxX = (W - boxW) * 0.5, boxY = 1575 + popY - boxH * 0.5;

    ctx.fillStyle = "rgba(12, 14, 22, 0.76)";
    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.lineWidth = 2.5;
    roundRect(ctx, boxX, boxY, boxW, boxH, 26);
    ctx.fill();
    ctx.stroke();

    lines.forEach((line, li) => {
      let x = (W - line.width) * 0.5;
      const y = boxY + padY + li * lh + (lh - 12) * 0.5;
      for (const w of line.words) {
        const isActive = prog >= w.r0 && prog <= w.r1;
        const isPast = prog > w.r1;
        ctx.save();
        ctx.translate(x + w.width * 0.5, y);
        if (isActive) ctx.scale(1.06, 1.06);
        ctx.lineWidth = 10;
        ctx.lineJoin = "round";
        ctx.strokeStyle = "rgba(0, 0, 0, 0.92)";
        ctx.strokeText(w.text, -w.width * 0.5, 0);
        ctx.fillStyle = isActive ? "#FFD166" : isPast ? "#FFFFFF" : "rgba(255, 255, 255, 0.85)";
        ctx.fillText(w.text, -w.width * 0.5, 0);
        ctx.restore();
        x += w.width + spaceW;
      }
    });
    ctx.restore();
  }

  function drawCinemaFinish(t) {
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.48, 440, W * 0.5, H * 0.5, 1180);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(10, 8, 14, 0.28)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    const fadeBlack = Math.max(1 - smoothstep(0.0, 0.4, t), smoothstep(63.8, 64.5, t));
    if (fadeBlack > 0.005) {
      ctx.fillStyle = `rgba(8, 8, 12, ${fadeBlack.toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  function renderFrame(t) {
    t = clamp(Number(t) || 0, 0, DURATION);
    ctx.clearRect(0, 0, W, H);
    renderShots(t);
    drawCinemaFinish(t);
    drawSubtitles(t);
  }

  window.renderAt = function (t) {
    const ui = document.getElementById("preview-ui");
    if (ui && !ui.classList.contains("hidden")) ui.classList.add("hidden");
    renderFrame(t);
  };

  Promise.all(
    Object.values(BG).map((img) =>
      img.complete ? Promise.resolve() : new Promise((r) => { img.onload = r; img.onerror = r; })
    )
  ).then(() => renderFrame(0));

  // Interactive preview controls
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
    renderFrame(t);
    if (t >= DURATION || audio.ended) { playing = false; playBtn.textContent = "Play"; return; }
    rafId = requestAnimationFrame(tick);
  }
  playBtn.addEventListener("click", () => {
    if (playing) { audio.pause(); playing = false; playBtn.textContent = "Play"; cancelAnimationFrame(rafId); }
    else { audio.currentTime = parseFloat(scrubber.value) || 0; audio.play().catch(() => {}); playing = true; playBtn.textContent = "Pause"; tick(); }
  });
  scrubber.addEventListener("input", () => {
    const t = parseFloat(scrubber.value);
    audio.currentTime = t; timeLabel.textContent = fmtTime(t); renderFrame(t);
  });
})();
