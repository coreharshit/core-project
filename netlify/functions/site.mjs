import { getStore } from "@netlify/blobs";
import { checkAuth } from "../lib/auth.mjs";

const s = (v, n) => String(v ?? "").slice(0, n);
const url = (v) => (/^https:\/\//.test(v) ? s(v, 300) : "");

export default async (req, context) => {
  const store = getStore("site");

  if (req.method === "GET") {
    const data = await store.get("data", { type: "json" });
    return Response.json(data || {}, { headers: { "cache-control": "no-store" } });
  }

  if (req.method === "POST") {
    const denied = await checkAuth(req, context);
    if (denied) return denied;
    let b;
    try { b = await req.json(); } catch { return new Response("Bad JSON", { status: 400 }); }
    const clean = {
      name: s(b.name, 80) || "My name",
      site: s(b.site, 80) || "Core Project",
      tagline: s(b.tagline, 200),
      github: url(b.github),
      team: (Array.isArray(b.team) ? b.team : []).slice(0, 50)
        .map((m) => ({ name: s(m.name, 80), role: s(m.role, 80) })).filter((m) => m.name),
      apps: (Array.isArray(b.apps) ? b.apps : []).slice(0, 100)
        .map((a) => ({
          title: s(a.title, 80), desc: s(a.desc, 300), url: url(a.url),
          file: a.file && /^[a-f0-9-]{36}$/.test(a.file.id || "")
            ? { id: a.file.id, name: s(a.file.name, 120), size: Number(a.file.size) || 0 } : null,
        })).filter((a) => a.title),
    };
    await store.setJSON("data", clean);
    const keep = new Set(clean.apps.map((a) => a.file && a.file.id).filter(Boolean));
    const files = getStore("files");
    const { blobs } = await files.list();
    for (const f of blobs) if (!keep.has(f.key)) await files.delete(f.key);
    return Response.json({ ok: true });
  }

  return new Response("Method not allowed", { status: 405 });
};

export const config = { path: "/api/site" };
