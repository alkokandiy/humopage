/**
 * HUMO-01, built from primitives.
 *
 * There is no exported CAD model to load, so the car is modelled here from
 * the team's renders: a lofted monocoque and sidepods, NACA-section wings,
 * lathed tyres, double-wishbone suspension, two roll hoops and a driver.
 * Units are metres and the proportions are a Formula Student car's -- about
 * 2.9 m long, 1.55 m wheelbase, 1.2 m track, 13-inch wheels.
 *
 * Axes: +x is forward, +y up, +z to the car's left.
 *
 * Returns { car, frontPivots, spinners } so the scene can steer the front
 * wheels and turn all four.
 */
import * as THREE from 'three';

/* ---------------------------------------------------------------- shapes */

// 1-D Catmull-Rom, for smoothing a handful of key sections into a hull.
function cr(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

/**
 * Loft a hull through key cross-sections. Each section is a superellipse in
 * the y-z plane: { x, w (half width), yb (bottom), yt (top), zc (centre) }.
 * Material groups: 0 = skin, 1 = front cap, 2 = rear cap.
 */
function loft(keys, { ring = 44, steps = 10, n = 3.2 } = {}) {
  const P = ['x', 'w', 'yb', 'yt', 'zc'];
  const secs = [];
  for (let i = 0; i < keys.length - 1; i += 1) {
    const k0 = keys[Math.max(0, i - 1)];
    const k1 = keys[i];
    const k2 = keys[i + 1];
    const k3 = keys[Math.min(keys.length - 1, i + 2)];
    for (let s = 0; s < steps; s += 1) {
      const t = s / steps;
      const o = {};
      P.forEach((p) => {
        o[p] = cr(k0[p] ?? 0, k1[p] ?? 0, k2[p] ?? 0, k3[p] ?? 0, t);
      });
      secs.push(o);
    }
  }
  secs.push({ zc: 0, ...keys[keys.length - 1] });

  const pos = [];
  const idx = [];
  const e = 2 / n;
  const ringPts = (s) => {
    const mid = (s.yb + s.yt) / 2;
    const hh = (s.yt - s.yb) / 2;
    const pts = [];
    for (let j = 0; j < ring; j += 1) {
      const th = (j / ring) * Math.PI * 2;
      const c = Math.cos(th);
      const sn = Math.sin(th);
      pts.push([s.x, mid + hh * Math.sign(sn) * Math.abs(sn) ** e, (s.zc || 0) + s.w * Math.sign(c) * Math.abs(c) ** e]);
    }
    return pts;
  };

  secs.forEach((s) => ringPts(s).forEach((p) => pos.push(...p)));
  for (let k = 0; k < secs.length - 1; k += 1) {
    for (let j = 0; j < ring; j += 1) {
      const a = k * ring + j;
      const b = k * ring + ((j + 1) % ring);
      const c = (k + 1) * ring + j;
      const d = (k + 1) * ring + ((j + 1) % ring);
      idx.push(a, c, b, b, c, d);
    }
  }
  const skinCount = idx.length;

  // Caps get their own vertices so the edge stays crisp instead of being
  // smoothed into the skin.
  const cap = (s, flip) => {
    const base = pos.length / 3;
    const pts = ringPts(s);
    pts.forEach((p) => pos.push(...p));
    const cIdx = pos.length / 3;
    pos.push(s.x, (s.yb + s.yt) / 2, s.zc || 0);
    for (let j = 0; j < ring; j += 1) {
      const a = base + j;
      const b = base + ((j + 1) % ring);
      if (flip) idx.push(cIdx, b, a);
      else idx.push(cIdx, a, b);
    }
  };
  cap(secs[0], true);
  const rearStart = idx.length;
  cap(secs[secs.length - 1], false);

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.addGroup(0, skinCount, 0);
  g.addGroup(skinCount, rearStart - skinCount, 2);
  g.addGroup(rearStart, idx.length - rearStart, 1);
  g.computeVertexNormals();
  return g;
}

/** An inverted NACA 4-digit section, extruded across the span. */
function wing(chord, span, { m = 0.05, p = 0.4, t = 0.12 } = {}) {
  const N = 26;
  const up = [];
  const lo = [];
  for (let i = 0; i <= N; i += 1) {
    const x = 0.5 * (1 - Math.cos((i / N) * Math.PI)); // cosine spacing
    const yt = 5 * t * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
    const yc = x < p ? (m / (p * p)) * (2 * p * x - x * x) : (m / (1 - p) ** 2) * (1 - 2 * p + 2 * p * x - x * x);
    // Inverted: a racing wing makes downforce, so the camber points down.
    up.push([-x * chord, -(yc - yt) * chord]);
    lo.push([-x * chord, -(yc + yt) * chord]);
  }
  const shape = new THREE.Shape();
  shape.moveTo(up[0][0], up[0][1]);
  up.slice(1).forEach(([x, y]) => shape.lineTo(x, y));
  lo.reverse().forEach(([x, y]) => shape.lineTo(x, y));
  const g = new THREE.ExtrudeGeometry(shape, { depth: span, bevelEnabled: false, curveSegments: 4 });
  g.translate(0, 0, -span / 2);
  return g;
}

function rod(a, b, r, mat) {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const len = A.distanceTo(B);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), mat);
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  return m;
}

function tube(points, r, mat, seg = 64) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return new THREE.Mesh(new THREE.TubeGeometry(curve, seg, r, 10, false), mat);
}

/* ------------------------------------------------------------- textures */

function carbonTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#121418';
  x.fillRect(0, 0, 128, 128);
  // 2x2 twill: tows step one cell per row, alternating direction.
  const s = 8;
  for (let row = 0; row < 16; row += 1) {
    for (let col = 0; col < 16; col += 1) {
      const warp = (col + row) % 4 < 2;
      const g = x.createLinearGradient(col * s, row * s, warp ? col * s + s : col * s, warp ? row * s : row * s + s);
      g.addColorStop(0, warp ? '#1c1f25' : '#15171c');
      g.addColorStop(0.5, warp ? '#262a31' : '#1a1d22');
      g.addColorStop(1, warp ? '#1c1f25' : '#15171c');
      x.fillStyle = g;
      x.fillRect(col * s, row * s, s, s);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 6);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function numberTexture(text = '44') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const x = c.getContext('2d');
  x.font = 'italic 800 140px Archivo, Arial Black, sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillStyle = '#d7b25a';
  x.fillText(text, 128, 86);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/* ------------------------------------------------------------------ car */

export function buildCar() {
  const car = new THREE.Group();
  car.name = 'HUMO-01';

  const carbonMap = carbonTexture();
  const M = {
    paint: new THREE.MeshPhysicalMaterial({
      color: 0x0d2a2c, metalness: 0.35, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06, side: THREE.DoubleSide,
    }),
    black: new THREE.MeshPhysicalMaterial({
      color: 0x0c0d10, metalness: 0.2, roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.12, side: THREE.DoubleSide,
    }),
    carbon: new THREE.MeshPhysicalMaterial({
      map: carbonMap, metalness: 0.25, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.1,
    }),
    void: new THREE.MeshStandardMaterial({ color: 0x030304, roughness: 1, metalness: 0 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x0f0f11, roughness: 0.86, metalness: 0 }),
    rim: new THREE.MeshStandardMaterial({ color: 0x1f46c8, metalness: 0.85, roughness: 0.28 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xc9a14b, metalness: 1, roughness: 0.28 }),
    blue: new THREE.MeshPhysicalMaterial({ color: 0x0c2a8c, metalness: 0.2, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.35 }),
    green: new THREE.MeshPhysicalMaterial({ color: 0x2fbf71, roughness: 0.35, clearcoat: 1 }),
    white: new THREE.MeshPhysicalMaterial({ color: 0xf1f1ee, roughness: 0.3, clearcoat: 1 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x30343b, metalness: 0.9, roughness: 0.32 }),
  };

  /* Monocoque and nose. Flat on top through the cockpit so the opening can
     sit on it; rises behind for the headrest; drops into a long nose. */
  const tub = loft([
    { x: -0.8, w: 0.3, yb: 0.1, yt: 0.64 },
    { x: -0.55, w: 0.31, yb: 0.1, yt: 0.62 },
    { x: -0.15, w: 0.3, yb: 0.1, yt: 0.6 },
    { x: 0.25, w: 0.27, yb: 0.105, yt: 0.585 },
    { x: 0.62, w: 0.21, yb: 0.12, yt: 0.5 },
    { x: 0.95, w: 0.15, yb: 0.14, yt: 0.42 },
    { x: 1.18, w: 0.1, yb: 0.16, yt: 0.35 },
    { x: 1.34, w: 0.055, yb: 0.18, yt: 0.29 },
    { x: 1.42, w: 0.02, yb: 0.2, yt: 0.24 },
  ]);
  car.add(new THREE.Mesh(tub, [M.paint, M.paint, M.paint]));

  // Body behind the driver, over the accumulator, tapering to the rear wing.
  const rear = loft([
    { x: -1.24, w: 0.1, yb: 0.14, yt: 0.4 },
    { x: -1.05, w: 0.2, yb: 0.11, yt: 0.55 },
    { x: -0.8, w: 0.3, yb: 0.1, yt: 0.64 },
  ]);
  car.add(new THREE.Mesh(rear, [M.black, M.black, M.black]));

  // Sidepods: coke-bottle taper, dark inlet at the front.
  [1, -1].forEach((sd) => {
    const pod = loft(
      [
        { x: -0.74, w: 0.07, yb: 0.12, yt: 0.3, zc: sd * 0.36 },
        { x: -0.45, w: 0.11, yb: 0.1, yt: 0.38, zc: sd * 0.4 },
        { x: -0.05, w: 0.13, yb: 0.1, yt: 0.41, zc: sd * 0.42 },
        { x: 0.2, w: 0.125, yb: 0.1, yt: 0.4, zc: sd * 0.42 },
      ],
      { n: 3.6 },
    );
    car.add(new THREE.Mesh(pod, [M.black, M.void, M.black]));
    // Gold pinstripe along the shoulder of the pod, as on the render.
    car.add(
      tube(
        [
          [0.2, 0.396, sd * 0.53],
          [-0.05, 0.408, sd * 0.535],
          [-0.45, 0.375, sd * 0.495],
          [-0.72, 0.3, sd * 0.425],
        ],
        0.006,
        M.gold,
      ),
    );
  });

  // Gold line down each flank of the nose.
  [1, -1].forEach((sd) => {
    car.add(
      tube(
        [
          [0.3, 0.44, sd * 0.262],
          [0.7, 0.38, sd * 0.2],
          [1.05, 0.29, sd * 0.13],
          [1.36, 0.235, sd * 0.05],
        ],
        0.005,
        M.gold,
      ),
    );
  });

  /* Cockpit: an opening, a padded rim, the driver. */
  const opening = new THREE.Mesh(new THREE.CircleGeometry(1, 48), M.void);
  opening.scale.set(0.42, 0.205, 1);
  opening.rotation.x = -Math.PI / 2;
  opening.position.set(-0.17, 0.603, 0);
  car.add(opening);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 10, 64), M.black);
  rim.scale.set(0.42, 0.205, 0.32);
  rim.rotation.x = -Math.PI / 2;
  rim.position.set(-0.17, 0.606, 0);
  car.add(rim);

  /* The seat, as on the render: a black shell standing up in the cockpit,
     reclined toward the main hoop, the team's wings in white on the
     backrest. Its outline -- wide at the shoulders, narrowing into a
     headrest -- is cut by the texture's alpha, so one curved panel carries
     both the shape and the mark. */
  const seatTex = (() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 384;
    const x = c.getContext('2d');
    x.fillStyle = '#16181c';
    x.beginPath();
    x.moveTo(18, 384);
    x.lineTo(18, 150);
    x.quadraticCurveTo(18, 112, 56, 104);
    x.lineTo(70, 102);
    x.lineTo(70, 40);
    x.quadraticCurveTo(70, 8, 102, 8);
    x.lineTo(154, 8);
    x.quadraticCurveTo(186, 8, 186, 40);
    x.lineTo(186, 102);
    x.lineTo(200, 104);
    x.quadraticCurveTo(238, 112, 238, 150);
    x.lineTo(238, 384);
    x.closePath();
    x.fill();
    // The wings.
    x.save();
    x.translate(128, 168);
    x.scale(1.3, 1.3);
    x.translate(-60, -27);
    x.fillStyle = '#f2f2ef';
    [
      'M60 6c-9 0-17 5-22 12 7-4 15-6 22-6s15 2 22 6c-5-7-13-12-22-12Z',
      'M60 20c-12 0-23 5-31 13 9-5 20-8 31-8s22 3 31 8c-8-8-19-13-31-13Z',
      'M60 34c-14 0-27 5-37 13 11-5 24-8 37-8s26 3 37 8c-10-8-23-13-37-13Z',
    ].forEach((d) => x.fill(new Path2D(d)));
    x.restore();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  })();
  const seatMat = new THREE.MeshStandardMaterial({
    map: seatTex, alphaTest: 0.5, roughness: 0.5, metalness: 0.15, side: THREE.DoubleSide,
  });
  const SEAT_R = 0.24;
  // A cylinder segment whose concave face points forward, at the driver.
  const seatGeo = new THREE.CylinderGeometry(SEAT_R, SEAT_R, 0.72, 32, 1, true, Math.PI * 1.5 - 0.78, 1.56);
  const seat = new THREE.Mesh(seatGeo, seatMat);
  const seatPivot = new THREE.Group();
  seatPivot.position.set(-0.37 + SEAT_R, 0.4, 0);
  seat.position.y = 0.36;
  seatPivot.add(seat);
  seatPivot.rotation.z = 0.14; // reclined toward the hoop
  car.add(seatPivot);
  // The seat base, low in the tub.
  const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.36), M.black);
  seatBase.position.set(-0.2, 0.38, 0);
  seatBase.rotation.z = 0.12;
  car.add(seatBase);

  const wheelS = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 8, 32), M.black);
  wheelS.position.set(0.06, 0.62, 0);
  wheelS.rotation.y = Math.PI / 2;
  wheelS.rotation.x = 0.25;
  car.add(wheelS);

  /* Roll hoops. Main hoop behind the seat, braced back; front hoop ahead. */
  car.add(
    tube(
      [
        [-0.6, 0.5, -0.27], [-0.62, 0.86, -0.245], [-0.65, 1.06, -0.15],
        [-0.66, 1.1, 0], [-0.65, 1.06, 0.15], [-0.62, 0.86, 0.245], [-0.6, 0.5, 0.27],
      ],
      0.02,
      M.steel,
    ),
  );
  [1, -1].forEach((sd) => car.add(rod([-0.645, 1.05, sd * 0.15], [-1.02, 0.56, sd * 0.17], 0.013, M.steel)));
  car.add(
    tube(
      [[0.22, 0.58, -0.24], [0.2, 0.68, -0.16], [0.19, 0.71, 0], [0.2, 0.68, 0.16], [0.22, 0.58, 0.24]],
      0.016,
      M.steel,
    ),
  );

  /* Floor. */
  const floor = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.012, 0.98), M.carbon);
  floor.position.set(0.0, 0.082, 0);
  car.add(floor);

  /* Front wing: main plane and flap, endplates with the stripes. */
  const fwMain = new THREE.Mesh(wing(0.3, 1.32, { m: 0.06, t: 0.1 }), M.carbon);
  fwMain.position.set(1.6, 0.075, 0);
  fwMain.rotation.z = -0.05;
  car.add(fwMain);
  const fwFlap = new THREE.Mesh(wing(0.17, 1.24, { m: 0.07, t: 0.11 }), M.blue);
  fwFlap.position.set(1.36, 0.13, 0);
  fwFlap.rotation.z = -0.42;
  car.add(fwFlap);
  [1, -1].forEach((sd) => {
    const ep = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.01), M.carbon);
    ep.position.set(1.42, 0.13, sd * 0.665);
    car.add(ep);
    const g = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.018, 0.012), M.green);
    g.position.set(1.44, 0.18, sd * 0.665);
    car.add(g);
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.018, 0.012), M.white);
    w.position.set(1.44, 0.2, sd * 0.665);
    car.add(w);
    // Pylons from the nose down to the wing.
    car.add(rod([1.32, 0.19, sd * 0.05], [1.42, 0.1, sd * 0.12], 0.008, M.black));
  });

  /* Rear wing: three elements on tall endplates, blue band on top. */
  [
    { c: 0.32, x: -0.86, y: 0.82, a: 0.1 },
    { c: 0.21, x: -1.04, y: 0.95, a: 0.48 },
    { c: 0.15, x: -1.14, y: 1.05, a: 0.85 },
  ].forEach((e, i) => {
    const el = new THREE.Mesh(wing(e.c, 0.88, { m: 0.08, t: 0.11 }), i === 0 ? M.carbon : M.black);
    el.position.set(e.x, e.y, 0);
    el.rotation.z = -e.a;
    car.add(el);
  });
  const num = numberTexture('44');
  const numMat = new THREE.MeshStandardMaterial({
    map: num, transparent: true, metalness: 0.6, roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -2,
  });
  [1, -1].forEach((sd) => {
    const ep = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.56, 0.012), M.black);
    ep.position.set(-1.0, 0.86, sd * 0.45);
    car.add(ep);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.525, 0.085, 0.016), M.blue);
    band.position.set(-1.0, 1.1, sd * 0.45);
    car.add(band);
    const n = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.19), numMat);
    n.position.set(-0.98, 0.95, sd * 0.4575);
    if (sd < 0) n.rotation.y = Math.PI;
    car.add(n);
    car.add(rod([-0.95, 0.55, sd * 0.12], [-0.95, 0.82, sd * 0.12], 0.012, M.black));
  });
  // Number on the nose.
  const noseNum = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.19), numMat);
  noseNum.rotation.x = -Math.PI / 2;
  noseNum.rotation.z = Math.PI / 2;
  noseNum.rotation.order = 'XZY';
  noseNum.position.set(0.84, 0.468, 0);
  noseNum.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), -0.26);
  car.add(noseNum);

  /* Wheels. */
  const tyreGeo = (() => {
    const pts = [];
    const ri = 0.165;
    const ro = 0.25;
    const hw = 0.1;
    const rc = 0.035;
    pts.push(new THREE.Vector2(ri, -hw + 0.01));
    pts.push(new THREE.Vector2(ro - rc, -hw));
    for (let i = 0; i <= 6; i += 1) {
      const a = -Math.PI / 2 + (i / 6) * (Math.PI / 2);
      pts.push(new THREE.Vector2(ro - rc + Math.cos(a) * rc, -hw + rc + Math.sin(a) * rc));
    }
    for (let i = 0; i <= 6; i += 1) {
      const a = (i / 6) * (Math.PI / 2);
      pts.push(new THREE.Vector2(ro - rc + Math.cos(a) * rc, hw - rc + Math.sin(a) * rc));
    }
    pts.push(new THREE.Vector2(ri, hw - 0.01));
    const g = new THREE.LatheGeometry(pts, 56);
    g.rotateX(Math.PI / 2);
    return g;
  })();
  const barrel = new THREE.CylinderGeometry(0.163, 0.163, 0.18, 40, 1, true).rotateX(Math.PI / 2);
  const face = new THREE.RingGeometry(0.055, 0.164, 40);
  const spoke = new THREE.BoxGeometry(0.022, 0.12, 0.016);
  const hub = new THREE.CylinderGeometry(0.05, 0.05, 0.05, 24).rotateX(Math.PI / 2);
  const nut = new THREE.CylinderGeometry(0.022, 0.022, 0.03, 6).rotateX(Math.PI / 2);

  const makeWheel = () => {
    const spin = new THREE.Group();
    spin.add(new THREE.Mesh(tyreGeo, M.rubber));
    spin.add(new THREE.Mesh(barrel, M.rim));
    const f = new THREE.Mesh(face, M.rim);
    f.position.z = 0.07;
    spin.add(f);
    for (let i = 0; i < 6; i += 1) {
      const s = new THREE.Mesh(spoke, M.rim);
      const a = (i / 6) * Math.PI * 2;
      s.position.set(Math.cos(a) * 0.105, Math.sin(a) * 0.105, 0.072);
      s.rotation.z = a - Math.PI / 2;
      spin.add(s);
    }
    const h = new THREE.Mesh(hub, M.black);
    h.position.z = 0.06;
    spin.add(h);
    const nn = new THREE.Mesh(nut, M.gold);
    nn.position.z = 0.09;
    spin.add(nn);
    return spin;
  };

  const frontPivots = [];
  const spinners = [];
  const WB = { front: 0.8, rear: -0.75 };
  const TRACK = 0.61;
  [
    ['front', 1], ['front', -1], ['rear', 1], ['rear', -1],
  ].forEach(([axle, sd]) => {
    const x = WB[axle];
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.25, sd * TRACK);
    const spin = makeWheel();
    // The face is built on +z; turn the right-hand wheels round so their
    // face points outward too.
    const holder = new THREE.Group();
    if (sd < 0) holder.rotation.y = Math.PI;
    holder.add(spin);
    pivot.add(holder);
    car.add(pivot);
    spinners.push({ spin, sd });
    if (axle === 'front') frontPivots.push(pivot);

    // Double wishbones and a pushrod, from the chassis to the upright.
    const inZ = axle === 'front' ? 0.16 : 0.24;
    const outZ = sd * (TRACK - 0.1);
    [0.16, 0.33].forEach((y) => {
      car.add(rod([x + 0.14, y, sd * inZ], [x, y + 0.01, outZ], 0.009, M.black));
      car.add(rod([x - 0.14, y, sd * inZ], [x, y + 0.01, outZ], 0.009, M.black));
    });
    car.add(rod([x, 0.17, outZ], [x + (axle === 'front' ? -0.08 : 0.08), 0.46, sd * (inZ + 0.02)], 0.008, M.steel));
  });

  // Centre the car on its own footprint.
  car.position.x = -0.17;
  return { car, frontPivots, spinners, materials: M };
}
