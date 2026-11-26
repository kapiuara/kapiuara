import { useState, type ReactNode } from "react";
import { describe, expect, expectTypeOf, it } from "vitest";
import {
  KapiAccordion,
  KapiAccountMenu,
  KapiBreadcrumb,
  KapiButton,
  KapiChecklist,
  KapiCommandPalette,
  KapiContextMenu,
  KapiContextPanel,
  KapiDescriptionList,
  KapiDropdown,
  KapiFab,
  KapiFilterChips,
  KapiInput,
  KapiMenuButton,
  KapiNotificationBell,
  KapiPageHeader,
  KapiPagination,
  KapiPanelGroup,
  KapiRail,
  KapiSegmented,
  KapiSelect,
  KapiShell,
  KapiSteps,
  KapiTable,
  KapiTabs,
  KapiTagInput,
  KapiTimeline,
  KapiTree,
  KapiWizard,
  type KapiButtonProps,
  type KapiChecklistItem,
  type KapiCommand,
  type KapiCommandGroup,
  type KapiContextPanelItem,
  type KapiContextPanelSection,
  type KapiInputProps,
  type KapiMenuItem,
  type KapiSelectEntry,
  type KapiSelectGroup,
  type KapiSelectOption,
  type KapiSelectProps,
  type KapiTableColumn,
  type KapiTableProps,
  type KapiTreeNode
} from "../index";

// Test de tipos de lo que escribe una app consumidora con `exactOptionalPropertyTypes` (este paquete
// lo tiene activado, así que `pnpm typecheck` lo verifica). Tres contratos:
//  1. Un wrapper que desestructura props opcionales y las reenvía compila: el valor desestructurado
//     siempre es `T | undefined`, así que el miembro opcional tiene que admitir `undefined`.
//  2. Toda prop de colección acepta un arreglo `as const` (de sólo lectura). Las colecciones anidadas
//     de un ítem (`options` de un grupo, `children`, `items` de un submenú, `commands`) NO: en el tipo
//     del ítem siguen siendo arreglos mutables, porque de sólo lectura rompían a quien los lee con un
//     tipo mutable (un recorrido recursivo, un aplanado); por eso acá van en una constante mutable.
//     Los arreglos van en una constante aparte: escrito en línea en el atributo, TypeScript usa el tipo
//     esperado y el `as const` no llega a producir un arreglo de sólo lectura (no probaría nada).
//  3. Los callbacks siguen entregando arreglos mutables: sirven como setter de un `useState<T[]>`.
// No se monta nada: alcanza con que compile.

type Row = { id: number; name: string };

describe("wrappers que reenvían props opcionales", () => {
  it("KapiButton, KapiInput, KapiSelect y KapiTable", () => {
    const Button = ({
      size,
      loading,
      iconOnly,
      tone,
      children
    }: Pick<KapiButtonProps, "size" | "loading" | "iconOnly" | "tone" | "children">) => (
      <KapiButton size={size} loading={loading} iconOnly={iconOnly} tone={tone}>
        {children}
      </KapiButton>
    );

    const Input = ({
      clearable,
      onClear,
      size,
      invalid,
      label
    }: Pick<KapiInputProps, "clearable" | "onClear" | "size" | "invalid" | "label">) => (
      <KapiInput clearable={clearable} onClear={onClear} size={size} invalid={invalid} label={label} />
    );

    const Select = ({
      options,
      disabled,
      size,
      searchable,
      clearable,
      loading,
      placeholder,
      name,
      onBlur
    }: Pick<
      KapiSelectProps,
      | "options"
      | "disabled"
      | "size"
      | "searchable"
      | "clearable"
      | "loading"
      | "placeholder"
      | "name"
      | "onBlur"
    >) => (
      <KapiSelect
        options={options}
        disabled={disabled}
        size={size}
        searchable={searchable}
        clearable={clearable}
        loading={loading}
        placeholder={placeholder}
        name={name}
        onBlur={onBlur}
      />
    );

    const Table = ({
      columns,
      rows,
      loading,
      density,
      selectable,
      pagination,
      sort,
      onSortChange,
      filterable,
      virtual,
      mobileCards,
      selectedIds,
      onSelectedIdsChange
    }: Pick<
      KapiTableProps<Row, "id">,
      | "columns"
      | "rows"
      | "loading"
      | "density"
      | "selectable"
      | "pagination"
      | "sort"
      | "onSortChange"
      | "filterable"
      | "virtual"
      | "mobileCards"
      | "selectedIds"
      | "onSelectedIdsChange"
    >) => (
      <KapiTable
        columns={columns}
        rows={rows}
        keyField="id"
        loading={loading}
        density={density}
        selectable={selectable}
        pagination={pagination}
        sort={sort}
        onSortChange={onSortChange}
        filterable={filterable}
        virtual={virtual}
        mobileCards={mobileCards}
        selectedIds={selectedIds}
        onSelectedIdsChange={onSelectedIdsChange}
      />
    );

    expect([Button, Input, Select, Table]).toHaveLength(4);
  });

  it("los tipos de ítem aceptan un valor que puede ser `undefined`", () => {
    const maybe = <T,>(value: T): T | undefined => value;

    const column: KapiTableColumn<Row> = {
      key: "name",
      label: "Nombre",
      width: maybe(120),
      sortable: maybe(true),
      align: maybe("right" as const),
      hideable: maybe(false)
    };
    const option: KapiSelectOption = { value: "a", label: "A", disabled: maybe(true) };
    const node: KapiTreeNode = { id: "a", label: "A", disabled: maybe(false), hasChildren: maybe(true) };
    const item: KapiMenuItem = { label: "Abrir", icon: maybe<ReactNode>(null), disabled: maybe(false) };

    expect([column, option, node, item]).toHaveLength(4);
  });
});

describe("las props de colección aceptan arreglos `as const`", () => {
  it("inputs y overlays", () => {
    const groupOptions = [{ value: "b", label: "B" }];
    const options = [
      { value: "a", label: "A" },
      { label: "Grupo", options: groupOptions }
    ] as const;
    const picked = ["a"] as const;
    const segments = [
      { id: "list", label: "Lista" },
      { id: "grid", label: "Grilla" }
    ] as const;
    const submenu = [{ label: "Copiar" }, { label: "Mover" }];
    const menu = [{ label: "Abrir" }, { sep: true }, { label: "Más", items: submenu }] as const;
    const tags = ["uno", "dos"] as const;
    const sizes = [10, 20, 50] as const;
    const checked = ["list"] as const;
    const commands = [{ id: "c", label: "Crear", keywords: ["nuevo"], onSelect }];
    const groups = [{ id: "g", label: "Acciones", commands }] as const;

    const els = [
      <KapiSelect key="1" options={options} />,
      <KapiSelect key="2" multiple options={options} value={picked} defaultValue={picked} />,
      <KapiSelect key="3" loadOptions={async () => options} />,
      <KapiSegmented key="4" items={segments} value="list" />,
      <KapiDropdown key="5" options={sizes} value={10} />,
      <KapiTagInput key="6" value={tags} defaultValue={tags} />,
      <KapiChecklist key="7" items={segments} value={checked} defaultValue={checked} />,
      <KapiMenuButton key="8" label="Acciones" items={menu} />,
      <KapiContextMenu key="9" open x={0} y={0} items={menu} onClose={noop} />,
      <KapiCommandPalette key="10" open onClose={noop} groups={groups} />
    ];
    expect(els).toHaveLength(10);
  });

  it("navegación y layout", () => {
    const tabs = [
      { id: "datos", label: "Datos" },
      { id: "notas", label: "Notas" }
    ] as const;
    const rail = [{ id: "home", label: "Inicio", icon: null }, { separator: true }] as const;
    const crumbs = [{ label: "Inicio" }, { label: "Alumnos" }] as const;
    const children = [{ id: "b", label: "B" }];
    const nodes = [{ id: "a", label: "A", children }] as const;
    const steps = [
      { id: "uno", label: "Uno" },
      { id: "dos", label: "Dos" }
    ] as const;
    const sectionItems = [{ id: "x", label: "X" }];
    const sections = [{ id: "s", items: sectionItems }] as const;
    const accordion = [{ id: "a", title: "A", content: null }] as const;
    const wizard = [{ title: "Paso", content: null }] as const;
    const menu = [{ label: "Salir" }] as const;
    const notifications = [{ id: "n", title: "Aviso" }] as const;
    const openNodes = ["a"] as const;
    const pickedNodes = ["b"] as const;

    const els = [
      <KapiTabs key="1" items={tabs} value="datos" />,
      <KapiFilterChips key="2" items={tabs} value="notas" />,
      <KapiRail key="3" items={rail} activeId="home" />,
      <KapiBreadcrumb key="4" items={crumbs} />,
      <KapiPageHeader key="5" title="Alumnos" breadcrumbs={crumbs} />,
      <KapiTree
        key="6"
        nodes={nodes}
        expandedIds={openNodes}
        defaultExpandedIds={openNodes}
        selectedIds={pickedNodes}
        defaultSelectedIds={pickedNodes}
      />,
      <KapiSteps key="7" steps={steps} current="uno" />,
      <KapiContextPanel key="8" title="Panel" sections={sections} activeId="x" />,
      <KapiPanelGroup key="9" label="Grupo" items={tabs} activeId="datos" />,
      <KapiAccordion key="10" items={accordion} openIds={openNodes} defaultOpenIds={openNodes} />,
      <KapiWizard key="11" steps={wizard} />,
      <KapiAccountMenu
        key="12"
        open
        onClose={noop}
        user={{ name: "Ana", email: "ana@example.com" }}
        items={menu}
      />,
      <KapiShell key="13" contextMenuItems={menu} />,
      <KapiNotificationBell key="14" items={notifications} />
    ];
    expect(els).toHaveLength(14);
  });

  it("datos, display y feedback", () => {
    const columns = [
      { key: "name", label: "Nombre" },
      { key: "id", label: "Id" }
    ] as const;
    const rows = [{ id: 1, name: "Ana" }] as const;
    const sizes = [10, 25, 50] as const;
    const menu = [{ label: "Abrir" }] as const;
    const ids = [1] as const;
    const pinned = { left: ["name"], right: [] } as const;
    const descriptions = [{ label: "Nombre", value: "Ana" }] as const;
    const timeline = [{ text: "Creado" }] as const;
    const actions = [{ label: "Nuevo" }] as const;
    const moreActions = [{ id: "borrar", label: "Borrar", onAction: noop }];
    const toolbar = [
      { id: "exportar", label: "Exportar", onAction: noop },
      { id: "mas", label: "Más", items: moreActions }
    ] as const;

    const els = [
      <KapiTable
        key="1"
        columns={columns}
        rows={rows}
        keyField="id"
        selectedIds={ids}
        defaultSelectedIds={ids}
        expandedIds={ids}
        defaultExpandedIds={ids}
        toolbarActions={toolbar}
        contextMenu={menu}
        rowMenu={() => menu}
        pinnedColumns={pinned}
        defaultPinnedColumns={pinned}
        pagination={{ page: 1, pageSize: 10, total: 1, onPageChange: noop, pageSizeOptions: sizes }}
      />,
      <KapiTable
        key="2"
        columns={columns}
        rows={rows}
        keyField="id"
        pagination={{ mode: "client", pageSizeOptions: sizes }}
      />,
      <KapiPagination key="3" page={1} pageSize={10} total={1} onPageChange={noop} pageSizeOptions={sizes} />,
      <KapiDescriptionList key="4" items={descriptions} />,
      <KapiTimeline key="5" items={timeline} />,
      <KapiFab key="6" actions={actions} />
    ];
    expect(els).toHaveLength(6);
  });
});

describe("los callbacks entregan arreglos mutables", () => {
  it("sirven como setter de un `useState<T[]>`", () => {
    const Screen = () => {
      const [values, setValues] = useState<string[]>([]);
      const [ids, setIds] = useState<number[]>([]);
      // Anotados con el genérico en `string`: con ítems inline, `Id` sale de ellos y un
      // `useState<string[]>` no entraría. Es la salida explícita para ids sueltos de la app.
      const checklist: KapiChecklistItem[] = [{ id: "a", label: "A" }];
      return (
        <>
          <KapiSelect multiple options={[]} value={values} onChange={setValues} />
          <KapiTagInput value={values} onChange={setValues} />
          <KapiChecklist items={checklist} value={values} onChange={setValues} />
          <KapiAccordion items={[]} openIds={values} onOpenIdsChange={setValues} />
          <KapiTree
            nodes={[]}
            expandedIds={values}
            onExpandedIdsChange={setValues}
            selectedIds={values}
            onSelectedIdsChange={setValues}
          />
          <KapiTable
            columns={[{ key: "name", label: "Nombre" }]}
            rows={[] as Row[]}
            keyField="id"
            selectedIds={ids}
            onSelectedIdsChange={setIds}
            expandedIds={ids}
            onExpandedIdsChange={setIds}
          />
        </>
      );
    };
    expect(Screen).toBeTypeOf("function");
  });

  it("el parámetro del callback es `T[]`, no `readonly T[]`", () => {
    const els = [
      <KapiSelect
        key="1"
        multiple
        options={[]}
        onChange={(value) => {
          expectTypeOf(value).toEqualTypeOf<string[]>();
        }}
      />,
      <KapiTagInput
        key="2"
        onChange={(values) => {
          expectTypeOf(values).toEqualTypeOf<string[]>();
        }}
      />,
      <KapiTree
        key="3"
        nodes={[] as KapiTreeNode[]}
        onExpandedIdsChange={(expandedIds) => {
          expectTypeOf(expandedIds).toEqualTypeOf<string[]>();
        }}
        onSelectedIdsChange={(selectedIds) => {
          expectTypeOf(selectedIds).toEqualTypeOf<string[]>();
        }}
      />,
      <KapiAccordion
        key="4"
        items={[]}
        onOpenIdsChange={(openIds) => {
          expectTypeOf(openIds).toEqualTypeOf<string[]>();
        }}
      />,
      <KapiTable
        key="5"
        columns={[{ key: "name", label: "Nombre" }]}
        rows={[] as Row[]}
        keyField="id"
        onSelectedIdsChange={(ids) => {
          expectTypeOf(ids).toEqualTypeOf<number[]>();
        }}
        onExpandedIdsChange={(ids) => {
          expectTypeOf(ids).toEqualTypeOf<number[]>();
        }}
        onPinnedColumnsChange={(pinned) => {
          expectTypeOf(pinned.left).toEqualTypeOf<string[]>();
        }}
      />
    ];
    expect(els).toHaveLength(5);
  });
});

describe("las colecciones anidadas de un ítem se leen como arreglos mutables", () => {
  it("recorrer, aplanar y ordenar datos tipados con los tipos de ítem sigue compilando", () => {
    const countNodes = (nodes: KapiTreeNode[]): number =>
      nodes.reduce((total, node) => total + 1 + countNodes(node.children ?? []), 0);
    const sortChildren = (node: KapiTreeNode) => node.children?.sort((a, b) => a.id.localeCompare(b.id));
    const flatten = (entries: KapiSelectEntry[]): KapiSelectOption[] => {
      const out: KapiSelectOption[] = [];
      for (const entry of entries) {
        if ("options" in entry) {
          const options: KapiSelectOption[] = (entry as KapiSelectGroup).options;
          out.push(...options);
        } else out.push(entry);
      }
      return out;
    };
    const submenu = (item: KapiMenuItem): KapiMenuItem[] => ("items" in item && item.items ? item.items : []);
    const commandsOf = (group: KapiCommandGroup): KapiCommand[] => group.commands;
    const keywordsOf = (command: KapiCommand): string[] => command.keywords ?? [];
    const sectionItems = (section: KapiContextPanelSection): KapiContextPanelItem[] => section.items;
    expect([countNodes, sortChildren, flatten, submenu, commandsOf, keywordsOf, sectionItems]).toHaveLength(
      7
    );
  });
});

function noop() {}
function onSelect() {}
