import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { KapiQuestionnaireRunner } from "../index";
import type { KapiFormAnswers, KapiFormFile, KapiQuestionnaire } from "../index";
import { axe } from "../test/axe";
import { renderKapi } from "../test/renderKapi";
import { WITH_FILE } from "./runner.fixtures";

const lastCall = <T,>(spy: { mock: { calls: T[][] } }): T => spy.mock.calls.at(-1)?.[0] as T;
const pdf = (name = "comprobante.pdf") => new File(["hola"], name, { type: "application/pdf" });
const fileInput = (container: HTMLElement) =>
  container.querySelector('input[type="file"]') as HTMLInputElement;

/** A promise the test settles by hand, to look at the step while the upload is still running. */
const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

const SEVERAL: KapiQuestionnaire = {
  schemaVersion: 1,
  id: "several",
  title: "Documentación",
  sections: [
    {
      id: "adjuntos",
      title: "Adjuntos",
      questions: [
        { id: "docs", type: "file", title: "Adjunta los documentos", maxFiles: 3, accept: [".pdf"] }
      ]
    }
  ]
};

describe("KapiQuestionnaireRunner · the file list lives inside the control", () => {
  it("shows the files restored from a draft with their size, and removing one takes it out of the answer", async () => {
    const onChange = vi.fn();
    const restored: KapiFormFile[] = [
      { id: "f-1", name: "dni.pdf", size: 2048 },
      { id: "f-2", name: "foto.png" }
    ];
    const { user } = renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={SEVERAL}
        cover={false}
        defaultValue={{ answers: { docs: { files: restored } } }}
        onChange={onChange}
        onUpload={vi.fn()}
        onSubmit={() => {}}
      />
    );
    expect(screen.getByText("dni.pdf")).toBeInTheDocument();
    expect(screen.getByText("2 KB")).toBeInTheDocument();
    expect(screen.getByText("foto.png")).toBeInTheDocument();
    // One list, the control's: the hand-made one with its own name is gone.
    expect(screen.queryByRole("list", { name: "Archivos adjuntos" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Quitar dni.pdf" }));
    expect(lastCall<KapiFormAnswers>(onChange)).toEqual({ answers: { docs: { files: [restored[1]] } } });
    expect(screen.queryByText("dni.pdf")).not.toBeInTheDocument();
    expect(screen.getByText("foto.png")).toBeInTheDocument();
  });

  it("a file being uploaded says so in its own row, and once uploaded it is announced as done", async () => {
    const upload = deferred<KapiFormFile>();
    const { user, container } = renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={WITH_FILE}
        cover={false}
        onUpload={() => upload.promise}
        onSubmit={() => {}}
      />
    );
    await user.upload(fileInput(container), pdf());
    const row = screen.getByText("comprobante.pdf").parentElement as HTMLElement;
    expect(row).toHaveTextContent("Subiendo…");
    // The row is the only place that says it.
    expect(screen.getAllByText("Subiendo…")).toHaveLength(1);

    upload.resolve({ id: "f-1", name: "comprobante.pdf", size: 4 });
    expect(await screen.findByText("Subido: comprobante.pdf")).toBeInTheDocument();
    expect(screen.queryByText("Subiendo…")).not.toBeInTheDocument();
  });

  it("a failed upload stays in the list as failed, with its message and a retry that uploads it again", async () => {
    const onChange = vi.fn();
    const uploaded: KapiFormFile = { id: "f-1", name: "comprobante.pdf", size: 4 };
    const onUpload = vi.fn().mockRejectedValueOnce(new Error("sin red")).mockResolvedValueOnce(uploaded);
    const { user, container } = renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={WITH_FILE}
        cover={false}
        onChange={onChange}
        onUpload={onUpload}
        onSubmit={() => {}}
      />
    );
    const file = pdf();
    await user.upload(fileInput(container), file);

    const retry = await screen.findByRole("button", { name: "Reintentar comprobante.pdf" });
    const row = screen.getByText("comprobante.pdf").parentElement as HTMLElement;
    expect(row).toHaveTextContent("No se pudo subir el archivo. Vuelve a intentarlo.");
    // The failure is announced once, by the row's live region: no alert on top of it.
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(
      screen.getAllByRole("status").filter((node) => /No se pudo subir/.test(node.textContent))
    ).toHaveLength(1);
    // A failed upload is not an answer.
    expect(onChange).not.toHaveBeenCalled();
    expect(await axe(container)).toHaveNoViolations();

    await user.click(retry);
    await waitFor(() =>
      expect(lastCall<KapiFormAnswers>(onChange)).toEqual({ answers: { comprobante: { files: [uploaded] } } })
    );
    expect(onUpload).toHaveBeenCalledTimes(2);
    expect(onUpload.mock.calls[1]?.[0]).toBe(file);
    expect(screen.queryByRole("button", { name: "Reintentar comprobante.pdf" })).not.toBeInTheDocument();
  });

  it("a file removed while it uploads never reaches the answer", async () => {
    const onChange = vi.fn();
    const upload = deferred<KapiFormFile>();
    const { user, container } = renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={WITH_FILE}
        cover={false}
        onChange={onChange}
        onUpload={() => upload.promise}
        onSubmit={() => {}}
      />
    );
    await user.upload(fileInput(container), pdf());
    await user.click(screen.getByRole("button", { name: "Quitar comprobante.pdf" }));
    upload.resolve({ id: "f-1", name: "comprobante.pdf", size: 4 });
    await upload.promise;
    await Promise.resolve();
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByText("comprobante.pdf")).not.toBeInTheDocument();
  });

  it("with several files, each upload adds to the answer; `accept` reaches the picker", async () => {
    const onChange = vi.fn();
    const onUpload = vi.fn((file: File) =>
      Promise.resolve({ id: `id-${file.name}`, name: file.name, size: file.size })
    );
    const { user, container } = renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={SEVERAL}
        cover={false}
        onChange={onChange}
        onUpload={onUpload}
        onSubmit={() => {}}
      />
    );
    expect(fileInput(container)).toHaveAttribute("accept", ".pdf");
    expect(fileInput(container)).toHaveAttribute("multiple");
    await user.upload(fileInput(container), [pdf("a.pdf"), pdf("b.pdf")]);
    await waitFor(() =>
      expect(lastCall<KapiFormAnswers>(onChange)).toEqual({
        answers: {
          docs: {
            files: [
              { id: "id-a.pdf", name: "a.pdf", size: 4 },
              { id: "id-b.pdf", name: "b.pdf", size: 4 }
            ]
          }
        }
      })
    );
  });

  it("with a single file, choosing another replaces the one in the answer", async () => {
    const onChange = vi.fn();
    const onUpload = vi.fn((file: File) =>
      Promise.resolve({ id: `id-${file.name}`, name: file.name, size: file.size })
    );
    const { user, container } = renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={WITH_FILE}
        cover={false}
        defaultValue={{ answers: { comprobante: { files: [{ id: "old", name: "viejo.pdf" }] } } }}
        onChange={onChange}
        onUpload={onUpload}
        onSubmit={() => {}}
      />
    );
    await user.upload(fileInput(container), pdf("nuevo.pdf"));
    await waitFor(() =>
      expect(lastCall<KapiFormAnswers>(onChange)).toEqual({
        answers: { comprobante: { files: [{ id: "id-nuevo.pdf", name: "nuevo.pdf", size: 4 }] } }
      })
    );
    expect(screen.queryByText("viejo.pdf")).not.toBeInTheDocument();
  });

  it("the validation error of a file question is announced by the summary only", async () => {
    const REQUIRED: KapiQuestionnaire = {
      ...WITH_FILE,
      sections: [
        {
          id: "adjuntos",
          title: "Adjuntos",
          questions: [{ id: "comprobante", type: "file", title: "Adjunta el comprobante", required: true }]
        }
      ]
    };
    const { user } = renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={REQUIRED}
        cover={false}
        onUpload={vi.fn()}
        onSubmit={() => {}}
      />
    );
    await user.click(screen.getByRole("button", { name: /Revisar|Siguiente|Enviar/ }));
    expect(screen.getAllByRole("alert")).toHaveLength(1);
  });

  it("the runner's own texts reach the control: the remove button and the failure message", async () => {
    const { user, container } = renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={WITH_FILE}
        cover={false}
        onUpload={() => Promise.reject(new Error("x"))}
        onSubmit={() => {}}
        labels={{ fileRemove: (name) => `Sacar ${name}`, fileUploadError: "Falló la subida." }}
      />
    );
    await user.upload(fileInput(container), pdf());
    expect(await screen.findByText("Falló la subida.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sacar comprobante.pdf" })).toBeInTheDocument();
  });

  it("a remove text with the name in the middle falls back to the control's own, not a garbled one", async () => {
    const { user, container } = renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={WITH_FILE}
        cover={false}
        onUpload={() => Promise.resolve({ id: "f-1", name: "comprobante.pdf" })}
        onSubmit={() => {}}
        labels={{ fileRemove: (name) => `Sacar ${name} de la lista` }}
      />
    );
    await user.upload(fileInput(container), pdf());
    expect(await screen.findByRole("button", { name: "Quitar comprobante.pdf" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /de la lista/ })).not.toBeInTheDocument();
  });

  it("picking more files than `maxFiles` takes only the ones that fit, and the rest are not uploaded", async () => {
    const onChange = vi.fn();
    const onUpload = vi.fn((file: File) => Promise.resolve<KapiFormFile>({ id: file.name, name: file.name }));
    const restored: KapiFormFile = { id: "f-1", name: "dni.pdf" };
    const { user, container } = renderKapi(
      <KapiQuestionnaireRunner
        questionnaire={SEVERAL}
        cover={false}
        defaultValue={{ answers: { docs: { files: [restored] } } }}
        onChange={onChange}
        onUpload={onUpload}
        onSubmit={() => {}}
      />
    );
    // Three files allowed and one is already there: two of the four fit.
    await user.upload(fileInput(container), [pdf("a.pdf"), pdf("b.pdf"), pdf("c.pdf"), pdf("d.pdf")]);
    await waitFor(() =>
      expect(lastCall<KapiFormAnswers>(onChange)).toEqual({
        answers: {
          docs: { files: [restored, { id: "a.pdf", name: "a.pdf" }, { id: "b.pdf", name: "b.pdf" }] }
        }
      })
    );
    expect(onUpload).toHaveBeenCalledTimes(2);
    expect(onUpload.mock.calls.map(([file]) => file.name)).toEqual(["a.pdf", "b.pdf"]);
    expect(screen.getByText("a.pdf")).toBeInTheDocument();
    expect(screen.getByText("b.pdf")).toBeInTheDocument();
    expect(screen.queryByText("c.pdf")).not.toBeInTheDocument();
    expect(screen.queryByText("d.pdf")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quitar dni.pdf" })).toBeInTheDocument();
  });
});
