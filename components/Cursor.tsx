"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

const MANY = 8;

export default function Cursor() {
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    if (!box || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const page = document.documentElement;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sparks = Array.from(box.children);
    let timer = 0;

    const onDown = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || event.button) return;
      window.clearTimeout(timer);
      page.dataset.press = "hit";
      timer = window.setTimeout(() => (page.dataset.press = "held"), 90);
      if (still) return;
      const lean = Math.random() * 0.6;
      sparks.forEach((spark, index) => {
        const angle = (index / MANY) * Math.PI * 2 + lean;
        const far = index % 2 ? 24 : 38;
        gsap
          .timeline()
          .set(spark, { x: event.clientX, y: event.clientY, scale: 1, autoAlpha: 1, overwrite: true })
          .to(spark, { x: event.clientX + Math.cos(angle) * far, y: event.clientY + Math.sin(angle) * far, scale: 0, duration: 0.36, ease: "steps(6)" })
          .set(spark, { autoAlpha: 0 });
      });
    };
    const onUp = () => {
      if (!page.dataset.press) return;
      window.clearTimeout(timer);
      page.dataset.press = "hit";
      timer = window.setTimeout(() => delete page.dataset.press, 70);
    };
    const names = ["pointerup", "pointercancel", "blur", "dragend"];
    window.addEventListener("pointerdown", onDown, true);
    names.forEach((name) => window.addEventListener(name, onUp, true));
    return () => {
      window.clearTimeout(timer);
      delete page.dataset.press;
      gsap.killTweensOf(sparks);
      window.removeEventListener("pointerdown", onDown, true);
      names.forEach((name) => window.removeEventListener(name, onUp, true));
    };
  }, []);

  return (
    <div ref={boxRef} aria-hidden="true">
      {Array.from({ length: MANY }, (_, index) => (
        <i key={index} className="spark" />
      ))}
    </div>
  );
}
