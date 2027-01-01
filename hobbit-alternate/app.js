import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {build,takeoff,checks,volume,lbs,layersFor,ACTUAL,turn,ends} from './cabin.js';
import {sheets,ply34,roofPly,floorPly,curvePly,rollArea} from './costs.js';

const $=i=>document.getElementById(i), stage=$('stage'), fmt=n=>Math.round(n).toLocaleString('en-US');
const ftin=f=>{let i=Math.round(f*12*4)/4;const a=Math.floor(i/12);i-=a*12;const w=Math.floor(i),r={0:'',.25:' 1/4',.5:' 1/2',.75:' 3/4'}[i-w];return ((a?a+' ft ':'')+((w||r||!a)?`${w||!r?w:''}${r}`.trim()+' in':'')).trim();};
const SIZE_COLOR={'2x12':'#b3261e','2x10':'#e0701a','2x8':'#c2387e','2x6':'#1f6fb2','6x8 treated':'#1d8a7a','2x4':'#5bb0c9','2x2':'#e58fb0','4x6':'#4f5bd5','6x6':'#7b3f98','1x8':'#6f5a4c','1x6':'#a08a78','1x4':'#d9a800'};
const st={round:0,live:1,open:0,step:12,explode:0,view:'finished',on:{ground:true,dims:false,person:true,bySize:false},find:null}; let LAYERS=layersFor(st); const ALL=LAYERS.length;

// ---- renderer and scene
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:false});
renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate=false;
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.12;
stage.prepend(renderer.domElement);
const scene=new THREE.Scene(), fogC=new THREE.Color('#b9c5ca'); scene.fog=new THREE.Fog(fogC,75,260);
const cam=new THREE.PerspectiveCamera(34,1,.4,900); cam.up.set(0,0,1);
const ctl=new OrbitControls(cam,renderer.domElement); ctl.enableDamping=true; ctl.dampingFactor=.09; ctl.minDistance=2; ctl.maxDistance=420; ctl.zoomSpeed=.8;
scene.add(new THREE.HemisphereLight('#dfeaf2','#8a7f6a',2.5));
const sun=new THREE.DirectionalLight('#ffe3c2',3.0); sun.position.set(-38,-46,40); sun.castShadow=true; sun.shadow.mapSize.set(4096,4096); sun.shadow.bias=-.0004; sun.shadow.normalBias=.03;
Object.assign(sun.shadow.camera,{left:-26,right:26,top:26,bottom:-26,near:10,far:140}); sun.target.position.set(0,0,7); scene.add(sun,sun.target);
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
const MAT={}; for(const [k,rough] of Object.entries({timber:.78,treated:.85,stud:.9,ply:.9,siding:.9,trim:.8,door:.65,shelf:.75,stave:.8,shingle:.95})) MAT[k]=new THREE.MeshStandardMaterial({map:wood,bumpMap:wood,bumpScale:.7,vertexColors:true,roughness:rough});
for(const [k,o] of Object.entries({soil:{roughness:1},rubber:{roughness:.9},roll:{roughness:1},stone:{roughness:1}})) MAT[k]=new THREE.MeshStandardMaterial({vertexColors:true,...o});
MAT.concrete=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1});
const plain=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8});
const hot=new THREE.MeshStandardMaterial({color:'#f0a515',emissive:'#a85c00',emissiveIntensity:.5,roughness:.6,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
const ghost=new THREE.MeshStandardMaterial({color:'#e8e2dc',transparent:true,opacity:.13,depthWrite:false,roughness:1});
const TINT={timber:'#a9774a',treated:'#8d8f63',stud:'#dcbf94',ply:'#cfa970',siding:'#f0dfb4',trim:'#6a4026',door:'#2f6b5a',stave:'#b98450',shingle:'#9b7a58',shelf:'#8a5433',soil:'#5d5a33',rubber:'#37383a',roll:'#55703f',stone:'#8f8b84',concrete:'#a5a39d'};

// Prism with grain running along the member, darker or lighter end grain, slight colour change per piece.
function geo(m,color,place=true){ const pos=[],nor=[],uv=[],col=[], P=m.pts, n=P.length, X=m.plane==='x';
  const fl=(t,u,z)=>m.fa||m.fb?ends(m,u,z)[t===m.a?0:1]:t, v3=([u,z],t)=>X?[u,fl(t,u,z),z]:[fl(t,u,z),u,z], tri=(...v)=>v.forEach(p=>pos.push(...p));
  const ccw=THREE.ShapeUtils.area(P.map(p=>new THREE.Vector2(...p)))>0, Q=ccw?P:[...P].reverse(), V=Q.map(p=>new THREE.Vector2(...p));
  const faces=THREE.ShapeUtils.triangulateShape(V,[]);
  // (u,z) with u=x, extruded along y: x cross z = -y
  faces.forEach(([a,b,c])=>{ const A=X?m.a:m.b,B=X?m.b:m.a; tri(v3(Q[a],A),v3(Q[b],A),v3(Q[c],A)); tri(v3(Q[c],B),v3(Q[b],B),v3(Q[a],B)); });
  for(let i=0;i<n;i++){ const p=Q[i],r=Q[(i+1)%n],A=X?m.a:m.b,B=X?m.b:m.a; tri(v3(p,A),v3(p,B),v3(r,B)); tri(v3(p,A),v3(r,B),v3(r,A)); }
  let ax; if(m.axis[0]==='d'){ const h=Math.hypot(1,m.slope); ax=X?[1/h,0,m.slope/h]:[0,1/h,m.slope/h]; } else ax={x:[1,0,0],y:[0,1,0],z:[0,0,1]}[m.axis];
  const o1=rnd(),o2=rnd(), flatC=['ply','soil','rubber','roll'].includes(m.mat), base=new THREE.Color(color).multiplyScalar(flatC?1:.84+rnd()*.32), endc=base.clone().multiplyScalar(m.mat==='concrete'||flatC?1:.72);
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),N=new THREE.Vector3(),A=new THREE.Vector3(...ax),T=new THREE.Vector3();
  for(let i=0;i<pos.length;i+=9){ a.fromArray(pos,i);b.fromArray(pos,i+3);c.fromArray(pos,i+6); N.copy(b).sub(a).cross(c.clone().sub(a)).normalize(); const e=Math.abs(N.dot(A))>.6; T.crossVectors(N,A).normalize();
    for(const p of [a,b,c]){ nor.push(N.x,N.y,N.z); const k=e?endc:base; col.push(k.r,k.g,k.b); e?uv.push(p.x*.05+p.y*.05+o1,p.z*.6+o2):uv.push(p.dot(A)/7+o1,p.dot(T)/1.7+o2); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); if(place&&m.rot) g.rotateZ(m.rot); return g; }

// ---- surroundings
const ground=new THREE.Group(); scene.add(ground);
const hill=(x,y)=>{ const r=Math.hypot(x,y); return r<26?0:Math.pow(Math.min(r-26,75)/60,1.6)*(5+4*Math.sin(x*.03+1)+4*Math.cos(y*.035))*(y>0?1:.4); };
{ const g=new THREE.PlaneGeometry(520,520,130,130), p=g.attributes.position, c=[]; for(let i=0;i<p.count;i++){ const x=p.getX(i),y=p.getY(i); p.setZ(i,hill(x,y)-.02); const k=new THREE.Color('#66733f').lerp(new THREE.Color('#8b8450'),rnd()*.55); c.push(k.r,k.g,k.b); }
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); g.computeVertexNormals(); const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1})); m.receiveShadow=true; ground.add(m);
  const cone=[0,1,2,3,4].map(i=>{const k=new THREE.ConeGeometry(2.7-i*.48,4.6,8,1); k.rotateX(Math.PI/2); k.translate(0,0,4.2+i*2.7); return k;}), tr=new THREE.CylinderGeometry(.25,.4,4,6); tr.rotateX(Math.PI/2); tr.translate(0,0,1.8);
  const trees=[]; let guard=0; while(trees.length<230&&guard++<4000){ const a=rnd()*Math.PI*2, r=44+Math.pow(rnd(),.8)*150, x=Math.cos(a)*r,y=Math.sin(a)*r; if(y<-20&&Math.abs(x+y*.55)<34) continue; if(y<-8&&r<95) continue; trees.push([x,y]); }
  const im=new THREE.InstancedMesh(mergeGeometries(cone),new THREE.MeshStandardMaterial({color:'#2f4634',roughness:1,flatShading:true}),trees.length), it=new THREE.InstancedMesh(tr,new THREE.MeshStandardMaterial({color:'#4b3a2e'}),trees.length), o=new THREE.Object3D();
  trees.forEach(([x,y],i)=>{ const s=.9+rnd()*1.2; o.position.set(x,y,hill(x,y)-.3); o.scale.set(s*.85,s*.85,s*(1+rnd()*.5)); o.rotation.z=rnd()*6; o.updateMatrix(); im.setMatrixAt(i,o.matrix); it.setMatrixAt(i,o.matrix); im.setColorAt(i,new THREE.Color().setHSL(.33+rnd()*.05,.22,.42+rnd()*.3)); }); ground.add(im,it); }
// two hazy ridgelines
[[235,'#8fa6b1',30,3],[300,'#a9bac2',52,8]].forEach(([R,c,h,ph])=>{ const pos=[],N=240,H=a=>h*(.62+.2*Math.sin(a*5+ph)+.13*Math.sin(a*13+ph*2)+.07*Math.sin(a*31+ph)+.03*Math.sin(a*83)), P=i=>{const a=i/N*Math.PI*2;return [Math.cos(a)*R,Math.sin(a)*R,H(a)]};
  for(let i=0;i<N;i++){ const a=P(i),b=P(i+1); pos.push(...a,a[0],a[1],-20,...b, ...b,a[0],a[1],-20,b[0],b[1],-20); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); ground.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide,fog:false}))); });
let rocks;
function person(){ const g=new THREE.Group(), m=c=>new THREE.MeshStandardMaterial({color:c,roughness:.9}), add=(geo,c,x,z,ry=0)=>{const o=new THREE.Mesh(geo,m(c)); o.position.set(x,0,z); o.rotation.x=Math.PI/2; o.rotation.y=ry; o.castShadow=true; g.add(o);};
  add(new THREE.CapsuleGeometry(.21,2.3,4,10),'#33404a',-.24,1.4); add(new THREE.CapsuleGeometry(.21,2.3,4,10),'#33404a',.24,1.4); add(new THREE.CapsuleGeometry(.52,1.25,6,14),'#3f5666',0,3.75);
  add(new THREE.CapsuleGeometry(.15,1.7,4,8),'#3f5666',-.66,3.55,.1); add(new THREE.CapsuleGeometry(.15,1.7,4,8),'#3f5666',.66,3.55,-.1); add(new THREE.SphereGeometry(.37,18,14),'#c99874',0,5.38); return g; }
const man=person(); man.position.set(5.6,-11.6,0); man.rotation.z=-.3; scene.add(man);

// ---- cabin
let C,root,groups={},picks=[],lines=[],dimG,tags=[];
const cache=()=>build({round:+st.round,live:+st.live}); let hinge, hingeG;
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
const glass=new THREE.MeshStandardMaterial({color:'#2c3a42',roughness:.12,metalness:.35,emissive:'#ffb45e',emissiveIntensity:.55}), sash=new THREE.MeshStandardMaterial({color:'#5a3722',roughness:.7}), iron=new THREE.MeshStandardMaterial({color:'#2b2624',roughness:.5,metalness:.6}), brass=new THREE.MeshStandardMaterial({color:'#d9a63a',roughness:.3,metalness:.75});
function trim(){ const D=C.D;
  const pane=(w)=>{ const g=new THREE.Group(); g.rotation.z=w.rot; g.userData.trim=1; groups[w.layer].add(g); const o=new THREE.Mesh(new THREE.CylinderGeometry(w.r+.03,w.r+.03,.04,48),glass); o.position.set(w.c,w.f+.04,w.z); o.raycast=()=>{}; g.add(o);
    for(const v of [0,1]) box(v?.09:2*w.r,.09,v?2*w.r:.09,w.c,w.f-.03,w.z,sash,g); }; C.wins.forEach(pane);
  { const k=new THREE.Mesh(new THREE.SphereGeometry(1.02,32,12,0,Math.PI*2,0,Math.PI/2),glass); k.rotation.x=Math.PI/2; k.scale.y=.42; k.position.set(0,0,D.zct+.04); k.raycast=()=>{}; k.userData.trim=1; groups.cover.add(k); for(const [x,y,w,d] of [[0,1.04,2.3,.14],[0,-1.04,2.3,.14],[1.04,0,.14,2.3],[-1.04,0,.14,2.3]]) box(w,d,.12,x,y,D.zct+.03,iron,groups.cover); }
  const d=C.door, F=D.F, fy=D.TUN.entry.D, fin=-fy+3.5/12, out=d.round?fin-.125:-fy-.06; // straps, knob in the middle
  if(d.round){ d.zs.forEach(z=>{ const len=d.len+(Math.abs(z-(D.zD-F))<.1?.9:0); box(len,.035,.2,d.ax+.12+len/2,fin+.02,F+z,iron,hinge); const p=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,.34,14),iron); p.rotation.x=Math.PI/2; p.position.set(d.ax,d.ay,F+z); p.raycast=()=>{}; p.userData.trim=1; groups.door.add(p); box(.3,.05,.42,d.ax-.16,fin+.025,F+z,iron,groups.door); });
    for(const s of [0,1]){ const k=new THREE.Mesh(new THREE.SphereGeometry(.17,24,16),brass); k.position.set(0,s?fin+.14:out-.14,D.zD); k.raycast=()=>{}; k.userData.trim=1; hinge.add(k); const r=new THREE.Mesh(new THREE.CylinderGeometry(.24,.24,.04,28),brass); r.position.set(0,s?fin+.02:out-.02,D.zD); r.raycast=()=>{}; r.userData.trim=1; hinge.add(r); } box(.5,.06,.22,D.rD-.35,fin+.04,D.zD,iron,hinge); }
  else { d.zs.forEach(z=>box(1.9,.03,.17,-.5,out-.015,F+z,iron,hinge)); const k=new THREE.Mesh(new THREE.SphereGeometry(.13,20,14),brass); k.position.set(1.2,out-.12,F+3.2); k.raycast=()=>{}; k.userData.trim=1; hinge.add(k); const k2=k.clone(); k2.raycast=()=>{}; k2.userData.trim=1; k2.position.y=-fy+.22; hinge.add(k2);
    const n=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.05,32),glass); n.position.set(0,out-.005,F+5.35); n.raycast=()=>{}; n.userData.trim=1; hinge.add(n); const t=new THREE.Mesh(new THREE.TorusGeometry(.36,.05,10,36),brass); t.rotation.x=Math.PI/2; t.position.set(0,out-.03,F+5.35); t.raycast=()=>{}; t.userData.trim=1; hinge.add(t); }
  // porch lamp over the door, and a lamp inside the tunnel
  { const l=new THREE.Mesh(new THREE.SphereGeometry(.13,16,12),new THREE.MeshStandardMaterial({color:'#ffd58a',emissive:'#ffb040',emissiveIntensity:1.6})); l.position.set(0,-fy-.5,D.TUN.entry.zV+D.TUN.entry.w-.72); l.raycast=()=>{}; l.userData.trim=1; groups.tunnel.add(l); box(.02,.02,.5,0,-fy-.5,D.TUN.entry.zV+D.TUN.entry.w-.33,iron,groups.tunnel); }
  swing(); turf(); garden(); }
const swing=()=>{ if(hingeG) hingeG.rotation.z=(st.open?1:0)*C.door.swing*Math.PI/180; };
// moss, sedum and ferns on the living roof
const inst=(geo,mat,n)=>{ const m=new THREE.InstancedMesh(geo,mat,n); m.raycast=()=>{}; m.receiveShadow=true; m.userData.trim=1; return m; };
function turf(){ if(!C.D.live) return; const D=C.D, o=new THREE.Object3D(), up=new THREE.Vector3(0,0,1), nv=new THREE.Vector3(), M=()=>new THREE.MeshStandardMaterial({roughness:1}), g=groups.cover, n0=D.nT+D.TH+.02;
  const where=(d,w,i)=>{ const a=i*Math.PI/4, [u,z]=D.P(d,n0), f=D.ph(d), x=w*D.K8*d, c=Math.cos(a), s=Math.sin(a); nv.set(Math.sin(f)*s,-Math.sin(f)*c,Math.cos(f)); return [x*c-u*s,x*s+u*c,z]; };
  const put=(im,i,sx,sy,sz,c,tilt=0,pad=.12)=>{ const d=Math.sqrt(1.55**2+rnd()*((D.E-pad)**2-1.55**2)), p=where(d,(rnd()*2-1)*.98,i%8); o.quaternion.setFromUnitVectors(up,nv.clone().addScaledVector(new THREE.Vector3(rnd()-.5,rnd()-.5,0),tilt).normalize()); o.rotateZ(rnd()*6); o.position.set(...p); o.scale.set(sx,sy,sz); o.updateMatrix(); im.setMatrixAt(i,o.matrix); im.setColorAt(i,c); };
  const col=(a,b)=>new THREE.Color(a).lerp(new THREE.Color(b),rnd()), lump=inst(new THREE.IcosahedronGeometry(1,1),M(),3400); for(let i=0;i<3400;i++){ const s=.1+rnd()*.2; put(lump,i,s*1.4,s*1.4,s*.5,col('#4c6a24','#8a9a3c')); }
  const bl=new THREE.ConeGeometry(.03,1,3,1); bl.rotateX(Math.PI/2); bl.translate(0,0,.5); const im=inst(bl,M(),9000); for(let i=0;i<9000;i++) put(im,i,1,1,.16+rnd()*.34,col('#577a2b','#a8ad52'),.9);
  const fl=inst(new THREE.IcosahedronGeometry(.05,0),M(),420), cs=['#f2e9c9','#e7c63d','#d98ba6','#ffffff']; for(let i=0;i<420;i++) put(fl,i,1,1,1,new THREE.Color(cs[i%4]));
  const e=inst(new THREE.IcosahedronGeometry(1,1),M(),360); for(let i=0;i<360;i++){ const p=where(D.E+.02,(rnd()*2-1),i%8), s=.1+rnd()*.13; o.rotation.set(0,0,rnd()*6); o.position.set(p[0],p[1],p[2]-.03-rnd()*.1); o.scale.set(s,s*1.3,s); o.updateMatrix(); e.setMatrixAt(i,o.matrix); e.setColorAt(i,col('#4c6a24','#8a9a3c')); } lump.castShadow=true; g.add(lump,im,fl,e); }
// planting, a stone path and stones under the eaves. None of it is counted in the lists
// a point just outside the walls: k runs 0 to 1 round the building from one side of the front door to the other, o is how far out
function edge(k,o){ const D=C.D, e=D.TUN.entry, n=D.TUN.nook, a=D.Y+.1, c=D.K8*a, ys=-e.D-.1, j=-(a-(e.w+.1-c)), P=[[e.w-.9,ys],[e.w+.1,ys],[e.w+.1,j],[a,-c],[a,c],[c,a],[-c,a],[-a,c],[-a,n.w+.1],[-n.D-.1,n.w+.1],[-n.D-.1,-n.w-.1],[-a,-n.w-.1],[-a,-c],[-e.w-.1,j],[-e.w-.1,ys],[-e.w+.9,ys]]; let L=0; const seg=P.slice(1).map((p,i)=>{ const l=Math.hypot(p[0]-P[i][0],p[1]-P[i][1]); L+=l; return l; }); let s=k*L, i=0; while(i<seg.length-1&&s>seg[i]) s-=seg[i++];
  const [x0,y0]=P[i],[x1,y1]=P[i+1], dx=(x1-x0)/seg[i], dy=(y1-y0)/seg[i]; return [x0+dx*s+dy*o,y0+dy*s-dx*o]; }
let gardenG; function garden(){ if(gardenG){ ground.remove(gardenG); gardenG.traverse(o=>o.geometry?.dispose()); } gardenG=new THREE.Group(); ground.add(gardenG); const o=new THREE.Object3D(), M=()=>new THREE.MeshStandardMaterial({roughness:1,flatShading:true}), bushes=inst(new THREE.IcosahedronGeometry(1,1),M(),150), fl=inst(new THREE.IcosahedronGeometry(.07,0),M(),420), cs=['#e9c63f','#d9768f','#f4efdf','#8f79bd'];
  const spot=()=>edge(rnd()*.9,1.0+rnd()*1.0);
  for(let i=0;i<150;i++){ const [x,y]=spot(), s=.34+rnd()*.42; o.position.set(x,y,s*.55); o.rotation.set(0,0,rnd()*6); o.scale.set(s,s,s*.95); o.updateMatrix(); bushes.setMatrixAt(i,o.matrix); bushes.setColorAt(i,new THREE.Color('#3d5a2a').lerp(new THREE.Color('#77893d'),rnd())); }
  for(let i=0;i<420;i++){ const [x,y]=spot(); o.position.set(x,y,.65+rnd()*.6); o.scale.setScalar(.7+rnd()*.8); o.updateMatrix(); fl.setMatrixAt(i,o.matrix); fl.setColorAt(i,new THREE.Color(cs[i%4])); }
  const path=inst(new THREE.CylinderGeometry(1,1.05,.16,9),M(),11); for(let i=0;i<11;i++){ o.rotation.set(Math.PI/2,rnd()*6,0); o.position.set(Math.sin(i*.55)*.9+(i%2?.35:-.35),-12.7-i*1.75,.03); o.scale.set(.75+rnd()*.3,1,.6+rnd()*.25); o.updateMatrix(); path.setMatrixAt(i,o.matrix); path.setColorAt(i,new THREE.Color('#9a968c').multiplyScalar(.85+rnd()*.3)); } bushes.castShadow=fl.castShadow=true; gardenG.add(bushes,fl,path); }
// round timber washers with a hex nut, one on each face
const washG=(()=>{ const w=new THREE.LatheGeometry([[0,.052],[.05,.052],[.062,.04],[.098,.034],[.118,.018],[.125,0]].map(p=>new THREE.Vector2(...p)),20), n=new THREE.CylinderGeometry(.052,.052,.055,6), e=new THREE.CylinderGeometry(.031,.031,.05,10); n.translate(0,.075,0); e.translate(0,.115,0);
  return mergeGeometries([w.toNonIndexed(),n.toNonIndexed(),e.toNonIndexed()]); })(), washM=new THREE.MeshStandardMaterial({color:'#3a3634',roughness:.45,metalness:.7,side:THREE.DoubleSide});
function hardware(){ const by={}; C.hw.forEach(h=>(by[h.layer]??=[]).push(h)); const up=new THREE.Vector3(0,1,0), d=new THREE.Vector3(), o=new THREE.Object3D();
  for(const [l,a] of Object.entries(by)){ const im=new THREE.InstancedMesh(washG,washM,a.length*2); a.forEach((h,i)=>[-1,1].forEach((s,k)=>{ d.set(h.along==='x'?s:0,h.along==='y'?s:0,0); o.position.set(h.x,h.y,h.z).addScaledVector(d,h.half); o.quaternion.setFromUnitVectors(up,d); o.updateMatrix(); im.setMatrixAt(i*2+k,o.matrix); })); im.castShadow=true; im.raycast=()=>{}; groups[l].add(im); } }

// ---- cut sheet: every piece laid flat in the stock length it is cut from
let sheet=null, sheetPicks=[], sheetTags=[], mark=null; const isBoard=n=>/^1x/.test(n);
const flat=(m,color)=>{ const g=geo(m,color,false), p=g.attributes.position, X=m.plane==='x'; let ax=m.axis[0]==='d'?[1,m.slope]:m.axis==='z'?[0,1]:m.axis===m.plane?[1,0]:null;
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

function stones(){ const n=190, g=new THREE.DodecahedronGeometry(1,0); rocks=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({color:'#8d8a84',roughness:1,flatShading:true}),n); const o=new THREE.Object3D(), bw=0;
  for(let i=0;i<n;i++){ let [x,y]=edge(rnd(),.1+rnd()*.9);
    const s=.18+rnd()*.32; o.position.set(x,y,s*.35); o.scale.set(s*1.3,s,s*.8); o.rotation.set(rnd()*.5,rnd()*.5,rnd()*6); o.updateMatrix(); rocks.setMatrixAt(i,o.matrix); rocks.setColorAt(i,new THREE.Color().setScalar(.7+rnd()*.5)); }
  rocks.castShadow=rocks.receiveShadow=true; ground.add(rocks); }

// ---- dimensions
function dims(){ tags.forEach(t=>t.el.remove()); tags=[]; dimG=new THREE.Group(); root.add(dimG); const D=C.D, sets={0:[],1:[],2:[]}; let pts; const line=(a,b)=>pts.push(...a,...b);
  const dim=(a,b,off,txt,top=0)=>{ pts=sets[top]; const A=a.map((v,i)=>v+off[i]),B=b.map((v,i)=>v+off[i]); line(A,B); line(a,A.map((v,i)=>v+off[i]*.08)); line(b,B.map((v,i)=>v+off[i]*.08)); const el=document.createElement('div'); el.className='tag'; el.textContent=txt; stage.append(el); tags.push({el,top,p:new THREE.Vector3((A[0]+B[0])/2,(A[1]+B[1])/2,(A[2]+B[2])/2)}); };
  const e=D.TUN.entry, n=D.TUN.nook, Y=D.Y, Fz=D.F, two=v=>ftin(Math.round(v*12)/12);
  dim([-Y,Y,Fz],[Y,Y,Fz],[0,2.6,0],`${two(2*Y)} hall`); dim([Y,-Y,Fz],[Y,Y,Fz],[3,0,0],`${two(2*Y)} hall`,1); dim([-e.w,-e.D,Fz],[e.w,-e.D,Fz],[0,-2.4,0],`${two(2*e.w)} entry`,1); dim([e.w,-e.D,Fz],[e.w,-Y,Fz],[1.6,0,0],two(e.D-Y),1); dim([-n.D,-n.w,Fz],[-n.D,n.w,Fz],[-2.2,0,0],`${two(2*n.w)} nook`,1); dim([-n.D,n.w,Fz],[-Y,n.w,Fz],[0,1.7,0],two(n.D-Y),1);
  dim([0,-e.D,0],[0,-e.D,D.peak],[-Y-4.4,0,0],`${two(D.peak)} to the top`); dim([Y,0,Fz],[Y,0,D.zP],[3.4,0,0],`${ftin(D.H)} walls`); dim([-e.w,-e.D,Fz],[e.w,-e.D,Fz],[0,-2.6,-1],`${two(2*e.w)} entry`);
  for(const k in sets){ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(sets[k],3)); const l=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:'#4a120f'})); l.userData.k=+k; dimG.add(l); } }

// ---- what is visible
const VIEWS={finished:{n:'Finished',step:ALL,cam:[-19,-33,8.6],t:[-1,-1.5,5.6]},front:{n:'The door',step:ALL,cam:[-2.6,-29,5.6],t:[0,-8,5.6]},frame:{n:'Framing',step:ALL,hide:['sheath','roofdeck','cover','skin','door','step','deck','inside'],cam:[-22,-28,17],t:[-.5,-.5,6]},
  ribs:{n:'Dome ribs',step:7,hide:['sheath'],cam:[-13,-24,22],t:[0,0,8]},apart:{n:'Pulled apart',step:ALL,ex:60,cam:[-56,-70,42],t:[0,-1,20]},inside:{n:'Inside',step:ALL,hide:[],cam:[4.9,3.3,6.3],t:[-4.2,-2.9,5.9],fov:78},up:{n:'Look up',step:ALL,hide:[],cam:[3.6,4.2,5.2],t:[-.6,-1.1,11],fov:78},sheet:{n:'Cut sheet',step:ALL,hide:[],cam:[0,0,100],t:[0,0,0]},plan:{n:'Floor plan',step:ALL,hide:[],cam:[-.6,-2.4,56],t:[-.6,-2,4],plan:1}};
let spot=null; const hidden=new Set(), LIFT={footing:0,floor:1,deck:2,step:0,walls:3,sheath:3,skin:3,door:3,inside:3,tunnel:3,hips:4.6,ribs:4.6,roofdeck:6,cover:7.4}, CUT=new THREE.Plane(new THREE.Vector3(0,0,-1),0);
function apply(){ const n=LAYERS.length, onSheet=st.view==='sheet'; root.visible=!onSheet; lamp.visible=inRoom(); glass.emissiveIntensity=inRoom()?.05:.55; glass.color.set(inRoom()?'#cfe0e6':'#2c3a42'); $('pick').classList.toggle('right',onSheet); if(sheet) sheet.visible=onSheet; sheetTags.forEach(t=>t.el.hidden=!onSheet);
  ctl.mouseButtons.LEFT=onSheet?THREE.MOUSE.PAN:THREE.MOUSE.ROTATE; ctl.touches.ONE=onSheet?THREE.TOUCH.PAN:THREE.TOUCH.ROTATE; scene.fog.near=onSheet?2000:75; scene.fog.far=onSheet?4000:260;
  sheetPicks.forEach(o=>o.material=st.find&&o.userData.nom===st.find?hot:o.userData.base); LAYERS.forEach((l,i)=>{ const g=groups[l.id]; g.visible=i<st.step&&!hidden.has(l.id); g.position.z=LIFT[l.id]*st.explode*.055; });
  CUT.constant=C.D.F+4.5; renderer.clippingPlanes=st.view==='plan'?[CUT]:[];
  ground.visible=st.on.ground&&!onSheet; man.visible=st.on.person&&!['plan','sheet','inside','up','apart','front'].includes(st.view); dimG.visible=st.on.dims; const seen=k=>k===1||(st.view==='plan'?k===2:k===0); tags.forEach(t=>t.el.hidden=onSheet||!st.on.dims||!seen(t.top)); dimG.children.forEach(l=>l.visible=seen(l.userData.k));
  const drawn=!['finished','front','inside','up'].includes(st.view)||st.on.bySize||st.find; lines.forEach(e=>e.visible=!!drawn);
  picks.forEach(o=>{ const u=o.userData, nom=u.m?u.m.nom:u.nom; o.material=st.find?(nom===st.find?hot:ghost):(u.m&&u.m===st.sel?hot:u.base); o.castShadow=!st.find||nom===st.find; if(st.find) o.children.forEach(e=>e.visible=nom===st.find); });
  groups.tunnel.children.forEach(o=>{ const m=o.userData.m||o.userData.list?.[0]; if(m) o.visible=!(st.view==='frame'&&['ply','stave','roll'].includes(m.mat)); });
  for(const k of ['skin','door','cover','tunnel']) groups[k].traverse(o=>{ if(o.userData.trim) o.visible=!st.find; });
  document.querySelectorAll('.opt').forEach(b=>b.setAttribute('aria-pressed',!!st.open));
  if(spot){ spot.removeFromParent(); spot.geometry.dispose(); spot=null; } if(st.sel&&!onSheet&&!picks.some(o=>o.userData.m===st.sel)){ spot=new THREE.Mesh(geo(st.sel,'#fff'),hot); spot.raycast=()=>{}; (st.sel.leaf?hinge:groups[st.sel.layer]).add(spot); }
  renderer.shadowMap.needsUpdate=true; dirty=true;
  const l=LAYERS[st.step-1]; $('stepn').textContent=`${st.step} of ${n}`; $('steptxt').innerHTML=''; const b=document.createElement('b'); b.textContent=l.name+'. '; b.style.color='var(--ink)'; const w=document.createElement('span'), hv=Math.max(...C.members.filter(m=>m.layer===l.id&&!m.sheet).map(lbs),0); w.className='who'; w.textContent=l.who+(hv?`. Heaviest piece about ${Math.max(1,Math.round(hv))} lb`:''); $('steptxt').append(b,l.step,w);
  $('step').value=st.step; $('explode').value=st.explode; [...$('views').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===st.view));
  document.querySelectorAll('.seg button').forEach(b=>b.setAttribute('aria-pressed',String(st[b.parentNode.dataset.k])===b.dataset.v));
  document.querySelectorAll('#layers input').forEach(i=>i.checked=i.dataset.l?!hidden.has(i.dataset.l):st.on[i.dataset.o]);
  document.querySelectorAll('[data-find]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.find===st.find)); }
const inRoom=()=>st.view==='inside'||st.view==='up';
const lamp=new THREE.PointLight('#ffe2bd',80,0,1.6); lamp.position.set(.6,.6,8.2); scene.add(lamp); lamp.visible=false;
let anim=null; const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
function view(k,now){ if(k==='sheet') makeSheet(); const keep=st.view==='sheet'?st.sel:null; const v={...VIEWS[k]}; st.view=k; st.find=null; st.sel=keep; st.step=v.step; st.explode=v.ex||0; hidden.clear(); (v.hide||[]).forEach(h=>hidden.add(h)); st.on.ground=k!=='apart'; st.on.dims=k==='plan';
  const wide=k==='sheet'||k==='inside'||k==='up'?1:Math.max(1,(k==='plan'?1.05:1.42)/cam.aspect), T=new THREE.Vector3(...v.t), P=new THREE.Vector3(...v.cam).sub(T).multiplyScalar(wide).add(T); if(k!=='plan'&&P.z<1.6) P.z=1.6;
  setFov(v.fov||34); if(now||calm){ cam.position.copy(P); ctl.target.copy(T); } else anim={p0:cam.position.clone(),t0:ctl.target.clone(),P,T,s:performance.now()}; apply(); say(keep); }
const setFov=f=>{ cam.fov=f; cam.updateProjectionMatrix(); };
Object.entries(VIEWS).forEach(([k,v])=>{ const b=document.createElement('button'); b.textContent=v.n; b.dataset.v=k; b.onclick=()=>view(k); $('views').append(b); });
const chk=(txt,a,v)=>{ const l=document.createElement('label'); l.className='c'; const i=document.createElement('input'); i.type='checkbox'; i.dataset[a]=v; i.id='c-'+v; const tx=document.createElement('span'); tx.textContent=txt; if(a==='l') tx.dataset.n=v; l.append(i,tx); $('layers').append(l);
  i.onchange=()=>{ if(a==='l') i.checked?hidden.delete(v):hidden.add(v); else st.on[v]=i.checked; if(v==='bySize'){ rebuild(); if(st.view==='sheet') view('sheet',true); } else { if(st.view==='sheet'&&v!=='bySize') view('finished'); apply(); } }; };
chk('Dimensions','o','dims'); chk('Color by lumber size','o','bySize'); chk('Ground and trees','o','ground'); chk('Person, 5 ft 9 in','o','person'); LAYERS.forEach(l=>chk(l.name,'l',l.id));
$('step').oninput=e=>{ const n=+e.target.value; if(['sheet','inside','up','plan'].includes(st.view)) view('finished',true); st.step=n; st.view=''; hidden.clear(); st.find=null; if(st.step===1) st.on.ground=false; else st.on.ground=true; apply(); };
$('explode').oninput=e=>{ const n=+e.target.value; if(['sheet','inside','up','plan'].includes(st.view)) view('apart',true); st.explode=n; if(st.explode) st.on.ground=false; apply(); };
document.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>{ const k=b.parentNode.dataset.k; st[k]=+b.dataset.v; st.sel=null; if(k==='open'){ swing(); apply(); return; } rebuild(); say(); if(st.view==='sheet'){ view('sheet',true); } });

// ---- picking
function say(m){ const [b,s]=$('pick').children; if(!m){ if(st.view==='sheet'&&!st.find){ b.textContent='All the lumber, laid out'; s.textContent=stage.clientWidth<600?'Grey is offcut. Click a piece to see what it is.':'Each row is one length to buy, and grey is offcut. Drag to move, scroll to zoom, click a piece, then pick a view to see where it goes.'; return; }
  b.textContent=st.find?`${st.find} pieces highlighted`:'Click any stick'; s.textContent=st.find?'Press the size again, or choose a view, to clear it.':'You get its size, length and weight. Drag to turn, scroll to zoom.'; return; }
  b.textContent=m.name; if(m.sheet){ s.textContent=m.nom==='Concrete'?`${(volume(m)/27).toFixed(2)} cubic yards of concrete`:'Sheet or coating material, counted under Also needed.'; return; }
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
  $('sub').textContent=`A round hall with eight sides under a ${D.live?'living':'cedar-shingled'} dome, with an entry tunnel, a window-seat nook and ${D.round?'a true round door':'an ordinary door in a round front'}.`;
  const fig=(box,rows)=>{ box.textContent=''; rows.forEach(([a,b])=>{ const d=el(box,'div'); el(d,'b',a); el(d,'span',b); }); };
  fig($('facts'),[[fmt(D.gross),'sq ft to the outside of the siding'],[fmt(D.inside),'sq ft of floor inside'],[ftin(Math.round(D.peak*12)/12),'ground to the top']]);
  const buy=T.reduce((t,r)=>t+Object.values(r.stock).reduce((a,b)=>a+b,0),0), heavy=Math.max(...T.map(r=>r.heavy));
  fig($('totals'),[[fmt(bf),'board feet to buy'],[fmt(buy),'sticks and boards'],[(D.concrete/27).toFixed(1),'cubic yards of concrete'],[fmt(heavy)+' lb','heaviest single stick'],[fmt(Math.round(D.cover/100)*100)+' lb',D.live?'of living roof, soaked':'of cedar shingles']]);
  $('gross').textContent=D.gross.toFixed(1); $('roofplan').textContent=fmt(D.roofPlan); $('floorh').textContent=ftin(Math.round(D.F*12)/12); $('tie').textContent=fmt(Math.round(D.tie/50)*50); $('leaf').textContent=D.round?fmt(Math.round(D.leafLb/5)*5):'165'; $('soilw').textContent=fmt(Math.round(D.domeA*35/100)*100); $('eavedeg').textContent=Math.round(D.ph(D.E)*180/Math.PI); $('split').textContent=`${D.parts[0].toFixed(1)} for the hall, ${D.parts[1].toFixed(1)} for the entry and ${D.parts[2].toFixed(1)} for the nook`; $('doornow').textContent=D.round?'The model shows the round door now.':'The model shows the easy version now.';
  const tb=$('lumber'); tb.textContent=''; T.forEach(r=>{ const tr=el(tb,'tr'), a=el(tr,'td'), b=el(a,'button'); const sw=el(b,'span',null,'sw'); sw.style.background=SIZE_COLOR[r.nom]; b.append(r.nom); b.dataset.find=r.nom; b.setAttribute('aria-pressed','false');
    b.onclick=()=>{ st.sel=null; const f=st.find===r.nom?null:r.nom; if(['inside','up','plan'].includes(st.view)) view('finished'); st.find=f; if(st.find&&st.view!=='sheet'){ st.step=ALL; hidden.clear(); } apply(); say(); $('app').scrollIntoView({behavior:calm?'auto':'smooth'}); };
    el(tr,'td',Object.entries(r.stock).map(([l,n])=>`${n} at ${l} ft`).join(', ')); el(tr,'td',fmt(r.count),'n'); el(tr,'td',fmt(r.heavy)+' lb','n wide'); el(tr,'td',fmt(r.bf),'n');
    el(tr,'td',Object.entries(r.parts).map(([n,p])=>`${n} ${p.n} (${p.hi-p.lo<.06?p.hi.toFixed(1):p.lo.toFixed(1)+' to '+p.hi.toFixed(1)})`).join(', '),'wide'); });
  const ot=$('other'); ot.textContent=''; const soilYd=C.members.filter(m=>m.mat==='soil').reduce((t,m)=>t+m.area,0)*4/12/27*1.1;
  [`${(D.concrete/27).toFixed(1)} cubic yards of concrete for 17 pads, 24 in square and 9 in thick, each with a short pier and light rebar`,'17 anchor bolts with plates, and 8 corner hold-downs',
   `${sheets(C,'Plywood')} sheets of 1/2 in plywood for the walls, ${roofPly(C)} sheets of 5/8 in for the dome, and ${ply34(C)} sheets of 3/4 in: ${floorPly(C)} treated for the floor, and ${curvePly(C)} for the arches${D.round?', rings and door':' and rings'}, all 4 x 8 ft`,
   D.live?`One 20 x 20 ft sheet of rubber roofing, a drainage mat and ${soilYd.toFixed(1)} cubic yards of light roof soil with moss, sedum and ferns`:`Cedar shingles and underlayment for about ${fmt(D.domeA)} sq ft of dome, with hip caps`,
   `About ${fmt(rollArea(C))} sq ft of green self-sticking roll roofing for the two tunnels`,'One stock dome skylight, 24 x 24 in, that drops over a wood curb',
   '5 stock windows with tempered glass: two 24 x 24 in, two 30 x 30 in and one 36 x 36 in, each set behind a round ring',D.round?'3 long strap hinges with bolt-on pins, a latch, a center knob and about 21 ft of rubber bulb seal':'One ready-hung outside door, 36 x 80 in, painted to match the boards beside it',
   'Two 16-gauge steel straps, about 3 ft long, across every corner at the top of the walls, and steel straps over the hub','Joist hangers, rafter ties at every rib, and plates at the corners of the soil hoops','Nails, screws and bolts, house wrap, flashing tape, paint or stain, gravel. Insulation and interior finish are not included'].filter(x=>D.live||!/soil hoops/.test(x)||true).forEach(t=>el(ot,'li',D.live?t:t.replace(', and plates at the corners of the soil hoops','')));
  const pt=$('patterns'); pt.textContent=''; T.filter(r=>!isBoard(r.nom)&&r.nom!=='2x2').forEach(r=>{ const sec=el(pt,'section'); el(sec,'h3',r.nom); const seen=new Map(); r.bins.forEach(b=>{ const k=b.size+'|'+b.items.map(i=>i.m.name+i.m.len.toFixed(2)).join('|'); seen.has(k)?seen.get(k).n++:seen.set(k,{b,n:1}); });
    seen.forEach(({b,n})=>{ const d=el(sec,'div',null,'pat'); el(d,'b',`${n} at ${b.size} ft`); const bar=el(d,'div',null,'stock'); bar.style.width=b.size/22*100+'%'; b.items.forEach(({m})=>{ const c=el(bar,'span',ftin(m.len)); c.style.width=m.len/b.size*100+'%'; c.title=`${m.name}, ${ftin(m.len)}`; });
      const g=new Map(); b.items.forEach(({m})=>{ const k=`${m.name}, ${ftin(m.len)}`; g.set(k,(g.get(k)||0)+1); }); el(d,'small',[...g].map(([k,c])=>c>1?`${c} of ${k}`:k).join('; ')); }); });
  const cb=$('checks'); cb.textContent=''; K.list.forEach(k=>{ const d=el(cb,'div',null,'meter'), a=el(d,'div'); el(a,'b',k.name); el(a,'small',k.how); const bar=el(d,'div',null,'bar'), i=el(bar,'i'); i.style.width=Math.min(100,k.r*100)+'%'; if(k.r>.9) i.className='hot'; const f=v=>k.unit==='in'?v.toFixed(2):fmt(v); const c=el(d,'div'); el(c,'b',Math.round(k.r*100)+'%'+(k.r>1?', over the limit':'')); el(c,'small',`${f(k.use)} of ${f(k.lim)} ${k.unit}`); }); }
const csv=()=>{ const q=s=>`"${String(s).replace(/"/g,'""')}"`, rows=[['Size','Part','Pieces','Shortest cut (ft)','Longest cut (ft)','Buy this size as','Board feet to buy']]; T.forEach(r=>Object.entries(r.parts).forEach(([n,p],i)=>rows.push([r.nom,n,p.n,p.lo.toFixed(2),p.hi.toFixed(2),i?'':Object.entries(r.stock).map(([l,k])=>`${k} at ${l} ft`).join('; '),i?'':Math.round(r.bf)]))); return rows.map(r=>r.map(q).join(',')).join('\n'); };
const msg=t=>{ $('msg').textContent=t; };
$('csv').onclick=()=>navigator.clipboard.writeText(csv()).then(()=>msg('Copied. Paste it into a spreadsheet.'),()=>msg('Your browser blocked copying.'));
export function stl(){ const t=[]; root.updateMatrixWorld(true); C.members.forEach(m=>{ const p=geo(m,'#fff').attributes.position.array; t.push(p); }); const n=t.reduce((a,p)=>a+p.length/9,0), d=new DataView(new ArrayBuffer(84+n*50)); d.setUint32(80,n,true); let o=84; t.forEach(p=>{ for(let i=0;i<p.length;i+=9){ o+=12; for(let j=0;j<9;j++){ d.setFloat32(o,p[i+j]*12,true); o+=4; } o+=2; } }); return d.buffer; }
{ const go=(id,f,data)=>{ $(id).hidden=false; $(id).onclick=()=>{ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([data()])); a.download=f; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),5000); msg('Saved.'); }; }; go('csvdl','hobbit-alternate-cut-list.csv',csv); go('stl','hobbit-alternate-model.stl',stl); }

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
