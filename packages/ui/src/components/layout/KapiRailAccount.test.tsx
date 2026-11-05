import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiAccountMenu } from "./KapiAccountMenu";
import { KapiRail } from "./KapiRail";
import { KapiRailAccount } from "./KapiRailAccount";

const USER = { name: "Ana Pérez", email: "ana@uner.edu.ar" };

const Rail = ({ variant }: { variant?: "labeled" | "compact" }) => {
  const [open, setOpen] = useState(false);
  return (
    <KapiRail
      items={[{ id: "inicio", label: "Inicio", icon: <span>·</span> }]}
      {...(variant !== undefined && { variant })}
      footer={
        <>
          <KapiRailAccount user={USER} open={open} onClick={() => setOpen((o) => !o)} />
          <KapiAccountMenu open={open} onClose={() => setOpen(false)} user={USER} />
        </>
      }
    />
  );
};

describe("KapiRailAccount (DOM)", () => {
  it("dibuja el disparador de cuenta del rail con iniciales y «Cuenta», sin clases a mano", async () => {
    const { user, container } = renderKapi(<Rail />);
    const trigger = screen.getByRole("button", { name: /Cuenta/ });
    expect(trigger).toHaveClass("kapi-rail__item", "kapi-rail__item--account");
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger.querySelector(".kapi-rail__avatar")).toHaveTextContent("AP");
    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("menu")).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("`user.initials` pisa las iniciales calculadas y `label` el texto", () => {
    renderKapi(<KapiRailAccount user={{ name: "Ana Pérez", initials: "NA" }} label="Mi cuenta" />);
    const trigger = screen.getByRole("button", { name: /Mi cuenta/ });
    expect(trigger.querySelector(".kapi-rail__avatar")).toHaveTextContent("NA");
  });

  it("en un rail compact no hay texto visible: el nombre va en aria-label", () => {
    renderKapi(<Rail variant="compact" />);
    const trigger = screen.getByRole("button", { name: "Cuenta" });
    expect(trigger).toHaveAttribute("aria-label", "Cuenta");
    expect(trigger.querySelector(".kapi-rail__label")).toBeNull();
  });

  it("`labels.account` del rail cambia el texto por defecto", () => {
    renderKapi(<KapiRailAccount user={USER} labels={{ account: "Account" }} />);
    expect(screen.getByRole("button", { name: /Account/ })).toBeInTheDocument();
  });

  it("el footer del rail sigue aceptando contenido libre (comportamiento previo)", () => {
    renderKapi(
      <KapiRail items={[{ id: "a", label: "A", icon: <span>·</span> }]} footer={<span>pie</span>} />
    );
    expect(screen.getByText("pie")).toBeInTheDocument();
  });
});
