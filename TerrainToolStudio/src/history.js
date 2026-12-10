/* --- History: a list of recent actions you can click back (or forward) through --- */
// HIST.name() names the action about to be saved for undo: the button or menu item just clicked, the key just
// pressed, or else the tool in use. HIST.open(anchor, src) shows the list next to a button. src gives
//   past(): names of the undo steps, oldest first;  future(): names of the redo steps, the next one first;
//   back(n): undo n times;  ahead(n): redo n times.
const HIST=(()=>{
  let last={t:0,name:''},toolName=()=>'';
  const clean=t=>String(t||'').replace(/\s+/g,' ').replace(/[▾▸›]/g,'').trim().slice(0,48);
  addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('button,[role=menuitem],.mi,#mapMenu div,#cbMenu div,option,label');
    if(!b)return;const n=clean(b.getAttribute('aria-label')||b.textContent||b.title);if(n)last={t:Date.now(),name:n}},true);
  addEventListener('keydown',e=>{const k=e.key;if(/^(Shift|Control|Alt|Meta)$/.test(k))return;
    const n={Delete:'Delete',Backspace:'Delete',Enter:'Finish'}[k]||(e.ctrlKey||e.metaKey?'Ctrl+'+k.toUpperCase():/^[a-z]$/i.test(k)?'Key '+k.toUpperCase():'');
    if(n&&!/^Ctrl\+[ZY]$/.test(n))last={t:Date.now(),name:n}},true);
  addEventListener('change',e=>{const l=e.target.closest&&e.target.closest('label');if(l){const s=l.querySelector('span');const n=clean(s?s.textContent:l.textContent);if(n)last={t:Date.now(),name:n,slider:e.target.type==='range'}}},true);
  function name(){const t=Date.now();return(t-last.t<1500&&last.name)||clean(toolName())||'Edit'}
  const stamp=()=>{const d=new Date();return d.toTimeString().slice(0,8)};
  // a label kept with each undo step: what was done and when
  const WHAT={cities:'City',buildings:'Building',fields:'Farmland',forests:'Wood',bases:'Base',paths:'Road',rows:'Village part',walls:'Wall'};
  // a slider moved just now: the step is named after the thing being tuned (the city block, the village part...) and the slider
  const sliding=()=>Date.now()-last.t<1500&&!!last.slider;
  function tuned(){try{if(!sel)return'';if(sel.block)return'Block '+sel.block;const w=WHAT[sel.type];return sel.o&&sel.o.site?'Site':w||''}catch(e){return''}}
  const label=()=>{const n=name(),t=sliding()?tuned():'';return{label:t?t+': '+n:n,time:stamp(),slide:sliding()?(t||'?')+'|'+n:''}};
  function open(anchor,src){
    let m=document.getElementById('histMenu');if(m){m.parentNode.removeChild(m);return}
    m=document.createElement('div');m.id='histMenu';
    m.style.cssText='position:fixed;z-index:95;background:#1d242b;border:1px solid #3d4752;border-radius:6px;box-shadow:0 6px 20px #0009;padding:4px;min-width:230px;max-height:60vh;overflow:auto;font:12px system-ui,sans-serif;color:#dde';
    const past=src.past(),future=src.future(),row=(text,sub,fn,cls)=>{const d=document.createElement('div');d.className='hrow '+(cls||'');
      d.style.cssText='display:flex;justify-content:space-between;gap:10px;padding:5px 9px;border-radius:4px;cursor:'+(fn?'pointer':'default')+(cls==='future'?';color:#8a94a0;font-style:italic':cls==='now'?';color:#ffdd55;font-weight:600':'');
      const a=document.createElement('span');a.textContent=text;const b=document.createElement('small');b.textContent=sub||'';b.style.color='#7d8794';d.append(a,b);
      if(fn){d.onmouseenter=()=>d.style.background='#2a6df4';d.onmouseleave=()=>d.style.background='';d.onclick=()=>{close();fn()}}m.append(d)};
    const head=document.createElement('div');head.textContent='History: click a step to go back to just before it';head.style.cssText='padding:4px 9px 6px;color:#9aa4b0;font-size:11px;border-bottom:1px solid #3d4752;margin-bottom:3px';m.append(head);
    if(!past.length&&!future.length)row('Nothing to undo yet','',null);
    past.forEach((p,i)=>row(p.label||'Edit',p.time,()=>src.back(past.length-i)));
    row('▶ Now','',null,'now');
    future.forEach((p,i)=>row(p.label||'Edit',p.time,()=>src.ahead(i+1),'future'));
    document.body.append(m);const r=anchor.getBoundingClientRect();
    m.style.left=Math.max(4,Math.min(r.left,innerWidth-m.offsetWidth-6))+'px';m.style.top=(r.bottom+m.offsetHeight+4>innerHeight?Math.max(4,r.top-m.offsetHeight-4):r.bottom+4)+'px';
    const close=()=>{m.parentNode&&m.parentNode.removeChild(m);removeEventListener('pointerdown',out,true)};
    const out=e=>{if(!m.contains(e.target)&&e.target!==anchor)close()};setTimeout(()=>addEventListener('pointerdown',out,true),0)}
  return{name,label,sliding,open,setTool:f=>toolName=f};
})();
