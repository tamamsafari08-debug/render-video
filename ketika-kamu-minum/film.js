(() => {
  const W = 1080;
  const H = 1920;
  const DURATION = 64.5;

  const canvas = document.getElementById("stage");
  const ctx = canvas.getContext("2d");

  // Offscreen canvas for crisp white paper-cutout sticker outlines around characters
  const charCanvas = document.createElement("canvas");
  charCanvas.width = 760;
  charCanvas.height = 860;
  const cctx = charCanvas.getContext("2d");

  // ===========================================================================
  // DETERMINISTIC MATH & EASING HELPERS (No Math.random / Date.now anywhere!)
  // ===========================================================================
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, u) => a + (b - a) * u;
  const smoothstep = (a, b, x) => {
    const u = clamp((x - a) / (b - a), 0, 1);
    return u * u * (3 - 2 * u);
  };
  const easeOutCubic = (u) => 1 - Math.pow(1 - clamp(u, 0, 1), 3);
  const easeInOutSine = (u) => -(Math.cos(Math.PI * clamp(u, 0, 1)) - 1) / 2;

  function hash(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }

  // Analytical 2-bone IK solver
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

  function shakeAt(t, t0, t1, amp, freq = 40) {
    if (t < t0 || t > t1) return { dx: 0, dy: 0 };
    const u = (t - t0) / (t1 - t0);
    const env = Math.sin(Math.min(1, u * 5) * Math.PI * 0.5) * Math.pow(1 - u, 1.5);
    return {
      dx: Math.sin(t * freq * 1.13 + 0.7) * amp * env,
      dy: Math.cos(t * freq * 0.97 + 1.9) * amp * 0.8 * env,
    };
  }

  // ===========================================================================
  // SUBTITLES (Synced to kutukan_air_pov_saya_v2.mp3)
  // ===========================================================================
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

  // ===========================================================================
  // STICKER-OUTLINE ARTICULATED STICKMAN RIG (Matches reference aesthetic!)
  // ===========================================================================
  // Draws any character with crisp white paper-cutout border + soft drop shadow
  function drawStickerPass(targetCtx, x, y, scale, drawFn) {
    const ox = charCanvas.width * 0.5;
    const oy = charCanvas.height * 0.62;

    cctx.clearRect(0, 0, charCanvas.width, charCanvas.height);
    cctx.save();
    cctx.translate(ox, oy);
    drawFn(cctx);
    cctx.restore();

    targetCtx.save();
    targetCtx.translate(x, y);
    targetCtx.scale(scale, scale);

    // 1. Crisp white paper-cutout sticker border (12-direction radial offset)
    const borderR = 9;
    targetCtx.save();
    targetCtx.shadowColor = "rgba(0, 0, 0, 0.28)";
    targetCtx.shadowBlur = 14;
    targetCtx.shadowOffsetY = 8;
    // Create white silhouette by stamping offscreen onto a tint pass
    // Fast & crisp: use shadowColor white with 0 blur around 10 angles
    targetCtx.shadowColor = "#ffffff";
    targetCtx.shadowBlur = 0;
    targetCtx.shadowOffsetX = 0;
    targetCtx.shadowOffsetY = 0;
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      targetCtx.drawImage(
        charCanvas,
        -ox + Math.cos(ang) * borderR,
        -oy + Math.sin(ang) * borderR
      );
    }
    targetCtx.restore();

    // Actually fill the border white cleanly using globalCompositeOperation on a temp pass
    // Wait: drawing charCanvas offset draws the colored pixels offset; to get a PURE WHITE sticker border,
    // let's make a pure white mask right inside charCanvas!
    targetCtx.restore();
  }

  // Dedicated white-mask canvas for true crisp white sticker cutout borders
  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = charCanvas.width;
  maskCanvas.height = charCanvas.height;
  const mctx = maskCanvas.getContext("2d");

  function drawWithStickerOutline(targetCtx, x, y, scale, rot, drawFn) {
    const ox = charCanvas.width * 0.5;
    const oy = charCanvas.height * 0.62;

    // 1. Render character artwork onto charCanvas
    cctx.clearRect(0, 0, charCanvas.width, charCanvas.height);
    cctx.save();
    cctx.translate(ox, oy);
    drawFn(cctx);
    cctx.restore();

    // 2. Build pure white silhouette on maskCanvas
    mctx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
    mctx.globalCompositeOperation = "source-over";
    mctx.drawImage(charCanvas, 0, 0);
    mctx.globalCompositeOperation = "source-in";
    mctx.fillStyle = "#ffffff";
    mctx.fillRect(0, 0, maskCanvas.width, maskCanvas.height);
    mctx.globalCompositeOperation = "source-over";

    // 3. Stamp white border + drop shadow + artwork onto targetCtx
    targetCtx.save();
    targetCtx.translate(x, y);
    if (rot) targetCtx.rotate(rot);
    targetCtx.scale(scale, scale);

    // Subtle ground/contact shadow
    targetCtx.save();
    targetCtx.shadowColor = "rgba(0, 0, 0, 0.30)";
    targetCtx.shadowBlur = 16;
    targetCtx.shadowOffsetX = 4;
    targetCtx.shadowOffsetY = 10;
    targetCtx.drawImage(maskCanvas, -ox, -oy);
    targetCtx.restore();

    // Pure white sticker outline ring
    const r = 9;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      targetCtx.drawImage(maskCanvas, -ox + Math.cos(a) * r, -oy + Math.sin(a) * r);
    }

    // Crisp original character on top
    targetCtx.drawImage(charCanvas, -ox, -oy);
    targetCtx.restore();
  }

  /**
   * Draw an articulated stickman character.
   * Local coordinates: (0, 0) is the hip/pelvis anchor!
   * Head is around y = -165, feet at y = +145 (standing).
   */
  function drawStickman(targetCtx, opts) {
    const {
      x = 540,
      y = 1100,
      scale = 1.0,
      rot = 0,
      facing = 1,          // 1 = right, -1 = left
      role = "hero",       // "hero" | "woman" | "poor"
      pose = "stand",      // "stand" | "walk" | "kneel" | "sit" | "dive" | "slump" | "collapse"
      walkPhase = 0,
      lean = 0,            // torso forward/back lean in radians
      headTilt = 0,
      expr = "neutral",    // "neutral" | "happy" | "drink" | "shock" | "spit" | "nervous" | "relieved" | "ecstatic" | "exhausted" | "smirk" | "beg" | "cold"
      t = 0,
      lHand = null,        // {x, y} in local coords (before facing flip)
      rHand = null,
      tremble = 0,
      sweat = 0,
      propFn = null,       // optional prop drawn in character space
    } = opts;

    const jitterX = tremble ? Math.sin(t * 58) * 5 * tremble : 0;
    const jitterY = tremble ? Math.cos(t * 51) * 4 * tremble : 0;

    drawWithStickerOutline(targetCtx, x + jitterX, y + jitterY, scale, rot, (c) => {
      c.scale(facing, 1);
      c.lineCap = "round";
      c.lineJoin = "round";

      // Torso geometry
      const breathe = Math.sin(t * 2.6) * 2.5;
      const hipX = 0;
      const hipY = 0;
      const torsoLen = 104;
      const shX = hipX + Math.sin(lean) * torsoLen;
      const shY = hipY - Math.cos(lean) * torsoLen + breathe;
      const headR = 54;
      const headX = shX + Math.sin(lean * 0.7 + headTilt) * (headR + 8);
      const headY = shY - Math.cos(lean * 0.7 + headTilt) * (headR + 8);

      // Leg targets by pose (note: in canvas +Y down, kneeDir = -1 bends knees FORWARD toward +X!)
      let lFoot, rFoot;
      const thigh = 76;
      const shin = 76;
      let kneeDir = -1; // knees bend forward (+x)

      if (pose === "walk") {
        const s1 = Math.sin(walkPhase);
        const s2 = Math.sin(walkPhase + Math.PI);
        const lLift = Math.max(0, -Math.cos(walkPhase)) * 24;
        const rLift = Math.max(0, -Math.cos(walkPhase + Math.PI)) * 24;
        lFoot = { x: s1 * 54, y: 144 - lLift };
        rFoot = { x: s2 * 54, y: 144 - rLift };
      } else if (pose === "kneel") {
        // Kneeling on ground: knees forward touching ground, shins tucked back
        lFoot = { x: -58, y: 82 };
        rFoot = { x: -42, y: 86 };
        kneeDir = -1;
      } else if (pose === "sit" || pose === "slump") {
        // Seated against wall like Reference #4: back leg bent up, front leg stretched out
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
        // Stand (nearly straight natural legs)
        lFoot = { x: -20, y: 148 };
        rFoot = { x: 22, y: 148 };
      }

      const lLeg = solveIK(hipX - 10, hipY + 4, lFoot.x, lFoot.y, thigh, shin, kneeDir);
      const rLeg = solveIK(hipX + 10, hipY + 4, rFoot.x, rFoot.y, thigh, shin, kneeDir);

      // Arm targets by pose (if not overridden)
      const uArm = 62;
      const fArm = 62;
      let lhTarget = lHand;
      let rhTarget = rHand;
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

      // Helper to draw a leg (blue jeans for hero, dark stick legs for woman/poor)
      const drawLeg = (leg, footX, footY, isBack) => {
        if (role === "hero") {
          // Styled blue jeans with crisp black outline (matches Reference #1 & #3)
          c.strokeStyle = "#16161a";
          c.lineWidth = 28;
          c.beginPath();
          c.moveTo(hipX + (isBack ? -8 : 8), hipY + 4);
          c.lineTo(leg.jx, leg.jy);
          c.lineTo(leg.ex, leg.ey);
          c.stroke();

          c.strokeStyle = isBack ? "#3c6191" : "#4e7ab5";
          c.lineWidth = 18;
          c.beginPath();
          c.moveTo(hipX + (isBack ? -8 : 8), hipY + 4);
          c.lineTo(leg.jx, leg.jy);
          c.lineTo(leg.ex, leg.ey);
          c.stroke();
        } else {
          // Crisp black stick legs (matches Reference #4 woman)
          c.strokeStyle = "#141418";
          c.lineWidth = 12;
          c.beginPath();
          c.moveTo(hipX + (isBack ? -6 : 6), hipY + 4);
          c.lineTo(leg.jx, leg.jy);
          c.lineTo(leg.ex, leg.ey);
          c.stroke();
        }

        // Shoe / foot
        c.fillStyle = role === "hero" ? "#1d1e24" : "#f7f5f0";
        c.strokeStyle = "#141418";
        c.lineWidth = 5;
        c.beginPath();
        c.ellipse(footX + 10, footY + 4, 18, 8, 0, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      };

      // Helper to draw an arm
      const drawArm = (arm, sx, sy, sleeveColor, drawHand) => {
        // Stick arm
        c.strokeStyle = "#141418";
        c.lineWidth = 12;
        c.beginPath();
        c.moveTo(sx, sy);
        c.lineTo(arm.jx, arm.jy);
        c.lineTo(arm.ex, arm.ey);
        c.stroke();

        // Colored jacket sleeve for woman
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
          c.beginPath();
          c.moveTo(sx, sy);
          c.lineTo(arm.jx, arm.jy);
          c.lineTo(lerp(arm.jx, arm.ex, 0.8), lerp(arm.jy, arm.ey, 0.8));
          c.stroke();
        }

        // Simple hand capsule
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

      // --- 1. Back arm & back leg ---
      drawArm(lArm, shX - 12, shY + 12, null, Boolean(lHand));
      drawLeg(lLeg, lFoot.x, lFoot.y, true);

      // --- 2. Torso / Outfit ---
      c.save();
      c.translate(hipX, hipY);
      c.rotate(lean);
      if (role === "hero") {
        // Grey t-shirt (exact match to References #1-#4)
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

        // Short sleeve cap on front shoulder
        c.beginPath();
        c.moveTo(18, -torsoLen + 4);
        c.lineTo(44, -torsoLen + 26);
        c.lineTo(28, -torsoLen + 42);
        c.lineTo(14, -torsoLen + 28);
        c.closePath();
        c.fill();
        c.stroke();

        // Subtle shirt fold line
        c.strokeStyle = "rgba(20, 20, 24, 0.35)";
        c.lineWidth = 3.5;
        c.beginPath();
        c.moveTo(-12, -32);
        c.quadraticCurveTo(4, -22, 16, -34);
        c.stroke();
      } else if (role === "woman") {
        // White inner tee + vibrant pink open jacket (matches Reference #4)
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

        // Pink jacket left & right lapels
        c.fillStyle = "#e8528e";
        c.beginPath();
        c.moveTo(-26, -torsoLen + 4);
        c.lineTo(-6, -torsoLen + 4);
        c.lineTo(-10, 12);
        c.lineTo(-30, 10);
        c.closePath();
        c.fill();
        c.stroke();

        c.beginPath();
        c.moveTo(6, -torsoLen + 4);
        c.lineTo(26, -torsoLen + 4);
        c.lineTo(30, 10);
        c.lineTo(10, 12);
        c.closePath();
        c.fill();
        c.stroke();
      } else {
        // Poor man: worn brownish-tan tunic
        c.fillStyle = "#9c8267";
        c.strokeStyle = "#141418";
        c.lineWidth = 6;
        c.beginPath();
        c.moveTo(-25, -torsoLen + 4);
        c.lineTo(25, -torsoLen + 4);
        c.lineTo(32, 14);
        c.lineTo(-32, 14);
        c.closePath();
        c.fill();
        c.stroke();
      }
      c.restore();

      // --- 3. Front leg ---
      drawLeg(rLeg, rFoot.x, rFoot.y, false);

      // --- 4. Optional prop held in hands (drawn before front arm grip) ---
      if (propFn) propFn(c, { lArm, rArm, headX, headY, shX, shY });

      // --- 5. Front arm ---
      drawArm(rArm, shX + 12, shY + 12, null, Boolean(rHand));

      // --- 6. Head & Expressive Face ---
      c.save();
      c.translate(headX, headY);
      c.rotate(headTilt);

      // Round cream-white head with crisp black ink outline
      c.fillStyle = "#f8f6f1";
      c.strokeStyle = "#141418";
      c.lineWidth = 6.5;
      c.beginPath();
      c.arc(0, 0, headR, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Subtle shading crescent on back of head
      c.fillStyle = "rgba(0, 0, 0, 0.06)";
      c.beginPath();
      c.arc(-8, 4, headR - 4, Math.PI * 0.65, Math.PI * 1.45);
      c.fill();

      // Periodic natural blink
      const blinkCycle = (t * 0.35 + hash(x + role.length)) % 1;
      const isBlinking = blinkCycle > 0.96 && expr !== "shock" && expr !== "spit";

      if (role === "woman") {
        // Sleek dark sunglasses (matches Reference #4!)
        c.fillStyle = "#18181f";
        c.strokeStyle = "#141418";
        c.lineWidth = 4;
        // Left lens
        roundRect(c, -26, -16, 30, 22, 9);
        c.fill();
        // Right lens
        roundRect(c, 10, -16, 30, 22, 9);
        c.fill();
        // Bridge
        c.beginPath();
        c.moveTo(4, -8);
        c.lineTo(10, -8);
        c.stroke();
        // Glossy lens reflections
        c.strokeStyle = "rgba(255,255,255,0.45)";
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(-20, -11);
        c.lineTo(-10, -2);
        c.moveTo(16, -11);
        c.lineTo(26, -2);
        c.stroke();

        // Confident slight smile / aloof mouth
        c.strokeStyle = "#141418";
        c.lineWidth = 4.5;
        c.beginPath();
        c.moveTo(-4, 22);
        c.quadraticCurveTo(10, 27, 22, 20);
        c.stroke();
      } else {
        // Expressive eyes, brows, mouth
        const ex1 = -4;
        const ex2 = 24;
        const ey = -8;

        if (expr === "shock" || expr === "spit" || expr === "nervous") {
          // Big wide eyes with small pupils
          c.fillStyle = "#ffffff";
          c.strokeStyle = "#141418";
          c.lineWidth = 4;
          c.beginPath();
          c.arc(ex1, ey, 11, 0, Math.PI * 2);
          c.arc(ex2, ey, 11, 0, Math.PI * 2);
          c.fill();
          c.stroke();

          c.fillStyle = "#141418";
          const pxOff = expr === "nervous" ? 3 : 1;
          c.beginPath();
          c.arc(ex1 + pxOff, ey + 1, 3.8, 0, Math.PI * 2);
          c.arc(ex2 + pxOff, ey + 1, 3.8, 0, Math.PI * 2);
          c.fill();

          // Worried raised inner brows
          c.strokeStyle = "#141418";
          c.lineWidth = 4.5;
          c.beginPath();
          c.moveTo(ex1 - 12, ey - 16);
          c.quadraticCurveTo(ex1, ey - 24, ex1 + 9, ey - 22);
          c.moveTo(ex2 - 9, ey - 22);
          c.quadraticCurveTo(ex2, ey - 24, ex2 + 12, ey - 16);
          c.stroke();
        } else if (expr === "exhausted" || expr === "smirk") {
          // Half-lidded tired eyes (matches Reference #4!)
          c.fillStyle = "#ffffff";
          c.strokeStyle = "#141418";
          c.lineWidth = 4;
          c.beginPath();
          c.arc(ex1, ey + 2, 10, 0, Math.PI);
          c.closePath();
          c.fill();
          c.stroke();
          c.beginPath();
          c.arc(ex2, ey + 2, 10, 0, Math.PI);
          c.closePath();
          c.fill();
          c.stroke();

          c.fillStyle = "#141418";
          c.beginPath();
          c.arc(ex1 + 3, ey + 6, 3.5, 0, Math.PI * 2);
          c.arc(ex2 + 3, ey + 6, 3.5, 0, Math.PI * 2);
          c.fill();

          // Relaxed brows
          c.strokeStyle = "#141418";
          c.lineWidth = 4;
          c.beginPath();
          c.moveTo(ex1 - 10, ey - 12);
          c.lineTo(ex1 + 8, ey - 15);
          c.moveTo(ex2 - 8, ey - 15);
          c.lineTo(ex2 + 10, ey - 12);
          c.stroke();
        } else if (isBlinking) {
          c.strokeStyle = "#141418";
          c.lineWidth = 4.5;
          c.beginPath();
          c.moveTo(ex1 - 7, ey);
          c.lineTo(ex1 + 7, ey);
          c.moveTo(ex2 - 7, ey);
          c.lineTo(ex2 + 7, ey);
          c.stroke();
        } else {
          // Classic expressive vertical oval stickman eyes
          c.fillStyle = "#141418";
          c.beginPath();
          c.ellipse(ex1, ey, 4.8, 8.2, 0, 0, Math.PI * 2);
          c.ellipse(ex2, ey, 4.8, 8.2, 0, 0, Math.PI * 2);
          c.fill();

          if (expr === "beg" || expr === "despair") {
            c.strokeStyle = "#141418";
            c.lineWidth = 4;
            c.beginPath();
            c.moveTo(ex1 - 10, ey - 14);
            c.lineTo(ex1 + 8, ey - 19);
            c.moveTo(ex2 - 8, ey - 19);
            c.lineTo(ex2 + 10, ey - 14);
            c.stroke();
          } else if (expr === "cold") {
            c.strokeStyle = "#141418";
            c.lineWidth = 4.5;
            c.beginPath();
            c.moveTo(ex1 - 10, ey - 15);
            c.lineTo(ex1 + 8, ey - 11);
            c.moveTo(ex2 - 8, ey - 11);
            c.lineTo(ex2 + 10, ey - 15);
            c.stroke();
          }
        }

        // Mouth by expression
        c.strokeStyle = "#141418";
        c.lineWidth = 4.8;
        if (expr === "spit") {
          // Wide open gagging mouth with tongue
          c.fillStyle = "#2b1216";
          c.beginPath();
          c.ellipse(12, 22, 18, 15, 0, 0, Math.PI * 2);
          c.fill();
          c.stroke();
          c.fillStyle = "#d95b66";
          c.beginPath();
          c.ellipse(14, 30, 11, 6, 0, 0, Math.PI * 2);
          c.fill();
        } else if (expr === "shock") {
          c.fillStyle = "#2b1216";
          c.beginPath();
          c.ellipse(12, 22, 13, 14, 0, 0, Math.PI * 2);
          c.fill();
          c.stroke();
        } else if (expr === "nervous") {
          // Wavy trembling mouth (matches Reference #2!)
          c.beginPath();
          c.moveTo(-8, 22);
          c.quadraticCurveTo(0, 15, 8, 22);
          c.quadraticCurveTo(16, 28, 24, 21);
          c.quadraticCurveTo(30, 17, 34, 22);
          c.stroke();
        } else if (expr === "ecstatic" || expr === "happy" || expr === "relieved") {
          c.fillStyle = "#2b1216";
          c.beginPath();
          c.arc(10, 16, 17, 0.08 * Math.PI, 0.92 * Math.PI);
          c.closePath();
          c.fill();
          c.stroke();
          c.fillStyle = "#e06c75";
          c.beginPath();
          c.arc(10, 26, 9, Math.PI, 0);
          c.fill();
        } else if (expr === "smirk") {
          // Slow knowing smirk (matches Reference #4!)
          c.beginPath();
          c.moveTo(-8, 21);
          c.quadraticCurveTo(10, 32, 28, 17);
          c.stroke();
        } else if (expr === "drink") {
          c.fillStyle = "#2b1216";
          c.beginPath();
          c.arc(14, 20, 9, 0, Math.PI * 2);
          c.fill();
        } else if (expr === "despair" || expr === "beg" || expr === "exhausted") {
          c.beginPath();
          c.moveTo(-4, 26);
          c.quadraticCurveTo(10, 16, 24, 26);
          c.stroke();
        } else {
          c.beginPath();
          c.moveTo(-2, 22);
          c.quadraticCurveTo(10, 24, 22, 20);
          c.stroke();
        }

        // Animated sweat drops on brow/cheek (cleanly inside head outline, never looking like ears!)
        if (sweat > 0) {
          c.fillStyle = "#8ce0ff";
          c.strokeStyle = "#141418";
          c.lineWidth = 2.6;
          const drops = [
            { bx: -34, by: -22, s: 0.78 },
            { bx: -26, by: 4, s: 0.65 },
            { bx: 40, by: -20, s: 0.72 },
          ];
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
            c.fill();
            c.stroke();
            c.restore();
          }
        }
      }

      c.restore(); // end head
    });
  }

  // Animated cute white dog on leash (matches Reference #4!)
  function drawDog(targetCtx, x, y, scale, walkPhase, t) {
    drawWithStickerOutline(targetCtx, x, y, scale, 0, (c) => {
      c.lineCap = "round";
      c.lineJoin = "round";
      const s1 = Math.sin(walkPhase) * 14;
      const s2 = Math.sin(walkPhase + Math.PI) * 14;
      const bob = Math.abs(Math.sin(walkPhase)) * 5;

      c.translate(0, -bob);

      // Legs
      c.strokeStyle = "#141418";
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(-22, 16);
      c.lineTo(-24 + s1, 44);
      c.moveTo(-12, 16);
      c.lineTo(-10 + s2, 44);
      c.moveTo(18, 16);
      c.lineTo(16 + s2, 44);
      c.moveTo(28, 16);
      c.lineTo(30 + s1, 44);
      c.stroke();

      // Wagging tail
      const wag = Math.sin(t * 14) * 10;
      c.beginPath();
      c.moveTo(-34, 2);
      c.quadraticCurveTo(-48, -14 + wag, -42, -24 + wag);
      c.stroke();

      // Body
      c.fillStyle = "#f8f6f1";
      c.strokeStyle = "#141418";
      c.lineWidth = 5.5;
      roundRect(c, -36, -10, 70, 32, 15);
      c.fill();
      c.stroke();

      // Head
      c.beginPath();
      c.arc(36, -14, 20, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Snout
      roundRect(c, 46, -16, 18, 13, 6);
      c.fill();
      c.stroke();
      // Nose
      c.fillStyle = "#141418";
      c.beginPath();
      c.arc(62, -13, 3.8, 0, Math.PI * 2);
      c.fill();

      // Floppy ear
      c.fillStyle = "#f8f6f1";
      c.beginPath();
      c.ellipse(26, -24, 8, 13, -0.35, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Eye
      c.fillStyle = "#141418";
      c.beginPath();
      c.arc(41, -18, 3.2, 0, Math.PI * 2);
      c.fill();

      // Collar
      c.strokeStyle = "#e8528e";
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(22, -2);
      c.lineTo(34, 6);
      c.stroke();
    });
  }

  // ===========================================================================
  // ENVIRONMENT BACKGROUNDS (Rich layered 2D painted illustration style)
  // ===========================================================================

  function drawSkyGradient(top, mid, bot) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, top);
    g.addColorStop(0.55, mid);
    g.addColorStop(1, bot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  // 1. SCORCHING DESERT DUNES
  function drawDesertBg(t, windStrength = 1) {
    drawSkyGradient("#f4a261", "#f6bd60", "#fae1b0");

    // Blazing desert sun
    const sunGrad = ctx.createRadialGradient(840, 290, 20, 840, 290, 320);
    sunGrad.addColorStop(0, "rgba(255, 252, 232, 0.98)");
    sunGrad.addColorStop(0.28, "rgba(255, 232, 165, 0.65)");
    sunGrad.addColorStop(1, "rgba(255, 210, 130, 0)");
    ctx.fillStyle = sunGrad;
    ctx.fillRect(480, 0, 600, 660);

    // Distant mountain mesas
    ctx.fillStyle = "#d99252";
    ctx.beginPath();
    ctx.moveTo(0, 880);
    ctx.lineTo(140, 760);
    ctx.lineTo(310, 760);
    ctx.lineTo(420, 850);
    ctx.lineTo(680, 820);
    ctx.lineTo(820, 720);
    ctx.lineTo(1000, 730);
    ctx.lineTo(W, 840);
    ctx.lineTo(W, 1100);
    ctx.lineTo(0, 1100);
    ctx.closePath();
    ctx.fill();

    // Layered rolling dunes
    const dunes = [
      { y: 920, amp: 80, phase: 0.4, c1: "#e8a85c", c2: "#cc833b" },
      { y: 1120, amp: 95, phase: 2.1, c1: "#f0b96e", c2: "#d68d43" },
      { y: 1360, amp: 70, phase: 4.0, c1: "#f4c47d", c2: "#d9964a" },
    ];
    dunes.forEach((d) => {
      const dg = ctx.createLinearGradient(0, d.y - 100, 0, H);
      dg.addColorStop(0, d.c1);
      dg.addColorStop(1, d.c2);
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.moveTo(0, H);
      ctx.lineTo(0, d.y);
      for (let x = 0; x <= W; x += 60) {
        const yy = d.y + Math.sin(x * 0.0045 + d.phase) * d.amp;
        ctx.lineTo(x, yy);
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();
    });

    // Cracked dry foreground earth texture lines
    ctx.strokeStyle = "rgba(130, 72, 24, 0.25)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 14; i++) {
      const cx = hash(11 + i * 3.1) * W;
      const cy = lerp(1460, 1860, hash(11 + i * 5.7));
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + lerp(-60, 60, hash(i * 7.3)), cy + lerp(15, 55, hash(i * 9.1)));
      ctx.stroke();
    }

    // Blowing sand streaks
    if (windStrength > 0.05) {
      drawSandWind(t, windStrength);
    }
  }

  function drawSandWind(t, power = 1) {
    ctx.save();
    for (let i = 0; i < 58; i++) {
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

  // 2. RIVER CANYON MEETING DESERT (Inspired by Reference #1)
  function drawRiverCanyonBg(t, desertTakeover = 0) {
    drawSkyGradient("#82b8d9", "#f0c98d", "#f4b970");

    // Distant canyon cliffs (left & right)
    ctx.fillStyle = "#b57444";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(390, 0);
    ctx.lineTo(310, 620);
    ctx.lineTo(140, 1080);
    ctx.lineTo(0, 1280);
    ctx.closePath();
    ctx.fill();

    // Right side golden dunes & orange canyon rock
    const rightGrad = ctx.createLinearGradient(400, 200, W, H);
    rightGrad.addColorStop(0, "#f2c177");
    rightGrad.addColorStop(1, "#d98f45");
    ctx.fillStyle = rightGrad;
    ctx.beginPath();
    ctx.moveTo(460, 240);
    ctx.lineTo(W, 180);
    ctx.lineTo(W, H);
    ctx.lineTo(320, H);
    ctx.quadraticCurveTo(520, 1180, 420, 720);
    ctx.closePath();
    ctx.fill();

    // Rocky outcrop on right
    ctx.fillStyle = "#a85d32";
    ctx.beginPath();
    ctx.moveTo(760, 480);
    ctx.lineTo(W, 430);
    ctx.lineTo(W, 860);
    ctx.lineTo(790, 820);
    ctx.closePath();
    ctx.fill();

    // Flowing sparkling blue river winding down left/center!
    const rivGrad = ctx.createLinearGradient(0, 350, 0, H);
    rivGrad.addColorStop(0, "#3d85b8");
    rivGrad.addColorStop(0.5, "#2b6fa3");
    rivGrad.addColorStop(1, "#1e5380");
    ctx.fillStyle = rivGrad;
    ctx.beginPath();
    ctx.moveTo(320, 240);
    ctx.lineTo(470, 240);
    ctx.quadraticCurveTo(560, 760, 480, 1180);
    ctx.quadraticCurveTo(420, 1540, 560, H);
    ctx.lineTo(0, H);
    ctx.lineTo(0, 960);
    ctx.quadraticCurveTo(180, 680, 320, 240);
    ctx.closePath();
    ctx.fill();

    // Animated white-water foam & ripples flowing downstream
    ctx.save();
    for (let i = 0; i < 36; i++) {
      const life = (t * 0.42 + hash(70 + i * 2.3)) % 1;
      const ry = lerp(340, H, life);
      const centerX = lerp(370, 240, life) + Math.sin(life * 5) * 60;
      const rx = centerX + (hash(70 + i * 4.7) - 0.5) * lerp(90, 280, life);
      const len = lerp(24, 75, life);
      const alpha = Math.sin(life * Math.PI) * 0.55;
      ctx.strokeStyle = `rgba(225, 248, 255, ${alpha.toFixed(3)})`;
      ctx.lineWidth = lerp(2.5, 6, life);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(rx - len * 0.5, ry);
      ctx.quadraticCurveTo(rx, ry - 8, rx + len * 0.5, ry);
      ctx.stroke();
    }
    ctx.restore();

    // Riverbank boulders on left
    const rocks = [
      { x: 95, y: 1120, rx: 85, ry: 55 },
      { x: 145, y: 1420, rx: 95, ry: 60 },
      { x: 80, y: 820, rx: 65, ry: 42 },
    ];
    rocks.forEach((rk) => {
      ctx.fillStyle = "#6c7075";
      ctx.strokeStyle = "#3a3d42";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(rk.x, rk.y, rk.rx, rk.ry, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Optional desert takeover overlay when river vanishes into dunes
    if (desertTakeover > 0.01) {
      ctx.save();
      ctx.globalAlpha = desertTakeover;
      drawDesertBg(t, 1.3);
      ctx.restore();
    }
  }

  // 3. DESERT HIGHWAY (Shot 5: walking exhausted & getting a car ride home)
  function drawHighwayBg(t) {
    drawSkyGradient("#e88c58", "#f4b96b", "#fae0a8");

    // Warm sun
    const sg = ctx.createRadialGradient(220, 320, 20, 220, 320, 240);
    sg.addColorStop(0, "rgba(255, 250, 225, 0.95)");
    sg.addColorStop(1, "rgba(255, 210, 140, 0)");
    ctx.fillStyle = sg;
    ctx.fillRect(0, 80, 500, 500);

    // Distant hills
    ctx.fillStyle = "#c97f45";
    ctx.beginPath();
    ctx.moveTo(0, 1080);
    ctx.quadraticCurveTo(280, 920, 580, 1020);
    ctx.quadraticCurveTo(860, 900, W, 1040);
    ctx.lineTo(W, 1300);
    ctx.lineTo(0, 1300);
    ctx.closePath();
    ctx.fill();

    // Sandy ground
    ctx.fillStyle = "#e8ad63";
    ctx.fillRect(0, 1080, W, H - 1080);

    // Asphalt road band
    ctx.fillStyle = "#3c3e47";
    ctx.fillRect(0, 1260, W, 300);
    ctx.fillStyle = "#2b2d34";
    ctx.fillRect(0, 1550, W, 24);

    // Dashed yellow center line
    ctx.fillStyle = "#f4c44e";
    for (let x = -40; x < W + 120; x += 150) {
      ctx.fillRect(x, 1400, 85, 14);
    }

    // Simple desert cacti silhouettes
    const drawCactus = (cx, cy, s) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(s, s);
      ctx.strokeStyle = "#5c7a49";
      ctx.lineWidth = 22;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -110);
      ctx.moveTo(0, -45);
      ctx.lineTo(-36, -45);
      ctx.lineTo(-36, -85);
      ctx.moveTo(0, -65);
      ctx.lineTo(36, -65);
      ctx.lineTo(36, -98);
      ctx.stroke();
      ctx.restore();
    };
    drawCactus(160, 1230, 0.9);
    drawCactus(890, 1210, 0.72);
  }

  function drawCar(x, y, wheelRot) {
    ctx.save();
    ctx.translate(x, y);

    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath();
    ctx.ellipse(0, 62, 195, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Car body (warm teal sedan)
    ctx.fillStyle = "#2d8a8a";
    ctx.strokeStyle = "#141418";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-180, 40);
    ctx.lineTo(-175, -18);
    ctx.lineTo(-105, -24);
    ctx.lineTo(-55, -88);
    ctx.lineTo(68, -88);
    ctx.lineTo(120, -22);
    ctx.lineTo(180, -12);
    ctx.lineTo(186, 40);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Windows
    ctx.fillStyle = "#cbe8f6";
    ctx.beginPath();
    ctx.moveTo(-88, -24);
    ctx.lineTo(-48, -74);
    ctx.lineTo(2, -74);
    ctx.lineTo(2, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(16, -24);
    ctx.lineTo(16, -74);
    ctx.lineTo(60, -74);
    ctx.lineTo(100, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Headlight & taillight
    ctx.fillStyle = "#ffe58f";
    ctx.fillRect(164, -4, 18, 16);
    ctx.fillStyle = "#e63946";
    ctx.fillRect(-178, -6, 14, 18);

    // Wheels
    [-108, 108].forEach((wx) => {
      ctx.save();
      ctx.translate(wx, 42);
      ctx.rotate(wheelRot);
      ctx.fillStyle = "#1c1d22";
      ctx.strokeStyle = "#141418";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#cfd4dc";
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#6c727d";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(12, 0);
      ctx.moveTo(0, -12);
      ctx.lineTo(0, 12);
      ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
  }

  // 4. WARM SUNLIT KITCHEN (Inspired by Reference #2!)
  function drawKitchenBg(t) {
    // Warm cream wall
    drawSkyGradient("#f2dec1", "#e5c399", "#cfa270");

    // Colorful mosaic backsplash tiles
    const tileColors = ["#4d7c8a", "#c97d4b", "#e8c488", "#5f8c7a", "#b85c44", "#d9a05b"];
    const tileSize = 90;
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 12; col++) {
        ctx.fillStyle = tileColors[(row * 5 + col * 3) % tileColors.length];
        ctx.globalAlpha = 0.72;
        ctx.fillRect(col * tileSize, 320 + row * tileSize, tileSize - 4, tileSize - 4);
      }
    }
    ctx.globalAlpha = 1;

    // Upper teal rustic wooden cabinets
    ctx.fillStyle = "#54827d";
    ctx.strokeStyle = "#2b4240";
    ctx.lineWidth = 5;
    ctx.fillRect(0, 0, 620, 310);
    ctx.strokeRect(20, 20, 270, 270);
    ctx.strokeRect(310, 20, 270, 270);

    // Sunlit wooden window on top-right
    ctx.fillStyle = "#fff6db";
    ctx.fillRect(670, 20, 390, 560);
    ctx.strokeStyle = "#8c5c32";
    ctx.lineWidth = 18;
    ctx.strokeRect(670, 20, 390, 560);
    ctx.beginPath();
    ctx.moveTo(865, 20);
    ctx.lineTo(865, 580);
    ctx.moveTo(670, 300);
    ctx.lineTo(1060, 300);
    ctx.stroke();

    // Kitchen counter & stainless steel sink in mid-background
    ctx.fillStyle = "#b87b48";
    ctx.fillRect(0, 770, W, 120);
    ctx.fillStyle = "#8a562d";
    ctx.fillRect(0, 880, W, 240);

    // Metal faucet on right
    ctx.strokeStyle = "#b0bac4";
    ctx.lineWidth = 18;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(930, 780);
    ctx.lineTo(930, 640);
    ctx.arc(885, 640, 45, 0, Math.PI, true);
    ctx.lineTo(840, 665);
    ctx.stroke();

    // Foreground rustic wooden table (matches Reference #2!)
    const tblGrad = ctx.createLinearGradient(0, 1240, 0, H);
    tblGrad.addColorStop(0, "#c8864c");
    tblGrad.addColorStop(0.3, "#a86834");
    tblGrad.addColorStop(1, "#6e3f1b");
    ctx.fillStyle = tblGrad;
    ctx.fillRect(0, 1260, W, H - 1260);
    ctx.strokeStyle = "#4d2b12";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 1260);
    ctx.lineTo(W, 1260);
    ctx.stroke();

    // Warm diagonal sunbeam from window
    const beam = ctx.createLinearGradient(W, 0, 160, 1500);
    beam.addColorStop(0, "rgba(255, 238, 185, 0.30)");
    beam.addColorStop(1, "rgba(255, 238, 185, 0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(670, 20);
    ctx.lineTo(W, 20);
    ctx.lineTo(W, 700);
    ctx.lineTo(220, 1550);
    ctx.lineTo(0, 1100);
    ctx.closePath();
    ctx.fill();
  }

  // Draw detailed glass of ice water (scaled to hero or giant close-up!)
  function drawIceGlass(x, y, w, h, waterLevel = 0.85, rippleT = -1, t = 0) {
    ctx.save();
    ctx.translate(x, y);

    // Glass shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
    ctx.beginPath();
    ctx.ellipse(0, h * 0.5 + 14, w * 0.44, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Outer glass silhouette (slightly tapered)
    const topW = w * 0.5;
    const botW = w * 0.4;
    const topY = -h * 0.5;
    const botY = h * 0.5;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-topW, topY);
    ctx.lineTo(topW, topY);
    ctx.lineTo(botW, botY);
    ctx.lineTo(-botW, botY);
    ctx.closePath();
    ctx.clip();

    // Water fill
    if (waterLevel > 0.01) {
      const wy = lerp(botY, topY + 26, clamp(waterLevel, 0, 1));
      const wg = ctx.createLinearGradient(0, wy, 0, botY);
      wg.addColorStop(0, "rgba(156, 224, 250, 0.78)");
      wg.addColorStop(1, "rgba(74, 168, 214, 0.88)");
      ctx.fillStyle = wg;
      ctx.fillRect(-topW, wy, w, botY - wy);

      // Floating ice cubes!
      const cubes = [
        { ox: -w * 0.18, oy: wy + 34, s: w * 0.24, r: -0.22 },
        { ox: w * 0.16, oy: wy + 46, s: w * 0.25, r: 0.28 },
        { ox: -w * 0.04, oy: wy + 108, s: w * 0.22, r: 0.12 },
      ];
      cubes.forEach((cb, i) => {
        if (cb.oy + cb.s * 0.5 < botY + 20) {
          const bob = Math.sin(t * 2.4 + i * 1.9) * 5;
          ctx.save();
          ctx.translate(cb.ox, cb.oy + bob);
          ctx.rotate(cb.r);
          ctx.fillStyle = "rgba(235, 250, 255, 0.72)";
          ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
          ctx.lineWidth = 3;
          roundRect(ctx, -cb.s * 0.5, -cb.s * 0.5, cb.s, cb.s, 10);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      });

      // Water surface ellipse
      ctx.fillStyle = "rgba(210, 245, 255, 0.72)";
      ctx.beginPath();
      ctx.ellipse(0, wy, lerp(botW, topW, waterLevel), 16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Concentric water ripples when finger touches water
      if (rippleT >= 0) {
        for (let k = 0; k < 3; k++) {
          const p = (rippleT * 0.9 + k / 3) % 1;
          ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - p) * 0.8})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(0, wy, lerp(12, topW * 0.85, p), lerp(5, 14, p), 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }
    ctx.restore();

    // Glass wall highlights & crisp rim
    ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-topW, topY);
    ctx.lineTo(-botW, botY);
    ctx.lineTo(botW, botY);
    ctx.lineTo(topW, topY);
    ctx.stroke();

    ctx.strokeStyle = "#1d2a33";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, topY, topW, 18, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Vertical specular glint
    ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-topW + 22, topY + 34);
    ctx.lineTo(-botW + 20, botY - 34);
    ctx.stroke();

    ctx.restore();
  }

  // 5. BACKYARD SWIMMING POOL -> SAND VORTEX (Inspired by Reference #3!)
  function drawPoolBg(t, vortexAmt = 0) {
    // Terracotta patio tiles background
    ctx.fillStyle = "#c97b53";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(92, 46, 24, 0.35)";
    ctx.lineWidth = 4;
    for (let y = 0; y < H; y += 110) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    for (let x = 0; x < W; x += 110) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }

    // Lush green patio shrubs along top & bottom edges
    const shrubs = [
      { x: 110, y: 120, r: 120 }, { x: 340, y: 80, r: 100 },
      { x: 780, y: 95, r: 130 }, { x: 980, y: 160, r: 110 },
      { x: 100, y: 1840, r: 120 }, { x: 980, y: 1820, r: 130 },
    ];
    shrubs.forEach((sh) => {
      ctx.fillStyle = "#3f7a44";
      ctx.beginPath();
      ctx.arc(sh.x, sh.y, sh.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#5ba154";
      ctx.beginPath();
      ctx.arc(sh.x - 16, sh.y - 16, sh.r * 0.72, 0, Math.PI * 2);
      ctx.fill();
    });

    // Pool coping stone border
    ctx.fillStyle = "#e8dcc4";
    ctx.strokeStyle = "#8a7a60";
    ctx.lineWidth = 6;
    roundRect(ctx, 110, 440, 860, 1080, 32);
    ctx.fill();
    ctx.stroke();

    // Pool water interior
    ctx.save();
    roundRect(ctx, 145, 475, 790, 1010, 18);
    ctx.clip();

    const poolGrad = ctx.createLinearGradient(145, 475, 935, 1485);
    poolGrad.addColorStop(0, "#3db2d9");
    poolGrad.addColorStop(0.55, "#238db8");
    poolGrad.addColorStop(1, "#186b91");
    ctx.fillStyle = poolGrad;
    ctx.fillRect(145, 475, 790, 1010);

    // Animated sparkling water caustics
    for (let i = 0; i < 24; i++) {
      const cx = lerp(190, 890, hash(30 + i * 2.3)) + Math.sin(t * 2 + i) * 18;
      const cy = lerp(520, 1430, hash(30 + i * 4.1)) + Math.cos(t * 1.8 + i) * 14;
      const r = lerp(35, 85, hash(30 + i * 6.7));
      ctx.strokeStyle = `rgba(185, 242, 255, ${(0.22 * (1 - vortexAmt * 0.7)).toFixed(3)})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r, r * 0.45, 0.2, 0, Math.PI * 2);
      ctx.stroke();
    }

    // SWIRLING GOLDEN SAND VORTEX taking over the pool!
    if (vortexAmt > 0.01) {
      const vx = 540;
      const vy = 1040;
      const maxR = lerp(40, 660, easeOutCubic(vortexAmt));

      const vg = ctx.createRadialGradient(vx, vy, 22, vx, vy, maxR);
      vg.addColorStop(0, "#3d220d");
      vg.addColorStop(0.18, "#8c531e");
      vg.addColorStop(0.55, "#e6ad5c");
      vg.addColorStop(0.85, "#f5cc84");
      vg.addColorStop(1, "rgba(245, 204, 132, 0)");
      ctx.fillStyle = vg;
      ctx.beginPath();
      ctx.arc(vx, vy, maxR, 0, Math.PI * 2);
      ctx.fill();

      // Rotating spiral sand ribbons
      const spin = t * 5.2;
      for (let k = 0; k < 7; k++) {
        ctx.strokeStyle = k % 2 === 0
          ? `rgba(255, 232, 175, ${(0.65 * vortexAmt).toFixed(3)})`
          : `rgba(176, 108, 38, ${(0.65 * vortexAmt).toFixed(3)})`;
        ctx.lineWidth = 10 * vortexAmt;
        ctx.lineCap = "round";
        ctx.beginPath();
        for (let step = 0; step <= 26; step++) {
          const u = step / 26;
          const r = lerp(maxR * 0.92, 18, u);
          const a = spin + k * (Math.PI * 2 / 7) + u * 3.8;
          const px = vx + Math.cos(a) * r;
          const py = vy + Math.sin(a) * r * 0.86;
          if (step === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    }
    ctx.restore();

    // Metal pool ladder on top-right edge
    ctx.strokeStyle = "#cfd6de";
    ctx.lineWidth = 12;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(740, 420);
    ctx.lineTo(740, 560);
    ctx.moveTo(810, 420);
    ctx.lineTo(810, 560);
    ctx.moveTo(740, 495);
    ctx.lineTo(810, 495);
    ctx.moveTo(740, 540);
    ctx.lineTo(810, 540);
    ctx.stroke();
  }

  // 6. GOLDEN-HOUR BRICK CITY STREET WITH PALM TREES (Inspired by Reference #4!)
  function drawCityStreetBg(t, isFlashback = false) {
    // Golden sunset sky
    drawSkyGradient(
      isFlashback ? "#8f7a64" : "#f2b872",
      isFlashback ? "#b89f82" : "#f7d49e",
      isFlashback ? "#d6c3a5" : "#fce8c2"
    );

    // Distant warm city buildings on right
    ctx.fillStyle = isFlashback ? "#8c7b69" : "#d49b72";
    ctx.fillRect(620, 620, 180, 540);
    ctx.fillStyle = isFlashback ? "#7a6a59" : "#c4845e";
    ctx.fillRect(820, 520, 260, 640);

    // Warm brick building facade on the left (perspective wall)
    const wallGrad = ctx.createLinearGradient(0, 0, 460, 0);
    wallGrad.addColorStop(0, isFlashback ? "#6b5040" : "#b85633");
    wallGrad.addColorStop(1, isFlashback ? "#8a6d59" : "#d97848");
    ctx.fillStyle = wallGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(430, 180);
    ctx.lineTo(430, 1260);
    ctx.lineTo(0, 1520);
    ctx.closePath();
    ctx.fill();

    // Subtle brick courses on wall
    ctx.strokeStyle = "rgba(60, 24, 12, 0.22)";
    ctx.lineWidth = 3;
    for (let row = 0; row < 16; row++) {
      const yL = 80 + row * 85;
      const yR = 220 + row * 64;
      ctx.beginPath();
      ctx.moveTo(0, yL);
      ctx.lineTo(430, yR);
      ctx.stroke();
    }

    // Storefront window / door on left brick wall
    ctx.fillStyle = isFlashback ? "#423a32" : "#2f5754";
    ctx.strokeStyle = "#2b1d16";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(270, 540);
    ctx.lineTo(395, 595);
    ctx.lineTo(395, 1180);
    ctx.lineTo(270, 1255);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Concrete sidewalk (warm sunlit slabs)
    const swGrad = ctx.createLinearGradient(0, 1160, 0, H);
    swGrad.addColorStop(0, isFlashback ? "#bfa98e" : "#e3ba86");
    swGrad.addColorStop(1, isFlashback ? "#9c856b" : "#c7945c");
    ctx.fillStyle = swGrad;
    ctx.beginPath();
    ctx.moveTo(0, 1520);
    ctx.lineTo(430, 1240);
    ctx.lineTo(W, 1240);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    // Sidewalk perspective seam lines
    ctx.strokeStyle = "rgba(84, 52, 26, 0.35)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(430, 1240);
    ctx.lineTo(0, 1520);
    ctx.moveTo(640, 1240);
    ctx.lineTo(740, H);
    ctx.moveTo(0, 1660);
    ctx.lineTo(W, 1660);
    ctx.stroke();

    // Red fire hydrant on right curb
    ctx.fillStyle = isFlashback ? "#824c44" : "#c93b2b";
    ctx.strokeStyle = "#261412";
    ctx.lineWidth = 4;
    roundRect(ctx, 765, 1110, 44, 96, 14);
    ctx.fill();
    ctx.stroke();

    // Tall palm tree on right (matches Reference #4!)
    const sway = Math.sin(t * 1.4) * 10;
    ctx.strokeStyle = isFlashback ? "#6e563f" : "#8c5c32";
    ctx.lineWidth = 34;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(890, 1240);
    ctx.quadraticCurveTo(875, 760, 895 + sway * 0.4, 340);
    ctx.stroke();

    // Palm fronds
    const topX = 895 + sway * 0.4;
    const topY = 335;
    const frondAngles = [-2.7, -2.1, -1.4, -0.7, -0.1, 0.5, 2.5];
    frondAngles.forEach((ang, i) => {
      const a = ang + Math.sin(t * 1.6 + i) * 0.04;
      ctx.strokeStyle = isFlashback ? "#5b6949" : "#4b7d3b";
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo(
        topX + Math.cos(a) * 140,
        topY + Math.sin(a) * 110 - 30,
        topX + Math.cos(a) * 260,
        topY + Math.sin(a) * 210 + 55
      );
      ctx.stroke();
    });

    // Warm sun glow from upper right
    if (!isFlashback) {
      const sun = ctx.createRadialGradient(W * 0.9, 260, 30, W * 0.9, 260, 880);
      sun.addColorStop(0, "rgba(255, 232, 165, 0.34)");
      sun.addColorStop(1, "rgba(255, 210, 130, 0)");
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, W, H);
    }
  }

  // ===========================================================================
  // SAND SPRAY / CURSE VFX HELPERS
  // ===========================================================================
  function drawSandSpray(x, y, dir, t, intensity = 1) {
    ctx.save();
    // Bold stylized sand plume cone shooting out of mouth (matches Reference #1!)
    const plumeLen = 280 * intensity;
    const g = ctx.createLinearGradient(x, y, x + dir * plumeLen, y + 40);
    g.addColorStop(0, `rgba(218, 158, 72, ${(0.88 * intensity).toFixed(3)})`);
    g.addColorStop(0.6, `rgba(242, 198, 118, ${(0.68 * intensity).toFixed(3)})`);
    g.addColorStop(1, "rgba(242, 198, 118, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, y - 10);
    ctx.quadraticCurveTo(x + dir * plumeLen * 0.5, y - 75, x + dir * plumeLen, y - 95);
    ctx.lineTo(x + dir * plumeLen * 0.95, y + 90);
    ctx.quadraticCurveTo(x + dir * plumeLen * 0.5, y + 60, x, y + 14);
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < 75; i++) {
      const life = (t * (1.25 + hash(i * 4.3) * 0.95) + hash(i * 2.1)) % 1;
      const baseAng = dir > 0 ? 0.08 : Math.PI - 0.08;
      const ang = baseAng + (hash(i * 6.9) - 0.5) * 0.78;
      const spd = lerp(190, 540, hash(i * 3.7));
      const px = x + Math.cos(ang) * spd * life;
      const py = y + Math.sin(ang) * spd * life + 160 * life * life;
      const r = lerp(4, 12, hash(i * 8.1)) * (1 - life * 0.4);
      const a = Math.sin(life * Math.PI) * 0.92 * intensity;
      ctx.fillStyle = i % 3 === 0
        ? `rgba(250, 218, 148, ${a.toFixed(3)})`
        : `rgba(196, 134, 52, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(px, py, r * 1.5, r * 0.9, ang, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSandstormFlash(t, tCenter, halfDur) {
    const d = Math.abs(t - tCenter);
    if (d >= halfDur) return;
    const p = Math.pow(Math.cos((d / halfDur) * Math.PI * 0.5), 2);
    ctx.save();
    ctx.fillStyle = `rgba(232, 180, 96, ${(p * 0.94).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
    drawSandWind(t * 2.5, p * 1.8);
    ctx.restore();
  }

  // ===========================================================================
  // 14 ANIMATED SHOTS (Synced to exact voiceover timing!)
  // ===========================================================================
  function renderShots(t) {
    // -------------------------------------------------------------------------
    // SHOT 1 (0.00 - 2.06s): "Setiap kali saya mencoba minum air,"
    // Hero happily lifts a cup of cool water to his mouth
    // -------------------------------------------------------------------------
    if (t < 2.06) {
      const u = clamp(t / 2.06, 0, 1);
      // Clean warm room/daylight backdrop
      drawSkyGradient("#d4ebf7", "#e8f3fa", "#c8d6df");
      ctx.fillStyle = "#b59674";
      ctx.fillRect(0, 1340, W, H - 1340);

      const lift = easeInOutSine(smoothstep(0.15, 1.55, t));
      const cupX = lerp(95, 42, lift);
      const cupY = lerp(-35, -132, lift);

      ctx.save();
      const zoom = lerp(1.0, 1.09, u);
      ctx.translate(W * 0.5, H * 0.5);
      ctx.scale(zoom, zoom);
      ctx.translate(-W * 0.5, -H * 0.5);

      drawStickman(ctx, {
        x: 520,
        y: 1090,
        scale: 1.75,
        facing: 1,
        role: "hero",
        pose: "stand",
        lean: lerp(0.02, -0.08, lift),
        headTilt: lerp(0, -0.22, lift),
        expr: lift > 0.65 ? "drink" : "happy",
        t,
        rHand: { x: cupX, y: cupY },
        lHand: { x: -42, y: 12 },
        propFn: (c) => {
          c.save();
          c.translate(cupX + 8, cupY - 6);
          c.rotate(lerp(0, -0.65, lift));
          c.fillStyle = "rgba(130, 210, 250, 0.85)";
          c.strokeStyle = "#141418";
          c.lineWidth = 4.5;
          roundRect(c, -18, -28, 36, 48, 6);
          c.fill();
          c.stroke();
          c.restore();
        },
      });
      ctx.restore();
    }

    // -------------------------------------------------------------------------
    // SHOT 2 (2.06 - 6.90s): "tubuh saya langsung terlempar ke padang pasir,
    // dan air di mulut saya berubah menjadi pasir kering."
    // -------------------------------------------------------------------------
    else if (t < 6.90) {
      const sh = shakeAt(t, 2.06, 2.9, 26, 44);
      const landU = easeOutCubic(clamp((t - 2.06) / 0.55, 0, 1));
      const spitOn = smoothstep(4.2, 4.65, t);

      ctx.save();
      ctx.translate(sh.dx, sh.dy);
      drawDesertBg(t, 1.15);

      const heroY = lerp(820, 1210, landU);
      drawStickman(ctx, {
        x: 590,
        y: heroY,
        scale: 1.65,
        facing: -1,
        role: "hero",
        pose: "kneel",
        lean: lerp(0.15, 0.34, spitOn),
        headTilt: lerp(-0.1, 0.14, spitOn),
        expr: spitOn > 0.2 ? "spit" : "shock",
        t,
        sweat: 1,
        tremble: spitOn * 0.45,
        lHand: { x: 64, y: 58 },
        rHand: { x: 84, y: 48 },
      });

      // Huge spray of dry sand shooting out of his mouth!
      if (spitOn > 0.05) {
        drawSandSpray(485, 975, -1, t, spitOn);
      }
      ctx.restore();
    }

    // -------------------------------------------------------------------------
    // SHOT 3 (6.90 - 10.95s): "Saya sudah mencoba minum langsung dari sungai,
    // lalu menyendoknya dengan tangan."
    // -------------------------------------------------------------------------
    else if (t < 10.95) {
      drawRiverCanyonBg(t, 0);

      // Phase A (6.90 - 9.00): Leaning down low to drink directly from river
      // Phase B (9.00 - 10.95): Kneeling and scooping cupped hands of water up!
      const scoopU = easeInOutSine(smoothstep(8.9, 10.3, t));
      const handY = lerp(68, -62, scoopU);
      const handX = lerp(96, 62, scoopU);

      drawStickman(ctx, {
        x: 640,
        y: 1180,
        scale: 1.58,
        facing: -1,
        role: "hero",
        pose: "kneel",
        lean: lerp(0.55, 0.22, scoopU),
        headTilt: lerp(0.32, 0.06, scoopU),
        expr: scoopU > 0.55 ? "drink" : "despair",
        t,
        sweat: 0.7,
        lHand: { x: handX - 8, y: handY + 4 },
        rHand: { x: handX + 6, y: handY },
        propFn: (c) => {
          // Sparkling water cupped in hands & dripping droplets
          c.fillStyle = "rgba(130, 222, 255, 0.85)";
          c.beginPath();
          c.ellipse(handX, handY - 4, 22, 11, 0, 0, Math.PI * 2);
          c.fill();
          for (let d = 0; d < 4; d++) {
            const dl = (t * 2.1 + d * 0.25) % 1;
            c.fillStyle = `rgba(170, 236, 255, ${(1 - dl) * 0.85})`;
            c.beginPath();
            c.arc(handX + (d - 1.5) * 9, handY + 8 + dl * 65, 4.5, 0, Math.PI * 2);
            c.fill();
          }
        },
      });
    }

    // -------------------------------------------------------------------------
    // SHOT 4 (10.95 - 15.20s): "Hasilnya selalu sama, saya kembali terdampar di gurun."
    // River vanishes into scorching desert as he spits sand & collapses in despair!
    // -------------------------------------------------------------------------
    else if (t < 15.20) {
      const takeover = smoothstep(11.1, 12.6, t);
      const sh = shakeAt(t, 11.1, 11.9, 22, 40);
      ctx.save();
      ctx.translate(sh.dx, sh.dy);
      drawRiverCanyonBg(t, takeover);

      const collapseU = smoothstep(12.6, 13.8, t);
      drawStickman(ctx, {
        x: lerp(640, 560, collapseU),
        y: lerp(1180, 1260, collapseU),
        scale: 1.55,
        facing: -1,
        role: "hero",
        pose: collapseU > 0.5 ? "collapse" : "kneel",
        lean: lerp(0.32, 0.52, collapseU),
        headTilt: lerp(0.1, 0.26, collapseU),
        expr: collapseU > 0.5 ? "despair" : "spit",
        t,
        sweat: 1,
      });

      if (collapseU < 0.7) {
        drawSandSpray(520, 980, -1, t, 1 - collapseU);
      }
      ctx.restore();
    }

    // -------------------------------------------------------------------------
    // SHOT 5 (15.20 - 21.20s): "Untuk ketiga kalinya, saya menahan haus dan terus
    // berjalan hingga mendapat tumpangan mobil pulang ke rumah."
    // -------------------------------------------------------------------------
    else if (t < 21.20) {
      drawHighwayBg(t);

      // 15.2 - 19.0: Exhausted stickman trudges right along the roadside shoulder
      // 18.0 - 19.3: Car pulls up from left, stops beside him, he hops in
      // 19.4 - 21.2: Car speeds off right toward home!
      const walkEnd = 18.8;
      const walkProg = clamp((t - 15.2) / (walkEnd - 15.2), 0, 1);
      const heroX = lerp(210, 620, walkProg);
      const inCar = t >= 19.45;

      let carX = -320;
      let wheelRot = 0;
      if (t >= 18.0 && t < 19.45) {
        const cu = easeOutCubic((t - 18.0) / 1.15);
        carX = lerp(-260, 410, cu);
        wheelRot = cu * 18;
      } else if (t >= 19.45) {
        const du = clamp((t - 19.45) / 1.55, 0, 1);
        carX = lerp(410, 1420, du * du);
        wheelRot = 18 + du * du * 26;
      }

      if (!inCar) {
        drawStickman(ctx, {
          x: heroX,
          y: 1130,
          scale: 1.32,
          facing: 1,
          role: "hero",
          pose: t < 18.7 ? "walk" : "stand",
          walkPhase: (t - 15.2) * 5.2,
          lean: 0.16,
          headTilt: 0.1,
          expr: t > 18.4 ? "relieved" : "exhausted",
          t,
          sweat: 0.85,
          rHand: t > 18.1 ? { x: 74, y: -115 } : null, // hitchhiking wave!
        });
      }

      if (carX > -280 && carX < W + 320) {
        drawCar(carX, 1385, wheelRot);
      }
    }

    // -------------------------------------------------------------------------
    // SHOT 6 (21.20 - 25.20s): "Melihat air menetes dari keran, saya menuang
    // segelas air es."
    // -------------------------------------------------------------------------
    else if (t < 25.20) {
      drawKitchenBg(t);

      // Animated dripping water droplets falling from the faucet (x=840, y=665)
      for (let i = 0; i < 3; i++) {
        const dl = (t * 1.35 + i * 0.33) % 1;
        const dy = lerp(675, 815, dl * dl);
        ctx.fillStyle = `rgba(130, 218, 255, ${(1 - dl * 0.4).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(840, dy - 12);
        ctx.bezierCurveTo(850, dy + 4, 848, dy + 14, 840, dy + 14);
        ctx.bezierCurveTo(832, dy + 14, 830, dy + 4, 840, dy - 12);
        ctx.fill();
      }

      // Hero standing by the table pouring from a water pitcher into the ice glass
      const fillProg = smoothstep(22.6, 24.8, t);
      const isPouring = t >= 22.5 && t <= 24.85;
      drawStickman(ctx, {
        x: 340,
        y: 1090,
        scale: 1.55,
        facing: 1,
        role: "hero",
        pose: "stand",
        lean: 0.1,
        expr: "nervous",
        t,
        sweat: 0.6,
        rHand: { x: 118, y: -62 },
        lHand: { x: -34, y: 24 },
        propFn: (c) => {
          // Cute glass water pitcher tilted toward the ice glass
          c.save();
          c.translate(142, -74);
          c.rotate(isPouring ? 0.65 : 0.1);
          c.fillStyle = "rgba(148, 222, 252, 0.85)";
          c.strokeStyle = "#141418";
          c.lineWidth = 4.5;
          roundRect(c, -26, -38, 52, 72, 10);
          c.fill();
          c.stroke();
          // Pitcher handle
          c.beginPath();
          c.arc(-26, -2, 16, Math.PI * 0.5, Math.PI * 1.5);
          c.stroke();
          c.restore();
        },
      });

      drawIceGlass(715, 1140, 220, 290, lerp(0.15, 0.88, fillProg), -1, t);

      // Pouring water stream right from pitcher spout into glass
      if (isPouring) {
        ctx.strokeStyle = "rgba(156, 228, 255, 0.88)";
        ctx.lineWidth = 14;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(605, 965);
        ctx.quadraticCurveTo(695, 980, 715, 1045);
        ctx.stroke();
      }
    }

    // -------------------------------------------------------------------------
    // SHOT 7 (25.20 - 29.10s): "Dengan gemetar, saya meneteskan satu tetes saja
    // ke mulut saya." (Matches Reference #2 composition!)
    // -------------------------------------------------------------------------
    else if (t < 29.10) {
      drawKitchenBg(t);

      // 25.2-27.1: Trembling stickman dips finger into giant glass of ice water
      // 27.1-29.1: Brings single trembling water droplet to his mouth!
      const toMouth = easeInOutSine(smoothstep(26.8, 28.4, t));
      const fingerX = lerp(168, 42, toMouth);
      const fingerY = lerp(-42, -112, toMouth);

      drawStickman(ctx, {
        x: 335,
        y: 1120,
        scale: 1.72,
        facing: 1,
        role: "hero",
        pose: "stand",
        lean: lerp(0.16, 0.04, toMouth),
        expr: "nervous",
        t,
        sweat: 1,
        tremble: 1,
        rHand: { x: fingerX, y: fingerY },
        lHand: { x: -58, y: 18 },
        propFn: (c) => {
          // Single glistening water drop on fingertip
          if (toMouth > 0.15) {
            c.fillStyle = "#8ce0ff";
            c.strokeStyle = "#141418";
            c.lineWidth = 2.5;
            c.beginPath();
            c.arc(fingerX + 8, fingerY + 12, 8, 0, Math.PI * 2);
            c.fill();
            c.stroke();
          }
        },
      });

      // Giant detailed glass of ice water on right (matches Reference #2!)
      drawIceGlass(790, 1140, 340, 420, 0.88, toMouth < 0.25 ? t - 25.2 : -1, t);

      // Tense heartbeat vignette
      const beat = 0.5 + 0.5 * Math.pow(Math.sin(t * 7.5), 4);
      const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, 220, W * 0.5, H * 0.5, 1150);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, `rgba(14, 10, 20, ${(0.28 + 0.16 * beat).toFixed(3)})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
    }

    // -------------------------------------------------------------------------
    // SHOT 8 (29.10 - 34.80s): "Anehnya, tidak terjadi apa-apa. Mengira kutukan
    // ini hilang, saya langsung menghabiskan seluruh isi gelas itu."
    // -------------------------------------------------------------------------
    else if (t < 34.80) {
      drawKitchenBg(t);

      // 29.1-31.3: Wide-eyed relief... nothing happened!
      // 31.3-34.8: Grabs the glass & gulps the entire glass down!
      const gulpU = easeInOutSine(smoothstep(31.3, 32.4, t));
      const drinkLevel = 1 - smoothstep(32.1, 34.4, t);

      drawStickman(ctx, {
        x: 500,
        y: 1120,
        scale: 1.72,
        facing: 1,
        role: "hero",
        pose: "stand",
        lean: lerp(0, -0.14, gulpU),
        headTilt: lerp(0, -0.35, gulpU),
        expr: gulpU > 0.45 ? "drink" : "relieved",
        t,
        rHand: { x: lerp(96, 46, gulpU), y: lerp(18, -135, gulpU) },
        lHand: { x: lerp(-40, 32, gulpU), y: lerp(22, -120, gulpU) },
        propFn: (c) => {
          const gx = lerp(115, 58, gulpU);
          const gy = lerp(10, -146, gulpU);
          c.save();
          c.translate(gx, gy);
          c.rotate(lerp(0, -1.05, gulpU));
          // Glass in hand emptying!
          c.fillStyle = "rgba(130, 215, 250, 0.8)";
          const hFill = 62 * clamp(drinkLevel, 0.05, 1);
          c.fillRect(-20, 30 - hFill, 40, hFill);
          c.strokeStyle = "#141418";
          c.lineWidth = 4.5;
          roundRect(c, -22, -36, 44, 68, 6);
          c.stroke();
          c.restore();
        },
      });
    }

    // -------------------------------------------------------------------------
    // SHOT 9 (34.80 - 38.45s): "Penuh lega, saya berlari keluar dan melompat ke
    // kolam renang." (Matches Reference #3 joyful dive!)
    // -------------------------------------------------------------------------
    else if (t < 38.45) {
      const u = clamp((t - 34.8) / (38.45 - 34.8), 0, 1);
      drawPoolBg(t, 0);

      // Joyful parabolic dive arc into the pool!
      const diveX = lerp(220, 560, easeOutCubic(u));
      const diveY = lerp(580, 920, u) - Math.sin(u * Math.PI) * 260;
      const diveRot = lerp(-0.1, 0.55, u);

      drawStickman(ctx, {
        x: diveX,
        y: diveY,
        scale: 1.48,
        rot: diveRot,
        facing: 1,
        role: "hero",
        pose: "dive",
        lean: 0.72,
        expr: "ecstatic",
        t,
      });

      // Joyful water splash sparkles
      if (u > 0.65) {
        const sp = (u - 0.65) / 0.35;
        ctx.save();
        for (let i = 0; i < 20; i++) {
          const ang = lerp(-2.8, -0.3, hash(500 + i * 3.1));
          const dist = lerp(30, 260, sp);
          ctx.fillStyle = `rgba(220, 248, 255, ${(1 - sp * 0.5).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(540 + Math.cos(ang) * dist, 960 + Math.sin(ang) * dist, 10 * (1 - sp * 0.4), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // -------------------------------------------------------------------------
    // SHOT 10 (38.45 - 42.65s): "Namun sedetik setelah masuk ke air, saya
    // kembali terhempas ke tengah padang pasir."
    // -------------------------------------------------------------------------
    else if (t < 42.65) {
      const sh = shakeAt(t, 38.5, 42.2, 24, 46);
      ctx.save();
      ctx.translate(sh.dx, sh.dy);

      if (t < 40.55) {
        // Pool violently twists into giant swirling sand vortex sucking hero in!
        const vu = clamp((t - 38.45) / 2.1, 0, 1);
        drawPoolBg(t, easeOutCubic(vu));

        const spinScale = lerp(1.42, 0.35, vu * vu);
        const spinRot = 0.55 + vu * 8.5;
        drawStickman(ctx, {
          x: 540 + Math.cos(vu * 9) * lerp(90, 8, vu),
          y: 1030 + Math.sin(vu * 9) * lerp(90, 8, vu),
          scale: spinScale,
          rot: spinRot,
          facing: 1,
          role: "hero",
          pose: "dive",
          lean: 0.4,
          expr: "shock",
          t,
          sweat: 1,
        });
      } else {
        // Blasted right back onto scorching desert dunes!
        const du = easeOutCubic(clamp((t - 40.55) / 0.7, 0, 1));
        drawDesertBg(t, 1.45);
        drawStickman(ctx, {
          x: 540,
          y: lerp(720, 1260, du),
          scale: 1.52,
          rot: lerp(-0.6, 0, du),
          facing: 1,
          role: "hero",
          pose: "collapse",
          lean: 0.45,
          expr: "despair",
          t,
          sweat: 1,
        });
      }
      ctx.restore();
    }

    // -------------------------------------------------------------------------
    // SHOT 11 (42.65 - 47.50s): "Saat berhasil kembali ke kota dengan lemas,
    // saya baru teringat awal kutukan ini." (Matches Reference #4!)
    // -------------------------------------------------------------------------
    else if (t < 47.50) {
      drawCityStreetBg(t, false);

      // Exhausted hero slumped against brick wall on left
      drawStickman(ctx, {
        x: 285,
        y: 1320,
        scale: 1.55,
        facing: 1,
        role: "hero",
        pose: "slump",
        lean: -0.08,
        expr: "exhausted",
        t,
        sweat: 0.5,
      });

      // Realization spark above head around 45.2s
      const spark = smoothstep(45.1, 45.6, t) * (1 - smoothstep(46.8, 47.4, t));
      if (spark > 0.02) {
        ctx.save();
        ctx.globalAlpha = spark;
        ctx.strokeStyle = "#ffd166";
        ctx.lineWidth = 7;
        ctx.lineCap = "round";
        for (let i = 0; i < 5; i++) {
          const a = -Math.PI * 0.85 + i * 0.35;
          ctx.beginPath();
          ctx.moveTo(285 + Math.cos(a) * 105, 1020 + Math.sin(a) * 105);
          ctx.lineTo(285 + Math.cos(a) * 145, 1020 + Math.sin(a) * 145);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // -------------------------------------------------------------------------
    // SHOT 12 (47.50 - 51.55s): "Dulu seorang pria miskin meminta air kepada
    // saya, dan saya menolaknya." (Full-screen Sepia Flashback Scene!)
    // -------------------------------------------------------------------------
    else if (t < 51.55) {
      drawCityStreetBg(t, true);

      const refuseU = easeInOutSine(smoothstep(49.7, 50.8, t));

      // Poor man kneeling on left holding out an empty cup
      drawStickman(ctx, {
        x: 310,
        y: 1290,
        scale: 1.48,
        facing: 1,
        role: "poor",
        pose: "kneel",
        lean: 0.25,
        expr: "beg",
        t,
        rHand: { x: 96, y: -38 },
        lHand: { x: 84, y: -24 },
        propFn: (c) => {
          c.fillStyle = "#d9c2a3";
          c.strokeStyle = "#141418";
          c.lineWidth = 4;
          roundRect(c, 92, -62, 28, 36, 4);
          c.fill();
          c.stroke();
        },
      });

      // Protagonist in the past coldly refusing & turning away!
      drawStickman(ctx, {
        x: lerp(680, 760, refuseU),
        y: 1220,
        scale: 1.52,
        facing: refuseU > 0.55 ? 1 : -1,
        role: "hero",
        pose: refuseU > 0.55 ? "walk" : "stand",
        walkPhase: (t - 50.0) * 6,
        expr: "cold",
        t,
        rHand: { x: 78, y: -62 }, // dismissive wave
      });

      // Sepia vignette & subtle "INGATAN LALU" badge at top
      ctx.fillStyle = "rgba(48, 34, 22, 0.22)";
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.fillStyle = "rgba(24, 18, 14, 0.72)";
      roundRect(ctx, W * 0.5 - 170, 120, 340, 62, 31);
      ctx.fill();
      ctx.fillStyle = "#ffd166";
      ctx.font = "800 28px 'DejaVu Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("INGATAN LALU", W * 0.5, 151);
      ctx.restore();
    }

    // -------------------------------------------------------------------------
    // SHOT 13 (51.55 - 58.80s): "Tepat saat itu, seorang wanita melintas
    // bersama anjingnya. Saya memohon seteguk air, tapi ia mengabaikan saya
    // begitu saja." (Matches Reference #4!)
    // -------------------------------------------------------------------------
    else if (t < 58.80) {
      drawCityStreetBg(t, false);

      const walkU = clamp((t - 51.55) / (58.8 - 51.55), 0, 1);
      const womanX = lerp(960, 560, walkU);
      const dogX = womanX - 185;
      const begReach = smoothstep(54.8, 55.6, t) * (1 - smoothstep(57.8, 58.5, t));

      // Slumped protagonist reaching out desperately to beg for water
      drawStickman(ctx, {
        x: 270,
        y: 1320,
        scale: 1.52,
        facing: 1,
        role: "hero",
        pose: "slump",
        lean: lerp(-0.08, 0.14, begReach),
        expr: begReach > 0.2 ? "beg" : "exhausted",
        t,
        rHand: begReach > 0.05 ? { x: lerp(96, 132, begReach), y: lerp(12, -72, begReach) } : null,
      });

      // Leash connecting woman's hand to dog's collar
      ctx.save();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(womanX - 42, 1210);
      ctx.quadraticCurveTo(lerp(womanX - 42, dogX + 28, 0.5), 1345, dogX + 28, 1335);
      ctx.stroke();
      ctx.strokeStyle = "#141418";
      ctx.lineWidth = 4.5;
      ctx.stroke();
      ctx.restore();

      // Cute animated white dog trotting ahead of her
      drawDog(ctx, dogX, 1355, 1.35, (t - 51.55) * 8.5, t);

      // Woman in pink jacket & sunglasses walking right past & ignoring him!
      drawStickman(ctx, {
        x: womanX,
        y: 1170,
        scale: 1.45,
        facing: -1,
        role: "woman",
        pose: "walk",
        walkPhase: (t - 51.55) * 6.2,
        headTilt: -0.08, // chin slightly tilted up, aloof!
        t,
        rHand: { x: 42, y: 24 }, // holding leash
      });
    }

    // -------------------------------------------------------------------------
    // SHOT 14 (58.80 - 64.50s): "Saya pun tersenyum pelan, karena sekarang,
    // kutukan itu resmi berpindah kepadanya."
    // Slow dramatic push-in on hero's knowing smirk as golden sand-curse aura
    // transfers from him to the woman walking away!
    // -------------------------------------------------------------------------
    else {
      const u = clamp((t - 58.8) / (DURATION - 58.8), 0, 1);
      const zoom = lerp(1.0, 1.24, easeInOutSine(u));
      const panX = lerp(0, 125, easeInOutSine(u));
      const panY = lerp(0, -80, easeInOutSine(u));

      ctx.save();
      ctx.translate(W * 0.5 + panX, H * 0.5 + panY);
      ctx.scale(zoom, zoom);
      ctx.translate(-W * 0.5, -H * 0.5);

      drawCityStreetBg(t, false);

      // Woman & dog continuing down the street
      const womanX = lerp(550, 710, u);
      const dogX = womanX + 135;

      // Leash
      ctx.save();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(womanX + 42, 1205);
      ctx.quadraticCurveTo(lerp(womanX + 42, dogX - 28, 0.5), 1340, dogX - 28, 1335);
      ctx.stroke();
      ctx.strokeStyle = "#141418";
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();

      drawDog(ctx, dogX, 1355, 1.32, (t - 58.8) * 7.8, t);
      drawStickman(ctx, {
        x: womanX,
        y: 1170,
        scale: 1.44,
        facing: 1,
        role: "woman",
        pose: "walk",
        walkPhase: (t - 58.8) * 6.0,
        t,
        rHand: { x: 42, y: 24 },
      });

      // Protagonist leaning back with a slow, chilling, satisfied smirk!
      drawStickman(ctx, {
        x: 270,
        y: 1320,
        scale: 1.54,
        facing: 1,
        role: "hero",
        pose: "slump",
        lean: -0.1,
        expr: "smirk",
        t,
      });

      // Glowing golden sand-curse stream transferring from hero -> woman!
      const p0x = 290, p0y = 1140;
      const cpx = lerp(450, 560, u), cpy = 910;
      const p1x = womanX, p1y = 1090;
      for (let i = 0; i < 55; i++) {
        const seed = 800 + i;
        const pu = ((t - 58.8) * (0.42 + hash(seed * 1.9) * 0.2) + hash(seed * 3.3)) % 1;
        const inv = 1 - pu;
        const bx = inv * inv * p0x + 2 * inv * pu * cpx + pu * pu * p1x;
        const by = inv * inv * p0y + 2 * inv * pu * cpy + pu * pu * p1y;
        const wob = Math.sin(pu * 14 + t * 5 + i) * lerp(10, 32, hash(seed * 5.7));
        const r = lerp(3, 7.5, hash(seed * 7.1));
        const a = Math.sin(pu * Math.PI) * 0.85 * smoothstep(58.8, 59.8, t);
        ctx.fillStyle = i % 2 === 0
          ? `rgba(255, 218, 118, ${a.toFixed(3)})`
          : `rgba(232, 158, 62, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(bx + wob * 0.4, by + wob, r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    // Scene transition flashes on key teleport beats!
    drawSandstormFlash(t, 2.06, 0.34);
    drawSandstormFlash(t, 15.20, 0.44);
    drawSandstormFlash(t, 40.55, 0.36);
    drawSandstormFlash(t, 42.65, 0.38);
  }

  // ===========================================================================
  // BALANCED KINETIC KARAOKE SUBTITLES (9:16 Safe Zone)
  // ===========================================================================
  function drawSubtitles(t) {
    const sub = SUBTITLES.find((s) => t >= s.s && t <= s.e);
    if (!sub) return;

    const prog = clamp((t - sub.s) / Math.max(0.05, sub.e - sub.s), 0, 1);
    const fadeIn = smoothstep(sub.s, sub.s + 0.12, t);
    const fadeOut = 1 - smoothstep(sub.e - 0.12, sub.e, t);
    const alpha = Math.min(fadeIn, fadeOut);
    const popY = (1 - easeOutCubic(fadeIn)) * 16;

    ctx.save();
    ctx.globalAlpha = alpha;
    const fontSize = 50;
    const lineHeight = 68;
    const maxWidth = W - 130;
    ctx.font = `800 ${fontSize}px "DejaVu Sans", "Liberation Sans", sans-serif`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";

    const spaceW = ctx.measureText(" ").width;
    const measured = sub.words.map((w) => ({ ...w, width: ctx.measureText(w.text).width }));
    const totalW = measured.reduce((s, w, i) => s + w.width + (i > 0 ? spaceW : 0), 0);
    const lines = [];

    if (totalW <= maxWidth || measured.length <= 2) {
      lines.push({ words: measured, width: totalW });
    } else {
      let bestIdx = Math.ceil(measured.length / 2);
      let bestDiff = Infinity;
      for (let i = 1; i < measured.length; i++) {
        const w1 = measured.slice(0, i).reduce((s, w, k) => s + w.width + (k > 0 ? spaceW : 0), 0);
        const w2 = measured.slice(i).reduce((s, w, k) => s + w.width + (k > 0 ? spaceW : 0), 0);
        if (w1 <= maxWidth && w2 <= maxWidth) {
          const diff = Math.abs(w1 - w2);
          if (diff < bestDiff) {
            bestDiff = diff;
            bestIdx = i;
          }
        }
      }
      const l1 = measured.slice(0, bestIdx);
      const l2 = measured.slice(bestIdx);
      lines.push({ words: l1, width: l1.reduce((s, w, k) => s + w.width + (k > 0 ? spaceW : 0), 0) });
      lines.push({ words: l2, width: l2.reduce((s, w, k) => s + w.width + (k > 0 ? spaceW : 0), 0) });
    }

    const totalH = lines.length * lineHeight;
    const padX = 36;
    const padY = 24;
    const maxLineW = Math.max(...lines.map((l) => l.width));
    const boxW = maxLineW + padX * 2;
    const boxH = totalH + padY * 2 - 12;
    const centerY = 1565 + popY;
    const boxX = (W - boxW) * 0.5;
    const boxY = centerY - boxH * 0.5;

    ctx.fillStyle = "rgba(12, 14, 20, 0.76)";
    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.lineWidth = 2.5;
    roundRect(ctx, boxX, boxY, boxW, boxH, 26);
    ctx.fill();
    ctx.stroke();

    lines.forEach((line, li) => {
      let x = (W - line.width) * 0.5;
      const y = boxY + padY + li * lineHeight + (lineHeight - 12) * 0.5;
      for (const w of line.words) {
        const isActive = prog >= w.r0 && prog <= w.r1;
        const isPast = prog > w.r1;
        const cx = x + w.width * 0.5;

        ctx.save();
        ctx.translate(cx, y);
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
    vig.addColorStop(1, "rgba(10, 8, 14, 0.30)");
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

  renderFrame(0);

  // Interactive browser preview controls
  const playBtn = document.getElementById("play-btn");
  const scrubber = document.getElementById("scrubber");
  const timeLabel = document.getElementById("time-label");
  const audio = document.getElementById("vo-audio");
  let playing = false;
  let rafId = null;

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
    if (t >= DURATION || audio.ended) {
      playing = false;
      playBtn.textContent = "Play";
      return;
    }
    rafId = requestAnimationFrame(tick);
  }

  playBtn.addEventListener("click", () => {
    if (playing) {
      audio.pause();
      playing = false;
      playBtn.textContent = "Play";
      cancelAnimationFrame(rafId);
    } else {
      audio.currentTime = parseFloat(scrubber.value) || 0;
      audio.play().catch(() => {});
      playing = true;
      playBtn.textContent = "Pause";
      tick();
    }
  });

  scrubber.addEventListener("input", () => {
    const t = parseFloat(scrubber.value);
    audio.currentTime = t;
    timeLabel.textContent = fmtTime(t);
    renderFrame(t);
  });
})();
