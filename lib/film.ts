import gsap from "gsap";

const PACE = 2.8;

export const follow = (film: gsap.core.Timeline, section: HTMLElement, stage: HTMLElement, onFrame?: (seen: boolean) => void) => {
  const length = film.duration();
  let fresh = true;
  section.dataset.pace = String(PACE / length);

  const tick = (_time: number, deltaMs: number) => {
    const rect = section.getBoundingClientRect();
    const room = Math.max(1, rect.height - stage.offsetHeight);
    const goal = gsap.utils.clamp(0, 1, -rect.top / room) * length;
    const now = film.time();
    const gap = goal - now;
    const hidden = rect.bottom <= 0 || rect.top >= window.innerHeight;
    if (Math.abs(gap) > 0.0004) {
      if (fresh || hidden) film.time(goal);
      else {
        const dt = Math.min(deltaMs / 1000, 0.05);
        const most = Math.max(PACE * 1.15, (Math.abs(gap) - 4) * 2) * dt;
        film.time(now + gsap.utils.clamp(-most, most, gap * (1 - Math.exp(-dt * 8))));
      }
    }
    fresh = false;
    onFrame?.(rect.top <= 60 && rect.bottom > 60);
  };
  const onJump = () => {
    fresh = true;
    tick(0, 16);
  };

  gsap.ticker.add(tick);
  window.addEventListener("site:jump", onJump);
  return () => {
    gsap.ticker.remove(tick);
    window.removeEventListener("site:jump", onJump);
    delete section.dataset.pace;
  };
};
