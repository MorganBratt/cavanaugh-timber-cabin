// Parametric hobbit-inspired cabin. Units are feet; x runs across the front, y along the ridge, z is up. The door faces -y.
// Every piece is a prism: an outline in the (x,z) or (y,z) plane, given a thickness along the other axis.
// Options: round = 1 for a true round door (0 is an ordinary door inside a round surround), live = 1 for the living roof.

export const ACTUAL = { // nominal size -> actual inches
  '1x3':[.75,2.5],'1x4':[.75,3.5],'1x6':[.75,5.5],'1x8':[.75,7.25],'2x2':[1.5,1.5],'2x4':[1.5,3.5],'2x6':[1.5,5.5],
  '2x8':[1.5,7.25],'2x10':[1.5,9.25],'2x12':[1.5,11.25],'4x6':[3.5,5.5],'6x6':[5.5,5.5],'6x8 treated':[5.5,7.25]
};
const I = 1/12, PCF = 34, WET = 45; // assumed wood density, lb per cubic foot, dry and treated
export const SOIL = 35, LIGHT = 2;  // living roof soaked, and roll roofing, lb per sq ft of roof

export const layersFor = ({round,live}) => [
  {id:'footing', who:'You and helpers', name:'Pads', step:'Dig 17 holes past the 12 in frost line and pour a square pad and a short pier in each. No trench and no slab, which is easier on the tree roots.'},
  {id:'floor', who:'You and helpers', name:'Sills and joists', step:'Set treated 6x8 sills on the piers, in short lengths that join over a pier. Hang treated 2x8 joists between them.'},
  {id:'deck', who:'You', name:'Floor', step:'Glue and screw down 3/4 in treated tongue and groove plywood. Now you have a flat place to draw the big circles full size.'},
  {id:'walls', who:'You and helpers', name:'Stud walls', step:`Frame ordinary 2x6 walls flat on the floor and tip them up. Every window hole is square${round?'. The door hole is square too, with a block across each corner to make it nearly round':', and so is the door hole'}.`},
  {id:'sheath', who:'You', name:'Wall plywood', step:'Nail on 1/2 in plywood, which braces the cabin, then house wrap.'},
  {id:'ridge', who:'You and helpers', name:'Ridge beam and post', step:'Lift three 2x12s one at a time onto the end walls and one middle post, and bolt them together. This beam carries half the roof, so the walls are never pushed outward.'},
  {id:'ribs', who:'You', name:'Curved ribs', step:'Saw a curve along the top of 8 ft 2x12s and leave the bottom straight. Each pair makes half a barrel. Nothing is steamed or bent.'},
  {id:'roofdeck', who:'You and helpers', name:'Roof plywood and waterproofing', step:live?'Bend 5/8 in plywood over the ribs by hand. Then roll out one single sheet of rubber roofing, with no seams anywhere.':'Bend 5/8 in plywood over the ribs by hand, then stick down the base sheet of the roll roofing.'},
  {id:'cover', who:live?'You and helpers':'You', name:live?'Living roof':'Green roll roofing', step:live?'Fit edge boards, lay a drainage mat and a ladder of 2x2s that hangs over the top, then bucket up 4 in of light soil. Plant moss, sedum and ferns.':'Stick down a green mineral-faced cap sheet, working from the eaves up and over the top.'},
  {id:'skin', who:'You', name:'Siding, round windows and the big ring', step:'Cut the rings from plywood with a router on a pivot arm. Each round window is a square stock window behind a round frame.'},
  {id:'door', who:round?'You and a helper':'You', name:round?'Round door':'Door and round bookcase', step:round?'Glue two plywood discs together with their joints crossed, cut the round edge with the same pivot arm, and hang it on three long strap hinges that share one upright pin line.':'Hang an ordinary 36 x 80 in door. Board both sides of it to match outside, and build curved shelves around it inside, as in your picture.'},
  {id:'step', who:'You', name:'Front step', step:'Set two flat stones for a step and spread gravel under the eaves where the roof drips.'}
];

export function build(p = {}) {
  const round = +(p.round ?? 0), live = +(p.live ?? 1), W = 12, L = 16, M = [], wins = [];
  const t=1.5*I, t4=3.5*I, t6=5.5*I, n1=.75*I, PL=.5*I, SD=PL+.75*I, X=W/2, Y=L/2, xi=X-t6, yi=Y-t6;
  const dim = n => ACTUAL[n].map(v => v*I);
  const add = (layer, nom, name, plane, pts, a, b, axis, len, o={}) => { if(a>b) [a,b]=[b,a]; const m={id:M.length, layer, nom, name, plane, pts, a, b, axis, len, mat:'stud', ...o}; M.push(m); return m; };
  const rect = (u0,u1,z0,z1) => [[u0,z0],[u1,z0],[u1,z1],[u0,z1]];
  const beam = (layer, nom, name, along, c, u0, u1, z, o) => { const [w,d]=dim(nom); return add(layer, nom, name, along, rect(u0,u1,z,z+d), c-w/2, c+w/2, along, u1-u0, o); };
  const area = P => Math.abs(P.reduce((s,[x,y],i)=>{ const [u,v]=P[(i+1)%P.length]; return s+x*v-u*y; },0)/2);
  const above = (P,z) => { const r=[]; P.forEach((p,i)=>{ const q=P[(i+1)%P.length]; if(p[1]>=z) r.push(p); if((p[1]>=z)!==(q[1]>=z)) r.push([p[0]+(q[0]-p[0])*(z-p[1])/(q[1]-p[1]),z]); }); return r; }; // keep what is above z
  const ply = (layer, nom, name, plane, pts, a, b, mat, o={}) => pts.length>2&&area(pts)>.004&&add(layer, nom, name, plane, pts, a, b, 'z', 1, {sheet:1, mat, area:area(pts), vol:area(pts)*Math.abs(b-a), ...o});

  // ---- levels
  const zc=.6, zs=zc+7.25*I, F=zs+n1, H=7, zP=F+H;          // pier tops, sill tops, floor, top of the side walls
  const R=13, E=X+1, yF=-Y-2, yB=Y+1, rb=2.25*I;            // roof curve radius, half width to the eaves, roof ends, half the ridge beam
  // ribs: top on a circle of radius R, bottom straight and parallel to the chord, 11 1/4 in deep at the deepest point
  const arc=x=>Math.sqrt(R*R-x*x)-R, sl=(arc(E)-arc(rb))/(E-rb), q=Math.hypot(1,sl);
  let gap=0; for(let i=0;i<=200;i++){ const x=rb+(E-rb)*i/200; gap=Math.max(gap,(arc(x)-(arc(rb)+sl*(x-rb)))/q); }
  const low=x=>arc(rb)+sl*(Math.abs(x)-rb)-(11.25*I-gap)*q, Zc=zP-low(xi);   // crown height, so the ribs sit on the wall plates
  const top=x=>Zc+arc(x), bot=x=>Zc+low(x), zb=top(rb)-11.25*I-.01;         // ridge beam underside
  const P=(phi,n)=>[(R+n)*Math.sin(phi),Zc-R+(R+n)*Math.cos(phi)], fE=Math.asin(E/R);
  const slab=(f0,f1,n0,n1,k=14)=>{ const r=[]; for(let i=0;i<=k;i++) r.push(P(f0+(f1-f0)*i/k,n1)); for(let i=k;i>=0;i--) r.push(P(f0+(f1-f0)*i/k,n0)); return r; };
  const arcLen=2*fE*R, roofL=yB-yF, roofA=arcLen*roofL;

  // ---- pads and piers
  const pads=[]; const pad=(x,y,w=2)=>{ pads.push([x,y,w]); const o=v=>({mat:'concrete',sheet:1,vol:v}); add('footing','Concrete',`Pad, ${w*12} in square x 9 in`,'x',rect(x-w/2,x+w/2,-1,-.25),y-w/2,y+w/2,'x',w,o(w*w*.75)); add('footing','Concrete','Pier, 8 in square','x',rect(x-1/3,x+1/3,-.25,zc),y-1/3,y+1/3,'x',.67,o(.444*(zc+.25))); };
  const sx=X-t6/2, sy=Y-t6/2, py=[-sy,-sy/2,0,sy/2,sy], px=1.95; for(const g of [-1,1]){ py.forEach(y=>pad(g*sx,y)); for(const k of [-1,1]) pad(k*px,g*sy); } pad(0,-sy/2); pad(0,0,2.5); pad(0,sy/2);

  // ---- sills in short lengths that meet over a pier, then hung joists
  const sill=(al,c,a,b,nm)=>beam('floor','6x8 treated',nm,al,c,a,b,zc,{mat:'treated'});
  for(const g of [-1,1]){ sill('y',g*sx,-Y,0,'Side sill'); sill('y',g*sx,0,Y,'Side sill'); sill('x',g*sy,-xi,g*px,'End sill'); sill('x',g*sy,g*px,xi,'End sill'); } sill('y',0,-yi,0,'Middle sill'); sill('y',0,0,yi,'Middle sill');
  const nj=Math.round(2*yi/(16*I)), js=2*yi/nj; for(let i=1;i<nj;i++) for(const g of [-1,1]) beam('floor','2x8','Floor joist, treated','x',-yi+i*js,...(g<0?[-xi,-t6/2]:[t6/2,xi]),zc,{mat:'treated'});
  for(let i=0;i<4;i++) for(const g of [-1,1]){ const c=rect(-Y+i*4,-Y+i*4+4,zs,F); add('deck','Floor plywood','Floor plywood, 3/4 in, treated','y',c,g<0?-X:0,g<0?0:X,'x',X,{sheet:1,mat:'ply',area:4*X,vol:4*X*n1}); }

  // ---- openings
  const zD=round?F+2.95:F+3.3, rD=3.25, rS=3.92, RING=round?[rD-.06,4.0]:[rS,4.25];        // centre, round leaf, inside of surround, outside ring
  const wz=F+4.05, w24={h:1.04,r0:.92,r1:1.52}, w30={h:1.29,r0:1.17,r1:1.88}, sideY=[-3.95,3.95];
  const dh=round?[-3.55,3.55,F,F+6.4]:[-1.6,1.6,F,F+6.88], bw=[-w30.h,w30.h,F+4.6-w30.h,F+4.6+w30.h];

  // ---- side walls
  const zT=zP-2*t, stud=(l,nm,pl,u,lo,hi,a,b,o)=>hi-lo>.08&&add(l,'2x6',nm,pl,rect(u-t/2,u+t/2,lo,hi),a,b,'z',hi-lo,o);
  for(const g of [-1,1]){ const a=g*X, b=g*xi, ho=sideY.map(c=>[c-w24.h,c+w24.h,wz-w24.h,wz+w24.h]), S=(n,u,lo,hi)=>stud('walls',n,'y',u,lo,hi,a,b);
    add('walls','2x6','Side wall bottom plate','y',rect(-Y,Y,F,F+t),a,b,'y',L); add('walls','2x6','Side wall top plate','y',rect(-Y,Y,zT,zT+t),a,b,'y',L); add('walls','2x6','Side wall top plate','y',rect(-yi,yi,zT+t,zP),a,b,'y',2*yi);
    const us=[-Y+t/2,Y-t/2,-Y+t6+t/2,Y-t6-t/2]; for(let u=-Y+16*I;u<Y-.7;u+=16*I) if(u>-Y+.7) us.push(u);
    us.forEach(u=>{ const h=ho.find(h=>u>h[0]-3.2*t&&u<h[1]+3.2*t); if(!h) return S('Wall stud',u,F+t,zT); if(u<h[0]-.02||u>h[1]+.02) return; S('Short stud, under a window',u,F+t,h[2]-t); S('Short stud, over a window',u,h[3]+7.25*I,zT); });
    ho.forEach(h=>{ for(const k of [0,1]){ const e=k?1:-1; S('Jack stud at a window',h[k]+e*t/2,F+t,h[3]); S('Wall stud',h[k]+e*1.5*t,F+t,zT); beam('walls','2x8','Window header, one of a pair','y',g*(X-t/2-k*(t6-t)),h[0]-t,h[1]+t,h[3],{hdr:1}); } add('walls','2x6','Window sill plate','y',rect(h[0],h[1],h[2]-t,h[2]),a,b,'y',h[1]-h[0]); });
    sideY.forEach(c=>wins.push({pl:'y',g,c,z:wz,r:w24.r0,f:g*(X+PL),layer:'skin'})); }

  // ---- end walls: studs run up to a doubled plate under the straight bottom edge of the end ribs
  const pl2=2*t*q, und=x=>bot(x)-pl2;
  for(const g of [-1,1]){ const h=g<0?dh:bw, a=g*Y, b=g*yi, isD=g<0, hn=isD&&round?'2x12':'2x10', hd=dim(hn)[1], zH=h[3];
    const S=(n,u,lo,cap)=>{ const hi=Math.min(und(u-t/2),und(u+t/2)); if(cap) return stud('walls',n,'x',u,lo,cap,a,b); add('walls','2x6',n,'x',[[u-t/2,lo],[u+t/2,lo],[u+t/2,und(u+t/2)],[u-t/2,und(u-t/2)]],a,b,'z',Math.max(und(u-t/2),und(u+t/2))-lo); };
    if(isD) for(const k of [-1,1]) add('walls','2x6','End wall bottom plate','x',k<0?rect(-xi,h[0],F,F+t):rect(h[1],xi,F,F+t),a,b,'x',xi-h[1]); else add('walls','2x6','End wall bottom plate','x',rect(-xi,xi,F,F+t),a,b,'x',2*xi);
    for(const k of [-1,1]){ for(const i of [0,1]) add('walls','2x6','Sloped top plate','x',[[k*rb,bot(rb)-i*t*q],[k*xi,bot(xi)-i*t*q],[k*xi,bot(xi)-(i+1)*t*q],[k*rb,bot(rb)-(i+1)*t*q]],a,b,'d',1,{slope:k*sl});
      const e=k*h[1], ks=[1.5,...(isD?[2.5]:[])], hp=isD&&round&&k<0; if(hp) add('walls','4x6','Hinge post','x',rect(e-t4,e,F+t,zH),a,b,'z',zH-F-t,{mat:'timber'}); else S('Jack stud beside an opening',e+k*t/2,F+t,zH); if(isD&&round&&!hp) S('Jack stud beside an opening',e+k*1.5*t,F+t,zH);
      const o0=isD&&round?(hp?t4:2*t):t; S('End wall stud',e+k*(o0+t/2),F+t); S('End wall stud',k*(xi-t/2),F+t);
      for(let u=16*I;u<xi-.3;u+=16*I){ if(u>h[1]+o0+2*t&&u<xi-2.2*t) S('End wall stud',k*u,F+t); else if(u<h[1]-.1){ S('Short stud, over an opening',k*u,zH+hd); if(!isD) S('Short stud, under a window',k*u,F+t,h[2]-t); } } }
    if(!isD){ S('Short stud, under a window',0,F+t,h[2]-t); add('walls','2x6','Window sill plate','x',rect(h[0],h[1],h[2]-t,h[2]),a,b,'x',h[1]-h[0]); }
    const jw=isD&&round?2*t:t; for(const k of isD&&round?[0,.5,1]:[0,1]) add('walls',hn,isD?'Door header':'Window header under the ridge','x',rect(h[0]-(isD&&round?t4:t),h[1]+jw,zH,zH+hd),g*(Y-k*(t6-t)),g*(Y-k*(t6-t)-t),'x',h[1]-h[0]+2*jw,{hdr:1});
    add('walls','6x6','Short post under the ridge beam','x',rect(-t6/2,t6/2,zH+hd,zb),a,b,'z',zb-zH-hd,{mat:'timber'});
    if(isD&&round) for(const kx of [-1,1]) for(const kz of [-1,1]){ const c=kz>0?2:1.45, z=kz>0?zH:F+.12, x=kx*h[1]; add('walls','2x6','Corner block','x',[[x,z-kz*c],[x-kx*c,z],[x-kx*(c-t*1.414),z],[x,z-kz*(c-t*1.414)]],a,b,'d',1,{slope:-kx*kz}); } }
  wins.push({pl:'x',g:1,c:0,z:F+4.6,r:w30.r0,f:Y+PL,layer:'skin'});

  // ---- plywood. Each end is two halves that meet at the middle
  const half=(k,hole,z0,zt,ex=0)=>{ const r=hole.map(([x,z])=>[k*x,z]); const e=X+ex; r.push([k*e,z0],[k*e,zt(e)]); for(let i=1;i<=10;i++) r.push([k*e*(1-i/10),zt(e*(1-i/10))]); return r; };
  const edge=(r,c,a0,a1,n=18)=>Array.from({length:n+1},(_,i)=>{ const a=a0+(a1-a0)*i/n; return [Math.max(0,r*Math.cos(a)),c+r*Math.sin(a)]; }), U=Math.PI/2, roofTop=x=>top(Math.min(x,X))-.02;
  const dHole=round?edge(rD+.14,zD,U,-Math.asin((zD-F)/(rD+.14))):[[0,dh[3]],[dh[1],dh[3]],[dh[1],F]], low0=zc+.02;
  for(const k of [-1,1]){ ply('sheath','Plywood','Wall plywood, 1/2 in','x',half(k,dHole,F,roofTop,PL),-Y,-Y-PL,'ply'); ply('sheath','Plywood','Wall plywood, 1/2 in','x',half(k,[[0,bw[3]],[bw[1],bw[3]],[bw[1],bw[2]],[0,bw[2]],[0,low0]],low0,roofTop,PL),Y,Y+PL,'ply'); ply('sheath','Plywood','Wall plywood, 1/2 in','x',rect(k<0?-X-PL:0,k<0?0:X+PL,low0,F),-Y,-Y-PL,'ply');
    for(const [a,b] of [[-Y,-4],[-4,0],[0,4],[4,Y]]){ const c=sideY[a<0?0:1], h=w24.h, far=a<c&&b>c, s=a<0?(a===-Y?1:-1):(a===0?1:-1), m=Math.abs(b-c)<h||Math.abs(a-c)<h; // the sheet joint falls on the window
      const z1=zP+.35, u0=a,u1=b, hit=[c-h,c+h]; if(hit[0]<u0&&hit[1]>u0) ply('sheath','Plywood','Wall plywood, 1/2 in','y',[[u0,low0],[u1,low0],[u1,z1],[u0,z1],[u0,wz+h],[hit[1],wz+h],[hit[1],wz-h],[u0,wz-h]],k*X,k*(X+PL),'ply'); else if(hit[0]<u1&&hit[1]>u1) ply('sheath','Plywood','Wall plywood, 1/2 in','y',[[u0,low0],[u1,low0],[u1,wz-h],[hit[0],wz-h],[hit[0],wz+h],[u1,wz+h],[u1,z1],[u0,z1]],k*X,k*(X+PL),'ply'); else ply('sheath','Plywood','Wall plywood, 1/2 in','y',rect(u0,u1,low0,z1),k*X,k*(X+PL),'ply'); } }

  // ---- ridge beam, middle post and its curved braces
  for(const k of [-1,0,1]) add('ridge','2x12','Ridge beam, one of three','y',rect(yF+t,yB-t,zb,zb+11.25*I),k*t-t/2,k*t+t/2,'y',roofL-2*t,{mat:'timber'});
  add('ridge','6x6','Middle post','x',rect(-t6/2,t6/2,F,zb),-t6/2,t6/2,'z',zb-F,{mat:'timber'});
  for(const g of [-1,1]){ const c=2.05, r=c-.45, pts=[]; for(let i=0;i<=10;i++){ const a=i/10*U; pts.push([g*(t6/2+c-r*Math.sin(U-a)),zb-c+r*Math.cos(U-a)]); } pts.push([g*(t6/2+c),zb],[g*(t6/2+c-.75),zb],[g*(t6/2),zb-c+.75],[g*(t6/2),zb-c]); add('ridge','2x12','Curved brace','y',pts,-t/2,t/2,'d',1,{slope:g,mat:'timber'}); }

  // ---- ribs. Same pattern for all of them
  const rib=(y,k,x0,nm,mat)=>{ const r=[]; for(let i=0;i<=14;i++){ const x=x0+(E-x0)*i/14; r.push([k*x,top(x)]); } r.push([k*E,bot(E)]); r.push([k*X,bot(X)],[k*X,zP],[k*xi,zP]); r.push([k*x0,bot(x0)]); return add('ribs','2x12',nm,'x',r,y-t/2,y+t/2,'d',1,{slope:k*sl,mat}); };
  const ny=12, rs=(L-t)/ny, ys=[]; for(let i=0;i<=ny;i++) ys.push(-Y+t/2+i*rs);
  ys.forEach(y=>{ for(const k of [-1,1]) rib(y,k,rb,'Rib','timber'); }); for(const y of [yF+t/2,yB-t/2]) for(const k of [-1,1]) add('ribs','2x12','Curved end rib, 5 in tall','x',slab(k<0?-fE:.0004,k<0?-.0004:fE,-5*I,0),y-t/2,y+t/2,'d',1,{slope:k*sl,mat:'trim'});
  const nL=5; for(const g of [-1,1]) for(const k of [-1,1]) for(let i=1;i<=nL;i++){ const f=k*(fE-.012)*i/nL, d=t/R, y0=g*(Y-t-rs+t*.0), y1=g<0?yF+t:yB-t; add('ribs','2x4','Lookout, holds the overhang','x',slab(f-d*(k>0?1:0),f+d*(k>0?0:1),-3.5*I,0,1),y0,y1,'y',Math.abs(y1-y0),{mat:'timber'}); }

  // ---- roof deck, waterproofing and cover
  const dk=.625*I, TH=live?4*I:0, nS=4; for(let i=0;i<nS;i++) ply('roofdeck','Roof plywood','Roof plywood, 5/8 in','x',slab(-fE+2*fE*i/nS,-fE+2*fE*(i+1)/nS-.0008,0,dk),yF,yB,'ply',{area:arcLen/nS*roofL,vol:arcLen/nS*roofL*dk});
  const roofing=(layer,nom,nm,n0,n1,mat,lb,o={})=>add(layer,nom,nm,'x',slab(-fE,fE,n0,n1,36),yF,yB,'y',roofL,{sheet:1,mat,area:roofA,lb:roofA*lb,...o});
  if(live){ roofing('roofdeck','Rubber','Rubber roofing, one sheet',dk,dk+.012,'rubber',.4); const a=t/(R+dk), n0=dk+.012, n2=n0+TH+.02;
    add('cover','Soil','Light soil with moss, sedum and ferns, 4 in','x',slab(-fE+a,fE-a,n0+.02,n2,36),yF+n1,yB-n1,'y',roofL,{sheet:1,mat:'soil',area:roofA,lb:roofA*(SOIL-.4)});
    for(const k of [-1,1]){ const f=k*fE; add('cover','2x6','Eave board, with drain gaps','x',slab(k<0?f:f-a,k<0?f+a:f,n0+.02,n0+.02+5.5*I,1),yF+n1,yB-n1,'y',roofL-2*n1,{mat:'trim'});
      for(let i=1;i<=3;i++){ const c=k*fE*(i/3.7+.02); add('cover','2x2','Soil ladder rung','x',slab(c,c+a,n0+.02,n0+.02+t,1),yF+n1+.1,yB-n1-.1,'y',roofL-2*n1-.2,{mat:'treated'}); } }
    for(const [y0,y1] of [[yF,yF+n1],[yB-n1,yB]]) for(const k of [-1,1]) ply('cover','Floor plywood','Curved end board, 3/4 in plywood','x',slab(k<0?-fE:0,k<0?0:fE,-.1,n2+.02),y0,y1,'trim'); }
  else { roofing('roofdeck','Roll roofing','Roll roofing, base sheet',dk,dk+.01,'rubber',.8); const nR=5; for(let i=0;i<nR;i++) add('cover','Roll roofing','Roll roofing, green cap sheet','x',slab(-fE+2*fE*i/nR-(i?.003:0),-fE+2*fE*(i+1)/nR,dk+.01,dk+.03,10),yF-.04,yB+.04,'y',roofL,{sheet:1,mat:'roll',area:roofA/nR,lb:roofA/nR*1.2}); }

  // ---- siding, cut to the rings. Front and back follow the roof curve
  const strips=(pl,f,s,lim,circ,z0,z1,nm)=>{ const ex=6.5*I, N=5; for(let a=z0;a<z1-.08;a+=ex){ const b=Math.min(a+ex,z1)-.022, br=[a,b]; circ.forEach(c=>[c[1]-c[2],c[1]+c[2],c[3]].forEach(v=>{ if(v>a+.01&&v<b-.01) br.push(v); })); br.sort((x,y)=>x-y);
      const rows=[]; for(let i=0;i+1<br.length;i++){ const z=br[i],hi=br[i+1],mid=(z+hi)/2, zs=Array.from({length:N+1},(_,k)=>z+(hi-z)*k/N), w=c=>v=>Math.sqrt(Math.max(0,c[2]**2-(v-c[1])**2)); let e=[[v=>-lim(v),lim]];
        for(const c of circ) if(w(c)(mid)>.02&&mid>(c[3]??-9)) e=e.flatMap(([l,r])=>[[l,v=>c[0]-w(c)(v)],[v=>c[0]+w(c)(v),r]]);
        e.forEach(([l,r])=>{ const P=[...zs.map(v=>[r(v),v]),...zs.map(v=>[l(v),v]).reverse()], len=Math.max(...P.map(p=>p[0]))-Math.min(...P.map(p=>p[0])); if(len>.08) (rows[i]??=[]).push(add('skin','1x8',nm,pl,P,f+s*PL,f+s*SD,pl,len,{mat:'siding',board:1})); }); }
      const tot=r=>r.reduce((t,m)=>t+m.len,0), full=rows.reduce((p,q)=>!p||tot(q)>tot(p)+.01?q:p,null); rows.forEach(r=>r!==full&&r.forEach(m=>m.part=1)); } }; // a row notched around a ring is one board, counted once
  const xAt=z=>{ const v=R*R-(z-Zc+R)**2; return v>0?Math.sqrt(v):0; }, lim=z=>Math.max(.02,Math.min(X+PL,z>top(X+PL)?xAt(z):X+PL));
  strips('x',-Y,-1,lim,[[0,zD,RING[1],F-.02]],zc,top(0)-.05,'Front siding'); strips('x',Y,1,lim,[[0,F+4.6,w30.r1]],zc,top(0)-.05,'Back siding');
  for(const g of [-1,1]) strips('y',g*X,g,()=>Y+SD,sideY.map(c=>[c,wz,w24.r1]),zc,bot(X)+.1,'Side siding');
  for(const g of [-1,1]) for(const e of [-1,1]) add('skin','1x4','Corner board','x',rect(g*(X+SD),g*(X+SD-t4),zc,bot(X)+.0),e*(Y+SD),e*(Y+SD+n1),'z',bot(X)-zc,{mat:'trim',board:1}); // capped by the eaves
  const ring=(layer,nm,pl,c,z,r0,r1,f0,f1,mat,zmin=-9,k=8,o={})=>{ for(let i=0;i<k;i++){ const a0=i/k*2*Math.PI+.0005,a1=(i+1)/k*2*Math.PI-.0005,r=[]; for(let j=0;j<=6;j++){ const a=a0+(a1-a0)*j/6; r.push([c+r1*Math.cos(a),z+r1*Math.sin(a)]); } for(let j=6;j>=0;j--){ const a=a0+(a1-a0)*j/6; r.push([c+r0*Math.cos(a),z+r0*Math.sin(a)]); } ply(layer,'Floor plywood',nm,pl,above(r,zmin),f0,f1,mat,o); } };
  for(const g of [-1,1]) sideY.forEach(c=>ring('skin','Window ring, two layers of 3/4 in plywood','y',c,wz,w24.r0,w24.r1,g*(X+PL),g*(X+PL+t),'trim')); ring('skin','Window ring, two layers of 3/4 in plywood','x',0,F+4.6,w30.r0,w30.r1,Y+PL,Y+PL+t,'trim');
  ring('skin','Big front ring, two layers of 3/4 in plywood','x',0,zD,...RING,-Y-PL,-Y-PL-t-.02,'trim',F-.02,12);

  // ---- the door
  const fo=-Y-PL, fi=-yi; let door, leafLb, shelves=0;
  if(!round){ // matching boards each side, a stock door, and the bookcase inside
    const wd=5.5*I, cir=(x,s,r=rS+.04)=>zD+s*Math.sqrt(Math.max(0,r*r-x*x)); for(const k of [-1,1]) for(let x=1.68;x<rS-.05;x+=wd){ const b=Math.min(x+wd-.012,rS+.02); const r=[[k*x,Math.max(F,cir(x,-1))],[k*b,Math.max(F,cir(b,-1))],[k*b,cir(b,1)],[k*x,cir(x,1)]]; add('door','1x6','Board beside the door, to match it','x',r,fo,fo-n1,'z',r[3][1]-r[0][1],{mat:'door',board:1}); }
    { const r=[[-1.68,dh[3]-.02],[1.68,dh[3]-.02]]; for(let i=0;i<=8;i++){ const x=1.68-i*.42; r.push([x,cir(x,1)]); } add('door','1x6','Board over the door','x',r,fo,fo-n1,'x',3.36,{mat:'door',board:1}); }
    for(const k of [-1,1]) add('door','1x4','Door frame, comes with the door','x',rect(k*1.5,k*1.6,F,dh[3]),-Y-.0,-Y+t6,'z',6.8,{mat:'trim',sheet:1,lb:10}); add('door','1x4','Door frame, comes with the door','x',rect(-1.5,1.5,F+6.74,dh[3]),-Y,-Y+t6,'x',3,{mat:'trim',sheet:1,lb:6});
    const n=6, v=2.97/n; for(let i=0;i<n;i++) add('door','Door','Stock door, 36 x 80 in','x',rect(-1.485+i*v,-1.485+(i+1)*v-.015,F+.04,F+6.72),-Y+.04,-Y-.06,'z',6.7,{mat:'door',sheet:1,lb:14,leaf:1}); add('door','Door','Stock door, 36 x 80 in','x',rect(-1.485,1.485,F+.04,F+6.72),-Y+.04,-Y+.1,'z',6.7,{mat:'door',sheet:1,lb:6,leaf:1});
    door={ax:-1.5,ay:-Y+.1,zs:[.9,3.3,5.7],r:1.485,len:1.9}; leafLb=90;
    const dp=7.25*I, zz=[.55,1.75,2.85,3.95,5.0,6.0].map(z=>F+z), cz=z=>Math.sqrt(rS*rS-(z-zD)**2); for(const k of [-1,1]){ const x=1.78; add('door','1x8','Bookcase upright','x',rect(k*x,k*(x+n1),F,cir(x+n1,1)),fi,fi+dp,'z',cir(x+n1,1)-F,{mat:'shelf'}); add('door','1x8','Bookcase foot board','x',rect(k*(x+n1),k*cz(F+.12),F,F+n1),fi,fi+dp,'x',cz(F+.12)-x-n1,{mat:'shelf'});
      zz.forEach(z=>{ const e=Math.min(cz(z),cz(z+n1)); add('door','1x8','Bookshelf','x',rect(k*(x+n1),k*e,z,z+n1),fi,fi+dp-.02,'x',e-x-n1,{mat:'shelf'}); shelves++; }); }
    for(const k of [-1,1]){ const r=[], x0=1.78+n1; r.push([k*x0,F]); const xb=cz(F); r.push([k*xb,F]); const a0=Math.asin((F-zD)/rS), a1=Math.acos(x0/rS); for(let i=0;i<=14;i++){ const a=a0+(a1-a0)*i/14; r.push([k*rS*Math.cos(a),zD+rS*Math.sin(a)]); } ply('door','Thin plywood','Bookcase back, 1/4 in plywood','x',r,fi,fi+.02,'shelf'); }
    add('door','1x8','Board over the door, inside','x',rect(-1.78,1.78,F+6.95,F+6.95+n1),fi,fi+dp,'x',3.56,{mat:'shelf'});
    ring('door','Bookcase edge, bent 1/4 in plywood','x',0,zD,rS-.0,rS+.03,fi,fi+dp,'shelf',F,24,{nom:'Thin plywood'}); ring('door','Bookcase face ring, 3/4 in plywood','x',0,zD,rS-.02,rS+.33,fi+dp,fi+dp+n1,'trim',F,12); }
  else { // leaf sits flush with the inside of the wall and closes against a stop ring from inside
    const zb0=F+.1, n=12, v=2*rD/n, cir=(x,s)=>zD+s*Math.sqrt(Math.max(0,rD*rD-x*x)), y1=fi, y0=fi-t; for(let i=0;i<n;i++){ const a=-rD+i*v+.004,b=-rD+(i+1)*v-.004,r=[]; for(let j=0;j<=4;j++){ const x=a+(b-a)*j/4; r.push([x,Math.max(zb0,cir(x,-1))]); } for(let j=4;j>=0;j--){ const x=a+(b-a)*j/4; r.push([x,cir(x,1)]); } if(cir((a+b)/2,1)<=zb0) continue; ply('door','Floor plywood','Round door, outside layer with grooves','x',r,y0,y0+n1,'door',{leaf:1}); }
    const d=[]; for(let i=0;i<=40;i++){ const a=i/40*2*Math.PI; d.push([rD*Math.cos(a),zD+rD*Math.sin(a)]); } ply('door','Floor plywood','Round door, inside layer','x',above(d,zb0),y1-n1,y1,'door',{leaf:1});
    ring('door','Stop ring with a rubber seal','x',0,zD,rD-.09,rD+.2,y0-t-.02,y0-.02,'trim',F,12); ring('door','Jamb ring around the door','x',0,zD,rD+.016,rD+.2,y0-.02,y1,'trim',F,12); ring('door','Lining staves','x',0,zD,rD-.06,rD-.0,fo,y0-t-.02,'trim',F,36,{nom:'Thin plywood'});
    add('door','2x6','Door sill, sloped to drain','y',[[fo-.2,F-.04],[y1,F+.02],[y1,F+.085],[y0-t,F+.085],[fo-.2,F+.02]],-1.75,1.75,'x',3.5,{mat:'trim'});
    door={ax:-rD-.14,ay:y1+.03,zs:[zD-F-1.45,zD-F,zD-F+1.45],r:rD,len:3.6}; leafLb=M.filter(m=>m.leaf).reduce((s,m)=>s+m.vol*PCF,0)+18; }
  Object.assign(door,{round,z:zD,y:-Y,F});
  // ---- step: two flat stones
  for(const [a,b,h] of [[-2.0,.05,.62],[.1,2.05,.62]]) add('step','Stone','Stone step','x',rect(a,b,-.1,h),-Y-SD-1.45,-Y-SD-.12,'x',2,{mat:'stone',sheet:1,lb:330});

  M.forEach(m=>{ if(m.axis[0]!=='d'||m.sheet) return; const h=Math.hypot(1,m.slope), v=m.pts.map(([u,z])=>(u+z*m.slope)/h); m.len=Math.max(...v)-Math.min(...v); });
  const concrete=M.filter(m=>m.mat==='concrete').reduce((s,m)=>s+m.vol,0), deg=x=>Math.asin(x/R)*180/Math.PI;
  const D={round,live,W,L,X,Y,xi,yi,F,H,zc,zs,zP,zT,R,E,yF,yB,rb,sl,q,gap,Zc,zb,dk,TH,fE,arcLen,roofL,roofA,pads,px,py,sx,sy,js,ys,rs,dh,bw,sideY,wz,w24,w30,zD,rD,rS,RING,door,leafLb,shelves,concrete,
    top,bot,peak:Zc+dk+(live?TH+.03:.03),eave:bot(E),eaveDeg:deg(E),wallDeg:deg(X),gross:(W+2*SD)*(L+2*SD),inside:4*xi*yi,roofPlan:2*E*roofL,headPost:zb-F,nWin:wins.length,nRib:ys.length*2,solid:{x:2*(X-dh[1]),y:L-4*w24.h}};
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
  const cover=D.live?SOIL:LIGHT, dead=(cover+5)*D.roofA/D.roofPlan, w=snow+dead, kind=D.live?'soaked living roof':'roll roofing';
  const sp=D.rs, a=D.xi+.2-D.rb, o=D.E-D.xi-.2, Ri=w*(a*a-o*o)/(2*a), Ro=w*(a+o)-Ri; // per foot of roof, at the ridge and at the wall
  const ends=(D.top(D.rb)-D.bot(D.rb))*12/D.q, at=(D.top(D.X)-D.zP)*12/D.q;
  put('Curved ribs, bending',w*sp*a*a/8*12/S(1.5,11.25),900*1.15*1.15,'psi',`2x12s 16 in apart under ${Math.round(w)} psf: full snow plus the ${kind}`);
  put('Curved ribs, thin ends',1.5*sp*Math.max(Ri/(1.5*ends),(Ro-w*o)/(1.5*at)),180*1.15,'psi',`Shear where the curve leaves only ${Math.min(ends,at).toFixed(1)} in of wood`);
  const r=2*Ri+15, span=D.Y-.2; put('Ridge beam',r*span*span/8*12/(3*S(1.5,11.25)),900*1.15,'psi',`Three 2x12s on a middle post, two spans of about ${span.toFixed(1)} ft`);
  const endR=.4*r*span+r*2; const sH=D.round?3*S(1.5,11.25):2*S(1.5,9.25), lH=D.dh[1]*2+.25; put('Header over the door',endR*lH/4*12/sH,900*(D.round?1:1.1)*1.15,'psi',`${D.round?'Three 2x12s':'Two 2x10s'} spanning ${lH.toFixed(1)} ft with the end of the ridge beam landing in the middle`);
  put('Floor joists',50*D.js*5.4**2/8*12/S(1.5,7.25),900*1.2*.8*1.15,'psi','Treated 2x8s with 40 psf of people and things, reduced for damp wood');
  const wallW=Ro+75, edge=wallW+50*2.8; put('Side sills',edge*3.77**2/8*12/S(5.5,7.25),575*.8*1.15,'psi','Treated 6x8s between piers 3 ft 9 in apart');
  const mid=1.25*r*span+50*5.5*3.8; put('Soil under the middle pad',mid/6.25+110,1500,'psf','A 30 in square pad under the post. 1,500 psf is the usual limit for untested soil'); put('Soil under the side pads',(edge*3.77)/4+110,1500,'psf','24 in square pads');
  const wt=members.filter(m=>m.mat!=='concrete'&&m.mat!=='stone').reduce((t,m)=>t+lbs(m),0), roofW=(cover+5)*D.roofA+1200, half=D.L*6+130;
  const Vw=16*(D.roofL*(D.peak-D.eave)+D.L*(D.zP-D.F)/2)/2; put('Front wall pushed by wind',Vw/D.solid.x,365,'lb/ft',`85 mph on the long side, resisted by ${D.solid.x.toFixed(1)} ft of solid plywood beside the door`);
  const asp=Math.min(1,2*(D.solid.x/2)/D.H), Ve=.7*.83/6.5*(roofW+2600+.2*snow*D.roofPlan)/2; put('Front wall, earthquake',Ve/D.solid.x,260*asp,'lb/ft',`Top of the D1 range, with the ${D.live?'wet soil and ':''}a fifth of the snow on the roof`);
  const Mo=16*(D.roofL*(D.peak-D.eave)*(D.peak+D.eave)/2+D.L*D.eave**2/2); const wl=D.live?wt-(SOIL-15)*D.roofA:wt; put('Tipping over in wind',Mo/1000,.6*(wl+D.concrete*145)*D.sx/1000,'kip-ft',`85 mph on the long side, no snow${D.live?', with the soil bone dry':''}`);
  const up=(20*D.roofPlan-.6*(D.live?20:7)*D.roofA)/D.nRib; if(up>0) put('Roof lifting in wind',up,D.live?450:450,'lb','Pull on each rib end, against one ordinary rafter tie. 20 psf suction is our assumption');
  if(D.live){ const f=20*Math.PI/180, slide=D.R*((Math.cos(f)-Math.cos(D.fE))-Math.tan(f)*(Math.sin(D.fE)-Math.sin(f)))*(SOIL+snow); put('Soil sliding at the eaves',slide*4,500,'lb','Push on each strap of the soil ladder, 4 ft apart, with full snow. Assumes the drainage mat starts to slip at 20 degrees'); }
  if(D.round){ const arm=D.rD+.14, k=2.9, pull=(D.leafLb*arm+100*2*D.rD)/k; put('Round door hinges',pull,800,'lb',`A ${Math.round(D.leafLb)} lb door with a 100 lb child hanging off the far edge. Two 1/2 in bolts per hinge into the 4x6 post, about 400 lb each`); }
  Object.assign(D,{wt,dead,load:w,cover:cover*D.roofA,ridgeMid:1.25*r*span}); return {list:out,wt};
}
