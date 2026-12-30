import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import PublishedPage from "./PublishedPage.js";

describe("Published Building component transforms and Data Bindings", () => {
  it("renders typed sizing, offsets and rotation in the Published Page", () => {
    const html = renderToStaticMarkup(
      <PublishedPage
        page={{ title: "Published Title", slug: "published-title" }}
        content={{
          schemaVersion: 1,
          root: {
            id: "root",
            type: "Text",
            props: { text: "Fallback", width: "320px", height: "80px", offsetX: 12, offsetY: -8, rotation: 45 },
            bindings: [{ property: "text", bindingId: "D001" }],
            children: [],
          },
        }}
      />,
    );
    expect(html).toContain("Published Title");
    expect(html).toContain("width:320px");
    expect(html).toContain("height:80px");
    expect(html).toContain("translate(12px, -8px) rotate(45deg)");
  });

  it("renders only approved Page-context Data Bindings", () => {
    const html = renderToStaticMarkup(
      <PublishedPage
        page={{ title: "About Lexigraph", slug: "about-lexigraph" }}
        content={{
          schemaVersion: 1,
          root: {
            id: "root",
            type: "Text",
            props: { text: "Fallback" },
            bindings: [{ property: "text", bindingId: "D002" }],
            children: [],
          },
        }}
      />,
    );
    expect(html).toContain("about-lexigraph");
    expect(html).not.toContain("Fallback");
  });
});
