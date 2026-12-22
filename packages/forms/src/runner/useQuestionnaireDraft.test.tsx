import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useQuestionnaireDraft } from "../index";
import type { KapiFormAnswers } from "../index";
import { WALK } from "./runner.fixtures";

const ANA: KapiFormAnswers = { answers: { nombre: { text: "Ana" } } };

describe("useQuestionnaireDraft", () => {
  it("guarda las respuestas y las recupera al volver", () => {
    const first = renderHook(() => useQuestionnaireDraft({ key: "borrador", questionnaire: WALK }));
    expect(first.result.current[0]).toEqual({ answers: {} });
    act(() => first.result.current[1](ANA));
    first.unmount();

    const again = renderHook(() => useQuestionnaireDraft({ key: "borrador", questionnaire: WALK }));
    expect(again.result.current[0]).toEqual(ANA);
    expect(again.result.current[2].discarded).toBeNull();
  });

  it("descarta el borrador de otra versión y dice por qué", () => {
    const v1 = renderHook(() =>
      useQuestionnaireDraft({ key: "borrador", questionnaire: WALK, version: "v1" })
    );
    act(() => v1.result.current[1](ANA));
    v1.unmount();

    const v2 = renderHook(() =>
      useQuestionnaireDraft({ key: "borrador", questionnaire: WALK, version: "v2" })
    );
    expect(v2.result.current[0]).toEqual({ answers: {} });
    expect(v2.result.current[2].discarded).toBe("version");
  });

  it("descarta el borrador de otro cuestionario cuando no se pasa versión", () => {
    const one = renderHook(() => useQuestionnaireDraft({ key: "borrador", questionnaire: WALK }));
    act(() => one.result.current[1](ANA));
    one.unmount();

    const other = renderHook(() =>
      useQuestionnaireDraft({ key: "borrador", questionnaire: { ...WALK, id: "otro" } })
    );
    expect(other.result.current[0]).toEqual({ answers: {} });
    expect(other.result.current[2].discarded).toBe("version");
  });

  it("descarta lo guardado que no tiene forma de respuestas", () => {
    const one = renderHook(() => useQuestionnaireDraft({ key: "borrador", questionnaire: WALK }));
    act(() => one.result.current[1]({ answers: "roto" } as unknown as KapiFormAnswers));
    one.unmount();

    const again = renderHook(() => useQuestionnaireDraft({ key: "borrador", questionnaire: WALK }));
    expect(again.result.current[0]).toEqual({ answers: {} });
    expect(again.result.current[2].discarded).toBe("invalid");
  });

  it("`clear` borra el borrador", () => {
    const one = renderHook(() => useQuestionnaireDraft({ key: "borrador", questionnaire: WALK }));
    act(() => one.result.current[1](ANA));
    act(() => one.result.current[2].clear());
    expect(one.result.current[0]).toEqual({ answers: {} });
    one.unmount();

    const again = renderHook(() => useQuestionnaireDraft({ key: "borrador", questionnaire: WALK }));
    expect(again.result.current[0]).toEqual({ answers: {} });
  });
});
