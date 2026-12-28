/* -------------------------------------------------------------------------
   The avatar's skeleton. It cuts assets/avatar.png (430×479) into a head, a
   torso, two arms and two legs, and draws them bent at the elbows and knees.
   All coordinates below are pixels of that image. Angles are degrees: 0 is
   the drawing as it is, and a negative angle swings a limb to the right.
   ------------------------------------------------------------------------- */
const AVATAR = (() => {
  const W = 430, H = 479, PAD_X = 70, PAD_TOP = 130, PAD_BOTTOM = 20;
  const RAD = Math.PI / 180;
  const INK = '#11131C', SKIN = '#B87653';

  const HEAD = [[120, 0], [290, 0], [290, 80], [262, 104], [252, 122], [242, 138], [232, 146], [217, 148], [204, 145], [191, 138], [181, 130], [165, 121], [150, 108], [120, 90]];
  const ARM_L = [[158, 156], [140, 158], [122, 190], [106, 235], [106, 280], [116, 300], [116, 345], [152, 345], [159, 326], [157, 304], [152, 292], [151, 272], [155, 235], [160, 190]];
  const ARM_R = [[248, 156], [268, 158], [281, 184], [290, 228], [292, 270], [288, 292], [290, 336], [268, 340], [257, 335], [257, 300], [254, 290], [252, 262], [249, 222], [245, 186]];
  const LEG_L = [[158, 296], [208, 296], [208, 345], [204, 380], [204, 445], [185, 474], [125, 474], [125, 440], [138, 400], [146, 348], [158, 340]];
  const LEG_R = [[204, 296], [253, 296], [253, 334], [263, 342], [263, 385], [272, 410], [300, 440], [300, 462], [215, 462], [205, 440], [207, 380]];

  // Each limb runs from its pivot to its end and bends around the joints.
  const LIMBS = {
    armL: { shape: ARM_L, from: [141, 172], to: [138, 322], bend: [[238, 24]] },
    armR: { shape: ARM_R, from: [263, 172], to: [271, 318], bend: [[238, 24]] },
    legL: { shape: LEG_L, from: [181, 304], to: [168, 440], bend: [[368, 24], [426, 9]] },
    legR: { shape: LEG_R, from: [233, 304], to: [238, 430], bend: [[368, 24], [420, 9]] },
  };
  const JOINTS = ['armL', 'elbowL', 'armR', 'elbowR', 'legL', 'kneeL', 'legR', 'kneeR', 'head', 'lean'];

  const outline = points => {
    const path = new Path2D();
    points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    path.closePath();
    return path;
  };
  const layer = draw => {
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    draw(canvas.getContext('2d'));
    return canvas;
  };
  const cut = (img, points) => layer(c => { c.clip(outline(points)); c.drawImage(img, 0, 0); });

  function torso(img) {
    return layer(c => {
      c.drawImage(img, 0, 0);
      c.globalCompositeOperation = 'destination-out';
      [HEAD, ARM_L, ARM_R].forEach(p => c.fill(outline(p)));
      c.fillRect(0, 305, W, H); // the legs; the waist stays
      c.fillRect(0, 291, 158, H); c.fillRect(253, 291, W, H); // fingers beside the hips
      c.globalCompositeOperation = 'destination-over';
      c.fillStyle = SKIN; // neck behind the chin
      c.beginPath(); c.ellipse(208, 138, 21, 16, 0, 0, Math.PI * 2); c.fill();
      c.globalCompositeOperation = 'source-over';
      for (const [shape, x] of [[ARM_L, 143], [ARM_R, 262]]) { // round shoulders under the arms
        const ball = new Path2D();
        ball.arc(x, 175, 20, 0, Math.PI * 2);
        c.save(); c.clip(outline(shape)); c.clip(ball); c.drawImage(img, 0, 0); c.restore();
      }
      c.globalCompositeOperation = 'source-atop'; // jacket edges the arms used to hide
      c.strokeStyle = INK; c.lineWidth = 5;
      c.stroke(new Path2D('M247 194 L249 222 L252 262 L252 290 M161 194 L156 235 L152 272 L153 290 M158 290 V305 M253 290 V305'));
    });
  }

  const ease = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

  // Rows where a limb is cut: thin slices around each joint, one piece between.
  function sliceRows({ from, bend }) {
    const rows = [from[1]];
    for (const [joint, soft] of bend) for (let y = joint - soft; y <= joint + soft; y += 2) rows.push(y);
    return [...rows, H];
  }

  // Walk down a limb, turning a little more at every slice of a joint.
  function eachSlice(limb, angles, visit) {
    const { from: [x0, y0], to: [x1, y1], bend } = limb;
    const slope = (x1 - x0) / (y1 - y0);
    const rows = limb.rows ??= sliceRows(limb);
    let x = x0, y = y0;
    for (let i = 0; i < rows.length - 1; i++) {
      const row = rows[i], tall = rows[i + 1] - row;
      let a = angles[0];
      bend.forEach(([joint, soft], b) => { a += angles[b + 1] * ease((row + Math.min(tall, 2) / 2 - joint + soft) / (2 * soft)); });
      const cos = Math.cos(a * RAD), sin = Math.sin(a * RAD);
      visit(x, y, a * RAD, row, x0 + slope * (row - y0), tall);
      x += slope * tall * cos - tall * sin;
      y += slope * tall * sin + tall * cos;
    }
  }

  // Where the end of the limb (hand or ankle) is.
  function endOf(limb, angles) {
    const { from: [x0, y0], to: [x1, y1] } = limb;
    const slope = (x1 - x0) / (y1 - y0);
    let end;
    eachSlice(limb, angles, (x, y, a, row, cx, tall) => {
      if (y1 < row || y1 >= row + tall) return;
      const d = y1 - row;
      end = { x: x + slope * d * Math.cos(a) - d * Math.sin(a), y: y + slope * d * Math.sin(a) + d * Math.cos(a) };
    });
    return end;
  }

  function drawLimb(c, limb, angles) {
    const [x0, y0] = limb.from;
    const xs = limb.shape.map(p => p[0]), left = Math.min(...xs), wide = Math.max(...xs) - left;
    const top = Math.min(...limb.shape.map(p => p[1])), bottom = Math.max(...limb.shape.map(p => p[1]));
    c.save(); // the cap above the pivot
    c.translate(x0, y0); c.rotate(angles[0] * RAD);
    c.drawImage(limb.image, left, top, wide, y0 + 2 - top, left - x0, top - y0, wide, y0 + 2 - top);
    c.restore();
    eachSlice(limb, angles, (x, y, a, row, cx, tall) => {
      const h = Math.min(tall + 2, bottom - row);
      if (h <= 0) return;
      c.save();
      c.translate(x, y); c.rotate(a);
      c.drawImage(limb.image, left, row, wide, h, left - cx, 0, wide, h);
      c.restore();
    });
  }

  // A wooden chair seen from the side, standing where he sits down.
  // at: x moves it sideways, lift raises it off the roof.
  function drawChair(c, { x, lift }) {
    c.save();
    c.translate(x, -lift);
    const block = (left, top, wide, tall, colour) => {
      c.fillStyle = INK; c.fillRect(left - 4, top - 4, wide + 8, tall + 8);
      c.fillStyle = colour; c.fillRect(left, top, wide, tall);
    };
    block(152, 384, 10, 76, '#8A5A22'); block(238, 384, 10, 76, '#8A5A22'); // legs
    block(146, 254, 12, 120, '#B9782F'); // back
    block(146, 374, 108, 12, '#E0A24F'); // seat
    c.restore();
  }

  function create(canvas, img) {
    canvas.width = W + PAD_X * 2;
    canvas.height = H + PAD_TOP + PAD_BOTTOM;
    const c = canvas.getContext('2d');
    for (const limb of Object.values(LIMBS)) limb.image = cut(img, limb.shape);
    for (const [limb, x] of [[LIMBS.legL, 158], [LIMBS.legR, 253]]) { // trouser edges the hands used to hide
      const l = limb.image.getContext('2d');
      l.globalCompositeOperation = 'source-atop';
      l.strokeStyle = INK; l.lineWidth = 5;
      l.stroke(new Path2D(`M${x} 290 V342`));
    }
    const head = cut(img, HEAD), body = torso(img);
    const seat = cut(img, [[172, 290], [242, 290], [236, 326], [180, 326]]); // fills the gap between spread legs

    // Feet stay level, so the ankle undoes what the hip and knee did.
    const legAngles = (hip, knee) => [hip, knee, -(hip + knee) * .85];
    const drop = (limb, angles) => endOf(limb, angles).y - endOf(limb, [0, 0, 0]).y;

    // p: joint angles, plus lift (jump height), breath, blink, face (1 or -1) and chair.
    // Returns where his left hand is, so a prop can follow it.
    return p => {
      const left = legAngles(p.legL, p.kneeL), right = legAngles(p.legR, p.kneeR);
      const sink = -Math.max(drop(LIMBS.legL, left), drop(LIMBS.legR, right)); // keep the lower foot on the roof
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, canvas.width, canvas.height);
      c.translate(PAD_X + 205, PAD_TOP);
      c.scale(p.face, 1);
      c.translate(-205, 0);
      if (p.chair) drawChair(c, p.chair);
      c.translate(0, sink - p.lift);
      c.drawImage(seat, 0, 0);
      drawLimb(c, LIMBS.legL, left);
      drawLimb(c, LIMBS.legR, right);

      c.translate(205, 304); c.rotate(p.lean * RAD); c.scale(1, 1 + p.breath); c.translate(-205, -304);
      c.drawImage(body, 0, 0);
      c.save();
      c.translate(207, 146); c.rotate(p.head * RAD); c.translate(-207, -146);
      c.drawImage(head, 0, 0);
      if (p.blink) {
        c.fillStyle = SKIN; c.fillRect(192, 85, 25, 17); c.fillRect(233, 85, 15, 17);
        c.fillStyle = INK; c.fillRect(193, 95, 23, 3); c.fillRect(234, 95, 13, 3);
      }
      c.restore();
      drawLimb(c, LIMBS.armL, [p.armL, p.elbowL]);
      drawLimb(c, LIMBS.armR, [p.armR, p.elbowR]);

      const hand = endOf(LIMBS.armR, [p.armR, p.elbowR]);
      const at = c.getTransform().transformPoint(new DOMPoint(hand.x, hand.y));
      return { x: (at.x - PAD_X) / W * 100, y: (at.y - PAD_TOP) / H * 100 };
    };
  }

  /* ---- What he does. Every action returns target angles for time t (seconds);
          springs carry the joints there, so nothing starts or stops dead.
          `on` fades from 1 to 0 at the end, which leaves him holding the pose. ---- */
  const wave = (t, hz) => Math.sin(t * hz * Math.PI * 2);
  const crouch = a => ({ legL: -a, kneeL: a * 2, legR: -a, kneeR: a * 2 });

  const ACTIONS = {
    idle: () => ({ armL: 3, armR: -3, elbowR: -6 }),
    wave: (t, on) => ({
      armR: -112, elbowR: -52 + 24 * on * wave(t, 1.7), armL: 5, elbowL: -8,
      head: 5 + 1.5 * on * wave(t, .85), lean: -2,
    }),
    coding: (t, on) => ({
      armL: 14, elbowL: -72 + 5 * on * wave(t, 3.1), armR: -14, elbowR: 74 + 5 * on * wave(t + .13, 3.7),
      head: 6 + 2.5 * on * Math.max(0, wave(t, .6)), lean: 1,
    }),
    coffee: (t, on) => { // hold it, take one sip, hold it
      const sip = ease((t - .7) / .5) * (1 - ease((t - 2) / .5)) * Math.min(1, on * 2);
      return { armR: -14 - 26 * sip, elbowR: -98 - 50 * sip, armL: 6, elbowL: -14, head: 2 + 5 * sip, lean: -1 - 2 * sip };
    },
    victory: (t, on) => { // two jumps: crouch, spring, land
      const beat = (t - .15) / .85, n = Math.floor(beat), b = beat - n, live = beat >= 0 && n < 2;
      const air = live ? Math.max(0, Math.min(1, (b - .3) / .5)) : 0;
      const bent = live ? (b < .3 ? 24 * Math.sin(b / .3 * Math.PI * .75) : air < 1 ? 7 : 20 * (1 - b) / .2) : 0;
      return {
        ...crouch(bent), lift: 4 * air * (1 - air) * 62,
        armR: -158 + 10 * on * wave(t, 1.2), elbowR: -10, armL: 142 - 10 * on * wave(t, 1.2), elbowL: 18, head: -4,
      };
    },
    powerup: (t, on) => { // flexes both arms, twice
      const flex = on * Math.max(0, wave(t - .3, .75));
      return { ...crouch(3 + 5 * flex), armR: -76 - 10 * flex, elbowR: -84 - 26 * flex, armL: 76 + 10 * flex, elbowL: 84 + 26 * flex, head: 3 * flex };
    },
  };

  // The last ledge: he brings a chair, puts it down, sits, waves and rests.
  const CARRY = { x: -66, lift: 26 };
  ACTIONS.sit = (t, on) => {
    const place = ease((t - .15) / .45), sit = ease((t - .6) / .55), hi = ease((t - 1.2) / .3) * on;
    return {
      legL: -80 * sit, kneeL: 80 * sit, legR: -76 * sit, kneeR: 78 * sit,
      armL: 14 * (1 - place) - 12 * sit, elbowL: -10 - 34 * sit,
      armR: -6 - 12 * sit - 92 * hi, elbowR: -10 - 14 * sit - 30 * hi + 24 * hi * wave(t, 1.7),
      head: 5 * hi, lean: 13 * Math.sin(Math.PI * sit) - 3 * sit,
      chair: { x: CARRY.x * (1 - place), lift: CARRY.lift * (1 - place) },
    };
  };

  // One full stride moves him about 300 image pixels, so the feet do not slide.
  const STRIDE = 300;
  function walk(phase) {
    const s = Math.sin(phase), k = Math.cos(phase);
    return {
      legL: -26 * s, kneeL: 8 + 42 * Math.max(0, k), legR: 26 * s, kneeR: 8 + 42 * Math.max(0, -k),
      armL: 5 + 18 * s, elbowL: -22 - 10 * s, armR: -6 - 18 * s, elbowR: -22 + 10 * s, lean: 4, head: -2 + 1.5 * Math.cos(phase * 2),
    };
  }

  return { create, ACTIONS, CARRY, JOINTS, walk, STRIDE, ease, SPRITE_HEIGHT: H };
})();
