const http = require("node:http");
const { readFile } = require("node:fs/promises");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const files = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/index.html", ["index.html", "text/html; charset=utf-8"]],
  ["/styles.css", ["styles.css", "text/css; charset=utf-8"]],
  ["/app.js", ["app.js", "text/javascript; charset=utf-8"]]
]);
const server = http.createServer(async (request, response) => {
  const pathname = new URL(request.url, "http://127.0.0.1").pathname;
  const entry = files.get(pathname);
  if (!entry || request.method !== "GET") {
    response.writeHead(404);
    response.end("Not found");
    return;
  }

  try {
    const body = await readFile(path.join(root, entry[0]));
    response.writeHead(200, {
      "Content-Type": entry[1],
      "X-Content-Type-Options": "nosniff"
    });
    response.end(body);
  } catch {
    response.writeHead(500);
    response.end("Unable to read project file");
  }
});

server.listen(4173, "127.0.0.1");
