import { createCheckControl, type CapyCheckControlProps } from "./checkControl";

export type CapyCheckboxProps = CapyCheckControlProps;

/** Checkbox de Suave (`.capy-check`). Todas las props nativas van al `<input>`; `className` a la etiqueta. */
export const CapyCheckbox = createCheckControl("checkbox", "CapyCheckbox");

export default CapyCheckbox;
