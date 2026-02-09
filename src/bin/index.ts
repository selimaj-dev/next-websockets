#!/usr/bin/env node

import clc from "cli-color";
import { createServer, IncomingMessage } from "http";
import next from "next";
import path from "path";
import { pathToFileURL } from "url";
import { WebSocketServer, WebSocket } from "ws";
import { NextWebsocketConfig } from "..";
import { Readable } from "stream";

const dev = process.env.NODE_ENV !== "production";
const app = next({ dev });
const handle = app.getRequestHandler();

const config = await loadOptionalConfig();

app.prepare().then(() => {
  const server = createServer((req, res) => {
    handle(req, res);
  });

  const wss = new WebSocketServer({ noServer: true });

  // Request
  server.on("request", (req) => {
    if (!req.url || !req.method) return;

    config?.app.emit(req.method as any, req.url, toRequest(req));
  });

  // Upgrade HTTP → WebSocket
  server.on("upgrade", (req, socket, head) => {
    if (!req.url) return;

    config?.app.emit("upgrade", req.url, toRequest(req), socket, head);
    if (req.url === "/api/view-run") {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit("connection", ws, req);
      });
    }
  });

  server.listen(3000, () => {
    console.log(clc.red("   ▲ Next.js (websockets)"));
    console.log(`   - Local:        http://localhost:3000`);
    console.log(`   - Network:      http://192.168.100.3:3000`);
    console.log(`   - Environments: .env`);
  });
});

export async function loadOptionalConfig(
  filename = "ws.config.ts",
): Promise<NextWebsocketConfig | undefined> {
  const absPath = path.resolve(process.cwd(), filename);

  try {
    const mod = await import(pathToFileURL(absPath).href);
    return mod.default ?? mod;
  } catch {
    return undefined;
  }
}

function toRequest(req: IncomingMessage): Request {
  const host = req.headers.host ?? "localhost";

  const url = new URL(req.url ?? "/", `http://${host}`);

  const body =
    req.method !== "GET" && req.method !== "HEAD"
      ? new ReadableStream(Readable.toWeb(req))
      : undefined;

  return new Request(url.toString(), {
    method: req.method,
    headers: req.headers as HeadersInit,
    body,
  });
}
