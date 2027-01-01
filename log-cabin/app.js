import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {build,takeoff,checks,volume,lbs,LAYERS,ACTUAL,isLog} from './cabin.js';

const $=i=>document.getElementById(i), stage=$('stage'), fmt=n=>Math.round(n).toLocaleString('en-US');
const ftin=f=>{let i=Math.round(f*12*4)/4;const a=Math.floor(i/12);i-=a*12;const w=Math.floor(i),r={0:'',.25:' 1/4',.5:' 1/2',.75:' 3/4'}[i-w];return ((a?a+' ft ':'')+((w||r||!a)?`${w||!r?w:''}${r}`.trim()+' in':'')).trim();};
const SIZE_COLOR={'12 in log':'#b3261e','10 in log':'#e0701a','8 in log':'#1f6fb2','5 in pole':'#c2387e','3 in pole':'#5bb0c9','2x8':'#7b3f98','2x6':'#d9a800','1x6':'#5a9e2f'};
const ALL=LAYERS.length, st={sod:1,fire:0,step:ALL,explode:0,view:'finished',on:{ground:true,dims:false,person:true,bySize:false},find:null};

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
const MAT={}; for(const [k,rough] of Object.entries({log:.85,pole:.85,timber:.8,deck:.85,ply:.9,trim:.85,edge:.9,shake:.95})) MAT[k]=new THREE.MeshStandardMaterial({map:wood,bumpMap:wood,bumpScale:.7,vertexColors:true,roughness:rough});
MAT.metal=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.35});
MAT.rubber=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95}); MAT.sod=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}); MAT.mortar=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1});
MAT.concrete=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1});
const plain=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8});
const hot=new THREE.MeshStandardMaterial({color:'#f0a515',emissive:'#a85c00',emissiveIntensity:.5,roughness:.6,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
const ghost=new THREE.MeshStandardMaterial({color:'#e8e2dc',transparent:true,opacity:.13,depthWrite:false,roughness:1});
const TINT={log:'#c2a47e',pole:'#c6a981',timber:'#bd9364',deck:'#c79a66',ply:'#cfa970',trim:'#a98258',edge:'#8d8172',shake:'#9a7a5a',sod:'#6b6a35',rubber:'#3b3b3d',mortar:'#8f897f',metal:'#9aa1a3',concrete:'#a5a39d'};

// Round log: rings along the centre line, each vertex passed through the piece's own fix(), which carves grooves, notches and sloped ends.
function logGeo(m,color){ const S=m.seg||22, A=new THREE.Vector3(...m.p1).sub(new THREE.Vector3(...m.p0)), L=A.length(); A.normalize(); const up=new THREE.Vector3(0,0,1), side=new THREE.Vector3().crossVectors(up,A).normalize(), nz=new THREE.Vector3().crossVectors(A,side);
  let ts=[0,1,...(m.rings||[])].filter(t=>t>=0&&t<=1); const k=m.hew?Math.ceil(L/.8):1; for(let i=1;i<k;i++) ts.push(i/k); ts=[...new Set(ts.map(t=>+t.toFixed(5)))].sort((a,b)=>a-b);
  const pos=[],nor=[],uv=[],col=[],n=ts.length,V=[],ph=rnd()*6,o1=rnd(),o2=rnd(), base=new THREE.Color(color).multiplyScalar(.8+rnd()*.36), endc=base.clone().multiplyScalar(.84), C=new THREE.Vector3(...m.p0);
  base.offsetHSL((rnd()-.5)*.012,(rnd()-.5)*.1,0);
  ts.forEach(t=>{ const row=[]; for(let j=0;j<S;j++){ const a=j/S*2*Math.PI, w=m.hew?1+.014*Math.sin(t*L*1.7+ph+2*a)+.01*Math.sin(t*L*4.1+a*3+ph):1, r=(m.r0+(m.r1-m.r0)*t)*w; let v=[0,1,2].map(i=>C.getComponent(i)+A.getComponent(i)*t*L+r*(Math.cos(a)*side.getComponent(i)+Math.sin(a)*nz.getComponent(i))); if(m.fix) v=m.fix(v); row.push(new THREE.Vector3(...v)); } V.push(row); });
  const NN=V.map(r=>r.map(()=>new THREE.Vector3())), e1=new THREE.Vector3(),e2=new THREE.Vector3(),q=(i,j)=>V[i][(j+S)%S];
  for(let i=0;i<n-1;i++) for(let j=0;j<S;j++) for(const [a,b,c] of [[[i,j],[i+1,j],[i+1,j+1]],[[i,j],[i+1,j+1],[i,j+1]]]){ e1.subVectors(q(...b),q(...a)); e2.subVectors(q(...c),q(...a)); const f=e2.cross(e1).clone(); for(const [x,y] of [a,b,c]) NN[x][(y+S)%S].add(f); }
  NN.forEach(r=>r.forEach(v=>v.normalize()));
  const put=(i,j,c,N)=>{ const v=q(i,j), m2=N||NN[i][(j+S)%S]; pos.push(v.x,v.y,v.z); nor.push(m2.x,m2.y,m2.z); uv.push(ts[i]*L/7+o1,j/S*1.3+o2); col.push(c.r,c.g,c.b); };
  for(let i=0;i<n-1;i++) for(let j=0;j<S;j++) for(const [x,y] of [[i,j],[i+1,j+1],[i+1,j],[i,j],[i,j+1],[i+1,j+1]]) put(x,y,base);
  for(const i of [0,n-1]){ const N=A.clone().multiplyScalar(i?1:-1), ctr=V[i].reduce((a,v)=>a.add(v),new THREE.Vector3()).divideScalar(S), rim=m.mat==='pole'?endc:endc.clone().multiplyScalar(.82), core=endc.clone().multiplyScalar(1.18); for(let j=0;j<S;j++){ const t=i?[j,j+1]:[j+1,j]; const p=q(i,t[0]),r=q(i,t[1]); for(const [v,c] of [[ctr,core],[p,rim],[r,rim]]){ pos.push(v.x,v.y,v.z); nor.push(N.x,N.y,N.z); uv.push(v.x*.3+v.y*.3+o1,v.z*.3+o2); col.push(c.r,c.g,c.b); } } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); return g; }
// Prism with grain running along the member, darker or lighter end grain, slight colour change per piece.
function geo(m,color,bare){ if(m.log) return logGeo(m,color); const pos=[],nor=[],uv=[],col=[], P=m.pts, n=P.length, X=m.plane==='x';
  const fl=(t,z)=>m.ka||m.kb?t+(t===m.a?-(m.ka||0):(m.kb||0))*(m.zt-z):t, mid=(m.a+m.b)/2, v3=([u,z,k],t)=>{ if(k){ u+=k*(t-mid); z+=k*(t-mid)*m.slope; } return X?[u,fl(t,z),z]:[fl(t,z),u,z]; }, tri=(...v)=>v.forEach(p=>pos.push(...p));
  const ccw=THREE.ShapeUtils.area(P.map(p=>new THREE.Vector2(...p)))>0, Q=ccw?P:[...P].reverse(), V=Q.map(p=>new THREE.Vector2(...p));
  const faces=THREE.ShapeUtils.triangulateShape(V,[]);
  // (u,z) with u=x, extruded along y: x cross z = -y
  faces.forEach(([a,b,c])=>{ const A=X?m.a:m.b,B=X?m.b:m.a; tri(v3(Q[a],A),v3(Q[b],A),v3(Q[c],A)); tri(v3(Q[c],B),v3(Q[b],B),v3(Q[a],B)); });
  for(let i=0;i<n;i++){ const p=Q[i],r=Q[(i+1)%n],A=X?m.a:m.b,B=X?m.b:m.a; tri(v3(p,A),v3(p,B),v3(r,B)); tri(v3(p,A),v3(r,B),v3(r,A)); }
  let ax; if(m.axis[0]==='d'){ const h=Math.hypot(1,m.slope); ax=X?[1/h,0,m.slope/h]:[0,1/h,m.slope/h]; } else ax={x:[1,0,0],y:[0,1,0],z:[0,0,1]}[m.axis];
  const o1=rnd(),o2=rnd(), flatC=['ply','sod','rubber','mortar'].includes(m.mat), base=new THREE.Color(color).multiplyScalar(flatC?1:.84+rnd()*.32), endc=base.clone().multiplyScalar(m.mat==='concrete'||flatC?1:.72);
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
  const trees=[]; let guard=0; while(trees.length<300&&guard++<4000){ const a=rnd()*Math.PI*2, r=36+Math.pow(rnd(),.9)*150, x=Math.cos(a)*r,y=Math.sin(a)*r; if(y<-6&&r<80) continue; if(y<-20&&Math.abs(x-y*.55)<30) continue; trees.push([x,y]); }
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
const cache=()=>build({sod:+st.sod,fire:+st.fire});
function rebuild(){
  if(root){ scene.remove(root); root.traverse(o=>o.geometry?.dispose()); }
  seed=11; C=cache(); root=new THREE.Group(); scene.add(root); groups={}; picks=[]; lines=[];
  for(const l of LAYERS){ const g=groups[l.id]=new THREE.Group(); g.userData.id=l.id; root.add(g); } root.add(groups.fire=new THREE.Group());
  const bulk={}, lp=new THREE.LineBasicMaterial({color:'#1b0e09',transparent:true,opacity:.55});
  C.members.forEach(m=>{ const color=st.on.bySize&&SIZE_COLOR[m.nom]||TINT[m.mat];
    if(m.board||m.mat==='stud'){ (bulk[m.layer+'|'+m.nom+'|'+m.mat]??=[]).push([geo(m,color),m]); return; }
    const o=new THREE.Mesh(geo(m,color),st.on.bySize?plain:MAT[m.mat]); o.userData={m,base:o.material}; o.castShadow=m.mat!=='glaze'; o.receiveShadow=true; groups[m.layer].add(o); picks.push(o);
    const e=new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry,30),lp); e.raycast=()=>{}; o.add(e); lines.push(e); });
  for(const [k,arr] of Object.entries(bulk)){ const [lay,nom,mat]=k.split('|'), tri=[]; arr.forEach(([g,m],i)=>{ for(let j=0;j<g.attributes.position.count/3;j++) tri.push(i); });
    const o=new THREE.Mesh(mergeGeometries(arr.map(a=>a[0])),st.on.bySize?plain:MAT[mat]); arr.forEach(a=>a[0].dispose()); o.userData={list:arr.map(a=>a[1]),tri,nom,base:o.material}; o.castShadow=o.receiveShadow=true; groups[lay].add(o); picks.push(o); }
  trim(); stones(); turf(); furniture(); dims(); apply(); figures(); }

function box(w,d,h,x,y,z,mat,g){ const o=new THREE.Mesh(new THREE.BoxGeometry(w,d,h),mat); o.position.set(x,y,z); o.castShadow=o.receiveShadow=true; o.raycast=()=>{}; o.userData.trim=1; g.add(o); return o; }
const glass=new THREE.MeshStandardMaterial({color:'#9fc0cc',roughness:.08,metalness:.2,transparent:true,opacity:.3,depthWrite:false}), iron=new THREE.MeshStandardMaterial({color:'#2b2624',roughness:.5,metalness:.6}), plank=new THREE.MeshStandardMaterial({color:'#b98d5e',map:wood,bumpMap:wood,bumpScale:.7,roughness:.85}), pale=new THREE.MeshStandardMaterial({color:'#d9b988',map:wood,roughness:.85}), cloth=new THREE.MeshStandardMaterial({color:'#7a3b2e',roughness:1}), soot=new THREE.MeshStandardMaterial({color:'#1d1a18',roughness:1}), paper=new THREE.MeshStandardMaterial({color:'#efe6cf',roughness:1});
// a plain round stick between two points, for furniture, bars and hinges
function stick(a,b,r,mat,g,r2){ const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A), o=new THREE.Mesh(new THREE.CylinderGeometry(r2??r,r,d.length(),12),mat); o.position.copy(A).add(B).multiplyScalar(.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()); o.castShadow=o.receiveShadow=true; o.raycast=()=>{}; g.add(o); return o; }
function trim(){ const g=groups.open, D=C.D;
  for(const w of C.wins){ const x=w.at, mu=(w.a+w.b)/2, mz=(w.lo+w.hi)/2, W=w.b-w.a, H=w.hi-w.lo, f=.12, gl=box(.02,W,H,x,mu,mz,glass,g); gl.castShadow=false; for(const u of [w.a+f/2,w.b-f/2]) box(.14,f,H,x,u,mz,pale,g); for(const z of [w.lo+f/2,w.hi-f/2]) box(.14,W,f,x,mu,z,pale,g); if(w.name==='Big window') box(.1,.07,H,x,mu,mz,pale,g);
    if(w.name==='Side window') for(let i=0;i<6;i++) stick([x-.44,w.a+.1+i*(W-.2)/5,w.lo-.25],[x-.44,w.a+.1+i*(W-.2)/5,w.hi+.25],.045,plank,g); }
  // Dutch door: two plank leaves on wooden hinges. The top one stands open
  const d=D.door, y=d.at-.22, a=d.a+.03, b=d.b-.03, mid=d.lo+(d.hi-d.lo)*.52, leaf=(z0,z1,ang)=>{ const l=new THREE.Group(); l.position.set(a,y-.1,0); l.rotation.z=ang; g.add(l); const w=b-a; for(let i=0;i<4;i++) box(w/4-.05,.12,z1-z0,w/8+i*w/4,.06,(z0+z1)/2,plank,l); for(const z of [z0+.35,z1-.35]){ box(w*.86,.1,.3,w*.45,-.05,z,pale,l); stick([-.02,-.06,z-.22],[-.02,-.06,z+.22],.09,pale,l); } return l; };
  leaf(d.lo+.04,mid-.015,0); const top=leaf(mid+.015,d.hi-.04,-2.05); box(.1,.16,.55,b-a-.3,-.14,mid+.6,pale,top); box(.5,.09,.13,b-.28,y-.17,mid-.25,pale,g);
  // hanging rack by the door, as in the photos
  const rx=3.0, ry=-D.yo-.28; for(const z of [5.5,6.35,7.2]) for(const q of [-.34,.34]) stick([rx-.65,ry+q*.5,z],[rx+.65,ry+q*.5,z],.035,plank,g); for(let i=0;i<8;i++) stick([rx-.6+i*.17,ry-.19,5.4],[rx-.6+i*.17,ry-.19,7.3],.03,plank,g); box(1.25,.45,.05,rx,ry,5.5,plank,g); stick([rx,ry,7.2],[rx,ry,8],.02,iron,g); }
// loose round stones: squashed, bumpy balls, many copies
const pebble=(()=>{ const g=new THREE.IcosahedronGeometry(1,2), p=g.attributes.position; for(let i=0;i<p.count;i++){ const x=p.getX(i),y=p.getY(i),z=p.getZ(i), k=1+.09*Math.sin(x*3+1)+.08*Math.sin(y*4)+.07*Math.cos(z*3.4); p.setXYZ(i,x*k,y*k,z*k); } g.computeVertexNormals(); return g; })();
function rocks(list,g){ const im=new THREE.InstancedMesh(pebble,new THREE.MeshStandardMaterial({roughness:.9}),list.length), o=new THREE.Object3D(), pal=['#8c8f8e','#6f7678','#a29a8c','#7d7468','#5f6a70','#b0aba0','#8a7f78']; list.forEach(([x,y,z,a,b,c],i)=>{ o.position.set(x,y,z); o.scale.set(a,b,c); o.rotation.set((rnd()-.5)*.5,(rnd()-.5)*.5,(rnd()-.5)*.5); o.updateMatrix(); im.setMatrixAt(i,o.matrix); im.setColorAt(i,new THREE.Color(pal[rnd()*pal.length|0]).multiplyScalar(.8+rnd()*.4)); }); im.castShadow=im.receiveShadow=true; im.raycast=()=>{}; g.add(im); return im; }
function stones(){ const D=C.D, sk=[]; const run=(f,len)=>{ for(let row=0;row<4;row++){ let u=-len/2; while(u<len/2){ const w=.16+rnd()*.17; sk.push([...f(u+w),.1+row*.25+rnd()*.05,w*1.1,w*1.1,.14+rnd()*.05]); u+=w*1.85; } } };
  for(const g of [-1,1]){ run(u=>[g*D.xw,u],2*D.yo-.2); if(!(st.fire&&g>0)) run(u=>[u,g*D.yw],2*D.xo-.2); } rocks(sk,groups.step);
  if(!st.fire) return; const g=groups.fire, S=C.members.filter(m=>m.layer==='fire'&&m.name!=='Fireplace footing'), list=[]; S.forEach(m=>{ const [x0,z0]=m.pts[0],[x1,z1]=m.pts[2], X=[Math.min(x0,x1),Math.max(x0,x1)], faces=[['y',m.b,1],['x',X[0],-1],['x',X[1],1]]; if(m.a<D.yo) faces.push(['y',m.a,-1]); faces.forEach(([ax,at,sg])=>{ const [lo,hi]=ax==='y'?X:[m.a,m.b]; for(let z=Math.max(z0,0)+.13;z<z1;z+=.27){ let u=lo; while(u<hi){ const w=.15+rnd()*.15; const c=Math.min(u+w,hi-.06); list.push(ax==='y'?[c,at-sg*.03,z+(rnd()-.5)*.06,w*1.05,.15,.14+rnd()*.04]:[at-sg*.03,c,z+(rnd()-.5)*.06,.15,w*1.05,.14+rnd()*.04]); u+=w*1.85; } } }); }); rocks(list,g);
  const F=D.F, yi=D.yw-D.r-.25; box(2.4,.05,2.3,0,D.yo+.88,F+1.2,soot,g); box(5,.75,.28,0,yi-.15,F+2.75,plank,g); box(4.6,1.1,.16,0,yi-.5,F+.06,MAT.mortar.clone(),g).material.vertexColors=false; for(const [a,b,z] of [[-.7,.7,.25],[-.6,.75,.3],[-.5,.5,.5]]) stick([a,D.yw+.2+z*.6,F+z],[b,D.yw+.25,F+z+.05],.12,plank,g); const pipe=stick([0,D.yo+.95,D.zr+2.9],[0,D.yo+.95,D.zr+4],.32,iron,g); }
// moss and grass on the sod roof
function turf(){ if(!st.sod) return; const D=C.D, blade=new THREE.ConeGeometry(.035,1,3,1); blade.rotateX(Math.PI/2); blade.translate(0,0,.5); const N=9000, im=new THREE.InstancedMesh(blade,new THREE.MeshStandardMaterial({roughness:1}),N), lump=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshStandardMaterial({roughness:1}),1500), o=new THREE.Object3D(), A=[...'0123'].map(i=>new THREE.Color(['#8f8a48','#6f7c36','#b3a267','#55692f'][i]));
  const spot=()=>{ let g,x,y; do{ g=rnd()<.5?-1:1; x=rnd()*(D.xe-.35); y=D.yF+.1+rnd()*(D.yB-D.yF-.2); }while(st.fire&&x<1.9&&y>D.yo-.1); return [g,x,y,D.peak-D.s*x]; }; const patch=(x,y)=>Math.sin(x*1.1+y*.7)+Math.sin(y*1.3-x*.5+2);
  for(let i=0;i<N;i++){ const [g,x,y,z]=spot(); o.position.set(g*x,y,z-.04); const h=.12+rnd()*rnd()*.42; o.scale.set(1,1,h); o.rotation.set((rnd()-.5)*.9,(rnd()-.5)*.9+g*.35,rnd()*6); o.updateMatrix(); im.setMatrixAt(i,o.matrix); im.setColorAt(i,A[Math.min(3,Math.max(0,Math.round(patch(x*g,y)+1.2+rnd()*1.3-.4)))]); }
  for(let i=0;i<1500;i++){ const [g,x,y,z]=spot(), r=.1+rnd()*.2; o.position.set(g*x,y,z-.03); o.scale.set(r,r,r*.38); o.rotation.set(0,g*Math.atan(D.s),rnd()*6); o.updateMatrix(); lump.setMatrixAt(i,o.matrix); lump.setColorAt(i,A[Math.min(3,Math.max(0,Math.round(patch(x*g,y)+1.2+rnd())))].clone().multiplyScalar(.8+rnd()*.25)); }
  for(const m of [im,lump]){ m.raycast=()=>{}; m.receiveShadow=true; groups.sod.add(m); } }
function furniture(){ const g=groups.furn, D=C.D, F=D.F, X=D.xw-D.r-.05, Y=D.yw-D.r-.05;
  const slabTable=(x,y,z0,h,len,w,ang)=>{ const t=new THREE.Group(); t.position.set(x,y,z0); t.rotation.z=ang; g.add(t); const o=new THREE.Mesh(new THREE.CylinderGeometry(.5,.53,.2,18),plank); o.rotation.x=Math.PI/2; o.scale.set(len,1,w); o.position.z=h; o.castShadow=o.receiveShadow=true; o.raycast=()=>{}; t.add(o); for(const a of [-1,1]) for(const b of [-1,1]) stick([a*len*.44,b*w*.42,0],[a*len*.26,b*w*.22,h-.08],.085,plank,t); stick([-len*.36,-w*.3,h*.4],[len*.36,-w*.3,h*.4],.05,plank,t); };
  slabTable(-3.3,-D.yo-1.5,0,2.5,2.6,1.3,.05); slabTable(4.1,-D.yo-1.35,0,2.5,2.2,1.2,-.1);
  // writing table under the big window, with a stool
  box(2.1,4.2,.13,X-1.05,.8,F+2.15,plank,g); for(const x of [X-1.95,X-.2]) for(const y of [-1.05,2.65]) stick([x,y,F],[x,y,F+2.1],.1,pale,g); slabTable(X-2.9,.7,F,1.45,1.15,1.1,.4); box(.75,1.0,.04,X-1.2,.6,F+2.24,paper,g); stick([X-.6,2.0,F+2.2],[X-.6,2.0,F+2.75],.13,iron,g);
  // bench where the bunk was, along the back of the left wall
  const by=Y-3.2; for(const x of [-X+.15,-X+2.35]) for(const y of [by-3,by+3]) stick([x,y,F],[x,y,F+1.5],.14,pale,g); stick([-X+2.4,by-3.15,F+1.3],[-X+2.4,by+3.15,F+1.3],.15,pale,g); box(2.3,6.1,.1,-X+1.2,by,F+1.36,plank,g); box(2.2,5.9,.3,-X+1.2,by,F+1.56,cloth,g);
  // shelves and a low cupboard by the door
  for(const z of [2.9,4.0]){ box(.75,2.6,.09,-X+.4,-1.0,F+z,plank,g); for(const y of [-2.1,.1]) stick([-X+.1,y,F+z-.45],[-X+.65,y,F+z-.05],.05,pale,g); for(let i=0;i<5;i++) stick([-X+.4,-2+i*.48,F+z+.05],[-X+.4,-2+i*.48,F+z+.4+.1*(i%3)],.13,[iron,cloth,paper][i%3],g); }
  box(1.5,2.6,2.3,X-.8,-Y+1.75,F+1.15,plank,g); box(1.6,2.7,.1,X-.8,-Y+1.75,F+2.35,pale,g); stick([-X+.25,-Y+.15,F+5],[-X+2.9,-Y+.15,F+5],.07,pale,g); }

// ---- cut sheet: every piece laid flat in the stock length it is cut from
let sheet=null, sheetPicks=[], sheetTags=[], mark=null; const isBoard=n=>/^1x|^3 in/.test(n);
const flat=(m,color)=>{ const g=geo(m,color,true), p=g.attributes.position; if(m.log){ const A=new THREE.Vector3(...m.p1).sub(new THREE.Vector3(...m.p0)).normalize(), S=new THREE.Vector3(0,0,1).cross(A).normalize(), N=A.clone().cross(S), v=new THREE.Vector3(), o=new THREE.Vector3(...m.p0), R=Math.max(m.r0,m.r1); for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i).sub(o); p.setXYZ(i,v.dot(A),v.dot(N)+R,v.dot(S)+R); } return {g,w:2*R,h:2*R}; }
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
  dim([-a,b,Fz],[a,b,Fz],[0,3.2,0],`${ftin(D.W)} outside`,2); dim([a,b,Fz],[a,-b,Fz],[3.2,0,0],`${ftin(D.L)} outside`,1); dim([-a,-b,0],[a,-b,0],[0,-6,0],`${ftin(D.W)} outside`);
  dim([-a,-b,0],[-a,-b,Fz],[-3.5,0,0],`${ftin(Fz)} to the floor`); dim([0,D.yF,0],[0,D.yF,D.peak],[-11,0,0],`${ftin(Math.round(D.peak*12)/12)} to the peak`); dim([D.xe,D.yF,D.zE],[D.xe,-b,D.zE],[2,0,0],`${ftin(D.OF)} over the door`);
  for(const k in sets){ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(sets[k],3)); const l=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:'#4a120f'})); l.userData.k=+k; dimG.add(l); } }

// ---- what is visible
const VIEWS={finished:{n:'Finished',step:ALL,cam:[-15.5,-28,6.4],t:[-.3,-2.2,5.3]},frame:{n:'Log work',step:6,cam:[-18,-27,12],t:[0,-1,5]},roofv:{n:'Roof poles',step:7,cam:[-16,-25,17],t:[0,-1,6.5]},corner:{n:'Saddle notches',step:5,cam:[-11.5,-15,7.6],t:[-5.6,-7.4,4.6]},back:{n:'Back and side',step:ALL,cam:[19,25,7.5],t:[0,1,5.4]},porch:{n:'Under the eaves',step:ALL,cam:[-8.5,-19,4.2],t:[0,-8.5,7.9]},
  inside:{n:'Inside',step:ALL,cam:[3.9,-6.4,7.2],t:[-1.5,3.5,4.9],fov:72},floorv:{n:'Floor frame',step:3,cam:[-15,-20,14],t:[0,0,.6]},apart:{n:'Pulled apart',step:ALL,ex:62,cam:[-47,-71,36],t:[0,-1,19.5]},sheet:{n:'Cut sheet',step:ALL,cam:[0,0,100],t:[0,0,0]},plan:{n:'Floor plan',step:ALL,cam:[0,-.4,60],t:[0,0,4],plan:1}};
let spot=null; const hidden=new Set(), LIFT={footing:0,sill:1.2,joists:2.2,deck:3,step:0,walls:4.4,open:4.4,furn:3,roof:5.8,poles:7.2,sheath:8.3,sod:9.4,fire:0}, CUT=new THREE.Plane(new THREE.Vector3(0,0,-1),0);
function apply(){ const n=LAYERS.length, onSheet=st.view==='sheet'; root.visible=!onSheet; lamp.visible=st.view==='inside'; $('pick').classList.toggle('right',onSheet); if(sheet) sheet.visible=onSheet; sheetTags.forEach(t=>t.el.hidden=!onSheet);
  ctl.mouseButtons.LEFT=onSheet?THREE.MOUSE.PAN:THREE.MOUSE.ROTATE; ctl.touches.ONE=onSheet?THREE.TOUCH.PAN:THREE.TOUCH.ROTATE; scene.fog.near=onSheet?2000:75; scene.fog.far=onSheet?4000:260;
  sheetPicks.forEach(o=>o.material=st.find&&o.userData.nom===st.find?hot:o.userData.base); groups.fire.visible=st.step===ALL; LAYERS.forEach((l,i)=>{ const g=groups[l.id]; g.visible=i<st.step&&!hidden.has(l.id); g.position.z=LIFT[l.id]*st.explode*.055; });
  CUT.constant=C.D.F+4.4; renderer.clippingPlanes=st.view==='plan'?[CUT]:[];
  ground.visible=st.on.ground&&!onSheet; man.visible=st.on.person&&!['plan','sheet','inside'].includes(st.view)&&!['porch','corner'].includes(st.view); dimG.visible=st.on.dims; const seen=k=>k===1||(st.view==='plan'?k===2:k===0); tags.forEach(t=>t.el.hidden=onSheet||!st.on.dims||!seen(t.top)); dimG.children.forEach(l=>l.visible=seen(l.userData.k));
  const drawn=!['finished','porch','inside','corner'].includes(st.view)||st.on.bySize||st.find; lines.forEach(e=>e.visible=!!drawn);
  picks.forEach(o=>{ const u=o.userData, nom=u.m?u.m.nom:u.nom; o.material=st.find?(nom===st.find?hot:ghost):(u.m&&u.m===st.sel?hot:u.base); o.castShadow=!st.find||nom===st.find; if(st.find) o.children.forEach(e=>e.visible=nom===st.find); });
  for(const k of ['furn','open','step','sod','fire']) groups[k].children.forEach(o=>{ if(!picks.includes(o)) o.visible=!st.find; });
  if(spot){ spot.removeFromParent(); spot.geometry.dispose(); spot=null; } if(st.sel&&!onSheet&&!picks.some(o=>o.userData.m===st.sel)){ spot=new THREE.Mesh(geo(st.sel,'#fff'),hot); spot.raycast=()=>{}; groups[st.sel.layer].add(spot); }
  renderer.shadowMap.needsUpdate=true; dirty=true;
  const l=LAYERS[st.step-1]; $('stepn').textContent=`${st.step} of ${n}`; $('steptxt').innerHTML=''; const b=document.createElement('b'); b.textContent=l.name+'. '; b.style.color='var(--ink)'; const w=document.createElement('span'), hv=Math.max(...C.members.filter(m=>m.layer===l.id&&!m.sheet).map(lbs),0); w.className='who'; w.textContent=l.who+(hv?`. Heaviest piece about ${Math.max(1,Math.round(hv))} lb`:''); $('steptxt').append(b,l.step,w);
  $('step').value=st.step; $('explode').value=st.explode; [...$('views').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===st.view));
  document.querySelectorAll('.seg button').forEach(b=>b.setAttribute('aria-pressed',Math.abs(st[b.parentNode.dataset.k]-b.dataset.v)<.01));
  document.querySelectorAll('#layers input').forEach(i=>i.checked=i.dataset.l?!hidden.has(i.dataset.l):st.on[i.dataset.o]);
  document.querySelectorAll('[data-find]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.find===st.find)); }
const lamp=new THREE.PointLight('#ffe9cc',24,0,1.5); lamp.position.set(0,-1,8); scene.add(lamp); lamp.visible=false;
let anim=null; const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
function view(k,now){ if(k==='sheet') makeSheet(); const keep=st.view==='sheet'?st.sel:null; const v={...VIEWS[k]}; if(k==='inside'&&st.fire){ v.cam=[2.6,-6.6,6.9]; v.t=[-.5,6,4.6]; } st.view=k; st.find=null; st.sel=keep; st.step=v.step; st.explode=v.ex||0; hidden.clear(); (v.hide||[]).forEach(h=>hidden.add(h)); st.on.ground=k!=='apart'; st.on.dims=k==='plan';
  const wide=k==='sheet'||k==='inside'?1:Math.max(1,(k==='plan'?.95:1.45)/cam.aspect), T=new THREE.Vector3(...v.t), P=new THREE.Vector3(...v.cam).sub(T).multiplyScalar(wide).add(T); if(k!=='plan'&&P.z<1.6) P.z=1.6;
  setFov(v.fov||34); if(now||calm){ cam.position.copy(P); ctl.target.copy(T); } else anim={p0:cam.position.clone(),t0:ctl.target.clone(),P,T,s:performance.now()}; apply(); say(keep); }
const setFov=f=>{ cam.fov=f; cam.updateProjectionMatrix(); };
Object.entries(VIEWS).forEach(([k,v])=>{ const b=document.createElement('button'); b.textContent=v.n; b.dataset.v=k; b.onclick=()=>view(k); $('views').append(b); });
const chk=(txt,a,v)=>{ const l=document.createElement('label'); l.className='c'; const i=document.createElement('input'); i.type='checkbox'; i.dataset[a]=v; i.id='c-'+v; l.append(i,txt); $('layers').append(l);
  i.onchange=()=>{ if(a==='l') i.checked?hidden.delete(v):hidden.add(v); else st.on[v]=i.checked; if(v==='bySize'){ rebuild(); if(st.view==='sheet') view('sheet',true); } else { if(st.view==='sheet'&&v!=='bySize') view('finished'); apply(); } }; };
chk('Dimensions','o','dims'); chk('Color by lumber size','o','bySize'); chk('Ground and trees','o','ground'); chk('Person, 5 ft 9 in','o','person'); LAYERS.forEach(l=>chk(l.name,'l',l.id));
$('step').oninput=e=>{ const n=+e.target.value; if(['sheet','inside','plan'].includes(st.view)) view('finished',true); st.step=n; st.view=''; hidden.clear(); st.find=null; if(st.step===1) st.on.ground=false; else st.on.ground=true; apply(); };
$('explode').oninput=e=>{ const n=+e.target.value; if(['sheet','inside','plan'].includes(st.view)) view('apart',true); st.explode=n; if(st.explode) st.on.ground=false; apply(); };
document.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>{ const k=b.parentNode.dataset.k; st[k]=+b.dataset.v; st.sel=null; rebuild(); apply(); say(); if(k==='fire'&&+b.dataset.v&&!['sheet','inside','plan'].includes(st.view)) view('back'); else if(['sheet','inside'].includes(st.view)) view(st.view,true); });

// ---- picking
function say(m){ const [b,s]=$('pick').children; if(!m){ if(st.view==='sheet'&&!st.find){ b.textContent='Every log and board, laid out'; s.textContent=stage.clientWidth<600?'Grey is offcut. Click a piece to see what it is.':'Each row is one length to buy, and grey is offcut. Drag to move, scroll to zoom, click a piece, then pick a view to see where it goes.'; return; }
  b.textContent=st.find?`${st.find} pieces highlighted`:'Click any log'; s.textContent=st.find?'Press the size again, or choose a view, to clear it.':'You get its size, length and weight. Drag to turn, scroll to zoom.'; return; }
  b.textContent=m.name; if(m.sheet){ s.textContent=m.nom==='Concrete'||m.nom==='Stone'?`${(volume(m)/27).toFixed(2)} cubic yards of ${m.nom.toLowerCase()}`:m.nom==='Steel'?`${ftin(m.b-m.a>1?m.b-m.a:m.len)} long. Counted under Also needed.`:'Sheet or coating material, counted under Also needed.'; return; }
  if(m.log){ const same=C.members.filter(o=>o.name===m.name&&o.nom===m.nom).length; s.textContent=`${m.nom}, cut ${ftin(m.len)}, about ${fmt(lbs(m))} lb before it finishes drying. ${same} like it.`; return; } const same=C.members.filter(o=>o.name===m.name&&o.nom===m.nom).length, a=ACTUAL[m.nom]; s.textContent=`${m.nom} (really ${a[0]} x ${a[1]} in), cut ${ftin(m.len)}, about ${Math.max(1,Math.round(lbs(m)))} lb. ${same} like it.`; }
const ray=new THREE.Raycaster(); let down;
renderer.domElement.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);
renderer.domElement.addEventListener('pointerup',e=>{ if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5) return; const r=renderer.domElement.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),cam); if(st.view==='sheet'){ const h=ray.intersectObjects(sheetPicks,false)[0], m=h&&h.object.userData.list[h.object.userData.tri[h.faceIndex]]; markPiece(h); st.sel=m||null; dirty=true; say(m); return; }
  const h=ray.intersectObjects(picks.filter(o=>o.parent.visible),false)[0];
  st.find=null; if(!h){ st.sel=null; apply(); say(); return; } const u=h.object.userData, m=u.m||u.list[u.tri[h.faceIndex]]; st.sel=m; apply(); say(m); });

// ---- figures
let T,K;
function figures(){ const D=C.D; T=takeoff(C.members); K=checks(C); const bf=T.reduce((t,r)=>t+r.bf,0), el=(p,t,txt,c)=>{const e=document.createElement(t); if(txt!=null) e.textContent=txt; if(c) e.className=c; p.append(e); return e;};
  $('sub').textContent='A one-room round-log cabin you notch by hand, inspired by the one Richard "Dick" Proenneke built at Twin Lakes, Alaska, in 1968.';
  const fig=(box,rows)=>{ box.textContent=''; rows.forEach(([a,b])=>{ const d=el(box,'div'); el(d,'b',a); el(d,'span',b); }); };
  fig($('facts'),[[fmt(D.gross),'sq ft to the outside of the logs'],[fmt(D.inside),'sq ft of room inside'],[ftin(Math.round(D.peak*12)/12),'ground to peak']]);
  const logs=T.filter(r=>/log/.test(r.nom)), nlog=logs.reduce((t,r)=>t+r.bins.length,0), lbf=logs.reduce((t,r)=>t+r.bf,0), npole=T.filter(r=>/pole/.test(r.nom)).reduce((t,r)=>t+r.bins.length,0), heavy=Math.max(...T.map(r=>r.heavy));
  fig($('totals'),[[fmt(nlog),'logs to buy'],[fmt(npole),'long poles'],[fmt(bf-lbf),'board feet of lumber'],[(D.concrete/27).toFixed(1),'cubic yards of concrete'],[fmt(Math.round(heavy/10)*10)+' lb','heaviest log']]);
  $('gross').textContent=D.gross.toFixed(1); $('crown').textContent=fmt(D.crown); $('roofplan').textContent=fmt(D.roofPlan); $('floorh').textContent=ftin(Math.round(D.F*12)/12); $('logbf').textContent=fmt(Math.round(lbf/100)*100); $('roofw').textContent=fmt(Math.round(D.roofW/500)*500);
  const tb=$('lumber'); tb.textContent=''; T.forEach(r=>{ const tr=el(tb,'tr'), a=el(tr,'td'), b=el(a,'button'); const sw=el(b,'span',null,'sw'); sw.style.background=SIZE_COLOR[r.nom]; b.append(r.nom); b.dataset.find=r.nom; b.setAttribute('aria-pressed','false');
    b.onclick=()=>{ st.sel=null; const f=st.find===r.nom?null:r.nom; if(['inside','plan'].includes(st.view)) view('finished'); st.find=f; if(st.find&&st.view!=='sheet'){ st.step=ALL; hidden.clear(); } apply(); say(); $('app').scrollIntoView({behavior:calm?'auto':'smooth'}); };
    el(tr,'td',Object.entries(r.stock).map(([l,n])=>`${n} at ${l} ft`).join(', ')); el(tr,'td',fmt(r.count),'n'); el(tr,'td',fmt(r.heavy)+' lb','n wide'); el(tr,'td',/pole/.test(r.nom)?'':fmt(r.bf),'n');
    el(tr,'td',Object.entries(r.parts).map(([n,p])=>`${n} ${p.n} (${p.hi-p.lo<.06?p.hi.toFixed(1):p.lo.toFixed(1)+' to '+p.hi.toFixed(1)})`).join(', '),'wide'); });
  const ot=$('other'); ot.textContent=''; const ar=nom=>C.members.filter(m=>m.nom===nom).reduce((t,m)=>t+(m.area||0),0), pins=Math.round(C.members.filter(m=>m.log&&m.nom==='8 in log').reduce((t,m)=>t+Math.max(2,Math.ceil(m.len/3)+1),0)/10)*10, rodft=C.members.filter(m=>m.nom==='Steel').reduce((t,m)=>t+m.b-m.a>0?t+m.pts[2][1]-m.pts[0][1]:t,0);
  [`${(D.concrete/27).toFixed(1)} cubic yards of concrete for the pads and piers, about ${Math.ceil(D.concrete/.6*1.05)} bags of 80 lb, which is why a delivery makes sense. Add rebar to an engineer's layout`,`${D.rods} threaded rods, 5/8 in, set in the piers and run up through the walls, about ${fmt(rodft)} ft in all. Fit a heavy spring or a nut you can reach under each washer, and tighten them as the logs settle`,`About ${pins} steel pins, 5/8 x 12 in, to pin each log to the one below, 3 ft apart or closer`,
   `${Math.ceil(ar('Plywood')*1.1/32)} sheets of 1/2 in plywood, 4 x 8 ft, for the roof deck`,st.sod?`One sheet of rubber roofing, about ${Math.ceil(D.yB-D.yF+1)} x ${Math.ceil(2*D.xe*D.q+1)} ft, with a drainage mat on top`:'Roofing underlayment, and a wire mesh or breather mat under the shakes',st.sod?`${(ar('Sod')*5/12/27).toFixed(1)} cubic yards of light soil with moss and grass`:`Cedar shakes for ${fmt(D.roofA)} sq ft of roof, 24 in long with 10 in showing. Use fire-treated ones in a wooded lot`,
   'Backer rod and log sealant, or oakum, for the joints and corners','2x8 joist hangers, and 1/2 in lag bolts for the ledgers','Sill seal and metal shields for the pier tops','Three small windows, about 2 ft 2 in x 2 ft 8 in, 2 ft 2 in x 1 ft 6 in and 1 ft 11 in x 1 ft 6 in. Use tempered glass','2 in planks for the Dutch door, with a hardwood or root burl for the hinges and latch','8 in spikes for the purlins and ridge, 6 in spikes for the roof poles','Borate wood treatment and a clear exterior finish','Loose stones for the gaps between the piers'].concat(st.fire?[`About ${fmt(Math.round(D.stone*150/2000))} tons of stone and mortar, flue liner, firebrick, rebar and steel ties for the fireplace. It needs a permit and an engineer`]:[]).forEach(t=>el(ot,'li',t));
  const pt=$('patterns'); pt.textContent=''; T.filter(r=>!isBoard(r.nom)).forEach(r=>{ const sec=el(pt,'section'); el(sec,'h3',r.nom); const seen=new Map(); r.bins.forEach(b=>{ const k=b.size+'|'+b.items.map(i=>i.m.name+i.m.len.toFixed(2)).join('|'); seen.has(k)?seen.get(k).n++:seen.set(k,{b,n:1}); });
    seen.forEach(({b,n})=>{ const d=el(sec,'div',null,'pat'); el(d,'b',`${n} at ${b.size} ft`); const bar=el(d,'div',null,'stock'); bar.style.width=b.size/22*100+'%'; let end=0; b.items.forEach(({m,at})=>{ const c=el(bar,'span',ftin(m.len)); c.style.width=m.len/b.size*100+'%'; if(at-end>.1) c.style.marginLeft=(at-end)/b.size*100+'%'; end=at+m.len; c.title=`${m.name}, ${ftin(m.len)}`; });
      const g=new Map(); b.items.forEach(({m})=>{ const k=`${m.name}, ${ftin(m.len)}`; g.set(k,(g.get(k)||0)+1); }); el(d,'small',[...g].map(([k,c])=>c>1?`${c} of ${k}`:k).join('; ')); }); });
  const cb=$('checks'); cb.textContent=''; K.list.forEach(k=>{ const d=el(cb,'div',null,'meter'), a=el(d,'div'); el(a,'b',k.name); el(a,'small',k.how); const bar=el(d,'div',null,'bar'), i=el(bar,'i'); i.style.width=Math.min(100,k.r*100)+'%'; if(k.r>.9) i.className='hot'; const f=v=>k.unit==='in'?v.toFixed(2):fmt(v); const c=el(d,'div'); el(c,'b',Math.round(k.r*100)+'%'+(k.r>1?', over the limit':'')); el(c,'small',`${f(k.use)} of ${f(k.lim)} ${k.unit}`); }); }
const csv=()=>{ const q=s=>`"${String(s).replace(/"/g,'""')}"`, rows=[['Size','Part','Pieces','Shortest cut (ft)','Longest cut (ft)','Buy this size as','Board feet to buy']]; T.forEach(r=>Object.entries(r.parts).forEach(([n,p],i)=>rows.push([r.nom,n,p.n,p.lo.toFixed(2),p.hi.toFixed(2),i?'':Object.entries(r.stock).map(([l,k])=>`${k} at ${l} ft`).join('; '),i?'':Math.round(r.bf)]))); return rows.map(r=>r.map(q).join(',')).join('\n'); };
const msg=t=>{ $('msg').textContent=t; };
$('csv').onclick=()=>navigator.clipboard.writeText(csv()).then(()=>msg('Copied. Paste it into a spreadsheet.'),()=>msg('Your browser blocked copying.'));
export function stl(){ const t=[]; root.updateMatrixWorld(true); C.members.forEach(m=>{ const p=geo(m,'#fff').attributes.position.array; t.push(p); }); const n=t.reduce((a,p)=>a+p.length/9,0), d=new DataView(new ArrayBuffer(84+n*50)); d.setUint32(80,n,true); let o=84; t.forEach(p=>{ for(let i=0;i<p.length;i+=9){ o+=12; for(let j=0;j<9;j++){ d.setFloat32(o,p[i+j]*12,true); o+=4; } o+=2; } }); return d.buffer; }
{ const go=(id,f,data)=>{ $(id).hidden=false; $(id).onclick=()=>{ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([data()])); a.download=f; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),5000); msg('Saved.'); }; }; go('csvdl','log-cabin-cut-list.csv',csv); go('stl','log-cabin-model.stl',stl); }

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
