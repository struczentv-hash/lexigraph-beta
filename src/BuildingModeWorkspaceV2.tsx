import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
type ApiRequest=<T,>(path:string,init?:RequestInit)=>Promise<T>;
type Kind="Section"|"Container"|"Column"|"Row"|"Grid"|"Stack"|"Spacer"|"Text"|"Heading"|"Image"|"Icon"|"Divider"|"Badge"|"Link"|"Button"|"Input"|"Select"|"Empty State"|"Error State"|"ApplicationRegion"|"VocabularyPageTitle"|"VocabularyWordList"|"VocabularyAddEditForm"|"VocabularySelectedWord"|"VocabularySenseList";
type StateCondition={property:string;operator:"equals"|"notEquals"|"greaterThan"|"greaterThanOrEqual"|"lessThan"|"lessThanOrEqual"|"includes"|"truthy";value?:unknown};
type StateConfig={builtIn?:Partial<Record<"Normal"|"Hover"|"Loading"|"Disabled"|"Error",Record<string,unknown>>>;custom?:Array<{id:string;name:string;condition:StateCondition;values?:Record<string,unknown>;sourceDefinitionId?:string;sourceVersion?:number}>};
export type Node={id:string;type:Kind;props:Record<string,unknown>;children:Node[];notes?:string;action?:{id:string;input?:Record<string,unknown>};bindings?:{property:string;bindingId:"D001"|"D002"}[];stateConfig?:StateConfig};
type Content={schemaVersion:1;root:Node};
type Draft={revision:number;content:Content};
type Page={id:string;title:string;slug:string;exposure:"NAVIGATION"|"PAGE_LINK"|"UNLISTED";activeVersionNumber:number|null;draft?:Draft|null};
type PublishedVersion={id:string;versionNumber:number;contentHash:string;publishedByAdminId:string;createdAt:string};
type VersionDetail=PublishedVersion&{content:Content};
type PublicationEvent={id:string;action:"PUBLISHED"|"ROLLED_BACK";activatedVersionNumber:number;previousVersionNumber:number|null;actorAdminId:string;createdAt:string};
type NavigationTrigger={id:string;label:string;pageId:string;position:number;page:{title:string;slug:string;activeVersionNumber:number}};
type StateDefinition={id:string;name:string;scope:"SHARED"|"COMPONENT";componentType?:Kind;condition:StateCondition;values?:Record<string,unknown>;version:number};
type PropertySchema={type:string;readOnly?:boolean;systemManaged?:boolean;required?:boolean;maxLength?:number;group?:string;min?:number;max?:number;step?:number;units?:string[];values?:string[]};
type ActionDefinition={id:string;key:string;version:number;roles:readonly string[];sideEffect:"NONE"|"NAVIGATION"|"MUTATION";preview:"SIMULATE"|"DISABLE"|"READ_ONLY"};
type DataBindingDefinition={id:string;key:string;type:string};
const kinds:Kind[]=["Section","Container","Column","Row","Grid","Stack","Spacer","Text","Heading","Image","Icon","Divider","Badge","Link","Button","Input","Select","Empty State","Error State"];
type ValidationIssue={componentId:string;componentType:string;property:string;message:string;group:"content"|"layout"|"style"|"advanced"|"interactions"};
function collectDraftValidationIssues(content:Content,schemas:Record<string,Record<string,PropertySchema>>,pages:Page[]):ValidationIssue[]{
 const issues:ValidationIssue[]=[];
 const visit=(node:Node)=>{
  const schema=schemas[node.type]??{};
  const groupFor=(property:string):ValidationIssue["group"]=>property==="action"||property==="bindings"?"interactions":schema[property]?.group==="Layout"?"layout":schema[property]?.group==="Appearance"?"style":schema[property]?.group==="Advanced"?"advanced":schema[property]?.group==="Behavior"?"interactions":"content";
  for(const [key,definition] of Object.entries(schema)){
   const value=node.props[key];
   if(definition.required&&(value===undefined||value===null||value==="")){issues.push({componentId:node.id,componentType:node.type,property:key,message:node.type+" requires "+key+".",group:groupFor(key)});continue;}
   if(value===undefined||value===null||value==="")continue;
   let invalid="";
   if(definition.type==="Number"&&(typeof value!=="number"||!Number.isFinite(value)||(definition.min!==undefined&&Number(value)<definition.min)||(definition.max!==undefined&&Number(value)>definition.max)))invalid=key+" must be a number within its supported range.";
   else if(definition.type==="Enum"&&(typeof value!=="string"||!definition.values?.includes(value)))invalid=key+" must use one of the supported values.";
   else if(definition.type==="Color"&&(typeof value!=="string"||!/^(#[0-9a-fA-F]{3,8}|rgba?\([\d\s.,%]+\)|hsla?\([\d\s.,%deg]+\))$/.test(value)))invalid=key+" must be a valid color.";
   else if(typeof value==="string"&&definition.maxLength!==undefined&&value.length>definition.maxLength)invalid=key+" exceeds "+definition.maxLength+" characters.";
   else if(typeof value==="string"&&definition.units?.length&&value!=="auto"){
    const tokens=value.trim().split(/\s+/);
    const validToken=(token:string)=>token==="0"||definition.units!.some(unit=>token.endsWith(unit)&&/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(token.slice(0,-unit.length)));
    const valid=key==="padding"?tokens.length>=1&&tokens.length<=4&&tokens.every(validToken):tokens.length===1&&validToken(tokens[0]);
    if(!valid)invalid=key+" must use approved units: "+definition.units.join(", ")+".";
   }
   if(invalid)issues.push({componentId:node.id,componentType:node.type,property:key,message:invalid,group:groupFor(key)});
  }
  if(node.action&&node.type!=="Button")issues.push({componentId:node.id,componentType:node.type,property:"action",message:"Only Button Components can host a registered Action.",group:"interactions"});
  if(node.type==="Link"&&typeof node.props.targetSlug==="string"&&node.props.targetSlug.trim()&&
   !pages.some(page=>page.slug===node.props.targetSlug&&page.exposure==="PAGE_LINK"&&page.activeVersionNumber!==null)){
   issues.push({componentId:node.id,componentType:node.type,property:"targetSlug",message:"Page Link target must reference an already-published Page Link destination.",group:"content"});
  }
  if(node.action?.id==="A001"&&
   !pages.some(page=>page.slug===String(node.action?.input?.slug??"")&&page.activeVersionNumber!==null)){
   issues.push({componentId:node.id,componentType:node.type,property:"actionTarget",message:"Action A001 target must reference an already-published Page.",group:"interactions"});
  }
  for(const binding of node.bindings??[])if(!schema[binding.property]||!["String","DataBindingReference"].includes(schema[binding.property].type))issues.push({componentId:node.id,componentType:node.type,property:"bindings",message:"Data Binding target is not supported by this Component Property.",group:"interactions"});
  for(const child of node.children)visit(child);
 };
 visit(content.root);
 return issues;
}
const blank=():Content=>({schemaVersion:1,root:{id:"root",type:"Section",props:{background:"#FFFFFF",padding:"24px"},children:[]}});
function SchemaPropertyField({name,schema,value,mixed=false,onChange}:{name:string;schema:PropertySchema;value:unknown;mixed?:boolean;onChange:(value:unknown)=>void}){
 const title=name.replace(/([A-Z])/g," $1").replace(/^./,value=>value.toUpperCase());
 if(schema.type==="Boolean")return <label className="building-schema-toggle">{title}<input data-building-property={name} type="checkbox" checked={!mixed&&value===true} onChange={event=>onChange(event.target.checked)}/>{mixed&&<small>Mixed values</small>}</label>;
 if(schema.type==="Enum")return <label>{title}<select data-building-property={name} value={mixed?"__mixed__":String(value??"")} onChange={event=>onChange(event.target.value)}><option value="__mixed__" disabled>Mixed values</option>{(schema.values??[]).map(option=><option key={option} value={option}>{option}</option>)}</select></label>;
 return <label>{title}<input data-building-property={name} type={schema.type==="Number"?"number":"text"} min={schema.min} max={schema.max} step={schema.step} value={mixed?"":String(value??"")} placeholder={mixed?"Mixed values":schema.units?.length?"Units: "+schema.units.join(", "):""} onChange={event=>onChange(schema.type==="Number"?Number(event.target.value):event.target.value)}/></label>;
}
const id=()=>crypto.randomUUID();
function cloneWithNewIds(node:Node):Node{return {...node,id:id(),children:node.children.map(cloneWithNewIds)};}
export function wrapNodes(root:Node,sourceIds:string[],wrapperId:string):Node{
 const roots=selectionRoots(root,sourceIds).filter(value=>value!=="root");if(roots.length<2)return root;
 const parents=roots.map(value=>parentOf(root,value));if(parents.some(value=>!value)||new Set(parents).size!==1)return root;
 const parentId=parents[0] as string,parent=locate(root,parentId);if(!parent||!container(parent.type))return root;
 const selectedSet=new Set(roots),children:Node[]=[],nextChildren:Node[]=[];let inserted=false;
 for(const child of parent.children){if(selectedSet.has(child.id)){children.push(child);if(!inserted){nextChildren.push({id:wrapperId,type:"Container",props:{},children});inserted=true;}}else nextChildren.push(child);}
 return !inserted||children.length!==roots.length?root:patch(root,parentId,current=>({...current,children:nextChildren}));
}
export function unwrapNode(root:Node,targetId:string):Node{
 if(targetId==="root")return root;const target=locate(root,targetId),parentId=parentOf(root,targetId);if(!target||!parentId||!container(target.type))return root;
 return patch(root,parentId,parent=>({...parent,children:parent.children.flatMap(child=>child.id===targetId?target.children:[child])}));
}
export function duplicateNodes(root:Node,sourceIds:string[]):{root:Node;ids:string[]}{
 const roots=selectionRoots(root,sourceIds).filter(value=>value!=="root");if(!roots.length)return {root,ids:[]};const selectedSet=new Set(roots),ids:string[]=[];
 const next=(node:Node):Node=>({...node,children:node.children.flatMap(child=>{const updated=next(child);if(!selectedSet.has(child.id))return [updated];const copy=cloneWithNewIds(child);const collect=(item:Node)=>{ids.push(item.id);item.children.forEach(collect);};collect(copy);return [updated,copy];})});
 return {root:next(root),ids};
}
const container=(k:Kind)=>["Section","Container","Column","Row","Grid","Stack"].includes(k);
function patch(n:Node,target:string,fn:(n:Node)=>Node):Node{return n.id===target?fn(n):{...n,children:n.children.map(c=>patch(c,target,fn))};}
function locate(n:Node,target:string):Node|null{if(n.id===target)return n;for(const c of n.children){const x=locate(c,target);if(x)return x;}return null;}
function append(n:Node,parent:string,child:Node):Node{return n.id===parent?{...n,children:[...n.children,child]}:{...n,children:n.children.map(c=>append(c,parent,child))};}
function reorder(n:Node,target:string,delta:number):Node{const i=n.children.findIndex(c=>c.id===target);if(i>=0){const next=[...n.children],j=Math.max(0,Math.min(next.length-1,i+delta));const [item]=next.splice(i,1);next.splice(j,0,item);return {...n,children:next};}return {...n,children:n.children.map(c=>reorder(c,target,delta))};}
function parentOf(n:Node,target:string):string|null{for(const c of n.children){if(c.id===target)return n.id;const p=parentOf(c,target);if(p)return p;}return null;}
export function selectionRoots(root:Node,ids:string[]):string[]{const selectedSet=new Set(ids);const roots:string[]=[];const visit=(node:Node,ancestorSelected:boolean)=>{const active=selectedSet.has(node.id);if(active&&!ancestorSelected)roots.push(node.id);for(const child of node.children)visit(child,ancestorSelected||active);};visit(root,false);return roots;}
export function normalizeSelection(root:Node,ids:string[]):string[]{const roots=selectionRoots(root,ids);return roots.length?roots:[root.id];}
type HistoryEntry={content:Content;selectedIds:string[]};
function removeMany(node:Node,ids:Set<string>):Node{return {...node,children:node.children.filter(child=>!ids.has(child.id)).map(child=>removeMany(child,ids))};}
function isWithin(node:Node,ancestorId:string,targetId:string):boolean{const ancestor=locate(node,ancestorId);return !!ancestor&&!!locate(ancestor,targetId);}
export function moveNodes(root:Node,sourceIds:string[],targetId:string,asChild:boolean):Node{
 const roots=selectionRoots(root,sourceIds).filter(value=>value!=="root");
 if(!roots.length||roots.includes(targetId)||roots.some(sourceId=>isWithin(root,sourceId,targetId)))return root;
 const parents=roots.map(sourceId=>parentOf(root,sourceId));
 if(parents.some(parent=>!parent)||new Set(parents).size!==1)return root;
 const nodes=roots.map(sourceId=>locate(root,sourceId)).filter((node):node is Node=>!!node);
 const detached=removeMany(root,new Set(roots));
 if(asChild){const target=locate(detached,targetId);if(!target||!container(target.type))return root;return appendMany(detached,targetId,nodes);}
 const parentId=parentOf(detached,targetId);if(!parentId||parentId!==parents[0])return root;
 return insertManyAfter(detached,parentId,targetId,nodes);
}
function appendMany(node:Node,parentId:string,nodes:Node[]):Node{return node.id===parentId?{...node,children:[...node.children,...nodes]}:{...node,children:node.children.map(child=>appendMany(child,parentId,nodes))};}
function insertManyAfter(node:Node,parentId:string,targetId:string,nodes:Node[]):Node{if(node.id===parentId){const index=node.children.findIndex(child=>child.id===targetId);if(index<0)return node;const children=[...node.children];children.splice(index+1,0,...nodes);return {...node,children};}return {...node,children:node.children.map(child=>insertManyAfter(child,parentId,targetId,nodes))};}
function Preview({node,selected,selectedIds,onSelect,onDragEnd,onResizeEnd,onInlineEdit,readonly=false,page,renderApplicationRegion,rootNodeId,siblingIndex=0,siblingCount=1}:{node:Node;selected:string;selectedIds?:string[];rootNodeId?:string;siblingIndex?:number;siblingCount?:number;onSelect:(id:string,additive?:boolean)=>void;onDragEnd?:(id:string,dx:number,dy:number,dragSelection?:string[])=>void;onResizeEnd?:(id:string,width:number,height:number,handle:string)=>void;onInlineEdit?:(id:string,value:string)=>void;readonly?:boolean;page?:{title:string;slug:string};renderApplicationRegion?:(key:string)=>ReactNode}){
 const isSelected=node.type!=="ApplicationRegion"&&(selectedIds?selectedIds.includes(node.id):selected===node.id);
 const drag=useRef<{pointerId:number;x:number;y:number;dx:number;dy:number;snapX:number;snapY:number;left:number;top:number;width:number;height:number;additive:boolean;selectedIds:string[]}|null>(null);const dragListeners=useRef<{move:(event:PointerEvent)=>void;up:(event:PointerEvent)=>void;cancel:(event:PointerEvent)=>void}|null>(null);const clearDragListeners=()=>{const listeners=dragListeners.current;if(!listeners)return;window.removeEventListener("pointermove",listeners.move);window.removeEventListener("pointerup",listeners.up);window.removeEventListener("pointercancel",listeners.cancel);dragListeners.current=null;};const [dragDelta,setDragDelta]=useState({x:0,y:0});const [guides,setGuides]=useState<{x:number|null;y:number|null;frameTop:number;frameLeft:number;frameWidth:number;frameHeight:number}>({x:null,y:null,frameTop:0,frameLeft:0,frameWidth:0,frameHeight:0});const resize=useRef<{pointerId:number;handle:string;x:number;y:number;width:number;height:number;dx:number;dy:number}|null>(null);const [resizeDelta,setResizeDelta]=useState({x:0,y:0});const [editingText,setEditingText]=useState(false);const [draftText,setDraftText]=useState("");const cancelInlineEdit=useRef(false);const inlineTextRef=useRef<HTMLElement|null>(null);useEffect(()=>{if(editingText&&inlineTextRef.current){inlineTextRef.current.focus();const range=document.createRange();range.selectNodeContents(inlineTextRef.current);range.collapse(false);const selection=window.getSelection();selection?.removeAllRanges();selection?.addRange(range);}},[editingText]);
 const [hovered,setHovered]=useState(false);const activeResize=resize.current;const resizeWidth=activeResize&&(activeResize.handle.includes("e")||activeResize.handle.includes("w"))?Math.max(24,activeResize.width+(activeResize.handle.includes("e")?resizeDelta.x:-resizeDelta.x)):undefined;const resizeHeight=activeResize&&(activeResize.handle.includes("n")||activeResize.handle.includes("s"))?Math.max(24,activeResize.height+(activeResize.handle.includes("s")?resizeDelta.y:-resizeDelta.y)):undefined;const base=node.props,stateConfig=node.stateConfig;let active:"Normal"|"Hover"|"Loading"|"Disabled"|"Error"="Normal";if(base.loading===true)active="Loading";else if(base.error===true)active="Error";else if(base.disabled===true)active="Disabled";else if(hovered)active="Hover";const matches=(stateConfig?.custom??[]).filter(item=>{const actual=base[item.condition.property],value=item.condition.value;switch(item.condition.operator){case "equals":return actual===value;case "notEquals":return actual!==value;case "greaterThan":return typeof actual==="number"&&typeof value==="number"&&actual>value;case "greaterThanOrEqual":return typeof actual==="number"&&typeof value==="number"&&actual>=value;case "lessThan":return typeof actual==="number"&&typeof value==="number"&&actual<value;case "lessThanOrEqual":return typeof actual==="number"&&typeof value==="number"&&actual<=value;case "includes":return Array.isArray(actual)&&actual.includes(value);case "truthy":return Boolean(actual);}});const custom=active==="Normal"&&matches.length===1?matches[0]:undefined;const p={...base,...(custom?.values??stateConfig?.builtIn?.[active])};if(readonly&&p.hidden===true)return null;const binding=node.bindings?.find(item=>item.property==="text"||item.property==="label"),bound=binding?.bindingId==="D001"?page?.title:binding?.bindingId==="D002"?page?.slug:undefined,txt=String(bound??p.text??p.label??node.type),style:CSSProperties={background:typeof p.background==="string"?p.background:undefined,color:typeof p.color==="string"?p.color:undefined,padding:typeof p.padding==="string"?p.padding:undefined,width:typeof p.width==="string"?p.width:undefined,height:typeof p.height==="string"?p.height:undefined,fontSize:typeof p.fontSize==="string"?p.fontSize:undefined,opacity:!readonly&&p.hidden===true?0.45:undefined};
 const kids=node.children.map((child,index)=><Preview key={child.id} node={child} selected={selected} selectedIds={selectedIds} onSelect={onSelect} onDragEnd={onDragEnd} onResizeEnd={onResizeEnd} onInlineEdit={onInlineEdit} readonly={readonly} page={page} renderApplicationRegion={renderApplicationRegion} rootNodeId={rootNodeId} siblingIndex={index} siblingCount={node.children.length}/>);
 let view:ReactNode;
 switch(node.type){
 case "Section":case "Container":case "Stack":view=<div style={{...style,display:"flex",flexDirection:"column",gap:typeof p.gap==="string"?p.gap:12,minHeight:node.type==="Section"?80:undefined}}>{kids}</div>;break;
 case "Row":view=<div style={{...style,display:"flex",gap:typeof p.gap==="string"?p.gap:12,alignItems:p.align==="start"?"flex-start":p.align==="end"?"flex-end":p.align==="stretch"?"stretch":"center",flexWrap:"wrap"}}>{kids}</div>;break;
 case "Column":view=<div style={{...style,display:"flex",flexDirection:"column",gap:typeof p.gap==="string"?p.gap:12}}>{kids}</div>;break;
 case "Grid":view=<div style={{...style,display:"grid",gridTemplateColumns:`repeat(${Math.max(1,Math.min(6,Number(p.columns)||2))},minmax(0,1fr))`,gap:typeof p.gap==="string"?p.gap:12}}>{kids}</div>;break;
 case "Spacer":view=<div style={{...style,height:String(p.height??"24px")}}/>;break;
 case "Heading":view=<h2 ref={element=>{inlineTextRef.current=element;}} style={style} contentEditable={editingText&&!readonly&&bound===undefined} suppressContentEditableWarning onInput={event=>setDraftText(event.currentTarget.textContent??"")} onBlur={event=>{if(editingText){const value=event.currentTarget.textContent??"";setEditingText(false);if(!cancelInlineEdit.current&&value!==txt)onInlineEdit?.(node.id,value);cancelInlineEdit.current=false;}}} onKeyDown={event=>{if(event.key==="Escape"){event.preventDefault();event.currentTarget.textContent=txt;cancelInlineEdit.current=true;setEditingText(false);event.currentTarget.blur();}else if(event.key==="Enter"){event.preventDefault();setDraftText(event.currentTarget.textContent??"");event.currentTarget.blur();}}}>{editingText?draftText:txt}</h2>;break;
 case "Text":view=<p ref={element=>{inlineTextRef.current=element;}} style={style} contentEditable={editingText&&!readonly&&bound===undefined} suppressContentEditableWarning onInput={event=>setDraftText(event.currentTarget.textContent??"")} onBlur={event=>{if(editingText){const value=event.currentTarget.textContent??"";setEditingText(false);if(!cancelInlineEdit.current&&value!==txt)onInlineEdit?.(node.id,value);cancelInlineEdit.current=false;}}} onKeyDown={event=>{if(event.key==="Escape"){event.preventDefault();event.currentTarget.textContent=txt;cancelInlineEdit.current=true;setEditingText(false);event.currentTarget.blur();}else if(event.key==="Enter"&&!event.shiftKey){event.preventDefault();setDraftText(event.currentTarget.textContent??"");event.currentTarget.blur();}}}>{editingText?draftText:txt}</p>;break;
 case "Image":view=<div style={{...style,padding:20,border:"1px dashed #aab2c2"}}>{typeof p.src==="string"&&p.src.startsWith("https://")?<img src={p.src} alt={String(p.alt??"")} style={{maxWidth:"100%"}}/>:"Image placeholder"}</div>;break;
 case "Icon":view=<span style={style}>{String(p.name??"✦")}</span>;break;
 case "Divider":view=<hr style={style}/>;break;
 case "Badge":view=<span style={{display:"inline-block",borderRadius:99,padding:"4px 10px",background:"#e8eaff",color:"#3730a3",...style}}>{txt}</span>;break;
 case "Link":view=readonly&&typeof p.targetSlug==="string"&&/^[a-z0-9-]+$/i.test(p.targetSlug)?<a href={"/p/"+encodeURIComponent(p.targetSlug)} style={{color:"#4f46e5",textDecoration:"underline",...style}}>{txt}</a>:<span style={{color:"#4f46e5",textDecoration:"underline",...style}}>{txt}</span>;break;
 case "Button":view=<button type="button" disabled style={style}>{txt}</button>;break;
 case "Input":view=<input disabled placeholder={String(p.placeholder??"Input")} style={style}/>;break;
 case "Select":view=<select disabled style={style}><option>{String(p.placeholder??"Select")}</option></select>;break;
 case "Empty State":view=<p style={{padding:20,textAlign:"center",...style}}>{txt||"Nothing here yet"}</p>;break;
 case "Error State":view=<p role="status" style={{padding:16,color:"#a22",border:"1px solid #e7a5a5",...style}}>{txt||"Something went wrong"}</p>;break;
 case "VocabularyPageTitle":case "VocabularyWordList":case "VocabularyAddEditForm":case "VocabularySelectedWord":case "VocabularySenseList":view=renderApplicationRegion?.(node.type)??<div style={{...style,minHeight:80,padding:18,border:"1px dashed var(--color-accent)",borderRadius:10}}>{node.type}</div>;break;
 case "ApplicationRegion":view=<div style={{...style,minHeight:120,padding:18,border:"1px dashed var(--color-accent)",borderRadius:10,background:"var(--color-accent-soft)"}}>Protected application region · {String(p.regionKey??"Choose a region key")}</div>;break;
 }
 return <div data-building-node-id={node.id} onMouseEnter={()=>setHovered(true)} onMouseLeave={()=>setHovered(false)} onDoubleClick={event=>{if(!readonly&&bound===undefined&&(node.type==="Text"||node.type==="Heading")){event.stopPropagation();setDraftText(txt);setEditingText(true);}}} onPointerDown={event=>{if(readonly||event.button!==0||editingText)return;if(node.type==="ApplicationRegion"){event.stopPropagation();return;}const target=event.target as HTMLElement;if(target.closest("[contenteditable=true],[data-resize-handle]"))return;event.preventDefault();event.stopPropagation();const additive=event.shiftKey;const currentSelection=selectedIds??[selected];const dragSelection=additive?(currentSelection.includes(node.id)?currentSelection.filter(value=>value!==node.id):[...currentSelection,node.id]):isSelected?currentSelection:[node.id];if(additive)onSelect(node.id,true);else if(!isSelected)onSelect(node.id,false);const bounds=event.currentTarget.getBoundingClientRect();drag.current={pointerId:event.pointerId,x:event.clientX,y:event.clientY,dx:0,dy:0,snapX:0,snapY:0,left:bounds.left,top:bounds.top,width:bounds.width,height:bounds.height,additive,selectedIds:dragSelection.length?dragSelection:[rootNodeId??node.id]};const targetElement=event.currentTarget;targetElement.setPointerCapture(event.pointerId);const move=(nativeEvent:PointerEvent)=>{const active=drag.current;if(!active||active.pointerId!==nativeEvent.pointerId)return;active.dx=nativeEvent.clientX-active.x;active.dy=nativeEvent.clientY-active.y;if(active.selectedIds.length===1)setDragDelta({x:active.dx+active.snapX,y:active.dy+active.snapY});};const up=()=>clearDragListeners();const cancel=()=>{drag.current=null;setDragDelta({x:0,y:0});setGuides({x:null,y:null,frameTop:0,frameLeft:0,frameWidth:0,frameHeight:0});clearDragListeners();};clearDragListeners();dragListeners.current={move,up,cancel};window.addEventListener("pointermove",move);window.addEventListener("pointerup",up);window.addEventListener("pointercancel",cancel);}} onPointerMove={event=>{const active=drag.current;if(active&&active.pointerId===event.pointerId){
  active.dx=event.clientX-active.x;active.dy=event.clientY-active.y;if(active.selectedIds.length===1){
  const rect={left:active.left,top:active.top,width:active.width,height:active.height,right:active.left+active.width,bottom:active.top+active.height};
  const candidateX=[rect.left+active.dx,rect.left+rect.width/2+active.dx,rect.right+active.dx];
  const candidateY=[rect.top+active.dy,rect.top+rect.height/2+active.dy,rect.bottom+active.dy];
  const frame=document.querySelector<HTMLElement>(".building-page-frame")?.getBoundingClientRect();
  const peers=Array.from(document.querySelectorAll<HTMLElement>("[data-building-node-id]")).filter(element=>element!==event.currentTarget&&!event.currentTarget.contains(element)&&!element.contains(event.currentTarget));
  let bestX:{distance:number;guide:number}|null=null,bestY:{distance:number;guide:number}|null=null;
  for(const peer of peers){const other=peer.getBoundingClientRect();for(const target of [other.left,other.left+other.width/2,other.right])for(const candidate of candidateX){const distance=target-candidate;if(Math.abs(distance)<=8&&(!bestX||Math.abs(distance)<Math.abs(bestX.distance)))bestX={distance,guide:target};}for(const target of [other.top,other.top+other.height/2,other.bottom])for(const candidate of candidateY){const distance=target-candidate;if(Math.abs(distance)<=8&&(!bestY||Math.abs(distance)<Math.abs(bestY.distance)))bestY={distance,guide:target};}}
  active.snapX=bestX?.distance??0;active.snapY=bestY?.distance??0;
  setGuides({x:bestX&&frame?bestX.guide-rect.left:null,y:bestY&&frame?bestY.guide-rect.top:null,frameTop:frame?frame.top-rect.top:0,frameLeft:frame?frame.left-rect.left:0,frameWidth:frame?.width??0,frameHeight:frame?.height??0});
  setDragDelta({x:active.dx+active.snapX,y:active.dy+active.snapY});
}}}} onPointerUp={event=>{const active=drag.current;if(!active||active.pointerId!==event.pointerId)return;drag.current=null;if(Math.abs(active.dx)+Math.abs(active.dy)>2){onDragEnd?.(node.id,active.dx+active.snapX,active.dy+active.snapY,active.selectedIds);}else if(!active.additive&&isSelected&&(selectedIds?.length??1)>1){onSelect(node.id,false);}setDragDelta({x:0,y:0});setGuides({x:null,y:null,frameTop:0,frameLeft:0,frameWidth:0,frameHeight:0});}} onPointerCancel={()=>{clearDragListeners();drag.current=null;setDragDelta({x:0,y:0});setGuides({x:null,y:null,frameTop:0,frameLeft:0,frameWidth:0,frameHeight:0});resize.current=null;setDragDelta({x:0,y:0});setResizeDelta({x:0,y:0});}} style={{touchAction:"none",userSelect:editingText?"text":"none",position:"relative",zIndex:siblingCount-siblingIndex,boxSizing:"border-box",width:resizeWidth!==undefined?`${resizeWidth}px`:typeof p.width==="string"?p.width:undefined,height:resizeHeight!==undefined?`${resizeHeight}px`:typeof p.height==="string"?p.height:undefined,transform:`translate(${(Number(p.offsetX)||0)+dragDelta.x}px,${(Number(p.offsetY)||0)+dragDelta.y}px) rotate(${Number(p.rotation)||0}deg)`,transformOrigin:"center",...(!readonly?{outline:isSelected?"2px solid #4f46e5":"1px dashed transparent",outlineOffset:2,cursor:drag.current?"grabbing":"grab"}:{})}}>{view}{!readonly&&drag.current&&<>{guides.x!==null&&<div aria-hidden="true" style={{position:"absolute",left:guides.x,top:guides.frameTop,height:guides.frameHeight,borderLeft:"1px dashed #4f46e5",zIndex:1000,pointerEvents:"none"}}/>}{guides.y!==null&&<div aria-hidden="true" style={{position:"absolute",top:guides.y,left:guides.frameLeft,width:guides.frameWidth,borderTop:"1px dashed #4f46e5",zIndex:1000,pointerEvents:"none"}}/>}</>}{!readonly&&isSelected&&node.id!=="root"&&<div className="building-resize-handles" aria-label="Resize Component">{["n","ne","e","se","s","sw","w","nw"].map(handle=><span key={handle} data-resize-handle={handle} role="presentation" className={`building-resize-handle ${handle}`} onPointerDown={event=>{event.preventDefault();event.stopPropagation();const rect=event.currentTarget.parentElement?.parentElement?.getBoundingClientRect();if(!rect)return;resize.current={pointerId:event.pointerId,handle,x:event.clientX,y:event.clientY,width:rect.width,height:rect.height,dx:0,dy:0};event.currentTarget.setPointerCapture(event.pointerId);}} onPointerMove={event=>{const active=resize.current;if(!active||active.pointerId!==event.pointerId)return;active.dx=event.clientX-active.x;active.dy=event.clientY-active.y;setResizeDelta({x:active.dx,y:active.dy});}} onPointerUp={event=>{const active=resize.current;if(!active||active.pointerId!==event.pointerId)return;resize.current=null;event.currentTarget.releasePointerCapture(event.pointerId);const horizontal=active.handle.includes("e")?active.dx:active.handle.includes("w")?-active.dx:0;const vertical=active.handle.includes("s")?active.dy:active.handle.includes("n")?-active.dy:0;onResizeEnd?.(node.id,Math.max(24,Math.min(10000,active.width+horizontal)),Math.max(24,Math.min(10000,active.height+vertical)),active.handle);setResizeDelta({x:0,y:0});}} onPointerCancel={()=>{resize.current=null;setResizeDelta({x:0,y:0});}}/> )}</div>}</div>;
}
export default function BuildingModeWorkspace({apiRequest,renderApplicationRegion}:{apiRequest:ApiRequest;renderApplicationRegion?:(key:string)=>ReactNode}){
 const routeBase="/admin/custom-configuration/building-mode";
 const readDestination=(): "create"|"drafts"|"edit" => {const match=window.location.pathname.match(/\/building-mode\/(create|drafts|edit)\/?$/);return (match?.[1] as "create"|"drafts"|"edit")??"create";};
 const [destination,setDestination]=useState<"create"|"drafts"|"edit">(readDestination),[viewport,setViewport]=useState<"desktop"|"tablet"|"mobile">("desktop"),[tab,setTab]=useState("content"),[canvasZoom,setCanvasZoom]=useState(1),[toolbarState,setToolbarState]=useState<"comps"|"settings">("comps"),[libraryGroup,setLibraryGroup]=useState<string|null>(null);
 const [pages,setPages]=useState<Page[]>([]),[stateDefinitions,setStateDefinitions]=useState<StateDefinition[]>([]),[propertySchemas,setPropertySchemas]=useState<Record<string,Record<string,PropertySchema>>>({}),[actionRegistry,setActionRegistry]=useState<ActionDefinition[]>([]),[dataBindings,setDataBindings]=useState<DataBindingDefinition[]>([]),[propertyDefaults,setPropertyDefaults]=useState<Record<string,Record<string,unknown>>>({}),[configRevision,setConfigRevision]=useState(1),[page,setPage]=useState<Page|null>(null),[title,setTitle]=useState(""),[content,setContent]=useState<Content>(blank),[saved,setSaved]=useState<Content|null>(null),[revision,setRevision]=useState(0),[selected,setSelected]=useState("root"),[selectedIds,setSelectedIds]=useState<string[]>(["root"]),[status,setStatus]=useState("Saved"),[error,setError]=useState(""),[busy,setBusy]=useState(false),[preview,setPreview]=useState<"edit"|"live"|"full">("edit");
 const [historyOpen,setHistoryOpen]=useState(false),[historyLoading,setHistoryLoading]=useState(false),[historyError,setHistoryError]=useState(""),[versions,setVersions]=useState<PublishedVersion[]>([]),[events,setEvents]=useState<PublicationEvent[]>([]),[viewingVersion,setViewingVersion]=useState<VersionDetail|null>(null);
 const [localRecovery,setLocalRecovery]=useState<{revision:number;content:Content}|null>(null);
 const navigateDestination=(next:"create"|"drafts"|"edit")=>{const path=routeBase+"/"+next;if(window.location.pathname!==path)window.history.pushState({buildingMode:true,destination:next},"",path);setDestination(next);setPage(null);setError("");if(next==="drafts")void load();};
 const exitEditor=()=>{
   const contextualPageId=new URLSearchParams(window.location.search).get("pageId");
   if(contextualPageId){window.history.pushState({buildingMode:true,destination:"drafts"},"",routeBase+"/drafts");setDestination("drafts");setPage(null);setError("");void load();}
   else{window.history.pushState({buildingMode:true,destination:"create"},"",routeBase);setDestination("create");setPage(null);setError("");}
  };
 useEffect(()=>{const onPopState=()=>{if(window.location.pathname.startsWith(routeBase)){setDestination(readDestination());setPage(null);setError("");}else{setDestination("create");setPage(null);}};window.addEventListener("popstate",onPopState);return()=>window.removeEventListener("popstate",onPopState);},[]);
 const [triggers,setTriggers]=useState<NavigationTrigger[]>([]),[triggerLabel,setTriggerLabel]=useState(""),[triggerPageId,setTriggerPageId]=useState(""),[triggerBusy,setTriggerBusy]=useState(false),[triggerError,setTriggerError]=useState(""),[editingTriggerId,setEditingTriggerId]=useState(""),[editingTriggerLabel,setEditingTriggerLabel]=useState(""),[editingTriggerPageId,setEditingTriggerPageId]=useState("");
 const ref=useRef(content),rev=useRef(0),dirty=useRef(false),canvasScrollRef=useRef<HTMLDivElement|null>(null);
 const undoStack=useRef<HistoryEntry[]>([]),redoStack=useRef<HistoryEntry[]>([]),clipboard=useRef<Node[]>([]),saveInFlight=useRef<Promise<void>|null>(null),saveBlocked=useRef(false);const [clipboardCount,setClipboardCount]=useState(0);
 const selectedNode=useMemo(()=>locate(content.root,selected),[content,selected]);
 const selectedNodes=useMemo(()=>selectionRoots(content.root,selectedIds).map(nodeId=>locate(content.root,nodeId)).filter((node):node is Node=>!!node),[content,selectedIds]);
 const validationIssues=useMemo(()=>collectDraftValidationIssues(content,propertySchemas,pages),[content,propertySchemas,pages]);
 const jumpToValidationIssue=(issue:ValidationIssue)=>{setPreview("edit");setSelected(issue.componentId);setSelectedIds([issue.componentId]);setTab(issue.group);setToolbarState("settings");window.requestAnimationFrame(()=>window.requestAnimationFrame(()=>{const control=document.querySelector<HTMLElement>('.building-editor-properties [data-building-property="'+issue.property+'"]');control?.scrollIntoView({block:"center"});control?.focus({preventScroll:true});}));};
 const commonProperties=useMemo(()=>{
  if(!selectedNodes.length)return [];
  const first=propertySchemas[selectedNodes[0].type]??{};
  return Object.keys(first).filter(key=>!first[key].readOnly&&!first[key].systemManaged&&selectedNodes.every(node=>{
   const definition=propertySchemas[node.type]?.[key];return !!definition&&!definition.readOnly&&!definition.systemManaged;
  }));
 },[propertySchemas,selectedNodes]);
 const load=useCallback(async()=>{const rows=await apiRequest<Page[]>("/building/pages");setPages(rows);},[apiRequest]);
 const loadTriggers=useCallback(async()=>{const rows=await apiRequest<NavigationTrigger[]>("/building/navigation-triggers");setTriggers(rows);},[apiRequest]);
 const loadPropertyAndStateConfig=useCallback(async()=>{
  const [defaults,states,schemas,actions,bindings]=await Promise.all([
   apiRequest<{revision:number;defaults:Record<string,Record<string,unknown>>}>("/building/property-defaults"),
   apiRequest<{revision:number;definitions:StateDefinition[]}>("/building/state-definitions"),
   apiRequest<{schemaVersion:number;components:Record<string,Record<string,PropertySchema>>}>("/building/property-schemas"),
   apiRequest<ActionDefinition[]>("/building/actions"),
   apiRequest<DataBindingDefinition[]>("/building/data-bindings")
  ]);
  setPropertyDefaults(defaults.defaults??{});setStateDefinitions(states.definitions??[]);setPropertySchemas(schemas.components??{});setActionRegistry(actions??[]);setDataBindings(bindings??[]);setConfigRevision(Math.max(defaults.revision,states.revision));
 },[apiRequest]);
 const open=useCallback(async(id:string)=>{setBusy(true);setError("");setLocalRecovery(null);try{const p=await apiRequest<Page&{draft:Draft|null}>(`/building/pages/${id}`);let c=p.draft?.content??blank();clipboard.current=[];setClipboardCount(0);setPage(p);setTitle(p.title);undoStack.current=[];redoStack.current=[];saveBlocked.current=false;rev.current=p.draft?.revision??0;setRevision(rev.current);dirty.current=false;setStatus("Saved");try{const raw=localStorage.getItem(`lexigraph:building-draft:${p.id}`);if(raw){const backup=JSON.parse(raw) as {revision:number;content:Content};if(Number.isSafeInteger(backup.revision)&&backup.content?.schemaVersion===1&&backup.content.root){if(backup.revision===rev.current&&window.confirm("Recover unsaved local changes for this Draft?")){c=backup.content;dirty.current=true;setStatus("Unsaved");}else{setLocalRecovery(backup);if(backup.revision!==rev.current)setStatus("Conflict");}}}}catch{}setContent(c);ref.current=c;setSaved(p.draft?.content??blank());setSelected(c.root.id);setSelectedIds([c.root.id]);setToolbarState("comps");setLibraryGroup(null);setTab("content");setPreview("edit");setDestination("create");}catch(e){setError(e instanceof Error?e.message:"Could not load Draft.");}finally{setBusy(false);}},[apiRequest]);
  useEffect(()=>{
   if(destination!=="edit")return;
   const pageId=new URLSearchParams(window.location.search).get("pageId");
   if(!pageId)return;
   let active=true;
   void apiRequest<{pageId:string;draftId:string;revision:number}>(`/building/pages/${encodeURIComponent(pageId)}/edit-mode`)
    .then(()=>{if(active)return open(pageId);})
    .catch(error=>{if(active)setError(error instanceof Error?error.message:"This Page cannot be opened in Edit Page mode.");});
   return()=>{active=false;};
  },[destination,apiRequest,open]);
 useEffect(()=>{void load().catch(e=>setError(e instanceof Error?e.message:"Could not load Pages."));void loadTriggers().catch(e=>setTriggerError(e instanceof Error?e.message:"Could not load Navigation Triggers."));void loadPropertyAndStateConfig().catch(e=>setError(e instanceof Error?e.message:"Could not load Building configuration."));},[load,loadTriggers,loadPropertyAndStateConfig]);
 const save=useCallback(async()=>{
  if(!page||!dirty.current)return;
  if(saveInFlight.current){
   const pending=saveInFlight.current;
   await pending;
   if(saveInFlight.current===pending)saveInFlight.current=null;
   if(dirty.current&&!saveBlocked.current)await save();
   return;
  }
  if(!navigator.onLine){saveBlocked.current=true;setStatus("Offline");return;}
  saveBlocked.current=false;
  // Phase 3: keep the submitted Draft snapshot immutable while newer local edits continue.
  const submitted=ref.current,submittedRevision=rev.current;
  const operation=(async()=>{
   setStatus("Saving");setError("");
   for(let attempt=0;attempt<3;attempt+=1){
    try{
     const d=await apiRequest<Draft>(`/building/pages/${page.id}/draft`,{method:"PUT",body:JSON.stringify({content:submitted,expectedRevision:submittedRevision})});
     rev.current=d.revision;setRevision(d.revision);setSaved(submitted);
     if(ref.current===submitted){
      dirty.current=false;setLocalRecovery(null);
      try{localStorage.removeItem(`lexigraph:building-draft:${page.id}`);}catch{}
      setStatus("Saved");
     }else{
      dirty.current=true;setStatus("Unsaved");
     }
     return;
    }catch(e){
     const message=e instanceof Error?e.message:"Draft save failed.";
     const invalidComponent=message.match(/Component ([A-Za-z0-9_-]+)/)?.[1];
     if(invalidComponent){setSelected(invalidComponent);setSelectedIds([invalidComponent]);setToolbarState("settings");setTab("content");}
     if(/conflict|revision changed|reload before saving|409/i.test(message)){
      saveBlocked.current=true;setLocalRecovery({revision:submittedRevision,content:ref.current});setStatus("Conflict");setError(message);return;
     }
     if(attempt===2){
      saveBlocked.current=true;
      try{localStorage.setItem(`lexigraph:building-draft:${page.id}`,JSON.stringify({revision:rev.current,content:ref.current}));}catch{}
      setStatus("Save Failed");setError(message);return;
     }
     await new Promise(resolve=>window.setTimeout(resolve,attempt===0?500:1500));
    }
   }
  })();
  saveInFlight.current=operation;
  try{await operation;}finally{if(saveInFlight.current===operation)saveInFlight.current=null;}
 },[apiRequest,page]);
 useEffect(()=>{if(!page||!dirty.current)return;if(!navigator.onLine){setStatus("Offline");}else{setStatus("Unsaved");}try{localStorage.setItem(`lexigraph:building-draft:${page.id}`,JSON.stringify({revision:rev.current,content:ref.current}));}catch{}const timer=window.setTimeout(()=>void save(),800);return()=>window.clearTimeout(timer);},[content,page,save]);
 useEffect(()=>{const offline=()=>{if(dirty.current)setStatus("Offline");};const online=()=>{if(dirty.current){setStatus("Unsaved");void save();}};window.addEventListener("offline",offline);window.addEventListener("online",online);return()=>{window.removeEventListener("offline",offline);window.removeEventListener("online",online);};},[save]);
 const change=(c:Content,nextSelectedIds:string[]=selectedIds)=>{
  undoStack.current.push({content:ref.current,selectedIds:[...selectedIds]});
  if(undoStack.current.length>100)undoStack.current.shift();
  redoStack.current=[];if(status!=="Conflict")saveBlocked.current=false;ref.current=c;dirty.current=true;setContent(c);
  setStatus(navigator.onLine?"Unsaved":"Offline");
  const selection=normalizeSelection(c.root,nextSelectedIds);setSelectedIds(selection);setSelected(selection[selection.length-1]);
 };
 const undo=()=>{
  const previous=undoStack.current.pop();if(!previous)return;
  redoStack.current.push({content:ref.current,selectedIds:[...selectedIds]});
  ref.current=previous.content;dirty.current=true;setContent(previous.content);setStatus(navigator.onLine?"Unsaved":"Offline");
  const selection=normalizeSelection(previous.content.root,previous.selectedIds);setSelectedIds(selection);setSelected(selection[selection.length-1]);
 };
 const redo=()=>{
  const next=redoStack.current.pop();if(!next)return;
  undoStack.current.push({content:ref.current,selectedIds:[...selectedIds]});
  ref.current=next.content;dirty.current=true;setContent(next.content);setStatus(navigator.onLine?"Unsaved":"Offline");
  const selection=normalizeSelection(next.content.root,next.selectedIds);setSelectedIds(selection);setSelected(selection[selection.length-1]);
 };
 const moveSelected=(delta:number)=>{if(selected!=="root"&&selectedIds.length===1)change({...content,root:reorder(content.root,selected,delta)});};
 const selectLayer=(nodeId:string,additive:boolean)=>{if(!additive){setSelected(nodeId);setSelectedIds([nodeId]);setToolbarState(nodeId==="root"?"comps":"settings");if(nodeId==="root")setLibraryGroup(null);return;}setSelectedIds(current=>{const next=current.includes(nodeId)?current.filter(value=>value!==nodeId):[...current,nodeId];const roots=selectionRoots(content.root,next);const effective=roots.length?roots:[content.root.id];setSelected(effective[effective.length-1]);setToolbarState(effective.length&&effective[0]!=="root"?"settings":"comps");if(!effective.length||effective[0]==="root")setLibraryGroup(null);return effective;});};
 const containsProtectedFunctionalAsset=(node:Node):boolean=>node.type.startsWith("Vocabulary")||node.children.some(containsProtectedFunctionalAsset);
 const deleteSelection=()=>{const roots=selectionRoots(content.root,selectedIds).filter(value=>{const node=locate(content.root,value);return value!=="root"&&!!node&&!containsProtectedFunctionalAsset(node);});if(!roots.length)return;const first=roots[0],parentId=parentOf(content.root,first),parent=parentId?locate(content.root,parentId):null;const index=parent?.children.findIndex(child=>child.id===first)??-1;const removed=new Set(roots),siblings=parent?.children??[];const fallback=siblings.slice(index+1).find(child=>!removed.has(child.id))??siblings.slice(0,index).reverse().find(child=>!removed.has(child.id))??(parentId?locate(content.root,parentId):null)??content.root;change({...content,root:removeMany(content.root,removed)},[fallback.id]);};
 const duplicateSelection=()=>{if(selectionRoots(content.root,selectedIds).some(value=>{const node=locate(content.root,value);return !!node&&containsProtectedFunctionalAsset(node);}))return;const result=duplicateNodes(content.root,selectedIds);if(!result.ids.length)return;const roots=selectionRoots(result.root,result.ids);change({...content,root:result.root},roots);};
 const copySelection=()=>{const roots=selectionRoots(content.root,selectedIds).filter(value=>{const node=locate(content.root,value);return value!=="root"&&!!node&&!containsProtectedFunctionalAsset(node);});clipboard.current=roots.map(value=>locate(content.root,value)).filter((node):node is Node=>!!node).map(node=>JSON.parse(JSON.stringify(node)) as Node);setClipboardCount(clipboard.current.length);};
 const pasteSelection=()=>{if(!clipboard.current.length)return;const copies=clipboard.current.map(cloneWithNewIds);const nextRoot=appendMany(content.root,"root",copies);const ids=copies.map(node=>node.id);change({...content,root:nextRoot},ids);};
 const create=async()=>{setBusy(true);try{const p=await apiRequest<Page>("/building/pages",{method:"POST",body:JSON.stringify({title})});await load();await open(p.id);}catch(e){setError(e instanceof Error?e.message:"Could not create Page.");}finally{setBusy(false);}};
 const createTrigger=async()=>{setTriggerBusy(true);setTriggerError("");try{await apiRequest<NavigationTrigger>("/building/navigation-triggers",{method:"POST",body:JSON.stringify({label:triggerLabel,pageId:triggerPageId})});setTriggerLabel("");setTriggerPageId("");await loadTriggers();}catch(e){setTriggerError(e instanceof Error?e.message:"Could not create Navigation Trigger.");}finally{setTriggerBusy(false);}};
 const saveTrigger=async()=>{const current=triggers.find(t=>t.id===editingTriggerId);if(!current)return;setTriggerBusy(true);setTriggerError("");try{await apiRequest<NavigationTrigger>("/building/navigation-triggers/"+current.id,{method:"PATCH",body:JSON.stringify({label:editingTriggerLabel,pageId:editingTriggerPageId})});setEditingTriggerId("");await loadTriggers();}catch(e){setTriggerError(e instanceof Error?e.message:"Could not update Navigation Trigger.");}finally{setTriggerBusy(false);}};
 const moveTrigger=async(index:number,delta:number)=>{const next=[...triggers],target=index+delta;if(target<0||target>=next.length)return;const [item]=next.splice(index,1);next.splice(target,0,item);setTriggerBusy(true);setTriggerError("");try{const saved=await apiRequest<NavigationTrigger[]>("/building/navigation-triggers/order",{method:"PUT",body:JSON.stringify({ids:next.map(t=>t.id)})});setTriggers(saved);}catch(e){setTriggerError(e instanceof Error?e.message:"Could not reorder Navigation Triggers.");}finally{setTriggerBusy(false);}};
 const removeTrigger=async(id:string)=>{if(!window.confirm("Remove this Navigation Trigger? The Page will remain published."))return;setTriggerBusy(true);setTriggerError("");try{await apiRequest("/building/navigation-triggers/"+id,{method:"DELETE"});await loadTriggers();}catch(e){setTriggerError(e instanceof Error?e.message:"Could not remove Navigation Trigger.");}finally{setTriggerBusy(false);}};

 const add=(kind:Kind)=>{
  const baseProps=["Text","Heading","Button","Badge","Link"].includes(kind)?{text:kind}:{};
   const n:Node={id:id(),type:kind,props:{...baseProps,...(propertyDefaults[kind]??{})},children:[]};
  change({...content,root:append(content.root,"root",n)},[n.id]);
  setSelected(n.id);setSelectedIds([n.id]);setToolbarState("settings");setLibraryGroup(null);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   const frame=document.querySelector<HTMLElement>(".building-page-frame");
   const element=document.querySelector<HTMLElement>('[data-building-node-id="'+n.id+'"]');
   if(!frame||!element||canvasZoom<=0)return;
   const frameRect=frame.getBoundingClientRect(),nodeRect=element.getBoundingClientRect();
   const dx=(frameRect.left+frameRect.width/2-nodeRect.left-nodeRect.width/2)/canvasZoom;
   const dy=(frameRect.top+frameRect.height/2-nodeRect.top-nodeRect.height/2)/canvasZoom;
   if(!Number.isFinite(dx)||!Number.isFinite(dy)||(Math.abs(dx)<.5&&Math.abs(dy)<.5))return;
   const nextContent:Content={...ref.current,root:patch(ref.current.root,n.id,node=>({...node,props:{...node.props,offsetX:(Number(node.props.offsetX)||0)+dx,offsetY:(Number(node.props.offsetY)||0)+dy}}))};
   ref.current=nextContent;dirty.current=true;setContent(nextContent);setStatus(navigator.onLine?"Unsaved":"Offline");
  }));
 };
 const update=(key:string,value:unknown)=>{
  const roots=selectionRoots(content.root,selectedIds);
  if(!roots.length||roots.some(nodeId=>{const node=locate(content.root,nodeId);const definition=node?propertySchemas[node.type]?.[key]:undefined;return !definition||definition.readOnly||definition.systemManaged;}))return;
  let nextRoot=content.root;
  for(const nodeId of roots)nextRoot=patch(nextRoot,nodeId,node=>({...node,props:{...node.props,[key]:value}}));
  change({...content,root:nextRoot});
 };
 const moveCanvasNode=(nodeId:string,dx:number,dy:number,dragSelection:string[]=selectedIds)=>{const roots=selectionRoots(content.root,dragSelection).filter(value=>value!=="root");const moving=roots.includes(nodeId)?roots:[nodeId];if(!moving.length||moving.some(value=>{const node=locate(content.root,value);return !node||!propertySchemas[node.type]?.offsetX||!propertySchemas[node.type]?.offsetY;}))return;let nextRoot=content.root;for(const value of moving)nextRoot=patch(nextRoot,value,current=>({...current,props:{...current.props,offsetX:Number(current.props.offsetX??0)+dx,offsetY:Number(current.props.offsetY??0)+dy}}));change({...content,root:nextRoot});};
 const resizeCanvasNode=(nodeId:string,width:number,height:number,handle:string)=>{const node=locate(content.root,nodeId);if(!node||nodeId==="root")return;const schema=propertySchemas[node.type]??{};const nextProps:Record<string,unknown>={};if((handle.includes("e")||handle.includes("w"))&&schema.width&&!schema.width.readOnly&&!schema.width.systemManaged)nextProps.width=`${Math.round(width)}px`;if((handle.includes("n")||handle.includes("s"))&&schema.height&&!schema.height.readOnly&&!schema.height.systemManaged)nextProps.height=`${Math.round(height)}px`;if(!Object.keys(nextProps).length)return;change({...content,root:patch(content.root,nodeId,current=>({...current,props:{...current.props,...nextProps}}))});};
 const updateNodeText=(nodeId:string,value:string)=>{const node=locate(content.root,nodeId);if(!node||node.bindings?.some(binding=>binding.property==="text"||binding.property==="label"))return;const key=typeof node.props.text==="string"||node.type==="Text"||node.type==="Heading"?"text":"label";change({...content,root:patch(content.root,nodeId,current=>({...current,props:{...current.props,[key]:value}}))});};
 const nudgeSelection=(dx:number,dy:number)=>{
  const roots=selectionRoots(content.root,selectedIds).filter(value=>value!=="root");
  if(!roots.length||roots.some(nodeId=>{const node=locate(content.root,nodeId);return !node||!propertySchemas[node.type]?.offsetX||!propertySchemas[node.type]?.offsetY;}))return;
  let nextRoot=content.root;
  for(const nodeId of roots)nextRoot=patch(nextRoot,nodeId,node=>({...node,props:{...node.props,offsetX:Number(node.props.offsetX??0)+dx,offsetY:Number(node.props.offsetY??0)+dy}}));
  change({...content,root:nextRoot});
 };
 useEffect(()=>{
  const onKeyDown=(event:KeyboardEvent)=>{
   if(preview!=="edit")return;
   const target=event.target as HTMLElement|null;
   if(historyOpen)return;
   if(target&&(target.isContentEditable||["INPUT","TEXTAREA","SELECT"].includes(target.tagName)))return;
   const mod=event.ctrlKey||event.metaKey;
   if(mod&&event.key.toLowerCase()==="z"){event.preventDefault();if(event.shiftKey)redo();else undo();return;}
   if(mod&&event.key.toLowerCase()==="y"){event.preventDefault();redo();return;}
   if(mod&&event.key.toLowerCase()==="c"){event.preventDefault();copySelection();return;}
   if(mod&&event.key.toLowerCase()==="v"){event.preventDefault();pasteSelection();return;}
   if(mod&&event.key.toLowerCase()==="d"){event.preventDefault();duplicateSelection();return;}
   if((event.key==="Delete"||event.key==="Backspace")&&selectedIds.some(value=>value!=="root")){event.preventDefault();deleteSelection();return;}
   if(event.key==="Escape"&&selectedIds.length>1){event.preventDefault();setSelectedIds([selected]);return;}
   if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key)&&selectedIds.some(value=>value!=="root")){
    event.preventDefault();
    const node=locate(content.root,selected),parentId=node?parentOf(content.root,node.id):null,parent=parentId?locate(content.root,parentId):null;
    if(selectedIds.length===1&&parent?.type==="Row"){
     if(event.key==="ArrowLeft")moveSelected(-1);else if(event.key==="ArrowRight")moveSelected(1);
    }else if(selectedIds.length===1&&parent?.type==="Column"){
     if(event.key==="ArrowUp")moveSelected(-1);else if(event.key==="ArrowDown")moveSelected(1);
    }else if(selectedIds.length===1&&parent?.type==="Grid"){
     const rowStep=Math.max(1,Number(parent.props.columns)||2);
     if(event.key==="ArrowLeft")moveSelected(-1);else if(event.key==="ArrowRight")moveSelected(1);
     else if(event.key==="ArrowUp")moveSelected(-rowStep);else if(event.key==="ArrowDown")moveSelected(rowStep);
    }else{
     const amount=event.shiftKey?10:1;
     nudgeSelection(event.key==="ArrowLeft"?-amount:event.key==="ArrowRight"?amount:0,event.key==="ArrowUp"?-amount:event.key==="ArrowDown"?amount:0);
    }
   }
  };
  window.addEventListener("keydown",onKeyDown);return()=>window.removeEventListener("keydown",onKeyDown);
 },[selectedIds,selected,content,propertySchemas,preview,historyOpen,copySelection,pasteSelection,duplicateSelection]);
 const saveComponentDefaults=async(clear=false)=>{
  if(!selectedNode)return;
  try{const result=await apiRequest<{revision:number;defaults:Record<string,Record<string,unknown>>}>(`/building/property-defaults/${encodeURIComponent(selectedNode.type)}`,{method:"PUT",body:JSON.stringify({expectedRevision:configRevision,values:clear?{}:selectedNode.props})});setConfigRevision(result.revision);setPropertyDefaults(result.defaults??{});setError(clear?"Component defaults cleared.":"Component defaults saved.");}
  catch(e){setError(e instanceof Error?e.message:"Could not save Component defaults.");}
 };
 const createOrEditStateDefinition=async(existing?:StateDefinition)=>{
  if(!selectedNode)return;
  const stateId=window.prompt("Stable State Definition ID",existing?.id??"state-"+selectedNode.type.toLowerCase().replace(/[^a-z0-9]+/g,"-"));if(!stateId?.trim())return;
  const name=window.prompt("State name",existing?.name??"Expanded");if(!name?.trim())return;
  const property=window.prompt("Condition Property key",existing?.condition.property??"disabled");if(!property?.trim())return;
  const operator=window.prompt("Condition operator (equals, notEquals, greaterThan, greaterThanOrEqual, lessThan, lessThanOrEqual, includes, truthy)",existing?.condition.operator??"truthy") as StateDefinition["condition"]["operator"]|null;if(!operator)return;
  const rawConditionValue=window.prompt("Condition value as JSON",JSON.stringify(existing?.condition.value??true));if(rawConditionValue===null)return;
  const rawValues=window.prompt("State Property overrides as JSON object",JSON.stringify(existing?.values??{}));if(rawValues===null)return;
  try{
   const conditionValue=JSON.parse(rawConditionValue),values=JSON.parse(rawValues);
   if(!values||typeof values!=="object"||Array.isArray(values))throw new Error("State overrides must be a JSON object.");
   const scope=existing?.scope??(window.confirm("Create as a Shared State Definition? Choose Cancel for this Component type only.")?"SHARED":"COMPONENT");
   const definition={id:stateId.trim(),name:name.trim(),scope,...(scope==="COMPONENT"?{componentType:selectedNode.type}:{}),condition:{property:property.trim(),operator,value:conditionValue},values};
   const result=await apiRequest<{revision:number;definitions:StateDefinition[]}>(`/building/state-definitions/${encodeURIComponent(stateId.trim())}`,{method:"PUT",body:JSON.stringify({expectedVersion:existing?.version??0,definition})});
   setConfigRevision(result.revision);setStateDefinitions(result.definitions??[]);
  }catch(e){setError(e instanceof Error?e.message:"Could not save State Definition. Check JSON and condition.");}
 };
 const adoptStateDefinition=async(definition:StateDefinition)=>{
  if(!page||!selectedNode)return;
  try{const draft=await apiRequest<Draft>(`/building/pages/${page.id}/components/${selected}/states/${encodeURIComponent(definition.id)}/adopt`,{method:"POST",body:JSON.stringify({expectedRevision:rev.current})});rev.current=draft.revision;setRevision(draft.revision);ref.current=draft.content;setContent(draft.content);setSaved(draft.content);dirty.current=false;setStatus("Saved");}
  catch(e){setError(e instanceof Error?e.message:"Could not adopt State Definition.");}
 };
 const deleteStateDefinition=async(definition:StateDefinition)=>{
  if(!window.confirm("Delete this State Definition source? Existing snapshots remain unchanged."))return;
  try{const result=await apiRequest<{revision:number}>(`/building/state-definitions/${encodeURIComponent(definition.id)}`,{method:"DELETE",body:JSON.stringify({expectedVersion:definition.version})});setConfigRevision(result.revision);setStateDefinitions(current=>current.filter(item=>item.id!==definition.id));}
  catch(e){setError(e instanceof Error?e.message:"Could not delete State Definition.");}
 };

 const updateAction=(actionId:string,slug:string)=>{if(!selectedNode)return;change({...content,root:patch(content.root,selected,node=>({...node,action:actionId?{id:actionId,input:{slug}}:undefined}))});};
 const updateBinding=(bindingId:string)=>{if(!selectedNode)return;change({...content,root:patch(content.root,selected,node=>({...node,bindings:bindingId?[{property:"text",bindingId:bindingId as "D001"|"D002"}]:[]}))});};
 const reloadServerDraft=async()=>{if(!page)return;try{localStorage.removeItem(`lexigraph:building-draft:${page.id}`);}catch{}setLocalRecovery(null);await open(page.id);};
 const recoverAsCopy=async()=>{if(!localRecovery)return;setBusy(true);setError("");try{const created=await apiRequest<Page&{draft?:Draft}>("/building/pages",{method:"POST",body:JSON.stringify({title:`${page?.title??"Page"} (Recovered copy)`})});const expectedRevision=created.draft?.revision??1;await apiRequest<Draft>(`/building/pages/${created.id}/draft`,{method:"PUT",body:JSON.stringify({content:localRecovery.content,expectedRevision})});if(page){try{localStorage.removeItem(`lexigraph:building-draft:${page.id}`);}catch{}}setLocalRecovery(null);await load();await open(created.id);}catch(e){setError(e instanceof Error?e.message:"Could not recover local work as a separate Page copy.");}finally{setBusy(false);}};
 const publish=async()=>{if(!page)return;if(validationIssues.length){setError("Resolve all validation issues before publishing.");setPreview("edit");setTab(validationIssues[0].group);setSelected(validationIssues[0].componentId);setSelectedIds([validationIssues[0].componentId]);return;}if(dirty.current)await save();if(dirty.current||status==="Save failed"||status==="Conflict"||status==="Offline")return;setBusy(true);try{const out=await apiRequest<{activeVersionNumber:number}>(`/building/pages/${page.id}/publish`,{method:"POST",body:JSON.stringify({expectedRevision:rev.current})});setPage({...page,activeVersionNumber:out.activeVersionNumber});await load();}catch(e){setError(e instanceof Error?e.message:"Publish failed.");}finally{setBusy(false);}};
 const zoomCanvas=useCallback((next:number,anchor?:{x:number;y:number})=>{
  const element=canvasScrollRef.current,nextZoom=Math.min(2,Math.max(.25,Number.isFinite(next)?next:1));
  if(element&&anchor){
   const style=window.getComputedStyle(element),paddingLeft=Number.parseFloat(style.paddingLeft)||0,paddingTop=Number.parseFloat(style.paddingTop)||0;
   const x=anchor.x-element.getBoundingClientRect().left-element.clientLeft-paddingLeft,y=anchor.y-element.getBoundingClientRect().top-element.clientTop-paddingTop;
   const contentX=(element.scrollLeft+x)/canvasZoom,contentY=(element.scrollTop+y)/canvasZoom;
   setCanvasZoom(nextZoom);
   requestAnimationFrame(()=>{element.scrollLeft=contentX*nextZoom-x;element.scrollTop=contentY*nextZoom-y;});
  }else setCanvasZoom(nextZoom);
 },[canvasZoom]);
 const fitCanvas=useCallback(()=>{
  const element=canvasScrollRef.current;if(!element)return;
  const pageWidth=viewport==="desktop"?1440:viewport==="tablet"?768:390,availableWidth=Math.max(1,element.clientWidth-40),availableHeight=Math.max(1,element.clientHeight-40);
  setCanvasZoom(Math.min(2,Math.max(.25,Math.min(availableWidth/pageWidth,availableHeight/900))));
 },[viewport]);
 useEffect(()=>{
  const element=canvasScrollRef.current;if(!page||!element)return;
  const onWheel=(event:WheelEvent)=>{if(!event.ctrlKey&&!event.metaKey)return;event.preventDefault();zoomCanvas(canvasZoom*Math.exp(-event.deltaY*.01),{x:event.clientX,y:event.clientY});};
  element.addEventListener("wheel",onWheel,{passive:false});return()=>element.removeEventListener("wheel",onWheel);
 },[page,canvasZoom,zoomCanvas]);
 useEffect(()=>{
  if(!page)return;
  const onKeyDown=(event:KeyboardEvent)=>{
   const target=event.target as HTMLElement|null;
   if(target?.closest("input,textarea,select,button,[contenteditable=true],[role=textbox]")||event.altKey||event.ctrlKey||event.metaKey)return;
   if(event.key==="+"||event.key==="="){event.preventDefault();zoomCanvas(canvasZoom+.1);}
   else if(event.key==="-"){event.preventDefault();zoomCanvas(canvasZoom-.1);}
   else if(event.key==="0"){event.preventDefault();zoomCanvas(1);}
   else if(event.shiftKey&&event.key==="1"){event.preventDefault();fitCanvas();}
  };
  window.addEventListener("keydown",onKeyDown);return()=>window.removeEventListener("keydown",onKeyDown);
 },[page,canvasZoom,zoomCanvas,fitCanvas]);
 const openHistory=async()=>{if(!page)return;setHistoryOpen(true);setHistoryLoading(true);setHistoryError("");try{const result=await apiRequest<{versions:PublishedVersion[];events:PublicationEvent[]}>("/building/pages/"+page.id+"/versions");setVersions(result.versions);setEvents(result.events);}catch(e){setHistoryError(e instanceof Error?e.message:"Could not load version history.");}finally{setHistoryLoading(false);}};
 const inspectVersion=async(versionNumber:number)=>{if(!page)return;setHistoryLoading(true);setHistoryError("");try{const detail=await apiRequest<VersionDetail>("/building/pages/"+page.id+"/versions/"+versionNumber);setViewingVersion(detail);}catch(e){setHistoryError(e instanceof Error?e.message:"Could not load Published Version.");}finally{setHistoryLoading(false);}};
 const rollback=async(versionNumber:number)=>{if(!page||!window.confirm("Activate Published Version "+versionNumber+"? The current Draft will be preserved."))return;setHistoryLoading(true);setHistoryError("");try{const result=await apiRequest<{activeVersionNumber:number}>("/building/pages/"+page.id+"/rollback",{method:"POST",body:JSON.stringify({versionNumber,expectedActiveVersionNumber:page.activeVersionNumber})});setPage({...page,activeVersionNumber:result.activeVersionNumber});const history=await apiRequest<{versions:PublishedVersion[];events:PublicationEvent[]}>("/building/pages/"+page.id+"/versions");setVersions(history.versions);setEvents(history.events);await load();}catch(e){setHistoryError(e instanceof Error?e.message:"Rollback failed.");}finally{setHistoryLoading(false);}};
 const width=viewport==="desktop"?1440:viewport==="tablet"?768:390,shown=preview==="full"&&saved?saved:content;
 return <section className={page?"building-mode-page building-editor-fullscreen":"building-mode-page"}>
 <header className="building-mode-heading"><div><p className="eyebrow">ADMIN CONSOLE / CUSTOM CONFIGURATION / BUILDING MODE</p><h1>Building Mode</h1><p>Author, save, preview and publish official Lexigraph Pages.</p></div><span className="role-tag">ADMIN ONLY</span></header>
 <nav className="building-mode-subnav" aria-label="Building Mode destinations"><button type="button" className={destination==="create"?"active":""} aria-current={destination==="create"?"page":undefined} onClick={()=>navigateDestination("create")}><strong>Create new draft</strong><small>Author a Page.</small></button><button type="button" className={destination==="drafts"?"active":""} aria-current={destination==="drafts"?"page":undefined} onClick={()=>navigateDestination("drafts")}><strong>Draft</strong><small>Manage existing Drafts.</small></button><button type="button" className={destination==="edit"?"active":""} aria-current={destination==="edit"?"page":undefined} onClick={()=>navigateDestination("edit")}><strong>Edit mode</strong><small>Protected Access/UI entry.</small></button></nav>
 {error&&<p className="form-error" role="alert">{error}</p>}
 {localRecovery&&page&&<section className="content-card" role="alert" style={{display:"flex",gap:12,alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",marginBottom:16}}><div><strong>{localRecovery.revision===revision?"Local recovery available":"Draft conflict detected"}</strong><p className="building-muted">Both the server Draft and local work are preserved. Choose explicitly; neither side will be overwritten automatically.</p></div><div style={{display:"flex",gap:8,flexWrap:"wrap"}}><button type="button" disabled={busy} onClick={()=>void reloadServerDraft()}>Reload server Draft</button><button type="button" className="primary-button" disabled={busy} onClick={()=>void recoverAsCopy()}>Recover local as separate Page copy</button></div></section>}
 {destination==="drafts"?<><section className="content-card building-draft-list"><h2>Drafts & Pages</h2>{pages.map(p=><button type="button" key={p.id} onClick={()=>void open(p.id)}><strong>{p.title}</strong><small>/{p.slug} · {p.activeVersionNumber?`Published v${p.activeVersionNumber}`:"Draft — not published"}</small></button>)}{!pages.length&&<p>No Pages yet.</p>}</section><section className="content-card building-draft-list"><h2>Main Navigation Triggers</h2><p className="building-muted">Triggers are separate from Pages. Only already-published Pages can be selected. Removing a Trigger does not delete its Page.</p>{triggerError&&<p className="form-error" role="alert">{triggerError}</p>}<form className="stack-form" onSubmit={e=>{e.preventDefault();void createTrigger();}}><label className="field"><span>Trigger label</span><input value={triggerLabel} onChange={e=>setTriggerLabel(e.target.value)} maxLength={60} required placeholder="Abc"/></label><label className="field"><span>Published Page</span><select value={triggerPageId} onChange={e=>setTriggerPageId(e.target.value)} required><option value="">Select a published Page</option>{pages.filter(p=>p.activeVersionNumber!==null).map(p=><option key={p.id} value={p.id}>{p.title} · v{p.activeVersionNumber}</option>)}</select></label><button className="primary-button" type="submit" disabled={triggerBusy||!triggerLabel.trim()||!triggerPageId}>{triggerBusy?"Saving…":"Add Navigation Trigger"}</button></form><div style={{display:"grid",gap:10,marginTop:18}}>{triggers.map((t,index)=><article key={t.id} style={{border:"1px solid var(--color-border)",borderRadius:12,padding:12}}>{editingTriggerId===t.id?<><label className="field"><span>Trigger label</span><input value={editingTriggerLabel} onChange={e=>setEditingTriggerLabel(e.target.value)} maxLength={60}/></label><label className="field"><span>Published Page</span><select value={editingTriggerPageId} onChange={e=>setEditingTriggerPageId(e.target.value)}>{pages.filter(p=>p.activeVersionNumber!==null).map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label><button type="button" disabled={triggerBusy} onClick={()=>void saveTrigger()}>Save</button><button type="button" onClick={()=>setEditingTriggerId("")}>Cancel</button></>:<><strong>{t.label}</strong><small style={{display:"block"}}>→ {t.page.title} · /p/{t.page.slug}</small><div style={{display:"flex",gap:8,marginTop:8,flexWrap:"wrap"}}><button type="button" disabled={triggerBusy||index===0} onClick={()=>void moveTrigger(index,-1)}>Move up</button><button type="button" disabled={triggerBusy||index===triggers.length-1} onClick={()=>void moveTrigger(index,1)}>Move down</button><button type="button" disabled={triggerBusy} onClick={()=>{setEditingTriggerId(t.id);setEditingTriggerLabel(t.label);setEditingTriggerPageId(t.pageId);}}>Edit</button><button type="button" disabled={triggerBusy} onClick={()=>void removeTrigger(t.id)}>Remove Trigger</button></div></>}</article>)}{!triggers.length&&<p>No Navigation Triggers configured.</p>}</div></section></>
 :destination==="edit"?<section className="content-card building-mode-placeholder"><h2>Edit Page</h2><p>{busy?"Opening the selected Page Draft…":"Choose Edit Page from an eligible published Page to open its existing Draft in the shared editor."}</p></section>
 :!page?<section className="content-card building-create-page"><h2>Create a Page Draft</h2><label>Page title<input value={title} onChange={e=>setTitle(e.target.value)} maxLength={100}/></label><button className="primary-button" disabled={busy||!title.trim()} onClick={()=>void create()}>Create Page and Draft</button></section>
 :<div className="building-editor"><header className="building-editor-toolbar"><strong>{page.title}<small>{status} · r{revision}</small></strong><div><button type="button" onClick={()=>setPreview("edit")}>Edit</button><button type="button" onClick={()=>setPreview("live")}>Live Preview</button><button type="button" onClick={()=>setPreview("full")}>Full Preview</button></div><div className="building-canvas-zoom-controls" role="group" aria-label="Canvas zoom"><button type="button" aria-label="Zoom out" title="Zoom out (−)" disabled={canvasZoom<=.25} onClick={()=>zoomCanvas(canvasZoom-.1)}>−</button><button type="button" aria-label="Reset zoom to 100 percent" title="Reset zoom (0)" onClick={()=>zoomCanvas(1)}>{Math.round(canvasZoom*100)}%</button><button type="button" aria-label="Zoom in" title="Zoom in (+)" disabled={canvasZoom>=2} onClick={()=>zoomCanvas(canvasZoom+.1)}>+</button><button type="button" aria-label="Fit page" title="Fit page (Shift+1)" onClick={fitCanvas}>Fit</button></div><div>{(["desktop","tablet","mobile"] as const).map(v=><button key={v} type="button" className={viewport===v?"active":""} onClick={()=>setViewport(v)}>{v}</button>)}</div><select aria-label="Page exposure" value={page.exposure} onChange={e=>{const exposure=e.target.value as Page["exposure"];void apiRequest<Page>(`/building/pages/${page.id}`,{method:"PATCH",body:JSON.stringify({title:page.title,exposure})}).then(updated=>setPage({...page,...updated})).catch(err=>setError(err instanceof Error?err.message:"Unable to update Page exposure."));}}><option value="NAVIGATION">Legacy Navigation exposure (does not create a Trigger)</option><option value="PAGE_LINK">Page Link</option><option value="UNLISTED">Unlisted</option></select><button type="button" onClick={undo} disabled={!undoStack.current.length}>Undo</button><button type="button" onClick={redo} disabled={!redoStack.current.length}>Redo</button><button type="button" onClick={()=>moveSelected(-1)} disabled={selected==="root"}>↑</button><button type="button" onClick={()=>moveSelected(1)} disabled={selected==="root"||selectedIds.length!==1}>↓</button><button type="button" onClick={deleteSelection} disabled={!selectedIds.some(value=>value!=="root")}>Delete selection ({selectedIds.filter(value=>value!=="root").length})</button><button type="button" disabled={status==="Conflict"||status==="Offline"} onClick={()=>{saveBlocked.current=false;void save();}}>Save now</button><button type="button" onClick={()=>void openHistory()}>Version History</button><button type="button" className="building-editor-exit" onClick={exitEditor}>Exit</button><button type="button" className="primary-button" disabled={busy||validationIssues.length>0||status==="Save Failed"||status==="Conflict"||status==="Offline"} title={validationIssues.length?validationIssues.length+" validation issue(s) must be resolved before Publish.":undefined} onClick={()=>void publish()}>Publish globally</button></header>
 {historyOpen&&<div role="dialog" aria-modal="true" aria-labelledby="building-history-title" style={{position:"fixed",inset:0,zIndex:1000,background:"rgba(15,23,42,.55)",display:"grid",placeItems:"center",padding:16}}><section className="content-card" style={{width:"min(760px,100%)",maxHeight:"85dvh",overflow:"auto",background:"var(--color-surface-strong)",border:"1px solid var(--color-border)",borderRadius:16,padding:24}}><header style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:16}}><div><p className="eyebrow">PUBLISHED PAGE</p><h2 id="building-history-title">Version History · {page.title}</h2><p className="building-muted">Historical snapshots are immutable. Rollback changes the active version and preserves the current Draft.</p></div><button type="button" onClick={()=>setHistoryOpen(false)}>Close</button></header>{historyLoading?<p role="status">Loading version history…</p>:null}{historyError&&<p className="form-error" role="alert">{historyError}</p>}<div style={{display:"grid",gap:10,marginTop:16}}>{versions.map(v=><article key={v.id} style={{border:"1px solid var(--color-border)",borderRadius:12,padding:14}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap"}}><strong>Version {v.versionNumber}{page.activeVersionNumber===v.versionNumber?" · Active":""}</strong><time dateTime={v.createdAt}>{new Date(v.createdAt).toLocaleString()}</time></div><small>SHA-256 · {v.contentHash}</small><div style={{display:"flex",gap:8,marginTop:10,flexWrap:"wrap"}}><button type="button" disabled={historyLoading} onClick={()=>void inspectVersion(v.versionNumber)}>Inspect snapshot</button><button type="button" disabled={historyLoading||page.activeVersionNumber===v.versionNumber} onClick={()=>void rollback(v.versionNumber)}>Rollback to this version</button></div></article>)}{!versions.length&&!historyLoading&&<p>No Published Versions yet.</p>}</div>{viewingVersion&&<section style={{marginTop:18,border:"1px solid var(--color-border)",borderRadius:12,padding:14}}><div style={{display:"flex",justifyContent:"space-between",gap:12,alignItems:"center"}}><h3>Snapshot Preview · v{viewingVersion.versionNumber}</h3><button type="button" onClick={()=>setViewingVersion(null)}>Close preview</button></div><Preview node={viewingVersion.content.root} selected="" onSelect={()=>undefined} readonly page={{title:page.title,slug:page.slug}} renderApplicationRegion={renderApplicationRegion} rootNodeId={viewingVersion.content.root.id}/></section>}<h3 style={{marginTop:22}}>Activation Audit</h3><div style={{display:"grid",gap:8}}>{events.map(event=><p key={event.id} style={{margin:0}}><strong>{event.action==="ROLLED_BACK"?"Rollback":"Publish"}</strong> · v{event.activatedVersionNumber}{event.previousVersionNumber?(" (from v"+event.previousVersionNumber+")"):""} · {new Date(event.createdAt).toLocaleString()}</p>)}{!events.length&&<p>No activation events.</p>}</div></section></div>}
 {validationIssues.length>0&&<section className="building-validation-summary" aria-label="Validation errors" role="alert"><strong>Validation errors ({validationIssues.length})</strong><p>Resolve these issues before publishing. Select an item to open its Component and relevant Properties tab.</p><ul>{validationIssues.map((issue,index)=><li key={issue.componentId+":"+issue.property+":"+index}><button type="button" onClick={()=>jumpToValidationIssue(issue)}><strong>{issue.componentType+" · "+issue.componentId}</strong><span>{issue.message}</span><small>{"Open "+issue.group+" → "+issue.property}</small></button></li>)}</ul></section>}<div className="building-editor-body building-editor-shell" data-toolbar-state={toolbarState}>
 <aside className="building-editor-sidebar building-toolbar-one" aria-label="Toolbar 1">
  <div className="building-toolbar-content">
   {toolbarState==="comps"?<div className="building-state-comps">
    <div className="building-toolbar-heading"><strong>Components</strong><small>Choose a component group</small></div>
    {libraryGroup===null?<div className="building-component-groups">
     {["BLOCK","INTERACTIVE","TEXT","IMG"].map(group=><button type="button" key={group} onClick={()=>setLibraryGroup(group)}><strong>{group}</strong><span>Open components <span aria-hidden="true">→</span></span></button>)}
    </div>:<div className="building-component-children">
     <button type="button" className="building-toolbar-back" onClick={()=>setLibraryGroup(null)}>← All components</button>
     <div className="building-toolbar-heading"><strong>{libraryGroup}</strong><small>Select a component to add it to Canvas</small></div>
     {(libraryGroup==="BLOCK"?["Rectangle","Square","Circle","Ellipse"]:libraryGroup==="INTERACTIVE"?["Button","Input"]:libraryGroup==="TEXT"?["Text"]:["Image"]).map(kind=><button type="button" key={kind} disabled={!kinds.includes(kind as Kind)} title={!kinds.includes(kind as Kind)?"Component definition is scheduled for Phase 3":undefined} onClick={()=>add(kind as Kind)}>{kind}{kinds.includes(kind as Kind)?<span aria-hidden="true">＋</span>:<small>Phase 3</small>}</button>)}
    </div>}
   </div>:<div className="building-editor-properties"><strong className="building-properties-title">Properties <small>{selectedNodes.length>1?`${selectedNodes.length} Components`:selectedNode?.type??"PAGE"}</small></strong><div className="building-tabs building-properties-tabs">{["content","layout","style","advanced","interactions"].map(t=><button type="button" key={t} className={tab===t?"active":""} onClick={()=>setTab(t)}>{t}</button>)}</div>{selectedNodes.length>1&&tab==="content"?<><p className="building-muted">Batch editing · one undoable transaction for all selected Components.</p>{commonProperties.includes("text")&&<label>Text<input value={selectedNodes.every(n=>n.props.text===selectedNodes[0].props.text)?String(selectedNodes[0].props.text??""):""} placeholder={selectedNodes.every(n=>n.props.text===selectedNodes[0].props.text)?"":"Mixed values"} onChange={e=>update("text",e.target.value)}/></label>}{commonProperties.includes("label")&&<label>Label<input value={selectedNodes.every(n=>n.props.label===selectedNodes[0].props.label)?String(selectedNodes[0].props.label??""):""} placeholder={selectedNodes.every(n=>n.props.label===selectedNodes[0].props.label)?"":"Mixed values"} onChange={e=>update("label",e.target.value)}/></label>}</>:null}{selectedNode&&selectedNodes.length===1&&tab==="content"? <><label>Text / Label<input data-building-property="text" value={String(selectedNode.props.text??selectedNode.props.label??"")} onChange={e=>update("text",e.target.value)}/></label>{selectedNode.type==="Link"&&<label>Page Link target<select data-building-property="targetSlug" value={String(selectedNode.props.targetSlug??"")} onChange={e=>update("targetSlug",e.target.value)}><option value="">No Page target</option>{pages.filter(p=>p.exposure==="PAGE_LINK"&&p.activeVersionNumber!==null).map(p=><option key={p.id} value={p.slug}>{p.title}</option>)}</select></label>}{selectedNode.type==="Grid"&&<label>Columns<input data-building-property="columns" type="number" min={1} max={12} step={1} value={Number(selectedNode.props.columns??2)} onChange={e=>update("columns",Number(e.target.value))}/></label>}{selectedNode.type==="Spacer"&&<label>Height<input data-building-property="height" value={String(selectedNode.props.height??"24px")} onChange={e=>update("height",e.target.value)}/></label>}{selectedNode.type==="Image"&&<><label>Image reference<input data-building-property="src" value={String(selectedNode.props.src??"")} onChange={e=>update("src",e.target.value)} placeholder="Approved image reference"/></label><label>Alt text<input data-building-property="alt" value={String(selectedNode.props.alt??"")} onChange={e=>update("alt",e.target.value)}/></label></>}{selectedNode.type==="Icon"&&<label>Icon name<input data-building-property="name" value={String(selectedNode.props.name??"")} onChange={e=>update("name",e.target.value)}/></label>}{(selectedNode.type==="Input"||selectedNode.type==="Select")&&<label>Placeholder<input value={String(selectedNode.props.placeholder??"")} onChange={e=>update("placeholder",e.target.value)}/></label>}</>:null}{selectedNodes.length>1&&tab==="layout"?<><p className="building-muted">Only properties supported by every selected Component are editable. Mixed values are preserved until changed.</p>{commonProperties.filter(key=>propertySchemas[selectedNodes[0].type]?.[key]?.group==="Layout").map(key=>{const schema=propertySchemas[selectedNodes[0].type][key],same=selectedNodes.every(node=>node.props[key]===selectedNodes[0].props[key]);return <SchemaPropertyField key={key} name={key} schema={schema} value={selectedNodes[0].props[key]} mixed={!same} onChange={value=>update(key,value)}/>;})}</>:null}{selectedNode&&selectedNodes.length===1&&tab==="layout"?Object.entries(propertySchemas[selectedNode.type]??{}).filter(([,schema])=>schema.group==="Layout"&&!schema.readOnly&&!schema.systemManaged).map(([key,schema])=><SchemaPropertyField key={key} name={key} schema={schema} value={selectedNode.props[key]} onChange={value=>update(key,value)}/>):null}{selectedNodes.length>1&&tab==="style"?<><p className="building-muted">Common Appearance Properties; mixed values are preserved until changed.</p>{commonProperties.filter(key=>propertySchemas[selectedNodes[0].type]?.[key]?.group==="Appearance").map(key=>{const schema=propertySchemas[selectedNodes[0].type][key],same=selectedNodes.every(node=>node.props[key]===selectedNodes[0].props[key]);return <SchemaPropertyField key={key} name={key} schema={schema} value={selectedNodes[0].props[key]} mixed={!same} onChange={value=>update(key,value)}/>;})}</>:null}{selectedNode&&selectedNodes.length===1&&tab==="style"?Object.entries(propertySchemas[selectedNode.type]??{}).filter(([,schema])=>schema.group==="Appearance"&&!schema.readOnly&&!schema.systemManaged).map(([key,schema])=><SchemaPropertyField key={key} name={key} schema={schema} value={selectedNode.props[key]} onChange={value=>update(key,value)}/>):null}{selectedNode&&tab==="advanced"?<><p className="building-muted">Instance ID: {selectedNode.id}</p>{selectedNodes.length===1&&propertySchemas[selectedNode.type]?.hidden&&<SchemaPropertyField name="hidden" schema={propertySchemas[selectedNode.type].hidden} value={selectedNode.props.hidden??false} onChange={value=>update("hidden",value)}/>}<button type="button" onClick={()=>void saveComponentDefaults(false)}>Save current Properties as {selectedNode.type} defaults</button><button type="button" onClick={()=>void saveComponentDefaults(true)}>Clear {selectedNode.type} defaults</button><label>Notes<textarea value={selectedNode.notes??""} onChange={e=>change({...content,root:patch(content.root,selected,n=>({...n,notes:e.target.value}))})}/></label><div className="building-management-actions"><button type="button" disabled={!selectedNodes.length||selectedIds.includes("root")||selectedNodes.some(containsProtectedFunctionalAsset)} onClick={duplicateSelection}>Duplicate selection</button><button type="button" disabled={!selectedNodes.length||selectedIds.includes("root")||selectedNodes.every(containsProtectedFunctionalAsset)} onClick={copySelection}>Copy selection</button><button type="button" disabled={!clipboardCount} onClick={pasteSelection}>Paste ({clipboardCount})</button><button type="button" disabled title="Nesting is deferred to Building Module 2.2.2">Group in Container · 2.2.2</button><button type="button" disabled title="Nesting is deferred to Building Module 2.2.2">Ungroup Container · 2.2.2</button><button type="button" disabled={selectedNodes.length!==1||selected==="root"} onClick={()=>moveSelected(-1)}>Move up</button><button type="button" disabled={selectedNodes.length!==1||selected==="root"} onClick={()=>moveSelected(1)}>Move down</button><button type="button" disabled={!selectedNodes.length||selectedIds.includes("root")||selectedNodes.every(containsProtectedFunctionalAsset)} onClick={deleteSelection}>Delete selection</button></div></>:null}{tab==="interactions"&&selectedNode&&<><label>Registered Action<select data-building-property="action" value={selectedNode.action?.id??""} onChange={e=>updateAction(e.target.value,String(selectedNode.action?.input?.slug??""))}><option value="">No Action</option>{actionRegistry.map(action=><option key={action.id} value={action.id}>{action.id} · {action.key}</option>)}</select></label>{selectedNode.action?.id==="A001"&&<label>Published Page<select data-building-property="actionTarget" aria-label="Published Page" value={String(selectedNode.action.input?.slug??"")} onChange={e=>updateAction("A001",e.target.value)}><option value="">Select a published Page</option>{pages.filter(item=>item.exposure==="PAGE_LINK"&&item.activeVersionNumber!==null).map(item=><option key={item.id} value={item.slug}>{item.title} · /p/{item.slug}</option>)}</select></label>}<label>Text Data Binding<select data-building-property="bindings" value={selectedNode.bindings?.find(item=>item.property==="text")?.bindingId??""} onChange={e=>updateBinding(e.target.value)}><option value="">No binding</option>{dataBindings.map(binding=><option key={binding.id} value={binding.id}>{binding.id} · {binding.key}</option>)}</select></label><p className="building-muted">Only registered Actions and approved Data Bindings are available. Preview never performs production mutations.</p><hr/><strong>Custom State Definitions</strong><button type="button" onClick={()=>void createOrEditStateDefinition()}>Create State Definition</button>{stateDefinitions.filter(d=>d.scope==="SHARED"||d.componentType===selectedNode.type).map(d=><div key={d.id} style={{borderTop:"1px solid var(--color-border)",paddingTop:6,marginTop:6}}><strong>{d.name}</strong> <small>v{d.version} · {d.scope==="SHARED"?"Shared":d.componentType}</small><div><button type="button" onClick={()=>void adoptStateDefinition(d)}>Adopt into selected Component</button><button type="button" onClick={()=>void createOrEditStateDefinition(d)}>Edit</button><button type="button" onClick={()=>void deleteStateDefinition(d)}>Delete</button></div></div>)}{!stateDefinitions.length&&<small>No State Definitions yet.</small>}</>}</div>}
  </div>
  <button type="button" className="building-nest-tab" disabled title="Nesting is scheduled for Building Module 2.2.2">Nest</button>
 </aside>
 <main className="building-canvas-area"><div className="building-canvas-meta">{preview==="full"?"FULL PREVIEW · SAVED DRAFT":preview==="live"?"LIVE PREVIEW · CURRENT EDITS":"PAGE CANVAS"} · {width}px</div><div className="building-canvas-scroll" ref={canvasScrollRef} onClick={event=>{if(event.target===event.currentTarget){setSelected(content.root.id);setSelectedIds([content.root.id]);setToolbarState("comps");setLibraryGroup(null);}}}><div className="building-canvas-stage" style={{width:width*canvasZoom,height:900*canvasZoom}}><div className={"building-page-frame "+viewport} style={{width,height:900,transform:`scale(${canvasZoom})`}}><Preview node={shown.root} selected={preview==="edit"?selected:""} selectedIds={preview==="edit"?selectedIds:undefined} onSelect={(value,additive=false)=>selectLayer(value,additive)} onDragEnd={(value,dx,dy,dragSelection)=>moveCanvasNode(value,dx/canvasZoom,dy/canvasZoom,dragSelection)} onResizeEnd={(value,width,height,handle)=>resizeCanvasNode(value,width/canvasZoom,height/canvasZoom,handle)} onInlineEdit={(value,text)=>updateNodeText(value,text)} readonly={preview!=="edit"} page={{title:page.title,slug:page.slug}} renderApplicationRegion={renderApplicationRegion} rootNodeId={content.root.id}/></div></div></div><footer>1440 × 900 <span>Published v{page.activeVersionNumber??"—"}</span></footer></main>
</div></div>}
 </section>;
}


/* Owner hotfix — Toolbar [1] is the horizontal bottom region on every viewport. */
.building-editor-shell{
  grid-template-columns:minmax(0,1fr);
  grid-template-rows:minmax(0,1fr) 176px;
}
.building-editor-shell>.building-canvas-area{
  grid-column:1;
  grid-row:1;
  min-width:0;
  min-height:0;
}
.building-editor-shell>.building-toolbar-one{
  grid-column:1;
  grid-row:2;
  flex-direction:row;
  min-width:0;
  min-height:0;
  max-height:176px;
  border-right:0;
  border-top:1px solid var(--color-border);
}
.building-toolbar-content{
  display:flex;
  flex-direction:row;
  align-items:stretch;
  gap:14px;
  min-width:0;
  min-height:0;
  overflow-x:auto;
  overflow-y:hidden;
  padding:10px 14px;
}
.building-state-comps,
.building-component-children,
.building-editor-properties{
  display:flex;
  flex-direction:row;
  align-items:center;
  gap:14px;
  min-width:0;
  min-height:0;
}
.building-state-comps{width:100%;flex:1}
.building-toolbar-heading{
  flex:0 0 150px;
  min-width:120px;
  margin:0;
}
.building-component-groups{
  display:grid;
  grid-template-columns:repeat(4,minmax(0,1fr));
  align-items:stretch;
  flex:1;
  min-width:0;
  gap:10px;
}
.building-component-groups>button{
  min-width:0;
  min-height:112px;
  align-content:center;
  justify-items:center;
  text-align:center;
}
.building-component-groups>button span{gap:8px}
.building-component-children{
  flex:1;
  overflow-x:auto;
}
.building-component-children>.building-toolbar-back{flex:0 0 auto;width:auto;margin:0}
.building-component-children>button:not(.building-toolbar-back){flex:0 0 140px;min-height:76px}
.building-editor-properties{
  flex:1;
  overflow-x:auto;
  overflow-y:hidden;
  align-items:center;
}
.building-properties-title{flex:0 0 auto}
.building-properties-tabs{flex:0 0 auto}
.building-editor-properties>label{flex:0 0 170px}
.building-nest-tab{
  align-self:stretch;
  width:48px;
  border-left:1px solid var(--color-border);
  border-top:0;
}
@media(max-width:760px){
  .building-editor-shell{
    grid-template-columns:minmax(0,1fr);
    grid-template-rows:minmax(0,1fr) 150px;
  }
  .building-editor-shell>.building-canvas-area{
    grid-column:1;
    grid-row:1;
    min-height:0;
  }
  .building-editor-shell>.building-toolbar-one{
    grid-column:1;
    grid-row:2;
    min-height:0;
    max-height:150px;
    border-right:0;
    border-top:1px solid var(--color-border);
  }
  .building-toolbar-content{padding:8px;gap:8px}
  .building-toolbar-heading{flex-basis:104px;min-width:104px}
  .building-component-groups{grid-template-columns:repeat(4,minmax(64px,1fr));gap:6px}
  .building-component-groups>button{min-height:104px;padding:8px 4px}
  .building-nest-tab{width:38px}
}
