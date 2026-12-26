const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
// phone menu
const mb=$('.menu-btn'),nav=$('#nav');
if(mb){const set=o=>{mb.setAttribute('aria-expanded',o);mb.textContent=o?'Close':'Menu';nav.classList.toggle('open',o)};
mb.onclick=()=>set(mb.getAttribute('aria-expanded')!=='true');
nav.addEventListener('click',e=>{if(e.target.closest('a,button'))set(false)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){set(false);mb.focus()}})}
// enquiry form: writes an email in the visitor's own mail app
$$('form[data-mail]').forEach(f=>{
  const out=$('.sent',f);
  const who=()=>f.querySelector('[name=who]:checked')?.value||f.dataset.mail;
  const sync=()=>{const e=who()==='employers';$$('[data-for]',f).forEach(n=>n.textContent=e?n.dataset.emp:n.dataset.cand);const a=$('[data-addr]',f);if(a)a.textContent=who()+'@hyrzilla.com'};
  f.addEventListener('change',sync);sync();f.sync=sync;
  f.addEventListener('input',e=>{const t=e.target;if(t.value.trim()){t.removeAttribute('aria-invalid');const m=$('#'+t.id+'-e');if(m)m.textContent=''}});
  f.addEventListener('submit',e=>{e.preventDefault();let bad;
    $$('[data-need]',f).forEach(i=>{const ok=i.value.trim();const m=$('#'+i.id+'-e');i.toggleAttribute('aria-invalid',!ok);if(!ok)i.setAttribute('aria-invalid','true');if(m)m.textContent=ok?'':i.dataset.need;if(!ok&&!bad)bad=i});
    if(bad)return bad.focus();
    const v=n=>f.elements[n].value.trim();
    const body=`Name: ${v('name')}\nRole: ${v('role')}\n\n${v('note')}`;
    out.textContent=`Your email app should open with a message to ${who()}@hyrzilla.com. If it doesn't, write to that address directly.`;
    location.href=`mailto:${who()}@hyrzilla.com?subject=${encodeURIComponent((who()==='employers'?'Hiring: ':'Target role: ')+v('role'))}&body=${encodeURIComponent(body)}`;
  });
});
$$('[data-who]').forEach(a=>a.addEventListener('click',()=>{const f=$('form[data-mail]'),r=f&&f.querySelector(`[name=who][value=${a.dataset.who}]`);if(r){r.checked=true;f.sync()}}));
const usd=n=>'$'+Math.round(n).toLocaleString('en-US');
