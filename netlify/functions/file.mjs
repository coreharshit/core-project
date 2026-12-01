import { getStore } from "@netlify/blobs";
import { checkAuth } from "../lib/auth.mjs";

const MAX = 5 * 1024 * 1024; // Netlify functions accept up to ~6 MB per request

export default async (req, context) => {
  const store = getStore("files");

  if (req.method === "GET") {
    const id = new URL(req.url).searchParams.get("id") || "";
    if (!/^[a-f0-9-]{36}$/.test(id)) return new Response("Not found", { status: 404 });
    const r = await store.getWithMetadata(id, { type: "arrayBuffer" });
    if (!r) return new Response("Not found", { status: 404 });
    const name = (r.metadata && r.metadata.name) || "app";
    return new Response(r.data, {
      headers: {
        "content-type": "application/octet-stream",
        "content-disposition": `attachment; filename*=UTF-8''${encodeURIComponent(name)}`,
        "cache-control": "public, max-age=3600",
      },
    });
  }

  if (req.method === "POST") {
    const denied = await checkAuth(req, context);
    if (denied) return denied;
    const buf = await req.arrayBuffer();
    if (!buf.byteLength) return new Response("Empty", { status: 400 });
    if (buf.byteLength > MAX) return new Response("Too large", { status: 413 });
    const id = crypto.randomUUID();
    let name = "app";
    try { name = decodeURIComponent(req.headers.get("x-filename") || "app").slice(0, 120); } catch {}
    await store.set(id, buf, { metadata: { name } });
    return Response.json({ id, name, size: buf.byteLength });
  }

  return new Response("Method not allowed", { status: 405 });
};

export const config = { path: "/api/file" };
