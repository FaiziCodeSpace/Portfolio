"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";

type RawRow = { id: string; date: string; city: string; product: string; amount: string };
type Order = { id: string; month: number; day: number; city: string; product: string; amount: number };
type Fix = { from: string; to: string };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
const CITIES = ["Berlin", "Hamburg", "Munich"];
const PRODUCTS = ["Espresso beans", "Filter beans", "Grinders", "Mugs"];
const PER_BOX = 50;

const SPELLINGS: Record<string, string[]> = {
  Berlin: ["Berlin", "berlin ", "BERLIN", "Brelin"],
  Hamburg: ["Hamburg", "hambrug", "HH", "HAMBURG"],
  Munich: ["Munich", "München", "muenchen", "munich??"],
  "Espresso beans": ["Espresso beans", "espresso", "ESPRESSO BEANS", "expresso beans"],
  "Filter beans": ["Filter beans", "filter", "Filtr beans", "FILTER"],
  Grinders: ["Grinders", "grinder", "GRINDER ", "Grindr"],
  Mugs: ["Mugs", "mug", "MUGS", "muggs"],
};

const makeMess = (): RawRow[] => {
  let seed = 20260;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const pick = <T,>(list: T[]) => list[Math.floor(random() * list.length)];
  const rows: RawRow[] = [];
  const perMonth = [11, 13, 12, 16, 15, 19];
  const price: Record<string, number> = { "Espresso beans": 270, "Filter beans": 210, Grinders: 380, Mugs: 95 };
  let id = 1040;
  perMonth.forEach((count, month) => {
    for (let n = 0; n < count; n++) {
      const day = 1 + Math.floor(random() * 27);
      const product = pick(["Espresso beans", "Espresso beans", "Espresso beans", "Filter beans", "Filter beans", "Grinders", "Mugs"]);
      const city = pick(["Berlin", "Berlin", "Berlin", "Hamburg", "Hamburg", "Munich"]);
      const amount = Math.round((price[product] * (0.65 + random() * 0.8)) / 5) * 5;
      const two = (value: number) => String(value).padStart(2, "0");
      rows.push({
        id: `#${id++}`,
        date: pick([
          `2026-${two(month + 1)}-${two(day)}`,
          `${day}.${month + 1}.26`,
          `${MONTHS[month]} ${day}`,
          `${two(day)}/${two(month + 1)}/2026`,
          `${day} ${MONTHS[month].toLowerCase()}`,
        ]),
        city: pick(SPELLINGS[city]),
        product: pick(SPELLINGS[product]),
        amount: pick([`${amount}`, `€${amount}.00`, `${amount},00`, `${amount} eur`, `${amount}€`]),
      });
    }
  });
  for (let n = 0; n < 8; n++) rows.push({ ...pick(rows) });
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
  return { month: MONTHS.findIndex((name) => name.toLowerCase() === word), day: Number(raw.match(/\d+/)?.[0]) };
};

const tidyAmount = (raw: string) => Number(raw.replace(",", ".").replace(/[^\d.]/g, ""));

const cleanUp = (rows: RawRow[]) => {
  const orders = new Map<string, Order>();
  const fixes: Record<"dates" | "cities" | "products" | "amounts", Fix[]> = { dates: [], cities: [], products: [], amounts: [] };
  rows.forEach((row) => {
    if (orders.has(row.id)) return;
    const { month, day } = tidyDate(row.date);
    const order = { id: row.id, month, day, city: tidyName(row.city), product: tidyName(row.product), amount: tidyAmount(row.amount) };
    orders.set(row.id, order);
    const note = (list: Fix[], from: string, to: string) => {
      if (from !== to) list.push({ from, to });
    };
    note(fixes.dates, row.date, `${day} ${MONTHS[month]} 2026`);
    note(fixes.cities, row.city, order.city);
    note(fixes.products, row.product, order.product);
    note(fixes.amounts, row.amount, `€${order.amount}`);
  });
  return { orders: [...orders.values()], fixes, repeats: rows.length - orders.size };
};

const euro = (value: number) => `€${Math.round(value).toLocaleString("en-US")}`;
const short = (value: number) => (value >= 1000 ? `€${(value / 1000).toFixed(1)}k` : `€${Math.round(value)}`);

export default function MessDemo({ revealed }: { revealed: boolean }) {
  const sheetRef = useRef<HTMLButtonElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const flightRef = useRef<HTMLCanvasElement>(null);
  const cardSpot = useRef({ left: 0, top: 0, width: 0, height: 0 });
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const unlock = useRef(() => {});
  const [stage, setStage] = useState<"idle" | "flying" | "open">("idle");
  const [city, setCity] = useState("All");
  const [month, setMonth] = useState(-1);

  const { rows, orders, fixes, repeats, boxesHigh } = useMemo(() => {
    const mess = makeMess();
    const result = cleanUp(mess);
    const totals = MONTHS.map((_, index) => result.orders.filter((o) => o.month === index).reduce((sum, o) => sum + o.amount, 0));
    return { rows: mess, ...result, boxesHigh: Math.ceil(Math.round(Math.max(...totals) / PER_BOX) / 5) };
  }, []);

  const inCity = orders.filter((order) => city === "All" || order.city === city);
  const inView = inCity.filter((order) => month < 0 || order.month === month);
  const byMonth = MONTHS.map((_, index) => inCity.filter((o) => o.month === index).reduce((sum, o) => sum + o.amount, 0));
  const byProduct = PRODUCTS.map((name) => ({
    name,
    total: inView.filter((o) => o.product === name).reduce((sum, o) => sum + o.amount, 0),
  }));
  const topProduct = Math.max(1, ...byProduct.map((item) => item.total));
  const revenue = inView.reduce((sum, order) => sum + order.amount, 0);
  const samples = [
    fixes.dates.find((fix) => fix.from.includes("."))!,
    fixes.cities.find((fix) => fix.from === "hambrug") ?? fixes.cities[0],
    fixes.products.find((fix) => fix.from === "expresso beans") ?? fixes.products[0],
    fixes.amounts.find((fix) => fix.from.includes("eur"))!,
  ];

  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    if (!revealed) {
      gsap.set(sheet, { autoAlpha: 0 });
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap.set(sheet, { autoAlpha: 1 });
      return;
    }
    const line = gsap
      .timeline({ delay: 4 })
      .fromTo(
        sheet,
        { autoAlpha: 0, x: 170, y: 70, scale: 0.25, rotation: 24 },
        { autoAlpha: 1, x: 0, y: 0, scale: 1, rotation: -4, duration: 0.85, ease: "back.out(1.6)" },
      )
      .fromTo(
        sheet.querySelector(".sheet-line"),
        { opacity: 0, scale: 0.7, y: 12 },
        { opacity: 1, scale: 1, y: 0, duration: 0.45, ease: "back.out(2)" },
        "-=0.15",
      )
      .call(() => window.dispatchEvent(new Event("bot:cheer")), undefined, 0);
    return () => {
      line.kill();
    };
  }, [revealed]);

  const open = () => {
    const card = sheetRef.current?.querySelector(".sheet-card");
    if (!card || stage !== "idle") return;
    cardSpot.current = card.getBoundingClientRect();
    const page = document.documentElement;
    const others = Array.from(document.querySelectorAll<HTMLElement>("main, .nav"));
    const overflow = page.style.overflow;
    page.style.setProperty("--scrollbar", `${window.innerWidth - page.clientWidth}px`);
    page.style.overflow = "hidden";
    others.forEach((element) => (element.inert = true));
    unlock.current = () => {
      page.style.overflow = overflow;
      page.style.removeProperty("--scrollbar");
      others.forEach((element) => (element.inert = false));
      unlock.current = () => {};
    };
    setCity("All");
    setMonth(-1);
    setStage("flying");
  };

  const close = (target?: string) => {
    timeline.current?.kill();
    const finish = () => {
      unlock.current();
      setStage("idle");
      gsap.set(sheetRef.current, { autoAlpha: 1, x: 0, y: 0, scale: 1, rotation: -4 });
      if (target) document.getElementById(target)?.scrollIntoView();
      else sheetRef.current?.focus({ preventScroll: true });
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) finish();
    else gsap.to(overlayRef.current, { opacity: 0, duration: 0.25, ease: "sine.out", onComplete: finish });
  };

  useEffect(() => () => unlock.current(), []);

  useEffect(() => {
    if (stage === "idle") return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useLayoutEffect(() => {
    if (stage !== "flying") return;
    const overlay = overlayRef.current;
    const panel = panelRef.current;
    const canvas = flightRef.current;
    const pen = canvas?.getContext("2d");
    if (!overlay || !panel || !canvas || !pen) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStage("open");
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const wide = window.innerWidth;
    const high = window.innerHeight;
    canvas.width = wide * dpr;
    canvas.height = high * dpr;
    pen.scale(dpr, dpr);

    const card = cardSpot.current;
    const area = panel.getBoundingClientRect();
    const units = Array.from(panel.querySelectorAll<HTMLElement>(".unit:not(.unit-off)"));
    const paper = [255, 255, 255];
    const amber = [254, 175, 58];
    const ink = [23, 21, 18];
    const starts = [paper, paper, amber, [214, 210, 202], [40, 36, 30]];

    type Bit = {
      x0: number; y0: number; x1: number; y1: number; x2: number; y2: number;
      s0: number; w: number; h: number; turn: number; delay: number; time: number;
      from: number[]; to: number[]; tile: boolean;
    };
    const bits: Bit[] = [];
    const launch = (x2: number, y2: number, w: number, h: number, delay: number, time: number, from: number[], to: number[], tile: boolean) => {
      const x0 = card.left + Math.random() * card.width;
      const y0 = card.top + Math.random() * card.height;
      const angle = Math.random() * Math.PI * 2;
      const far = 0.25 + Math.random() * 0.75;
      bits.push({
        x0, y0, x2, y2, w, h, delay, time, from, to, tile,
        x1: wide * 0.5 + Math.cos(angle) * wide * 0.42 * far,
        y1: high * 0.42 + Math.sin(angle) * high * 0.5 * far,
        s0: 4 + Math.random() * 6,
        turn: (Math.random() - 0.5) * 9,
      });
    };

    const visibleHeight = Math.min(area.height, high - area.top + 40);
    const across = Math.ceil(area.width / 34);
    const down = Math.ceil(visibleHeight / 34);
    const tileW = area.width / across;
    const tileH = visibleHeight / down;
    for (let row = 0; row < down; row++) {
      for (let col = 0; col < across; col++) {
        const order = 1 - col / across;
        launch(
          area.left + (col + 0.5) * tileW, area.top + (row + 0.5) * tileH, tileW + 0.6, tileH + 0.6,
          0.2 + order * 0.3 + Math.random() * 0.25, 1.05, starts[Math.floor(Math.random() * starts.length)], ink, true,
        );
      }
    }
    units.forEach((unit, index) => {
      const spot = unit.getBoundingClientRect();
      if (spot.top > high + 40) return;
      launch(
        spot.left + spot.width / 2, spot.top + spot.height / 2, spot.width, spot.height,
        0.75 + (index / units.length) * 0.65 + Math.random() * 0.12, 1.05, amber, amber, false,
      );
    });

    const clock = { now: 0 };
    let panelIn = false;
    const paint = () => {
      pen.clearRect(0, 0, wide, high);
      const pass = (tile: boolean) => {
        bits.forEach((bit) => {
          if (bit.tile !== tile) return;
          const raw = Math.max(0, Math.min(1, (clock.now - bit.delay) / bit.time));
          if (raw <= 0) return;
          const t = raw < 0.5 ? 4 * raw ** 3 : 1 - (-2 * raw + 2) ** 3 / 2;
          const back = 1 - t;
          const x = back * back * bit.x0 + 2 * back * t * bit.x1 + t * t * bit.x2;
          const y = back * back * bit.y0 + 2 * back * t * bit.y1 + t * t * bit.y2;
          const grow = tile ? t ** 4 : t;
          const w = bit.s0 + (bit.w - bit.s0) * grow;
          const h = bit.s0 + (bit.h - bit.s0) * grow;
          const tint = tile ? t ** 3 : t;
          const c = bit.from.map((value, i) => Math.round(value + (bit.to[i] - value) * tint));
          pen.fillStyle = `rgb(${c[0]} ${c[1]} ${c[2]})`;
          if (raw === 1) {
            pen.fillRect(x - w / 2, y - h / 2, w, h);
            return;
          }
          pen.save();
          pen.translate(x, y);
          pen.rotate(bit.turn * back);
          pen.fillRect(-w / 2, -h / 2, w, h);
          pen.restore();
        });
      };
      if (!panelIn) pass(true);
      pass(false);
    };

    const pieces = panel.querySelectorAll(".piece");
    const empties = panel.querySelectorAll(".unit-off");
    const sheet = sheetRef.current;
    const line = gsap.timeline({
      onComplete: () => {
        pen.clearRect(0, 0, wide, high);
        setStage("open");
      },
    });
    timeline.current = line;
    line
      .set(panel, { opacity: 0 })
      .set([...units, ...empties], { opacity: 0 })
      .set(pieces, { opacity: 0, y: 14 })
      .fromTo(overlay, { opacity: 0 }, { opacity: 1, duration: 0.45, ease: "sine.inOut" }, 0.3)
      .to(sheet, { rotation: 3, duration: 0.07, yoyo: true, repeat: 2, ease: "sine.inOut" }, 0)
      .to(sheet, { autoAlpha: 0, scale: 0.9, duration: 0.18, ease: "sine.in" }, 0.22)
      .to(clock, { now: 2.6, duration: 2.6, ease: "none", onUpdate: paint }, 0)
      .call(() => {
        panelIn = true;
        panel.style.opacity = "1";
      }, undefined, 1.82)
      .to(pieces, { opacity: 1, y: 0, duration: 0.45, stagger: 0.07, ease: "power2.out" }, 1.85)
      .to(empties, { opacity: 1, duration: 0.4 }, 2.1)
      .set(units, { opacity: 1 }, 2.6);
    return () => {
      line.kill();
    };
  }, [stage]);

  useEffect(() => {
    if (stage !== "open") return;
    gsap.set([overlayRef.current, panelRef.current], { opacity: 1 });
    headingRef.current?.focus({ preventScroll: true });
    window.dispatchEvent(new Event("bot:cheer"));
  }, [stage]);

  return (
    <>
      <button
        ref={sheetRef}
        type="button"
        className="sheet"
        onClick={open}
        aria-label="Got a mess like this? Give it to me. Clean it up: turn this messy spreadsheet into a dashboard"
      >
        <span className="sheet-line">Got a mess like this? Give it to me.</span>
        <span className="sheet-card" aria-hidden="true">
          <span className="sheet-title">orders_FINAL_v7_REAL.xlsx</span>
          <span className="sheet-grid">
            {rows.slice(3, 8).map((row, index) => (
              <span key={index} className="sheet-row">
                <span>{row.date}</span>
                <span>{index === 3 ? "#REF!" : row.city}</span>
                <span>{row.product}</span>
                <span>{index === 1 ? "####" : row.amount}</span>
              </span>
            ))}
          </span>
          <span className="sheet-action">Clean it up</span>
        </span>
      </button>

      {stage !== "idle" &&
        createPortal(
          <>
            <div ref={overlayRef} className="demo" role="dialog" aria-modal="true" aria-labelledby="demo-title">
              <div className="demo-layout">
                <div ref={panelRef} className="panel">
                  <header className="panel-head piece">
                    <div>
                      <h2 id="demo-title" ref={headingRef} tabIndex={-1}>
                        Coffee shop orders
                      </h2>
                      <p>Sample data, January to June 2026</p>
                    </div>
                    <div className="chips" role="group" aria-label="City">
                      {["All", ...CITIES].map((name) => (
                        <button key={name} type="button" aria-pressed={city === name} onClick={() => setCity(name)}>
                          {name}
                        </button>
                      ))}
                    </div>
                  </header>

                  <dl className="figures piece" aria-live="polite">
                    <div>
                      <dt>Revenue{month >= 0 ? `, ${MONTHS[month]}` : ""}</dt>
                      <dd>{euro(revenue)}</dd>
                    </div>
                    <div>
                      <dt>Orders</dt>
                      <dd>{inView.length}</dd>
                    </div>
                    <div>
                      <dt>Average order</dt>
                      <dd>{inView.length ? euro(revenue / inView.length) : "€0"}</dd>
                    </div>
                  </dl>

                  <section className="chart" aria-label="Revenue by month">
                    <div className="panel-label piece">
                      <h3>Revenue by month</h3>
                      <p>Each box is €{PER_BOX}</p>
                    </div>
                    <div className="months" style={{ "--rows": boxesHigh } as React.CSSProperties}>
                      {MONTHS.map((name, index) => (
                        <button
                          key={name}
                          type="button"
                          className="month"
                          aria-pressed={month === index}
                          aria-label={`${name}, ${euro(byMonth[index])}`}
                          data-dim={month >= 0 && month !== index}
                          onClick={() => setMonth(month === index ? -1 : index)}
                        >
                          <span className="units">
                            {Array.from({ length: boxesHigh * 5 }, (_, box) => (
                              <span
                                key={box}
                                className={box < Math.round(byMonth[index] / PER_BOX) ? "unit" : "unit unit-off"}
                                style={{ transitionDelay: `${box * 2}ms` }}
                              />
                            ))}
                          </span>
                          <span className="month-value piece">{short(byMonth[index])}</span>
                          <span className="month-name piece">{name}</span>
                        </button>
                      ))}
                    </div>
                  </section>

                  <section className="products piece" aria-label="Best sellers">
                    <div className="panel-label">
                      <h3>Best sellers</h3>
                    </div>
                    <ul>
                      {byProduct.map((item) => (
                        <li key={item.name}>
                          <span>{item.name}</span>
                          <span>{euro(item.total)}</span>
                          <i style={{ transform: `scaleX(${item.total / topProduct})` }} />
                        </li>
                      ))}
                    </ul>
                  </section>

                  <section className="fixes piece" aria-label="What got fixed">
                    <div className="panel-label">
                      <h3>What got fixed</h3>
                    </div>
                    <ul>
                      {samples.map((fix) => (
                        <li key={fix.from}>
                          <s>{fix.from}</s>
                          <span>{fix.to}</span>
                        </li>
                      ))}
                    </ul>
                    <p>
                      {rows.length} messy rows became {orders.length} clean orders. {repeats} repeats removed.
                    </p>
                  </section>
                </div>

                <aside className="demo-side" data-in={stage === "open"}>
                  <button type="button" className="demo-close" onClick={() => close()}>
                    Close
                  </button>
                  <div className="demo-talk">
                    <p>That took 3 seconds. Imagine what Faizi does in a week.</p>
                    <button type="button" className="button" onClick={() => close("contact")}>
                      Let&rsquo;s talk
                    </button>
                  </div>
                </aside>
              </div>
            </div>
            <canvas ref={flightRef} className="demo-flight" aria-hidden="true" />
          </>,
          document.body,
        )}
    </>
  );
}
