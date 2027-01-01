import { useState, type CSSProperties, type ReactNode } from "react";
type ActionReference = { id: string; input?: Record<string, unknown> };
type DataBinding = { property: string; bindingId: "D001" | "D002" };
type StateCondition = { property: string; operator: "equals" | "notEquals" | "greaterThan" | "greaterThanOrEqual" | "lessThan" | "lessThanOrEqual" | "includes" | "truthy"; value?: unknown };
type StateConfig = {
  builtIn?: Partial<Record<"Normal" | "Hover" | "Loading" | "Disabled" | "Error", Record<string, unknown>>>;
  custom?: Array<{ id: string; name: string; condition: StateCondition; values?: Record<string, unknown> }>;
};
type Node = { id: string; type: string; props?: Record<string, unknown>; children?: Node[]; action?: ActionReference; bindings?: DataBinding[]; stateConfig?: StateConfig };
export type PublishedContent = { schemaVersion: number; root: Node };
export type PublishedPageContext = { title: string; slug: string };

function boundValue(node: Node, property: string, page: PublishedPageContext): unknown {
  const binding = node.bindings?.find(item => item.property === property);
  if (!binding) return node.props?.[property];
  if (binding.bindingId === "D001") return page.title;
  if (binding.bindingId === "D002") return page.slug;
  return undefined;
}
function conditionMatches(properties: Record<string, unknown>, condition: StateCondition): boolean {
  const actual = properties[condition.property];
  switch (condition.operator) {
    case "equals": return actual === condition.value;
    case "notEquals": return actual !== condition.value;
    case "greaterThan": return typeof actual === "number" && typeof condition.value === "number" && actual > condition.value;
    case "greaterThanOrEqual": return typeof actual === "number" && typeof condition.value === "number" && actual >= condition.value;
    case "lessThan": return typeof actual === "number" && typeof condition.value === "number" && actual < condition.value;
    case "lessThanOrEqual": return typeof actual === "number" && typeof condition.value === "number" && actual <= condition.value;
    case "includes": return Array.isArray(actual) && actual.includes(condition.value);
    case "truthy": return Boolean(actual);
  }
}
function containsApplicationRegion(node: Node): boolean { return node.type === "ApplicationRegion" || (node.children ?? []).some(containsApplicationRegion); }
function RenderNode({ node, page, renderApplicationRegion, embedded }: { node: Node; page: PublishedPageContext; renderApplicationRegion?: (key: string) => ReactNode; embedded?: boolean }) {
  const [hovered, setHovered] = useState(false);
  const base = node.props ?? {};
  let activeState: "Normal" | "Hover" | "Loading" | "Disabled" | "Error" | "Custom" = "Normal";
  if (base.loading === true) activeState = "Loading";
  else if (base.error === true) activeState = "Error";
  else if (base.disabled === true) activeState = "Disabled";
  else if (hovered) activeState = "Hover";
  const customMatches = (node.stateConfig?.custom ?? []).filter(item => conditionMatches(base, item.condition));
  if (activeState === "Normal" && customMatches.length === 1) activeState = "Custom";
  const stateValues = activeState === "Custom"
    ? customMatches[0]?.values
    : node.stateConfig?.builtIn?.[activeState as "Normal" | "Hover" | "Loading" | "Disabled" | "Error"];
  const p = { ...base, ...stateValues };
  if (p.hidden === true) return null;
  const effectiveNode = { ...node, props: p };
  const children = (node.children ?? []).map(child => <RenderNode key={child.id} node={child} page={page} renderApplicationRegion={renderApplicationRegion} embedded={embedded} />);
  const text = String(boundValue(effectiveNode, "text", page) ?? boundValue(effectiveNode, "label", page) ?? "");
  const style: CSSProperties = {
    background: typeof p.background === "string" ? p.background : undefined,
    color: typeof p.color === "string" ? p.color : undefined,
    padding: typeof p.padding === "string" ? p.padding : undefined,
    width: typeof p.width === "string" && !["Section", "Container", "Stack", "Column", "Row", "Grid", "VocabularyPageTitle", "VocabularyWordList", "VocabularyAddEditForm", "VocabularySelectedWord", "VocabularySenseList"].includes(node.type) ? p.width : undefined,
    height: typeof p.height === "string" ? p.height : undefined,
    fontSize: typeof p.fontSize === "string" ? p.fontSize : undefined,
  };
  const navigate = () => {
    if (node.action?.id !== "A001") return;
    const slug = node.action.input?.slug;
    if (typeof slug === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(slug)) {
      window.location.assign("/p/" + encodeURIComponent(slug));
    }
  };
  let view: ReactNode;
  switch (node.type) {
    case "Section": case "Container": case "Stack":
      view = <section style={{ ...style, background: embedded && typeof p.background !== "string" ? "transparent" : style.background, display: "flex", flexDirection: "column", gap: typeof p.gap === "string" ? p.gap : 12 }}>{children}</section>; break;
    case "Column":
      view = <div style={{ ...style, display: "flex", flexDirection: "column", gap: typeof p.gap === "string" ? p.gap : 12 }}>{children}</div>; break;
    case "Row":
      view = <div className="published-row" style={{ ...style, display: "flex", gap: typeof p.gap === "string" ? p.gap : 12, alignItems: p.align === "start" ? "flex-start" : p.align === "end" ? "flex-end" : p.align === "stretch" ? "stretch" : "center", flexWrap: "wrap" }}>{children}</div>; break;
    case "Grid":
      view = <div style={{ ...style, display: "grid", gridTemplateColumns: `repeat(${Math.max(1, Math.min(6, Number(p.columns) || 2))},minmax(0,1fr))`, gap: typeof p.gap === "string" ? p.gap : 12 }}>{children}</div>; break;
    case "Spacer": view = <div style={{ ...style, height: String(p.height ?? "24px") }} />; break;
    case "Heading": view = <h2 style={style}>{text}</h2>; break;
    case "Text": view = <p style={style}>{text}</p>; break;
    case "Image":
      view = typeof p.src === "string" && p.src.startsWith("https://")
        ? <img src={p.src} alt={String(p.alt ?? "")} style={{ maxWidth: "100%", ...style }} />
        : <div style={style}>Image unavailable</div>; break;
    case "Icon": view = <span style={style}>{String(p.name ?? "✦")}</span>; break;
    case "Divider": view = <hr style={style} />; break;
    case "Badge": view = <span style={{ display: "inline-block", padding: "4px 10px", borderRadius: 99, background: "#e8eaff", color: "#3730a3", ...style }}>{text}</span>; break;
    case "Link":
      view = typeof p.targetSlug === "string" && /^[a-z0-9-]+$/i.test(p.targetSlug)
        ? <a href={"/p/" + encodeURIComponent(p.targetSlug)} style={{ color: "#4f46e5", textDecoration: "underline", ...style }}>{text}</a>
        : <span style={{ color: "#4f46e5", textDecoration: "underline", ...style }}>{text}</span>; break;
    case "Button":
      view = <button type="button" style={style} disabled={activeState === "Loading" || activeState === "Disabled" || node.action?.id !== "A001"} onClick={navigate}>{text}</button>; break;
    case "Input": view = <input disabled placeholder={String(p.placeholder ?? "")} style={style} />; break;
    case "Select": view = <select disabled style={style}><option>{String(p.placeholder ?? "Select")}</option></select>; break;
    case "Empty State": view = <p style={style}>{text || "Nothing here yet"}</p>; break;
    case "Error State": view = <p role="status" style={style}>{text || "Something went wrong"}</p>; break;
    case "VocabularyPageTitle": case "VocabularyWordList": case "VocabularyAddEditForm": case "VocabularySelectedWord": case "VocabularySenseList":
      view = renderApplicationRegion?.(node.type) ?? <div role="status" style={{ ...style, minHeight: 80, padding: 18 }}>Vocabulary functional block unavailable: {node.type}</div>; break;
    case "ApplicationRegion": view = renderApplicationRegion?.(String(p.regionKey ?? "")) ?? <div role="status" style={{ ...style, minHeight: 120, padding: 18 }}>Protected application region unavailable.</div>; break;
    default: view = null;
  }
  const offsetX = Number(p.offsetX) || 0, offsetY = Number(p.offsetY) || 0, rotation = Number(p.rotation) || 0;
  const hasTransform = !containsApplicationRegion(node) && (offsetX !== 0 || offsetY !== 0 || rotation !== 0);
  const ownsLayoutWidth = ["Section", "Container", "Stack", "Column", "Row", "Grid", "VocabularyPageTitle", "VocabularyWordList", "VocabularyAddEditForm", "VocabularySelectedWord", "VocabularySenseList"].includes(node.type);
  return <div
    data-published-node-type={node.type}
    onMouseEnter={() => setHovered(true)}
    onMouseLeave={() => setHovered(false)}
    style={{
      ...(ownsLayoutWidth && typeof p.width === "string" ? { width: node.type === "VocabularyWordList" && p.width === "320px" ? "27%" : p.width, minWidth: 0, boxSizing: "border-box" as const } : {}),
      ...(hasTransform ? { transform: `translate(${offsetX}px, ${offsetY}px) rotate(${rotation}deg)`, transformOrigin: "center" } : {}),
    }}
  >{view}</div>;
}
export default function PublishedPage({ content, page, onEditPage, editDiagnostic, onOpenDrafts, showEditEntryPoint, renderApplicationRegion, embedded }: {
  content: PublishedContent;
  page: PublishedPageContext;
  onEditPage?: () => void;
  editDiagnostic?: string;
  onOpenDrafts?: () => void;
  showEditEntryPoint?: boolean;
  renderApplicationRegion?: (key: string) => ReactNode;
  embedded?: boolean;
}) {
  const showAdminEditStatus = (showEditEntryPoint ?? true) && Boolean(onEditPage || editDiagnostic);
  return <main style={{ minHeight: embedded ? "auto" : "100dvh", background: embedded ? "transparent" : "#fff", color: embedded ? "var(--color-text-primary, #172238)" : "#172238", padding: embedded ? 0 : "clamp(16px,4vw,48px)" }}>
    <div style={{ maxWidth: embedded ? "none" : 1440, margin: "0 auto" }}>
      {showAdminEditStatus && <div className="page-edit-entry-point" style={{
        display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "flex-end",
        gap: 12, margin: "0 0 20px", width: "100%",
      }}>
        {editDiagnostic && <section role="status" aria-label="Edit Page availability" style={{
          flex: "1 1 280px", minWidth: 0, padding: "12px 14px", border: "1px solid #f1c98a",
          borderRadius: 10, background: "#fffaf0", color: "#713f12",
        }}>
          <strong>Edit Page is unavailable for this Page.</strong>
          <p style={{ margin: "6px 0 0", overflowWrap: "anywhere" }}>{editDiagnostic}</p>
        </section>}
        {editDiagnostic && onOpenDrafts && <button type="button" onClick={onOpenDrafts} style={{
          border: "1px solid #c7d2fe", borderRadius: 10, background: "#fff", color: "#3730a3",
          padding: "10px 14px", fontWeight: 650, cursor: "pointer",
        }}>Open Drafts &amp; Pages to fix</button>}
        {onEditPage && <button type="button" onClick={onEditPage} style={{
          border: "1px solid #c7d2fe", borderRadius: 10, background: "#fff", color: "#3730a3",
          padding: "10px 14px", fontWeight: 650, boxShadow: "0 4px 16px rgba(15,23,42,.12)", cursor: "pointer",
        }}>Edit</button>}
      </div>}
      <RenderNode node={content.root} page={page} renderApplicationRegion={renderApplicationRegion} embedded={embedded} />
    </div>
  </main>;
}
