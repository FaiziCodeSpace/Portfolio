"use client";

import { useEffect, useState } from "react";
import BotLoader from "@/components/BotLoader";
import BotVoice from "@/components/BotVoice";
import Contact from "@/components/Contact";
import Cursor from "@/components/Cursor";
import Hero from "@/components/Hero";
import Navbar from "@/components/Navbar";
import Projects from "@/components/Projects";
import Skills from "@/components/Skills";
import SmoothScroll from "@/components/SmoothScroll";
import Think from "@/components/Think";
import Upright from "@/components/Upright";
import Work from "@/components/Work";

export default function Home() {
  const [run, setRun] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    const target = window.location.hash && document.getElementById(window.location.hash.slice(1));
    if (!revealed || !target) return;
    window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY, behavior: "instant" });
    window.dispatchEvent(new Event("site:jump"));
  }, [revealed, settled]);

  const replay = () => {
    try {
      window.localStorage.removeItem("bot-colour");
    } catch {}
    window.history.replaceState(null, "", window.location.pathname);
    window.scrollTo({ top: 0, behavior: "instant" });
    setRevealed(false);
    setSettled(false);
    setRun((n) => n + 1);
  };

  return (
    <>
      <BotLoader key={run} onReveal={() => setRevealed(true)} onComplete={() => setSettled(true)} />
      <Cursor />
      <Upright />
      <BotVoice active={settled} />
      <SmoothScroll active={settled} />
      <Navbar revealed={revealed} />
      <main inert={!revealed}>
        <Hero revealed={revealed} />
        <Think />
        <Work revealed={revealed} />
        <Skills active={settled} />
        <Projects active={settled} />
        <Contact active={settled} onReplay={replay} />
      </main>
    </>
  );
}
