import { Check } from "lucide-react";
import { KapiMenuButton, type KapiMenuItem } from "@kapiuara/ui";
import { CATALOG } from "./catalog";
import { SCREEN_GROUP } from "./views/screens/screenCtx";

export type ScreenPickerProps = {
  /** Id of the screen currently shown. */
  active: string;
  /** Called with the id of the screen the user picked. */
  onSelect: (id: string) => void;
};

/**
 * Demo chrome shared by every screen: a menu button listing the sections of the screens group, derived from
 * `CATALOG` so it can never drift from the real list. Screens replace the catalog panel with their own, so
 * without this control most of them could only be reached by typing the hash by hand.
 */
export const ScreenPicker = ({ active, onSelect }: ScreenPickerProps) => {
  const sections = CATALOG.find((g) => g.id === SCREEN_GROUP)?.sections ?? [];

  const items: KapiMenuItem[] = sections.map((s) => ({
    label: s.label,
    // The menu item has no "current" state of its own: the check mark and its sr-only text carry it, and the
    // spacer keeps the labels of the other items aligned with it.
    icon:
      s.id === active ? (
        <>
          <Check size={15} strokeWidth={2.4} aria-hidden="true" />
          <span className="kapi-sr-only">Pantalla actual</span>
        </>
      ) : (
        <span aria-hidden="true" style={{ display: "inline-block", width: 15 }} />
      ),
    onClick: () => onSelect(s.id)
  }));

  const currentLabel = sections.find((s) => s.id === active)?.label ?? "Pantallas";
  return <KapiMenuButton label={currentLabel} items={items} aria-label={`Pantalla: ${currentLabel}`} />;
};
