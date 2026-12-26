// One persistent 3D place. Scroll gives u (which station the camera is at) and p (how far that station's action has run).
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),{lerp,clamp,smoothstep}=THREE.MathUtils,seg=(p,a,b)=>smoothstep(p,a,b);
export const INK='#152737',TEAL='#2fae90',DEEP='#0f6b58',LILAC='#a78cda',PEACH='#f0b88e',PAPER='#fbfaf6';
// ground colour of each station; the page text colour follows it
export const GROUND=['#c9e8de','#dfe6ea','#f4d5bc','#0f6b58','#152737','#cfc2ec','#152737','#f2f5f3'].map(c=>new THREE.Color(c));
const Z=[8,0,-38,-52,-64,-84,-98,-130]; // where each station stands
const MID=new THREE.Color('#f7f1e8');
const KEYS=[ // u, camera direction from, look-at, side shift (0 = centred), [w,h] of the subject to fit beside or above the text
 [0,[3.4,3.4,20.5],[0,2.75,8],1,[7,7.2]],[.5,[5.4,3.2,4.5],[1.5,2.8,-13],.6],
 [1,[1,3.5,-6],[2.1,3.2,-22],1,[8.6,7]],[1.5,[0,9.8,-21],[0,1.4,-36],.5],
 [2,[.7,6.3,-32.6],[.9,1.05,-38],1,[5.9,4.7]],[2.5,[4,4.8,-38],[9,1.6,-50],.6],
 [3,[6.8,4.6,-44.6],[10,2.2,-52],1,[6.5,5.9]],[3.5,[5.6,4,-50.5],[3,1.4,-62],.6],
 [4,[3,3.4,-55],[0,2.45,-64],1,[7,6]],[4.5,[-3.4,4.2,-63],[-8,2.2,-80],.6],
 [5,[-7.6,3.1,-74.4],[-10,2.35,-84],1,[8,5.6]],[5.5,[-4.6,3.6,-81],[-1.5,2.4,-96],.5],
 [6,[0,2.8,-86.6],[0,2.55,-98],1,[4.6,6.3]],[6.5,[0,2.5,-96.6],[0,2.5,-108],0],
 [7,[0,4.6,-118],[0,2.1,-130],1,[8.8,5.6]]];
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
const tex=c=>{const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
const F=(x,s,w=500)=>x.font=`${w} ${s}px Schibsted, Arial, sans-serif`;
const wrap=(x,s,l,t,w,lh)=>{let line='';for(const k of s.split(' ')){if(x.measureText(line+k).width>w&&line){x.fillText(line,l,t);t+=lh;line=''}line+=k+' '}x.fillText(line,l,t);return t+lh};

export function createWorld(canvas){
  const phone=matchMedia('(pointer:coarse)').matches;
  const R=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  R.toneMapping=THREE.NeutralToneMapping;R.toneMappingExposure=1.02;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
  const S=new THREE.Scene(),bg=new THREE.Color();S.background=bg;S.fog=new THREE.Fog(bg,15,40);
  const pm=new THREE.PMREMGenerator(R);S.environment=pm.fromScene(new RoomEnvironment(),.04).texture;S.environmentIntensity=.62;pm.dispose();
  const cam=new THREE.PerspectiveCamera(34,1,.1,90);
  const sun=new THREE.DirectionalLight('#fff4e6',2.5);sun.castShadow=true;sun.shadow.mapSize.set(phone?1024:2048,phone?1024:2048);
  Object.assign(sun.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:1,far:50});sun.shadow.normalBias=.035;sun.shadow.radius=5;S.add(sun,sun.target);
  const mats={};const M=(color,o={})=>mats[color+JSON.stringify(o)]??=new THREE.MeshPhysicalMaterial({color,roughness:.58,...o});
  const gloss={roughness:.32,clearcoat:.6,clearcoatRoughness:.25};
  const mesh=(g,m,x=0,y=0,z=0,par=S)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;par.add(o);return o};
  const box=(w,h,d,m,x,y,z,par,r=.06)=>mesh(new RoundedBoxGeometry(w,h,d,4,Math.min(r,w/2.01,h/2.01,d/2.01)),m,x,y,z,par);
  const cyl=(a,b,h,m,x,y,z,par,n=48)=>mesh(new THREE.CylinderGeometry(a,b,h,n),m,x,y,z,par);
  const st=[...Array(8)].map(()=>{const g=new THREE.Group();S.add(g);return g});
  const face=(w,h,t,x,y,z,par)=>{const o=mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:t,roughness:.85}),x,y,z,par);o.castShadow=false;return o};
  // endless floor that only shows shadows, and the white path that joins every station
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(260,260),new THREE.ShadowMaterial({opacity:.2,color:'#0b1a26'}));floor.rotation.x=-Math.PI/2;floor.position.z=-60;floor.receiveShadow=true;S.add(floor);
  {const c=new THREE.CatmullRomCurve3([[0,0,30],[0,0,11],[3,0,.2],[3.6,0,-14],[4.4,0,-26],[-.4,0,-35],[4,0,-46],[10,0,-54],[5,0,-60],[-4,0,-67],[-9.6,0,-85],[-3,0,-91],[0,0,-97],[0,0,-108],[0,0,-142]].map(a=>V(...a))),n=420,pos=[],ix=[],w=.62;
   for(let i=0;i<=n;i++){const q=c.getPointAt(i/n),t=c.getTangentAt(i/n);pos.push(q.x-t.z*w,.014,q.z+t.x*w,q.x+t.z*w,.014,q.z-t.x*w);if(i<n){const k=i*2;ix.push(k,k+1,k+2,k+1,k+3,k+2)}}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();const o=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.9,side:2}));o.receiveShadow=true;S.add(o)}

  st[0].position.z=Z[0];
  // 0. the HyrZilla mark, built as three interlocking solids
  const mark=new THREE.Group();mark.position.y=.55;st[0].add(mark);const bits=[];
  {const K=4.7/48,P=a=>new THREE.Shape(a.map(([x,y])=>new THREE.Vector2((x-32)*K,(56-y)*K)));
   for(const [pts,c,z] of [[[[8,8],[22,8],[22,30],[44,8],[56,8],[30,35],[22,43],[22,56],[8,56]],TEAL,-.62],[[[56,56],[42,56],[42,34],[20,56],[8,56],[34,29],[42,21],[42,8],[56,8]],LILAC,.1],[[[22,30],[34,18],[42,26],[30,38]],PEACH,.8]]){
    const o=mesh(new THREE.ExtrudeGeometry(P(pts),{depth:.62,bevelThickness:.05,bevelSize:.05,bevelSegments:4}),M(c,gloss),0,0,z,mark);o.userData.z=z;bits.push(o)}
   cyl(3.5,3.6,.28,M(INK,gloss),0,.14,.2,st[0],96);cyl(3,3,.2,M(PAPER),0,.38,.2,st[0],96);
   for(let i=0;i<5;i++)box(1.3,.62*(i+1),3.2,M(PAPER),7.6+i*1.3,.31*(i+1),-7,st[0]);
   mesh(new THREE.SphereGeometry(.85,48,32),M(PEACH,gloss),12.8,3.95,-7,st[0]);
   const arch=(x,z,r,c)=>{const s=new THREE.Shape();s.moveTo(-r,0);s.lineTo(-r,r*1.5);s.absarc(0,r*1.5,r,Math.PI,0,true);s.lineTo(r,0);const q=r*.62;s.lineTo(q,0);s.lineTo(q,r*1.5);s.absarc(0,r*1.5,q,0,Math.PI);s.lineTo(-q,0);return mesh(new THREE.ExtrudeGeometry(s,{depth:1.1,bevelThickness:.05,bevelSize:.05,curveSegments:36}),M(c),x,0,z,st[0])};
   arch(3,-7.8,3,PAPER).rotation.y=.565}

  // 1. the wall of postings: those outside the brief fall back, the five that fit step forward
  const JOBS=[['Operations Manager','Regional hospital group','$98,000'],['Night Dispatcher','Freight carrier','$52,000'],['Sales Associate','Furniture retailer','Commission'],['Plant Director','Chemicals maker','$160,000'],['Office Assistant','Property agency','$41,000'],['Field Engineer','Telecoms contractor','75% travel']];
  const WM=[],D=new THREE.Object3D();
  {const spots=[];for(let r=0;r<5;r++)for(let c=0;c<15;c++)if(c>4)spots.push([c,r]);const good=new Set(['5,2','7,3','9,1','11,3','12,1']);const by=JOBS.map(()=>[]);let k=0;
   for(const s of spots)by[good.has(s+'')?0:1+(k++*7+s[1]*3)%5].push(s);
   const g=new RoundedBoxGeometry(1.42,1.18,.12,3,.05);
   JOBS.forEach((j,i)=>{const [c,x]=cv(512,426);x.fillStyle=i?'#fff':'#eafaf4';x.fillRect(0,0,512,426);x.fillStyle=INK;F(x,50,700);wrap(x,j[0],38,84,430,54);x.fillStyle='#51606b';F(x,31);x.fillText(j[1],38,252);x.fillStyle=i?'#8b4a3a':DEEP;F(x,42,700);x.fillText(j[2],38,368);
    const m=new THREE.InstancedMesh(g,[0,0,0,0,1,0].map(f=>f?new THREE.MeshStandardMaterial({map:tex(c),roughness:.8}):M(i?'#c3ced4':TEAL,i?{}:gloss)),by[i].length);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;st[1].add(m);WM.push([m,by[i]])})}
  const wall=p=>WM.forEach(([m,a],i)=>{a.forEach(([c,r],n)=>{let an=(c-7)*.108,rad=14.2;const h=((c*37+r*91)%17)/17;let y=.75+r*1.33,z=0,rx=0,sc=1;
     if(i){const q=seg(p,.12+h*.42,.34+h*.42);rx=-q*1.45;z=-q*(.9+r*.35);y=lerp(y,.12+r*.02,q*q);sc=1-q*.12}else{const q=seg(p,.35+n*.06,.62+n*.06);z=q*4.6;const L=[[-.02,4.55],[.08,2.85],[.18,4.55],[.28,2.85],[.38,4.55]][n];an=lerp(an,L[0],q);y=lerp(y,L[1],q);sc=1+q*.16}
     const R0=rad-z;D.position.set(Math.sin(an)*R0,y,-20+rad-4-Math.cos(an)*R0-.2);D.rotation.set(rx,-an,0,'YXZ');D.scale.setScalar(sc);D.updateMatrix();m.setMatrixAt(n,D.matrix)});m.instanceMatrix.needsUpdate=true});

  // 2. the desk: a sample résumé is edited line by line under a moving pencil
  st[2].position.set(0,0,Z[2]);box(7.2,.26,5.4,M('#1c7a66',gloss),1.1,.9,0,st[2],.1);for(const [x,z] of [[-2.2,-2.3],[4.4,-2.3],[-2.2,2.3],[4.4,2.3]])cyl(.1,.07,.85,M(INK),x,.42,z,st[2],20);
  const EDIT=[['Responsible for onboarding.','Coordinated onboarding across three regional teams.'],['Helped with vendor management.','Ran weekly reviews with four suppliers.'],['Expert in process improvement.','Removed. No example to support it yet.']];
  const [rc,rx]=cv(1024,1324),rt=tex(rc);let last=-1;const line0=i=>470+i*262;
  const resume=p=>{const k=Math.round(p*120);if(k===last)return;last=k;const x=rx;x.fillStyle='#fff';x.fillRect(0,0,1024,1324);x.fillStyle=INK;F(x,82,700);x.fillText('Sample résumé',76,150);x.fillStyle='#51606b';F(x,38);x.fillText('Operations manager, hospital group',78,212);x.fillStyle=TEAL;x.fillRect(78,258,868,7);x.fillStyle=INK;F(x,44,700);x.fillText('Experience',78,350);
   EDIT.forEach(([a,b],i)=>{const y=line0(i),q=clamp((p-.08-i*.29)/.29,0,1),s=clamp(q/.3,0,1),w=clamp((q-.32)/.6,0,1);F(x,42);x.fillStyle=s>0?'#8a969e':'#3c4a55';x.fillText(a,78,y);x.fillStyle='#c0492f';if(s>0)x.fillRect(72,y-16,(x.measureText(a).width+12)*s,5);x.fillStyle=i===2?'#8b4a3a':DEEP;F(x,42,600);wrap(x,b.slice(0,Math.round(b.length*w)),78,y+66,850,54)});rt.needsUpdate=true};
  const sheet=new THREE.Group();sheet.position.set(0,1.05,.1);sheet.rotation.set(-Math.PI/2,0,.06);st[2].add(sheet);box(3.5,4.5,.03,M('#ffffff'),0,0,0,sheet,.014);face(3.42,4.42,rt,0,0,.02,sheet);
  const pencil=new THREE.Group();st[2].add(pencil);{cyl(.09,.09,2.1,M(TEAL,gloss),0,1.42,0,pencil,6);cyl(.09,.012,.36,M('#efcfa6'),0,.19,0,pencil,24);cyl(.03,.002,.1,M(INK),0,.05,0,pencil,16);cyl(.095,.095,.16,M(PEACH),0,2.52,0,pencil,24)}
  {const pr=[[0,0],[.48,0],[.56,.1],[.6,1],[.53,1],[.5,.14],[0,.12]].map(a=>new THREE.Vector2(...a));const cup=mesh(new THREE.LatheGeometry(pr,64),M(LILAC,{...gloss,side:2}),3.1,1.04,-1.4,st[2]);cup.position.set(3.5,1.04,1.3);const h=mesh(new THREE.TorusGeometry(.3,.07,16,40,Math.PI),M(LILAC,gloss),.56,.52,0,cup);h.rotation.z=-Math.PI/2;cyl(.52,.52,.02,M('#5b3a29',{roughness:.2}),0,.84,0,cup);
   [[INK,2.1,1.5],[PEACH,1.95,1.4],[TEAL,2,1.3]].forEach(([c,w,d],i)=>{const b=box(w,.24,d,M(c,gloss),3.4,1.16+i*.25,-1.5,st[2],.04);b.rotation.y=.2-i*.13})}

  // 3. the stamp: nothing is sent until it comes down
  st[3].position.set(10,0,Z[3]);cyl(3.1,3.2,.9,M(PAPER,gloss),0,.45,0,st[3],96);
  {const [c,x]=cv(1024,1024);x.fillStyle='#fff';x.fillRect(0,0,1024,1024);x.fillStyle=INK;F(x,56,700);x.fillText('Sample cover letter',84,140);x.fillStyle='#3c4a55';F(x,38);let y=wrap(x,'Your posting asks for someone who has run onboarding across sites. I coordinated it for three regional teams, and I kept the supplier reviews going while we did it.',84,232,850,58);wrap(x,'I would like to talk about how your two newest sites are handling theirs.',84,y+34,850,58);
   const l=new THREE.Group();l.position.set(0,.93,.1);l.rotation.set(-Math.PI/2,0,-.42);st[3].add(l);box(3.7,3.7,.03,M('#ffffff'),0,0,0,l,.014);face(3.6,3.6,tex(c),0,0,.02,l);
   const [d,z]=cv(768,320);z.strokeStyle=z.fillStyle='#0f7a62';z.lineWidth=16;z.beginPath();z.roundRect(14,14,740,292,34);z.stroke();z.textAlign='center';F(z,112,700);z.fillText('Approved',384,158);F(z,64,600);z.fillText('by you',384,244);
   const o=new THREE.Mesh(new THREE.PlaneGeometry(1.75,.73),new THREE.MeshStandardMaterial({map:tex(d),transparent:true,roughness:.9,polygonOffset:true,polygonOffsetFactor:-2}));o.position.set(.55,-1.12,.03);o.receiveShadow=true;l.add(o);st[3].userData.ink=o.material}
  const stamp=new THREE.Group();{const pr=[[0,.3],[.34,.3],[.34,.42],[.2,.56],[.15,.9],[.17,1.2],[.36,1.5],[.43,1.78],[.34,2.06],[0,2.16]].map(a=>new THREE.Vector2(...a));mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pr).getPoints(60),64),M(PEACH,gloss),0,0,0,stamp);box(1.85,.3,.85,M(INK,gloss),0,.17,0,stamp,.07);box(1.75,.06,.74,M(TEAL),0,.03,0,stamp,.02);const a=-.42;stamp.position.set(.55*Math.cos(a)-1.12*Math.sin(a)*-1*-1,.95,0);stamp.rotation.y=a;st[3].add(stamp)}
  const spot=V(.55,-1.12,0).applyAxisAngle(V(0,0,1),-.42);const sx=spot.x,sz=.1-spot.y;

  // 4. the interview table, with the three questions to expect
  st[4].position.set(0,0,Z[4]);cyl(1.55,1.55,.12,M(PAPER,gloss),0,1.12,0,st[4],80);cyl(.12,.12,1.1,M(TEAL,gloss),0,.56,0,st[4]);cyl(.85,.95,.08,M(TEAL,gloss),0,.05,0,st[4],64);
  const chair=(x,ry,c)=>{const g=new THREE.Group();g.position.set(x,0,.1);g.rotation.y=ry;st[4].add(g);box(1.15,.16,1.1,M(c,gloss),0,.72,0,g,.08);const b=box(1.15,1.15,.15,M(c,gloss),0,1.42,-.52,g,.07);b.rotation.x=-.12;for(const [a,z] of [[-.45,-.42],[.45,-.42],[-.45,.42],[.45,.42]])cyl(.045,.035,.68,M('#d9c3a4'),a,.34,z,g,16)};chair(-2.55,Math.PI/2,PEACH);chair(2.55,-Math.PI/2,LILAC);
  {cyl(.015,.015,5,M('#8fa1ad'),0,7.2,0,st[4],8);const s=mesh(new THREE.ConeGeometry(.85,.75,64,1,true),M(TEAL,{...gloss,side:2}),0,4.75,0,st[4]);s.castShadow=false;const b=mesh(new THREE.SphereGeometry(.2,24,16),new THREE.MeshBasicMaterial({color:'#ffe7c2'}),0,4.52,0,st[4]);b.castShadow=false;const l=new THREE.SpotLight('#ffd9a8',95,12,.72,.75);l.position.set(0,4.5,0);l.target.position.set(0,0,0);st[4].add(l,l.target)}
  const cards=['Tell us about a handover that went wrong.','How do you decide which supplier to drop?','What would you ask us?'].map((q,i)=>{const [c,x]=cv(640,440);x.fillStyle='#fff';x.fillRect(0,0,640,440);x.fillStyle=DEEP;F(x,32,600);x.fillText('Likely question',46,84);x.fillStyle=INK;F(x,53,700);wrap(x,q,46,170,560,64);const g=new THREE.Group();g.position.set((i-1)*2.1,2.6,.3+Math.abs(i-1)*.25);st[4].add(g);box(1.6,1.1,.07,M('#ffffff'),0,0,0,g,.03);face(1.52,1.04,tex(c),0,0,.037,g);return g});

  // 5. two offers on a balance: the bonus changes which one is worth more
  st[5].position.set(-10,0,Z[5]);cyl(1.35,1.5,.3,M(INK,gloss),0,.15,0,st[5],72);cyl(.13,.2,3.9,M(INK,gloss),0,2.2,0,st[5]);mesh(new THREE.SphereGeometry(.26,40,24),M(PEACH,gloss),0,4.25,.0,st[5]);
  const beam=new THREE.Group();beam.position.set(0,4.05,0);st[5].add(beam);box(5.3,.17,.2,M(INK,gloss),0,0,0,beam,.07);
  const label=(a,b,c2)=>{const [c,x]=cv(640,360);x.fillStyle=c2;x.fillRect(0,0,640,360);x.fillStyle='#fff';if(c2===PEACH)x.fillStyle=INK;x.textAlign='center';F(x,50,600);x.fillText(a,320,130);F(x,104,700);x.fillText(b,320,250);return tex(c)};
  const pan=(x,a,b,c)=>{const g=new THREE.Group();st[5].add(g);g.userData.x=x;cyl(1.18,1.05,.12,M(PAPER,gloss),0,-2.35,0,g,72);for(let i=0;i<3;i++){const an=i*2.094+.52,o=cyl(.014,.014,2.55,M('#5d6d79'),Math.cos(an)*.52,-1.16,Math.sin(an)*.52,g,8);o.lookAt(o.getWorldPosition(V()).add(V(0,1,0)));o.rotation.set(0,0,0);o.quaternion.setFromUnitVectors(V(0,1,0),V(-Math.cos(an)*1.04,2.36,-Math.sin(an)*1.04).normalize())}
   box(1.36,.78,.8,M(c,gloss),0,-1.89,0,g,.06);face(1.26,.7,label(a,b,c),0,-1.89,.405,g).material.roughness=.5;return g};
  const L=pan(-2.45,'Offer 1','$98,000',DEEP),Rr=pan(2.45,'Offer 2','$104,000','#6b4fa8');const bonus=new THREE.Group();L.add(bonus);box(1.12,.42,.62,M(PEACH,gloss),0,0,0,bonus,.05);face(1.04,.36,(()=>{const [c,x]=cv(640,222);x.fillStyle=PEACH;x.fillRect(0,0,640,222);x.fillStyle=INK;x.textAlign='center';F(x,80,700);x.fillText('+$9,800 bonus',320,140);return tex(c)})(),0,0,.314,bonus).material.roughness=.5;

  // 6. the door
  st[6].position.set(0,0,Z[6]);{const s=new THREE.Shape();s.moveTo(-30,0);s.lineTo(-30,18);s.lineTo(30,18);s.lineTo(30,0);s.lineTo(1.5,0);s.lineTo(1.5,5);s.lineTo(-1.5,5);s.lineTo(-1.5,0);mesh(new THREE.ExtrudeGeometry(s,{depth:.5,bevelEnabled:false}),M('#25445a'),0,0,-.5,st[6]);
   const f=M(PAPER,gloss);box(.2,5.2,.75,f,-1.6,2.6,-.2,st[6]);box(.2,5.2,.75,f,1.6,2.6,-.2,st[6]);box(3.4,.2,.75,f,0,5.1,-.2,st[6]);box(4.2,.16,1.3,f,0,.08,.7,st[6])}
  const glow=new THREE.Mesh(new THREE.PlaneGeometry(8,8),new THREE.MeshBasicMaterial({color:'#f2f5f3',fog:false,toneMapped:false}));glow.position.set(0,4,-1.6);st[6].add(glow);
  const hinge=new THREE.Group();hinge.position.set(-1.5,.16,-.1);st[6].add(hinge);box(2.98,4.8,.14,M(PEACH,gloss),1.5,2.42,0,hinge,.04);for(const y of [1.35,3.5])box(2.2,y>2?2.1:1.5,.05,M('#e6a878',gloss),1.5,y,.07,hinge,.03);mesh(new THREE.SphereGeometry(.1,24,16),M(INK,gloss),2.72,2.2,.16,hinge);
  const spill=(()=>{const [c,x]=cv(64,256),g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'rgba(255,240,214,.95)');g.addColorStop(1,'rgba(255,240,214,0)');x.fillStyle=g;x.fillRect(0,0,64,256);const s=new THREE.BufferGeometry();s.setAttribute('position',new THREE.Float32BufferAttribute([-1.5,0,0,1.5,0,0,-4,0,8,4,0,8],3));s.setAttribute('uv',new THREE.Float32BufferAttribute([0,1,1,1,0,0,1,0],2));s.setIndex([0,2,1,1,2,3]);const o=new THREE.Mesh(s,new THREE.MeshBasicMaterial({map:tex(c),transparent:true,depthWrite:false,toneMapped:false}));o.position.set(0,.03,0);st[6].add(o);return o})();

  // 7. plan totals as columns
  st[7].position.set(0,0,Z[7]);cyl(6.4,6.5,.16,M('#ffffff'),0,.08,0,st[7],120);const bars=['#7fa9b8',LILAC,TEAL,INK].map((c,i)=>{const o=mesh(new RoundedBoxGeometry(1.45,1,1.45,5,.07),M(c,gloss),(i-1.5)*2.15,0,0,st[7]);o.userData.h=.01;return o});
  let goal=[1,1,1,1];const tops=bars.map(()=>V());

  const camPts=KEYS.map(k=>V(...k[1])),ks=KEYS.map(k=>k[0]),cp=new THREE.CatmullRomCurve3(camPts,false,'centripetal'),cl=new THREE.CatmullRomCurve3(KEYS.map(k=>V(...k[2])),false,'centripetal');
  const pos=V(),look=V(),off=V(16*.42,16*.82,16*.46),mouse={x:0,y:0,sx:0,sy:0};let W=1,H=1,dpr=1,wide=true,text=[];
  const api={R,S,cam,bars,tops,mouse,
    size(w,h,tx){W=w;H=h;text=tx;dpr=Math.min(devicePixelRatio,phone?1.5:1.75);wide=w/h>1.1;R.setPixelRatio(dpr);R.setSize(w,h,false);cam.aspect=w/h;cam.fov=wide?34:46;cam.updateProjectionMatrix();
      const tan=2*Math.tan(cam.fov*Math.PI/360);KEYS.forEach((k,i)=>{if(!k[4])return;const [sw,sh]=k[4],free=wide?.84:(h-tx[k[0]]-76)/h,d=Math.max(sw/(tan*w/h*(wide?.5:.96)),sh/(tan*free)),l=V(...k[2]);camPts[i].set(...k[1]).sub(l).setLength(d).add(l)})},
    ratio(k){dpr=clamp(dpr*k,.8,2);R.setPixelRatio(dpr);R.setSize(W,H,false);return dpr},
    totals(a){const m=15000;goal=a.map(v=>.25+3.6*v/Math.max(m,...a))},
    // f = {u, p:[8], intro, press, t, dt}
    render(f){const {u,p,t,dt}=f;let i=0;while(i<ks.length-2&&u>ks[i+1])i++;const q=(i+clamp((u-ks[i])/(ks[i+1]-ks[i]),0,1))/(ks.length-1);cp.getPoint(q,pos);cl.getPoint(q,look);
      const hold=Math.round(u),near=1-Math.min(1,Math.abs(u-hold)*5);mouse.sx+=(mouse.x-mouse.sx)*Math.min(1,dt*4);mouse.sy+=(mouse.y-mouse.sy)*Math.min(1,dt*4);
      const side=lerp(KEYS[i][3],KEYS[i+1][3],(u-ks[i])/(ks[i+1]-ks[i]));pos.x+=(mouse.sx*.55+(p[hold]-.5)*.9*near)*side;pos.y+=-mouse.sy*.3*side;cam.position.copy(pos);cam.lookAt(look);
      const tl0=Math.min(6,Math.floor(u)),th=lerp(text[tl0],text[tl0+1],u-tl0);if(wide)cam.setViewOffset(W,H,-W*.215*side,-H*.025*side,W,H);else cam.setViewOffset(W,H,0,(H/2-(76+(H-th-76)/2))*side,W,H);const far=pos.distanceTo(look);S.fog.near=far+3;S.fog.far=far+32;
      cam.updateMatrixWorld();const a=Math.min(6,Math.floor(u)),fr=u-a;bg.lerpColors(GROUND[a],GROUND[a+1],a===6?seg(fr,.12,.42):seg(fr,.36,.64));S.fog.color.copy(bg);
      if(a===2){const m=seg(fr,.3,.5),n=seg(fr,.5,.7);bg.lerpColors(GROUND[2],MID,m).lerp(GROUND[3],n)}S.fog.color.copy(bg);const night=bg.r+bg.g+bg.b<.5?1:0;floor.material.opacity=lerp(floor.material.opacity,night?.42:.2,Math.min(1,dt*4));sun.target.position.copy(look).setY(0);sun.position.copy(sun.target.position).add(off);
      st.forEach((g,k)=>g.visible=f.all||Math.abs(u-k)<(k===0?1.35:1.12));for(let k=2;k<7;k++){const q=f.all?1:seg(u,k-.92,k-.5);st[k].scale.y=Math.max(.001,q);if(q<.002)st[k].visible=false}if(u>6.62&&!f.all)st[6].visible=false;
      const e=f.intro;mark.rotation.y=-.42+Math.sin(t*.45)*.1+p[0]*.75+(1-e)*-1.3;bits.forEach((b,k)=>{b.position.z=b.userData.z+(k-1)*(1-e)*2.6+(k-1)*seg(p[0],.2,1)*.45;b.position.y=(1-e)*(2.6+k*1.2)});
      if(st[1].visible)wall(p[1]);
      if(st[2].visible){resume(p[2]);const j=Math.min(2,Math.max(0,Math.floor((p[2]-.08)/.29))),q2=clamp((p[2]-.08-j*.29)/.29,0,1),s=clamp(q2/.3,0,1),w=clamp((q2-.32)/.6,0,1),px=w>0?78+(w*1.5%1)*620:78+s*520,py=line0(j)+(w>0?70+(w>.66?50:0):-14);const lx=(px/1024-.5)*3.42,ly=(.5-py/1324)*4.42,c=Math.cos(.06),sn=Math.sin(.06),busy=p[2]>.06&&p[2]<.97;
        const tx=busy?lx*c-ly*sn:2.35,tz=busy?-(lx*sn+ly*c)+.1:.3,k=Math.min(1,dt*12);pencil.position.x=lerp(pencil.position.x,tx,k);pencil.position.z=lerp(pencil.position.z,tz,k);pencil.position.y=lerp(pencil.position.y,busy?1.09+Math.abs(Math.sin(t*9))*.03:1.16,k);pencil.rotation.set(lerp(pencil.rotation.x,busy?.5:1.52,k),0,lerp(pencil.rotation.z,busy?-.62:-.2,k))}
      const pr=f.press??p[3],dn=seg(pr,.25,.48)*(1-seg(pr,.56,.8));stamp.position.set(lerp(sx,sx+1.15*seg(pr,.62,1),1),.96+1.65*(1-dn)-.3*seg(pr,.7,1),sz-1.5*seg(pr,.62,1));st[3].userData.ink.opacity=pr>.47?1:0;
      cards.forEach((c,k)=>{const q3=seg(p[4],.08+k*.2,.34+k*.2);c.position.y=1.35+q3*1.45+Math.sin(t*1.1+k)*.03;c.rotation.set(-1.35*(1-q3),(1-k)*.16*q3,0);c.scale.setScalar(.35+.9*q3)});
      const fall=seg(p[5],.32,.5),tl=lerp(-.17,.13,seg(p[5],.47,.72))+Math.sin(p[5]*26)*.025*seg(p[5],.47,.52)*(1-seg(p[5],.6,.95));beam.rotation.z=tl;for(const g of [L,Rr])g.position.set(g.userData.x*Math.cos(tl),4.05+g.userData.x*Math.sin(tl),0);bonus.position.y=-1.28+(1-fall*fall)*3.4;bonus.visible=fall>.01;
      const op=seg(p[6],.12,.85);hinge.rotation.y=op*1.72;spill.material.opacity=op*.85;
      bars.forEach((b,k)=>{const h0=goal[k]*seg(clamp((u-6.55)*2.4-k*.12,0,1),0,1);b.userData.h=lerp(b.userData.h,Math.max(.02,h0),Math.min(1,dt*7));b.scale.y=b.userData.h;b.position.y=.16+b.userData.h/2;tops[k].set(b.position.x,.16+b.userData.h,0).add(st[7].position).project(cam)});
      R.render(S,cam)}};
  return api}
