import { useState } from "react";

type Destination = "create" | "drafts" | "edit";
type Viewport = "desktop" | "tablet" | "mobile";
const destinations: Array<{id:Destination;label:string;description:string}> = [
 {id:"create",label:"Create new draft",description:"Author a new Draft in the Building Workspace."},
 {id:"drafts",label:"Draft",description:"Manage existing Drafts."},
 {id:"edit",label:"Edit mode",description:"Edit existing Access settings and UI outside the Builder flow."}
];
const widths:Record<Viewport,number>={desktop:1440,tablet:768,mobile:390};

export default function BuildingModeWorkspace(){
 const [destination,setDestination]=useState<Destination>("create");
 const [viewport,setViewport]=useState<Viewport>("desktop");
 const [sidebar,setSidebar]=useState<"layers"|"components">("layers");
 const [properties,setProperties]=useState<"content"|"style"|"advanced"|"interactions">("content");
 return <section className="building-mode-page">
  <header className="building-mode-heading"><div><p className="eyebrow">ADMIN CONSOLE / CUSTOM CONFIGURATION / BUILDING MODE</p><h1>Building Mode</h1><p>Visual workspace for official Lexigraph Pages.</p></div><span className="role-tag">ADMIN ONLY</span></header>
  <nav className="building-mode-subnav" aria-label="Building Mode">{destinations.map(item=><button key={item.id} type="button" className={destination===item.id?"active":""} aria-current={destination===item.id?"page":undefined} onClick={()=>setDestination(item.id)}><strong>{item.label}</strong><small>{item.description}</small></button>)}</nav>
  {destination!=="create"?<section className="content-card building-mode-placeholder"><span aria-hidden="true">{destination==="drafts"?"▤":"⌘"}</span><h2>{destination==="drafts"?"Draft management":"Edit mode"}</h2><p>{destination==="drafts"?"Draft management surface. Persistence, recovery and lifecycle operations are deferred to Phase D.":"This protected entry point is reserved for editing existing Access settings and UI. Editing is disabled until authorization and System Page protection policies are resolved."}</p><small>{destination==="drafts"?"Phase B shell · Phase D lifecycle":"No Access/UI mutation in Phase B"}</small></section>:
  <div className="building-editor">
   <header className="building-editor-toolbar"><strong>▧ Page Builder <small>New draft · Not saved</small></strong><div role="group" aria-label="Preview viewport">{(["desktop","tablet","mobile"] as const).map(v=><button key={v} type="button" className={viewport===v?"active":""} aria-pressed={viewport===v} onClick={()=>setViewport(v)}>{v[0].toUpperCase()+v.slice(1)}</button>)}</div><span>PHASE B</span></header>
   <div className="building-editor-body">
    <aside className="building-editor-sidebar"><div className="building-tabs" role="tablist" aria-label="Sidebar">{(["layers","components"] as const).map(v=><button key={v} type="button" role="tab" aria-selected={sidebar===v} className={sidebar===v?"active":""} onClick={()=>setSidebar(v)}>{v[0].toUpperCase()+v.slice(1)}</button>)}</div>
     {sidebar==="layers"?<><p className="building-kicker">PAGE STRUCTURE</p><div className="building-layer">▣ <strong>Page</strong><small>Root</small></div><p className="building-muted">The hierarchy will populate when component authoring is introduced in Phase C.</p></>:<><p className="building-kicker">COMPONENT LIBRARY</p><div className="building-empty">Component browsing shell. Insertion and authoring belong to Phase C.</div></>}
    </aside>
    <main className="building-canvas-area"><div className="building-canvas-meta"><span>PAGE CANVAS</span><span>{widths[viewport]} px viewport</span></div><div className="building-canvas-scroll"><div className={"building-page-frame "+viewport} style={{width:widths[viewport]}}><div><span>✦</span><h2>Your page starts here</h2><p>1440 × 900 Page canvas · Default background #FFFFFF</p></div></div></div><footer>Page background <strong>#FFFFFF</strong><span>Canvas frame <strong>1440 × 900</strong></span></footer></main>
    <aside className="building-editor-properties"><strong className="building-properties-title">Properties <small>PAGE</small></strong><div className="building-tabs building-properties-tabs" role="tablist" aria-label="Property groups">{(["content","style","advanced","interactions"] as const).map(v=><button key={v} type="button" role="tab" aria-selected={properties===v} className={properties===v?"active":""} onClick={()=>setProperties(v)}>{v[0].toUpperCase()+v.slice(1)}</button>)}</div><p className="building-kicker">{properties.toUpperCase()}</p><h3>Page settings</h3><p className="building-muted">Page-level context is selected. Detailed property editing is outside the Phase B shell.</p></aside>
   </div>
  </div>}
 </section>;
}
