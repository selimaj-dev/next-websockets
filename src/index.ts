import { Duplex } from "stream";

export interface NextWebsocketConfig {
  app: NextWebsocketApp;
}

export interface WsRouteHandler {
  upgrade?: (req: Request, socket: Duplex, head: Buffer<ArrayBuffer>) => void;
  post?: (req: Request) => void;
}

export class NextWebsocketApp {
  handlers: Record<string, WsRouteHandler> = {};

  on<K extends keyof WsRouteHandler>(
    method: K,
    route: string,
    handler: WsRouteHandler[K],
  ) {
    if (!this.handlers[route]) this.handlers[route] = {};
    this.handlers[route][method] = handler;
  }

  upgrade(
    route: string,
    handler: (req: Request, socket: Duplex, head: Buffer<ArrayBuffer>) => void,
  ) {
    this.on("upgrade", route, handler);
  }

  post(route: string, handler: () => void) {
    this.on("post", route, handler);
  }

  emit<K extends keyof WsRouteHandler>(
    method: K,
    route: string,
    ...args: Parameters<NonNullable<WsRouteHandler[K]>>
  ) {
    const handler = this.handlers[route]?.[method] as
      | ((...args: Parameters<NonNullable<WsRouteHandler[K]>>) => unknown)
      | undefined;

    handler?.(...args);
  }
}
