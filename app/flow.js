// The goods. A few thousand grains run along every link of the network on one canvas.
// When a supplier stops, its links dry up: grains lose the line, fall, and pile on the floor.

const MAX_GRAINS = 3400; // the whole screen, however big the network is
const SAMPLES = 48;
const COL = 4; // width of one column of the pile, in px
const FLOWING = 0, SPENT = 1, FALLING = 2, RESTING = 3;

export function createFlow(canvas, { grain, spill }) {
  const ctx = canvas.getContext("2d");
  let width = 0, height = 0, edges = [], n = 0, PER_EDGE = 0, shape = "";
  let edgeOf, mode, t, speed, lane, x, y, vx, vy, wait, heap = new Float32Array(1);
  let open = [], bright = [];
  let raf = 0, last = 0, rate = 1, paused = false;
  const pointer = { x: -999, y: -999 };

  /** links: [{ x1, y1, x2, y2 }], in stage pixels. vertical: the network runs top to bottom. */
  function layout(w, h, links, vertical, key) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = w;
    height = h;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    edges = links.map(({ x1, y1, x2, y2 }) => {
      const px = new Float32Array(SAMPLES + 1), py = new Float32Array(SAMPLES + 1);
      const c1x = vertical ? x1 : (x1 + x2) / 2, c1y = vertical ? (y1 + y2) / 2 : y1;
      const c2x = vertical ? x2 : (x1 + x2) / 2, c2y = vertical ? (y1 + y2) / 2 : y2;
      for (let i = 0; i <= SAMPLES; i++) {
        const k = i / SAMPLES, j = 1 - k;
        px[i] = j * j * j * x1 + 3 * j * j * k * c1x + 3 * j * k * k * c2x + k * k * k * x2;
        py[i] = j * j * j * y1 + 3 * j * j * k * c1y + 3 * j * k * k * c2y + k * k * k * y2;
      }
      return { px, py, length: Math.hypot(x2 - x1, y2 - y1) };
    });

    if (key !== shape) {
      shape = key;
      PER_EDGE = Math.min(210, Math.floor(MAX_GRAINS / Math.max(edges.length, 1)));
      seed();
    }
    // Whatever had piled up drops again onto the new floor.
    heap = new Float32Array(Math.ceil(width / COL) + 1);
    for (let i = 0; i < n; i++) {
      if (mode[i] !== RESTING) continue;
      x[i] = Math.min(x[i], width - COL);
      if (paused) rest(i);
      else { mode[i] = FALLING; wait[i] = 0; vx[i] = vy[i] = 0; y[i] = Math.min(y[i], height - 40); }
    }
    if (paused || !raf) draw();
  }

  function seed() {
    n = edges.length * PER_EDGE;
    edgeOf = new Uint16Array(n); mode = new Uint8Array(n);
    t = new Float32Array(n); speed = new Float32Array(n); lane = new Float32Array(n);
    x = new Float32Array(n); y = new Float32Array(n); vx = new Float32Array(n); vy = new Float32Array(n);
    wait = new Float32Array(n);
    open = edges.map(() => true);
    bright = edges.map(() => true);
    for (let i = 0; i < n; i++) {
      edgeOf[i] = Math.floor(i / PER_EDGE);
      t[i] = Math.random();
      speed[i] = 70 + Math.random() * 60;
      lane[i] = (Math.random() + Math.random() - 1) * 15;
    }
  }

  function place(i) {
    const e = edges[edgeOf[i]];
    const k = Math.min(Math.max(t[i], 0), 1) * SAMPLES;
    const a = Math.min(k | 0, SAMPLES - 1), f = k - a;
    const dx = e.px[a + 1] - e.px[a], dy = e.py[a + 1] - e.py[a];
    const len = Math.hypot(dx, dy) || 1;
    const off = lane[i] * (0.35 + 0.65 * Math.sin(Math.PI * t[i]));
    let gx = e.px[a] + dx * f - (dy / len) * off;
    let gy = e.py[a] + dy * f + (dx / len) * off;
    // The pointer parts the stream.
    const rx = gx - pointer.x, ry = gy - pointer.y, r2 = rx * rx + ry * ry;
    if (r2 < 4900 && r2 > 0.01) {
      const r = Math.sqrt(r2), push = (1 - r / 70) * 34;
      gx += (rx / r) * push;
      gy += (ry / r) * push;
    }
    x[i] = gx;
    y[i] = gy;
  }

  /** isOpen(i) and isBright(i) say, per link, whether goods run and whether it is in focus. */
  function setLinks(isOpen, isBright) {
    let reopened = false;
    edges.forEach((_, e) => {
      const next = isOpen(e);
      bright[e] = isBright(e);
      if (next === open[e]) return;
      open[e] = next;
      for (let i = e * PER_EDGE; i < (e + 1) * PER_EDGE; i++) {
        if (next) {
          reopened = true;
          if (mode[i] !== FLOWING) {
            mode[i] = FLOWING;
            t[i] = -Math.random() * 1.1; // below zero: still queued at the supplier
          }
        } else if (t[i] < 0) {
          mode[i] = SPENT;
        } else {
          mode[i] = FALLING;
          wait[i] = t[i] * 0.55 + Math.random() * 0.25;
          vx[i] = (Math.random() - 0.5) * 90;
          vy[i] = -Math.random() * 60;
        }
      }
    });
    if (reopened) {
      heap.fill(0);
      for (let i = 0; i < n; i++) {
        if (mode[i] === RESTING) {
          const c = Math.min(Math.max((x[i] / COL) | 0, 0), heap.length - 1);
          heap[c] = Math.max(heap[c], height - y[i]);
        }
      }
    }
    if (paused) draw();
  }

  function rest(i) {
    let c = Math.min(Math.max((x[i] / COL) | 0, 0), heap.length - 1);
    for (let s = 0; s < 14; s++) { // roll downhill
      const l = c > 0 ? heap[c - 1] : Infinity, r = c < heap.length - 1 ? heap[c + 1] : Infinity;
      if (l < heap[c] - 2 && l <= r) c--;
      else if (r < heap[c] - 2) c++;
      else break;
    }
    heap[c] += 2.6;
    x[i] = c * COL + (Math.random() - 0.5) * 4;
    y[i] = height - heap[c] + (Math.random() - 0.5) * 3;
    mode[i] = RESTING;
  }

  function step(dt) {
    for (let i = 0; i < n; i++) {
      if (mode[i] === FALLING && wait[i] > 0) wait[i] -= dt;
      if (mode[i] === FLOWING || (mode[i] === FALLING && wait[i] > 0)) {
        t[i] += (speed[i] * rate * dt) / edges[edgeOf[i]].length;
        if (t[i] > 1) {
          if (mode[i] === FALLING) { mode[i] = SPENT; continue; }
          t[i] -= 1;
        }
        if (t[i] >= 0) place(i);
      } else if (mode[i] === FALLING) {
        vy[i] += 1500 * dt;
        x[i] += vx[i] * dt;
        y[i] += vy[i] * dt;
        if (x[i] < 0 || x[i] > width - COL) vx[i] *= -1;
        const c = Math.min(Math.max((x[i] / COL) | 0, 0), heap.length - 1);
        if (y[i] >= height - heap[c] - 3) rest(i);
      }
    }
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = grain;
    for (const lit of [true, false]) {
      ctx.globalAlpha = lit ? 1 : 0.16;
      for (let i = 0; i < n; i++) {
        if (bright[edgeOf[i]] !== lit) continue;
        if (mode[i] === FLOWING && t[i] >= 0) {
          if (paused) place(i);
          ctx.fillRect(x[i], y[i], 4, 3);
        }
      }
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = spill;
    for (let i = 0; i < n; i++) if (mode[i] === FALLING || mode[i] === RESTING) ctx.fillRect(x[i], y[i], 4, 3.4);
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.04);
    last = now;
    step(dt);
    draw();
  }

  return {
    layout,
    setLinks,
    setRate(r) { rate = r; },
    setPointer(px, py) { pointer.x = px; pointer.y = py; },
    play() { paused = false; if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } },
    pause() {
      paused = true;
      cancelAnimationFrame(raf);
      raf = 0;
      if (n) { // a still picture: whatever was falling has already landed
        for (let i = 0; i < n; i++) if (mode[i] === FALLING) { wait[i] = 0; y[i] = height; rest(i); }
        draw();
      }
    },
    destroy() { cancelAnimationFrame(raf); raf = 0; },
  };
}
