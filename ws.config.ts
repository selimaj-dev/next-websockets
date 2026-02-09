import { NextWebsocketApp, NextWebsocketConfig } from "./src/index";

const app = new NextWebsocketApp();

export default {
  app,
} satisfies NextWebsocketConfig;
