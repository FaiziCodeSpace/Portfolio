"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

const LINKS = [
  { id: "process", label: "How I think" },
  { id: "work", label: "Work" },
  { id: "skills", label: "Skills" },
];

export default function Navbar({ revealed }: { revealed: boolean }) {
  const navRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const linksRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const pillShown = useRef(false);
  const [active, setActive] = useState("");
  const [hovered, setHovered] = useState("");
  const [open, setOpen] = useState(false);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    try {
      setMuted(window.localStorage.getItem("bot-mute") === "yes");
    } catch {}
  }, []);

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    try {
      window.localStorage.setItem("bot-mute", next ? "yes" : "no");
    } catch {}
    window.dispatchEvent(new CustomEvent("bot:mute", { detail: next }));
  };

  useEffect(() => {
    const nav = navRef.current;
    if (!nav || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!revealed) {
      gsap.set(nav, { y: -110 });
      return;
    }
    const tween = gsap.fromTo(nav, { y: -110 }, { y: 0, duration: 0.9, delay: 1.2, ease: "back.out(1.5)" });
    return () => {
      tween.kill();
    };
  }, [revealed]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const id = entry.target.id;
          if (entry.isIntersecting) setActive(id);
          else setActive((current) => (current === id ? "" : current));
        });
      },
      { rootMargin: "-45% 0px -54% 0px" },
    );
    [...LINKS.map((link) => link.id), "contact"].forEach((id) => {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const pill = pillRef.current;
    const links = linksRef.current;
    if (!pill || !links) return;
    const place = (animate: boolean) => {
      const link = links.querySelector<HTMLAnchorElement>(`a[data-id="${hovered || active}"]`);
      if (!link) {
        pillShown.current = false;
        gsap.to(pill, { opacity: 0, duration: 0.2, overwrite: true });
        return;
      }
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const spot = { x: link.offsetLeft, width: link.offsetWidth };
      if (!pillShown.current || still || !animate) gsap.set(pill, { ...spot, overwrite: true });
      else gsap.to(pill, { ...spot, duration: 0.45, ease: "back.out(1.4)", overwrite: true });
      gsap.to(pill, { opacity: 1, duration: 0.2 });
      pillShown.current = true;
    };
    place(true);
    const onResize = () => place(false);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [active, hovered]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    const onDown = (event: PointerEvent) => {
      if (!navRef.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const sheen = (event: React.PointerEvent<HTMLDivElement>) => {
    const bar = barRef.current;
    if (!bar || event.pointerType !== "mouse") return;
    const rect = bar.getBoundingClientRect();
    bar.style.setProperty("--sheen-x", `${event.clientX - rect.left}px`);
    bar.style.setProperty("--sheen-y", `${event.clientY - rect.top}px`);
    bar.style.setProperty("--sheen", "1");
  };

  return (
    <header ref={navRef} className="nav" inert={!revealed}>
      <div
        ref={barRef}
        className="glass nav-bar"
        onPointerMove={sheen}
        onPointerLeave={() => barRef.current?.style.setProperty("--sheen", "0")}
      >
        <a href="#top" className="nav-name" aria-label="Faizi, back to top">
          Faizi
        </a>
        <nav aria-label="Main">
          <div ref={linksRef} className="nav-links" onPointerLeave={() => setHovered("")}>
            <span ref={pillRef} className="nav-pill" aria-hidden="true" />
            {LINKS.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                data-id={link.id}
                aria-current={active === link.id ? "true" : undefined}
                onPointerEnter={() => setHovered(link.id)}
              >
                {link.label}
              </a>
            ))}
          </div>
        </nav>
        <div className="nav-right">
          <button type="button" className="nav-sound" aria-label="Swap black and white" title="Swap black and white" onClick={() => window.dispatchEvent(new Event("bot:swap"))}>
            <svg className="nav-shade" viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden="true">
              <path fillRule="evenodd" d="M0 0h9v9h-9zM1 1v7h7v-7z" />
              <path d="M1 1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h-7z" />
            </svg>
          </button>
          <button type="button" className="nav-sound" aria-pressed={!muted} aria-label="Bot sounds" title={muted ? "Turn the bot’s sounds on" : "Turn the bot’s sounds off"} onClick={toggleSound}>
            <svg viewBox="0 0 12 9" shapeRendering="crispEdges" aria-hidden="true">
              <path d="M0 3h2v-1h1v-1h1v-1h1v9h-1v-1h-1v-1h-1v-1h-2z" />
              {muted ? <path d="M7 2h1v1h1v1h1v-1h1v-1h1v1h-1v1h-1v1h1v1h1v1h-1v-1h-1v-1h-1v1h-1v1h-1v-1h1v-1h1v-1h-1v-1h-1z" /> : <path d="M7 3h1v3h-1zM9 1h1v1h1v5h-1v1h-1v-1h1v-5h-1z" />}
            </svg>
          </button>
          <a href="#contact" className="button nav-talk">
            Let&rsquo;s talk
          </a>
          <button
            ref={toggleRef}
            type="button"
            className="nav-toggle"
            aria-expanded={open}
            aria-controls="nav-sheet"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </div>
      <nav id="nav-sheet" className="glass nav-sheet" data-open={open} aria-label="Menu">
        {[...LINKS, { id: "contact", label: "Let’s talk" }].map((link) => (
          <a key={link.id} href={`#${link.id}`} onClick={() => setOpen(false)}>
            {link.label}
          </a>
        ))}
      </nav>
    </header>
  );
}
