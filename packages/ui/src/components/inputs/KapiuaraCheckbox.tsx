import { createCheckControl, type KapiuaraCheckControlProps } from "./checkControl";

export type KapiuaraCheckboxProps = KapiuaraCheckControlProps;

/** Checkbox (`.kapiuara-check`). Todas las props nativas van al `<input>`; `className` a la etiqueta. */
export const KapiuaraCheckbox = createCheckControl("checkbox", "KapiuaraCheckbox");
