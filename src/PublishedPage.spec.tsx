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

  it("applies transforms to outer wrappers for inline and form components", () => {
    const nodes = (["Icon", "Link", "Button", "Input", "Select"] as const).map((type, index) => ({
      id: type, type, props: { name: type, text: type, label: type, offsetX: index + 1, offsetY: 2, rotation: 30 }, children: [],
    }));
    const html = renderToStaticMarkup(
      <PublishedPage page={{ title: "Transforms", slug: "transforms" }} content={{ schemaVersion: 1, root: { id: "root", type: "Section", props: {}, children: nodes } }} />,
    );
    expect((html.match(/transform:translate\(/g) ?? [])).toHaveLength(5);
    expect(html).toContain('style="transform:translate(1px, 2px) rotate(30deg);transform-origin:center"><span');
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


describe("Published Building Phase 2 layout and visibility", () => {
  it("omits hidden Components and their descendants from Published output", () => {
    const html = renderToStaticMarkup(
      <PublishedPage
        page={{ title: "Visibility", slug: "visibility" }}
        content={{
          schemaVersion: 1,
          root: {
            id: "root",
            type: "Section",
            props: {},
            children: [
              { id: "hidden", type: "Container", props: { hidden: true }, children: [
                { id: "child", type: "Text", props: { text: "Secret child" }, children: [] },
              ] },
              { id: "visible", type: "Text", props: { text: "Visible text" }, children: [] },
            ],
          },
        }}
      />,
    );
    expect(html).not.toContain("Secret child");
    expect(html).toContain("Visible text");
  });

  it("renders schema-supported container gap, Row alignment and typography", () => {
    const html = renderToStaticMarkup(
      <PublishedPage
        page={{ title: "Layout", slug: "layout" }}
        content={{
          schemaVersion: 1,
          root: {
            id: "root",
            type: "Row",
            props: { gap: "18px", align: "start", fontSize: "20px" },
            children: [{ id: "text", type: "Text", props: { text: "Layout text", fontSize: "20px" }, children: [] }],
          },
        }}
      />,
    );
    expect(html).toContain("gap:18px");
    expect(html).toContain("align-items:flex-start");
    expect(html).toContain("font-size:20px");
  });
});


describe("Published Vocabulary functional block layout sizing", () => {
  it("applies saved functional block widths to the flex item wrapper instead of shrinking to intrinsic content", () => {
    const html = renderToStaticMarkup(
      <PublishedPage
        page={{ title: "Vocabulary", slug: "vocabulary" }}
        content={{ schemaVersion: 1, root: { id: "root", type: "Row", props: { width: "100%", gap: "24px" }, children: [
          { id: "word-list", type: "VocabularyWordList", props: { width: "320px" }, children: [] },
          { id: "details", type: "Column", props: { width: "70%" }, children: [
            { id: "selected", type: "VocabularySelectedWord", props: { width: "100%" }, children: [] },
          ] },
        ] } }}
        renderApplicationRegion={key => <section data-runtime-block={key}>Runtime block</section>}
      />,
    );
    expect(html).toContain('class="published-row"');
    expect(html).toContain('data-published-node-type="VocabularyWordList"');
    expect(html).toContain('style="width:27%;min-width:0;box-sizing:border-box"');
    expect(html).toContain('data-published-node-type="Column"');
    expect(html).toContain('style="width:70%;min-width:0;box-sizing:border-box"');
    expect(html).toContain("Runtime block");
  });
});

describe("Protected ApplicationRegion rendering", () => {
  it("mounts only the explicitly supplied protected runtime region inside the shared Page tree", () => {
    const html = renderToStaticMarkup(
      <PublishedPage
        page={{ title: "Vocabulary shell", slug: "vocabulary-shell" }}
        content={{ schemaVersion: 1, root: { id: "root", type: "Section", props: {}, children: [
          { id: "region", type: "ApplicationRegion", props: { regionKey: "VOCABULARY" }, children: [] },
        ] } }}
        renderApplicationRegion={key => key === "VOCABULARY" ? <section>Protected Vocabulary Runtime</section> : null}
      />,
    );
    expect(html).toContain("Protected Vocabulary Runtime");
    expect(html).not.toContain("Protected application region unavailable.");
  });
});
describe("Existing Page Edit Mode entry visibility", () => {
  const content = { schemaVersion: 1, root: { id: "root", type: "Text", props: { text: "Page content" }, children: [] } };

  it("does not render an Edit Page control for ordinary published visitors", () => {
    const html = renderToStaticMarkup(
      <PublishedPage page={{ title: "Public Page", slug: "public-page" }} content={content} />,
    );
    expect(html).not.toContain("Edit");
  });

  it("renders the contextual control only when the authenticated Admin callback is supplied", () => {
    const html = renderToStaticMarkup(
      <PublishedPage page={{ title: "Admin Page", slug: "admin-page" }} content={content} onEditPage={() => undefined} />,
    );
    expect(html).toContain("Edit");
  });

  it("keeps the edit entry point hidden when the global Admin toggle is OFF", () => {
    const html = renderToStaticMarkup(
      <PublishedPage
        page={{ title: "Admin Page", slug: "admin-page" }}
        content={content}
        onEditPage={() => undefined}
        showEditEntryPoint={false}
      />,
    );
    expect(html).not.toContain("Edit");
  });
  it("keeps the Admin edit control in normal document flow instead of overlaying the app header", () => {
    const html = renderToStaticMarkup(
      <PublishedPage page={{ title: "Admin Page", slug: "admin-page" }} content={content} onEditPage={() => undefined} />,
    );
    expect(html).toContain("display:flex");
    expect(html).toContain("justify-content:flex-end");
    expect(html).not.toContain("position:fixed");
    expect(html.indexOf("Edit")).toBeLessThan(html.indexOf("Page content"));
  });

  it("shows the eligibility diagnostic and Drafts & Pages recovery action for Admin", () => {
    const html = renderToStaticMarkup(
      <PublishedPage
        page={{ title: "Invalid Link Page", slug: "invalid-link-page" }}
        content={content}
        editDiagnostic="Page Link target must reference an already-published Page Link destination."
        onOpenDrafts={() => undefined}
      />,
    );
    expect(html).toContain("Edit Page is unavailable for this Page.");
    expect(html).toContain("Page Link target must reference an already-published Page Link destination.");
    expect(html).toContain("Open Drafts &amp; Pages to fix");
  });
});

describe("Embedded Application Page rendering", () => {
  it("does not create a transform containing an ApplicationRegion when all offsets and rotation are zero", () => {
    const html = renderToStaticMarkup(
      <PublishedPage
        page={{ title: "Graph shell", slug: "graph-shell" }}
        embedded
        content={{ schemaVersion: 1, root: { id: "root", type: "Section", props: { offsetX: 24, rotation: 12 }, children: [
          { id: "region", type: "ApplicationRegion", props: { regionKey: "GRAPH" }, children: [] },
        ] } }}
        renderApplicationRegion={() => <section>Graph runtime</section>}
      />,
    );
    expect(html).toContain("Graph runtime");
    expect(html).not.toContain("transform:");
  });

  it("uses application theme text and transparent default Section surfaces when embedded", () => {
    const html = renderToStaticMarkup(
      <PublishedPage
        page={{ title: "Graph shell", slug: "graph-shell" }}
        embedded
        content={{ schemaVersion: 1, root: { id: "root", type: "Section", props: {}, children: [
          { id: "text", type: "Text", props: { text: "Theme-aware text" }, children: [] },
        ] } }}
      />,
    );
    expect(html).toContain("var(--color-text-primary, #172238)");
    expect(html).toContain("background:transparent");
    expect(html).not.toContain("color:#172238");
  });
});
