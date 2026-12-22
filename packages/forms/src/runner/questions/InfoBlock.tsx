import { KapiCallout } from "@kapiuara/ui";
import type { KapiFormInfoBlock } from "../../model";
import type { QuestionProps } from "./types";

/** Un bloque informativo: se lee, no se responde y no lleva número. */
export const InfoBlock = ({ id, label, help }: QuestionProps<KapiFormInfoBlock>) =>
  help === undefined ? (
    <KapiCallout id={id}>{label}</KapiCallout>
  ) : (
    <KapiCallout id={id} title={label}>
      {help}
    </KapiCallout>
  );
