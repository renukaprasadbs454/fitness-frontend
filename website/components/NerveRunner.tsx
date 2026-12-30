"use client";

import { useEffect, useRef } from "react";

/**
 * The runner from the FitNerve logo, drawn as a living bundle of nerve fibres.
 * Impulses travel along the fibres, and scrolling pulls the figure apart into
 * level signal lines. Written straight on WebGL2, so it adds no 3D library.
 */

type Point = [number, number];

/** How many level lines the figure is pulled apart into. */
const ROWS = 15;

// The logo's strokes, in units where the figure is about two high.
const HAND: Point = [-0.65, 0.55];
const SHOULDER: Point = [0.58, 0.55];
const HIP: Point = [0.01, -0.13];
const BACK_FOOT: Point = [-0.66, -0.87];
const FRONT_FOOT: Point = [0.62, -0.98];
const HEAD: Point = [0.77, 0.97];

const LIMBS: Point[][] = [
  [HAND, SHOULDER, HIP, BACK_FOOT],
  [HAND, SHOULDER, HIP, FRONT_FOOT],
  [SHOULDER, HIP, BACK_FOOT],
  [SHOULDER, HIP, FRONT_FOOT]
];

/** Rounds a polyline's corners and returns evenly spaced points along it. */
function trace(points: Point[], count: number): Point[] {
  const dense: Point[] = [];
  const cut = 0.13;
  dense.push(points[0]);
  for (let i = 1; i < points.length - 1; i++) {
    const [a, b, c] = [points[i - 1], points[i], points[i + 1]];
    const toA = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const toC = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const p: Point = [b[0] + ((a[0] - b[0]) * cut) / toA, b[1] + ((a[1] - b[1]) * cut) / toA];
    const q: Point = [b[0] + ((c[0] - b[0]) * cut) / toC, b[1] + ((c[1] - b[1]) * cut) / toC];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8;
      const u = 1 - t;
      dense.push([u * u * p[0] + 2 * u * t * b[0] + t * t * q[0], u * u * p[1] + 2 * u * t * b[1] + t * t * q[1]]);
    }
  }
  dense.push(points[points.length - 1]);
  const lengths = [0];
  for (let i = 1; i < dense.length; i++) lengths.push(lengths[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
  const total = lengths[lengths.length - 1];
  const out: Point[] = [];
  let j = 1;
  for (let i = 0; i < count; i++) {
    const want = (total * i) / (count - 1);
    while (j < dense.length - 1 && lengths[j] < want) j++;
    const f = (want - lengths[j - 1]) / (lengths[j] - lengths[j - 1] || 1);
    out.push([dense[j - 1][0] + (dense[j][0] - dense[j - 1][0]) * f, dense[j - 1][1] + (dense[j][1] - dense[j - 1][1]) * f]);
  }
  return out;
}

function build(strands: number, steps: number) {
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const limbs = LIMBS.map((limb) => trace(limb, 160));
  const data = new Float32Array(strands * steps * 7);
  const index = new Uint32Array(strands * (steps + 1));
  let v = 0;
  let n = 0;
  for (let s = 0; s < strands; s++) {
    const isHead = random() < 0.17;
    const limb = limbs[s % limbs.length];
    const id = random();
    const loose = random() < 0.16 ? 1.9 : 1;
    const radius = Math.sqrt(random()) * 0.115 * loose;
    const angle = random() * 6.283;
    const twist = (random() - 0.5) * 5;
    const wave = 2 + random() * 5;
    const waveSize = (0.006 + random() * 0.022) * loose;
    const phase = random() * 6.283;
    const from = random() < 0.55 ? 0 : random() * 0.45;
    const to = random() < 0.55 ? 1 : 0.55 + random() * 0.45;
    const overshoot = random() * 0.16;
    const tilt = random() * 6.283;
    const lean = Math.acos(2 * random() - 1);
    const spin = random() * 6.283;
    const headRadius = 0.18 * (0.8 + 0.22 * random());
    const row = (Math.floor(random() * ROWS) + 0.5) / ROWS;
    for (let k = 0; k < steps; k++) {
      const f = k / (steps - 1);
      const t = from + (to - from) * f;
      let x: number;
      let y: number;
      let z: number;
      if (isHead) {
        // Fibres wound around the head like thread on a ball.
        const a = spin + f * 6.283 * 1.15;
        const px = Math.cos(a) * headRadius;
        const py = Math.sin(a) * headRadius * (1 + 0.05 * Math.sin(a * 3 + phase));
        x = HEAD[0] + px * Math.cos(tilt) - py * Math.cos(lean) * Math.sin(tilt);
        y = HEAD[1] + px * Math.sin(tilt) + py * Math.cos(lean) * Math.cos(tilt);
        z = py * Math.sin(lean);
      } else {
        const at = t * (limb.length - 1);
        const i = Math.min(limb.length - 2, Math.floor(at));
        const [ax, ay] = limb[i];
        const [bx, by] = limb[i + 1];
        const dx = bx - ax;
        const dy = by - ay;
        const d = Math.hypot(dx, dy) || 1;
        const end = Math.max(0, t - 0.86) / 0.14;
        // Only the hand frays at its start; the shoulder is a joint.
        const start = s % limbs.length < 2 ? Math.max(0, 0.1 - t) / 0.1 : 0;
        const fray = 1 + 1.5 * end * end + 1.1 * start * start;
        const pinch = 0.82 + 0.3 * Math.sin(t * 9 + 1);
        const a = angle + twist * t;
        const across = Math.cos(a) * radius * fray * pinch + Math.sin(t * wave * 3 + phase) * waveSize * fray;
        const along = (at - i) * d + overshoot * end * end - overshoot * start * start;
        x = ax + (dx / d) * along - (dy / d) * across;
        y = ay + (dy / d) * along + (dx / d) * across;
        z = Math.sin(a) * radius * fray + Math.cos(t * wave * 2 + phase) * waveSize;
      }
      data[v++] = x;
      data[v++] = y;
      data[v++] = z;
      data[v++] = isHead ? -0.12 - f * 0.05 : t;
      data[v++] = id;
      data[v++] = f;
      data[v++] = row;
      index[n++] = s * steps + k;
    }
    index[n++] = 0xffffffff;
  }
  return { data, index };
}

const VERTEX = `#version 300 es
layout(location=0) in vec3 p;
layout(location=1) in vec4 m; // place along the body, strand id, place along the strand, row
uniform float time, pull, aspect, scale, intro;
uniform vec2 shift, look;
out float at; out float id; out float along; out float depth; out float spikeGlow;
void main() {
  at = m.x; id = m.y; along = m.z;
  vec3 q = p;
  float breathe = sin(time * .9 + m.x * 5. + m.y * 6.283);
  q.xy += breathe * .007 * (1. + m.y);
  q.x += sin(time * .55 + q.y * 1.6) * .018;
  // Fibres grow out of the hip when the page opens.
  q = mix(vec3(.01, -.13, 0.) + (m.y - .5) * .1, q, smoothstep(0., 1., clamp(intro * 1.7 - length(q.xy) * .45, 0., 1.)));
  float ry = look.x * .55 + sin(time * .28) * .16 - .12, rx = look.y * .28;
  q.xz = mat2(cos(ry), -sin(ry), sin(ry), cos(ry)) * q.xz;
  q.yz = mat2(cos(rx), -sin(rx), sin(rx), cos(rx)) * q.yz;
  float persp = 1. / (1. + q.z * .42);
  vec2 body = (q.xy * persp * scale + shift) / vec2(aspect, 1.);
  // Pulled apart: every fibre becomes one level line with a passing spike.
  float x = m.z * 2.5 - 1.25;
  float row = (m.w - .5) * 2.2;
  float front = fract(time * .11 + m.y * .13) * 3.4 - 1.7;
  float d = (x - front) * 9.;
  float spike = exp(-d * d) - .35 * exp(-(d + 1.7) * (d + 1.7));
  vec2 line = vec2(x, row + spike * .16 * (1. - abs(row) * .4) + sin(x * 3. + time * .4 + m.y * 6.) * .012);
  float each = smoothstep(m.y * .45, .55 + m.y * .45, pull);
  gl_Position = vec4(mix(body, line, each), 0., 1.);
  depth = mix(clamp(.75 - q.z * 2.2, .25, 1.4), .42, each);
  spikeGlow = exp(-d * d * .6) * each;
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform float time, pull, gain;
in float at; in float id; in float along; in float depth; in float spikeGlow;
out vec4 color;
void main() {
  float wave = mod(time, 3.4) / 3.4 * 1.9 - .3;
  float behind = wave - at;
  float big = behind > 0. ? exp(-behind * 7.) : exp(behind * 40.);
  float own = fract(at * .9 - time * (.1 + id * .22) + id * 17.);
  float small = pow(own, 26.) * step(.45, fract(id * 91.7));
  float fire = clamp(big * .95 + small * 1.3, 0., 1.6) * (1. - smoothstep(.0, .7, pull));
  fire = max(fire, spikeGlow * 1.1);
  vec3 rest = mix(vec3(.07, .32, .35), vec3(.22, .66, .54), id);
  vec3 lit = mix(vec3(.33, .90, .36), vec3(.80, 1., .74), clamp(fire - .7, 0., 1.));
  float ends = smoothstep(0., .05, along) * smoothstep(1., .93, along);
  float a = clamp((.4 + fire * .6) * depth, 0., 1.) * ends * gain * (1. - .5 * smoothstep(.35, 1., pull));
  color = vec4(mix(rest, lit, clamp(fire, 0., 1.)) * a, a);
}`;

export function NerveRunner() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const stage = canvas.closest<HTMLElement>("[data-stage]")!;
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "high-performance" });
    if (!gl) {
      canvas.dataset.fallback = "";
      return;
    }
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = window.innerWidth < 760;
    const steps = small ? 56 : 80;
    const { data, index } = build(small ? 800 : 1700, steps);

    const program = gl.createProgram()!;
    for (const [kind, source] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, FRAGMENT]
    ] as const) {
      const shader = gl.createShader(kind)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      canvas.dataset.fallback = "";
      return;
    }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const at = (name: string) => gl.getUniformLocation(program, name);
    const u = { time: at("time"), pull: at("pull"), aspect: at("aspect"), scale: at("scale"), intro: at("intro"), shift: at("shift"), look: at("look"), gain: at("gain") };

    let frame = 0;
    let visible = true;
    let pull = 0;
    const look = [0, 0];
    const aim = [0, 0];
    const began = performance.now();

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * ratio);
      canvas.height = Math.round(canvas.clientHeight * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
      if (still) draw(began + 2300);
    };
    function draw(now: number) {
      const seconds = (now - began) / 1000;
      const box = stage.getBoundingClientRect();
      const travel = box.height - window.innerHeight;
      const wanted = still || travel <= 0 ? 0 : Math.min(1, Math.max(0, (-box.top / travel) * 1.5 - 0.08));
      pull += (wanted - pull) * 0.14;
      look[0] += (aim[0] - look[0]) * 0.05;
      look[1] += (aim[1] - look[1]) * 0.05;
      const aspect = canvas.width / canvas.height;
      const wide = aspect > 1;
      gl!.clearColor(0, 0, 0, 0);
      gl!.clear(gl!.COLOR_BUFFER_BIT);
      gl!.uniform1f(u.time, seconds);
      gl!.uniform1f(u.pull, pull);
      gl!.uniform1f(u.aspect, aspect);
      gl!.uniform1f(u.scale, wide ? 0.77 : Math.min(0.56, aspect * 0.98));
      gl!.uniform2f(u.shift, wide ? aspect * 0.5 : aspect * 0.08, wide ? -0.09 : 0.2);
      gl!.uniform2f(u.look, look[0], look[1]);
      gl!.uniform1f(u.intro, still ? 1 : Math.min(1, seconds / 1.8));
      gl!.uniform1f(u.gain, 1);
      gl!.drawElements(gl!.LINE_STRIP, index.length, gl!.UNSIGNED_INT, 0);
    }
    const loop = (now: number) => {
      draw(now);
      frame = visible ? requestAnimationFrame(loop) : 0;
    };
    const onMove = (event: PointerEvent) => {
      aim[0] = (event.clientX / window.innerWidth) * 2 - 1;
      aim[1] = (event.clientY / window.innerHeight) * 2 - 1;
    };
    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame && !still) frame = requestAnimationFrame(loop);
    });
    const sizer = new ResizeObserver(resize);
    sizer.observe(canvas);
    resize();
    if (!still) {
      watcher.observe(canvas);
      window.addEventListener("pointermove", onMove, { passive: true });
      frame = requestAnimationFrame(loop);
    }
    return () => {
      visible = false;
      cancelAnimationFrame(frame);
      watcher.disconnect();
      sizer.disconnect();
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return <canvas ref={ref} className="nerve" aria-hidden="true" />;
}
