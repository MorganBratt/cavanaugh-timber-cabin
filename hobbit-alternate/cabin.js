// Parametric alternate hobbit cabin: an eight-sided hall with two barrel-vaulted tunnels. Units are feet; x runs across the front, y along the ridge, z is up. The door faces -y.
// Pieces are prisms: an outline in the (x,z) or (y,z) plane, given a thickness along the other axis.
// Options: round = 1 for a true round door (0 is an ordinary door inside a round surround), live = 1 for the living roof.

export const ACTUAL = { // nominal size -> actual inches
  '1x3':[.75,2.5],'1x4':[.75,3.5],'1x6':[.75,5.5],'1x8':[.75,7.25],'2x2':[1.5,1.5],'2x4':[1.5,3.5],'2x6':[1.5,5.5],
  '2x8':[1.5,7.25],'2x10':[1.5,9.25],'2x12':[1.5,11.25],'4x6':[3.5,5.5],'6x6':[5.5,5.5],'6x8 treated':[5.5,7.25]
};
const I = 1/12, PCF = 34, WET = 45; // assumed wood density, lb per cubic foot, dry and treated
export const SOIL = 35, LIGHT = 2;  // living roof soaked, and roll roofing, lb per sq ft of roof

export const layersFor = ({round,live}) => [
  {id:'footing', who:'You and helpers', name:'Pads', step:'Dig 17 holes past the 12 in frost line and pour a square pad and a short pier in each. Eight of them mark the corners of the round hall.'},
  {id:'floor', who:'You and helpers', name:'Sills and joists', step:'Bolt eight treated 6x8 sills into an octagon, add a beam across the middle, then the small floors for the entry and the nook.'},
  {id:'deck', who:'You', name:'Floor', step:'Glue and screw down 3/4 in treated tongue and groove plywood, and trim it to the eight sides. Now you have a flat place to draw every curve full size.'},
  {id:'walls', who:'You and helpers', name:'Eight short walls', step:'Each wall is only 5 ft 7 in long and uses uncut 8 ft studs. Frame them flat, tip them up, and join them at the corners. Two heavy steel straps across every corner turn the top of the walls into one hoop.'},
  {id:'sheath', who:'You', name:'Wall plywood', step:'Nail 1/2 in plywood on all eight walls, then house wrap.'},
  {id:'hips', who:'You and helpers', name:'Hub and eight hip ribs', step:'Hold the eight-sided wood hub up on a temporary post, then lean the hip ribs against it in opposite pairs. When all eight are in and tied, the post comes out and the room is open.'},
  {id:'ribs', who:'You', name:'Short ribs', step:'Fill between the hips with short ribs cut from the same curve. The longest is about 6 ft.'},
  {id:'roofdeck', who:'You and helpers', name:'Roof plywood and skylight curb', step:live?'Bend 5/8 in plywood over each of the eight faces. Then drape one big sheet of rubber over the whole dome, with a flat fold at each corner and no seams.':'Bend 5/8 in plywood over each of the eight faces, then cover it with underlayment.'},
  {id:'tunnel', who:'You and a helper', name:'Entry tunnel and reading nook', step:'Add two small barrel vaults against the finished hall. Their arches are plywood, cut with the same router jig as the window rings, and covered with 1x4s like the staves of a barrel.'},
  {id:'cover', who:live?'You and helpers':'You', name:live?'Living roof and skylight':'Cedar shingles and skylight', step:live?'Fit edge boards and four hoops of 2x2 that hold the soil, lay a drainage mat, then bucket up 4 in of light soil and plant it. The dome skylight drops over its curb.':'Nail on cedar shingles in rows, working up from the eaves, and cap the eight corners. The dome skylight drops over its curb.'},
  {id:'skin', who:'You', name:'Siding, round windows and rings', step:'Lap siding on the walls, with plywood rings over square stock windows.'},
  {id:'door', who:round?'You and a helper':'You', name:round?'Round door':'Door in a round front', step:round?'Glue two plywood discs together with their joints crossed, cut the round edge with the jig, and hang it on three long strap hinges that share one upright pin line.':'Hang an ordinary 36 x 80 in door and board both sides of it to match, so the whole end of the tunnel reads as one round door.'},
  {id:'inside', who:'You', name:'Window seat, arches and shelves', step:'Build the seat in the nook, trim the inside openings as arches, and hang shelves on the two solid back walls.'},
  {id:'step', who:'You', name:'Front step', step:'Set two flat stones for a step and spread gravel under the eaves where the roof drips.'}
];

// Most pieces are drawn in the position they would have on the front wall, then turned about the middle by m.rot.
// A piece may have slanted ends: m.fa and m.fb give its two ends at each point of its outline.
export const turn = (m,x,y) => { const a=m.rot||0, c=Math.cos(a), s=Math.sin(a); return [x*c-y*s, x*s+y*c]; };
export const ends = (m,u,z) => [m.fa?m.fa(u,z):m.a, m.fb?m.fb(u,z):m.b];

export function build(p = {}) {
  const round = +(p.round ?? 0), live = +(p.live ?? 1), M = [], wins = [], K8=Math.tan(Math.PI/8), C8=Math.cos(Math.PI/8), DEG=Math.PI/180;
  const t=1.5*I, t4=3.5*I, t6=5.5*I, n1=.75*I, PL=.5*I, SD=PL+.75*I, Y=6.75, yi=Y-t6, W=2*Y, kY=K8*Y, ki=K8*yi;
  const dim = n => ACTUAL[n].map(v => v*I); let R0=0;
  const area = P => Math.abs(P.reduce((s,[x,y],i)=>{ const [u,v]=P[(i+1)%P.length]; return s+x*v-u*y; },0)/2);
  const add = (layer, nom, name, plane, pts, a, b, axis, len, o={}) => { if(a>b) [a,b]=[b,a]; const m={id:M.length, layer, nom, name, plane, pts, a, b, axis, len, mat:'stud', rot:R0, ...o};
    if(m.fa||m.fb){ const e=pts.map(([u,z])=>ends(m,u,z)); m.a=Math.min(...e.map(v=>v[0])); m.b=Math.max(...e.map(v=>v[1])); if(m.vol==null&&!m.sheet) m.vol=area(pts)*e.reduce((s,v)=>s+v[1]-v[0],0)/e.length; } M.push(m); return m; };
  const at = (a,f) => { const r=R0; R0=a; f(); R0=r; }, rect = (u0,u1,z0,z1) => [[u0,z0],[u1,z0],[u1,z1],[u0,z1]];
  const mitre = (k=K8) => ({fa:u=>-k*Math.abs(u), fb:u=>k*Math.abs(u)}); // ends that meet the next of the eight sides
  const beam = (layer, nom, name, along, c, u0, u1, z, o) => { const [w,d]=dim(nom); return add(layer, nom, name, along, rect(u0,u1,z,z+d), c-w/2, c+w/2, along, u1-u0, o); };
  const above = (P,z) => { const r=[]; P.forEach((p,i)=>{ const q=P[(i+1)%P.length]; if(p[1]>=z) r.push(p); if((p[1]>=z)!==(q[1]>=z)) r.push([p[0]+(q[0]-p[0])*(z-p[1])/(q[1]-p[1]),z]); }); return r; };
  const ply = (layer, nom, name, plane, pts, a, b, mat, o={}) => pts.length>2&&area(pts)>.004&&add(layer, nom, name, plane, pts, a, b, 'z', 1, {sheet:1, mat, area:area(pts), vol:area(pts)*Math.abs(b-a), ...o});

  // ---- levels and the roof curve
  const zc=.6, zs=zc+7.25*I, F=zs+n1, zT=F+t+8, H=8+3*t, zP=F+H;  // pier tops, sill tops, floor, top of studs, top of plates
  const E=Y+.95, d0=1.22, d1=2.35, R=22.5, s0=Math.sin(18.6*DEG), ph=d=>Math.asin(s0+(d-d0)/R), arc=d=>R*(Math.cos(ph(d))-Math.cos(ph(d0)));
  const sl=arc(E)/(E-d0), q=Math.hypot(1,sl); let gap=0; for(let i=0;i<=200;i++){ const d=d0+(E-d0)*i/200; gap=Math.max(gap,(arc(d)-sl*(d-d0))/q); } // sl is negative: fall per foot
  const low=d=>sl*(d-d0)-(11.25*I-gap)*q, Zc=zP-low(yi), top=d=>Zc+arc(d), bot=d=>Zc+low(d), tail=d=>Math.max(bot(d),top(d)-5.5*I*1.24), HD=.03, hb=.02;
  const P=(d,n)=>{ const f=ph(d); return [-(d+n*Math.sin(f)),Zc+arc(d)+n*Math.cos(f)]; };
  const slab=(da,db,n0,n2,k=8)=>{ const r=[]; for(let i=0;i<=k;i++) r.push(P(da+(db-da)*i/k,n2)); for(let i=k;i>=0;i--) r.push(P(da+(db-da)*i/k,n0)); return r; };
  const surf=(da,db)=>{ let s=0; const n=40; for(let i=0;i<n;i++){ const d=da+(db-da)*(i+.5)/n; s+=2*K8*d/Math.cos(ph(d))*(db-da)/n; } return s; }, slant=R*(ph(E)-ph(d0)), domeA=8*surf(d0,E), domePlan=8*K8*E*E;
  const EIGHT=[0,45,90,135,180,225,270,315].map(a=>a*DEG);

  // ---- the two tunnels: entry on the front, nook on the left. w = half width to the studs, D = front of the studs, zV = centre of the vault
  const zV=F+3.5, TUN={entry:{rot:0,w:4,D:Y+3,zV,hood:.85,hO:6.85,name:'Entry',ribs:4,top:0},nook:{rot:270*DEG,w:2.6,D:Y+2.9,zV:F+4.3,hood:.3,hO:6.45,name:'Nook',ribs:4}}, RD=4*I, hw=2.2;
  const back=(x,o=0)=>-(Y+o-Math.max(0,Math.abs(x)-K8*(Y+o))), inn=(x,o=0)=>yi+o-Math.max(0,Math.abs(x)-K8*(yi+o)); // outside face of the hall, and its inside face, seen from a tunnel

  // ---- pads and piers
  const pads=[]; const pad=(x,y,w=2)=>{ const [X1,Y1]=turn({rot:R0},x,y); pads.push([X1,Y1,w]); const o=v=>({mat:'concrete',sheet:1,vol:v}); add('footing','Concrete',`Pad, ${Math.round(w*12)} in square x 9 in`,'x',rect(x-w/2,x+w/2,-1,-.25),y-w/2,y+w/2,'x',w,o(w*w*.75)); add('footing','Concrete','Pier, 8 in square','x',rect(x-1/3,x+1/3,-.25,zc),y-1/3,y+1/3,'x',.67,o(.444*(zc+.25))); };
  const sy=Y-t6/2, rc=sy/C8, pxm=2.2; EIGHT.forEach(a=>{ const b=a+22.5*DEG, [x,y]=turn({rot:b},0,-rc); pad(x,y); }); for(const x of [-sy,-pxm,pxm,sy]) pad(x,0);
  for(const T of Object.values(TUN)) at(T.rot,()=>{ const e=T.w-t6/2, y=-T.D+t6/2; for(const x of T===TUN.entry?[-e,0,e]:[-e,e]) pad(x,y); });

  // ---- octagon of sills, a beam across the middle, hung joists
  const tr={mat:'treated'};
  EIGHT.forEach(a=>at(a,()=>add('floor','6x8 treated','Hall sill, ends cut at 22 1/2 degrees','y',rect(-Y,-yi,zc,zs),0,0,'x',2*kY,{...mitre(),...tr})));
  for(const [a,b] of [[-yi,-pxm],[-pxm,pxm],[pxm,yi]]) beam('floor','6x8 treated','Middle beam','x',0,a,b,zc,tr);
  const js=16*I; for(const g of [-1,1]) for(let i=-4;i<=4;i++){ const x=i*js, y1=Math.min(inn(x-t/2),inn(x+t/2)); add('floor','2x8','Floor joist, treated','x',rect(x-t/2,x+t/2,zc,zs),g*t6/2,g*y1,'y',y1-t6/2,{...tr,...(g>0?{fb:u=>inn(u)}:{fa:u=>-inn(u)})}); }
  for(const T of Object.values(TUN)) at(T.rot,()=>{ const nm=T.name, e=T.w-t6/2, yb=-T.D+t6; add('floor','6x8 treated',nm+' front sill','x',rect(-T.w,T.w,zc,zs),-T.D,yb,'x',2*T.w,tr);
    for(const g of [-1,1]) add('floor','6x8 treated',nm+' side sill','x',rect(g*e-t6/2,g*e+t6/2,zc,zs),yb,back(e+t6/2),'y',Math.abs(yb-back(e+t6/2)),{fb:u=>back(u),...tr});
    const n=Math.floor((T.w-t6-.3)/js); for(let i=-n;i<=n;i++){ const x=i*js; add('floor','2x8',nm+' joist, treated','x',rect(x-t/2,x+t/2,zc,zs),yb,back(x),'y',Math.abs(yb-back(x)),{fb:u=>back(u),...tr}); } });
  // floor sheets, 4 ft wide strips trimmed to the eight sides
  const floorPiece=(x0,x1,fa,fb,o)=>{ const ar=(fb(x0)-fa(x0)+fb(x1)-fa(x1))/2*(x1-x0); add('deck','Floor plywood','Floor plywood, 3/4 in, treated','x',rect(x0,x1,zs,F),0,0,'x',4,{sheet:1,mat:'ply',area:ar,vol:ar*n1,fa,fb}); };
  const xs=[-Y,-4,-kY,0,kY,4,Y], oo=x=>Y-Math.max(0,Math.abs(x)-kY); for(let i=0;i<6;i++){ floorPiece(xs[i],xs[i+1],x=>-oo(x),()=>0); floorPiece(xs[i],xs[i+1],()=>0,oo); }
  for(const T of Object.values(TUN)) at(T.rot,()=>{ const b=[-T.w,...(T.w>kY?[-kY]:[]),0,...(T.w>kY?[kY]:[]),T.w]; for(let i=0;i+1<b.length;i++) floorPiece(b[i],b[i+1],()=>-T.D,x=>back(x)); });

  // ---- eight walls
  const w24={h:1.04,r0:.92,r1:1.48}, w30={h:1.29,r0:1.17,r1:1.84}, w36={h:1.54,r0:1.42,r1:2.02}, wz=F+4.4, cF=.98;
  const KIND=[{open:TUN.entry.hO},{w:w24,c:cF},{w:w30,c:0},{},{w:w30,c:0},{},{open:TUN.nook.hO},{w:w24,c:-cF}]; let solid=0; const solids=[];
  const S=(n,u,lo,hi,a=-Y,b=-yi)=>hi-lo>.08&&add('walls','2x6',n,'x',rect(u-t/2,u+t/2,lo,hi),a,b,'z',hi-lo);
  KIND.forEach((k,i)=>at(EIGHT[i],()=>{ const op=k.open, h=op?[-hw,hw,F,F+op]:k.w?[k.c-k.w.h,k.c+k.w.h,wz-k.w.h,wz+k.w.h]:null, pl=(nm,z)=>add('walls','2x6',nm,'y',rect(-Y,-yi,z,z+t),0,0,'x',2*kY,mitre());
    if(op) for(const g of [-1,1]) add('walls','2x6','Bottom plate beside an opening','y',rect(-Y,-yi,F,F+t),0,0,'x',kY-hw,g<0?{fa:u=>-K8*Math.abs(u),fb:()=>-hw}:{fa:()=>hw,fb:u=>K8*Math.abs(u)}); else pl('Wall bottom plate',F); for(const z of [zT,zT+t,zT+2*t]) pl('Wall top plate',z);
    for(const g of [-1,1]){ S('Wall stud, uncut 8 ft',g*(ki-t/2),F+t,zT); add('walls','2x4','Corner backer, one edge beveled','y',rect(-Y,-Y+t,F+t,zT),0,0,'z',8,g<0?{fa:u=>-K8*Math.abs(u),fb:()=>-ki}:{fa:()=>ki,fb:u=>K8*Math.abs(u)}); }
    const hit=(u,m=1)=>h&&u>h[0]-m*3*t&&u<h[1]+m*3*t; for(const u of [-16*I,0,16*I]){ if(hit(u)){ if(u<h[0]-.01||u>h[1]+.01) continue; S('Short stud over an opening',u,h[3]+9.25*I,zT); if(!op) S('Short stud under a window',u,F+t,h[2]-t); } else S('Wall stud, uncut 8 ft',u,F+t,zT); }
    if(h){ for(const [e,g] of [[h[0],-1],[h[1],1]]){ S('Jack stud beside an opening',e+g*t/2,F+t,h[3]); if(Math.abs(e+g*1.5*t)+t/2<ki-t+.01) S('Wall stud, uncut 8 ft',e+g*1.5*t,F+t,zT); }
      for(const y of [-Y,-yi-t]) add('walls','2x10',op?'Header over a wide opening':'Window header','x',rect(h[0]-t,h[1]+t,h[3],h[3]+9.25*I),y,y+t,'x',h[1]-h[0]+2*t,{hdr:1});
      if(!op) add('walls','2x6','Window sill plate','x',rect(h[0],h[1],h[2]-t,h[2]),-Y,-yi,'x',h[1]-h[0]); }
    solids.push((h?[h[0]+kY,kY-h[1]]:[2*kY]).filter(v=>!op&&v>2.4).reduce((t,v)=>t+v,0)); // pieces narrower than 2.4 ft are too slim to count as bracing
    // plywood: two halves that meet on the middle stud or the middle of the opening
    const e=K8*(Y+PL), z0=zc+.02, z1=top(Y)-.05, w=(pts)=>ply('sheath','Plywood','Wall plywood, 1/2 in','x',pts,-Y,-Y-PL,'ply');
    for(const g of [-1,1]){ const m=k.c||0, X=v=>g<0?v:v; if(!h) w(rect(g<0?-e:0,g<0?0:e,z0,z1)); else { const u=g<0?h[0]:h[1]; w(op?[[g*e,F],[u,F],[u,h[3]],[m,h[3]],[m,z1],[g*e,z1]]:[[g*e,z0],[m,z0],[m,h[2]],[u,h[2]],[u,h[3]],[m,h[3]],[m,z1],[g*e,z1]]); } }
    if(k.w) wins.push({rot:EIGHT[i],c:k.c,z:wz,r:k.w.r0,f:-Y-PL,layer:'skin'}); }));

  // ---- hub: two rings of 2x12 blocks, turned so a hip lands flat on each side
  const hubO=d0-.0, zhT=top(d0)-HD, zhB=zhT-11.25*I; EIGHT.forEach((a,i)=>{ at(a+22.5*DEG,()=>add('hips','2x12','Hub block, outside ring','y',rect(-hubO,-hubO+t,zhB,zhT),0,0,'x',2*K8*hubO,{...mitre(),mat:'timber'})); at(a,()=>add('hips','2x12','Hub block, inside ring','y',rect(-hubO+t+.03,-hubO+2*t,zhB,zhT),0,0,'x',2*K8*(hubO-t),{...mitre(),mat:'timber'})); });
  // ---- ribs. All share one curve. On the hips it is stretched by 1/cos 22.5
  const rib=(layer,nm,x,x0,st,o={})=>{ const r=[], dn=st<1?HD:0; for(let i=0;i<=14;i++){ const d=x0+(E-x0)*i/14; r.push([-d/st,top(d)-dn]); } const b=d=>bot(d)+(st<1?hb-.01:0), tl=d=>Math.max(b(d),tail(d)); r.push([-E/st,tl(E)]); if(Y>x0) { r.push([-Y/st,tl(Y)]); r.push([-Y/st,zP],[-yi/st,zP]); } r.push([-x0/st,b(x0)]); return add(layer,'2x12',nm,'y',r,x-t/2,x+t/2,'d',1,{slope:-sl*st,mat:'timber',...o}); };
  EIGHT.forEach(a=>{ at(a+22.5*DEG,()=>{ for(const g of [-1,1]) rib('hips','Hip rib, one of a pair',g*t/2,d0*C8+.003,C8); });
    at(a,()=>{ rib('ribs','Middle rib',0,d1,1); const wb=2*(K8*d1-t/C8); beam('ribs','2x10','Block between hips','x',-d1+t/2,-wb/2,wb/2,top(d1)-9.25*I-.04,{mat:'timber'}); for(const g of [-1,1]){ const x=g*1.42; rib('ribs','Side rib, end cut at 67 1/2 degrees',x,1.42/K8+t/Math.sin(Math.PI/8),1); } 
      for(const [u0,u1] of [[-K8*Y+.16,-1.42-t/2],[-1.42+t/2,-t/2],[t/2,1.42-t/2],[1.42+t/2,K8*Y-.16]]) if(u1-u0>.1) add('ribs','2x8','Blocking on the wall','x',rect(u0,u1,zP,zP+7.25*I),-Y+.02,-Y+.02+t,'x',u1-u0); }); });

  // ---- roof deck, curb, cover
  const dk=.625*I, TH=live?4*I:0, nT=dk+.014, dC=1.5; EIGHT.forEach(a=>at(a,()=>{ for(const [u,v] of [[d0-.12,d1],[d1,d1+(E-d1)*.5],[d1+(E-d1)*.5,E]]) ply('roofdeck','Roof plywood','Roof plywood, 5/8 in','y',slab(u,v-.001,0,dk),0,0,'ply',{area:surf(u,v),vol:surf(u,v)*dk,...mitre()});
    add('roofdeck',live?'Rubber':'Underlayment',live?'Rubber roofing, one sheet':'Roof underlayment','y',slab(d0-.1,E,dk,nT),0,0,'y',slant,{sheet:1,mat:'rubber',area:surf(d0,E),lb:surf(d0,E)*(live?.4:.3),...mitre()}); }));
  const cb=1.0, zcb=top(1.1)-.3, zct=top(d0)+(live?.95:.62); for(let i=0;i<4;i++) at(i*90*DEG,()=>add('roofdeck','2x12','Skylight curb','x',rect(-cb-t,cb,Math.max(zcb,zct-11.25*I),zct),-cb-t,-cb,'x',2*cb+t,{mat:'trim'}));
  const fasc=5.5*I; EIGHT.forEach(a=>at(a,()=>{ add('cover','2x6',live?'Eave board, with drain gaps':'Eave board','y',live?rect(-E-t-.0,-E,top(E)-.2,top(E)-.2+fasc):rect(-E-t,-E,top(E)+dk-fasc+.02,top(E)+dk+.02),0,0,'x',2*K8*(E+t),{...mitre(),mat:'trim'});
    if(live){ const ar=surf(dC,E); add('cover','Soil','Light soil with moss, sedum and ferns, 4 in','y',slab(dC,E-.005,nT+.01,nT+.01+TH,10),0,0,'y',slant,{sheet:1,mat:'soil',area:ar,lb:ar*(SOIL-.4),...mitre()});
      for(let i=1;i<=4;i++){ const d=dC+.5+(E-dC-.5)*(i-.15)/4; add('cover','2x2','Soil hoop, one of eight sides','y',slab(d-t,d,nT+.01,nT+.01+t,1),0,0,'x',2*K8*d,{...mitre(),mat:'treated'}); } }
    else { const n=20; let se=a*977+13; const rn=()=>(se=(se*9301+49297)%233280)/233280; for(let i=0;i<n;i++){ const db=E+.1-(E-1.35)*i/n, da=Math.max(1.25,db-.62), hwd=K8*db, ar0=surf(Math.max(d0,db-(E-1.35)/n),Math.min(E,db)); let x=-hwd+.0; const cuts=[]; while(x<hwd-.15){ const w=.3+rn()*.42; cuts.push([x,Math.min(hwd,x+w)]); x+=w; } cuts.forEach(([x0,x1])=>{ const mid=Math.abs((x0+x1)/2), dm=Math.max(da,Math.min(db-.06,mid/K8-.02)); add('cover','Cedar shingles','Cedar shingle','y',[P(Math.min(da,db-.1),nT+.008),P(db,nT+.03),P(db,nT+.075+rn()*.012),P(Math.min(da,db-.1),nT+.02)],0,0,'y',1,{sheet:1,mat:'shingle',board:1,area:ar0*(x1-x0)/(2*hwd),lb:ar0*(x1-x0)/(2*hwd)*2.2,fa:u=>Math.max(x0+.006,-K8*Math.abs(u)),fb:u=>Math.max(Math.max(x0+.006,-K8*Math.abs(u)),Math.min(x1-.006,K8*Math.abs(u)))}); }); } } }));
  if(!live) EIGHT.forEach(a=>at(a+22.5*DEG,()=>{ const P2=(d,n)=>{ const [u,z]=P(d,n); return [u/C8,z]; }, r=[]; for(let i=0;i<=8;i++) r.push(P2(1.4+(E+.06-1.4)*i/8,nT+.11)); for(let i=8;i>=0;i--) r.push(P2(1.4+(E+.06-1.4)*i/8,nT+.0)); add('cover','1x4','Hip cap','y',r,-.17,.17,'d',slant/C8,{slope:-sl*C8,mat:'shingle',board:1}); }));

  // ---- tunnels: low side walls, plywood arches, a small ridge board, barrel staves, green roll roofing
  const ringSeg=(layer,nm,cx,z,r0,r1,a0,a1,f0,f1,mat,o={},n=8)=>{ const r=[]; for(let j=0;j<=n;j++){ const a=(a0+(a1-a0)*j/n)*DEG; r.push([cx+r1*Math.cos(a),z+r1*Math.sin(a)]); } for(let j=n;j>=0;j--){ const a=(a0+(a1-a0)*j/n)*DEG; r.push([cx+r0*Math.cos(a),z+r0*Math.sin(a)]); } const {zmin,...rest}=o; return ply(layer,'Floor plywood',nm,'x',zmin!=null?above(r,zmin):r,f0,f1,mat,rest); };
  const ring=(layer,nm,cx,z,r0,r1,f0,f1,mat,zmin=-9,k=8,o={})=>{ for(let i=0;i<k;i++) ringSeg(layer,nm,cx,z,r0,r1,i/k*360+.03,(i+1)/k*360-.03,f0,f1,mat,{zmin,...o},6); };
  const dh=[-1.6,1.6,F,F+6.88], zD=round?F+3.25:zV, rD=3.35, rS=3.68, RING=round?[rD-.06,3.74]:[rS,4.0]; const roofA2=[];
  for(const [key,T] of Object.entries(TUN)) at(T.rot,()=>{ const {w,D:Dp,hood}=T, z=T.zV, Ri=w-RD, nm=T.name, L='tunnel', door=key==='entry', yF=-Dp, yh=yF-hood, e=w-t4/2, wi=w-t4, yb=back(w), zt=z-t; T.Ri=Ri; T.yh=yh;
    for(const g of [-1,1]){ const A=g<0?-w:wi, B=g<0?-wi:w, bk=u=>back(u,PL); for(const [n,z0] of [[nm+' side wall bottom plate',F],[nm+' side wall top plate',zt]]) add(L,'2x4',n,'x',rect(A,B,z0,z0+t),yF+t4,0,'y',Math.abs(yF+t4-back(w,PL)),{fb:bk});
      const len=Math.abs(yF+t4-back(wi,PL)), ny=3; for(let i=0;i<ny;i++){ const y=yF+t4+t/2+(Math.abs(yF+t4-back(w,PL))-t-.05)*i/(ny-1)*.98; add(L,'2x4',nm+' side stud','y',rect(y-t/2,y+t/2,F+t,zt),g*w,g*wi,'z',zt-F-t); }
      add(L,'Plywood','Wall plywood, 1/2 in','x',rect(g<0?-w-PL:w,g<0?-w:w+PL,zc+.02,z),yF-PL,0,'z',1,{sheet:1,mat:'ply',area:Math.abs(yF-back(w,PL))*(z-zc),vol:Math.abs(yF-back(w,PL))*(z-zc)*PL,fb:u=>back(u,PL)}); }
    // arches
    const span=Math.abs(yF+t4-back(0,PL)), ys=[]; for(let i=1;i<T.ribs;i++) ys.push(yF+t4+t/2+(span-t)*i/(T.ribs-1)-(i===T.ribs-1?.0:0)); if(door) ys.unshift(yF+t4+t/2+.02); else ys.unshift(yF+t4+t/2); T.ys=ys; const c=Math.asin(t/2/w)/DEG;
    const arch=(y,rin,lay=2)=>{ for(let l=0;l<lay;l++){ const f0=y-lay*n1/2+l*n1, cuts=l%2?[0,22.5,67.5,90-c]:[0,45,90-c]; for(let i=0;i+1<cuts.length;i++) for(const s of [0,1]) ringSeg(L,nm+' arch, layers of 3/4 in plywood',0,z,rin,w,s?180-cuts[i]:cuts[i]+.02,s?180-cuts[i+1]+.02:cuts[i+1],f0,f0+n1,'timber'); } };
    const wallHit=(y)=>y; ys.forEach((y,i)=>{ if(i===ys.length-1){ for(let l=0;l<2;l++) for(const s of [0,1]){ const lim=w>kY?Math.acos(Math.min(1,(kY+.02)/w))/DEG:0; for(const [a0,a1] of [[lim,90-c]]) ringSeg(L,nm+' arch, layers of 3/4 in plywood',0,z,Ri,w,s?180-a0:a0,s?180-a1:a1,y-t/2+l*n1,y-t/2+l*n1+n1,'timber'); } } else arch(y,Ri); });
    add(L,'2x6',nm+' ridge board','y',rect(yh+t,back(0,PL),z+w-5.5*I-.005,z+w-.005),-t/2,t/2,'y',Math.abs(yh+t-back(0,PL)),{mat:'timber'});
    // end wall
    const a=yF, b=yF+t4, ar=(x,r=w)=>z+Math.sqrt(Math.max(0,r*r-x*x)), stud=(x,lo,hi,n=nm+' end stud')=>add(L,'2x4',n,'x',[[x-t/2,lo],[x+t/2,lo],[x+t/2,hi(x+t/2)],[x-t/2,hi(x-t/2)]],a,b,'z',Math.max(hi(x-t/2),hi(x+t/2))-lo);
    const endArch=(rin)=>{ for(let l=0;l<4;l++){ const f0=a+l*(t4/4), cuts=l%2?[0,22.5,67.5,90]:[0,45,90]; for(let i=0;i+1<cuts.length;i++) for(const s of [0,1]) ringSeg(L,nm+' end arch, four layers','x'?0:0,z,rin,w,s?180-cuts[i]:cuts[i]+.02,s?180-cuts[i+1]+.02:cuts[i+1],f0,f0+t4/4,'timber',{area:.01+Math.PI*(w*w-rin*rin)/4*(cuts[i+1]-cuts[i])/90}); } };
    if(door&&round){ // crescent: inside edge follows the door, outside edge follows the vault
      const ro=rD+.21, zk=F+5.0; for(let l=0;l<4;l++) for(const s of [-1,1]){ const r=[], n=16, a0=0, a1=90; for(let j=0;j<=n;j++){ const q1=(a0+(a1-a0)*j/n)*DEG; r.push([s*w*Math.cos(q1),z+w*Math.sin(q1)]); } const b0=Math.asin((z-zD)/ro); for(let j=n;j>=0;j--){ const q1=b0+(Math.PI/2-b0)*j/n; r.push([s*ro*Math.cos(q1),zD+ro*Math.sin(q1)]); } ply(L,'Floor plywood','Entry end arch, a crescent in four layers','x',r,a+l*t4/4,a+(l+1)*t4/4,'timber'); }
      add(L,'4x6','Hinge post','x',rect(-w,-w+t6,F+t,z),a,b,'z',z-F-t,{mat:'timber'}); stud(w-t/2,F+t,()=>z,'Entry latch post, one of three'); stud(w-1.5*t,F+t,()=>z,'Entry latch post, one of three'); stud(w-2.5*t,F+t,()=>z,'Entry latch post, one of three');
      for(const g of [-1,1]){ add(L,'2x4','End wall bottom plate','x',g<0?rect(-w,-2.0,F,F+t):rect(2.0,w,F,F+t),a,b,'x',w-2); const c2=1.5, x=g*(w-t6), z0=F+t; add(L,'2x4','Corner block','x',[[x,z0+c2],[x-g*c2,z0],[x-g*(c2-t*1.414),z0],[x,z0+c2-t*1.414]],a,b,'d',1,{slope:-g}); }
      }
    else if(door){ endArch(Ri); const hz=dh[3], xh=1.6+2*t; for(const k of [0,1]){ const r=[]; for(let j=0;j<=10;j++){ const x=-xh+2*xh*j/10; r.push([x,ar(x,Ri)]); } // header shaped to the arch above it
        add(L,'2x6','Curved header, fills up to the arch','x',[[-1.6,hz],...r.filter(([x,q2])=>q2>hz+.02&&Math.abs(x)<1.55),[1.6,hz]],a+k*(t4-t),a+k*(t4-t)+t,'x',3.2,{mat:'timber'}); }
      for(const g of [-1,1]){ stud(g*(1.6+t/2),F+t,x=>ar(x,Ri),'Door post, one of a pair'); stud(g*(1.6+1.5*t),F+t,x=>ar(x,Ri),'Door post, one of a pair'); stud(g*(w-t/2),F+t,()=>z); stud(g*(w-1.5*t),F+t,()=>z); stud(g*2.75,F+t,x=>ar(x,Ri)); add(L,'2x4','End wall bottom plate','x',g<0?rect(-w,-1.6,F,F+t):rect(1.6,w,F,F+t),a,b,'x',w-1.6); } }
    else { endArch(Ri); const c0=wz-.0, h=w36.h; for(const g of [-1,1]){ stud(g*(w-t/2),F+t,()=>z); stud(g*(w-1.5*t),F+t,()=>z); stud(g*(h+t/2),F+t,x=>Math.min(ar(x,Ri),9e9)); } for(const u of [-.55,.55]) stud(u,F+t,()=>c0-h-t,'Short stud under a window'); add(L,'2x4','End wall bottom plate','x',rect(-w,w,F,F+t),a,b,'x',2*w); add(L,'2x4','Window sill plate','x',rect(-h,h,c0-h-t,c0-h),a,b,'x',2*h); add(L,'2x4','Window head plate','x',rect(-h,h,c0+h,c0+h+t),a,b,'x',2*h); wins.push({rot:T.rot,c:0,z:wz,r:w36.r0,f:-Dp-PL,layer:'skin'}); }
    // plywood on the end, in two halves
    const half=(k,hole)=>{ const r=hole.map(([x,q2])=>[k*x,q2]); r.push([k*(w+PL),zc+.02],[k*(w+PL),z]); for(let i=1;i<=14;i++){ const q1=i/14*Math.PI/2; r.push([k*w*Math.cos(q1),z+w*Math.sin(q1)]); } return r; };
    const ed=[]; for(let i=0;i<=18;i++){ const q0=Math.PI/2, q9=-Math.asin((zD-F)/(rD+.14)), q1=q0+(q9-q0)*i/18; ed.push([Math.max(0,(rD+.14)*Math.cos(q1)),zD+(rD+.14)*Math.sin(q1)]); }
    const hole=!door?[[0,wz+w36.h],[w36.h,wz+w36.h],[w36.h,wz-w36.h],[0,wz-w36.h],[0,zc+.02]]:[...(round?ed:[[0,dh[3]],[1.6,dh[3]],[1.6,F]]),[0,F],[0,zc+.02]]; for(const k of [-1,1]) ply(L,'Plywood','Wall plywood, 1/2 in','x',half(k,hole),a,a-PL,'ply');
    // staves and roofing
    const ns=Math.floor(Math.PI*w/(3.5*I+.004)), da=180/ns; for(let i=0;i<ns;i++){ const r=[], a0=i*da+.04, a1=(i+1)*da-.04, mx=w*Math.cos((i+.5)*da*DEG), bb=back(mx,PL); for(const [rr,q1] of [[w,a0],[w+n1,a0],[w+n1,a1],[w,a1]]) r.push([rr*Math.cos(q1*DEG),z+rr*Math.sin(q1*DEG)]); add(L,'1x4',nm+' roof stave','x',r,yh,0,'y',Math.abs(yh-bb),{fb:u=>back(u,PL),mat:'stave',board:1}); }
    const aL=Math.PI*(w+n1), ra=aL*(Math.abs(yh-back(w*.8))); roofA2.push(ra); const pn=10; for(let i=0;i<pn;i++) { const r=[], n=4; for(let j=0;j<=n;j++){ const q1=(i+j/n)*180/pn*DEG; r.push([(w+n1+.03)*Math.cos(q1),z+(w+n1+.03)*Math.sin(q1)]); } for(let j=n;j>=0;j--){ const q1=(i+j/n)*180/pn*DEG; r.push([(w+n1+.002)*Math.cos(q1),z+(w+n1+.002)*Math.sin(q1)]); } add(L,'Roll roofing','Green roll roofing','x',r,yh-.03,0,'y',Math.abs(yh-back(0)),{sheet:1,mat:'roll',area:ra/pn,lb:ra/pn*2,fb:u=>back(u,PL+.02)}); }
    for(let i=0;i<4;i++) ringSeg('skin',nm+' hood edge, two layers of 3/4 in plywood',0,z,w-.3,w+n1+.06,i*45+.03,(i+1)*45-.03,yh-.02,yh+t,'trim');
  });


  // ---- siding, cut to the rings
  const strips=(nm,f,limL,limR,circ,z0,z1)=>{ const ex=6.5*I, N=5; for(let a=z0;a<z1-.08;a+=ex){ const b=Math.min(a+ex,z1)-.022, br=[a,b]; circ.forEach(c=>[c[1]-c[2],c[1]+c[2],c[3]].forEach(v=>{ if(v>a+.01&&v<b-.01) br.push(v); })); br.sort((x,y)=>x-y);
      const rows=[]; for(let i=0;i+1<br.length;i++){ const z=br[i],hi=br[i+1],mid=(z+hi)/2, zz=Array.from({length:N+1},(_,k)=>z+(hi-z)*k/N), w=c=>v=>Math.sqrt(Math.max(0,c[2]**2-(v-c[1])**2)); let e=[[limL,limR]];
        for(const c of circ) if(w(c)(mid)>.02&&mid>(c[3]??-9)) e=e.flatMap(([l,r])=>[[l,v=>Math.max(l(v),c[0]-w(c)(v))],[v=>Math.min(r(v),c[0]+w(c)(v)),r]]);
        e.forEach(([l,r])=>{ if(r(mid)-l(mid)<.06) return; const P=[...zz.map(v=>[Math.max(l(v),r(v)),v]),...zz.map(v=>[l(v),v]).reverse()], len=Math.max(...P.map(p=>p[0]))-Math.min(...P.map(p=>p[0])); if(len>.08) (rows[i]??=[]).push(add('skin','1x8',nm,'x',P,f,f-n1,'x',len,{mat:'siding',board:1})); }); }
      const tot=r=>r.reduce((t,m)=>t+m.len,0), full=rows.reduce((p,q)=>!p||tot(q)>tot(p)+.01?q:p,null); rows.forEach(r=>r!==full&&r.forEach(m=>m.part=1)); } };
  const zTop=tail(E)+.35, eS=K8*(Y+PL), prof=(T,o)=>v=>v<T.zV?T.w+o:Math.sqrt(Math.max(0,(T.w+o)**2-(v-T.zV)**2)), cb4=(x0,x1)=>add('skin','1x4','Corner board','x',rect(x0,x1,zc,zTop),-Y-SD,-Y-SD-n1,'z',zTop-zc,{mat:'trim',board:1});
  KIND.forEach((k,i)=>at(EIGHT[i],()=>{ if(k.open){ const T=i?TUN.nook:TUN.entry, r=T.w+SD, zl=r>eS?T.zV+Math.sqrt(r*r-eS*eS):T.zV; strips('Siding above a tunnel',-Y-PL,()=>-eS,()=>eS,[[0,T.zV,r]],zl+.05,zTop); if(r<eS) for(const g of [-1,1]) add('skin','1x4','Corner board','x',rect(g*(r+.005),g*(eS+.08),zc,T.zV),-Y-PL,-Y-PL-n1,'z',T.zV-zc,{mat:'trim',board:1}); return; } const c=K8*(Y+SD+n1); let L=()=>-eS, Rr=()=>eS, sk=0; const pe=prof(TUN.entry,SD+.0); // the entry tunnel covers the end of both front walls
    const cover=v=>Math.max(0,(pe(v)-eS)*Math.SQRT2); if(i===1) L=v=>-eS+cover(v); if(i===7) Rr=v=>eS-cover(v);
    strips('Siding',-Y-PL,L,Rr,k.w?[[k.c,wz,k.w.r1]]:[],zc,zTop); if(i!==1) cb4(-c,-c+.27); if(i!==7) cb4(c-.27,c); if(k.w) ring('skin','Window ring, two layers of 3/4 in plywood',k.c,wz,k.w.r0,k.w.r1,-Y-PL,-Y-PL-t,'trim'); }));
  for(const [key,T] of Object.entries(TUN)) at(T.rot,()=>{ const door=key==='entry', lim=v=>v<T.zV?T.w+PL:Math.sqrt(Math.max(0,T.w**2-(v-T.zV)**2)); strips(T.name+' end siding',-T.D-PL,v=>-lim(v),lim,door?[[0,zD,RING[1]-.02,F-.02]]:[[0,wz,w36.r1]],zc,T.zV+T.w-.02);
    for(const g of [-1,1]){ const x=g*(T.w+PL); for(let a=zc;a<T.zV-.1;a+=6.5*I){ const b=Math.min(a+6.5*I,T.zV)-.022; add('skin','1x8',T.name+' side siding','x',rect(Math.min(x,x+g*n1),Math.max(x,x+g*n1),a,b),-T.D-SD,0,'y',Math.abs(T.D+SD+back(x,SD)),{fb:u=>back(u,SD),mat:'siding',board:1}); } add('skin','1x4','Corner board','x',rect(g*(T.w+SD),g*(T.w+SD-t4),zc,T.zV),-T.D-SD,-T.D-SD-n1,'z',T.zV-zc,{mat:'trim',board:1}); }
    if(!door) ring('skin','Window ring, two layers of 3/4 in plywood',0,wz,w36.r0,w36.r1,-T.D-PL,-T.D-PL-t,'trim'); });
  ring('skin','Big front ring, two layers of 3/4 in plywood',0,zD,...RING,-TUN.entry.D-PL,-TUN.entry.D-PL-t-.02,'trim',F-.02,12);

  // ---- the door, at the end of the entry
  const Yf=TUN.entry.D, fo=-Yf-PL, fi=-Yf+t4; let door, leafLb;
  if(!round){ const wd=5.5*I, cir=(x,s,r=rS+.04)=>zD+s*Math.sqrt(Math.max(0,r*r-x*x)); for(const k of [-1,1]) for(let x=1.68;x<rS-.05;x+=wd){ const b=Math.min(x+wd-.012,rS+.02), r=[[k*x,Math.max(F,cir(x,-1))],[k*b,Math.max(F,cir(b,-1))],[k*b,cir(b,1)],[k*x,cir(x,1)]]; add('door','1x6','Board beside the door, to match it','x',r,fo,fo-n1,'z',r[3][1]-r[0][1],{mat:'door',board:1}); }
    { const r=[[-1.3,dh[3]-.06],[1.3,dh[3]-.06]]; for(let i=0;i<=8;i++){ const x=1.3-i*.325; r.push([x,cir(x,1)]); } add('door','1x6','Board over the door','x',r,fo,fo-n1,'x',2.6,{mat:'door',board:1}); }
    for(const k of [-1,1]) add('door','1x4','Door frame, comes with the door','x',rect(k*1.5,k*1.6,F,dh[3]),-Yf,fi,'z',6.8,{mat:'trim',sheet:1,lb:10}); add('door','1x4','Door frame, comes with the door','x',rect(-1.5,1.5,F+6.74,dh[3]),-Yf,fi,'x',3,{mat:'trim',sheet:1,lb:6});
    const n=6, v=2.97/n; for(let i=0;i<n;i++) add('door','Door','Stock door, 36 x 80 in','x',rect(-1.485+i*v,-1.485+(i+1)*v-.015,F+.04,F+6.72),-Yf+.04,-Yf-.06,'z',6.7,{mat:'door',sheet:1,lb:14,leaf:1}); add('door','Door','Stock door, 36 x 80 in','x',rect(-1.485,1.485,F+.04,F+6.72),-Yf+.04,-Yf+.1,'z',6.7,{mat:'door',sheet:1,lb:6,leaf:1});
    door={ax:-1.5,ay:-Yf+.1,zs:[.9,3.3,5.7],r:1.485,len:1.9,swing:84}; leafLb=90; }
  else { const zb0=F+.1, n=12, v=2*rD/n, cir=(x,s)=>zD+s*Math.sqrt(Math.max(0,rD*rD-x*x)), y1=fi, y0=fi-t; for(let i=0;i<n;i++){ const a=-rD+i*v+.004,b=-rD+(i+1)*v-.004,r=[]; for(let j=0;j<=4;j++){ const x=a+(b-a)*j/4; r.push([x,Math.max(zb0,cir(x,-1))]); } for(let j=4;j>=0;j--){ const x=a+(b-a)*j/4; r.push([x,cir(x,1)]); } ply('door','Floor plywood','Round door, outside layer with grooves','x',r,y0,y0+n1,'door',{leaf:1}); }
    const d=[]; for(let i=0;i<=40;i++){ const a=i/40*2*Math.PI; d.push([rD*Math.cos(a),zD+rD*Math.sin(a)]); } ply('door','Floor plywood','Round door, inside layer','x',above(d,zb0),y1-n1,y1,'door',{leaf:1});
    ring('door','Stop ring with a rubber seal',0,zD,rD-.09,rD+.2,y0-.12,y0-.02,'trim',F,12); ring('door','Jamb ring around the door',0,zD,rD+.016,rD+.2,y0-.02,y1,'trim',F,12); ring('door','Lining staves',0,zD,rD-.06,rD-.0,fo,y0-.13,'trim',F,36,{nom:'Thin plywood'});
    add('door','2x6','Door sill, sloped to drain','y',[[fo-.2,F-.04],[y1,F+.02],[y1,F+.085],[y0-.1,F+.085],[fo-.2,F+.02]],-1.45,1.45,'x',2.9,{mat:'trim'});
    door={ax:-rD-.14,ay:y1+.03,zs:[zD-F-1.45,zD-F,zD-F+1.45],r:rD,len:3.6,swing:58}; leafLb=M.filter(m=>m.leaf).reduce((s,m)=>s+m.vol*PCF,0)+18; }
  Object.assign(door,{round,z:zD,y:-Yf,F});

  // ---- inside: window seat, arched openings, shelves
  const arched=(T,full)=>at(T.rot,()=>{ const h=F+T.hO, r0=hw-.06, c=h-r0-.02, f0=-yi, f1=-yi+n1; if(full){ for(let i=0;i<4;i++) ringSeg('inside','Inside arch trim, 3/4 in plywood',0,c,r0,r0+.34,i*45+.03,(i+1)*45-.03,f0,f1,'trim'); for(const g of [-1,1]){ const r=[[g*hw,c]]; for(let j=0;j<=8;j++){ const q1=j/8*Math.PI/2; r.push([g*(r0+.02)*Math.cos(q1),c+(r0+.02)*Math.sin(q1)]); } r.push([0,h],[g*hw,h]); ply('inside','Thin plywood','Arch corner panel, 1/4 in plywood','x',r,f0-.06,f0,'shelf'); add('inside','1x4','Opening side trim','x',rect(g*r0,g*(r0+t4),F,c),f0,f1,'z',c-F,{mat:'trim'}); } }
    else { for(const g of [-1,1]) add('inside','1x4','Opening side trim','x',rect(g*hw,g*(hw+t4),F,h+t4),f0,f1,'z',h+t4-F,{mat:'trim'}); add('inside','1x4','Opening head trim','x',rect(-hw,hw,h,h+t4),f0,f1,'x',2*hw,{mat:'trim'}); } });
  arched(TUN.nook,1); arched(TUN.entry,!round);
  const N=TUN.nook, zSeat=F+1.5; at(N.rot,()=>{ const wi=N.w-t4, y0=-N.D+t4, y1=-yi, n=6, v=(y1-y0)/n; for(let i=0;i<n;i++){ const a=y0+i*v, mid=a+v/2, h=mid>-Y-.02?hw-.01:wi-.02; add('inside','1x8','Window seat board','y',rect(a,a+v-.01,zSeat-n1,zSeat),-h,h,'x',2*h,{mat:'shelf'}); } for(let i=0;i<8;i++){ const q1=2*(hw-.01)/8, a=-hw+.01+i*q1; add('inside','1x8','Window seat front board','x',rect(a,a+q1-.01,F,zSeat-n1),y1-.09,y1-.09+n1,'z',1.44,{mat:'trim'}); } for(const y of [y0+t/2,(y0+y1)/2,y1-.15]) add('inside','2x4','Window seat bearer','x',rect(-hw+.02,hw-.02,zSeat-n1-t4,zSeat-n1),y-t/2,y+t/2,'x',2*hw-.04); });
  [3,5].forEach(i=>at(EIGHT[i],()=>{ const dp=7.25*I, h=ki-.02-K8*0; [1.5,2.9,4.2,5.4].forEach(z=>add('inside','1x8','Corner-wall shelf','y',rect(-yi,-yi+dp,F+z,F+z+n1),0,0,'x',2*K8*yi,{fa:u=>-K8*Math.abs(u)+.01,fb:u=>K8*Math.abs(u)-.01,mat:'shelf'})); for(const g of [-1,0,1]) add('inside','1x8','Shelf upright','x',rect(g*(K8*(yi-dp)-.05)-n1/2,g*(K8*(yi-dp)-.05)+n1/2,F,F+5.4),-yi,-yi+dp-.02,'z',5.4,{mat:'shelf'}); }));

  // ---- step: two flat stones
  for(const [a,b] of [[-2.0,.05],[.1,2.05]]) add('step','Stone','Stone step','x',rect(a,b,-.1,.62),-Yf-SD-1.45,-Yf-SD-.12,'x',2,{mat:'stone',sheet:1,lb:330});

  M.forEach(m=>{ if(m.axis[0]!=='d'||m.sheet||m.nom==='1x4'&&m.name==='Hip cap') return; const h=Math.hypot(1,m.slope), v=m.pts.map(([u,z])=>(u+z*m.slope)/h); m.len=Math.max(...v)-Math.min(...v); });
  const concrete=M.filter(m=>m.mat==='concrete').reduce((s,m)=>s+m.vol,0), oct=a=>8*K8*a*a, O=Y+SD, tA=T=>{ const w=T.w+SD, k=K8*O; return 2*w*(T.D+SD-O)+(w>k?(w-k)**2:0); }, tI=T=>2*(T.w-t4)*(T.D-t4-Y)+2*hw*t6;
  const D={round,live,W,Y,yi,K8,C8,F,H,zc,zs,zP,zT,R,E,d0,d1,sl,q,gap,Zc,dk,TH,slant,domeA,domePlan,pads,js,w24,w30,w36,wz,cF,zD,rD,rS,RING,door,leafLb,concrete,TUN,hw,kY,ki,solids,RD,zhT,zhB,zct,cb,nT,
    tunA:roofA2, top,bot,tail,ph,P,peak:zct+.45,eave:tail(E),gross:oct(O)+tA(TUN.entry)+tA(TUN.nook),inside:oct(yi)+tI(TUN.entry)+tI(TUN.nook),hall:oct(yi),across:2*yi,roofPlan:domePlan+2*(TUN.entry.w+n1)*(TUN.entry.D+TUN.entry.hood-E)+2*(TUN.nook.w+n1)*Math.max(0,TUN.nook.D+TUN.nook.hood-E),hubH:zhB-F,len:2*Y+3+.3,front:-Yf-SD,nWin:wins.length,nRib:24,parts:[oct(O),tA(TUN.entry),tA(TUN.nook)]};
  return {members:M,wins,door,D,hw:[]};
}

export const volume = m => m.vol ?? (()=>{ let a=0; const p=m.pts; for(let i=0;i<p.length;i++){const [x,y]=p[i],[u,v]=p[(i+1)%p.length];a+=x*v-u*y;} return Math.abs(a/2)*(m.b-m.a); })();
export const lbs = m => m.lb ?? volume(m)*(m.mat==='concrete'?145:/reated/.test(m.nom+m.name)?WET:PCF);
export const nominalBF = (nom,ft) => { const [a,b]=nom.split(' ')[0].split('x').map(Number); return a*b/12*ft; };
// Pack cut lengths into even stock lengths (first fit, longest first).
export function takeoff(ms){
  const by={}; ms.forEach(m=>{ if(!m.sheet&&!m.part) (by[m.nom]??=[]).push(m); });
  return Object.entries(by).map(([nom,list])=>{
    const sorted=[...list].sort((a,b)=>b.len-a.len);
    const pack=base=>{ const bins=[]; sorted.forEach(m=>{ const need=m.len+.03; let b=bins.find(b=>b.left>=need);
      if(!b){ const size=Math.max(Math.ceil((m.len-1e-6)/2)*2, base); b={size,left:size+.03}; bins.push(b);} b.items??=[]; b.items.push({m,at:b.size+.03-b.left}); b.left-=need; }); return bins; };
    const feet=b=>b.reduce((t,x)=>t+x.size,0);
    const bins=[16,14,12,10,8].map(pack).reduce((a,b)=>feet(b)<feet(a)?b:a);
    const stock={}; bins.forEach(b=>stock[b.size]=(stock[b.size]||0)+1);
    const parts={}; list.forEach(m=>{ const p=parts[m.name]??={n:0,lo:1e9,hi:0}; p.n++; p.lo=Math.min(p.lo,m.len); p.hi=Math.max(p.hi,m.len); });
    return {nom,bins,count:list.length,stock,parts,lf:feet(bins),bf:nominalBF(nom,feet(bins)),heavy:Math.max(...list.map(lbs))};
  }).sort((a,b)=>nominalBF(b.nom,1)-nominalBF(a.nom,1));
}

// First-pass hand checks. Douglas fir No. 2. Snow load duration 1.15, wind and earthquake 1.6.
export function checks({members,D}, snow=50){
  const S=(b,d)=>b*d*d/6, out=[], put=(name,use,lim,unit,how)=>out.push({name,use,lim,unit,how,r:use/lim});
  const cover=D.live?SOIL:3, dead=(cover+5)*D.domeA/D.domePlan, w=snow+dead, kind=D.live?'soaked living roof':'cedar shingles', E=D.E, Yw=D.Y-.23, tot=w*D.domePlan, k=D.K8;
  // each hip is checked as if it carried its whole eighth of the roof
  const sh=tot/8, rw=Yw/D.C8, rE=E/D.C8, r0=D.d0, M=sh*.1283*(rw-r0*.5), rise=D.zhT-.45-D.zP, Hh=sh*(rw-2/3*rE)/rise, T=Hh/(2*Math.sin(Math.PI/8));
  put('Hip ribs, bending',M*12/(2*S(1.5,10.6))+Hh/(2*1.5*10.6),900*1.15,'psi',`Pairs of 2x12s under ${Math.round(w)} psf, which is full snow plus the ${kind}. Each pair is checked as if it held its whole eighth of the roof`);
  put('Steel hoop around the wall tops',T,3000,'lb',`The dome pushes outward, and two 16-gauge straps across each corner hold it in. We assume 1,500 lb a strap. This is the most important joint in the cabin`);
  const a=Yw-D.d1, o=E-Yw, Rr=w*1.42*(a+o)**2/2/a; put('Middle ribs, bending',w*1.42*a*a/8*12/S(1.5,8.5),900*1.15*1.15,'psi','Single 2x12s, 17 in apart');
  const end=5.5; put('Middle ribs, at the wall',1.5*Math.max(w*1.42*o,Rr-w*1.42*o)/(1.5*end),180*1.15,'psi','Shear where the notch and the curve leave the least wood');
  // load on the wall plates between corners
  let pl=0; for(let i=0;i<20;i++){ const x=k*Yw*(i+.5)/20, h=Math.max(D.d1,x/k), l=E-h; pl+=Math.min(w*l, w*l*l/2/Math.max(.9,Yw-h))/20; }
  const lH=2*D.hw+.25; put('Headers over the two wide openings',pl*lH*lH/8*12/(2*S(1.5,9.25)),900*1.1*1.15,'psi',`Two 2x10s across ${lH.toFixed(1)} ft, at the entry and the nook`);
  put('Floor joists',50*D.js*(D.yi-.23)**2/8*12/S(1.5,7.25),900*1.2*.8*1.15,'psi','Treated 2x8s with 40 psf of people and things, reduced for damp wood');
  const midw=50*D.yi, edge=pl+80+50*D.yi/2; put('Middle floor beam',midw*4.4*4.4/8*12/S(5.5,7.25),575*.8,'psi','Treated 6x8 on four pads');
  put('Hall sills',edge*(2*D.kY-.55)**2/8*12/S(5.5,7.25),575*.8*1.15,'psi',`Treated 6x8s from corner pad to corner pad, ${(2*D.kY-.55).toFixed(1)} ft clear`);
  const corner=tot/8+80*2*D.kY+50*D.hall*.5/8; put('Soil under the corner pads',corner/4+110,1500,'psf','24 in square pads, one under each corner of the hall. 1,500 psf is the usual limit for untested soil');
  put('Soil under the middle pads',midw*4.4*1.1/4+110,1500,'psf','24 in square pads');
  const e=D.TUN.entry, sn=2*snow+8, st=(e.D-D.Y)/3; put('Entry arches, bending',sn*st*e.w**2/8*12/S(1.5,D.RD*12),1000*1.15,'psi',`Two layers of 3/4 in plywood, with double snow because the dome sheds onto them. 1,000 psi is our cautious guess for the plywood`);
  const Pn=sn*e.w*(e.hood+(e.D-D.Y)/2); if(D.round) put('Crescent arch over the round door',Pn*2*e.w*.94/4*12/S(3.5,(D.TUN.entry.zV+e.w-D.zD-D.rD-.21)*12),1000*1.15,'psi','Four layers of plywood, carrying the end of the ridge board with double snow'); else put('Front arch over the door',Pn*3.35/4*12/(S(3.5,D.RD*12)),1000*1.15,'psi','Four layers of plywood between the door posts, with double snow. The curved header below it is not counted');
  const wt=members.filter(m=>m.mat!=='concrete'&&m.mat!=='stone').reduce((t,m)=>t+lbs(m),0), roofW=(cover+5)*D.domeA+900;
  const eff=ax=>D.solids.reduce((t,l,i)=>t+l*Math.cos(i*Math.PI/4+(ax?Math.PI/2:0))**2,0), L0=Math.min(eff(0),eff(1)), asp=.64;
  const Vw=16*(2*E*(D.peak-D.eave)*.8+(2*D.Y+3)*(D.eave-D.F)/2); put('Walls pushed by wind',1.25*Vw/L0,532*asp,'lb/ft',`85 mph, shared by the eight walls, nailed 4 in apart at the edges. Only panels at least 2.4 ft wide count, and they add up to ${L0.toFixed(1)} ft. A quarter is added because the openings are lopsided`);
  const Ve=.7*.83/6.5*(roofW+3200+.2*snow*D.domePlan); put('Walls, earthquake',1.25*Ve/L0,380*asp,'lb/ft',`Top of the D1 range, with the ${D.live?'wet soil and ':''}a fifth of the snow on the roof`);
  const wl=D.live?wt-(SOIL-15)*D.domeA:wt, Mo=16*(2*E*(D.peak-D.eave)*.8*(D.peak+D.eave)/2+(2*D.Y+3)*D.eave**2/2); put('Tipping over in wind',Mo/1000,.6*(wl+D.concrete*145*.8)*Yw/1000,'kip-ft',`85 mph, no snow${D.live?', with the soil bone dry':''}`);
  const up=(20*D.domePlan-.6*(D.live?20:8)*D.domeA)/8; if(up>0) put('Roof lifting in wind',up,1000,'lb','Pull on each pair of hips, against two heavy rafter ties. 20 psf suction is our assumption');
  if(D.live){ const f=D.ph(E-.8), push=(SOIL+snow)*(Math.sin(f)-Math.tan(20*Math.PI/180)*Math.cos(f))*(D.slant/4); put('Hoops that hold the soil',push*(E-.5)/1,800,'lb','Pull in the lowest 2x2 hoop with full snow, against a steel plate at each corner. Assumes the drainage mat starts to slip at 20 degrees'); }
  if(D.round){ const arm=D.rD+.14, pull=(D.leafLb*arm+100*2*D.rD)/2.9; put('Round door hinges',pull,800,'lb',`A ${Math.round(D.leafLb)} lb door with a 100 lb child hanging off the far edge. Two 1/2 in bolts per hinge into the 4x6 post, about 400 lb each`); }
  Object.assign(D,{wt,dead,load:w,cover:cover*D.domeA,tie:T,pl}); return {list:out,wt};
}
