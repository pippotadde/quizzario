// Store (src/store/store.ts) with a fake Remote: debounce, flush on hide/close without doubles, merge of remote data.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { createStore } from "../../src/store/store";
import type { Remote, SyncStatus } from "../../src/store/remote";
import { histView, recordAnswer, defaultState, type State } from "../../shared/state";
import fixture from "./fixtures/state-v1.json";

const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));

function memoryStorage(init: Record<string, string> = {}) {
  const m = new Map(Object.entries(init));
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, m };
}

function fakeRemote() {
  let emit: (d: unknown) => void = () => {};
  const pushes: State[] = [], flushes: State[] = [];
  const f = {
    fail: false,
    pushes, flushes,
    emit: (d: unknown) => emit(d),
    remote: {
      async connect(onRemote, onStatus) { emit = onRemote; onStatus("connecting"); },
      async push(s) { if (f.fail) throw new Error("offline"); pushes.push(clone(s)); },
      flush(s) { flushes.push(clone(s)); },
    } as Remote,
  };
  return f;
}

function setup(init: Record<string, string> = {}) {
  const storage = memoryStorage(init), statuses: SyncStatus[] = [], onChange = vi.fn();
  let n = 0;
  const store = createStore({
    storage, key: "k", deviceKey: "dev", now: () => 1000, randomId: () => "id" + n++,
    onStatus: s => statuses.push(s), onChange,
  });
  store.load();
  return { store, storage, statuses, onChange, f: fakeRemote() };
}

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

describe("load", () => {
  test("version 1 in localStorage becomes version 2; the device id is created once and kept", () => {
    const { store, storage } = setup({ k: JSON.stringify(fixture) });
    expect(store.S.ver).toBe(2);
    expect(histView(store.S, 3)).toEqual(fixture.h["3"]);
    expect(store.device).toBe("id0");
    expect(storage.m.get("dev")).toBe("id0");
    const again = createStore({ storage, key: "k", deviceKey: "dev", randomId: () => "other" });
    again.load();
    expect(again.device).toBe("id0");
  });

  test("broken JSON or no localStorage at all: empty state, still usable", () => {
    const { store } = setup({ k: "{not json" });
    expect(store.S).toEqual(defaultState());
    const none = createStore({ storage: null, key: "k", deviceKey: "dev", randomId: () => "x" });
    none.load();
    none.setPref({ count: 20 });
    expect(none.S.prefs.count).toBe(20);
  });
});

describe("sync", () => {
  test("nothing is sent before the first remote copy arrives", async () => {
    const { store, f } = setup();
    await store.connect(f.remote);
    store.setPref({ count: 33 });
    await vi.advanceTimersByTimeAsync(2000);
    store.flush();
    expect(f.pushes).toHaveLength(0);
    expect(f.flushes).toHaveLength(0);
  });

  test("first copy equal to ours: no push; different: one push of the merged state", async () => {
    const a = setup();
    await a.store.connect(a.f.remote);
    a.f.emit(null);
    await vi.advanceTimersByTimeAsync(0);
    expect(a.f.pushes).toHaveLength(0);
    expect(a.statuses.at(-1)).toBe("synced");

    const b = setup({ k: JSON.stringify(fixture) });
    await b.store.connect(b.f.remote);
    const theirs = defaultState(); recordAnswer(theirs, 9, true, "pc", 5);
    b.f.emit(theirs);
    await vi.advanceTimersByTimeAsync(0);
    expect(b.f.pushes).toHaveLength(1);
    expect(Object.keys(b.f.pushes[0].h).sort()).toEqual(["151", "17", "3", "42", "9", "92"]);
  });

  test("many changes in a row: one push 800 ms after the last one", async () => {
    const { store, f } = setup();
    await store.connect(f.remote); f.emit(null);
    for (let i = 0; i < 5; i++) { store.setPref({ count: 10 + i }); await vi.advanceTimersByTimeAsync(500); }
    expect(f.pushes).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(300);
    expect(f.pushes).toHaveLength(1);
    expect(f.pushes[0].prefs.count).toBe(14);
    expect(store.unsent).toBe(0);
  });

  test("data from another device is merged, saved locally and redrawn", async () => {
    const { store, f, storage, onChange } = setup();
    await store.connect(f.remote); f.emit(null);
    const theirs = defaultState(); recordAnswer(theirs, 4, false, "pc", 5);
    f.emit(theirs);
    expect(histView(store.S, 4)?.ko).toBe(1);
    expect(JSON.parse(storage.m.get("k")!).h["4"]).toBeDefined();
    expect(onChange).toHaveBeenCalledTimes(1);
    f.emit(theirs); // same copy again: nothing changes
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  test("a failed push says so and the change is sent again at the next flush", async () => {
    const { store, f, statuses } = setup();
    await store.connect(f.remote); f.emit(null);
    f.fail = true;
    store.setPref({ count: 20 });
    await vi.advanceTimersByTimeAsync(800);
    expect(statuses.at(-1)).toBe("failed");
    expect(store.unsent).toBe(1);
    store.flush();
    expect(f.flushes).toHaveLength(1);
  });

  test("a remote that throws while connecting leaves the app local", async () => {
    const { store, statuses } = setup();
    await store.connect({ connect: () => Promise.reject(new Error("x")), push: async () => {}, flush: () => {} });
    expect(statuses.at(-1)).toBe("local");
  });
});

describe("flush on hide and close", () => {
  function lifecycle() {
    const docL: Record<string, () => void> = {}, winL: Record<string, () => void> = {};
    const doc = { visibilityState: "visible" as DocumentVisibilityState, addEventListener: (t: string, fn: () => void) => { docL[t] = fn; } };
    const win = { addEventListener: (t: string, fn: () => void) => { winL[t] = fn; } };
    return {
      doc, win,
      hide: () => { doc.visibilityState = "hidden"; docL.visibilitychange(); },
      show: () => { doc.visibilityState = "visible"; docL.visibilitychange(); },
      pagehide: () => winL.pagehide(),
    };
  }

  test("hidden: sends at once and cancels the 800 ms wait; pagehide right after sends nothing more", async () => {
    const { store, f } = setup(), l = lifecycle();
    store.attach(l.doc as unknown as Document, l.win as unknown as Window);
    await store.connect(f.remote); f.emit(null);
    store.recordOne(7, true); store.save();
    l.hide();
    expect(f.flushes).toHaveLength(1);
    expect(histView(f.flushes[0], 7)?.ok).toBe(1);
    l.pagehide();
    await vi.advanceTimersByTimeAsync(2000);
    expect(f.flushes).toHaveLength(1);
    expect(f.pushes).toHaveLength(0);
  });

  test("becoming visible sends nothing; a new change is sent at the next hide", async () => {
    const { store, f } = setup(), l = lifecycle();
    store.attach(l.doc as unknown as Document, l.win as unknown as Window);
    await store.connect(f.remote); f.emit(null);
    l.hide();
    expect(f.flushes).toHaveLength(0); // nothing to send
    l.show();
    store.markSaved(3, true);
    l.pagehide();
    expect(f.flushes).toHaveLength(1);
    expect(f.flushes[0].sv["3"].on).toBe(true);
  });
});

describe("suspend for logout", () => {
  test("nothing reaches localStorage or the remote after suspend: scheduled push, late remote copy, flush", async () => {
    const { store, f, storage } = setup();
    await store.connect(f.remote); f.emit(null);
    store.setPref({ count: 30 });
    store.suspend();
    storage.m.delete("k"); // logout cleared the keys
    await vi.advanceTimersByTimeAsync(2000);
    expect(f.pushes).toHaveLength(0);
    const theirs = defaultState(); recordAnswer(theirs, 4, true, "pc", 5);
    f.emit(theirs); // the answer to a push that was in flight
    store.markSaved(2, true);
    store.flush();
    expect(storage.m.has("k")).toBe(false);
    expect(f.flushes).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(2000);
    expect(f.pushes).toHaveLength(0);
  });

  test("resume after a cancelled logout saves and sends what changed meanwhile", async () => {
    const { store, f, storage } = setup();
    await store.connect(f.remote); f.emit(null);
    store.suspend();
    store.markSaved(2, true);
    expect(JSON.parse(storage.m.get("k")!).sv["2"]).toBeUndefined();
    store.resume();
    expect(JSON.parse(storage.m.get("k")!).sv["2"].on).toBe(true);
    await vi.advanceTimersByTimeAsync(800);
    expect(f.pushes).toHaveLength(1);
    expect(f.pushes[0].sv["2"].on).toBe(true);
  });
});

describe("repair", () => {
  test("a stale copy written over the server by a device that was behind is replaced by the union", async () => {
    const { store, f } = setup();
    await store.connect(f.remote); f.emit(null);
    store.resetAll(); // epoch 1
    store.recordOne(3, true); store.save();
    await vi.advanceTimersByTimeAsync(800);
    expect(f.pushes).toHaveLength(1);
    const stale = defaultState(); recordAnswer(stale, 1, true, "phone", 5); // epoch 0, written by the old phone
    f.emit(stale);
    expect(Object.keys(store.S.h)).toEqual(["3"]);
    await vi.advanceTimersByTimeAsync(800);
    expect(f.pushes).toHaveLength(2);
    expect(f.pushes[1].epoch).toBe(1);
    f.emit(f.pushes[1]); // the echo of our own copy: nothing more to send
    await vi.advanceTimersByTimeAsync(2000);
    expect(f.pushes).toHaveLength(2);
  });
});

describe("exercise progress", () => {
  test("markExercise saves and survives reload", () => {
    const { store, storage } = setup();
    store.markExercise("3.5", "aiuto");
    expect(store.S.ex["3.5"]).toEqual({ r: "aiuto", at: 1000, v: 1, d: "id0" });
    const again = createStore({ storage, key: "k", deviceKey: "dev", randomId: () => "other" });
    again.load();
    expect(again.S.ex["3.5"]).toMatchObject({ r: "aiuto", v: 1 });
  });
});
