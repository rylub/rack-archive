// Stands in for Supabase Storage in the browser tests: keeps files in memory, on this computer only.
// Covers just what the app and the tests use. Started by playwright.config.ts.
import { createServer } from "node:http";

const PUBLIC_BUCKET = "piece-photos";
const files = new Map(); // "bucket/path" -> { data, type }

const readBody = async (req) => {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks);
};

/** The file in an upload, which supabase-js sends either as a form or as the bare file. */
async function uploaded(req, body) {
  const type = req.headers["content-type"] ?? "application/octet-stream";
  if (!type.startsWith("multipart/form-data")) return { data: body, type };
  const form = await new Response(body, { headers: { "content-type": type } }).formData();
  const file = [...form.values()].find((v) => typeof v !== "string");
  return { data: Buffer.from(await file.arrayBuffer()), type: file.type };
}

async function handle(req, res) {
  const json = (value, status = 200) => {
    res.writeHead(status, { "content-type": "application/json" });
    res.end(JSON.stringify(value));
  };
  const missing = () => json({ statusCode: "404", error: "not_found", message: "Object not found" }, 400);

  const path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  if (path === "/") return json({ ok: true });
  const body = await readBody(req);

  const list = /^\/storage\/v1\/object\/list\/([^/]+)$/.exec(path);
  if (list) {
    const { search = "" } = JSON.parse(body.toString());
    const names = [...files.keys()].filter((k) => k.startsWith(`${list[1]}/`)).map((k) => k.slice(list[1].length + 1));
    return json(names.filter((name) => name.includes(search)).map((name) => ({ name })));
  }

  const object = /^\/storage\/v1\/object\/(public\/)?(.+)$/.exec(path);
  if (!object) return json({ message: `The fake storage doesn't know ${req.method} ${path}` }, 501);
  const [, isPublic, key] = object;
  // Like the real thing, private files have no public address, and everything else needs the key.
  if (isPublic && !key.startsWith(`${PUBLIC_BUCKET}/`)) return missing();
  if (!isPublic && !req.headers.authorization) return json({ message: "No key" }, 400);

  if (req.method === "POST") {
    files.set(key, await uploaded(req, body));
    return json({ Key: key, Id: key });
  }
  if (req.method === "DELETE") {
    const { prefixes } = JSON.parse(body.toString());
    for (const name of prefixes) files.delete(`${key}/${name}`);
    return json(prefixes.map((name) => ({ name })));
  }
  const file = files.get(key);
  if (!file) return missing();
  res.writeHead(200, { "content-type": file.type });
  res.end(file.data);
}

createServer((req, res) => {
  handle(req, res).catch((e) => {
    console.error("fake storage:", e);
    if (!res.headersSent) res.writeHead(500);
    res.end();
  });
}).listen(Number(process.env.PORT), "localhost");
