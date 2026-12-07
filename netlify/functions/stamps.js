/* Permanent home of the advent stamp board.
 *
 *   GET  /api/stamps  ->  { ok:true, state:{ v:2, p1:{...}, p2:{...},
 *                                            ratings:{...}, rt:{...} } }
 *   POST /api/stamps  ->  same body as GET, after merging the save in
 *
 * The stamps live in p1/p2 exactly as before. The jam review book adds two
 * more fields beside them: ratings (day -> { red:0.5..5, green:0.5..5 }, in
 * half-star steps) and rt (day -> { red:ms, green:ms }, when each score was
 * set). They are merged with the same later-wins rule as a stamp day, so an
 * old copy on a phone can never wipe a score the other phone gave. A GET
 * answer for a board with no scores yet simply leaves both fields empty.
 *
 * The board is one blob in Netlify Blobs (site-wide store, so it survives
 * every deploy). Each day keeps the moment it was last changed, and a save is
 * merged into the saved board day by day: whoever changed a day later wins,
 * and a day only one side knows about is kept. That is the same rule the two
 * phones use on ntfy, so a phone saving an old copy can never wipe a stamp
 * the other phone pressed.
 */
const { getStore, connectLambda } = require("@netlify/blobs");

const DAYS = 24;
const STORE = "advent-stamp";
const KEY = "board-v1";
const MAX_BODY = 64 * 1024;
const DAY_MS = 24 * 60 * 60 * 1000;

/* Lambda-compatibility handlers are not given the Blobs credentials by the
 * runtime, so the event carries them in and connectLambda loads them. It has
 * to happen inside the request and before the store is opened. */
function store() {
  /* the Lambda compatibility environment has no uncachedEdgeURL, so the store
     is opened with the default consistency rather than "strong" */
  return getStore(STORE);
}

function empty() {
  return { v: 2, p1: {}, p2: {}, ratings: {}, rt: {}, updated: 0 };
}

/* a score is half a star at a time (0.5, 1, 1.5, ... 5); anything else
 * means "no score" */
function scoreOf(v) {
  const n = Math.round(Number(v) * 2) / 2;
  return (isFinite(n) && n >= 0.5 && n <= 5) ? n : 0;
}
function timeOf(v, now) {
  let t = Math.floor(Number(v));
  if (!isFinite(t) || t < 0) t = 0;
  /* a phone whose clock is far ahead must not freeze a score for years */
  if (t > now + DAY_MS) t = now;
  return t;
}
function dayKey(k) {
  const day = Number(k);
  if (!(day >= 1 && day <= DAYS) || String(day) !== String(k).trim()) return 0;
  return day;
}

/* only the days 1..24 of the two people, each as {o:0|1, t:ms} */
function clean(raw) {
  const out = empty();
  const now = Date.now();
  if (!raw || typeof raw !== "object") return out;
  for (const p of ["p1", "p2"]) {
    const src = raw[p];
    if (!src || typeof src !== "object") continue;
    for (const k of Object.keys(src)) {
      const day = Number(k);
      if (!(day >= 1 && day <= DAYS) || String(day) !== String(k).trim()) continue;
      const e = src[k] || {};
      const o = (e.o === 1 || e.o === true || e.o === "1") ? 1 : 0;
      let t = Number(e.t);
      if (!isFinite(t) || t < 0) t = 0;
      t = Math.floor(t);
      /* a phone whose clock is far ahead must not freeze a day for years */
      if (t > now + DAY_MS) t = now;
      out[p][day] = { o: o, t: t };
    }
  }
  /* the book's scores, and the moment each one was set */
  const rs = (raw.ratings && typeof raw.ratings === "object") ? raw.ratings : {};
  const rt = (raw.rt && typeof raw.rt === "object") ? raw.rt : {};
  const rateDays = {};
  for (const k in rs) rateDays[k] = 1;
  for (const k in rt) rateDays[k] = 1;
  for (const k in rateDays) {
    const day = dayKey(k);
    if (!day) continue;
    const rv = (rs[k] && typeof rs[k] === "object") ? rs[k] : {};
    const tv = (rt[k] && typeof rt[k] === "object") ? rt[k] : {};
    for (const p of ["red", "green"]) {
      const v = scoreOf(rv[p]);
      const t = timeOf(tv[p], now);
      if (v > 0) {
        if (!out.ratings[day]) out.ratings[day] = {};
        out.ratings[day][p] = v;
      }
      if (t > 0) {
        if (!out.rt[day]) out.rt[day] = {};
        out.rt[day][p] = t;
      }
    }
  }

  const u = Number(raw.updated);
  out.updated = (isFinite(u) && u > 0) ? Math.floor(u) : 0;
  return out;
}

function merge(base, incoming) {
  const out = empty();
  out.updated = Math.max(base.updated || 0, incoming.updated || 0);
  for (const p of ["p1", "p2"]) {
    const days = {};
    for (const k in base[p]) days[k] = 1;
    for (const k in incoming[p]) days[k] = 1;
    for (const k in days) {
      const a = base[p][k];
      const b = incoming[p][k];
      if (!a) { out[p][k] = { o: b.o, t: b.t }; continue; }
      if (!b) { out[p][k] = { o: a.o, t: a.t }; continue; }
      if (b.t > a.t) out[p][k] = { o: b.o, t: b.t };
      /* same moment on both sides: a pressed stamp is never dropped */
      else if (b.t === a.t && b.o === 1 && a.o === 0) out[p][k] = { o: 1, t: a.t };
      else out[p][k] = { o: a.o, t: a.t };
    }
  }

  /* the book: a score is merged per day and per person, the later one wins,
     and a score only one phone knows about is kept */
  const days = {};
  for (const k in base.ratings) days[k] = 1;
  for (const k in base.rt) days[k] = 1;
  for (const k in incoming.ratings) days[k] = 1;
  for (const k in incoming.rt) days[k] = 1;
  for (const k in days) {
    for (const p of ["red", "green"]) {
      const aV = (base.ratings[k] && base.ratings[k][p]) || 0;
      const aT = (base.rt[k] && base.rt[k][p]) || 0;
      const bV = (incoming.ratings[k] && incoming.ratings[k][p]) || 0;
      const bT = (incoming.rt[k] && incoming.rt[k][p]) || 0;
      let v, t;
      if (bT > aT) { v = bV; t = bT; }
      else if (aT > bT) { v = aV; t = aT; }
      /* same moment on both sides: a score is never dropped for a blank */
      else if (bV > 0 && aV === 0) { v = bV; t = aT; }
      else { v = aV; t = aT; }
      if (v > 0) {
        if (!out.ratings[k]) out.ratings[k] = {};
        out.ratings[k][p] = v;
      }
      if (t > 0) {
        if (!out.rt[k]) out.rt[k] = {};
        out.rt[k][p] = t;
      }
    }
  }
  return out;
}

function reply(statusCode, body) {
  return {
    statusCode: statusCode,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    },
    body: JSON.stringify(body)
  };
}

exports.handler = async function (event) {
  const method = (event.httpMethod || "GET").toUpperCase();
  if (method === "OPTIONS") {
    return { statusCode: 204, headers: reply(204, {}).headers, body: "" };
  }
  if (method !== "GET" && method !== "POST") {
    return reply(405, { ok: false, error: "method not allowed" });
  }

  try {
    connectLambda(event);
  } catch (e) {}

  try {
    const s = store();

    if (method === "GET") {
      const entry = await s.getWithMetadata(KEY, { type: "json" });
      return reply(200, { ok: true, state: entry ? clean(entry.data) : empty() });
    }

    let raw = event.body || "{}";
    if (event.isBase64Encoded) raw = Buffer.from(raw, "base64").toString("utf8");
    if (raw.length > MAX_BODY) return reply(413, { ok: false, error: "too large" });

    let incoming;
    try {
      incoming = clean(JSON.parse(raw));
    } catch (e) {
      return reply(400, { ok: false, error: "bad json" });
    }
    incoming.updated = Math.max(incoming.updated || 0, Date.now());

    /* merge-and-save, and if another phone saved in between, read again and
       merge into that instead (a few tries is plenty for two people) */
    let merged = incoming;
    for (let i = 0; i < 6; i++) {
      const entry = await s.getWithMetadata(KEY, { type: "json" });
      merged = merge(entry ? clean(entry.data) : empty(), incoming);
      merged.updated = Math.max(merged.updated, Date.now());
      let res;
      if (entry && entry.etag) {
        res = await s.set(KEY, JSON.stringify(merged), { onlyIfMatch: entry.etag });
      } else {
        res = await s.set(KEY, JSON.stringify(merged), { onlyIfNew: true });
      }
      if (!res || res.modified !== false) break;
    }
    return reply(200, { ok: true, state: merged });
  } catch (err) {
    return reply(500, { ok: false, error: String((err && err.message) || err) });
  }
};
