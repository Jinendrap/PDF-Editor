/* Wiring: buttons, menus, drag & drop, theme, keyboard */
$('#add').onclick=$('#pick').onclick=()=>{insertAt=null;$('#file').click()};
$('#file').onchange=e=>{const fs=[...e.target.files];e.target.value='';addFiles(fs)};
$('#empty').onclick=e=>{if(e.target.id==='empty'){insertAt=null;$('#file').click()}};
const main=$('#main');
['dragenter','dragover'].forEach(t=>main.addEventListener(t,e=>{if(e.dataTransfer&&[...e.dataTransfer.types].includes('Files')){e.preventDefault();main.classList.add('over')}}));
['dragleave','drop'].forEach(t=>main.addEventListener(t,()=>main.classList.remove('over')));
main.addEventListener('drop',e=>{if(e.dataTransfer.files.length){e.preventDefault();insertAt=null;addFiles([...e.dataTransfer.files])}});

$('#undo').onclick=undo;$('#redo').onclick=redo;
document.querySelector('.tools').onclick=e=>{const b=e.target.closest('[data-tool]');if(b&&!b.disabled)TOOLS[b.dataset.tool]()};

const menu=$('#menu'),MENU={sel:dlSel,split:()=>splitFlow(groups(),false),every:()=>splitFlow(items.map(i=>[i]),true),prot:protectFlow};
$('#dl').onclick=dlAll;
$('#dlMore').onclick=e=>{e.stopPropagation();menu.hidden=!menu.hidden};
document.addEventListener('click',e=>{if(!e.target.closest('.dlw'))menu.hidden=true});
menu.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;menu.hidden=true;MENU[b.id.slice(2)]()};

function applyTheme(t,save){
  document.documentElement.dataset.theme=t;$('#theme .ic').textContent=t==='dark'?'☀':'☾';$('#theme .lbl').textContent=t==='dark'?'Light mode':'Dark mode';
  if(save){try{localStorage.setItem('pdftool-theme',t)}catch(e){}}
}
$('#theme').onclick=()=>applyTheme(document.documentElement.dataset.theme==='dark'?'light':'dark',true);
applyTheme(document.documentElement.dataset.theme||'light',false);

function setCollapsed(c,save){
  document.querySelector('.app').classList.toggle('collapsed',c);
  $('#collapse').textContent=c?'›':'‹';$('#collapse').title=c?'Expand sidebar':'Collapse sidebar';
  if(save){try{localStorage.setItem('pdftool-side',c?'1':'0')}catch(e){}}
}
$('#collapse').onclick=()=>setCollapsed(!document.querySelector('.app').classList.contains('collapsed'),true);
try{setCollapsed(localStorage.getItem('pdftool-side')==='1',false)}catch(e){}

addEventListener('keydown',e=>{
  const t=e.target,typing=t&&(t.isContentEditable||/INPUT|TEXTAREA|SELECT/.test(t.tagName));
  if(E){if((e.key==='Delete'||e.key==='Backspace')&&!typing&&E.sel){e.preventDefault();edDel()}return}
  if($('#dlg').style.display==='flex'||$('#sg').style.display==='flex'||typing)return;
  if(e.ctrlKey||e.metaKey){
    const k=e.key.toLowerCase();
    if(k==='z'){e.preventDefault();e.shiftKey?redo():undo()}
    else if(k==='y'){e.preventDefault();redo()}
    else if(k==='a'&&items.length){e.preventDefault();items.forEach(i=>i.sel=true);syncSel()}
    return;
  }
  if(e.key==='Delete')deleteSelected();
});
render();
