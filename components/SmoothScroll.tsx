"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import Lenis from "lenis";
import { bot } from "@/lib/bot";
import { steadyHeight } from "@/lib/view";

const NAMES: Record<string, string> = {
  top: "Home",
  process: "How I think",
  work: "Work",
  skills: "Skills",
  projects: "Projects",
  contact: "Let’s talk",
  "skill-1": "UI/UX design",
  "skill-2": "Web apps",
  "skill-3": "AI automation",
  "skill-4": "2D animation",
  "skill-5": "3D websites",
};
const INK = "#0c0b0a";
const PAPER = "#f4f4f2";
const ORANGE = "#feaf3a";
const LERP = 0.095;

export default function SmoothScroll({ active }: { active: boolean }) {
  const coverRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nameRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const cover = coverRef.current;
    const canvas = canvasRef.current;
    const name = nameRef.current;
    const pen = canvas?.getContext("2d");
    if (!active || !cover || !canvas || !name || !pen || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const page = document.documentElement;
    const native = page.style.scrollBehavior;
    const padding = page.style.scrollPaddingTop;
    page.style.scrollBehavior = "auto";
    page.style.scrollPaddingTop = "0px";
    const lenis = new Lenis({ lerp: LERP, wheelMultiplier: 0.95 });
    let lead = Infinity;
    let gliding = false;
    let busy = false;
    let show: gsap.core.Timeline | null = null;

    const sections = Array.from(document.querySelectorAll<HTMLElement>("main > section"));
    const place = { size: "", section: sections[0], at: 0, until: 0 };
    const keepPlace = (time: number) => {
      const size = `${window.innerWidth} ${steadyHeight()}`;
      if (place.size && size !== place.size) place.until = time + 0.6;
      place.size = size;
      if (time < place.until && bot.play.zoom > 0) {
        place.until = time + 0.6;
        return;
      }
      if (time < place.until && place.section && !busy) {
        const rect = place.section.getBoundingClientRect();
        const goal = Math.round(rect.top + window.scrollY + place.at * rect.height);
        if (Math.abs(goal - window.scrollY) < 2) return;
        lenis.resize();
        lenis.scrollTo(goal, { immediate: true, force: true });
        return;
      }
      const middle = window.innerHeight * 0.4;
      const section = sections.find((item) => {
        const rect = item.getBoundingClientRect();
        return rect.top <= middle && rect.bottom > middle;
      });
      if (!section) return;
      const rect = section.getBoundingClientRect();
      Object.assign(place, { section, at: -rect.top / Math.max(1, rect.height) });
    };

    const tick = (time: number, deltaMs: number) => {
      keepPlace(time);
      const film = Array.from(document.querySelectorAll<HTMLElement>("[data-pace]")).find((section) => {
        const rect = section.getBoundingClientRect();
        return rect.top <= 0 && rect.bottom >= window.innerHeight;
      });
      if (film && !gliding && !busy) {
        const speed = Number(film.dataset.pace) * (film.offsetHeight - window.innerHeight);
        const limit = speed / (LERP * 60);
        const gap = lenis.targetScroll - lenis.animatedScroll;
        lead = Math.max(limit, Math.min(lead, Math.abs(gap)) * Math.exp((-Math.min(deltaMs, 50) / 1000) * 9));
        if (Math.abs(gap) > lead + 0.5) lenis.scrollTo(lenis.animatedScroll + Math.sign(gap) * lead, { programmatic: false, lerp: LERP });
      } else lead = Infinity;
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);

    const groundOf = (y: number) => {
      const work = document.getElementById("work");
      const last = document.getElementById("skill-5");
      const skills = document.getElementById("skills");
      const top = (element: HTMLElement | null) => (element ? element.getBoundingClientRect().top + window.scrollY : Infinity);
      const middle = y + window.innerHeight * 0.4;
      if (work && middle > top(work) && middle < top(work) + work.offsetHeight) return ORANGE;
      if (last && skills && y > top(last) - window.innerHeight * 0.6 && y < top(skills) + skills.offsetHeight - window.innerHeight * 0.4) return ORANGE;
      return page.dataset.theme === "dark" ? INK : PAPER;
    };

    const arrive = (target: HTMLElement) => {
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    };

    const travel = (target: HTMLElement, goal: number) => {
      busy = true;
      lenis.stop();
      const here = page.dataset.tone === "amber" ? ORANGE : page.dataset.tone === "dark" ? INK : groundOf(window.scrollY);
      const there = groundOf(goal);
      const colour = [ORANGE, INK, PAPER].find((option) => option !== here && option !== there)!;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = window.innerWidth;
      const H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      const cell = Math.max(26, Math.min(46, W / 34));
      const fromX = bot.left + bot.size / 2;
      const fromY = bot.top + bot.size / 2;
      const far = Math.hypot(Math.max(fromX, W - fromX), Math.max(fromY, H - fromY));
      const boxes: { x: number; y: number; wait: number }[] = [];
      for (let y = 0; y < H; y += cell) {
        for (let x = 0; x < W; x += cell) boxes.push({ x: x + cell / 2, y: y + cell / 2, wait: (Math.hypot(x + cell / 2 - fromX, y + cell / 2 - fromY) / far) * 0.5 + Math.random() * 0.2 });
      }
      const state = { fill: 0, clear: 0 };
      const grow = gsap.parseEase("power2.out");
      const draw = () => {
        pen.setTransform(dpr, 0, 0, dpr, 0, 0);
        pen.clearRect(0, 0, W, H);
        pen.fillStyle = colour;
        boxes.forEach(({ x, y, wait }) => {
          const on = state.clear > 0 ? 1 - gsap.utils.clamp(0, 1, (state.clear - (0.7 - wait)) / 0.3) ** 2 : grow(gsap.utils.clamp(0, 1, (state.fill - wait) / 0.3));
          if (on <= 0) return;
          const size = on >= 0.995 ? cell + 1 : cell * 0.92 * on;
          pen.fillRect(x - size / 2, y - size / 2, size, size);
        });
      };
      name.textContent = NAMES[target.id] ?? "";
      name.style.color = colour === INK ? PAPER : INK;
      show = gsap
        .timeline({
          onComplete: () => {
            busy = false;
            pen.clearRect(0, 0, W, H);
            arrive(target);
          },
        })
        .set(cover, { autoAlpha: 1 }, 0)
        .set(name, { yPercent: 115 }, 0)
        .to(state, { fill: 1, duration: 0.6, ease: "sine.inOut", onUpdate: draw }, 0)
        .to(name, { yPercent: 0, duration: 0.45, ease: "back.out(1.5)" }, 0.42)
        .call(
          () => {
            lenis.start();
            lenis.scrollTo(goal, { immediate: true, force: true });
            window.dispatchEvent(new Event("site:jump"));
          },
          undefined,
          0.68,
        )
        .to(name, { yPercent: -115, duration: 0.28, ease: "power3.in" }, 1.05)
        .to(state, { clear: 1, duration: 0.62, ease: "sine.inOut", onUpdate: draw }, 1.2)
        .set(cover, { autoAlpha: 0 });
      window.dispatchEvent(new Event("bot:cheer"));
    };

    const goalOf = (target: HTMLElement) => {
      const enter = Number(target.dataset.enter ?? 0) * (target.offsetHeight - window.innerHeight);
      return Math.max(0, target.getBoundingClientRect().top + window.scrollY + enter);
    };

    const onBack = () => {
      if (bot.play.zoom > 0 || document.querySelector(".show")) return;
      const target = document.getElementById(window.location.hash.slice(1) || "top");
      if (!target) return;
      requestAnimationFrame(() => {
        gliding = false;
        lenis.scrollTo(goalOf(target), { immediate: true, force: true });
        window.dispatchEvent(new Event("site:jump"));
      });
    };

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey) return;
      const link = (event.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
      const target = link && document.getElementById(link.hash.slice(1));
      if (!link || !target) return;
      event.preventDefault();
      if (busy) return;
      const goal = goalOf(target);
      const far = Math.abs(goal - window.scrollY) / window.innerHeight;
      window.history.pushState(null, "", link.hash);
      if (far > 1.05) {
        travel(target, goal);
        return;
      }
      gliding = true;
      lenis.scrollTo(goal, {
        duration: 0.9 + far * 0.4,
        easing: (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2),
        onComplete: () => {
          gliding = false;
          arrive(target);
        },
      });
    };
    const onWheel = () => {
      gliding = false;
    };
    const onHold = (event: Event) => {
      const y = (event as CustomEvent<number | null>).detail;
      if (y === null) {
        page.style.overflow = "";
        page.style.removeProperty("--scrollbar");
        lenis.start();
        return;
      }
      gliding = true;
      const stop = () => {
        gliding = false;
        lenis.stop();
        page.style.setProperty("--scrollbar", `${window.innerWidth - page.clientWidth}px`);
        page.style.overflow = "hidden";
      };
      if (Math.abs(y - window.scrollY) < 2) stop();
      else lenis.scrollTo(y, { duration: 0.45, onComplete: stop });
    };
    document.addEventListener("click", onClick);
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("site:hold", onHold);
    window.addEventListener("popstate", onBack);
    return () => {
      document.removeEventListener("click", onClick);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("site:hold", onHold);
      window.removeEventListener("popstate", onBack);
      show?.kill();
      gsap.set(cover, { autoAlpha: 0 });
      gsap.ticker.remove(tick);
      lenis.destroy();
      page.style.scrollBehavior = native;
      page.style.scrollPaddingTop = padding;
    };
  }, [active]);

  return (
    <div ref={coverRef} className="cover" aria-hidden="true">
      <canvas ref={canvasRef} />
      <p>
        <strong ref={nameRef} />
      </p>
    </div>
  );
}
