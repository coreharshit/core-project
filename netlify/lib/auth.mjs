import { getStore } from "@netlify/blobs";
import { createHash, timingSafeEqual } from "node:crypto";

const MAX_TRIES = 5;          // wrong passwords allowed...
const WINDOW = 15 * 60 * 1000; // ...within 15 minutes
const LOCK = 15 * 60 * 1000;   // then locked for 15 minutes

const sha = (s) => createHash("sha256").update(String(s)).digest();

// Returns null if the admin password is correct, otherwise a Response to send back.
export async function checkAuth(req, context) {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) return new Response("Server not configured", { status: 500 });

  const ip = (context && context.ip) || req.headers.get("x-nf-client-connection-ip") || "unknown";
  const id = sha(ip).toString("hex").slice(0, 32);
  const store = getStore({ name: "auth", consistency: "strong" });
  const now = Date.now();
  let rec = (await store.get(id, { type: "json" })) || { count: 0, first: now, until: 0 };

  if (rec.until > now) {
    return new Response("Too many attempts. Try again later.", {
      status: 429,
      headers: { "retry-after": String(Math.ceil((rec.until - now) / 1000)) },
    });
  }

  const ok = timingSafeEqual(sha(req.headers.get("x-admin-key") || ""), sha(pw));
  if (ok) {
    if (rec.count) await store.delete(id);
    return null;
  }

  if (now - rec.first > WINDOW) rec = { count: 0, first: now, until: 0 };
  rec.count += 1;
  if (rec.count >= MAX_TRIES) rec.until = now + LOCK;
  await store.setJSON(id, rec);
  return new Response("Unauthorized", { status: 401 });
}
