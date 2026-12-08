/* Workspace state + undo/redo history */
let sources=[],items=[],nid=0,insertAt=null,quiet=false,hist=[],fut=[];
const cl=x=>({...x,ov:x.ov?x.ov.map(o=>({...o})):x.ov});
const snap=()=>({sources:sources.slice(),items:items.map(cl)});
function push(){hist.push(snap());if(hist.length>40)hist.shift();fut=[]}
function restore(s){sources=s.sources.slice();items=s.items.map(cl);render()}
function undo(){if(!hist.length)return;fut.push(snap());restore(hist.pop())}
function redo(){if(!fut.length)return;hist.push(snap());restore(fut.pop())}
function groups(){
  const gs=[[]];
  items.forEach((it,i)=>{gs[gs.length-1].push(it);if(it.cut&&i<items.length-1)gs.push([])});
  return items.length?gs:[];
}
function baseName(){
  const s=[...new Set(items.map(i=>i.si))];
  return s.length===1&&sources[s[0]]?sources[s[0]].name.replace(/\.pdf$/i,''):'merged';
}
