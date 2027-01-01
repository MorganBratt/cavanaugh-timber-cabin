// Parametric elevated sylvan cabin. The cabin is the sylvan one, lifted onto an open braced timber base: a square hall under a swept ridge, a lower entry with its own small sweep, and a side bay under the long roof.
// Units are feet; x runs across the front, y along the ridge, z is up. The door faces -y.
// Most pieces are prisms: an outline in the (x,z) or (y,z) plane, given a thickness along the other axis. Roof sheets and shingles are
// eight-cornered blocks (m.hex), because every part of this roof twists a little.
// Options: B = top of the base ring above ground (7.6 tall, 4.35 low). back = 1 for the accented back wall, 0 for plain boards. sweep = 1 for bent and glued boards, 0 for curves sawn from stacked planks. cedar = 1 for stained cedar shingles, 0 for asphalt.

export const ACTUAL = { // nominal size -> actual inches
  '1x3':[.75,2.5],'1x4':[.75,3.5],'1x6':[.75,5.5],'1x8':[.75,7.25],'1x8 cedar':[.75,7.25],'2x2':[1.5,1.5],'2x4':[1.5,3.5],'2x6':[1.5,5.5],
  '2x8':[1.5,7.25],'2x10':[1.5,9.25],'2x12':[1.5,11.25],'2x12 treated':[1.5,11.25],'2x6 treated':[1.5,5.5],'4x4':[3.5,3.5],'4x6':[3.5,5.5],'4x8':[3.5,7.25],'4x10':[3.5,9.25],'6x6':[5.5,5.5],'6x6 treated':[5.5,5.5],'8x8':[7.5,7.5]
};
const I = 1/12, PCF = 34, WET = 45, CEDAR = 24; // assumed wood density, lb per cubic foot: fir, treated, cedar
export const RS = 19; // radius of the sweep, feet. Both ridges use it, so one form makes both

export const layersFor = ({sweep,cedar,back=1}) => [
  {id:'footing', who:'Hire out', name:'Footings', step:'Dig past the 12 in frost line and pour a concrete ring with eight short piers on it. Cast in the bolts for the post bases and hold-downs.'},
  {id:'base', who:'You and helpers', name:'Base posts and ring', step:'Stand eight 8x8 posts on the piers. Tie their feet with treated 6x6s, and their tops with a ring of 8x8s that lap at the corners.'},
  {id:'brace', who:'You', name:'Base X-bracing', step:'Fit crossed 4x6s into seven of the eight bays, each end cut tight into its corner. These braces alone stop the base swaying, so they go in before any weight above. The eighth bay is the way in.'},
  {id:'beams', who:'You and helpers', name:'Crossing timbers, long way', step:'Lay five lines of 4x10 beams from front to back. The outer two are pairs, bolted together in place. Their shaped ends run out past the base to carry the landing in front and the big posts behind.'},
  {id:'joists', who:'You and helpers', name:'Crossing timbers, short way', step:'Lay 2x10 joists across the beams, with solid blocks between them. Some run out on the left to carry the bay. The shaped tails show on every side.'},
  {id:'knee', who:'You and helpers', name:'Curved struts and knee braces', step:'Lift the bay beam onto two curved struts that spring from the base posts. They are cut on the same 19 ft curve as the ridge. Then fit the smaller curved knee braces.'},
  {id:'deck', who:'You', name:'Floor and landing', step:'Glue and screw down 3/4 in tongue and groove plywood, then put up a temporary guard rail. Draw the sweep on the floor full size. That one line shapes both ridges and the struts.'},
  {id:'walls', who:'You and helpers', name:'Stud walls', step:'Frame the walls flat on the floor and tip them up. All the window holes are square.'},
  {id:'posts', who:'You and helpers', name:'Big posts and eave beams', step:'Stand six posts on the doubled joists outside the walls. Then lift the long eave beams onto the side walls, with their ends resting on the posts.'},
  {id:'sheath', who:'You', name:'Wall plywood', step:'Nail 1/2 in plywood on all the walls, then house wrap.'},
  {id:'ridge', who:'You and helpers', name:'Straight ridge beams and curved webs', step:'Bolt together three straight 2x12s. They hold up the hall roof. On top goes a plywood web cut to the sweep, which gives the roof its curve.'},
  {id:'rafters', who:'You and a helper', name:'Rafters and flared tails', step:'Hang straight 2x6 rafters from the web. Nail a flatter tail beside each one, which makes the eaves kick out and lift at the corners.'},
  {id:'roofdeck', who:'You and helpers', name:'Roof plywood', step:'Lay two thin layers of 3/8 in plywood in strips 2 ft wide. Thin strips follow the twist that one thick sheet would fight. Cover it all with sticky membrane.'},
  {id:'cover', who:'You', name:cedar?'Cedar shingles, stained plum':'Plum shingles', step:cedar?'Stain cedar shingles on all sides before they go up, then nail them in rows from the eaves to the ridge.':'Nail dark plum asphalt shingles in rows from the eaves to the ridge.'},
  {id:'sweep', who:'You and helpers', name:'The sweeping ridge timbers', step:sweep?'Bend seven thin cedar boards around a form with glue between them, and let them set. Bolt an upturned end on each tip, then hoist the timber onto steel brackets that hold it clear of the roof.':'Saw short curved pieces from 2x12s and bolt them together in five staggered layers, up on the roof. Nothing is bent and no piece is heavy. Then bolt on the upturned ends.'},
  {id:'skin', who:'You', name:'Siding, round windows and edge boards', step:'Upright boards on the walls, plywood rings over square stock windows, and sawn curved boards along the roof edges.'+(back?' The back wall gets a curved band, two braces and slanted boards in the gable.':'')},
  {id:'door', who:'You', name:'Door in a pointed arch', step:'Hang an ordinary 36 x 80 in door. Board around it to match and frame the whole thing with a pointed arch.'},
  {id:'inside', who:'You', name:'Window seat and shelves', step:'Build a seat in the bay, trim the two openings, and hang shelves in the back corners.'},
  {id:'stair', who:'You and helpers', name:'Stair and rails', step:'Set the stair straight up to the landing, and fit the guard rails. Gaps stay under 4 in so small kids can\'t slip through.'}
];

export const turn = (m,x,y) => [x,y];
export const ends = (m,u,z) => [m.fa?m.fa(u,z):m.a, m.fb?m.fb(u,z):m.b];

export function build(p = {}) {
  const sweep = +(p.sweep ?? 1), cedar = +(p.cedar ?? 0), back = +(p.back ?? 1), B = +(p.B ?? 7.6), low = B < 6, M = [], wins = [];
  const t=1.5*I, t4=3.5*I, t6=5.5*I, n1=.75*I, PL=.5*I, SD=PL+.75*I, X=6, Y=6, xi=X-t6, yi=Y-t6;
  const dim = n => ACTUAL[n].map(v => v*I);
  const area = P => Math.abs(P.reduce((s,[x,y],i)=>{ const [u,v]=P[(i+1)%P.length]; return s+x*v-u*y; },0)/2);
  const add = (layer, nom, name, plane, pts, a, b, axis, len, o={}) => { if(a>b) [a,b]=[b,a]; const m={id:M.length, layer, nom, name, plane, pts, a, b, axis, len, mat:'stud', ...o};
    if(m.fa||m.fb){ const e=pts.map(([u,z])=>ends(m,u,z)); m.a=Math.min(...e.map(v=>v[0])); m.b=Math.max(...e.map(v=>v[1])); if(m.vol==null) m.vol=area(pts)*e.reduce((s,v)=>s+v[1]-v[0],0)/e.length; } M.push(m); return m; };
  const rect = (u0,u1,z0,z1) => [[u0,z0],[u1,z0],[u1,z1],[u0,z1]];
  const beam = (layer, nom, name, along, c, u0, u1, z, o) => { const [w,d]=dim(nom); return add(layer, nom, name, along, rect(u0,u1,z,z+d), c-w/2, c+w/2, along, u1-u0, o); };
  const ply = (layer, nom, name, plane, pts, a, b, mat, o={}) => pts.length>2&&area(pts)>.004&&add(layer, nom, name, plane, pts, a, b, 'z', 1, {sheet:1, mat, area:area(pts), vol:area(pts)*Math.abs(b-a), ...o});
  const TR={mat:'treated'};

  // ---- levels
  const d10=9.25*I, h8=3.75*I, zPr=.5, zTie=zPr+t6, zRing=B-7.5*I, z1=B, z2=z1+d10, z3=z2+d10, zs=z3, zc=z3+.008, F=zs+n1, dF=F-1.2667, H=7.2, zP=F+H;
  const EN={w:3.5, D:10, xi:3.5-t4, H:6.4}, yEf=-EN.D, BW=3.27, BD=2.4, xB=-(X+BD), hwd=2.3, hO=6.95, bo=2.55, bO=6.1;  // entry, bay, and the two inside openings (half width, height)

  // ---- the two roofs. Each has straight rafters from a swept ridge to the wall, then a flatter tail from x=J out to the eave
  const mkRoof=(o)=>{ const R={rb:n1,dep:t6,...o}, rise=y=>RS-Math.sqrt(RS*RS-(y-R.cy)**2), zr=y=>R.zr0+rise(y), memo=new Map();
    const S=y=>{ const k=y.toFixed(5); let s=memo.get(k); if(!s){ let m=.9; for(let i=0;i<30;i++) m=(zr(y)-R.zP-R.dep*Math.hypot(1,m))/(R.xi-R.rb); const q=Math.hypot(1,m); s={m,q,zJ:zr(y)-m*(R.J-R.rb)}; memo.set(k,s); } return s; };
    const zE0=S(R.cy).zJ-.5*(R.E-R.J); const zE=y=>zE0+R.lift*((y-R.cy)/R.half)**2, sT=y=>(S(y).zJ-zE(y))/(R.E-R.J);
    return Object.assign(R,{rise,zr,S,zE,sT,main:(x,y)=>zr(y)-S(y).m*(Math.abs(x)-R.rb),top:(x,y)=>Math.abs(x)<=R.J?zr(y)-S(y).m*(Math.abs(x)-R.rb):S(y).zJ-sT(y)*(Math.abs(x)-R.J)}); };
  const HR=mkRoof({name:'Hall',X,xi,J:4.7,E:7.7,zP,zr0:zP+5.24,cy:0,half:8,lift:.75,y0:-8,y1:8,sweep0:-9.3,sweep1:9.3});
  const ER=mkRoof({name:'Entry',X:EN.w,xi:EN.xi,J:2.45,E:4.55,zP:F+EN.H,zr0:F+EN.H+3.25,cy:-Y,half:5.8,lift:.42,y0:-11.8,y1:-Y-SD,sweep0:-12.7,sweep1:-Y-SD-.06}), Eb=9.5, BR=BW+.3;

  // ---- the open base: eight 8x8 posts, treated foot ties, a lapped ring, and crossed braces that push wood on wood
  const PY=7.35, PE=-11.35, px=EN.w-t4/2, sx=X-t6/2, sy=Y-t6/2, postAt=[[-sx,-PY],[sx,-PY],[-sx,PY],[sx,PY],[-px,PE],[px,PE]];
  const TB={mat:'timber'}, tk={mat:'trunk'}, hw=[], bolt=(layer,along,x,y,z,half)=>hw.push({layer,along,x,y,z,half});
  const bw=9, rows=[-9.12,-3.04,3.04], cyb=rows[1], bl=rows[2]-rows[0]+2*h8, qx=bw/2-h8, hy=rows[2]-rows[1], m8=zRing+h8, hl=7.5*I;
  const posts=[[-qx,rows[0]],[0,rows[0]],[qx,rows[0]],[-qx,rows[1]],[qx,rows[1]],[-qx,rows[2]],[0,rows[2]],[qx,rows[2]]];
  const stem=(layer,nom,name,x,y,a,b,o)=>{ const [w,d]=dim(nom); return add(layer,nom,name,'x',rect(x-w/2,x+w/2,a,b),y-d/2,y+d/2,'z',b-a,o); };
  posts.forEach(([x,y])=>{ add('footing','Concrete','Pier, 16 x 16 in','x',rect(x-8*I,x+8*I,-.25,zPr),y-8*I,y+8*I,'z',zPr+.25,{mat:'concrete',sheet:1,vol:16*I*16*I*(zPr+.25)}); stem('base','8x8','Base post',x,y,zPr,zRing,tk);
    const sh=z=>1.02-.3*(z+.3)/.75; add('base','Stone','Stone around a pier','x',[[x-sh(-.3),-.3],[x+sh(-.3),-.3],[x+sh(.45),.45],[x-sh(.45),.45]],0,0,'z',1,{mat:'stone',sheet:1,lb:180,fa:(u,z)=>y-sh(z),fb:(u,z)=>y+sh(z)}); });
  for(const g of [-1,1]){ const e0=cyb-bl/2, e1=cyb+bl/2, w=bw/2, yy=cyb+g*hy;
    add('base','8x8','Ring beam, long side','y',[[e0,zRing],[e1,zRing],[e1,m8],[e1-hl,m8],[e1-hl,z1],[e0+hl,z1],[e0+hl,m8],[e0,m8]],g*qx-h8,g*qx+h8,'y',bl,TB);
    add('base','8x8','Ring beam, end','x',[[-w+hl,zRing],[w-hl,zRing],[w-hl,m8],[w,m8],[w,z1],[-w,z1],[-w,m8],[-w+hl,m8]],yy-h8,yy+h8,'x',bw,TB);
    const x=g*(qx-h8); add('base','4x6','Bearing block','x',rect(x-g*t4,x,zRing-1,zRing),cyb-t6/2,cyb+t6/2,'z',1,TB); for(const z of [.28,.72]) bolt('base','x',x+g*(h8-t4/2),cyb,zRing-z,h8+t4/2); }
  add('base','8x8','Ring beam, middle','x',rect(-qx+h8,qx-h8,zRing,z1),cyb-h8,cyb+h8,'x',2*(qx-h8),TB);
  const bays=[]; for(const g of [-1,1]){ for(const i of [0,1]) bays.push({pl:'y',g,u0:rows[i]+h8,u1:rows[i+1]-h8,f:g*bw/2,gate:g>0&&i===1}); for(const [a,b] of [[-qx,0],[0,qx]]) bays.push({pl:'x',g,u0:a+h8,u1:b-h8,f:g>0?cyb+bl/2:cyb-bl/2}); }
  const xGeo=w=>{ const H=zRing-zTie, n=Math.hypot(w,H); return {H,len:n,cos:w/n,sin:H/n,a:t6/2*n/H,b:t6/2*n/w}; };
  bays.forEach(({pl,g,u0,u1,f,gate})=>{ if(gate) return; const {a,b}=xGeo(u1-u0), c0=f-g*(1.9*I+t6/2); add('base','6x6 treated','Foot tie, treated',pl,rect(u0,u1,zPr,zTie),c0-t6/2,c0+t6/2,pl,u1-u0,TR);
    [1,-1].forEach((up,i)=>{ const A=u0+u1, P=[[u0,zTie],[u0+a,zTie],[u1,zRing-b],[u1,zRing],[u1-a,zRing],[u0,zTie+b]].map(([u,z])=>up>0?[u,z]:[A-u,z]), f0=f-g*(.25*I+i*t4); add('brace','4x6','X-brace',pl,P,f0,f0-g*t4,'d',1,{slope:up*(zRing-zTie)/(u1-u0),...TB}); });
    const c=(u0+u1)/2, zm=(zTie+zRing)/2, q0=f-g*(.25*I+t4); pl==='x'?bolt('brace','y',c,q0,zm,t4):bolt('brace','x',q0,c,zm,t4); });

  // ---- crossing timbers: long beams front to back, then joists side to side. Every end is cut to the same curve
  const carved=(layer,nom,name,along,c,u0,u1,z,o)=>{ const [w,d]=dim(nom), r=.5, e=[]; for(let i=0;i<=8;i++){ const f=i/8*Math.PI/2; e.push([r-r*Math.sin(f),z+d*.58*(1-Math.cos(f))]); } return add(layer,nom,name,along,[...e.map(([a,b])=>[u1-a,b]),[u1,z+d],[u0,z+d],...e.map(([a,b])=>[u0+a,b]).reverse()],c-w/2,c+w/2,along,u1-u0,{mat:'timber',...o}); };
  const xs=[-qx,-qx/2,0,qx/2,qx], yF=-13.05, yBk=7.95, xBay=-8.0;
  xs.forEach((x,i)=>{ const n=i%4?1:2; for(let j=0;j<n;j++) carved('beams','4x10',n>1?'Long beam, outer pair':'Long beam, single','y',x+(j-(n-1)/2)*t4,yF,n>1?yBk:6.65,z1); if(n>1) for(let j=0;j<=10;j++) bolt('beams','x',x,yF+.75+j*(yBk-yF-1.5)/10,z1+(j%2?.24:.53),t4); });
  carved('beams','4x10','Bay beam, on the curved struts','y',xBay,-3.95,3.95,z1);
  const ys=[0,1,2,3,4,5,6,7,8,9].map(i=>{ const e=Y-t/2, b=BW-t/2, j=i<5?i:9-i, v=j<2?e-(e-b)*j/2:b-(j-2)*2*b/5; return i<5?-v:v; }), js=(ys[1]-ys[0]), TL=6.6, lB=xB-.5;
  ys.forEach((y,i)=>{ const bay=Math.abs(y)<BW, a=bay?lB:-TL, nm=bay?'Floor joist, runs out under the bay':'Floor joist'; carved('joists','2x10',nm,'x',y,a,TL,z2); if([0,2,7,9].includes(i)) carved('joists','2x10',nm,'x',y+(y>0?-t:t),a,TL,z2); });
  for(const g of [-1,1]) for(const k of [-1,1]) carved('joists','2x10','Joist under the big posts, one of a pair','x',g*PY+k*t/2,-TL,TL,z2);
  const yEj=yEf+t/2, yMid=(yEj-PY)/2; carved('joists','2x10','Entry joist','x',yEj,-4.95,4.95,z2); carved('joists','2x10','Entry joist','x',yEj+t,-4.95,4.95,z2); carved('joists','2x10','Entry joist','x',yMid,-4.95,4.95,z2);
  const all=[...ys.map((y,i)=>[y-([7,9].includes(i)?1.5*t:t/2),y+([0,2].includes(i)?1.5*t:t/2)])];
  for(let i=0;i<9;i++){ const a=all[i][1], b=all[i+1][0], bay=Math.abs((a+b)/2)<BW; for(const x of [X-t/2,qx,-qx,-X+t/2,...(bay?[xB+t/2]:[])]) beam('joists','2x10','Block between joists','y',x,a,b,z2,TB); }
  const zJ=z2+7.25*I, zL=zJ+t, yL=yF-.03; for(const [y,n] of [[-10.25,1],[PE-t/2,1],[PE+t/2,1],[-12.2,1],[yF+t/2,2],[yF+1.5*t,2]]) beam('joists','2x8','Landing joist, treated','x',y,-3.95,3.95,z2,TB);
  const knee=(pl,u0,g,zt,c,r,R=7)=>{ const d=t6, n=10, P=[], Q=[], L=r*Math.SQRT2, h=Math.sqrt(R*R-L*L/4), mx=r/2+h*Math.SQRT1_2, mz=-r/2-h*Math.SQRT1_2; // centre of the curve, measured from the corner where post meets beam
    const on=(rr,a)=>[mx+rr*Math.cos(a),mz+rr*Math.sin(a)], end=rr=>[Math.acos(Math.max(-1,-mx/rr)),Math.PI-Math.asin(Math.min(1,-mz/rr))]; const A=end(R), B2=end(R-d); for(let i=0;i<=n;i++){ P.push(on(R,A[0]+(A[1]-A[0])*i/n)); Q.push(on(R-d,B2[0]+(B2[1]-B2[0])*i/n)); }
    add('knee','4x8','Curved knee brace',pl,[...P,...Q.reverse()].map(([u,z])=>[u0+g*u,zt+z]),c-t4/2,c+t4/2,'d',1,{slope:g,...TB}); };
  const rk=low?1.75:1.85; for(const y of rows.slice(1)) knee('x',bw/2,1,z2,y,1.05,12); for(const x of [-qx,0,qx]){ knee('y',cyb+bl/2,1,z1,x,rk); knee('y',cyb-bl/2,-1,z1,x,rk); }
  // the bay hangs on two curved struts, three planks thick, on the same 19 ft curve as the ridge
  const strut={x0:-bw/2,x1:xBay+.1,z1,z0:z1-(Math.abs(xBay+.1)-bw/2)*1.06}; { const {x0,x1,z0}=strut, dx=x1-x0, dz=z1-z0, L=Math.hypot(dx,dz), h=Math.sqrt(RS*RS-L*L/4), cx=(x0+x1)/2+dz/L*h*-1, cz=(z0+z1)/2+dx/L*h, w=7.25*I, n=12;
    const arcAt=rr=>{ const aL=Math.acos((x0-cx)/rr), aT=Math.asin((z1-cz)/rr); return Array.from({length:n+1},(_,i)=>{ const a=aL+(aT-aL)*i/n; return [cx+rr*Math.cos(a),cz+rr*Math.sin(a)]; }); };
    const P=[...arcAt(RS+w*.5),...arcAt(RS-w*.5).reverse()]; strut.P=P; for(const y of rows.slice(1)) for(let l=0;l<3;l++) add('knee','2x12','Bay strut, one of three layers','x',P,y+(l-1.5)*t,y+(l-.5)*t-.001,'d',1,{slope:dz/dx,...TB});
    for(const y of rows.slice(1)){ const k=[.22,.5,.78]; for(const q of k){ const i=Math.round(q*n), a=P[i], b=P[P.length-1-i]; bolt('knee','y',(a[0]+b[0])/2,y,(a[1]+b[1])/2,1.5*t); } } }

  // ---- floor, and the landing boards 1 1/4 in lower
  const fl=(x0,x1,y0,y1)=>add('deck','Floor plywood','Floor plywood, 3/4 in','x',rect(x0,x1,zs,F),y0,y1,'x',4,{sheet:1,mat:'ply',area:(x1-x0)*(y1-y0),vol:(x1-x0)*(y1-y0)*n1});
  for(let i=0;i<3;i++) for(const k of i%2?[[-6,-2],[-2,6]]:[[-6,2],[2,6]]) fl(k[0],k[1],-Y+4*i,-Y+4*i+4); fl(-EN.w,EN.w,yEf,-Y); fl(xB,-X,-BW,0); fl(xB,-X,0,BW);
  { const n=16, w=7.6/n; for(let i=0;i<n;i++){ const a=-3.8+i*w, b=a+w-.015, mid=(a+b)/2, hit=Math.abs(Math.abs(mid)-px)<t6/2+w/2; (hit?[[yL,PE-t6/2],[PE+t6/2,yEf-SD-.02]]:[[yL,yEf-SD-.02]]).forEach(([c,d])=>add('deck','2x6 treated','Landing board','x',rect(a,b,zJ,zL),c,d,'y',d-c,{mat:'deck',board:1})); } }

  // ---- walls. Hall 2x6, entry and bay 2x4
  const w24={h:1.04,r0:.92,r1:1.42}, w30={h:1.29,r0:1.17,r1:1.72}, w36={h:1.54,r0:1.42,r1:1.98}, wz=F+3.95, wB=F+4.7, wBay=F+3.72, wE=F+3.7, sideY=[-2.95,2.95], yWe=-8.05;
  const stud=(nom,n,pl,u,lo,hi,a,b,o)=>hi-lo>.08&&add('walls',nom,n,pl,rect(u-t/2,u+t/2,lo,hi),a,b,'z',hi-lo,o);
  // one level-topped wall. holes: [u0,u1,z0,z1,header]. A hole that starts at the floor is a doorway
  const wall=(nm,nom,pl,f0,f1,u0,u1,ztop,holes,o={})=>{ const k=nom==='2x4'?'x4':'x6', zT=ztop-t, S=(n,u,lo,hi)=>stud(nom,n,pl,u,lo,hi,f0,f1), dp=Math.abs(f1-f0), s=Math.sign(f1-f0); let cuts=[[u0,u1]]; holes.filter(h=>h[2]<=F).forEach(h=>{ cuts=cuts.flatMap(([a,b])=>[[a,h[0]],[h[1],b]]); }); cuts.forEach(([a,b])=>add('walls',nom,nm+' bottom plate',pl,rect(a,b,F,F+t),f0,f1,pl,b-a)); add('walls',nom,nm+' top plate',pl,rect(u0,u1,zT,ztop),f0,f1,pl,u1-u0);
    const us=[u0+t/2,u1-t/2]; for(let u=u0+16*I;u<u1-.5;u+=16*I) us.push(u);
    us.forEach(u=>{ const h=holes.find(h=>u>h[0]-3*t&&u<h[1]+3*t); if(!h) return S(nm+' stud',u,F+t,zT); if(u<h[0]-.02||u>h[1]+.02){ if(u-t/2<=u0+.01||u+t/2>=u1-.01) if(u<h[0]-2*t-.01||u>h[1]+2*t+.01) S(nm+' stud',u,F+t,zT); return; } const hd=dim(h[4])[1]; S('Short stud over an opening',u,h[3]+hd,zT); if(h[2]>F) S('Short stud under a window',u,F+t,h[2]-t); });
    holes.forEach(h=>{ const hd=dim(h[4])[1]; for(const q of [0,1]){ const e=q?1:-1; S('Jack stud beside an opening',h[q]+e*t/2,F+t,h[3]); S(nm+' stud',h[q]+e*1.5*t,F+t,zT); add('walls',h[4],h[2]>F?'Window header, one of a pair':'Header over a wide opening',pl,rect(h[0]-t,h[1]+t,h[3],h[3]+hd),q?f1-s*t:f0,q?f1:f0+s*t,pl,h[1]-h[0]+2*t,{hdr:1}); } if(h[2]>F) add('walls',nom,'Window sill plate',pl,rect(h[0],h[1],h[2]-t,h[2]),f0,f1,pl,h[1]-h[0]); }); };
  const sq=(c,w,z)=>[c-w.h,c+w.h,z-w.h,z+w.h], zW=zP-t6, zWe=ER.zP-t6;
  wall('Right wall','2x6','y',X,xi,-Y,Y,zW,sideY.map(c=>[...sq(c,w30,wz),'2x8'])); wall('Left wall','2x6','y',-X,-xi,-Y,Y,zW,[[-bo,bo,F,F+bO,'2x6']]);
  for(const g of [-1,1]) wall('Entry side wall','2x4','y',g*EN.w,g*EN.xi,yEf,-Y-PL,zWe,[[...sq(yWe,w24,wE),'2x6']]);
  const tb=(x,y)=>HR.top(x,y)-t6*Math.hypot(1,HR.sT(y)), zBt=tb(xB+t4,0);  // underside of the bay rafters
  wall('Bay front wall','2x4','y',xB,xB+t4,-BW,BW,zBt,[[...sq(0,w36,wBay),'2x6']]);
  for(const g of [-1,1]){ const a=g*BW, b=g*(BW-t4), lo=xB+t4, hi=-X-PL, S=u=>add('walls','2x4','Bay side stud, sloped top','x',[[u-t/2,F+t],[u+t/2,F+t],[u+t/2,tb(u+t/2,BW)],[u-t/2,tb(u-t/2,BW)]],a,b,'z',tb(u+t/2,BW)-F-t); add('walls','2x4','Bay side bottom plate','x',rect(lo,hi,F,F+t),a,b,'x',hi-lo); [lo+t/2,(lo+hi)/2,hi-t/2].forEach(S); }
  // gable walls: studs run up to a sloping plate under the rafters that stand in the wall
  const gable=(nm,nom,R,f0,f1,yc,hole,post)=>{ const s=R.S(yc), und=x=>R.main(x,yc)-(R.dep+t)*s.q, [h0,h1,z0,z1,hn,np]=hole, hd=dim(hn)[1], W=R.xi, dir=Math.sign(f1-f0), SS=(n,u,lo,o)=>add('walls',nom,n,'x',[[u-t/2,lo],[u+t/2,lo],[u+t/2,und(Math.abs(u+t/2))],[u-t/2,und(Math.abs(u-t/2))]],f0,f1,'z',Math.max(und(Math.abs(u-t/2)),und(Math.abs(u+t/2)))-lo);
    const pw=dim(post)[0]/2+.0, zb=R.zb; for(const k of [-1,1]){ add('walls',nom,nm+' sloping plate','x',[[k*pw,und(pw)+t*s.q],[k*W,und(W)+t*s.q],[k*W,und(W)],[k*pw,und(pw)]],f0,f1,'d',1,{slope:-k*s.m}); const e=k*h1; if(z0<=F) add('walls',nom,nm+' bottom plate','x',k<0?rect(-W,h0,F,F+t):rect(h1,W,F,F+t),f0,f1,'x',W-h1);
      stud(nom,'Jack stud beside an opening','x',e+k*t/2,F+t,z1,f0,f1); if(np>2) stud(nom,'Jack stud beside an opening','x',e+k*1.5*t,F+t,z1,f0,f1); const j=np>2?2:1; SS(nm+' stud',e+k*(j+.5)*t,F+t); if(W-(h1+(j+1)*t)>.2) SS(nm+' stud',k*(W-t/2),F+t);
      for(let u=16*I;u<W-.25;u+=16*I){ if(u>h1+(j+2)*t&&u<W-2*t) SS(nm+' stud',k*u,F+t); else if(u<h1+t-.02){ SS('Short stud over an opening',k*u,z1+hd); if(z0>F) stud(nom,'Short stud under a window','x',k*u,F+t,z0-t,f0,f1); } } }
    if(z0>F){ add('walls',nom,nm+' bottom plate','x',rect(-W,W,F,F+t),f0,f1,'x',2*W); stud(nom,'Short stud under a window','x',0,F+t,z0-t,f0,f1); add('walls',nom,'Window sill plate','x',rect(h0,h1,z0-t,z0),f0,f1,'x',h1-h0); }
    const D0=Math.abs(f1-f0); for(let i=0;i<np;i++){ const q=f0+dir*(np===1?0:i*(D0-t)/(np-1)); const j=np>2?2:1; add('walls',hn,nm+' header','x',rect(h0-j*t,h1+j*t,z1,z1+hd),q,q+dir*t,'x',h1-h0+2*j*t,{hdr:1}); }
    const pd=dim(post)[1]; add('walls',post,'Short post under a ridge beam','x',rect(-pw,pw,z1+hd,zb),f0,f0+dir*Math.min(pd,D0),'z',zb-z1-hd,{mat:'timber'}); };
  // ridge beams sit low enough to clear the rafters; the web makes up the rest
  HR.bn='2x12'; HR.np=3; ER.bn='2x8'; ER.np=2; for(const R of [HR,ER]){ R.bw=R.np*t/2; R.zbt=R.main(R.bw,R.cy)-R.dep*R.S(R.cy).q-.03; R.zb=R.zbt-dim(R.bn)[1]; }
  const yw=Y-t6/2, ye=yEf+t4/2, dh=[-1.6,1.6,F,F+6.88];
  gable('Front wall','2x6',HR,-Y,-yi,-yw,[-hwd,hwd,F,F+hO,'2x12',3],'6x6'); gable('Back wall','2x6',HR,Y,yi,yw,[...sq(0,w30,wB),'2x10',2],'6x6'); gable('Entry front wall','2x4',ER,yEf,yEf+t4,ye,[...dh,'2x8',2],'4x6');

  // ---- posts and eave beams
  const TP=.36, BP=.56; postAt.forEach(([x,y],i)=>{ const en=i>3, zt=en?zWe:zW, zb0=en?zJ:z3, z0=en?zL:z3+.01, hh=z=>BP+(TP-BP)*(z-z0)/(zt-.3-z0), z1=zt-.3; beam('posts','6x6 treated',en?'Entry post':'Hall post','x',0,0,0,0,{pts:rect(x-t6/2,x+t6/2,zb0,zt),a:y-t6/2,b:y+t6/2,axis:'z',len:zt-zb0,mat:'treated'});
    for(const k of [0,1]) for(const g of [-1,1]) for(const q of [-1,1]){ const c=k?x:y, o=k?y:x; add('posts','1x8','Tapered post casing',k?'x':'y',[[c,z0],[c+q*(hh(z0)+(k?n1:0)),z0],[c+q*(hh(z1)+(k?n1:0)),z1],[c,z1]],0,0,'z',z1-z0,{mat:'trunk',board:1,fa:(u,z)=>o+(g<0?-hh(z)-n1:hh(z)),fb:(u,z)=>o+(g<0?-hh(z):hh(z)+n1)}); }
    const col=(z,h,w)=>{ for(const g of [-1,1]){ add('posts','1x4','Post collar','x',rect(x-w-n1,x+w+n1,z,z+h),y+g*w,y+g*(w+n1),'x',2*w,{mat:'trim',board:1}); add('posts','1x4','Post collar','y',rect(y-w,y+w,z,z+h),x+g*w,x+g*(w+n1),'y',2*w,{mat:'trim',board:1}); } }; col(z1-.1,t4,TP+n1+.02); col(z0,t4,BP+n1);
  });
  for(const g of [-1,1]){ const tip=(a,b,z,s)=>s>0?[[a,z],[b-.35,z],[b,z+.22],[b,z+t6],[a,z+t6]]:[[a+.35,z],[b,z],[b,z+t6],[a,z+t6],[a,z+.22]]; add('posts','6x6','Eave beam, shaped ends','y',[[-7.65,zW],[7.65,zW],[8,zW+.22],[8,zP],[-8,zP],[-8,zW+.22]],g*X,g*xi,'y',16,{mat:'timber'}); add('posts','4x6','Entry eave beam, shaped end','y',tip(-11.8,-Y-PL,zWe,-1),g*EN.w,g*EN.xi,'y',11.8-Y-PL,{mat:'timber'}); }

  // ---- wall plywood
  const low0=zc+.02, roofTop=(R,y)=>x=>Math.min(R.top(x,y),R.main(x,y)+.5)-.04, half=(k,hole,z0,zt,e)=>{ const r=hole.map(([x,z])=>[k*x,z]); r.push([k*e,z0],[k*e,zt(e)]); for(let i=1;i<=10;i++) r.push([k*e*(1-i/10),zt(e*(1-i/10))]); return r; }, W12=(pl,P,a,b)=>ply('sheath','Plywood','Wall plywood, 1/2 in',pl,P,a,b,'ply');
  const bwh=sq(0,w30,wB); for(const k of [-1,1]){ W12('x',half(k,[[0,F+hO],[hwd,F+hO],[hwd,F],[hwd,low0]],low0,roofTop(HR,-Y),X+PL),-Y,-Y-PL); W12('x',half(k,[[0,bwh[3]],[bwh[1],bwh[3]],[bwh[1],bwh[2]],[0,bwh[2]],[0,low0]],low0,roofTop(HR,Y),X+PL),Y,Y+PL);
    W12('x',half(k,[[0,dh[3]],[1.6,dh[3]],[1.6,F],[0,F],[0,low0]],low0,roofTop(ER,yEf),EN.w+PL),yEf,yEf-PL); W12('y',[[yEf,low0],[yWe,low0],[yWe,wE-w24.h],[yWe-w24.h,wE-w24.h],[yWe-w24.h,wE+w24.h],[yWe,wE+w24.h],[yWe,ER.zP],[yEf,ER.zP]],k*EN.w,k*(EN.w+PL)); W12('y',[[-Y-PL,low0],[yWe,low0],[yWe,wE-w24.h],[yWe+w24.h,wE-w24.h],[yWe+w24.h,wE+w24.h],[yWe,wE+w24.h],[yWe,ER.zP],[-Y-PL,ER.zP]],k*EN.w,k*(EN.w+PL));
    const c=k*2.95, h=w30.h; W12('y',[[0,low0],[c,low0],[c,wz-h],[c-k*h,wz-h],[c-k*h,wz+h],[c,wz+h],[c,zP],[0,zP]],X,X+PL); W12('y',[[k*Y,low0],[c,low0],[c,wz-h],[c+k*h,wz-h],[c+k*h,wz+h],[c,wz+h],[c,zP],[k*Y,zP]],X,X+PL);
    W12('y',[[k*Y,low0],[k*BW,low0],[k*BW,F],[k*bo,F],[k*bo,F+bO],[0,F+bO],[0,zP],[k*Y,zP]],-X,-X-PL); W12('y',[[0,low0],[k*(BW+PL),low0],[k*(BW+PL),zBt],[0,zBt],[0,wBay+w36.h],[k*w36.h,wBay+w36.h],[k*w36.h,wBay-w36.h],[0,wBay-w36.h]],xB,xB-PL); W12('x',[[xB,low0],[-X-PL,low0],[-X-PL,tb(X,BW)],[xB,tb(-xB,BW)]],k*BW,k*(BW+PL)); }
  wins.push(...sideY.map(c=>({pl:'y',g:1,c,z:wz,r:w30.r0,f:X+PL})),{pl:'x',g:1,c:0,z:wB,r:w30.r0,f:Y+PL},{pl:'y',g:-1,c:0,z:wBay,r:w36.r0,f:xB-PL},...[-1,1].map(g=>({pl:'y',g,c:yWe,z:wE,r:w24.r0,f:g*(EN.w+PL)})));

  // ---- ridge beams, webs, rafters
  const curve=(R,a,b,n)=>Array.from({length:n+1},(_,i)=>{ const y=a+(b-a)*i/n; return [y,R.zr(y)]; });
  for(const R of [HR,ER]){ const nm=R.name, yb0=R.y0+t, yb1=R===HR?R.y1-t:-Y-.0, L=yb1-yb0; for(let i=0;i<R.np;i++){ const c=(i-(R.np-1)/2)*t; add('ridge',R.bn,`${nm} ridge beam, one of ${R.np===3?'three':'two'}`,'y',rect(yb0,yb1,R.zb,R.zbt),c-t/2,c+t/2,'y',L,{mat:'timber'}); }
    for(const l of [0,1]){ const br=R===HR?(l?[yb0,-3.9,3.9,yb1]:[yb0,0,yb1]):(l?[yb0,-9,yb1]:[yb0,yb1]); for(let i=0;i+1<br.length;i++){ const P=curve(R,br[i]+.003,br[i+1]-.003,12).map(([y,z])=>[y,z-.02]); ply('ridge','Curve plywood',`${nm} ridge web, 3/4 in plywood`,'y',[...P,[br[i+1]-.003,R.zbt],[br[i]+.003,R.zbt]],l?0:-n1,l?n1:0,'timber'); } } }
  const ysH=[-7.935,-6.86]; for(let i=0;i<=9;i++) ysH.push(-yw+2*yw*i/9); ysH.push(6.86,7.935); const ysE=[-11.735,-10.79,ye]; for(let i=1;i<=3;i++) ysE.push(ye+(-Y-SD-t/2-.01-ye)*i/3);
  const inBay=y=>Math.abs(y)<BW+.01, tails=[];
  const pair=(R,y)=>{ const s=R.S(y), q=s.q, dv=R.dep*q, nm=R.name; for(const k of [-1,1]){ const side=(R===HR?y>0:y>-6.5)?1:-1, y0=y-t/2, yt=y-side*t; // the tail is nailed to the side of the rafter that faces the middle
      add('rafters','2x6',nm+' rafter','x',[[k*R.rb,R.zr(y)],[k*R.X,R.main(R.X,y)],[k*R.X,R.zP],[k*R.xi,R.zP],[k*R.rb,R.zr(y)-dv]],y0,y0+t,'d',1,{slope:-k*s.m,mat:'timber'});
      const bay=R===HR&&k<0&&inBay(y), e=bay?Eb:R.E, T=x=>R.top(x,y), qs=Math.hypot(1,R.sT(y)), tv=t6*qs, P=[[R.J,T(R.J)],[e,T(e)],[e,T(e)-tv]]; if(bay) P.push([-xB,T(-xB)-tv],[-xB,zBt],[-xB-t4,zBt]); const B=Math.max(R.zP,T(R.xi)-9.2*I*qs); P.push([R.X,T(R.X)-tv],[R.X,Math.min(B,T(R.X)-tv)],[R.xi,B],[R.J,Math.max(s.zJ-dv,T(R.J)-9.2*I*qs)]); if(B-R.zP>.05) add('rafters','2x6','Heel block under a tail','x',[[k*R.xi,R.zP],[k*R.X,R.zP],[k*R.X,Math.min(B,T(R.X)-tv)],[k*R.xi,B]],yt-t/2,yt+t/2,'x',R.X-R.xi,{mat:'timber'});
      add('rafters','2x10',bay?'Long bay tail':nm+' flared tail','x',P.map(([x,z])=>[k*x,z]),yt-t/2,yt+t/2,'d',1,{slope:-k*R.sT(y),mat:'timber'}); } };
  ysH.forEach(y=>pair(HR,y)); ysE.forEach(y=>pair(ER,y));
  for(const g of [-1,1]) for(let i=2;i<11;i++){ const a=ysH[i]+1.5*t, b=ysH[i+1]-1.5*t; if(b-a>.3) add('rafters','2x6','Blocking on the eave beam','y',rect(a,b,zP,zP+t6),g*(X-t),g*X,'y',b-a); }

  // ---- roof surface, built from blocks that follow the twist
  const hex=(layer,nom,name,f,x0,x1,y0,y1,n0,n1b,o)=>{ const c=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]], lo=c.map(([x,y])=>[x,y,f(x,y)+n0]), up=c.map(([x,y])=>[x,y,f(x,y)+(Array.isArray(n1b)?(Math.abs(x)===Math.max(Math.abs(x0),Math.abs(x1))?n1b[1]:n1b[0]):n1b)]), sl=(f(x0,y0)-f(x1,y0))/(x1-x0), sy2=(f(x0,y1)-f(x0,y0))/(y1-y0), ar=Math.abs((x1-x0)*(y1-y0))*Math.hypot(1,sl,sy2); return add(layer,nom,name,'x',[],y0,y1,'y',Math.abs(y1-y0),{hex:[...lo,...up],sheet:1,area:ar,vol:ar*(n1b[1]??n1b-n0),...o}); };
  const dk=.75*I, SH=dk+.012; let roofA=0, roofPlan=0; const surf=[];
  const field=(R,k,xa,xb,ya,yb)=>surf.push([R,k,xa,xb,ya,yb]); for(const k of [-1,1]){ field(HR,k,.0,HR.E,-8,k<0?-BR:8); if(k<0){ field(HR,k,0,Eb,-BR,BR); field(HR,k,0,HR.E,BR,8); } field(ER,k,0,ER.E,ER.y0,ER.y1); }
  surf.forEach(([R,k,xa,xb,ya,yb],si)=>{ const f=(x,y)=>R.top(x,y), br=[xa,R.J/2,R.J,(R.J+xb)/2,xb], ny=Math.max(2,Math.round((yb-ya)/.5)); for(let i=0;i+1<br.length;i++) for(let j=0;j<ny;j++){ const m=hex('roofdeck','Roof plywood','Roof plywood, two layers of 3/8 in',f,k*br[i],k*br[i+1],ya+(yb-ya)*j/ny,ya+(yb-ya)*(j+1)/ny,0,dk,{mat:'ply'}); roofA+=m.area; m.area*=2; } roofPlan+=(xb-xa)*(yb-ya);
    let se=si*977+13; const rn=()=>(se=(se*9301+49297)%233280)/233280, rows=Math.round((R.S((ya+yb)/2).q*(xb-xa))/.42), dx=(xb-xa)/rows; for(let i=0;i<rows;i++){ let x1=xb+.06-dx*i, x0=Math.max(.02,x1-dx-.03); const cuts=[]; let y=ya-.05; const we=cedar?.3:.62; if(!cedar&&i%2) y-=.3; while(y<yb+.05){ const w=we+rn()*(cedar?.42:.1); cuts.push([Math.max(ya-.05,y),Math.min(yb+.05,y+w)]); y+=w; }
      cuts.forEach(([a,b])=>{ if(b-a<.04) return; const th=(cedar?.035:.022)+rn()*.012; hex('cover','Shingles',cedar?'Cedar shingle, stained plum':'Plum asphalt shingle',f,k*x0,k*x1,a+.004,b-.004,SH,[SH+.012,SH+.02+th],{mat:cedar?'shake':'shingle',board:1}); }); } });
  const shA=roofA; M.filter(m=>m.nom==='Shingles').forEach(m=>m.lb=m.area*2.4);

  // ---- the sweeping timbers. They stand on steel brackets, clear of the shingles
  const nL=7, sW=7.25*I/2, sH=nL*n1, gap=.14, base=SH+.05+gap, Cz=R=>R.zr0+RS; let sweepLb=0; const sweepLen={};
  const arc=(R,n,a,b,k)=>Array.from({length:k+1},(_,i)=>{ const f=a+(b-a)*i/k, r=RS-n; return [R.cy+r*Math.sin(f),Cz(R)-r*Math.cos(f)]; }), lam=(R,n0,nb,a,b,k=16)=>[...arc(R,nb,a,b,k),...arc(R,n0,a,b,k).reverse()], ang=(R,y)=>Math.asin((y-R.cy)/RS);
  for(const R of [HR,ER]){ const a=ang(R,R.sweep0), b=ang(R,R.sweep1), L=(b-a)*RS, nm=R.name; sweepLen[nm]=L;
    const piece=(l,nl,x0,x1,nom,name,n0,nb,mat,cuts,o)=>{ for(let i=0;i+1<cuts.length;i++){ const f0=a+(b-a)*cuts[i]/L+.0001, f1=a+(b-a)*cuts[i+1]/L-.0001, mid=(f0+f1)/2; const m=add('sweep',nom,name,'y',lam(R,n0,nb,f0,f1,10),x0,x1,'d',(cuts[i+1]-cuts[i]),{slope:Math.tan(mid),mat,...o}); if(m.nom==='1x8 cedar') m.keep=1; } };
    if(sweep) for(let l=0;l<nL;l++){ const c=L>11?[0,L*(l%3===0?.5:l%3===1?.38:.62),L]:[0,L]; piece(l,nL,-sW,sW,'1x8 cedar',nm+' sweep, bent cedar layer',base+l*n1,base+(l+1)*n1-.002,'sweep',c,{board:1}); }
    else for(let l=0;l<5;l++){ const n=Math.ceil(L/6.6), w=L/n, c=[0]; for(let i=l%2?.5:1;i<n;i++) c.push(i*w); c.push(L); piece(l,5,(l-2.5)*t,(l-1.5)*t-.002,'2x12 treated',nm+' sweep, sawn piece',base,base+sH,'sweep',c,{}); }
    add('sweep','Metal cap',nm+' sweep cap, painted metal','y',lam(R,base+sH+.03,base+sH+.05,a,b),-sW-.05,sW+.05,'y',L,{sheet:1,mat:'metal',lb:L*1.1,lin:L}); for(const g of [-1,1]) add('sweep','Metal cap',nm+' sweep cap edge','y',lam(R,base+sH-.1,base+sH+.05,a,b),g*(sW+.03),g*(sW+.05),'y',L,{sheet:1,mat:'metal',lb:1});
    const nb=Math.round((Math.min(8,-R.y0)-Math.max(-8,-R.y1))/2.4)+1; for(let i=0;i<nb;i++){ const y=(R.y0+.35)+(R.y1-R.y0-.7)*i/(nb-1), f=ang(R,y); add('sweep','Steel bracket','Steel bracket under the sweep','y',lam(R,SH-.02,base,f-.006,f+.006,1),-sW+.05,sW-.05,'y',.2,{sheet:1,mat:'iron',lb:3,bracket:1}); add('sweep','Flashing',nm+' ridge flashing','y',lam(R,SH+.03,SH+.045,Math.max(a,f-.065),Math.min(b,f+.065),2),-.02,.02,'y',.2,{sheet:1,mat:'metal',lb:.2}); }
    // ridge flashing: two bent leaves, in short straight runs
    const fy=10; for(const k of [-1,1]) for(let i=0;i<fy;i++){ const ya=R.y0-.05+(R.y1-R.y0+.1)*i/fy, yb=R.y0-.05+(R.y1-R.y0+.1)*(i+1)/fy; hex('sweep','Flashing',nm+' ridge flashing',(x,y)=>R.top(x,Math.max(R.y0,Math.min(R.y1,y))),0,k*.55,ya,yb,SH+.05,SH+.065,{mat:'metal',lb:.5}); }
    // upturned ends: sawn from stacked planks, held by steel plates under a painted band
    for(const g of R===HR?[-1,1]:[-1]){ const yE=g<0?R.sweep0:R.sweep1, f=Math.abs(ang(R,yE)), r0=RS-base, p0=[Math.abs(yE-R.cy)*(1-base/RS),Cz(R)-r0*Math.cos(f)], rr=R===HR?3.5:2.8, da=R===HR?.62:.6, n=8, inn=[], out=[]; for(let i=0;i<=n;i++){ const q=f+da*i/n, grow=sH*(1+.55*(i/n)**1.5), cx=p0[0]-rr*Math.sin(f), cz=p0[1]+rr*Math.cos(f); inn.push([cx+rr*Math.sin(q),cz-rr*Math.cos(q)]); out.push([cx+(rr-grow)*Math.sin(q),cz-(rr-grow)*Math.cos(q)]); }
      const e1=inn.at(-1), e2=out.at(-1); inn.push([e1[0]+.1,e1[1]+.22]); out.push([e1[0]+.1,e2[1]+.16]); const W=([u,z])=>[R.cy+g*u,z], P=[...inn,...[...out].reverse()].map(W), sl=Math.tan(f+da/2)*g; for(let l=0;l<5;l++) add('sweep','2x12 treated',nm+' upturned end, one of five layers','y',P,(l-2.5)*t,(l-1.5)*t-.002,'d',1,{slope:sl,mat:'sweep'});
      const capP=[...out.map(([u,z])=>[u-.02,z+.03]),...[...out].reverse().map(([u,z])=>[u-.035,z+.055])].map(W); add('sweep','Metal cap',nm+' end cap, painted metal','y',capP,-2.5*t-.05,2.5*t+.05,'y',2.3,{sheet:1,mat:'metal',lb:3,lin:2.6}); R.tip=Math.max(R.tip||0,...out.map(p=>p[1]))+.0; R.tipY=Math.max(R.tipY||0,...out.map(p=>p[0]));
      const bw=.0115*1.6; for(const d of [-.0,-.034]) { const q=g*(f+d)-g*.012; add('sweep','Steel band','Steel band, painted dark red','y',lam(R,base-.03,base+sH+.07,q-bw/2,q+bw/2,1),-2.5*t-.07,2.5*t+.07,'y',.2,{sheet:1,mat:'band',lb:6}); } } }

  // ---- siding: upright boards with cover strips. Each board is trimmed to the ring it meets
  const siding=(pl,f,s,u0,u1,loF,hiF,holes,nm='Upright siding board')=>{ const n=Math.max(1,Math.round((u1-u0)/.6)), w=(u1-u0)/n; for(let i=0;i<n;i++){ const a=u0+i*w+.005, b=u0+(i+1)*w-.005, us=[0,.25,.5,.75,1].map(k=>a+(b-a)*k), put=(lo,hi)=>{ const top2=us.map(hi), bt=us.map(lo); if(Math.max(...top2.map((v,j)=>v-bt[j]))<.06) return; const P=[...us.map((u,j)=>[u,bt[j]]),...us.map((u,j)=>[u,Math.max(bt[j]+.004,top2[j])]).reverse()]; add('skin','1x8',nm,pl,P,f,f+s*n1,'z',Math.max(...top2)-Math.min(...bt),{mat:'siding',board:1}); };
      const h=holes.find(h=>Math.min(Math.abs(a-h.c),Math.abs(b-h.c))<h.r-.02||(a<h.c&&b>h.c)); if(!h) put(loF,hiF); else { const up=u=>h.up?h.up(u-h.c):h.z+Math.sqrt(Math.max(0,h.r**2-(u-h.c)**2)), dn=u=>h.z-Math.sqrt(Math.max(0,h.r**2-(u-h.c)**2)); if(h.up){ if(Math.abs((a+b)/2-h.c)>h.r) put(loF,hiF); else put(u=>Math.abs(u-h.c)>=h.r?loF(u):up(u),hiF); } else { put(loF,u=>Math.min(hiF(u),Math.abs(u-h.c)>=h.r?h.z:dn(u))); put(u=>Math.abs(u-h.c)>=h.r?h.z:up(u),hiF); } }
      if(i){ const c=u0+i*w, bat=(lo,hi)=>hi-lo>.1&&add('skin','1x3','Cover strip over a joint',pl,rect(c-.08,c+.08,lo,hi),f+s*n1,f+s*(n1+.05),'z',hi-lo,{mat:'siding2',board:1}), top3=Math.min(hiF(c-.08),hiF(c+.08)); const hh=holes.find(h=>Math.abs(c-h.c)<h.r+.06); if(!hh) bat(loF(c),top3); else { const d=Math.sqrt(Math.max(0,(hh.r+.0)**2-Math.max(0,Math.abs(c-hh.c)-.08)**2)); if(hh.up) bat(hh.up(Math.max(0,Math.abs(c-hh.c)-.08)),top3); else { bat(loF(c),hh.z-d); bat(hh.z+d,top3); } } } } };
  const ringP=(pl,f,s,c,z,r0,r1)=>{ const k=8; for(let i=0;i<k;i++){ const r=[], a0=i/k*2*Math.PI+.0006, a1=(i+1)/k*2*Math.PI-.0006; for(let j=0;j<=6;j++){ const a=a0+(a1-a0)*j/6; r.push([c+r1*Math.cos(a),z+r1*Math.sin(a)]); } for(let j=6;j>=0;j--){ const a=a0+(a1-a0)*j/6; r.push([c+r0*Math.cos(a),z+r0*Math.sin(a)]); } ply('skin','Curve plywood','Window ring, two layers of 3/4 in plywood',pl,r,f,f+s*t,'trim'); } };
  const ho=(c,z,w)=>({c,z,r:w.r1-.05}), zTop=(R,y)=>u=>roofTop(R,y)(u)-.0, lo=()=>zc;
  siding('y',X+PL,1,-Y-SD,Y+SD,lo,u=>HR.top(X,u)-.5,sideY.map(c=>ho(c,wz,w30))); for(const k of [-1,1]) siding('y',-X-PL,-1,...(k<0?[-Y-SD,-BW-SD]:[BW+SD,Y+SD]),lo,u=>HR.top(X,u)-.5,[]);
  const bz=wB+w30.r1+.06, bh=8*I, bLo=x=>bz+RS-Math.sqrt(RS*RS-x*x), bUp=x=>bLo(x)+bh; let backD=null;
  siding('x',Y+PL,1,-X-PL,X+PL,lo,back?x=>Math.min(zTop(HR,Y)(x),bLo(x)-.02):zTop(HR,Y),[ho(0,wB,w30)]); if(back) backWall();
  // accents on the back wall: a band on the same curve as the ridge, two curved braces, and gable boards that run with the roof
  function backWall(){ const f=Y+PL, rt=zTop(HR,Y), sm=HR.S(Y).m, q=Math.hypot(1,sm), e=X+PL, xs=(a,b,n=14)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n), jt=2.05;
    for(const [a,b] of [[-e,-jt],[-jt,jt],[jt,e]]){ const u=xs(a+.003,b-.003); add('skin','2x12','Back wall curved band','x',[...u.map(x=>[x,bLo(x)]),...u.slice().reverse().map(x=>[x,Math.min(rt(x),bUp(x))])],f+.04,f+.04+t,'d',1,{slope:(bLo(b)-bLo(a))/(b-a),mat:'trim'}); }
    { const u=xs(-e,e,24).filter(x=>bUp(x)<rt(x)); add('skin','Metal cap','Drip flashing over the band','x',[...u.map(x=>[x,bUp(x)+.005]),...u.slice().reverse().map(x=>[x,bUp(x)+.02])],f,f+.04+t+.03,'x',2*e,{sheet:1,mat:'metal',lb:4,lin:2*e}); }
    const kw=.3; add('skin','2x8','Back gable center post','x',rect(-kw,kw,bUp(kw)+.03,HR.zb),f+.04,f+.04+t,'z',HR.zb-bUp(kw)-.03,{mat:'trim'});
    const w=7.25*I*q, c0=rt(0)+.001, line=(i,x)=>c0-i*w-sm*x, n=Math.ceil((c0-bUp(0))/w);
    for(const k of [-1,1]) for(let i=0;i<n;i++){ const xa=line(i+.5,kw)<HR.zb?kw+.006:.01, P=[],Q=[]; for(const x of xs(xa,e,60)){ const hi=Math.min(rt(x),line(i,x)-.008), lo=Math.max(bUp(x)+.03,line(i+1,x)); if(hi-lo>.01){ P.push([k*x,lo]); Q.push([k*x,hi]); } } if(P.length>1) add('skin','1x8','Back gable slanted board','x',[...P,...Q.reverse()],f,f+n1,'d',1,{slope:-k*sm,mat:'gable',board:1});
      if(i){ const A=[],B=[]; for(const x of xs(xa,e,60)){ const hi=Math.min(rt(x),line(i,x)+.1*q), lo=Math.max(bUp(x)+.03,line(i,x)-.1*q); if(hi-lo>.06){ A.push([k*x,lo]); B.push([k*x,hi]); } } if(A.length>1) add('skin','1x3','Back gable cover strip','x',[...A,...B.reverse()],f+n1,f+n1+.05,'d',1,{slope:-k*sm,mat:'gable2',board:1}); } }
    // curved braces, one plank each, screwed on over the cover strips
    const p0=[5.3,5.1+dF], p1=[2.45,bLo(2.45)-.01], R0=4.7, dx=p1[0]-p0[0], dz=p1[1]-p0[1], L=Math.hypot(dx,dz), g=Math.sqrt(R0*R0-L*L/4), cx=(p0[0]+p1[0])/2-g*dz/L, cz=(p0[1]+p1[1])/2+g*dx/L, a0=Math.atan2(p0[1]-cz,p0[0]-cx), a1=Math.atan2(p1[1]-cz,p1[0]-cx), ar=(rr,o)=>xs(a0,a1+o,14).map(a=>[cx+rr*Math.cos(a),cz+rr*Math.sin(a)]);
    for(const k of [-1,1]) add('skin','2x12','Back wall curved brace','x',[...ar(R0,.11),...ar(R0-t6,.03).reverse()].map(([x,z])=>[k*x,Math.min(z,bLo(x)-.01)]),f+n1+.05,f+n1+.05+t,'d',1,{slope:k*dz/dx,mat:'timber'});
    for(const x of [-jt,0,jt]){ const z=bLo(x)+bh/2; add('skin','1x8','Painted diamond over a joint','x',[[x-.2,z],[x,z-.29],[x+.2,z],[x,z+.29]],f+.04+t,f+.04+t+n1,'z',.58,{mat:'gem',board:1}); }
    backD={bz,bh,bLo,bUp,jt,e,sm,kw,p0,p1,R0}; } // the front of the hall shows only beside and above the entry
  const eTop=x=>ER.top(x,-Y)+SH+.07; for(const k of [-1,1]) siding('x',-Y-PL,-1,...(k<0?[-X-PL,-EN.w-SD]:[EN.w+SD,X+PL]),x=>zc,zTop(HR,-Y),[]); siding('x',-Y-PL,-1,-EN.w-SD,EN.w+SD,x=>Math.max(eTop(x),zc),zTop(HR,-Y),[],'Siding above the entry');
  const aw=2.6, az=F+5.2, aH=4.05, aR=(aw*aw+aH*aH)/(2*aw), arch=(o=0)=>u=>{ const r=aR+o, x=Math.abs(u)+aR-aw; return az+Math.sqrt(Math.max(0,r*r-x*x)); };
  siding('x',yEf-PL,-1,-EN.w-PL,EN.w+PL,lo,zTop(ER,yEf),[{c:0,r:aw+.28,up:arch(.28)}],'Entry siding board'); for(const k of [-1,1]) siding('y',k*(EN.w+PL),k,yEf-SD,-Y-SD,lo,u=>ER.top(EN.w,u)-.5,[ho(yWe,wE,w24)],'Entry siding board');
  siding('y',xB-PL,-1,-BW-SD,BW+SD,lo,u=>HR.top(-xB,u)-.5,[ho(0,wBay,w36)],'Bay siding board'); for(const k of [-1,1]) siding('x',k*(BW+PL),k,xB-PL,-X-SD,lo,u=>tb(u,BW)+.3,[],'Bay siding board');
  sideY.forEach(c=>ringP('y',X+PL,1,c,wz,w30.r0,w30.r1)); ringP('x',Y+PL,1,0,wB,w30.r0,w30.r1); ringP('y',xB-PL,-1,0,wBay,w36.r0,w36.r1); for(const k of [-1,1]) ringP('y',k*(EN.w+PL),k,yWe,wE,w24.r0,w24.r1);
  // roof edges: curved boards on the gables with lifted tips, and a bent board along each eave
  const barge=(R,y,s,dn)=>{ for(const k of [-1,1]) for(const [a,b,seg] of [[.0,R.J,'upper'],[R.J,R.E+.55,'lower']]){ const P=[], Q=[], n=8; for(let i=0;i<=n;i++){ const x=a+(b-a)*i/n, up=x>R.E-.35?((x-R.E+.35)**2)*.42:0, z=(x<=R.E?R.top(x,y):R.top(R.E,y)-(x-R.E)*R.sT(y))+up, w=seg==='lower'&&x>R.E-.35?dn*(1-.25*(x-R.E+.35)/.9):dn; P.push([k*x,z+SH+.06]); Q.push([k*x,z+SH+.06-w]); } add('skin','2x12',`${R.name} edge board, ${seg} piece`,'x',[...P,...Q.reverse()],y,y+s*t,'d',1,{slope:-k*(seg==='upper'?R.S(y).m:R.sT(y)),mat:'trim'}); } };
  barge(HR,-8,-1,.62); barge(HR,8,1,.62); barge(ER,ER.y0,-1,.52);
  const eave=(R,k,e,ya,yb)=>{ const n=10, P=[], Q=[]; for(let i=0;i<=n;i++){ const y=ya+(yb-ya)*i/n, z=R.top(e,y)+SH-.02; P.push([y,z]); Q.push([y,z-t6]); } add('skin','1x6','Eave board, bent to the lift','y',[...P,...Q.reverse()],k*e,k*(e+n1),'y',Math.abs(yb-ya),{mat:'trim',board:1}); };
  eave(HR,1,HR.E,-8,8); eave(HR,-1,HR.E,-8,-BR); eave(HR,-1,HR.E,BR,8); eave(HR,-1,Eb,-BR,BR); for(const k of [-1,1]) eave(ER,k,ER.E,ER.y0,ER.y1);
  for(const g of [-1,1]){ const P=[], Q=[]; for(let i=0;i<=4;i++){ const x=HR.E+(Eb-HR.E)*i/4; P.push([-x,HR.top(x,BR)+SH+.05]); Q.push([-x,HR.top(x,BR)+SH+.05-t6]); } add('skin','1x6','Bay roof edge board','x',[...P,...Q.reverse()],g*BR,g*(BR+n1),'d',1,{slope:HR.sT(BR),mat:'trim',board:1}); }

  // ---- the door in its pointed arch
  const fo=yEf-PL, fi=yEf+t4, cirU=arch(0), wd=5.5*I; for(const k of [-1,1]) for(let x=1.68;x<aw-.03;x+=wd){ const b=Math.min(x+wd-.012,aw-.0), xs=[x,(x+b)/2,b]; add('door','1x6','Board beside the door, to match it','x',[[k*x,F],[k*b,F],...xs.slice().reverse().map(u=>[k*u,Math.max(az,cirU(u))])],fo,fo-n1,'z',cirU(x)-F,{mat:'door',board:1}); }
  for(let i=0;i<6;i++){ const a=-1.67+i*3.34/6+.005, b=-1.67+(i+1)*3.34/6-.005; add('door','1x6','Board over the door','x',[[a,dh[3]-.06],[b,dh[3]-.06],[b,cirU(b)],...(a<0&&b>0?[[0,cirU(0)]]:[]),[a,cirU(a)]],fo,fo-n1,'z',cirU(Math.min(Math.abs(a),Math.abs(b)))-dh[3],{mat:'door',board:1}); }
  { const seg=(z0,z1,k)=>{ const P=[],Q=[]; for(let i=0;i<=8;i++){ const z=z0+(z1-z0)*i/8, xa=(r)=>z<=az?r-aR+aw:Math.sqrt(Math.max(0,r*r-(z-az)**2))-aR+aw; P.push([k*Math.max(0,xa(aR-.06)),z]); Q.push([k*Math.max(0,xa(aR+.3)),z]); } ply('door','Curve plywood','Pointed arch trim, two layers of 3/4 in plywood','x',[...P,...Q.reverse()],fo,fo-t-.02,'trim'); }; const zi=az+Math.sqrt((aR-.06)**2-(aR-aw)**2), zo=az+Math.sqrt((aR+.3)**2-(aR-aw)**2); for(const k of [-1,1]){ seg(F,az,k); seg(az,az+(zi-az)*.55,k); seg(az+(zi-az)*.55,zi,k); ply('door','Curve plywood','Pointed arch trim, two layers of 3/4 in plywood','x',[[0,zi],...Array.from({length:7},(_,i)=>{ const z=zi+(zo-zi)*i/6; return [k*Math.max(0,Math.sqrt(Math.max(0,(aR+.3)**2-(z-az)**2))-aR+aw),z]; })],fo,fo-t-.02,'trim'); } }
  for(const k of [-1,1]) add('door','1x4','Door frame, comes with the door','x',rect(k*1.5,k*1.6,F,dh[3]),yEf,fi,'z',6.8,{mat:'trim',sheet:1,lb:10}); add('door','1x4','Door frame, comes with the door','x',rect(-1.5,1.5,F+6.74,dh[3]),yEf,fi,'x',3,{mat:'trim',sheet:1,lb:6});
  { const n=6, v=2.97/n; for(let i=0;i<n;i++) add('door','Door','Stock door, 36 x 80 in','x',rect(-1.485+i*v,-1.485+(i+1)*v-.015,F+.04,F+6.72),yEf+.04,yEf-.06,'z',6.7,{mat:'door',sheet:1,lb:14,leaf:1}); add('door','Door','Stock door, 36 x 80 in','x',rect(-1.485,1.485,F+.04,F+6.72),yEf+.04,yEf+.1,'z',6.7,{mat:'door',sheet:1,lb:6,leaf:1}); }
  add('door','1x3','Board under the door','x',rect(-aw-.3,aw+.3,zL+.01,F-.005),fo,fo-n1,'x',2*aw+.6,{mat:'trim',board:1});
  const door={ax:-1.5,ay:yEf+.1,zs:[.9,3.3,5.7],r:1.485,len:1.9,swing:84,y:yEf,F};

  // ---- inside: window seat, opening trim, corner shelves
  const zSeat=F+1.5; { const x0=xB+t4, x1=-xi, n=5, v=(x1-x0)/n; for(let i=0;i<n;i++){ const a=x0+i*v, h=a+v>-X-.05?bo-.01:BW-t4-.02; add('inside','1x8','Window seat board','x',rect(a,a+v-.01,zSeat-n1,zSeat),-h,h,'y',2*h,{mat:'shelf'}); } for(let i=0;i<8;i++){ const q=2*(bo-.01)/8, a=-bo+.01+i*q; add('inside','1x8','Window seat front board','y',rect(a,a+q-.01,F,zSeat-n1),x1-.09,x1-.09+n1,'z',1.44,{mat:'trim'}); } for(const x of [x0+t/2,(x0+x1)/2,x1-.15]) add('inside','2x4','Window seat bearer','y',rect(-bo+.02,bo-.02,zSeat-n1-t4,zSeat-n1),x-t/2,x+t/2,'y',2*bo-.04); }
  for(const g of [-1,1]){ add('inside','1x4','Opening side trim','y',rect(g*bo,g*(bo+t4),F,F+bO+t4),-xi,-xi+n1,'z',bO+t4,{mat:'trim'}); add('inside','1x4','Opening side trim','x',rect(g*hwd,g*(hwd+t4),F,F+hO+t4),-yi,-yi+n1,'z',hO+t4,{mat:'trim'}); } add('inside','1x4','Opening head trim','y',rect(-bo,bo,F+bO,F+bO+t4),-xi,-xi+n1,'y',2*bo,{mat:'trim'}); add('inside','1x4','Opening head trim','x',rect(-hwd,hwd,F+hO,F+hO+t4),-yi,-yi+n1,'x',2*hwd,{mat:'trim'});
  for(const g of [-1,1]){ const a=g*2.0, b=g*(xi-.02), dp=7.25*I; [1.5,2.9,4.2,5.4].forEach(z=>add('inside','1x8','Back wall shelf','x',rect(a,b,F+z,F+z+n1),yi-dp,yi,'x',Math.abs(b-a),{mat:'shelf'})); for(const u of [a+g*n1/2,(a+b)/2,b-g*n1/2]) add('inside','1x8','Shelf upright','x',rect(u-n1/2,u+n1/2,F,F+5.4),yi-dp+.02,yi,'z',5.4,{mat:'shelf'}); }
  // ---- stair straight up to the door, and the guard rails
  const nR=Math.ceil(zL/(7.6*I)), rise=zL/nR, rn=10*I, tot=(nR-1)*rn, sl=rise/rn, SW=3.5;
  { const S='stair', x1=SW/2, x0=-x1, d=dim('2x12')[1]*Math.hypot(1,sl), y0=yL, zt=u=>zL+sl*(u+.04)+.12, toe=.45, ut=(toe-zL-.12)/sl-.04, ub=(d-zL-.12)/sl-.04;
    for(const x of [x0,x1-t]) add(S,'2x12 treated','Stair side','y',[[y0,zt(0)-d],[y0,zL],[y0-.04-.12/sl,zL],[y0+ut,toe],[y0+ut,0],[y0+ub,0]],x,x+t,'d',1,{slope:sl,mat:'timber'});
    for(let i=1;i<nR;i++) add(S,'2x12 treated','Stair tread','y',rect(y0-i*rn-.04,y0-(i-1)*rn+(i>1?.05:0),zL-i*rise-t,zL-i*rise),x0+t,x1-t,'x',SW-2*t,{mat:'deck'});
    for(let i=1;i<=nR;i++) add(S,'1x6','Stair riser','y',rect(y0-(i-1)*rn-.04,y0-(i-1)*rn+.02,zL-i*rise+(i<nR?.01:.1),zL-i*rise+Math.min(rise-t-.01,.46)),x0+t,x1-t,'x',SW-2*t,{mat:'trim',board:1});
    add('footing','Concrete','Stair landing pad','x',rect(x0-.25,x1+.25,-.35,.02),y0-tot-.9,y0-tot+.5,'x',SW+.5,{mat:'concrete',sheet:1,vol:(SW+.5)*1.4*.37});
    const gem=(x,y,z,s=1)=>add(S,'1x8','Painted diamond','x',[[x-.15*s,z],[x,z-.22*s],[x+.15*s,z],[x,z+.22*s]],y,y-n1,'z',.44,{mat:'gem',board:1}), ln=[-t4/2-.02,-tot/2,-tot+.1];
    for(const x of [x0+t/2,x1-t/2]){ ln.forEach((u,i)=>{ stem(S,'4x4','Stair rail post',x,y0+u,i?zL+u*sl-.35:z2+.05,zL+u*sl+(i?2.85:3.45),TB); }); gem(x,y0+ln[0]-t4/2,zL+3.05,.8);
      const a=ln[2]-.1, b=ln[0], A=[y0+a,zL+a*sl+2.85]; add(S,'2x4','Handrail','y',[A,[y0+b,zL+b*sl+2.85],[y0+b,zL+b*sl+3.03],[A[0],A[1]+.18]],x-t4/2,x+t4/2,'d',1,{slope:sl,...TB});
      { const q=Math.atan(sl), R=1.15, c0=A[0]-R*Math.sin(q), c1=A[1]+R*Math.cos(q), P=[],Q=[]; for(let i=0;i<=8;i++){ const f=q-(q+.75)*i/8, r=R-.16-.07*i/8; P.push([c0+R*Math.sin(f),c1-R*Math.cos(f)]); Q.push([c0+r*Math.sin(f),c1-r*Math.cos(f)]); } add(S,'2x10','Upturned handrail end','y',[...P,...Q.reverse()],x-t/2,x+t/2,'d',1.5,{slope:0,mat:'sweep'}); }
      const n=Math.ceil((ln[0]-ln[2])/(5.2*I)); for(let i=1;i<n;i++){ const u=ln[0]-i*(ln[0]-ln[2])/n; if(Math.abs(u+tot/2)>.2) stem(S,'2x2','Baluster',x,y0+u,zt(u),zL+u*sl+2.86,TB); } }
    const rail=(pl,a,b,c)=>{ if(b-a<.2) return; add(S,'2x6','Landing rail cap',pl,rect(a,b,zL+3.38,zL+3.5),c-t6/2,c+t6/2,pl,b-a,TB); for(const z of [3.09,.25]) beam(S,'2x4','Landing rail',pl,c,a,b,zL+z,TB); const n=Math.ceil((b-a)/(5.2*I)); for(let i=1;i<n;i++){ const u=a+i*(b-a)/n; pl==='x'?stem(S,'2x2','Baluster',u,c,zL+.54,zL+3.09,TB):stem(S,'2x2','Baluster',c,u,zL+.54,zL+3.09,TB); } };
    const yn=yL+t4/2+.03; for(const g of [-1,1]){ stem(S,'4x4','Landing corner post',g*px,yn,z2+.05,zL+3.9,TB); gem(g*px,yn-t4/2,zL+3.4); rail('y',yn+t4/2,PE-.57,g*px); rail('y',PE+.57,yEf-SD-.05,g*px); g<0?rail('x',-px+t4/2,x0+t/2-t4/2,yn):rail('x',x1-t/2+t4/2,px-t4/2,yn); } }

  M.forEach(m=>{ if(m.axis[0]!=='d'||m.sheet||m.keep) return; const h=Math.hypot(1,m.slope), v=m.pts.map(([u,z])=>(u+z*m.slope)/h); m.len=Math.max(...v)-Math.min(...v); });
  const wide=m=>{ const h=Math.hypot(1,m.slope), v=m.pts.map(([u,z])=>(-u*m.slope+z)/h); return (Math.max(...v)-Math.min(...v))*12; }; // width of plank a sloping piece needs, inches
  const sum=f=>M.filter(f).reduce((s,m)=>s+lbs(m),0), gE=(2*(EN.w+SD))*(EN.D-Y), gB=2*(BW+SD)*(BD);
  const D={sweep,cedar,back,backD,X,Y,xi,yi,F,H,zc,zs,zP,zW,HR,ER,EN,BW,BD,BR,Eb,xB,hw:hwd,hO,bo,bO,zBt,js,sx,sy,postAt,B,low,dF,bw,bl,rows,cyb,qx,hy,h8,posts,bays,xg:xGeo,xs,ys,yF,yBk,yL,xBay,TL,strut,rk,zPr,zTie,zRing,z1,z2,z3,zJ,zL,nR,rise,stairRun:tot,SW,sl,PY,PE,px,w24,w30,w36,wz,wB,wBay,wE,sideY,yWe,dh,ysH,ysE,yw,ye,dk,SH,base,sH,sW,nL,aw,az,aH,aR,RS,zSeat,tb,wide,sweepLen,
    sweepLb:sum(m=>m.layer==='sweep'&&/sweep, /.test(m.name)&&/^Hall/.test(m.name)),hornLb:sum(m=>/^Hall upturned/.test(m.name))/2,
    roofA,roofPlan,door,nWin:wins.length,nRaft:ysH.length+ysE.length,parts:[(2*(X+SD))*(2*(Y+SD)),gE,gB],gross:(2*(X+SD))*(2*(Y+SD))+gE+gB,inside:4*xi*yi+2*EN.xi*(EN.D-t4-Y)+2*hwd*t6+(2*(BW-t4))*(BD-t4)+2*bo*t6,peak:HR.tip+.06,capLin:M.reduce((s,m)=>s+(m.lin||0),0),nBr:M.filter(m=>m.bracket).length,
    minSlope:Math.min(...ysH.map(HR.sT),...ysE.map(ER.sT)),solid:{front:2*(X-hwd),back:2*(X-w30.h),right:2*Y-4*w30.h,left:2*(Y-bo)}};
  // Ring footing 2 ft wide, made as deep as it takes to hold the top-heavy shape down. Wind counts the base as if it were boarded in.
  const zMid=m=>m.hex?m.hex.reduce((s,v)=>s+v[2],0)/8:m.pts.reduce((s,v)=>s+v[1],0)/m.pts.length, mid=m=>{ if(m.hex) return [0,1].map(k=>m.hex.reduce((s,v)=>s+v[k],0)/8); const u=m.pts.reduce((s,v)=>s+v[0],0)/m.pts.length, v=(m.a+m.b)/2; return m.plane==='x'?[u,v]:[v,u]; };
  const up=M.filter(m=>!['concrete','stone'].includes(m.mat)); let wt=0,gx=0,gy=0,gz=0; up.forEach(m=>{ const l=lbs(m), [x,y]=mid(m); wt+=l; gx+=l*x; gy+=l*y; gz+=l*zMid(m); }); gx/=wt; gy/=wt; gz/=wt;
  const zE=HR.zE(0), zTp=HR.zr(0)+1.2, zEe=ER.zE(ER.cy), sideA=[[16*(zTp-zE),(zTp+zE)/2],[2*Y*(zE-z3),(zE+z3)/2],[3.8*(ER.zr(-9)+1-zEe),(ER.zr(-9)+1+zEe)/2],[4*(zEe-z3),(zEe+z3)/2],[(yBk-yF)*(z3-z1),(z3+z1)/2],[bl*z1,z1/2]], frontA=[[HR.E*(HR.zr(8)+.8-zE),zE+(HR.zr(8)-zE)*.4],[2*X*(zE-z3),(zE+z3)/2],[BD*(zBt+1-z3),(zBt+z3)/2],[2*TL*(z3-z1),(z3+z1)/2],[bw*z1,z1/2]];
  const snowW=.2*50*roofPlan, qw=wt+snowW, qz=(wt*gz+snowW*(zTp+zE)/2)/qw, Vq=.7*.83/1.5*qw, fwd=2, arm=qx+fwd/2, armY=hy+fwd/2, offY=gy-cyb, perim=2*(2*qx+2*hy), piers=8*16*I*16*I*(zPr+.25);
  const wind=(A,d)=>A.reduce((s,[a,z])=>s+16*a*(z+d+.25),0), conc=d=>(perim*fwd*d+piers)*150, hold=(d,k)=>k*(wt*(arm-Math.abs(gx))+conc(d)*arm), holdY=(d,k)=>k*(wt*(armY-Math.abs(offY))+conc(d)*armY), shake=d=>.75*Vq*(qz+d+.25);
  let dep=1; while(dep<5&&(wind(sideA,dep)>.92*hold(dep,.6)||wind(frontA,dep)>.92*holdY(dep,.6)||shake(dep)>.95*Math.min(hold(dep,.48),holdY(dep,.48)))) dep+=.25;
  const nmR=`Ring footing, 24 in wide x ${Math.round(dep*12)} in deep`, ra=-.25-dep, oc=v=>({mat:'concrete',sheet:1,vol:v}); for(const g of [-1,1]){ add('footing','Concrete',nmR,'x',rect(g*qx-1,g*qx+1,ra,-.25),rows[0]-1,rows[2]+1,'y',2*hy+2,oc((2*hy+2)*2*dep)); add('footing','Concrete',nmR,'x',rect(-qx+1,qx-1,ra,-.25),cyb+g*hy-1,cyb+g*hy+1,'x',2*qx-2,oc((2*qx-2)*2*dep)); }
  Object.assign(D,{wtOpen:wt,gx,gy,gz,sideA,frontA,Vq,qz,ringDepth:dep,fwd,perim,piers,concrete:M.filter(m=>m.mat==='concrete').reduce((s,m)=>s+m.vol,0),tipX:[wind(sideA,dep),hold(dep,.6)],tipY:[wind(frontA,dep),holdY(dep,.6)],tipQ:[shake(dep),Math.min(hold(dep,.48),holdY(dep,.48))],landing:7.6*(yEf-SD-yL)});
  return {members:M,wins,door,D,hw};
}

export const volume = m => m.vol ?? (()=>{ let a=0; const p=m.pts; for(let i=0;i<p.length;i++){const [x,y]=p[i],[u,v]=p[(i+1)%p.length];a+=x*v-u*y;} return Math.abs(a/2)*(m.b-m.a); })();
export const lbs = m => m.lb ?? volume(m)*(m.mat==='concrete'?145:/reated/.test(m.nom+m.name)?WET:/cedar/.test(m.nom)?CEDAR:PCF);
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
  const ftx=f=>{ const i=Math.round(f*12); return i<12?i+' in':`${Math.floor(i/12)} ft${i%12?' '+i%12+' in':''}`; }; D.PX2=3.95; D.yf0=-D.sy; const HR=D.HR, ER=D.ER, cover=D.cedar?3:2.5, dead=(cover+7)*D.roofA/D.roofPlan, w=snow+dead, sp=2*D.yw/9, a=HR.xi+.23, o=HR.E-a;
  put('Hall rafters, bending',w*sp*a*a/8*12/S(1.5,5.5),900*1.3*1.15*1.15,'psi',`2x6s about ${Math.round(sp*12)} in apart under ${Math.round(w)} psf, which is full snow plus the roof itself`);
  const Rw=w*(a/2+o+o*o/2/a), ov=w*sp*(o+.23)**2/2; put('Flared tails, where they pass the wall',ov*12/S(1.5,5.5),900*1.3*1.15,'psi',`Each tail sticks out about ${(o).toFixed(1)} ft past the wall`);
  const trib=a*(1-0)/1, rl=w*trib+20, M0=rl*(2*D.yw)**2/8-rl*2.2**2/4; put('Hall ridge beam, the straight one',rl*(2*D.yw)**2/8*12/(3*S(1.5,11.25)),900*1.15,'psi','Three 2x12s across the whole hall, with no post. The curved timber on top is given no credit at all');
  const E0=1.6e6, I3=3*1.5*11.25**3/12; put('Hall ridge beam, sag',5*(snow*trib)*(2*D.yw)**4*1728/(384*E0*I3),2*D.yw*12/240,'in','Under snow, against span/240');
  const Rr=rl*16/2, el=(snow*1.5+dead)*ER.xi+15, Re=el*5.8*5.8/2/4; // ends of the two ridge beams
  const lH=2*D.hw+.25; put('Header over the entry opening',(Rr+Re*.4)*lH/4*12/(3*S(1.5,11.25)),900*1.15,'psi',`Three 2x12s across ${lH.toFixed(1)} ft, with the end of the big ridge beam landing in the middle`);
  put('Header over the back window',Rr*(2*D.w30.h+.125)/4*12/(2*S(1.5,9.25)),900*1.1*1.15,'psi','Two 2x10s, with the other end of the ridge beam in the middle');
  const lB=2*D.bo+.25, pl=w*(a/2+o)+15; put('Beam over the bay opening',(w*(a/2+1.3))*lB*lB/8*12/(S(5.5,5.5)),750*1.15,'psi',`The 6x6 eave beam across ${lB.toFixed(1)} ft. The pair of 2x6s below it is not counted`);
  put('Entry ridge beam',el*4*4/8*12/(2*S(1.5,7.25))+el*1.8**2/2*12/(2*S(1.5,7.25)),900*1.2*1.15,'psi','Two 2x8s with half again the snow, because it can drift against the hall');
  // ---- the raised base
  const sum=A=>A.reduce((s,[a])=>s+16*a,0), up=1.15, S8=S(7.5,7.5), S410=S(3.5,9.25), F410=1000*1.2*up, side=w*(a/2+o+o*o/2/a)+80+10, sp2=D.js, jo=D.X-.23-D.qx, flr=52;
  put('Floor joists, past the base',(side*jo+flr*jo*jo/2)*sp2*12/S(1.5,9.25),850*1.1*1.15*up,'psi',`2x10s carry the side wall and its share of the roof ${ftx(D.X-D.bw/2)} out past the base`);
  const Pp=w*(a/2+o)*(1.35/2+.65)+120, lp=D.sx-D.qx; put('Pair of joists under the big posts',Pp*lp*12/(2*S(1.5,9.25)),850*1.1*up,'psi',`Each hall post brings about ${Math.round(Pp/50)*50} lb down onto the end of a doubled 2x10`);
  const yb=D.cyb+D.bl/2, c1=D.Y-yb, c2=D.PY-yb, lev=1+jo/(2*D.qx), gw=7*9*3+w*(a/2+o)*1, Mo1=side*lev*c1*c1/2+flr*D.qx/4*c1*c1/2+Pp*(1+lp/(2*D.qx))*c2+gw*c1; put('Outer long beams, back overhang',Mo1*12/(2*S410),F410,'psi',`A pair of 4x10s, No. 1 grade. Carries the back corner ${ftx(c1)} past the base and the big post ${ftx(c2)} past it. Knee braces ignored`);
  const mid=D.xs[3], Pi=(Rr/2)*Math.min(1,(D.w30.h+.12)/mid)+60*mid*1.2; put('Inner long beams, back overhang',(Pi*c1+flr*mid*c1*c1/2)*12/S410,F410,'psi','Single 4x10s. The back end of the ridge beam lands between them');
  const yf=D.cyb-D.bl/2, f1=Math.abs(D.PE)-Math.abs(yf), f2=Math.abs(D.yL)-Math.abs(yf), Pe=w*1.35*ER.xi*.75+(snow*.5)*ER.xi*.5+150, st=(50*D.SW*D.stairRun/2+10*D.SW*D.stairRun/2)/2; put('Outer long beams, front overhang',(Pe*f1+70*D.PX2*f2*f2/2+st*f2+150*(10+Math.abs(yf))*0)*12/(2*S410),F410,'psi',`The landing, half the stair and an entry post, up to ${ftx(f2)} past the base, all on the outer beams`);
  const s6=D.hy, Pf=(Rr+Re*.4)/2, af=D.hy-(Math.abs(D.yf0)-Math.abs(D.cyb)); put('Inner long beams, under the entry opening',(Pf*af*(s6-af)/s6+flr*mid*s6*s6/8)*12/S410,F410,'psi','The front end of the ridge beam comes down near them, between two rows of posts');
  const R2=flr*mid*s6*1.25, P3=R2+Pf*(s6-af>0?af/s6:0), L8=2*(D.qx-D.h8); put('Middle ring beam',((R2/2+P3)*L8/2-P3*mid)*12/S8,1200*up,'psi',`An 8x8 across ${ftx(L8)} with no post in the middle, so the space below stays open`);
  const bl2=w*(D.Eb-D.xi)**2/2/(Math.abs(D.xB)-.15-D.xi)+65, Pb=(bl2*2*(D.BW+.3)+50*D.BD/2*2*D.BW+side*2*D.BW*(D.X-D.qx)/(Math.abs(D.xBay)-D.qx))/2, sg=D.strut, sH=Math.abs(sg.x1-sg.x0), sV=sg.z1-sg.z0, sL=Math.hypot(sH,sV), N=Pb*sL/sV, ec=sL*sL/8/D.RS, Fce=.822*580000/(sL*12/4.5)**2;
  put('Curved struts under the bay',N/(4.5*7.25)/Math.min(1350*.85*up,Fce*.9)+N*ec*12/S(4.5,7.25)/(900*up),1,'of 1',`Each pushes up with about ${Math.round(N/100)*100} lb. This adds squeeze and the extra bend from the curve`);
  const pa=sg.z0-D.zPr, pL=D.zRing-D.zPr, Ph=Pb*sH/sV; put('Base posts, pushed sideways by the struts',Ph*pa*(pL-pa)/pL*12/S8,1200*up,'psi',`About ${Math.round(Ph/100)*100} lb of sideways push where a strut meets its post`);
  const xe=D.xg(D.qx-7.5/12), yx=D.xg(D.hy-7.5/12), push=V=>Math.max(V/4/xe.cos,V/2/yx.cos), colm=len=>{ const Ft=1350*1.1*1.6, Fe=.822*580000/(len*12/3.5)**2, r=Fe/Ft, c=.8, k=(1+r)/(2*c); return Ft*(k-Math.sqrt(k*k-r/c))*3.5*5.5; }, cap=Math.min(colm(xe.len),colm(yx.len));
  const Vw=Math.max(sum(D.sideA),sum(D.frontA)); put('X-braces in wind',push(Vw),cap,'lb','85 mph on the long side, with the base counted as boarded in. The busiest 4x6 takes this push by itself');
  put('X-braces in an earthquake',push(D.Vq),cap,'lb','Top of the D1 range, with a fifth of the snow on the roof. Uses the lowest code rating for timber, about four times the push used for plywood walls');
  const Vm=Math.max(Vw,D.Vq); put('X-brace ends, crushing',Math.max(Vm/4*xe.H/(D.qx-7.5/12)/(xe.a*12*3.5),Vm/2*yx.H/(D.hy-7.5/12)/(yx.a*12*3.5)),625,'psi','Where the cut end of a brace presses on the foot tie and the ring beam');
  const zw=D.sideA.reduce((s,[q,z])=>s+16*q*z,0)/sum(D.sideA), upl=(V,z)=>Math.max(V*(z-D.zPr)/2/(2*D.qx)-.48*D.wtOpen*(1-Math.abs(D.gx)/D.qx)/8,V/2*yx.H/(D.hy-7.5/12)-.48*D.wtOpen/8); D.hold=Math.max(upl(sum(D.sideA),zw),upl(D.Vq,D.qz)); put('Post hold-downs',D.hold,2*5645,'lb','Upward pull at the busiest post foot. Limit is the maker\'s rating for two Simpson HDU5s, one on each side of the post');
  const sB=side*lev*(2*D.Y)/D.bl+Pp*3/D.bl, tot=w*D.roofPlan+flr*(D.gross+D.landing)+D.wtOpen*.6, ecc=Math.abs(D.gy-D.cyb), Af=D.perim*D.fwd, soilAvg=tot/Af*(1+ecc*(D.hy+1)/((D.hy*D.hy+D.qx*D.qx)/2)); put('Soil under the footing',Math.max(soilAvg,(sB+Pb*2/D.bl+150)/D.fwd*(1+ecc/D.hy))+(D.ringDepth+.3)*150,1500,'psf',`Under the busiest stretch of the ${D.fwd*12} in wide ring, with full snow and a full floor.`);
  put('Tipping sideways in wind',D.tipX[0]/1000,D.tipX[1]/1000,'kip-ft',`85 mph on the long side, already counted as a wooded site, no snow. The ${Math.round(D.ringDepth*12)} in deep concrete ring is the counterweight`);
  put('Tipping backward in wind',D.tipY[0]/1000,D.tipY[1]/1000,'kip-ft','85 mph on the front');
  put('Tipping over in an earthquake',D.tipQ[0]/1000,D.tipQ[1]/1000,'kip-ft','Same earthquake as above, with the code\'s one-quarter reduction at the soil');
  const wt=members.filter(m=>m.mat!=='concrete'&&m.mat!=='stone').reduce((t,m)=>t+lbs(m),0), roofW=(cover+7)*D.roofA+900, zE=HR.zE(0);
  const sideW=16*(HR.zr(0)+1.2-zE)*16*1.0, Vx=sideW+16*16*(zE-D.F)/2, Lx=Math.min(D.solid.front,D.solid.back); put('End walls pushed by wind',Vx/2/Lx,365,'lb/ft',`85 mph on the long side, shared by the front and back hall walls, with at least ${Lx.toFixed(1)} ft of solid plywood each. The entry is not counted`);
  const Vy=16*13*((HR.zr(6)+zE)/2-D.F)*.8, Ly=Math.min(D.solid.right,D.solid.left); put('Side walls pushed by wind',Vy/2/Ly,365,'lb/ft',`85 mph on the front, with at least ${Ly.toFixed(1)} ft of solid plywood on each side`);
  const Ve=.7*.83/6.5*(roofW+4200+.2*snow*D.roofPlan); put('Walls, earthquake',Ve/2/Ly,260*.9,'lb/ft','Top of the D1 range, with a fifth of the snow on the roof');
  put('Roof lifting in wind',(20*D.roofPlan-.6*9*D.roofA)/(D.nRaft*2),450,'lb','Pull on each rafter and tail, against an ordinary rafter tie. 20 psf suction is our assumption');
  if(D.sweep) put('Tightness of the glued bend',125*.75/12,D.RS,'ft','Common practice for factory-made softwood beams is a radius of at least 125 times the board thickness. For 3/4 in boards that is 7.8 ft, and this sweep is 19 ft');
  const arm=HR.sweep1-7.65, Mt=(D.hornLb*(arm+1)+D.sweepLb/D.sweepLen.Hall*arm*arm/2+150*(arm+1)); put('Upturned end, with a 150 lb person hanging on it',Mt*12/S(7.25,5.25)*1,D.sweep?300:400,'psi',`Nobody should be up there, but this tests the cantilever. The limit is a cautious guess for ${D.sweep?'home-glued cedar':'bolted layers'}`);
  Object.assign(D,{wt,dead,load:w,ridgeLoad:rl,ridgeEnd:Rr}); return {list:out,wt};
}
