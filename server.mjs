const endpoint = "http://127.0.0.1:11434/api/";
async function local(path, options = {}) {
  const response = await fetch(endpoint + path, {
    ...options,
    redirect: "error",
    signal: AbortSignal.timeout(path === "tags" ? 4000 : 120000),
  });
  if (!response.ok) throw Error();
  return response.json();
}
async function models() {
  return (await local("tags")).models
    .filter((m) => !m.remote_model && !m.remote_host && !m.name.includes("cloud"))
    .map((m) => m.name);
}
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
const files = {
  "/": ["index.html", "text/html"],
  "/app.js": ["app.js", "text/javascript"],
  "/style.css": ["style.css", "text/css"],
};
const port = Number(process.env.PORT || 8080);
createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const { pathname, searchParams } = new URL(req.url, "http://localhost");
  const end = (value, status = 200) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(value));
  };
  try {
    if (Object.hasOwn(files, pathname) && req.method === "GET") {
      const [file, type] = files[pathname];
      res.setHeader("Content-Type", type + "; charset=utf-8");
      return res.end(readFileSync(new URL(file, import.meta.url)));
    }
    if (
      !["localhost:" + port, "127.0.0.1:" + port].includes(req.headers.host) ||
      (req.headers.origin && req.headers.origin !== "http://" + req.headers.host)
    )
      return end("Forbidden", 403);
    if (pathname === "/models") {
      try {
        return end(await models());
      } catch {
        return end([], 503);
      }
    }
    if (pathname === "/chat" && req.method === "POST") {
      if (req.headers["content-type"] !== "application/json") return end("Expected JSON", 415);
      let data = "";
      req.setEncoding("utf8");
      for await (const part of req) {
        data += part;
        if (data.length > 100000) return end("Too long", 413);
      }
      const { model, messages } = JSON.parse(data);
      if (
        !Array.isArray(messages) ||
        !messages.length ||
        messages.length > 12 ||
        messages.some(
          (m) => !["user", "assistant"].includes(m.role) || typeof m.content !== "string",
        )
      )
        return end("Invalid messages", 400);
      try {
        if (!(await models()).includes(model)) return end("Missing model", 400);
        const reply = await local("chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model,
            messages: messages.map(({ role, content }) => ({
              role,
              content: content.slice(0, 6000),
            })),
            stream: false,
          }),
        });
        return end(reply.message.content);
      } catch {
        return end("Ollama unavailable", 503);
      }
    }
    end("Missing route", 404);
  } catch {
    end("Request failed", 400);
  }
}).listen(port, "127.0.0.1", () => console.log("Open http://127.0.0.1:" + port));
