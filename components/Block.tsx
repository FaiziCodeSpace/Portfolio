"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

const FACE = "Anybody Variable";
const clamp = (low: number, high: number, value: number) => Math.min(high, Math.max(low, value));

export default function Block({ text, className = "", roll = false, delay = 0 }: { text: string; className?: string; roll?: boolean; delay?: number }) {
  const boxRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    const inner = box?.firstElementChild as HTMLElement | null;
    if (!box || !inner) return;
    let gone = false;
    let tween: gsap.core.Tween | null = null;
    let cap = 0.7;
    let nudge = 0;

    const fit = () => {
      const w = box.clientWidth;
      const h = box.clientHeight;
      if (!w || !h) return;
      const size = h / cap;
      Object.assign(inner.style, { fontSize: `${size}px`, lineHeight: `${h}px`, top: `${size * nudge}px`, transform: "none" });
      const [a, b, c] = [50, 100, 150].map((wdth) => {
        inner.style.fontVariationSettings = `"wdth" ${wdth}`;
        return inner.offsetWidth;
      });
      const want = w < b ? 50 + (50 * (w - a)) / (b - a) : 100 + (50 * (w - b)) / (c - b);
      inner.style.fontVariationSettings = `"wdth" ${clamp(50, 150, want).toFixed(1)}`;
      inner.style.transform = `scaleX(${(w / inner.offsetWidth).toFixed(4)})`;
    };

    const watch = new ResizeObserver(fit);
    document.fonts
      .load(`900 100px "${FACE}"`, "ABC")
      .catch(() => undefined)
      .then(() => {
        if (gone) return;
        const pen = document.createElement("canvas").getContext("2d");
        if (pen) {
          pen.font = `900 200px "${FACE}"`;
          const size = pen.measureText("H");
          cap = size.actualBoundingBoxAscent / 200 || 0.7;
          nudge = cap / 2 - (size.fontBoundingBoxAscent - size.fontBoundingBoxDescent) / 400;
        }
        fit();
        watch.observe(box);
        box.dataset.ready = "true";
        if (roll && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) tween = gsap.fromTo(inner.children, { yPercent: 118 }, { yPercent: 0, duration: 0.6, delay, stagger: 0.032, ease: "back.out(1.5)" });
      });
    return () => {
      gone = true;
      watch.disconnect();
      tween?.kill();
      gsap.set(inner.children, { clearProps: "transform" });
    };
  }, [text, roll, delay]);

  return (
    <span ref={boxRef} className={`block ${className}`} aria-hidden="true">
      <span>
        {text.split("").map((letter, index) => (
          <b key={`${text}-${index}`}>{letter === " " ? " " : letter}</b>
        ))}
      </span>
    </span>
  );
}
