"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { act } from "@/lib/bot";

const DARK = "#0c0b0a";
const LIGHT = "#f4f4f2";
const ORANGE = "#feaf3a";
const clamp = (low: number, high: number, value: number) => Math.min(high, Math.max(low, value));

type Props = { ready: boolean; tint: string; url: string; picture: () => HTMLImageElement | null; onGone: () => void };
type Cell = { x: number; y: number; come: number; go: number; split: number; fine: number };

export default function LiveLoader({ ready, tint, url, picture, onGone }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const noteRef = useRef<HTMLParagraphElement>(null);
  const readyRef = useRef(ready);
  const calls = useRef({ picture, onGone });

  useEffect(() => {
    readyRef.current = ready;
    calls.current = { picture, onGone };
  }, [ready, picture, onGone]);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const note = noteRef.current!;
    const pen = canvas.getContext("2d")!;
    let W = 0;
    let H = 0;
    let cell = 60;
    let band = 84;
    let dot = 4;
    let cols = 0;
    let rows = 0;
    let cells: Cell[] = [];
    let layers: Uint8ClampedArray[] = [];
    let source = "";
    let clock = 0;
    let leaving = -1;
    let chewed = 0;
    let bite = -9;
    let gone = false;

    const build = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      pen.setTransform(dpr, 0, 0, dpr, 0, 0);
      const slim = W < 620;
      cols = slim ? 9 : Math.round(clamp(14, 24, W / 64));
      cell = W / cols;
      rows = Math.ceil(H / cell);
      band = slim ? 74 : 92;
      dot = slim ? 3 : 4;
      const far = Math.hypot(W, H);
      cells = Array.from({ length: cols * rows }, (_, index) => {
        const x = index % cols;
        const y = Math.floor(index / cols);
        return {
          x,
          y,
          come: (Math.hypot(x * cell - W / 2, y * cell - H / 2) / far) * 0.7 + Math.random() * 0.12,
          go: (Math.hypot(x * cell - 60, y * cell - H) / far) * 0.5 + Math.random() * 0.16,
          split: Math.random() * 0.6 + 0.12,
          fine: Math.random() * 0.3 + 0.66,
        };
      });
      source = "";
    };

    const sample = () => {
      const image = calls.current.picture();
      if (!image?.complete || !image.naturalWidth || image.currentSrc === source) return;
      source = image.currentSrc;
      const zoom = Math.max(W / image.naturalWidth, H / image.naturalHeight);
      const left = (image.naturalWidth - W / zoom) / 2;
      layers = [1, 2, 4].map((step) => {
        const small = document.createElement("canvas");
        small.width = cols * step;
        small.height = rows * step;
        const brush = small.getContext("2d", { willReadFrequently: true })!;
        brush.imageSmoothingQuality = "high";
        brush.drawImage(image, left, 0, W / zoom, (rows * cell) / zoom, 0, 0, small.width, small.height);
        return brush.getImageData(0, 0, small.width, small.height).data;
      });
    };

    const colourAt = (layer: number, x: number, y: number) => {
      const data = layers[layer];
      if (!data) return tint;
      const at = (y * cols * 2 ** layer + x) * 4;
      return `rgb(${data[at]} ${data[at + 1]} ${data[at + 2]})`;
    };

    const drawBot = (x: number, floor: number, squash: number, happy: boolean) => {
      const box = (colour: string, left: number, top: number, w: number, h: number) => {
        pen.fillStyle = colour;
        pen.fillRect(x + left * dot * (1 + squash * 0.5) - squash * dot * 5, floor - (14 - top) * dot * (1 - squash), w * dot * (1 + squash * 0.5) + 0.5, h * dot * (1 - squash) + 0.5);
      };
      box(ORANGE, 9, 0, 2, 2);
      box(LIGHT, 9.5, 2, 1, 1.5);
      box(LIGHT, 2, 3, 16, 10);
      box(LIGHT, 1, 4, 18, 8);
      box(LIGHT, 0, 6, 20, 4);
      box(ORANGE, 4, 5, 12, 6);
      [7, 12].forEach((left) => {
        if (!happy) {
          box(DARK, left, 6, 2, 3);
          return;
        }
        box(DARK, left, 6, 2, 1);
        box(DARK, left - 1, 7, 1, 1);
        box(DARK, left + 2, 7, 1, 1);
      });
      if (squash > 0.06) box(DARK, 9, 9, 3, 1.4);
    };

    const tick = (_time: number, deltaMs: number) => {
      if (gone) return;
      if (canvas.clientWidth !== W || canvas.clientHeight !== H) build();
      sample();
      const dt = Math.min(deltaMs, 50) / 1000;
      clock += dt;
      if (leaving < 0 && readyRef.current && clock > 1.5) {
        leaving = clock;
        act("depth");
      }
      const out = leaving < 0 ? 0 : clock - leaving;
      const sharp = 1 - Math.exp(-clock / 4.5);
      pen.clearRect(0, 0, W, H);

      cells.forEach((item) => {
        const grow = clamp(0, 1, (clock - item.come) / 0.22);
        const shrink = out ? clamp(0, 1, (out - 0.42 - item.go) / 0.26) : 0;
        const size = grow * (1 - shrink * shrink);
        if (size <= 0) return;
        const left = item.x * cell;
        const top = item.y * cell;
        if (grow === 1 && !out) {
          pen.fillStyle = DARK;
          pen.fillRect(left, top, cell + 1, cell + 1);
        }
        const layer = shrink > 0 ? 0 : sharp > item.fine ? 2 : sharp > item.split ? 1 : 0;
        const many = 2 ** layer;
        const unit = cell / many;
        const wave = Math.max(0, Math.sin((item.x + item.y * 1.3) * 0.42 - clock * 3.4)) ** 4;
        const pad = (1.5 + wave * 3.5) / many + 0.5;
        for (let j = 0; j < many; j++) {
          for (let i = 0; i < many; i++) {
            const side = Math.max(0, unit - pad * 2) * size;
            pen.fillStyle = grow < 1 || (shrink > 0 && shrink < 0.45) ? tint : colourAt(layer, item.x * many + i, item.y * many + j);
            pen.fillRect(left + i * unit + (unit - side) / 2, top + j * unit + (unit - side) / 2, side, side);
          }
        }
      });

      const rise = gsap.parseEase("back.out(1.4)")(clamp(0, 1, (clock - 0.5) / 0.45));
      const sink = gsap.parseEase("power2.in")(clamp(0, 1, (out - 0.95) / 0.35));
      const drop = band * (1 - rise) + (band + 90) * sink;
      const floor = H + drop;
      pen.fillStyle = DARK;
      pen.fillRect(0, floor - band, W, band + 40);
      const botX = dot * 5;
      const mouth = botX + dot * 14;
      const gap = dot * 9;
      const end = W - note.offsetWidth - dot * 5;
      const run = clock * (out ? 0 : 1) * dot * 21;
      const slide = out ? 0 : run % gap;
      const bites = Math.floor(run / gap);
      if (!out && bites !== chewed) {
        chewed = bites;
        bite = clock;
      }
      if (!out) {
        for (let x = mouth + gap * 1.2 - slide; x < end; x += gap) {
          const edge = clamp(0, 1, (end - x) / gap) * clamp(0, 1, (x - mouth) / (gap * 0.4));
          const side = dot * 2.4 * edge;
          pen.fillStyle = ORANGE;
          pen.fillRect(x - side / 2, floor - band / 2 + dot * 2 - side / 2, side, side);
        }
      }
      const chew = Math.max(0, 1 - (clock - bite) / 0.2);
      const jump = out ? Math.sin(clamp(0, 1, out / 0.5) * Math.PI) * band * 0.85 : 0;
      drawBot(botX, floor - band / 2 + dot * 7 - jump, out ? (out < 0.1 ? 0.2 : 0) : Math.sin(chew * Math.PI) * 0.14, out > 0);
      note.style.transform = `translateY(${drop}px)`;
      note.style.height = `${band}px`;

      const text = out ? "Here it is!" : clock > 15 ? "slow" : clock > 7 ? "Nearly there…" : "Starting the real site…";
      if (note.dataset.text !== text) {
        note.dataset.text = text;
        note.textContent = text === "slow" ? "" : text;
        if (text === "slow") {
          const link = Object.assign(document.createElement("a"), { href: url, target: "_blank", rel: "noreferrer", textContent: "Slow today. Open it here" });
          note.append(link);
        }
      }
      if (out > 1.5) {
        gone = true;
        calls.current.onGone();
      }
    };

    build();
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [tint, url]);

  return (
    <div className="live-load">
      <canvas ref={canvasRef} aria-hidden="true" />
      <p ref={noteRef} role="status" />
    </div>
  );
}
