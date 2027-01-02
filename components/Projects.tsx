"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import Block from "@/components/Block";
import Cartridge from "@/components/Cartridge";
import Showcase from "@/components/Showcase";
import { act, bot, feelHead, tell } from "@/lib/bot";
import { PROJECTS } from "@/lib/projects";
import { steadyHeight } from "@/lib/view";

const FACE = "Anybody Variable";
const INK = "#0c0b0a";
const ORANGE = "#feaf3a";
const clamp = (low: number, high: number, value: number) => Math.min(high, Math.max(low, value));

type Scene = HTMLImageElement | "off" | "building";

export default function Projects({ active }: { active: boolean }) {
  const sectionRef = useRef<HTMLElement>(null);
  const controls = useRef({ load: (_index: number) => {}, turn: (_way: number) => {}, open: () => {}, leave: (_tab: number) => {}, closed: () => {} });
  const [live, setLive] = useState(false);
  const [now, setNow] = useState(-1);
  const [shot, setShot] = useState(0);
  const [showing, setShowing] = useState(false);
  const project = PROJECTS[now];

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !active || !document.getElementById("skills")?.dataset.live) return;
    section.dataset.live = "true";
    setLive(true);
    const one = <T extends HTMLElement>(query: string) => section.querySelector<T>(query)!;
    const all = <T extends HTMLElement>(query: string) => Array.from(section.querySelectorAll<T>(query));
    const front = one(".play-front");
    const side = one(".play-side");
    const go = one(".play-go");
    const head = one(".play-head");
    const screen = one(".play-screen");
    const view = one(".play-view");
    const canvas = one<HTMLCanvasElement>(".play-canvas");
    const pen = canvas.getContext("2d")!;
    const carts = all<HTMLButtonElement>(".play-cart");
    const plugged = all(".play-plugged");
    const slots = all(".play-slot");
    const shelf = one(".play-shelf-line");
    const play = bot.play;
    const lay = { x: 0, foot: 0, tw: 2, th: 1, sw: 500, sh: 310, bodyH: 380, cw: 110, ch: 130, shelf: 0, homes: [0, 0, 0], inner: 360 };
    const parts = PROJECTS.map(() => ({ x: 0, y: 0, turn: 0, size: 1, mode: "home" as "home" | "fly" | "drag" | "in", drop: 0 }));
    const glass = { on: 0 };
    const change = { p: 1, tint: ORANGE, waits: [] as number[], from: "off" as Scene, to: "off" as Scene };
    const images = PROJECTS.map((item) =>
      item.shots.map((picture) => {
        const image = new Image();
        image.src = `${picture.src}-small.webp`;
        return image;
      }),
    );
    let line: gsap.core.Timeline | null = null;
    let state: "away" | "open" = "away";
    let current = -1;
    let picture = 0;
    let busy = false;
    let wanted = -1;
    let autoAt = Infinity;
    let hovering = false;
    let disposed = false;
    let seenW = 0;
    let seenH = 0;
    let cols = 16;
    let rows = 10;
    let dirty = true;
    let greeted = false;
    let grab: { index: number; id: number; dx: number; dy: number; x: number; y: number; moved: boolean } | null = null;
    let muteClick = false;
    let teased = false;
    let eager = false;

    const compose = () => {
      const W = section.clientWidth;
      const H = steadyHeight();
      seenW = W;
      seenH = H;
      const tiny = W < 761 || W < H;
      const above = 0.515 + bot.shape.hh * 2 + 0.05 + (tiny ? 0.24 : 0.38);
      const pad = tiny ? 11 : 15;
      const strip = tiny ? 54 : clamp(56, 86, H * 0.08);
      const edge = tiny ? 20 : clamp(20, 72, W * 0.044);
      section.dataset.tiny = String(tiny);
      play.wide = !tiny;
      const sideW = tiny ? W - edge * 2 : clamp(290, 620, W * 0.335);
      const nameH = tiny ? clamp(42, 92, W * 0.128) : clamp(50, 132, Math.min(sideW * 0.215, H * 0.118));
      Object.assign(side.style, { left: `${edge}px`, width: `${sideW}px`, top: `${tiny ? 96 : clamp(100, 168, H * 0.145)}px` });
      side.style.setProperty("--name", `${nameH}px`);
      let u = 100;
      if (tiny) {
        const bodyW = Math.min(W - 20, 640);
        lay.sw = Math.round(bodyW - pad * 2);
        lay.sh = Math.round(lay.sw / 1.6);
        lay.bodyH = lay.sh + strip + pad * 1.5;
        u = clamp(62, 110, W * 0.175);
        lay.tw = bodyW / 2 / u;
        const top = side.offsetTop + side.offsetHeight + 62;
        lay.foot = top + above * u + lay.bodyH;
        lay.x = W / 2;
        lay.cw = Math.min(104, (W - 40) / 3 - 22);
        lay.ch = (lay.cw * 52) / 44;
        lay.shelf = lay.foot + 26 + lay.ch;
        const gap = Math.min(190, (W - 40) / 3);
        lay.homes = [-1, 0, 1].map((step) => W / 2 + step * gap);
        front.style.height = `${Math.ceil(lay.shelf + 76)}px`;
        Object.assign(shelf.style, { left: `${edge}px`, width: `${W - edge * 2}px`, top: `${lay.shelf}px` });
      } else {
        front.style.height = "";
        const top = 102;
        const low = H - 34;
        const left = edge + sideW + W * 0.035;
        const room = W - edge - left;
        u = clamp(78, 190, (low - top) * 0.172);
        lay.sh = Math.round(low - top - above * u - strip - pad * 1.5);
        lay.sw = Math.round(lay.sh * 1.6);
        if (lay.sw + pad * 2 > room) {
          lay.sw = Math.round(room - pad * 2);
          lay.sh = Math.round(lay.sw / 1.6);
        }
        lay.bodyH = lay.sh + strip + pad * 1.5;
        lay.tw = (lay.sw + pad * 2) / 2 / u;
        lay.foot = low - (low - top - above * u - lay.bodyH) / 2;
        lay.x = left + room / 2;
        lay.cw = clamp(84, 158, Math.min(H * 0.152, sideW / 3 - 22));
        lay.ch = (lay.cw * 52) / 44;
        lay.shelf = low - 6;
        const gap = Math.min(sideW / 3, lay.cw + 44);
        lay.homes = [0, 1, 2].map((step) => edge + lay.cw / 2 + 10 + step * gap);
        Object.assign(go.style, { left: `${edge}px`, top: `${side.offsetTop + side.offsetHeight + clamp(14, 30, H * 0.028)}px` });
        Object.assign(shelf.style, { left: `${edge}px`, width: `${gap * 2 + lay.cw + 20}px`, top: `${lay.shelf}px` });
      }
      lay.th = lay.bodyH / 2 / u;
      lay.inner = Math.round(lay.bodyH - pad * 1.5);
      Object.assign(play, { u, bw: lay.tw - 0.42, bh: lay.th - 0.2 });
      Object.assign(screen.style, { width: `${lay.sw}px`, height: `${lay.inner}px` });
      screen.style.setProperty("--strip", `${Math.round(strip - 10)}px`);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(view.clientWidth * dpr);
      canvas.height = Math.round(view.clientHeight * dpr);
      cols = tiny ? 13 : 18;
      rows = Math.ceil(cols / 1.6);
      const { hw, hh } = bot.shape;
      Object.assign(head.style, { width: `${(hw + 0.2) * 2 * u}px`, height: `${(0.515 + hh * 2) * u}px`, left: `${lay.x - (hw + 0.2) * u}px`, top: `${lay.foot - lay.bodyH - (0.565 + hh * 2) * u}px` });
      [...carts, ...plugged, ...slots].forEach((item) => Object.assign(item.style, { width: `${lay.cw}px`, height: `${lay.ch}px` }));
      slots.forEach((slot, index) => (slot.style.transform = `translate(${lay.homes[index] - lay.cw / 2}px, ${lay.shelf - lay.ch}px)`));
      parts.forEach((part, index) => part.mode === "home" && Object.assign(part, { x: lay.homes[index], y: lay.shelf - lay.ch / 2, turn: 0, size: 1 }));
      dirty = true;
    };

    const drawScene = (target: CanvasRenderingContext2D, scene: Scene, time: number) => {
      const W = canvas.width;
      const H = canvas.height;
      if (scene instanceof HTMLImageElement) {
        if (!scene.naturalWidth) return;
        const zoom = Math.max(W / scene.naturalWidth, H / scene.naturalHeight);
        target.imageSmoothingQuality = "high";
        target.drawImage(scene, (scene.naturalWidth - W / zoom) / 2, 0, W / zoom, H / zoom, 0, 0, W, H);
        return;
      }
      target.textAlign = "center";
      target.textBaseline = "middle";
      if (scene === "off") {
        target.fillStyle = INK;
        target.fillRect(0, 0, W, H);
        if (time % 1.1 > 0.75) return;
        target.fillStyle = ORANGE;
        target.font = `900 ${W * 0.135}px "${FACE}"`;
        target.fillText("FEED ME", W / 2, H * 0.52);
        return;
      }
      target.fillStyle = ORANGE;
      target.fillRect(0, 0, W, H);
      target.fillStyle = INK;
      const band = H * 0.13;
      const step = band * 1.5;
      const slide = (time * band * 0.7) % step;
      [0, H - band].forEach((top, index) => {
        target.save();
        target.beginPath();
        target.rect(0, top, W, band);
        target.clip();
        for (let x = -step * 2 + (index ? step - slide : slide); x < W + step; x += step) {
          target.beginPath();
          target.moveTo(x, top + band);
          target.lineTo(x + band, top);
          target.lineTo(x + band + step / 2, top);
          target.lineTo(x + step / 2, top + band);
          target.fill();
        }
        target.restore();
      });
      target.font = `900 ${W * 0.098}px "${FACE}"`;
      target.fillText("BUILDING NOW", W / 2, H * 0.35);
      const wide = 12;
      const box = W * 0.052;
      const left = W / 2 - (wide * box) / 2;
      const base = H * 0.76;
      const clock = (time * 5) % (wide * 3 + 9);
      for (let i = 0; i < wide * 3; i++) {
        const age = clock - i;
        if (age < 0) break;
        const fall = Math.min(1, age / 1.4);
        const x = left + ((i * 5) % wide) * box;
        const y = base - Math.floor(i / wide) * box - (1 - fall * fall) * H * 0.12;
        target.fillRect(x + box * 0.06, y - box + box * 0.06, box * 0.88, box * 0.88);
      }
    };

    const draw = (time: number) => {
      const W = canvas.width;
      const H = canvas.height;
      pen.clearRect(0, 0, W, H);
      if (change.p >= 1) {
        if (typeof change.to === "string") drawScene(pen, change.to, time);
        return;
      }
      const w = W / cols;
      const h = H / rows;
      const cell = (x: number, y: number) => [Math.floor(x * w), Math.floor(y * h), Math.ceil((x + 1) * w), Math.ceil((y + 1) * h)];
      drawScene(pen, change.from, time);
      if (typeof change.to === "string") {
        pen.save();
        pen.beginPath();
        change.waits.forEach((wait, index) => {
          if (change.p - wait < 0.26) return;
          const [left, top, right, low] = cell(index % cols, Math.floor(index / cols));
          pen.rect(left, top, right - left, low - top);
        });
        pen.clip();
        drawScene(pen, change.to, time);
        pen.restore();
      }
      change.waits.forEach((wait, index) => {
        const age = (change.p - wait) / 0.26;
        if (age <= 0) return;
        const [left, top, right, low] = cell(index % cols, Math.floor(index / cols));
        if (age < 1) {
          const size = Math.min(1, age * 1.7);
          pen.fillStyle = change.tint;
          pen.fillRect(left + (w * (1 - size)) / 2, top + (h * (1 - size)) / 2, w * size + 1, h * size + 1);
        } else if (typeof change.to !== "string") pen.clearRect(left, top, right - left, low - top);
      });
    };

    const sceneOf = (index: number, at: number): Scene => (index < 0 ? "off" : (images[index][at] ?? "building"));

    const show = (to: Scene, tint: string, quick = false) => {
      gsap.killTweensOf(change);
      Object.assign(change, { p: 0, from: change.to, to, tint, waits: Array.from({ length: cols * rows }, (_, index) => ((index % cols) / cols) * 0.36 + (Math.floor(index / cols) / rows) * 0.16 + Math.random() * 0.22) });
      gsap.to(change, { p: 1, duration: quick ? 0.75 : 1, ease: "none" });
      draw(gsap.ticker.time);
    };

    const turn = (way: number) => {
      if (current < 0 || busy) return;
      const many = PROJECTS[current].shots.length;
      if (many < 2) return;
      picture = (picture + way + many) % many;
      setShot(picture);
      show(sceneOf(current, picture), PROJECTS[current].tint, true);
    };

    const plugAt = () => {
      const { body } = bot;
      const rect = front.getBoundingClientRect();
      const inner = bot.shape.hw + 0.22;
      return { x: body.x - rect.left + ((inner + lay.tw) / 2) * body.unit, y: body.foot - rect.top - 2 * lay.th * body.unit * (1 - body.squash) - lay.ch * 0.1 };
    };

    const arc = (index: number, to: () => { x: number; y: number }, high: number, length: number, turnTo: number) => {
      const part = parts[index];
      const from = { x: part.x, y: part.y };
      const way = { t: 0 };
      return gsap
        .timeline()
        .to(way, {
          t: 1,
          duration: length,
          ease: "sine.inOut",
          onUpdate: () => {
            const end = to();
            part.x = from.x + (end.x - from.x) * way.t;
            part.y = from.y + (end.y - from.y) * way.t - Math.sin(way.t * Math.PI) * high;
          },
        })
        .to(part, { keyframes: { turn: [part.turn, turnTo, 0] }, duration: length, ease: "none" }, 0);
    };

    const eject = (index: number) => {
      const part = parts[index];
      act("eject");
      gsap.to(play, { size: 0, duration: 0.22, ease: "power2.in" });
      return gsap
        .timeline()
        .to(play, { keyframes: { squash: [0, 0.07, -0.03, 0] }, duration: 0.3, ease: "none" }, 0)
        .to(part, { drop: 1, duration: 0.2, ease: "power2.out" }, 0.03)
        .call(() => {
          const spot = plugAt();
          Object.assign(part, { mode: "fly", x: spot.x, y: spot.y - lay.ch * 0.75 });
          arc(index, () => ({ x: lay.homes[index], y: lay.shelf - lay.ch / 2 }), lay.ch * 0.4, 0.55, -26).eventCallback("onComplete", () => {
            part.mode = "home";
            gsap.fromTo(part, { size: 0.93 }, { size: 1, duration: 0.4, ease: "elastic.out(1, 0.4)" });
          });
        });
    };

    const load = (index: number) => {
      if (state !== "open" || play.zoom > 0) return;
      if (busy) {
        wanted = index;
        return;
      }
      if (index === current) {
        turn(1);
        return;
      }
      busy = true;
      if (!play.wide) {
        const above = head.getBoundingClientRect().top - 92;
        if (above < 0) window.scrollBy({ top: above, behavior: "smooth" });
      }
      const old = current;
      current = index;
      picture = 0;
      const part = parts[index];
      const item = PROJECTS[index];
      part.mode = "fly";
      act("lift");
      line?.kill();
      line = gsap.timeline();
      if (old >= 0) line.add(eject(old), 0);
      line
        .add(arc(index, () => {
          const spot = plugAt();
          return { x: spot.x, y: spot.y - lay.ch * 0.75 };
        }, lay.ch * 0.55, 0.62, 14), old >= 0 ? 0.16 : 0)
        .call(() => {
          Object.assign(part, { mode: "in", drop: 1 });
        })
        .to(part, { drop: 0, duration: 0.13, ease: "power3.in" }, "+=0.05")
        .call(() => {
          act("plug");
          setNow(index);
          setShot(0);
          show(sceneOf(index, 0), item.tint);
          item.shots.forEach((picture) => (new Image().src = `${picture.src}.webp`));
          Object.assign(play, { hat: item.hat, size: 0 });
          tell(item.say, false, "projects");
        })
        .to(play, { squash: 0.15, duration: 0.07, ease: "sine.out" })
        .to(play, { squash: 0, duration: 0.55, ease: "elastic.out(1, 0.38)" })
        .to(play, { size: 1, duration: 0.32, ease: "back.out(2.4)" }, "<0.12")
        .set(play, { size: 1 })
        .call(() => {
          busy = false;
          autoAt = gsap.ticker.time + 3.2;
          const next = wanted;
          wanted = -1;
          if (next >= 0 && next !== current) load(next);
          else if (eager) enter();
          eager = false;
        });
    };
    controls.current = {
      load,
      turn: (way) => {
        autoAt = Infinity;
        act("tick");
        turn(way);
      },
      open: () => enter(),
      leave: (tab) => {
        picture = tab;
        gsap.killTweensOf(change);
        Object.assign(change, { p: 1, to: sceneOf(current, tab) });
        dirty = true;
        setShot(tab);
        play.zoom = 0;
      },
      closed: () => {
        setShowing(false);
        busy = false;
        autoAt = gsap.ticker.time + 3.4;
        window.dispatchEvent(new CustomEvent("site:hold", { detail: null }));
        window.setTimeout(() => (play.wide ? go : screen).querySelector<HTMLElement>(play.wide ? "button, a" : ".play-try")?.focus({ preventScroll: true }), 60);
        act("land");
        gsap.to(play, { keyframes: { squash: [0, 0.12, -0.04, 0] }, duration: 0.45, ease: "none" });
        tell(["Want another one?"], false, "projects");
      },
    };

    const enter = () => {
      if (state !== "open" || play.zoom > 0 || current < 0 || !PROJECTS[current].shots.length) return;
      if (busy) {
        eager = true;
        return;
      }
      busy = true;
      play.zoom = 1;
      autoAt = Infinity;
      gsap.killTweensOf(change);
      change.p = 1;
      dirty = true;
      tell([], false, "projects");
      act("open");
      window.dispatchEvent(new CustomEvent("site:hold", { detail: window.scrollY }));
      window.history.pushState(null, "", "#projects");
      setShowing(true);
    };

    const open = () => {
      state = "open";
      line?.kill();
      busy = true;
      const H = window.innerHeight;
      const first = Math.max(0, current);
      current = -1;
      Object.assign(change, { p: 1, from: "off", to: "off" });
      line = gsap
        .timeline({ delay: 0.12 })
        .to(play, { squash: 0.2, duration: 0.14, ease: "sine.out" })
        .to(play, { squash: -0.1, duration: 0.16, ease: "sine.out" })
        .to(play, { w: 1, duration: 0.8, ease: "sine.inOut" }, 0.14)
        .to(play, { hop: H * 0.13, duration: 0.38, ease: "power2.out" }, 0.14)
        .to(play, { hop: 0, duration: 0.42, ease: "power2.in" }, 0.52)
        .call(() => act("land"), undefined, 0.94)
        .to(play, { squash: 0.24, duration: 0.09, ease: "sine.out" }, 0.94)
        .to(play, { squash: 0, duration: 0.45, ease: "elastic.out(1, 0.42)" }, 1.03)
        .to(play, { k: 1, duration: 0.55, ease: "back.out(1.25)" }, 1.15)
        .call(() => act("open"), undefined, 1.15)
        .set(play, { k: 1 }, 1.71)
        .to(glass, { on: 1, duration: 0.15, ease: "none" }, 1.66)
        .call(
          () => {
            if (!greeted) tell(["I’m a console now.", "Feed me!"], false, "projects");
            busy = false;
          },
          undefined,
          1.75,
        )
        .call(
          () => {
            greeted = true;
            if (current < 0) load(wanted >= 0 ? wanted : first);
            wanted = -1;
          },
          undefined,
          greeted ? 1.9 : 3.3,
        );
    };

    const close = () => {
      state = "away";
      line?.kill();
      gsap.killTweensOf([play, change, ...parts]);
      busy = false;
      wanted = -1;
      eager = false;
      autoAt = Infinity;
      grab = null;
      parts.forEach((part, index) => {
        gsap.killTweensOf(part);
        Object.assign(part, { mode: "home", drop: 0, turn: 0, size: 1, x: lay.homes[index], y: lay.shelf - lay.ch / 2 });
      });
      line = gsap
        .timeline()
        .to(glass, { on: 0, duration: 0.1, ease: "none" }, 0)
        .to(play, { size: 0, duration: 0.12, ease: "none" }, 0)
        .set(play, { size: 0, hat: 0 }, 0.13)
        .to(play, { k: 0, squash: 0, duration: 0.26, ease: "power2.inOut" }, 0.05)
        .set(play, { k: 0 }, 0.32)
        .to(play, { w: 0, duration: 0.55, ease: "sine.inOut" }, 0.26)
        .to(play, { hop: 60, duration: 0.26, ease: "power2.out" }, 0.26)
        .to(play, { hop: 0, duration: 0.29, ease: "power2.in" }, 0.52)
        .set(play, { w: 0 });
    };

    const busyShowing = () => play.zoom > 0 || Boolean(document.querySelector(".show"));

    const tick = (time: number, deltaMs: number) => {
      if (section.clientWidth !== seenW || steadyHeight() !== seenH) compose();
      const box = section.getBoundingClientRect();
      const rect = front.getBoundingClientRect();
      const H = window.innerHeight;
      if (state === "away" && box.top < H * 0.42 && box.bottom > H * (play.wide ? 0.72 : 0.6)) open();
      else if (state === "open" && !busyShowing() && (box.top > H * 0.64 || box.bottom < H * (play.wide ? 0.62 : 0.5))) close();
      play.x = rect.left + lay.x;
      play.y = rect.top + lay.foot;
      if (box.top > H * 1.2 || box.bottom < -H * 0.2) return;

      const { body } = bot;
      const spot = plugAt();
      parts.forEach((part, index) => {
        const inside = part.mode === "in";
        const cart = carts[index];
        cart.style.opacity = inside ? "0" : "1";
        slots[index].style.opacity = part.mode === "home" ? "0" : "1";
        cart.style.pointerEvents = inside ? "none" : "";
        cart.style.zIndex = part.mode === "home" ? "1" : "3";
        cart.style.transform = `translate(${(part.x - lay.cw / 2).toFixed(1)}px, ${(part.y - lay.ch / 2).toFixed(1)}px) rotate(${part.turn.toFixed(2)}deg) scale(${part.size.toFixed(3)})`;
        plugged[index].style.visibility = inside ? "visible" : "hidden";
        if (inside) plugged[index].style.transform = `translate(${(spot.x - lay.cw / 2).toFixed(1)}px, ${(spot.y - part.drop * lay.ch * 0.75 - lay.ch / 2).toFixed(1)}px)`;
      });

      const shown = glass.on > 0.01 && play.w > 0.5;
      screen.style.visibility = shown ? "visible" : "hidden";
      if (screen.inert === shown) screen.inert = !shown;
      if (head.inert === shown) head.inert = !shown;
      if (!shown) return;
      const middle = body.foot - rect.top - lay.th * body.unit * (1 - body.squash);
      const rest = body.squash === 0;
      const at = (value: number) => (rest ? Math.round(value) : Number(value.toFixed(1)));
      const w = screen.offsetWidth;
      const h = screen.offsetHeight;
      screen.style.opacity = String(glass.on);
      screen.style.transform = `translate(${at(body.x - rect.left - w / 2)}px, ${at(middle - h / 2)}px)${rest ? "" : ` scale(${(1 + body.squash * 0.35).toFixed(4)}, ${(1 - body.squash).toFixed(4)})`}`;
      if (hovering) autoAt = Math.max(autoAt, time + 1.4);
      if (time > autoAt && !busy) {
        autoAt = time + 3.4;
        turn(1);
      }
      if (deltaMs && (dirty || change.p < 1 || typeof change.to === "string")) {
        dirty = change.p < 1;
        draw(time);
      }
    };

    const near = (x: number, y: number) => {
      const reach = lay.tw * play.u + lay.cw * 0.4;
      const top = play.y - (lay.th * 2 + 2.1) * play.u;
      return Math.abs(x - play.x) < reach && y > top && y < play.y + 20;
    };
    const onDown = (event: PointerEvent) => {
      const index = carts.indexOf(event.currentTarget as HTMLButtonElement);
      const part = parts[index];
      if (event.button || part.mode !== "home") return;
      const rect = front.getBoundingClientRect();
      grab = { index, id: event.pointerId, dx: event.clientX - rect.left - part.x, dy: event.clientY - rect.top - part.y, x: event.clientX, y: event.clientY, moved: false };
      muteClick = false;
      carts[index].setPointerCapture(event.pointerId);
    };
    const onMove = (event: PointerEvent) => {
      if (!grab || event.pointerId !== grab.id) return;
      const part = parts[grab.index];
      if (!grab.moved) {
        if (Math.hypot(event.clientX - grab.x, event.clientY - grab.y) < 6) return;
        grab.moved = true;
        muteClick = true;
        gsap.killTweensOf(part);
        part.mode = "drag";
        part.size = 1.06;
        act("lift");
        if (!teased) {
          teased = true;
          tell(["Ooh! Gimme gimme."], false, "projects");
        }
      }
      const rect = front.getBoundingClientRect();
      const x = event.clientX - rect.left - grab.dx;
      gsap.to(part, { turn: clamp(-20, 20, (x - part.x) * 1.4), duration: 0.18, overwrite: "auto" });
      part.x = x;
      part.y = event.clientY - rect.top - grab.dy;
    };
    const onUp = (event: PointerEvent) => {
      if (!grab || event.pointerId !== grab.id) return;
      const { index, moved } = grab;
      grab = null;
      if (!moved) return;
      const part = parts[index];
      gsap.killTweensOf(part);
      part.size = 1;
      if (event.type === "pointerup" && state === "open" && !busy && near(event.clientX, event.clientY)) {
        load(index);
        return;
      }
      part.mode = "fly";
      arc(index, () => ({ x: lay.homes[index], y: lay.shelf - lay.ch / 2 }), 20, 0.4, 0).eventCallback("onComplete", () => {
        part.mode = "home";
      });
    };
    const onClick = (event: MouseEvent) => {
      if (muteClick) {
        muteClick = false;
        return;
      }
      load(carts.indexOf(event.currentTarget as HTMLButtonElement));
    };
    const onOver = (event: PointerEvent) => {
      const part = parts[carts.indexOf(event.currentTarget as HTMLButtonElement)];
      if (event.pointerType !== "mouse" || part.mode !== "home") return;
      gsap.to(part, { y: lay.shelf - lay.ch / 2 - lay.ch * 0.13, turn: -5, duration: 0.3, ease: "back.out(2.6)", overwrite: true });
    };
    const onOut = (event: PointerEvent) => {
      const part = parts[carts.indexOf(event.currentTarget as HTMLButtonElement)];
      if (part.mode !== "home") return;
      gsap.to(part, { y: lay.shelf - lay.ch / 2, turn: 0, duration: 0.4, ease: "bounce.out", overwrite: true });
    };
    const events: [string, (event: never) => void][] = [
      ["pointerdown", onDown],
      ["pointermove", onMove],
      ["pointerup", onUp],
      ["pointercancel", onUp],
      ["click", onClick],
      ["pointerenter", onOver],
      ["pointerleave", onOut],
    ];
    carts.forEach((cart) => events.forEach(([name, handler]) => cart.addEventListener(name, handler as unknown as EventListener)));
    const onHover = (event: PointerEvent) => {
      hovering = event.type === "pointerenter" && event.pointerType === "mouse";
    };
    screen.addEventListener("pointerenter", onHover);
    screen.addEventListener("pointerleave", onHover);
    const letGo = feelHead(head);

    document.fonts
      .load(`900 100px "${FACE}"`, "ABC")
      .catch(() => undefined)
      .then(() => {
        if (disposed) return;
        compose();
        gsap.ticker.add(tick);
      });

    return () => {
      disposed = true;
      line?.kill();
      gsap.ticker.remove(tick);
      gsap.killTweensOf([play, glass, change, ...parts]);
      carts.forEach((cart) => events.forEach(([name, handler]) => cart.removeEventListener(name, handler as unknown as EventListener)));
      screen.removeEventListener("pointerenter", onHover);
      screen.removeEventListener("pointerleave", onHover);
      letGo();
      if (play.zoom > 0) window.dispatchEvent(new CustomEvent("site:hold", { detail: null }));
      Object.assign(play, { w: 0, k: 0, hop: 0, squash: 0, hat: 0, size: 0, zoom: 0 });
      delete section.dataset.live;
      delete section.dataset.tiny;
      setLive(false);
      setNow(-1);
      setShowing(false);
    };
  }, [active]);

  const picture = project?.shots[shot];
  const lines = project?.lines ?? ["MY", "PROJECTS"];

  return (
    <section ref={sectionRef} id="projects" className="play">
      <h2 className="play-title">Projects</h2>
      {!live && (
        <ul className="play-plain">
          {PROJECTS.map((item) => (
            <li key={item.slug}>
              {item.shots[0] ? <img src={`${item.shots[0].src}-small.webp`} alt={item.shots[0].alt} width={1280} height={800} loading="lazy" /> : <span className="play-tape">BUILDING NOW</span>}
              <h3>{item.name}</h3>
              <p>{item.line}</p>
              {item.live ? (
                <a href={item.live} className="button" target="_blank" rel="noreferrer">
                  Visit the site
                </a>
              ) : (
                <p className="play-state">{item.state}</p>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="play-back" aria-hidden="true">
        {PROJECTS.map((item) => (
          <span key={item.slug} className="play-plugged">
            <Cartridge project={item} />
          </span>
        ))}
      </div>
      <div className="play-front">
        <div className="play-side">
          <div className="play-name">
            <Block text={lines[0]} roll />
            <Block text={lines[1]} roll delay={0.08} />
          </div>
          <div className="play-about" aria-live="polite">
            <h3 className="sr">{project?.name ?? "Pick a project"}</h3>
            <p>{project?.line ?? "Every cartridge is something I built. Plug one in."}</p>
            <p className="play-state">{project?.state}</p>
          </div>
        </div>
        <div className="play-go">
          {project && !project.shots.length ? (
            <a href="#contact" className="button">
              Want one like it?
            </a>
          ) : (
            <button type="button" className="button" onClick={() => (project ? controls.current.open() : controls.current.load(0))}>
              {project?.live ? "Try the real site" : project ? "Take a closer look" : "Plug one in"}
            </button>
          )}
        </div>
        {PROJECTS.map((item) => (
          <span key={item.slug} className="play-slot" aria-hidden="true" />
        ))}
        <span className="play-shelf-line" aria-hidden="true" />
        {PROJECTS.map((item, index) => (
          <button key={item.slug} type="button" className="play-cart" aria-pressed={index === now} aria-label={`Play ${item.name}`}>
            <Cartridge project={item} />
          </button>
        ))}
        <button type="button" className="play-head" aria-label="Pet the bot" />
        <div className="play-screen">
          <div className="play-view">
            {picture && (
              <img src={`${picture.src}.webp`} srcSet={`${picture.src}-small.webp 1280w, ${picture.src}.webp 2560w`} sizes="(max-aspect-ratio: 1/1) 96vw, 48vw" alt={picture.alt} draggable={false} />
            )}
            <canvas className="play-canvas" aria-hidden="true" />
            {project && project.shots.length > 0 && <button type="button" className="play-glass" aria-label={`Open ${project.name}`} onClick={() => controls.current.open()} />}
          </div>
          <div className="play-strip">
            <button type="button" aria-label="Previous picture" disabled={(project?.shots.length ?? 0) < 2} onClick={() => controls.current.turn(-1)}>
              <svg viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden="true">
                <path d="M5 1h2v7h-2v-1h-1v-1h-1v-1h-1v-1h1v-1h1v-1h1z" />
              </svg>
            </button>
            <button type="button" aria-label="Next picture" disabled={(project?.shots.length ?? 0) < 2} onClick={() => controls.current.turn(1)}>
              <svg viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden="true">
                <path d="M2 1h2v1h1v1h1v1h1v1h-1v1h-1v1h-1v1h-2z" />
              </svg>
            </button>
            <p>{project ? (picture?.name ?? "Not ready yet") : "No cartridge"}</p>
            {project && project.shots.length > 1 && (
              <span aria-hidden="true">
                {project.shots.map((item, index) => (
                  <i key={item.src} data-on={index === shot} />
                ))}
              </span>
            )}
            {project && (project.shots.length ? (
              <button type="button" className="play-try" onClick={() => controls.current.open()}>
                {project.live ? "Try it" : "Open"}
              </button>
            ) : (
              <a href="#contact" className="play-try">
                Want one?
              </a>
            ))}
          </div>
        </div>
      </div>
      {showing && project && <Showcase project={project} shot={shot} from={() => sectionRef.current!.querySelector(".play-view")!.getBoundingClientRect()} onLeave={(tab) => controls.current.leave(tab)} onClosed={() => controls.current.closed()} />}
    </section>
  );
}
