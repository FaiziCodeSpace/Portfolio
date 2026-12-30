"use client";

import { useState } from "react";
import BotLoader from "@/components/BotLoader";
import BotVoice from "@/components/BotVoice";
import Hero from "@/components/Hero";
import Navbar from "@/components/Navbar";
import Skills from "@/components/Skills";
import SmoothScroll from "@/components/SmoothScroll";
import Think from "@/components/Think";
import Work from "@/components/Work";

export default function Home() {
  const [run, setRun] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [settled, setSettled] = useState(false);

  const replay = () => {
    try {
      window.localStorage.removeItem("bot-colour");
    } catch {}
    window.scrollTo({ top: 0, behavior: "instant" });
    setRevealed(false);
    setSettled(false);
    setRun((n) => n + 1);
  };

  return (
    <>
      <BotLoader key={run} onReveal={() => setRevealed(true)} onComplete={() => setSettled(true)} />
      <BotVoice active={settled} />
      <SmoothScroll active={settled} />
      <Navbar revealed={revealed} />
      <main inert={!revealed}>
        <Hero revealed={revealed} />
        <Think />
        <Work revealed={revealed} />
        <Skills active={settled} />
        <section id="contact" className="stub">
          <h2>Let&rsquo;s talk</h2>
          <button type="button" className="button" onClick={replay}>
            Replay intro
          </button>
        </section>
      </main>
    </>
  );
}
