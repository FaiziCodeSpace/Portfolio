"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { act, bot, slap, stroke, tell, tooMuch } from "@/lib/bot";

const EMAIL = "faizanwebdev1@gmail.com";
const PHONE = "923150706255";
const FACE = "Anybody Variable";
const INK = "#0c0b0a";
const PAPER = "#f4f4f2";
const ORANGE = "#feaf3a";
const NEEDS = [
  { name: "Website", reply: "Ooh, I love websites." },
  { name: "Web app", reply: "He built me, so yes." },
  { name: "Dashboard", reply: "No more messy sheets!" },
  { name: "AI automation", reply: "More naps for me." },
  { name: "Animation", reply: "Wheee! Good pick." },
  { name: "Not sure yet", reply: "Perfect. He’s good at that." },
];
const ASK = ["What’s your name?", "What do you need?", "Where should Faizi reply?"];
const clamp = (low: number, high: number, value: number) => Math.min(high, Math.max(low, value));
const times = (count: number) => (count === 1 ? "once" : count === 2 ? "twice" : `${count} times`);

const story = () => {
  const { pets, slaps, snacks } = bot.count;
  const parts = [pets && `Petted ${times(pets)}`, slaps && `Slapped ${times(slaps)}`, snacks && `Fed ${snacks} ${snacks === 1 ? "snack" : "snacks"}`].filter(Boolean) as string[];
  return parts.length ? parts : ["Never slapped once"];
};

export default function Contact({ active, onReplay }: { active: boolean; onReplay: () => void }) {
  const sectionRef = useRef<HTMLElement>(null);
  const fileRef = useRef<HTMLFormElement>(null);
  const cardRef = useRef<HTMLCanvasElement>(null);
  const show = useRef({ ready: false, send: async (_job: Promise<boolean>) => {}, again: () => {} });
  const stateRef = useRef({ step: 0, name: "", sent: false });
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [need, setNeed] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [trap, setTrap] = useState("");
  const [problem, setProblem] = useState("");
  const [status, setStatus] = useState<"form" | "sending" | "failed" | "sent">("form");
  const [sharing, setSharing] = useState(false);
  const first = name.trim().split(/\s+/)[0] ?? "";

  useEffect(() => {
    stateRef.current = { step, name: first, sent: status === "sent" };
  }, [step, first, status]);

  useEffect(() => {
    const section = sectionRef.current;
    const file = fileRef.current;
    if (!section || !file || !active || !document.getElementById("skills")?.dataset.live) return;
    section.dataset.live = "true";
    const one = <T extends HTMLElement>(query: string) => section.querySelector<T>(query)!;
    const words = Array.from(section.querySelectorAll<HTMLElement>(".talk-word"));
    const head = one(".talk-head");
    const cover = one(".talk-cover");
    const stamp = one(".talk-stamp");
    const paper = one(".talk-paper");
    const talk = bot.talk;
    const file2 = { size: 1, x: 0, y: 0, on: 0 };
    const run = { x: 0 };
    const lay = { x: 0, foot: 0, th: 1.1, fileW: 560, fileH: 300 };
    let line: gsap.core.Timeline | null = null;
    let state: "away" | "open" | "busy" | "done" = "away";
    let disposed = false;
    let cap = 0.7;
    let nudge = 0;
    let seenW = 0;
    let seenH = 0;

    const fit = (word: HTMLElement, x: number, y: number, w: number, h: number) => {
      const inner = word.firstElementChild as HTMLElement;
      const size = h / cap;
      Object.assign(word.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
      Object.assign(inner.style, { fontSize: `${size}px`, lineHeight: `${h}px`, top: `${size * nudge}px`, transform: "none" });
      const [a, b, c] = [50, 100, 150].map((wdth) => {
        inner.style.fontVariationSettings = `"wdth" ${wdth}`;
        return inner.offsetWidth;
      });
      const want = w < b ? 50 + (50 * (w - a)) / (b - a) : 100 + (50 * (w - b)) / (c - b);
      inner.style.fontVariationSettings = `"wdth" ${clamp(50, 150, want).toFixed(1)}`;
      inner.style.transform = `scaleX(${(w / inner.offsetWidth).toFixed(4)})`;
    };

    const compose = () => {
      const W = section.clientWidth;
      const H = window.innerHeight;
      seenW = W;
      seenH = H;
      const tiny = W < 761 || W < H;
      const { hw, hh } = bot.shape;
      const above = 0.515 + 2 * hh + 0.05;
      const edge = tiny ? 20 : clamp(20, 72, W * 0.044);
      section.dataset.tiny = String(tiny);
      let u = 100;
      let tw = 2;
      let top = 0;
      if (tiny) {
        const titleH = clamp(44, 96, W * 0.135);
        const half = (W - edge * 2 - 10) / 2;
        fit(words[0], edge, 96, half, titleH);
        fit(words[1], edge + half + 10, 96, half, titleH);
        u = clamp(70, 150, W * 0.225);
        tw = (Math.min(W - 24, 620) / u) * 0.5;
        lay.th = 364 / u / 2;
        top = 96 + titleH + 44;
        lay.foot = top + (above + lay.th * 2) * u;
        section.style.minHeight = `${Math.ceil(Math.max(H, lay.foot + one(".talk-info").offsetHeight + 56))}px`;
        one(".talk-info").style.top = `${lay.foot + 24}px`;
      } else {
        section.style.minHeight = "";
        lay.th = 1.1;
        top = 98;
        const low = H - 34;
        u = Math.min((low - top) / (above + lay.th * 2), (W * 0.51) / (tw * 2), 224);
        lay.foot = low - (low - top - (above + lay.th * 2) * u) * 0.5;
        const wordTop = lay.foot - (above + lay.th * 2) * u + 2;
        const wordLow = lay.foot - (lay.th * 2 + 0.12) * u;
        const gap = (hw + 0.34) * u;
        fit(words[0], edge, wordTop, W / 2 - gap - edge, wordLow - wordTop);
        fit(words[1], W / 2 + gap, wordTop, W / 2 - gap - edge, wordLow - wordTop);
        const info = one(".talk-info");
        info.style.top = `${lay.foot - lay.th * 2 * u + 26}px`;
        info.style.setProperty("--side", `${W / 2 - tw * u - edge - 26}px`);
      }
      lay.x = W / 2;
      lay.fileW = (tw - 0.1) * 2 * u;
      lay.fileH = (lay.th - 0.1) * 2 * u;
      Object.assign(talk, { u, bw: tw - 0.42, bh: lay.th - 0.2 });
      Object.assign(file.style, { width: `${lay.fileW}px`, height: `${lay.fileH}px` });
      Object.assign(head.style, { width: `${(hw + 0.2) * 2 * u}px`, height: `${(0.515 + hh * 2) * u}px`, left: `${W / 2 - (hw + 0.2) * u}px`, top: `${lay.foot - (above + lay.th * 2) * u}px` });
    };

    const question = () => {
      const { step: at, name: who } = stateRef.current;
      return at === 1 && who ? `${ASK[1]}` : ASK[at];
    };

    const cheer = () => {
      const letters = section.querySelectorAll(".talk-word b");
      gsap.fromTo(letters, { yPercent: 0 }, { keyframes: { yPercent: [0, -9, 0], scaleY: [1, 1.06, 0.95, 1] }, duration: 0.5, stagger: { each: 0.035, from: "center" }, ease: "sine.inOut", overwrite: true });
    };

    const open = () => {
      state = "open";
      line?.kill();
      Object.assign(file2, { size: 1, x: 0, y: 0, on: 0 });
      run.x = 0;
      const H = window.innerHeight;
      gsap.set(cover, { rotationY: 0, autoAlpha: 1 });
      gsap.set(stamp, { autoAlpha: 0 });
      line = gsap
        .timeline({ delay: 0.3 })
        .to(talk, { squash: 0.2, duration: 0.14, ease: "sine.out" })
        .to(talk, { squash: -0.1, duration: 0.16, ease: "sine.out" })
        .to(talk, { w: 1, duration: 0.85, ease: "sine.inOut" }, 0.14)
        .to(talk, { hop: H * 0.14, duration: 0.4, ease: "power2.out" }, 0.14)
        .to(talk, { hop: 0, duration: 0.45, ease: "power2.in" }, 0.54)
        .call(() => {
          act("land");
          cheer();
        }, undefined, 0.99)
        .to(talk, { squash: 0.24, duration: 0.09, ease: "sine.out" }, 0.99)
        .to(talk, { squash: 0, duration: 0.5, ease: "elastic.out(1, 0.42)" }, 1.08)
        .to(talk, { k: 1, duration: 0.6, ease: "back.out(1.25)" }, 1.25)
        .call(() => act("stretch-quiet"), undefined, 1.25)
        .set(talk, { k: 1 }, 1.86)
        .to(file2, { on: 1, duration: 0.18, ease: "none" }, 1.8)
        .call(() => act("open"), undefined, 2.1)
        .to(cover, { rotationY: -97, duration: 0.75, ease: "power3.inOut" }, 2.1)
        .to(cover, { autoAlpha: 0, duration: 0.22, ease: "none" }, 2.6)
        .call(() => tell(stateRef.current.step === 0 ? ["You made it!", question()] : [question()], true), undefined, 2.35);
    };

    const close = (then: "away" | "done", quick = false) => {
      line?.kill();
      state = then;
      const pace = quick ? 0.01 : 1;
      line = gsap
        .timeline()
        .to(file2, { on: 0, duration: 0.12 * pace, ease: "none" }, 0)
        .to(talk, { k: 0, squash: 0, duration: 0.28 * pace, ease: "power2.inOut" }, 0.06 * pace)
        .set(talk, { k: 0 }, 0.35 * pace)
        .to(talk, { w: 0, duration: 0.55 * pace, ease: "sine.inOut" }, 0.3 * pace)
        .to(talk, { hop: 60, duration: 0.26 * pace, ease: "power2.out" }, 0.3 * pace)
        .to(talk, { hop: 0, duration: 0.29 * pace, ease: "power2.in" }, 0.56 * pace)
        .set(talk, { w: 0 });
    };

    show.current = {
      ready: true,
      again: () => {
        state = "away";
      },
      send: async (job) => {
        state = "busy";
        line?.kill();
        Object.assign(talk, { w: 1, k: 1, hop: 0, squash: 0 });
        file2.on = 1;
        gsap.set(cover, { autoAlpha: 0, rotationY: -97 });
        const shut = gsap
          .timeline()
          .to(cover, { autoAlpha: 1, duration: 0.15, ease: "none" }, 0)
          .to(cover, { rotationY: 0, duration: 0.5, ease: "power2.inOut" }, 0)
          .fromTo(stamp, { autoAlpha: 0, scale: 2.6, rotation: -24 }, { autoAlpha: 1, scale: 1, rotation: -11, duration: 0.2, ease: "power4.in" }, 0.72)
          .call(() => act("stamp"), undefined, 0.91)
          .to(talk, { keyframes: { squash: [0, 0.09, -0.03, 0] }, duration: 0.4, ease: "none" }, 0.92);
        line = shut;
        const [good] = await Promise.all([job, shut.then()]);
        if (disposed) return;
        if (!good) {
          state = "open";
          line = gsap.timeline().to(stamp, { autoAlpha: 0, duration: 0.15 }).to(cover, { rotationY: -97, duration: 0.6, ease: "power3.inOut" }, 0.05).to(cover, { autoAlpha: 0, duration: 0.2, ease: "none" }, 0.45);
          return;
        }
        tell(["Got it. Running!"]);
        const W = section.clientWidth;
        await gsap
          .timeline()
          .to(file2, { size: 0.24, x: talk.u * 0.5, y: talk.u * 0.05, duration: 0.45, ease: "power2.inOut" }, 0.35)
          .to(talk, { k: 0, duration: 0.45, ease: "power2.inOut" }, 0.35)
          .set(talk, { k: 0 }, 0.81)
          .to(talk, { squash: 0.2, duration: 0.14, ease: "sine.out" }, 0.85)
          .to(talk, { squash: 0, duration: 0.2 }, 0.99)
          .to(run, { x: W / 2 + talk.u * 2.2, duration: 1.05, ease: "power2.in" }, 0.99)
          .to(talk, { keyframes: { hop: [0, 46, 0, 40, 0, 40, 0, 40, 0] }, duration: 1.05, ease: "none" }, 0.99)
          .then();
        if (disposed) return;
        file2.on = 0;
        state = "done";
        setStatus("sent");
        act("sent");
        line = gsap
          .timeline({ delay: 0.55 })
          .to(talk, { w: 0, duration: 0.6, ease: "back.out(1.2)" })
          .set(talk, { w: 0 })
          .call(() => tell(["Delivered!", "He replies within 12 hours.", "That one’s for you. It’s me!"]), undefined, 0.35);
      },
    };

    const tick = () => {
      if (section.clientWidth !== seenW || Math.abs(window.innerHeight - seenH) > 120) compose();
      const rect = section.getBoundingClientRect();
      const H = window.innerHeight;
      if (state === "away" && rect.top < H * 0.4 && !stateRef.current.sent) open();
      else if (state === "open" && rect.top > H * 0.62) close("away");
      talk.x = lay.x + run.x;
      talk.y = rect.top + lay.foot;
      const { body } = bot;
      const shown = file2.on > 0.01 && talk.w > 0.5;
      file.style.visibility = shown ? "visible" : "hidden";
      const idle = state !== "open" || talk.k < 1;
      if (file.inert !== idle) file.inert = idle;
      if (head.inert !== idle) head.inert = idle;
      if (!shown) return;
      const middle = body.foot - rect.top - lay.th * body.unit * (1 - body.squash);
      const y = file2.size < 1 ? middle + (body.foot - rect.top - body.unit * 0.42 - middle) * (1 - file2.size) * 1.3 : middle;
      file.style.opacity = String(file2.on);
      file.style.transform = `translate(${(body.x - rect.left + file2.x).toFixed(1)}px, ${(y + file2.y).toFixed(1)}px) translate(-50%, -50%) scale(${(file2.size * (1 + body.squash * 0.35)).toFixed(4)}, ${(file2.size * (1 - body.squash)).toFixed(4)})`;
    };

    const onHead = (event: PointerEvent) => {
      const rect = head.getBoundingClientRect();
      const y = (event.clientY - rect.top) / rect.height;
      const over = y > 0.28 && y < 0.68;
      head.style.cursor = over ? "grab" : "pointer";
      if (over) stroke(event.clientX);
    };
    const onTap = (event: MouseEvent) => {
      const rect = head.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      if (event.detail === 0) {
        act("pet");
        window.setTimeout(() => act("petend"), 1400);
        return;
      }
      if (tooMuch()) return;
      if (y < 0.3) act("twang");
      else if (Math.abs(x - 0.5) < 0.09) act("boop");
      else slap(x < 0.5 ? "left" : "right");
    };
    head.addEventListener("pointermove", onHead);
    head.addEventListener("click", onTap);

    document.fonts
      .load(`900 100px "${FACE}"`, "ABC")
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
        gsap.ticker.add(tick);
      });

    return () => {
      disposed = true;
      line?.kill();
      gsap.ticker.remove(tick);
      gsap.killTweensOf([talk, file2, run, cover, stamp, paper]);
      head.removeEventListener("pointermove", onHead);
      head.removeEventListener("click", onTap);
      Object.assign(talk, { w: 0, k: 0, hop: 0, squash: 0 });
      show.current.ready = false;
      section.style.minHeight = "";
      file.removeAttribute("style");
      file.inert = false;
      delete section.dataset.live;
      delete section.dataset.tiny;
    };
  }, [active]);

  const go = (next: number, before: string[] = []) => {
    setProblem("");
    setStep(next);
    act("tick");
    tell([...before, ASK[next]], true);
    window.setTimeout(() => fileRef.current?.querySelector<HTMLElement>("[data-first]")?.focus({ preventScroll: true }), 30);
  };

  const outside = `Hi Faizi, I’m ${name.trim() || "…"}. I need: ${need || "…"}.${message.trim() ? `\n\n${message.trim()}` : ""}${email.trim() ? `\n\nReply to: ${email.trim()}` : ""}`;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (status === "sending") return;
    if (step === 0) {
      if (!first) {
        setProblem("Type your name first.");
        return;
      }
      go(need ? 2 : 1, [`Hi ${first.slice(0, 18)}!`]);
      return;
    }
    if (step === 1) return;
    if (!/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email.trim())) {
      setProblem("That email doesn’t look right.");
      fileRef.current?.querySelector<HTMLElement>("[data-first]")?.focus({ preventScroll: true });
      return;
    }
    setProblem("");
    setStatus("sending");
    const stop = new AbortController();
    const timer = window.setTimeout(() => stop.abort(), 14000);
    const about = `${document.documentElement.dataset.theme === "dark" ? "white" : "black"}. ${story().join(", ")}`;
    const job = fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, need, email, message, company: trap, bot: about }),
      signal: stop.signal,
    })
      .then((answer) => answer.ok)
      .catch(() => false)
      .finally(() => window.clearTimeout(timer));
    if (show.current.ready) await show.current.send(job);
    const good = await job;
    if (good) {
      setStatus("sent");
      if (!show.current.ready) tell(["Delivered!", "He replies within 12 hours."]);
    } else {
      setStatus("failed");
      tell(["Uh oh. My mailbox is stuck.", "Send it on WhatsApp instead?"], true);
    }
  };

  useEffect(() => {
    const canvas = cardRef.current;
    const pen = canvas?.getContext("2d");
    if (status !== "sent" || !canvas || !pen) return;
    const white = document.documentElement.dataset.theme === "dark";
    const ground = white ? INK : PAPER;
    const ink = white ? PAPER : INK;
    const { hw, hh, hr } = bot.shape;
    const W = canvas.width;
    const H = canvas.height;
    pen.fillStyle = ground;
    pen.fillRect(0, 0, W, H);

    const title = `${(first || "Your").slice(0, 14).toUpperCase()}’S BOT`;
    pen.fillStyle = ink;
    pen.textBaseline = "alphabetic";
    pen.font = `900 150px "${FACE}"`;
    const room = W - 110;
    const wide = pen.measureText(title).width;
    pen.save();
    pen.translate(55, 178);
    pen.scale(Math.min(1.5, room / wide), 1);
    pen.fillText(title, 0, 0);
    pen.restore();

    const unit = 15;
    const cell = Math.min((W - 170) / ((hw + 0.22) * 2 * unit), 470 / ((2 * hh + 1.02) * unit));
    const midX = W / 2;
    const midY = 262 + (0.53 + hh) * unit * cell;
    const round = (x: number, y: number, w: number, h: number, r: number) => {
      const qx = Math.abs(x) - w + r;
      const qy = Math.abs(y) - h + r;
      return Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - r;
    };
    const cover = (d: number) => clamp(0, 1, 0.5 - d * unit);
    const radius = Math.min(hr, hw, hh);
    for (let j = -Math.ceil((hh + 0.56) * unit); j < (hh + 0.5) * unit; j++) {
      for (let i = -Math.ceil((hw + 0.24) * unit); i < (hw + 0.24) * unit; i++) {
        const x = (i + 0.5) / unit;
        const y = (j + 0.5) / unit;
        const size = cover(Math.min(round(x, y + 0.02, hw, hh, radius), round(x, y - hh - 0.25, 0.42, 0.2, 0.14), round(Math.abs(x) - hw - 0.09, y + 0.02, 0.1, 0.2, 0.07), round(x, y + hh + 0.16, 0.045, 0.2, 0.02), Math.hypot(x, y + hh + 0.4) - 0.115));
        if (size < 0.05) continue;
        const face = cover(round(x, y + 0.02, hw - 0.18, hh - 0.17, Math.min(0.2, radius + 0.02, hh - 0.17)));
        const ex = Math.abs(x) - hw * 0.32;
        const eye = cover(Math.max(Math.abs(Math.hypot(ex, y - 0.03) - 0.115) - 0.042, y - 0.03));
        pen.fillStyle = eye * face > 0.5 ? INK : face > 0.5 ? ORANGE : ink;
        const side = cell * 0.84 * size;
        pen.fillRect(midX + (i + 0.5) * cell - side / 2, midY + (j + 0.5) * cell - side / 2, side, side);
      }
    }

    pen.fillStyle = ORANGE;
    pen.fillRect(0, H - 218, W, 218);
    pen.fillStyle = INK;
    pen.font = '700 40px "Mona Sans Variable", sans-serif';
    const facts = story().join(". ") + ".";
    const fine = Math.min(1, room / pen.measureText(facts).width);
    pen.font = `700 ${Math.floor(40 * fine)}px "Mona Sans Variable", sans-serif`;
    pen.fillText(facts, 55, H - 128);
    pen.font = '550 32px "Mona Sans Variable", sans-serif';
    pen.fillText("Built with Faizan Khan, gooddeveloper24.com", 55, H - 66);
    try {
      setSharing(Boolean(navigator.canShare?.({ files: [new File([""], "bot.png", { type: "image/png" })] })));
    } catch {}
    gsap.fromTo(canvas.parentElement, { y: 60, scale: 0.6, rotation: -8, autoAlpha: 0 }, { y: 0, scale: 1, rotation: 0, autoAlpha: 1, duration: 0.8, delay: 0.5, ease: "back.out(1.6)" });
  }, [status, first]);

  const picture = () =>
    new Promise<File | null>((resolve) => {
      const label = `${first.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "my"}-bot.png`;
      cardRef.current?.toBlob((blob) => resolve(blob ? new File([blob], label, { type: "image/png" }) : null), "image/png");
    });

  const keepCard = async () => {
    const file = await picture();
    if (!file) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = file.name;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 4000);
    act("cheer");
  };

  const shareCard = async () => {
    const file = await picture();
    if (file) await navigator.share({ files: [file] }).catch(() => undefined);
  };

  const again = () => {
    setStatus("form");
    setStep(0);
    setNeed("");
    setMessage("");
    show.current.again();
  };

  return (
    <section ref={sectionRef} id="contact" className="talk" data-sent={status === "sent"}>
      <h2 aria-label="Let’s talk">
        {["LET’S", "TALK"].map((word) => (
          <span key={word} className="talk-word" aria-hidden="true">
            <span>
              {word.split("").map((letter, index) => (
                <b key={index}>{letter}</b>
              ))}
            </span>
          </span>
        ))}
      </h2>

      <button type="button" className="talk-head" aria-label="Pet the bot" />

      {status !== "sent" && (
        <form ref={fileRef} className="talk-file" noValidate onSubmit={submit} aria-label="Send Faizi a message">
          <div className="talk-paper">
            <div className="talk-steps">
              {ASK.map((ask, index) => (
                <i key={ask} data-on={index <= step} />
              ))}
              {step > 0 && (
                <button type="button" onClick={() => go(0)}>
                  {first}
                </button>
              )}
              {step > 1 && (
                <button type="button" onClick={() => go(1)}>
                  {need}
                </button>
              )}
            </div>

            {step === 0 && (
              <div className="talk-step">
                <label htmlFor="talk-name">{ASK[0]}</label>
                <input id="talk-name" data-first type="text" autoComplete="name" maxLength={80} value={name} onChange={(event) => setName(event.target.value)} aria-describedby="talk-problem" />
                <button type="submit" className="talk-next">
                  Next
                </button>
              </div>
            )}

            {step === 1 && (
              <div className="talk-step" role="group" aria-labelledby="talk-need">
                <p id="talk-need">{ASK[1]}</p>
                <div className="talk-needs">
                  {NEEDS.map((option, index) => (
                    <button
                      key={option.name}
                      type="button"
                      data-first={index === 0 ? true : undefined}
                      aria-pressed={need === option.name}
                      onClick={() => {
                        setNeed(option.name);
                        go(2, [option.reply]);
                      }}
                    >
                      {option.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="talk-step talk-last">
                <label htmlFor="talk-email">{ASK[2]}</label>
                <input id="talk-email" data-first type="email" inputMode="email" autoComplete="email" maxLength={160} placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} aria-describedby="talk-problem" />
                <textarea aria-label="Your message, optional" placeholder="Tell him more, if you like" maxLength={4000} rows={2} value={message} onChange={(event) => setMessage(event.target.value)} />
                <input className="talk-trap" type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" value={trap} onChange={(event) => setTrap(event.target.value)} />
                {status === "failed" ? (
                  <div className="talk-stuck">
                    <a href={`https://wa.me/${PHONE}?text=${encodeURIComponent(outside)}`} target="_blank" rel="noreferrer">
                      Send on WhatsApp
                    </a>
                    <a href={`mailto:${EMAIL}?subject=${encodeURIComponent(`Project: ${need}`)}&body=${encodeURIComponent(outside)}`}>Send by email</a>
                    <button type="submit">Try again</button>
                  </div>
                ) : (
                  <button type="submit" className="talk-next" disabled={status === "sending"}>
                    {status === "sending" ? "Sending" : "Send to Faizi"}
                  </button>
                )}
              </div>
            )}
            <p id="talk-problem" className="talk-problem" role="alert">
              {problem || (status === "failed" ? "It didn’t send. Pick another way?" : "")}
            </p>
          </div>
          <div className="talk-cover" aria-hidden="true">
            <span>FOR FAIZI</span>
            <em className="talk-stamp">SENT</em>
          </div>
        </form>
      )}

      {status === "sent" && (
        <div className="talk-gift">
          <div>
            <canvas ref={cardRef} width={800} height={1000} role="img" aria-label={`A card with ${first || "your"}’s bot`} />
            <p role="status">Sent. Faizi replies within 12 hours.</p>
            <div className="talk-gift-buttons">
              <button type="button" className="button" onClick={keepCard}>
                Save your bot
              </button>
              {sharing && (
                <button type="button" className="button talk-dark" onClick={shareCard}>
                  Share
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="talk-info">
        <div>
          <p>Rather write yourself?</p>
          <a href={`https://wa.me/${PHONE}`} target="_blank" rel="noreferrer">
            WhatsApp
          </a>
          <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
        </div>
        <div>
          <p>Faizi replies within 12 hours.</p>
          <a href="https://github.com/FaiziCodeSpace" target="_blank" rel="noreferrer">
            GitHub
          </a>
          {status === "sent" && (
            <button type="button" onClick={again}>
              Send another
            </button>
          )}
          <button type="button" onClick={onReplay}>
            Replay intro
          </button>
        </div>
      </div>
    </section>
  );
}
