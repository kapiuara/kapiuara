import { createCheckControl, type KapiuaraCheckControlProps } from "./checkControl";

export type KapiuaraRadioProps = KapiuaraCheckControlProps;

/** Radio (`.kapiuara-check`). Agrupá con el mismo `name`. Props nativas al `<input>`; `className` a la etiqueta. */
export const KapiuaraRadio = createCheckControl("radio", "KapiuaraRadio");
