/* Page tools (trim, resize, watermark, numbers, flatten) and every download / export flow */
const radio=(n,v,t,c)=>`<label class="c"><input type="radio" name="${n}" value="${v}" ${c?'checked':''}> ${t}</label>`;
const chk=(id,t,c)=>`<label class="c"><input type="checkbox" id="${id}" ${c?'checked':''}> ${t}</label>`;
const num=(id,t,v)=>`<label>${t}<input id="${id}" type="number" value="${v}"></label>`;
const SZ={A3:[841.89,1190.55],A4:[595.28,841.89],A5:[419.53,595.28],Letter:[612,792],Legal:[612,1008]};

/* Options dialog. If pages are selected, offers to apply only to them. */
function tool(title,html,onApply,okText,scoped=true){
  const sel=items.map((x,i)=>x.sel?i:-1).filter(i=>i>=0);
  const scope=scoped&&sel.length?chk('scope','Only the '+sel.length+' selected page'+(sel.length>1?'s':''),1):'';
  dialog({title,body:scope+html,ok:okText||'Apply'}).then(async r=>{
    if(r.a!=='ok')return;
    const idx=scope&&r.q('#scope').checked?sel:items.map((_,i)=>i);
    await work(()=>onApply(r.q,idx));
  });
}
/* Run a change on the whole document, then reload the result as the new workspace (undoable) */
async function runTool(fn,idx){
  const doc=await PDFDocument.load(await build(items)),name=baseName(),cuts=items.map(i=>i.cut);
  const out=(await fn(doc,idx))||doc,bytes=await out.save();
  push();sources=[];items=[];insertAt=null;render();
  quiet=true;try{await addFiles([new File([bytes],name+'.pdf',{type:'application/pdf'})])}finally{quiet=false}
  if(items.length===cuts.length){items.forEach((it,k)=>it.cut=cuts[k]);render()}
  toast('Done. Press Ctrl+Z to undo.');
}

const TOOLS={
  edit:()=>{
    const sel=items.map((x,i)=>x.sel?i:-1).filter(i=>i>=0);
    if(sel.length>1){toast('Select just one page to edit, or clear the selection.');return}
    openEditor(sel.length?sel[0]:currentPage());
  },
  trim:()=>tool('Trim margins',
    radio('m','auto','Auto: remove empty white space',1)+num('mp','Keep this margin (mm)',3)+
    radio('m','man','Manual: cut fixed amounts (mm)')+`<div class="g2">${num('mt','Top',10)}${num('mr','Right',10)}${num('mb','Bottom',10)}${num('ml','Left',10)}</div>`,
    (q,idx)=>runTool(async doc=>{
      const pages=doc.getPages(),box=(pg,x,y,w,h)=>{pg.setCropBox(x,y,w,h);pg.setMediaBox(x,y,w,h)};
      if(q('input[name=m]:checked').value==='auto'){
        const pdf=await pdfjsLib.getDocument({data:await doc.save()}).promise,P=(+q('#mp').value||0)*MM;
        for(const i of idx){
          const pg=await pdf.getPage(i+1),vp=pg.getViewport({scale:1,rotation:0}),c=document.createElement('canvas');
          c.width=Math.ceil(vp.width);c.height=Math.ceil(vp.height);
          const cx=c.getContext('2d',{willReadFrequently:true});cx.fillStyle='#fff';cx.fillRect(0,0,c.width,c.height);
          await pg.render({canvasContext:cx,viewport:vp}).promise;
          const d=cx.getImageData(0,0,c.width,c.height).data;let x0=c.width,x1=-1,y0=c.height,y1=-1;
          for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const o=(y*c.width+x)*4;if(d[o]<245||d[o+1]<245||d[o+2]<245){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}
          if(x1<0)continue;
          const l=Math.max(0,x0-P),r=Math.min(c.width,x1+1+P),t=Math.max(0,y0-P),b=Math.min(c.height,y1+1+P),cb=pages[i].getCropBox();
          box(pages[i],cb.x+l,cb.y+(vp.height-b),r-l,b-t);
        }
      }else{
        const [T,R,B,L]=['mt','mr','mb','ml'].map(k=>(+q('#'+k).value||0)*MM);
        for(const i of idx){
          const pg=pages[i],cb=pg.getCropBox(),a=((pg.getRotation().angle%360)+360)%360;
          const [uT,uR,uB,uL]={0:[T,R,B,L],90:[R,B,L,T],180:[B,L,T,R],270:[L,T,R,B]}[a];
          box(pg,cb.x+uL,cb.y+uB,Math.max(10,cb.width-uL-uR),Math.max(10,cb.height-uT-uB));
        }
      }
    },idx)),

  size:()=>tool('Page size',
    `<label>Size<select id="ps">${Object.keys(SZ).map(k=>`<option>${k}</option>`).join('')}</select></label>
     <label>Orientation<select id="po"><option value="keep">Keep each page as it is</option><option value="p">Portrait</option><option value="l">Landscape</option></select></label>
     <p class="hint">Pages are scaled to fit and centered.</p>`,
    (q,idx)=>runTool(async doc=>{
      const [W0,H0]=SZ[q('#ps').value],o=q('#po').value,out=await PDFDocument.create(),pages=doc.getPages(),only=new Set(idx);
      for(let i=0;i<pages.length;i++){
        const pg=pages[i],a=((pg.getRotation().angle%360)+360)%360,cb=pg.getCropBox();
        const e=await out.embedPage(pg,{left:cb.x,bottom:cb.y,right:cb.x+cb.width,top:cb.y+cb.height});
        const dw=a%180?e.height:e.width,dh=a%180?e.width:e.height;
        let W=dw,H=dh,s=1;
        if(only.has(i)){[W,H]=[W0,H0];if(o==='keep'?dw>dh:o==='l')[W,H]=[H,W];s=Math.min(W/dw,H/dh)}
        const ox=(W-dw*s)/2,oy=(H-dh*s)/2,[x,y]={0:[ox,oy],90:[ox,oy+e.width*s],180:[ox+e.width*s,oy+e.height*s],270:[ox+e.height*s,oy]}[a];
        out.addPage([W,H]).drawPage(e,{x,y,xScale:s,yScale:s,rotate:degrees(-a)});
      }
      return out;
    },idx)),

  wm:()=>tool('Watermark',
    radio('w','txt','Text',1)+radio('w','img','Image')+`<label>Text<input id="wt" value="CONFIDENTIAL"></label>
     <div class="g2">${num('ws','Size',60)}${num('wo','Opacity %',25)}${num('wa','Angle °',45)}<label>Color<input id="wc" type="color" value="#888888"></label></div>
     <label>Image file (for image mode)<input id="wi" type="file" accept="image/png,image/jpeg"></label>`,
    (q,idx)=>runTool(async doc=>{
      const isImg=q('input[name=w]:checked').value==='img',op=q('#wo').value/100,ang=+q('#wa').value,rad=ang*Math.PI/180,C=Math.cos(rad),S=Math.sin(rad);
      let font,img;
      if(isImg){const f=q('#wi').files[0];if(!f)throw new Error('Choose an image file first');const b=new Uint8Array(await f.arrayBuffer());img=f.type==='image/png'?await doc.embedPng(b):await doc.embedJpg(b)}
      else font=await doc.embedFont(SF.HelveticaBold);
      const pages=doc.getPages();
      for(const i of idx){
        const p=pages[i],M=mapper(p),cx=M.dw/2,cy=M.dh/2;
        if(img){const k=Math.min(M.dw*.6/img.width,M.dh*.6/img.height),iw=img.width*k,ih=img.height*k,[u,v]=M.pt(cx-iw/2*C+ih/2*S,cy-iw/2*S-ih/2*C);
          p.drawImage(img,{x:u,y:v,width:iw,height:ih,rotate:M.rot(ang),opacity:op})}
        else{const sz=+q('#ws').value,t=safeText(font,q('#wt').value),tw=font.widthOfTextAtSize(t,sz),[u,v]=M.pt(cx-tw/2*C+sz*.35*S,cy-tw/2*S-sz*.35*C);
          p.drawText(t,{x:u,y:v,size:sz,font,color:rgbOf(q('#wc').value),opacity:op,rotate:M.rot(ang)})}
      }
    },idx)),

  num:()=>tool('Page numbers',
    `<label>Position<select id="pp"><option value="bc">Bottom center</option><option value="br">Bottom right</option><option value="bl">Bottom left</option><option value="tc">Top center</option><option value="tr">Top right</option><option value="tl">Top left</option></select></label>
     <label>Format<select id="pf"><option value="n">1</option><option value="pn">Page 1</option><option value="np">1 / 10</option><option value="pnn">Page 1 of 10</option></select></label>
     <div class="g2">${num('p0','Start at',1)}${num('pz','Size',11)}${num('pm','Margin (mm)',10)}</div>`,
    (q,idx)=>runTool(async doc=>{
      const font=await doc.embedFont(SF.Helvetica),pos=q('#pp').value,f=q('#pf').value,s0=+q('#p0').value||1,sz=+q('#pz').value||11,m=(+q('#pm').value||10)*MM,pages=doc.getPages(),tot=s0+pages.length-1;
      for(const i of idx){
        const p=pages[i],M=mapper(p),n=s0+i,t={n:''+n,pn:'Page '+n,np:n+' / '+tot,pnn:'Page '+n+' of '+tot}[f],tw=font.widthOfTextAtSize(t,sz);
        const x=pos[1]==='l'?m:pos[1]==='r'?M.dw-m-tw:(M.dw-tw)/2,y=pos[0]==='b'?m:M.dh-m-sz,[u,v]=M.pt(x,y);
        p.drawText(t,{x:u,y:v,size:sz,font,color:PDFLib.rgb(.1,.1,.1),rotate:M.rot(0)});
      }
    },idx)),

  flat:()=>tool('Flatten',
    radio('fl','form','Make fillable forms read-only (text stays sharp)',1)+radio('fl','img','Turn every page into an image (like print & scan; also removes hidden or covered text)'),
    (q)=>q('input[name=fl]:checked').value==='form'?runTool(async doc=>{doc.getForm().flatten()}):runTool(async doc=>{
      const pdf=await pdfjsLib.getDocument({data:await doc.save()}).promise,out=await PDFDocument.create();
      for(let i=1;i<=pdf.numPages;i++){
        const pg=await pdf.getPage(i),v=pg.getViewport({scale:2}),c=document.createElement('canvas');c.width=v.width;c.height=v.height;
        const cx=c.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,c.width,c.height);
        await pg.render({canvasContext:cx,viewport:v}).promise;
        const jpg=await out.embedJpg(d2b(c.toDataURL('image/jpeg',.9)));
        out.addPage([v.width/2,v.height/2]).drawImage(jpg,{x:0,y:0,width:v.width/2,height:v.height/2});
      }
      return out;
    }),'Apply',false)
};

/* ---------- Downloads ---------- */
async function dlAll(){
  const r=await askNames('Save PDF',[{label:'File name',name:baseName()}]);if(!r)return;
  await work(async()=>save(r.names[0]+'.pdf',await build(items)));
}
async function dlSel(){
  const list=items.filter(i=>i.sel);if(!list.length)return;
  const r=await askNames('Save selected pages',[{label:'File name',name:baseName()+'-selected'}]);if(!r)return;
  await work(async()=>save(r.names[0]+'.pdf',await build(list)));
}
async function splitFlow(gs,every){
  if(gs.length<2)return;
  const b=baseName(),pad=String(gs.length).length;let pos=0;
  const defs=every?[]:gs.map((g,k)=>{const a=pos+1,c=pos+g.length;pos=c;return{label:'Part '+(k+1)+' · pages '+a+'–'+c,name:b+'_part'+(k+1)}});
  const r=await askNames(every?'Split into '+gs.length+' single pages':'Split into '+gs.length+' files',defs,{zip:b+'_split',sep:!every&&gs.length<=12});
  if(!r)return;
  const names=every?gs.map((g,k)=>b+'_page'+String(k+1).padStart(pad,'0')):uniq(r.names);
  await work(async()=>{
    if(r.mode==='zip'){
      const z=new JSZip();for(let k=0;k<gs.length;k++)z.file(names[k]+'.pdf',await build(gs[k]));
      save(r.zip+'.zip',await z.generateAsync({type:'blob'}));
    }else for(let k=0;k<gs.length;k++){save(names[k]+'.pdf',await build(gs[k]));await new Promise(x=>setTimeout(x,500))}
  });
}
async function protectFlow(){
  const r=await dialog({title:'Download with password',ok:'Protect & download',body:
    `<label>File name<span class="inp"><input id="pn" value="${esc(baseName()+'-protected')}"><em>.pdf</em></span></label>
     <label>Password to open<input id="pu" type="password" autocomplete="new-password" placeholder="Leave empty to skip"></label>
     <label>Owner password (to change permissions)<input id="po" type="password" autocomplete="new-password" placeholder="Optional"></label>
     <p class="hint">Allow people to:</p><div class="rw">${chk('a1','Print',1)}${chk('a2','Copy',1)}${chk('a3','Edit pages')}${chk('a4','Comment / fill forms')}</div>`});
  if(r.a!=='ok')return;
  const q=r.q,u=q('#pu').value,o=q('#po').value;
  if(!u&&!o){toast('Enter at least one password.');return}
  await work(async()=>{
    const doc=await PDFDocument.load(await build(items));
    doc.encrypt({userPassword:u,ownerPassword:o||u+'-owner',permissions:{printing:q('#a1').checked?'highResolution':false,copying:q('#a2').checked,modifying:q('#a3').checked,annotating:q('#a4').checked,fillingForms:q('#a4').checked,contentAccessibility:true,documentAssembly:q('#a3').checked}});
    save((clean(q('#pn').value)||'protected')+'.pdf',await doc.save());
  });
}
