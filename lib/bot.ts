export const bot = {
  place: "flat",
  left: 0,
  top: 0,
  size: 0,
  corner: { x: 0, y: 0, cell: 6, unit: 15 },
  x: 0,
  y: 0,
  unit: 0,
  think: 0,
  skills: 0,
  face: 0,
  shape: { hw: 0.78, hh: 0.5, hr: 0.3 },
  body: { x: 0, foot: 0, squash: 0, unit: 0 },
  talk: { w: 0, x: 0, y: 0, u: 100, k: 0, bw: 0, bh: 0, hop: 0, squash: 0 },
  play: { w: 0, x: 0, y: 0, u: 100, k: 0, bw: 0, bh: 0, hop: 0, squash: 0, hat: 0, size: 0, zoom: 0, wide: true },
  count: { pets: 0, slaps: 0, snacks: 0 },
};

export const act = (kind: string) => {
  if (kind === "pet" || kind === "forgive") bot.count.pets++;
  if (kind.startsWith("slap")) bot.count.slaps++;
  if (kind === "munch") bot.count.snacks++;
  window.dispatchEvent(new CustomEvent("bot:act", { detail: kind }));
};

export const tell = (texts: string[], stay = false, zone = "contact") => {
  window.dispatchEvent(new CustomEvent("bot:tell", { detail: { texts, stay, zone } }));
};

const feel = { x: 0, way: 0, turns: 0, since: 0, petting: false, began: 0, purred: 0, loved: false, angryUntil: 0, hits: [] as number[], taps: [] as number[] };
let calm = 0;

const endPet = () => {
  if (!feel.petting) return;
  feel.petting = false;
  feel.turns = 0;
  act("petend");
};

export const stroke = (x: number) => {
  const now = performance.now();
  const step = x - feel.x;
  if (Math.abs(step) < 5) return;
  feel.x = x;
  if (Math.abs(step) > 160) return;
  if (now - feel.since > 900) feel.turns = 0;
  if (Math.sign(step) !== feel.way) {
    feel.way = Math.sign(step);
    feel.turns++;
    feel.since = now;
  }
  if (!feel.petting) {
    if (feel.turns < 3) return;
    Object.assign(feel, { petting: true, began: now, purred: now, loved: false });
    if (now < feel.angryUntil) {
      feel.angryUntil = 0;
      feel.hits = [];
      act("forgive");
    } else act("pet");
  }
  if (now - feel.purred > 420) {
    feel.purred = now;
    act("purr");
  }
  if (!feel.loved && now - feel.began > 3600) {
    feel.loved = true;
    act("love");
  }
  window.clearTimeout(calm);
  calm = window.setTimeout(endPet, 700);
};

export const petted = () => feel.petting;

export const tooMuch = () => {
  const now = performance.now();
  feel.taps = feel.taps.filter((time) => now - time < 2400).concat(now);
  if (feel.taps.length < 8) return false;
  feel.taps = [];
  feel.angryUntil = 0;
  feel.hits = [];
  act("dizzy");
  return true;
};

export const slap = (side: "left" | "right") => {
  const now = performance.now();
  const betrayed = feel.petting;
  window.clearTimeout(calm);
  feel.petting = false;
  feel.turns = 0;
  if (now < feel.angryUntil) {
    act("grump");
    return;
  }
  feel.hits = feel.hits.filter((time) => now - time < 7000).concat(now);
  if (feel.hits.length >= 4) {
    feel.hits = [];
    feel.angryUntil = now + 9000;
    act("angry");
    return;
  }
  act(`slap-${side}`);
  if (betrayed) act("betrayed");
};

export const feelHead = (head: HTMLElement) => {
  const onMove = (event: PointerEvent) => {
    const rect = head.getBoundingClientRect();
    const y = (event.clientY - rect.top) / rect.height;
    const over = y > 0.28 && y < 0.68;
    head.style.cursor = over ? "var(--cursor-grab)" : "var(--cursor-hand)";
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
  head.addEventListener("pointermove", onMove);
  head.addEventListener("click", onTap);
  return () => {
    head.removeEventListener("pointermove", onMove);
    head.removeEventListener("click", onTap);
  };
};
