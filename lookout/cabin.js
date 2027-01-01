// Parametric L-4 fire lookout cab, after the US Forest Service Region 6 "Standard 1936, 14' x 14' Lookout House" drawings (B-4200 series).
// Units are feet; z is up. The door and stair face -y. All four sides are alike, so each side is drawn once facing -y and turned by m.rot.
// Every piece is a prism: an outline in the (x,z) or (y,z) plane, given a thickness along the other axis.

export const ACTUAL = { // nominal size -> actual inches
  '1x2':[.75,1.5],'1x4':[.75,3.5],'1x6':[.75,5.5],'1x8':[.75,7.25],'2x2':[1.5,1.5],'2x4':[1.5,3.5],'2x6':[1.5,5.5],
  '2x8':[1.5,7.25],'2x10':[1.5,9.25],'2x12':[1.5,11.25],'4x4':[3.5,3.5],'6x6':[5.5,5.5]
};
const I = 1/12, PCF = 34; // assumed wood density, lb per cubic foot

export const LAYERS = [
  {id:'footing', who:'You', name:'Nine concrete piers', step:'Dig nine holes past the 12 in frost line. Pour a 24 in square pad in each, then a 12 in round pier with a steel post base set in the top. It is a few dozen bags you can mix yourself.'},
  {id:'legs', who:'You and helpers', name:'Legs', step:'Stand four 6x6 corner posts that run unbroken from the piers to the roof, and five short posts between them. Prop them plumb.'},
  {id:'girders', who:'You and helpers', name:'Girders', step:'Set doubled 2x10s between the corner posts and over the short ones. Each end sits on a wood block bolted to the post.'},
  {id:'braces', who:'You', name:'Tower bracing', step:'Bolt a pair of 2x6 braces into an X in each bay, one on the outside of the posts and one on the inside. This goes on before any weight above.'},
  {id:'joists', who:'You', name:'Floor joists', step:'Lay 2x6 joists across the girders, 16 in apart, with a rim around the edge.'},
  {id:'deck', who:'You', name:'Floor', step:'Glue and nail 3/4 in plywood to the joists, then lay 1x4 tongue and groove fir on top, as the original had.'},
  {id:'walls', who:'You and helpers', name:'Wall framing', step:'Set four 2x4 studs in each side to make five equal bays, add the sill and the window head, and tie it all together with a doubled plate.'},
  {id:'sheath', who:'You', name:'Low wall plywood', step:'Nail 1/2 in plywood outside, from the joists to the window sill. It grips the corner posts, which is what lets the walls above be nearly all glass.'},
  {id:'ceiling', who:'You', name:'Ceiling joists and outriggers', step:'Lay the 2x4 ceiling joists, then the cross ties over them. Pairs of 2x4s run out 2 ft 11 in past each wall. They are the signature of the 1936 cab, and they hold the open shutters.'},
  {id:'roof', who:'You and helpers', name:'Hip roof', step:'Hold up the eight-sided center block on a prop and lean the four hips and four center rafters against it. Then cut and fit the shorter rafters between them.'},
  {id:'roofing', who:'You and helpers', name:'Roof plywood and shingles', step:'Sheet the roof with 5/8 in plywood, add underlayment, then cedar shingles with 5 in showing, a double row on each hip and a metal cap at the peak.'},
  {id:'skin', who:'You', name:'Siding, windows and trim', step:'Hang the 19 four-pane windows and the door, then run the siding. Inside, line the low walls and the ceiling with boards.'},
  {id:'shutters', who:'You and helpers', name:'Shutters', step:'Hang two board shutters on each side from heavy strap hinges. Each weighs about 90 lb, so lift them with two people. They swing up and bolt under the outriggers, and close over the glass for winter.'},
  {id:'stair', who:'You', name:'Stair and landing', step:'Build a small landing at the door and a straight stair down, with a rail on both sides.'},
  {id:'furn', who:'You', name:'Furniture', step:'Optional, and not in the lumber list. The layout follows the 1936 floor plan, with the fire finder stand in the middle, and a window seat where the bunk was.'}
];

export function build(p = {}) {
  const FL = p.FL ?? 70*I, open = p.open ?? 1, rise12 = 8; // FL = finished floor above the ground
  const A = 166*I, h = A/2, s = rise12/12, q = Math.hypot(1,s), t = 1.5*I, t4 = 3.5*I, t6 = 5.5*I, PL = .5*I, SD = PL+.75*I, n1=.75*I;
  const M = [], hw = [], wins = [], T = Math.PI/2; let rot = 0;
  const dim = n => ACTUAL[n].map(v => v*I);
  const add = (layer, nom, name, plane, pts, a, b, axis, len, o={}) => { if(a>b) [a,b]=[b,a]; const m={id:M.length, layer, nom, name, plane, pts, a, b, axis, len, mat:'stud', ...(rot?{rot}:{}), ...o}; M.push(m); return m; };
  const rect = (u0,u1,z0,z1) => [[u0,z0],[u1,z0],[u1,z1],[u0,z1]];
  const sides = f => { for(let k=0;k<4;k++){ rot=k*T; f(k); } rot=0; };
  const spin = (x,y) => { const c=Math.round(Math.cos(rot)), d=Math.round(Math.sin(rot)); return [x*c-y*d, x*d+y*c]; };
  const bolt = (layer,x,y,z,along,half) => { const [X,Y]=spin(x,y), odd=Math.round(rot/T)%2; hw.push({layer,x:X,y:Y,z,along:odd?(along==='x'?'y':'x'):along,half}); };
  // pieces on the side being drawn. u runs along the wall, n is the distance out from the face of the frame
  const face = (layer,nom,name,u0,u1,z0,z1,n,axis,o={}) => add(layer,nom,name,'x',rect(u0,u1,z0,z1),-h-n,-h-n-(o.th??dim(nom)[0]),axis,axis==='z'?z1-z0:u1-u0,o);

  // ---- levels
  const F=FL, RF=F-n1, zJ=RF-n1-t6, zG=zJ-9.25*I, pier=.5, zp=pier+1*I, low=zG<2.2;
  const zDP=RF+88.5*I, zTop=zDP+t4, zPl=zTop+t, zSt=zDP-2*t, zHead=zSt-t, sill=RF+24.5*I; // zDP top of double plate, zTop top of ceiling joists, zPl seat of the rafters
  const E=h+5*I, xi=h-t4, ct=3.5*I*q, zt=y=>zPl+(xi-Math.abs(y))*s+ct;

  // ---- piers and legs
  const pc=h-t6/2, grid=[-pc,0,pc];
  const oct=(r,n=8)=>[...Array(n)].map((_,i)=>{ const a=(i+.5)*2*Math.PI/n; return [r*Math.cos(a),r*Math.sin(a)]; });
  for(const x of grid) for(const y of grid){ const top=pier, bot=-1, v=Math.PI*.25*(top-bot);
    add('footing','Concrete','Footing pad, 24 in square x 10 in','x',rect(x-1,x+1,bot-10*I,bot),y-1,y+1,'x',2,{mat:'concrete',sheet:1,vol:4*10*I});
    add('footing','Concrete','Round pier, 12 in','x',oct(.5/Math.cos(Math.PI/24),24).map(([a,b])=>[x+a,b]),bot,top,'y',top-bot,{mat:'concrete',sheet:1,vol:v,up:y});
    const corner=x&&y, z1=corner?zSt+2*t-2*t:zG, c=t6/2;
    add('legs','6x6',corner?'Corner post, pier to roof':'Short post','x',rect(x-c,x+c,zp,corner?zSt:zG),y-c,y+c,'z',(corner?zSt:zG)-zp,{mat:'timber'});
    add('legs','Steel','Post base','x',rect(x-c+.02,x+c-.02,pier,zp),y-c+.02,y+c-.02,'x',t6,{mat:'metal',sheet:1,area:0,lb:3}); }

  // ---- girders: doubled 2x10s, outside face in line with the walls. The middle one runs front to back
  const gi=h-t6, bl=1;
  sides(k=>{ for(const i of [0,1]) add('girders','2x10','Girder, one of a pair','x',rect(-gi,gi,zG,zJ),-h+i*t,-h+(i+1)*t,'x',2*gi,{mat:'timber'});
    for(const g of [-1,1]){ const z0=Math.max(zG-bl,zp+.1); add('girders','4x4','Bolted block under girder','x',rect(g*gi,g*(gi-t4),z0,zG),-h+.25*I,-h+.25*I+t4,'z',zG-z0,{mat:'timber'}); if(!low) for(const z of [z0+.25,zG-.25]) bolt('girders',g*(h-t6/2-t4/2),-h+2*I,z,'x',(t6+t4)/2); } });
  for(const i of [-1,0]) add('girders','2x10','Girder, one of a pair','y',rect(-h+2*t,h-2*t,zG,zJ),i*t,(i+1)*t,'y',2*h-4*t,{mat:'timber'});

  // ---- tower bracing: an X in each bay, one brace each side of the posts
  const bz0=zp+.12, bz1=zG-.1, d6=5.5*I; let brA=0;
  if(!low) sides(k=>{ for(const g of [-1,1]){ const u0=g>0?-t6/2+.1:-h+.08, u1=g>0?h-.08:t6/2-.1, run=u1-u0; let hh=d6; for(let i=0;i<9;i++) hh=d6*Math.hypot(1,(bz1-bz0-hh)/run); const sl=(bz1-bz0-hh)/run; brA=Math.atan(sl);
      add('braces','2x6','Tower brace','x',[[u0,bz0],[u1,bz1-hh],[u1,bz1],[u0,bz0+hh]],-h,-h-t,'d+',1,{slope:sl,mat:'timber'});
      add('braces','2x6','Tower brace','x',[[u1,bz0],[u1,bz0+hh],[u0,bz1],[u0,bz1-hh]],-h+t6,-h+t6+t,'d-',1,{slope:-sl,mat:'timber'});
      for(const [u,out] of [[u0+.14,1],[u1-.14,1]]){ const zl=bz0+hh/2+sl*(u-u0), zr=bz0+hh/2+sl*(u1-u); bolt('braces',u,-h+t6/2-t/2,zl,'y',(t6+t)/2); bolt('braces',u,-h+t6/2+t/2,zr,'y',(t6+t)/2); } } });

  // ---- floor: joists run side to side over the three girders
  const ji=h-t;
  for(const g of [-1,1]){ add('joists','2x6','Rim joist','y',rect(-h+t6,h-t6,zJ,zJ+t6),g*h,g*(h-t),'y',2*(h-t6),{mat:'timber'}); for(const i of [0,1]) add('joists','2x6','End joist, one of a pair','x',rect(-h+t6,h-t6,zJ,zJ+t6),g*(h-i*t),g*(h-(i+1)*t),'x',2*(h-t6),{mat:'timber'}); }
  for(let i=-4;i<=4;i++) add('joists','2x6','Floor joist','x',rect(-ji,ji,zJ,zJ+t6),i*16*I-t/2,i*16*I+t/2,'x',2*ji,{mat:'timber'});
  for(const g of [-1,1]) add('joists','2x6','Floor joist','x',rect(-h+t6,h-t6,zJ,zJ+t6),g*79.25*I-t/2-g*6.2*I,g*79.25*I+t/2-g*6.2*I,'x',2*(h-t6),{mat:'timber'});
  add('deck','Floor plywood','Floor plywood, 3/4 in, glued','x',rect(-h,h,RF-n1,RF),-h,h,'x',A,{mat:'ply',sheet:1,area:A*A,lb:A*A*2.2});
  { const w=2*(h-t4), n=Math.ceil(w/(3.25*I)), b=w/n; for(let i=0;i<n;i++) add('deck','1x4','Finished floor board','y',rect(-w/2+i*b,-w/2+(i+1)*b-.006,RF,F),-w/2,w/2,'x',w,{mat:'deck',board:1}); }

  // ---- walls: five equal bays a side. The door takes the right hand bay at the front
  const wi=h-t6, bay=(2*wi-4*t)/5, B=[...Array(5)].map((_,i)=>[-wi+i*(bay+t),-wi+i*(bay+t)+bay]), isDoor=(k,i)=>k===0&&i===4;
  const st=(n,u,z0,z1)=>add('walls','2x4',n,'x',rect(u-t/2,u+t/2,z0,z1),-h,-h+t4,'z',z1-z0), pt=(n,u0,u1,z,o={})=>add('walls','2x4',n,'x',rect(u0,u1,z,z+t),-h,-h+t4,'x',u1-u0,o);
  sides(k=>{ pt('Bottom plate',-wi,k?wi:B[4][0]-0,RF); for(let i=0;i<4;i++) st('Stud, full height',B[i][1]+t/2,RF+t,zSt);
    B.forEach(([a,b],i)=>{ pt('Window head',a,b,zHead); if(isDoor(k,i)) return; pt('Sill plate',a,b,sill-2*t); st('Short stud, under window',(a+b)/2,RF+t,sill-2*t); for(const u of [a+t/2,b-t/2]) if((u<0?i===0&&u<-wi+t:i===4&&u>wi-t)) st('Short stud, under window',u,RF+t,sill-2*t); });
    const e0=k%2?t4:0, e1=k%2?0:t4; pt('Top plate',-h+e0,h-e0,zSt); pt('Top plate',-h+e1,h-e1,zSt+t); pt('Upper plate, on the ceiling joists',-h+e0,h-e0,zTop,{layer:'ceiling'}); });

  // ---- plywood from the girder up to the sill
  const zS0=zJ+.02, dR=B[4]; // siding starts at the bottom of the joists
  sides(k=>{ const o=(u0,u1,z0,z1)=>({mat:'ply',sheet:1,area:(u1-u0)*(z1-z0),lb:1.5*(u1-u0)*(z1-z0)}), ex=k%2?0:PL, top=sill-t;
    if(k) add('sheath','Plywood','Wall plywood, 1/2 in','x',rect(-h-ex,h+ex,zS0,top),-h,-h-PL,'x',A,o(-h,h,zS0,top));
    else { add('sheath','Plywood','Wall plywood, 1/2 in','x',rect(-h-ex,dR[0],zS0,top),-h,-h-PL,'x',A,o(-h,dR[0],zS0,top)); add('sheath','Plywood','Wall plywood, 1/2 in','x',rect(dR[0],h+ex,zS0,F-t),-h,-h-PL,'x',bay,o(dR[0],h,zS0,F-t)); add('sheath','Plywood','Wall plywood, 1/2 in','x',rect(dR[1],h+ex,F-t,top),-h,-h-PL,'x',t6,o(dR[1],h,F,top)); } });

  // ---- ceiling joists front to back, cross ties over them, outriggers in pairs on all four sides
  const lines=[16,48,64].flatMap(v=>[-v*I,v*I]), OR=35*I;
  for(const x of lines) add('ceiling','2x4','Ceiling joist','y',rect(-h,h,zDP,zTop),x-t/2,x+t/2,'y',A);
  rot=T; for(const x of [-48*I,-16*I,16*I,48*I]){ const c=x+Math.sign(x)*t; add('ceiling','2x4','Cross tie, notched over the plates','y',[[-h+.02,zPl],[-h+t4,zPl],[-h+t4,zTop],[h-t4,zTop],[h-t4,zPl],[h-.02,zPl],[h-.02,zTop+2.9*I],[h-.35,zTop+t4],[-h+.35,zTop+t4],[-h+.02,zTop+2.9*I]],c-t/2,c+t/2,'y',A); }
  rot=0;
  sides(k=>{ for(const x of lines) for(const g of [-1,1]){ const inn=k%2?-h+18*I:-h+18*I; add('ceiling','2x4','Outrigger, one of a pair','y',rect(-h-OR,inn,zDP,zTop),x+g*t-t/2,x+g*t+t/2,'y',OR+18*I,{mat:'paint'}); }
    for(const [z,n] of [[zTop,'Outrigger rail'],[zDP-t,'Outrigger rail']]) if(z>zDP) add('ceiling','2x4',n,'x',rect(-h+.1,h-.1,z,z+t),-h-OR-.0,-h-OR+t4,'x',A-.2,{mat:'paint'});
    add('ceiling','2x4','Outrigger rail','x',rect(-h+.1,h-.1,zDP-t,zDP),-h-OR,-h-OR+t4,'x',A-.2,{mat:'paint'}); });
  // hangers hold the ceiling joists up to the rafters
  for(const x of [-48*I,-16*I,16*I,48*I]) for(const g of [-1,1]){ const y=g*(Math.abs(x)>3?4.75:3.1), c=x-Math.sign(x)*t, zz=zt(y)-.06; add('ceiling','2x4','Ceiling hanger','y',[[y-t4/2,zDP],[y+t4/2,zDP],[y+t4/2,zt(y+t4/2)-.03],[y-t4/2,zt(y-t4/2)-.03]],c-t/2,c+t/2,'z',zz-zDP); }

  // ---- hip roof
  const Z5=zDP, tail=(d)=>{ const zb=y=>zt(y)-d*q; return zb; };
  const raf=(x,y1,d,name,nom,k2,o={})=>{ const zb=tail(d), zs=Math.min(zPl,zb(xi)), ya=-(y1), cut=k2||0, pts=[[ya,zb(ya),cut],[-xi,zs]]; if(zs<zPl-.001) pts.push([-xi,zPl]); pts.push([-h,zPl]); const e2=tail(3.5*I); pts.push([-h,Math.max(Z5,e2(h))]);
    const ye=Math.min(E,h+(e2(h)-Z5)/s); if(ye>h+.01) pts.push([-ye,Math.max(Z5,e2(ye))]); if(ye<E-.01) pts.push([-E,Z5]); pts.push([-E,zt(E)],[ya,zt(ya),cut]); return add('roof',nom,name,'y',pts,x-t/2,x+t/2,'d+',1,{slope:s,...o}); };
  const br=3*I; // half width of the center block
  sides(k=>{ raf(0,br-.005,5.5*I,'Center rafter','2x6'); for(const v of [16,32,48,64,80]) for(const g of [-1,1]){ const x=g*v*I; raf(x,v*I+t*Math.SQRT2+.004,3.5*I,'Short rafter, cut to the hip','2x4',-g); }
    // fascia between the outriggers, and the soffit board
    const e=[-E,...lines.slice().sort((a,b)=>a-b).flatMap(x=>[x-1.5*t,x+1.5*t]),E]; for(let i=0;i<e.length;i+=2) add('skin','1x6','Fascia','x',rect(e[i],e[i+1],Z5-.03,zt(E)+.02),-E,-E-n1,'x',e[i+1]-e[i],{mat:'trim',board:1});
    for(let i=0;i<e.length;i+=2){ const u0=Math.max(e[i],-h), u1=Math.min(e[i+1],h); add('skin','1x6','Soffit','x',rect(i?u0:-E,i<e.length-2?u1:E,Z5-.03-n1,Z5-.03),-h-SD,-E-n1,'x',u1-u0,{mat:'trim',board:1}); } });
  // hips: doubled 2x8s on the diagonals. r runs out along the diagonal
  const sh=s/Math.SQRT2, qh=Math.hypot(1,sh), hd=7.25*I*qh, zh=r=>zt(r/Math.SQRT2)-sh*t, R2=Math.SQRT2; let hipLen=0;
  for(let k=0;k<4;k++){ rot=Math.PI/4+k*T; const r0=br, rx=xi*R2, rh=h*R2, rE=E*R2-.03, zb=r=>zh(r)-hd, zb4=r=>zh(r)-3.5*I*qh; const fl=r=>Math.max(Z5,zb4(r)), rk=rh+(zb4(rh)-Z5)/sh;
    for(const g of [0,1]){ const m=add('roof','2x8','Hip rafter, one of a pair','x',[[r0,zb(r0)],[rx,zb(rx)],[rx,zPl],[rh,zPl],[rh,fl(rh)],...(rk<rE-.02&&rk>rh?[[rk,Z5]]:[]),[rE,fl(rE)],[rE,zh(rE)],[r0,zh(r0)]],(g-1)*t,g*t,'d-',1,{slope:-sh}); } }
  rot=0;
  add('roof','6x6','Hip roof block, eight sided','x',oct(br/Math.cos(Math.PI/8)),zt(0)-14*I,zt(0)-1.2*I,'y',12.8*I,{mat:'timber',up:0});
  for(const [r,z] of [[0,zt(0)-2.1],[T,zt(0)-2.1-t4]]){ rot=r; const half=(zt(0)-z)/s-.1, top=(zt(0)-z-t4)/s-.1; add('roof','2x4','Collar','y',[[-half,z],[half,z],[top,z+t4],[-top,z+t4]],t/2,1.5*t,'y',2*half); } rot=0;

  // ---- roof plywood, shingles, hips and cap. d is the distance down the slope from the peak
  const N=(d,n)=>[-(d/q+n*s/q), zt(0)-d*s/q+n/q], on=(d0,d1,n0,n1)=>[N(d0,n0),N(d1,n0),N(d1,n1),N(d0,n1)], hwAt=(z,n)=>(zt(0)+n*q-z)/s;
  const dk=.625*I, LS=(E+.12)*q, hk=1/s;
  const strip=(layer,nom,name,d0,d1,n0,n1,o)=>{ const z=N(d1,n0)[1], w=hwAt(z,(n0+n1)/2); return add(layer,nom,name,'y',on(d0,d1,n0,n1),-w,w,'x',2*w,{zt:z,ka:hk,kb:hk,...o}); };
  sides(k=>{ strip('roofing','Roof plywood','Roof plywood, 5/8 in',.02,LS-.06,0,dk,{mat:'ply',sheet:1,area:LS*LS/q,lb:LS*LS/q*1.8});
    const nc=Math.round(LS/(5*I)), c=LS/nc; for(let i=0;i<nc;i++){ const d0=i*c, d1=d0+c, n0=dk+.004, n1a=dk+.055, z=N(d1,n0)[1], w=hwAt(z,(n0+n1a)/2), P=[N(d0,n0),N(d1,n0),N(d1,n1a),N(d0,dk+.022)], e=[-w]; let u=-w+.25+((i*.37)%1)*.4; while(u<w-.3){ e.push(u); u+=.34+((e.length*7+i*5)%11)/11*.42; } e.push(w);
      for(let j=0;j<e.length-1;j++) add('roofing','Shingles','Cedar shingles','y',P,e[j],e[j+1]-.008,'d+',1,{slope:s,zt:z,ka:j===0?hk:0,kb:j===e.length-2?hk:0,mat:'shingle',sheet:1,board:1,area:c*(e[j+1]-e[j])*(j===0||j===e.length-2?.5:1),lb:c*(e[j+1]-e[j])*1.5});
      for(const g of [-1,1]) if(i>0||1) { const zz=N(d1+.03,n1a)[1], ww=hwAt(zz,n1a+.03), W=.34, a=g>0?ww-W:-ww, b=g>0?ww+.01:-ww+W; add('roofing','Shingles','Hip shingles','y',[N(d0,dk+.03),N(d1+.03,dk+.058),N(d1+.03,dk+.115),N(d0,dk+.062)],a,b,'d+',1,{slope:s,zt:zz,ka:g>0?-hk:hk,kb:g>0?hk:-hk,mat:'shingle',sheet:1,board:1,area:0,lb:.3}); } }
    strip('roofing','Metal','Hip roof cap, metal',0,1,dk+.118,dk+.128,{mat:'metal',sheet:1,area:0,lb:1}); });

  // ---- siding, windows, trim
  const zBand=sill-.02, band=3.625*I, bx=(k,x)=>k%2?0:x;
  const courses=(z0,z1)=>{ const n=Math.round((z1-z0)/(5.1*I)), c=(z1-z0)/n; return [...Array(n)].map((_,i)=>[z0+i*c,z0+(i+1)*c-.012]); };
  sides(k=>{ const c8=7.25*I, u0=-h-SD+c8, u1=h+SD-c8, zA=zS0-.04, zB=sill-t-band;
    courses(zA,zB).forEach(([a,b])=>{ const e=k===0&&b>F-.1?dR[0]-.1:u1; face('skin','1x6','Rustic siding',u0,e,a,b,PL,'x',{mat:'siding',board:1}); });
    for(const g of [-1,1]) face('skin','1x8','Corner board, low wall',g>0?u1:-h-bx(k+1,0)-SD+(k%2?n1:0),g>0?h+SD-(k%2?n1:0):u0,zA,sill-t,PL,'z',{mat:'trim',board:1});
    face('skin','2x4','Band under the windows',-h-SD-(k%2?0:t*.6),k?h+SD+(k%2?0:t*.6):dR[0]-.1,sill-t-band,sill-t,PL+.3*I,'x',{mat:'trim'});
    if(!k) face('skin','2x4','Band under the windows',dR[1]+.1,h+SD+t*.6,sill-t-band,sill-t,PL+.3*I,'x',{mat:'trim'});
    const s1=k?wi:B[3][1]; add('skin','2x8','Window sill, sloped','y',[[-h-SD-.7*I,sill-t],[-h+t4,sill-t],[-h+t4,sill],[-h+1.2*I,sill],[-h-SD-.7*I,sill-.5*I]],-h-.02+.02,k?h:dR[0],'x',s1+h,{mat:'trim'});
    // mullion covers, corner boards beside the glass, head board
    for(let i=0;i<4;i++) face('skin','1x2','Mullion cover',B[i][1],B[i][1]+t,sill-.02,zHead,0,'z',{mat:'trim',board:1}); for(const g of [-1,1]) face('skin','1x6','Corner board, beside the glass',g>0?h-t6+(k%2?0:0):-h-(k%2?0:n1),g>0?h+(k%2?0:n1):-h+t6,sill-.02,zHead,0,'z',{mat:'trim',board:1});
    face('skin','1x6','Head board',-h-(k%2?0:n1),h+(k%2?0:n1),zHead,zHead+5.5*I-.02,0,'x',{mat:'trim',board:1});
    B.forEach(([a,b],i)=>{ if(isDoor(k,i)) return; wins.push({rot:k,u0:a+.01,u1:b-.01,z0:sill,z1:zHead,y:-h+1.6*I,hinged:i===(k?1:2)||(k&&i===3)}); });
    // inside: lining below the sill, stool
    const li=h-t4, e1=k?li-t:B[3][1]; courses(F,sill-t-.02).forEach(([a,b])=>add('skin','1x6','Inside lining board','x',rect(-wi+.17,Math.min(e1,wi-.17),a,b),-h+t4,-h+t4+n1,'x',Math.min(e1,wi)+wi,{mat:'deck',board:1}));
    add('skin','1x6','Inside window stool','x',rect(-wi+.17,k?wi-.17:B[3][1],sill-.01,sill+n1),-h+1.9*I,-h+1.9*I+t6,'x',(k?wi:B[3][1])+wi,{mat:'deck',board:1});
    if(!k){ for(const [a,b] of [[dR[0]-t,dR[0]+.02],[dR[1]-.02,dR[1]+t]]) face('skin','1x2','Door casing',a,b,F-.02,sill-t,PL+.0,'z',{mat:'trim',board:1,th:n1}); add('skin','2x6','Door sill','x',rect(dR[0],dR[1],F-t,F+.01),-h-SD-.5*I,-h+t4,'x',bay,{mat:'porch'}); } });
  { const w=2*(h-t4), n=Math.round(w/(3.25*I)), b=w/n; for(let i=0;i<n;i++) add('skin','1x4','Ceiling board','y',rect(-w/2+i*b,-w/2+(i+1)*b-.006,zDP-n1,zDP-.004),-w/2,w/2,'x',w,{mat:'deck',board:1}); }

  // ---- shutters: drawn closed, then swung up about the hinge line when open
  const zHi=zDP-t-.02-t-.35*I, sn=SD+1.0*I, sTop=zHi-.02, sBot=sill-t+.02, sw=82*I, piv=-h-sn;
  sides(k=>{ for(const g of [-1,1]){ const u0=g<0?-sw-.01:.01, u1=u0+sw, tip=open?{y:piv,z:zHi}:null, S=(nom,n,pts,n0,ax,len,o={})=>add('shutters',nom,n,'x',pts,-h-sn-n0,-h-sn-n0-n1,ax,len,{mat:'shutter',board:1,...(tip?{tip}:{}),...o});
      const nb=Math.round((sTop-sBot)/(5.1*I)), b=(sTop-sBot)/nb; for(let i=0;i<nb;i++) S('1x6','Shutter board',rect(u0,u1,sBot+i*b,sBot+(i+1)*b-.006),0,'x',sw);
      const cl=[u0+.25,(u0+u1)/2-t6/2,u1-.25-t6]; cl.forEach(u=>S('1x6','Shutter cleat',rect(u,u+t6,sBot+.06,sTop-.06),n1,'z',sTop-sBot-.12));
      for(const j of [0,1]){ const a=cl[j]+t6+.01, c=cl[j+1]-.01, H=sTop-sBot-.2, run=c-a; let hh=d6; for(let i=0;i<9;i++) hh=d6*Math.hypot(1,(H-hh)/run); const z0=sBot+.1, sl=(H-hh)/run; if(hh<H*.7) j?S('1x6','Shutter diagonal',[[a,z0],[c,z0+H-hh],[c,z0+H],[a,z0+hh]],n1,'d+',1,{slope:sl}):S('1x6','Shutter diagonal',[[c,z0],[c,z0+hh],[a,z0+H],[a,z0+H-hh]],n1,'d-',1,{slope:-sl}); } } });

  // ---- landing and stair: two 2x12 sides, closed risers, 2x2 balusters under 4 in apart
  const S='stair', LD=3.1, lx0=dR[0]-.42, lx1=Math.min(h+SD-.02,dR[1]+.42), Lz=F-t-.02, yL=-h-SD, y0=yL-LD, nR=Math.ceil(Lz/(7.6*I)), r=Lz/nR, rn=10*I, tot=(nR-1)*rn, k=r/rn, zd=Lz-1*I;
  { const j0=zd-t6, W=lx1-lx0; for(const y of [yL-t/2-.01,y0+t/2+.02]) add(S,'2x6','Landing beam','x',rect(lx0,lx1,j0,zd),y-t/2,y+t/2,'x',W,{mat:'porch'});
    for(const x of [lx0+t/2,(lx0+lx1)/2,lx1-t/2]) add(S,'2x6','Landing joist','y',rect(y0+t+.02,yL-t-.01,j0,zd),x-t/2,x+t/2,'y',LD-2*t,{mat:'porch'});
    const n=Math.round(LD/(5.6*I)), b=LD/n; for(let i=0;i<n;i++) add(S,'2x6','Landing board','y',rect(y0+i*b,y0+(i+1)*b-.02,zd,Lz),lx0,lx1,'x',W,{mat:'porch'});
    const RH=3, pst=(nm,x,y,z0,z1,n='4x4')=>{ const w=dim(n)[0]; add(S,n,nm,'x',rect(x-w/2,x+w/2,z0,z1),y-w/2,y+w/2,'z',z1-z0,{mat:'paint'}); }, xa=lx0+t4/2, xb=lx1-t4/2, yp=y0+t4/2+.02;
    for(const x of [xa,xb]){ const cx=x<(xa+xb)/2?x-t4/2-.03:x+t4/2+.03; pst('Landing post',x,yp,.3,Lz+RH); add('footing','Concrete','Landing pier','x',oct(.42,16).map(([a,b])=>[x+a,b]),-1,.3,'y',1.3,{mat:'concrete',sheet:1,vol:.72,up:yp}); pst('Rail post at the wall',x,yL-t4/2-.01,Lz,Lz+RH);
      for(const [z,nm] of [[Lz+RH-.13,'Rail cap'],[Lz+.25,'Rail']]) add(S,'2x4',nm,'y',rect(y0,yL-.01,z,z+t),x-t4/2,x+t4/2,'y',LD,{mat:'paint'}); const nb=Math.ceil((LD-.7)/(5.2*I)); for(let i=1;i<nb;i++) pst('Baluster',x,yp+t4/2+i*(LD-.68)/nb,Lz+.25+t,Lz+RH-.13,'2x2'); }
    const sx0=lx0+t4+.02, sx1=lx1-t4-.02, d=dim('2x12')[1]*Math.hypot(1,k), zn=u=>Lz+k*(u+.04)+.12, toe=.45, ut=(toe-Lz-.12)/k-.04, ub=(d-Lz-.12)/k-.04;
    for(const x of [sx0,sx1-t]) add(S,'2x12','Stair side','y',[[y0,zn(0)-d],[y0,Lz],[y0-.04-.12/k,Lz],[y0+ut,toe],[y0+ut,0],[y0+ub,0]],x,x+t,'d+',1,{slope:k,mat:'paint'});
    for(let i=1;i<nR;i++) add(S,'2x12','Stair tread','y',rect(y0-i*rn-.04,y0-(i-1)*rn+(i>1?.05:0),Lz-i*r-t,Lz-i*r),sx0+t,sx1-t,'x',sx1-sx0-2*t,{mat:'porch'});
    for(let i=1;i<=nR;i++) add(S,'1x6','Stair riser','y',rect(y0-(i-1)*rn-.04,y0-(i-1)*rn+.02,Lz-i*r+(i<nR?.01:.1),Lz-i*r+Math.min(r-t-.01,.46)),sx0+t,sx1-t,'x',sx1-sx0-2*t,{mat:'trim',board:1});
    add('footing','Concrete','Stair landing pad','x',rect(sx0-.25,sx1+.25,-.35,.02),y0-tot-.9,y0-tot+.5,'x',3.5,{mat:'concrete',sheet:1,vol:(sx1-sx0+.5)*1.4*.37});
    if(nR>2) for(const x of [sx0+t/2,sx1-t/2]){ const P=[-.35,-tot+.1]; for(const u of [P[1]]) pst('Stair rail post',x,y0+u,Lz+u*k-.35,Lz+u*k+2.85); const a=P[1]-.3, b=0;
      add(S,'2x4','Handrail','y',[[y0+a,Lz+a*k+2.85],[y0+b,Lz+b*k+2.85],[y0+b,Lz+b*k+3.03],[y0+a,Lz+a*k+3.03]],x-t4/2,x+t4/2,'d+',1,{slope:k,mat:'paint'}); const n=Math.ceil(-P[1]/(5.2*I)); for(let i=1;i<n;i++){ const u=i*P[1]/n; pst('Baluster',x,y0+u,Math.min(zn(u),Lz),Lz+u*k+2.86,'2x2'); } } }

  M.forEach(m=>{ if(m.axis[0]!=='d'||m.sheet) return; const g=Math.hypot(1,m.slope), v=m.pts.map(([u,z])=>(u+z*m.slope)/g); m.len=Math.max(...v)-Math.min(...v)+(m.pts[0][2]?1.5*I/2*q:0); });
  const cv=M.filter(m=>m.mat==='concrete').reduce((a,m)=>a+m.vol,0), reach=piv-(sTop-sBot);
  const D={W:A,L:A,h,F,zG,zJ,RF,sill,zHead,zDP,zPl,E,s,q,bay,low,nR,brA,pitch:rise12,peak:zt(0)+(dk+.12)*q,eave:zt(E),gross:(A+2*SD)**2,inside:(A-2*t4)**2,roofArea:4*LS*LS/q,roofPlan:(2*E)**2,shade:(2*-reach)**2,clear:zDP-n1-F,concrete:cv,nWin:wins.length,winW:bay,winH:zHead-sill,door:B[4],yd:-h,nRaft:28,pc,rise:xi*s,hipR:xi*Math.SQRT2,open};
  return {members:M,wins,hw,D};
}

// Wind: 16 psf (85 mph, allowable stress level) on the side of the roof, the cab and the open legs.
const sail = D => [[D.E*(D.peak-D.eave),D.eave+(D.peak-D.eave)/3],[D.W*(D.eave-D.zG),(D.eave+D.zG)/2],[D.W*D.zG*.35,D.zG/2]];
export const volume = m => { if(m.vol) return m.vol; let a=0; const p=m.pts; for(let i=0;i<p.length;i++){const [x,y]=p[i],[u,v]=p[(i+1)%p.length];a+=x*v-u*y;} return Math.abs(a/2)*(m.b-m.a); };
export const lbs = m => m.lb ?? volume(m)*PCF;
export const weight = ms => ms.filter(m=>m.mat!=='concrete').reduce((t,m)=>t+lbs(m),0);
export const nominalBF = (nom,ft) => { const [a,b]=nom.split(' ')[0].split('x').map(Number); return a*b/12*ft; };
// Pack cut lengths into even stock lengths (first fit, longest first).
export function takeoff(ms){
  const by={}; ms.forEach(m=>{ if(!m.sheet) (by[m.nom]??=[]).push(m); });
  return Object.entries(by).map(([nom,list])=>{
    const sorted=[...list].sort((a,b)=>b.len-a.len);
    const pack=base=>{ const bins=[]; sorted.forEach(m=>{ const need=m.len+.03; let b=bins.find(b=>b.left>=need);
      if(!b){ const size=Math.max(Math.ceil((m.len-1e-6)/2)*2, base); b={size,left:size+.03}; bins.push(b);} b.items??=[]; b.items.push({m,at:b.size+.03-b.left}); b.left-=need; }); return bins; };
    const feet=b=>b.reduce((t,x)=>t+x.size,0); // least waste wins, longer stock breaks ties
    const bins=[16,14,12,10,8].map(pack).reduce((a,b)=>feet(b)<feet(a)?b:a);
    const stock={}; bins.forEach(b=>stock[b.size]=(stock[b.size]||0)+1);
    const parts={}; list.forEach(m=>{ const p=parts[m.name]??={n:0,lo:1e9,hi:0}; p.n++; p.lo=Math.min(p.lo,m.len); p.hi=Math.max(p.hi,m.len); });
    const lf=bins.reduce((t,b)=>t+b.size,0);
    return {nom,bins,count:list.length,stock,parts,lf,bf:nominalBF(nom,lf),heavy:Math.max(...list.map(m=>volume(m)*PCF))};
  }).sort((a,b)=>nominalBF(b.nom,1)-nominalBF(a.nom,1));
}

// First-pass hand checks. Douglas fir-larch No. 2 (posts No. 1), snow load duration 1.15, 1.15 more where members repeat.
export function checks({members,D}, snow=50){
  const S=n=>{const [t,d]=ACTUAL[n];return t*d*d/6}, out=[], put=(name,use,lim,unit,how)=>out.push({name,use,lim,unit,how,r:use/lim});
  const q=snow+15, floor=52, sp=16/12, rep=1.15*1.15, Fb=850, a=D.h, wood=weight(members), glass=D.nWin*D.winW*D.winH*3.5;
  const L1=a-16/12, M1=q*sp*L1*L1/8, M0=q*sp*a*a/8, r1=M1*12/S('2x4')/(Fb*1.5*rep), r0=M0*12/S('2x6')/(Fb*1.3*rep);
  r1>r0?put('Longest short rafter, bending',M1*12/S('2x4'),Fb*1.5*rep,'psi','2x4s 16 in apart, the same size the 1936 drawings used'):put('Center rafters, bending',M0*12/S('2x6'),Fb*1.3*rep,'psi','2x6s, the same size the 1936 drawings used');
  const Lh=a*Math.SQRT2, wm=q*a/Math.SQRT2, Mh=wm*Lh*Lh/(9*Math.sqrt(3)); put('Hip rafters, bending',Mh*12/(2*S('2x8')),Fb*1.2*1.15,'psi',`Doubled 2x8s. The single 2x8 in the original would be at ${Math.round(Mh*12/S('2x8')/(Fb*1.2*1.15)*100)}% under this much snow`);
  const Pr=q*sp*a/2+q*sp*5/12, span=D.bay+1.5/12, flat=3*3.5*1.5**2/6; put('Plates over the windows, bending',Pr*span/4*12/flat,Fb*1.5*1.1*1.15,'psi','Three flat 2x4s carry each rafter across a window bay');
  const edge=q*D.roofPlan/4/D.W+110+floor*(D.pc/2+.2), Ls=D.pc, center=floor*D.pc; put('Girders, bending',edge*Ls*Ls/8*12/(2*S('2x10')),Fb*1.1*1.15,'psi','Doubled 2x10s under the walls, with full snow and a full floor');
  put('Floor joists, bending',floor*sp*Ls*Ls/8*12/S('2x6'),Fb*1.3*1.15,'psi','2x6s 16 in apart over three girders');
  const A=sail(D), up=ms=>weight(members.filter(m=>ms.includes(m.layer))), Wu=up(['ceiling','roof','roofing','shutters'])+.5*(up(['walls','skin'])+glass), Vw=16*(A[0][0]+D.W*(D.eave-D.sill)*.5), Cs=.7*.83/1.5, Ve=Cs*(Wu+.2*snow*D.roofPlan), V=Math.max(Vw,Ve), arm=D.zDP-D.sill, S6=5.5**3/6;
  put('Corner posts, glass walls swaying',V/4*arm*12/S6,1200*1.6,'psi',`${Ve>Vw?'Earthquake at the top of the D1 range, with a fifth of the snow on the roof':'85 mph wind'}. The four 6x6 posts act alone above the window sills, because there is no solid wall up there`);
  const Vt=Math.max(16*(A[0][0]+A[1][0]),Cs*(wood+glass+.2*snow*D.roofPlan)); D.Vt=Vt;
  if(!D.low) put('Tower bracing, bolts',Vt/8/Math.cos(D.brA),660*1.6,'lb','Force at each brace end in an earthquake, all sixteen braces sharing. One 5/8 in bolt in each end');
  put('Short posts, soil under the pads',edge*Ls*1.25/4+(D.concrete/11*150)/4,1500,'psf','Busiest pad, 24 in square, with full snow and a full floor');
  const Mo=A.reduce((t,[x,z])=>t+16*x*(z+1.8),0), Mr=.6*(wood+glass+D.concrete*.9*150)*D.pc; put('Tipping over in wind',Mo/1000,Mr/1000,'kip-ft','85 mph on one side, already counted as a wooded site, no snow. The weight of the piers helps hold it down');
  const Me=Cs*(wood+glass+.2*snow*D.roofPlan)*(D.F+2.5); D.hold=Math.max(0,(Math.max(Mo,Me)/(2*D.pc)-.6*(wood+glass)/2)/2);
  // outward push of the roof on a top corner
  const H=wm*Lh/2*(2/3*Lh)/D.rise/Math.SQRT2; D.corner=H;
  D.wt=wood; return {list:out, wt:wood};
}
