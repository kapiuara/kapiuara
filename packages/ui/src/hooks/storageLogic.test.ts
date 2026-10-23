import { beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_STORAGE_NAMESPACE,
  migrateLegacy,
  readWithLegacy,
  storageKey,
  type StorageLike
} from "./storageLogic";

/** Storage en memoria; `failing` hace que toda operación tire (modo privado, cuota, etc.). */
const memoryStorage = (failing = false): StorageLike & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  const guard = () => {
    if (failing) throw new Error("storage bloqueado");
  };
  return {
    data,
    getItem: (k) => (guard(), data.has(k) ? data.get(k)! : null),
    setItem: (k, v) => (guard(), void data.set(k, v)),
    removeItem: (k) => (guard(), void data.delete(k))
  };
};

describe("storageKey", () => {
  it("antepone el namespace con ':'", () => {
    expect(storageKey("ucu", "theme")).toBe("ucu:theme");
  });
  it("sin namespace usa el default `kapiuara`", () => {
    expect(DEFAULT_STORAGE_NAMESPACE).toBe("kapiuara");
    expect(storageKey(undefined, "theme")).toBe("kapiuara:theme");
    expect(storageKey("", "theme")).toBe("kapiuara:theme");
  });
});

describe("migrateLegacy", () => {
  let storage: ReturnType<typeof memoryStorage>;
  beforeEach(() => {
    storage = memoryStorage();
  });

  it("copia el valor legacy a la clave nueva y borra la legacy", () => {
    storage.data.set("v2_theme", "dark");
    migrateLegacy(storage, "v2_theme", "kapiuara:theme");
    expect(storage.data.get("kapiuara:theme")).toBe("dark");
    expect(storage.data.has("v2_theme")).toBe(false);
  });

  it("si la clave nueva ya existe gana la nueva (y la legacy se borra igual)", () => {
    storage.data.set("v2_theme", "dark");
    storage.data.set("kapiuara:theme", "light");
    migrateLegacy(storage, "v2_theme", "kapiuara:theme");
    expect(storage.data.get("kapiuara:theme")).toBe("light");
    expect(storage.data.has("v2_theme")).toBe(false);
  });

  it("sin legacy no hace nada", () => {
    migrateLegacy(storage, "v2_theme", "kapiuara:theme");
    expect(storage.data.size).toBe(0);
  });

  it("misma clave: no la borra", () => {
    storage.data.set("x", "1");
    migrateLegacy(storage, "x", "x");
    expect(storage.data.get("x")).toBe("1");
  });

  it("tolera un storage que tira o que no existe", () => {
    expect(() => migrateLegacy(memoryStorage(true), "v2_theme", "kapiuara:theme")).not.toThrow();
    expect(() => migrateLegacy(null, "v2_theme", "kapiuara:theme")).not.toThrow();
  });
});

describe("readWithLegacy", () => {
  it("migra en la primera lectura y devuelve el valor", () => {
    const storage = memoryStorage();
    storage.data.set("v2_font", "roboto");
    expect(readWithLegacy(storage, "kapiuara:font", "v2_font")).toBe("roboto");
    expect(storage.data.has("v2_font")).toBe(false);
    expect(readWithLegacy(storage, "kapiuara:font", "v2_font")).toBe("roboto");
  });
  it("sin valor o con storage roto devuelve null", () => {
    expect(readWithLegacy(memoryStorage(), "kapiuara:font", "v2_font")).toBeNull();
    expect(readWithLegacy(memoryStorage(true), "kapiuara:font", "v2_font")).toBeNull();
    expect(readWithLegacy(null, "kapiuara:font")).toBeNull();
  });
});
