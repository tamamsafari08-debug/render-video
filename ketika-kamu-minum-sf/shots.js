// ---------- 16 dynamic stick-figure shots synced to kutukan_air_pov_saya_v2.wav ----------
const SHOTS = [];

function cam(ctx, zoom, cx = 540, cy = 960, dx = 0, dy = 0) {
  ctx.translate(cx + dx, cy + dy);
  ctx.scale(zoom, zoom);
  ctx.translate(-cx, -cy);
}

// SHOT 1 (0.00 - 2.05): Prone on wet pebbles by canyon river, lips touching shallow water
SHOTS.push({
  start: 0.00, end: 2.05, tr: 'cut',
  draw(ctx, lt, t) {
    const [sx, sy] = shake(t, 4, .8);
    cam(ctx, lerp(1.02, 1.12, ease(lt / 2.05)), 540, 1050, sx, sy);
    drawRiverCanyon(ctx, t);
    const dip = ease(inv(0.2, 1.65, lt));
    drawStick(ctx, {
      ...HERO_STYLE, x: 700, y: 1260, s: 560, flip: -1,
      lean: lerp(0.85, 1.18, dip), headTilt: lerp(0.2, 0.35, dip),
      legs: { L: [-.55, .95], R: [-.45, .85] },
      arms: { L: { ik: [.26, -.05], bend: -1 }, R: { ik: [.34, -.02], bend: -1 } },
      face: { eyes: dip > .6 ? 'happy' : 'normal', mouth: dip > .6 ? 'o' : 'flat', turn: -.35, look: [-.5, .4] },
    });
    sweat(ctx, 510, 960 + Math.sin(t * 7) * 5, 18);
  }
});

// SHOT 2 (2.05 - 6.90): Teleported onto scorching yellow dunes, spitting dry sand & looking around
SHOTS.push({
  start: 2.05, end: 6.90, tr: 'whip',
  draw(ctx, lt, t) {
    const imp = lt < .5 ? (1 - lt / .5) * 26 : 0;
    const [sx, sy] = shake(t, 4 + imp, imp ? 3 : .8);
    cam(ctx, lerp(1.14, 1.02, ease(lt / 4.85)), 540, 1080, sx, sy);
    drawDesert(ctx, t, 1.2);
    const spit = inv(2.0, 2.5, lt);
    const lookTurn = lt > 3.6 ? Math.sin((lt - 3.6) * 4.5) * .65 : -.35;
    drawStick(ctx, {
      ...HERO_STYLE, x: 600, y: 1280, s: 560, flip: -1,
      lean: lerp(.45, .25, inv(2.8, 3.8, lt)),
      legs: { L: [-.75, 1.45], R: [-.65, 1.35] },
      arms: { L: { ik: [.22, -.02], bend: -1 }, R: { ik: [.30, -.04], bend: -1 } },
      face: { eyes: 'wide', mouth: spit > .2 && lt < 3.6 ? 'o' : 'frown', browUp: .7, browAng: -.25, turn: lookTurn },
    });
    if (lt < .35) burst(ctx, 560, 1180, 190 * (1 - lt / .35), 11, '#ffe066', 3);
    if (spit > .05 && lt < 3.9) {
      for (let i = 0; i < 4; i++) {
        const u = (lt * 1.4 + i * .25) % 1;
        puff(ctx, lerp(440, 140, u), lerp(970, 1060, u) + u * u * 80, lerp(38, 72, u), t, '#e8b45a', i + 5, (1 - u) * .9);
      }
    }
    sweat(ctx, 680, 880 + Math.sin(t * 9) * 5, 20);
  }
});

// SHOT 3 (6.90 - 10.95): Kneeling at rocky stream, cupping hands & scooping clear water to lips
SHOTS.push({
  start: 6.90, end: 10.95, tr: 'cut',
  draw(ctx, lt, t) {
    const [sx, sy] = shake(t, 4, .7);
    cam(ctx, lerp(1.03, 1.12, ease(lt / 4.05)), 540, 1080, sx, sy);
    drawRiverCanyon(ctx, t);
    const scoop = ease(inv(1.8, 3.3, lt));
    drawStick(ctx, {
      ...HERO_STYLE, x: 670, y: 1270, s: 560, flip: -1,
      lean: lerp(.52, .16, scoop),
      legs: { L: [-.78, 1.48], R: [-.68, 1.38] },
      arms: {
        L: { ik: [lerp(.32, .14, scoop), lerp(-.06, -.66, scoop)], bend: -1 },
        R: { ik: [lerp(.36, .18, scoop), lerp(-.08, -.64, scoop)], bend: -1 },
      },
      face: { eyes: 'normal', mouth: scoop > .6 ? 'o' : 'flat', browAng: -.2, turn: -.35, look: [-.4, .2] },
      prop(ctx, k, h) {
        if (k !== 'R') return;
        ellipse(ctx, h[0] + .02, h[1] - .015, .048, .022); fillStroke(ctx, '#72d4ff', .008);
      }
    });
  }
});

// SHOT 4 (10.95 - 15.20): Back kneeling in desert, dry sand puffing from empty hands!
SHOTS.push({
  start: 10.95, end: 15.20, tr: 'whip',
  draw(ctx, lt, t) {
    const imp = lt < .4 ? (1 - lt / .4) * 22 : 0;
    const [sx, sy] = shake(t, 4 + imp, imp ? 3 : .8);
    cam(ctx, lerp(1.12, 1.0, ease(lt / 4.25)), 540, 1100, sx, sy);
    drawDesert(ctx, t, 1.4);
    drawStick(ctx, {
      ...HERO_STYLE, x: 560, y: 1290, s: 560, flip: -1,
      lean: lerp(.35, .58, ease(inv(1.0, 2.8, lt))),
      legs: { L: [-.8, 1.5], R: [-.7, 1.4] },
      arms: { L: { ik: [.22, -.42], bend: -1 }, R: { ik: [.28, -.40], bend: -1 } },
      face: { eyes: 'squint', mouth: 'frown', browAng: -.3, turn: -.3 },
    });
    for (let i = 0; i < 3; i++) {
      const u = (lt * 1.1 + i * .33) % 1;
      puff(ctx, 410 - u * 110, 1040 + u * 160, lerp(30, 62, u), t, '#ecc170', i + 20, (1 - u) * .85);
    }
    if (lt < .3) burst(ctx, 540, 1140, 170 * (1 - lt / .3), 9, '#ffd23a', 8);
  }
});

// SHOT 5 (15.20 - 18.80): Dusty shirt, torn jeans knee — resists river and walks straight across!
SHOTS.push({
  start: 15.20, end: 18.80, tr: 'whip',
  draw(ctx, lt, t) {
    const [sx, sy] = shake(t, 4, .8);
    cam(ctx, lerp(1.02, 1.08, lt / 3.6), 540, 1080, sx, sy);
    drawRiverCanyon(ctx, t);
    const step = inv(1.1, 3.5, lt);
    const hx = lerp(740, 260, ease(step));
    const wp = step > 0 ? lt * 7.5 : 0;
    drawStick(ctx, {
      ...HERO_STYLE, cols: ['#878a8f', '#878a8f'], tornKnee: true,
      x: hx, y: 1270, s: 520, flip: -1,
      lean: .12, bob: step > 0 ? -Math.abs(Math.sin(wp)) * .03 : 0,
      legs: step > 0 ? { L: [Math.sin(wp) * .45, -.2], R: [-Math.sin(wp) * .45, -.2] } : { L: [.12, -.05], R: [.12, -.05] },
      arms: { L: [Math.sin(wp) * .4, -.15], R: [-Math.sin(wp) * .4, -.15] },
      face: { eyes: 'normal', mouth: 'flat', browAng: .22, turn: -.35 },
    });
    // Splash droplets on sneakers when wading across stream
    if (hx < 600) {
      for (let i = 0; i < 5; i++) {
        const u = (t * 2.4 + i * .2) % 1;
        circle(ctx, hx + (i - 2) * 28, 1265 - Math.sin(u * Math.PI) * 55, 8);
        fillStroke(ctx, '#9ce4ff', 3);
      }
    }
  }
});

// SHOT 6 (18.80 - 21.40): Hitchhiking on desert highway -> inside car with glasses & plaid flannel driver!
SHOTS.push({
  start: 18.80, end: 21.40, tr: 'whip',
  draw(ctx, lt, t) {
    const [sx, sy] = shake(t, 4, 1.1);
    if (lt < 1.15) {
      cam(ctx, lerp(1.02, 1.09, lt / 1.15), 540, 1100, sx, sy);
      drawHighway(ctx, t);
      drawStick(ctx, {
        ...HERO_STYLE, tornKnee: true, x: 340, y: 1270, s: 470, flip: 1,
        arms: { L: [.3, -.1], R: { ik: [.34, -.64], bend: 1 } },
        face: { eyes: 'normal', mouth: 'smile', turn: .35 },
      });
      drawWhiteSedan(ctx, lerp(1280, 690, easeOut(lt / 1.15)), 1355, 1.25);
    } else {
      cam(ctx, 1.04, 540, 960, sx * .7, sy * .7);
      drawCarCabin(ctx, t);
      // Young driver in glasses & plaid flannel shirt glancing awkwardly right
      drawStick(ctx, {
        ...DRIVER_STYLE, x: 300, y: 1470, s: 640, flip: 1, shadow: false,
        arms: { L: { ik: [-.16, -.46], bend: 1 }, R: { ik: [.16, -.46], bend: 1 } },
        face: { eyes: 'normal', mouth: 'flat', look: [.75, 0], turn: .25, browUp: .4 },
      });
      // Exhausted hero in passenger seat
      drawStick(ctx, {
        ...HERO_STYLE, tornKnee: true, x: 775, y: 1485, s: 620, flip: -1, shadow: false,
        lean: -.08, face: { eyes: 'half', mouth: 'flat', turn: -.2 },
      });
    }
  }
});

// SHOT 7 (21.40 - 23.30): Collapsing on cream sofa -> hearing "tik... tik..." dripping faucet!
SHOTS.push({
  start: 21.40, end: 23.30, tr: 'whip',
  draw(ctx, lt, t) {
    const [sx, sy] = shake(t, 3, .6);
    cam(ctx, lerp(1.02, 1.08, lt / 1.9), 540, 1080, sx, sy);
    drawLivingRoom(ctx);
    drawStick(ctx, {
      ...HERO_STYLE, tornKnee: true, x: 640, y: 1265, s: 520, flip: -1,
      lean: -.22, legs: { L: [.65, -.55], R: [.72, -.52] },
      face: { eyes: lt > .9 ? 'wide' : 'half', mouth: lt > .9 ? 'o' : 'flat', look: [.5, -.2] },
    });
    // Glowing cartoon sound-drop bubble ("tik...")
    if (lt > .7) {
      const p = (lt * 1.4) % 1;
      circle(ctx, 880, 740, lerp(18, 95, p));
      ctx.strokeStyle = `rgba(140,224,255,${1 - p})`; ctx.lineWidth = 6; ctx.stroke();
      sweat(ctx, 880, 740 + Math.sin(t * 8) * 8, 34);
    }
  }
});

// SHOT 8 (23.30 - 25.30): Warm kitchen, granite counter, pouring ice water into stemmed glass & resting head!
SHOTS.push({
  start: 23.30, end: 25.30, tr: 'cut',
  draw(ctx, lt, t) {
    const [sx, sy] = shake(t, 3, .7);
    cam(ctx, lerp(1.02, 1.08, lt / 2.0), 540, 1040, sx, sy);
    drawKitchen(ctx, t, true, lerp(.2, .88, ease(inv(.1, 1.3, lt))), -1);
    const rest = ease(inv(1.2, 1.85, lt));
    drawStick(ctx, {
      ...HERO_STYLE, x: 340, y: 1310, s: 560, flip: 1, shadow: false,
      lean: lerp(.12, .52, rest), headTilt: lerp(0, .28, rest),
      arms: { L: { ik: [.16, -.35], bend: 1 }, R: { ik: [lerp(.34, .22, rest), lerp(-.58, -.32, rest)], bend: 1 } },
      face: { eyes: 'normal', mouth: 'flat', browAng: -.25, turn: .35, look: [.6, .1] },
    });
    if (lt < 1.25) line(ctx, 565, 960, 725, 1020, 12, '#7ad8ff');
  }
});

// SHOT 9 (25.30 - 29.10): Close-up! Trembling finger dips into ice glass, drops ONE drop to lips, eyes squeezed tight!
SHOTS.push({
  start: 25.30, end: 29.10, tr: 'cut',
  draw(ctx, lt, t) {
    const toMouth = ease(inv(1.5, 2.7, lt));
    const wait = lt > 2.6;
    const [sx, sy] = shake(t, wait ? 7 : 5, 3.2);
    cam(ctx, lerp(1.10, 1.22, lt / 3.8), 520, 1020, sx, sy);
    drawKitchen(ctx, t, true, .88, toMouth < .3 ? lt : -1);
    drawStick(ctx, {
      ...HERO_STYLE, x: 350, y: 1330, s: 600, flip: 1, shadow: false,
      lean: lerp(.24, .06, toMouth),
      arms: {
        L: { ik: [.14, -.34], bend: 1 },
        R: { ik: [lerp(.58, .12, toMouth), lerp(-.54, -.74, toMouth)], bend: 1 },
      },
      face: {
        eyes: wait ? 'squint' : 'wide', mouth: wait ? 'flat' : 'frown',
        browUp: .8, browAng: -.3, turn: .35, look: [.45, .15],
      },
    });
    if (toMouth > .1 && toMouth < .95) sweat(ctx, lerp(695, 430, toMouth), lerp(1010, 895, toMouth), 18);
    sweat(ctx, 225, 840 + Math.sin(t * 10) * 6, 20);
  }
});

// SHOT 10 (29.10 - 34.80): Opens eyes — nothing happened! Grabs stemmed glass & gulps it all down!
SHOTS.push({
  start: 29.10, end: 34.80, tr: 'whip',
  draw(ctx, lt, t) {
    const [sx, sy] = shake(t, 4, .8);
    const gulp = ease(inv(1.9, 2.9, lt));
    const drain = 1 - inv(2.7, 5.2, lt);
    cam(ctx, lerp(1.16, 1.04, lt / 5.7), 500, 1020, sx, sy);
    drawKitchen(ctx, t, gulp < .05, .88, -1);
    drawStick(ctx, {
      ...HERO_STYLE, x: 470, y: 1330, s: 600, flip: 1, shadow: false,
      lean: lerp(0, -.16, gulp), headTilt: lerp(0, -.32, gulp),
      arms: {
        L: { ik: [lerp(-.12, .12, gulp), lerp(-.35, -.74, gulp)], bend: 1 },
        R: { ik: [lerp(.25, .16, gulp), lerp(-.40, -.76, gulp)], bend: 1 },
      },
      face: { eyes: gulp > .4 ? 'happy' : 'wide', mouth: gulp > .4 ? 'o' : 'grin', browUp: .5, turn: .25 },
      prop(ctx, k, h) {
        if (k !== 'R' || gulp < .05) return;
        ctx.save(); ctx.translate(h[0] + .03, h[1] - .03); ctx.rotate(-gulp * 1.15);
        rrect(ctx, -.045, -.08, .09, .14, .02); fillStroke(ctx, 'rgba(130,218,255,.78)', .012);
        ctx.restore();
      }
    });
    if (gulp > .5 && drain > .1) {
      sweat(ctx, 545, 920 + ((t * 160) % 90), 14);
    }
  }
});

// SHOT 11 (34.80 - 38.45): Laughing joyfully, runs past brown iron gate & leaps high into blue pool!
SHOTS.push({
  start: 34.80, end: 38.45, tr: 'cut',
  draw(ctx, lt, t) {
    const [sx, sy] = shake(t, 5, 1.0);
    const u = clamp(lt / 3.65);
    cam(ctx, lerp(1.02, 1.12, u), 540, 1080, sx, sy);
    drawPoolYard(ctx, t, 0);
    const dx = lerp(210, 560, easeOut(u));
    const dy = lerp(740, 1140, u) - Math.sin(u * Math.PI) * 320;
    drawStick(ctx, {
      ...HERO_STYLE, x: dx, y: dy, s: 470, flip: 1, shadow: false,
      lean: lerp(.25, 1.25, u),
      legs: { L: [-.5, .4], R: [-.35, .3] },
      arms: { L: { ik: [.26, -.74], bend: 1 }, R: { ik: [.32, -.72], bend: 1 } },
      face: { eyes: 'happy', mouth: 'grin', turn: .3 },
    });
  }
});

// SHOT 12 (38.45 - 42.65): 1 second of cool blue water bubbles -> BANG! Slammed back onto desert!
SHOTS.push({
  start: 38.45, end: 42.65, tr: 'whip',
  draw(ctx, lt, t) {
    if (lt < 1.85) {
      const vu = ease(inv(.4, 1.8, lt));
      const [sx, sy] = shake(t, 5 + vu * 18, 2.8);
      cam(ctx, lerp(1.08, 1.25, vu), 540, 1160, sx, sy);
      drawPoolYard(ctx, t, vu);
      drawStick(ctx, {
        ...HERO_STYLE, x: 540, y: lerp(1160, 1240, vu), s: lerp(460, 220, vu * vu),
        lean: lt * 5, shadow: false,
        face: { eyes: 'wide', mouth: 'o', browUp: .8 },
      });
      if (lt < .45) burst(ctx, 540, 1140, 240 * (1 - lt / .45), 12, '#a8ecff', 14);
    } else {
      const dlt = lt - 1.85;
      const imp = dlt < .45 ? (1 - dlt / .45) * 28 : 0;
      const [sx, sy] = shake(t, 4 + imp, imp ? 3.5 : .9);
      cam(ctx, lerp(1.12, 1.02, dlt / 2.35), 540, 1120, sx, sy);
      drawDesert(ctx, t, 1.5);
      drawStick(ctx, {
        ...HERO_STYLE, x: 540, y: lerp(860, 1300, easeOut(inv(0, .5, dlt))), s: 540, flip: 1,
        lean: .65, legs: { L: [-.75, 1.3], R: [-.65, 1.2] },
        face: { eyes: 'spiral', mouth: 'frown', t },
      });
      if (dlt < .35) burst(ctx, 540, 1260, 210 * (1 - dlt / .35), 11, '#ffd23a', 19);
    }
  }
});

// SHOT 13 (42.65 - 47.55): Golden-hour city street! Slumped against cream brick wall, white sedan passes -> realization!
SHOTS.push({
  start: 42.65, end: 47.55, tr: 'cut',
  draw(ctx, lt, t) {
    const [sx, sy] = shake(t, 3, .6);
    cam(ctx, lerp(1.02, 1.10, lt / 4.9), 420, 1140, sx, sy);
    drawCityStreet(ctx, t, false);
    if (lt < 2.4) drawWhiteSedan(ctx, lerp(1280, 660, lt / 2.4), 1410, .82);
    const realize = lt > 2.5;
    drawStick(ctx, {
      ...HERO_STYLE, cols: ['#8d9096', '#8d9096'], tornKnee: true,
      x: 300, y: 1355, s: 520, flip: 1, lean: -.14,
      legs: { L: [.85, -.95], R: [.98, -.88] },
      arms: { L: [.22, -.1], R: [.28, -.15] },
      face: { eyes: realize ? 'wide' : 'half', mouth: realize ? 'o' : 'flat', browUp: realize ? .7 : 0, turn: .3 },
    });
    if (realize && lt < 3.6) star5(ctx, 300, 880, 38 * backOut(inv(2.5, 2.8, lt)), t * 3);
  }
});

// SHOT 14 (47.55 - 51.55): Sepia flashback — poor man begs for water & past hero coldly refuses!
SHOTS.push({
  start: 47.55, end: 51.55, tr: 'whip',
  draw(ctx, lt, t) {
    const [sx, sy] = shake(t, 3, .7);
    cam(ctx, lerp(1.03, 1.09, lt / 4.0), 540, 1120, sx, sy);
    drawCityStreet(ctx, t, true);
    drawStick(ctx, {
      ...POOR_STYLE, x: 330, y: 1340, s: 510, flip: 1, lean: .24,
      legs: { L: [-.75, 1.4], R: [-.65, 1.3] },
      arms: { L: { ik: [.30, -.42], bend: 1 }, R: { ik: [.36, -.46], bend: 1 } },
      face: { eyes: 'normal', mouth: 'frown', browAng: -.3, turn: .35 },
    });
    const ref = ease(inv(2.0, 3.0, lt));
    drawStick(ctx, {
      ...HERO_STYLE, x: lerp(700, 820, ref), y: 1310, s: 520, flip: ref > .55 ? 1 : -1,
      arms: { L: [.3, -.1], R: { ik: [.32, -.56], bend: 1 } },
      face: { eyes: 'smug', mouth: 'frown', browAng: .32, turn: ref > .55 ? .3 : -.35 },
    });
    rrect(ctx, 370, 130, 340, 58, 29); fillStroke(ctx, 'rgba(30,22,16,.75)', 4);
    text(ctx, 'ingatan lalu', 540, 159, 30, '#ffd24c', INK, 0, 'Poppins', 700);
  }
});

// SHOT 15 (51.55 - 58.80): Woman in black shades, pink jacket & dark dog walks past & ignores begging hero!
SHOTS.push({
  start: 51.55, end: 58.80, tr: 'cut',
  draw(ctx, lt, t) {
    const [sx, sy] = shake(t, 3, .7);
    const u = clamp(lt / 7.25);
    cam(ctx, lerp(1.03, 1.09, u), 540, 1140, sx, sy);
    drawCityStreet(ctx, t, false);
    const beg = ease(inv(3.2, 4.0, lt)) * (1 - ease(inv(6.2, 7.0, lt)));
    drawStick(ctx, {
      ...HERO_STYLE, cols: ['#8d9096', '#8d9096'], tornKnee: true,
      x: 280, y: 1355, s: 510, flip: 1, lean: lerp(-.14, .12, beg),
      legs: { L: [.85, -.95], R: [.98, -.88] },
      arms: { L: [.22, -.1], R: beg > .05 ? { ik: [.42, -.64], bend: 1 } : [.28, -.15] },
      face: { eyes: 'normal', mouth: 'frown', browAng: -.3, turn: .35 },
    });

    const wx = lerp(920, 590, u);
    const dx = wx - 175;
    const wp = lt * 7.2;
    line(ctx, wx - 56, 1160, dx + 24, 1340, 5);
    drawDarkDog(ctx, dx, 1365, 1.25, -1, lt * 9, t);
    drawStick(ctx, {
      ...WOMAN_STYLE, x: wx, y: 1330, s: 490, flip: -1,
      bob: -Math.abs(Math.sin(wp)) * .03,
      legs: { L: [Math.sin(wp) * .42, -.18], R: [-Math.sin(wp) * .42, -.18] },
      arms: { L: [-Math.sin(wp) * .3, -.1], R: { ik: [.16, -.32], bend: -1 } },
      face: { eyes: 'normal', mouth: 'flat', turn: -.3 },
    });
  }
});

// SHOT 16 (58.80 - 64.50): Slow push-in on hero's wide relieved smile as golden curse shifts to her!
SHOTS.push({
  start: 58.80, end: 64.50, tr: 'cut',
  draw(ctx, lt, t) {
    const u = clamp(lt / 5.7);
    const [sx, sy] = shake(t, 3, .6);
    cam(ctx, lerp(1.06, 1.26, ease(u)), 340, 1100, sx, sy);
    drawCityStreet(ctx, t, false);

    const wx = lerp(590, 770, u), dx = wx + 150, wp = lt * 6.8;
    line(ctx, wx + 52, 1160, dx - 22, 1340, 5);
    drawDarkDog(ctx, dx, 1365, 1.2, 1, lt * 8.5, t);
    drawStick(ctx, {
      ...WOMAN_STYLE, x: wx, y: 1330, s: 480, flip: 1,
      bob: -Math.abs(Math.sin(wp)) * .03,
      legs: { L: [Math.sin(wp) * .4, -.18], R: [-Math.sin(wp) * .4, -.18] },
      arms: { L: [-Math.sin(wp) * .3, -.1], R: { ik: [.16, -.32], bend: -1 } },
      face: { eyes: 'normal', mouth: 'flat', turn: .3 },
    });

    const smile = ease(inv(.2, 1.5, lt));
    drawStick(ctx, {
      ...HERO_STYLE, cols: ['#8d9096', '#8d9096'], tornKnee: true,
      x: 280, y: 1355, s: 520, flip: 1, lean: -.14,
      legs: { L: [.85, -.95], R: [.98, -.88] },
      face: { eyes: smile > .6 ? 'happy' : 'smug', mouth: smile > .5 ? 'grin' : 'smirk', turn: .32 },
    });

    // Golden sand-curse sparks drifting from hero onto the woman!
    for (let i = 0; i < 24; i++) {
      const pu = (lt * .45 + i / 24) % 1;
      const px = lerp(310, wx, pu);
      const py = lerp(1040, 1080, pu) - Math.sin(pu * Math.PI) * 140 + Math.sin(pu * 12 + i) * 18;
      circle(ctx, px, py, lerp(4, 10, Math.sin(pu * Math.PI)));
      ctx.fillStyle = `rgba(255,212,92,${(Math.sin(pu * Math.PI) * .9).toFixed(3)})`;
      ctx.fill();
    }
  }
});
