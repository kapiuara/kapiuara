import { useMemo, useState } from "react";
import { Heading, Image, Minus, MousePointerClick, MoveVertical, Pilcrow } from "lucide-react";
import {
  KapiBlockEditor,
  KapiButton,
  KapiCluster,
  KapiInput,
  KapiMailPreview,
  KapiNumberInput,
  KapiSplit,
  KapiStack,
  KapiVariableText,
  fillVariables,
  useDebouncedValue,
  type KapiBlockError,
  type KapiBlockTypes,
  type KapiVariable
} from "@kapiuara/ui";
import { DemoCard } from "./DemoCard";
import { DemoPage } from "./DemoPage";

type Block =
  | { id: string; type: "heading"; text: string }
  | { id: string; type: "paragraph"; text: string }
  | { id: string; type: "button"; label: string; url: string }
  | { id: string; type: "image"; url: string; alt: string }
  | { id: string; type: "divider" }
  | { id: string; type: "spacer"; height: number | null };

const VARIABLES: KapiVariable[] = [
  { name: "nombre", label: "Nombre de la persona", example: "Ana" },
  { name: "pedido", label: "Número de pedido", example: "1042" }
];

const isUrl = (url: string) => /^https:\/\/\S+$/.test(url);

const TYPES: KapiBlockTypes<Block> = {
  heading: {
    label: "Título",
    icon: <Heading size={16} />,
    create: () => ({ text: "" }),
    summary: ({ text }) => text,
    render: ({ text }, { update, readOnly }) => (
      <KapiVariableText
        label="Texto"
        variables={VARIABLES}
        value={text}
        readOnly={readOnly}
        onChange={(next) => update({ text: next })}
      />
    )
  },
  paragraph: {
    label: "Párrafo",
    icon: <Pilcrow size={16} />,
    create: () => ({ text: "" }),
    summary: ({ text }) => text,
    render: ({ text }, { update, readOnly }) => (
      <KapiVariableText
        label="Texto"
        multiline
        variables={VARIABLES}
        value={text}
        readOnly={readOnly}
        onChange={(next) => update({ text: next })}
      />
    )
  },
  button: {
    label: "Botón",
    icon: <MousePointerClick size={16} />,
    create: () => ({ label: "Ver más", url: "" }),
    summary: ({ label }) => label,
    render: ({ label, url }, { update, readOnly }) => (
      <>
        <KapiInput
          label="Rótulo"
          value={label}
          readOnly={readOnly}
          onChange={(event) => update({ label: event.target.value })}
        />
        <KapiInput
          label="Dirección"
          type="url"
          placeholder="https://"
          value={url}
          readOnly={readOnly}
          onChange={(event) => update({ url: event.target.value })}
        />
      </>
    )
  },
  image: {
    label: "Imagen",
    icon: <Image size={16} />,
    create: () => ({ url: "", alt: "" }),
    summary: ({ alt }) => alt,
    render: ({ url, alt }, { update, readOnly }) => (
      <>
        <KapiInput
          label="Dirección"
          type="url"
          placeholder="https://"
          value={url}
          readOnly={readOnly}
          onChange={(event) => update({ url: event.target.value })}
        />
        <KapiInput
          label="Texto alternativo"
          value={alt}
          readOnly={readOnly}
          onChange={(event) => update({ alt: event.target.value })}
        />
      </>
    )
  },
  divider: { label: "Separador", icon: <Minus size={16} />, create: () => ({}) },
  spacer: {
    label: "Espaciador",
    icon: <MoveVertical size={16} />,
    create: () => ({ height: 24 }),
    summary: ({ height }) => `${height ?? 0} px`,
    render: ({ height }, { update, readOnly }) => (
      <KapiNumberInput
        label="Alto en píxeles"
        min={0}
        max={200}
        value={height}
        readOnly={readOnly}
        onChange={(next) => update({ height: next })}
      />
    )
  }
};

const START: Block[] = [
  { id: "b1", type: "heading", text: "Tu pedido está listo" },
  { id: "b2", type: "paragraph", text: "Hola {{nombre}}, ya puedes retirar el pedido {{pedido}}." },
  { id: "b3", type: "button", label: "Ver el pedido", url: "https://tienda.example/pedidos" },
  { id: "b4", type: "divider" },
  { id: "b5", type: "spacer", height: 16 },
  { id: "b6", type: "image", url: "https://imagenes.example/logo.png", alt: "Tienda del Puerto" }
];
/** Lo que guardó otra versión de la app: un tipo que ésta no conoce. */
const OLD = [START[0]!, { id: "v1", type: "video", url: "x.mp4" } as unknown as Block, START[3]!];

const escapeHtml = (text: string) =>
  text.replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]!);
const written = (text: string) => escapeHtml(fillVariables(text, VARIABLES)).replace(/\n/g, "<br>");

const htmlOf = (block: Block): string => {
  switch (block.type) {
    case "heading":
      return `<h1 style="font-size:24px">${written(block.text)}</h1>`;
    case "paragraph":
      return `<p>${written(block.text)}</p>`;
    case "button":
      return `<p><a href="${escapeHtml(block.url)}" style="display:inline-block;padding:12px 20px;border-radius:6px;background:#1f6f54;color:#fff;text-decoration:none">${written(block.label)}</a></p>`;
    case "image":
      return `<img src="${escapeHtml(block.url)}" alt="${escapeHtml(block.alt)}" style="max-width:100%">`;
    case "divider":
      return `<hr style="border:0;border-top:1px solid #ddd">`;
    case "spacer":
      return `<div style="height:${block.height ?? 0}px"></div>`;
  }
};

const check = (blocks: readonly Block[]): KapiBlockError[] =>
  blocks.flatMap((block) => {
    const messages: string[] = [];
    if ("text" in block && block.text.trim() === "") messages.push("Falta el texto.");
    if ("url" in block && !isUrl(block.url)) messages.push("La dirección tiene que empezar con https://.");
    if (block.type === "image" && block.alt.trim() === "") messages.push("Falta el texto alternativo.");
    return messages.map((message) => ({ blockId: block.id, message }));
  });

export const BlockEditorDemo = () => {
  const [blocks, setBlocks] = useState(START);
  const [errors, setErrors] = useState<KapiBlockError[]>([]);
  const [few, setFew] = useState<Block[]>([]);
  const [settled] = useDebouncedValue(blocks, 300);
  const html = useMemo(
    () =>
      `<body style="margin:0;padding:24px;font:16px/1.5 Arial,sans-serif;color:#333">${settled.map(htmlOf).join("")}</body>`,
    [settled]
  );
  return (
    <DemoPage
      title="Editor de bloques"
      subtitle="La app define los tipos y dibuja sus campos; el editor se ocupa de la lista, el foco y los avisos."
    >
      <DemoCard title="Plantilla de un correo">
        <KapiSplit
          sidePosition="end"
          sideWidth="wide"
          side={
            <KapiMailPreview
              subject="Tu pedido está listo"
              sender="Tienda del Puerto <avisos@tienda.example>"
              html={html}
              defaultDevice="phone"
            />
          }
        >
          <KapiStack>
            <KapiBlockEditor
              value={blocks}
              onChange={setBlocks}
              types={TYPES}
              errors={errors}
              defaultOpenId="b2"
            />
            <KapiCluster>
              <KapiButton tone="primary" onClick={() => setErrors(check(blocks))}>
                Validar
              </KapiButton>
            </KapiCluster>
          </KapiStack>
        </KapiSplit>
      </DemoCard>
      <DemoCard title="Vacío, con un máximo de dos">
        <KapiBlockEditor value={few} onChange={setFew} types={TYPES} max={2} />
      </DemoCard>
      <DemoCard title="Sólo lectura, con un tipo desconocido">
        <KapiBlockEditor value={OLD} onChange={() => {}} types={TYPES} readOnly />
      </DemoCard>
    </DemoPage>
  );
};
