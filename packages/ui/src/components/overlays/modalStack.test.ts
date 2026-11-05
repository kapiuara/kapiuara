import { describe, expect, it, vi } from "vitest";
import { createModalStack } from "./modalStack";

const dialog = () => document.createElement("dialog");

describe("modalStack", () => {
  it("top es el último modal registrado y vuelve al anterior al liberar", () => {
    const stack = createModalStack();
    expect(stack.top()).toBeNull();
    const a = dialog();
    const b = dialog();
    const releaseA = stack.push(a);
    const releaseB = stack.push(b);
    expect(stack.top()).toBe(b);
    releaseB();
    expect(stack.top()).toBe(a);
    releaseA();
    expect(stack.top()).toBeNull();
  });

  it("liberar uno del medio no cambia el de arriba; liberar dos veces no hace nada", () => {
    const stack = createModalStack();
    const a = dialog();
    const b = dialog();
    const releaseA = stack.push(a);
    stack.push(b);
    releaseA();
    releaseA();
    expect(stack.top()).toBe(b);
  });

  it("avisa a los suscriptores en cada cambio y raise lo pasa arriba", () => {
    const stack = createModalStack();
    const listener = vi.fn();
    const off = stack.subscribe(listener);
    const a = dialog();
    const b = dialog();
    stack.push(a);
    stack.push(b);
    stack.raise(a);
    expect(stack.top()).toBe(a);
    expect(listener).toHaveBeenCalledTimes(3);
    off();
    stack.raise(b);
    expect(listener).toHaveBeenCalledTimes(3);
  });
});
