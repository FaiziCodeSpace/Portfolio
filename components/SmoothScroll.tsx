"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

export default function SmoothScroll({ active }: { active: boolean }) {
  useEffect(() => {
    if (!active || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const page = document.documentElement;
    const native = page.style.scrollBehavior;
    page.style.scrollBehavior = "auto";
    const lenis = new Lenis({ lerp: 0.095, wheelMultiplier: 0.95 });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey) return;
      const link = (event.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
      const target = link && document.getElementById(link.hash.slice(1));
      if (!link || !target) return;
      event.preventDefault();
      const goal = Math.max(0, target.getBoundingClientRect().top + window.scrollY);
      const far = Math.abs(goal - window.scrollY) / window.innerHeight;
      window.history.pushState(null, "", link.hash);
      lenis.scrollTo(goal, {
        duration: Math.min(2.2, 0.9 + far * 0.2),
        easing: (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2),
        onComplete: () => {
          target.tabIndex = -1;
          target.focus({ preventScroll: true });
        },
      });
    };
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      gsap.ticker.remove(tick);
      lenis.destroy();
      page.style.scrollBehavior = native;
    };
  }, [active]);

  return null;
}
