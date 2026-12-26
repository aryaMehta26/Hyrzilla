import Lenis from 'lenis';import {createWorld,GROUND} from './world.js';
const root=document.documentElement,calm=matchMedia('(prefers-reduced-motion: reduce)').matches,q=(s,r=document)=>[...r.querySelectorAll(s)];
const secs=q('.st'),txs=secs.map(s=>s.querySelector('.tx')),after=document.querySelector('.after3d'),veil=document.querySelector('#veil'),lab=q('.lab'),head=document.querySelector('header');
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),io=t=>t*t*(3-2*t);
// plan totals: one sum drives the slider, the columns and the labels
const P=[[500,14],[1000,12],[1800,10],[3000,10]],rng=document.querySelector('#pay'),out=document.querySelector('#pay-v'),money=n=>'$'+Math.round(n).toLocaleString('en-US');let world,dirty=true;
const sums=()=>{const s=+rng.value,a=P.map(([u,r])=>u+s*r/100),m=Math.min(...a);out.textContent=money(s);lab.forEach((l,i)=>{l.querySelector('b').textContent=money(a[i]);l.classList.toggle('low',a[i]===m)});rng.style.setProperty('--v',(s-15000)/1850+'%');world?.totals(a);dirty=true};
rng.addEventListener('input',sums);sums();
// in-page links
let lenis;const to=(el,now)=>{const y=Math.max(0,el.getBoundingClientRect().top+scrollY-(el.classList.contains('st')?0:68));lenis?lenis.scrollTo(y,{immediate:now,force:true,duration:Math.min(3,1+Math.abs(y-scrollY)/7000)}):scrollTo({top:y,behavior:'instant'})};
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a||e.metaKey||e.ctrlKey)return;const id=a.hash.slice(1),el=id==='top'?secs[0]:document.getElementById(id);if(!el||id==='main')return;e.preventDefault();history.pushState(null,'','#'+id);to(el);if(id!=='top'){el.tabIndex=-1;el.style.outline='none';el.focus({preventScroll:true})}});
addEventListener('popstate',()=>{const el=document.getElementById(location.hash.slice(1));to(el||secs[0],true)});
function fail(){root.classList.add('flat');root.classList.remove('gl')}
document.fonts.load('700 40px Schibsted').then(async()=>{
  const canvas=document.querySelector('#world');
  try{world=createWorld(canvas)}catch(e){return fail()}
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();stop=true;fail()});
  root.classList.add('gl');if(calm)root.classList.add('calm');
  let txH=[],W=0,H=0,box=[],stop=false,u=null,t0=performance.now(),last=t0,slow=0,n=0,press=null,pressing=0,gov=true,was=0,cover=1e9;
  const measure=()=>{box=secs.map(s=>[s.offsetTop,s.offsetHeight]);cover=after.offsetTop};
  const size=()=>{const w=innerWidth,h=innerHeight;if(w===W&&Math.abs(h-H)<130&&matchMedia('(pointer:coarse)').matches){measure();return}W=w;H=h;world.size(w,h,txH=txs.map(t=>t.offsetHeight));veil._g=0;measure();dirty=true};size();addEventListener('resize',size);new ResizeObserver(measure).observe(document.querySelector('main'));
  if(!calm){lenis=new Lenis({lerp:.1});window.lenis=lenis;root.style.scrollBehavior='auto';if(matchMedia('(pointer:fine)').matches)addEventListener('pointermove',e=>{world.mouse.x=e.clientX/W*2-1;world.mouse.y=e.clientY/H*2-1},{passive:true})}
  sums();const prog=Array(8).fill(0);
  const btn=document.querySelector('#press'),say=document.querySelector('#pressed');btn.onclick=()=>{press=calm?1:0;pressing=1;say.textContent='Approved by you. Now it can go out.';dirty=true};
  const state=()=>{const y=scrollY;let e=0;box.forEach(([top,h],i)=>{const hold=Math.max(1,h-H),a=(y-top)/hold;prog[i]=calm?1:clamp(a);if(y>=top)e=i+(i<7?io(clamp((y-top-hold)/H)):0);
      const inn=clamp((y-top+H*.62)/(H*.5)),ou=i<7?1-clamp((y-top-hold)/(H*.42)):1,o=calm?1:Math.min(inn,ou);if(txs[i]._o!==o){txs[i]._o=o;txs[i].style.opacity=o;txs[i].style.visibility=o<.02?'hidden':'visible'}});return calm?Math.round(e):e};
  // compile every material and upload every texture behind the first frame, so nothing stalls mid-scroll
  world.render({u:0,p:prog,intro:0,t:0,dt:1,all:true});
  const h=document.getElementById(location.hash.slice(1));if(h){lenis?.resize();to(h,true)}
  window.world=world;window.stats={};
  const frame=now=>{if(stop)return;requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);const raw=now-last;last=now;lenis?.raf(now);if(document.hidden)return;
    const y=scrollY;if(y>cover-2){head.classList.remove('night');return}const goal=state();if(calm&&!dirty&&goal===u)return;dirty=false;
    u=u===null||calm?goal:u+(goal-u)*(1-Math.exp(-dt*11));if(Math.abs(goal-u)<.0004)u=goal;
    if(pressing){press=Math.min(1,press+dt/1.5);if(press===1&&prog[3]>=.99||Math.abs(u-3)>.6){press=null;pressing=0}}
    const T=(now-t0)/1000,k=clamp((T-.1)/1.5),intro=calm?1:1-Math.pow(1-k,4);
    world.render({u,p:prog,intro,press,t:calm?0:T,dt:calm?1:dt});
    const c=world.S.background,g=`#${c.getHexString()}`,dark=c.r+c.g+c.b<.55||u>5.35&&u<6.3;if(W/H<=1.1){const a=Math.min(6,Math.floor(u)),v=Math.round(txH[a]+(txH[a+1]-txH[a])*(u-a)+70);if(veil._h!==v)veil.style.height=(veil._h=v)+'px'}else if(veil._h){veil._h=0;veil.style.height=''}root.classList.toggle('night',dark);if(veil._g!==g){veil._g=g;veil.style.color=g}
    const on=u>6.72;lab.forEach((l,i)=>{const v=world.tops[i];l.style.opacity=on?1:0;if(on)l.style.transform=`translate(${(v.x*.5+.5)*W}px,${(-v.y*.5+.5)*H}px) translate(-50%,-100%)`});
    // drop resolution if this device cannot hold the frame rate; undo it if that did not help (a battery saver capping at 30 fps)
    if(gov&&T>3&&raw<200){slow+=raw;if(++n===90){const avg=slow/n;if(was&&avg>was*.88){world.ratio(1/.8);gov=false}else if(avg>24&&world.ratio(1)>1){was=avg;world.ratio(.8)}else was=0;slow=n=0}}
    stats={calls:world.R.info.render.calls,tris:world.R.info.render.triangles,u}};
  requestAnimationFrame(frame)});
