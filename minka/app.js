import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {build,takeoff,checks,volume,lbs,LAYERS,ACTUAL} from './cabin.js';

const $=i=>document.getElementById(i), stage=$('stage'), fmt=n=>Math.round(n).toLocaleString('en-US');
const ftin=f=>{let i=Math.round(f*12*4)/4;const a=Math.floor(i/12);i-=a*12;const w=Math.floor(i),r={0:'',.25:' 1/4',.5:' 1/2',.75:' 3/4'}[i-w];return ((a?a+' ft ':'')+((w||r||!a)?`${w||!r?w:''}${r}`.trim()+' in':'')).trim();};
const SIZE_COLOR={'8x8':'#7a1f4f','6x10':'#1f4e9c','6x8':'#2f86c9','6x6':'#1d7a6b','6x6 treated':'#6d8f2a','4x8 treated':'#8a8f2a','4x6':'#b3261e','4x6 treated':'#a8743a','4x4':'#e0701a','4x4 treated':'#8c5a2b','2x6':'#d9a800','2x6 treated':'#b59a3a','2x4':'#c2387e','1x8':'#7b3f98','1x6':'#5a9e2f'};
const ALL=LAYERS.length, st={pitch:16,thatch:1,step:ALL,explode:0,view:'finished',on:{ground:true,dims:false,person:true,bySize:false},find:null};

// ---- renderer and scene
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:false});
renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate=false;
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.12;
stage.prepend(renderer.domElement);
const scene=new THREE.Scene(), fogC=new THREE.Color('#b9c5ca'); scene.fog=new THREE.Fog(fogC,75,260);
const cam=new THREE.PerspectiveCamera(34,1,.4,900); cam.up.set(0,0,1);
const ctl=new OrbitControls(cam,renderer.domElement); ctl.enableDamping=true; ctl.dampingFactor=.09; ctl.minDistance=2; ctl.maxDistance=420; ctl.zoomSpeed=.8;
scene.add(new THREE.HemisphereLight('#dfeaf2','#8a7f6a',2.5));
const sun=new THREE.DirectionalLight('#ffe3c2',3.0); sun.position.set(-34,-50,38); sun.castShadow=true; sun.shadow.mapSize.set(4096,4096); sun.shadow.bias=-.0004; sun.shadow.normalBias=.03;
Object.assign(sun.shadow.camera,{left:-26,right:26,top:26,bottom:-26,near:10,far:140}); sun.target.position.set(0,-1,5); scene.add(sun,sun.target);
const fill=new THREE.DirectionalLight('#a9c4dc',.7); fill.position.set(40,20,18); scene.add(fill);
{ const g=new THREE.SphereGeometry(400,32,16), c=[], p=g.attributes.position, a=new THREE.Color('#6f93ad'), b=fogC, w=new THREE.Color('#ecd9c4');
  for(let i=0;i<p.count;i++){ const h=p.getY(i)/400, k=new THREE.Color().copy(h<.1?b:w).lerp(h<.1?w:a,h<.1?THREE.MathUtils.clamp(h*10,0,1):Math.min(1,(h-.1)*1.9)); c.push(k.r,k.g,k.b); }
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); g.rotateX(Math.PI/2);
  scene.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false}))); }

let seed=7; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
function woodTex(){ const c=document.createElement('canvas'); c.width=1024;c.height=256; const x=c.getContext('2d'); x.fillStyle='#d8d2cb'; x.fillRect(0,0,1024,256);
  for(let i=0;i<620;i++){ const y=rnd()*256, v=120+rnd()*135|0; x.strokeStyle=`rgba(${v},${v-6},${v-14},${.08+rnd()*.26})`; x.lineWidth=.5+rnd()*2.2; x.beginPath(); const w=rnd()*5, ph=rnd()*6;
    for(let u=0;u<=1024;u+=32) x.lineTo(u,y+Math.sin(u/1024*Math.PI*2+ph)*w); x.stroke(); }
  for(let i=0;i<9;i++){ const kx=rnd()*1024, ky=rnd()*256; for(let r=9;r>1;r-=2){ x.strokeStyle=`rgba(60,40,25,${.12+.03*(9-r)})`; x.beginPath(); x.ellipse(kx,ky,r*1.9,r*.8,0,0,7); x.stroke(); } }
  for(let i=0;i<26;i++){ x.strokeStyle='rgba(40,28,20,.35)'; x.lineWidth=.8; const kx=rnd()*900,ky=rnd()*256; x.beginPath(); x.moveTo(kx,ky); x.lineTo(kx+40+rnd()*150,ky+rnd()*3); x.stroke(); }
  const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t; }
const wood=woodTex();
// straw: many short strokes running down the slope
function strawTex(){ const c=document.createElement('canvas'); c.width=1024;c.height=512; const x=c.getContext('2d'); x.fillStyle='#b9b2a2'; x.fillRect(0,0,1024,512); for(let i=0;i<9000;i++){ const v=95+rnd()*160|0, u=rnd()*1024, y=rnd()*512, l=20+rnd()*90; x.strokeStyle=`rgba(${v},${v-5},${v-16},${.25+rnd()*.4})`; x.lineWidth=.6+rnd()*1.5; for(const d of [0,-1024]){ x.beginPath(); x.moveTo(u+d,y); x.lineTo(u+d+l,y+(rnd()-.5)*5); x.stroke(); } } const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t; }
const straw=strawTex();
const MAT={}; for(const [k,rough] of Object.entries({stud:.85,siding:.9,timber:.8,deck:.85,ply:.9,dark:.8,thatch:1,edge:1,tatami:1})) MAT[k]=new THREE.MeshStandardMaterial({map:wood,bumpMap:wood,bumpScale:.7,vertexColors:true,roughness:rough});
MAT.metal=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.35});
MAT.steel=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,metalness:0}); for(const k of ['thatch','edge']) Object.assign(MAT[k],{map:straw,bumpMap:straw,bumpScale:2}); for(const k of ['plaster','plaster2','sand','cloth','earth','stone']) MAT[k]=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}); MAT.mortar=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1});
MAT.concrete=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1});
for(const m of Object.values(MAT)) m.shadowSide=THREE.DoubleSide;
const plain=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8});
const hot=new THREE.MeshStandardMaterial({color:'#f0a515',emissive:'#a85c00',emissiveIntensity:.5,roughness:.6,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
const ghost=new THREE.MeshStandardMaterial({color:'#e8e2dc',transparent:true,opacity:.13,depthWrite:false,roughness:1});
const TINT={timber:'#97785a',deck:'#c79a68',ply:'#cfa970',dark:'#54402f',siding:'#6f5a48',thatch:'#a3977a',edge:'#8b7d60',steel:'#4a4642',plaster:'#e2cfa6',plaster2:'#e6d8b6',tatami:'#b7b57c',cloth:'#2f3d36',sand:'#8f897c',earth:'#a08a6c',stone:'#8d908e',stud:'#dcc094',concrete:'#a5a39d'};

// Prism with grain running along the member, darker or lighter end grain, slight colour change per piece.
function geo(m,color,bare){ const pos=[],nor=[],uv=[],col=[], P=m.pts, n=P.length, X=m.plane==='x';
  const fl=(t,z)=>m.ka||m.kb?t+(t===m.a?-(m.ka||0):(m.kb||0))*(m.zt-z):t, mid=(m.a+m.b)/2, v3=([u,z,k],t)=>{ if(k){ u+=k*(t-mid); z+=k*(t-mid)*m.slope; } return X?[u,fl(t,z),z]:[fl(t,z),u,z]; }, tri=(...v)=>v.forEach(p=>pos.push(...p));
  const ccw=THREE.ShapeUtils.area(P.map(p=>new THREE.Vector2(...p)))>0, Q=ccw?P:[...P].reverse(), V=Q.map(p=>new THREE.Vector2(...p));
  const faces=THREE.ShapeUtils.triangulateShape(V,[]);
  // (u,z) with u=x, extruded along y: x cross z = -y
  faces.forEach(([a,b,c])=>{ const A=X?m.a:m.b,B=X?m.b:m.a; tri(v3(Q[a],A),v3(Q[b],A),v3(Q[c],A)); tri(v3(Q[c],B),v3(Q[b],B),v3(Q[a],B)); });
  for(let i=0;i<n;i++){ const p=Q[i],r=Q[(i+1)%n],A=X?m.a:m.b,B=X?m.b:m.a; tri(v3(p,A),v3(p,B),v3(r,B)); tri(v3(p,A),v3(r,B),v3(r,A)); }
  let ax; if(m.axis[0]==='d'){ const h=Math.hypot(1,m.slope); ax=X?[1/h,0,m.slope/h]:[0,1/h,m.slope/h]; } else ax={x:[1,0,0],y:[0,1,0],z:[0,0,1]}[m.axis];
  const o1=rnd(),o2=rnd(), flatC=['ply','steel','plaster','plaster2','sand','cloth','earth','stone','tatami'].includes(m.mat), base=new THREE.Color(color).multiplyScalar(flatC?1:.84+rnd()*.32), endc=base.clone().multiplyScalar(m.mat==='concrete'||flatC?1:.72);
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),N=new THREE.Vector3(),A=new THREE.Vector3(...ax),T=new THREE.Vector3();
  for(let i=0;i<pos.length;i+=9){ a.fromArray(pos,i);b.fromArray(pos,i+3);c.fromArray(pos,i+6); N.copy(b).sub(a).cross(c.clone().sub(a)).normalize(); const e=Math.abs(N.dot(A))>.6; T.crossVectors(N,A).normalize();
    for(const p of [a,b,c]){ nor.push(N.x,N.y,N.z); const k=e?endc:base; col.push(k.r,k.g,k.b); e?uv.push(p.x*.05+p.y*.05+o1,p.z*.6+o2):uv.push(p.dot(A)/7+o1,p.dot(T)/1.7+o2); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  if(!bare){ if(m.up!==undefined){ g.rotateX(Math.PI/2); g.translate(0,m.up,0); } if(m.tip){ g.translate(0,-m.tip.y,-m.tip.z); g.rotateX(-Math.PI/2); g.translate(0,m.tip.y,m.tip.z); } if(m.rot) g.rotateZ(m.rot); } return g; }

// ---- surroundings
const ground=new THREE.Group(); scene.add(ground);
const hill=(x,y)=>{ const r=Math.hypot(x,y); return r<26?0:Math.pow(Math.min(r-26,75)/60,1.6)*(5+4*Math.sin(x*.03+1)+4*Math.cos(y*.035))*(y>0?1:.4); };
{ const g=new THREE.PlaneGeometry(520,520,130,130), p=g.attributes.position, c=[]; for(let i=0;i<p.count;i++){ const x=p.getX(i),y=p.getY(i); p.setZ(i,hill(x,y)-.02); const k=new THREE.Color('#66733f').lerp(new THREE.Color('#8b8450'),rnd()*.55); c.push(k.r,k.g,k.b); }
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); g.computeVertexNormals(); const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1})); m.receiveShadow=true; ground.add(m);
  const cone=[0,1,2,3,4].map(i=>{const k=new THREE.ConeGeometry(2.7-i*.48,4.6,8,1); k.rotateX(Math.PI/2); k.translate(0,0,4.2+i*2.7); return k;}), tr=new THREE.CylinderGeometry(.25,.4,4,6); tr.rotateX(Math.PI/2); tr.translate(0,0,1.8);
  const trees=[]; let guard=0; while(trees.length<300&&guard++<4000){ const a=rnd()*Math.PI*2, r=36+Math.pow(rnd(),.9)*150, x=Math.cos(a)*r,y=Math.sin(a)*r; if(y<-6&&r<80) continue; if(y<-20&&Math.abs(x-y*.55)<30) continue; if(x>8&&y>6&&r<75) continue; trees.push([x,y]); }
  const im=new THREE.InstancedMesh(mergeGeometries(cone),new THREE.MeshStandardMaterial({color:'#3d5a42',roughness:1,flatShading:true}),trees.length), it=new THREE.InstancedMesh(tr,new THREE.MeshStandardMaterial({color:'#4b3a2e'}),trees.length), o=new THREE.Object3D();
  trees.forEach(([x,y],i)=>{ const s=.9+rnd()*1.2; o.position.set(x,y,hill(x,y)-.3); o.scale.set(s*.85,s*.85,s*(1+rnd()*.5)); o.rotation.z=rnd()*6; o.updateMatrix(); im.setMatrixAt(i,o.matrix); it.setMatrixAt(i,o.matrix); im.setColorAt(i,new THREE.Color().setHSL(.33+rnd()*.05,.22,.42+rnd()*.3)); }); ground.add(im,it); }
// two hazy ridgelines
[[235,'#8fa6b1',30,3],[300,'#a9bac2',52,8]].forEach(([R,c,h,ph])=>{ const pos=[],N=240,H=a=>h*(.62+.2*Math.sin(a*5+ph)+.13*Math.sin(a*13+ph*2)+.07*Math.sin(a*31+ph)+.03*Math.sin(a*83)), P=i=>{const a=i/N*Math.PI*2;return [Math.cos(a)*R,Math.sin(a)*R,H(a)]};
  for(let i=0;i<N;i++){ const a=P(i),b=P(i+1); pos.push(...a,a[0],a[1],-20,...b, ...b,a[0],a[1],-20,b[0],b[1],-20); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); ground.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide,fog:false}))); });
function person(){ const g=new THREE.Group(), m=c=>new THREE.MeshStandardMaterial({color:c,roughness:.9}), add=(geo,c,x,z,ry=0)=>{const o=new THREE.Mesh(geo,m(c)); o.position.set(x,0,z); o.rotation.x=Math.PI/2; o.rotation.y=ry; o.castShadow=true; g.add(o);};
  add(new THREE.CapsuleGeometry(.21,2.3,4,10),'#33404a',-.24,1.4); add(new THREE.CapsuleGeometry(.21,2.3,4,10),'#33404a',.24,1.4); add(new THREE.CapsuleGeometry(.52,1.25,6,14),'#3f5666',0,3.75);
  add(new THREE.CapsuleGeometry(.15,1.7,4,8),'#3f5666',-.66,3.55,.1); add(new THREE.CapsuleGeometry(.15,1.7,4,8),'#3f5666',.66,3.55,-.1); add(new THREE.SphereGeometry(.37,18,14),'#c99874',0,5.38); return g; }
const man=person(); man.position.set(5.2,-15.2,0); man.rotation.z=.35; scene.add(man);

// ---- cabin
let C,root,groups={},picks=[],lines=[],dimG,tags=[];
const cache=()=>build({pitch:+st.pitch,thatch:+st.thatch});
function rebuild(){
  if(root){ scene.remove(root); root.traverse(o=>o.geometry?.dispose()); }
  seed=11; C=cache(); root=new THREE.Group(); scene.add(root); groups={}; picks=[]; lines=[];
  for(const l of LAYERS){ const g=groups[l.id]=new THREE.Group(); g.userData.id=l.id; root.add(g); }
  const bulk={}, lp=new THREE.LineBasicMaterial({color:'#1b0e09',transparent:true,opacity:.55});
  C.members.forEach(m=>{ const color=st.on.bySize&&SIZE_COLOR[m.nom]||TINT[m.mat];
    if(m.board||m.mat==='stud'){ (bulk[m.layer+'|'+m.nom+'|'+m.mat]??=[]).push([geo(m,color),m]); return; }
    const o=new THREE.Mesh(geo(m,color),st.on.bySize?plain:MAT[m.mat]); o.userData={m,base:o.material}; o.castShadow=m.mat!=='glaze'; o.receiveShadow=true; groups[m.layer].add(o); picks.push(o);
    const e=new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry,30),lp); e.raycast=()=>{}; o.add(e); lines.push(e); });
  for(const [k,arr] of Object.entries(bulk)){ const [lay,nom,mat]=k.split('|'), tri=[]; arr.forEach(([g,m],i)=>{ for(let j=0;j<g.attributes.position.count/3;j++) tri.push(i); });
    const o=new THREE.Mesh(mergeGeometries(arr.map(a=>a[0])),st.on.bySize?plain:MAT[mat]); arr.forEach(a=>a[0].dispose()); o.userData={list:arr.map(a=>a[1]),tri,nom,base:o.material}; o.castShadow=o.receiveShadow=true; groups[lay].add(o); picks.push(o); }
  trim(); stones(); furniture(); ropes(); dims(); apply(); figures(); }

function box(w,d,h,x,y,z,mat,g){ const o=new THREE.Mesh(new THREE.BoxGeometry(w,d,h),mat); o.position.set(x,y,z); o.castShadow=o.receiveShadow=true; o.raycast=()=>{}; o.userData.trim=1; g.add(o); return o; }
const sash=new THREE.MeshStandardMaterial({color:'#2f4034',roughness:.7}), green=new THREE.MeshStandardMaterial({color:'#4f6b55',map:wood,bumpMap:wood,bumpScale:.7,roughness:.8}), glass=new THREE.MeshStandardMaterial({color:'#9fc0cc',roughness:.08,metalness:.2,transparent:true,opacity:.3,depthWrite:false}), iron=new THREE.MeshStandardMaterial({color:'#2b2624',roughness:.5,metalness:.6}), plank=new THREE.MeshStandardMaterial({color:'#b98d5e',map:wood,bumpMap:wood,bumpScale:.7,roughness:.85}), pale=new THREE.MeshStandardMaterial({color:'#d9b988',map:wood,roughness:.85}), cloth=new THREE.MeshStandardMaterial({color:'#7a3b2e',roughness:1}), soot=new THREE.MeshStandardMaterial({color:'#1d1a18',roughness:1}), paper=new THREE.MeshStandardMaterial({color:'#efe6cf',roughness:1});
// a plain round stick between two points, for furniture, bars and hinges
function stick(a,b,r,mat,g,r2){ const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A), o=new THREE.Mesh(new THREE.CylinderGeometry(r2??r,r,d.length(),12),mat); o.position.copy(A).add(B).multiplyScalar(.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()); o.castShadow=o.receiveShadow=true; o.raycast=()=>{}; g.add(o); return o; }
const shojiP=new THREE.MeshStandardMaterial({color:'#f6efdc',roughness:1,emissive:'#f3dcae',emissiveIntensity:.28}), darkW=new THREE.MeshStandardMaterial({color:'#54402f',map:wood,bumpMap:wood,bumpScale:.7,roughness:.85}), rope=new THREE.MeshStandardMaterial({color:'#c9b27a',roughness:1});
function trim(){ const g=groups.open, D=C.D;
  const bx=(w,al,ac,h,u,v,z,mat)=>w.pl==='x'?box(al,ac,h,u,v,z,mat,g):box(ac,al,h,v,u,z,mat,g);
  for(const w of C.wins){ const gab=w.name==='Gable window', G0=g, at=w.at+(gab?-w.sg*.02:0), mu=(w.a+w.b)/2, mz=(w.lo+w.hi)/2, W=w.b-w.a, H=w.hi-w.lo, f=.12, put=(al,ac,h,u,v,z,mat)=>{ const o=bx(w,al,ac,h,u,v,z,mat); if(gab){ groups.gable.add(o); } return o; };
    put(W,.02,H,mu,at,mz,gab?shojiP:glass).castShadow=false; for(const u of [w.a+f/2,w.b-f/2]) put(f,.2,H,u,at,mz,darkW); for(const z of [w.lo+f/2,w.hi-f/2]) put(W,.2,f,mu,at,z,darkW); put(f*.8,.16,H,mu,at,mz,darkW);
    if(gab){ for(const k of [-1,1]){ for(const i of [1,2]) put(.04,.07,H,mu+k*(i*W/6),at,mz,darkW); } for(let i=1;i<5;i++) put(W,.07,.04,mu,at,w.lo+i*H/5,darkW); put(W+.5,.16,.14,mu,at+w.sg*.1,w.hi+.07,darkW); put(W+.5,.2,.14,mu,at+w.sg*.12,w.lo-.07,darkW); }
    else { const n=9; for(let i=1;i<n;i++) put(.09,.07,H,w.a+i*W/n,at+w.sg*.17,mz,darkW); for(const z of [w.lo+.5,w.hi-.5]) put(W,.05,.08,mu,at+w.sg*.13,z,darkW); } }
  // sliding plank door on the outside face
  const d=D.door, y=d.y-.1, a=d.a-.1, b=d.b+.1, z0=d.lo+.03, z1=d.hi+.13, w=b-a; for(let i=0;i<6;i++) box(w/6-.02,.1,z1-z0,a+w/12+i*w/6,y,(z0+z1)/2,darkW,g); for(const z of [z0+.35,z0+2.3,z0+4.4,z1-.35]) box(w,.06,.3,(a+b)/2,y-.07,z,darkW,g); for(const u of [a+.5,b-.5]) box(.12,.05,.7,u,y-.1,z1+.05,iron,g); box(.07,.05,.5,b-.35,y-.12,z0+3.1,iron,g);
  // four shoji, two of them slid open
  const S=D.shoji, n=4, pw=(S.y1-S.y0)/n+.06, pos=[S.y0,S.y0+.35,S.y1-pw-.35,S.y1-pw], ph=S.z1-S.z0; pos.forEach((p0,i)=>{ const x=S.x+(i===1||i===2?.06:-.06), B=(w,h,y,z,t,m)=>box(t,w,h,x,y,z,m,g), c=p0+pw/2; B(pw-.1,ph-1.1,c,S.z0+.5+ph/2,.015,shojiP); B(pw,1,c,S.z0+.5,.06,plank); for(const e of [p0+.05,p0+pw-.05]) B(.1,ph,e,S.z0+ph/2,.1,darkW); for(const z of [S.z0+.06,S.z0+1,S.z1-.06]) B(pw,.11,c,z,.1,darkW); for(let k=1;k<4;k++) B(.035,ph-1,p0+k*pw/4,S.z0+.5+ph/2,.05,darkW); for(let k=1;k<6;k++) B(pw,.035,c,S.z0+1+k*(ph-1)/6,.05,darkW); }); }
// rope lashings where the roof poles cross the sasu
function ropes(){ const D=C.D, L=D.lash, geo=new THREE.BoxGeometry(1,1,1), im=new THREE.InstancedMesh(geo,rope,L.length*8), o=new THREE.Object3D(), a=Math.atan(D.s); let i=0; for(const [g,x,y] of L) for(const k of [-1,1]) for(let j=0;j<3;j++){ const [u,z]=D.N(g,x,-.005-.0), off=(j-1)*.055; const c=D.N(g,x+k*(.2+off)/D.q,-.23); o.position.set(c[0],y,c[1]); o.rotation.set(0,g*a,0); o.scale.set(.045,.335,.49); o.updateMatrix(); im.setMatrixAt(i++,o.matrix); if(j===0){ const c2=D.N(g,x,.15); o.position.set(c2[0],y+k*.2,c2[1]); o.scale.set(.33,.13,.33); o.updateMatrix(); im.setMatrixAt(i++,o.matrix); } } im.count=i; im.castShadow=true; im.raycast=()=>{}; groups.koya.add(im); }
// loose round stones: squashed, bumpy balls, many copies
const MATstone=new THREE.MeshStandardMaterial({color:'#83878a',roughness:.95});
const pebble=(()=>{ const g=new THREE.IcosahedronGeometry(1,2), p=g.attributes.position; for(let i=0;i<p.count;i++){ const x=p.getX(i),y=p.getY(i),z=p.getZ(i), k=1+.09*Math.sin(x*3+1)+.08*Math.sin(y*4)+.07*Math.cos(z*3.4); p.setXYZ(i,x*k,y*k,z*k); } g.computeVertexNormals(); return g; })();
function rocks(list,g){ const im=new THREE.InstancedMesh(pebble,new THREE.MeshStandardMaterial({roughness:.9}),list.length), o=new THREE.Object3D(), pal=['#8c8f8e','#6f7678','#a29a8c','#7d7468','#5f6a70','#b0aba0','#8a7f78']; list.forEach(([x,y,z,a,b,c],i)=>{ o.position.set(x,y,z); o.scale.set(a,b,c); o.rotation.set((rnd()-.5)*.5,(rnd()-.5)*.5,(rnd()-.5)*.5); o.updateMatrix(); im.setMatrixAt(i,o.matrix); im.setColorAt(i,new THREE.Color(pal[rnd()*pal.length|0]).multiplyScalar(.8+rnd()*.4)); }); im.castShadow=im.receiveShadow=true; im.raycast=()=>{}; g.add(im); return im; }
function stones(){ const D=C.D, g=groups.furn, flat=(x,y,z,r,h,sx=1)=>{ const o=new THREE.Mesh(pebble,MATstone); o.scale.set(r*sx,r,h); o.position.set(x,y,z); o.rotation.z=rnd()*6*(sx===1); o.castShadow=o.receiveShadow=true; o.raycast=()=>{}; g.add(o); };
  flat((D.door.a+D.door.b)/2,-D.yo-.95,.08,.85,.24,1.7); flat(-D.xo-1.05,3,.3,.8,.5,1); for(const [x,y] of [[-2.3,-10.8],[-1.2,-12.7],[-2.2,-14.6],[-8.9,1.5],[-9.9,-.6],[-9.4,-3]]) flat(x,y,.0,.75+rnd()*.25,.13);
  const sk=[]; for(const k of [-1,1]) for(let y=D.yF;y<D.yB;y+=.27) for(let j=0;j<3;j++) sk.push([k*(D.xE+.1+j*.25-.25)+(rnd()-.5)*.1,y+rnd()*.1,.02,.15+rnd()*.06,.15+rnd()*.05,.09]); rocks(sk,g); }
function furniture(){ const g=groups.furn, D=C.D, F=D.F, H=D.hearth, cx=(H.x0+H.x1)/2, cy=(H.y0+H.y1)/2;
  // hook and kettle over the hearth, hung from a pole laid on two crossing beams
  stick([cx,1.3,D.zT+.1],[cx,4.7,D.zT+.1],.1,pale,g); stick([cx,cy,F+2.3],[cx,cy,D.zT+.1],.07,pale,g); stick([cx,cy,F+1.15],[cx,cy,F+2.4],.025,iron,g); stick([cx-.42,cy,F+3],[cx+.42,cy,F+3.15],.07,darkW,g); { const o=new THREE.Mesh(new THREE.SphereGeometry(.36,20,14),iron); o.scale.set(1,1,.72); o.position.set(cx,cy,F+.85); o.castShadow=true; o.raycast=()=>{}; g.add(o); } stick([cx,cy,F+1.08],[cx,cy,F+1.17],.08,iron,g);
  for(const [x,y] of [[cx-2.1,cy],[cx+2.1,cy],[cx,cy+2.1]]) box(1.7,1.7,.17,x,y,F+.09,cloth,g);
  // low chest and a scroll on the back wall
  box(3,1.3,2.2,4.1,D.yo-1.15,F+1.1,darkW,g); for(const z of [.45,1.1,1.75]) for(const x of [3.35,4.85]){ box(1.4,.04,.56,x,D.yo-1.82,F+z,plank,g); box(.35,.05,.08,x,D.yo-1.86,F+z,iron,g); } box(1.1,.03,3,1.6,D.yo-.5,F+3.9,paper,g); stick([1,D.yo-.52,F+2.4],[2.2,D.yo-.52,F+2.4],.05,darkW,g); stick([1,D.yo-.52,F+5.4],[2.2,D.yo-.52,F+5.4],.04,darkW,g); box(.1,.02,1.7,1.6,D.yo-.53,F+4,iron,g);
  // workbench, step and tub in the doma
  box(1.7,4.6,.2,4.75,-4.6,D.zs+2.6,plank,g); for(const x of [4.05,5.45]) for(const y of [-6.7,-2.5]) box(.28,.28,2.5,x,y,D.zs+1.25,darkW,g); stick([2.2,-6.3,D.zs],[2.2,-6.3,D.zs+1.3],.7,pale,g,.8); for(const z of [.25,1]) stick([2.2,-6.3,D.zs+z],[2.2,-6.3,D.zs+z+.08],.79,iron,g); box(3.2,.95,.5,-1.5,D.dm-.95,D.zs+.25,plank,g); }

// ---- cut sheet: every piece laid flat in the stock length it is cut from
let sheet=null, sheetPicks=[], sheetTags=[], mark=null; const isBoard=n=>/^1x/.test(n);
const flat=(m,color)=>{ if(m.skew) m={...m,plane:'y',pts:[[0,0],[m.len,0],[m.len,5.5/12],[0,5.5/12]],a:0,b:.125,axis:'y'}; const g=geo(m,color,true), p=g.attributes.position;
  const X=m.plane==='x'; let ax=m.axis[0]==='d'?[1,m.slope]:m.axis==='z'?[0,1]:m.axis===m.plane?[1,0]:null;
  const e=[m.pts[1][0]-m.pts[0][0],m.pts[1][1]-m.pts[0][1]], el=Math.hypot(...e), h=ax?Math.hypot(...ax):1, U=[],V=[],T=[]; for(let i=0;i<p.count;i++){ const u=X?p.getX(i):p.getY(i), t=X?p.getY(i):p.getX(i), z=p.getZ(i);
    if(ax){ U.push((u*ax[0]+z*ax[1])/h); V.push((-u*ax[1]+z*ax[0])/h); T.push(t); } else { U.push(t); V.push((u*e[0]+z*e[1])/el); T.push((-u*e[1]+z*e[0])/el); } }
  const lo=a=>a.reduce((x,y)=>Math.min(x,y),1e9), hi=a=>a.reduce((x,y)=>Math.max(x,y),-1e9); let v=V,t=T; if(hi(V)-lo(V)<hi(T)-lo(T)-.001){ v=T; t=V; } // widest face up
  const a=lo(U),b=lo(v),c=lo(t); for(let i=0;i<p.count;i++) p.setXYZ(i,U[i]-a,v[i]-b,t[i]-c); return {g,w:hi(v)-b,h:hi(t)-c}; };
function fixWinding(g){ const p=g.attributes.position.array,n=g.attributes.normal; const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(); g.computeVertexNormals();
  // a mirrored lay-down turns triangles inside out: test the signed volume and flip if needed
  let vol=0; for(let i=0;i<p.length;i+=9){ a.fromArray(p,i);b.fromArray(p,i+3);c.fromArray(p,i+6); vol+=a.dot(b.clone().cross(c)); } if(vol<0){ for(const at of Object.values(g.attributes)){ const k=at.itemSize,r=at.array; for(let i=0;i<at.count;i+=3) for(let j=0;j<k;j++){ const q=r[(i+1)*k+j]; r[(i+1)*k+j]=r[(i+2)*k+j]; r[(i+2)*k+j]=q; } } g.computeVertexNormals(); } return g; }
function makeSheet(){ dropSheet(); sheet=new THREE.Group(); scene.add(sheet); seed=23; const rows=[]; T.forEach(r=>{ const d=ACTUAL[r.nom][1]/12, gap=Math.max(.12,d*.22); rows.push({r,d,gap,H:2.3+r.bins.length*(d+gap)}); });
  // split sizes over columns, breaking a long stack when it passes the column height
  const total=rows.reduce((t,x)=>t+x.H,0), asp=stage.clientWidth/stage.clientHeight, cols=Math.max(2,Math.round(Math.sqrt(total*1.12*asp/27))), colH=total/cols*1.06, items=[]; let c=0,y=0;
  rows.forEach(x=>{ let head=0; [...x.r.bins].forEach((b,i)=>{ if(y>0&&y+x.d+(head?0:4)>colH&&c<cols-1){ c++; y=0; head=0; } if(!head){ head=1; if(y) y+=.7; items.push({c,y,head:i?`${x.r.nom}, continued`:`${x.r.nom}: ${Object.entries(x.r.stock).map(([l,n])=>`${n} @ ${l}`).join(', ')} ft`}); y+=1.7; } items.push({c,y,b,x}); y+=x.d+x.gap; }); });
  const H=Math.max(...items.map(i=>i.y))+1.5, Wd=cols*27-3, X0=-Wd/2, Y0=H/2, bulk={}, lab=[], waste=[];
  items.forEach(it=>{ const px=X0+it.c*27, py=Y0-it.y; if(it.head){ const e=document.createElement('div'); e.className='tag head'; e.textContent=it.head; stage.append(e); sheetTags.push({el:e,full:it.head,p:new THREE.Vector3(px,py-.8,0)}); return; }
    const {b,x}=it, th=ACTUAL[x.r.nom][0]/12; let end=0; b.items.forEach(({m,at})=>{ const f=flat(m,st.on.bySize&&SIZE_COLOR[m.nom]||TINT[m.mat]); f.g.translate(px+at,py-x.d,0); (bulk[x.r.nom+'|'+m.mat]??=[]).push([fixWinding(f.g),m]); end=Math.max(end,at+m.len);
      if(!isBoard(m.nom)&&m.len>1) lab.push([`${m.name.replace(/,? (layer|long piece|short piece)$/,'')} ${ftin(m.len)}`,px+at+m.len/2,py-x.d/2,f.h+.02,m.len,x.d]); });
    if(b.size-end>.12){ const g=new THREE.BoxGeometry(b.size-end-.05,x.d,.03); g.translate(px+(b.size+end)/2,py-x.d/2,.015); waste.push(g); } });
  for(const [k,arr] of Object.entries(bulk)){ const [nom,mat]=k.split('|'), tri=[]; arr.forEach(([g],i)=>{ for(let j=0;j<g.attributes.position.count/3;j++) tri.push(i); }); const o=new THREE.Mesh(mergeGeometries(arr.map(a=>a[0])),st.on.bySize?plain:MAT[mat]); o.userData={list:arr.map(a=>a[1]),geos:arr.map(a=>a[0]),tri,nom,base:o.material}; sheet.add(o); sheetPicks.push(o); }
  if(waste.length) sheet.add(new THREE.Mesh(mergeGeometries(waste),new THREE.MeshBasicMaterial({color:'#b9aca4',transparent:true,opacity:.55})));
  // labels drawn into one picture, then placed on the pieces
  const cw=512,ch=48,nc=4,nr=Math.ceil(lab.length/nc), cv=document.createElement('canvas'); cv.width=cw*nc; cv.height=Math.max(64,nr*ch); const q=cv.getContext('2d'); q.font='600 34px "Source Sans 3",sans-serif'; q.textAlign='center'; q.textBaseline='middle';
  const pos=[],uv=[]; lab.forEach(([t,x,y,z,len,d],i)=>{ const cx=i%nc,cy=Math.floor(i/nc), w=Math.min(cw-8,q.measureText(t).width+12); q.fillStyle='#fff'; q.strokeStyle='rgba(30,14,8,.85)'; q.lineWidth=7; q.lineJoin='round'; q.strokeText(t,cx*cw+cw/2,cy*ch+ch/2,cw-8); q.fillText(t,cx*cw+cw/2,cy*ch+ch/2,cw-8);
    let hh=Math.min(d*.95,.62), ww=hh*w/ch; if(ww>len*.94){ hh*=len*.94/ww; ww=len*.94; } const u0=(cx*cw+cw/2-w/2)/cv.width,u1=(cx*cw+cw/2+w/2)/cv.width,v1=1-cy*ch/cv.height,v0=1-(cy+1)*ch/cv.height,a=x-ww/2,b=x+ww/2,c0=y-hh/2,c1=y+hh/2;
    pos.push(a,c0,z,b,c0,z,b,c1,z,a,c0,z,b,c1,z,a,c1,z); uv.push(u0,v0,u1,v0,u1,v1,u0,v0,u1,v1,u0,v1); });
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); const tx=new THREE.CanvasTexture(cv); tx.colorSpace=THREE.SRGBColorSpace; tx.anisotropy=8; const l=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false,toneMapped:false})); l.renderOrder=3; sheet.add(l);
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(900,900),new THREE.MeshBasicMaterial({color:'#efe8e2',toneMapped:false})); fl.position.z=-.05; sheet.add(fl);
  const top=$('views').offsetHeight+34, sh=stage.clientHeight, D=Math.max((H+3)*sh/(sh-top)/(2*Math.tan(17*Math.PI/180)),(Wd+4)/(2*Math.tan(17*Math.PI/180)*asp)); const vh=2*D*Math.tan(17*Math.PI/180), cy=vh*top/sh/2-.5; VIEWS.sheet.cam=[0,cy-D*.02,D]; VIEWS.sheet.t=[0,cy,0]; }
function dropSheet(){ if(!sheet) return; sheet.traverse(o=>{ o.geometry?.dispose(); o.userData.geos?.forEach(g=>g.dispose()); if(o.material?.map&&o.material.map!==wood) o.material.map.dispose(); }); scene.remove(sheet); sheet=null; sheetPicks=[]; sheetTags.forEach(t=>t.el.remove()); sheetTags=[]; mark=null; }
function markPiece(h){ if(mark){ sheet.remove(mark); mark=null; } if(!h) return; const u=h.object.userData; mark=new THREE.Mesh(u.geos[u.tri[h.faceIndex]],hot); mark.position.z=.004; mark.raycast=()=>{}; mark.renderOrder=2; sheet.add(mark); }

// ---- dimensions
function dims(){ tags.forEach(t=>t.el.remove()); tags=[]; dimG=new THREE.Group(); root.add(dimG); const D=C.D, sets={0:[],1:[],2:[]}; let pts; const line=(a,b)=>pts.push(...a,...b);
  const dim=(a,b,off,txt,top=0)=>{ pts=sets[top]; const A=a.map((v,i)=>v+off[i]),B=b.map((v,i)=>v+off[i]); line(A,B); line(a,A.map((v,i)=>v+off[i]*.08)); line(b,B.map((v,i)=>v+off[i]*.08)); const el=document.createElement('div'); el.className='tag'; el.textContent=txt; stage.append(el); tags.push({el,top,p:new THREE.Vector3((A[0]+B[0])/2,(A[1]+B[1])/2,(A[2]+B[2])/2)}); };
  const a=D.xo,b=D.yo,Fz=D.F;
  dim([-a,b,Fz],[a,b,Fz],[0,3.2,0],`${ftin(D.W)} outside`,2); dim([a,b,Fz],[a,-b,Fz],[3.2,0,0],`${ftin(D.L)} outside`,1); dim([-a,-b,0],[a,-b,0],[0,-5,0],`${ftin(D.W)} outside`);
  dim([-a,-b,0],[-a,-b,D.zT],[-5.5,0,0],`${ftin(Math.round(D.zT*12)/12)} to the top of the crossing beams`); dim([0,D.yF,0],[0,D.yF,D.peak],[-13,0,0],`${ftin(Math.round(D.peak*12)/12)} to the top`); dim([D.xE,D.yF,D.eave],[D.xE,-b,D.eave],[2,0,0],`${ftin(Math.round((-b-D.yF)*12)/12)} past the gable`);
  for(const k in sets){ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(sets[k],3)); const l=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:'#4a120f'})); l.userData.k=+k; dimG.add(l); } }

// ---- what is visible
const VIEWS={finished:{n:'Finished',step:ALL,cam:[-22,-32.5,6.4],t:[.3,-.6,10.6]},frame:{n:'Timber frame',step:8,cam:[-22,-30,13],t:[0,-.5,9.3]},crossing:{n:'Crossing beams',step:5,cam:[-15,-20,13.5],t:[0,-.4,6.3]},foot:{n:'Foot of the roof',step:8,cam:[-14.2,-12.6,10.6],t:[-6.1,-6.6,9.1]},back:{n:'Back and side',step:ALL,cam:[24,29,8],t:[0,.5,9]},
  inside:{n:'Inside',step:ALL,cam:[4.4,-6.4,6.3],t:[-.3,3.6,6.6],fov:76},roofin:{n:'Look up',step:ALL,cam:[2.6,-5.6,5.4],t:[-.4,1.2,14],fov:80},veranda:{n:'Veranda',step:ALL,cam:[-14.5,-1.5,5.2],t:[-3,3.6,4.8],fov:46},apart:{n:'Pulled apart',step:ALL,ex:62,cam:[-58,-88,46],t:[0,-1,28]},sheet:{n:'Cut sheet',step:ALL,cam:[0,0,100],t:[0,0,0]},plan:{n:'Floor plan',step:ALL,cam:[0,-.4,60],t:[0,0,4],plan:1}};
let spot=null; const hidden=new Set(), LIFT={footing:0,sill:1,floor:1.9,furn:1.9,posts:2.9,walls:2.9,open:2.9,keta:4.2,hari:5.1,sasu:6.2,gable:6.2,koya:7.4,sheath:8.8,cover:10}, CUT=new THREE.Plane(new THREE.Vector3(0,0,-1),0);
function apply(){ const n=LAYERS.length, onSheet=st.view==='sheet'; root.visible=!onSheet; lamp.visible=['inside','roofin'].includes(st.view); $('pick').classList.toggle('right',onSheet); if(sheet) sheet.visible=onSheet; sheetTags.forEach(t=>t.el.hidden=!onSheet);
  ctl.mouseButtons.LEFT=onSheet?THREE.MOUSE.PAN:THREE.MOUSE.ROTATE; ctl.touches.ONE=onSheet?THREE.TOUCH.PAN:THREE.TOUCH.ROTATE; scene.fog.near=onSheet?2000:75; scene.fog.far=onSheet?4000:260;
  sheetPicks.forEach(o=>o.material=st.find&&o.userData.nom===st.find?hot:o.userData.base); LAYERS.forEach((l,i)=>{ const g=groups[l.id]; g.visible=i<st.step&&!hidden.has(l.id); g.position.z=LIFT[l.id]*st.explode*.055; });
  CUT.constant=C.D.F+3.4; renderer.clippingPlanes=st.view==='plan'?[CUT]:[];
  ground.visible=st.on.ground&&!onSheet; man.visible=st.on.person&&!['plan','sheet','inside','roofin','foot','veranda'].includes(st.view); dimG.visible=st.on.dims; const seen=k=>k===1||(st.view==='plan'?k===2:k===0); tags.forEach(t=>t.el.hidden=onSheet||!st.on.dims||!seen(t.top)); dimG.children.forEach(l=>l.visible=seen(l.userData.k));
  const drawn=!['finished','back','inside','roofin','veranda'].includes(st.view)||st.on.bySize||st.find; lines.forEach(e=>e.visible=!!drawn); picks.forEach(o=>{ if(o.userData.list?.[0].mat==='stud') o.visible=!!drawn||st.step<12; });
  picks.forEach(o=>{ const u=o.userData, nom=u.m?u.m.nom:u.nom; o.material=st.find?(nom===st.find?hot:ghost):(u.m&&u.m===st.sel?hot:u.base); o.castShadow=!st.find||nom===st.find; if(st.find) o.children.forEach(e=>e.visible=nom===st.find); });
  for(const k of ['furn','open','koya','gable']) groups[k].children.forEach(o=>{ if(!picks.includes(o)) o.visible=!st.find; });
  if(spot){ spot.removeFromParent(); spot.geometry.dispose(); spot=null; } if(st.sel&&!onSheet&&!picks.some(o=>o.userData.m===st.sel)){ spot=new THREE.Mesh(geo(st.sel,'#fff'),hot); spot.raycast=()=>{}; groups[st.sel.layer].add(spot); }
  renderer.shadowMap.needsUpdate=true; dirty=true;
  const l=LAYERS[st.step-1]; $('stepn').textContent=`${st.step} of ${n}`; $('steptxt').innerHTML=''; const b=document.createElement('b'); b.textContent=l.name+'. '; b.style.color='var(--ink)'; const w=document.createElement('span'), hv=Math.max(...C.members.filter(m=>m.layer===l.id&&!m.sheet).map(lbs),0); w.className='who'; w.textContent=l.who+(hv?`. Heaviest piece about ${Math.max(1,Math.round(hv))} lb`:''); $('steptxt').append(b,l.step,w);
  $('step').value=st.step; $('explode').value=st.explode; [...$('views').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===st.view));
  document.querySelectorAll('.seg button').forEach(b=>b.setAttribute('aria-pressed',Math.abs(st[b.parentNode.dataset.k]-b.dataset.v)<.01));
  document.querySelectorAll('#layers input').forEach(i=>i.checked=i.dataset.l?!hidden.has(i.dataset.l):st.on[i.dataset.o]);
  document.querySelectorAll('[data-find]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.find===st.find)); }
const lamp=new THREE.PointLight('#ffe9cc',24,0,1.5); lamp.position.set(1.5,-.2,10.5); scene.add(lamp); lamp.visible=false;
let anim=null; const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
function view(k,now){ if(k==='sheet') makeSheet(); const keep=st.view==='sheet'?st.sel:null; const v={...VIEWS[k]}; if(st.pitch>16&&['finished','frame','back'].includes(k)){ v.t=[v.t[0],v.t[1],v.t[2]+1.3]; v.cam=[v.cam[0]*1.13,v.cam[1]*1.13,v.cam[2]]; } st.view=k; st.find=null; st.sel=keep; st.step=v.step; st.explode=v.ex||0; hidden.clear(); (v.hide||[]).forEach(h=>hidden.add(h)); st.on.ground=k!=='apart'; st.on.dims=k==='plan';
  const wide=k==='sheet'||k==='inside'||k==='roofin'?1:Math.max(['finished','frame','back'].includes(k)?1.3:1,(k==='plan'?.95:1.45)/cam.aspect), T=new THREE.Vector3(...v.t), P=new THREE.Vector3(...v.cam).sub(T).multiplyScalar(wide).add(T); if(k!=='plan'&&P.z<1.6) P.z=1.6;
  setFov(v.fov||34); if(now||calm){ cam.position.copy(P); ctl.target.copy(T); } else anim={p0:cam.position.clone(),t0:ctl.target.clone(),P,T,s:performance.now()}; apply(); say(keep); }
const setFov=f=>{ cam.fov=f; cam.updateProjectionMatrix(); };
Object.entries(VIEWS).forEach(([k,v])=>{ const b=document.createElement('button'); b.textContent=v.n; b.dataset.v=k; b.onclick=()=>view(k); $('views').append(b); });
const chk=(txt,a,v)=>{ const l=document.createElement('label'); l.className='c'; const i=document.createElement('input'); i.type='checkbox'; i.dataset[a]=v; i.id='c-'+v; l.append(i,txt); $('layers').append(l);
  i.onchange=()=>{ if(a==='l') i.checked?hidden.delete(v):hidden.add(v); else st.on[v]=i.checked; if(v==='bySize'){ rebuild(); if(st.view==='sheet') view('sheet',true); } else { if(st.view==='sheet'&&v!=='bySize') view('finished'); apply(); } }; };
chk('Dimensions','o','dims'); chk('Color by lumber size','o','bySize'); chk('Ground and trees','o','ground'); chk('Person, 5 ft 9 in','o','person'); LAYERS.forEach(l=>chk(l.name,'l',l.id));
$('step').oninput=e=>{ const n=+e.target.value; if(['sheet','inside','roofin','veranda','plan'].includes(st.view)) view('finished',true); st.step=n; st.view=''; hidden.clear(); st.find=null; if(st.step===1) st.on.ground=false; else st.on.ground=true; apply(); };
$('explode').oninput=e=>{ const n=+e.target.value; if(['sheet','inside','roofin','veranda','plan'].includes(st.view)) view('apart',true); st.explode=n; if(st.explode) st.on.ground=false; apply(); };
document.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>{ const k=b.parentNode.dataset.k; st[k]=+b.dataset.v; st.sel=null; rebuild(); apply(); say(); if(['sheet','inside','roofin'].includes(st.view)) view(st.view,true); });

// ---- picking
function say(m){ const [b,s]=$('pick').children; if(!m){ if(st.view==='sheet'&&!st.find){ b.textContent='Every timber and board, laid out'; s.textContent=stage.clientWidth<600?'Grey is offcut. Click a piece to see what it is.':'Each row is one length to buy, and grey is offcut. Drag to move, scroll to zoom, click a piece, then pick a view to see where it goes.'; return; }
  b.textContent=st.find?`${st.find} pieces highlighted`:'Click any timber'; s.textContent=st.find?'Press the size again, or choose a view, to clear it.':'You get its size, length and weight. Drag to turn, scroll to zoom.'; return; }
  b.textContent=m.name; if(m.sheet){ s.textContent=m.nom==='Concrete'?`${(volume(m)/27).toFixed(2)} cubic yards of ${m.nom.toLowerCase()}`:'Counted under Also needed.'; return; }
  const same=C.members.filter(o=>o.name===m.name&&o.nom===m.nom).length, a=ACTUAL[m.nom]; s.textContent=`${m.nom} (really ${a[0]} x ${a[1]} in), cut ${ftin(m.len)}, about ${Math.max(1,Math.round(lbs(m)))} lb. ${same} in all with this name.`; }
const ray=new THREE.Raycaster(); let down;
renderer.domElement.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);
renderer.domElement.addEventListener('pointerup',e=>{ if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5) return; const r=renderer.domElement.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),cam); if(st.view==='sheet'){ const h=ray.intersectObjects(sheetPicks,false)[0], m=h&&h.object.userData.list[h.object.userData.tri[h.faceIndex]]; markPiece(h); st.sel=m||null; dirty=true; say(m); return; }
  const h=ray.intersectObjects(picks.filter(o=>o.parent.visible),false)[0];
  st.find=null; if(!h){ st.sel=null; apply(); say(); return; } const u=h.object.userData, m=u.m||u.list[u.tri[h.faceIndex]]; st.sel=m; apply(); say(m); });

// ---- figures
let T,K;
function figures(){ const D=C.D; T=takeoff(C.members); K=checks(C); const bf=T.reduce((t,r)=>t+r.bf,0), el=(p,t,txt,c)=>{const e=document.createElement(t); if(txt!=null) e.textContent=txt; if(c) e.className=c; p.append(e); return e;};
  $('sub').textContent='A one-room Japanese farmhouse in the steep gassho style of Shirakawa-go, with an earth-floored entry, a tatami room and a veranda. Made from lumberyard sizes.';
  const fig=(box,rows)=>{ box.textContent=''; rows.forEach(([a,b])=>{ const d=el(box,'div'); el(d,'b',a); el(d,'span',b); }); };
  const all=C.members.filter(m=>!m.sheet), hv=Math.max(...all.map(lbs)), sasu=C.members.find(m=>m.layer==='sasu'), hari=C.members.find(m=>m.layer==='hari'), up=Math.max(...all.filter(m=>m.layer!=='sill').map(lbs)), F2=f=>fmt(Math.round(f)), set=(k,v)=>document.querySelectorAll(`[data-f=${k}]`).forEach(e=>e.textContent=v);
  fig($('facts'),[[fmt(D.gross),'sq ft to the outside of the posts'],[Math.round(D.deg)+'°','roof slope'],[ftin(Math.round(D.peak*12)/12),'ground to the top']]);
  const big=T.filter(r=>/^[468]x/.test(r.nom)).reduce((t,r)=>t+r.bf,0);
  fig($('totals'),[[fmt(big),'board feet of timber, 4x4 and up'],[fmt(bf-big),'board feet of smaller lumber'],[(D.concrete/27).toFixed(1),'cubic yards of concrete'],[fmt(hv)+' lb','heaviest piece, a sill'],[fmt(up)+' lb','heaviest piece you lift']]);
  for(const [k,v] of Object.entries({gross:D.gross.toFixed(0),roofplan:fmt(D.roofPlan),peak:ftin(Math.round(D.peak*12)/12),sasu:F2(lbs(sasu)),hari:F2(lbs(hari)),thrust:F2(D.thrust/10)*10,deg:Math.round(D.deg),dead:F2(D.dead),wt:fmt(Math.round(D.wt/100)*100),room:F2(D.room),ver:F2(D.veranda),doma:F2(D.domaA),floorh:ftin(Math.round(D.F*12)/12)})) set(k,typeof v==='number'?fmt(v):v);
  const tb=$('lumber'); tb.textContent=''; T.forEach(r=>{ const tr=el(tb,'tr'), a=el(tr,'td'), b=el(a,'button'); const sw=el(b,'span',null,'sw'); sw.style.background=SIZE_COLOR[r.nom]; b.append(r.nom); b.dataset.find=r.nom; b.setAttribute('aria-pressed','false');
    b.onclick=()=>{ st.sel=null; const f=st.find===r.nom?null:r.nom; if(['inside','plan'].includes(st.view)) view('finished'); st.find=f; if(st.find&&st.view!=='sheet'){ st.step=ALL; hidden.clear(); } apply(); say(); $('app').scrollIntoView({behavior:calm?'auto':'smooth'}); };
    el(tr,'td',Object.entries(r.stock).map(([l,n])=>`${n} at ${l} ft`).join(', ')); el(tr,'td',fmt(r.count),'n'); el(tr,'td',fmt(r.heavy)+' lb','n wide'); el(tr,'td',fmt(r.bf),'n');
    el(tr,'td',Object.entries(r.parts).map(([n,p])=>`${n} ${p.n} (${p.hi-p.lo<.06?p.hi.toFixed(1):p.lo.toFixed(1)+' to '+p.hi.toFixed(1)})`).join(', '),'wide'); });
  const ot=$('other'); ot.textContent=''; const ar=(nom,re=/./)=>C.members.filter(m=>m.nom===nom&&re.test(m.name)).reduce((t,m)=>t+(m.area||0),0), sh=a=>Math.ceil(a*1.12/32);
  [`${(D.concrete/27).toFixed(1)} cubic yards of concrete for pads, piers and the doma slab, with brown pigment for the slab. Add rebar to an engineer's layout`,`${D.npier} flat cap stones about 16 in across, and ${D.nstone-D.npier} smaller ones, drilled for steel dowels`,`Straps, anchor bolts and hold-downs from the posts and sills to the piers, sized by an engineer`,
   `${sh(ar('Plywood',/1\/2|Eave|Band/))} sheets of 1/2 in plywood, 4 x 8 ft, for the roof, walls and gables, and ${sh(ar('Plywood',/3\/4/))} of 3/4 in tongue-and-groove plywood for the floor`,
   D.thatch?`Synthetic reed thatch with a Class A fire rating for ${fmt(D.roofA*1.05)} sq ft, with its edge and ridge pieces and the underlayment the maker asks for`:`Standing seam metal for ${fmt(D.roofA*1.05)} sq ft, in panels about ${ftin(Math.ceil((D.xe+.1)*D.q*12)/12)} long, with ridge cap, snow guards over the door side and high-temperature underlayment`,
   `Clay or lime plaster over cement board for ${fmt(Math.round(D.plasA/10)*10)} sq ft of wall, counting both faces`,`About ${fmt(D.lash.length*12)} ft of 3/8 in natural or manila-look rope for ${D.lash.length} lashings, and a structural screw under each`,'Steel pins for the sasu feet and laps, 3/4 in, and bolts for the roof ties','Oak for the nuki wedges','Three stock windows, 30 x 36 in, and two 36 x 36 in fixed panes with frosted film for the gables','Four shoji about 2 ft 2 in x 6 ft. Use polycarbonate panels in place of paper if you want them to last outdoors','A barn-door rail and rollers, and planks for a door about 3 ft 3 in wide','Four full tatami mats and frames for the sand hearth. Have the mats cut to fit: the room is about 8 ft 6 in square','Joist hangers, framing anchors and structural screws','Dark stain for the posts and boards, and gravel for the drip line under the eaves'
].forEach(t=>el(ot,'li',t));
  const pt=$('patterns'); pt.textContent=''; T.filter(r=>!isBoard(r.nom)).forEach(r=>{ const sec=el(pt,'section'); el(sec,'h3',r.nom); const seen=new Map(); r.bins.forEach(b=>{ const k=b.size+'|'+b.items.map(i=>i.m.name+i.m.len.toFixed(2)).join('|'); seen.has(k)?seen.get(k).n++:seen.set(k,{b,n:1}); });
    seen.forEach(({b,n})=>{ const d=el(sec,'div',null,'pat'); el(d,'b',`${n} at ${b.size} ft`); const bar=el(d,'div',null,'stock'); bar.style.width=b.size/22*100+'%'; b.items.forEach(({m})=>{ const c=el(bar,'span',ftin(m.len)); c.style.width=m.len/b.size*100+'%'; c.title=`${m.name}, ${ftin(m.len)}`; });
      const g=new Map(); b.items.forEach(({m})=>{ const k=`${m.name}, ${ftin(m.len)}`; g.set(k,(g.get(k)||0)+1); }); el(d,'small',[...g].map(([k,c])=>c>1?`${c} of ${k}`:k).join('; ')); }); });
  const cb=$('checks'); cb.textContent=''; K.list.forEach(k=>{ const d=el(cb,'div',null,'meter'), a=el(d,'div'); el(a,'b',k.name); el(a,'small',k.how); const bar=el(d,'div',null,'bar'), i=el(bar,'i'); i.style.width=Math.min(100,k.r*100)+'%'; if(k.r>.9) i.className='hot'; const f=v=>k.unit==='in'?v.toFixed(2):fmt(v); const c=el(d,'div'); el(c,'b',Math.round(k.r*100)+'%'+(k.r>1?', over the limit':'')); el(c,'small',`${f(k.use)} of ${f(k.lim)} ${k.unit}`); }); }
const csv=()=>{ const q=s=>`"${String(s).replace(/"/g,'""')}"`, rows=[['Size','Part','Pieces','Shortest cut (ft)','Longest cut (ft)','Buy this size as','Board feet to buy']]; T.forEach(r=>Object.entries(r.parts).forEach(([n,p],i)=>rows.push([r.nom,n,p.n,p.lo.toFixed(2),p.hi.toFixed(2),i?'':Object.entries(r.stock).map(([l,k])=>`${k} at ${l} ft`).join('; '),i?'':Math.round(r.bf)]))); return rows.map(r=>r.map(q).join(',')).join('\n'); };
const msg=t=>{ $('msg').textContent=t; };
$('csv').onclick=()=>navigator.clipboard.writeText(csv()).then(()=>msg('Copied. Paste it into a spreadsheet.'),()=>msg('Your browser blocked copying.'));
export function stl(){ const t=[]; root.updateMatrixWorld(true); C.members.forEach(m=>{ const p=geo(m,'#fff').attributes.position.array; t.push(p); }); const n=t.reduce((a,p)=>a+p.length/9,0), d=new DataView(new ArrayBuffer(84+n*50)); d.setUint32(80,n,true); let o=84; t.forEach(p=>{ for(let i=0;i<p.length;i+=9){ o+=12; for(let j=0;j<9;j++){ d.setFloat32(o,p[i+j]*12,true); o+=4; } o+=2; } }); return d.buffer; }
{ const go=(id,f,data)=>{ $(id).hidden=false; $(id).onclick=()=>{ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([data()])); a.download=f; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),5000); msg('Saved.'); }; }; go('csvdl','minka-cut-list.csv',csv); go('stl','minka-model.stl',stl); }

// ---- loop: draws only when something changed
let dirty=true; ctl.addEventListener('change',()=>dirty=true);
new ResizeObserver(()=>{ const w=stage.clientWidth,h=stage.clientHeight; renderer.setSize(w,h,false); cam.aspect=w/h; cam.updateProjectionMatrix(); dirty=true; }).observe(stage);
const v=new THREE.Vector3();
function frame(now){ requestAnimationFrame(frame); if(anim){ const k=Math.min(1,(now-anim.s)/900), e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2; cam.position.lerpVectors(anim.p0,anim.P,e); ctl.target.lerpVectors(anim.t0,anim.T,e); if(k===1) anim=null; dirty=true; }
  ctl.update(); if(cam.position.z<.8&&st.on.ground&&st.view!=='sheet'){ cam.position.z=.8; } if(!dirty) return; dirty=false; renderer.render(scene,cam);
  if(st.view==='sheet'){ const ft=stage.clientHeight/(2*Math.tan(17*Math.PI/180)*Math.max(1,cam.position.z)); sheetTags.forEach(t=>{ const x=ft*26<t.full.length*7.4?t.full.split(':')[0].split(',')[0]:t.full; if(t.el.textContent!==x) t.el.textContent=x; v.copy(t.p).project(cam); t.el.style.transform=`translate(${(v.x+1)/2*stage.clientWidth}px,${(1-v.y)/2*stage.clientHeight}px) translate(0,-50%)`; }); }
  if(st.on.dims) tags.forEach(t=>{ v.copy(t.p).project(cam); t.el.style.transform=`translate(${(v.x+1)/2*stage.clientWidth}px,${(1-v.y)/2*stage.clientHeight}px) translate(-50%,-50%)`; }); }
renderer.domElement.addEventListener('pointerdown',()=>anim=null);
cam.aspect=stage.clientWidth/stage.clientHeight; rebuild(); view('finished',true); requestAnimationFrame(frame);
window.cabin={view,st,rebuild,get C(){return C},stl,csv};
// Costs: shared prices in ../prices, this design's extras in costs.js. The page still works if they don't load.
{ let cost; const say0=say, figures0=figures;
  say=m=>{ say0(m); const t=m?cost?.piece(m):st.find&&cost?.size(st.find); if(t) $('pick').children[1].append(t); };
  figures=()=>{ figures0(); cost?.update(); };
  Promise.all([import('../prices/pricing.js'),import('./costs.js')]).then(async([p,{extras}])=>{ cost=await p.mount($('costs'),$('costfact'),document.title,()=>({T,extras:extras(C)})); })
    .catch(e=>{ console.warn(e); $('costs').hidden=$('costfact').hidden=true; }); }
