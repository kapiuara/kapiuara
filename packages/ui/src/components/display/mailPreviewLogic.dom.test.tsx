import { describe, expect, it } from "vitest";
import { buildMailDocument, type MailScheme } from "./mailPreviewLogic";

const build = (html: string, { scheme = "light" as MailScheme, remoteImages = false } = {}) => {
  const mail = buildMailDocument(html, { scheme, remoteImages }, new DOMParser());
  return { ...mail, doc: new DOMParser().parseFromString(mail.srcDoc, "text/html") };
};
const policy = (doc: Document) =>
  doc.head.querySelector("meta[http-equiv='Content-Security-Policy']")?.getAttribute("content") ?? "";

describe("buildMailDocument · isolation", () => {
  it("puts its own policy and base first, before anything of the mail", () => {
    const { doc, srcDoc } = build("<head><style>p{}</style></head><p>Hola</p>");
    expect(srcDoc.startsWith("<!DOCTYPE html>")).toBe(true);
    expect(doc.head.children[0]!.getAttribute("http-equiv")).toBe("Content-Security-Policy");
    expect(policy(doc)).toContain("default-src 'none'");
    expect(policy(doc)).not.toMatch(/script-src|unsafe-eval/);
    expect(doc.querySelectorAll("base")).toHaveLength(1);
    expect(doc.querySelector("base")!.getAttribute("href")).toBe("about:srcdoc");
    expect(doc.body.textContent).toBe("Hola");
  });

  it("removes what runs, embeds, redirects or connects", () => {
    const { doc } = build(`
      <meta http-equiv="refresh" content="0;url=https://evil.example">
      <base href="https://evil.example"><link rel="dns-prefetch" href="//evil.example">
      <script>1</script><iframe src="https://evil.example"></iframe><object data="x"></object><embed src="x">
      <svg><a xlink:href="https://evil.example"><text>x</text></a></svg><math></math>
      <template shadowrootmode="open"><a href="https://evil.example">x</a></template>
      <noscript><a href="https://evil.example">x</a></noscript><p onclick="x()" autofocus>Hola</p>`);
    expect(
      doc.querySelector("script,iframe,object,embed,link,svg,math,template,noscript,[onclick],[autofocus]")
    ).toBeNull();
    expect(doc.documentElement.outerHTML).not.toContain("evil.example");
    expect(doc.body.textContent).toContain("Hola");
  });

  it("links keep looking like links, say where they went and go nowhere", () => {
    const { doc } = build(
      `<a href="https://a.example/x" target="_top" ping="https://p.example" download>Ver</a>
       <a href="#arriba" title="Subir">Subir</a><a name="arriba">x</a>
       <map><area href="https://b.example"></map>
       <form action="https://c.example"><button formaction="https://d.example">Ok</button></form>`
    );
    const [link, titled, anchor] = Array.from(doc.querySelectorAll("a"));
    expect(link!.outerHTML).toBe('<a href="javascript:void(0)" title="https://a.example/x">Ver</a>');
    expect(titled!.getAttribute("title")).toBe("Subir");
    expect(anchor!.hasAttribute("href")).toBe(false);
    expect(doc.querySelector("area")!.getAttribute("href")).toBe("javascript:void(0)");
    expect(doc.querySelector("[action],[formaction],[target],[ping],[download]")).toBeNull();
  });
});

describe("buildMailDocument · remote images", () => {
  const remote = [
    '<img src="https://a.example/p.gif">',
    '<img src=" HTTP://a.example/p.gif">',
    '<img src="//a.example/p.gif">',
    '<img srcset="https://a.example/p.gif 2x">',
    '<table background="https://a.example/p.gif"></table>',
    "<p style=\"background:url('https://a.example/p.gif')\">x</p>",
    "<style>p{background:url(//a.example/p.gif)}</style>"
  ];
  it.each(remote)("%s counts as remote and is blocked by the policy unless allowed", (html) => {
    const blocked = build(html);
    expect(blocked.hasRemoteImages).toBe(true);
    expect(policy(blocked.doc)).toContain("img-src data:;");
    expect(policy(build(html, { remoteImages: true }).doc)).toContain("img-src data: https: http:;");
  });

  it("an embedded image is not remote, nor is a link", () => {
    expect(
      build('<img src="data:image/gif;base64,R0"><a href="https://a.example">x</a>').hasRemoteImages
    ).toBe(false);
  });

  it("completes an address without protocol, which would not resolve in here", () => {
    const { doc } = build('<img src="//a.example/p.gif">', { remoteImages: true });
    expect(doc.querySelector("img")!.getAttribute("src")).toBe("https://a.example/p.gif");
  });
});

describe("buildMailDocument · dark mode", () => {
  const own = `<style media="(prefers-color-scheme: dark)">b{}</style>
    <style>@media (prefers-color-scheme:dark){p{color:red}} @media (prefers-color-scheme: light){p{color:blue}}</style>`;
  const css = (doc: Document) =>
    Array.from(doc.querySelectorAll("style"), (s) => `${s.media}|${s.textContent}`).join("\n");

  it("a mail with its own dark rules gets them applied, whatever the system uses", () => {
    const dark = build(own, { scheme: "dark" });
    expect(dark.simulatedDark).toBe(false);
    expect(css(dark.doc)).not.toContain("prefers-color-scheme");
    expect(css(dark.doc)).toContain("(min-width: 0px)|b{}");
    expect(css(dark.doc)).toMatch(/@media \(min-width: 0px\)\{p\{color:red/);
    expect(css(dark.doc)).toMatch(/@media \(max-width: 0px\)\{p\{color:blue/);
    const light = build(own);
    expect(css(light.doc)).toMatch(/@media \(max-width: 0px\)\{p\{color:red/);
    expect(css(light.doc)).toMatch(/@media \(min-width: 0px\)\{p\{color:blue/);
  });

  it("without them it is a simulation", () => {
    expect(build("<p>x</p>", { scheme: "dark" }).simulatedDark).toBe(true);
    expect(build("<p>x</p>", { scheme: "light" }).simulatedDark).toBe(false);
  });
});

it("lets the background of the body reach the whole page", () => {
  const { srcDoc } = buildMailDocument(
    '<body style="background:#eee">x</body>',
    { scheme: "light", remoteImages: false },
    new DOMParser()
  );
  expect(srcDoc).not.toMatch(/html\)\{background/);
});

it("in simulated dark a blocked image is not inverted again, so its alternative text stays readable", () => {
  const css = (remoteImages: boolean) =>
    buildMailDocument(
      '<img src="https://a.example/x.png" alt="Logo">',
      { scheme: "dark", remoteImages },
      new DOMParser()
    ).srcDoc;
  expect(css(false)).toContain('img[src^="data:" i]{filter:invert(1)');
  expect(css(true)).toContain("img,video{filter:invert(1)");
});
