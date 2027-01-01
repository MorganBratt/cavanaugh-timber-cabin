// Parametric cabin. Units are feet; x runs across the gable, y along the ridge, z is up. The front faces -y.
// Every stick is a prism: an outline in the (x,z) or (y,z) plane, given a thickness along the other axis.

export const ACTUAL = { // nominal size -> actual inches
  '1x6':[.75,5.5],'1x8':[.75,7.25],'1x10':[.75,9.25],'2x2':[1.5,1.5],'2x4':[1.5,3.5],'2x6 T&G':[1.5,5.25],'2x12':[1.5,11.25],
  '3x6':[2.5,5.5],'4x4':[3.5,3.5],'4x6':[3.5,5.5],'4x8':[3.5,7.25],'4x10':[3.5,9.25],'4x12':[3.5,11.25],
  '6x6':[5.5,5.5],'6x8':[5.5,7.5],'8x8':[7.5,7.5],'8x10':[7.5,9.5],'8x12':[7.5,11.5]
};
const I = 1/12, PCF = 34; // assumed wood density, lb per cubic foot

export const LAYERS = [
  {id:'footing', who:'Hire out', name:'Footings',            step:'Dig past the 12 in frost line and pour a ring footing with eight short piers and cast-in hold-downs.'},
  {id:'base', who:'You and helpers',    name:'Base posts and ring', step:'Stand eight 8x8 posts on the piers and tie their tops together with a ring of 8x8s.'},
  {id:'brace', who:'You',   name:'Base X-bracing',      step:'Pin crossed 3x6s into each base bay. One bay stays open as the way in.'},
  {id:'cross1', who:'You and helpers',  name:'Crossing layer, long way', step:'Lay five beams along the length, each a pair of 4x10s bolted together in place. Their shaped ends run out past the base at both gables.'},
  {id:'cross2', who:'You and helpers',  name:'Crossing layer, short way', step:'Lay 6x8s across them, about 2 ft apart. These ends stick out along both long sides.'},
  {id:'knee', who:'You',    name:'Knee braces',         step:'Fit 4x6 braces at 45 degrees from the posts up to the overhanging beams.'},
  {id:'deck', who:'You',    name:'Floor',               step:'Deck the platform in 2x6 tongue and groove. It is also the ceiling you see from below.'},
  {id:'frame', who:'You and helpers',   name:'Upper timber frame',  step:'Raise 6x6 posts about 4 ft apart on sills, then set the long 6x8 plates and the tie beams. Each plate is two pieces joined over a post with a bolted block inside.'},
  {id:'roof', who:'Rent a lift',    name:'Ridge and rafters',   step:'Build the ridge from four 2x12s, lifted one at a time and bolted together, then set pairs of 4x8 rafters on it.'},
  {id:'roofing', who:'You and helpers', name:'Roof boards',         step:'Deck the roof, add a waterproof membrane, then lay three stepped courses of boards.'},
  {id:'infill', who:'You',  name:'Walls and windows',   step:'Fill between the timbers with studs, boards, windows and the X panels.'},
  {id:'screen', who:'You',  name:'Base screen',         step:'Hang spaced boards on the base so it reads as a solid lower floor. Behind them it stays open air.'},
  {id:'stair', who:'You and helpers',   name:'Stair and rail',      step:'Set the front stair up to the covered porch.'}
];

export function build(p = {}) {
  const W = p.W ?? 12, L = p.L ?? 16, J = p.J ?? 2, pitch = p.pitch ?? 12;
  const s = pitch/12, q = Math.hypot(1, s), OV = 2, GO = 3, hw=[]; // eave and gable overhangs
  const bw = W-2*J, bl = L-2*J, M = [];
  const dim = n => ACTUAL[n].map(v => v*I);

  // plane 'x': pts are (x,z), extruded from y=a to y=b.  plane 'y': pts are (y,z), extruded from x=a to x=b.
  const add = (layer, nom, name, plane, pts, a, b, axis, len, o={}) => (a>b && ([a,b]=[b,a]),
    M.push({id:M.length, layer, nom, name, plane, pts, a, b, axis, len, mat:'timber', ...o}));
  const rect = (u0,u1,z0,z1) => [[u0,z0],[u1,z0],[u1,z1],[u0,z1]];
  const post = (layer, nom, name, x, y, z0, z1, o) => { const [t,d]=dim(nom);
    add(layer, nom, name, 'x', rect(x-t/2,x+t/2,z0,z1), y-d/2, y+d/2, 'z', z1-z0, o); };
  // horizontal beam on edge: along 'x' or 'y', centred on c, bottom at z
  const beam = (layer, nom, name, along, c, u0, u1, z, o) => { const [t,d]=dim(nom);
    add(layer, nom, name, along, rect(u0,u1,z,z+d), c-t/2, c+t/2, along, u1-u0, o); };
  // beam with the shaped, corbel-like ends
  const carved = (layer, nom, name, along, c, u, z) => { const [t,d]=dim(nom), r=.62, e=[];
    for (let i=0;i<=8;i++){ const f=i/8*Math.PI/2; e.push([u-r+r*Math.sin(f), z+d*.58*(1-Math.cos(f))]); }
    const pts=[...e,[u,z+d],[-u,z+d],...e.map(([a,b])=>[-a,b]).reverse()];
    add(layer, nom, name, along, pts, c-t/2, c+t/2, along, 2*u); };
  // diagonal between two plumb faces; up=true rises with u
  const diag = (layer, nom, name, plane, u0,u1,z0,z1, a, b, up, o) => { const d=dim(nom)[1];
    let h=d; for(let i=0;i<6;i++) h = d*Math.hypot(1,(z1-z0-h)/(u1-u0));
    const pts = up ? [[u0,z0],[u1,z1-h],[u1,z1],[u0,z0+h]] : [[u1,z0],[u1,z0+h],[u0,z1],[u0,z1-h]];
    add(layer, nom, name, plane, pts, a, b, up?'d+':'d-', Math.hypot(u1-u0, z1-z0), {slope:(z1-z0-h)/(u1-u0)*(up?1:-1), ...o}); };

  // through bolt with a round washer on each face; along = direction the bolt runs
  const bolt=(layer,along,x,y,z,half)=>hw.push({layer,along,x,y,z,half});

  // ---- levels
  const zPier=.5, zRing=7, z1=zRing+7.5*I, z2=z1+9.25*I, z3=z2+7.5*I, F=z3+1.5*I;
  const zSill=F+5.5*I, zPl=zSill+6.5, zPt=zPl+7.5*I;
  const h6=5.5*I/2, h8=7.5*I/2;

  // ---- base
  const px=bw/2-h8, py=bl/2-h8;
  const posts=[[-px,-py],[0,-py],[px,-py],[-px,0],[px,0],[-px,py],[0,py],[px,py]];
  posts.forEach(([x,y])=>{
    add('footing','Concrete','Pier, 12 x 12 in','x',rect(x-.5,x+.5,-.25,zPier),y-.5,y+.5,'z',.75,{mat:'concrete',vol:.75});
    post('base','8x8','Base post',x,y,zPier,zRing);
  });
  for(const x of [-px,px]) beam('base','8x8','Ring beam, long side','y',x,-bl/2,bl/2,zRing);
  for(const y of [-py,0,py]) beam('base','8x8',y?'Ring beam, end':'Ring beam, middle','x',y,-px+h8,px-h8,zRing);

  const X=(layer,nom,name,plane,u0,u1,z0,z1,face,sgn,o)=>{ const t=dim(nom)[0];
    [true,false].forEach((up,i)=>{ const f=face-sgn*i*t; diag(layer,nom,name,plane,u0,u1,z0,z1,Math.min(f,f-sgn*t),Math.max(f,f-sgn*t),up,o); }); };
  const bays=[];
  for(const g of [-1,1]){ for(const [a,b] of [[-py,0],[0,py]]) bays.push(['y',a+h8,b-h8,g*bw/2,g]);
                          for(const [a,b] of [[-px,0],[0,px]]) bays.push(['x',a+h8,b-h8,g*bl/2,g]); }
  bays.forEach(([pl,u0,u1,f,g],i)=>{
    const gate = pl==='x'&&g===1&&u0>0;
    if(!gate) X('brace','3x6','Base X-brace',pl,u0,u1,.75,zRing,f-g*2.4*I,g);
    // spaced boards; a dark slot stands in for a small window
    for(const z of [1.1,6.3]) beam('screen','2x4',gate?'Gate rail':'Screen rail',pl,f-g*1.6*I,u0,u1,z,{mat:'screen'});
    const n=Math.round((u1-u0+1*I)/(6.5*I)), w=(u1-u0+1*I)/n-1*I, mid=(u0+u1)/2, hw=Math.min(.75,(u1-u0)/4);
    for(let k=0;k<n;k++){ const a=u0+k*(w+1*I), c=a+w/2, slot=!gate&&Math.abs(c-mid)<hw;
      const seg=slot?[[.75,3.7],[5.4,6.85]]:[[.75,6.85]];
      seg.forEach(([a0,b0])=>add('screen','1x6',gate?'Gate board':'Screen board',pl,rect(a,a+w,a0,b0),f-g*.8*I,f-g*.05*I,'z',b0-a0,{mat:'screen',board:1})); }
    if(!gate){ for(const z of [3.62,5.3]) beam('screen','2x4','Slot trim',pl,f+g*.4*I,mid-hw-.15,mid+hw+.15,z,{mat:'timber'}); }
  });

  // ---- crossing layers
  const midPly=J>2?3:2; // the middle beam carries the ridge post, so a long overhang needs a third layer
  const xs=[-px,-px/2,0,px/2,px], end=L/2-h6;
  xs.forEach(x=>{ const n4=x===0?midPly:2; for(let i=0;i<n4;i++) carved('cross1','4x10','Long crossing beam, layer','y',x+(i-(n4-1)/2)*3.5*I,L/2+.75,z1);
    const n=Math.round((L+.6)/2), a=L/2+.2; for(let i=0;i<=n;i++) bolt('cross1','x',x,-a+i*2*a/n,z1+(i%2?.24:.53),n4*1.75*I); });
  const ys=[0]; { const n=Math.ceil(py/2.1), m=Math.ceil((end-py)/2.2);
    for(let i=1;i<=n;i++) ys.push(i*py/n,-i*py/n); for(let i=1;i<=m;i++){const y=py+i*(end-py)/m; ys.push(y,-y);} }
  ys.sort((a,b)=>a-b).forEach(y=>carved('cross2','6x8','Short crossing beam','x',y,W/2+.75,z2));

  const knee=(plane,u0,g,zs,c)=>{ const [t,d]=dim('4x6'), r=J-.2, h=d*Math.SQRT2, za=zs-r;
    const pts=[[u0,za],[u0+g*r,zs],[u0+g*(r-h),zs],[u0,za+h]];
    add('knee','4x6','Knee brace',plane,pts,c-t/2,c+t/2,'d+',r*Math.SQRT2,{slope:g}); };
  for(const g of [-1,1]){ for(const y of [-py,0,py]) knee('x',g*bw/2,g,z2,y); for(const x of [-px,0,px]) knee('y',g*bl/2,g,z1,x); }

  // ---- floor
  { const n=Math.ceil(W/(5.25*I)), w=W/n; for(let i=0;i<n;i++)
    add('deck','2x6 T&G','Floor board','x',rect(-W/2+i*w,-W/2+(i+1)*w-.01,z3,F),-L/2,L/2,'y',L,{mat:'deck',board:1}); }

  // ---- upper frame
  const nb=L/4, ey=W/2-h6, yb=[...Array(nb+1)].map((_,i)=>-end+i*2*end/nb), pY=yb[1]; // porch back line
  const gx=[-ey,-ey/2,0,ey/2,ey], U='Upper post';
  for(const g of [-1,1]) yb.forEach(y=>post('frame','6x6',U,g*ey,y,zSill,zPl));
  gx.slice(1,4).forEach(x=>post('frame','6x6',x?U:'Ridge post, lower',x,end,zSill,zPl));
  [gx[1],0].forEach(x=>post('frame','6x6',x?U:'Ridge post, lower',x,-end,zSill,zPl));
  post('frame','6x6',U,0,pY,zSill,zPl);
  beam('frame','6x6','Sill','y',-ey,-L/2,L/2,F); beam('frame','6x6','Sill','y',ey,-L/2,L/2,F);
  beam('frame','6x6','Sill','x',end,-ey+h6,ey-h6,F); beam('frame','6x6','Sill','x',-end,-ey+h6,h6,F);
  beam('frame','6x6','Sill, porch side','y',0,-end+h6,pY+h6,F);
  const dw=34/12, dx0=(ey)/2-dw/2, dx1=dx0+dw; // door
  beam('frame','6x6','Sill, porch back','x',pY,h6,dx0-.292,F); beam('frame','6x6','Sill, porch back','x',pY,dx1+.292,ey-h6,F);
  const ySp=yb[nb-1]; // plates join over this post
  for(const g of [-1,1]){ beam('frame','6x8','Wall plate, long piece','y',g*ey,-L/2-GO,ySp-.005,zPl); beam('frame','6x8','Wall plate, short piece','y',g*ey,ySp+.005,L/2+GO,zPl);
    beam('frame','4x8','Splice block','y',g*(ey-h6-1.75*I),ySp-1.5,ySp+1.5,zPl+.01);
    for(const o of [-1.15,-.45,.45,1.15]) bolt('frame','x',g*(ey-1.75*I),ySp+o,zPl+.31,h6+1.75*I); }
  for(const y of [-end,end]) beam('frame','6x8','Gable tie beam','x',y,-ey+h6,ey-h6,zPl);
  const midT = 0;
  beam('frame','6x8','Tie beam, middle','x',midT,-ey+h6,ey-h6,zPl);
  beam('frame','6x8','Porch header','x',pY,h6,ey-h6,zPl); beam('frame','6x8','Porch header','y',0,-end+h6,pY+h6,zPl);

  // ---- roof
  const xi=W/2-5.5*I, zb=x=>zPt+(xi-Math.abs(x))*s, ct=7.25*I*q, E=W/2+OV, rw=3*I, zR=zb(rw);
  for(let i=0;i<4;i++) beam('roof','2x12','Ridge layer','y',(i-1.5)*1.5*I,-L/2-GO,L/2+GO,zR-11.25*I);
  { const a=L/2+GO-.35, n=Math.round(a); for(let i=0;i<=n;i++) bolt('roof','x',0,-a+i*2*a/n,zR-(i%2?.68:.26),rw); }
  for(const y of [-end,end]){ post('roof','6x6','Ridge post, upper',0,y,zPt,zR-11.25*I);
    for(const g of [-1,1]){ // struts from king post to rafter
      const [t,d]=dim('4x6'), h=d*Math.SQRT2, x0=h6, xe=(zb(0)-zPt-.5+x0)/(1+s), z0=zPt+.5;
      const xt=(zb(0)-z0-h+x0)/(1+s);
      add('roof','4x6','Gable strut','x',[[g*x0,z0],[g*xe,zb(xe)],[g*xt,zb(xt)],[g*x0,z0+h]],y-t/2,y+t/2,'d+',(xe-x0)*Math.SQRT2,{slope:g}); } }
  const rafter=(y,g,name)=>{ const t=dim('4x8')[0];
    add('roof','4x8',name,'x',[[0,zb(0)+ct],[0,zR],[g*rw,zR],[g*xi,zPt],[g*W/2,zPt],[g*W/2,zb(W/2)],[g*E,zb(E)],[g*E,zb(E)+ct]],
      y-t/2,y+t/2,'d+',E*q,{slope:-g*s}); };
  const ry=[-L/2-GO+.15,...yb,L/2+GO-.15];
  ry.forEach((y,i)=>[-1,1].forEach(g=>rafter(y,g,i===0||i===ry.length-1?'Outer rafter':'Rafter')));

  const dk=1.5*I, Ls=E*q, yR=L/2+GO+.1; // along-slope strips
  const on=(g,d0,d1,n0,n1)=>{ // d down the slope from the peak, n off the rafter tops
    const P=(d,n)=>[g*(d/q+n*s/q), zb(0)+ct-d*s/q+n/q]; return [P(d0,n0),P(d1,n0),P(d1,n1),P(d0,n1)]; };
  { const n=Math.ceil(Ls/(5.25*I)), w=Ls/n; for(const g of [-1,1]) for(let i=0;i<n;i++)
      add('roofing','2x6 T&G','Roof deck board','x',on(g,i*w,(i+1)*w-.01,0,dk),-yR,yR,'y',2*yR,{mat:'deck',board:1}); }
  { const n=Math.round(2*yR/.8), w=2*yR/n, c=(Ls+.25)/3; for(const g of [-1,1]) for(let k=0;k<3;k++) for(let i=0;i<n;i++){
      const lift=dk+.03+(2-k)*.085+(i%2)*.022, a=k*c-(k?.35:0), b=(k+1)*c+((i*7+k*5)%4)*.018;
      add('roofing','1x10','Roof board','x',on(g,Math.max(a,0),b,lift,lift+.0625),-yR+i*w,-yR+(i+1)*w-.012,'d+',b-Math.max(a,0),{mat:'roof',board:1,slope:-g*s}); }
    for(const g of [-1,1]) add('roofing','1x8','Ridge cap','x',on(g,-.02,.58,dk+.29,dk+.35),-yR,yR,'y',2*yR,{mat:'roof',board:1}); }

  // ---- wall infill. face = outer face, g = outward sign
  const boards=(pl,u0,u1,zA,zB,f,g,holes=[],nm='Siding board')=>{ const cuts=new Set([zA,zB]);
    for(let z=zA+7.0*I;z<zB-.1;z+=7.0*I) cuts.add(z); holes.forEach(h=>{cuts.add(h[2]);cuts.add(h[3]);});
    const c=[...cuts].filter(z=>z>=zA&&z<=zB).sort((a,b)=>a-b);
    for(let i=0;i<c.length-1;i++){ const a=c[i],b=c[i+1]; if(b-a<.05) continue; let seg=[[u0,u1]];
      holes.forEach(h=>{ if(a<h[3]-.01&&b>h[2]+.01) seg=seg.flatMap(([p,r])=>[[p,h[0]],[h[1],r]]); });
      seg.forEach(([p,r])=>{ if(r-p>.06) add('infill','1x8',nm,pl,rect(p,r,a,b-.012),Math.min(f,f-g*.0625),Math.max(f,f-g*.0625),pl,r-p,{mat:'siding',board:1}); }); } };
  const wins=[]; const G=F+3; let nWin=0;
  const bay=(pl,u0,u1,face,g,win=true)=>{ const f=face-g*1.5*I, mid=(u0+u1)/2, ww=[2.5,2,1.5].find(v=>v<=u1-u0-.3), z0=G+.4583, zt=z0+3; // stock 30, 24 or 18 in x 36 in
    beam('infill','4x6','Girt',pl,face-g*(1.75*I+.02),u0,u1,G);
    X('infill','2x4','X panel',pl,u0,u1,zSill,G,face-g*.02,g,{});
    boards(pl,u0,u1,zSill,G,face-g*3.1*I,g);
    const sf=f-g*(.0625+1.75*I); // stud centre
    const st=win?[mid-ww/2-.07,mid+ww/2+.07]:[u0+(u1-u0)/3,u0+2*(u1-u0)/3];
    st.forEach(u=>add('infill','2x4','Stud','y'===pl?'y':'x',rect(u-.0625,u+.0625,G+.4583,zPl),sf-.145,sf+.145,'z',zPl-G-.4583,{mat:'stud'}));
    if(win){ boards(pl,u0,u1,z0,zPl,f,g,[[mid-ww/2,mid+ww/2,z0,zt]]); wins.push({pl,u0:mid-ww/2,u1:mid+ww/2,z0,z1:zt,f,g}); nWin++;
      beam('infill','2x4','Window head',pl,sf,mid-ww/2,mid+ww/2,zt,{mat:'stud'}); }
    else boards(pl,u0,u1,z0,zPl,f,g); };
  for(let i=0;i<nb;i++){ bay('y',yb[i]+h6,yb[i+1]-h6,-W/2,-1); if(i) bay('y',yb[i]+h6,yb[i+1]-h6,W/2,1); }
  for(let i=0;i<4;i++) bay('x',gx[i]+h6,gx[i+1]-h6,L/2,1,i===1||i===2);
  for(let i=0;i<2;i++) bay('x',gx[i]+h6,gx[i+1]-h6,-L/2,-1);
  bay('y',-end+h6,pY-h6,h6,1,false);
  { const f=pY-h6; boards('x',h6,ey-h6,zSill,zPl,f+1.5*I,-1,[[dx0-.3,dx1+.3,zSill,F+6.75]]);
    for(const x of [dx0-.146,dx1+.146]) add('infill','4x6','Door jamb','x',rect(x-.146,x+.146,F,zPl),pY-.229,pY+.229,'z',zPl-F,{}); }
  const door={x0:dx0,x1:dx1,z0:F,z1:F+6.7,y:pY-.05};
  // gable triangles
  for(const g of [-1,1]){ const n=Math.ceil(2*xi/.6), w=2*xi/n; for(let i=0;i<n;i++){ const a=-xi+i*w, b=a+w-.015; if(Math.abs((a+b)/2)<h6-.05) continue;
      const pts=a<0&&b>0?[[a,zPt],[b,zPt],[b,zb(b)],[0,zb(0)],[a,zb(a)]]:[[a,zPt],[b,zPt],[b,zb(b)],[a,zb(a)]];
      const f=g*(L/2-3.6*I); const len=Math.max(zb(a),zb(b))-zPt; if(len>.1)
      add('infill','1x8','Gable board','x',pts,Math.min(f,f-g*.0625),Math.max(f,f-g*.0625),'z',len,{mat:'siding',board:1}); } }

  // ---- stair and porch rail
  { const clear=o=>[W/2-o-3,W/2-o-3.5*I].every(a=>xs.every(x=>a>x+h8||a+3.5*I<x-h8)), off=[.4,.1,.25,0,.55].find(clear)??.4, x1=W/2-off, x0=x1-3, nR=Math.round(F/(7.4*I)), r=F/nR, run=10*I, tot=(nR-1)*run, y0=-L/2, k=r/run, d=dim('4x12')[1]*Math.hypot(1,k), t=3.5*I;
    const zt=u=>F+k*(u+.04)+.18, u1=-.04-.16/k, toe=.45, ut=(toe-F-.18)/k-.04, ub=(d-F-.18)/k-.04; // top edge runs just above the tread noses
    for(const x of [x0,x1-t]) add('stair','4x12','Stair stringer','y',[[y0,zt(0)-d],[y0,F+.02],[y0+u1,F+.02],[y0+ut,toe],[y0+ut,0],[y0+ub,0]],x,x+t,'d+',1,{slope:k});
    for(let i=1;i<nR;i++) add('stair','2x12','Stair tread','y',rect(y0-i*run-.04,y0-(i-1)*run+(i>1?.05:0),F-i*r-1.5*I,F-i*r),x0+t,x1-t,'x',3-2*t,{mat:'deck'});
    for(const x of [x0+t/2,x1-t/2]){ const P=[[-.35,0],[-tot/2,1],[-tot+.1,2]].map(([u])=>[y0+u,F+u*k]);
      P.forEach(([y,z])=>post('stair','4x4','Stair rail post',x,y,z-.35,z+2.85));
      const a=P[2],b=P[0]; add('stair','2x4','Handrail','y',[[a[0]-.4,a[1]+2.85-.4*k],[b[0]+.2,b[1]+2.85+.2*k],[b[0]+.2,b[1]+3.0+.2*k],[a[0]-.4,a[1]+3.0-.4*k]],x-3.5*I/2,x+3.5*I/2,'d+',Math.hypot(b[0]-a[0]+.6,b[1]-a[1]+.6*k),{slope:k});
      // balusters with gaps under 4 in
      const nB=Math.ceil((P[0][0]-P[2][0])/(5.2*I)); for(let i=1;i<nB;i++){ const u=P[0][0]-y0-i*(P[0][0]-P[2][0])/nB; if(Math.abs(u+tot/2)<.2) continue;
        post('stair','2x2','Stair baluster',x,y0+u,Math.min(zt(u),F+.02),F+u*k+2.86); } }
    for(let i=1;i<=nR;i++) beam('stair','2x4','Riser bar','x',y0-(i-1)*run-.04,x0+t,x1-t,F-i*r+.13,{mat:'deck'}); // closes the open risers
    const rail=(pl,u0,u1,c,g)=>{ if(u1-u0<.5) return; beam('stair','4x4','Porch top rail',pl,c,u0,u1,F+3.21); beam('stair','2x4','Porch bottom rail',pl,c,u0,u1,zSill+.01);
      X('stair','2x4','Porch X panel',pl,u0,u1,zSill+.19,F+3.21,c+g*1.75*I,g,{});
      const n=Math.ceil((u1-u0)/(5.6*I)), w=(u1-u0)/n; for(let i=0;i<n;i++) add('stair','1x6','Porch rail board',pl,rect(u0+i*w,u0+(i+1)*w-.012,zSill+.01,F+3.21),c-g*1.4*I,c-g*2.2*I,'z',F+3.2-zSill,{mat:'siding',board:1}); };
    rail('y',-end+h6,pY-h6,ey,1); if(x0-h6>.9) { rail('x',h6,x0-.15,-end,-1); post('stair','4x4','Porch rail post',x0-.15+.146,-end,F,F+3.5); }
  }

  M.forEach(m=>{ if(m.axis[0]!=='d') return; const h=Math.hypot(1,m.slope), t=m.pts.map(([u,z])=>(u+z*m.slope)/h); m.len=Math.max(...t)-Math.min(...t); });

  const D={xs,ys,yb,gx,ySp,dx0,dx1,zPl,zSill,zR,rw,ct,h6,h8,yR,dk,W,L,J,midPly,pitch,bw,bl,F,G,zPt,zRing,z1,z2,z3,E,GO,OV,q,s,peak:zb(0)+ct+(dk+.35)*q,eave:zb(E),px,py,end,ey,pY,
    gross:W*L, base:bw*bl, porch:(W/2)*(pY+L/2), clear:zPl-F, stairRun:Math.round(F/(7.4*I)-1)*10*I, nWin,
    roofArea:2*Ls*2*yR, crossGap:Math.max(...ys.slice(1).map((y,i)=>y-ys[i]))};
  D.inside=D.gross-D.porch;
  // A ring footing 2 ft wide, made as deep as it must be to hold the top-heavy shape down in wind.
  const perim=2*(2*px+2*py); let dep=1.5; const wind=overturn(M,D);
  while(dep<4 && wind.Mo > .92*wind.hold(perim*2*dep*150)) dep+=.5;
  D.ringDepth=dep; D.concrete=perim*2*dep+8*.75; D.Mo=wind.Mo; D.Mr=wind.hold(perim*2*dep*150);
  const top=-.25, nm=`Ring footing, 24 in wide x ${dep*12} in deep`, w1=1;
  for(const g of [-1,1]){ add('footing','Concrete',nm,'x',rect(g*px-w1,g*px+w1,top-dep,top),-py-w1,py+w1,'y',2*py+2,{mat:'concrete',vol:(2*py+2)*2*dep});
    add('footing','Concrete',nm,'x',rect(-px+w1,px-w1,top-dep,top),g*py-w1,g*py+w1,'x',2*px-2,{mat:'concrete',vol:(2*px-2)*2*dep}); }
  return {members:M, wins, door, hw, D};
}

// Wind on the long side: 16 psf (85 mph, allowable stress level) on wall, roof and base, tipping about the footing's outer edge.
export function overturn(ms,D){ const rise=D.peak-D.eave;
  const area=[[(D.L+2*D.GO)*rise,D.eave+rise/2],[D.L*(D.eave-D.z1),(D.eave+D.z1)/2],[D.bl*D.z1,D.z1/2]];
  const depth=1.5; return {Mo:area.reduce((t,[a,z])=>t+16*a*(z+depth),0), hold:conc=>.6*(weight(ms)*1.08+conc)*(D.px+1)}; }

export const volume = m => { if(m.vol) return m.vol; let a=0; const p=m.pts; for(let i=0;i<p.length;i++){const [x,y]=p[i],[u,v]=p[(i+1)%p.length];a+=x*v-u*y;} return Math.abs(a/2)*(m.b-m.a); };
export const weight = ms => ms.filter(m=>m.nom!=='Concrete').reduce((t,m)=>t+volume(m)*PCF,0);
export const nominalBF = (nom,ft) => { const [a,b]=nom.split(' ')[0].split('x').map(Number); return a*b/12*ft; };

// Pack cut lengths into even stock lengths (first fit, longest first).
export function takeoff(ms){
  const by={}; ms.forEach(m=>{ if(m.nom!=='Concrete') (by[m.nom]??=[]).push(m); });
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

// First-pass hand checks. Douglas fir-larch No.1 values, snow load duration 1.15.
export function checks({members,D}, snow=50){
  const S=n=>{const [t,d]=ACTUAL[n];return t*d*d/6}, In=n=>{const [t,d]=ACTUAL[n];return t*d**3/12};
  const DL=15,q=snow+DL,floor=52, sp=(2*D.end)/(D.L/4), out=[];
  const put=(name,use,lim,unit,how)=>out.push({name,use,lim,unit,how,r:use/lim});
  const wr=q*sp, h=D.W/2;
  put('Rafters, bending', wr*h*h/8*12/S('4x8'), 1000*1.3*1.15, 'psi', `4x8s ${sp.toFixed(1)} ft apart, spanning ${h} ft on the flat`);
  const R=h/2*2, wR=q*R; // plf on the ridge
  put('Ridge beam, bending', Math.max(wR*(2*D.end)**2/8 - wR*D.GO**2/2, wR*D.GO**2/2)*12/(4*S('2x12')), 1000*1.15,'psi',`Four bolted 2x12s, clear span of ${(2*D.end).toFixed(1)} ft between the gables`);
  put('Ridge beam, sag', 5*wR/12*(2*D.end*12)**4/(384*1.7e6*4*In('2x12')), 2*D.end*12/240,'in','Limit is span / 240');
  const wall=q*(h/2+D.OV)+90, arm=D.J-.2;
  put('Short crossing beams, overhang', (wall*D.crossGap*arm+floor*D.crossGap*D.J**2/2)*12/S('6x8'),1200*1.15,'psi','Each 6x8 carries its share of the long wall and eave');
  const P=wR*(D.L/2+D.GO)+500, ar=D.end-D.py;
  put('Middle long beam, overhang', P*ar*12/(D.midPly*S('4x10')),1000*1.2*1.15,'psi',`${D.midPly} bolted 4x10s. Ridge post drops about ${(Math.round(P/100)/10).toFixed(1)} kips past the base, knee brace ignored`);
  const wt=weight(members)*1.08, back=2*D.py;
  const mid=P*(1+ar/back*1)+floor*D.J*D.px, edge=(wall*1.5+floor*3)*(D.py/2+D.J), side=(wall*1.5+floor*3)*D.py+floor*D.px*D.py/2;
  const post=Math.max(mid,edge,side)+600;
  put('Busiest base post, soil below', (post+D.py*2*D.ringDepth*150)/(D.py*2),1500,'psf','Post load spread along one bay of the 24 in ring footing');
  put('Tipping over in wind', D.Mo/1000, D.Mr/1000,'kip-ft',`85 mph on the long side, already counted as a wooded site, no snow. The ${D.ringDepth*12} in deep concrete ring is the counterweight`);
  return {list:out, wt, post, P};
}
