/* Text / image / link overlays: drawing into exported PDFs and onto thumbnails */
let oid=0;const imgCache={};
const FM={Helvetica:'Helvetica, Arial, sans-serif',Times:'"Times New Roman", Times, serif',Courier:'"Courier New", Courier, monospace'};
const CF={};let cfn=0;
const famOf=f=>f.startsWith('c:')?'"cf'+f.slice(2)+'", sans-serif':FM[f];
const fontName=(f,b,i)=>f==='Times'?'TimesRoman'+(b&&i?'BoldItalic':b?'Bold':i?'Italic':''):f+(b&&i?'BoldOblique':b?'Bold':i?'Oblique':'');
const loadImg=d=>imgCache[d]||(imgCache[d]=new Promise(r=>{const im=new Image();im.onload=()=>r(im);im.src=d}));
const safeText=(font,s)=>[...s].map(ch=>{try{font.encodeText(ch);return ch}catch(e){return '?'}}).join('');

function rotCanvas(c0,r){
  if(!r)return c0;const c=document.createElement('canvas'),sw=r%180;
  c.width=sw?c0.height:c0.width;c.height=sw?c0.width:c0.height;
  const x=c.getContext('2d');x.translate(c.width/2,c.height/2);x.rotate(r*Math.PI/180);x.drawImage(c0,-c0.width/2,-c0.height/2);return c;
}
/* Maps "as displayed" coordinates (origin bottom-left, any page rotation) to PDF user space */
function mapper(pg){
  const a=((pg.getRotation().angle%360)+360)%360,{x:x0,y:y0,width:cw,height:ch}=pg.getCropBox();
  return{a,dw:a%180?ch:cw,dh:a%180?cw:ch,
    pt:(dx,dy)=>{let u=dx,v=dy;if(a===90){u=cw-dy;v=dx}else if(a===180){u=cw-dx;v=ch-dy}else if(a===270){u=dy;v=ch-dx}return[x0+u,y0+v]},
    rot:th=>degrees(th+a)};
}
async function paintOv(cx,ov,s){
  for(const o of ov){
    if(o.k==='text'){
      if(o.cv){cx.fillStyle=o.cv[4];cx.fillRect(o.cv[0]*s,o.cv[1]*s,o.cv[2]*s,o.cv[3]*s)}
      cx.fillStyle=o.c;cx.font=(o.i?'italic ':'')+(o.b?'bold ':'')+o.sz*s+'px '+famOf(o.f);cx.textBaseline='alphabetic';
      o.t.split('\n').forEach((ln,k)=>cx.fillText(ln,o.x*s,(o.y+.94*o.sz+k*1.2*o.sz)*s));
    }else if(o.k==='img')cx.drawImage(await loadImg(o.d),o.x*s,o.y*s,o.w*s,o.h*s);
    else{cx.fillStyle='rgba(45,131,167,.2)';cx.fillRect(o.x*s,o.y*s,o.w*s,o.h*s)}
  }
}
async function drawOv(doc,pg,ov){
  const M=mapper(pg);doc._fc=doc._fc||{};doc._ic=doc._ic||{};
  for(const o of ov){
    if(o.k==='text'){
      if(o.cv){const [x,y,w,h,c]=o.cv,[u,v]=M.pt(x,M.dh-y-h);pg.drawRectangle({x:u,y:v,width:w,height:h,color:rgbOf(c),rotate:M.rot(0)})}
      if(!o.t)continue;
      const cu=o.f.startsWith('c:'),fn=cu?o.f:fontName(o.f,o.b,o.i);
      if(cu&&!doc._fk){doc.registerFontkit(fontkit);doc._fk=1}
      const font=doc._fc[fn]||(doc._fc[fn]=cu?await doc.embedFont(CF[o.f.slice(2)].bytes,{subset:false}):await doc.embedFont(SF[fn]));
      o.t.split('\n').forEach((ln,k)=>{
        const s=safeText(font,ln);if(!s)return;
        const [u,v]=M.pt(o.x,M.dh-o.y-.94*o.sz-k*1.2*o.sz);
        pg.drawText(s,{x:u,y:v,size:o.sz,font,color:rgbOf(o.c),rotate:M.rot(0)});
      });
    }else if(o.k==='img'){
      const im=doc._ic[o.d]||(doc._ic[o.d]=o.d.startsWith('data:image/png')?await doc.embedPng(d2b(o.d)):await doc.embedJpg(d2b(o.d)));
      const [u,v]=M.pt(o.x,M.dh-o.y-o.h);pg.drawImage(im,{x:u,y:v,width:o.w,height:o.h,rotate:M.rot(0)});
    }else{
      const p1=M.pt(o.x,M.dh-o.y-o.h),p2=M.pt(o.x+o.w,M.dh-o.y),ctx=doc.context;
      const an=ctx.obj({Type:'Annot',Subtype:'Link',Rect:[Math.min(p1[0],p2[0]),Math.min(p1[1],p2[1]),Math.max(p1[0],p2[0]),Math.max(p1[1],p2[1])],Border:[0,0,0],A:{Type:'Action',S:'URI',URI:PDFLib.PDFString.of(o.u)}});
      pg.node.addAnnot(ctx.register(an));
    }
  }
}
