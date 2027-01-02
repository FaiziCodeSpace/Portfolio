"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { act, bot as shared, stroke } from "@/lib/bot";
import { follow } from "@/lib/film";
import { dress } from "@/lib/hats";
import { steadyHeight } from "@/lib/view";

const FACE = "Anybody Variable";
const LENGTH = 26;
const LEAD = 3.2;
const SKILLS = [
  { name: "UI/UX DESIGN", why: "So it’s easy to use", line: "I design it so nobody has to ask how it works.", play: "Pull a corner. Tap his face.", tools: "Figma, wireframes, prototypes", stop: 2.5 },
  { name: "WEB APPS", why: "So it does the job", line: "I build the part behind the screen too.", play: "Buy him a snack.", tools: "Next.js, React, Node, MongoDB", stop: 7.2 },
  { name: "AI AUTOMATION", why: "So it runs by itself", line: "The boring jobs run while you sleep.", play: "Send him more mail.", tools: "Botpress, AI agents, Node", stop: 12 },
  { name: "2D ANIMATION", why: "So it feels alive", line: "Movement that shows people where to look.", play: "Drag the timeline.", tools: "GSAP, Motion, Anime.js", stop: 16.4 },
  { name: "3D WEBSITES", why: "So people remember it", line: "Pages you can walk around in.", play: "Spin him. Tap to make him jump.", tools: "Three.js, WebGL, Blender", stop: 23 },
];
const SNACKS = [
  { name: "Battery", price: 3, art: ["...###...", ".#######.", ".#.....#.", ".#.###.#.", ".#.....#.", ".#.###.#.", ".#.....#.", ".#.###.#.", ".#######."] },
  { name: "Cookie", price: 2, art: ["..#####..", ".#######.", "###.#####", "######.##", "##.######", "#####.###", "###.#####", ".#####.#.", "..#####.."] },
  { name: "Bolt", price: 1, art: ["....####.", "...####..", "..####...", ".#######.", ".######..", "...###...", "..###....", "..##.....", ".#......."] },
];
const BINS = ["Orders", "Help", "Junk"];
const MAIL: [string, number][] = [
  ["2 pizzas, please", 0],
  ["YOU WON $1,000,000", 2],
  ["Are you open today?", 1],
  ["Can I book Friday?", 0],
  ["Where’s my parcel?", 1],
  ["Cheap watches!!!", 2],
  ["Same order as last time", 0],
  ["Do you ship to Berlin?", 1],
  ["Dear Sir, free gold", 2],
  ["Table for six, 8pm", 0],
  ["How much for ten?", 1],
  ["Secret crypto trick", 2],
];

const BOT_VERT = `#version 300 es
in vec3 aCube;
in vec3 aNormal;
in vec4 aPos;
in vec4 aInfo;
uniform vec2 uView;
uniform vec2 uOrigin;
uniform vec2 uFoot;
uniform vec4 uShape;
uniform vec4 uTurn;
uniform vec4 uPose;
uniform vec4 uMode;
uniform vec4 uEyes;
uniform vec2 uEyeMode;
uniform vec2 uBlush;
uniform vec3 uBody;
uniform vec3 uAccent;
uniform vec3 uInk;
uniform float uBox;
uniform float uHalf;
out vec2 vLocal;
out vec4 vColor;
flat out vec2 vWire;

const vec3 DARK = vec3(0.047, 0.043, 0.039);

float rbox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

void main() {
  float cell = uShape.x;
  float unit = uShape.y;
  float footY = uShape.z;
  float headY = uShape.w;
  vec2 p = aPos.xy / unit;

  float grow = clamp(uMode.x * 1.75 - aInfo.w * 0.4 - min(length(p), 1.4) * 0.25, 0.0, 1.0);
  float push = grow * grow * (3.0 - 2.0 * grow);
  float size = aPos.w * mix(smoothstep(0.0, 0.35, push), 1.0, aInfo.z);
  vec3 part = aCube * uBox * size;
  part.z *= push;
  vec3 v = vec3(aPos.xy, aPos.z * (push + sin(push * 3.14159) * 0.7)) + part;

  float squash = uPose.x;
  v.y = (v.y - footY) * (1.0 - squash) + footY;
  v.xz *= 1.0 + squash * 0.7;
  v.x += uPose.y * max(-headY - v.y, 0.0);

  float c = cos(uTurn.z);
  float s = sin(uTurn.z);
  float middle = (footY - headY) * 0.5;
  v.y -= middle;
  v.xy = vec2(v.x * c - v.y * s, v.x * s + v.y * c);
  v.y += middle;
  vec3 n = vec3(aNormal.x * c - aNormal.y * s, aNormal.x * s + aNormal.y * c, aNormal.z);

  c = cos(uTurn.x);
  s = sin(uTurn.x);
  v.xz = vec2(v.x * c + v.z * s, -v.x * s + v.z * c);
  n.xz = vec2(n.x * c + n.z * s, -n.x * s + n.z * c);

  v.y -= footY;
  v *= cell;
  v.y -= uPose.z;
  c = cos(uTurn.y);
  s = sin(uTurn.y);
  v.yz = vec2(v.y * c + v.z * s, -v.y * s + v.z * c);
  n.yz = vec2(n.y * c + n.z * s, -n.y * s + n.z * c);
  float near = 1.0 / max(0.05, 1.0 - v.z * uTurn.w);
  vec2 at = (uFoot + v.xy * near - uOrigin) / uView * 2.0 - 1.0;
  gl_Position = vec4(at.x, -at.y, clamp(-v.z / 4000.0, -0.99, 0.99), 1.0);

  vec2 e = vec2(abs(p.x - uEyes.x) - uHalf * 0.32, p.y + 0.02 - uEyes.y);
  float open = uEyes.z;
  float eye;
  if (uEyes.w > 3.5) eye = max(rbox(e, vec2(0.1, 0.12), 0.05), (-0.05 - e.x * 0.95 - e.y) * 0.72);
  else if (uEyes.w > 2.5) eye = max(abs(abs(e.y) - (e.x + 0.09) * 0.75) * 0.8 - 0.036, max(abs(e.y) - 0.13, abs(e.x) - 0.12));
  else if (uEyes.w > 1.5) eye = max(abs(abs(e.x) - abs(e.y)) * 0.707 - 0.036, max(abs(e.x), abs(e.y)) - 0.13);
  else if (uEyes.w > 0.5) eye = max(abs(length(e - vec2(0.0, 0.05)) - 0.115) - 0.042, e.y - 0.05);
  else if (uEyeMode.x > 1.5) eye = rbox(vec2(p.x - uEyes.x, e.y), vec2(uHalf * 0.5, mix(0.03, 0.1, open)), 0.03);
  else if (uEyeMode.x > 0.5) eye = rbox(e, vec2(0.15, mix(0.035, 0.15, open)), mix(0.035, 0.15, open));
  else eye = rbox(e, vec2(0.085, mix(0.035, 0.16, open)), min(0.08, mix(0.035, 0.16, open)));
  float eyeOn = clamp(0.5 - eye * unit, 0.0, 1.0) * step(0.5, aInfo.z);

  vec3 color = mix(uBody, uAccent, max(aInfo.x, aInfo.y));
  float cheek = clamp(0.5 - (length(vec2(p.x - uBlush.x * uHalf * 0.52, (p.y - 0.13) * 1.15)) - 0.125) * unit, 0.0, 1.0);
  color = mix(color, vec3(0.9, 0.3, 0.2), cheek * uBlush.y * aInfo.x * step(0.5, aInfo.z));
  color = mix(color, DARK, eyeOn * aInfo.x);
  float light = max(dot(n, normalize(vec3(-0.45, -0.85, 0.75))), 0.0);
  vec3 lit = (color + 0.085 * (1.0 - max(aInfo.x, aInfo.y)) * step(uBody.r, 0.5)) * (0.52 + 0.72 * light);
  color = mix(color, lit, uMode.y);

  float sweep = uMode.z * 1.5 - (p.x + 1.2) * 0.2 - aInfo.w * 0.08;
  float wire = step(0.0, sweep) * step(0.001, uMode.z) * (1.0 - step(0.5, eyeOn * aInfo.x));
  vColor = vec4(mix(color, mix(uInk, uAccent, step(0.5, aInfo.x)), wire), uMode.w);
  vWire = vec2(wire, size * uBox * cell * 0.5);
  vLocal = (abs(aNormal.z) > 0.5 ? aCube.xy : abs(aNormal.y) > 0.5 ? aCube.xz : aCube.zy) * 2.0;
}`;

const BOT_FRAG = `#version 300 es
precision highp float;
in vec2 vLocal;
in vec4 vColor;
flat in vec2 vWire;
uniform float uLine;
out vec4 outColor;
void main() {
  float edge = (1.0 - max(abs(vLocal.x), abs(vLocal.y))) * vWire.y;
  if (vWire.x > 0.5 && edge > uLine) discard;
  outColor = vec4(vColor.rgb * vColor.a, vColor.a);
}`;

const FLOOR_VERT = `#version 300 es
in vec3 aCube;
in vec3 aNormal;
in vec3 aTile;
uniform vec2 uView;
uniform vec2 uOrigin;
uniform vec2 uFoot;
uniform vec4 uTurn;
uniform vec4 uGrid;
uniform vec3 uWave[4];
uniform vec4 uPoint;
uniform vec3 uAccent;
out vec3 vColor;

void main() {
  float tile = uGrid.x;
  vec2 g = aTile.xy;
  float far = length(g);
  float rise = clamp(uGrid.y * 2.2 - far / uGrid.z * 1.2, 0.0, 1.0);
  rise = 1.0 - pow(1.0 - rise, 3.0);
  float lift = 0.0;
  for (int i = 0; i < 4; i++) {
    float age = uWave[i].z;
    if (age > 2.4) continue;
    float d = length(g - uWave[i].xy) / tile;
    float front = age * 15.0;
    lift += exp(-pow((d - front) * 0.5, 2.0)) * exp(-age * 1.5) * 1.7;
  }
  vec2 to = g - uPoint.xy;
  lift += exp(-dot(to, to) / (tile * tile * 5.0)) * uPoint.z * 0.75;
  lift += (aTile.z - 0.5) * 0.16;
  float top = -lift * tile + (1.0 - rise) * tile * 9.0;
  vec3 v = vec3(g.x + aCube.x * tile * 0.9, top + (aCube.y + 0.5) * tile * 3.0, g.y + aCube.z * tile * 0.9);
  float c = cos(uTurn.y);
  float s = sin(uTurn.y);
  v.yz = vec2(v.y * c + v.z * s, -v.y * s + v.z * c);
  float room = 1.0 - v.z * uTurn.w;
  float near = 1.0 / max(0.12, room);
  vec2 at = (uFoot + v.xy * near - uOrigin) / uView * 2.0 - 1.0;
  gl_Position = room < 0.14 ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(at.x, -at.y, clamp(-v.z / 4000.0 + 0.0008, -0.99, 0.99), 1.0);

  float high = clamp(lift * 0.7, 0.0, 1.0);
  vec3 roof = mix(uAccent * 1.0 + 0.03, vec3(1.0, 0.965, 0.9), high);
  vec3 front = mix(vec3(0.89, 0.55, 0.13), vec3(0.96, 0.66, 0.22), high);
  vec3 side = vec3(0.82, 0.48, 0.1);
  vec3 color = aNormal.y < -0.5 ? roof : abs(aNormal.x) > 0.5 ? side : front;
  color *= 1.0 - uPoint.w * exp(-dot(g, g) / (uGrid.w * uGrid.w)) * 0.55;
  vColor = mix(color, uAccent, smoothstep(0.45, 0.95, far / uGrid.z));
}`;

const FLOOR_FRAG = `#version 300 es
precision highp float;
in vec3 vColor;
out vec4 outColor;
void main() { outColor = vec4(vColor, 1.0); }`;

type Shape = { hw: number; hh: number; hr: number; grow: number; bw: number; bh: number; hat?: number; size?: number };
type Model = { array: WebGLVertexArrayObject; buffer: WebGLBuffer; front: number; total: number; unit: number; key: string; shape: Shape };
type Look = { x: number; y: number; cell: number; hop?: number; yaw?: number; pitch?: number; roll?: number; persp?: number; squash?: number; lean?: number; depth?: number; light?: number; wire?: number; alpha?: number; open?: number; happy?: number; lookX?: number; lookY?: number; face?: number; side?: number; blush?: number };

const clamp = (low: number, high: number, value: number) => Math.min(high, Math.max(low, value));
const footOf = (shape: Shape) => shape.hh + 0.05 + 2 * (0.2 + 0.42 * shape.grow + shape.bh);

const Art = ({ rows }: { rows: string[] }) => (
  <svg viewBox="0 0 9 9" aria-hidden="true">
    {rows.flatMap((row, y) => row.split("").map((dot, x) => (dot === "#" ? <rect key={`${x}-${y}`} x={x + 0.06} y={y + 0.06} width="0.88" height="0.88" /> : null)))}
  </svg>
);

export default function Skills({ active }: { active: boolean }) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const backRef = useRef<HTMLDivElement>(null);
  const frontRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(active);
  const toys = useRef({ eat: (_index: number, _from: HTMLElement | null) => {}, paid: () => {}, face: () => {}, mail: () => {}, scrub: (_value: number, _held: boolean) => {} });
  const [cart, setCart] = useState([0, 0, 0]);
  const [orders, setOrders] = useState(0);
  const [paid, setPaid] = useState(false);
  const total = cart.reduce((sum, count, index) => sum + count * SNACKS[index].price, 0);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    const back = backRef.current;
    const front = frontRef.current;
    if (!section || !canvas || !back || !front || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) return;
    section.dataset.live = "true";
    const page = document.documentElement;
    const one = <T extends Element = HTMLElement>(query: string) => section.querySelector<T>(query)!;
    const all = <T extends Element = HTMLElement>(query: string) => Array.from(section.querySelectorAll<T>(query));

    const build = (vert: string, frag: string) => {
      const program = gl.createProgram()!;
      [
        [gl.VERTEX_SHADER, vert],
        [gl.FRAGMENT_SHADER, frag],
      ].forEach(([type, source]) => {
        const shader = gl.createShader(type as number)!;
        gl.shaderSource(shader, source as string);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
        gl.attachShader(program, shader);
        gl.deleteShader(shader);
      });
      gl.linkProgram(program);
      const cache = new Map<string, WebGLUniformLocation | null>();
      return {
        program,
        at: (name: string) => {
          if (!cache.has(name)) cache.set(name, gl.getUniformLocation(program, name));
          return cache.get(name)!;
        },
      };
    };
    const botShader = build(BOT_VERT, BOT_FRAG);
    const floorShader = build(FLOOR_VERT, FLOOR_FRAG);

    const corners: number[] = [];
    [
      [0, 0, 1],
      [0, 0, -1],
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
    ].forEach(([nx, ny, nz]) => {
      [
        [-0.5, -0.5],
        [0.5, -0.5],
        [0.5, 0.5],
        [-0.5, -0.5],
        [0.5, 0.5],
        [-0.5, 0.5],
      ].forEach(([a, b]) => {
        const spot = nz ? [a, b, nz / 2] : nx ? [nx / 2, a, b] : [a, ny / 2, b];
        corners.push(...spot, nx, ny, nz);
      });
    });
    const cube = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, cube);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(corners), gl.STATIC_DRAW);

    const attach = (program: WebGLProgram, buffer: WebGLBuffer, parts: [string, number][]) => {
      const array = gl.createVertexArray()!;
      gl.bindVertexArray(array);
      gl.bindBuffer(gl.ARRAY_BUFFER, cube);
      ["aCube", "aNormal"].forEach((name, index) => {
        const spot = gl.getAttribLocation(program, name);
        gl.enableVertexAttribArray(spot);
        gl.vertexAttribPointer(spot, 3, gl.FLOAT, false, 24, index * 12);
      });
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      const stride = parts.reduce((sum, [, size]) => sum + size * 4, 0);
      let offset = 0;
      parts.forEach(([name, size]) => {
        const spot = gl.getAttribLocation(program, name);
        gl.enableVertexAttribArray(spot);
        gl.vertexAttribPointer(spot, size, gl.FLOAT, false, stride, offset);
        gl.vertexAttribDivisor(spot, 1);
        offset += size * 4;
      });
      return array;
    };

    const flat = (x: number, y: number, w: number, h: number, r: number) => {
      const qx = Math.abs(x) - w + r;
      const qy = Math.abs(y) - h + r;
      return Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - r;
    };
    const solid = (x: number, y: number, z: number, w: number, h: number, d: number, r: number) => {
      const qx = Math.abs(x) - w + r;
      const qy = Math.abs(y) - h + r;
      const qz = Math.abs(z) - d + r;
      return Math.min(Math.max(qx, qy, qz), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) - r;
    };
    const BACK = ["###.#.#", "..#.#.#", "###.###", "#.....#", "###...#"];

    const model = (unit: number): Model => {
      const buffer = gl.createBuffer()!;
      return { buffer, array: attach(botShader.program, buffer, [["aPos", 4], ["aInfo", 4]]), front: 0, total: 0, unit, key: "", shape: { hw: 0.78, hh: 0.5, hr: 0.3, grow: 0, bw: 0, bh: 0 } };
    };

    const sculpt = (item: Model, shape: Shape, full: boolean) => {
      const key = `${shape.hw.toFixed(3)} ${shape.hh.toFixed(3)} ${shape.hr.toFixed(3)} ${shape.grow.toFixed(3)} ${shape.bw.toFixed(3)} ${shape.bh.toFixed(3)} ${shape.hat ?? 0} ${(shape.size ?? 0).toFixed(1)} ${full}`;
      if (key === item.key) return;
      item.key = key;
      item.shape = { ...shape };
      const { hw, hh } = shape;
      const unit = item.unit;
      const hat = shape.hat ?? 0;
      const size0 = hat ? Number((shape.size ?? 0).toFixed(1)) : 0;
      const ball = hat === 1 && size0 > 0 ? 9 : 0;
      const hr = Math.min(shape.hr, hw, hh);
      const tw = 0.42 + 0.53 * shape.grow + shape.bw;
      const th = 0.2 + 0.42 * shape.grow + shape.bh;
      const ty = hh + 0.05 + th;
      const tr = 0.14 + shape.grow * 0.02;
      const cover = (d: number) => clamp(0, 1, 0.5 - d * unit);
      const front2 = (x: number, y: number) =>
        Math.max(
          cover(Math.min(flat(x, y + 0.02, hw, hh, hr), flat(x, y - ty, tw, th, tr))),
          cover(Math.min(flat(Math.abs(x) - hw - 0.09, y + 0.02, 0.1, 0.2, 0.07), flat(x, y + hh + 0.16, 0.045, 0.2, 0.02), Math.hypot(x, y + hh + 0.4) - 0.115 + ball)),
        );
      const worn = (x: number, y: number, z: number) => (size0 > 0 && y < -hh + 0.24 ? dress(hat, size0, x, y, z, hw, hh) : 0);
      const inside = (x: number, y: number, z: number) =>
        Math.min(
          solid(x, y + 0.02, z, hw, hh, 0.52, Math.min(hr, 0.5)),
          solid(x, y - ty, z, tw, th, 0.3 + shape.grow * 0.08, tr),
          solid(Math.abs(x) - hw - 0.09, y + 0.02, z, 0.1, 0.2, 0.2, 0.07),
          solid(x, y + hh + 0.16, z, 0.05, 0.2, 0.05, 0.02),
          Math.hypot(x, y + hh + 0.4, z) - 0.13 + ball,
        ) < 0 || worn(x, y, z) > 0;
      const reach = Math.ceil((Math.max(hw + 0.2, tw) + 0.04) * unit);
      const top = -Math.ceil((hh + 0.56 + (size0 > 0 ? 0.26 : 0)) * unit);
      const low = Math.ceil((footOf(shape) + 0.04) * unit);
      const deep = Math.ceil(0.56 * unit);
      const frontList: number[] = [];
      const backList: number[] = [];
      const wide = reach * 2 + 2;
      const tall = low - top + 2;
      const thick = deep * 2 + 2;
      const filled = new Uint8Array(wide * tall * thick);
      const slot = (i: number, j: number, k: number) => ((k + deep + 1) * tall + (j - top + 1)) * wide + (i + reach + 1);
      for (let j = top; j < low && full; j++) {
        for (let i = -reach; i < reach; i++) {
          for (let k = -deep; k < deep; k++) if (inside((i + 0.5) / unit, (j + 0.5) / unit, (k + 0.5) / unit)) filled[slot(i, j, k)] = 1;
        }
      }
      for (let j = top; j < low; j++) {
        for (let i = -reach; i < reach; i++) {
          const x = (i + 0.5) / unit;
          const y = (j + 0.5) / unit;
          let size = front2(x, y);
          const high = size0 > 0 && y < -hh + 0.24;
          if (size < 0.04 && !high) continue;
          let first = deep - 1;
          while (first >= -deep && !(full ? filled[slot(i, j, first)] : inside(x, y, (first + 0.5) / unit))) first--;
          const wear = high && first >= -deep ? worn(x, y, (first + 0.5) / unit) : 0;
          if (wear) size = 1;
          if (size < 0.04) continue;
          const none = first < -deep;
          const face = cover(flat(x, y + 0.02, hw - 0.18, hh - 0.17, Math.min(0.2, hr + 0.02, hh - 0.17)));
          frontList.push(i + 0.5, j + 0.5, none ? 0 : first + 0.5, size, wear ? 0 : face, wear === 2 ? 1 : 0, 1, Math.random());
          if (!full || none) continue;
          for (let k = -deep; k < first; k++) {
            if (!filled[slot(i, j, k)]) continue;
            const open = !filled[slot(i, j, k - 1)] || !filled[slot(i, j, k + 1)] || !filled[slot(i - 1, j, k)] || !filled[slot(i + 1, j, k)] || !filled[slot(i, j - 1, k)] || !filled[slot(i, j + 1, k)];
            if (!open) continue;
            const mark = !filled[slot(i, j, k - 1)] && BACK[j + 3]?.[3 - i] === "#";
            const orange = mark || (high && worn(x, y, (k + 0.5) / unit) === 2);
            backList.push(i + 0.5, j + 0.5, k + 0.5, 1, 0, orange ? 1 : 0, 0, Math.random());
          }
        }
      }
      item.front = frontList.length / 8;
      item.total = item.front + backList.length / 8;
      gl.bindBuffer(gl.ARRAY_BUFFER, item.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(frontList.concat(backList)), gl.DYNAMIC_DRAW);
    };

    const small = () => window.innerWidth < 761 || window.innerWidth < window.innerHeight;
    let hero = model(15);
    const mini = model(6);
    sculpt(mini, mini.shape, false);
    const floorBuffer = gl.createBuffer()!;
    const floorArray = attach(floorShader.program, floorBuffer, [["aTile", 3]]);
    let tiles = 0;

    const toRgb = (hex: string) => gsap.utils.splitColor(hex).map((value) => value / 255) as [number, number, number];
    const INK = toRgb("#0c0b0a");
    const PAPER = toRgb("#f4f4f2");
    const ACCENT = toRgb("#feaf3a");
    let theme = page.dataset.theme === "dark" ? 1 : 0;
    const paint = { mix: theme };
    const blend = (a: number[], b: number[], t: number) => a.map((value, index) => value + (b[index] - value) * t) as [number, number, number];

    const zero = () => ({ x: 0, y: 0, cell: 6, hop: 0, squash: 0, yaw: 0, pitch: 0, persp: 0, depth: 0, light: 0, wire: 0, hw: 0.78, hh: 0.5, hr: 0.3, grow: 0, lit: 0.5, list: 0, act: 0, sleep: 0, crew: 0, pose: 0, floor: 0, free: 0, curX: 0, curY: 0, grab: 0, nudge: 0 });
    let s = zero();
    const mine = { touched: false, hw: 0.78, hh: 0.5, hr: 0.3, face: 0 };
    const live = { open: 1, happy: 0, lookX: 0, lookY: 0, lean: 0, hop: 0, squash: 0, spin: 0, turn: 0, munch: 0, twang: 0, sway: 0, nap: 0, kick: 0, side: 0, blush: 0, pet: 0, tilt: 0 };
    const pointer = { x: 0, y: 0, seen: false, over: 0 };
    const motion = { clock: 0, held: false };
    const drag = { on: false, x: 0, y: 0, last: 0, moved: 0, spun: 0 };
    const waves = Array.from({ length: 4 }, () => ({ x: 0, y: 0, born: -99 }));
    let wave = 0;
    let film: gsap.core.Timeline | null = null;
    let reel: gsap.core.Timeline | null = null;
    let stop: (() => void) | null = null;
    let width = 0;
    let height = 0;
    let cap = 0.7;
    let nudge = 0;
    let dpr = 1;
    let mode = "";
    let toned = false;
    let blinkAt = 3;
    let lastX = 0;
    let lastFilm = 0;
    let disposed = false;
    const view = { x: 0, y: 0, w: 0, h: 0 };
    const lay = { edge: 20, top: 100, left: 0, right: 0, base: 0, colW: 400, bigH: 90, smallH: 24, gap: 14, detail: 130, listTop: 112, footX: 0, footY: 0, floorY: 0, cabX: 0, cabW: 0, cabH: 0, dropL: 0, dropR: 0, crew: 4, crewCell: 4.5, u1: 200, u2: 190, u4: 90, ground: 0, arcL: 0, arcR: 0, arcH: 0, tile: 44, reach: 1500, persp: 0.001, corner: { x: 0, y: 0, cell: 6, unit: 15 }, mailW: 150 };

    const names = all(".skill-name");
    const details = all(".skill-detail");
    const whys = all(".skill-why");
    const intro = one(".skill-intro");
    const dot = one(".skill-dot");
    const natural = names.map(() => [1, 1, 1]);
    const ratio = names.map(() => 1);
    const placed = names.map(() => "");
    let poster: { x: number; y: number; w: number; h: number }[] = [];
    const base = { h: 100 };

    const glyphs = names.map((name) => Array.from(name.querySelectorAll<HTMLElement>("i")));
    const spelled = SKILLS.map((skill) => skill.name.split(""));
    const mark = one(".skill-mark");
    const hover = { row: -1, last: 0, on: 0, x: 0, y: 0, cheered: -9 };
    const heat = names.map(() => 0);
    const acts: (gsap.core.Timeline | null)[] = names.map(() => null);
    const CODE = "{}<>/=;()[]#&+*";

    const settleRow = (index: number, quick = false) => {
      acts[index]?.kill();
      acts[index] = null;
      const row = glyphs[index];
      gsap.killTweensOf(row);
      row.forEach((glyph, spot) => {
        glyph.textContent = spelled[index][spot];
        glyph.style.width = "";
        glyph.style.color = "";
      });
      delete names[index].dataset.act;
      if (quick) gsap.set(row, { clearProps: "transform,zIndex" });
      else gsap.to(row, { x: 0, y: 0, rotation: 0, rotationX: 0, rotationY: 0, scaleX: 1, scaleY: 1, duration: 0.45, ease: "back.out(1.8)", overwrite: true, clearProps: "transform,zIndex" });
    };

    const perform = (index: number) => {
      const row = glyphs[index];
      settleRow(index, true);
      const show = gsap.timeline();
      acts[index] = show;
      if (index === 0) {
        if (s.list < 0.5 || s.act < 0.3) names[index].dataset.act = "hollow";
        show
          .fromTo(row, { y: 0 }, { keyframes: { y: [0, -9, 0] }, duration: 0.4, stagger: 0.03, ease: "sine.inOut" })
          .fromTo(mark, { scale: 0.9, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.4, ease: "back.out(2.4)" }, 0.05);
      }
      if (index === 1) {
        row.forEach((glyph) => (glyph.style.width = `${glyph.offsetWidth}px`));
        const code = { step: 0 };
        let shown = -1;
        show.to(code, {
          step: row.length + 7,
          duration: 1.05,
          ease: "none",
          onUpdate: () => {
            const step = Math.floor(code.step * 2);
            if (step === shown) return;
            shown = step;
            row.forEach((glyph, spot) => {
              if (spelled[index][spot] === " ") return;
              const done = code.step > spot + 7;
              const started = code.step * 2.4 > spot;
              glyph.textContent = done || !started ? spelled[index][spot] : CODE[(step * 7 + spot * 5) % CODE.length];
              glyph.style.color = done || !started ? "" : "var(--hot)";
            });
          },
        });
      }
      if (index === 2) {
        const seats = row.map((glyph) => glyph.offsetLeft);
        const order = row.map((_, spot) => (spot * 5 + 4) % row.length);
        show.to(row, { x: (spot: number) => seats[order[spot]] - seats[spot], y: (spot: number) => (spot % 2 ? 16 : -16), rotation: (spot: number) => [-14, 9, 17, -8, 12][spot % 5], duration: 0.36, ease: "power3.inOut" });
        row.forEach((glyph, spot) => {
          show
            .set(glyph, { color: "var(--hot)", zIndex: 2 }, 0.42 + spot * 0.055)
            .to(glyph, { x: 0, y: 0, rotation: 0, duration: 0.34, ease: "back.out(1.5)" }, 0.42 + spot * 0.055)
            .set(glyph, { color: "", zIndex: 0 }, 0.76 + spot * 0.055);
        });
      }
      if (index === 3) {
        show.repeat(-1).repeatDelay(0.35);
        row.forEach((glyph, spot) => {
          const at = spot * 0.055;
          show
            .to(glyph, { scaleY: 0.66, scaleX: 1.16, transformOrigin: "50% 100%", duration: 0.12, ease: "sine.out" }, at)
            .to(glyph, { y: -46, scaleY: 1.12, scaleX: 0.92, duration: 0.2, ease: "power2.out" }, at + 0.12)
            .to(glyph, { rotation: spot % 2 ? 360 : -360, transformOrigin: "50% 50%", duration: 0.4, ease: "power1.inOut" }, at + 0.12)
            .to(glyph, { y: 0, scaleY: 1, scaleX: 1, duration: 0.2, ease: "power2.in" }, at + 0.32)
            .to(glyph, { scaleY: 0.78, scaleX: 1.12, transformOrigin: "50% 100%", duration: 0.06, ease: "sine.out" }, at + 0.52)
            .to(glyph, { scaleY: 1, scaleX: 1, duration: 0.45, ease: "elastic.out(1.1, 0.4)" }, at + 0.58)
            .set(glyph, { rotation: 0 }, at + 0.54);
        });
      }
      if (index === 4) {
        names[index].dataset.act = "deep";
        show.fromTo(row, { rotationY: -180, transformPerspective: 500 }, { rotationY: 0, duration: 0.75, stagger: 0.035, ease: "back.out(1.5)" });
      }
    };

    const onNameOver = (event: Event) => {
      if (event instanceof PointerEvent && event.pointerType !== "mouse") return;
      if (event.type === "focus" && !(event.currentTarget as HTMLElement).matches(":focus-visible")) return;
      const index = names.indexOf(event.currentTarget as HTMLElement);
      if (hover.row === index) return;
      if (hover.row >= 0) settleRow(hover.row);
      hover.row = index;
      hover.last = index;
      perform(index);
      if (mode === "flat" && gsap.ticker.time - hover.cheered > 1.4) {
        hover.cheered = gsap.ticker.time;
        window.dispatchEvent(new Event("bot:cheer"));
      }
    };
    const onNameOut = (event: Event) => {
      const index = names.indexOf(event.currentTarget as HTMLElement);
      if (hover.row !== index) return;
      hover.row = -1;
      settleRow(index);
      if (index === 0) gsap.to(mark, { autoAlpha: 0, scale: 0.94, duration: 0.16, overwrite: true });
    };
    names.forEach((name) => {
      name.addEventListener("pointerenter", onNameOver);
      name.addEventListener("pointerleave", onNameOut);
      name.addEventListener("focus", onNameOver);
      name.addEventListener("blur", onNameOut);
    });

    const place = (index: number, x: number, y: number, w: number, h: number) => {
      const key = `${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`;
      if (key === placed[index]) return;
      placed[index] = key;
      const name = names[index];
      const word = name.firstElementChild as HTMLElement;
      const sy = h / base.h;
      const [a, b, c] = natural[index];
      const want = w / sy;
      const wdth = want < b ? 50 + (50 * (want - a)) / (b - a) : 100 + (50 * (want - b)) / (c - b);
      const used = clamp(50, 150, wdth);
      const actual = used < 100 ? a + ((b - a) * (used - 50)) / 50 : b + ((c - b) * (used - 100)) / 50;
      word.style.fontVariationSettings = `"wdth" ${used.toFixed(1)}`;
      word.style.transform = `scaleX(${(w / actual).toFixed(4)})`;
      name.style.width = `${w.toFixed(1)}px`;
      name.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(1, ${sy.toFixed(4)})`;
    };

    const mails = all(".skill-mail").map((element, index) => ({ element, text: index, state: "off" as "off" | "fall" | "lie" | "held" | "toss", x: 0, y: 0, vx: 0, vy: 0, turn: 0, spin: 0, scale: 1, clock: 0, fromX: 0, fromY: 0, taken: false }));
    const crew = Array.from({ length: 5 }, (_, index) => ({ x: 0, home: 0, phase: index * 1.3, mail: -1, step: "rest" as "rest" | "fetch" | "bring", squash: 0, happy: 0, moving: 0 }));
    const counts = [0, 0, 0];
    const countEls = all(".skill-bin b");
    const binEls = all(".skill-bin");
    let nextText = 0;
    let dripAt = 0;
    let mailing = false;

    const dropMail = (many: number) => {
      let left = many;
      mails.forEach((mail) => {
        if (left === 0 || mail.state !== "off") return;
        left--;
        mail.text = nextText++ % MAIL.length;
        mail.element.textContent = MAIL[mail.text][0];
        mail.element.dataset.bin = String(MAIL[mail.text][1]);
        Object.assign(mail, { state: "fall", x: gsap.utils.random(lay.dropL, lay.dropR), y: lay.top - 90 - Math.random() * 380, vx: gsap.utils.random(-30, 30), vy: 0, turn: gsap.utils.random(-25, 25), spin: gsap.utils.random(-70, 70), scale: 1, taken: false });
      });
    };

    const clearMail = () => {
      mails.forEach((mail) => {
        mail.state = "off";
        mail.element.style.visibility = "hidden";
      });
      crew.forEach((worker, index) => Object.assign(worker, { mail: -1, step: "rest", x: lay.cabX + lay.cabW / 2, home: lay.cabX - lay.crewCell * 9 - (lay.crew - 1 - index) * Math.min(lay.crewCell * 13.5, (lay.cabX - lay.left - lay.crewCell * 15) / (lay.crew - 1)), moving: 0 }));
    };

    const work = (time: number, dt: number) => {
      const on = s.crew > 0.6;
      if (on && !mailing) {
        mailing = true;
        clearMail();
        dropMail(small() ? 5 : 7);
        dripAt = time + 5;
      }
      if (!on && mailing && s.crew < 0.05) {
        mailing = false;
        clearMail();
      }
      if (!mailing) return;
      if (on && time > dripAt) {
        dripAt = time + 2.6;
        dropMail(1);
      }
      const rest = lay.floorY - (small() ? 20 : 24);
      mails.forEach((mail) => {
        if (mail.state === "fall") {
          mail.vy += 1500 * dt;
          mail.x += mail.vx * dt;
          mail.y += mail.vy * dt;
          mail.turn += mail.spin * dt;
          if (mail.y > rest) {
            mail.y = rest;
            if (mail.vy > 260) {
              mail.vy *= -0.32;
              mail.spin *= 0.4;
            } else {
              mail.state = "lie";
              mail.vy = 0;
            }
          }
        }
        if (mail.state === "toss") {
          mail.clock = Math.min(1, mail.clock + dt / 0.5);
          const bin = MAIL[mail.text][1];
          const goalX = lay.cabX + (lay.cabW / 3) * (bin + 0.5);
          const goalY = lay.floorY - lay.cabH * 0.42;
          const t = mail.clock;
          mail.x = mail.fromX + (goalX - mail.fromX) * t;
          mail.y = mail.fromY + (goalY - mail.fromY) * t - Math.sin(t * Math.PI) * lay.cabH * (0.7 + bin * 0.22);
          mail.turn = t * 200;
          mail.scale = 1 - t * 0.72;
          if (t >= 1) {
            mail.state = "off";
            counts[bin]++;
            countEls[bin].textContent = String(counts[bin]);
            gsap.fromTo(binEls[bin], { scaleY: 0.86, scaleX: 1.05 }, { scaleY: 1, scaleX: 1, duration: 0.5, ease: "elastic.out(1.1, 0.4)", overwrite: true });
          }
        }
      });
      crew.slice(0, lay.crew).forEach((worker) => {
        const mail = mails[worker.mail];
        let goal = worker.home;
        if (worker.step === "rest" && on) {
          let best = -1;
          let gap = Infinity;
          mails.forEach((item, index) => {
            if (item.state !== "lie" || item.taken) return;
            const away = Math.abs(item.x - worker.x);
            if (away < gap) {
              gap = away;
              best = index;
            }
          });
          if (best >= 0) {
            mails[best].taken = true;
            worker.mail = best;
            worker.step = "fetch";
          }
        }
        if (worker.step === "fetch" && mail) goal = mail.x;
        const bin = mail ? MAIL[mail.text][1] : 0;
        if (worker.step === "bring") goal = lay.cabX - lay.crewCell * (10 + (2 - bin) * 4);
        const away = goal - worker.x;
        const speed = (worker.step === "rest" ? 130 : 300) * (small() ? 0.75 : 1);
        const step = clamp(-speed * dt, speed * dt, away);
        worker.x += step;
        worker.moving += ((Math.abs(away) > 2 ? 1 : 0) - worker.moving) * Math.min(1, dt * 12);
        worker.phase += dt * 15 * worker.moving;
        worker.squash *= Math.exp(-dt * 9);
        worker.happy = Math.max(0, worker.happy - dt);
        const lift = Math.abs(Math.sin(worker.phase)) * 9 * worker.moving;
        if (Math.abs(away) < 3 && mail) {
          if (worker.step === "fetch") {
            worker.step = "bring";
            mail.state = "held";
            worker.squash = 0.35;
          } else if (worker.step === "bring") {
            Object.assign(mail, { state: "toss", clock: 0, fromX: mail.x, fromY: mail.y });
            worker.step = "rest";
            worker.mail = -1;
            worker.squash = -0.25;
            worker.happy = 0.6;
          }
        }
        if (mail && mail.state === "held") {
          const ease = Math.min(1, dt * 14);
          mail.x += (worker.x - mail.x) * ease;
          mail.y += (lay.floorY - lift - lay.crewCell * 14.5 - 12 - mail.y) * ease;
          mail.turn += (Math.sin(worker.phase) * 5 - mail.turn) * ease;
        }
      });
      mails.forEach((mail) => {
        mail.element.style.visibility = mail.state === "off" ? "hidden" : "visible";
        mail.element.style.opacity = String(clamp(0, 1, s.crew * 2 - 0.4) * (small() ? clamp(0, 1, (mail.y - lay.top - 50) / 40) : 1));
        mail.element.style.transform = `translate(${mail.x.toFixed(1)}px, ${mail.y.toFixed(1)}px) translate(-50%, -50%) rotate(${mail.turn.toFixed(1)}deg) scale(${mail.scale.toFixed(3)})`;
      });
    };

    const poseAt = (clock: number) => {
      const t = ((clock % 1) + 1) % 1;
      const returning = t >= 0.5;
      const u = (t % 0.5) * 2;
      const air = clamp(0, 1, (u - 0.2) / 0.5);
      const flying = u > 0.2 && u < 0.7;
      const settle = u >= 0.7 ? (u - 0.7) / 0.3 : 0;
      const squash = u <= 0.2 ? Math.sin((u / 0.2) * Math.PI * 0.75) * 0.3 : flying ? -0.16 * Math.abs(Math.cos(air * Math.PI)) : Math.cos(settle * Math.PI * 3) * 0.3 * (1 - settle) ** 2;
      const spin = air < 0.5 ? 2 * air * air : 1 - (-2 * air + 2) ** 2 / 2;
      const from = returning ? lay.arcR : lay.arcL;
      const to = returning ? lay.arcL : lay.arcR;
      return { x: from + (to - from) * air, y: lay.ground, hop: Math.sin(air * Math.PI) ** 0.8 * lay.arcH, roll: spin * Math.PI * 2 * (returning ? -1 : 1), squash, happy: flying && air > 0.2 && air < 0.85 ? 1 : 0 };
    };

    const setMode = (next: string) => {
      if (next === mode) return;
      mode = next;
      window.dispatchEvent(new CustomEvent("bot:place", { detail: next }));
      canvas.style.visibility = next === "flat" ? "hidden" : "visible";
    };

    const resizeView = (x: number, y: number, w: number, h: number) => {
      if (view.x === x && view.y === y && view.w === w && view.h === h) return;
      Object.assign(view, { x, y, w, h });
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      Object.assign(canvas.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
    };

    const drawBot = (item: Model, look: Look, layer: "front" | "all") => {
      const at = botShader.at;
      const { shape, unit } = item;
      gl.bindVertexArray(item.array);
      gl.uniform2f(at("uFoot"), look.x, look.y);
      gl.uniform4f(at("uShape"), look.cell, unit, footOf(shape) * unit, shape.hh * unit);
      gl.uniform4f(at("uTurn"), look.yaw ?? 0, look.pitch ?? 0, look.roll ?? 0, look.persp ?? 0);
      gl.uniform4f(at("uPose"), look.squash ?? 0, look.lean ?? 0, look.hop ?? 0, 0);
      gl.uniform4f(at("uMode"), look.depth ?? 0, look.light ?? 0, look.wire ?? 0, look.alpha ?? 1);
      gl.uniform4f(at("uEyes"), look.lookX ?? 0, look.lookY ?? 0, look.open ?? 1, look.happy ?? 0);
      gl.uniform2f(at("uEyeMode"), look.face ?? 0, 0);
      gl.uniform2f(at("uBlush"), look.side ?? 0, look.blush ?? 0);
      gl.uniform1f(at("uHalf"), shape.hw);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, layer === "all" ? item.total : item.front);
    };

    const splash = (x: number, y: number) => {
      waves[wave] = { x, y, born: gsap.ticker.time };
      wave = (wave + 1) % 4;
    };

    const jump = (power = 1) => {
      gsap.killTweensOf(live, "hop,squash,happy,twang,sway,nap,open");
      Object.assign(live, { happy: 1, twang: 0, sway: 0, nap: 0, open: 1 });
      act("jump");
      gsap
        .timeline()
        .to(live, { squash: 0.2, duration: 0.11, ease: "sine.out" })
        .to(live, { squash: -0.12, hop: 1 * power, duration: 0.3, ease: "power2.out" })
        .to(live, { squash: -0.04, hop: 0, duration: 0.27, ease: "power2.in" })
        .call(() => {
          splash(0, 0);
          act("land");
        })
        .to(live, { squash: 0.24, duration: 0.07, ease: "sine.out" })
        .to(live, { squash: 0, duration: 0.7, ease: "elastic.out(1, 0.4)" })
        .set(live, { happy: 0 }, 1.3);
    };

    const heroUnit = () => Math.min((lay.right - lay.left) / (small() ? 2.6 : 3), (lay.footY - lay.top) / 2.5, 300);

    const compose = () => {
      width = front.clientWidth;
      height = steadyHeight();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = width;
      const H = height;
      const tiny = small();
      lay.corner = shared.corner;
      const unit = lay.corner.unit;
      if (hero.unit !== unit) {
        gl.deleteBuffer(hero.buffer);
        gl.deleteVertexArray(hero.array);
        hero = model(unit);
      }

      lay.edge = tiny ? 20 : clamp(20, 72, W * 0.044);
      lay.listTop = tiny ? (unit === 11 ? 92 : 102) : 108;
      lay.colW = tiny ? W - lay.edge * 2 : W * 0.35;
      lay.bigH = 100;
      lay.smallH = tiny ? clamp(12, 22, W * 0.032) : clamp(16, 28, H * 0.026);
      lay.gap = tiny ? clamp(9, 18, W * 0.024) : clamp(13, 26, H * 0.022);
      details.forEach((detail) => {
        detail.style.left = `${lay.edge}px`;
        detail.style.width = `${lay.colW}px`;
      });
      lay.detail = Math.max(...details.map((detail) => detail.offsetHeight)) + lay.gap * (tiny ? 1.9 : 2.5);
      base.h = 100;
      hover.row = -1;
      gsap.set(mark, { autoAlpha: 0 });
      names.forEach((name, index) => {
        settleRow(index, true);
        const word = name.firstElementChild as HTMLElement;
        const size = base.h / cap;
        name.style.height = `${base.h}px`;
        Object.assign(word.style, { fontSize: `${size}px`, lineHeight: `${base.h}px`, top: `${size * nudge}px`, transform: "none" });
        natural[index] = [50, 100, 150].map((wdth) => {
          word.style.fontVariationSettings = `"wdth" ${wdth}`;
          return word.offsetWidth;
        });
        ratio[index] = (natural[index][0] + (natural[index][1] - natural[index][0]) * 0.72) / base.h;
        placed[index] = "";
      });
      const widest = Math.max(...ratio);
      lay.bigH = Math.min(lay.colW / widest, H * 0.12);
      const listEnd = lay.listTop + 4 * (lay.smallH + lay.gap) + lay.bigH + lay.detail;
      lay.left = tiny ? lay.edge : W * 0.45;
      lay.right = W - lay.edge;
      lay.top = tiny ? listEnd + 6 : 100;
      lay.base = H - (tiny ? 26 : 36);
      const roomW = lay.right - lay.left;
      const roomH = lay.base - lay.top;
      const midX = lay.left + roomW / 2;

      const introTop = tiny ? 104 : clamp(96, 150, H * 0.145);
      intro.style.transform = `translate(${lay.edge}px, ${introTop}px)`;
      const posterTop = introTop + intro.offsetHeight + (tiny ? 26 : H * 0.05);
      const posterEnd = tiny ? H - (unit === 11 ? 182 : 226) : H - Math.max(34, H * 0.06);
      const pitch = (posterEnd - posterTop) / 5;
      const posterH = Math.min(tiny ? Math.min(pitch * 0.4, pitch - whys[0].offsetHeight - 22) : pitch * 0.58, (tiny ? W - lay.edge * 2 : W * 0.55) / widest);
      const rowGap = (posterEnd - posterTop - posterH - (tiny ? whys[0].offsetHeight + 7 : 0)) / 4;
      poster = names.map((_, index) => ({ x: lay.edge, y: posterTop + index * rowGap, w: ratio[index] * posterH, h: posterH }));
      whys.forEach((why, index) => {
        const spot = poster[index];
        Object.assign(why.style, { left: `${tiny ? lay.edge : lay.edge + widest * posterH + W * 0.045}px`, top: `${tiny ? spot.y + posterH + 7 : spot.y + posterH - why.offsetHeight * 0.885}px` });
      });

      lay.u1 = Math.min(roomW / 2.95, roomH / 3.05);
      lay.u2 = Math.min(roomW / 2.05, roomH / 2.86);
      lay.floorY = H - (tiny ? 22 : 34);
      lay.cabW = tiny ? roomW * 0.58 : Math.min(roomW * 0.53, 560);
      lay.cabH = tiny ? 88 : clamp(110, 170, H * 0.18);
      lay.cabX = lay.right - lay.cabW;
      lay.mailW = tiny ? 104 : 168;
      lay.dropL = lay.left + lay.mailW * (tiny ? 0.42 : 0.4);
      lay.dropR = lay.cabX - lay.mailW * (tiny ? 0.1 : 0.35);
      lay.crew = tiny ? 3 : 5;
      lay.crewCell = tiny ? 3.4 : clamp(4, 6, H * 0.0062);
      const cabinet = one(".skill-cabinet");
      Object.assign(cabinet.style, { left: `${lay.cabX}px`, top: `${lay.floorY - lay.cabH}px`, width: `${lay.cabW}px`, height: `${lay.cabH}px` });
      Object.assign(one(".skill-ground").style, { left: `${lay.left}px`, top: `${lay.floorY}px`, width: `${roomW}px` });
      mails.forEach((mail) => (mail.element.style.width = `${lay.mailW}px`));
      const more = one(".skill-more");
      Object.assign(more.style, { left: `${lay.left}px`, top: `${tiny ? lay.top : lay.top + 14}px` });

      const panel = one(".skill-timeline");
      Object.assign(panel.style, { left: `${lay.left}px`, width: `${roomW}px`, top: `${lay.base - panel.offsetHeight}px` });
      lay.u4 = clamp(38, 170, Math.min(roomW * 0.15, roomH * 0.19));
      lay.ground = lay.base - panel.offsetHeight - (tiny ? 18 : 30);
      lay.arcL = lay.left + lay.u4 * 1.05;
      lay.arcR = lay.right - lay.u4 * 1.05;
      lay.arcH = Math.max(40, lay.ground - lay.top - lay.u4 * 2.25);

      const scale = tiny ? Math.max(0.62, W / 820) : Math.max(W, H * 1.4) / 1280;
      lay.tile = 46 * scale;
      lay.reach = 1650 * scale;
      lay.persp = 0.001 / scale;
      lay.footX = tiny ? W / 2 : midX;
      lay.footY = tiny ? H - 96 : H * 0.8;
      const list: number[] = [];
      const spanL = Math.min(lay.reach, lay.footX * 2.6);
      const spanR = Math.min(lay.reach, (W - lay.footX) * 2.6);
      for (let z = -lay.reach; z < 620 * scale; z += lay.tile) for (let x = -Math.ceil(spanL / lay.tile) * lay.tile; x < spanR; x += lay.tile) list.push(x, Math.round(z / lay.tile) * lay.tile, Math.random());
      tiles = list.length / 3;
      gl.bindBuffer(gl.ARRAY_BUFFER, floorBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.STATIC_DRAW);

      stop?.();
      reel?.kill();
      film?.kill();
      s = zero();
      Object.assign(s, { x: lay.corner.x, y: lay.corner.y, cell: lay.corner.cell, curX: W * 0.5, curY: H * 0.6 });
      const toys = all(".skill-play");
      gsap.set(toys, { autoAlpha: 0 });
      gsap.set([cabinet, ".skill-ground"], { y: H * 0.4 });
      gsap.set(".skill-wash", { clipPath: `circle(0px at ${lay.footX}px ${lay.footY}px)` });

      const c1 = lay.u1 / unit;
      const c2 = lay.u2 / unit;
      const u3 = clamp(44, 130, Math.min((lay.floorY - lay.cabH - lay.top) / 2.7, lay.cabW / 2.6));
      const u5 = heroUnit();
      const y1 = lay.top + roomH / 2 + lay.u1 * 0.98 + (tiny ? 8 : 4);
      const y2 = lay.top + (roomH + lay.u2 * 2.81) / 2;
      const line = gsap.timeline({ defaults: { ease: "sine.inOut" } });
      const leap = (at: number, length: number, high: number, to: gsap.TweenVars) => {
        line
          .to(s, { squash: 0.2, duration: 0.14, ease: "sine.out" }, at - 0.14)
          .to(s, { squash: -0.12, duration: 0.16, ease: "sine.out" }, at)
          .to(s, { ...to, duration: length }, at)
          .to(s, { hop: high, duration: length * 0.46, ease: "power2.out" }, at)
          .to(s, { hop: 0, duration: length * 0.54, ease: "power2.in" }, at + length * 0.46)
          .to(s, { squash: 0.24, duration: 0.09, ease: "sine.out" }, at + length)
          .to(s, { squash: 0, duration: 0.5, ease: "elastic.out(1, 0.42)" }, at + length + 0.09);
      };
      const turn = (index: number, at: number) => line.to(s, { act: index, duration: 0.7, ease: "power3.inOut" }, at);
      const show = (index: number, at: number, until: number) => {
        line.fromTo(toys[index], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25, ease: "none" }, at);
        line.to(toys[index], { autoAlpha: 0, duration: 0.2, ease: "none" }, until);
      };

      line.to(s, { list: 1, duration: 1.1, ease: "none" }, 0.75);
      leap(0.95, 0.95, H * 0.16, { x: midX, y: y1, cell: c1 });
      show(0, 2, 5.4);
      line
        .to(s, { wire: 1, duration: 0.5, ease: "none" }, 2)
        .to(s, { grab: 1, duration: 0.45, ease: "power2.inOut" }, 2.15)
        .to(s, { hw: 1.04, hh: 0.42, duration: 0.6 }, 2.65)
        .to(s, { hw: 0.58, hh: 0.68, duration: 0.65 }, 3.3)
        .to(s, { hw: 0.78, hh: 0.5, duration: 0.5, ease: "back.out(1.6)" }, 4)
        .to(s, { wire: 0, duration: 0.5, ease: "none" }, 4.35)
        .to(s, { grab: 0, curX: W * 0.42, curY: H * 1.1, duration: 0.5, ease: "power2.in" }, 4.55);

      turn(1, 5.5);
      leap(5.75, 0.6, H * 0.07, { x: midX, y: y2, cell: c2 });
      line.to(s, { grow: 1, duration: 0.6, ease: "back.out(1.5)" }, 6.3);
      show(1, 6.75, 9.75);
      line.to(s, { grow: 0, duration: 0.4, ease: "power2.inOut" }, 9.85);

      turn(2, 10);
      line.to([cabinet, ".skill-ground"], { y: 0, duration: 0.6, ease: "power3.out" }, 10);
      leap(10.35, 0.8, H * 0.12, { x: lay.cabX + lay.cabW / 2, y: lay.floorY - lay.cabH, cell: u3 / unit });
      show(2, 11.2, 14.4);
      line
        .to(s, { crew: 1, duration: 0.7, ease: "back.out(1.6)" }, 11.2)
        .to(s, { sleep: 1, duration: 0.3 }, 11.6)
        .to(s, { sleep: 0, duration: 0.15 }, 14.45)
        .to(s, { crew: 0, duration: 0.35, ease: "power2.in" }, 14.45)
        .to([cabinet, ".skill-ground"], { y: H * 0.4, duration: 0.5, ease: "power3.in" }, 14.7);

      turn(3, 14.75);
      leap(14.7, 0.8, H * 0.14, { x: lay.arcL, y: lay.ground, cell: lay.u4 / unit });
      show(3, 15.6, 18.5);
      line.to(s, { pose: 1, duration: 0.3 }, 15.6).to(s, { pose: 0, duration: 0.3 }, 18.5);

      turn(4, 18.75);
      leap(18.85, 0.85, H * 0.14, { x: lay.footX, y: lay.footY, cell: u5 / unit });
      const full = Math.PI * 2;
      line
        .to(s, { yaw: -1.5, duration: 0.75, ease: "power2.inOut" }, 19.75)
        .to(".skill-wash", { clipPath: `circle(${Math.ceil(Math.hypot(W, H) * 1.05)}px at ${lay.footX}px ${lay.footY}px)`, duration: 0.95, ease: "power2.in" }, 20.6)
        .to(s, { depth: 1, duration: 1.15, ease: "none" }, 20.75)
        .to(s, { light: 1, duration: 0.5, ease: "none" }, 20.75)
        .to(s, { pitch: 0.245, persp: lay.persp, duration: 0.9 }, 20.75)
        .to(s, { yaw: -full - 0.5, duration: 1.75, ease: "power2.inOut" }, 20.75)
        .to(s, { hop: H * (tiny ? 0.07 : 0.13), duration: 0.7, ease: "power2.out" }, 20.95)
        .to(s, { floor: 1, duration: 1.3, ease: "none" }, 20.9)
        .to(s, { hop: 0, duration: 0.55, ease: "power2.in" }, 21.85)
        .to(s, { squash: 0.26, duration: 0.09, ease: "sine.out" }, 22.4)
        .to(s, { squash: 0, duration: 0.6, ease: "elastic.out(1, 0.4)" }, 22.49);
      show(4, 22.3, 25);
      line.to(s, { free: 1, duration: 0.2 }, 22.6).to(s, { free: 0, duration: 0.6 }, 24.95);
      leap(25, 0.85, H * 0.2, { x: lay.corner.x, y: lay.corner.y, cell: lay.corner.cell });
      line.to(s, { yaw: -full, pitch: 0, persp: 0, duration: 0.7 }, 25).to(s, { depth: 0, light: 0, duration: 0.55, ease: "power2.in" }, 25.15);
      line.to({}, { duration: 0.01 }, LENGTH - 0.01);

      film = line;
      let fed = false;
      line.eventCallback("onUpdate", () => {
        const now = line.time();
        if (!fed && now > 7.3 && now < 9) {
          fed = true;
          document.querySelector<HTMLButtonElement>(".skill-snacks button:nth-child(2)")?.dispatchEvent(new Event("snack"));
        }
        if (lastFilm < 22.4 && now >= 22.4 && now < 24) {
          splash(0, 0);
          act("land");
        }
        if (lastFilm < 20.8 && now >= 20.8 && now < 22) act("depth");
        if (lastFilm < 4.8 && now >= 4.8 && now < 6) gsap.fromTo(live, { happy: 1 }, { happy: 1, duration: 1, onComplete: () => void (live.happy = 0) });
        lastFilm = now;
      });
      reel = gsap
        .timeline({ paused: true })
        .to(s, { lit: 5, duration: LEAD - 0.7, ease: "none" }, 0)
        .add(line, LEAD);
      stop = follow(reel, section, front);
      mailing = false;
      clearMail();
    };

    const frameBox = one(".skill-frame");
    const frameTag = one(".skill-size");
    const roundDot = one(".skill-round");
    const faceTap = one(".skill-face");
    const cursor = one(".skill-cursor");
    const app = one(".skill-app");
    const snooze = one(".skill-snooze");
    const range = one<HTMLInputElement>(".skill-timeline input");
    const head = one(".skill-head");
    const plays = all(".skill-play");

    const tick = (time: number, deltaMs: number) => {
      if (!film || !activeRef.current) return;
      const dt = Math.min(deltaMs / 1000, 0.05);
      const rect = section.getBoundingClientRect();
      const now = film.time();
      shared.skills = reel ? reel.time() : 0;
      const above = rect.top > height;
      const gone = rect.bottom <= 0;
      setMode(above || (now <= 0.8 && !gone) ? "flat" : gone || now >= 25.86 ? (Math.max(shared.talk.w, shared.play.w) < 0.002 ? "deep" : shared.talk.w > shared.play.w ? "talk" : "play") : "stage");
      const { talk: ask, play } = shared;
      const both = Math.max(0, ask.w) + Math.max(0, play.w);
      const part = both > 0 ? Math.max(0, ask.w) / both : 1;
      const chat = gone || now >= 25.86 ? Math.min(1, both) : 0;
      const between = (key: "x" | "y" | "u" | "hop" | "squash") => play[key] * (1 - part) + ask[key] * part;
      const talk = { x: between("x"), y: between("y"), u: between("u"), hop: between("hop"), squash: between("squash"), bw: play.bw * play.k + ask.bw * ask.k, bh: play.bh * play.k + ask.bh * ask.k };
      const amber = now > 21.05 && rect.bottom > 60 && rect.top < 60;
      if (amber !== toned || (amber && page.dataset.tone !== "amber")) {
        toned = amber;
        if (amber) page.dataset.tone = "amber";
        else delete page.dataset.tone;
      }
      front.style.color = now > 21.05 ? "#0c0b0a" : "";
      front.dataset.wash = now > 21.05 ? "true" : "false";

      if (above) return;
      const nowTheme = page.dataset.theme === "dark" ? 1 : 0;
      if (nowTheme !== theme) {
        theme = nowTheme;
        gsap.to(paint, { mix: theme, duration: 0.35, ease: "sine.inOut" });
        if (mode === "deep") jump(0.8);
      }

      if (!gone) {
        const act = s.act;
        let y = lay.listTop;
        names.forEach((name, index) => {
          const weight = clamp(0, 1, 1 - Math.abs(act - index));
          const go = gsap.parseEase("power3.inOut")(clamp(0, 1, s.list * 1.5 - index * 0.125));
          const h = lay.smallH + (lay.bigH - lay.smallH) * weight;
          const w = ratio[index] * h;
          const wide = poster[index];
          heat[index] += ((hover.row === index ? 1 : 0) - heat[index]) * (1 - Math.exp(-dt * 14));
          const warm = heat[index];
          const lit = Math.max(clamp(0, 1, (s.lit - index) * 1.6), warm);
          const mix = (a: number, b: number) => a + (b - a) * go;
          const atY = mix(wide.y, y);
          const atW = mix(wide.w, w);
          const atH = mix(wide.h, h);
          place(index, mix(wide.x, lay.edge), atY, atW, atH);
          const calm = 1 - go * (1 - weight) * (toned ? 0.5 : 0.66) * (1 - warm);
          const quiet = 1 - (hover.on - warm * hover.on) * 0.72 * (1 - go);
          name.style.opacity = String((0.13 + 0.87 * lit) * calm * quiet);
          if (index === 0) {
            const pad = atH * 0.2;
            Object.assign(mark.style, { left: `${lay.edge - pad}px`, top: `${atY - pad}px`, width: `${atW + pad * 2}px`, height: `${atH + pad * 2}px` });
          }
          if (index === 4 && warm > 0.01) {
            const reach = warm * 9;
            const aimX = clamp(-1, 1, (pointer.x - lay.edge - atW / 2) / (atW / 2));
            const aimY = clamp(-1, 1, (pointer.y - rect.top - atY - atH / 2) / atH);
            name.style.setProperty("--dx", `${(-aimX * reach * 0.19).toFixed(2)}px`);
            name.style.setProperty("--dy", `${((0.72 - aimY * 0.4) * reach * 0.4).toFixed(2)}px`);
          }
          const leave = clamp(0, 1, 1 - s.list * 5);
          whys[index].style.opacity = String(lit * leave * quiet);
          whys[index].style.transform = `translateX(${((1 - lit) * -18 + warm * (small() ? 0 : 14)).toFixed(1)}px)`;
          whys[index].style.visibility = leave > 0 ? "visible" : "hidden";
          if (index === 0) intro.style.opacity = String(leave);
          const detail = details[index];
          const shown = clamp(0, 1, (weight - 0.7) / 0.3) * clamp(0, 1, s.list * 5 - 4);
          detail.style.visibility = shown > 0 ? "visible" : "hidden";
          detail.style.opacity = String(shown);
          detail.style.transform = `translateY(${(y + h + lay.gap * 1.45 + (1 - shown) * 14).toFixed(1)}px)`;
          y += h + lay.gap + lay.detail * weight;
        });
        const row = clamp(0, 4, Math.floor(s.lit));
        const step = row === 0 ? 1 : clamp(0, 1, (s.lit - row) / 0.42);
        const slide = step * step * (3 - 2 * step);
        const last = poster[Math.max(0, row - 1)];
        const next = poster[row];
        const size = next.h * 0.24;
        const edgeOf = (spot: { x: number; w: number }) => spot.x + spot.w + next.h * 0.08;
        hover.on += ((hover.row >= 0 ? 1 : 0) - hover.on) * (1 - Math.exp(-dt * 14));
        const held = poster[hover.last];
        const restX = edgeOf(last) + (edgeOf(next) - edgeOf(last)) * slide + Math.sin(step * Math.PI) * next.h * 0.7;
        const restY = last.y + (next.y - last.y) * slide * slide + next.h - size;
        const chase = 1 - Math.exp(-dt * 16);
        if (hover.on < 0.02) Object.assign(hover, { x: restX, y: restY });
        hover.x += ((hover.row >= 0 ? edgeOf(held) + next.h * (hover.last === 0 ? 0.3 : 0.06) : restX) - hover.x) * chase;
        hover.y += ((hover.row >= 0 ? held.y + next.h - size : restY) - hover.y) * chase;
        const dotX = hover.x;
        const dotY = hover.y;
        const keep = clamp(0, 1, 1 - s.list * 5);
        dot.style.visibility = keep > 0 ? "visible" : "hidden";
        dot.style.transform = `translate(${(dotX + size / 2).toFixed(1)}px, ${(dotY + size / 2).toFixed(1)}px) translate(-50%, -50%) rotate(${(slide * 180).toFixed(1)}deg) scale(${(size * keep).toFixed(3)})`;
        plays.forEach((play) => {
          const off = getComputedStyle(play).visibility === "hidden";
          if (play.inert !== off) play.inert = off;
        });
      }

      const shape: Shape = { hw: s.hw, hh: s.hh, hr: s.hr, grow: s.grow, bw: chat > 0 ? talk.bw : 0, bh: chat > 0 ? talk.bh : 0, hat: chat > 0 ? play.hat : 0, size: chat > 0 ? play.size : 0 };
      if (mine.touched) {
        const own = gone ? 1 : s.list;
        shape.hw += (mine.hw - shape.hw) * own;
        shape.hh += (mine.hh - shape.hh) * own;
        shape.hr += (mine.hr - shape.hr) * own;
      }
      sculpt(hero, shape, s.depth > 0 && !gone);
      Object.assign(shared.shape, { hw: shape.hw, hh: shape.hh, hr: shape.hr });
      shared.face = mine.face;
      const unit = hero.unit;
      const pose = poseAt(motion.clock);
      if (!motion.held && s.pose > 0) motion.clock = (motion.clock + dt / 3.6) % 1;
      if (!motion.held) range.value = String(Math.round(motion.clock * 1000));
      head.style.left = `${motion.clock * 100}%`;

      const look: Look & { hop: number } = { x: s.x, y: s.y, cell: s.cell, hop: s.hop, yaw: s.yaw, pitch: s.pitch, persp: s.persp, squash: s.squash, depth: s.depth, light: s.light, wire: s.wire, roll: 0 };
      if (gone) Object.assign(look, { ...lay.corner, hop: 0, yaw: 0, pitch: 0, persp: 0, squash: 0, depth: 0, light: 0, wire: 0 });
      if (s.pose > 0 && !gone) {
        const p = s.pose;
        look.x += (pose.x - look.x) * p;
        look.hop += pose.hop * p;
        look.squash = look.squash! + pose.squash * p;
        look.roll = p > 0.98 ? pose.roll : 0;
      }
      if (mine.touched) {
        const halfPx = (shape.hw + 0.22) * unit * look.cell;
        const highPx = (footOf(shape) + shape.hh + 0.54) * unit * look.cell;
        const sideRoom = Math.min(look.x - (small() || gone || chat > 0 ? 4 : Math.min(look.x * 0.8, lay.left - 20)), window.innerWidth - look.x - 4);
        const upRoom = gone || chat > 0 ? highPx : Math.max(60, look.y - (small() ? lay.top - 10 : 90));
        look.cell *= Math.min(1, sideRoom / halfPx, upRoom / highPx);
      }
      if (chat > 0) {
        look.x += (talk.x - look.x) * chat;
        look.y += (talk.y - look.y) * chat;
        look.cell += (talk.u / unit - look.cell) * chat;
        look.hop += talk.hop;
        look.squash = look.squash! + talk.squash;
      }
      const tall = look.cell * unit * 2;
      look.hop += live.hop * tall * 0.55;
      look.squash = look.squash! + live.squash + live.munch + Math.sin(time * 2) * 0.035 * live.nap + (0.05 + Math.sin(time * 11) * 0.035) * live.pet + (s.sleep > 0 ? Math.sin(time * 2.1) * 0.035 * s.sleep : 0);
      if (!drag.on) {
        live.spin *= Math.exp(-dt * 1.7);
        if (Math.abs(live.spin) < 0.01) live.spin = 0;
      }
      if (s.free > 0) {
        live.turn += live.spin * dt;
        drag.spun = Math.max(0, drag.spun + (drag.on ? 0 : Math.abs(live.spin) * dt) - dt * 2);
        if (drag.spun > 7) {
          drag.spun = 0;
          act("dizzy");
        }
      } else if (now > 25.5) {
        live.turn = 0;
        live.spin = 0;
      }
      const solid = gone ? 0 : s.depth;
      look.yaw = look.yaw! + live.turn * (gone ? 0 : s.free) + live.kick * solid;
      look.x += clamp(-0.85, 0.85, live.kick) * (1 - solid) * look.cell * unit * 0.16;
      live.tilt += (clamp(-1, 1, (pointer.x - look.x) / Math.max(1, look.cell * unit)) * live.pet - live.tilt) * (1 - Math.exp(-dt * 7));
      look.roll = look.roll! + live.tilt * 0.17 - live.kick * 0.22 + Math.sin(time * 7) * live.sway * 0.13;
      look.roll *= 1 - chat;

      const middleY = look.y - look.hop - tall * 0.5;
      const dx = pointer.x - look.x;
      const dy = pointer.y - middleY;
      const span = Math.max(1, Math.hypot(dx, dy));
      const pull = pointer.seen ? Math.min(1, span / 260) : 0;
      const ease = 1 - Math.exp(-dt * 9);
      const watch = s.crew > 0.5 || s.pose > 0.5 || live.nap > 0.5 ? 0 : 1;
      live.lookX += ((dx / span) * pull * 0.13 * watch - live.lookX) * ease;
      live.lookY += ((dy / span) * pull * 0.07 * watch - live.lookY) * ease;
      const speed = dt > 0 ? (look.x - lastX) / dt / Math.max(1, look.cell) : 0;
      lastX = look.x;
      live.lean += (Math.sin(time * 1.7) * 0.1 - clamp(-0.7, 0.7, speed * 0.008) - live.lean) * ease;
      if (solid > 0.9) look.yaw += live.lookX * 2.6;
      if (time > blinkAt && live.nap < 0.1) {
        blinkAt = time + 2.5 + Math.random() * 3;
        gsap.to(live, { open: 0, duration: 0.07, yoyo: true, repeat: 1, ease: "sine.inOut" });
      }
      Object.assign(look, { open: live.open * (1 - (gone ? 0 : s.sleep)) * (1 - live.nap), happy: s.sleep > 0.3 && !gone ? 0 : Math.max(live.happy, s.pose > 0.9 ? pose.happy : 0), side: live.side, blush: live.blush, lookX: live.lookX, lookY: live.lookY, lean: live.lean + Math.sin(time * 34) * live.twang * 0.85 + Math.sin(time * 7) * live.sway * 0.8, face: gone || s.list > 0.3 ? mine.face : 0 });

      Object.assign(shared, { x: look.x, y: look.y - look.hop - (footOf(shape) + shape.hh) * look.cell * unit, unit: look.cell * unit });
      Object.assign(shared.body, { x: look.x, foot: look.y - look.hop, squash: look.squash, unit: look.cell * unit });
      if (!gone) {
        work(time, dt);
        const unitPx = look.cell * unit;
        const foot = look.y - look.hop;
        if (now > 1.6 && now < 5.8) {
          const halfW = (shape.hw + 0.3) * unitPx;
          const highPx = (2 * shape.hh + 0.965 + 0.2) * unitPx;
          const top = foot + 0.1 * unitPx - highPx;
          Object.assign(frameBox.style, { width: `${halfW * 2}px`, height: `${highPx}px`, transform: `translate(${look.x - halfW}px, ${top}px)` });
          frameTag.textContent = `${Math.round(halfW * 2)} × ${Math.round(highPx)}`;
          const headTop = 0.1 * unitPx + 0.515 * unitPx;
          const inset = (0.13 + Math.min(shape.hr, shape.hh) * 0.3) * unitPx;
          roundDot.style.transform = `translate(${halfW - (shape.hw - 0.02) * unitPx + inset}px, ${headTop + inset}px)`;
          Object.assign(faceTap.style, { width: `${(shape.hw - 0.3) * 2 * unitPx}px`, height: `${(shape.hh - 0.17) * 2 * unitPx}px`, transform: `translate(${halfW - (shape.hw - 0.3) * unitPx}px, ${headTop + 0.15 * unitPx}px)` });
          const hold = mine.touched ? 0 : s.grab;
          cursor.style.opacity = mine.touched ? "0" : "1";
          cursor.style.transform = `translate(${s.curX + (look.x + halfW - s.curX) * hold}px, ${s.curY + (top - s.curY) * hold}px)`;
        }
        if (now > 6.4 && now < 10.2) {
          const w = 0.86 * 2 * unitPx;
          const scale = w / app.offsetWidth;
          const centre = foot - (0.2 + 0.42 * Math.min(1, s.grow)) * unitPx * (1 - look.squash!);
          app.style.transform = `translate(${look.x}px, ${centre}px) translate(-50%, -50%) scale(${(scale * (1 + look.squash! * 0.7)).toFixed(4)}, ${(scale * (1 - look.squash!)).toFixed(4)})`;
        }
        if (s.crew > 0) snooze.style.transform = `translate(${look.x + unitPx * 0.75}px, ${foot - unitPx * 1.9}px) scale(${clamp(0.7, 1.4, unitPx / 90)})`;
      }

      if (mode === "flat") return;
      if (chat > 0 && play.zoom === 1) return;
      if (mode === "deep" && gone) {
        const r = lay.corner.unit * lay.corner.cell;
        resizeView(Math.floor(lay.corner.x - r * 1.5), Math.floor(lay.corner.y - r * 3.1), Math.ceil(r * 3), Math.ceil(r * 3.4));
      } else resizeView(0, 0, window.innerWidth, window.innerHeight);

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LESS);
      gl.disable(gl.BLEND);

      const over = Math.min(0, rect.bottom - height);
      if (s.floor > 0 && !gone) {
        const at = floorShader.at;
        gl.useProgram(floorShader.program);
        gl.bindVertexArray(floorArray);
        gl.uniform2f(at("uView"), view.w, view.h);
        gl.uniform2f(at("uOrigin"), view.x, view.y - over);
        gl.uniform2f(at("uFoot"), lay.footX, lay.footY);
        const tilt = now > 24.9 ? 0.245 : s.pitch;
        const persp = now > 24.9 ? lay.persp : s.persp;
        gl.uniform4f(at("uTurn"), 0, tilt, 0, persp);
        gl.uniform4f(at("uGrid"), lay.tile, s.floor, lay.reach, u5Shadow());
        gl.uniform3fv(at("uWave[0]"), waves.flatMap((item) => [item.x, item.y, time - item.born]));
        const sinP = Math.sin(tilt);
        const cosP = Math.cos(tilt);
        const sy = pointer.y - over - lay.footY;
        const z = sy / Math.max(0.001, sinP + sy * persp * cosP);
        const near = 1 / Math.max(0.12, 1 - z * cosP * persp);
        const hit = pointer.seen && z < 600 && z > -lay.reach && sinP + sy * persp * cosP > 0.02;
        pointer.over += ((hit && !drag.on ? 1 : 0) - pointer.over) * ease;
        const away = now > 25 ? clamp(0, 1, (25.4 - now) / 0.4) : 1;
        gl.uniform4f(at("uPoint"), (pointer.x - lay.footX) / near, z, pointer.over * s.floor, clamp(0, 1, 1 - look.hop / (tall * 1.4)) * s.floor * away);
        gl.uniform3f(at("uAccent"), ...ACCENT);
        const cut = Math.round(Math.max(0, view.h - rect.bottom) * dpr);
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(0, cut, canvas.width, canvas.height - cut);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, tiles);
        gl.disable(gl.SCISSOR_TEST);
      }

      if (now > 24.95) gl.clear(gl.DEPTH_BUFFER_BIT);
      const at = botShader.at;
      gl.useProgram(botShader.program);
      gl.uniform2f(at("uView"), view.w, view.h);
      gl.uniform2f(at("uOrigin"), view.x, view.y);
      gl.uniform3f(at("uBody"), ...blend(INK, PAPER, paint.mix));
      gl.uniform3f(at("uInk"), ...blend(INK, PAPER, paint.mix));
      gl.uniform3f(at("uAccent"), ...ACCENT);
      gl.uniform1f(at("uBox"), 5 / 6);
      gl.uniform1f(at("uLine"), 1.25);

      if (s.pose > 0 && !gone) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.disable(gl.DEPTH_TEST);
        const count = small() ? 5 : 7;
        for (let i = 0; i < count; i++) {
          const ghost = poseAt((0.2 + (i / (count - 1)) * 0.5) / 2);
          drawBot(hero, { x: ghost.x, y: ghost.y, hop: ghost.hop, roll: ghost.roll, squash: ghost.squash, cell: look.cell, wire: 1, alpha: 0.3 * s.pose, open: 1, face: mine.face }, "front");
        }
        gl.disable(gl.BLEND);
        gl.enable(gl.DEPTH_TEST);
      }
      if (s.crew > 0 && !gone) {
        crew.slice(0, lay.crew).forEach((worker, index) => {
          const born = clamp(0, 1.15, s.crew * 1.6 - index * 0.12);
          const lift = Math.abs(Math.sin(worker.phase)) * 9 * worker.moving;
          if (born > 0) drawBot(mini, { x: worker.x, y: lay.floorY, cell: lay.crewCell * born, hop: lift, squash: worker.squash + (worker.moving < 0.2 ? Math.sin(time * 3 + index) * 0.03 : 0), open: 1, happy: worker.happy > 0 ? 1 : 0, lean: Math.sin(worker.phase) * 0.15 }, "front");
        });
      }
      drawBot(hero, look, (look.depth ?? 0) > 0 ? "all" : "front");
    };
    const u5Shadow = () => heroUnit() * 0.95;

    const onMove = (event: PointerEvent) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.seen = event.pointerType !== "touch" || drag.on;
      if (!drag.on && mode === "stage" && s.free > 0.9 && event.target === world && event.pointerType === "mouse") {
        const high = shared.unit * hero.shape.hh * 2;
        const top = shared.y;
        if (event.clientY > top - 12 && event.clientY < top + high * 0.45 && Math.abs(event.clientX - shared.x) < shared.unit * hero.shape.hw) stroke(event.clientX);
      }
      if (drag.on) {
        const step = event.clientX - drag.x;
        drag.x = event.clientX;
        drag.moved += Math.abs(step);
        const since = Math.max(8, event.timeStamp - drag.last) / 1000;
        drag.last = event.timeStamp;
        live.turn += step * 0.011;
        drag.spun += Math.abs(step) * 0.011;
        live.spin = clamp(-14, 14, live.spin * 0.6 + ((step * 0.011) / since) * 0.4);
      }
    };
    const world = one(".skill-world");
    const onWorldDown = (event: PointerEvent) => {
      if (event.button) return;
      Object.assign(drag, { on: true, x: event.clientX, y: event.clientY, last: event.timeStamp, moved: 0 });
      live.spin = 0;
      world.setPointerCapture(event.pointerId);
    };
    const onWorldUp = (event: PointerEvent) => {
      if (!drag.on) return;
      drag.on = false;
      if (event.type === "pointerup" && drag.moved < 6 && Math.abs(event.clientY - drag.y) < 10) {
        live.spin = 0;
        if (event.clientY < shared.y - 4 && Math.abs(event.clientX - shared.x) < shared.unit * 0.4) act("twang");
        else jump();
      }
      if (event.timeStamp - drag.last > 90) live.spin = 0;
    };
    const onWorldKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        live.spin = event.key === "ArrowLeft" ? -4 : 4;
      } else if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        jump();
      }
    };
    world.addEventListener("pointerdown", onWorldDown);
    world.addEventListener("pointerup", onWorldUp);
    world.addEventListener("pointercancel", onWorldUp);
    world.addEventListener("keydown", onWorldKey);

    const claim = () => {
      if (mine.touched) return;
      Object.assign(mine, { touched: true, hw: s.hw, hh: s.hh, hr: s.hr });
    };
    const handles = all(".skill-grip").concat(roundDot);
    let grip: { kind: string; x: number; y: number; hw: number; hh: number; hr: number } | null = null;
    const onGripDown = (event: PointerEvent) => {
      claim();
      const target = event.currentTarget as HTMLElement;
      target.setPointerCapture(event.pointerId);
      grip = { kind: target.dataset.kind!, x: event.clientX, y: event.clientY, hw: mine.hw, hh: mine.hh, hr: mine.hr };
      live.happy = 0;
      event.preventDefault();
    };
    const limit = () => {
      mine.hw = clamp(0.5, 1.1, mine.hw);
      mine.hh = clamp(0.34, 0.8, mine.hh);
      mine.hr = clamp(0.03, Math.min(mine.hw, mine.hh), mine.hr);
    };
    const onGripMove = (event: PointerEvent) => {
      if (!grip) return;
      const dx = (event.clientX - grip.x) / lay.u1;
      const dy = (event.clientY - grip.y) / lay.u1;
      if (grip.kind === "round") mine.hr = grip.hr + (dx + dy) / 1.5;
      else {
        mine.hw = grip.hw + (grip.kind.includes("e") ? dx : -dx);
        if (grip.kind.includes("n")) mine.hh = grip.hh - dy / 2;
      }
      limit();
    };
    const onGripUp = () => {
      if (!grip) return;
      grip = null;
      act("stretch");
      gsap.fromTo(live, { squash: 0.12 }, { squash: 0, duration: 0.7, ease: "elastic.out(1, 0.4)" });
    };
    const onGripKey = (event: KeyboardEvent) => {
      const way = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key];
      if (!way) return;
      event.preventDefault();
      claim();
      if ((event.currentTarget as HTMLElement).dataset.kind === "round") mine.hr += (way[0] + way[1]) * 0.04;
      else {
        mine.hw += way[0] * 0.04;
        mine.hh += way[1] * 0.04;
      }
      limit();
    };
    handles.forEach((handle) => {
      handle.addEventListener("pointerdown", onGripDown);
      handle.addEventListener("pointermove", onGripMove);
      handle.addEventListener("pointerup", onGripUp);
      handle.addEventListener("pointercancel", onGripUp);
      handle.addEventListener("keydown", onGripKey);
    });

    toys.current = {
      face: () => {
        claim();
        mine.face = (mine.face + 1) % 3;
        act("face");
        gsap.fromTo(live, { squash: 0.14 }, { squash: 0, duration: 0.6, ease: "elastic.out(1, 0.4)" });
      },
      eat: (index, from) => {
        const crumb = all(".skill-crumb")[index];
        if (!crumb || !from) return;
        act("munch");
        const home = front.getBoundingClientRect();
        const rect = from.getBoundingClientRect();
        const unitPx = s.cell * hero.unit;
        const mouthY = s.y - footOf(hero.shape) * unitPx + unitPx * 0.1;
        const startX = rect.left + rect.width / 2 - home.left;
        const startY = rect.top + rect.height * 0.35 - home.top;
        gsap
          .timeline({ defaults: { overwrite: "auto" } })
          .set(crumb, { x: startX, y: startY, scale: 1, rotation: 0, autoAlpha: 1 })
          .to(crumb, { x: s.x, duration: 0.5, ease: "none" }, 0)
          .to(crumb, { y: mouthY - unitPx * 0.75, duration: 0.3, ease: "power2.out" }, 0)
          .to(crumb, { y: mouthY, duration: 0.2, ease: "power2.in" }, 0.3)
          .to(crumb, { rotation: 300, duration: 0.5, ease: "none" }, 0)
          .to(crumb, { scale: 0, duration: 0.1 }, 0.46)
          .set(crumb, { autoAlpha: 0 })
          .set(live, { happy: 1 }, 0.5)
          .to(live, { keyframes: { munch: [0, 0.07, -0.02, 0.06, -0.02, 0.04, 0] }, duration: 0.65, ease: "none" }, 0.5)
          .set(live, { happy: 0 }, 1.5);
      },
      paid: () => {
        jump(0.35);
        act("paid");
      },
      mail: () => dropMail(3),
      scrub: (value, held) => {
        motion.held = held;
        if (held) motion.clock = clamp(0, 0.9999, value);
      },
    };

    const onCheer = () => mode === "deep" && jump(0.8);
    const onAct = (event: Event) => {
      const kind = (event as CustomEvent<string>).detail;
      if (mode === "flat") return;
      if (kind === "petend") {
        gsap.to(live, { pet: 0, duration: 0.3, overwrite: "auto" });
        gsap.set(live, { happy: 0, delay: 0.5 });
        return;
      }
      if (!["giggle", "ears", "twang", "dizzy", "sleep", "wake", "back", "pet", "love", "forgive", "slap-left", "slap-right", "boop", "angry", "grump"].includes(kind)) return;
      gsap.killTweensOf(live, "hop,squash,happy,twang,sway,nap,open,kick,pet");
      Object.assign(live, { kick: 0, pet: 0, hop: 0, squash: 0, happy: 0, twang: 0, sway: 0, open: 1 });
      const line = gsap.timeline();
      if (kind === "sleep") line.to(live, { nap: 1, duration: 0.6, ease: "sine.inOut" });
      else live.nap = 0;
      if (kind === "wake" || kind === "back") line.set(live, { happy: kind === "back" ? 1 : 0 }).to(live, { keyframes: { hop: [0, 0.6, 0] }, duration: 0.45, ease: "none" }, 0).fromTo(live, { squash: 0.18 }, { squash: 0, duration: 0.6, ease: "elastic.out(1, 0.4)" }, 0.45).set(live, { happy: 0 }, 1.8);
      if (kind === "giggle" || kind === "ears") line.set(live, { happy: kind === "giggle" ? 1 : 0 }).to(live, { keyframes: { squash: [0, 0.12, -0.05, 0.12, -0.05, 0.1, -0.03, 0] }, duration: 0.75, ease: "none" }, 0).set(live, { happy: 0 }, 1.5);
      if (kind === "pet" || kind === "love") line.set(live, { happy: 1 }).to(live, { pet: 1, duration: 0.25 }, 0);
      if (kind === "forgive") line.set(live, { happy: 1 }).to(live, { keyframes: { hop: [0, 0.5, 0] }, duration: 0.42, ease: "none" }, 0).to(live, { pet: 1, duration: 0.25 }, 0.42);
      if (kind.startsWith("slap")) {
        const side = kind === "slap-right" ? 1 : -1;
        live.side = side;
        gsap.killTweensOf(live, "blush");
        gsap.timeline().set(live, { blush: 1 }).to(live, { blush: 0, duration: 1.6 }, 2.6);
        line
          .set(live, { happy: 3 })
          .to(live, { kick: -side * 0.85, squash: 0.12, duration: 0.07, ease: "power3.out" }, 0)
          .to(live, { kick: 0, squash: 0, duration: 1.1, ease: "elastic.out(1, 0.32)" }, 0.13)
          .fromTo(live, { twang: 0.9 }, { twang: 0, duration: 1.1, ease: "power2.out" }, 0.02)
          .set(live, { happy: 0, open: 1.3 }, 0.95)
          .to(live, { open: 1, duration: 0.3 }, 1.7);
      }
      if (kind === "boop") line.set(live, { happy: 3 }).to(live, { keyframes: { squash: [0, 0.16, -0.06, 0] }, duration: 0.4, ease: "none" }, 0).set(live, { happy: 1 }, 0.45).set(live, { happy: 0 }, 1.5);
      if (kind === "angry") line.set(live, { happy: 4 }).to(live, { keyframes: { squash: [0, 0.12, -0.04, 0.1, -0.03, 0] }, duration: 0.5, ease: "none" }, 0).to(live, { kick: () => (mode === "stage" && s.depth > 0.9 ? Math.PI : 0), duration: 0.6, ease: "back.inOut(1.3)" }, 1.3).to(live, { kick: 0, duration: 0.6, ease: "back.inOut(1.3)" }, 4.6).set(live, { happy: 0 }, 8.6);
      if (kind === "grump") line.set(live, { happy: 4 }).to(live, { keyframes: { kick: [0, 0.35, -0.35, 0.25, 0] }, duration: 0.55, ease: "none" }, 0).set(live, { happy: 0 }, 6);
      if (kind === "twang") line.fromTo(live, { twang: 1 }, { twang: 0, duration: 1.5, ease: "power2.out" }).fromTo(live, { open: 1.35 }, { open: 1, duration: 0.25 }, 0.7);
      if (kind === "dizzy") line.set(live, { happy: 2 }).fromTo(live, { sway: 1 }, { sway: 0, duration: 2.8, ease: "power1.in" }, 0).set(live, { happy: 0 }, 2.7);
    };
    let timer = 0;
    const onResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (front.clientWidth === width && Math.abs(steadyHeight() - height) < 2) return;
        compose();
      }, 200);
    };

    Promise.all([document.fonts.load(`900 100px "${FACE}"`, "ABC"), document.fonts.ready])
      .catch(() => undefined)
      .then(() => {
        if (disposed) return;
        const pen = document.createElement("canvas").getContext("2d");
        if (pen) {
          pen.font = `900 200px "${FACE}"`;
          const size = pen.measureText("H");
          cap = size.actualBoundingBoxAscent / 200 || 0.7;
          nudge = cap / 2 - (size.fontBoundingBoxAscent - size.fontBoundingBoxDescent) / 400;
        }
        compose();
        gsap.ticker.add(tick);
        window.addEventListener("resize", onResize);
        window.addEventListener("pointermove", onMove);
        window.addEventListener("bot:cheer", onCheer);
        window.addEventListener("bot:act", onAct);
      });

    return () => {
      disposed = true;
      window.clearTimeout(timer);
      gsap.ticker.remove(tick);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("bot:cheer", onCheer);
      window.removeEventListener("bot:act", onAct);
      world.removeEventListener("pointerdown", onWorldDown);
      world.removeEventListener("pointerup", onWorldUp);
      world.removeEventListener("pointercancel", onWorldUp);
      world.removeEventListener("keydown", onWorldKey);
      handles.forEach((handle) => {
        handle.removeEventListener("pointerdown", onGripDown);
        handle.removeEventListener("pointermove", onGripMove);
        handle.removeEventListener("pointerup", onGripUp);
        handle.removeEventListener("pointercancel", onGripUp);
        handle.removeEventListener("keydown", onGripKey);
      });
      names.forEach((name, index) => {
        name.removeEventListener("pointerenter", onNameOver);
        name.removeEventListener("pointerleave", onNameOut);
        name.removeEventListener("focus", onNameOver);
        name.removeEventListener("blur", onNameOut);
        settleRow(index, true);
      });
      stop?.();
      reel?.kill();
      film?.kill();
      gsap.killTweensOf([live, paint]);
      if (toned) delete page.dataset.tone;
      window.dispatchEvent(new CustomEvent("bot:place", { detail: "flat" }));
      [hero, mini].forEach((item) => {
        gl.deleteBuffer(item.buffer);
        gl.deleteVertexArray(item.array);
      });
      gl.deleteBuffer(cube);
      gl.deleteBuffer(floorBuffer);
      gl.deleteVertexArray(floorArray);
      gl.deleteProgram(botShader.program);
      gl.deleteProgram(floorShader.program);
      delete section.dataset.live;
    };
  }, []);

  const buy = (index: number, button: HTMLElement | null) => {
    setPaid(false);
    setCart((now) => now.map((count, spot) => (spot === index ? Math.min(9, count + 1) : count)));
    toys.current.eat(index, button);
  };

  const cookieRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const cookie = cookieRef.current;
    if (!cookie) return;
    const onSnack = () => {
      setCart((now) => (now.some(Boolean) ? now : [0, 1, 0]));
      toys.current.eat(1, cookie);
    };
    cookie.addEventListener("snack", onSnack);
    return () => cookie.removeEventListener("snack", onSnack);
  }, [paid]);

  const pay = () => {
    if (!total) return;
    setOrders((count) => count + 1);
    setPaid(true);
    toys.current.paid();
  };

  return (
    <section ref={sectionRef} id="skills" className="skills">
      <h2 className="skill-title">Skills</h2>
      <ul className="skills-plain">
        {SKILLS.map((skill) => (
          <li key={skill.name}>
            <h3>{skill.name}</h3>
            <p>{skill.line}</p>
            <p>{skill.tools}</p>
          </li>
        ))}
      </ul>

      <div ref={backRef} className="skill-stage skill-back" aria-hidden="true">
        <div className="skill-wash" />
        <div className="skill-ground" />
        <div className="skill-cabinet">
          {BINS.map((bin) => (
            <div key={bin} className="skill-bin">
              <b>0</b>
              <span>{bin}</span>
            </div>
          ))}
        </div>
      </div>

      <canvas ref={canvasRef} className="skill-canvas" aria-hidden="true" />

      <div ref={frontRef} className="skill-stage skill-front">
        <div className="skill-play" inert>
          <div className="skill-frame">
            <span className="skill-size" aria-hidden="true" />
            {["nw", "ne", "sw", "se"].map((kind) => (
              <button key={kind} type="button" className={`skill-grip grip-${kind}`} data-kind={kind} aria-label="Resize the bot with the arrow keys" />
            ))}
            <button type="button" className="skill-face" aria-label="Change his eyes" onClick={() => toys.current.face()} />
            <button type="button" className="skill-round" data-kind="round" aria-label="Round the corners with the arrow keys" />
          </div>
          <div className="skill-cursor" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M3 2l18 8-8 3-3 8z" />
            </svg>
            <span>Faizi</span>
          </div>
        </div>

        <div className="skill-play" inert>
          <div className="skill-app">
            <div className="skill-app-top">
              <strong>Snack bar</strong>
              <span>{orders === 1 ? "1 order today" : `${orders} orders today`}</span>
            </div>
            {paid ? (
              <div className="skill-thanks" role="status">
                <strong>Paid €{total}</strong>
                <p>Order {orders} is on its way to his tummy.</p>
                <button
                  type="button"
                  onClick={() => {
                    setPaid(false);
                    setCart([0, 0, 0]);
                  }}
                >
                  Order again
                </button>
              </div>
            ) : (
              <>
                <div className="skill-snacks">
                  {SNACKS.map((snack, index) => (
                    <button key={snack.name} ref={index === 1 ? cookieRef : undefined} type="button" onClick={(event) => buy(index, event.currentTarget)}>
                      <Art rows={snack.art} />
                      <span>
                        {snack.name} €{snack.price}
                      </span>
                      {cart[index] > 0 && <b key={cart[index]}>{cart[index]}</b>}
                    </button>
                  ))}
                </div>
                <button type="button" className="skill-pay" disabled={!total} onClick={pay}>
                  {total ? `Pay €${total}` : "Pick a snack"}
                </button>
              </>
            )}
          </div>
          {SNACKS.map((snack) => (
            <div key={snack.name} className="skill-crumb" aria-hidden="true">
              <Art rows={snack.art} />
            </div>
          ))}
        </div>

        <div className="skill-play" inert>
          {Array.from({ length: 14 }, (_, index) => (
            <span key={index} className="skill-mail" aria-hidden="true" />
          ))}
          <div className="skill-snooze" aria-hidden="true">
            <i>z</i>
            <i>z</i>
            <i>z</i>
          </div>
          <button type="button" className="skill-more" onClick={() => toys.current.mail()}>
            More mail
          </button>
        </div>

        <div className="skill-play" inert>
          <div className="skill-timeline">
            {[
              { name: "Jump", bars: [[10, 25], [60, 25]] },
              { name: "Squash", bars: [[2, 8], [35, 7], [52, 8], [85, 7]] },
              { name: "Flip", bars: [[14, 17], [64, 17]] },
            ].map((track) => (
              <div key={track.name} className="skill-track">
                <span>{track.name}</span>
                <div>
                  {track.bars.map(([from, size]) => (
                    <i key={from} style={{ left: `${from}%`, width: `${size}%` }} />
                  ))}
                </div>
              </div>
            ))}
            <div className="skill-scrub">
              <span className="skill-head" />
              <input
                type="range"
                min="0"
                max="1000"
                defaultValue="0"
                aria-label="Animation time"
                onPointerDown={(event) => toys.current.scrub(Number(event.currentTarget.value) / 1000, true)}
                onInput={(event) => toys.current.scrub(Number(event.currentTarget.value) / 1000, true)}
                onPointerUp={(event) => toys.current.scrub(Number(event.currentTarget.value) / 1000, false)}
                onPointerCancel={(event) => toys.current.scrub(Number(event.currentTarget.value) / 1000, false)}
                onBlur={(event) => toys.current.scrub(Number(event.currentTarget.value) / 1000, false)}
              />
            </div>
          </div>
        </div>

        <div className="skill-play" inert>
          <div className="skill-world" role="button" tabIndex={0} aria-label="Spin the bot with the left and right arrow keys, press Enter to make him jump" />
        </div>

        <span className="skill-dot" aria-hidden="true" />
        <span className="skill-mark" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
        <p className="skill-intro">What I can build for you</p>
        {SKILLS.map((skill) => (
          <p key={skill.name} className="skill-why">
            {skill.why}
          </p>
        ))}

        <nav className="skill-list" aria-label="Skills">
          {SKILLS.map((skill, index) => (
            <a key={skill.name} href={`#skill-${index + 1}`} className="skill-name" aria-label={skill.name}>
              <span aria-hidden="true">
                {skill.name.split("").map((letter, spot) => (
                  <i key={spot}>{letter}</i>
                ))}
              </span>
            </a>
          ))}
          {SKILLS.map((skill) => (
            <div key={skill.name} className="skill-detail">
              <p className="skill-line">{skill.line}</p>
              <p className="skill-hint">{skill.play}</p>
              <p className="skill-tools">{skill.tools}</p>
            </div>
          ))}
        </nav>
      </div>

      {SKILLS.map((skill, index) => (
        <div key={skill.name} id={`skill-${index + 1}`} className="skill-stop" style={{ top: `calc((100% - 100lvh) * ${(skill.stop + LEAD) / (LENGTH + LEAD)})` }} />
      ))}
    </section>
  );
}
