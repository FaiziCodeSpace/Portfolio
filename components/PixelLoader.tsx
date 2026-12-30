"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

type PixelLoaderProps = {
  ground?: string;
  ink?: string;
  accent?: string;
  fontFamily?: string;
  fontWeight?: number;
  box?: number;
  gap?: number;
  minDuration?: number;
  onReveal?: () => void;
  onComplete?: () => void;
};

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
precision highp int;

uniform sampler2D uState;
uniform sampler2D uArrival;
uniform vec2 uRes;
uniform vec2 uOffset;
uniform vec2 uGrid;
uniform float uCell;
uniform float uBox;
uniform float uStroke;
uniform float uTime;
uniform float uIntro;
uniform float uProgress;
uniform float uWave;
uniform float uInfect;
uniform float uBreath;
uniform vec2 uPool;
uniform vec3 uPointer;
uniform vec3 uGround;
uniform vec3 uInk;
uniform vec3 uAccent;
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

void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) - uOffset;
  vec2 id = clamp(floor(px / uCell), vec2(0.0), uGrid - 1.0);
  vec2 local = px - id * uCell;
  ivec2 tex = ivec2(id);

  float level = texelFetch(uState, tex, 0).r;
  float arrival = texelFetch(uArrival, tex, 0).r;

  vec2 fromCentre = id + 0.5 - uGrid * 0.5;
  float reach = length(uGrid) * 0.5;
  float dist = length(fromCentre) / reach;

  float edge = min(min(local.x, uBox - local.x), min(local.y, uBox - local.y));
  float inBox = step(0.0, edge);
  float onStroke = inBox * (1.0 - step(uStroke, edge));

  float born = smoothstep(0.0, 0.45, uIntro * 1.45 - dist);

  vec2 q = fromCentre / (uPool * uBreath);
  float pool = exp(-dot(q, q));
  float drift = smoothstep(0.25, 0.75, noise(id * 0.018 + vec2(uTime * 0.09, -uTime * 0.06)));
  float glow = 0.12 + pool * (0.16 + 0.16 * uProgress) + drift * 0.07;

  float near = uPointer.z * exp(-dot(id - uPointer.xy, id - uPointer.xy) / 160.0);
  glow += near * 0.3;

  float ring = dist - uWave * 1.5 + 0.2;
  float wave = exp(-pow(ring * (ring > 0.0 ? 9.0 : 4.5), 2.0));
  wave *= smoothstep(0.0, 0.18, uWave) * (1.0 - smoothstep(0.55, 1.0, uWave));

  float swell = clamp(wave * 0.8 + near * 0.35, 0.0, 1.0);
  float swellMask = clamp(edge - (1.0 - swell) * uBox * 0.5 + 0.5, 0.0, 1.0) * smoothstep(0.0, 0.3, swell);

  vec3 color = uGround;
  color = mix(color, uAccent, onStroke * clamp(glow, 0.0, 1.0));
  color = mix(color, uAccent, inBox * swellMask * swell * 0.62);

  float light = clamp(0.5 - fromCentre.y / uPool.y, 0.0, 1.0);
  vec3 digitColor = mix(uAccent * 0.88, mix(uAccent, uInk, 0.22), light);
  float digit = clamp(edge - (1.0 - level) * uBox * 0.5 + 0.5, 0.0, 1.0) * inBox * level;
  color = mix(color, digitColor, digit);

  color = mix(uGround, color, born);
  float alpha = 1.0;

  float age = uInfect - arrival;
  if (uInfect > 0.0) {
    float fever = smoothstep(-0.14, 0.0, age);
    float grow = smoothstep(-0.02, 0.09, age);
    float growMask = clamp(edge - (1.0 - grow) * uBox * 0.5 + 0.5, 0.0, 1.0) * grow;
    color = mix(color, uAccent, onStroke * fever * 0.7);
    color = mix(color, uAccent, inBox * growMask);

    float open = smoothstep(0.07, 0.15, age);
    float shrink = smoothstep(0.1, 0.27, age);
    float body = clamp(edge - shrink * (uBox * 0.5 + 0.5) + 0.5, 0.0, 1.0) * inBox * (1.0 - smoothstep(0.24, 0.28, age));
    color = mix(color, uAccent, open);
    alpha = mix(1.0, body, open);
  }

  outColor = vec4(color * alpha, alpha);
}`;

export default function PixelLoader({
  ground = "#0c0b0a",
  ink = "#fff3dc",
  accent = "#feaf3a",
  fontFamily = "Bricolage Grotesque Variable",
  fontWeight = 700,
  box = 5,
  gap = 1,
  minDuration = 3,
  onReveal,
  onComplete,
}: PixelLoaderProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const callbacks = useRef({ onReveal, onComplete });
  const [done, setDone] = useState(false);

  useEffect(() => {
    callbacks.current = { onReveal, onComplete };
  }, [onReveal, onComplete]);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;

    let disposed = false;
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";

    const finish = () => {
      if (disposed) return;
      document.documentElement.style.overflow = previousOverflow;
      callbacks.current.onComplete?.();
      setDone(true);
    };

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

    const pace = { value: 0 };
    const actual = { value: 0 };
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true });

    let fontReady = false;
    const fontTimeout = window.setTimeout(() => (fontReady = true), 2000);

    const release = () => {
      disposed = true;
      window.clearTimeout(giveUp);
      window.clearTimeout(fontTimeout);
      document.documentElement.style.overflow = previousOverflow;
    };

    const fadeOut = () => {
      root.style.background = gl ? "transparent" : ground;
      callbacks.current.onReveal?.();
      return gsap.to(root, { autoAlpha: 0, duration: 0.4, onComplete: finish });
    };

    if (!gl) {
      const tween = fadeOut();
      return () => {
        release();
        tween.kill();
        gsap.set(root, { clearProps: "opacity,visibility" });
      };
    }

    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error(gl.getShaderInfoLog(shader));
      }
      return shader;
    };

    const program = gl.createProgram()!;
    const vert = compile(gl.VERTEX_SHADER, VERT);
    const frag = compile(gl.FRAGMENT_SHADER, FRAG);
    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uniforms = new Map<string, WebGLUniformLocation | null>();
    const u = (name: string) => {
      if (!uniforms.has(name)) uniforms.set(name, gl.getUniformLocation(program, name));
      return uniforms.get(name)!;
    };
    const makeTexture = (unit: number) => {
      const texture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return texture;
    };
    const stateTexture = makeTexture(0);
    const arrivalTexture = makeTexture(1);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

    const toRgb = (hex: string) => gsap.utils.splitColor(hex).map((c) => c / 255) as [number, number, number];
    gl.uniform1i(u("uState"), 0);
    gl.uniform1i(u("uArrival"), 1);
    gl.uniform3f(u("uGround"), ...toRgb(ground));
    gl.uniform3f(u("uInk"), ...toRgb(ink));
    gl.uniform3f(u("uAccent"), ...toRgb(accent));

    const anim = { intro: 0, wave: 0, infect: 0, pointer: 0, breath: 1 };
    const pointer = { x: 0, y: 0 };
    let cols = 0;
    let rows = 0;
    let cell = 0;
    let dpr = 1;
    let offsetX = 0;
    let offsetY = 0;
    let shown = -1;
    let target = new Float32Array(0);
    let level = new Float32Array(0);
    let wait = new Float32Array(0);
    let pixels = new Uint8Array(0);

    const stencil = document.createElement("canvas");
    const pen = stencil.getContext("2d", { willReadFrequently: true })!;
    document.fonts
      .load(`${fontWeight} 100px "${fontFamily}"`, "0123456789")
      .catch(() => undefined)
      .finally(() => (fontReady = true));

    const stamp = (value: number) => {
      stencil.width = cols;
      stencil.height = rows;
      const text = String(value);
      const setFont = (size: number) => {
        pen.font = `${fontWeight} ${size}px "${fontFamily}", sans-serif`;
        pen.letterSpacing = `${-size * 0.035}px`;
      };
      setFont(100);
      const widest = pen.measureText("100");
      const wide = widest.actualBoundingBoxLeft + widest.actualBoundingBoxRight;
      const tall = widest.actualBoundingBoxAscent + widest.actualBoundingBoxDescent;
      setFont(100 * Math.min((cols * 0.78) / wide, (rows * 0.46) / tall));
      pen.fillStyle = "#fff";
      const size = pen.measureText(text);
      const x = (cols - size.actualBoundingBoxRight + size.actualBoundingBoxLeft) / 2;
      const y = (rows + size.actualBoundingBoxAscent - size.actualBoundingBoxDescent) / 2;
      pen.fillText(text, x, Math.round(y));
      const image = pen.getImageData(0, 0, cols, rows).data;
      for (let i = 0; i < target.length; i++) target[i] = image[i * 4 + 3] / 255;
    };

    const show = (value: number) => {
      if (value === shown) return;
      shown = value;
      root.setAttribute("aria-valuenow", String(value));
      const before = target.slice();
      stamp(value);
      for (let i = 0; i < target.length; i++) {
        if (before[i] === target[i]) continue;
        const across = (i % cols) / cols;
        const down = ((i / cols) | 0) / rows;
        wait[i] = Math.max(0, across * 0.14 + down * 0.05 - 0.04);
      }
    };

    const spread = () => {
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

      const lit: number[] = [];
      for (let i = 0; i < count; i++) if (target[i] > 0.6) lit.push(i);
      const middle = { x: cols / 2, y: rows / 2 };
      let seed = ((rows / 2) | 0) * cols + ((cols / 2) | 0);
      let nearest = Infinity;
      for (const i of lit) {
        const gapToMiddle = Math.hypot((i % cols) - middle.x, ((i / cols) | 0) - middle.y);
        if (gapToMiddle < nearest) {
          nearest = gapToMiddle;
          seed = i;
        }
      }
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

      gl.activeTexture(gl.TEXTURE1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, cols, rows, 0, gl.RED, gl.FLOAT, time);
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.round(root.clientWidth * dpr);
      const height = Math.round(root.clientHeight * dpr);
      canvas.width = width;
      canvas.height = height;
      const boxPx = Math.max(3, Math.round(box * dpr));
      const gapPx = Math.max(1, Math.round(gap * dpr));
      cell = boxPx + gapPx;
      cols = Math.ceil(width / cell);
      rows = Math.ceil(height / cell);
      offsetX = Math.floor((width - cols * cell + gapPx) / 2);
      offsetY = Math.floor((height - rows * cell + gapPx) / 2);

      const count = cols * rows;
      target = new Float32Array(count);
      wait = new Float32Array(count);
      pixels = new Uint8Array(count);
      gl.uniform2f(u("uPool"), Math.max(cols * 0.3, 34), Math.max(rows * 0.36, 34));
      if (shown >= 0) stamp(shown);
      level = Float32Array.from(target);

      gl.viewport(0, 0, width, height);
      gl.uniform2f(u("uRes"), width, height);
      gl.uniform2f(u("uOffset"), offsetX, offsetY);
      gl.uniform2f(u("uGrid"), cols, rows);
      gl.uniform1f(u("uCell"), cell);
      gl.uniform1f(u("uBox"), boxPx);
      gl.uniform1f(u("uStroke"), Math.max(1, Math.round(dpr)));
      gl.activeTexture(gl.TEXTURE0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, cols, rows, 0, gl.RED, gl.UNSIGNED_BYTE, pixels);
      spread();
    };

    const onPointerMove = (event: PointerEvent) => {
      pointer.x = (event.clientX * dpr - offsetX) / cell;
      pointer.y = (event.clientY * dpr - offsetY) / cell;
      anim.pointer = 1;
    };

    let outro: gsap.core.Timeline | null = null;
    let sinceStep = 1;

    const leave = () => {
      if (reduced) {
        outro = gsap.timeline({ delay: 0.3 }).add(fadeOut());
        return;
      }
      spread();
      outro = gsap
        .timeline({ delay: 0.5, onComplete: finish })
        .to(anim, { breath: 0.72, duration: 0.5, ease: "sine.inOut" })
        .to(anim, { breath: 1.5, duration: 1, ease: "sine.out" })
        .to(anim, { wave: 1, duration: 1.5, ease: "sine.out" }, 0.45)
        .call(() => callbacks.current.onReveal?.(), undefined, 0.75)
        .to(anim, { infect: 1.29, duration: 2, ease: "sine.inOut" }, 0.75);
    };

    const render = (time: number, deltaMs: number) => {
      const dt = Math.min(deltaMs / 1000, 0.05);
      const ready = gaveUp ? 100 : (loaded / tasks.length) * 100;
      actual.value += (ready - actual.value) * Math.min(1, dt * 8);
      if (ready === 100 && actual.value > 99.5) actual.value = 100;

      sinceStep += dt;
      if (!outro && fontReady && sinceStep > 0.44) {
        const value = Math.floor(Math.min(pace.value, actual.value));
        const almost = value > 93 && value < 100;
        if (value !== shown && !almost) {
          show(value);
          sinceStep = 0;
          if (value === 100) leave();
        }
      }

      for (let i = 0; i < level.length; i++) {
        if (wait[i] > 0) {
          wait[i] -= dt;
        } else if (level[i] !== target[i]) {
          level[i] += (target[i] - level[i]) * (reduced ? 1 : 1 - Math.exp(-dt * 13));
          if (Math.abs(target[i] - level[i]) < 0.004) level[i] = target[i];
        }
        pixels[i] = level[i] * 255;
      }
      anim.pointer *= Math.exp(-dt * 1.6);

      gl.activeTexture(gl.TEXTURE0);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, cols, rows, gl.RED, gl.UNSIGNED_BYTE, pixels);
      gl.uniform1f(u("uTime"), reduced ? 0 : time);
      gl.uniform1f(u("uIntro"), anim.intro);
      gl.uniform1f(u("uProgress"), Math.min(pace.value, actual.value) / 100);
      gl.uniform1f(u("uWave"), anim.wave);
      gl.uniform1f(u("uInfect"), anim.infect);
      gl.uniform1f(u("uBreath"), anim.breath);
      gl.uniform3f(u("uPointer"), pointer.x, pointer.y, reduced ? 0 : anim.pointer);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      root.style.background = "transparent";
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove);
    const intro = gsap.to(anim, { intro: 1, duration: reduced ? 0 : 0.9, ease: "power1.out" });
    const pacing = gsap.to(pace, {
      value: 100,
      duration: reduced ? 0.8 : minDuration,
      delay: reduced ? 0 : 0.35,
      ease: "sine.inOut",
    });
    gsap.ticker.add(render);

    return () => {
      release();
      gsap.ticker.remove(render);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      intro.kill();
      pacing.kill();
      outro?.kill();
      gsap.killTweensOf(anim);
      gsap.killTweensOf(root);
      gsap.set(root, { clearProps: "opacity,visibility" });
      gl.deleteTexture(stateTexture);
      gl.deleteTexture(arrivalTexture);
      gl.deleteBuffer(buffer);
      gl.deleteShader(vert);
      gl.deleteShader(frag);
      gl.deleteProgram(program);
    };
  }, [ground, ink, accent, fontFamily, fontWeight, box, gap, minDuration]);

  if (done) return null;

  return (
    <div
      ref={rootRef}
      data-loader=""
      role="progressbar"
      aria-label="Loading"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={0}
      style={{ position: "fixed", inset: 0, zIndex: 9999, overflow: "hidden", background: ground }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{ display: "block", width: "100%", height: "100%", background: "transparent" }}
      />
    </div>
  );
}
