import { createCheckControl, type KapiCheckControlProps } from "./checkControl";

export type KapiCheckboxProps = KapiCheckControlProps;

/** Checkbox (`.kapi-check`). Todas las props nativas van al `<input>`; `className` a la etiqueta. */
export const KapiCheckbox = createCheckControl("checkbox", "KapiCheckbox");
