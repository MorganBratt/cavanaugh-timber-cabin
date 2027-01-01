// Parametric stick-framed cabin. Units are feet; x runs across the gable, y along the ridge, z is up. The porch and stair face -y.
// Every piece is a prism: an outline in the (x,z) or (y,z) plane, given a thickness along the other axis.

export const ACTUAL = { // nominal size -> actual inches
  '1x3':[.75,2.5],'1x4':[.75,3.5],'1x6':[.75,5.5],'1x8':[.75,7.25],'1x10':[.75,9.25],'2x2':[1.5,1.5],'2x4':[1.5,3.5],'2x6':[1.5,5.5],'2x6 treated':[1.5,5.5],
  '2x8':[1.5,7.25],'2x10':[1.5,9.25],'2x12':[1.5,11.25],'4x4':[3.5,3.5],'6x6':[5.5,5.5]
};
const I = 1/12, PCF = 34; // assumed wood density, lb per cubic foot

export const LAYERS = [
  {id:'footing', who:'Hire out', name:'Footing and curb', step:'Dig a trench past the 12 in frost line and pour a concrete ring with a low curb on top. Cast in the anchor bolts and the corner hold-down bolts.'},
  {id:'base', who:'You', name:'Base stud walls', step:'Bolt a treated 2x6 sill to the curb, then build four ordinary 2x6 stud walls, studs 16 in apart. Nail them together flat and tip them up.'},
  {id:'basesheath', who:'You', name:'Base plywood', step:'Nail 1/2 in plywood over the studs, nails 4 in apart at the panel edges, and fit the corner hold-downs. This stops the base racking, so it goes on before any weight above.'},
  {id:'beams', who:'You and helpers', name:'Crossing layer, long way', step:'Nail 2x10s together in place to make five long beams. Their shaped ends run out past the base at both gables.'},
  {id:'joists', who:'You', name:'Crossing layer, short way', step:'Lay 2x10 floor joists across the beams, 16 in apart, with solid blocks between them. The shaped tails stick out along both long sides.'},
  {id:'deck', who:'You', name:'Floor', step:'Glue and nail 3/4 in tongue and groove plywood to the joists. The porch gets painted tongue and groove boards over a membrane.'},
  {id:'walls', who:'You and helpers', name:'Upper stud walls', step:'Frame 2x4 walls flat on the floor with 92 5/8 in studs, a length stores sell ready cut, then tip them up. Doubled 2x8 headers span the windows, door and porch.'},
  {id:'sheath', who:'You', name:'Wall plywood', step:'Nail on 1/2 in plywood and wrap it. The solid stretches at the corners brace the cabin, so their width matters.'},
  {id:'roof', who:'You and helpers', name:'Rafters and ties', step:'Prop up a single 2x12 ridge board and set pairs of 2x8 rafters against it, 16 in apart. A 2x6 tie across each pair stops the walls spreading.'},
  {id:'roofing', who:'You and helpers', name:'Roof plywood and shingles', step:'Sheet the roof with 5/8 in plywood, add underlayment, then asphalt shingles.'},
  {id:'skin', who:'You', name:'Siding, windows and trim', step:'Set the windows and doors, run lap siding, then add the trim. The X pattern is flat 1x4 trim.'},
  {id:'knee', who:'You', name:'Base siding and brackets', step:'Cover the base in board and batten, hang its door, then screw 4x4 brackets under the overhang. The brackets are for looks. The checks below do not count on them.'},
  {id:'stair', who:'You and helpers', name:'Stair and rail', step:'Set the front stair up to the covered porch and fit the railings.'}
];

export function build(p = {}) {
  const W = p.W ?? 12, L = p.L ?? 16, J = p.J ?? 2, pitch = p.pitch ?? 12, B = p.B ?? 7.6; // B = top of the base walls
  const s = pitch/12, q = Math.hypot(1, s), OV = 2, GO = 2, PD = 4, M = [], hw = [], wins = [];
  const bw = W-2*J, bl = L-2*J, PL = .5*I, SD = PL+.75*I, t4=3.5*I, t6=5.5*I, d10=9.25*I, t=1.5*I;
  const dim = n => ACTUAL[n].map(v => v*I);
  const add = (layer, nom, name, plane, pts, a, b, axis, len, o={}) => (a>b && ([a,b]=[b,a]),
    M.push({id:M.length, layer, nom, name, plane, pts, a, b, axis, len, mat:'stud', ...o}));
  const rect = (u0,u1,z0,z1) => [[u0,z0],[u1,z0],[u1,z1],[u0,z1]];
  const post = (layer, nom, name, x, y, z0, z1, o) => { const [w,d]=dim(nom); add(layer, nom, name, 'x', rect(x-w/2,x+w/2,z0,z1), y-d/2, y+d/2, 'z', z1-z0, o); };
  const beam = (layer, nom, name, along, c, u0, u1, z, o) => { const [w,d]=dim(nom); add(layer, nom, name, along, rect(u0,u1,z,z+d), c-w/2, c+w/2, along, u1-u0, o); };
  // joist or beam on edge with a shaped tail at both ends
  const carved = (layer, nom, name, along, c, u, z, o) => { const [w,d]=dim(nom), r=.5, e=[];
    for(let i=0;i<=8;i++){ const f=i/8*Math.PI/2; e.push([u-r+r*Math.sin(f), z+d*.58*(1-Math.cos(f))]); }
    add(layer, nom, name, along, [...e,[u,z+d],[-u,z+d],...e.map(([a,b])=>[-a,b]).reverse()], c-w/2, c+w/2, along, 2*u, o); };
  const diag = (layer, nom, name, plane, u0,u1,z0,z1, a, b, up, o) => { const d=dim(nom)[1]; let h=d; for(let i=0;i<8;i++) h = Math.min((z1-z0)*.6, d*Math.hypot(1,(z1-z0-h)/(u1-u0)));
    add(layer, nom, name, plane, up ? [[u0,z0],[u1,z1-h],[u1,z1],[u0,z0+h]] : [[u1,z0],[u1,z0+h],[u0,z1],[u0,z1-h]], a, b, up?'d+':'d-', 1, {slope:(z1-z0-h)/(u1-u0)*(up?1:-1), ...o}); };

  // A stud wall. f = outer face of the studs, g = outward sign. ho = openings [from, to, bottom, top]; bottom<=z0 means a door.
  // zT is the underside of the top plates, which are added separately so they can overlap at corners.
  const wall=(layer,nom,nm,pl,g,f,u0,u1,z0,zT,ho=[],blank=[])=>{ const d=dim(nom)[1], a=f, b=f-g*d;
    const st=(n,u,lo,hi)=>hi-lo>.08&&add(layer,nom,nm+n,pl,rect(u-t/2,u+t/2,lo,hi),a,b,'z',hi-lo), pt=(n,p0,p1,z)=>p1-p0>.05&&add(layer,nom,nm+n,pl,rect(p0,p1,z,z+t),a,b,pl,p1-p0);
    const doors=ho.filter(h=>h[2]<=z0+.01), cut=[u0,...doors.flatMap(h=>[h[0],h[1]]),u1]; for(let i=0;i<cut.length;i+=2) pt('bottom plate',cut[i],cut[i+1],z0);
    const zs=z0+t, us=[u0+t/2,u1-t/2]; for(let u=u0+16*I;u<u1-.2;u+=16*I) us.push(u);
    us.forEach(u=>{ const h=ho.find(h=>u>h[0]-3.2*t&&u<h[1]+3.2*t); if(!h){ st('stud',u,zs,zT); return; } if(u<h[0]-.02||u>h[1]+.02){ if(u===us[0]||u===us[1]) st('stud',u,zs,zT); return; }
      if(h[2]>z0+.2) st('short stud, under window',u,zs,h[2]-t); st('short stud, over header',u,h[3]+7.25*I,zT); });
    ho.forEach(h=>{ for(const k of [0,1]){ const e=k?1:-1, u=h[k]; st('jack stud',u+e*t/2,zs,h[3]); const ku=u+e*1.5*t; if(ku>u0+t&&ku<u1-t) st('stud',ku,zs,zT); }
      if(h[2]>z0+.2) pt('window sill',h[0],h[1],h[2]-t);
      for(const k of [0,1]) { const c=f-g*(t/2+k*(Math.min(d,t4)-t)); beam(layer,'2x8','Header, one of a pair',pl,c,h[0]-t,h[1]+t,h[3]); } }); };
  // flat sheet with holes, n = distance out from the stud face
  const skin=(layer,nom,name,pl,g,f,u0,u1,z0,z1,n0,n1,ho,o)=>{ const cut=[u0,u1,...ho.flatMap(h=>[h[0],h[1]])].filter(u=>u>=u0&&u<=u1).sort((a,b)=>a-b);
    for(let i=0;i<cut.length-1;i++){ const a=cut[i],b=cut[i+1]; if(b-a<.02) continue; const hs=ho.filter(h=>h[0]<=a+.01&&h[1]>=b-.01).sort((x,y)=>x[2]-y[2]); let z=z0; const seg=[]; hs.forEach(h=>{ seg.push([z,h[2]]); z=h[3]; }); seg.push([z,z1]);
      seg.forEach(([c,d])=>d-c>.02&&add(layer,nom,name,pl,rect(a,b,c,d),f+g*n0,f+g*n1,'z',d-c,{sheet:1,...o,area:(b-a)*(d-c),lb:1.5*(b-a)*(d-c)})); } };
  const lap=(name,pl,g,f,u0,u1,zA,zB,ho)=>{ const cuts=new Set([zA,zB]); for(let z=zA+6.5*I;z<zB-.1;z+=6.5*I) cuts.add(z); ho.forEach(h=>{ if(h[2]>zA) cuts.add(h[2]); if(h[3]<zB) cuts.add(h[3]); });
    const c=[...cuts].sort((a,b)=>a-b); for(let i=0;i<c.length-1;i++){ const a=c[i],b=c[i+1]; if(b-a<.03) continue; let seg=[[u0,u1]];
      ho.forEach(h=>{ if(a<h[3]-.01&&b>h[2]+.01) seg=seg.flatMap(([p,r])=>p<h[1]&&r>h[0]?[[p,h[0]],[h[1],r]]:[[p,r]]); });
      seg.forEach(([p,r])=>{ if(r-p>.06) add('skin','1x8',name,pl,rect(p,r,a,b-.014),f+g*PL,f+g*SD,pl,r-p,{mat:'siding',board:1}); }); } };
  const flat=(layer,nom,name,pl,g,f,u0,u1,z0,z1,axis,n0=SD,o={})=>add(layer,nom,name,pl,rect(u0,u1,z0,z1),f+g*n0,f+g*(n0+dim(nom)[0]),axis,axis==='z'?z1-z0:u1-u0,{mat:'trim',board:1,...o});

  // ---- levels
  const zc=8*I, zbT=B-2*t, z1=B, z2=z1+d10, z3=z2+d10, F=z3+.75*I, zT=F+t+92.625*I, zPt=zT+2*t, hz=zT-7.25*I;

  // ---- base: 2x6 walls on a treated sill. The long walls run full length
  for(const g of [-1,1]){ add('base','2x6 treated','Base sill, treated','y',rect(-bl/2,bl/2,zc,zc+t),g*bw/2,g*(bw/2-t6),'y',bl,{mat:'treated'}); add('base','2x6 treated','Base sill, treated','x',rect(-bw/2+t6,bw/2-t6,zc,zc+t),g*bl/2,g*(bl/2-t6),'x',bw-2*t6,{mat:'treated'}); }
  const zs0=zc+t, bh=Math.min(zc+.125+6.7,zbT-7.25*I), bd=[.5,3,zs0,bh], low=bh<5.5; // the way in, on the right side
  const ventZ=low?[1.6,2.7]:[3.7,5.2], vents=[-bl/2+2.83,bl/2-2.83].map(u=>[u-7*I,u+7*I,...ventZ]);
  for(const g of [-1,1]){ wall('base','2x6','Base ','y',g,g*bw/2,-bl/2,bl/2,zs0,zbT,g>0?[bd]:[]); wall('base','2x6','Base ','x',g,g*bl/2,-bw/2+t6,bw/2-t6,zs0,zbT); for(const k of [-1,1]) add('base','2x6','Base stud','x',rect(k*(bw/2-t6-1.5*t)-t/2,k*(bw/2-t6-1.5*t)+t/2,zs0+t,zbT),g*bl/2,g*(bl/2-t6),'z',zbT-zs0-t); // doubled ends, for the hold-downs
    const pl=(a,b,i,ax)=>add('base','2x6','Base top plate',ax,rect(a,b,zbT+i*t,zbT+(i+1)*t),g*(ax==='y'?bw:bl)/2,g*((ax==='y'?bw:bl)/2-t6),ax,b-a);
    pl(-bl/2,bl/2,0,'y'); pl(-bl/2+t6,bl/2-t6,1,'y'); pl(-bw/2+t6,bw/2-t6,0,'x'); pl(-bw/2,bw/2,1,'x');
    skin('basesheath','Plywood','Base plywood, 1/2 in','y',g,g*bw/2,-bl/2,bl/2,zc,B,0,PL,g>0?[bd]:vents,{mat:'ply'}); skin('basesheath','Plywood','Base plywood, 1/2 in','x',g,g*bl/2,-bw/2-PL,bw/2+PL,zc,B,0,PL,[],{mat:'ply'}); }

  // ---- crossing layers
  const nS=3, xs=[-(bw/2-2.75*I),-bw/4,0,bw/4,bw/2-2.75*I]; // the outer two carry the long walls, so they get a third ply
  xs.forEach((x,i)=>{ const n=i%4?2:nS; for(let k=0;k<n;k++) carved('beams','2x10','Long beam layer','y',x+(k-(n-1)/2)*t,L/2+.65,z1,{mat:'timber'}); });
  const nj=Math.round(L/(16*I)), ys=[...Array(nj+1)].map((_,i)=>-L/2+t/2+i*(L-t)/nj);
  ys.forEach((y,i)=>{ carved('joists','2x10','Floor joist','x',y,W/2+.6,z2,{mat:'timber'}); if(i===0||i===nj) carved('joists','2x10','Floor joist','x',y+(i?-t:t),W/2+.6,z2,{mat:'timber'}); });
  for(let i=0;i<nj;i++){ const a=ys[i]+t/2+(i===0?t:0), b=ys[i+1]-t/2-(i===nj-1?t:0); for(const g of [-1,1]) for(const x of [W/2-t/2,bw/2-2.75*I]) beam('joists','2x10','Block between joists','y',g*x,a,b,z2); }

  // ---- floor: plywood inside, tongue and groove boards on the porch
  const pY=-L/2+PD; skin('deck','Floor plywood','Floor plywood, 3/4 in, glued','x',1,pY,-W/2,0,z3,F,0,-PD,[],{mat:'ply'}); M.at(-1).area=W/2*PD; M.at(-1).lb=W/2*PD*2.2;
  add('deck','Floor plywood','Floor plywood, 3/4 in, glued','x',rect(-W/2,W/2,z3,F),pY,L/2,'x',W,{mat:'ply',sheet:1,area:W*(L-PD),lb:W*(L-PD)*2.2});
  { const n=Math.ceil(W/2/(5.2*I)), w=W/2/n; for(let i=0;i<n;i++) add('deck','1x6','Porch floor board','x',rect(i*w,(i+1)*w-.01,z3,F),-L/2,pY,'y',PD,{mat:'porch',board:1}); }

  // ---- upper walls. Solid plywood stretches of 2 ft 4 in or more are what brace the cabin
  const SEG=8.1/3.5, z0w=F+3.5, z1w=F+6.5, dr=F+6.83, pair=(c)=>[[c-2.1,c-.1,z0w,z1w],[c+.1,c+2.1,z0w,z1w]], rough=a=>a.length>1?[[a[0][0],a[1][1],z0w,z1w]]:a; // a pair shares one header
  const fw=W/2-2.35-.75>=2.5?2.5:2, fWin=[[-.72-fw,-.72,z0w,z1w]], rear=pair(0), np=L>=16?2:1, left=np===2?[...pair(-L/2+4.7),...pair(L/2-4.7)]:pair(0), rc=(pY+L/2)/2, right=pair(rc), leftR=np===2?[...rough(left.slice(0,2)),...rough(left.slice(2))]:rough(left);
  const dw=W<12?2.5:34*I, dx1=W/2-t4-.3, dx0=dx1-dw, door=[dx0-.04,dx1+.04,F,dr]; if(W<12) door[1]=dx1+.04;
  const U='walls', w4=(pl,g,f,a,b,ho)=>wall(U,'2x4','Wall ',pl,g,f,a,b,F,zT,ho);
  w4('y',-1,-W/2,-L/2,L/2,leftR); w4('y',1,W/2,pY,L/2,rough(right)); w4('x',1,L/2,-W/2+t4,W/2-t4,rough(rear)); w4('x',-1,-L/2,-W/2+t4,0,fWin); w4('y',1,0,-L/2+t4,pY,[]); w4('x',-1,pY,-t4,W/2-t4,[door]);
  const pc=2.75*I; post(U,'6x6','Porch corner post',W/2-pc,-L/2+pc,F,hz,{mat:'timber'});
  add(U,'2x4','Porch jack stud','x',rect(0,t,F,hz),-L/2,-L/2+t4,'z',hz-F,{mat:'timber'}); add(U,'2x4','Porch jack stud','y',rect(pY-t,pY,F,hz),W/2-t4,W/2,'z',hz-F,{mat:'timber'});
  for(const k of [0,1]){ beam(U,'2x8','Porch header, one of a pair','x',-L/2+t/2+k*2*I,0,W/2,hz,{mat:'timber'}); beam(U,'2x8','Porch header, one of a pair','y',W/2-t/2-k*2*I,-L/2+t4,pY,hz,{mat:'timber'}); }
  for(const g of [-1,1]){ const P=(ax,f,a,b,i,gg=g)=>add(U,'2x4','Top plate',ax,rect(a,b,zT+i*t,zT+(i+1)*t),f,f-gg*t4,ax,b-a);
    P('y',g*W/2,-L/2,L/2,0); P('y',g*W/2,-L/2+t4,L/2-t4,1); P('x',g*L/2,-W/2+t4,W/2-t4,0); P('x',g*L/2,-W/2,W/2,1); if(g>0) for(const i of [0,1]){ P('y',0,-L/2+t4,pY,i,1); P('x',pY,-t4*(1-i),W/2-t4,i,-1); } }
  // porch ceiling
  for(let y=-L/2+t4+.6;y<pY-.2;y+=16*I) beam(U,'2x4','Porch ceiling joist','x',y,0,W/2-t4,zT+2*t-3.5*I-.01);
  { const n=Math.ceil((PD-t4)/(5.2*I)), w=(PD-t4)/n; for(let i=0;i<n;i++) add('skin','1x6','Porch ceiling board','y',rect(-L/2+t4+i*w,-L/2+t4+(i+1)*w-.01,zT-.07,zT-.0075),0.05,W/2-t4,'x',W/2-t4,{mat:'deck',board:1}); }

  // ---- roof
  const xi=W/2-t4, zb=x=>zPt+(xi-Math.abs(x))*s, ct=7.25*I*q, E=W/2+OV, rb=t/2, zR=zb(rb)+ct, rd=pitch>12?11.25:11.25, R='roof', yB=L/2+GO-t/2;
  beam(R,'2x12','Ridge board','y',0,-L/2-GO,L/2+GO,zR-rd*I);
  const ry=[]; { const a=L/2-2, n=Math.round(2*a/(16*I)); for(let i=0;i<=n;i++) ry.push(-a+i*2*a/n); }
  const rafter=(y,g,name,mat)=>add(R,'2x8',name,'x',[[g*rb,zb(rb)],[g*xi,zPt],[g*W/2,zPt],[g*W/2,zb(W/2)],[g*E,zb(E)],[g*E,zb(E)+ct],[g*rb,zb(rb)+ct]],y-t/2,y+t/2,'d+',1,{slope:-g*s,mat});
  const zt0=zPt+xi*s/3, tx=xi-(zt0+5.5*I-ct-zPt)/s-.03, txb=Math.min(tx+5.5*I/s, xi-(zt0-ct-zPt)/s-.03);
  ry.forEach(y=>{ for(const g of [-1,1]) rafter(y,g,'Rafter','timber'); add(R,'2x6','Rafter tie','x',[[-txb,zt0],[txb,zt0],[tx,zt0+5.5*I],[-tx,zt0+5.5*I]],y+(y>0?-t*1.5:t/2),y+(y>0?-t/2:t*1.5),'x',2*txb); });
  const Ls=(E-rb)*q, N=(g,d,n)=>[g*(rb+d/q+n*s/q), zb(rb)+ct-d*s/q+n/q], on=(g,d0,d1,n0,n1)=>[N(g,d0,n0),N(g,d1,n0),N(g,d1,n1),N(g,d0,n1)];
  for(const e of [-1,1]) for(const g of [-1,1]){ rafter(e*yB,g,'Barge rafter','timber'); const y0=e*(L/2-t4), y1=e*L/2, dw=(xi-rb)*q;
    add(R,'2x4','Raked wall plate','x',on(g,.25,(W/2-rb)*q,-5*I,-3.5*I),y0,y1,'d+',1,{slope:-g*s});
    const n=Math.round(Ls/2); for(let i=1;i<=n;i++){ const d=Math.min(.03+i*Ls/n,Ls-t-.05); add(R,'2x4','Lookout','x',on(g,d,d+t,-3.5*I,0),e*(L/2-2)+e*t/2,e*(yB-t/2),'y',GO+2-1.5*t,{mat:'timber'}); }
    for(let x=g<0?16*I:0;x<W/2-.8;x+=16*I){ const c=x, a=Math.max(c-t/2,0), b=c+t/2, zs=x=>Math.min(zb(x)+ct-5*I*q,Math.abs(x)<t?zR-rd*I:1e9); if(c===0&&g<0) continue; const l=c===0?-t/2:a; add(R,'2x4','Gable stud','x',[[g*l,zPt],[g*b,zPt],[g*b,zs(b)-.01],[g*l,zs(Math.abs(l))-.01]],y0,y1,'z',zs(a)-zPt); } }
  // plywood deck and shingles, measured down the slope
  const dk=.625*I, yR=L/2+GO+.06, LS=Ls+.08;
  for(const g of [-1,1]){ add('roofing','Roof plywood','Roof plywood, 5/8 in','x',on(g,-.06,Ls,0,dk),-yR+.06,yR-.06,'y',2*yR,{mat:'ply',sheet:1,area:Ls*2*yR,lb:Ls*2*yR*1.8});
    const nc=Math.round(LS/(5.6*I)), c=LS/nc, nt=Math.round(2*yR/1.05), w=2*yR/nt;
    for(let k=0;k<nc;k++){ const o=(k*.37)%1*w, e=[-yR]; for(let i=0;i<=nt;i++){ const y=-yR+o+i*w; if(y>-yR+.12&&y<yR-.12) e.push(y); } e.push(yR);
      for(let i=0;i<e.length-1;i++) add('roofing','Shingles','Asphalt shingles','x',[N(g,k*c,dk+.004),N(g,(k+1)*c,dk+.004),N(g,(k+1)*c,dk+.05),N(g,k*c,dk+.02)],e[i],e[i+1]-.008,'d+',1,{slope:-g*s,mat:'shingle',sheet:1,board:1,area:c*(e[i+1]-e[i]),lb:c*(e[i+1]-e[i])*2.5}); }
    for(let y=-yR,i=0;y<yR-.1;y+=.47,i++) add('roofing','Shingles','Ridge shingles','x',on(g,-.08,.5,dk+.05,dk+.075+(i%2)*.008),y,Math.min(y+.462,yR),'y',1,{mat:'shingle',sheet:1,board:1,area:0,lb:0});
    for(const e of [-1,1]) add('skin','1x8','Rake board','x',on(g,0,Ls,-.56,dk),e*(L/2+GO),e*(L/2+GO+.0625),'d+',1,{slope:-g*s,mat:'trim',board:1}); }

  // ---- gable skins, and a simple king post ornament at each end
  const zg=x=>zb(x)+ct-.02;
  for(const e of [-1,1]){ const f=e*L/2; for(const g of [-1,1]) add('sheath','Plywood','Gable plywood, 1/2 in','x',[[0,zPt],[g*W/2,zPt],[g*W/2,zg(W/2)],[0,zg(0)]],f,f+e*PL,'z',zg(0)-zPt,{mat:'ply',sheet:1,area:W/2*(zg(0)+zg(W/2)-2*zPt)/2,lb:W/2*(zg(0)+zg(W/2)-2*zPt)*.75});
    for(let z=zPt+.3;z<zg(0)-.1;z+=6.5*I){ const hi=Math.min(z+6.5*I,zg(0)), X=z=>Math.max(.01,Math.min(W/2+SD,xi-(z-.0-ct-zPt)/s)); add('skin','1x8','Gable siding','x',[[-X(z),z],[X(z),z],[X(hi),hi-.014],[-X(hi),hi-.014]],f+e*PL,f+e*SD,'x',2*X(z),{mat:'siding',board:1}); }
    flat('skin','1x10','Band board at the plates','x',e,f,-W/2-SD,W/2+SD,zPt-.47,zPt+.3,'x',PL,{});
    const y0=e*(yB-t/2), y1=y0-e*t, zc0=zb(0)-2.3*s/1, hw0=(zb(0)-zc0)/s; // ornament sits just inside the barge rafters
    add('skin','2x6','Gable ornament, collar','x',[[-hw0-.3,zc0],[hw0+.3,zc0],[hw0-.15,zc0+t6],[-hw0+.15,zc0+t6]],y0,y1,'x',2*hw0+.6,{mat:'timber'}); add('skin','2x6','Gable ornament, post','x',rect(-t6/2,t6/2,zc0-.45,zR-rd*I-.01),y0,y1,'z',zR-rd*I-zc0+.45,{mat:'timber'}); }

  // ---- plywood, siding, windows and trim on the upper walls
  const hF=[0,W/2+.2,F-.1,hz], hR=[-L/2-.2,pY,F-.1,hz], UW=[['y',-1,-W/2,-L/2,L/2,left],['y',1,W/2,-L/2,L/2,[hR,...right]],['x',1,L/2,-W/2-PL,W/2+PL,rear],['x',-1,-L/2,-W/2-PL,W/2+PL,[...fWin,hF]],['y',1,0,-L/2+t4,pY,[]],['x',-1,pY,PL,W/2-t4,[door]]];
  const G=F+3.0, solid={x:1e9,y:1e9}, run=(a,b,ho)=>{ const e=[a,...ho.flatMap(h=>[h[0],h[1]]),b]; let n=0; for(let i=0;i<e.length;i+=2) if(e[i+1]-e[i]>=SEG) n+=e[i+1]-e[i]; return n; }, braces=[];
  solid.x=Math.min(run(-W/2,W/2,rough(rear)), run(-W/2,0,fWin)+run(0,W/2,[door])); solid.y=Math.min(run(-L/2,L/2,leftR), run(pY,L/2,rough(right))+PD);
  [['y',-1,-W/2,-L/2,L/2,leftR],['y',1,W/2,pY,L/2,rough(right)],['x',1,L/2,-W/2,W/2,rough(rear)],['x',-1,-L/2,-W/2,0,fWin],['y',1,0,-L/2,pY,[]],['x',-1,pY,0,W/2,[door]]].forEach(([pl,g,f,a,b,ho])=>{ const e=[a,...ho.flatMap(h=>[h[0],h[1]]),b]; for(let i=0;i<e.length;i+=2) if(e[i+1]-e[i]>=SEG) braces.push({pl,g,f,a:e[i],b:e[i+1]}); });
  UW.forEach(([pl,g,f,a,b,ho],i)=>{ const porch=i>3, zA=F-(porch?0:.0), ext=pl==='y'&&!porch?SD:0, top=porch?zT-.07:zPt-.45;
    skin('sheath','Plywood','Wall plywood, 1/2 in',pl,g,f,a,b,F,zPt,0,PL,ho,{mat:'ply'}); lap(porch?'Porch wall siding':'Lap siding',pl,g,f,porch?a:a-ext,porch?b:b+ext,zA+(porch?0:.3),top,ho);
    const op=ho.filter(h=>h!==hF&&h!==hR), k=porch?.0:SD, lo=i===1?pY:a, hi=i===3?0:b;
    if(!porch){ flat('skin','1x4','Bottom trim',pl,g,f,lo-(i===1?0:ext),hi+(i===3?0:ext),F-.0,F+.3,pl,PL); if(i<2) flat('skin','1x10','Band board at the plates',pl,g,f,a-ext,b+ext,zPt-.45,zPt+.0,pl,PL); // capped by the rafters
      const P0=pl==='y'?0:SD; for(const u of [lo,hi-t4]) flat('skin','1x4','Corner board',pl,g,f,u-(u===a?P0:0)+(0),u+t4+(u!==lo&&u+t4>=b-.01?P0:0),F+.3,u===hi-t4&&i===3?hz:top,'z');
      flat('skin','1x4','Girt trim, under the windows',pl,g,f,lo+t4,hi-t4,G,G+.29,pl); // X panels below
      const A=lo+t4,Z=hi-t4,n=Math.max(2,Math.round((Z-A)/2.75)),w=(Z-A+t4)/n; for(let j=0;j<n;j++){ const u0=A+j*w,u1=u0+w-t4; if(j) flat('skin','1x4','X panel upright',pl,g,f,u0-t4,u0,F+.3,G,'z'); for(const up of [true,false]){ const n0=SD+(up?.0:.0625)*.9; diag('skin','1x4','X panel trim',pl,u0,u1,F+.3,G,f+g*n0,f+g*(n0+.0625),up,{mat:'trim',board:1}); } } }
    op.forEach(h=>{ const D0=h===door; for(const [p,r] of [[h[0]-.22,h[0]+.04],[h[1]-.04,h[1]+.22]]) flat('skin','1x4',D0?'Door casing':'Window casing',pl,g,f,Math.max(p,a),Math.min(r,b),D0?F:h[2]-.1,h[3]+.02,'z'); flat('skin','1x6',D0?'Door head casing':'Window head casing',pl,g,f,h[0]-.26,Math.min(h[1]+.26,b),h[3],h[3]+.4,pl,SD+.01);
      if(!D0){ flat('skin','2x4','Window sill board',pl,g,f,h[0]-.26,h[1]+.26,h[2]-.2,h[2]-.075,pl,SD-.05); wins.push({pl,g,u0:h[0],u1:h[1],z0:h[2],z1:h[3],f:f+g*SD,layer:'skin'}); } }); });

  // ---- base skin: board and batten, vents, door
  for(const [pl,g,f,e,ho] of [['y',-1,-bw/2,bl/2,vents],['y',1,bw/2,bl/2,[bd]],['x',-1,-bl/2,bw/2,[]],['x',1,bl/2,bw/2,[]]]){ const x=pl==='x'?SD:PL, n=Math.round((2*e+2*x)/(9.75*I)), w=(2*e+2*x)/n, zz=[zc-.06,B-.02];
    for(let i=0;i<n;i++) { const a=-e-x+i*w, b=a+w-.03; let seg=[[a,b,...zz]]; const h=ho.find(h=>h[0]<b&&h[1]>a); if(h&&h===bd) seg=[...(a<h[0]?[[a,h[0],...zz]]:[]),[Math.max(a,h[0]),Math.min(b,h[1]),h[3],zz[1]],...(b>h[1]?[[h[1],b,...zz]]:[])];
      seg.forEach(([p,r,c,d])=>r-p>.04&&add('knee','1x10','Base board','' + pl,rect(p,r,c,d),f+g*PL,f+g*SD,'z',d-c,{mat:'siding',board:1}));
      if(i&&!(ho.includes(bd)&&a>bd[0]-.1&&a<bd[1]+.1)) flat('knee','1x3','Batten',pl,g,f,a-1.25*I-.015,a+1.25*I-.015,...zz,'z',SD,{mat:'siding'}); }
    const dummy=pl==='x', vs=dummy?[-bw/4+.1,bw/4-.1].map(u=>[u-7*I,u+7*I,...ventZ]):pl==='y'&&g<0?vents:[]; // small louvers; the ones on the end walls are trim only, so those walls stay solid
    vs.forEach(h=>{ const nm=dummy?'Dummy louver, for looks':'Louver vent'; for(const [p,r] of [[h[0]-.15,h[0]+.1],[h[1]-.1,h[1]+.15]]) flat('knee','1x4',nm+' frame',pl,g,f,p,r,h[2]-.1,h[3]+.1,'z',SD+.0625); for(const z of [h[2]-.25,h[3]+.05]) flat('knee','1x4',nm+' frame',pl,g,f,h[0]-.25,h[1]+.25,z,z+.25,pl,SD+.07);
      const k=Math.round((h[3]-h[2])/.2); for(let i=0;i<k;i++) flat('knee','1x3',nm+' slat',pl,g,f,h[0],h[1],h[2]+.02+i*(h[3]-h[2])/k,h[2]+.02+i*(h[3]-h[2])/k+.16,pl,SD+.015,{mat:'siding'}); });
    if(ho.includes(bd)){ const k=5, v=(bd[1]-bd[0]-.06)/k; for(let i=0;i<k;i++) flat('knee','1x6','Base door board',pl,g,f,bd[0]+.03+i*v,bd[0]+.03+(i+1)*v-.015,bd[2]-.1,bd[3]-.03,'z',.01,{mat:'door'}); for(const z of [bd[2]+.3,bd[3]-.7]) flat('knee','1x6','Base door ledge',pl,g,f,bd[0]+.05,bd[1]-.05,z,z+.4,pl,.01+.0625,{mat:'door'});
      for(const [p,r] of [[bd[0]-.26,bd[0]+.03],[bd[1]-.03,bd[1]+.26]]) flat('knee','1x4','Base door casing',pl,g,f,p,r,zc-.05,bd[3]+.03,'z'); flat('knee','1x4','Base door casing',pl,g,f,bd[0]-.26,bd[1]+.26,bd[3],bd[3]+.29,pl,SD+.01); }
    const P0=pl==='x'?SD+.0625:0; for(const k of [-1,1]) flat('knee','1x6','Base corner board',pl,g,f,k<0?-e-SD-(pl==='x'?.0625:0):e-.38,k<0?-e+.38:e+SD+(pl==='x'?.0625:0),...zz,'z',SD+.0625); }

  // ---- brackets, for looks: 4x4 uprights on the base with 45 degree braces
  { const nf=SD+.0625*2, h4=t4/2; const bracket=(pl,g,f,c,zs)=>{ const u0=f+g*(nf+t4), r=Math.max(.5,J-nf-t4+.1), h=t4*Math.SQRT2; if(J<1) return;
      add('knee','4x4','Bracket upright',pl,rect(Math.min(f+g*nf,u0),Math.max(f+g*nf,u0),zs-r-1.0,zs-.01),c-h4,c+h4,'z',r+1,{mat:'timber'});
      add('knee','4x4','Bracket',pl,[[u0,zs-r],[u0+g*r,zs],[u0+g*(r-h),zs],[u0,zs-r+h]],c-h4,c+h4,'d+',1,{slope:g,mat:'timber'}); };
    for(const g of [-1,1]){ for(const y of [ys.reduce((a,b)=>Math.abs(b+bl/2-.3)<Math.abs(a+bl/2-.3)?b:a),ys.reduce((a,b)=>Math.abs(b)<Math.abs(a)?b:a),ys.reduce((a,b)=>Math.abs(b-bl/2+.3)<Math.abs(a-bl/2+.3)?b:a)]) bracket('x',g,g*bw/2,y,z2); for(const x of [xs[0],0,xs[4]]) bracket('y',g,g*bl/2,x,z1); } }

  // ---- stair: two 2x12 sides with the treads let in between, closed risers, 2x2 balusters under 4 in apart
  const nR=Math.ceil(F/(7.6*I)), r=F/nR, rn=10*I, tot=(nR-1)*rn, k=r/rn, y0=-L/2;
  { const S='stair', x1=W/2-.47, x0=x1-3, d=dim('2x12')[1]*Math.hypot(1,k), zt=u=>F+k*(u+.04)+.12, toe=.45, ut=(toe-F-.12)/k-.04, ub=(d-F-.12)/k-.04;
    for(const x of [x0,x1-t]) add(S,'2x12','Stair side','y',[[y0,zt(0)-d],[y0,F],[y0-.04-.12/k,F],[y0+ut,toe],[y0+ut,0],[y0+ub,0]],x,x+t,'d+',1,{slope:k,mat:'timber'});
    for(let i=1;i<nR;i++) add(S,'2x12','Stair tread','y',rect(y0-i*rn-.04,y0-(i-1)*rn+(i>1?.05:0),F-i*r-t,F-i*r),x0+t,x1-t,'x',3-2*t,{mat:'porch'});
    for(let i=1;i<=nR;i++) add(S,'1x6','Stair riser','y',rect(y0-(i-1)*rn-.04,y0-(i-1)*rn+.02,F-i*r+(i<nR?.01:.1),F-i*r+Math.min(r-t-.01,.46)),x0+t,x1-t,'x',3-2*t,{mat:'trim',board:1});
    add('footing','Concrete','Stair landing pad','x',rect(x0-.25,x1+.25,-.35,.02),y0-tot-.9,y0-tot+.5,'x',3.5,{mat:'concrete',sheet:1,vol:3.5*1.4*.37});
    for(const x of [x0+t/2,x1-t/2]){ const P=[-.35,-tot/2,-tot+.1]; P.forEach(u=>post(S,'4x4','Stair rail post',x,y0+u,F+u*k-.35,F+u*k+2.85,{mat:'timber'}));
      const a=P[2]-.4,b=P[0]+.15; add(S,'2x4','Handrail','y',[[y0+a,F+a*k+2.85],[y0+b,F+b*k+2.85],[y0+b,F+b*k+3.03],[y0+a,F+a*k+3.03]],x-t4/2,x+t4/2,'d+',1,{slope:k,mat:'timber'});
      const n=Math.ceil((P[0]-P[2])/(5.2*I)); for(let i=1;i<n;i++){ const u=P[0]-i*(P[0]-P[2])/n; if(Math.abs(u+tot/2)>.2) post(S,'2x2','Baluster',x,y0+u,Math.min(zt(u),F),F+u*k+2.86,{mat:'timber'}); } }
    const rail=(pl,a,b,c)=>{ if(b-a<.4) return; add(S,'2x6','Porch rail cap',pl,rect(a,b,F+3.38,F+3.5),c-t6/2,c+t6/2,pl,b-a,{mat:'timber'}); beam(S,'2x4','Porch rail',pl,c,a,b,F+3.09,{mat:'timber'}); beam(S,'2x4','Porch rail',pl,c,a,b,F+.25,{mat:'timber'});
      const n=Math.ceil((b-a)/(5.2*I)); for(let i=1;i<n;i++){ const u=a+i*(b-a)/n; pl==='x'?post(S,'2x2','Baluster',u,c,F+.54,F+3.09,{mat:'timber'}):post(S,'2x2','Baluster',c,u,F+.54,F+3.09,{mat:'timber'}); } };
    rail('y',-L/2+t6,pY-t,W/2-pc); const nx=x0-t4/2; post(S,'4x4','Porch newel post',nx,-L/2+pc,F,F+3.38,{mat:'timber'}); rail('x',t,nx-t4/2,-L/2+pc); }

  M.forEach(m=>{ if(m.axis[0]!=='d'||m.sheet) return; const h=Math.hypot(1,m.slope), v=m.pts.map(([u,z])=>(u+z*m.slope)/h); m.len=Math.max(...v)-Math.min(...v); });

  const D={braces,hz,bd,leftR,rightR:rough(right),rearR:rough(rear),fWin,doorR:door,W,L,J,pitch,B,s,q,bw,bl,F,G,OV,GO,PD,pY,xs,ys,nS,z1,z2,z3,zT,zPt,zR,E,xi,ct,dk,yR,dx0,dx1,solid,low,nR,rise:xi*s,discs:[],nWin:wins.length,nRaft:ry.length,
    peak:zb(0)+ct+(dk+.07)*q, eave:zb(E), walls:W*L, gross:(W+2*SD)*(L+2*SD), porch:W/2*PD, inside:(W-2*t4)*(L-2*t4)-(W/2)*PD, roofArea:2*LS*2*yR, roofPlan:4*(E+.05)*yR, clear:zT-F, stairRun:tot};
  // Ring footing 2 ft wide, made as deep as it takes to hold the top-heavy shape down in wind. The 8 in curb sits on it.
  const fwd=2, cx=bw/2-t6/2, cy=bl/2-t6/2, perim=2*(2*cx+2*cy), curb=perim*8*I*(zc+.25); let dep=1; const Mo=overturn(D,-1), hold=d=>.6*(weight(M)+(perim*fwd*d+curb)*150)*(cx+fwd/2);
  while(dep<4&&Mo.at(dep)>.92*hold(dep)) dep+=.25; D.ringDepth=dep; D.fwd=fwd; D.cx=cx; D.perim=perim; D.concrete=perim*fwd*dep+curb+1.8; D.Mo=Mo.at(dep); D.Mr=hold(dep); D.anchors=Math.ceil(perim/4)+4;
  const ring=(nm,w,a,b)=>{ const o=v=>({mat:'concrete',sheet:1,vol:v}); for(const g of [-1,1]){ add('footing','Concrete',nm,'x',rect(g*cx-w/2,g*cx+w/2,a,b),-cy-w/2,cy+w/2,'y',2*cy+w,o((2*cy+w)*w*(b-a))); add('footing','Concrete',nm,'x',rect(-cx+w/2,cx-w/2,a,b),g*cy-w/2,g*cy+w/2,'x',2*cx-w,o((2*cx-w)*w*(b-a))); } };
  ring(`Ring footing, 24 in wide x ${Math.round(dep*12)} in deep`,fwd,-.25-dep,-.25); ring('Curb, 8 in wide',8*I,-.25,zc);
  return {members:M, wins, door:{x0:dx0,x1:dx1,z0:F,z1:F+80*I,y:pY-.02}, hw, D};
}

// Wind on the long side: 16 psf (85 mph, allowable stress level) on roof, upper wall and base.
const sail = D => [[(D.L+2*D.GO)*(D.peak-D.eave),(D.peak+D.eave)/2],[D.L*(D.eave-D.z1),(D.eave+D.z1)/2],[D.bl*D.z1,D.z1/2]];
export function overturn(D){ return {at:d=>sail(D).reduce((t,[a,z])=>t+16*a*(z+d+.25),0)}; }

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

// First-pass hand checks. Douglas fir-larch No. 2, snow load duration 1.15, 1.15 more where members repeat.
export function checks({members,D}, snow=50){
  const S=n=>{const [t,d]=ACTUAL[n];return t*d*d/6}, out=[], put=(name,use,lim,unit,how)=>out.push({name,use,lim,unit,how,r:use/lim});
  const q=snow+15, floor=52, h=D.W/2, sp=16/12, wr=q*sp, rep=1.15*1.15, Fb=850;
  const x=h/3, Mr=Math.max(wr*(h*x-x*x/2), wr*h*h/8);
  put('Rafters, bending', Mr*12/S('2x8'), Fb*1.2*rep,'psi','2x8s 16 in apart, including the extra bend where the tie meets the rafter');
  const T=wr*h*h/(2*D.rise*2/3);
  put('Rafter ties, nails', T, 5*141*1.15,'lb','Pull in each tie as the roof tries to push the walls apart. Five 16d common nails at each end');
  const wl=q*(h+D.OV)+90, arm=D.J-.15, Mj=(wl*arm+floor*D.J**2/2)*sp;
  put('Floor joists, overhang', Mj*12/S('2x10'), Fb*1.1*rep,'psi',`2x10s 16 in apart carry the long wall and roof ${Math.round(D.J*12)} in past the base`);
  const side=wl*(1+arm/(D.bw-.5))+floor*(D.J+D.bw/8), gab=q*(D.GO+2)**2/4+110, tip=gab*(D.J+D.bw/8), Ms=side*D.J**2/2+tip*(D.J-.15);
  put('Outer long beams, overhang', Ms*12/(D.nS*S('2x10')), Fb*1.1*rep,'psi',`Three nailed 2x10s carry the cabin corners ${Math.round(D.J*12)} in past the base. Brackets ignored`);
  const wt=weight(members), load=q*D.roofPlan+floor*D.W*D.L+wt*.6;
  const ground=(side*D.L/D.bl+120)/D.fwd+(D.ringDepth+.3)*150; put('Soil under the footing', Math.max(ground,load/(D.perim*D.fwd)), 1500,'psf',`Long side of the ${D.fwd*12} in wide ring, with full snow and a full floor`);
  put('Tipping over in wind', D.Mo/1000, D.Mr/1000,'kip-ft',`85 mph on the long side, already counted as a wooded site, no snow. The ${Math.round(D.ringDepth*12)} in deep concrete ring is the counterweight`);
  const A=sail(D), roof=A[0][0], up=D.L*(D.eave-D.F)/2, V=16*(roof+up);
  const Vx=V/2/D.solid.x, Vy=16*(D.W*(D.zPt-D.F)/2+2*D.E*(D.peak-D.eave)/2)/2/D.solid.y, k=Vx>=Vy?'x':'y';
  put('Upper walls racking in wind', Math.max(Vx,Vy), 532,'lb/ft',`85 mph on the ${k==='x'?'long side':'end'}, resisted by ${D.solid[k].toFixed(1)} ft of solid 1/2 in plywood, nails 4 in apart at the edges`);
  const Vb=16*(A[0][0]+A[1][0]+A[2][0]/2);
  put('Base walls racking in wind', Vb/2/D.bw, 532,'lb/ft','85 mph on the long side. Both short base walls are solid plywood for this reason');
  const Ve=.7*.83/6.5*(wt+.2*snow*D.roofPlan); put('Base walls racking in an earthquake', Ve/2/D.bw, 380,'lb/ft','Top of the D1 range, with a fifth of the snow on the roof. Ignores the penalty an engineer may apply for walls that do not line up');
  const Mb=A.reduce((t,[a,z])=>t+16*a*Math.max(0,z-.67),0), Th=(Mb/2-.6*wt/2*D.bw/2)/(D.bw-.5); D.hold=Th;
  put('Corner hold-downs', Th, 5645,'lb','Upward pull at a base corner in wind. Limit is the maker\'s rating for a Simpson HDU5, one at each end of each short wall');
  return {list:out, wt};
}
