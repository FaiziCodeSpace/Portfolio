"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { act, bot } from "@/lib/bot";

const HELLO = ["Hi, I’m Faizi’s bot.", "He turns messy ideas into things that work.", "Scroll down. I’ll come with you."];
const THINK: [number, number, string][] = [
  [0.5, 2.3, "Watch. This happens every time."],
  [3.9, 5, "Uh oh…"],
  [5.3, 6.5, "Every. Single. Time."],
  [7.1, 8.5, "Which one do I press?"],
  [9.5, 11, "Ah. That one."],
  [12.8, 14.2, "Bigger? Again?"],
  [16.6, 18.1, "Good questions, actually."],
  [19, 20.6, "And now nobody has to ask."],
  [22.7, 23.7, "There it goes…"],
  [25.7, 27, "Spot the difference. I can’t."],
  [28.2, 30, "Now that’s you."],
  [31.2, 34.2, "That’s my boss."],
];
const SKILLS: [number, number, string][] = [
  [0.2, 1.7, "This is my favourite part."],
  [2.1, 3.9, "I can do all of these. Watch."],
  [5.3, 7.2, "Hey, that tickles!"],
  [7.6, 8.7, "Much better. Now you try."],
  [9.8, 10.5, "I’m hungry."],
  [11.7, 13, "One more? Please?"],
  [14.1, 14.7, "I’ll just close my eyes…"],
  [18.9, 21.6, "Look, I’m a cartoon!"],
  [23.4, 23.9, "Wait. Am I flat?!"],
  [25, 26.4, "I have a back now!"],
  [26.5, 28.1, "Spin me. Gently."],
];
const AFTER: Record<string, string[]> = {
  "Clients send Faizi this. Every time.": ["Look at it. My eyes hurt.", "Press “Clean it up”. Please."],
  "He sends back this. Now press the arrow.": ["Same numbers. Way less crying."],
  "Every tower is one hour. Drag to spin it.": ["The tallest one needs more staff."],
  "Pick a month. The report writes itself.": ["You can even download it."],
  "Ask it something. It knows the numbers.": ["Faster than me. I’m not jealous."],
};
const REPLIES: Record<string, string[]> = {
  twang: ["Boing!", "Not the antenna!", "I get radio on that, you know."],
  pet: ["Mmm. That’s nice.", "Yes. Right there.", "I like you.", "Head pats! Finally."],
  love: ["Don’t stop. Ever.", "Okay, you’re my favourite.", "If I could purr, I would."],
  forgive: ["Fine. I forgive you.", "Okay… we’re friends again."],
  slap: ["Ow!", "Hey! What was that for?", "My good cheek!", "Rude."],
  boop: ["Boop!", "Hey, my nose. Wait, I don’t have one."],
  betrayed: ["But we were having a moment!"],
  angry: ["That’s it. I’m not talking to you."],
  grump: ["Hmph.", "Still angry.", "Pat my head and say sorry."],
  giggle: ["Hehe!", "That tickles!", "Stop it. Okay, one more."],
  ears: ["I can hear you.", "Testing. One, two.", "What? Louder!"],
  swap: ["New suit. Nice.", "Ooh, fancy.", "Can’t decide? Me neither."],
  dizzy: ["Everything is spinning…", "I need to sit down."],
  wake: ["I wasn’t sleeping.", "Just resting my eyes.", "Huh? I’m here!"],
  back: ["You’re back!", "I missed you.", "Where did you go?"],
  munch: ["Yum.", "More, please.", "Crunchy!", "I regret nothing."],
  paid: ["Best meal ever.", "Thank you! *burp*"],
  stretch: ["This is my new look.", "Do I look taller?", "Ooh, roomy in here."],
  face: ["I can see you better now.", "New eyes!", "How do I look?"],
};
const HEART = [".##.##.", "#oo#oo#", "#ooooo#", "#ooooo#", ".#ooo#.", "..#o#..", "...#..."];
const POW = ["#...#...#", ".#.....#.", ".........", "#.......#", ".........", ".#.....#.", "#...#...#"];
const onStage = () => ["stage", "talk", "play"].includes(bot.place);
const TITLES = ["Hey, come back!", "The bot misses you"];

export default function BotVoice({ active }: { active: boolean }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const saidRef = useRef<HTMLSpanElement>(null);
  const restRef = useRef<HTMLSpanElement>(null);
  const liveRef = useRef<HTMLParagraphElement>(null);
  const heartsRef = useRef<HTMLDivElement>(null);
  const powRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    const said = saidRef.current;
    const rest = restRef.current;
    if (!active || !box || !said || !rest) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const narrow = window.matchMedia("(max-width: 960px), (max-aspect-ratio: 1/1)");

    let audio: AudioContext | null = null;
    let master: GainNode | null = null;
    let muted = false;
    try {
      muted = window.localStorage.getItem("bot-mute") === "yes";
    } catch {}

    const unlock = () => {
      if (muted) return;
      if (!audio) {
        try {
          audio = new AudioContext();
        } catch {
          return;
        }
        const soft = audio.createBiquadFilter();
        soft.type = "lowpass";
        soft.frequency.value = 3400;
        master = audio.createGain();
        master.gain.value = 0.2;
        master.connect(soft).connect(audio.destination);
      }
      if (audio.state === "suspended") void audio.resume();
    };

    const note = (from: number, to: number, length: number, at = 0, volume = 0.5, type: OscillatorType = "triangle") => {
      if (muted || !audio || !master || audio.state !== "running" || document.hidden) return;
      const start = audio.currentTime + at;
      const tone = audio.createOscillator();
      const gain = audio.createGain();
      tone.type = type;
      tone.frequency.setValueAtTime(from, start);
      tone.frequency.exponentialRampToValueAtTime(Math.max(30, to), start + length);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + Math.min(0.012, length * 0.3));
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
      tone.connect(gain).connect(master);
      tone.start(start);
      tone.stop(start + length + 0.02);
    };

    const sounds: Record<string, () => void> = {
      pet: () => [0, 1, 2].forEach((step) => note(420 + step * 60, 470 + step * 60, 0.11, step * 0.1, 0.32, "sine")),
      purr: () => [0, 1, 2, 3, 4].forEach((step) => note(118, 96, 0.05, step * 0.062, 0.5)),
      love: () => [660, 830, 990, 1320].forEach((tone, step) => note(tone, tone * 1.03, 0.1, step * 0.085, 0.36, "sine")),
      forgive: () => [420, 560, 740].forEach((tone, step) => note(tone, tone * 1.08, 0.1, step * 0.1, 0.38)),
      slap: () => (note(1500, 140, 0.045, 0, 0.75, "square"), note(260, 70, 0.08, 0.01, 0.8), note(860, 460, 0.17, 0.1, 0.42)),
      boop: () => note(720, 1080, 0.08, 0, 0.42, "sine"),
      angry: () => [0, 1, 2].forEach((step) => note(230 - step * 24, 170 - step * 20, 0.13, step * 0.15, 0.55, "square")),
      grump: () => note(260, 130, 0.2, 0, 0.5, "square"),
      twang: () => [0, 1, 2, 3, 4].forEach((step) => note(step % 2 ? 390 : 620, step % 2 ? 560 : 330, 0.09, step * 0.075, 0.5 - step * 0.08)),
      giggle: () => [880, 1040, 930, 1110, 1000].forEach((tone, step) => note(tone * 0.86, tone * 1.08, 0.065, step * 0.085, 0.4)),
      ears: () => [0, 0.13].forEach((at) => note(1250, 1250, 0.07, at, 0.3, "sine")),
      swap: () => (note(520, 540, 0.08, 0, 0.45), note(780, 800, 0.12, 0.09, 0.45)),
      dizzy: () => [0, 1, 2, 3, 4, 5].forEach((step) => note(700 - step * 75, 560 - step * 70, 0.15, step * 0.14, 0.38)),
      sleep: () => note(420, 190, 0.5, 0, 0.28, "sine"),
      wake: () => (note(330, 720, 0.13, 0, 0.45), note(720, 940, 0.09, 0.15, 0.4)),
      back: () => [620, 780, 1040].forEach((tone, step) => note(tone, tone * 1.04, 0.09, step * 0.08, 0.42)),
      munch: () => [0, 1, 2, 3].forEach((step) => note(step % 2 ? 190 : 240, 110, 0.055, 0.5 + step * 0.13, 0.55, "square")),
      paid: () => [660, 880, 1320].forEach((tone, step) => note(tone, tone, 0.12, step * 0.09, 0.42)),
      stretch: () => note(300, 760, 0.2, 0, 0.42),
      face: () => (note(900, 1200, 0.06, 0, 0.4), note(1200, 1000, 0.08, 0.08, 0.35)),
      jump: () => note(300, 820, 0.22, 0.1, 0.42),
      land: () => note(150, 60, 0.12, 0, 0.7, "sine"),
      open: () => [0, 1, 2].forEach((step) => note(320 + step * 150, 380 + step * 160, 0.07, step * 0.06, 0.34)),
      tick: () => note(980, 1240, 0.05, 0, 0.36),
      stamp: () => (note(170, 52, 0.12, 0, 0.9, "square"), note(1200, 300, 0.03, 0, 0.5, "square")),
      plug: () => (note(190, 70, 0.09, 0, 0.8, "square"), note(1100, 500, 0.03, 0.01, 0.4, "square"), [523, 784, 1047].forEach((tone, step) => note(tone, tone * 1.01, 0.09, 0.2 + step * 0.08, 0.36))),
      eject: () => note(240, 620, 0.12, 0, 0.45),
      lift: () => note(520, 760, 0.06, 0, 0.32),
      sent: () => [523, 659, 784, 1047].forEach((tone, step) => note(tone, tone * 1.01, 0.13, step * 0.1, 0.4)),
      cheer: () => (note(740, 900, 0.07, 0, 0.34), note(990, 1180, 0.09, 0.08, 0.34)),
      depth: () => [0, 1, 2, 3, 4, 5, 6].forEach((step) => note(260 + step * 95, 300 + step * 110, 0.09, step * 0.07, 0.32)),
    };

    let words = "";
    let shown = 0;
    let typed = 0;
    let gone = true;
    let holdUntil = 0;
    let nextAt = 0;
    let side = "";
    let keep: (() => boolean) | null = null;
    let queue: { text: string; keep: (() => boolean) | null; stay?: boolean }[] = [];
    let asked = "";
    let staying = false;
    let quiet = 0;

    const paint = (count: number) => {
      said.textContent = words.slice(0, count);
      rest.textContent = words.slice(count);
    };

    const hush = () => {
      if (gone) return;
      gone = true;
      nextAt = gsap.ticker.time + 0.35;
      gsap.to(box, still ? { autoAlpha: 0, duration: 0.1, overwrite: true } : { autoAlpha: 0, scale: 0.7, duration: 0.16, ease: "power2.in", overwrite: true });
    };

    const say = (text: string, holds: (() => boolean) | null, stay = false) => {
      staying = stay;
      words = text;
      shown = still ? text.length : 0;
      typed = 0;
      keep = holds;
      gone = false;
      holdUntil = Infinity;
      box.dataset.typing = still ? "false" : "true";
      paint(shown);
      put(true);
      gsap.fromTo(box, still ? { autoAlpha: 0 } : { autoAlpha: 1, scale: 0.45 }, still ? { autoAlpha: 1, duration: 0.15, overwrite: true } : { scale: 1, duration: 0.42, ease: "back.out(2.2)", overwrite: true });
      if (still) holdUntil = stay ? Infinity : gsap.ticker.time + 1.6 + text.length * 0.06;
    };

    const tell = (texts: string[], holds: (() => boolean) | null, now = false) => {
      if (now) {
        queue = [];
        if (!gone) hush();
        nextAt = gsap.ticker.time + 0.12;
      }
      queue.push(...texts.map((text) => ({ text, keep: holds })));
    };

    const size = { w: 0, h: 0, spot: "" };
    const put = (fresh = false) => {
      const W = document.documentElement.clientWidth;
      const H = window.innerHeight;
      const phone = narrow.matches;
      const stage = onStage();
      const beside = bot.place === "play" && bot.play.wide;
      const next = beside ? "left" : stage ? "stage" : phone || zone === "hero" || zone === "think" ? "left" : "above";
      if (next !== side || fresh) {
        side = next;
        box.dataset.side = next;
        box.style.maxWidth = beside ? `${Math.min(236, bot.play.x - bot.play.u * (bot.shape.hw + 0.3) - 60)}px` : next === "left" ? `${Math.min(236, bot.left - 40)}px` : phone && bot.place !== "stage" ? "calc(100vw - 28px)" : "";
        size.w = box.offsetWidth;
        size.h = box.offsetHeight;
      }
      const { w, h } = size;
      let x = 0;
      let y = 0;
      if (beside) {
        x = Math.max(12, bot.x - bot.unit * (bot.shape.hw + 0.3) - w - 20);
        y = Math.max(88, bot.y + bot.unit * 0.62 - h / 2);
      } else if (next === "stage") {
        x = Math.min(bot.x + bot.unit * 0.2, W - w - 14);
        y = Math.max(phone ? 84 : 88, bot.y - h - 24);
      } else if (next === "left") {
        x = Math.max(12, bot.left - w - 26);
        y = Math.min(H - h - 16, bot.top + bot.size * 0.5 - h * 0.5);
      } else {
        x = W - w - 20;
        y = bot.top - h - 24;
      }
      const off = next === "stage" && bot.y + bot.unit * 0.7 < 84 ? "true" : "false";
      if (box.dataset.off !== off) box.dataset.off = off;
      const spot = `${Math.round(x)} ${Math.round(y)}`;
      if (spot === size.spot) return;
      size.spot = spot;
      box.style.left = `${Math.round(x)}px`;
      box.style.top = `${Math.round(y)}px`;
    };

    let zone = "";
    const zones = ["top", "process", "work", "skills", "projects", "contact"].map((id) => ({ id, element: id === "top" ? document.querySelector<HTMLElement>(".hero") : document.getElementById(id) }));
    const findZone = () => {
      const middle = window.innerHeight * 0.5;
      const hit = zones.find(({ element }) => {
        const rect = element?.getBoundingClientRect();
        return rect && rect.top <= middle && rect.bottom > middle;
      });
      return hit ? { top: "hero", process: "think", work: "work", skills: "skills", projects: "projects", contact: "contact" }[hit.id]! : zone;
    };

    const used = new Set<string>();
    const turns: Record<string, number> = {};
    const spokeAt: Record<string, number> = {};
    let workLine = "";
    let entered = gsap.ticker.time;
    let checkAt = 0;
    let lastInput = gsap.ticker.time;
    let asleep = false;
    let leftAt = 0;
    const title = document.title;

    const once = (key: string, texts: string[], holds: () => boolean) => {
      if (used.has(key)) return;
      used.add(key);
      tell(texts, holds);
    };

    const cue = (name: string, list: [number, number, string][], time: number, read: () => number) => {
      if (!gone || queue.length) return;
      const found = list.find(([from, to, text]) => time >= from && time <= to && !used.has(name + text));
      if (!found) return;
      const [from, to, text] = found;
      if (text === "Press “Clean it up”. Please.") return;
      used.add(name + text);
      tell([text], () => zone === name && read() > from - 0.6 && read() < to + 1.1);
    };

    const tick = (time: number, deltaMs: number) => {
      if (time > checkAt) {
        checkAt = time + 0.12;
        const next = findZone();
        if (next !== zone) {
          const from = zone;
          zone = next;
          entered = time;
          if (from) {
            queue = queue.filter((item) => !item.keep || item.keep());
            if (keep && !keep()) hush();
          }
          if (zone === "work" && workLine && !narrow.matches) tell([workLine, ...(AFTER[workLine] ?? [])], () => zone === "work");
        }
        if (!asleep && time > quiet) {
          if (zone === "hero" && time - entered > 0.9) once("hello", HELLO, () => zone === "hero");
          if (zone === "contact" && asked && gone && !queue.length && time > nextAt + 1.1) queue.push({ text: asked, keep: () => zone === "contact", stay: true });
          if (zone === "think") cue("think", THINK, bot.think, () => bot.think);
          if (zone === "skills") cue("skills", SKILLS, bot.skills, () => bot.skills);
        }
        if (!asleep && !onStage() && time - lastInput > 24 && gone && !queue.length) {
          asleep = true;
          act("sleep");
          say("z z z", null);
          holdUntil = Infinity;
        }
      }

      if (gone && queue.length && time > nextAt) {
        const item = queue.shift()!;
        if (!item.keep || item.keep()) say(item.text, item.keep, item.stay);
      }
      if (gone) return;
      put();
      if (keep && !keep()) {
        hush();
        return;
      }
      if (shown < words.length) {
        typed += Math.min(deltaMs, 60) / (asleep ? 420 : 31);
        const count = Math.min(words.length, Math.floor(typed));
        if (count > shown) {
          const letter = words.charCodeAt(count - 1);
          if (!asleep && count % 2 === 1 && /[a-z0-9]/i.test(words[count - 1])) {
            const pitch = 560 + ((letter * 7) % 11) * 42;
            note(pitch, pitch * (letter % 2 ? 1.14 : 0.9), 0.055, 0, 0.26);
          }
          shown = count;
          paint(shown);
          if (shown >= words.length) {
            box.dataset.typing = "false";
            holdUntil = asleep || staying ? Infinity : time + 1.25 + words.length * 0.036;
          }
        }
      } else if (time > holdUntil) hush();
    };

    const wake = () => {
      lastInput = gsap.ticker.time;
      if (!asleep) return;
      asleep = false;
      act("wake");
    };
    const onScroll = () => {
      lastInput = gsap.ticker.time;
      if (asleep) wake();
    };

    const headAt = () => {
      if (onStage()) return { x: bot.x, y: bot.y, unit: bot.unit };
      return { x: bot.left + bot.size / 2, y: bot.top + bot.size * 0.26, unit: bot.size / 2 };
    };

    const hearts = Array.from(heartsRef.current?.children ?? []);
    let nextHeart = 0;
    const heart = (many: number) => {
      if (still) return;
      const head = headAt();
      for (let i = 0; i < many; i++) {
        const element = hearts[nextHeart++ % hearts.length];
        const x = head.x + gsap.utils.random(-0.75, 0.75) * head.unit;
        gsap
          .timeline({ delay: i * 0.09 })
          .set(element, { x, y: head.y - 6, scale: 0, rotation: gsap.utils.random(-16, 16), autoAlpha: 1, overwrite: true })
          .to(element, { scale: gsap.utils.random(0.75, 1.2), duration: 0.3, ease: "back.out(3)" }, 0)
          .to(element, { y: head.y - gsap.utils.random(58, 96), duration: 1.15, ease: "power1.out" }, 0)
          .to(element, { x: x + gsap.utils.random(-22, 22), duration: 1.15, ease: "sine.inOut" }, 0)
          .to(element, { scale: 0, duration: 0.2, ease: "power2.in" }, 0.95)
          .set(element, { autoAlpha: 0 });
      }
    };

    const pow = (way: number) => {
      const element = powRef.current;
      if (still || !element) return;
      const head = headAt();
      gsap
        .timeline()
        .set(element, { x: head.x + way * head.unit * 0.62, y: head.y + head.unit * 0.62, scale: 0.4, rotation: way * 12, autoAlpha: 1, overwrite: true })
        .to(element, { scale: 1.25, duration: 0.14, ease: "power3.out" })
        .to(element, { scale: 1.5, autoAlpha: 0, duration: 0.12, ease: "none" });
    };

    const onAct = (event: Event) => {
      const raw = (event as CustomEvent<string>).detail;
      const kind = raw.startsWith("slap") ? "slap" : raw;
      if (kind === "slap") pow(raw === "slap-right" ? 1 : -1);
      if (["pet", "purr", "love", "forgive"].includes(kind)) heart(kind === "love" ? 4 : 1);
      sounds[kind]?.();
      const lines = REPLIES[kind];
      if (!lines) return;
      const now = gsap.ticker.time;
      const calm = { munch: 2.6, stretch: 5, swap: 1.2, face: 2.5, pet: 3.2, slap: 0.7, grump: 1.4 }[kind] ?? 0.9;
      if (now - (spokeAt[kind] ?? -99) < calm) return;
      spokeAt[kind] = now;
      turns[kind] = (turns[kind] ?? -1) + 1;
      quiet = now + 2;
      const from = zone;
      if (kind === "munch") window.setTimeout(() => zone === from && tell([lines[turns[kind] % lines.length]], () => zone === from, true), 650);
      else tell([lines[turns[kind] % lines.length]], () => zone === from, true);
    };

    const onSay = (event: Event) => {
      const text = (event as CustomEvent<string>).detail;
      if (text === workLine) return;
      workLine = text;
      if (liveRef.current && text) liveRef.current.textContent = text;
      if (zone !== "work" || !text || narrow.matches) return;
      tell([text, ...(AFTER[text] ?? [])], () => zone === "work" && workLine === text, true);
    };

    const onTell = (event: Event) => {
      const { texts, stay, zone: home } = (event as CustomEvent<{ texts: string[]; stay: boolean; zone: string }>).detail;
      asked = stay ? texts[texts.length - 1] : "";
      queue = [];
      if (!gone) hush();
      nextAt = gsap.ticker.time + 0.12;
      queue.push(...texts.map((text, index) => ({ text, keep: () => findZone() === home && bot.play.zoom === 0, stay: stay && index === texts.length - 1 })));
    };

    let cheeredAt = -9;
    const onCheer = () => {
      if (gsap.ticker.time - cheeredAt < 0.8) return;
      cheeredAt = gsap.ticker.time;
      sounds.cheer();
    };

    const onMute = (event: Event) => {
      muted = (event as CustomEvent<boolean>).detail;
      if (muted) void audio?.suspend();
      else {
        unlock();
        window.setTimeout(sounds.back, 120);
      }
    };

    const onVisible = () => {
      if (document.hidden) {
        leftAt = performance.now();
        document.title = TITLES[(turns.title = (turns.title ?? -1) + 1) % TITLES.length];
        return;
      }
      document.title = title;
      lastInput = gsap.ticker.time;
      if (performance.now() - leftAt > 3000) window.setTimeout(() => (asleep ? wake() : !onStage() && act("back")), 350);
    };

    const touch = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart"];
    const keys = ["pointerdown", "pointerup", "keydown"];
    touch.forEach((name) => window.addEventListener(name, wake, { passive: true }));
    keys.forEach((name) => window.addEventListener(name, unlock));
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("bot:act", onAct);
    window.addEventListener("bot:say", onSay);
    window.addEventListener("bot:tell", onTell);
    window.addEventListener("bot:cheer", onCheer);
    window.addEventListener("bot:mute", onMute);
    document.addEventListener("visibilitychange", onVisible);
    if (navigator.userActivation?.hasBeenActive) unlock();
    gsap.ticker.add(tick);
    window.dispatchEvent(new Event("bot:ask"));

    return () => {
      gsap.ticker.remove(tick);
      touch.forEach((name) => window.removeEventListener(name, wake));
      keys.forEach((name) => window.removeEventListener(name, unlock));
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("bot:act", onAct);
      window.removeEventListener("bot:say", onSay);
      window.removeEventListener("bot:tell", onTell);
      window.removeEventListener("bot:cheer", onCheer);
      window.removeEventListener("bot:mute", onMute);
      document.removeEventListener("visibilitychange", onVisible);
      document.title = title;
      gsap.killTweensOf([box, powRef.current, ...hearts]);
      gsap.set(box, { autoAlpha: 0 });
      void audio?.close();
    };
  }, [active]);

  return (
    <>
      <div ref={boxRef} className="voice" aria-hidden="true">
        <div className="voice-box">
          <p>
            <span ref={saidRef} />
            <i />
            <span ref={restRef} className="voice-rest" />
          </p>
        </div>
        <svg className="voice-tail" viewBox="0 0 5 4" shapeRendering="crispEdges">
          <path className="voice-ink" d="M0 0h5v1h-1v1h-1v1h-1v1h-2z" />
          <path className="voice-paper" d="M1 0h3v1h-1v1h-1v1h-1z" />
        </svg>
      </div>
      <div ref={heartsRef} className="voice-hearts" aria-hidden="true">
        {Array.from({ length: 9 }, (_, index) => (
          <svg key={index} viewBox="0 0 7 7" shapeRendering="crispEdges">
            {HEART.flatMap((row, y) => row.split("").map((dot, x) => (dot === "." ? null : <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" className={dot === "#" ? "voice-ink" : "voice-red"} />)))}
          </svg>
        ))}
      </div>
      <div ref={powRef} className="voice-pow" aria-hidden="true">
        <svg viewBox="0 0 9 7" shapeRendering="crispEdges">
          {POW.flatMap((row, y) => row.split("").map((dot, x) => (dot === "#" ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" /> : null)))}
        </svg>
      </div>
      <p ref={liveRef} className="voice-live" role="status" />
    </>
  );
}
