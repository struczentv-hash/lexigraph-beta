import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
type ActionReference = { id: string; input?: Record<string, unknown> };
type DataBinding = { property: string; bindingId: "D001" | "D002" };
type StateCondition = { property: string; operator: "equals" | "notEquals" | "greaterThan" | "greaterThanOrEqual" | "lessThan" | "lessThanOrEqual" | "includes" | "truthy"; value?: unknown };
type StateConfig = {
  builtIn?: Partial<Record<"Normal" | "Hover" | "Loading" | "Disabled" | "Error", Record<string, unknown>>>;
  custom?: Array<{ id: string; name: string; condition: StateCondition; values?: Record<string, unknown> }>;
};
type Breakpoint = "desktop" | "tablet" | "mobile";
type Node = { id: string; type: string; props?: Record<string, unknown>; responsiveProps?: Partial<Record<Breakpoint, Record<string, unknown>>>; children?: Node[]; action?: ActionReference; bindings?: DataBinding[]; stateConfig?: StateConfig };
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
function RenderNode({ node, page, viewport }: { node: Node; page: PublishedPageContext; viewport: Breakpoint }) {
  const [hovered, setHovered] = useState(false);
  const responsive = node.responsiveProps ?? {};
  const base = { ...(node.props ?? {}), ...(viewport === "mobile" ? { ...responsive.tablet, ...responsive.mobile } : viewport === "tablet" ? responsive.tablet : {}) };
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
  const effectiveNode = { ...node, props: p };
  const children = (node.children ?? []).map(child => <RenderNode key={child.id} node={child} page={page} viewport={viewport} />);
  const text = String(boundValue(effectiveNode, "text", page) ?? boundValue(effectiveNode, "label", page) ?? "");
  const style: CSSProperties = {
    background: typeof p.background === "string" ? p.background : undefined,
    color: typeof p.color === "string" ? p.color : undefined,
    padding: typeof p.padding === "string" ? p.padding : undefined,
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
      view = <section style={{ ...style, display: "flex", flexDirection: "column", gap: 12 }}>{children}</section>; break;
    case "Column":
      view = <div style={{ ...style, display: "flex", flexDirection: "column", gap: 12 }}>{children}</div>; break;
    case "Row":
      view = <div style={{ ...style, display: "flex", gap: 12, flexWrap: "wrap" }}>{children}</div>; break;
    case "Grid":
      view = <div style={{ ...style, display: "grid", gridTemplateColumns: `repeat(${Math.max(1, Math.min(6, Number(p.columns) || 2))},minmax(0,1fr))`, gap: 12 }}>{children}</div>; break;
    case "Spacer": view = <div style={{ height: String(p.height ?? "24px") }} />; break;
    case "Heading": view = <h2 style={style}>{text}</h2>; break;
    case "Text": view = <p style={style}>{text}</p>; break;
    case "Image":
      view = typeof p.src === "string" && p.src.startsWith("https://")
        ? <img src={p.src} alt={String(p.alt ?? "")} style={{ maxWidth: "100%", ...style }} />
        : <div style={style}>Image unavailable</div>; break;
    case "Icon": view = <span style={style}>{String(p.name ?? "✦")}</span>; break;
    case "Divider": view = <hr />; break;
    case "Badge": view = <span style={{ display: "inline-block", padding: "4px 10px", borderRadius: 99, background: "#e8eaff", color: "#3730a3", ...style }}>{text}</span>; break;
    case "Link":
      view = typeof p.targetSlug === "string" && /^[a-z0-9-]+$/i.test(p.targetSlug)
        ? <a href={"/p/" + encodeURIComponent(p.targetSlug)} style={{ color: "#4f46e5", textDecoration: "underline", ...style }}>{text}</a>
        : <span style={{ color: "#4f46e5", textDecoration: "underline", ...style }}>{text}</span>; break;
    case "Button":
      view = <button type="button" disabled={activeState === "Loading" || activeState === "Disabled" || node.action?.id !== "A001"} onClick={navigate}>{text}</button>; break;
    case "Input": view = <input disabled placeholder={String(p.placeholder ?? "")} />; break;
    case "Select": view = <select disabled><option>{String(p.placeholder ?? "Select")}</option></select>; break;
    case "Empty State": view = <p>{text || "Nothing here yet"}</p>; break;
    case "Error State": view = <p role="status">{text || "Something went wrong"}</p>; break;
    default: view = null;
  }
  return <div onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>{view}</div>;
}
export default function PublishedPage({ content, page }: { content: PublishedContent; page: PublishedPageContext }) {
  const [viewport, setViewport] = useState<Breakpoint>(() => window.innerWidth < 768 ? "mobile" : window.innerWidth < 1280 ? "tablet" : "desktop");
  useEffect(() => { const update = () => setViewport(window.innerWidth < 768 ? "mobile" : window.innerWidth < 1280 ? "tablet" : "desktop"); window.addEventListener("resize", update); return () => window.removeEventListener("resize", update); }, []);
  return <main style={{ minHeight: "100dvh", background: "#fff", color: "#172238", padding: "clamp(16px,4vw,48px)" }}>
    <div style={{ maxWidth: 1440, margin: "0 auto" }}><RenderNode node={content.root} page={page} viewport={viewport} /></div>
  </main>;
}
