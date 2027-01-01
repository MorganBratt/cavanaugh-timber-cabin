// Parametric hybrid cabin: a stick-framed room on an open, braced timber base. Units are feet; x runs across the gable, y along the ridge, z is up. The porch and stair face -y.
// Every piece is a prism: an outline in the (x,z) or (y,z) plane, given a thickness along the other axis.

export const ACTUAL = { // nominal size -> actual inches
  '1x3':[.75,2.5],'1x4':[.75,3.5],'1x6':[.75,5.5],'1x8':[.75,7.25],'1x10':[.75,9.25],'2x2':[1.5,1.5],'2x4':[1.5,3.5],'2x6':[1.5,5.5],'2x6 treated':[1.5,5.5],
  '2x8':[1.5,7.25],'2x10':[1.5,9.25],'2x12':[1.5,11.25],'4x4':[3.5,3.5],'4x6':[3.5,5.5],'4x10':[3.5,9.25],'6x6':[5.5,5.5],'6x6 treated':[5.5,5.5],'8x8':[7.5,7.5]
};
const I = 1/12, PCF = 34; // assumed wood density, lb per cubic foot

export const LAYERS = [
  {id:'footing', who:'Hire out', name:'Footings', step:'Dig past the 12 in frost line and pour a concrete ring with eight short piers on it. Cast in the bolts for the post bases and hold-downs.'},
  {id:'base', who:'You and helpers', name:'Base posts and ring', step:'Stand eight 8x8 posts on the piers. Tie their feet with treated 6x6s, and their tops with a ring of 8x8s that lap at the corners.'},
  {id:'brace', who:'You', name:'Base X-bracing', step:'Fit crossed 4x6s into seven of the eight bays. Each end is cut to sit tight in its corner. These braces alone stop the base swaying, so they go in before any weight above. The eighth bay is the way in.'},
  {id:'beams', who:'You and helpers', name:'Crossing layer, long way', step:'Lay five lines of 4x10 beams along the length. The outer two are pairs, bolted together in place. Their shaped ends run out past the base at both gables.'},
  {id:'joists', who:'You', name:'Crossing layer, short way', step:'Lay 2x10 floor joists across the beams, 16 in apart, with solid blocks between them. The shaped tails stick out along both long sides.'},
  {id:'knee', who:'You', name:'Knee braces', step:'Fit 4x6 braces at 45 degrees from the posts up to the overhanging beams and joists. They stiffen the overhang, but the checks below do not count on them.'},
  {id:'deck', who:'You', name:'Floor', step:'Glue and nail 3/4 in tongue and groove plywood to the joists. The porch gets painted tongue and groove boards over a membrane.'},
  {id:'walls', who:'You and helpers', name:'Upper stud walls', step:'Frame 2x4 walls flat on the floor with 92 5/8 in studs, a length stores sell ready cut, then tip them up. Doubled 2x8 headers span the windows, door and porch.'},
  {id:'sheath', who:'You', name:'Wall plywood', step:'Nail on 1/2 in plywood and wrap it. The solid stretches at the corners brace the cabin, so their width matters.'},
  {id:'roof', who:'You and helpers', name:'Rafters and ties', step:'Prop up a single 2x12 ridge board and set pairs of 2x8 rafters against it, 16 in apart. A 2x6 tie across each pair stops the walls spreading.'},
  {id:'roofing', who:'You and helpers', name:'Roof plywood and shingles', step:'Sheet the roof with 5/8 in plywood, add underlayment, then asphalt shingles.'},
  {id:'skin', who:'You', name:'Siding, windows and trim', step:'Set the windows and doors, run lap siding, then add the trim. The X pattern is flat 1x4 trim.'},
  {id:'stair', who:'You and helpers', name:'Stair and rail', step:'Set the front stair up to the covered porch and fit the railings.'},
  {id:'screen', who:'You', name:'Base boards, optional', step:'Screw eight board panels to the faces of the posts, one of them a gate. They carry nothing, so they can go up later, come off again, or never be built. Clear them with the county first.'}
];

export function build(p = {}) {
  const W = p.W ?? 12, L = p.L ?? 16, J = p.J ?? 2, pitch = p.pitch ?? 12, B = p.B ?? 7.6; // B = top of the base ring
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
  const beamAt=(layer,nom,name,along,c,u0,u1,z)=>beam(layer,nom,name,along,c,u0,u1,z,{mat:'treated'});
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
  const zP=.5, zTie=zP+5.5*I, h8=3.75*I, zRing=B-7.5*I, z1=B, z2=z1+d10, z3=z2+d10, F=z3+.75*I, zT=F+t+92.625*I, zPt=zT+2*t, hz=zT-7.25*I, low=zRing<5;
  const bolt=(layer,along,x,y,z,half)=>hw.push({layer,along,x,y,z,half}); // a round washer on each face

  // ---- base: 8x8 posts, treated ties at the feet, and a ring that laps at the corners
  const px=bw/2-h8, py=bl/2-h8, posts=[[-px,-py],[0,-py],[px,-py],[-px,0],[px,0],[-px,py],[0,py],[px,py]], tb={mat:'timber'};
  posts.forEach(([x,y])=>{ add('footing','Concrete','Pier, 16 x 16 in','x',rect(x-8*I,x+8*I,-.25,zP),y-8*I,y+8*I,'z',zP+.25,{mat:'concrete',sheet:1,vol:16*I*16*I*(zP+.25)}); post('base','8x8','Base post',x,y,zP,zRing,tb); });
  const hl=7.5*I, m=zRing+h8;
  for(const g of [-1,1]){ const e=bl/2, w=bw/2;
    add('base','8x8','Ring beam, long side','y',[[-e,zRing],[e,zRing],[e,m],[e-hl,m],[e-hl,z1],[-e+hl,z1],[-e+hl,m],[-e,m]],g*px-h8,g*px+h8,'y',bl,tb);
    add('base','8x8','Ring beam, end','x',[[-w+hl,zRing],[w-hl,zRing],[w-hl,m],[w,m],[w,z1],[-w,z1],[-w,m],[-w+hl,m]],g*py-h8,g*py+h8,'x',bw,tb); }
  beam('base','8x8','Ring beam, middle','x',0,-px+h8,px-h8,zRing,tb);
  for(const g of [-1,1]){ const x=g*(px-h8); add('base','4x6','Bearing block','x',rect(x-g*t4,x,zRing-1,zRing),-5.5*I/2,5.5*I/2,'z',1,tb); for(const z of [.28,.72]) bolt('base','x',x+g*(h8-t4/2),0,zRing-z,h8+t4/2); } // holds up the middle ring beam

  // crossed braces. Each end is cut to fit the corner it pushes into, so it works by bearing, wood on wood
  const bays=[]; for(const g of [-1,1]){ for(const [a,b] of [[-py,0],[0,py]]) bays.push({pl:'y',g,u0:a+h8,u1:b-h8,f:g*bw/2,gate:g>0&&a===0}); for(const [a,b] of [[-px,0],[0,px]]) bays.push({pl:'x',g,u0:a+h8,u1:b-h8,f:g*bl/2}); }
  const xGeo=w=>{ const H=zRing-zTie, n=Math.hypot(w,H); return {H,len:n,cos:w/n,sin:H/n,a:t6/2*n/H,b:t6/2*n/w}; };
  bays.forEach(({pl,g,u0,u1,f,gate})=>{ if(gate) return; const {a,b}=xGeo(u1-u0);
    beamAt('base','6x6 treated','Foot tie, treated',pl,f-g*(1.9*I+t6/2),u0,u1,zP);
    [1,-1].forEach((up,i)=>{ const A=u0+u1, P=[[u0,zTie],[u0+a,zTie],[u1,zRing-b],[u1,zRing],[u1-a,zRing],[u0,zTie+b]].map(([u,z])=>up>0?[u,z]:[A-u,z]), f0=f-g*(.25*I+i*t4);
      add('brace','4x6','X-brace',pl,P,f0,f0-g*t4,up>0?'d+':'d-',1,{slope:up*(zRing-zTie)/(u1-u0),mat:'timber'}); });
    const c=(u0+u1)/2, zc=(zTie+zRing)/2, q0=f-g*(.25*I+t4); pl==='x'?bolt('brace','y',c,q0,zc,t4):bolt('brace','x',q0,c,zc,t4); });

  // ---- crossing layers
  const xs=[-px,-px/2,0,px/2,px]; // the outer two carry the long walls, so they are pairs
  xs.forEach((x,i)=>{ const n=i%4?1:2, e=L/2+.2, k=Math.round((L+.6)/2); for(let j=0;j<n;j++) carved('beams','4x10',n>1?'Long beam, outer pair':'Long beam, single','y',x+(j-(n-1)/2)*t4,L/2+.65,z1,{mat:'timber'});
    if(n>1) for(let j=0;j<=k;j++) bolt('beams','x',x,-e+j*2*e/k,z1+(j%2?.24:.53),t4); });
  const nj=Math.round(L/(16*I)), ys=[...Array(nj+1)].map((_,i)=>-L/2+t/2+i*(L-t)/nj);
  ys.forEach((y,i)=>{ carved('joists','2x10','Floor joist','x',y,W/2+.6,z2,{mat:'timber'}); if(i===0||i===nj) carved('joists','2x10','Floor joist','x',y+(i?-t:t),W/2+.6,z2,{mat:'timber'}); });
  const jp=[-py,py].filter(y=>Math.min(...ys.map(v=>Math.abs(v-y)))>.14&&Math.abs(Math.abs(y)-L/2+1.5*t)>.14); for(const y of jp) carved('joists','2x10','Joist over a post','x',y,W/2+.6,z2,{mat:'timber'}); // gives the knee braces something to push on
  for(let i=0;i<nj;i++){ const a=ys[i]+t/2+(i===0?t:0), b=ys[i+1]-t/2-(i===nj-1?t:0); for(const g of [-1,1]) for(const x of [W/2-t/2,px]){ const k=jp.find(y=>y>a&&y<b); (k===undefined?[[a,b]]:[[a,k-t/2],[k+t/2,b]]).forEach(([c,d])=>d-c>.05&&beam('joists','2x10','Block between joists','y',g*x,c,d,z2)); }; }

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

  // ---- knee braces from the posts
  { const d=t6*Math.SQRT2, r=Math.min(J-.2,zRing-zP-.6+d10), kn=(pl,u0,g,zs,c)=>add('knee','4x6','Knee brace',pl,[[u0,zs-r],[u0+g*r,zs],[u0+g*(r-d),zs],[u0,zs-r+d]],c-t4/2,c+t4/2,'d+',1,{slope:g,mat:'timber'});
    for(const g of [-1,1]){ for(const y of [-py,0,py]) kn('x',g*bw/2,g,z2,y); for(const x of [-px,0,px]) kn('y',g*bl/2,g,z1,x); } }

  // ---- optional board panels, screwed to the faces of the posts
  bays.forEach(({pl,g,u0,u1,f,gate})=>{ const a=u0-t, b=u1+t, za=.62, zb=zRing+.22, nm=gate?'Gate':'Panel', n=Math.round((b-a+I)/(6.5*I)), w=(b-a+I)/n-I, mid=(a+b)/2, hw=Math.min(.8,(b-a)/4), slot=!gate&&!low;
    for(const z of [za+.15,...(low?[]:[slot?3.25:(za+zb)/2]),...(slot?[5.25]:[]),zb-.45]) add('screen','2x4',nm+' rail',pl,rect(a,b,z,z+t4),f,f+g*t,pl,b-a,{mat:'trim'});
    for(let i=0;i<n;i++){ const c=a+i*(w+I); (slot&&Math.abs(c+w/2-mid)<hw?[[za,3.55],[5.3,zb]]:[[za,zb]]).forEach(([p,r])=>add('screen','1x6',nm+' board',pl,rect(c,c+w,p,r),f+g*t,f+g*(t+.75*I),'z',r-p,{mat:'siding',board:1})); } });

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

  const D={braces,hz,bays,xg:xGeo,posts,px,py,zP,zTie,zRing,boards:!!p.boards,leftR,rightR:rough(right),rearR:rough(rear),fWin,doorR:door,W,L,J,pitch,B,s,q,bw,bl,F,G,OV,GO,PD,pY,xs,ys,z1,z2,z3,zT,zPt,zR,E,xi,ct,dk,yR,dx0,dx1,solid,low,nR,rise:xi*s,discs:[],nWin:wins.length,nRaft:ry.length,
    peak:zb(0)+ct+(dk+.07)*q, eave:zb(E), walls:W*L, gross:(W+2*SD)*(L+2*SD), porch:W/2*PD, inside:(W-2*t4)*(L-2*t4)-(W/2)*PD, roofArea:2*LS*2*yR, roofPlan:4*(E+.05)*yR, clear:zT-F, stairRun:tot};
  // Ring footing 2 ft wide, made as deep as it takes to hold the top-heavy shape down in wind and in an earthquake.
  // Sized with no boards to add weight, but with the wind area and earthquake weight of the boards counted, so they can come and go.
  const all=weight(M), open=weight(M.filter(m=>m.layer!=='screen')); D.wtOpen=open; D.wtAll=all;
  const fwd=2, cx=px, cy=py, perim=2*(2*cx+2*cy), piers=8*16*I*16*I*(zP+.25), Q=quake(M,D), Mo=overturn(D); let dep=1; const hold=(d,k)=>k*(open+(perim*fwd*d+piers)*150)*(cx+fwd/2), shake=d=>.75*(Q.V*(Q.z+d+.25));
  while(dep<4&&(Mo.at(dep)>.92*hold(dep,.6)||shake(dep)>.95*hold(dep,.48))) dep+=.25;
  Object.assign(D,{Q,ringDepth:dep,fwd,cx,perim,concrete:perim*fwd*dep+piers+1.8,Mo:Mo.at(dep),Mr:hold(dep,.6),Me:shake(dep),Mre:hold(dep,.48)});
  const nm=`Ring footing, 24 in wide x ${Math.round(dep*12)} in deep`, ra=-.25-dep, w=fwd, o=v=>({mat:'concrete',sheet:1,vol:v});
  for(const g of [-1,1]){ add('footing','Concrete',nm,'x',rect(g*cx-w/2,g*cx+w/2,ra,-.25),-cy-w/2,cy+w/2,'y',2*cy+w,o((2*cy+w)*w*dep)); add('footing','Concrete',nm,'x',rect(-cx+w/2,cx-w/2,ra,-.25),g*cy-w/2,g*cy+w/2,'x',2*cx-w,o((2*cx-w)*w*dep)); }
  if(!p.boards) for(let i=M.length-1;i>=0;i--) if(M[i].layer==='screen') M.splice(i,1);
  return {members:M, wins, door:{x0:dx0,x1:dx1,z0:F,z1:F+80*I,y:pY-.02}, hw, D};
}

// Wind on the long side: 16 psf (85 mph, allowable stress level) on roof, upper wall and base.
const sail = D => [[(D.L+2*D.GO)*(D.peak-D.eave),(D.peak+D.eave)/2],[D.L*(D.eave-D.z1),(D.eave+D.z1)/2],[D.bl*D.z1,D.z1/2]];
export function overturn(D){ return {at:d=>sail(D).reduce((t,[a,z])=>t+16*a*(z+d+.25),0)}; }

// Earthquake push at allowable stress level: top of the D1 range, a fifth of a 50 psf snow on the roof.
// The code lists no value for a braced timber base like this, so it takes R = 1.5, the lowest one for timber. That is four times the push on plywood walls.
export function quake(M,D,snow=50){ let w=0,mz=0; M.forEach(m=>{ if(m.mat==='concrete') return; const l=lbs(m), z=m.pts.reduce((t,p)=>t+p[1],0)/m.pts.length; w+=l; mz+=l*z; }); const s=.2*snow*D.roofPlan; w+=s; mz+=s*(D.peak+D.eave)/2; return {V:.7*.83/1.5*w, z:mz/w, w}; }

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
  const side=wl*(1+arm/(2*D.px))+floor*(D.J+D.bw/8), gab=q*(D.GO+2)**2/4+110, tip=gab*(D.J+D.bw/8), Ms=side*D.J**2/2+tip*(D.J-.15);
  put('Outer long beams, overhang', Ms*12/(2*S('4x10')), 1000*1.2*1.15,'psi',`A pair of 4x10s, No. 1 grade, carries the cabin corners ${Math.round(D.J*12)} in past the base. Knee braces ignored`);
  const wt=weight(members), A=sail(D), Vw=16*(A[0][0]+A[1][0]+A[2][0]/2), Ve=D.Q.V, V=Math.max(Vw,Ve), xe=D.xg(D.px-7.5*I), ys=D.xg(D.py-7.5*I);
  // one brace of each pair works at a time. The ends have two braced bays each, the right side only one
  const push=V=>Math.max(V/4/xe.cos, V/2/ys.cos), col=len=>{ const Ft=1350*1.1*1.6, Fe=.822*580000/(len*12/3.5)**2, r=Fe/Ft, c=.8, k=(1+r)/(2*c); return Ft*(k-Math.sqrt(k*k-r/c))*3.5*5.5; }, cap=Math.min(col(xe.len),col(ys.len));
  put('X-braces in wind', push(Vw), cap,'lb','85 mph on the long side, with the boards on. The busiest 4x6 takes this push by itself');
  put('X-braces in an earthquake', push(Ve), cap,'lb','Top of the D1 range, with a fifth of the snow on the roof. Uses the lowest code rating for timber, about four times the push used for plywood walls');
  const seat=Math.max(V/4*xe.H/(D.px-7.5*I)/(xe.a*12*3.5), V/2*ys.H/(D.py-7.5*I)/(ys.a*12*3.5)); put('X-brace ends, crushing', seat, 625,'psi','Where the cut end of a brace presses on the foot tie and the ring beam');
  const up=(V,z)=>{ const M=V*(z-D.zP)/2; return Math.max(M/(2*D.px)-.48*D.wtOpen/8, V/2*ys.H/(D.py-7.5*I)-.48*D.wtOpen/8); }, zw=A.reduce((t,[a,z],i)=>t+16*a*(i===2?.5:1)*z,0)/Vw; D.hold=Math.max(up(Vw,zw),up(Ve,D.Q.z));
  put('Post hold-downs', D.hold, 2*5645,'lb','Upward pull at the busiest post foot. Limit is the maker\'s rating for two Simpson HDU5s, one on each side of the post');
  const load=q*D.roofPlan+floor*D.W*D.L+wt*.6, ground=(side*D.L/D.bl+150)/D.fwd+(D.ringDepth+.3)*150; put('Soil under the footing', Math.max(ground,load/(D.perim*D.fwd)), 1500,'psf',`Long side of the ${D.fwd*12} in wide ring, with full snow and a full floor`);
  put('Tipping over in wind', D.Mo/1000, D.Mr/1000,'kip-ft',`85 mph on the long side, already counted as a wooded site, no snow. The ${Math.round(D.ringDepth*12)} in deep concrete ring is the counterweight`);
  put('Tipping over in an earthquake', D.Me/1000, D.Mre/1000,'kip-ft','Same earthquake as above, with the code\'s one-quarter reduction at the soil');
  const roof=A[0][0], over=D.L*(D.eave-D.F)/2, Vu=16*(roof+over);
  const Vx=Vu/2/D.solid.x, Vy=16*(D.W*(D.zPt-D.F)/2+2*D.E*(D.peak-D.eave)/2)/2/D.solid.y, k=Vx>=Vy?'x':'y';
  put('Upper walls racking in wind', Math.max(Vx,Vy), 532,'lb/ft',`85 mph on the ${k==='x'?'long side':'end'}, resisted by ${D.solid[k].toFixed(1)} ft of solid 1/2 in plywood, nails 4 in apart at the edges`);
  return {list:out, wt};
}
