export const bot = {
  place: "flat",
  left: 0,
  top: 0,
  size: 0,
  x: 0,
  y: 0,
  unit: 0,
  think: 0,
  skills: 0,
};

export const act = (kind: string) => {
  window.dispatchEvent(new CustomEvent("bot:act", { detail: kind }));
};
