/* Page editor: add text, images, signatures, links; edit existing text; custom fonts */
/* ---------- Page editor ---------- */
let E=null,lastSig=null,sgMode='d';
async function openEditor(i){
  const it=items[i],pg=await sources[it.si].doc.getPage(it.p+1);
  const w0=pg.getViewport({scale:1}),Z=Math.min(1.6,(Math.min(innerWidth,1000)-60)/w0.width),dpr=Math.min(2,devicePixelRatio||1);
  const vp=pg.getViewport({scale:Z*dpr}),cv=$('#ecv');
  cv.width=vp.width;cv.height=vp.height;cv.style.width=w0.width*Z+'px';cv.style.height=w0.height*Z+'px';
  const cx=cv.getContext('2d',{willReadFrequently:true});cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);
  await pg.render({canvasContext:cx,viewport:vp}).promise;
  E={it,pg,Z,dpr,cx,W:w0.width,H:w0.height,ov:(it.ov||[]).map(o=>({...o})),sel:null,runs:null,edit:false};
  $('#eEdit').classList.remove('on');$('#ed').style.display='flex';edRender();
}
function pos(d,o){
  const Z=E.Z;d.style.left=o.x*Z+'px';d.style.top=o.y*Z+'px';
  if(o.k==='text'){const t=d.querySelector('.tx');t.style.fontSize=o.sz*Z+'px';t.style.color=o.c;t.style.fontFamily=famOf(o.f);t.style.fontWeight=o.b?700:400;t.style.fontStyle=o.i?'italic':'normal'}
  else{d.style.width=o.w*Z+'px';d.style.height=o.h*Z+'px'}
}
function drag(e,o,d,mode){
  e.preventDefault();e.stopPropagation();selectOv(o.id);
  const sx=e.clientX,sy=e.clientY,s={x:o.x,y:o.y,w:o.w,h:o.h};
  const mv=ev=>{const dx=(ev.clientX-sx)/E.Z,dy=(ev.clientY-sy)/E.Z;
    if(mode==='m'){o.x=s.x+dx;o.y=s.y+dy}else{o.w=Math.max(12,s.w+dx);o.h=o.k==='img'?o.w*s.h/s.w:Math.max(8,s.h+dy)}
    pos(d,o)};
  const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up)};
  addEventListener('pointermove',mv);addEventListener('pointerup',up);
}
function edRender(){
  const L=$('#ovl'),Z=E.Z;L.innerHTML='';
  if(E.edit&&E.runs)E.runs.forEach(r=>{if(r.used)return;const d=document.createElement('div');d.className='run';
    Object.assign(d.style,{left:r.l+'px',top:r.t+'px',width:r.w+'px',height:r.h+'px'});d.onclick=()=>useRun(r);L.appendChild(d)});
  E.ov.forEach(o=>{if(o.k==='text'&&o.cv){const c=document.createElement('div');c.className='cvr';
    Object.assign(c.style,{left:o.cv[0]*Z+'px',top:o.cv[1]*Z+'px',width:o.cv[2]*Z+'px',height:o.cv[3]*Z+'px',background:o.cv[4]});L.appendChild(c)}});
  E.ov.forEach(o=>{
    const d=document.createElement('div');d.dataset.id=o.id;d.className='ov '+({text:'txt',img:'im',link:'lk'})[o.k]+(E.sel===o.id?' sel':'');
    if(o.k==='text'){
      d.innerHTML='<div class="tx" contenteditable="true" spellcheck="false"></div><span class="mv" contenteditable="false">✥</span>';
      const t=d.querySelector('.tx');t.textContent=o.t;
      t.oninput=()=>{o.t=t.innerText.replace(/\n$/,'')};t.onfocus=()=>selectOv(o.id);
      d.querySelector('.mv').onpointerdown=e=>drag(e,o,d,'m');
    }else{
      if(o.k==='img'){const im=new Image();im.src=o.d;d.appendChild(im)}
      else{d.title=o.u;d.ondblclick=async()=>{const u=await askText('Edit link','Web address',o.u);if(u){o.u=u;d.title=u}}}
      d.insertAdjacentHTML('beforeend','<span class="rs"></span>');
      d.querySelector('.rs').onpointerdown=e=>drag(e,o,d,'r');
      d.onpointerdown=e=>{if(!e.target.classList.contains('rs'))drag(e,o,d,'m')};
    }
    pos(d,o);L.appendChild(d);
  });
  syncProps();
}
const selOv=()=>E&&E.ov.find(o=>o.id===E.sel);
function selectOv(id){E.sel=id;document.querySelectorAll('#ovl .ov').forEach(e=>e.classList.toggle('sel',e.dataset.id==id));syncProps()}
function syncProps(){
  const o=selOv(),t=o&&o.k==='text';
  ['eSz','eCol','eF','eB','eI'].forEach(k=>$('#'+k).disabled=!t);
  if(t){$('#eSz').value=Math.round(o.sz*10)/10;$('#eCol').value=o.c;$('#eF').value=o.f;$('#eB').classList.toggle('on',!!o.b);$('#eI').classList.toggle('on',!!o.i)}
  $('#eB').disabled=$('#eI').disabled=!t||o.f.startsWith('c:');
  $('#eDel').disabled=!o;
}
function upd(fn){const o=selOv();if(!o||o.k!=='text')return;fn(o);const d=document.querySelector('#ovl .ov[data-id="'+o.id+'"]');if(d)pos(d,o);syncProps()}
function add(o){o.id=++oid;E.ov.push(o);E.sel=o.id;edRender();return o}
function edDel(){
  const o=selOv();if(!o)return;
  if(o.run!=null&&E.runs&&E.runs[o.run])E.runs[o.run].used=false;
  E.ov=E.ov.filter(x=>x!==o);E.sel=null;edRender();
}
async function loadRuns(){
  const tc=await E.pg.getTextContent(),vp=E.pg.getViewport({scale:E.Z});E.runs=[];
  tc.items.forEach(t=>{
    if(!t.str||!t.str.trim())return;
    const m=pdfjsLib.Util.transform(vp.transform,t.transform),fp=Math.hypot(m[2],m[3]);
    if(Math.abs(m[1])>.01*fp||fp<3)return;
    E.runs.push({l:m[4],t:m[5]-.9*fp,w:t.width*E.Z,h:1.2*fp,fp,str:t.str,fam:(tc.styles[t.fontName]||{}).fontFamily||'sans-serif',fn:t.fontName,used:false});
  });
}
function useRun(r){
  r.used=true;const k=E.dpr,Z=E.Z,cv=E.cx.canvas;
  const x0=Math.max(0,Math.floor(r.l*k)),y0=Math.max(0,Math.floor(r.t*k)),w=Math.max(1,Math.min(cv.width-x0,Math.ceil(r.w*k))),h=Math.max(1,Math.min(cv.height-y0,Math.ceil(r.h*k)));
  const bp=E.cx.getImageData(Math.max(0,x0-2),y0+Math.floor(h/2),1,1).data,d=E.cx.getImageData(x0,y0,w,h).data;
  let best=-1,tc=[0,0,0];
  for(let p=0;p<d.length;p+=4){const s=Math.abs(d[p]-bp[0])+Math.abs(d[p+1]-bp[1])+Math.abs(d[p+2]-bp[2]);if(s>best){best=s;tc=[d[p],d[p+1],d[p+2]]}}
  const hex=a=>'#'+a.map(v=>v.toString(16).padStart(2,'0')).join(''),sz=r.fp/Z,g=guessFont(r);
  add({k:'text',x:r.l/Z,y:(r.t+.9*r.fp)/Z-.94*sz,t:r.str,sz,c:hex(tc),f:g.f,b:g.b,i:g.i,
    cv:[r.l/Z-1,r.t/Z,r.w/Z+2,r.h/Z,hex([bp[0],bp[1],bp[2]])],run:E.runs.indexOf(r)});
  toast('Original font: '+(g.name||'unknown')+(g.f.startsWith('c:')?' (your uploaded font)':'. Using '+g.f+(g.b?' Bold':'')+(g.i?' Italic':'')+'. Upload the font file in the font menu for an exact match.'));
}
async function placeImg(d,sig){
  const im=await loadImg(d),w=sig?Math.min(E.W*.25,150):Math.min(E.W*.4,260),o=(E.ov.length%8)*22;
  add({k:'img',x:E.W*.15+o,y:E.H*.15+o,w,h:w*im.height/im.width,d});
}
$('#eT').onclick=()=>{
  const o=add({k:'text',x:E.W*.15+(E.ov.length%8)*22,y:E.H*.15+(E.ov.length%8)*22,t:'Text',sz:14,c:'#000000',f:'Helvetica',b:0,i:0});
  const t=document.querySelector('#ovl .ov[data-id="'+o.id+'"] .tx');t.focus();getSelection().selectAllChildren(t);
};
$('#eEdit').onclick=async()=>{
  E.edit=!E.edit;$('#eEdit').classList.toggle('on',E.edit);
  if(E.edit&&!E.runs){await loadRuns();if(!E.runs.length)toast('No editable text found on this page (it may be a scan).')}
  edRender();
};
$('#eImg').onclick=()=>$('#eFile').click();
$('#eFile').onchange=e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  const r=new FileReader();r.onload=()=>placeImg(r.result);r.readAsDataURL(f);
};
$('#eLink').onclick=async()=>{
  const u=await askText('Add a link','Web address (for example https://example.com)','https://');if(!u)return;
  const o=(E.ov.length%8)*22;add({k:'link',x:E.W*.15+o,y:E.H*.15+o,w:160,h:24,u});
};
$('#eSz').oninput=()=>upd(o=>o.sz=Math.max(4,+$('#eSz').value||14));
$('#eCol').oninput=()=>upd(o=>o.c=$('#eCol').value);
async function addFont(file){
  const bytes=new Uint8Array(await file.arrayBuffer()),id=++cfn,label=file.name.replace(/\.[^.]+$/,'');
  const ff=new FontFace('cf'+id,bytes.slice());await ff.load();document.fonts.add(ff);
  CF[id]={bytes,label};
  const op=document.createElement('option');op.value='c:'+id;op.textContent=label;
  $('#eF').insertBefore(op,$('#eF').querySelector('[value=__up]'));
  return 'c:'+id;
}
$('#eF').onchange=()=>{
  if($('#eF').value==='__up'){syncProps();$('#eFont').click();return}
  upd(o=>o.f=$('#eF').value);
};
$('#eFont').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const v=await addFont(f);upd(o=>o.f=v);toast('Font added: '+f.name)}catch(err){toast('Could not use that font file')}
};
const norm=s=>(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
function guessFont(r){
  let fo=null;try{if(E.pg.commonObjs.has(r.fn))fo=E.pg.commonObjs.get(r.fn)}catch(e){}
  const raw=((fo&&fo.name)||'').replace(/^[A-Z]{6}\+/,''),L=raw.toLowerCase(),fam=(r.fam||'').toLowerCase();
  const b=!!(fo&&(fo.bold||fo.black))||/bold|black|heavy|semibold|demi/.test(L),i=!!(fo&&fo.italic)||/italic|oblique/.test(L);
  for(const id in CF){const c=norm(CF[id].label),n=norm(raw);if(c&&n&&(n.includes(c)||c.includes(n)))return{f:'c:'+id,b:0,i:0,name:raw}}
  let f='Helvetica';
  if(/courier|mono|consolas|menlo|typewriter/.test(L)||fam.includes('mono'))f='Courier';
  else if((/times|georgia|garamond|palatino|cambria|minion|serif|baskerville|didot|bookman/.test(L)&&!/sans/.test(L))||(fam.includes('serif')&&!fam.includes('sans')))f='Times';
  return{f,b,i,name:raw};
}
$('#eB').onclick=()=>upd(o=>o.b=o.b?0:1);
$('#eI').onclick=()=>upd(o=>o.i=o.i?0:1);
$('#eDel').onclick=edDel;
$('#ovl').addEventListener('pointerdown',e=>{if(e.target.id==='ovl')selectOv(null)});
$('#eCancel').onclick=()=>{E=null;$('#ed').style.display='none'};
$('#eDone').onclick=()=>{
  const it=E.it,ov=E.ov.filter(o=>o.k!=='text'||o.t.trim()||o.cv);
  push();it.ov=ov;it.thumb=null;E=null;$('#ed').style.display='none';render();
};

/* ---------- Signature pad ---------- */
const sgc=$('#sgc'),sgx=sgc.getContext('2d');
function sgUI(){$('#sgD').classList.toggle('dark',sgMode==='d');$('#sgT').classList.toggle('dark',sgMode==='t');$('#sgn').style.display=sgMode==='t'?'':'none'}
$('#eSig').onclick=()=>{sgx.clearRect(0,0,sgc.width,sgc.height);$('#sgn').value='';sgMode='d';sgUI();$('#sgLast').style.display=lastSig?'':'none';$('#sg').style.display='flex'};
$('#sgD').onclick=()=>{sgMode='d';sgx.clearRect(0,0,sgc.width,sgc.height);sgUI()};
$('#sgT').onclick=()=>{sgMode='t';sgx.clearRect(0,0,sgc.width,sgc.height);sgUI();$('#sgn').focus()};
$('#sgClr').onclick=()=>{sgx.clearRect(0,0,sgc.width,sgc.height);$('#sgn').value=''};
$('#sgn').oninput=()=>{sgx.clearRect(0,0,sgc.width,sgc.height);sgx.font='italic 80px "Segoe Script","Brush Script MT","Snell Roundhand","Apple Chancery",cursive';sgx.fillStyle='#0c0407';sgx.textBaseline='middle';sgx.fillText($('#sgn').value,20,sgc.height/2,sgc.width-40)};
let sgDown=false;
const sgPt=e=>{const r=sgc.getBoundingClientRect();return[(e.clientX-r.left)*sgc.width/r.width,(e.clientY-r.top)*sgc.height/r.height]};
sgc.onpointerdown=e=>{if(sgMode!=='d')return;sgDown=true;sgc.setPointerCapture(e.pointerId);sgx.lineWidth=4;sgx.lineCap=sgx.lineJoin='round';sgx.strokeStyle='#0c0407';sgx.beginPath();const [x,y]=sgPt(e);sgx.moveTo(x,y);sgx.lineTo(x+.1,y);sgx.stroke()};
sgc.onpointermove=e=>{if(sgDown){const [x,y]=sgPt(e);sgx.lineTo(x,y);sgx.stroke()}};
sgc.onpointerup=()=>{sgDown=false};
function cropSig(c){
  const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let a=c.width,b=-1,t=c.height,u=-1;
  for(let y=0;y<c.height;y++)for(let i=0;i<c.width;i++)if(d[(y*c.width+i)*4+3]>10){if(i<a)a=i;if(i>b)b=i;if(y<t)t=y;if(y>u)u=y}
  if(b<0)return null;
  const o=document.createElement('canvas');o.width=b-a+9;o.height=u-t+9;
  o.getContext('2d').drawImage(c,a-4,t-4,o.width,o.height,0,0,o.width,o.height);return o.toDataURL('image/png');
}
$('#sgX').onclick=()=>{$('#sg').style.display='none'};
$('#sgOk').onclick=()=>{const d=cropSig(sgc);if(!d){toast('Draw or type your signature first');return}lastSig=d;$('#sg').style.display='none';placeImg(d,1)};
$('#sgLast').onclick=()=>{$('#sg').style.display='none';placeImg(lastSig,1)};
