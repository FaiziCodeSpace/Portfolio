import nodemailer from "nodemailer";

export const runtime = "nodejs";

const INBOX = "faizanwebdev1@gmail.com";
const LIMIT = 5;
const WINDOW = 10 * 60 * 1000;
const visits = new Map<string, number[]>();

const clean = (value: unknown, most: number) => (typeof value === "string" ? value.trim().slice(0, most) : "");
const line = (value: unknown, most: number) => clean(value, most).replace(/[\r\n]+/g, " ");

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "bad" }, { status: 400 });
  }
  if (!body || typeof body !== "object") return Response.json({ error: "bad" }, { status: 400 });
  if (clean(body.company, 200)) return Response.json({ ok: true });

  const name = line(body.name, 80);
  const need = line(body.need, 60);
  const email = line(body.email, 160);
  const message = clean(body.message, 4000);
  const visitorBot = line(body.bot, 200);
  if (!name || !need || !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email)) return Response.json({ error: "fields" }, { status: 400 });

  const from = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const now = Date.now();
  if (visits.size > 500) visits.clear();
  const recent = (visits.get(from) ?? []).filter((time) => now - time < WINDOW);
  if (recent.length >= LIMIT) return Response.json({ error: "slow" }, { status: 429 });
  visits.set(from, recent.concat(now));

  const { GMAIL_USER: user, GMAIL_APP_PASSWORD: pass } = process.env;
  if (!user || !pass) return Response.json({ error: "setup" }, { status: 503 });

  try {
    const post = nodemailer.createTransport({ service: "gmail", auth: { user, pass }, connectionTimeout: 8000, socketTimeout: 10000 });
    await post.sendMail({
      from: { name: "Portfolio bot", address: user },
      to: INBOX,
      replyTo: { name, address: email },
      subject: `${name} needs: ${need}`,
      text: [`Name: ${name}`, `Needs: ${need}`, `Email: ${email}`, "", message || "(no message)", "", visitorBot && `Their bot: ${visitorBot}`].join("\n"),
    });
    return Response.json({ ok: true });
  } catch (error) {
    console.error("contact mail failed", error instanceof Error ? error.message : error);
    return Response.json({ error: "mail" }, { status: 502 });
  }
}
