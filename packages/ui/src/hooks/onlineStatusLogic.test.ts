import { describe, expect, it } from "vitest";
import { createOnlineStore, readOnline, SERVER_ONLINE_STATUS } from "./onlineStatusLogic";

/** Target falso de eventos de ventana (`online` / `offline`). */
const fakeWindow = () => {
  const listeners = new Map<string, Set<() => void>>();
  return {
    addEventListener: (type: string, fn: () => void) => {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(fn);
    },
    removeEventListener: (type: string, fn: () => void) => {
      listeners.get(type)?.delete(fn);
    },
    fire: (type: string) => listeners.get(type)?.forEach((fn) => fn()),
    count: () => [...listeners.values()].reduce((n, s) => n + s.size, 0)
  };
};

describe("readOnline", () => {
  it("reads navigator.onLine", () => {
    expect(readOnline({ onLine: false })).toBe(false);
    expect(readOnline({ onLine: true })).toBe(true);
  });

  it("assumes online without navigator (SSR) or without onLine", () => {
    expect(readOnline(undefined)).toBe(true);
    expect(readOnline({})).toBe(true);
  });
});

describe("createOnlineStore", () => {
  it("starts from the current value with no change timestamp", () => {
    const store = createOnlineStore({ target: fakeWindow(), read: () => false, now: () => 5 });
    expect(store.getSnapshot()).toEqual({ online: false, since: null });
  });

  it("returns the same snapshot object while nothing changes", () => {
    const store = createOnlineStore({ target: fakeWindow(), read: () => true, now: () => 5 });
    expect(store.getSnapshot()).toBe(store.getSnapshot());
  });

  it("notifies on online/offline events and stamps the change time", () => {
    const win = fakeWindow();
    let online = true;
    let t = 100;
    const store = createOnlineStore({ target: win, read: () => online, now: () => t });
    let notified = 0;
    const unsubscribe = store.subscribe(() => notified++);
    online = false;
    t = 200;
    win.fire("offline");
    expect(notified).toBe(1);
    expect(store.getSnapshot()).toEqual({ online: false, since: 200 });
    online = true;
    t = 300;
    win.fire("online");
    expect(store.getSnapshot()).toEqual({ online: true, since: 300 });
    unsubscribe();
    expect(win.count()).toBe(0);
  });

  it("the server snapshot is online", () => {
    expect(SERVER_ONLINE_STATUS).toEqual({ online: true, since: null });
  });
});
