"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { bot } from "@/lib/bot";

const FACE = "Anybody Variable";
const CARDS = [
  { ask: "When does it arrive?", answer: "Tuesday" },
  { ask: "Can I send it back?", answer: "Yes, free" },
  { ask: "Who do I call?", answer: "Sara, 9 to 5" },
];
const SAID = [
  { say: "“Make it pop.”", mean: "Nobody can find the button.", make: "One you can’t miss." },
  { say: "“Make the logo bigger.”", mean: "People don’t trust us yet.", make: "Answers before they ask." },
  { say: "“Like Apple, but cheaper.”", mean: "We look like everyone else.", make: "A look that’s only yours." },
];
const STEPS = ["They say", "They mean", "I build"];

const words = (text: string) =>
  text.split(" ").map((word, index) => (
    <span key={index} className="think-word">
      {word}{" "}
    </span>
  ));

const letters = (text: string) =>
  text.split("").map((letter, index) => (
    <span key={index} className="think-letter">
      {letter}
    </span>
  ));

const Flower = () => (
  <svg viewBox="-100 -100 200 200" aria-hidden="true">
    {Array.from({ length: 6 }, (_, index) => (
      <ellipse key={index} cx="0" cy="-52" rx="33" ry="47" transform={`rotate(${index * 60})`} />
    ))}
    <circle r="50" />
  </svg>
);

const icons = [
  <path key="a" d="M2 20h36v34H2zM42 30h12l8 11v13H42zM14 50a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM49 50a7 7 0 1 0 0 14 7 7 0 0 0 0-14z" />,
  <path key="b" d="M24 8 4 25l20 17V32h14a9 9 0 0 1 0 18H14v10h24a19 19 0 0 0 0-38H24z" />,
  <path key="c" d="M14 6h12l5 16-8 6c3 6 7 10 13 13l6-8 16 5v12c0 5-4 8-9 8C27 56 8 37 6 15c0-5 3-9 8-9z" />,
];

export default function Think() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
    section.dataset.live = "true";
    let context: gsap.Context | null = null;
    let disposed = false;
    let width = 0;
    let height = 0;
    let cap = 0.7;
    let nudge = 0;
    const page = document.documentElement;

    const tone = (name: string) => {
      if (name) page.dataset.tone = name;
      else delete page.dataset.tone;
    };

    const fill = (element: HTMLElement, w: number, h: number) => {
      const inner = element.firstElementChild as HTMLElement;
      Object.assign(element.style, { width: `${w}px`, height: `${h}px` });
      Object.assign(inner.style, { fontSize: `${h / cap}px`, lineHeight: `${h}px`, transform: "none", position: "relative", top: `${(h / cap) * nudge}px` });
      let low = 50;
      let high = 150;
      for (let i = 0; i < 8; i++) {
        const middle = (low + high) / 2;
        inner.style.fontVariationSettings = `"wdth" ${middle}`;
        if (inner.offsetWidth > w) high = middle;
        else low = middle;
      }
      inner.style.fontVariationSettings = `"wdth" ${low.toFixed(1)}`;
      inner.style.transform = `scaleX(${w / inner.offsetWidth})`;
    };

    const compose = () => {
      context?.revert();
      width = stage.clientWidth;
      height = stage.clientHeight;
      const W = width;
      const H = height;
      const small = W < 761 || W < H;
      const edge = small ? 20 : Math.min(72, Math.max(20, W * 0.044));

      context = gsap.context((self) => {
        const all = (query: string) => self.selector!(query) as HTMLElement[];
        const one = (query: string) => all(query)[0];
        const random = gsap.utils.random;
        const readTop = small ? 100 : 112;
        const readW = small ? W - edge * 2 : W * 0.36;
        gsap.set(".think-read", { left: edge, top: readTop, width: readW });

        const readLow = Math.max(...all(".think-read").map((element) => element.offsetTop + element.offsetHeight));
        const left = small ? edge : W * 0.42;
        const right = W - edge;
        const top = small ? readLow + 24 : 104;
        const base = small ? H - 172 : H - 184;
        const roomW = right - left;
        const roomH = base - top;
        const midX = left + roomW / 2;
        const midY = top + roomH / 2;

        const spotOf = (element: HTMLElement) => {
          const home = stage.getBoundingClientRect();
          const rect = element.getBoundingClientRect();
          return { x: rect.left - home.left, y: rect.top - home.top, size: rect.width };
        };
        const guide = small ? 14 : 18;
        const firstDot = spotOf(one(".dot-open"));
        const lastDot = spotOf(one(".dot-close"));
        const steps = [1, 2, 3].map((act) =>
          all(`.read-${act} .think-label`).map((label) => {
            const spot = spotOf(label);
            return { x: spot.x, y: spot.y + label.offsetHeight / 2 - guide / 2 };
          }),
        );
        gsap.set(".think-guide", { width: guide, height: guide, autoAlpha: 0 });
        gsap.set([".dot-open", ".dot-close"], { autoAlpha: 0 });

        const giantTop = readTop + (small ? 44 : 50);

        const popW = small ? W - edge * 2 : W - edge - Math.max(230, W * 0.15);
        const popH = (small ? H - 176 : H - 52) - giantTop;
        const popGap = small ? 12 : 18;
        const makeH = popH * (small ? 0.35 : 0.36);
        const lowH = popH - makeH - popGap;
        const lowTop = giantTop + makeH + popGap;
        const sideW = popW * 0.33;
        const holeW = popW - (sideW + popGap) * 2;
        gsap.set(".pop-make", { x: edge, y: giantTop });
        gsap.set(".pop-left", { x: edge, y: lowTop });
        gsap.set(".pop-right", { x: edge + popW - sideW, y: lowTop });
        fill(one(".fit-make"), popW, makeH);
        fill(one(".fit-left"), sideW, lowH);
        fill(one(".fit-right"), sideW, lowH);
        const home = stage.getBoundingClientRect().left;
        const makeOrigin = (-nudge * makeH) / cap;
        const makeLetters = all(".fit-make .think-letter").map((element) => {
          element.style.transform = "none";
          const rect = element.getBoundingClientRect();
          element.style.transformOrigin = `50% ${makeOrigin}px`;
          return { element, from: rect.left - home, to: rect.right - home };
        });
        const sides = [one(".fit-left"), one(".fit-right")];
        sides[0].style.transformOrigin = "0 100%";
        sides[1].style.transformOrigin = "100% 100%";
        const balloon = one(".pop-shape");
        const shine = one(".pop-shine");
        const popX = edge + popW / 2;
        const restY = lowTop + lowH / 2;
        const fullA = Math.min(popW * 0.45, small ? 999 : popH * 0.53);
        const fullB = small ? Math.min(fullA * 1.32, popH * 0.48) : popH * 0.5;
        const fullY = giantTop + popH - fullB + (small ? 0 : 12);
        const pop = { enter: 0, air: 0, hold: 1, shake: 0 };
        const clamp = gsap.utils.clamp;
        const bounce = gsap.parseEase("back.out(1.7)");
        const settle = gsap.parseEase("power3.out");
        const most = 1 + (popGap * 0.7) / makeH;
        const ring = (x: number, y: number, a: number, b: number, power: number) => {
          let path = "";
          for (let i = 0; i < 96; i++) {
            const turn = (i / 96) * Math.PI * 2;
            const c = Math.cos(turn);
            const d = Math.sin(turn);
            const px = x + Math.sign(c) * Math.abs(c) ** (2 / power) * a;
            const py = y + Math.sign(d) * Math.abs(d) ** (2 / power) * b;
            path += `${i ? "L" : "M"}${px.toFixed(1)} ${py.toFixed(1)}`;
          }
          return `${path}Z`;
        };
        const drawPop = () => {
          const { air, hold } = pop;
          const enter = (index: number) => bounce(clamp(0, 1, pop.enter * 2.2 - index * 0.15));
          const arrive = Math.max(0, enter(6));
          const power = 4.2 - Math.min(1, air * 1.8) * 2.2;
          const jitter = Math.sin(pop.shake * 40) * pop.shake * (small ? 3 : 6);
          const a = (holeW / 2 + (fullA - holeW / 2) * air + jitter) * arrive;
          const b = (lowH / 2 + (fullB - lowH / 2) * air - jitter) * arrive;
          const y = restY + (fullY - restY) * air;
          const hole = Math.max(0, 1 - air * 2.6);
          const inside = hole > 0 ? ring(popX, y, a * 0.3 * hole, b * 0.52 * hole, 3.4) : "";
          balloon.setAttribute("d", ring(popX, y, a, b, power) + inside);
          const glow = clamp(0, 1, air * 2 - 0.7);
          shine.setAttribute("d", `M${popX - a * 0.72} ${y - b * 0.12}Q${popX - a * 0.66} ${y - b * 0.56} ${popX - a * 0.26} ${y - b * 0.72}`);
          shine.setAttribute("stroke-width", `${Math.max(0, fullB * 0.075 * glow)}`);
          makeLetters.forEach((letter, index) => {
            const near = clamp(letter.from, letter.to, popX);
            const across = Math.abs(near - popX) / Math.max(1, a);
            const roof = across < 1 ? y - b * (1 - across ** power) ** (1 / power) : H;
            const squash = clamp(0.1, 1, (roof - popGap - giantTop) / makeH);
            letter.element.style.transform = `scaleY(${clamp(0, most, (1 + (squash - 1) * hold) * enter(index)).toFixed(4)})`;
          });
          const squeeze = clamp(0.1, 1, (popX - a - popGap - edge) / sideW);
          sides.forEach((side, index) => {
            const stretch = 1 + (squeeze - 1) * (arrive > 0.9 ? hold : 0);
            side.style.transform = `scale(${stretch.toFixed(4)}, ${settle(clamp(0, 1, pop.enter * 2.2 - (4 + index * 2) * 0.15)).toFixed(4)})`;
          });
        };
        drawPop();

        const cols = small ? 3 : 4;
        const rowsOf = small ? 6 : 7;
        const grid = all(".think-button").map((element, index) => {
          const shown = index < cols * rowsOf;
          element.style.display = shown ? "" : "none";
          return { element, shown, x: left + (roomW / cols) * ((index % cols) + 0.5), y: top + (roomH / rowsOf) * (Math.floor(index / cols) + 0.5) };
        });
        const pillW = Math.min(176, (roomW / cols) * 0.86);
        const pillH = Math.min(54, (roomH / rowsOf) * 0.74);
        gsap.set(".think-button", { width: pillW, height: pillH, xPercent: -50, yPercent: -50 });
        const star = grid[small ? 7 : 13];
        const heroW = small ? roomW : Math.min(roomW * 0.96, 1000);
        const heroH = heroW * (small ? 0.42 : 0.36);
        gsap.set(".think-big", { width: heroW, height: heroH, xPercent: -50, yPercent: -50, x: midX, y: midY, scale: 0 });
        fill(one(".fit-press"), heroW * 0.66, heroH * 0.44);

        const wordsW = small ? W - edge * 2 : W * 0.55;
        const wordsH = (small ? H * 0.36 : H - giantTop - 52) / 3;
        const wordsTop = small ? H * 0.41 : giantTop;
        gsap.set(".think-words", { left: edge, top: wordsTop, rowGap: `${wordsH * 0.1}px` });
        [".fit-w1", ".fit-w2", ".fit-w3"].forEach((query) => fill(one(query), wordsW, wordsH * 0.9));
        const logoSize = Math.max(W, H) * 0.62;
        const cover = (Math.hypot(W, H) * 1.02) / (logoSize * 0.25);

        const gapX = small ? 10 : 16;
        const cardW = small ? roomW : (roomW - gapX * 2) / 3;
        const cardH = small ? (roomH - gapX * 2) / 3 : Math.min(roomH, cardW * 1.75);
        const cards = all(".think-card").map((element, index) => ({
          element,
          x: small ? midX : midX + (index - 1) * (cardW + gapX),
          y: small ? top + cardH / 2 + index * (cardH + gapX) : midY,
        }));
        gsap.set(".think-card", { width: cardW, height: cardH, xPercent: -50, yPercent: -50 });

        gsap.set(".think-lines", { left: edge, top: small ? H * 0.24 : giantTop, rowGap: `${H * 0.045}px` });
        fill(one(".fit-apple"), W - edge * 2, small ? H * 0.17 : H * 0.28);
        fill(one(".fit-cheap"), W - edge * 2, small ? H * 0.23 : H * 0.33);

        const tileGap = small ? 10 : 16;
        const tileW = (roomW - tileGap * 2) / 3;
        const tileH = Math.min((roomH - tileGap * 2) / 3, tileW * 0.72);
        const tiles = all(".think-tile").map((element, index) => ({
          element,
          x: midX + ((index % 3) - 1) * (tileW + tileGap),
          y: midY + (Math.floor(index / 3) - 1) * (tileH + tileGap),
        }));
        const centre = tiles[4];
        const siteW = small ? roomW : Math.min(roomW, 1120);
        const siteH = Math.min(roomH, siteW * (small ? 1 : 0.68));
        gsap.set(".think-tile", { width: tileW, height: tileH, xPercent: -50, yPercent: -50 });
        gsap.set(".think-site", { width: siteW, height: siteH, xPercent: -50, yPercent: -50 });
        fill(one(".fit-you"), siteW * 0.9, siteH * (small ? 0.5 : 0.56));

        gsap.set(".think-line > span", { yPercent: 125 });
        gsap.set([".think-wash", ".think-night", ".think-dawn", ".think-act2", ".think-cards", ".think-act3", ".think-tiles", ".think-site", ".think-close"], { autoAlpha: 0 });

        const film = gsap.timeline({ defaults: { ease: "power2.inOut" }, paused: true });
        const point = (to: { x: number; y: number }, at: number) => {
          film.to(".think-guide", { x: to.x, duration: 0.42, ease: "power2.inOut" }, at);
          film.to(".think-guide", { y: to.y, duration: 0.42, ease: "back.inOut(2.2)" }, at);
          film.to(".think-guide", { rotation: "+=180", duration: 0.42, ease: "power2.inOut" }, at);
          film.to(".think-guide", { keyframes: { scaleY: [1, 0.6, 1.12, 1], scaleX: [1, 1.35, 0.92, 1] }, duration: 0.35, ease: "none" }, at + 0.4);
        };
        const read = (act: number, step: number, at: number) => {
          const row = `.read-${act} .row-${step}`;
          film.to(`${row} .think-line > span`, { yPercent: 0, duration: 0.5, ease: "power3.out" }, at);
          if (step > 1) film.to(`.read-${act} .row-${step - 1}`, { opacity: 0.36, duration: 0.35, ease: "none" }, at);
        };
        const clear = (act: number, at: number) => {
          film.to(`.read-${act} .think-line > span`, { yPercent: -125, duration: 0.4, stagger: 0.03, ease: "power3.in" }, at);
        };
        const label = (act: number, at: number) => film.to(`.read-${act} .row-1 .think-label > span`, { yPercent: 0, duration: 0.45, ease: "power3.out" }, at);

        film
          .fromTo(".open-1 .think-word", { opacity: 0.13 }, { opacity: 1, duration: 0.25, stagger: 0.14, ease: "none" }, 0.05)
          .fromTo(".open-2 .think-word", { opacity: 0.13 }, { opacity: 1, duration: 0.25, stagger: 0.16, ease: "none" }, 0.95)
          .set(".think-guide", { x: firstDot.x, y: firstDot.y, scale: firstDot.size / guide, transformOrigin: "0 0" }, 0)
          .fromTo(".think-guide", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.12, ease: "none" }, 1.45)
          .set(".think-guide", { transformOrigin: "50% 50%" }, 2.3)
          .to(".think-open", { y: -H * 0.35, opacity: 0, duration: 0.6, ease: "power2.in" }, 2.25)
          .to(".think-guide", { scale: 1, x: steps[0][0].x, y: steps[0][0].y, rotation: 180, duration: 0.6, ease: "power2.inOut" }, 2.3);

        label(1, 2.75);
        film
          .to(pop, { enter: 1, duration: 0.95, ease: "none" }, 2.7)
          .to(pop, { keyframes: { air: [0, 0.2, 0.15, 0.46, 0.4, 0.76, 0.7, 1] }, duration: 1.45, ease: "none" }, 3.7)
          .to(pop, { shake: 1, duration: 0.55, ease: "power1.in" }, 4.55)
          .set([".pop-shape", ".pop-shine"], { autoAlpha: 0 }, 5.15)
          .to(pop, { hold: 0, duration: 0.6, ease: "elastic.out(1.1, 0.35)" }, 5.15)
          .to(".pop-make", { y: -makeH * 1.6, rotation: -4, duration: 0.45, ease: "power3.in" }, 5.62)
          .to(".pop-left", { x: -sideW - lowH * 0.6, rotation: -24, duration: 0.45, ease: "power3.in" }, 5.62)
          .to(".pop-right", { x: W + lowH * 0.6, rotation: 24, duration: 0.45, ease: "power3.in" }, 5.62);
        all(".think-shard").forEach((shard, index, list) => {
          const angle = (index / list.length) * Math.PI * 2 + random(-0.12, 0.12);
          const far = random(0.55, 1.05);
          const x = popX + Math.cos(angle) * fullA * 0.8;
          const y = fullY + Math.sin(angle) * fullB * 0.8;
          film
            .fromTo(shard, { x, y, scale: 0, rotation: (angle * 180) / Math.PI }, { x: popX + Math.cos(angle) * W * far, y: fullY + Math.sin(angle) * H * far, rotation: `+=${random(-260, 260)}`, duration: 0.7, ease: "power2.out" }, 5.15)
            .to(shard, { scale: random(0.7, small ? 1.6 : 2.6), duration: 0.04, ease: "none" }, 5.15)
            .to(shard, { scale: 0, duration: 0.35, ease: "power1.in" }, 5.5);
        });
        read(1, 1, 5.95);
        point(steps[0][1], 6.6);
        read(1, 2, 6.85);
        grid.forEach((item, index) => {
          if (!item.shown) return;
          film.fromTo(item.element, { x: popX, y: fullY, scale: 0, rotation: random(-120, 120) }, { x: item.x, y: item.y, scale: 1, rotation: 0, duration: 0.85, ease: "expo.out" }, 6.6 + (index % 7) * 0.03);
          if (item === star) return;
          const gone = Math.hypot((item.x - star.x) / roomW, (item.y - star.y) / roomH);
          film.to(item.element, { scale: 0, duration: 0.45, ease: "back.in(1.6)" }, 8.75 + (1 - Math.min(1, gone)) * 0.3);
        });
        point(steps[0][2], 8.3);
        read(1, 3, 8.55);
        film
          .set(star.element, { autoAlpha: 0 }, 8.92)
          .set(".think-big", { x: star.x, y: star.y, scale: pillW / heroW }, 8.92)
          .to(".think-big", { x: midX, y: midY, duration: 0.95, ease: "power3.inOut" }, 8.94)
          .to(".think-big", { scale: 1, duration: 0.95, ease: "back.out(1.5)" }, 9.05)
          .to(".think-big-plain", { opacity: 0, duration: 0.3 }, 9.1)
          .fromTo(".think-big-face", { opacity: 0 }, { opacity: 1, duration: 0.3 }, 9.1);

        clear(1, 11.1);
        const hx = midX - heroW / 2;
        const hy = midY - heroH / 2;
        film
          .to(".fit-press", { scale: 0.6, opacity: 0, duration: 0.35 }, 11.1)
          .set(".think-wash", { autoAlpha: 1 }, 11.3)
          .fromTo(".think-wash", { clipPath: `inset(${hy}px ${W - hx - heroW}px ${H - hy - heroH}px ${hx}px round ${heroH / 2}px)` }, { clipPath: "inset(0px 0px 0px 0px round 0px)", duration: 0.85, ease: "power3.inOut" }, 11.3)
          .to(".think-guide", { backgroundColor: "#0c0b0a", duration: 0.2, ease: "none" }, 11.6)
          .set(".think-act2", { autoAlpha: 1 }, 11.8);
        point(steps[1][0], 11.75);
        label(2, 11.95);
        all(".think-words .think-fit").forEach((word, index) => {
          film.fromTo(word.firstElementChild!, { yPercent: 122 }, { yPercent: 0, duration: 0.65, ease: "power3.out" }, 11.95 + index * 0.1);
        });
        film
          .set(".think-logo", { width: logoSize, height: logoSize, xPercent: -50, yPercent: -50, x: small ? W * 0.5 : W * 0.79, y: small ? H * 0.3 : H * 0.36 }, 0)
          .fromTo(".think-logo", { scale: 0, rotation: -90 }, { scale: 0.13, rotation: 0, duration: 0.6, ease: "back.out(1.8)", force3D: false }, 12.25)
          .to(".think-logo", { scale: small ? 0.48 : 0.62, rotation: 80, duration: 1, ease: "power1.inOut", force3D: false }, 13.2)
          .to(".think-logo", { x: W / 2, y: H / 2, scale: cover, rotation: 190, duration: 1.15, ease: "power3.in", force3D: false }, 14.3);
        all(".think-words .think-fit").forEach((word, index) => {
          film.to(word, small ? { y: H * 0.018 * (index + 1), scaleY: 0.8, duration: 1, ease: "power1.inOut" } : { scaleX: [0.72, 0.6, 0.76][index], duration: 1, ease: "power1.inOut" }, 13.2);
        });
        film
          .to(".think-words", { x: 0, y: readTop + 34 - wordsTop, scale: small ? 0.24 : 0.15, transformOrigin: "0 0", duration: 0.95, ease: "power3.inOut" }, 14.35)
          .set(".think-night", { autoAlpha: 1 }, 15.42)
          .set([".think-act2", ".think-act1"], { autoAlpha: 0 }, 15.43)
          .set(".read-2", { color: "#f4f4f2" }, 15.36)
          .to(".think-guide", { backgroundColor: "#feaf3a", duration: 0.1, ease: "none" }, 15.36)
          .set(".think-cards", { autoAlpha: 1 }, 15.44);

        read(2, 1, 15.35);
        point(steps[1][1], 15.95);
        read(2, 2, 16.2);
        cards.forEach((card, index) => {
          const lean = [-9, 6, -5][index];
          film
            .fromTo(card.element, { x: card.x + random(-40, 40), y: -cardH, rotation: lean * 5 }, { x: card.x + (small ? [-10, 12, -6][index] : [4, 0, -4][index]), y: card.y + (small ? 0 : [16, -18, 22][index]), rotation: small ? lean * 0.4 : lean * 0.8, duration: 0.9, ease: "back.out(1.25)" }, 16.4 + index * 0.13)
            .to(card.element, { x: card.x, y: card.y, rotation: 0, duration: 0.7, ease: "power3.inOut" }, 18.3 + index * 0.13)
            .fromTo(card.element.firstElementChild!, { rotationY: 0 }, { rotationY: 180, duration: 0.85, ease: "power2.inOut" }, 18.3 + index * 0.13)
            .to(card.element, { y: -cardH, rotation: -lean * 2, duration: 0.6, ease: "power3.in" }, 20.6 + index * 0.08);
        });
        film.fromTo(".think-icon", { scale: 0.4, rotation: -25 }, { scale: 1, rotation: 0, duration: 0.6, stagger: 0.13, ease: "back.out(2.2)" }, 18.75);
        point(steps[1][2], 17.9);
        read(2, 3, 18.15);
        clear(2, 20.55);

        film.set(".think-act3", { autoAlpha: 1 }, 21);
        point(steps[2][0], 20.95);
        label(3, 21.15);
        film.fromTo(".fit-apple .think-letter", { yPercent: 122 }, { yPercent: 0, duration: 0.75, stagger: 0.035, ease: "power3.out" }, 21.15);
        film.fromTo(".fit-cheap .think-letter", { yPercent: 122 }, { yPercent: 0, duration: 0.6, stagger: 0.03, ease: "power3.out" }, 21.4);
        const cheap = all(".fit-cheap .think-letter");
        cheap.forEach((letter, index) => {
          const lean = [9, -6, 12, 0, -11, 17, -8, 7, -14, 10, -6][index % 11];
          film.to(letter, { rotation: lean, yPercent: Math.abs(lean) * 0.7, transformOrigin: index % 2 ? "10% 10%" : "90% 10%", duration: 0.45, ease: "back.out(3)" }, 22.55 + ((index * 5) % cheap.length) * 0.05);
          film.to(letter, { y: H * 1.1, rotation: lean * 5, duration: 0.8, ease: "power2.in" }, 23.35 + ((index * 7) % cheap.length) * 0.04);
        });
        film.to(".fit-apple .think-letter", { yPercent: -122, duration: 0.55, stagger: 0.02, ease: "power3.in" }, 23.6);
        read(3, 1, 24.2);
        point(steps[2][1], 24.8);
        read(3, 2, 25.05);

        film.set(".think-tiles", { autoAlpha: 1 }, 24.9);
        tiles.forEach((tile, index) => {
          film.fromTo(tile.element, { x: tile.x, y: tile.y + H, scale: 1 }, { y: tile.y, duration: 0.95, ease: "power3.out" }, 25.2 + (index % 3) * 0.08 + Math.floor(index / 3) * 0.05);
          if (index === 4) return;
          film.to(tile.element, { x: tile.x + (tile.x - centre.x) * 0.8, y: tile.y + (tile.y - centre.y) * 0.9, scale: 0.4, opacity: 0, duration: 0.8, ease: "power2.inOut" }, 27.2);
        });
        point(steps[2][2], 26.75);
        read(3, 3, 27);
        film
          .set(".think-site", { autoAlpha: 1, x: centre.x, y: centre.y, scaleX: tileW / siteW, scaleY: tileH / siteH }, 27.15)
          .set(centre.element, { autoAlpha: 0 }, 27.17)
          .to(".think-site", { x: midX, y: midY, scaleX: 1, scaleY: 1, duration: 1, ease: "power3.inOut" }, 27.2)
          .to(".think-site .think-wire", { opacity: 0, duration: 0.35 }, 27.6)
          .fromTo(".fit-you .think-letter", { yPercent: 125 }, { yPercent: 0, duration: 0.65, stagger: 0.06, ease: "back.out(1.4)" }, 27.8)
          .fromTo(".think-site .think-spin", { scale: 0, rotation: -160 }, { scale: 1, rotation: 0, duration: 0.8, ease: "back.out(1.6)" }, 27.85)
          .to(".think-site .think-spin", { rotation: 160, duration: 1.6, ease: "none" }, 28.65)
          .to(".think-site", { y: H * 1.6, rotation: 8, duration: 0.7, ease: "power3.in" }, 30.05);
        clear(3, 30);

        film
          .to(".think-guide", { autoAlpha: 0, scale: 0, duration: 0.3 }, 30.3)
          .set(".think-close", { autoAlpha: 1 }, 30.5)
          .fromTo(".think-me", { yPercent: 104 }, { yPercent: 0, duration: 1.1, ease: "power3.out" }, 30.55)
          .fromTo(".close-1 .think-word", { opacity: 0 }, { opacity: 1, duration: 0.25, stagger: 0.12, ease: "none" }, 30.9)
          .to(".close-1", { opacity: 0.36, duration: 0.3, ease: "none" }, 32.05)
          .fromTo(".close-2 .think-word", { opacity: 0 }, { opacity: 1, duration: 0.25, stagger: 0.15, ease: "none" }, 32.05)
          .set(".think-guide", { x: lastDot.x + lastDot.size / 2 - guide / 2, y: lastDot.y + lastDot.size / 2 - guide / 2, rotation: 0 }, 32.7)
          .set(".think-guide", { autoAlpha: 1 }, 32.86)
          .to(".think-guide", { scale: lastDot.size / guide, duration: 0.45, ease: "back.out(3)" }, 32.87)
          .set(".think-dawn", { autoAlpha: 1 }, 34.4)
          .fromTo(".think-dawn", { clipPath: `inset(${lastDot.y}px ${W - lastDot.x - lastDot.size}px ${H - lastDot.y - lastDot.size}px ${lastDot.x}px)` }, { clipPath: "inset(0px 0px 0px 0px)", duration: 1, ease: "power3.inOut" }, 34.4)
          .to({}, { duration: 0.1 });

        const cheers = [9.4, 18.9, 28, 33];
        let mood = "";
        let drawn = false;
        let cheered = 0;
        film.eventCallback("onUpdate", () => {
          const now = film.time();
          bot.think = now;
          if (now > 2.5 && now < 6.4) drawPop();
          else if (now <= 2.5 && pop.enter === 0 && drawn) drawPop();
          drawn = now > 2.5 && now < 6.4;
          const next = now > 11.75 && now < 15 ? "amber" : now >= 15 && now < 35.12 ? "dark" : now >= 35.12 ? "amber" : "";
          if (next !== mood) {
            mood = next;
            tone(next);
          }
          const passed = cheers.filter((beat) => now > beat).length;
          if (passed > cheered) window.dispatchEvent(new Event("bot:cheer"));
          cheered = passed;
        });
        ScrollTrigger.create({
          animation: film,
          trigger: section,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.55,
          onLeave: () => window.setTimeout(() => !disposed && window.scrollY > section.offsetTop + section.offsetHeight - height && tone(""), 700),
          onLeaveBack: () => window.setTimeout(() => !disposed && window.scrollY < section.offsetTop && tone(""), 700),
          onEnterBack: () => tone(mood),
        });
      }, stage);
    };

    let timer = 0;
    const onResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (stage.clientWidth === width && Math.abs(stage.clientHeight - height) < 120) return;
        compose();
        ScrollTrigger.refresh();
      }, 180);
    };

    Promise.all([document.fonts.load(`900 100px "${FACE}"`, "ABC"), document.fonts.load(`300 100px "${FACE}"`, "ABC")])
      .catch(() => undefined)
      .then(() => {
        if (disposed) return;
        const pen = document.createElement("canvas").getContext("2d");
        if (pen) {
          pen.font = `900 200px "${FACE}"`;
          const size = pen.measureText("H");
          cap = size.actualBoundingBoxAscent / 200 || 0.7;
          nudge = cap / 2 - (size.fontBoundingBoxAscent - size.fontBoundingBoxDescent) / 400;
        }
        compose();
        window.addEventListener("resize", onResize);
      });

    return () => {
      disposed = true;
      window.clearTimeout(timer);
      window.removeEventListener("resize", onResize);
      context?.revert();
      tone("");
      delete section.dataset.live;
    };
  }, []);

  const press = (event: React.MouseEvent<HTMLButtonElement>) => {
    const button = event.currentTarget;
    gsap
      .timeline()
      .to(button, { scaleX: 1.05, scaleY: 0.82, duration: 0.08, ease: "power2.out" })
      .to(button, { scaleX: 1, scaleY: 1, duration: 0.8, ease: "elastic.out(1.1, 0.35)" });
    const bits = button.parentElement!.querySelectorAll(".think-bit");
    bits.forEach((bit) => {
      const angle = Math.random() * Math.PI * 2;
      gsap.fromTo(bit, { x: 0, y: 0, scale: 1, rotation: 0, autoAlpha: 1 }, { x: Math.cos(angle) * button.offsetWidth * 0.75, y: Math.sin(angle) * button.offsetHeight * 1.25, scale: 0, rotation: Math.random() * 500, duration: 0.9 + Math.random() * 0.4, ease: "expo.out", overwrite: true });
    });
    window.dispatchEvent(new Event("bot:cheer"));
  };

  const wire = (
    <span className="think-wire">
      <i />
      <i />
      <i />
      <i />
      <i />
      <i />
    </span>
  );

  return (
    <section ref={sectionRef} id="process" className="think">
      <div className="think-plain">
        <h2>How I think</h2>
        <p>Clients say one thing. They mean another. I don’t build what you say, I build what you mean.</p>
        <ol>
          {SAID.map((item) => (
            <li key={item.say}>
              <strong>{item.say}</strong>
              <span>They mean: {item.mean}</span>
              <span>I build: {item.make}</span>
            </li>
          ))}
        </ol>
      </div>

      <div ref={stageRef} className="think-stage" aria-hidden="true">
        <div className="think-act1">
          <div className="think-open">
            <p className="think-title">How I think</p>
            <p className="think-big-line open-1">{words("Clients say one thing.")}</p>
            <p className="think-big-line open-2">
              {words("They mean")}
              <span className="think-word think-last">
                another
                <i className="dot-open" />
              </span>
            </p>
          </div>
          <div className="pop-make">
            <div className="think-fit fit-make">
              <span>{letters("MAKE IT")}</span>
            </div>
          </div>
          <div className="pop-left">
            <div className="think-fit fit-left">
              <span>P</span>
            </div>
          </div>
          <div className="pop-right">
            <div className="think-fit fit-right">
              <span>P</span>
            </div>
          </div>
          <svg className="pop-air">
            <path className="pop-shape" fillRule="evenodd" />
            <path className="pop-shine" />
          </svg>
          {Array.from({ length: 22 }, (_, index) => (
            <i key={index} className="think-shard" />
          ))}
          {Array.from({ length: 28 }, (_, index) => (
            <span key={index} className="think-button">
              Button
            </span>
          ))}
          <div className="think-big">
            {Array.from({ length: 26 }, (_, index) => (
              <i key={index} className="think-bit" />
            ))}
            <button type="button" tabIndex={-1} onClick={press}>
              <span className="think-big-plain" />
              <span className="think-big-face">
                <span className="think-fit fit-press">
                  <span>PRESS ME</span>
                </span>
              </span>
            </button>
          </div>
        </div>

        <div className="think-wash" />
        <div className="think-act2">
          <div className="think-words">
            {["MAKE THE", "LOGO", "BIGGER"].map((word, index) => (
              <div key={word} className={`think-fit think-mask fit-w${index + 1}`}>
                <span>{word}</span>
              </div>
            ))}
          </div>
          <div className="think-logo">
            <Flower />
          </div>
        </div>

        <div className="think-night" />
        <div className="think-cards">
          {CARDS.map((card, index) => (
            <div key={card.ask} className="think-card">
              <div>
                <p className="think-front">
                  <b>?</b>
                  {card.ask}
                </p>
                <p className="think-back">
                  <svg viewBox="0 0 66 66" className="think-icon">
                    {icons[index]}
                  </svg>
                  {card.answer}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="think-act3">
          <div className="think-lines">
            <div className="think-fit think-mask fit-apple">
              <span>{letters("LIKE APPLE,")}</span>
            </div>
            <div className="think-fit fit-cheap">
              <span>{letters("BUT CHEAPER")}</span>
            </div>
          </div>
          <div className="think-tiles">
            {Array.from({ length: 9 }, (_, index) => (
              <div key={index} className="think-tile">
                {wire}
              </div>
            ))}
          </div>
          <div className="think-site">
            <div className="think-spin">
              <Flower />
            </div>
            <div className="think-fit think-mask fit-you">
              <span>{letters("YOURS")}</span>
            </div>
            {wire}
          </div>
        </div>
        {SAID.map((item, act) => (
          <div key={item.say} className={`think-read read-${act + 1}`}>
            {[item.say, item.mean, item.make].map((text, step) => (
              <div key={text} className={`think-row row-${step + 1}`}>
                <p className="think-label think-line">
                  <span>{STEPS[step]}</span>
                </p>
                <p className="think-text think-line">
                  <span>{text}</span>
                </p>
              </div>
            ))}
          </div>
        ))}

        <div className="think-close">
          <div className="think-close-text">
            <p className="think-big-line close-1">{words("I don’t build what you say.")}</p>
            <p className="think-big-line close-2">
              {words("I build what you")}
              <span className="think-word think-last">
                mean
                <i className="dot-close" />
              </span>
            </p>
          </div>
          <img className="think-me" src="/portrait-hoodie.webp" width={1086} height={1296} alt="" draggable={false} />
        </div>
        <i className="think-guide" />
        <div className="think-dawn" />
      </div>
    </section>
  );
}
