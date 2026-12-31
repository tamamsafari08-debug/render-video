// ============================================================================
// 2.5D LIVING PAPER-CUTOUT STICKMAN SPRITES IN 3D SPACE (Three.js)
// Each character is drawn crisp 2D with thick white paper-cutout border onto a
// 512x512 CanvasTexture, standing on a 3D plane that casts REAL 3D shadows!
// ============================================================================
(() => {
  const T = window.THREE;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, u) => a + (b - a) * u;

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y); c.closePath();
  }

  function solveIK(sx, sy, tx, ty, l1, l2, bendDir) {
    let dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy);
    const maxR = (l1 + l2) * 0.995, minR = Math.abs(l1 - l2) + 2;
    if (d < minR) d = minR;
    if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; d = maxR; }
    const baseAngle = Math.atan2(dy, dx);
    const cosA = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
    const jAng = baseAngle + bendDir * Math.acos(cosA);
    return {
      jx: sx + Math.cos(jAng) * l1,
      jy: sy + Math.sin(jAng) * l1,
      ex: sx + dx,
      ey: sy + dy,
    };
  }

  function paintWithStickerBorder(outCtx, artCanvas, maskCanvas, drawFn) {
    const S = artCanvas.width;
    const ox = S * 0.5, oy = S * 0.66;
    const actx = artCanvas.getContext("2d");
    const mctx = maskCanvas.getContext("2d");

    actx.clearRect(0, 0, S, S);
    actx.save();
    actx.translate(ox, oy);
    drawFn(actx);
    actx.restore();

    mctx.clearRect(0, 0, S, S);
    mctx.globalCompositeOperation = "source-over";
    mctx.drawImage(artCanvas, 0, 0);
    mctx.globalCompositeOperation = "source-in";
    mctx.fillStyle = "#ffffff";
    mctx.fillRect(0, 0, S, S);
    mctx.globalCompositeOperation = "source-over";

    outCtx.clearRect(0, 0, S, S);
    const r = 9;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      outCtx.drawImage(maskCanvas, Math.cos(a) * r, Math.sin(a) * r);
    }
    outCtx.drawImage(artCanvas, 0, 0);
  }

  class SpriteChar {
    constructor(scene, size = 2.05) {
      this.S = 512;
      this.canvas = document.createElement("canvas");
      this.canvas.width = this.S;
      this.canvas.height = this.S;
      this.ctx = this.canvas.getContext("2d");

      this.art = document.createElement("canvas");
      this.art.width = this.S;
      this.art.height = this.S;
      this.mask = document.createElement("canvas");
      this.mask.width = this.S;
      this.mask.height = this.S;

      this.tex = new T.CanvasTexture(this.canvas);
      this.tex.minFilter = T.LinearFilter;
      this.tex.magFilter = T.LinearFilter;

      // Double-sided alpha-tested material so it blends into 3D light & casts REAL 3D shadows!
      this.mat = new T.MeshLambertMaterial({
        map: this.tex,
        transparent: false,
        alphaTest: 0.45,
        side: T.DoubleSide,
      });

      const geo = new T.PlaneGeometry(size, size);
      // Shift geometry up so y=0 is right at the character's feet!
      geo.translate(0, size * 0.41, 0);
      this.mesh = new T.Mesh(geo, this.mat);
      this.mesh.castShadow = true;
      this.mesh.receiveShadow = false;
      this.mesh.customDepthMaterial = new T.MeshDepthMaterial({
        depthPacking: T.RGBADepthPacking,
        map: this.tex,
        alphaTest: 0.45,
      });
      scene.add(this.mesh);
    }

    setTransform(x, y, z, rotY = 0, scale = 1, rotZ = 0) {
      this.mesh.position.set(x, y, z);
      this.mesh.rotation.set(0, rotY, rotZ);
      this.mesh.scale.setScalar(scale);
    }

    setVisible(v) {
      this.mesh.visible = v;
    }

    update(opts) {
      const {
        facing = 1,
        role = "hero",       // "hero" | "driver" | "poor" | "woman"
        pose = "stand",      // "stand" | "walk" | "kneel" | "prone" | "sit" | "slump" | "dive" | "collapse"
        walkPhase = 0,
        lean = 0,
        headTilt = 0,
        expr = "neutral",    // "neutral" | "happy" | "drink" | "shock" | "spit" | "nervous" | "relieved" | "ecstatic" | "exhausted" | "smirk" | "beg" | "cold" | "squint"
        t = 0,
        lHand = null,
        rHand = null,
        sweat = 0,
        tornKnee = false,
        dusty = false,
        propFn = null,
      } = opts;

      paintWithStickerBorder(this.ctx, this.art, this.mask, (c) => {
        c.scale(facing * 0.86, 0.86);
        c.lineCap = "round";
        c.lineJoin = "round";

        const breathe = Math.sin(t * 2.8) * 2.5;
        const hipX = 0, hipY = 0, torsoLen = 104;
        const shX = hipX + Math.sin(lean) * torsoLen;
        const shY = hipY - Math.cos(lean) * torsoLen + breathe;
        const headR = 54;
        const headX = shX + Math.sin(lean * 0.7 + headTilt) * (headR + 8);
        const headY = shY - Math.cos(lean * 0.7 + headTilt) * (headR + 8);

        let lFoot, rFoot;
        const thigh = 76, shin = 76;
        let kneeDir = -1;

        if (pose === "walk") {
          const s1 = Math.sin(walkPhase), s2 = Math.sin(walkPhase + Math.PI);
          const lLift = Math.max(0, -Math.cos(walkPhase)) * 24;
          const rLift = Math.max(0, -Math.cos(walkPhase + Math.PI)) * 24;
          lFoot = { x: s1 * 54, y: 144 - lLift };
          rFoot = { x: s2 * 54, y: 144 - rLift };
        } else if (pose === "kneel") {
          lFoot = { x: -58, y: 82 };
          rFoot = { x: -42, y: 86 };
        } else if (pose === "prone") {
          lFoot = { x: -135, y: 62 };
          rFoot = { x: -115, y: 74 };
        } else if (pose === "sit" || pose === "slump") {
          lFoot = { x: 92, y: 84 };
          rFoot = { x: 158, y: 84 };
        } else if (pose === "dive") {
          lFoot = { x: -128, y: -42 };
          rFoot = { x: -112, y: -62 };
          kneeDir = 1;
        } else if (pose === "collapse") {
          lFoot = { x: -96, y: 66 };
          rFoot = { x: -72, y: 74 };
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
          } else if (pose === "kneel" || pose === "prone") {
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
            c.strokeStyle = "#16141a";
            c.lineWidth = 28;
            c.beginPath();
            c.moveTo(hipX + (isBack ? -8 : 8), hipY + 4);
            c.lineTo(leg.jx, leg.jy);
            c.lineTo(leg.ex, leg.ey);
            c.stroke();
            c.strokeStyle = isBack ? "#3c6191" : "#4e7ab5";
            c.lineWidth = 18;
            c.stroke();
            if (tornKnee && !isBack) {
              c.fillStyle = "#f2dcc4";
              c.strokeStyle = "#16141a";
              c.lineWidth = 3;
              c.beginPath(); c.arc(leg.jx, leg.jy, 11, 0, Math.PI * 2); c.fill(); c.stroke();
            }
          } else {
            c.strokeStyle = "#16141a";
            c.lineWidth = 12;
            c.beginPath();
            c.moveTo(hipX + (isBack ? -6 : 6), hipY + 4);
            c.lineTo(leg.jx, leg.jy);
            c.lineTo(leg.ex, leg.ey);
            c.stroke();
          }
          c.fillStyle = role === "hero" ? "#f4f2ee" : role === "woman" ? "#f7f5f0" : "#262228";
          c.strokeStyle = "#16141a";
          c.lineWidth = 5;
          c.beginPath();
          c.ellipse(footX + 10, footY + 4, 18, 8, 0, 0, Math.PI * 2);
          c.fill(); c.stroke();
        };

        const drawArm = (arm, sx, sy, drawHand) => {
          c.strokeStyle = "#16141a";
          c.lineWidth = 12;
          c.beginPath();
          c.moveTo(sx, sy); c.lineTo(arm.jx, arm.jy); c.lineTo(arm.ex, arm.ey);
          c.stroke();
          if (role === "woman") {
            c.strokeStyle = "#16141a"; c.lineWidth = 24;
            c.beginPath(); c.moveTo(sx, sy); c.lineTo(arm.jx, arm.jy);
            c.lineTo(lerp(arm.jx, arm.ex, 0.8), lerp(arm.jy, arm.ey, 0.8)); c.stroke();
            c.strokeStyle = "#e8528e"; c.lineWidth = 15; c.stroke();
          }
          if (drawHand) {
            c.fillStyle = "#f7f5f0"; c.strokeStyle = "#16141a"; c.lineWidth = 4.5;
            c.beginPath(); c.arc(arm.ex, arm.ey, 9.5, 0, Math.PI * 2); c.fill(); c.stroke();
          }
        };

        drawArm(lArm, shX - 12, shY + 12, Boolean(lHand));
        drawLeg(lLeg, lFoot.x, lFoot.y, true);

        // Torso
        c.save();
        c.translate(hipX, hipY);
        c.rotate(lean);
        if (role === "hero") {
          c.fillStyle = dusty ? "#8c9096" : "#a8adb5";
          c.strokeStyle = "#16141a"; c.lineWidth = 6.5;
          c.beginPath();
          c.moveTo(-26, -torsoLen + 4); c.lineTo(26, -torsoLen + 4);
          c.lineTo(31, 10); c.quadraticCurveTo(0, 18, -31, 10); c.closePath();
          c.fill(); c.stroke();
          c.beginPath();
          c.moveTo(18, -torsoLen + 4); c.lineTo(44, -torsoLen + 26);
          c.lineTo(28, -torsoLen + 42); c.lineTo(14, -torsoLen + 28); c.closePath();
          c.fill(); c.stroke();
        } else if (role === "driver") {
          // Red plaid flannel shirt
          c.fillStyle = "#c94a3d"; c.strokeStyle = "#16141a"; c.lineWidth = 6;
          roundRect(c, -28, -torsoLen + 4, 56, torsoLen + 8, 12); c.fill();
          c.save(); roundRect(c, -28, -torsoLen + 4, 56, torsoLen + 8, 12); c.clip();
          c.fillStyle = "rgba(25,35,68,0.45)";
          for (let i = -24; i <= 24; i += 14) c.fillRect(i, -torsoLen, 5, torsoLen + 20);
          for (let j = -torsoLen; j <= 10; j += 14) c.fillRect(-30, j, 60, 5);
          c.restore();
          roundRect(c, -28, -torsoLen + 4, 56, torsoLen + 8, 12); c.stroke();
        } else if (role === "woman") {
          c.fillStyle = "#ffffff"; c.strokeStyle = "#16141a"; c.lineWidth = 6;
          c.beginPath(); c.moveTo(-24, -torsoLen + 4); c.lineTo(24, -torsoLen + 4); c.lineTo(26, 8); c.lineTo(-26, 8); c.closePath(); c.fill(); c.stroke();
          c.fillStyle = "#e8528e";
          c.beginPath(); c.moveTo(-26, -torsoLen + 4); c.lineTo(-6, -torsoLen + 4); c.lineTo(-10, 12); c.lineTo(-30, 10); c.closePath(); c.fill(); c.stroke();
          c.beginPath(); c.moveTo(6, -torsoLen + 4); c.lineTo(26, -torsoLen + 4); c.lineTo(30, 10); c.lineTo(10, 12); c.closePath(); c.fill(); c.stroke();
          // Black shorts
          c.fillStyle = "#1b1a22";
          c.fillRect(-24, 4, 48, 22); c.strokeRect(-24, 4, 48, 22);
        } else {
          c.fillStyle = "#9c8267"; c.strokeStyle = "#16141a"; c.lineWidth = 6;
          c.beginPath(); c.moveTo(-25, -torsoLen + 4); c.lineTo(25, -torsoLen + 4); c.lineTo(32, 14); c.lineTo(-32, 14); c.closePath(); c.fill(); c.stroke();
        }
        c.restore();

        drawLeg(rLeg, rFoot.x, rFoot.y, false);
        if (propFn) propFn(c, { lArm, rArm, headX, headY, shX, shY });
        drawArm(rArm, shX + 12, shY + 12, Boolean(rHand));

        // Head & Expressive Face
        c.save();
        c.translate(headX, headY);
        c.rotate(headTilt);
        c.fillStyle = "#f9f6ef"; c.strokeStyle = "#16141a"; c.lineWidth = 6.5;
        c.beginPath(); c.arc(0, 0, headR, 0, Math.PI * 2); c.fill(); c.stroke();

        const ex1 = -4, ex2 = 24, ey = -8;
        if (role === "woman") {
          c.fillStyle = "#18181f"; c.strokeStyle = "#16141a"; c.lineWidth = 4;
          roundRect(c, -26, -16, 30, 22, 9); c.fill();
          roundRect(c, 10, -16, 30, 22, 9); c.fill();
          c.beginPath(); c.moveTo(4, -8); c.lineTo(10, -8); c.stroke();
          c.strokeStyle = "rgba(255,255,255,0.45)"; c.lineWidth = 3;
          c.beginPath(); c.moveTo(-20, -11); c.lineTo(-10, -2); c.moveTo(16, -11); c.lineTo(26, -2); c.stroke();
          c.strokeStyle = "#16141a"; c.lineWidth = 4.5;
          c.beginPath(); c.moveTo(-4, 22); c.quadraticCurveTo(10, 24, 22, 20); c.stroke();
        } else {
          if (expr === "squint") {
            c.strokeStyle = "#16141a"; c.lineWidth = 5;
            c.beginPath();
            c.moveTo(ex1 - 10, ey - 8); c.lineTo(ex1 + 6, ey); c.lineTo(ex1 - 10, ey + 8);
            c.moveTo(ex2 + 10, ey - 8); c.lineTo(ex2 - 6, ey); c.lineTo(ex2 + 10, ey + 8);
            c.stroke();
          } else if (expr === "shock" || expr === "spit" || expr === "nervous") {
            c.fillStyle = "#ffffff"; c.strokeStyle = "#16141a"; c.lineWidth = 4;
            c.beginPath(); c.arc(ex1, ey, 11, 0, Math.PI * 2); c.arc(ex2, ey, 11, 0, Math.PI * 2); c.fill(); c.stroke();
            c.fillStyle = "#16141a";
            c.beginPath(); c.arc(ex1 + 2, ey + 1, 3.8, 0, Math.PI * 2); c.arc(ex2 + 2, ey + 1, 3.8, 0, Math.PI * 2); c.fill();
            c.strokeStyle = "#16141a"; c.lineWidth = 4.5;
            c.beginPath();
            c.moveTo(ex1 - 12, ey - 16); c.quadraticCurveTo(ex1, ey - 24, ex1 + 9, ey - 22);
            c.moveTo(ex2 - 9, ey - 22); c.quadraticCurveTo(ex2, ey - 24, ex2 + 12, ey - 16);
            c.stroke();
          } else if (expr === "exhausted" || expr === "smirk") {
            c.fillStyle = "#ffffff"; c.strokeStyle = "#16141a"; c.lineWidth = 4;
            c.beginPath(); c.arc(ex1, ey + 2, 10, 0, Math.PI); c.closePath(); c.fill(); c.stroke();
            c.beginPath(); c.arc(ex2, ey + 2, 10, 0, Math.PI); c.closePath(); c.fill(); c.stroke();
            c.fillStyle = "#16141a";
            c.beginPath(); c.arc(ex1 + 3, ey + 6, 3.5, 0, Math.PI * 2); c.arc(ex2 + 3, ey + 6, 3.5, 0, Math.PI * 2); c.fill();
          } else {
            c.fillStyle = "#16141a";
            c.beginPath(); c.ellipse(ex1, ey, 4.8, 8.2, 0, 0, Math.PI * 2); c.ellipse(ex2, ey, 4.8, 8.2, 0, 0, Math.PI * 2); c.fill();
            if (role === "driver") {
              c.strokeStyle = "#16141a"; c.lineWidth = 4;
              roundRect(c, ex1 - 15, ey - 12, 28, 24, 6); c.stroke();
              roundRect(c, ex2 - 13, ey - 12, 28, 24, 6); c.stroke();
              c.beginPath(); c.moveTo(ex1 + 13, ey); c.lineTo(ex2 - 13, ey); c.stroke();
            }
          }

          c.strokeStyle = "#16141a"; c.lineWidth = 4.8;
          if (expr === "spit") {
            c.fillStyle = "#2b1216"; c.beginPath(); c.ellipse(12, 22, 18, 15, 0, 0, Math.PI * 2); c.fill(); c.stroke();
            c.fillStyle = "#d95b66"; c.beginPath(); c.ellipse(14, 30, 11, 6, 0, 0, Math.PI * 2); c.fill();
          } else if (expr === "shock") {
            c.fillStyle = "#2b1216"; c.beginPath(); c.ellipse(12, 22, 13, 14, 0, 0, Math.PI * 2); c.fill(); c.stroke();
          } else if (expr === "nervous") {
            c.beginPath(); c.moveTo(-8, 22); c.quadraticCurveTo(0, 15, 8, 22); c.quadraticCurveTo(16, 28, 24, 21); c.stroke();
          } else if (expr === "ecstatic" || expr === "happy" || expr === "relieved") {
            c.fillStyle = "#2b1216"; c.beginPath(); c.arc(10, 16, 17, 0.08 * Math.PI, 0.92 * Math.PI); c.closePath(); c.fill(); c.stroke();
            c.fillStyle = "#e06c75"; c.beginPath(); c.arc(10, 26, 9, Math.PI, 0); c.fill();
          } else if (expr === "smirk") {
            c.beginPath(); c.moveTo(-10, 20); c.quadraticCurveTo(10, 35, 30, 15); c.stroke();
          } else if (expr === "drink") {
            c.fillStyle = "#2b1216"; c.beginPath(); c.arc(14, 20, 9, 0, Math.PI * 2); c.fill();
          } else if (expr === "beg" || expr === "exhausted" || expr === "squint") {
            c.beginPath(); c.moveTo(-4, 26); c.quadraticCurveTo(10, 16, 24, 26); c.stroke();
          } else {
            c.beginPath(); c.moveTo(-2, 22); c.quadraticCurveTo(10, 24, 22, 20); c.stroke();
          }

          if (sweat > 0) {
            c.fillStyle = "#8ce0ff"; c.strokeStyle = "#16141a"; c.lineWidth = 2.6;
            const drops = [{ bx: -34, by: -22, s: 0.78 }, { bx: 40, by: -20, s: 0.72 }];
            for (let i = 0; i < drops.length; i++) {
              const d = drops[i], bob = Math.sin(t * 7 + i * 2.1) * 3;
              c.save(); c.translate(d.bx, d.by + bob); c.scale(d.s, d.s);
              c.beginPath(); c.moveTo(0, -10); c.bezierCurveTo(7, 2, 6, 10, 0, 10); c.bezierCurveTo(-6, 10, -7, 2, 0, -10);
              c.fill(); c.stroke(); c.restore();
            }
          }
        }
        c.restore();
      });

      this.tex.needsUpdate = true;
    }
  }

  class SpriteDog {
    constructor(scene, size = 0.85) {
      this.S = 256;
      this.canvas = document.createElement("canvas");
      this.canvas.width = this.S; this.canvas.height = this.S;
      this.ctx = this.canvas.getContext("2d");
      this.art = document.createElement("canvas");
      this.art.width = this.S; this.art.height = this.S;
      this.mask = document.createElement("canvas");
      this.mask.width = this.S; this.mask.height = this.S;

      this.tex = new T.CanvasTexture(this.canvas);
      this.mat = new T.MeshLambertMaterial({ map: this.tex, alphaTest: 0.45, side: T.DoubleSide });
      const geo = new T.PlaneGeometry(size, size);
      geo.translate(0, size * 0.42, 0);
      this.mesh = new T.Mesh(geo, this.mat);
      this.mesh.castShadow = true;
      this.mesh.customDepthMaterial = new T.MeshDepthMaterial({
        depthPacking: T.RGBADepthPacking, map: this.tex, alphaTest: 0.45,
      });
      scene.add(this.mesh);
    }
    setTransform(x, y, z, rotY = 0) { this.mesh.position.set(x, y, z); this.mesh.rotation.y = rotY; }
    setVisible(v) { this.mesh.visible = v; }
    update(facing, walkPhase, t) {
      paintWithStickerBorder(this.ctx, this.art, this.mask, (c) => {
        c.scale(facing * 1.1, 1.1);
        c.lineCap = "round"; c.lineJoin = "round";
        const s1 = Math.sin(walkPhase) * 12, s2 = Math.sin(walkPhase + Math.PI) * 12;
        c.translate(0, -Math.abs(Math.sin(walkPhase)) * 4);
        c.strokeStyle = "#16141a"; c.lineWidth = 7;
        c.beginPath();
        c.moveTo(-20, 12); c.lineTo(-22 + s1, 38);
        c.moveTo(-10, 12); c.lineTo(-8 + s2, 38);
        c.moveTo(16, 12); c.lineTo(14 + s2, 38);
        c.moveTo(26, 12); c.lineTo(28 + s1, 38);
        c.stroke();
        const wag = Math.sin(t * 14) * 9;
        c.beginPath(); c.moveTo(-32, 0); c.quadraticCurveTo(-45, -12 + wag, -38, -22 + wag); c.stroke();
        c.fillStyle = "#362e32"; c.strokeStyle = "#16141a"; c.lineWidth = 5;
        roundRect(c, -34, -12, 66, 28, 13); c.fill(); c.stroke();
        c.beginPath(); c.arc(34, -14, 17, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = "#221c20";
        c.beginPath(); c.ellipse(25, -22, 6, 11, -0.35, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = "#ffffff"; c.beginPath(); c.arc(40, -17, 3, 0, Math.PI * 2); c.fill();
        c.strokeStyle = "#e8528e"; c.lineWidth = 5;
        c.beginPath(); c.moveTo(20, -2); c.lineTo(31, 5); c.stroke();
      });
      this.tex.needsUpdate = true;
    }
  }

  window.SpriteChar = SpriteChar;
  window.SpriteDog = SpriteDog;
})();
