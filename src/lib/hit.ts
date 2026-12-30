"use client";

import { PREVIEW } from "./supabaseConfig";

/** Statystyki do panelu: zbierają się przez chwilę i lecą jedną małą paczką, także przy zamykaniu karty. */
let queue: string[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;
let ready = false;

function flush() {
  clearTimeout(timer);
  timer = undefined;
  if (!queue.length) return;
  const body = JSON.stringify({ keys: queue });
  queue = [];
  if (!navigator.sendBeacon?.("/api/hit", new Blob([body], { type: "application/json" }))) void fetch("/api/hit", { method: "POST", body, keepalive: true }).catch(() => {});
}

export function hit(...keys: string[]) {
  if (PREVIEW || typeof window === "undefined") return;
  queue.push(...keys);
  if (!ready) {
    ready = true;
    window.addEventListener("pagehide", flush);
  }
  timer ??= setTimeout(flush, 4000);
}
