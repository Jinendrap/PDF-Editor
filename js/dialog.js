/* One reusable dialog for everything: names, passwords, tool options */
function dialog(o){
  return new Promise(res=>{
    const d=$('#dlg'),b=d.querySelector('.box');
    b.innerHTML=`<h3>${esc(o.title)}</h3><div class="db">${o.body||''}</div><div class="dbtn"><button class="pill" data-r="cancel">Cancel</button><span class="sp"></span>${(o.extra||[]).map(x=>`<button class="pill" data-r="${x[0]}">${x[1]}</button>`).join('')}<button class="pill dark" data-r="ok">${o.ok||'OK'}</button></div>`;
    const q=s=>b.querySelector(s);
    const fin=a=>{d.style.display='none';d.onkeydown=d.onclick=b.onclick=null;res({a,q})};
    b.onclick=e=>{const r=e.target.closest('[data-r]');if(r)fin(r.dataset.r)};
    d.onclick=e=>{if(e.target===d)fin('cancel')};
    d.onkeydown=e=>{if(e.key==='Escape')fin('cancel');else if(e.key==='Enter'&&!/SELECT|TEXTAREA|BUTTON/.test(e.target.tagName)){e.preventDefault();fin('ok')}};
    d.style.display='flex';
    const f=q('input:not([type=radio]):not([type=checkbox]):not([type=file]):not([type=color])');if(f){f.focus();f.select&&f.select()}
  });
}
async function askText(title,label,def='',type='text'){
  const r=await dialog({title,body:`<label>${esc(label)}<input id="at" type="${type}" value="${esc(def)}"></label>`});
  return r.a==='ok'?r.q('#at').value:null;
}
async function askPassword(name,wrong){
  const r=await dialog({title:'Password required',ok:'Open',body:`<p class="hint" style="font-size:14px">“${esc(name)}” is protected.${wrong?' <b>That password was incorrect.</b>':''}</p><label>Password<input id="at" type="password" autocomplete="off"></label>`});
  return r.a==='ok'?r.q('#at').value:null;
}
/* File-name dialog. opt.zip = default ZIP name (adds ZIP option); opt.sep = also offer separate files */
async function askNames(title,defs,opt={}){
  const body=defs.map(d=>`<label>${esc(d.label)}<span class="inp"><input data-n value="${esc(d.name)}"><em>.pdf</em></span></label>`).join('')+
    (opt.zip?`<label>ZIP file name<span class="inp"><input id="zn" value="${esc(opt.zip)}"><em>.zip</em></span></label>`:'');
  const r=await dialog({title,body,ok:opt.zip?'Download ZIP':'Download',extra:opt.zip&&opt.sep?[['sep','Separate files']]:[]});
  if(r.a==='cancel')return null;
  return{names:[...document.querySelectorAll('#dlg [data-n]')].map((x,i)=>clean(x.value)||defs[i].name),mode:r.a==='sep'?'sep':'zip',zip:opt.zip?(clean($('#dlg #zn').value)||opt.zip):null};
}
