// Stand-in for Cloudflare's `window.turnstile`, only for the demo: the real script needs the
// network and a public site key, and the demo has to render the same offline and in the visual tests.

type Options = {
  size?: string;
  callback?: (token: string) => void;
  "expired-callback"?: () => void;
};

export const installTurnstileStub = (): void => {
  const target = globalThis as { turnstile?: unknown };
  if (target.turnstile) return;
  let count = 0;
  const widgets = new Map<string, { host: HTMLElement; options: Options }>();

  const draw = (id: string) => {
    const widget = widgets.get(id);
    if (!widget) return;
    widget.host.replaceChildren();
    const box = document.createElement("div");
    box.style.cssText =
      "display:flex;align-items:center;gap:12px;width:" +
      (widget.options.size === "flexible" ? "100%;min-width:300px" : "300px") +
      ";height:65px;box-sizing:border-box;" +
      "padding:0 12px;border:1px solid var(--kapi-divider);border-radius:4px;background:var(--kapi-card);" +
      "color:var(--kapi-text)";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "kapi-btn kapi-btn--outline kapi-btn--sm";
    button.textContent = "Verificar";
    button.addEventListener("click", () => {
      widget.options.callback?.(`demo-token-${Date.now().toString(36)}`);
      button.textContent = "Verificado";
      button.disabled = true;
    });
    const label = document.createElement("span");
    label.textContent = "Simulación de Turnstile";
    box.append(button, label);
    widget.host.append(box);
  };

  target.turnstile = {
    render: (host: HTMLElement, options: Options) => {
      const id = `demo-${++count}`;
      widgets.set(id, { host, options });
      draw(id);
      return id;
    },
    reset: (id?: string) => id !== undefined && draw(id),
    remove: (id?: string) => {
      if (id === undefined) return;
      widgets.get(id)?.host.replaceChildren();
      widgets.delete(id);
    }
  };
};
