/* Opening PDFs, lazy page previews, and building the output PDF */
pdfjsLib.GlobalWorkerOptions.workerSrc='vendor/pdf.worker.min.js';

async function addFiles(files){
  const list=[...files].filter(f=>/\.pdf$/i.test(f.name)||f.type==='application/pdf');
  if(!list.length){toast('Please choose PDF files.');return}
  for(const f of list){
    try{await addOne(f)}
    catch(e){if(e.message!=='cancelled')toast('Could not open “'+f.name+'”: '+(e.message||'the file may be damaged'))}
  }
  insertAt=null;
}
async function addOne(f){
  const bytes=new Uint8Array(await f.arrayBuffer());let doc,pw;
  for(;;){
    try{doc=await pdfjsLib.getDocument({data:bytes.slice(),password:pw}).promise;break}
    catch(e){
      if(e&&e.name==='PasswordException'){pw=await askPassword(f.name,e.code===2);if(pw===null)throw new Error('cancelled')}
      else throw e;
    }
  }
  const lib=await PDFDocument.load(bytes,{password:pw||''});
  const fresh=[];
  for(let p=0;p<doc.numPages;p++){const vp=(await doc.getPage(p+1)).getViewport({scale:1});fresh.push({id:++nid,si:-1,p,rot:0,sel:false,cut:false,thumb:null,ov:null,w:vp.width,h:vp.height})}
  if(!quiet)push();
  const si=sources.push({name:f.name,bytes,doc,lib})-1;
  fresh.forEach(x=>x.si=si);
  if(insertAt==null)items.push(...fresh);else{items.splice(insertAt,0,...fresh);insertAt+=fresh.length}
  render();
}

/* Previews render one at a time, only when near the screen */
const tq=[];let tbusy=false;
function queueThumb(it){if(it.thumb||it._q)return;it._q=1;tq.push(it);pump()}
async function pump(){
  if(tbusy)return;tbusy=true;
  while(tq.length){const it=tq.shift();it._q=0;try{await thumb(it)}catch(e){}}
  tbusy=false;
}
async function thumb(it){
  const page=await sources[it.si].doc.getPage(it.p+1);
  const w=page.getViewport({scale:1}).width,sc=Math.min(900/w,2.2),vp=page.getViewport({scale:sc});
  const c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;
  const cx=c.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,c.width,c.height);
  await page.render({canvasContext:cx,viewport:vp}).promise;
  if(it.ov&&it.ov.length)await paintOv(cx,it.ov,sc);
  const blob=await new Promise(r=>rotCanvas(c,it.rot).toBlob(r,'image/jpeg',.85));
  it.thumb=URL.createObjectURL(blob);
  const cur=items.find(x=>x.id===it.id);if(cur)cur.thumb=it.thumb;
  const im=document.querySelector('.pg[data-id="'+it.id+'"] .im');
  if(im){im.classList.add('ok');im.innerHTML='<img alt="" src="'+it.thumb+'">'}
}

/* Combine the workspace pages (with rotations and edits) into one PDF */
async function build(list){
  const out=await PDFDocument.create();
  for(const it of list){
    const s=sources[it.si];
    const [pg]=await out.copyPages(s.lib,[it.p]);
    out.addPage(pg);
    if(it.ov&&it.ov.length)await drawOv(out,pg,it.ov);
    if(it.rot)pg.setRotation(degrees((pg.getRotation().angle+it.rot)%360));
  }
  return out.save();
}
