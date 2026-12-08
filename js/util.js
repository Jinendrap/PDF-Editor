/* Shared helpers */
const {PDFDocument,degrees}=PDFLib;
const SF=PDFLib.StandardFonts,MM=72/25.4;
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const clean=s=>s.replace(/\.(pdf|zip)$/i,'').replace(/[\\/:*?"<>|]+/g,'').trim();
const uniq=a=>{const n={};return a.map(x=>{n[x]=(n[x]||0)+1;return n[x]>1?x+'-'+n[x]:x})};
const rgbOf=x=>{const n=parseInt(x.slice(1),16);return PDFLib.rgb((n>>16)/255,((n>>8)&255)/255,(n&255)/255)};
const d2b=d=>Uint8Array.from(atob(d.split(',')[1]),c=>c.charCodeAt(0));
let toastTimer;
function toast(m){const t=$('#toast');t.textContent=m;t.style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.style.display='none',4500)}
function save(filename,data){
  const blob=data instanceof Blob?data:new Blob([data],{type:'application/pdf'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),20000);toast('Saved '+filename);
}
async function work(fn){try{toast('Working…');await fn()}catch(e){toast('Something went wrong: '+(e.message||e))}}
