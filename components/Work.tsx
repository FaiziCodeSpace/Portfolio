"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";

type RawRow = { id: string; date: string; time: string; city: string; item: string; paid: string; note: string };
type Order = { month: number; day: number; hour: number; city: string; item: string; paid: number };

const MONTHS = ["January", "February", "March", "April", "May", "June"];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const MONTH_DAYS = [31, 28, 31, 30, 31, 30];
const MONTH_START = [0, 31, 59, 90, 120, 151];
const CITIES = ["Berlin", "Hamburg", "Munich"];
const CITY_COLOURS = ["#feaf3a", "#4f7dff", "#e0563c"];
const ITEMS = ["Coffee", "Beans", "Cake", "Mugs"];
const HOURS = 12;
const GOAL = 5000;
const PAGES = [
  { title: "Overview", line: "He sends back this. Now press the arrow." },
  { title: "Rush hours", line: "Every tower is one hour. Drag to spin it." },
  { title: "Reports", line: "Pick a month. The report writes itself." },
  { title: "Ask AI", line: "Ask it something. It knows the numbers." },
];
const QUESTIONS = ["What happens in July?", "When do I need more staff?", "What sells the least?"];

const SPELLINGS: Record<string, string[]> = {
  Berlin: ["Berlin", "berlin ", "BERLIN", "Brelin"],
  Hamburg: ["Hamburg", "hambrug", "HH", "HAMBURG"],
  Munich: ["Munich", "München", "muenchen", "munich??"],
  Coffee: ["Coffee", "coffee", "COFFEE", "cofee"],
  Beans: ["Beans", "beans ", "BEANS", "beens"],
  Cake: ["Cake", "cake", "CAKE", "ckae"],
  Mugs: ["Mugs", "mug", "MUGS", "muggs"],
};

const weekdayOf = (month: number, day: number) => (new Date(Date.UTC(2026, month, day)).getUTCDay() + 6) % 7;

const makeMess = (): RawRow[] => {
  let seed = 48271;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const pick = <T,>(list: T[]) => list[Math.floor(random() * list.length)];
  const weighted = (weights: number[]) => {
    let left = random() * weights.reduce((sum, value) => sum + value, 0);
    return Math.max(0, weights.findIndex((value) => (left -= value) <= 0));
  };
  const dayWeights = [0.7, 0.75, 0.85, 0.95, 1.25, 2, 1.5];
  const weekdayHours = [9, 10, 7, 5, 8, 6, 4, 3, 4, 5, 3, 2];
  const weekendHours = [2, 5, 9, 13, 10, 8, 8, 7, 5, 3, 2, 1];
  const price: Record<string, number> = { Coffee: 11, Beans: 19, Cake: 8, Mugs: 14 };
  const two = (value: number) => String(value).padStart(2, "0");
  const rows: RawRow[] = [];
  let id = 1040;
  [190, 212, 236, 262, 284, 338].forEach((count, month) => {
    for (let n = 0; n < count; n++) {
      let day = 1 + Math.floor(random() * MONTH_DAYS[month]);
      while (random() > dayWeights[weekdayOf(month, day)] / 2) day = 1 + Math.floor(random() * MONTH_DAYS[month]);
      const hour = 8 + weighted(weekdayOf(month, day) > 4 ? weekendHours : weekdayHours);
      const item = ITEMS[weighted([9, 4, 5, 1.4])];
      const city = CITIES[weighted([5, 3, 2])];
      const paid = Math.max(3, Math.round(price[item] * (0.6 + random() * 0.9)));
      const short = MONTHS[month].slice(0, 3);
      rows.push({
        id: `#${id++}`,
        date: pick([`2026-${two(month + 1)}-${two(day)}`, `${day}.${month + 1}.26`, `${short} ${day}`, `${two(day)}/${two(month + 1)}/2026`, `${day} ${short.toLowerCase()}`]),
        time: pick([`${two(hour)}:${two(Math.floor(random() * 60))}`, `${hour}h`, `${hour}.${two(Math.floor(random() * 60))}`]),
        city: pick(SPELLINGS[city]),
        item: pick(SPELLINGS[item]),
        paid: pick([`${paid}`, `€${paid}.00`, `${paid},00`, `${paid} eur`, `${paid}€`]),
        note: random() < 0.3 ? pick(["check this", "ask Ali??", "old price", "DO NOT DELETE", "paid twice?", "see other file"]) : "",
      });
    }
  });
  for (let n = 0; n < 57; n++) rows.push({ ...pick(rows) });
  for (let i = rows.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [rows[i], rows[j]] = [rows[j], rows[i]];
  }
  return rows;
};

const tidyName = (raw: string) => Object.keys(SPELLINGS).find((name) => SPELLINGS[name].includes(raw)) ?? raw.trim();

const tidyDate = (raw: string) => {
  const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) return { month: Number(iso[2]) - 1, day: Number(iso[3]) };
  const numeric = raw.match(/^(\d{1,2})[./](\d{1,2})[./]\d{2,4}$/);
  if (numeric) return { month: Number(numeric[2]) - 1, day: Number(numeric[1]) };
  const word = raw.match(/[a-z]+/i)?.[0].toLowerCase() ?? "";
  return { month: MONTHS.findIndex((name) => name.slice(0, 3).toLowerCase() === word), day: Number(raw.match(/\d+/)?.[0]) };
};

const cleanUp = (rows: RawRow[]) => {
  const orders = new Map<string, Order>();
  rows.forEach((row) => {
    if (orders.has(row.id)) return;
    orders.set(row.id, {
      ...tidyDate(row.date),
      hour: Number(row.time.match(/^\d+/)?.[0]),
      city: tidyName(row.city),
      item: tidyName(row.item),
      paid: Number(row.paid.replace(",", ".").replace(/[^\d.]/g, "")),
    });
  });
  return [...orders.values()];
};

const sum = (list: Order[]) => list.reduce((total, order) => total + order.paid, 0);
const euro = (value: number) => `€${Math.round(value).toLocaleString("en-US")}`;
const clamp = (value: number, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const springy = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(2, -9 * t) * Math.cos(t * 9.5));

const PIECE_VERT = `#version 300 es
in vec2 aCorner;
in vec4 aRect;
in vec4 aSeed;
uniform vec2 uView;
uniform vec2 uCentre;
uniform vec2 uSheet;
uniform vec2 uFrom;
uniform float uTilt;
uniform float uScale;
uniform float uTime;
out vec2 vUv;
out float vLight;
out float vBack;

vec3 spin(vec3 p, vec3 a) {
  float c = cos(a.x), s = sin(a.x);
  p.yz = vec2(p.y * c - p.z * s, p.y * s + p.z * c);
  c = cos(a.y); s = sin(a.y);
  p.xz = vec2(p.x * c + p.z * s, -p.x * s + p.z * c);
  c = cos(a.z); s = sin(a.z);
  p.xy = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
  return p;
}

void main() {
  vec2 home = aRect.xy - uSheet * 0.5;
  float press = smoothstep(0.0, 0.16, uTime);
  float strain = press * (1.0 - smoothstep(0.16, 0.7, uTime));
  home *= uScale * (1.0 - 0.055 * press);
  home = vec2(home.x * cos(uTilt) - home.y * sin(uTilt), home.x * sin(uTilt) + home.y * cos(uTilt));
  home += strain * 1.6 * vec2(sin(uTime * 95.0 + aSeed.x * 6.0), cos(uTime * 110.0 + aSeed.y * 6.0));

  float reach = length(uSheet);
  float delay = 0.15 + length(home - uFrom) / reach * 0.42 + aSeed.x * 0.1;
  float t = clamp((uTime - delay) / 0.78, 0.0, 1.0);
  float lift = smoothstep(0.0, 0.4, t);
  float pull = pow(t, 3.0);
  float radius = length(home) * (1.0 + 0.22 * lift * (0.4 + aSeed.y)) * (1.0 - pull);
  float angle = atan(home.y, home.x) + pow(t, 2.0) * (3.0 + aSeed.z * 1.6);
  vec2 flat2 = mix(home, vec2(cos(angle), sin(angle)) * radius, smoothstep(0.0, 0.05, t));
  float deep = sin(t * 3.14159) * (90.0 + 300.0 * aSeed.y);

  vec3 turn = vec3(aSeed.x - 0.5, aSeed.y - 0.5, aSeed.z - 0.5) * vec3(11.0, 13.0, 5.0) * t * (0.35 + 0.65 * t);
  turn.z += uTilt;
  float size = uScale * mix(1.0, 0.42, t * t) * step(t, 0.999);
  vec3 corner = spin(vec3(aCorner * aRect.zw * size, 0.0), turn);
  vec3 face = spin(vec3(0.0, 0.0, 1.0), turn);
  vec3 world = vec3(flat2, deep) + corner;
  float near = 1100.0 / (1100.0 - world.z);
  vec2 px = uCentre + world.xy * near;
  vUv = (aRect.xy + aCorner * aRect.zw) / uSheet;
  vLight = mix(1.0, 0.8 + 0.2 * abs(face.z) + 0.1 * face.x, lift);
  vBack = step(face.z, 0.0);
  gl_Position = vec4(px.x / uView.x * 2.0 - 1.0, 1.0 - px.y / uView.y * 2.0, -world.z / 2000.0, 1.0);
}`;

const PIECE_FRAG = `#version 300 es
precision highp float;
uniform sampler2D uSheetArt;
in vec2 vUv;
in float vLight;
in float vBack;
out vec4 outColor;
void main() {
  vec3 color = mix(texture(uSheetArt, vUv).rgb, vec3(1.0, 0.985, 0.95), vBack);
  outColor = vec4(color * vLight, 1.0);
}`;

const SPARK_VERT = `#version 300 es
in vec2 aCorner;
in vec4 aRect;
in vec4 aSeed;
uniform vec2 uView;
uniform vec2 uCentre;
uniform vec2 uSheet;
uniform float uBlast;
out vec3 vColor;
void main() {
  float t = uBlast;
  float angle = aSeed.x * 6.28318;
  vec2 way = vec2(cos(angle), sin(angle));
  float speed = mix(0.55, 1.75, aSeed.y * aSeed.y) * length(uSheet);
  float glide = (1.0 - exp(-3.4 * t)) / 3.4;
  vec2 px = uCentre + way * uSheet * 0.12 + way * speed * glide * 1.7 + vec2(0.0, 900.0 * t * t * (0.35 + aSeed.z));
  float size = mix(7.0, 26.0, aSeed.z * aSeed.z) * (1.0 - smoothstep(0.55, 1.15, t)) * smoothstep(0.0, 0.05, t);
  float turn = (aSeed.w - 0.5) * 22.0 * glide * 3.0;
  vec2 c = aCorner * size;
  c = vec2(c.x * cos(turn) - c.y * sin(turn), c.x * sin(turn) + c.y * cos(turn));
  c.y *= 0.35 + 0.65 * abs(cos(t * 9.0 + aSeed.x * 20.0));
  px += c;
  vColor = aSeed.w < 0.45 ? vec3(0.09, 0.082, 0.07) : aSeed.w < 0.78 ? vec3(1.0) : vec3(1.0, 0.87, 0.62);
  gl_Position = vec4(px.x / uView.x * 2.0 - 1.0, 1.0 - px.y / uView.y * 2.0, 0.0, 1.0);
}`;

const SPARK_FRAG = `#version 300 es
precision highp float;
in vec3 vColor;
out vec4 outColor;
void main() { outColor = vec4(vColor, 1.0); }`;

const RING_VERT = `#version 300 es
in vec2 aCorner;
void main() { gl_Position = vec4(aCorner * 2.0, 0.0, 1.0); }`;

const RING_FRAG = `#version 300 es
precision highp float;
uniform vec2 uView;
uniform vec2 uCentre;
uniform vec2 uDesk;
uniform float uDpr;
uniform float uBlast;
out vec4 outColor;
void main() {
  vec2 px = vec2(gl_FragCoord.x, uView.y * uDpr - gl_FragCoord.y) / uDpr;
  vec2 off = abs(px - uCentre) - uDesk * 0.5;
  if (max(off.x, off.y) < 0.0) discard;
  vec2 id = floor(px / 16.0);
  vec2 local = abs(px - (id + 0.5) * 16.0);
  float reach = length(uView);
  float far = length((id + 0.5) * 16.0 - uCentre) - uBlast * reach * 1.15;
  float wave = exp(-pow(far / (far > 0.0 ? 26.0 : 150.0), 2.0)) * (1.0 - smoothstep(0.35, 0.95, uBlast));
  float box = step(max(local.x, local.y), 7.0 * wave);
  float a = box * (0.25 + 0.75 * wave);
  outColor = vec4(mix(vec3(0.85, 0.5, 0.08), vec3(1.0, 0.95, 0.84), wave * wave) * a, a);
}`;

type Flight = {
  frame: (time: number, blast: number) => void;
  aim: (x: number, y: number) => void;
};

const fit = (canvas: HTMLCanvasElement) => {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const pen = canvas.getContext("2d")!;
  pen.setTransform(dpr, 0, 0, dpr, 0, 0);
  pen.clearRect(0, 0, w, h);
  return { pen, w, h };
};

export default function Work({ revealed }: { revealed: boolean }) {
  const sectionRef = useRef<HTMLElement>(null);
  const deskRef = useRef<HTMLDivElement>(null);
  const messRef = useRef<HTMLButtonElement>(null);
  const appRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const flightRef = useRef<HTMLCanvasElement>(null);
  const trendRef = useRef<HTMLCanvasElement>(null);
  const revenueRef = useRef<HTMLSpanElement>(null);
  const skylineRef = useRef<HTMLCanvasElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  const trendNow = useRef<number[]>([]);
  const revenueNow = useRef(0);
  const turning = useRef(false);
  const direction = useRef(1);
  const coreRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const flight = useRef<Flight | null>(null);
  const show = useRef<gsap.core.Timeline | null>(null);
  const firstOpen = useRef(true);
  const touch = useRef({ x: 0, y: 0, on: false });
  const [stage, setStage] = useState<"mess" | "building" | "app">("mess");
  const [inView, setInView] = useState(false);
  const [ready, setReady] = useState(false);
  const [page, setPage] = useState(0);
  const [city, setCity] = useState(-1);
  const [slot, setSlot] = useState<{ day: number; hour: number } | null>(null);
  const [month, setMonth] = useState(5);
  const [question, setQuestion] = useState(0);
  const [thinking, setThinking] = useState(false);
  const [grown, setGrown] = useState(false);

  const { rows, orders } = useMemo(() => {
    const mess = makeMess();
    return { rows: mess, orders: cleanUp(mess) };
  }, []);

  const facts = useMemo(() => {
    const weekly = (list: Order[]) => {
      const weeks = Array<number>(26).fill(0);
      list.forEach((order) => (weeks[Math.min(25, Math.floor((MONTH_START[order.month] + order.day - 1) / 7))] += order.paid));
      weeks[25] *= 7 / 6;
      return weeks;
    };
    const slots = DAYS.map(() => Array<number>(HOURS).fill(0));
    orders.forEach((order) => (slots[weekdayOf(order.month, order.day)][order.hour - 8] += 1));
    let peak = { day: 0, hour: 0 };
    slots.forEach((list, day) => list.forEach((count, hour) => count > slots[peak.day][peak.hour] && (peak = { day, hour })));
    const months = MONTHS.map((_, index) => sum(orders.filter((order) => order.month === index)));
    const middle = months.reduce((total, value) => total + value, 0) / 6;
    const slope = months.reduce((total, value, index) => total + (index - 2.5) * (value - middle), 0) / 17.5;
    const days = slots.map((list) => list.reduce((total, value) => total + value, 0));
    const items = ITEMS.map((item) => sum(orders.filter((order) => order.item === item)));
    return {
      weeks: [weekly(orders), ...CITIES.map((name) => weekly(orders.filter((order) => order.city === name)))],
      slots,
      peak,
      months,
      july: middle + slope * 3.5,
      days,
      items,
      total: sum(orders),
      cities: CITIES.map((name) => sum(orders.filter((order) => order.city === name)) / sum(orders)),
    };
  }, [orders]);

  const shown = city < 0 ? orders : orders.filter((order) => order.city === CITIES[city]);
  const revenue = sum(shown);
  const itemTotals = ITEMS.map((item) => sum(shown.filter((order) => order.item === item)));
  const topItem = Math.max(...itemTotals);
  const goal = Math.min(100, Math.round((facts.months[5] / GOAL) * 100));
  const cityShare = facts.cities.map((share) => Math.round(share * 100));
  cityShare[0] = 100 - cityShare[1] - cityShare[2];

  const spot = slot ?? facts.peak;
  const spotCount = facts.slots[spot.day][spot.hour];

  const inMonth = orders.filter((order) => order.month === month);
  const reportDays = Array.from({ length: MONTH_DAYS[month] }, (_, index) => sum(inMonth.filter((order) => order.day === index + 1)));
  const reportItems = ITEMS.map((item) => sum(inMonth.filter((order) => order.item === item)));
  const change = month ? Math.round((facts.months[month] / facts.months[month - 1] - 1) * 100) : 0;

  const busiest = facts.days.indexOf(Math.max(...facts.days));
  const averageDay = facts.days.reduce((total, value) => total + value, 0) / 7;
  const weakest = facts.items.indexOf(Math.min(...facts.items));
  const answers = [
    {
      big: euro(Math.round(facts.july / 50) * 50),
      small: "if sales keep growing like this.",
      bars: [...facts.months.map((value, index) => ({ label: MONTHS[index].slice(0, 3), value, kind: "" })), { label: "Jul", value: facts.july, kind: "ghost" }],
    },
    {
      big: DAYS[busiest],
      small: `${Math.round((facts.days[busiest] / averageDay - 1) * 100)}% busier than a normal day.`,
      bars: facts.days.map((value, index) => ({ label: DAYS[index].slice(0, 3), value, kind: index === busiest ? "hot" : "" })),
    },
    {
      big: ITEMS[weakest],
      small: `Only ${Math.round((facts.items[weakest] / facts.total) * 100)}% of all sales.`,
      bars: facts.items.map((value, index) => ({ label: ITEMS[index], value, kind: index === weakest ? "hot" : "" })),
    },
  ];
  const answer = answers[question];
  const tallest = Math.max(...answer.bars.map((bar) => bar.value));

  const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const watcher = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin: "-48% 0px -48% 0px" });
    watcher.observe(section);
    return () => watcher.disconnect();
  }, []);

  const line = stage === "app" ? PAGES[page].line : stage === "mess" ? "Clients send Faizi this. Every time." : "Watch.";

  useEffect(() => {
    window.dispatchEvent(new CustomEvent("bot:say", { detail: inView && revealed ? line : "" }));
  }, [inView, revealed, line]);

  useEffect(() => {
    const onAsk = () => window.dispatchEvent(new CustomEvent("bot:say", { detail: line }));
    window.addEventListener("bot:ask", onAsk);
    return () => window.removeEventListener("bot:ask", onAsk);
  }, [line]);

  useEffect(() => () => void window.dispatchEvent(new CustomEvent("bot:say", { detail: "" })), []);

  const prepare = (): Flight | null => {
    const section = sectionRef.current;
    const desk = deskRef.current;
    const mess = messRef.current;
    const canvas = flightRef.current;
    if (!section || !desk || !mess || !canvas) return null;
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, depth: true });
    if (!gl) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const viewW = section.clientWidth;
    const viewH = section.clientHeight;
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    const w = mess.offsetWidth;
    const h = mess.offsetHeight;
    const centreX = desk.offsetLeft + w / 2;
    const centreY = desk.offsetTop + h / 2;
    const look = getComputedStyle(mess);
    const tilt = ((parseFloat(look.rotate) || 0) * Math.PI) / 180;
    const scale = parseFloat(look.scale) || 1;

    const art = document.createElement("canvas");
    art.width = Math.round(w * dpr);
    art.height = Math.round(h * dpr);
    const pen = art.getContext("2d")!;
    pen.scale(dpr, dpr);
    pen.fillStyle = "#ffffff";
    pen.fillRect(0, 0, w, h);
    pen.textBaseline = "middle";
    mess.querySelectorAll<HTMLElement>(".mess-top, .mess-formula, .mess-grid > *").forEach((cell) => {
      const style = getComputedStyle(cell);
      const x = cell.offsetLeft;
      const y = cell.offsetTop;
      if (!cell.offsetWidth || y > h) return;
      pen.save();
      pen.beginPath();
      pen.rect(x, y, cell.offsetWidth, cell.offsetHeight);
      pen.clip();
      if (style.backgroundColor !== "rgba(0, 0, 0, 0)") {
        pen.fillStyle = style.backgroundColor;
        pen.fillRect(x, y, cell.offsetWidth, cell.offsetHeight);
      }
      pen.fillStyle = "#dcd8cf";
      if (parseFloat(style.borderRightWidth)) pen.fillRect(x + cell.offsetWidth - 1, y, 1, cell.offsetHeight);
      if (parseFloat(style.borderBottomWidth)) pen.fillRect(x, y + cell.offsetHeight - 1, cell.offsetWidth, 1);
      pen.fillStyle = style.color;
      pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const text = style.textTransform === "uppercase" ? cell.innerText.toUpperCase() : cell.innerText;
      const pad = parseFloat(style.paddingLeft);
      const middle = y + cell.offsetHeight / 2 + 1;
      if (style.textAlign === "right") {
        pen.textAlign = "right";
        pen.fillText(text, x + cell.offsetWidth - pad, middle);
      } else if (style.textAlign === "center") {
        pen.textAlign = "center";
        pen.fillText(text, x + cell.offsetWidth / 2, middle);
      } else pen.fillText(text, x + pad, middle);
      pen.restore();
    });

    const link = (vertSource: string, fragSource: string) => {
      const program = gl.createProgram()!;
      ([[gl.VERTEX_SHADER, vertSource], [gl.FRAGMENT_SHADER, fragSource]] as const).forEach(([type, source]) => {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
        gl.attachShader(program, shader);
        gl.deleteShader(shader);
      });
      gl.linkProgram(program);
      return { program, at: (name: string) => gl.getUniformLocation(program, name) };
    };
    const pieces = link(PIECE_VERT, PIECE_FRAG);
    const sparks = link(SPARK_VERT, SPARK_FRAG);
    const ring = link(RING_VERT, RING_FRAG);

    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW);
    const layout = (program: WebGLProgram, data: Float32Array | null) => {
      const array = gl.createVertexArray();
      gl.bindVertexArray(array);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      const corner = gl.getAttribLocation(program, "aCorner");
      gl.enableVertexAttribArray(corner);
      gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
      if (!data) return array;
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      ["aRect", "aSeed"].forEach((name, index) => {
        const place = gl.getAttribLocation(program, name);
        if (place < 0) return;
        gl.enableVertexAttribArray(place);
        gl.vertexAttribPointer(place, 4, gl.FLOAT, false, 32, index * 16);
        gl.vertexAttribDivisor(place, 1);
      });
      return array;
    };
    const across = Math.max(9, Math.round(w / 44));
    const down = Math.max(12, Math.round(h / 28));
    const cuts: number[] = [];
    for (let row = 0; row < down; row++) {
      for (let col = 0; col < across; col++) {
        cuts.push(((col + 0.5) * w) / across, ((row + 0.5) * h) / down, w / across + 0.5, h / down + 0.5, Math.random(), Math.random(), Math.random(), Math.random());
      }
    }
    const count = w < 500 ? 110 : 230;
    const pieceArray = layout(pieces.program, new Float32Array(cuts));
    const sparkArray = layout(sparks.program, Float32Array.from({ length: count * 8 }, () => Math.random()));
    const ringArray = layout(ring.program, null);

    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    [pieces, sparks, ring].forEach((kit) => {
      gl.useProgram(kit.program);
      gl.uniform2f(kit.at("uView"), viewW, viewH);
      gl.uniform2f(kit.at("uCentre"), centreX, centreY);
      gl.uniform2f(kit.at("uSheet"), w, h);
    });
    gl.useProgram(pieces.program);
    gl.uniform1f(pieces.at("uTilt"), tilt);
    gl.uniform1f(pieces.at("uScale"), scale);
    gl.useProgram(ring.program);
    gl.uniform2f(ring.at("uDesk"), w, h);
    gl.uniform1f(ring.at("uDpr"), dpr);
    const spots = { from: pieces.at("uFrom"), time: pieces.at("uTime"), spark: sparks.at("uBlast"), ring: ring.at("uBlast") };
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const frame = (time: number, blast: number) => {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (time >= 0) {
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LEQUAL);
        gl.disable(gl.BLEND);
        gl.useProgram(pieces.program);
        gl.uniform1f(spots.time, time);
        gl.bindVertexArray(pieceArray);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, across * down);
      }
      if (blast >= 0) {
        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.useProgram(ring.program);
        gl.uniform1f(spots.ring, blast);
        gl.bindVertexArray(ringArray);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.useProgram(sparks.program);
        gl.uniform1f(spots.spark, blast);
        gl.bindVertexArray(sparkArray);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
      }
    };
    frame(0, 0);
    frame(-1, -1);
    return {
      frame,
      aim: (x, y) => {
        gl.useProgram(pieces.program);
        gl.uniform2f(spots.from, x - centreX, y - centreY);
      },
    };
  };

  useEffect(() => {
    if (!inView || stage !== "mess") return;
    setReady(true);
    if (still()) return;
    let alive = true;
    const load = () => {
      if (alive) flight.current = prepare();
    };
    const timer = window.setTimeout(() => document.fonts.ready.then(load), 250);
    let again = 0;
    const onResize = () => {
      window.clearTimeout(again);
      again = window.setTimeout(load, 200);
    };
    window.addEventListener("resize", onResize);
    return () => {
      alive = false;
      window.clearTimeout(timer);
      window.clearTimeout(again);
      window.removeEventListener("resize", onResize);
    };
  }, [inView, stage]);

  useEffect(
    () => () => {
      show.current?.kill();
    },
    [],
  );

  const build = (event: React.MouseEvent) => {
    if (stage !== "mess") return;
    const section = sectionRef.current;
    const desk = deskRef.current;
    const core = coreRef.current;
    if (still() || !section || !desk || !core) {
      setReady(true);
      setStage("app");
      return;
    }
    const kit = flight.current ?? prepare();
    if (!kit) {
      setReady(true);
      setStage("app");
      return;
    }
    const base = section.getBoundingClientRect();
    const byKeyboard = event.detail === 0;
    kit.aim(byKeyboard ? base.width * 0.6 : event.clientX - base.left, byKeyboard ? 200 : event.clientY - base.top);
    setReady(true);
    setStage("building");

    const clock = { time: 0, blast: -1 };
    const paint = () => kit.frame(clock.time, clock.blast);
    const line = gsap.timeline();
    show.current = line;
    const drift = Math.abs(base.top);
    if (drift > 20) {
      const scroll = { y: window.scrollY };
      line.to(scroll, { y: window.scrollY + base.top, duration: 0.4, ease: "power2.inOut", onUpdate: () => window.scrollTo({ top: scroll.y, behavior: "instant" }) });
    }
    const go = line.duration();
    const hit = go + 1.62;
    line
      .call(() => {
        paint();
        gsap.set(messRef.current, { autoAlpha: 0 });
      }, undefined, go + 0.001)
      .to(clock, { time: 1.5, duration: 1.5, ease: "none", onUpdate: paint }, go + 0.002)
      .to(".work-clean", { scale: 0.7, autoAlpha: 0, duration: 0.25, ease: "back.in(2)" }, go)
      .fromTo(core, { autoAlpha: 1, scale: 0, rotation: -360 }, { scale: 1.7, rotation: 0, duration: 0.98, ease: "power1.in" }, go + 0.5)
      .fromTo(core, { backgroundColor: "#171512" }, { backgroundColor: "#ffffff", duration: 0.08, ease: "none" }, go + 1.41)
      .to([desk, headRef.current], { x: 2.5, duration: 0.035, repeat: 19, yoyo: true, ease: "none" }, go + 0.76)
      .set([desk, headRef.current], { x: 0 }, go + 1.47)
      .to(core, { scale: 0.72, backgroundColor: "#171512", duration: 0.12, ease: "power3.out" }, go + 1.5)
      .call(() => setStage("app"), undefined, hit)
      .set(core, { autoAlpha: 0 }, hit + 0.05)
      .set(clock, { time: -1, blast: 0 }, hit)
      .to(clock, { blast: 1.2, duration: 1.2, ease: "none", onUpdate: paint }, hit + 0.001)
      .fromTo(desk, { scale: 1.045 }, { scale: 1, duration: 0.7, ease: "elastic.out(1, 0.42)" }, hit + 0.12)
      .to([desk, headRef.current], { keyframes: { x: [0, -13, 10, -7, 5, -3, 0], y: [0, 9, -8, 5, -3, 1, 0] }, duration: 0.5, ease: "none" }, hit + 0.02)
      .call(() => kit.frame(-1, -1))
      .set([desk, headRef.current], { clearProps: "transform" });
  };

  useLayoutEffect(() => {
    if (stage !== "app") return;
    window.dispatchEvent(new Event("bot:cheer"));
    const app = appRef.current;
    if (!app || still()) return;
    const w = app.offsetWidth;
    const h = app.offsetHeight;
    const furniture = [...app.querySelectorAll(".rail > *, .bar > *"), ...(headRef.current?.querySelectorAll(".work-arrows button") ?? [])];
    const opening = gsap
      .timeline()
      .fromTo(
        app,
        { clipPath: `inset(${h / 2 - 23}px ${w / 2 - 23}px round 10px)` },
        { clipPath: "inset(0px 0px round 24px)", duration: 0.42, ease: "expo.out", clearProps: "clipPath" },
      )
      .fromTo(furniture, { opacity: 0, scale: 0.3 }, { opacity: 1, scale: 1, duration: 0.55, stagger: 0.045, ease: "back.out(2.4)", clearProps: "transform,opacity" }, 0.2);
    return () => {
      opening.kill();
      gsap.set([app, ...furniture], { clearProps: "clipPath,transform,opacity" });
    };
  }, [stage]);

  useLayoutEffect(() => {
    const view = viewRef.current;
    turning.current = false;
    if (stage !== "app" || !view || still()) return;
    if (firstOpen.current) {
      firstOpen.current = false;
      const middle = view.getBoundingClientRect();
      const slam = gsap.timeline();
      Array.from(view.children).forEach((tile, index) => {
        const spot = tile.getBoundingClientRect();
        slam.fromTo(
          tile,
          { opacity: 0, x: (middle.left + middle.width / 2 - spot.left - spot.width / 2) * 0.75, y: (middle.top + middle.height / 2 - spot.top - spot.height / 2) * 0.75, scale: 0.35 },
          { x: 0, y: 0, scale: 1, duration: 0.6, ease: "back.out(1.7)", clearProps: "transform" },
          0.03 + index * 0.05,
        );
        slam.to(tile, { opacity: 1, duration: 0.1, ease: "none", clearProps: "opacity" }, 0.03 + index * 0.05);
      });
      return () => {
        slam.kill();
        gsap.set(view.children, { clearProps: "transform,opacity" });
      };
    }
    const tween = gsap.fromTo(
      view.children,
      { opacity: 0, x: 110 * direction.current, rotationY: -14 * direction.current, transformPerspective: 1100 },
      { opacity: 1, x: 0, rotationY: 0, duration: 0.65, stagger: 0.055, ease: "power3.out", clearProps: "transform,opacity" },
    );
    return () => {
      tween.kill();
      gsap.set(view.children, { clearProps: "transform,opacity" });
    };
  }, [stage, page]);

  const go = (next: number, way = Math.sign(next - page)) => {
    const target = (next + PAGES.length) % PAGES.length;
    if (stage !== "app" || turning.current || target === page) return;
    direction.current = way || 1;
    const swap = () => {
      setSlot(null);
      setGrown(false);
      setPage(target);
    };
    if (still()) {
      swap();
      return;
    }
    turning.current = true;
    gsap.to(viewRef.current!.children, { opacity: 0, x: -90 * direction.current, duration: 0.2, stagger: 0.02, ease: "power2.in", onComplete: swap });
  };

  useEffect(() => {
    if (stage !== "app" || page === 1) return;
    const timer = window.setTimeout(() => setGrown(true), 260);
    return () => window.clearTimeout(timer);
  }, [stage, page]);

  useEffect(() => {
    if (stage !== "app" || page !== 0) return;
    const canvas = trendRef.current;
    const number = revenueRef.current;
    if (!canvas || !number) return;
    const quiet = still();
    const goalWeeks = facts.weeks[city + 1];
    const from = trendNow.current.length ? [...trendNow.current] : goalWeeks;
    const first = !trendNow.current.length;
    const startMoney = first ? 0 : revenueNow.current;
    const top = Math.max(...facts.weeks[0]) * 1.04;
    const play = { mix: first ? 1 : 0, rise: first ? 0 : 1, money: startMoney };
    const colour = city < 0 ? [254, 175, 58] : [[254, 175, 58], [79, 125, 255], [224, 86, 60]][city];
    let hover = -1;

    const draw = () => {
      const { pen, w, h } = fit(canvas);
      const step = w < 420 ? 7 : 10;
      const size = step - 2;
      const count = Math.floor(w / step);
      const room = h - 40;
      const values = goalWeeks.map((value, index) => from[index] + (value - from[index]) * play.mix);
      trendNow.current = values;
      for (let c = 0; c < count; c++) {
        const along = (c / Math.max(1, count - 1)) * 25;
        const i = Math.min(24, Math.floor(along));
        const f = along - i;
        const s = f * f * (3 - 2 * f);
        const value = values[i] + (values[i + 1] - values[i]) * s;
        const rise = springy(clamp(play.rise * 1.7 - (c / count) * 0.7));
        const tall = Math.max(1, Math.round(((value / top) * room * rise) / step));
        const near = hover < 0 ? 0 : Math.max(0, 1 - Math.abs(c - hover) / 7);
        for (let r = 0; r < tall; r++) {
          const lift = r / Math.max(1, tall - 1);
          const alpha = r === tall - 1 ? 1 : 0.16 + 0.54 * lift * lift + near * 0.35;
          pen.fillStyle = c === hover ? "#fff3dc" : `rgb(${colour[0]} ${colour[1]} ${colour[2]} / ${Math.min(1, alpha).toFixed(3)})`;
          pen.fillRect(c * step, h - (r + 1) * step + 2, size, size);
        }
        if (c === hover) {
          const week = Math.round(along);
          const date = new Date(Date.UTC(2026, 0, 1 + week * 7));
          const text = `${euro(values[week])}, ${date.getUTCDate()} ${MONTHS[Math.min(5, date.getUTCMonth())].slice(0, 3)}`;
          pen.font = '600 14px "Mona Sans Variable", sans-serif';
          const wide = pen.measureText(text).width + 20;
          const x = clamp(c * step - wide / 2, 0, w - wide);
          const y = Math.max(0, h - tall * step - 38);
          pen.fillStyle = "#fff3dc";
          pen.beginPath();
          pen.roundRect(x, y, wide, 28, 8);
          pen.fill();
          pen.fillStyle = "#171512";
          pen.fillText(text, x + 10, y + 19);
        }
      }
      revenueNow.current = play.money;
      number.textContent = euro(play.money);
    };

    const tween = quiet
      ? gsap.set(play, { mix: 1, rise: 1, money: revenue, onComplete: draw })
      : gsap.to(play, { mix: 1, rise: 1, money: revenue, duration: first ? 1.25 : 0.6, delay: first ? 0.12 : 0, ease: first ? "none" : "power2.out", onUpdate: draw });
    if (quiet) Object.assign(play, { mix: 1, rise: 1, money: revenue });
    draw();
    const onMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const step = rect.width < 420 ? 7 : 10;
      hover = Math.min(Math.floor(rect.width / step) - 1, Math.floor((event.clientX - rect.left) / step));
      draw();
    };
    const onLeave = () => {
      hover = -1;
      draw();
    };
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    const resizer = new ResizeObserver(draw);
    resizer.observe(canvas);
    return () => {
      tween.kill();
      resizer.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, [stage, page, city, facts, revenue]);

  useEffect(() => {
    if (page !== 0) trendNow.current = [];
  }, [page]);

  useEffect(() => {
    if (stage !== "app" || page !== 1) return;
    const canvas = skylineRef.current;
    if (!canvas) return;
    const quiet = still();
    const most = facts.slots[facts.peak.day][facts.peak.hour];
    const start = canvas.clientWidth < 520 ? -1.24 : -0.62;
    const view = { turn: start, aim: start, rise: quiet ? 1 : 0 };
    const cursor = { x: -1, y: -1, held: false, startX: 0, startTurn: 0 };
    let hot = "";
    let begun = 0;

    const ramp = (value: number) => {
      const stops = [[62, 48, 28], [158, 98, 30], [254, 175, 58], [255, 236, 196]];
      const place = clamp(value) * 3;
      const i = Math.min(2, Math.floor(place));
      return stops[i].map((part, k) => part + (stops[i + 1][k] - part) * (place - i));
    };
    const paintOf = (colour: number[], light: number) => `rgb(${colour.map((part) => Math.round(clamp(part * light, 0, 255))).join(" ")})`;

    const draw = (time: number) => {
      const { pen, w, h } = fit(canvas);
      const compact = w < 520;
      const turn = view.turn + (quiet || cursor.held ? 0 : Math.sin(time * 0.35) * 0.05);
      const cos = Math.cos(turn);
      const sin = Math.sin(turn);
      const midX = w / 2;
      const spanX = Math.abs(cos) * 7.1 + Math.abs(sin) * 4.6;
      const spanY = (Math.abs(sin) * 7.1 + Math.abs(cos) * 4.6) * 0.52;
      const unit = Math.min((w / 2 - (compact ? 20 : 34)) / spanX, (h - (compact ? 100 : 96)) / (spanY * 2 + 2));
      const tallest = Math.min(unit * (compact ? 6.5 : 4.6), h * 0.42);
      const midY = Math.min(h - 26 - spanY * unit, h * 0.64);
      const at = (x: number, y: number, z = 0) => ({ x: midX + (x * cos - y * sin) * unit, y: midY + (x * sin + y * cos) * unit * 0.52 - z });
      const trace = (points: { x: number; y: number }[]) => {
        pen.beginPath();
        points.forEach((point, i) => (i ? pen.lineTo(point.x, point.y) : pen.moveTo(point.x, point.y)));
        pen.closePath();
      };

      trace([at(-6.35, -3.85), at(6.35, -3.85), at(6.35, 3.85), at(-6.35, 3.85)]);
      pen.fillStyle = "#171512";
      pen.fill();

      const towers = facts.slots.flatMap((list, day) =>
        list.map((count, hour) => ({ day, hour, count, x: hour - 5.5, y: day - 3, depth: (hour - 5.5) * sin + (day - 3) * cos })),
      );
      towers.sort((a, b) => a.depth - b.depth);
      let found: { day: number; hour: number } | null = null;
      const half = 0.41;
      towers.forEach((tower) => {
        const share = tower.count / most;
        const delay = (Math.abs(tower.x) + Math.abs(tower.y)) / 9;
        const z = Math.max(3, share * tallest) * springy(clamp(view.rise * 1.8 - delay * 0.8));
        const lit = hot === `${tower.day}-${tower.hour}`;
        const colour = lit ? [255, 255, 255] : ramp(share);
        const base = [at(tower.x - half, tower.y - half), at(tower.x + half, tower.y - half), at(tower.x + half, tower.y + half), at(tower.x - half, tower.y + half)];
        const roof = base.map((point) => ({ x: point.x, y: point.y - z }));
        const faces = [0, 1, 2, 3]
          .map((i) => ({ a: i, b: (i + 1) % 4, front: (base[i].y + base[(i + 1) % 4].y) / 2 }))
          .sort((a, b) => a.front - b.front)
          .slice(2);
        faces.forEach((face) => {
          trace([base[face.a], base[face.b], roof[face.b], roof[face.a]]);
          const middle = (base[face.a].x + base[face.b].x) / 2;
          const own = (base[0].x + base[2].x) / 2;
          pen.fillStyle = paintOf(colour, middle < own ? 0.62 : 0.4);
          pen.fill();
          if (cursor.x >= 0 && !cursor.held && pen.isPointInPath(cursor.x * (canvas.width / w), cursor.y * (canvas.height / h))) found = tower;
        });
        trace(roof);
        pen.fillStyle = paintOf(colour, 1);
        pen.fill();
        if (cursor.x >= 0 && !cursor.held && pen.isPointInPath(cursor.x * (canvas.width / w), cursor.y * (canvas.height / h))) found = tower;
      });

      pen.fillStyle = "#cfc8bb";
      pen.font = `550 ${compact ? 12 : 14}px "Mona Sans Variable", sans-serif`;
      pen.textAlign = "center";
      pen.textBaseline = "middle";
      const frontY = cos >= 0 ? 4.45 : -4.45;
      const frontX = sin >= 0 ? 7.05 : -7.05;
      [0, 4, 8, 11].forEach((hour) => {
        const p = at(hour - 5.5, frontY);
        pen.fillText(`${hour + 8}:00`, p.x, p.y);
      });
      DAYS.forEach((day, index) => {
        const p = at(frontX, index - 3);
        pen.fillText(day.slice(0, compact ? 2 : 3), p.x, p.y);
      });

      const next = found as { day: number; hour: number } | null;
      const key = next ? `${next.day}-${next.hour}` : "";
      if (key !== hot) {
        hot = key;
        setSlot(next && { day: next.day, hour: next.hour });
      }
    };

    const frame = (time: number, delta: number) => {
      const dt = Math.min(delta / 1000, 0.05);
      if (!begun) begun = time;
      if (!quiet) view.rise = clamp((time - begun - 0.15) / 1.5);
      view.turn += (view.aim - view.turn) * (1 - Math.exp(-dt * 9));
      const rect = canvas.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < window.innerHeight) draw(time);
    };
    const place = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      cursor.x = event.clientX - rect.left;
      cursor.y = event.clientY - rect.top;
    };
    const onDown = (event: PointerEvent) => {
      place(event);
      cursor.startX = event.clientX;
      cursor.startTurn = view.aim;
      cursor.held = true;
      canvas.setPointerCapture(event.pointerId);
    };
    const onMove = (event: PointerEvent) => {
      place(event);
      if (cursor.held) view.aim = cursor.startTurn - (event.clientX - cursor.startX) * 0.007;
    };
    const onUp = () => (cursor.held = false);
    const onLeave = () => {
      cursor.x = -1;
      cursor.held = false;
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onLeave);
    canvas.addEventListener("pointerleave", onLeave);
    gsap.ticker.add(frame);
    return () => {
      gsap.ticker.remove(frame);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onLeave);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, [stage, page, facts]);

  const flip = (next: number) => {
    const paper = paperRef.current;
    if (next === month || !paper) return;
    if (still()) {
      setMonth(next);
      return;
    }
    const way = next > month ? 1 : -1;
    gsap.killTweensOf(paper);
    gsap
      .timeline()
      .to(paper, { rotationY: -88 * way, duration: 0.2, ease: "power2.in" })
      .call(() => setMonth(next))
      .set(paper, { rotationY: 88 * way })
      .to(paper, { rotationY: 0, duration: 0.6, ease: "back.out(1.7)" });
  };

  const tilt = (event: React.PointerEvent<HTMLDivElement>) => {
    const paper = paperRef.current;
    if (!paper || event.pointerType !== "mouse" || still() || Math.abs(Number(gsap.getProperty(paper, "rotationY"))) > 20) return;
    const rect = event.currentTarget.getBoundingClientRect();
    gsap.to(paper, {
      rotationY: ((event.clientX - rect.left) / rect.width - 0.5) * 16,
      rotationX: (0.5 - (event.clientY - rect.top) / rect.height) * 12,
      duration: 0.5,
      ease: "power2.out",
    });
  };

  const download = () => {
    const lines = ["date,time,city,item,paid_eur", ...inMonth
      .toSorted((a, b) => a.day - b.day || a.hour - b.hour)
      .map((order) => `2026-${String(order.month + 1).padStart(2, "0")}-${String(order.day).padStart(2, "0")},${String(order.hour).padStart(2, "0")}:00,${order.city},${order.item},${order.paid}`)];
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    link.download = `${MONTHS[month].toLowerCase()}-sample-report.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };

  const ask = (index: number) => {
    if (index === question || thinking) return;
    setGrown(false);
    setQuestion(index);
    if (still()) {
      setGrown(true);
      return;
    }
    setThinking(true);
    window.setTimeout(() => {
      setThinking(false);
      window.setTimeout(() => setGrown(true), 60);
    }, 850);
  };

  const icons = [
    <path key="o" d="M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z" />,
    <path key="r" d="M4 13h4v7H4zM10 4h4v16h-4zM16 9h4v11h-4z" />,
    <path key="p" d="M6 3h8l4 4v14H6zM9 11v2h6v-2zM9 15v2h6v-2z" fillRule="evenodd" />,
    <path key="a" d="M11 2h2v3h6v13H5V5h6zM8 9v4h2V9zM14 9v4h2V9zM9 20h6v2H9z" fillRule="evenodd" />,
  ];

  return (
    <section
      ref={sectionRef}
      id="work"
      className="work"
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") go(page + 1, 1);
        if (event.key === "ArrowLeft") go(page - 1, -1);
      }}
    >
      <div ref={headRef} className="work-head">
        <h2>Work</h2>
        <p className="work-line">{line}</p>
        {stage !== "app" ? (
          <button type="button" className="work-clean" onClick={build} disabled={stage === "building"}>
            Clean it up
          </button>
        ) : (
          <div className="work-arrows">
            <button type="button" aria-label={`Previous page, ${PAGES[(page + 3) % 4].title}`} onClick={() => go(page - 1, -1)}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20 12H5M11 5l-7 7 7 7" />
              </svg>
            </button>
            <button type="button" aria-label={`Next page, ${PAGES[(page + 1) % 4].title}`} onClick={() => go(page + 1, 1)}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 12h15M13 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        )}
      </div>

      <div ref={deskRef} className="desk">
        {stage !== "app" && (
          <button ref={messRef} type="button" className="mess" onClick={build} aria-label="A messy spreadsheet. Clean it up">
            <span className="mess-top">orders_FINAL_v7_REAL (2).xlsx</span>
            <span className="mess-formula">
              <i>fx</i>=SUM(#REF!)+old_total
            </span>
            <span className="mess-grid">
              {["", "A", "B", "C", "D", "E", "F", "G"].map((letter) => (
                <b key={letter}>{letter}</b>
              ))}
              {rows.slice(0, 26).flatMap((row, index) => [
                <b key={`n${index}`}>{index + 1}</b>,
                ...[row.id, row.date, row.time, row.city, row.item, row.paid, row.note].map((cell, column) => {
                  const dice = (index * 7 + column * 13 + index * column) % 23;
                  const broken = dice === 5 ? "#REF!" : dice === 11 ? "########" : "";
                  return (
                    <span key={`${index}-${column}`} data-look={broken ? "broken" : dice === 2 ? "yellow" : dice === 9 ? "red" : dice === 16 ? "serif" : dice === 19 ? "big" : undefined}>
                      {broken || cell}
                    </span>
                  );
                }),
              ])}
            </span>
          </button>
        )}

        {(ready || stage === "app") && (
          <div
            ref={appRef}
            className="app"
            data-on={stage === "app"}
            inert={stage !== "app"}
            onTouchStart={(event) => {
              const free = !(event.target as HTMLElement).closest("[data-drag]");
              touch.current = { x: event.touches[0].clientX, y: event.touches[0].clientY, on: free };
            }}
            onTouchEnd={(event) => {
              const dx = event.changedTouches[0].clientX - touch.current.x;
              const dy = event.changedTouches[0].clientY - touch.current.y;
              if (touch.current.on && Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.6) go(page - Math.sign(dx), -Math.sign(dx));
            }}
          >
            <nav className="rail" aria-label="Dashboard pages">
              {PAGES.map((item, index) => (
                <button key={item.title} type="button" aria-label={item.title} aria-current={page === index ? "page" : undefined} onClick={() => go(index)}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    {icons[index]}
                  </svg>
                </button>
              ))}
            </nav>
            <header className="bar">
              <h3 aria-live="polite">{PAGES[page].title}</h3>
              <span>Sample data</span>
            </header>

            <div ref={viewRef} className={`view view-${page}`} key={page}>
              {page === 0 && (
                <>
                  <div className="tile tile-trend">
                    <p className="figure">
                      <span ref={revenueRef}>{euro(revenue)}</span>
                      <small>{city < 0 ? "in six months" : `in ${CITIES[city]}`}</small>
                    </p>
                    <canvas ref={trendRef} role="img" aria-label={`Weekly sales, ${euro(revenue)} in six months`} />
                  </div>
                  <div className="tile tile-goal">
                    <svg viewBox="0 0 200 200" role="img" aria-label={`June reached ${goal}% of its goal`}>
                      {Array.from({ length: 40 }, (_, index) => (
                        <rect
                          key={index}
                          x="93"
                          y="8"
                          width="11"
                          height="24"
                          transform={`rotate(${index * 9} 100 100)`}
                          className={grown && index < Math.round((goal / 100) * 40) ? "on" : undefined}
                          style={{ transitionDelay: `${index * 18}ms` }}
                        />
                      ))}
                      <text x="100" y="112">{goal}%</text>
                    </svg>
                    <p>of June goal</p>
                  </div>
                  <div className="tile tile-items">
                    {ITEMS.map((item, index) => (
                      <div key={item}>
                        <span className="column">
                          <i style={{ height: grown ? `${(itemTotals[index] / topItem) * 100}%` : "0%", transitionDelay: `${index * 70}ms`, background: city < 0 ? undefined : CITY_COLOURS[city] }} />
                        </span>
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                  <div className="tile tile-cities">
                    <div className="waffle" aria-hidden="true">
                      {Array.from({ length: 100 }, (_, index) => {
                        const owner = index < cityShare[0] ? 0 : index < cityShare[0] + cityShare[1] ? 1 : 2;
                        return <i key={index} style={{ background: CITY_COLOURS[owner], opacity: !grown ? 0 : city < 0 || city === owner ? 1 : 0.16, transitionDelay: `${index * 5}ms` }} />;
                      })}
                    </div>
                    <div className="towns" role="group" aria-label="Filter by city">
                      {CITIES.map((name, index) => (
                        <button key={name} type="button" aria-pressed={city === index} onClick={() => setCity(city === index ? -1 : index)}>
                          <i style={{ background: CITY_COLOURS[index] }} />
                          {name}
                          <b>{cityShare[index]}%</b>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {page === 1 && (
                <div className="tile skyline">
                  <p className="figure">
                    <span>
                      {DAYS[spot.day]}, {spot.hour + 8}:00
                    </span>
                    <small>{slot ? `${spotCount} orders` : `busiest hour, ${spotCount} orders`}</small>
                  </p>
                  <canvas ref={skylineRef} data-drag="" role="img" aria-label={`Orders by weekday and hour. ${DAYS[facts.peak.day]} at ${facts.peak.hour + 8}:00 is the busiest.`} />
                </div>
              )}

              {page === 2 && (
                <>
                  <div className="paper-stage" onPointerMove={tilt} onPointerLeave={() => gsap.to(paperRef.current, { rotationX: 0, rotationY: 0, duration: 0.7, ease: "power2.out" })}>
                    <div ref={paperRef} className="paper">
                      <h4>{MONTHS[month]}</h4>
                      <p className="paper-money">
                        {euro(facts.months[month])}
                        {month > 0 && <b>{change >= 0 ? `+${change}` : change}%</b>}
                      </p>
                      <div className="paper-days" role="img" aria-label={`Sales for each day of ${MONTHS[month]}`}>
                        {reportDays.map((value, index) => (
                          <i key={index} data-weekend={weekdayOf(month, index + 1) > 4} style={{ height: grown ? `${Math.max(4, (value / Math.max(...reportDays)) * 100)}%` : "0%", transitionDelay: `${index * 10}ms` }} />
                        ))}
                      </div>
                      <div className="paper-split">
                        {ITEMS.map((item, index) => (
                          <span key={item} style={{ flexGrow: reportItems[index] }}>
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="report-side">
                    <div className="report-months" role="group" aria-label="Month">
                      {MONTHS.map((name, index) => (
                        <button key={name} type="button" aria-pressed={month === index} aria-label={name} onClick={() => flip(index)}>
                          <i style={{ height: `${(facts.months[index] / Math.max(...facts.months)) * 100}%` }} />
                          <span>{name.slice(0, 3)}</span>
                        </button>
                      ))}
                    </div>
                    <button type="button" className="report-get" onClick={download}>
                      Download report
                    </button>
                  </div>
                </>
              )}

              {page === 3 && (
                <>
                  <div className="tile answer" aria-live="polite" aria-busy={thinking}>
                    {thinking ? (
                      <div className="thinking" role="status" aria-label="Thinking">
                        {Array.from({ length: 25 }, (_, index) => (
                          <i key={index} style={{ animationDelay: `${((index % 5) + Math.floor(index / 5)) * 70}ms` }} />
                        ))}
                      </div>
                    ) : (
                      <>
                        <p className="figure">
                          <span>{answer.big}</span>
                          <small>{answer.small}</small>
                        </p>
                        <div className="answer-bars" key={question}>
                          {answer.bars.map((bar, index) => (
                            <div key={bar.label}>
                              <span className="column">
                                <i data-kind={bar.kind} style={{ height: grown ? `${(bar.value / tallest) * 100}%` : "0%", transitionDelay: `${index * 60}ms` }} />
                              </span>
                              <span>{bar.label}</span>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                  <div className="questions" role="group" aria-label="Questions">
                    {QUESTIONS.map((text, index) => (
                      <button key={text} type="button" aria-pressed={question === index} onClick={() => ask(index)}>
                        {text}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
      <div className="work-core" aria-hidden="true">
        <div ref={coreRef} />
      </div>
      <canvas ref={flightRef} className="work-flight" aria-hidden="true" />
    </section>
  );
}
