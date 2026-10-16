import { createCheckControl, type CapyCheckControlProps } from "./checkControl";

export type CapyRadioProps = CapyCheckControlProps;

/** Radio de Suave (`.capy-check`). Agrupá con el mismo `name`. Props nativas al `<input>`; `className` a la etiqueta. */
export const CapyRadio = createCheckControl("radio", "CapyRadio");

export default CapyRadio;
