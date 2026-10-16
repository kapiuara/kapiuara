import { describe, expect, it, vi } from "vitest";
import { createLeaveGate } from "./unsavedGuardLogic";

describe("createLeaveGate", () => {
  it("resuelve true sin abrir confirmación si no hay cambios", async () => {
    const onOpen = vi.fn();
    const gate = createLeaveGate(onOpen);
    await expect(gate.request(false)).resolves.toBe(true);
    expect(onOpen).not.toHaveBeenCalled();
    expect(gate.isPending()).toBe(false);
  });

  it("con cambios abre y espera; settle(true) deja salir", async () => {
    const onOpen = vi.fn();
    const gate = createLeaveGate(onOpen);
    const p = gate.request(true);
    expect(onOpen).toHaveBeenLastCalledWith(true);
    expect(gate.isPending()).toBe(true);
    gate.settle(true);
    await expect(p).resolves.toBe(true);
    expect(onOpen).toHaveBeenLastCalledWith(false);
    expect(gate.isPending()).toBe(false);
  });

  it("settle(false) = quedarse", async () => {
    const gate = createLeaveGate(() => {});
    const p = gate.request(true);
    gate.settle(false);
    await expect(p).resolves.toBe(false);
  });

  it("pedidos concurrentes comparten la misma promesa y abren una sola vez", async () => {
    const onOpen = vi.fn();
    const gate = createLeaveGate(onOpen);
    const a = gate.request(true);
    const b = gate.request(true);
    expect(a).toBe(b);
    expect(onOpen).toHaveBeenCalledTimes(1);
    gate.settle(true);
    await expect(a).resolves.toBe(true);
  });

  it("settle sin pedido pendiente es no-op", () => {
    const onOpen = vi.fn();
    createLeaveGate(onOpen).settle(true);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("permite un nuevo pedido tras resolver", async () => {
    const gate = createLeaveGate(() => {});
    const a = gate.request(true);
    gate.settle(false);
    await a;
    const b = gate.request(true);
    gate.settle(true);
    await expect(b).resolves.toBe(true);
  });
});
