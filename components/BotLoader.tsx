"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { act, bot as shared, petted, slap, stroke, tooMuch } from "@/lib/bot";
import { steadyHeight } from "@/lib/view";

type BotColour = "black" | "white";

type BotLoaderProps = {
  black?: string;
  white?: string;
  accent?: string;
  box?: number;
  gap?: number;
  minDuration?: number;
  autoPickAfter?: number;
  onReveal?: () => void;
  onComplete?: (colour: BotColour) => void;
};

const STORAGE_KEY = "bot-colour";

const QUAD_VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const QUAD_FRAG = `#version 300 es
precision highp float;
precision highp int;

uniform sampler2D uCells;
uniform vec2 uView;
uniform vec2 uOrigin;
uniform vec2 uOffset;
uniform vec2 uGrid;
uniform float uCell;
uniform float uBox;
uniform float uStroke;
uniform float uTime;
uniform float uSort;
uniform float uBuilt;
uniform float uInfect;
uniform vec3 uPointer;
uniform vec3 uGround;
uniform vec3 uAccent;
uniform vec3 uBody;
uniform vec3 uBack;
uniform vec2 uBotPos;
uniform float uBotUnit;
uniform float uBotMix;
uniform float uSquash;
uniform float uLean;
uniform float uOpen;
uniform float uHappy;
uniform vec2 uLook;
uniform vec2 uBlush;
out vec4 outColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float rbox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

float cover(float d) { return clamp(0.5 - d * uBotUnit, 0.0, 1.0); }

float boxMask(float edge, float size) {
  return clamp(edge - (1.0 - size) * uBox * 0.5 + 0.5, 0.0, 1.0);
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uView.y - gl_FragCoord.y) + uOrigin - uOffset;
  vec2 id = clamp(floor(px / uCell), vec2(0.0), uGrid - 1.0);
  vec2 local = px - id * uCell;
  vec4 cell = texelFetch(uCells, ivec2(id), 0);

  float edge = min(min(local.x, uBox - local.x), min(local.y, uBox - local.y));
  float inBox = step(0.0, edge);
  float onStroke = inBox * (1.0 - step(uStroke, edge));

  float landAge = uSort - cell.r;
  float landed = smoothstep(0.0, 0.02, landAge);
  vec2 q = (id + 0.5 - uBotPos) / (uBotUnit * 2.1);
  float pool = exp(-dot(q, q));
  float drift = smoothstep(0.25, 0.75, noise(id * 0.018 + vec2(uTime * 0.09, -uTime * 0.06)));
  float near = uPointer.z * exp(-dot(id - uPointer.xy, id - uPointer.xy) / 160.0);
  float glow = (0.12 + pool * 0.24 * uSort + drift * 0.07 + near * 0.25) * landed;
  float settle = landed * exp(-max(landAge, 0.0) * 20.0);
  float fill = max(settle * 0.6, near * 0.3 * landed);

  vec3 color = mix(uGround, uAccent, onStroke * clamp(glow, 0.0, 1.0));
  color = mix(color, uAccent, inBox * boxMask(edge, 0.4 + 0.6 * fill) * fill);
  float alpha = 1.0;

  float age = uInfect - cell.b;
  if (uInfect > 0.0) {
    float fever = smoothstep(-0.14, 0.0, age);
    float grow = smoothstep(-0.02, 0.09, age);
    color = mix(color, uAccent, onStroke * fever * 0.7);
    color = mix(color, uAccent, inBox * boxMask(edge, grow) * grow);
    float open = smoothstep(0.07, 0.15, age);
    float shrink = smoothstep(0.1, 0.27, age);
    float body = clamp(edge - shrink * (uBox * 0.5 + 0.5) + 0.5, 0.0, 1.0) * inBox * (1.0 - smoothstep(0.24, 0.28, age));
    color = mix(color, uAccent, open);
    alpha = mix(1.0, body, open);
  }

  vec4 base = vec4(color * alpha, alpha);

  vec2 p = (id + 0.5 - uBotPos) / uBotUnit;
  p.y = (p.y - 0.95) / (1.0 - uSquash) + 0.95;
  p.x /= 1.0 + uSquash * 0.7;
  float lean = uLean * max(-0.5 - p.y, 0.0);
  float head = rbox(p - vec2(0.0, -0.02), vec2(0.78, 0.5), 0.3);
  float ears = rbox(vec2(abs(p.x) - 0.87, p.y + 0.02), vec2(0.1, 0.2), 0.07);
  float stem = rbox(vec2(p.x - lean, p.y + 0.66), vec2(0.045, 0.2), 0.02);
  float bulb = length(vec2(p.x - lean, p.y + 0.9)) - 0.115;
  float torso = rbox(p - vec2(0.0, 0.75), vec2(0.42, 0.2), 0.14);
  float face = cover(rbox(p - vec2(0.0, -0.02), vec2(0.6, 0.33), 0.2));
  float shape = max(cover(min(head, torso)), cover(min(ears, min(stem, bulb))));

  vec2 e = vec2(abs(p.x - uLook.x) - 0.25, p.y + 0.02 - uLook.y);
  float tall = mix(0.035, 0.16, uOpen);
  float pill = rbox(e, vec2(0.085, tall), min(0.08, tall));
  float arc = max(abs(length(e - vec2(0.0, 0.05)) - 0.115) - 0.042, e.y - 0.05);
  vec2 r = abs(e);
  float cross = max(abs(r.x - r.y) * 0.707 - 0.036, max(r.x, r.y) - 0.13);
  float flinch = max(abs(abs(e.y) - (e.x + 0.09) * 0.75) * 0.8 - 0.036, max(abs(e.y) - 0.13, abs(e.x) - 0.12));
  float glare = max(rbox(e, vec2(0.1, 0.12), 0.05), (-0.05 - e.x * 0.95 - e.y) * 0.72);
  float eye = cover(uHappy > 3.5 ? glare : uHappy > 2.5 ? flinch : uHappy > 1.5 ? cross : uHappy > 0.5 ? arc : pill);

  float builtHere = max(uBuilt, smoothstep(0.0, 0.012, uSort - cell.g));
  float forming = shape * (1.0 - face) + face * eye;
  float level = mix(forming, shape, uBotMix) * builtHere;
  float shade = clamp(0.62 - p.y * 0.4, 0.0, 1.0);
  vec3 warm = mix(uAccent * 0.86, min(uAccent * 1.06 + 0.03, vec3(1.0)), shade);
  float cheek = cover(length(vec2(p.x - uBlush.x * 0.41, (p.y - 0.13) * 1.15)) - 0.125) * uBlush.y;
  vec3 dressed = mix(mix(uBody, mix(uAccent, vec3(0.9, 0.3, 0.2), cheek), face), vec3(0.047, 0.043, 0.039), eye * face);
  vec3 botColor = mix(warm, dressed, uBotMix);
  float botMask = boxMask(edge, level) * inBox * smoothstep(0.0, 0.35, level);

  float backing = smoothstep(0.35, 0.6, shape) * uBotMix * smoothstep(0.0, 0.1, uInfect);
  base = mix(base, vec4(uBack, 1.0), backing);
  outColor = mix(base, vec4(botColor, 1.0), botMask);
}`;

const BIT_VERT = `#version 300 es
in vec4 aHome;
in vec4 aSeed;
uniform vec2 uFull;
uniform vec2 uOffset;
uniform float uCell;
uniform float uBox;
uniform float uTime;
uniform float uSort;
uniform float uIntro;
uniform vec3 uPush;
uniform vec3 uAccent;
out vec4 vStyle;
out vec2 vSpin;
out vec3 vColor;

void main() {
  float isBot = aHome.w;
  float span = mix(0.2, 0.26, isBot);
  float t = clamp((uSort - aHome.z + span) / span, 0.0, 1.0);
  float e = t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) * 0.5;

  vec2 home = uOffset + aHome.xy * uCell + uBox * 0.5;
  vec2 loose = (aSeed.xy * 1.08 - 0.04) * uFull;
  float depth = aSeed.z * aSeed.z;
  float wander = uCell * (3.0 + depth * 6.0);
  loose += wander * vec2(sin(uTime * 0.45 + aSeed.w * 40.0), cos(uTime * 0.38 + aSeed.x * 40.0));
  loose.y += uCell * 5.0 * (1.0 - uIntro) * (0.4 + depth);

  vec2 away = loose - uPush.xy;
  float reach = uCell * 17.0;
  loose += normalize(away + 0.001) * exp(-dot(away, away) / (reach * reach)) * reach * 0.75 * uPush.z;

  vec2 path = home - loose;
  vec2 pos = mix(loose, home, e);
  pos += vec2(-path.y, path.x) * sin(e * 3.14159) * (aSeed.w - 0.5) * 0.35;

  float size = uBox * mix(0.7 + depth * 1.5, 1.0, e);
  float alpha = mix(0.22 + depth * 0.6, 1.0, max(e, isBot * 0.35)) * smoothstep(aSeed.w * 0.5, aSeed.w * 0.5 + 0.5, uIntro);
  float turn = (aSeed.x + aSeed.w - 1.0) * 3.2 * (1.0 - e) + sin(uTime * 0.3 + aSeed.y * 30.0) * 0.35 * (1.0 - e);
  float point = size * 1.5 + 2.0;

  vStyle = vec4(size * 0.5, point, alpha, fract(aSeed.x * 57.31) > 0.65 && isBot < 0.5 ? 1.0 - e : 0.0);
  vSpin = vec2(cos(turn), sin(turn));
  vColor = uAccent;
  gl_PointSize = point;
  vec2 clip = pos / uFull * 2.0 - 1.0;
  gl_Position = t >= 1.0 ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(clip.x, -clip.y, 0.0, 1.0);
}`;

const BIT_FRAG = `#version 300 es
precision highp float;
in vec4 vStyle;
in vec2 vSpin;
in vec3 vColor;
out vec4 outColor;

void main() {
  vec2 p = (gl_PointCoord - 0.5) * vStyle.y;
  p = vec2(p.x * vSpin.x - p.y * vSpin.y, p.x * vSpin.y + p.y * vSpin.x);
  float d = max(abs(p.x), abs(p.y)) - vStyle.x;
  float mask = clamp(0.5 - d, 0.0, 1.0);
  float core = clamp(0.5 - d - max(1.0, vStyle.x * 0.4), 0.0, 1.0);
  float a = (mask - core * vStyle.w * 0.85) * vStyle.z;
  outColor = vec4(vColor * a, a);
}`;

export default function BotLoader({
  black = "#0c0b0a",
  white = "#f4f4f2",
  accent = "#feaf3a",
  box = 5,
  gap = 1,
  minDuration = 2.5,
  autoPickAfter = 4,
  onReveal,
  onComplete,
}: BotLoaderProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onReveal, onComplete });
  const actions = useRef({ pick: (_colour: BotColour) => {}, hold: () => {} });
  const known = useRef(false);
  const rubbed = useRef(0);
  const [stage, setStage] = useState<"loading" | "asking" | "leaving" | "settled">("loading");
  const [hint, setHint] = useState(false);

  useEffect(() => {
    callbacks.current = { onReveal, onComplete };
  }, [onReveal, onComplete]);

  useEffect(() => {
    const onPlace = (event: Event) => {
      const place = (event as CustomEvent<string>).detail;
      if (rootRef.current) rootRef.current.dataset.place = place;
      shared.place = place;
      if (place === "stage" || place === "talk" || place === "play") setHint(false);
    };
    window.addEventListener("bot:place", onPlace);
    return () => window.removeEventListener("bot:place", onPlace);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;

    const page = document.documentElement;
    const previousOverflow = page.style.overflow;
    page.style.setProperty("--scrollbar", `${window.innerWidth - page.clientWidth}px`);
    page.style.overflow = "hidden";
    const unlock = () => {
      page.style.overflow = previousOverflow;
      page.style.removeProperty("--scrollbar");
    };
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let colour: BotColour = window.matchMedia("(prefers-color-scheme: dark)").matches ? "white" : "black";
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem(STORAGE_KEY);
    } catch {}
    const returning = saved === "black" || saved === "white";
    if (returning) colour = saved as BotColour;

    const applyTheme = () => {
      page.dataset.theme = colour === "black" ? "light" : "dark";
    };
    const remember = () => {
      try {
        window.localStorage.setItem(STORAGE_KEY, colour);
      } catch {}
    };

    const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true });
    if (!gl) {
      applyTheme();
      unlock();
      root.style.display = "none";
      callbacks.current.onReveal?.();
      callbacks.current.onComplete?.(colour);
      return;
    }

    const images = Array.from(document.images).filter((img) => img.loading !== "lazy");
    const tasks: Promise<unknown>[] = [
      document.fonts.ready,
      new Promise<void>((resolve) => {
        if (document.readyState === "complete") resolve();
        else window.addEventListener("load", () => resolve(), { once: true });
      }),
      ...images.map((img) => img.decode().catch(() => undefined)),
    ];
    let loaded = 0;
    let gaveUp = false;
    tasks.forEach((task) => task.finally(() => (loaded += 1)));
    const giveUp = window.setTimeout(() => (gaveUp = true), 10000);

    const build = (vertSource: string, fragSource: string) => {
      const program = gl.createProgram()!;
      const shaders = [
        [gl.VERTEX_SHADER, vertSource],
        [gl.FRAGMENT_SHADER, fragSource],
      ].map(([type, source]) => {
        const shader = gl.createShader(type as number)!;
        gl.shaderSource(shader, source as string);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
        gl.attachShader(program, shader);
        return shader;
      });
      gl.linkProgram(program);
      shaders.forEach((shader) => gl.deleteShader(shader));
      const cache = new Map<string, WebGLUniformLocation | null>();
      return {
        program,
        at: (name: string) => {
          if (!cache.has(name)) cache.set(name, gl.getUniformLocation(program, name));
          return cache.get(name)!;
        },
      };
    };

    const quad = build(QUAD_VERT, QUAD_FRAG);
    const bits = build(BIT_VERT, BIT_FRAG);

    const quadArray = gl.createVertexArray();
    gl.bindVertexArray(quadArray);
    const quadBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(quad.program, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const bitArray = gl.createVertexArray();
    gl.bindVertexArray(bitArray);
    const bitBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bitBuffer);
    const aHome = gl.getAttribLocation(bits.program, "aHome");
    const aSeed = gl.getAttribLocation(bits.program, "aSeed");
    gl.enableVertexAttribArray(aHome);
    gl.enableVertexAttribArray(aSeed);
    gl.vertexAttribPointer(aHome, 4, gl.FLOAT, false, 32, 0);
    gl.vertexAttribPointer(aSeed, 4, gl.FLOAT, false, 32, 16);

    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const toRgb = (hex: string) => gsap.utils.splitColor(hex).map((c) => c / 255) as [number, number, number];
    const shades = { black: toRgb(black), white: toRgb(white), accent: toRgb(accent) };
    const bodyRgb = () => {
      const [r, g, b] = shades[colour];
      return { r, g, b };
    };

    const anim = { intro: 0, pace: 0, infect: 0, pointer: 0 };
    const bot = { x: 0, y: 0, unit: 1, hop: 0, mix: 0, squash: 0, open: 0, happy: 0, lean: 0, lookX: 0, lookY: 0, twang: 0, sway: 0, kick: 0, side: 0, blush: 0, pet: 0, away: 0 };
    let asleep = false;
    const body = bodyRgb();
    const pointer = { x: 0, y: 0, push: 0, seen: false };
    let actual = 0;
    let sort = 0;
    let built = false;
    let started = false;
    let settled = false;
    let picked = false;
    let cols = 0;
    let rows = 0;
    let cell = 0;
    let boxPx = 0;
    let dpr = 1;
    let width = 0;
    let height = 0;
    let offsetX = 0;
    let offsetY = 0;
    let originX = 0;
    let originY = 0;
    let bitCount = 0;
    let measured = "";
    let lastX = 0;
    let nextBlink = Infinity;
    let autoPick: gsap.core.Tween | null = null;
    const timelines: gsap.core.Timeline[] = [];

    const rounded = (x: number, y: number, w: number, h: number, r: number) => {
      const qx = Math.abs(x) - w + r;
      const qy = Math.abs(y) - h + r;
      return Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - r;
    };

    const partOfBot = (x: number, y: number) => {
      const face = rounded(x, y + 0.02, 0.6, 0.33, 0.2) < 0;
      if (face) return rounded(Math.abs(x) - 0.25, y + 0.02, 0.085, 0.035, 0.035) < 0;
      return (
        rounded(x, y + 0.02, 0.78, 0.5, 0.3) < 0 ||
        rounded(x, y - 0.75, 0.42, 0.2, 0.14) < 0 ||
        rounded(Math.abs(x) - 0.87, y + 0.02, 0.1, 0.2, 0.07) < 0 ||
        rounded(x, y + 0.66, 0.045, 0.2, 0.02) < 0 ||
        Math.hypot(x, y + 0.9) < 0.115
      );
    };

    const centre = () => ({
      x: Math.round(cols / 2),
      y: Math.round(rows * 0.41),
      unit: Math.min(rows * 0.21, (cols * 0.62) / 1.94),
    });

    const corner = () => {
      const unit = cols < 110 ? 11 : 15;
      const low = Math.min(rows, Math.ceil((steadyHeight() * dpr - offsetY) / cell));
      return { x: Math.round(cols - unit - 4), y: Math.round(low - unit * 0.95 - 5), unit };
    };

    const spread = (fromX: number, fromY: number) => {
      const count = cols * rows;
      const time = new Float32Array(count).fill(Infinity);
      const resist = new Float32Array(count);
      const phase = Math.random() * 100;
      for (let i = 0; i < count; i++) {
        const x = i % cols;
        const y = (i / cols) | 0;
        const bendX = x + Math.sin(y * 0.052 + phase) * 13;
        const bendY = y + Math.sin(x * 0.047 - phase) * 13;
        const vein = 0.5 + 0.25 * (Math.sin(bendX * 0.085 + phase) + Math.sin(bendY * 0.098 - phase * 2));
        resist[i] = 0.55 + Math.random() * 0.5 + vein * vein * 2.4;
      }

      const heapKeys: number[] = [];
      const heapIds: number[] = [];
      const push = (key: number, id: number) => {
        let i = heapKeys.length;
        heapKeys.push(key);
        heapIds.push(id);
        while (i > 0) {
          const parent = (i - 1) >> 1;
          if (heapKeys[parent] <= key) break;
          heapKeys[i] = heapKeys[parent];
          heapIds[i] = heapIds[parent];
          i = parent;
        }
        heapKeys[i] = key;
        heapIds[i] = id;
      };
      const pop = () => {
        const id = heapIds[0];
        const key = heapKeys.pop()!;
        const last = heapIds.pop()!;
        const size = heapKeys.length;
        if (size > 0) {
          let i = 0;
          while (true) {
            let child = i * 2 + 1;
            if (child >= size) break;
            if (child + 1 < size && heapKeys[child + 1] < heapKeys[child]) child++;
            if (heapKeys[child] >= key) break;
            heapKeys[i] = heapKeys[child];
            heapIds[i] = heapIds[child];
            i = child;
          }
          heapKeys[i] = key;
          heapIds[i] = last;
        }
        return id;
      };

      const seed = fromY * cols + fromX;
      time[seed] = 0;
      push(0, seed);

      const settled = new Uint8Array(count);
      let latest = 0;
      while (heapKeys.length) {
        const id = pop();
        if (settled[id]) continue;
        settled[id] = 1;
        latest = Math.max(latest, time[id]);
        const x = id % cols;
        const y = (id / cols) | 0;
        for (let side = 0; side < 9; side++) {
          if (side === 4) continue;
          const dx = (side % 3) - 1;
          const dy = ((side / 3) | 0) - 1;
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
          const next = ny * cols + nx;
          const arrive = time[id] + resist[next] * (dx && dy ? Math.SQRT2 : 1);
          if (arrive < time[next]) {
            time[next] = arrive;
            push(arrive, next);
          }
        }
      }
      for (let i = 0; i < count; i++) time[i] /= latest;

      return time;
    };

    const scatter = () => {
      const home = centre();
      const arrival = spread(home.x, home.y);
      const cells = new Float32Array(cols * rows * 4);
      const list: number[] = [];
      const block = 4;
      const far = Math.hypot(cols, rows) / 2;
      for (let by = 0; by < rows; by += block) {
        for (let bx = 0; bx < cols; bx += block) {
          const away = Math.hypot(bx + 2 - home.x, by + 2 - home.y) / far;
          const land = 0.2 + (1 - Math.min(1, away)) * 0.5 + Math.random() * 0.14;
          list.push(bx + 1, by + 1, land, 0, Math.random(), Math.random(), Math.random(), Math.random());
          for (let y = by; y < Math.min(rows, by + block); y++) {
            for (let x = bx; x < Math.min(cols, bx + block); x++) {
              cells[(y * cols + x) * 4] = land + Math.max(Math.abs(x - bx - 1), Math.abs(y - by - 1)) * 0.012;
            }
          }
        }
      }
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x;
          const ux = (x + 0.5 - home.x) / home.unit;
          const uy = (y + 0.5 - home.y) / home.unit;
          const land = 0.66 + Math.min(1, Math.max(0, (0.95 - uy) / 1.95)) * 0.26 + Math.random() * 0.06;
          cells[i * 4 + 1] = land;
          cells[i * 4 + 2] = arrival[i];
          if (partOfBot(ux, uy)) list.push(x, y, land, 1, Math.random(), Math.random(), Math.random(), Math.random());
        }
      }
      bitCount = list.length / 8;
      gl.bindBuffer(gl.ARRAY_BUFFER, bitBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.STATIC_DRAW);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, cols, rows, 0, gl.RGBA, gl.FLOAT, cells);
    };

    const frame = () => {
      let w = width;
      let h = height;
      originX = 0;
      originY = 0;
      if (settled) {
        const spot = corner();
        originX = Math.max(0, Math.floor(offsetX + (spot.x - spot.unit * 1.35) * cell));
        originY = Math.max(0, Math.floor(offsetY + (spot.y - spot.unit * 1.8) * cell));
        w = width - originX;
        h = height - originY;
      }
      canvas.width = w;
      canvas.height = h;
      canvas.style.width = `${w / dpr}px`;
      canvas.style.height = `${h / dpr}px`;
      canvas.style.left = `${originX / dpr}px`;
      canvas.style.top = `${originY / dpr}px`;
    };

    const measure = () => {
      const seen = `${window.innerWidth} ${steadyHeight()} ${window.devicePixelRatio}`;
      if (settled && seen === measured) return;
      measured = seen;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.round(window.innerWidth * dpr);
      height = Math.round(window.innerHeight * dpr);
      boxPx = Math.max(3, Math.round(box * dpr));
      const gapPx = Math.max(1, Math.round(gap * dpr));
      cell = boxPx + gapPx;
      cols = Math.ceil(width / cell);
      rows = Math.ceil(height / cell);
      offsetX = Math.floor((width - cols * cell + gapPx) / 2);
      offsetY = Math.floor((height - rows * cell + gapPx) / 2);
      const home = centre();
      const spot = corner();
      const toCss = (cells: number, offset: number) => `${(offset + cells * cell) / dpr}px`;
      root.style.setProperty("--ask-top", toCss(home.y + home.unit * 0.95 + 5, offsetY));
      root.style.setProperty("--bot-left", toCss(spot.x - spot.unit, offsetX));
      root.style.setProperty("--bot-top", toCss(spot.y - spot.unit * 1.05, offsetY));
      Object.assign(shared, { left: (offsetX + (spot.x - spot.unit) * cell) / dpr, top: (offsetY + (spot.y - spot.unit * 1.05) * cell) / dpr, size: (spot.unit * 2 * cell) / dpr });
      const gapHalf = gapPx / 2;
      Object.assign(shared.corner, { x: (offsetX + spot.x * cell - gapHalf) / dpr, y: (offsetY + (spot.y + spot.unit * 0.95) * cell - gapHalf) / dpr, cell: cell / dpr, unit: spot.unit });
      root.style.setProperty("--bot-size", `${(spot.unit * 2 * cell) / dpr}px`);
      Object.assign(bot, settled ? spot : home);
      frame();
      if (!settled) scatter();
    };

    const hop = (height: number) =>
      gsap
        .timeline()
        .to(bot, { squash: 0.14, duration: 0.12, ease: "sine.out" })
        .to(bot, { squash: -0.08, hop: height, duration: 0.2, ease: "power2.out" })
        .to(bot, { squash: 0, hop: 0, duration: 0.2, ease: "power2.in" })
        .to(bot, { squash: 0.12, duration: 0.08, ease: "sine.out" })
        .to(bot, { squash: 0, duration: 0.6, ease: "elastic.out(1, 0.45)" });

    const settle = () => {
      settled = true;
      Object.assign(bot, corner());
      frame();
      unlock();
      nextBlink = gsap.ticker.time + 2.5;
      setStage("settled");
      callbacks.current.onComplete?.(colour);
    };

    const leave = (quick: boolean) => {
      applyTheme();
      setStage("leaving");
      callbacks.current.onReveal?.();
      Object.assign(body, bodyRgb());

      if (reduced) {
        timelines.push(
          gsap
            .timeline({ onComplete: settle })
            .to(root, { opacity: 0, duration: 0.25 })
            .call(() => {
              bot.mix = 1;
              anim.infect = 2;
              Object.assign(bot, corner());
            })
            .to(root, { opacity: 1, duration: 0.25 }),
        );
        return;
      }

      const spot = corner();
      const travel = quick ? 0.55 : 0.9;
      const start = quick ? 0.3 : 1.15;
      const line = gsap.timeline({ onComplete: settle });
      timelines.push(line);
      if (!quick) line.set(bot, { happy: 1 }, 0).add(hop(5), 0);
      line
        .to(bot, { mix: 1, duration: quick ? 0.01 : 0.4, ease: "sine.inOut" }, quick ? 0 : 0.1)
        .to(anim, { infect: 1.29, duration: quick ? 0.85 : 1.9, ease: "sine.inOut" }, quick ? 0 : 0.3)
        .to(bot, { squash: 0.16, duration: 0.14, ease: "sine.out" }, start - 0.14)
        .to(bot, { squash: -0.06, duration: 0.2, ease: "sine.out" }, start)
        .to(bot, { x: spot.x, unit: spot.unit, duration: travel, ease: "sine.inOut" }, start)
        .to(bot, { hop: 9, duration: travel * 0.4, ease: "power2.out" }, start)
        .to(bot, { hop: 0, duration: travel * 0.6, ease: "power2.in" }, start + travel * 0.4)
        .to(bot, { y: spot.y, duration: travel, ease: "power2.in" }, start)
        .to(bot, { squash: 0.2, duration: 0.08, ease: "sine.out" }, start + travel)
        .set(bot, { happy: 0 }, start + travel)
        .to(bot, { squash: 0, duration: 0.6, ease: "elastic.out(1, 0.45)" }, start + travel + 0.08);
    };

    const pick = (choice: BotColour) => {
      if (picked) return;
      picked = true;
      autoPick?.kill();
      colour = choice;
      leave(false);
    };

    const wake = () => {
      built = true;
      if (returning) {
        picked = true;
        bot.open = 1;
        leave(true);
        return;
      }
      const ask = () => {
        setStage("asking");
        autoPick = gsap.delayedCall(autoPickAfter, () => pick(colour));
      };
      if (reduced) {
        bot.open = 1;
        ask();
        return;
      }
      timelines.push(
        gsap
          .timeline()
          .to(bot, { open: 1, duration: 0.16, ease: "sine.out" }, 0.4)
          .to(bot, { open: 0, duration: 0.07, ease: "sine.in" }, 0.72)
          .to(bot, { open: 1, duration: 0.14, ease: "sine.out" }, 0.8)
          .add(hop(4), 0.95)
          .call(ask, undefined, 1.15),
      );
    };

    const swap = () => {
      if (!settled) return;
      colour = colour === "black" ? "white" : "black";
      remember();
      applyTheme();
      gsap.to(body, { ...bodyRgb(), duration: reduced ? 0 : 0.35, ease: "sine.inOut", overwrite: true });
      if (reduced) return;
      asleep = false;
      gsap.killTweensOf(bot);
      Object.assign(bot, { open: 1, happy: 1, twang: 0, sway: 0, kick: 0, pet: 0, blush: 0, away: 0 });
      timelines.push(hop(5).set(bot, { happy: 0 }, 0.75));
    };

    const onSwap = () => {
      swap();
      act("swap");
    };

    const cheer = () => {
      if (!settled || reduced) return;
      gsap.killTweensOf(bot);
      asleep = false;
      Object.assign(bot, corner(), { open: 1, happy: 1, twang: 0, sway: 0, kick: 0, pet: 0, blush: 0, away: 0 });
      timelines.push(hop(6).set(bot, { happy: 0 }, 1.6));
    };

    const onAct = (event: Event) => {
      if (!settled || reduced) return;
      const kind = (event as CustomEvent<string>).detail;
      if (kind === "petend") {
        gsap.to(bot, { pet: 0, duration: 0.3, overwrite: "auto" });
        gsap.set(bot, { happy: 0, delay: 0.5 });
        return;
      }
      if (!["giggle", "ears", "twang", "dizzy", "sleep", "wake", "back", "pet", "love", "forgive", "slap-left", "slap-right", "boop", "angry", "grump"].includes(kind)) return;
      asleep = kind === "sleep";
      gsap.killTweensOf(bot);
      Object.assign(bot, corner(), { kick: 0, pet: 0, blush: 0, away: 0, hop: 0, squash: 0, happy: 0, twang: 0, sway: 0, open: asleep ? bot.open : 1 });
      const line = gsap.timeline();
      timelines.push(line);
      if (kind === "sleep") line.to(bot, { open: 0, duration: 0.6, ease: "sine.inOut" });
      if (kind === "wake") line.fromTo(bot, { open: 0 }, { open: 1.3, duration: 0.14, ease: "sine.out" }).add(hop(4), 0).to(bot, { open: 1, duration: 0.3 }, 0.8);
      if (kind === "back") line.set(bot, { happy: 1 }).add(hop(7), 0).set(bot, { happy: 0 }, 1.8);
      if (kind === "giggle") line.set(bot, { happy: 1 }).to(bot, { keyframes: { squash: [0, 0.12, -0.05, 0.12, -0.05, 0.1, -0.03, 0] }, duration: 0.75, ease: "none" }, 0).set(bot, { happy: 0 }, 1.5);
      if (kind === "ears") line.to(bot, { open: 1.3, duration: 0.1 }).to(bot, { keyframes: { squash: [0, -0.07, 0] }, duration: 0.35, ease: "sine.inOut" }, 0).to(bot, { open: 1, duration: 0.2 }, 0.9);
      if (kind === "pet" || kind === "love") line.set(bot, { happy: 1 }).to(bot, { pet: 1, duration: 0.25 }, 0);
      if (kind === "forgive") line.set(bot, { happy: 1 }).add(hop(5), 0).to(bot, { pet: 1, duration: 0.25 }, 0.6);
      if (kind.startsWith("slap")) {
        const side = kind === "slap-right" ? 1 : -1;
        line
          .set(bot, { happy: 3, side, blush: 1 })
          .to(bot, { kick: -side * 4, squash: 0.12, duration: 0.07, ease: "power3.out" }, 0)
          .to(bot, { kick: 0, squash: 0, duration: 1.1, ease: "elastic.out(1, 0.32)" }, 0.13)
          .fromTo(bot, { twang: 0.9 }, { twang: 0, duration: 1.1, ease: "power2.out" }, 0.02)
          .set(bot, { happy: 0, open: 1.3 }, 0.95)
          .to(bot, { open: 1, duration: 0.3 }, 1.7)
          .to(bot, { blush: 0, duration: 1.6 }, 2.6);
      }
      if (kind === "boop") line.set(bot, { happy: 3 }).to(bot, { keyframes: { squash: [0, 0.16, -0.06, 0] }, duration: 0.4, ease: "none" }, 0).set(bot, { happy: 1 }, 0.45).set(bot, { happy: 0 }, 1.5);
      if (kind === "angry") line.set(bot, { happy: 4 }).to(bot, { keyframes: { squash: [0, 0.12, -0.04, 0.1, -0.03, 0] }, duration: 0.5, ease: "none" }, 0).to(bot, { away: 1, duration: 0.3 }, 1.2).to(bot, { away: 0, duration: 0.3 }, 5).set(bot, { happy: 0 }, 8.6);
      if (kind === "grump") line.set(bot, { happy: 4 }).to(bot, { keyframes: { kick: [0, 1.5, -1.5, 1.2, -0.8, 0] }, duration: 0.5, ease: "none" }, 0).set(bot, { happy: 0 }, 6);
      if (kind === "twang") line.fromTo(bot, { twang: 1 }, { twang: 0, duration: 1.5, ease: "power2.out" }).fromTo(bot, { open: 1.35 }, { open: 1, duration: 0.25 }, 0.7);
      if (kind === "dizzy") line.set(bot, { happy: 2 }).fromTo(bot, { sway: 1 }, { sway: 0, duration: 2.6, ease: "power1.in" }, 0).set(bot, { happy: 0 }, 2.5);
    };

    actions.current = {
      pick: (choice) => {
        if (picked) return;
        colour = choice;
        remember();
        pick(choice);
      },
      hold: () => {
        autoPick?.kill();
      },
    };

    const onPointerMove = (event: PointerEvent) => {
      pointer.x = event.clientX * dpr;
      pointer.y = event.clientY * dpr;
      pointer.seen = true;
      anim.pointer = 1;
    };

    const render = (time: number, deltaMs: number) => {
      const dt = Math.min(deltaMs / 1000, 0.05);

      if (!started) {
        const ready = gaveUp ? 1 : loaded / tasks.length;
        actual += (ready - actual) * Math.min(1, dt * 7);
        if (ready === 1 && actual > 0.99) actual = 1;
        sort = Math.max(sort, Math.min(anim.pace, actual));
        barRef.current?.setAttribute("aria-valuenow", String(Math.round(sort * 100)));
        if (sort >= 1) {
          started = true;
          wake();
        }
      }

      const ease = 1 - Math.exp(-dt * 9);
      pointer.push += ((pointer.seen && !reduced ? 1 : 0) - pointer.push) * (1 - Math.exp(-dt * 4));
      anim.pointer *= Math.exp(-dt * 1.6);

      const botX = offsetX + bot.x * cell;
      const botY = offsetY + (bot.y - bot.hop) * cell;
      const dx = pointer.x - botX;
      const dy = pointer.y - botY;
      const span = Math.max(1, Math.hypot(dx, dy));
      const pull = pointer.seen && built && !asleep ? Math.min(1, span / (260 * dpr)) : 0;
      bot.lookX += (((dx / span) * pull * (1 - bot.away) - bot.away) * 0.13 - bot.lookX) * ease;
      bot.lookY += ((dy / span) * pull * 0.07 - bot.lookY) * ease;
      const speed = dt > 0 ? (bot.x - lastX) / dt : 0;
      lastX = bot.x;
      const sway = reduced ? 0 : Math.sin(time * 1.7) * 0.1;
      bot.lean += (sway - Math.max(-0.9, Math.min(0.9, speed * 0.008)) - bot.lean) * ease;

      if (time > nextBlink && !reduced && !asleep) {
        nextBlink = time + 2.5 + Math.random() * 3;
        gsap.to(bot, { open: 0, duration: 0.07, yoyo: true, repeat: 1, ease: "sine.inOut" });
      }

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.disable(gl.BLEND);
      gl.useProgram(quad.program);
      gl.bindVertexArray(quadArray);
      gl.uniform2f(quad.at("uView"), canvas.width, canvas.height);
      gl.uniform2f(quad.at("uOrigin"), originX, originY);
      gl.uniform2f(quad.at("uOffset"), offsetX, offsetY);
      gl.uniform2f(quad.at("uGrid"), cols, rows);
      gl.uniform1f(quad.at("uCell"), cell);
      gl.uniform1f(quad.at("uBox"), boxPx);
      gl.uniform1f(quad.at("uStroke"), Math.max(1, Math.round(dpr)));
      gl.uniform1f(quad.at("uTime"), reduced ? 0 : time);
      gl.uniform1f(quad.at("uSort"), started ? 2 : sort);
      gl.uniform1f(quad.at("uBuilt"), built ? 1 : 0);
      gl.uniform1f(quad.at("uInfect"), settled ? 2 : anim.infect);
      gl.uniform3f(
        quad.at("uPointer"),
        (pointer.x - offsetX) / cell,
        (pointer.y - offsetY) / cell,
        reduced ? 0 : anim.pointer,
      );
      gl.uniform3f(quad.at("uGround"), ...shades.black);
      gl.uniform3f(quad.at("uAccent"), ...shades.accent);
      gl.uniform3f(quad.at("uBody"), body.r, body.g, body.b);
      const [br, bg, bb] = [0, 1, 2].map((i) => shades.black[i] + shades.white[i]);
      gl.uniform3f(quad.at("uBack"), br - body.r, bg - body.g, bb - body.b);
      gl.uniform2f(quad.at("uBotPos"), bot.x + bot.kick + Math.max(-1, Math.min(1, dx / Math.max(1, bot.unit * cell))) * bot.pet * 1.1 + Math.sin(time * 7) * bot.sway * 1.6, bot.y - bot.hop);
      gl.uniform1f(quad.at("uBotUnit"), bot.unit);
      gl.uniform1f(quad.at("uBotMix"), bot.mix);
      gl.uniform1f(quad.at("uSquash"), bot.squash + (0.05 + Math.sin(time * 11) * 0.035) * bot.pet + (asleep ? Math.sin(time * 2) * 0.035 : 0));
      gl.uniform1f(quad.at("uLean"), bot.lean + Math.sin(time * 34) * bot.twang * 0.85 + Math.sin(time * 7) * bot.sway * 0.9);
      gl.uniform1f(quad.at("uOpen"), bot.open);
      gl.uniform1f(quad.at("uHappy"), bot.happy);
      gl.uniform2f(quad.at("uLook"), bot.lookX, bot.lookY);
      gl.uniform2f(quad.at("uBlush"), bot.side, bot.blush);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (!started && !reduced && !returning) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(bits.program);
        gl.bindVertexArray(bitArray);
        gl.uniform2f(bits.at("uFull"), width, height);
        gl.uniform2f(bits.at("uOffset"), offsetX, offsetY);
        gl.uniform1f(bits.at("uCell"), cell);
        gl.uniform1f(bits.at("uBox"), boxPx);
        gl.uniform1f(bits.at("uTime"), time);
        gl.uniform1f(bits.at("uSort"), sort);
        gl.uniform1f(bits.at("uIntro"), anim.intro);
        gl.uniform3f(bits.at("uPush"), pointer.x, pointer.y, pointer.push);
        gl.uniform3f(bits.at("uAccent"), ...shades.accent);
        gl.drawArrays(gl.POINTS, 0, bitCount);
      }
      root.style.background = "transparent";
    };

    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("bot:cheer", cheer);
    window.addEventListener("bot:act", onAct);
    window.addEventListener("bot:swap", onSwap);
    const intro = gsap.to(anim, { intro: 1, duration: 0.8, ease: "sine.out" });
    const instant = reduced || returning;
    const pacing = gsap.to(anim, { pace: 1, duration: instant ? 0.01 : minDuration, delay: instant ? 0 : 0.35, ease: "sine.inOut" });
    gsap.ticker.add(render);

    return () => {
      window.clearTimeout(giveUp);
      unlock();
      gsap.ticker.remove(render);
      window.removeEventListener("resize", measure);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("bot:cheer", cheer);
      window.removeEventListener("bot:act", onAct);
      window.removeEventListener("bot:swap", onSwap);
      intro.kill();
      pacing.kill();
      autoPick?.kill();
      timelines.forEach((line) => line.kill());
      gsap.killTweensOf([anim, bot, body, root]);
      gsap.set(root, { clearProps: "opacity" });
      gl.deleteTexture(texture);
      gl.deleteBuffer(quadBuffer);
      gl.deleteBuffer(bitBuffer);
      gl.deleteVertexArray(quadArray);
      gl.deleteVertexArray(bitArray);
      gl.deleteProgram(quad.program);
      gl.deleteProgram(bits.program);
    };
  }, [black, white, accent, box, gap, minDuration, autoPickAfter]);

  const spotOf = (event: React.MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height };
  };

  const tap = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (event.detail === 0) {
      act("pet");
      window.setTimeout(() => act("petend"), 1400);
      return;
    }
    if (performance.now() - rubbed.current < 500) return;
    if (tooMuch()) return;
    const { x, y } = spotOf(event);
    if (y < 0.24) act("twang");
    else if (y > 0.8) act("giggle");
    else if (x < 0.1 || x > 0.9) act("ears");
    else if (Math.abs(x - 0.5) < 0.09) act("boop");
    else slap(x < 0.5 ? "left" : "right");
  };

  const pet = (event: React.PointerEvent<HTMLButtonElement>) => {
    const { x, y } = spotOf(event);
    const onHead = y > 0.2 && y < 0.56 && x > 0.06 && x < 0.94;
    event.currentTarget.style.cursor = onHead ? "var(--cursor-grab)" : "var(--cursor-hand)";
    if (onHead) stroke(event.clientX);
    if (petted()) {
      known.current = true;
      if (event.pointerType !== "mouse") rubbed.current = performance.now();
    }
    setHint(onHead && !known.current && event.pointerType === "mouse");
  };

  return (
    <div
      ref={rootRef}
      data-loader={stage}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        overflow: "hidden",
        background: black,
        pointerEvents: stage === "settled" ? "none" : "auto",
      }}
    >
      <style>{`
        .bot-ask {
          position: absolute;
          top: var(--ask-top);
          left: 0;
          right: 0;
          padding: 0 20px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 20px;
          color: ${white};
          text-align: center;
          animation: bot-in 0.4s cubic-bezier(0.215, 0.61, 0.355, 1) both;
        }
        .bot-ask p { font-size: clamp(1.375rem, 2.6vw, 2rem); font-weight: 650; letter-spacing: -0.025em; }
        .bot-ask div { display: flex; gap: 12px; }
        .bot-ask button {
          min-width: 116px;
          min-height: 48px;
          padding: 0 24px;
          border: 1px solid ${accent};
          border-radius: 14px;
          font: inherit;
          font-size: 1.0625rem;
          font-weight: 600;
          cursor: var(--cursor-hand);
          transition: transform 0.15s ease;
        }
        .bot-ask button:active { transform: scale(0.97); }
        .bot-ask button:focus-visible, .bot-tap:focus-visible { outline: 3px solid ${accent}; outline-offset: 4px; }
        .bot-tap {
          position: absolute;
          left: var(--bot-left);
          top: var(--bot-top);
          width: var(--bot-size);
          height: var(--bot-size);
          border: 0;
          padding: 0;
          background: transparent;
          cursor: var(--cursor-hand);
          pointer-events: auto;
          touch-action: pan-y;
          -webkit-tap-highlight-color: transparent;
        }
        .bot-hint {
          position: absolute;
          right: calc(100% - var(--bot-left) + 14px);
          top: calc(var(--bot-top) + var(--bot-size) * 0.8);
          transform: translateY(-50%);
          white-space: nowrap;
          padding: 10px 14px;
          border-radius: 12px;
          background: var(--text, ${accent});
          color: var(--page, ${black});
          font-size: 1rem;
          font-weight: 600;
          animation: bot-in 0.3s cubic-bezier(0.215, 0.61, 0.355, 1) both;
        }
        [data-loader="settled"][data-place="stage"] > canvas,
        [data-loader="settled"][data-place="talk"] > canvas,
        [data-loader="settled"][data-place="play"] > canvas,
        [data-loader="settled"][data-place="deep"] > canvas { visibility: hidden; }
        [data-loader="settled"][data-place="talk"] .bot-tap,
        [data-loader="settled"][data-place="play"] .bot-tap,
        [data-loader="settled"][data-place="stage"] .bot-tap { display: none; }
        .bot-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
        @keyframes bot-in { from { opacity: 0; translate: 0 8px; } }
        @media (hover: hover) and (pointer: fine) {
          .bot-ask button:hover { transform: translateY(-2px); }
        }
        @media (prefers-reduced-motion: reduce) {
          .bot-ask, .bot-hint { animation: none; }
          .bot-ask button { transition: none; }
        }
      `}</style>
      <canvas ref={canvasRef} aria-hidden="true" style={{ position: "absolute", left: 0, top: 0, display: "block" }} />
      {stage === "loading" && (
        <div
          ref={barRef}
          className="bot-sr"
          role="progressbar"
          aria-label="Loading"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={0}
        />
      )}
      <div aria-live="polite">
        {stage === "asking" && (
          <div
            className="bot-ask"
            role="group"
            aria-labelledby="bot-question"
            onPointerOver={(event) => {
              if ((event.target as HTMLElement).tagName === "BUTTON") actions.current.hold();
            }}
            onFocus={() => actions.current.hold()}
          >
            <p id="bot-question">What colour should I be?</p>
            <div>
              <button
                type="button"
                style={{ background: black, color: white }}
                onClick={() => actions.current.pick("black")}
              >
                Black
              </button>
              <button
                type="button"
                style={{ background: white, color: black }}
                onClick={() => actions.current.pick("white")}
              >
                White
              </button>
            </div>
          </div>
        )}
        {stage === "settled" && hint && <p className="bot-hint">Rub my head</p>}
      </div>
      {stage === "settled" && (
        <button
          type="button"
          className="bot-tap"
          aria-label="Pet the bot"
          onClick={tap}
          onPointerMove={pet}
          onPointerLeave={() => setHint(false)}
        />
      )}
    </div>
  );
}
