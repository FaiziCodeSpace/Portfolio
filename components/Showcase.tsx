"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import Block from "@/components/Block";
import LiveLoader from "@/components/LiveLoader";
import { act } from "@/lib/bot";
import type { Project } from "@/lib/projects";

type Device = "laptop" | "phone";
type Props = { project: Project; shot: number; from: () => DOMRect; onLeave: (tab: number) => void; onClosed: () => void };

const small = () => window.innerWidth < 761 || window.innerWidth < window.innerHeight;

export default function Showcase({ project, shot, from, onLeave, onClosed }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const shutRef = useRef<HTMLButtonElement>(null);
  const calls = useRef({ from, onLeave, onClosed });
  const moves = useRef({ close: () => {}, device: (_next: Device) => {} });
  const tabRef = useRef(project.live ? 0 : shot);
  const [tab, setTab] = useState(tabRef.current);
  const [device, setDevice] = useState<Device>("laptop");
  const [ready, setReady] = useState(false);
  const [arrived, setArrived] = useState(false);
  const [covered, setCovered] = useState(true);
  const [trip, setTrip] = useState(0);
  const pictureRef = useRef<HTMLImageElement>(null);
  const settle = useRef(0);

  useEffect(() => {
    calls.current = { from, onLeave, onClosed };
  }, [from, onLeave, onClosed]);

  useEffect(() => {
    const root = rootRef.current!;
    const panel = windowRef.current!;
    const view = viewRef.current!;
    const back = root.querySelector<HTMLElement>(".show-back")!;
    const extras = Array.from(root.querySelectorAll<HTMLElement>(".show-bar, .show-foot"));
    const behind = Array.from(document.querySelectorAll<HTMLElement>("main, .nav, [data-loader]"));
    const before = behind.map((item) => item.inert);
    behind.forEach((item) => (item.inert = true));
    let now: Device = "laptop";
    let busy = true;
    let show: gsap.core.Timeline | null = null;

    const spot = () => {
      const W = window.innerWidth;
      const H = window.innerHeight;
      const tiny = small();
      const top = root.querySelector<HTMLElement>(".show-bar")!.offsetHeight;
      const low = root.querySelector<HTMLElement>(".show-foot")!.offsetHeight;
      const h = H - top - low - (tiny ? 0 : 6);
      if (tiny) return { left: 8, top, width: W - 16, height: h, borderRadius: 18 };
      if (now === "phone") {
        const w = Math.round(h * 0.5);
        return { left: Math.round((W - w) / 2), top, width: w, height: h, borderRadius: 40 };
      }
      const edge = Math.max(20, Math.min(72, W * 0.044));
      const w = Math.round(project.live ? W - edge * 2 : Math.min(W - edge * 2, (h - 16) * 1.6 + 16));
      return { left: Math.round((W - w) / 2), top, width: w, height: h, borderRadius: 18 };
    };

    const fit = () => {
      const w = view.clientWidth;
      const base = small() ? w : now === "phone" ? 390 : Math.max(1120, w);
      view.style.setProperty("--w", `${base}px`);
      view.style.setProperty("--h", `${Math.ceil(view.clientHeight * (base / w))}px`);
      view.style.setProperty("--s", String(w / base));
    };

    const holeAt = (rect: DOMRect) => `inset(${rect.top}px ${window.innerWidth - rect.right}px ${window.innerHeight - rect.bottom}px ${rect.left}px round 14px)`;
    const start = calls.current.from();
    gsap.set(panel, { left: start.left, top: start.top, width: start.width, height: start.height, borderRadius: 14, borderWidth: 0 });
    show = gsap
      .timeline()
      .fromTo(back, { clipPath: holeAt(start) }, { clipPath: "inset(0px 0px 0px 0px round 0px)", duration: 0.7, ease: "power4.inOut" }, 0)
      .to(panel, { ...spot(), borderWidth: 8, duration: 0.7, ease: "power4.inOut" }, 0)
      .fromTo(extras, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "none" }, 0.55)
      .call(() => {
        fit();
        busy = false;
        setReady(true);
        shutRef.current?.focus({ preventScroll: true });
      });

    const close = () => {
      if (busy) return;
      busy = true;
      setReady(false);
      setArrived(false);
      window.clearTimeout(settle.current);
      act("tick");
      calls.current.onLeave(project.live ? 0 : tabRef.current);
      const end = calls.current.from();
      show = gsap
        .timeline({
          onComplete: () => {
            behind.forEach((item, index) => (item.inert = before[index]));
            calls.current.onClosed();
          },
        })
        .to(extras, { opacity: 0, duration: 0.15, ease: "none" }, 0)
        .to(back, { clipPath: holeAt(end), duration: 0.6, ease: "power4.inOut" }, 0.05)
        .to(panel, { left: end.left, top: end.top, width: end.width, height: end.height, borderRadius: 14, borderWidth: 0, duration: 0.6, ease: "power4.inOut" }, 0.05);
    };

    moves.current = {
      close,
      device: (next) => {
        if (busy || next === now) return;
        busy = true;
        now = next;
        act("tick");
        show = gsap
          .timeline()
          .to(view, { opacity: 0, duration: 0.15, ease: "none" })
          .call(() => setDevice(next))
          .to(panel, { ...spot(), duration: 0.5, ease: "power3.inOut" })
          .call(() => {
            fit();
            busy = false;
          })
          .to(view, { opacity: 1, duration: 0.25, ease: "none" }, "+=0.12");
      },
    };

    const onResize = () => {
      if (busy) return;
      if (small() && now === "phone") {
        now = "laptop";
        setDevice("laptop");
      }
      gsap.set(panel, spot());
      fit();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("keydown", onKey);
    window.addEventListener("popstate", close);
    return () => {
      window.clearTimeout(settle.current);
      show?.kill();
      behind.forEach((item, index) => (item.inert = before[index]));
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("popstate", close);
    };
  }, [project]);

  const tabs: [string, string][] = project.live ? (project.pages ?? []).map(([name, path]) => [name, path]) : project.shots.map((item) => [item.name, item.src] as [string, string]);
  const picture = project.shots[project.live ? (project.pages?.[tab]?.[2] ?? 0) : tab];
  const pick = (index: number) => {
    setTab(index);
    tabRef.current = index;
    act("tick");
    if (!project.live || !frameRef.current) return;
    window.clearTimeout(settle.current);
    setArrived(false);
    setCovered(true);
    setTrip((value) => value + 1);
    frameRef.current.src = project.live + tabs[index][1];
  };

  return createPortal(
    <div ref={rootRef} className="show" role="dialog" aria-modal="true" aria-label={project.name}>
      <div className="show-back" />
      <div className="show-bar">
        <div className="show-name">
          <Block text={project.lines.join(" ")} />
        </div>
        <nav className="show-tabs" aria-label={project.live ? "Pages" : "Screens"}>
          {tabs.map(([name, path], index) => (
            <button key={path} type="button" aria-pressed={index === tab} onClick={() => pick(index)}>
              {name}
            </button>
          ))}
        </nav>
        <div className="show-tools">
          <div className="show-device" role="group" aria-label="Screen size">
            <button type="button" aria-pressed={device === "laptop"} onClick={() => moves.current.device("laptop")}>
              Laptop
            </button>
            <button type="button" aria-pressed={device === "phone"} onClick={() => moves.current.device("phone")}>
              Phone
            </button>
          </div>
          <button ref={shutRef} type="button" className="show-shut" onClick={() => moves.current.close()}>
            Close
          </button>
        </div>
      </div>
      <div ref={windowRef} className="show-window">
        <div ref={viewRef} className="show-view">
          <picture>
            {project.phone && ready && <source media={device === "phone" ? "all" : "(max-width: 760px), (max-aspect-ratio: 1/1)"} srcSet={`${picture.src}-phone.webp`} />}
            <img ref={pictureRef} key={picture.src} src={`${picture.src}.webp`} srcSet={`${picture.src}-small.webp 1280w, ${picture.src}.webp 2560w`} sizes="92vw" alt={picture.alt} draggable={false} />
          </picture>
          {ready && project.live && (
            <iframe
              ref={frameRef}
              src={project.live}
              title={`${project.name}, the live site`}
              data-on={arrived || trip > 0}
              sandbox={`allow-scripts allow-same-origin allow-popups${project.quiet ? "" : " allow-forms"}`}
              onLoad={() => {
                window.clearTimeout(settle.current);
                settle.current = window.setTimeout(() => setArrived(true), 900);
              }}
            />
          )}
          {ready && project.live && covered && <LiveLoader key={trip} ready={arrived} tint={project.tint} url={project.live + tabs[tab][1]} picture={() => pictureRef.current} onGone={() => setCovered(false)} />}
        </div>
      </div>
      <div className="show-foot">
        <ul>
          {project.facts.map(([value, label]) => (
            <li key={label}>
              <b>{value}</b> {label}
            </li>
          ))}
        </ul>
        <p>
          {project.live ? (
            <a href={project.live} target="_blank" rel="noreferrer">
              {project.live.replace("https://", "")}
            </a>
          ) : (
            `Made with ${project.tools}`
          )}
        </p>
      </div>
    </div>,
    document.body,
  );
}
