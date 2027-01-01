import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {build,takeoff,checks,volume,lbs,layersFor,ACTUAL,ends} from './cabin.js';
import {sheets,ringBolts,floorPly,curvePly,roofPly,glueGal} from './costs.js';

const $=i=>document.getElementById(i), stage=$('stage'), fmt=n=>Math.round(n).toLocaleString('en-US');
const ftin=f=>{let i=Math.round(f*12*4)/4;const a=Math.floor(i/12);i-=a*12;const w=Math.floor(i),r={0:'',.25:' 1/4',.5:' 1/2',.75:' 3/4'}[i-w];return ((a?a+' ft ':'')+((w||r||!a)?`${w||!r?w:''}${r}`.trim()+' in':'')).trim();};
const SIZE_COLOR={'2x12':'#b3261e','2x12 treated':'#e0701a','2x10':'#c2387e','2x8':'#8a5bd1','2x6':'#1f6fb2','8x8':'#12705f','4x10':'#c98a1b','4x8':'#1d8a7a','4x4':'#8a9a2e','2x2':'#7a8f96','2x6 treated':'#4f8fc4','2x4':'#5bb0c9','4x6':'#4f5bd5','6x6':'#7b3f98','6x6 treated':'#3f9a55','1x8':'#6f5a4c','1x8 cedar':'#d9704a','1x6':'#a08a78','1x4':'#d9a800','1x3':'#c9b48a'};
const st={B:7.6,sweep:1,cedar:0,back:1,eve:0,open:0,step:19,explode:0,view:'finished',on:{ground:true,dims:false,person:true,bySize:false},find:null}; let LAYERS=layersFor(st); const ALL=LAYERS.length;

// ---- renderer and scene
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:false});
renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate=false;
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.12;
stage.prepend(renderer.domElement);
const scene=new THREE.Scene(), fogC=new THREE.Color('#b9c5ca'); scene.fog=new THREE.Fog(fogC,85,280);
const cam=new THREE.PerspectiveCamera(34,1,.4,900); cam.up.set(0,0,1);
const ctl=new OrbitControls(cam,renderer.domElement); ctl.enableDamping=true; ctl.dampingFactor=.09; ctl.minDistance=2; ctl.maxDistance=420; ctl.zoomSpeed=.8;
const hemi=new THREE.HemisphereLight('#dfeaf2','#8a7f6a',2.5); scene.add(hemi); let skyMat;
const sun=new THREE.DirectionalLight('#ffe3c2',3.0); sun.position.set(-38,-46,46); sun.castShadow=true; sun.shadow.mapSize.set(4096,4096); sun.shadow.bias=-.0004; sun.shadow.normalBias=.03;
Object.assign(sun.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:10,far:160}); sun.target.position.set(0,-5,8); scene.add(sun,sun.target);
const fill=new THREE.DirectionalLight('#a9c4dc',.7); fill.position.set(40,20,18); scene.add(fill);
{ const g=new THREE.SphereGeometry(400,32,16), c=[], p=g.attributes.position, a=new THREE.Color('#6f93ad'), b=fogC, w=new THREE.Color('#ecd9c4');
  for(let i=0;i<p.count;i++){ const h=p.getY(i)/400, k=new THREE.Color().copy(h<.1?b:w).lerp(h<.1?w:a,h<.1?THREE.MathUtils.clamp(h*10,0,1):Math.min(1,(h-.1)*1.9)); c.push(k.r,k.g,k.b); }
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); g.rotateX(Math.PI/2);
  skyMat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false}); scene.add(new THREE.Mesh(g,skyMat)); }

let seed=7; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
function woodTex(){ const c=document.createElement('canvas'); c.width=1024;c.height=256; const x=c.getContext('2d'); x.fillStyle='#d8d2cb'; x.fillRect(0,0,1024,256);
  for(let i=0;i<620;i++){ const y=rnd()*256, v=120+rnd()*135|0; x.strokeStyle=`rgba(${v},${v-6},${v-14},${.08+rnd()*.26})`; x.lineWidth=.5+rnd()*2.2; x.beginPath(); const w=rnd()*5, ph=rnd()*6;
    for(let u=0;u<=1024;u+=32) x.lineTo(u,y+Math.sin(u/1024*Math.PI*2+ph)*w); x.stroke(); }
  for(let i=0;i<9;i++){ const kx=rnd()*1024, ky=rnd()*256; for(let r=9;r>1;r-=2){ x.strokeStyle=`rgba(60,40,25,${.12+.03*(9-r)})`; x.beginPath(); x.ellipse(kx,ky,r*1.9,r*.8,0,0,7); x.stroke(); } }
  for(let i=0;i<26;i++){ x.strokeStyle='rgba(40,28,20,.35)'; x.lineWidth=.8; const kx=rnd()*900,ky=rnd()*256; x.beginPath(); x.moveTo(kx,ky); x.lineTo(kx+40+rnd()*150,ky+rnd()*3); x.stroke(); }
  const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t; }
const wood=woodTex();
const MAT={}; for(const [k,rough] of Object.entries({timber:.78,treated:.85,stud:.9,ply:.9,siding:.9,trim:.8,door:.65,gable:.85,gable2:.85,gem:.7,shelf:.75,trunk:.85,sweep:.6,siding2:.9,deck:.9,shake:.95})) MAT[k]=new THREE.MeshStandardMaterial({map:wood,bumpMap:wood,bumpScale:.7,vertexColors:true,roughness:rough});
for(const [k,o] of Object.entries({shingle:{roughness:.95},metal:{roughness:.42,metalness:.35},iron:{roughness:.5,metalness:.6},band:{roughness:.5,metalness:.2},stone:{roughness:1}})) MAT[k]=new THREE.MeshStandardMaterial({vertexColors:true,...o});
MAT.concrete=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1});
const plain=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8});
const hot=new THREE.MeshStandardMaterial({color:'#f0a515',emissive:'#a85c00',emissiveIntensity:.5,roughness:.6,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
const ghost=new THREE.MeshStandardMaterial({color:'#e8e2dc',transparent:true,opacity:.13,depthWrite:false,roughness:1});
const TINT={timber:'#a9774a',gable:'#8a5a42',gable2:'#654334',gem:'#97322c',treated:'#8d8f63',stud:'#dcbf94',ply:'#cfa970',siding:'#6d6349',siding2:'#574e3a',trim:'#7d93a8',door:'#4a3a63',trunk:'#74503f',shelf:'#8a5433',shingle:'#56365f',shake:'#6b4470',sweep:'#8ea6ba',metal:'#9fb6c9',iron:'#3a3634',deck:'#8b8467',band:'#4a1519',stone:'#8f8b84',concrete:'#a5a39d'};

// Prism with grain running along the member, darker or lighter end grain, slight colour change per piece.
const HEX=[[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]; // faces of an eight-cornered block
function geo(m,color,place=true){ const pos=[],nor=[],uv=[],col=[], P=m.pts, n=P.length, X=m.plane==='x';
  const fl=(t,u,z)=>m.fa||m.fb?ends(m,u,z)[t===m.a?0:1]:t, v3=([u,z],t)=>X?[u,fl(t,u,z),z]:[fl(t,u,z),u,z], tri=(...v)=>v.forEach(p=>pos.push(...p));
  if(m.hex){ const H=m.hex, c=(i,k)=>H[i][k], flip=(c(1,0)-c(0,0))*(c(3,1)-c(0,1))-(c(1,1)-c(0,1))*(c(3,0)-c(0,0))<0; HEX.forEach(f=>{ const g=flip?[...f].reverse():f; tri(H[g[0]],H[g[1]],H[g[2]]); tri(H[g[0]],H[g[2]],H[g[3]]); }); }
  else { const ccw=THREE.ShapeUtils.area(P.map(p=>new THREE.Vector2(...p)))>0, Q=ccw?P:[...P].reverse(), V=Q.map(p=>new THREE.Vector2(...p));
  const faces=THREE.ShapeUtils.triangulateShape(V,[]);
  // (u,z) with u=x, extruded along y: x cross z = -y
  faces.forEach(([a,b,c])=>{ const A=X?m.a:m.b,B=X?m.b:m.a; tri(v3(Q[a],A),v3(Q[b],A),v3(Q[c],A)); tri(v3(Q[c],B),v3(Q[b],B),v3(Q[a],B)); });
  for(let i=0;i<n;i++){ const p=Q[i],r=Q[(i+1)%n],A=X?m.a:m.b,B=X?m.b:m.a; tri(v3(p,A),v3(p,B),v3(r,B)); tri(v3(p,A),v3(r,B),v3(r,A)); } }
  let ax; if(m.axis[0]==='d'){ const h=Math.hypot(1,m.slope); ax=X?[1/h,0,m.slope/h]:[0,1/h,m.slope/h]; } else ax={x:[1,0,0],y:[0,1,0],z:[0,0,1]}[m.axis];
  const o1=rnd(),o2=rnd(), flatC=['ply','metal','band'].includes(m.mat), base=new THREE.Color(color).multiplyScalar(flatC?1:.84+rnd()*.32), endc=base.clone().multiplyScalar(m.mat==='concrete'||flatC?1:.72);
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),N=new THREE.Vector3(),A=new THREE.Vector3(...ax),T=new THREE.Vector3();
  for(let i=0;i<pos.length;i+=9){ a.fromArray(pos,i);b.fromArray(pos,i+3);c.fromArray(pos,i+6); N.copy(b).sub(a).cross(c.clone().sub(a)).normalize(); const e=Math.abs(N.dot(A))>.6; T.crossVectors(N,A).normalize();
    for(const p of [a,b,c]){ nor.push(N.x,N.y,N.z); const k=e?endc:base; col.push(k.r,k.g,k.b); e?uv.push(p.x*.05+p.y*.05+o1,p.z*.6+o2):uv.push(p.dot(A)/7+o1,p.dot(T)/1.7+o2); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); return g; }

// ---- surroundings
const ground=new THREE.Group(); scene.add(ground);
const hill=(x,y)=>{ const r=Math.hypot(x,y); return r<26?0:Math.pow(Math.min(r-26,75)/60,1.6)*(5+4*Math.sin(x*.03+1)+4*Math.cos(y*.035))*(y>0?1:.4); };
{ const g=new THREE.PlaneGeometry(520,520,130,130), p=g.attributes.position, c=[]; for(let i=0;i<p.count;i++){ const x=p.getX(i),y=p.getY(i); p.setZ(i,hill(x,y)-.02); const k=new THREE.Color('#66733f').lerp(new THREE.Color('#8b8450'),rnd()*.55); c.push(k.r,k.g,k.b); }
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); g.computeVertexNormals(); const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1})); m.receiveShadow=true; ground.add(m);
  const cone=[0,1,2,3,4].map(i=>{const k=new THREE.ConeGeometry(2.7-i*.48,4.6,8,1); k.rotateX(Math.PI/2); k.translate(0,0,4.2+i*2.7); return k;}), tr=new THREE.CylinderGeometry(.25,.4,4,6); tr.rotateX(Math.PI/2); tr.translate(0,0,1.8);
  const trees=[]; let guard=0; while(trees.length<230&&guard++<4000){ const a=rnd()*Math.PI*2, r=44+Math.pow(rnd(),.8)*150, x=Math.cos(a)*r,y=Math.sin(a)*r; if(y<-20&&Math.abs(x+y*.55)<34) continue; if(y<-8&&r<95) continue; if(y>0&&y<100&&Math.abs(x+y*.2)<14) continue; trees.push([x,y]); }
  const im=new THREE.InstancedMesh(mergeGeometries(cone),new THREE.MeshStandardMaterial({color:'#2f4634',roughness:1,flatShading:true}),trees.length), it=new THREE.InstancedMesh(tr,new THREE.MeshStandardMaterial({color:'#4b3a2e'}),trees.length), o=new THREE.Object3D();
  trees.forEach(([x,y],i)=>{ const s=.9+rnd()*1.2; o.position.set(x,y,hill(x,y)-.3); o.scale.set(s*.85,s*.85,s*(1+rnd()*.5)); o.rotation.z=rnd()*6; o.updateMatrix(); im.setMatrixAt(i,o.matrix); it.setMatrixAt(i,o.matrix); im.setColorAt(i,new THREE.Color().setHSL(.33+rnd()*.05,.22,.42+rnd()*.3)); }); ground.add(im,it); }
// two hazy ridgelines
const ridgeMats=[];
[[235,'#8fa6b1',30,3],[300,'#a9bac2',52,8]].forEach(([R,c,h,ph])=>{ const pos=[],N=240,H=a=>h*(.62+.2*Math.sin(a*5+ph)+.13*Math.sin(a*13+ph*2)+.07*Math.sin(a*31+ph)+.03*Math.sin(a*83)), P=i=>{const a=i/N*Math.PI*2;return [Math.cos(a)*R,Math.sin(a)*R,H(a)]};
  for(let i=0;i<N;i++){ const a=P(i),b=P(i+1); pos.push(...a,a[0],a[1],-20,...b, ...b,a[0],a[1],-20,b[0],b[1],-20); }
  const g=new THREE.BufferGeometry(), rm=new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide,fog:false}); ridgeMats.push([rm,c]); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); ground.add(new THREE.Mesh(g,rm)); });
let rocks;
function person(){ const g=new THREE.Group(), m=c=>new THREE.MeshStandardMaterial({color:c,roughness:.9}), add=(geo,c,x,z,ry=0)=>{const o=new THREE.Mesh(geo,m(c)); o.position.set(x,0,z); o.rotation.x=Math.PI/2; o.rotation.y=ry; o.castShadow=true; g.add(o);};
  add(new THREE.CapsuleGeometry(.21,2.3,4,10),'#33404a',-.24,1.4); add(new THREE.CapsuleGeometry(.21,2.3,4,10),'#33404a',.24,1.4); add(new THREE.CapsuleGeometry(.52,1.25,6,14),'#3f5666',0,3.75);
  add(new THREE.CapsuleGeometry(.15,1.7,4,8),'#3f5666',-.66,3.55,.1); add(new THREE.CapsuleGeometry(.15,1.7,4,8),'#3f5666',.66,3.55,-.1); add(new THREE.SphereGeometry(.37,18,14),'#c99874',0,5.38); return g; }
const man=person(); man.position.set(-6.2,-21.5,0); man.rotation.z=.3; scene.add(man);

// ---- cabin
let C,root,groups={},picks=[],lines=[],dimG,tags=[];
const cache=()=>build({B:+st.B,sweep:+st.sweep,cedar:+st.cedar,back:+st.back}); let hinge, hingeG;
function rebuild(){
  if(root){ scene.remove(root); root.traverse(o=>o.geometry?.dispose()); } if(rocks){ground.remove(rocks);rocks.geometry.dispose();}
  seed=11; LAYERS=layersFor(st); C=cache(); document.querySelectorAll('#layers span[data-n]').forEach(e=>e.textContent=LAYERS.find(l=>l.id===e.dataset.n).name); root=new THREE.Group(); scene.add(root); groups={}; picks=[]; lines=[];
  for(const l of LAYERS){ const g=groups[l.id]=new THREE.Group(); g.userData.id=l.id; root.add(g); } hingeG=new THREE.Group(); hinge=new THREE.Group(); hingeG.position.set(C.door.ax,C.door.ay,0); hinge.position.set(-C.door.ax,-C.door.ay,0); hingeG.add(hinge); groups.door.add(hingeG);
  const bulk={}, lp=new THREE.LineBasicMaterial({color:'#1b0e09',transparent:true,opacity:.55});
  C.members.forEach(m=>{ const color=st.on.bySize&&SIZE_COLOR[m.nom]||TINT[m.mat];
    if((m.board||m.mat==='stud'||m.mat==='siding')&&!m.leaf){ (bulk[m.layer+'|'+m.nom+'|'+m.mat]??=[]).push([geo(m,color),m]); return; }
    const o=new THREE.Mesh(geo(m,color),st.on.bySize?plain:MAT[m.mat]); o.userData={m,base:o.material}; o.castShadow=m.mat!=='glaze'; o.receiveShadow=true; (m.leaf?hinge:groups[m.layer]).add(o); picks.push(o);
    const e=new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry,30),lp); e.raycast=()=>{}; o.add(e); lines.push(e); });
  for(const [k,arr] of Object.entries(bulk)){ const [lay,nom,mat]=k.split('|'), tri=[]; arr.forEach(([g,m],i)=>{ for(let j=0;j<g.attributes.position.count/3;j++) tri.push(i); });
    const o=new THREE.Mesh(mergeGeometries(arr.map(a=>a[0])),st.on.bySize?plain:MAT[mat]); arr.forEach(a=>a[0].dispose()); o.userData={list:arr.map(a=>a[1]),tri,nom,base:o.material}; o.castShadow=o.receiveShadow=true; groups[lay].add(o); picks.push(o); }
  hardware(); trim(); stones(); dims(); apply(); figures(); }

function box(w,d,h,x,y,z,mat,g){ const o=new THREE.Mesh(new THREE.BoxGeometry(w,d,h),mat); o.position.set(x,y,z); o.castShadow=o.receiveShadow=true; o.raycast=()=>{}; o.userData.trim=1; g.add(o); return o; }
const glass=new THREE.MeshStandardMaterial({color:'#2b4a52',roughness:.12,metalness:.3,emissive:'#3fd0cf',emissiveIntensity:.35}), sash=new THREE.MeshStandardMaterial({color:'#7d93a8',roughness:.6}), iron=new THREE.MeshStandardMaterial({color:'#2b2624',roughness:.5,metalness:.6}), brass=new THREE.MeshStandardMaterial({color:'#aebfcb',roughness:.3,metalness:.75});
const glow=[];
function trim(){ const D=C.D, F=D.F; glow.forEach(l=>l.removeFromParent()); glow.length=0;
  // round panes with a plain leaf pattern: one stem and two curved ribs
  C.wins.forEach(w=>{ const g=new THREE.Group(), s=w.g; g.userData.trim=1; groups.skin.add(g); if(w.pl==='y'){ g.position.set(w.f,w.c,w.z); g.rotation.z=s*Math.PI/2; } else { g.position.set(w.c,w.f,w.z); g.rotation.z=s>0?Math.PI:0; }
    const o=new THREE.Mesh(new THREE.CylinderGeometry(w.r+.03,w.r+.03,.04,48),glass); o.position.y=.04; o.raycast=()=>{}; g.add(o); box(.08,.09,2*w.r,0,-.03,0,sash,g);
    for(const k of [-1,1]){ const R=w.r*1.25, q=Math.asin(.8), G=new THREE.TorusGeometry(R,.035,6,28,2*q); G.rotateZ(-q); G.translate(-.75*w.r,0,0); if(k<0) G.rotateZ(Math.PI); G.rotateX(Math.PI/2); const m=new THREE.Mesh(G,sash); m.position.y=-.03; m.raycast=()=>{}; m.castShadow=true; g.add(m); } });
  const d=C.door, out=d.y-.06; d.zs.forEach(z=>box(1.9,.03,.17,-.5,out-.015,F+z,iron,hinge)); for(const [y] of [[out-.12],[d.y+.22]]){ const k=new THREE.Mesh(new THREE.SphereGeometry(.13,20,14),brass); k.position.set(1.2,y,F+3.2); k.raycast=()=>{}; k.userData.trim=1; hinge.add(k); }
  const n=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.05,36),glass); n.position.set(0,out-.005,F+5.2); n.raycast=()=>{}; n.userData.trim=1; hinge.add(n); const t=new THREE.Mesh(new THREE.TorusGeometry(.45,.055,10,40),brass); t.rotation.x=Math.PI/2; t.position.set(0,out-.03,F+5.2); t.raycast=()=>{}; t.userData.trim=1; hinge.add(t); box(.06,.05,.84,0,out-.03,F+5.2,sash,hinge);
  // lantern under the entry ridge
  { const y=-11.1, z=D.ER.zb; const l=new THREE.Mesh(new THREE.OctahedronGeometry(.2,0),new THREE.MeshStandardMaterial({color:'#bff5ef',emissive:'#57e0da',emissiveIntensity:1.5})); l.scale.z=1.5; l.position.set(0,y,z-.75); l.raycast=()=>{}; l.userData.trim=1; groups.skin.add(l); box(.02,.02,.5,0,y,z-.25,iron,groups.skin);
    const p=new THREE.PointLight('#7fe9e2',0,16,1.5); p.position.set(0,y-.2,z-1); scene.add(p); glow.push(p); }
  swing(); garden(); }
const swing=()=>{ if(hingeG) hingeG.rotation.z=(st.open?1:0)*C.door.swing*Math.PI/180; };
const inst=(geo,mat,n)=>{ const m=new THREE.InstancedMesh(geo,mat,n); m.raycast=()=>{}; m.receiveShadow=true; m.userData.trim=1; return m; };
// planting, a stone path and stones under the eaves. None of it is counted in the lists
// a point just outside the walls: k runs 0 to 1 round the building from one side of the front door to the other, o is how far out
function edge(k,o){ const D=C.D, X=D.bw/2+.3, y0=D.cyb-D.bl/2-.3, y1=D.cyb+D.bl/2+.3, P=[[-X,y0],[-X,y1],[X,y1],[X,-.3]]; let L=0; const seg=P.slice(1).map((p,i)=>{ const l=Math.hypot(p[0]-P[i][0],p[1]-P[i][1]); L+=l; return l; }); let s=k*L, i=0; while(i<seg.length-1&&s>seg[i]) s-=seg[i++];
  const [x0,y_]=P[i],[x1,yy]=P[i+1], dx=(x1-x0)/seg[i], dy=(yy-y_)/seg[i]; return [x0+dx*s-dy*o,y_+dy*s+dx*o]; }
let gardenG; function garden(){ if(gardenG){ ground.remove(gardenG); gardenG.traverse(o=>o.geometry?.dispose()); } gardenG=new THREE.Group(); ground.add(gardenG); const o=new THREE.Object3D(), M=()=>new THREE.MeshStandardMaterial({roughness:1,flatShading:true}), bushes=inst(new THREE.IcosahedronGeometry(1,1),M(),110), fern=new THREE.ConeGeometry(.05,1.1,4,1); fern.translate(0,.55,0); const fr=inst(fern,M(),900);
  const spot=()=>edge(.02+rnd()*.95,1.1+rnd()*1.3);
  for(let i=0;i<110;i++){ const [x,y]=spot(), s=.24+rnd()*.34; o.position.set(x,y,s*.5); o.rotation.set(0,0,rnd()*6); o.scale.set(s,s,s*.9); o.updateMatrix(); bushes.setMatrixAt(i,o.matrix); bushes.setColorAt(i,new THREE.Color('#34502f').lerp(new THREE.Color('#5f7d45'),rnd())); }
  let c=[0,0]; for(let i=0;i<900;i++){ if(i%15===0) c=spot(); const a=rnd()*6.3, q=.5+rnd()*.5; o.position.set(c[0],c[1],0); o.rotation.set(Math.PI/2-Math.sin(a)*q,Math.cos(a)*q,0,'YXZ'); o.rotation.set(Math.PI/2+Math.sin(a)*q,0,Math.cos(a)*q,'ZXY'); o.scale.setScalar(.8+rnd()*.6); o.updateMatrix(); fr.setMatrixAt(i,o.matrix); fr.setColorAt(i,new THREE.Color('#3f6b34').lerp(new THREE.Color('#7f9a4d'),rnd())); }
  const path=inst(new THREE.CylinderGeometry(1,1.05,.16,9),M(),11); for(let i=0;i<11;i++){ o.rotation.set(Math.PI/2,rnd()*6,0); o.position.set(Math.sin(i*.55)*.9+(i%2?.35:-.35),C.D.yL-C.D.stairRun-2.2-i*1.75,.03); o.scale.set(.75+rnd()*.3,1,.6+rnd()*.25); o.updateMatrix(); path.setMatrixAt(i,o.matrix); path.setColorAt(i,new THREE.Color('#9a968c').multiplyScalar(.85+rnd()*.3)); } bushes.castShadow=fr.castShadow=true; gardenG.add(bushes,fr,path); }
// round timber washers with a hex nut, one on each face
const washG=(()=>{ const w=new THREE.LatheGeometry([[0,.052],[.05,.052],[.062,.04],[.098,.034],[.118,.018],[.125,0]].map(p=>new THREE.Vector2(...p)),20), n=new THREE.CylinderGeometry(.052,.052,.055,6), e=new THREE.CylinderGeometry(.031,.031,.05,10); n.translate(0,.075,0); e.translate(0,.115,0);
  return mergeGeometries([w.toNonIndexed(),n.toNonIndexed(),e.toNonIndexed()]); })(), washM=new THREE.MeshStandardMaterial({color:'#3a3634',roughness:.45,metalness:.7,side:THREE.DoubleSide});
function hardware(){ const by={}; C.hw.forEach(h=>(by[h.layer]??=[]).push(h)); const up=new THREE.Vector3(0,1,0), d=new THREE.Vector3(), o=new THREE.Object3D();
  for(const [l,a] of Object.entries(by)){ const im=new THREE.InstancedMesh(washG,washM,a.length*2); a.forEach((h,i)=>[-1,1].forEach((s,k)=>{ d.set(h.along==='x'?s:0,h.along==='y'?s:0,0); o.position.set(h.x,h.y,h.z).addScaledVector(d,h.half); o.quaternion.setFromUnitVectors(up,d); o.updateMatrix(); im.setMatrixAt(i*2+k,o.matrix); })); im.castShadow=true; im.raycast=()=>{}; groups[l].add(im); } }

// ---- cut sheet: every piece laid flat in the stock length it is cut from
let sheet=null, sheetPicks=[], sheetTags=[], mark=null; const isBoard=n=>/^1x/.test(n);
const flat=(m,color)=>{ if(m.keep){ const w=7.25/12; m={...m,plane:'x',pts:[[0,0],[m.len,0],[m.len,w],[0,w]],a:0,b:.0625,axis:'x'}; } const g=geo(m,color,false), p=g.attributes.position, X=m.plane==='x'; let ax=m.axis[0]==='d'?[1,m.slope]:m.axis==='z'?[0,1]:m.axis===m.plane?[1,0]:null;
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

function stones(){ const n=330, g=new THREE.DodecahedronGeometry(1,0); rocks=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({color:'#8d8a84',roughness:1,flatShading:true}),n); const o=new THREE.Object3D(), bw=0;
  for(let i=0;i<n;i++){ let [x,y]=edge(rnd(),-.5+rnd()*1.0);
    const s=.16+rnd()*.3; o.position.set(x,y,s*.35); o.scale.set(s*1.3,s,s*1.0); o.rotation.set(rnd()*.5,rnd()*.5,rnd()*6); o.updateMatrix(); rocks.setMatrixAt(i,o.matrix); rocks.setColorAt(i,new THREE.Color().setScalar(.7+rnd()*.5)); }
  rocks.castShadow=rocks.receiveShadow=true; ground.add(rocks); }

// ---- dimensions
function dims(){ tags.forEach(t=>t.el.remove()); tags=[]; dimG=new THREE.Group(); root.add(dimG); const D=C.D, sets={0:[],1:[],2:[]}; let pts; const line=(a,b)=>pts.push(...a,...b);
  const dim=(a,b,off,txt,top=0)=>{ pts=sets[top]; const A=a.map((v,i)=>v+off[i]),B=b.map((v,i)=>v+off[i]); line(A,B); line(a,A.map((v,i)=>v+off[i]*.08)); line(b,B.map((v,i)=>v+off[i]*.08)); const el=document.createElement('div'); el.className='tag'; el.textContent=txt; stage.append(el); tags.push({el,top,p:new THREE.Vector3((A[0]+B[0])/2,(A[1]+B[1])/2,(A[2]+B[2])/2)}); };
  const Y=D.Y, X=D.X, e=D.EN, Fz=D.F, two=v=>ftin(Math.round(v*12)/12);
  dim([X,-Y,Fz],[X,Y,Fz],[3.4,0,0],`${two(2*Y)} hall`); dim([-X,Y,Fz],[X,Y,Fz],[0,2.8,0],`${two(2*X)} hall`,1); dim([e.w,-e.D,Fz],[e.w,-Y,Fz],[4.4,0,0],`${two(e.D-Y)} entry`); dim([-e.w,-e.D,Fz],[e.w,-e.D,Fz],[0,-2.6,0],`${two(2*e.w)} entry`,1); dim([D.xB,-D.BW,Fz],[D.xB,D.BW,Fz],[-2,0,0],`${two(2*D.BW)} bay`,1); dim([D.xB,D.BW,Fz],[-X,D.BW,Fz],[0,1.7,0],two(D.BD),1);
  dim([0,D.yL,0],[0,D.yL,Fz],[-X-2.2,0,0],`${ftin(Math.round(Fz*48)/48)} to the floor`); dim([-D.bw/2,D.rows[0]-.3,.1],[D.bw/2,D.rows[0]-.3,.1],[0,-5.5,0],`${ftin(D.bw)} base`); dim([D.bw/2,D.cyb-D.bl/2,.1],[D.bw/2,D.cyb+D.bl/2,.1],[4,0,0],`${two(D.bl)} base`); dim([1.9,D.yL-D.stairRun,Fz],[1.9,D.yL,Fz],[2.6,0,0],`${two(D.stairRun)} stair`,1); dim([0,-e.D,0],[0,-e.D,D.peak],[-X-5.6,0,0],`${two(D.peak)} to the top`); dim([X,Y,Fz],[X,Y,D.zP],[3.4,0,0],`${ftin(D.H)} walls`); dim([-e.w,-e.D,Fz],[e.w,-e.D,Fz],[0,-2.9,-1],`${two(2*e.w)} entry`); dim([0,D.HR.sweep0,D.peak],[0,D.HR.sweep1,D.peak],[0,0,1.2],`${two(2*D.HR.tipY)} tip to tip`);
  for(const k in sets){ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(sets[k],3)); const l=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:'#4a120f'})); l.userData.k=+k; dimG.add(l); } }

// ---- what is visible
// z numbers are for the tall base. f says how much of the drop to the low base a camera follows, 1 for all of it
const VIEWS={finished:{n:'Finished',step:ALL,f:.6,cam:[-41,-51,11.5],t:[-.8,-6,12.4]},front:{n:'The stair',step:ALL,f:.8,cam:[-9,-58,9.5],t:[0,-10,13]},back:{n:'The back',step:ALL,f:.7,cam:[-24.5,53.5,11],t:[-.6,0,13.9]},base:{n:'The base',step:7,f:.9,cam:[-25,-27,10.5],t:[-.6,-4,4.8]},under:{n:'From below',step:ALL,f:.55,cam:[-19,10.5,3.1],t:[-2.5,-1.5,10.2]},sweep:{n:'The sweep',step:ALL,f:1,cam:[-27,-9,26],t:[0,-1.4,21.2]},frame:{n:'Framing',step:ALL,f:.6,hide:['sheath','roofdeck','cover','skin','door','deck','inside'],cam:[-38,-43,23],t:[-.5,-5,12]},
  apart:{n:'Pulled apart',step:ALL,f:.5,ex:60,cam:[-74,-95,49],t:[0,-4,31]},inside:{n:'Inside',step:ALL,f:1,hide:[],cam:[4.9,3.9,14.24],t:[-3.4,-3.9,14.64],fov:80},up:{n:'Look up',step:ALL,f:1,hide:['roofdeck','cover','sweep'],cam:[3.4,4.4,13.14],t:[-.4,-1.5,19.44],fov:78},sheet:{n:'Cut sheet',step:ALL,hide:[],cam:[0,0,100],t:[0,0,0]},plan:{n:'Floor plan',step:ALL,f:1,hide:[],cam:[-1,-7.9,76],t:[-1,-7.4,12],plan:1}};
let spot=null; const hidden=new Set(), LIFT={footing:0,base:1,brace:1.3,beams:2.2,joists:3.1,knee:2.2,deck:4.1,stair:4.1,walls:5.1,posts:5.1,sheath:5.1,skin:5.1,door:5.1,inside:5.1,ridge:6.5,rafters:7.3,roofdeck:8.5,cover:9.7,sweep:11.1}, CUT=new THREE.Plane(new THREE.Vector3(0,0,-1),0);
function dusk(){ const e=!!st.eve; skyMat.color.set(e?'#3a4468':'#ffffff'); fogC.set(e?'#3c4560':'#b9c5ca'); scene.fog.color.copy(fogC); hemi.intensity=e?1.5:2.5; hemi.color.set(e?'#8fa3d8':'#dfeaf2'); sun.intensity=e?1:3; sun.color.set(e?'#9fb4ee':'#ffe3c2'); fill.intensity=e?.35:.7; glow.forEach(l=>l.intensity=e?34:0); ridgeMats.forEach(([m,c])=>m.color.set(c).multiplyScalar(e?.22:1)); }
function apply(){ const n=LAYERS.length, onSheet=st.view==='sheet'; root.visible=!onSheet; lamp.visible=inRoom(); lamp.position.set(.6,.6,C.D.F+7.3); dusk(); glass.emissiveIntensity=st.eve?.85:inRoom()?.25:.35; glass.color.set(inRoom()&&!st.eve?'#cfe6e6':'#2b4a52'); $('pick').classList.toggle('right',onSheet); if(sheet) sheet.visible=onSheet; sheetTags.forEach(t=>t.el.hidden=!onSheet);
  ctl.mouseButtons.LEFT=onSheet?THREE.MOUSE.PAN:THREE.MOUSE.ROTATE; ctl.touches.ONE=onSheet?THREE.TOUCH.PAN:THREE.TOUCH.ROTATE; scene.fog.near=onSheet?2000:85; scene.fog.far=onSheet?4000:280;
  sheetPicks.forEach(o=>o.material=st.find&&o.userData.nom===st.find?hot:o.userData.base); LAYERS.forEach((l,i)=>{ const g=groups[l.id]; g.visible=i<st.step&&!hidden.has(l.id); g.position.z=LIFT[l.id]*st.explode*.055; });
  CUT.constant=C.D.F+4.5; renderer.clippingPlanes=st.view==='plan'?[CUT]:[];
  ground.visible=st.on.ground&&!onSheet; man.visible=st.on.person&&!['plan','sheet','inside','up','apart','sweep','under'].includes(st.view); dimG.visible=st.on.dims; const seen=k=>k===1||(st.view==='plan'?k===2:k===0); tags.forEach(t=>t.el.hidden=onSheet||!st.on.dims||!seen(t.top)); dimG.children.forEach(l=>l.visible=seen(l.userData.k));
  const drawn=!['finished','front','sweep','inside','up'].includes(st.view)||st.on.bySize||st.find; lines.forEach(e=>e.visible=!!drawn);
  picks.forEach(o=>{ const u=o.userData, nom=u.m?u.m.nom:u.nom; o.material=st.find?(nom===st.find?hot:ghost):(u.m&&u.m===st.sel?hot:u.base); o.castShadow=!st.find||nom===st.find; if(st.find) o.children.forEach(e=>e.visible=nom===st.find); });
  for(const k of ['skin','door']) groups[k].traverse(o=>{ if(o.userData.trim) o.visible=!st.find; });
  document.querySelectorAll('.opt').forEach(b=>b.setAttribute('aria-pressed',!!st.open));
  if(spot){ spot.removeFromParent(); spot.geometry.dispose(); spot=null; } if(st.sel&&!onSheet&&!picks.some(o=>o.userData.m===st.sel)){ spot=new THREE.Mesh(geo(st.sel,'#fff'),hot); spot.raycast=()=>{}; (st.sel.leaf?hinge:groups[st.sel.layer]).add(spot); }
  renderer.shadowMap.needsUpdate=true; dirty=true;
  const l=LAYERS[st.step-1]; $('stepn').textContent=`${st.step} of ${n}`; $('steptxt').innerHTML=''; const b=document.createElement('b'); b.textContent=l.name+'. '; b.style.color='var(--ink)'; const w=document.createElement('span'), hv=Math.max(...C.members.filter(m=>m.layer===l.id&&!m.sheet).map(lbs),0); w.className='who'; w.textContent=l.who+(l.id==='sweep'&&C.D.sweep?`. The hall sweep weighs about ${Math.round(C.D.sweepLb)} lb, in one lift`:hv?`. Heaviest piece about ${Math.max(1,Math.round(hv))} lb`:''); $('steptxt').append(b,l.step,w);
  $('step').value=st.step; $('explode').value=st.explode; [...$('views').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===st.view));
  document.querySelectorAll('.seg button').forEach(b=>b.setAttribute('aria-pressed',String(st[b.parentNode.dataset.k])===b.dataset.v));
  document.querySelectorAll('#layers input').forEach(i=>i.checked=i.dataset.l?!hidden.has(i.dataset.l):st.on[i.dataset.o]);
  document.querySelectorAll('[data-find]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.find===st.find)); }
const inRoom=()=>st.view==='inside'||st.view==='up';
const lamp=new THREE.PointLight('#ffe2bd',80,0,1.6); scene.add(lamp); lamp.visible=false;
let anim=null; const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
function view(k,now){ if(k==='sheet') makeSheet(); const keep=st.view==='sheet'?st.sel:null; const v={...VIEWS[k]}; if(v.f&&+st.B<6){ const d=(7.6-st.B)*v.f; v.cam=[v.cam[0],v.cam[1],v.cam[2]-d]; v.t=[v.t[0],v.t[1],v.t[2]-d]; } st.view=k; st.find=null; st.sel=keep; st.step=v.step; st.explode=v.ex||0; hidden.clear(); (v.hide||[]).forEach(h=>hidden.add(h)); st.on.ground=k!=='apart'; st.on.dims=k==='plan';
  const wide=k==='sheet'||k==='inside'||k==='up'?1:Math.max(1,(k==='plan'?1.05:1.42)/cam.aspect), T=new THREE.Vector3(...v.t), P=new THREE.Vector3(...v.cam).sub(T).multiplyScalar(wide).add(T); if(k!=='plan'&&P.z<1.6) P.z=1.6;
  setFov(v.fov||34); if(now||calm){ cam.position.copy(P); ctl.target.copy(T); } else anim={p0:cam.position.clone(),t0:ctl.target.clone(),P,T,s:performance.now()}; apply(); say(keep); }
const setFov=f=>{ cam.fov=f; cam.updateProjectionMatrix(); };
Object.entries(VIEWS).forEach(([k,v])=>{ const b=document.createElement('button'); b.textContent=v.n; b.dataset.v=k; b.onclick=()=>view(k); $('views').append(b); });
const chk=(txt,a,v)=>{ const l=document.createElement('label'); l.className='c'; const i=document.createElement('input'); i.type='checkbox'; i.dataset[a]=v; i.id='c-'+v; const tx=document.createElement('span'); tx.textContent=txt; if(a==='l') tx.dataset.n=v; l.append(i,tx); $('layers').append(l);
  i.onchange=()=>{ if(a==='l') i.checked?hidden.delete(v):hidden.add(v); else st.on[v]=i.checked; if(v==='bySize'){ rebuild(); if(st.view==='sheet') view('sheet',true); } else { if(st.view==='sheet'&&v!=='bySize') view('finished'); apply(); } }; };
chk('Dimensions','o','dims'); chk('Color by lumber size','o','bySize'); chk('Ground and trees','o','ground'); chk('Person, 5 ft 9 in','o','person'); LAYERS.forEach(l=>chk(l.name,'l',l.id));
$('step').oninput=e=>{ const n=+e.target.value; if(['sheet','inside','up','plan'].includes(st.view)) view('finished',true); st.step=n; st.view=''; hidden.clear(); st.find=null; if(st.step===1) st.on.ground=false; else st.on.ground=true; apply(); };
$('explode').oninput=e=>{ const n=+e.target.value; if(['sheet','inside','up','plan'].includes(st.view)) view('apart',true); st.explode=n; if(st.explode) st.on.ground=false; apply(); };
document.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>{ const k=b.parentNode.dataset.k; st[k]=+b.dataset.v; st.sel=null; if(k==='open'||k==='eve'){ swing(); apply(); return; } rebuild(); say(); if(st.view==='sheet'){ view('sheet',true); } else if(k==='B'&&st.view) view(st.view); });

// ---- picking
function say(m){ const [b,s]=$('pick').children; if(!m){ if(st.view==='sheet'&&!st.find){ b.textContent='All the lumber, laid out'; s.textContent=stage.clientWidth<600?'Grey is offcut. Click a piece to see what it is.':'Each row is one length to buy, and grey is offcut. Drag to move, scroll to zoom, click a piece, then pick a view to see where it goes.'; return; }
  b.textContent=st.find?`${st.find} pieces highlighted`:'Click any stick'; s.textContent=st.find?'Press the size again, or choose a view, to clear it.':'You get its size, length and weight. Drag to turn, scroll to zoom.'; return; }
  b.textContent=m.name; if(m.sheet){ s.textContent=m.nom==='Concrete'?`${(volume(m)/27).toFixed(2)} cubic yards of concrete`:'Sheet, metal or coating material, counted under Also needed.'; return; }
  const same=C.members.filter(o=>o.name===m.name&&o.nom===m.nom).length, a=ACTUAL[m.nom]; s.textContent=`${m.nom} (really ${a[0]} x ${a[1]} in), cut ${ftin(m.len)}, about ${Math.max(1,Math.round(lbs(m)))} lb. ${same} like it.`; }
const ray=new THREE.Raycaster(); let down;
renderer.domElement.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);
renderer.domElement.addEventListener('pointerup',e=>{ if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5) return; const r=renderer.domElement.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),cam); if(st.view==='sheet'){ const h=ray.intersectObjects(sheetPicks,false)[0], m=h&&h.object.userData.list[h.object.userData.tri[h.faceIndex]]; markPiece(h); st.sel=m||null; dirty=true; say(m); return; }
  const h=ray.intersectObjects(picks.filter(o=>{ for(let q=o;q;q=q.parent) if(!q.visible) return false; return true; }),false)[0];
  st.find=null; if(!h){ st.sel=null; apply(); say(); return; } const u=h.object.userData, m=u.m||u.list[u.tri[h.faceIndex]]; st.sel=m; apply(); say(m); });

// ---- figures
let T,K;
function figures(){ const D=C.D; T=takeoff(C.members); K=checks(C); const bf=T.reduce((t,r)=>t+r.bf,0), el=(p,t,txt,c)=>{const e=document.createElement(t); if(txt!=null) e.textContent=txt; if(c) e.className=c; p.append(e); return e;};
  $('sub').textContent=`The sylvan cabin, lifted onto an open ${D.bw} x ${Math.round(D.bl)} ft timber base. The stair climbs to a landing at the door, and the window-seat bay hangs on two curved struts.`;
  const fig=(box,rows)=>{ box.textContent=''; rows.forEach(([a,b])=>{ const d=el(box,'div'); el(d,'b',a); el(d,'span',b); }); };
  fig($('facts'),[[fmt(D.gross),'sq ft to the outside of the siding'],[fmt(D.inside),'sq ft of floor inside'],[ftin(Math.round(D.peak*12)/12),'ground to the top']]);
  const buy=T.reduce((t,r)=>t+Object.values(r.stock).reduce((a,b)=>a+b,0),0), heavy=Math.max(...T.map(r=>r.heavy));
  fig($('totals'),[[fmt(bf),'board feet to buy'],[fmt(buy),'sticks and boards'],[(D.concrete/27).toFixed(1),'cubic yards of concrete'],[fmt(heavy)+' lb','heaviest single stick'],[fmt(D.sweepLb)+' lb',D.sweep?'hall sweep, lifted in one piece':'hall sweep, built in place']]);
  $('gross').textContent=D.gross.toFixed(1); $('landing').textContent=D.landing.toFixed(0); $('peakh').textContent=ftin(Math.round(D.peak*12)/12); $('storytxt').textContent=D.F<=6?'That is under the 6 ft line, so the space below should not count as a story.':'That is over the 6 ft line, so the county may count the cabin as two stories, and then the no-permit rule would not cover it. The low base keeps the floor under 6 ft.'; $('roofplan').textContent=fmt(D.roofPlan); $('floorh').textContent=ftin(Math.floor(D.F*24)/24); $('split').textContent=`${D.parts[0].toFixed(1)} for the hall, ${D.parts[1].toFixed(1)} for the entry and ${D.parts[2].toFixed(1)} for the bay`; $('sweepnow').textContent=D.sweep?'The model shows the bent and glued one now.':'The model shows the sawn and bolted one now.';
  const tb=$('lumber'); tb.textContent=''; T.forEach(r=>{ const tr=el(tb,'tr'), a=el(tr,'td'), b=el(a,'button'); const sw=el(b,'span',null,'sw'); sw.style.background=SIZE_COLOR[r.nom]; b.append(r.nom); b.dataset.find=r.nom; b.setAttribute('aria-pressed','false');
    b.onclick=()=>{ st.sel=null; const f=st.find===r.nom?null:r.nom; if(['inside','up','plan'].includes(st.view)) view('finished'); st.find=f; if(st.find&&st.view!=='sheet'){ st.step=ALL; hidden.clear(); } apply(); say(); $('app').scrollIntoView({behavior:calm?'auto':'smooth'}); };
    el(tr,'td',Object.entries(r.stock).map(([l,n])=>`${n} at ${l} ft`).join(', ')); el(tr,'td',fmt(r.count),'n'); el(tr,'td',fmt(r.heavy)+' lb','n wide'); el(tr,'td',fmt(r.bf),'n');
    el(tr,'td',Object.entries(r.parts).map(([n,p])=>`${n} ${p.n} (${p.hi-p.lo<.06?p.hi.toFixed(1):p.lo.toFixed(1)+' to '+p.hi.toFixed(1)})`).join(', '),'wide'); });
  const ot=$('other'); ot.textContent='';
  [`${(D.concrete/27).toFixed(1)} cubic yards of concrete: a ring footing 24 in wide and ${Math.round(D.ringDepth*12)} in deep, eight 16 in piers and a stair pad, with rebar to an engineer's layout`,`8 heavy steel post bases for 8x8s, with 16 hold-downs (Simpson HDU5 or equal), two to a post, and 8 corner hold-downs for the hall walls`,`${ringBolts(C)} bolts, 3/4 in, with a round iron washer on each face, for the base and the struts`,'Long structural screws for the braces, steel straps at the post tops and beams, and joist ties',
   `${sheets(C,'Plywood')} sheets of 1/2 in plywood for the walls, ${roofPly(C)} sheets of 3/8 in for the two roof layers, and ${floorPly(C)+curvePly(C)} sheets of 3/4 in: ${floorPly(C)} tongue and groove for the floor, and ${curvePly(C)} for the ridge webs, window rings and door arch, all 4 x 8 ft`,
   `${D.cedar?'Cedar shingles and plum stain':'Plum asphalt shingles'} and sticky roof membrane for about ${fmt(D.roofA)} sq ft of roof`,
   D.sweep?`About ${glueGal(C)} gallons of slow-setting marine epoxy, and about 25 clamps`:'About 60 galvanized 1/2 in bolts for the sawn sweeps and ends',`About ${fmt(Math.ceil(D.capLin))} ft of painted metal, bent to order for the caps${D.back?' and the back wall band':''}, and painted ridge flashing`,`${D.nBr} galvanized steel brackets for the sweeps, and steel side plates and bands for the 3 upturned ends`,
   '6 stock windows with tempered glass: two 24 x 24 in, three 30 x 30 in and one 36 x 36 in, each set behind a round ring. The 36 in one is over the window seat, so buy it fixed, not opening','One ready-hung outside door, 36 x 80 in','About 1 ton of flat stone to dress the eight piers',
   'Sloped rafter hangers, rafter ties at every rafter and tail','Nails, screws and bolts, house wrap, flashing tape, paint and stain, gravel under the base. Insulation and interior finish are not included'].forEach(t=>el(ot,'li',t));
  const pt=$('patterns'); pt.textContent=''; T.filter(r=>!isBoard(r.nom)).forEach(r=>{ const sec=el(pt,'section'); el(sec,'h3',r.nom); const seen=new Map(); r.bins.forEach(b=>{ const k=b.size+'|'+b.items.map(i=>i.m.name+i.m.len.toFixed(2)).join('|'); seen.has(k)?seen.get(k).n++:seen.set(k,{b,n:1}); });
    seen.forEach(({b,n})=>{ const d=el(sec,'div',null,'pat'); el(d,'b',`${n} at ${b.size} ft`); const bar=el(d,'div',null,'stock'); bar.style.width=b.size/22*100+'%'; b.items.forEach(({m})=>{ const c=el(bar,'span',ftin(m.len)); c.style.width=m.len/b.size*100+'%'; c.title=`${m.name}, ${ftin(m.len)}`; });
      const g=new Map(); b.items.forEach(({m})=>{ const k=`${m.name}, ${ftin(m.len)}`; g.set(k,(g.get(k)||0)+1); }); el(d,'small',[...g].map(([k,c])=>c>1?`${c} of ${k}`:k).join('; ')); }); });
  const cb=$('checks'); cb.textContent=''; K.list.forEach(k=>{ const d=el(cb,'div',null,'meter'), a=el(d,'div'); el(a,'b',k.name); el(a,'small',k.how); const bar=el(d,'div',null,'bar'), i=el(bar,'i'); i.style.width=Math.min(100,k.r*100)+'%'; if(k.r>.9) i.className='hot'; const f=v=>k.unit==='in'?v.toFixed(2):fmt(v); const c=el(d,'div'); el(c,'b',Math.round(k.r*100)+'%'+(k.r>1?', over the limit':'')); el(c,'small',`${f(k.use)} of ${f(k.lim)} ${k.unit}`); }); }
const csv=()=>{ const q=s=>`"${String(s).replace(/"/g,'""')}"`, rows=[['Size','Part','Pieces','Shortest cut (ft)','Longest cut (ft)','Buy this size as','Board feet to buy']]; T.forEach(r=>Object.entries(r.parts).forEach(([n,p],i)=>rows.push([r.nom,n,p.n,p.lo.toFixed(2),p.hi.toFixed(2),i?'':Object.entries(r.stock).map(([l,k])=>`${k} at ${l} ft`).join('; '),i?'':Math.round(r.bf)]))); return rows.map(r=>r.map(q).join(',')).join('\n'); };
const msg=t=>{ $('msg').textContent=t; };
$('csv').onclick=()=>navigator.clipboard.writeText(csv()).then(()=>msg('Copied. Paste it into a spreadsheet.'),()=>msg('Your browser blocked copying.'));
export function stl(){ const t=[]; root.updateMatrixWorld(true); C.members.forEach(m=>{ const p=geo(m,'#fff').attributes.position.array; t.push(p); }); const n=t.reduce((a,p)=>a+p.length/9,0), d=new DataView(new ArrayBuffer(84+n*50)); d.setUint32(80,n,true); let o=84; t.forEach(p=>{ for(let i=0;i<p.length;i+=9){ o+=12; for(let j=0;j<9;j++){ d.setFloat32(o,p[i+j]*12,true); o+=4; } o+=2; } }); return d.buffer; }
{ const go=(id,f,data)=>{ $(id).hidden=false; $(id).onclick=()=>{ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([data()])); a.download=f; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),5000); msg('Saved.'); }; }; go('csvdl',`sylvan-elevated-cut-list-${+st.B<6?'low':'tall'}-base.csv`,csv); go('stl',`sylvan-elevated-model-${+st.B<6?'low':'tall'}-base.stl`,stl); }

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
