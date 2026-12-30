"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uPhoto;
uniform sampler2D uField;
uniform sampler2D uFlow;
uniform vec2 uRes;
uniform vec4 uRect;
uniform vec2 uGrid;
uniform float uCell;
uniform float uBox;
uniform float uLod;
uniform float uTick;
uniform vec3 uAccent;
out vec4 outColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec4 photoAt(vec2 q) {
  vec2 uv = (q - uRect.xy) / uRect.zw;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0) return vec4(0.0);
  return textureLod(uPhoto, vec2(uv.x, min(uv.y, 0.997)), max(0.0, uLod - 2.6));
}

vec4 ghost(vec2 px, vec2 pull, float far, vec3 tint, float seed, float power) {
  vec2 bit = floor(px / uCell);
  vec4 s = photoAt(px - pull * far);
  float light = dot(s.rgb / max(s.a, 0.001), vec3(0.3, 0.59, 0.11));
  float keep = step(hash(bit + seed + uTick * 0.37), 1.08 - far * 0.17);
  float a = s.a * keep * power;
  return vec4(mix(tint * 0.5, tint, smoothstep(0.05, 0.5, light)) * a, a);
}

vec4 over(vec4 top, vec4 under) { return top + under * (1.0 - top.a); }

void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);

  float strip = floor(px.y / (uCell * 2.0));
  float band = floor(strip / (1.0 + floor(hash(vec2(floor(strip / 7.0), 3.0)) * 4.0)));
  float jolt = hash(vec2(band, uTick));
  vec2 chunk = vec2(uCell * 5.0, uCell * 2.0);
  vec2 flow = texture(uFlow, (floor(px / chunk) + 0.5) * chunk / uRes).rg;
  float speed = length(flow);
  float power = smoothstep(uCell * 0.8, uCell * 4.0, speed);
  vec2 pull = flow * (0.45 + jolt * 0.95);
  pull.x += (jolt - 0.5) * speed * 0.5;

  vec4 red = photoAt(px - pull * 0.34);
  vec4 green = photoAt(px - pull * 0.24);
  vec4 blue = photoAt(px - pull * 0.12);
  vec4 photo = vec4(red.r, green.g, blue.b, max(red.a, max(green.a, blue.a)));

  vec2 at = px - uRect.xy;
  vec2 id = floor(at / uCell);
  vec2 stage = vec2(0.0, 1.0);
  if (id.x >= 0.0 && id.y >= 0.0 && id.x < uGrid.x && id.y < uGrid.y) stage = texelFetch(uField, ivec2(id), 0).rg;
  float k = stage.r;
  if (k > 0.0 || stage.g < 1.0) {
    vec2 local = at - id * uCell;
    vec4 cell = textureLod(uPhoto, (id * uCell + uBox * 0.5) / uRect.zw, uLod);
    float light = smoothstep(0.03, 0.78, dot(cell.rgb / max(cell.a, 0.001), vec3(0.299, 0.587, 0.114)));
    vec3 tone = mix(cell.rgb / max(cell.a, 0.001), mix(vec3(0.15, 0.085, 0.035), min(uAccent * 1.04, vec3(1.0)), light), smoothstep(0.35, 0.95, k));
    float edge = min(min(local.x, uBox - local.x), min(local.y, uBox - local.y));
    float size = mix(1.0, 0.45 + 0.55 * light, smoothstep(0.2, 0.8, k)) * smoothstep(0.35, 0.65, cell.a) * stage.g;
    float mask = clamp(edge - (1.0 - size) * uBox * 0.5 + 0.5, 0.0, 1.0) * step(0.0, edge) * step(0.01, size);
    photo = mix(photo, vec4(tone * mask, mask), smoothstep(0.0, 0.45, k));
  }

  vec4 color = photo;
  if (power > 0.0) {
    color = over(color, ghost(px, pull, 0.95, uAccent, 1.0, power));
    color = over(color, ghost(px, pull, 1.8, vec3(1.0, 0.27, 0.1), 5.0, power));
    color = over(color, ghost(px, pull, 2.8, vec3(0.13, 0.32, 1.0), 9.0, power));
    vec4 burn = ghost(px, pull, 1.1, jolt > 0.5 ? vec3(1.0, 0.27, 0.1) : vec3(0.13, 0.32, 1.0), 13.0, power);
    float slash = step(0.87, hash(vec2(band, uTick + 4.0))) * power * photo.a;
    color = mix(color, over(burn, color), slash * 0.7);
  }
  outColor = color;
}`;

const WORDS = [
  { text: "FAIZAN", rhythm: [0.62, 0.12, 0, 0.72, 0.12, 0.4] },
  { text: "KHAN", rhythm: [0.55, 0.1, 0.62, 0.15] },
];
const AXIS = [50, 75, 100, 125, 150];

export default function Hero({ revealed }: { revealed: boolean }) {
  const sectionRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nameRef = useRef<HTMLHeadingElement>(null);
  const portrait = useRef({ clear: () => {}, scramble: () => {} });

  useEffect(() => {
    const section = sectionRef.current;
    const frame = frameRef.current;
    const image = imageRef.current;
    const canvas = canvasRef.current;
    if (!section || !frame || !image || !canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true });
    if (!gl) return;

    image.style.opacity = "0";
    let disposed = false;
    let ready = false;
    let dirty = true;
    let cleared = false;
    let visible = true;
    let resolving = false;
    let cols = 0;
    let rows = 0;
    let cell = 6;
    let dpr = 1;
    let elapsed = 0;
    let pixels = new Uint8Array(0);
    let flowCols = 0;
    let flowRows = 0;
    let flow = new Float32Array(0);
    let nextTwitch = Infinity;
    const flowCell = 22;
    const finished = 4.3;

    const program = gl.createProgram()!;
    [
      [gl.VERTEX_SHADER, VERT] as const,
      [gl.FRAGMENT_SHADER, FRAG] as const,
    ].forEach(([type, source]) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    });
    gl.linkProgram(program);
    gl.useProgram(program);
    const places = new Map<string, WebGLUniformLocation | null>();
    const u = (name: string) => {
      if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
      return places.get(name)!;
    };

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const textures = [0, 1, 2].map((unit) => {
      const texture = gl.createTexture();
      const filter = unit === 1 ? gl.NEAREST : gl.LINEAR;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, unit === 0 ? gl.LINEAR_MIPMAP_LINEAR : filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return texture;
    });
    gl.uniform1i(u("uPhoto"), 0);
    gl.uniform1i(u("uField"), 1);
    gl.uniform1i(u("uFlow"), 2);
    gl.uniform3f(u("uAccent"), 254 / 255, 175 / 255, 58 / 255);

    const measure = () => {
      if (!ready) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const area = section.getBoundingClientRect();
      const rect = frame.getBoundingClientRect();
      canvas.width = Math.round(area.width * dpr);
      canvas.height = Math.round(area.height * dpr);
      const width = Math.round(rect.width * dpr);
      const height = Math.round(rect.height * dpr);
      const boxPx = Math.round(5 * dpr);
      cell = boxPx + Math.max(1, Math.round(dpr));
      cols = Math.ceil(width / cell);
      rows = Math.ceil(height / cell);
      pixels = new Uint8Array(cols * rows * 2);
      flowCols = Math.ceil(area.width / flowCell);
      flowRows = Math.ceil(area.height / flowCell);
      flow = new Float32Array(flowCols * flowRows * 2);
      resolving = true;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.activeTexture(gl.TEXTURE1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, cols, rows, 0, gl.RG, gl.UNSIGNED_BYTE, pixels);
      gl.activeTexture(gl.TEXTURE2);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, flowCols, flowRows, 0, gl.RG, gl.FLOAT, flow);
      gl.uniform2f(u("uRes"), canvas.width, canvas.height);
      gl.uniform4f(
        u("uRect"),
        Math.round((rect.left - area.left) * dpr),
        Math.round((rect.top - area.top) * dpr),
        width,
        height,
      );
      gl.uniform2f(u("uGrid"), cols, rows);
      gl.uniform1f(u("uCell"), cell);
      gl.uniform1f(u("uBox"), boxPx);
      gl.uniform1f(u("uLod"), Math.max(0, Math.log2((image.naturalWidth / width) * cell)));
      draw(gsap.ticker.time);
    };

    const start = async () => {
      await image.decode().catch(() => undefined);
      if (disposed || !image.naturalWidth) return;
      gl.activeTexture(gl.TEXTURE0);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.generateMipmap(gl.TEXTURE_2D);
      ready = true;
      elapsed = 0;
      measure();
    };

    portrait.current = {
      clear: () => {
        cleared = true;
        resolving = true;
        elapsed = 0;
        nextTwitch = gsap.ticker.time + 10;
        dirty = true;
      },
      scramble: () => {
        cleared = false;
        resolving = true;
        nextTwitch = Infinity;
        elapsed = 0;
        flow.fill(0);
        dirty = true;
      },
    };

    const splat = (fromX: number, fromY: number, x: number, y: number, radius: number, gain: number) => {
      const dx = x - fromX;
      const dy = y - fromY;
      const lengthSq = dx * dx + dy * dy;
      const limit = 120;
      for (let row = 0; row < flowRows; row++) {
        for (let col = 0; col < flowCols; col++) {
          const cx = (col + 0.5) * flowCell;
          const cy = (row + 0.5) * flowCell;
          const t = lengthSq ? Math.max(0, Math.min(1, ((cx - fromX) * dx + (cy - fromY) * dy) / lengthSq)) : 0;
          const away = Math.hypot(cx - fromX - dx * t, cy - fromY - dy * t) / radius;
          if (away > 2) continue;
          const force = Math.exp(-away * away * 1.6) * gain;
          const i = (row * flowCols + col) * 2;
          let fx = flow[i] + dx * force;
          let fy = flow[i + 1] + dy * force;
          const size = Math.hypot(fx, fy);
          if (size > limit) {
            fx *= limit / size;
            fy *= limit / size;
          }
          flow[i] = fx;
          flow[i + 1] = fy;
        }
      }
      dirty = true;
    };

    const last = { x: 0, y: 0, at: -1000 };
    const onMove = (event: PointerEvent) => {
      if (!ready || elapsed < finished) return;
      const area = section.getBoundingClientRect();
      const x = event.clientX - area.left;
      const y = event.clientY - area.top;
      const now = performance.now();
      if (now - last.at < 140) splat(last.x, last.y, x, y, 105, 0.75);
      Object.assign(last, { x, y, at: now });
      nextTwitch = gsap.ticker.time + 6;
    };

    const onDown = (event: PointerEvent) => {
      if (!ready || elapsed < finished || event.pointerType === "mouse") return;
      const area = section.getBoundingClientRect();
      const x = event.clientX - area.left;
      const y = event.clientY - area.top;
      splat(x - 45, y + 12, x + 45, y - 12, 120, 0.9);
      nextTwitch = gsap.ticker.time + 6;
    };

    const twitch = () => {
      const area = section.getBoundingClientRect();
      const rect = frame.getBoundingClientRect();
      const x = rect.left - area.left + rect.width * 0.5;
      const side = Math.random() < 0.5 ? -1 : 1;
      const y = rect.top - area.top + rect.height * (0.12 + Math.random() * 0.6);
      splat(x - 60 * side, y, x + 60 * side, y, 46, 0.42);
    };

    const soft = (value: number) => {
      const t = Math.max(0, Math.min(1, value));
      return t * t * (3 - 2 * t);
    };

    const draw = (time: number) => {
      if (resolving) {
        for (let i = 0; i < cols * rows; i++) {
          const x = (i % cols) / cols;
          const y = ((i / cols) | 0) / rows;
          const grain = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
          const curl = Math.sin(x * 7 + Math.sin(y * 5) * 1.6) * 0.08;
          const rise = 0.55 + (1 - y) * 0.85 + Math.abs(x - 0.5) * 0.35 + grain * 0.35;
          const focus = 1.95 + Math.hypot(x - 0.5, (y - 0.22) * 1.2) * 1.1 + curl + grain * 0.12;
          pixels[i * 2] = (1 - soft((elapsed - focus) / 1)) * 255;
          pixels[i * 2 + 1] = soft((elapsed - rise) / 0.6) * 255;
        }
        gl.activeTexture(gl.TEXTURE1);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, cols, rows, gl.RG, gl.UNSIGNED_BYTE, pixels);
        resolving = cleared && elapsed < finished;
      }
      const scaled = dpr === 1 ? flow : flow.map((value) => value * dpr);
      gl.activeTexture(gl.TEXTURE2);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, flowCols, flowRows, gl.RG, gl.FLOAT, scaled);
      gl.uniform1f(u("uTick"), Math.floor(time * 9) % 97);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const render = (time: number, deltaMs: number) => {
      if (!ready || !visible) return;
      if (time > nextTwitch) {
        nextTwitch = time + 5 + Math.random() * 4;
        twitch();
      }
      if (!dirty) return;
      const dt = Math.min(deltaMs / 1000, 0.05);
      if (cleared && elapsed < finished) elapsed = Math.min(finished, elapsed + dt);

      const fade = Math.exp(-dt * 2.1);
      let strongest = 0;
      for (let i = 0; i < flow.length; i++) {
        flow[i] *= fade;
        if (Math.abs(flow[i]) < 0.4) flow[i] = 0;
        strongest = Math.max(strongest, Math.abs(flow[i]));
      }
      draw(time);
      dirty = resolving || strongest > 0;
    };

    start();
    const resizer = new ResizeObserver(measure);
    resizer.observe(section);
    resizer.observe(frame);
    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    watcher.observe(section);
    section.addEventListener("pointermove", onMove);
    section.addEventListener("pointerdown", onDown);
    gsap.ticker.add(render);
    return () => {
      disposed = true;
      portrait.current = { clear: () => {}, scramble: () => {} };
      resizer.disconnect();
      watcher.disconnect();
      section.removeEventListener("pointermove", onMove);
      section.removeEventListener("pointerdown", onDown);
      gsap.ticker.remove(render);
      image.style.opacity = "";
      textures.forEach((texture) => gl.deleteTexture(texture));
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    };
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    const name = nameRef.current;
    if (!section || !name) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const words = Array.from(name.querySelectorAll<HTMLElement>(".name-word")).map((element, index) => ({
      element,
      rhythm: WORDS[index].rhythm,
      left: 0,
      top: 0,
      width: 0,
      height: 0,
      scale: 1,
      letters: Array.from(element.children).map((child) => ({
        element: child as HTMLElement,
        widths: [] as number[],
        width: 0,
        speed: 0,
        bulge: 0,
        x: 0,
      })),
    }));
    const pointer = { x: 0, y: 0, active: false };
    let capRatio = 0.7;
    let ready = false;
    let disposed = false;
    let resting = false;

    const widthAt = (widths: number[], t: number) => {
      const spot = Math.max(0, Math.min(1, t)) * (AXIS.length - 1);
      const low = Math.min(AXIS.length - 2, Math.floor(spot));
      return widths[low] + (widths[low + 1] - widths[low]) * (spot - low);
    };
    const axisFor = (widths: number[], width: number) => {
      if (width <= widths[0]) return 0;
      for (let i = 1; i < widths.length; i++) {
        if (width <= widths[i]) return (i - 1 + (width - widths[i - 1]) / (widths[i] - widths[i - 1])) / (widths.length - 1);
      }
      return 1;
    };

    const learn = () => {
      const pen = document.createElement("canvas").getContext("2d");
      if (pen) {
        pen.font = `900 200px "Anybody Variable"`;
        capRatio = pen.measureText("H").actualBoundingBoxAscent / 200 || 0.7;
      }
      words.forEach((word) =>
        word.letters.forEach((letter) => {
          letter.element.style.transform = "none";
          letter.element.style.fontSize = "100px";
          letter.widths = AXIS.map((value) => {
            letter.element.style.fontVariationSettings = `"wdth" ${value}`;
            return letter.element.offsetWidth / 100;
          });
        }),
      );
    };

    const draw = () => {
      words.forEach((word) => {
        const size = word.height / capRatio;
        const total = word.letters.reduce((sum, letter) => sum + letter.width, 0);
        let x = 0;
        word.letters.forEach((letter) => {
          const width = (letter.width * word.width) / total;
          const natural = width / (size * word.scale);
          const t = axisFor(letter.widths, natural);
          const squeeze = width / (widthAt(letter.widths, t) * size);
          letter.element.style.fontVariationSettings = `"wdth" ${(AXIS[0] + t * 100).toFixed(1)}`;
          letter.element.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0) scaleX(${squeeze.toFixed(4)})`;
          letter.x = x + width / 2;
          x += width;
        });
      });
    };

    const wanted = (word: (typeof words)[number], index: number) => {
      const letter = word.letters[index];
      const size = word.height / capRatio;
      return widthAt(letter.widths, word.rhythm[index] + letter.bulge) * size * word.scale * (1 + letter.bulge * 0.65);
    };

    const measure = () => {
      if (!ready) return;
      const area = section.getBoundingClientRect();
      words.forEach((word) => {
        const rect = word.element.getBoundingClientRect();
        Object.assign(word, { left: rect.left - area.left, top: rect.top - area.top, width: rect.width, height: rect.height });
        const size = word.height / capRatio;
        const natural = word.letters.reduce((sum, letter, i) => sum + widthAt(letter.widths, word.rhythm[i]) * size, 0);
        word.scale = word.width / natural;
        word.letters.forEach((letter, i) => {
          letter.element.style.fontSize = `${size}px`;
          letter.element.style.lineHeight = `${word.height}px`;
          letter.width = wanted(word, i);
          letter.speed = 0;
        });
      });
      draw();
      resting = false;
    };

    const onMove = (event: PointerEvent) => {
      const area = section.getBoundingClientRect();
      Object.assign(pointer, { x: event.clientX - area.left, y: event.clientY - area.top, active: true });
      resting = false;
    };
    const onLeave = () => {
      pointer.active = false;
      resting = false;
    };

    const render = (_time: number, deltaMs: number) => {
      if (!ready || resting) return;
      const dt = Math.min(deltaMs / 1000, 0.032);
      let energy = 0;
      words.forEach((word) => {
        const above = Math.max(word.top - pointer.y, pointer.y - word.top - word.height, 0);
        const reach = pointer.active ? Math.exp(-((above / (word.height * 0.45)) ** 2)) : 0;
        word.letters.forEach((letter, i) => {
          const away = (pointer.x - word.left - letter.x) / (word.width * 0.15);
          letter.bulge = reach * 1.1 * Math.exp(-away * away);
          const pull = wanted(word, i) - letter.width;
          letter.speed += (pull * 150 - letter.speed * 13) * dt;
          letter.width = Math.max(word.width * 0.02, letter.width + letter.speed * dt);
          energy += Math.abs(pull) + Math.abs(letter.speed) * 0.1;
        });
      });
      draw();
      resting = energy < 0.3;
    };

    document.fonts
      .load(`900 100px "Anybody Variable"`, "FAIZNKH")
      .catch(() => undefined)
      .then(() => {
        if (disposed) return;
        learn();
        ready = true;
        name.dataset.ready = "true";
        measure();
      });
    const resizer = new ResizeObserver(measure);
    words.forEach((word) => resizer.observe(word.element));
    if (!reduced) {
      section.addEventListener("pointermove", onMove);
      section.addEventListener("pointerleave", onLeave);
      gsap.ticker.add(render);
    }
    return () => {
      disposed = true;
      resizer.disconnect();
      section.removeEventListener("pointermove", onMove);
      section.removeEventListener("pointerleave", onLeave);
      gsap.ticker.remove(render);
    };
  }, []);

  useEffect(() => {
    if (revealed) portrait.current.clear();
    else portrait.current.scramble();
  }, [revealed]);

  return (
    <section ref={sectionRef} id="top" className="hero">
      <h1 ref={nameRef} className="name" aria-label="Faizan Khan">
        {WORDS.map((word) => (
          <span key={word.text} className="name-word" aria-hidden="true">
            {word.text.split("").map((letter, index) => (
              <span key={index}>{letter}</span>
            ))}
          </span>
        ))}
      </h1>
      <div ref={frameRef} className="portrait">
        <img ref={imageRef} src="/portrait-hoodie.webp" width={1086} height={1296} alt="Faizan Khan" draggable={false} />
      </div>
      <canvas ref={canvasRef} className="hero-canvas" aria-hidden="true" />
      <div className="hero-intro">
        <p className="hero-lead">
          <span>Your data is a mess.</span> <span>I make it make sense.</span>
        </p>
        <p className="hero-sub">Dashboards, web apps and websites, from first design to launch.</p>
        <a href="#work" className="button">
          See my work
        </a>
      </div>
    </section>
  );
}
