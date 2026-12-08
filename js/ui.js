/* Page list, status bar and list interactions */
const io=new IntersectionObserver(es=>es.forEach(e=>{
  if(!e.isIntersecting)return;io.unobserve(e.target);
  const it=items.find(x=>x.id==e.target.closest('.pg').dataset.id);if(it)queueThumb(it);
}),{rootMargin:'900px 0px'});

function cardHtml(it,i){
  const d=it.rot%180?[it.h,it.w]:[it.w,it.h],nm=esc(sources[it.si].name);
  const gap=i<items.length-1
    ?`<div class="gap${it.cut?' on':''}" data-id="${it.id}"><button class="gb" data-a="cut">✂ ${it.cut?'Split here ✕':'Split here'}</button><button class="gb" data-a="ins">＋ Insert PDF</button></div>`
    :`<div class="gap last" data-id="${it.id}"><button class="gb" data-a="ins">＋ Add PDF</button></div>`;
  return `<article class="pg${it.sel?' sel':''}" data-id="${it.id}">
<div class="pt"><label class="ck"><input type="checkbox" data-a="sel" ${it.sel?'checked':''}><span>Page ${i+1}</span></label><span class="lb" title="${nm}">${nm} · p${it.p+1}</span><span class="sp"></span>
<button class="ib" data-a="rot" title="Rotate">↻</button><button class="ib" data-a="up" title="Move up">↑</button><button class="ib" data-a="down" title="Move down">↓</button><button class="ib dg" data-a="rm" title="Remove page">✕</button></div>
<div class="im${it.thumb?' ok':''}" data-a="img" style="aspect-ratio:${d[0]}/${d[1]}">${it.thumb?`<img alt="Page ${i+1}" src="${it.thumb}">`:''}</div></article>${gap}`;
}
function render(){
  $('#list').innerHTML=items.map(cardHtml).join('');
  document.querySelectorAll('#list .im:not(.ok)').forEach(el=>io.observe(el));
  chrome();
}
function chrome(){
  const n=items.filter(i=>i.sel).length,k=groups().length;
  $('#empty').style.display=items.length?'none':'';
  $('#status').innerHTML=!items.length?'':n
    ?`<b>${n} selected</b><button class="lk" data-s="all">Select all</button><button class="lk" data-s="rot">Rotate</button><button class="lk dg" data-s="del">Delete</button><button class="lk" data-s="none">Clear</button>`
    :`<b>${items.length} page${items.length>1?'s':''}</b><button class="lk" data-s="all">Select all</button>`;
  $('#undo').disabled=!hist.length;$('#redo').disabled=!fut.length;
  $('#dl').disabled=$('#dlMore').disabled=!items.length;
  document.querySelectorAll('[data-tool]').forEach(b=>b.disabled=!items.length);
  const m=(id,t,dis)=>{const b=$('#m-'+id);b.textContent=t;b.disabled=!!dis};
  m('sel','Download selected'+(n?' ('+n+' pages)':''),!n);
  m('split','Split at ✂ markers'+(k>1?' ('+k+' files)':''),k<2);
  m('every','Split into single pages',items.length<2);
  m('prot','Download with password…',!items.length);
}
/* Selection changes update the page in place (no rebuild) so double-click keeps working */
function syncSel(){
  document.querySelectorAll('.pg').forEach(el=>{
    const it=items.find(x=>x.id==el.dataset.id);if(!it)return;
    el.classList.toggle('sel',!!it.sel);el.querySelector('input').checked=!!it.sel;
  });
  chrome();
}
/* The page card nearest the top of the screen (used by Edit page when nothing is selected) */
function currentPage(){
  const k=[...document.querySelectorAll('#list .pg')].findIndex(el=>el.getBoundingClientRect().bottom>140);
  return Math.max(0,k);
}
function deleteSelected(){if(!items.some(i=>i.sel))return;push();items=items.filter(i=>!i.sel);render()}

$('#list').addEventListener('click',e=>{
  const b=e.target.closest('[data-a]');if(!b)return;
  const el=b.closest('[data-id]'),i=items.findIndex(x=>x.id==el.dataset.id),a=b.dataset.a;if(i<0)return;
  const it=items[i];
  if(a==='edit'){openEditor(i);return}
  if(a==='ins'){insertAt=i+1;$('#file').click();return}
  if(a==='sel'||a==='img'){it.sel=a==='sel'?b.checked:!it.sel;syncSel();return}
  push();
  if(a==='cut')it.cut=!it.cut;
  else if(a==='rm')items.splice(i,1);
  else if(a==='rot'){it.rot=(it.rot+90)%360;it.thumb=null}
  else if(a==='up'&&i>0)[items[i-1],items[i]]=[items[i],items[i-1]];
  else if(a==='down'&&i<items.length-1)[items[i+1],items[i]]=[items[i],items[i+1]];
  render();
});
$('#list').addEventListener('dblclick',e=>{
  const im=e.target.closest('.im');if(!im)return;
  const i=items.findIndex(x=>x.id==im.closest('.pg').dataset.id);if(i>=0)openEditor(i);
});
$('#status').addEventListener('click',e=>{
  const el=e.target.closest('[data-s]');if(!el)return;const s=el.dataset.s;
  if(s==='all'){items.forEach(i=>i.sel=true);syncSel()}
  else if(s==='none'){items.forEach(i=>i.sel=false);syncSel()}
  else if(s==='del')deleteSelected();
  else if(s==='rot'){push();items.forEach(i=>{if(i.sel){i.rot=(i.rot+90)%360;i.thumb=null}});render()}
});
