// Parametric dzong-style cabin. Units are feet; x runs across the gable, y along the ridge, z is up. The front door faces -y.
// Every piece is a prism: an outline in the (x,z) or (y,z) plane, given a thickness along the other axis.

export const ACTUAL = { // nominal size -> actual inches
  '1x8':[.75,7.25],'2x2':[1.5,1.5],'2x4':[1.5,3.5],'2x6':[1.5,5.5],'2x6 T&G':[1.5,5.25],'2x8':[1.5,7.25],'2x10':[1.5,9.25],
  '4x4':[3.5,3.5],'4x6':[3.5,5.5],'4x8':[3.5,7.25],'4x10':[3.5,9.25],'6x6':[5.5,5.5]
};
const I = 1/12, PCF = 34; // assumed wood density, lb per cubic foot

export const LAYERS = [
  {id:'footing', who:'You and helpers', name:'Pads and piers', step:'Dig twelve small pits past the 12 in frost line. Pour a square pad and a short pier in each, with a post anchor cast in the top.'},
  {id:'base', who:'You and helpers', name:'Floor frame', step:'Set treated 4x10s on the piers, hang 2x10 joists between them, and lay a 2x6 tongue and groove floor.'},
  {id:'frame', who:'You and helpers', name:'Posts and plates', step:'Stand twelve 6x6 posts over the piers. Cap all four walls with plates made of two 4x8 layers, with the joints on the long walls staggered over posts.'},
  {id:'walls', who:'You', name:'Stud walls and plywood', step:'Fill between the posts with ordinary 2x6 stud walls and nail on plywood. This is what stops the building racking in wind or an earthquake, so it goes on before the heavy roof.'},
  {id:'cross', who:'Rent a lift', name:'Crossing beams', step:'Set four big beams across the plates, each a pair of 4x10s bolted together up there. Their shaped ends reach out to carry the eaves.'},
  {id:'knee', who:'You', name:'Brackets', step:'Bolt 4x6 brackets from the walls up to the ends of the crossing beams. The checks below do not count on them.'},
  {id:'ridge', who:'You and helpers', name:'Ridge and eave beams', step:'Stand a short king post on each crossing beam. Build the ridge and the two eave beams from layers light enough to lift one at a time.'},
  {id:'rafter', who:'You and helpers', name:'Rafters', step:'Lay 4x6 rafters about 2 ft apart from ridge to eave. They stay in view from below.'},
  {id:'roofing', who:'You and helpers', name:'Roof deck and metal', step:'Deck with 2x6 tongue and groove, then membrane and standing seam metal. Wood shakes are at their limit on a slope this low.'},
  {id:'band', who:'You', name:'Lattice band', step:'Close the gap under the roof with timber lattice. X-braces pass roof loads down to the walls, and clear panels behind keep the weather out.'},
  {id:'rabsel', who:'You', name:'Window bay', step:'Build the rabsel, the projecting timber window of a dzong. It rides on joist ends that stick out through the wall, with a window seat inside.'},
  {id:'skin', who:'You', name:'White base, red band, trim', step:'Screw tapered wedges to the lower wall and stucco over them to get the sloping base. Above, nail up boards stained iron oxide red, then set windows, door and stepped trim.'},
  {id:'steps', who:'You and helpers', name:'Stone steps', step:'Set two stone steps on gravel at the door. There is no deck and no stair to frame.'}
];

export function build(p = {}) {
  const W = p.W ?? 12, L = p.L ?? 15.5, O = p.O ?? 4, pitch = p.pitch ?? 3; // W and L are the widest outside size, at the foot of the sloping base
  const s = pitch/12, q = Math.hypot(1, s), B = 4*I, PL=.5*I, M = [], hw = [], wins = [], discs=[];
  const dim = n => ACTUAL[n].map(v => v*I);
  const add = (layer, nom, name, plane, pts, a, b, axis, len, o={}) => (a>b && ([a,b]=[b,a]),
    M.push({id:M.length, layer, nom, name, plane, pts, a, b, axis:axis==='n'?(plane==='x'?'y':'x'):axis, len, mat:'timber', ...o}));
  const rect = (u0,u1,z0,z1) => [[u0,z0],[u1,z0],[u1,z1],[u0,z1]];
  const post = (layer, nom, name, x, y, z0, z1, o) => { const [t,d]=dim(nom); add(layer, nom, name, 'x', rect(x-t/2,x+t/2,z0,z1), y-d/2, y+d/2, 'z', z1-z0, o); };
  const beam = (layer, nom, name, along, c, u0, u1, z, o) => { const [t,d]=dim(nom); add(layer, nom, name, along, rect(u0,u1,z,z+d), c-t/2, c+t/2, along, u1-u0, o); };
  // beam on edge with a cloud-shaped end at either or both ends
  const carved = (layer, nom, name, along, c, u0, u1, z, e0=true, e1=true, o) => { const [t,d]=dim(nom), r=Math.min(.75,d*.95), e=[];
    for(let i=0;i<=6;i++){ const f=i/6*Math.PI/2; e.push([-r+r*.5*Math.sin(f), d*.34*(1-Math.cos(f))]); } for(let i=1;i<=6;i++){ const f=i/6*Math.PI/2; e.push([-r*.5+r*.5*Math.sin(f), d*.34+d*.3*(1-Math.cos(f))]); }
    const pts=[...(e1?e.map(([a,b])=>[u1+a,z+b]):[[u1,z]]),[u1,z+d],[u0,z+d],...(e0?e.map(([a,b])=>[u0-a,z+b]).reverse():[[u0,z]])];
    add(layer, nom, name, along, pts, c-t/2, c+t/2, along, u1-u0, o); };
  const diag = (layer, nom, name, plane, u0,u1,z0,z1, a, b, up, o) => { const d=dim(nom)[1]; let h=d; for(let i=0;i<8;i++) h = Math.min((z1-z0)*.6, d*Math.hypot(1,(z1-z0-h)/(u1-u0)));
    const pts = up ? [[u0,z0],[u1,z1-h],[u1,z1],[u0,z0+h]] : [[u1,z0],[u1,z0+h],[u0,z1],[u0,z1-h]];
    add(layer, nom, name, plane, pts, a, b, up?'d+':'d-', 1, {slope:(z1-z0-h)/(u1-u0)*(up?1:-1), ...o}); };
  const X=(layer,nom,name,pl,u0,u1,z0,z1,c,o)=>{ const t=dim(nom)[0]; diag(layer,nom,name,pl,u0,u1,z0,z1,c-t,c,true,o); diag(layer,nom,name,pl,u0,u1,z0,z1,c,c+t,false,o); };
  const bolt=(layer,along,x,y,z,half)=>hw.push({layer,along,x,y,z,half});
  // 45 degree brace from a vertical face at u0 up to a level zs, reaching r out in direction g
  const knee=(layer,nom,name,plane,u0,g,zs,r,c)=>{ const [t,d]=dim(nom), h=d*Math.SQRT2; add(layer,nom,name,plane,[[u0,zs-r],[u0+g*r,zs],[u0+g*(r-h),zs],[u0,zs-r+h]],c-t/2,c+t/2,'d+',1,{slope:g}); };

  // ---- levels and lines
  const Fx=W/2-B, Fy=L/2-B, h6=5.5*I/2, h4=3.5*I/2, ex=Fx-h6, ey=Fy-h6, m=Math.min(2.8,.39*ey), ys=[-ey,-m,m,ey], gx=1.9; // frame faces, post centres
  const zP=8*I, zG=zP+9.25*I, F=zG+1.5*I, zPl=F+7.5, zC0=zPl+7.25*I, zC=zC0+9.25*I;
  const xo=Fx+O-1, E=Fx+O, Y=Fy+O, rw=3.5*I, zE=zC+9.25*I, zb=x=>zE+(xo-Math.abs(x))*s, zR=zb(rw), ct=5.5*I*q;
  const spots=[]; for(const g of [-1,1]){ ys.forEach(y=>spots.push([g*ex,y])); for(const e of [-1,1]) spots.push([g*gx,e*ey]); }

  // ---- floor frame
  for(const g of [-1,1]){ beam('base','4x10','Side girder, treated','y',g*(Fx-h4),-Fy,Fy,zP,{mat:'treated'}); beam('base','4x10','End girder, treated','x',g*(Fy-h4),-Fx+2*h4,Fx-2*h4,zP,{mat:'treated'}); }
  { const a=Fy-2*h4, n=Math.ceil(2*a/(16*I)); for(let i=1;i<n;i++) beam('base','2x10','Floor joist','x',-a+i*2*a/n,-Fx+2*h4,Fx-2*h4,zP,{mat:'treated'}); }
  { const n=Math.ceil(2*Fx/(5.25*I)), w=2*Fx/n; for(let i=0;i<n;i++) add('base','2x6 T&G','Floor board','x',rect(-Fx+i*w,-Fx+(i+1)*w-.01,zG,F),-Fy,Fy,'y',2*Fy,{mat:'deck',board:1}); }

  // ---- posts, and long beams in two layers whose joints land on different posts
  spots.forEach(([x,y])=>post('frame','6x6','Post',x,y,zG,zPl));
  const duo=(layer,nom,name,x,end,z,shaped=true)=>{ const t=dim(nom)[0], d=dim(nom)[1];
    [[-1,-m],[1,m]].forEach(([k,j])=>{ const c=x+k*t/2; carved(layer,nom,name+' layer','y',c,-end,j-.005,z,shaped,false); carved(layer,nom,name+' layer','y',c,j+.005,end,z,false,shaped); });
    const n=Math.round(2*end/2), a=end-.95; for(let i=0;i<=n;i++) bolt(layer,'x',x,-a+i*2*a/n,z+d*(i%2?.3:.7),t); };
  for(const g of [-1,1]) duo('frame','4x8','Wall plate',g*ex,Fy+1.6,zPl);
  for(const e of [-1,1]){ for(const k of [-1,1]) beam('frame','4x8','End wall plate layer','x',e*ey+k*1.75*I,-ex+3.5*I,ex-3.5*I,zPl); for(let i=0;i<5;i++) bolt('frame','y',-4*(ex/5.44)+i*2*(ex/5.44),e*ey,zPl+(i%2?.18:.42),3.5*I); }

  // ---- crossing beams, brackets
  const CL=xo+.6;
  ys.forEach(y=>{ for(const k of [-1,1]) carved('cross','4x10','Crossing beam layer','x',y+k*1.75*I,-CL,CL,zC0); for(let i=0;i<8;i++) bolt('cross','y',-CL+1+i*(2*CL-2)/7,y,zC0+(i%2?.24:.53),3.5*I); });
  const kr=O-1.45, kf=Fx+PL+1.5*I; // bracket reach, and the face it stands on
  for(const g of [-1,1]) ys.forEach(y=>{ add('knee','4x6','Bracket post','x',rect(g*kf,g*(kf+3.5*I),zC0-kr-.45,zPl-.01),y-h6,y+h6,'z',zPl-zC0+kr+.45); knee('knee','4x6','Bracket','x',g*(kf+3.5*I),g,zC0,kr,y); });
  for(const g of [-1,1]) for(const e of [-1,1]) knee('knee','4x4','Plate bracket','y',e*(Fy+PL+1.5*I),e,zPl,1.15,g*ex);

  // ---- king posts, ridge, eave beams, rafters
  ys.forEach((y,i)=>{ post('ridge','6x6','King post',0,y,zC,zR-9.25*I); const r=Math.min(1.4,(zR-9.25*I-zC)*.72);
    for(const e of [-1,1]) knee('ridge','4x4','Ridge brace','y',y+e*h6,e,zR-9.25*I,r,0); });
  duo('ridge','4x10','Ridge',0,Y-.15,zR-9.25*I); for(const g of [-1,1]) duo('ridge','2x10','Eave beam',g*xo,Y-.15,zC);
  const nIn=Math.round(2*ey/2), ry=[-Y+.15,-(ey+Y-.15)/2,...Array.from({length:nIn+1},(_,i)=>-ey+i*2*ey/nIn),(ey+Y-.15)/2,Y-.15];
  ry.forEach(y=>[-1,1].forEach(g=>add('rafter','4x6','Rafter','x',[[0,zR],[g*rw,zR],[g*xo,zE],[g*(xo+.125),zE],[g*(xo+.125),zb(xo+.125)],[g*E,zb(E)],[g*E,zb(E)+ct],[0,zb(0)+ct]],y-h4,y+h4,'d+',1,{slope:-g*s})));

  // ---- roof skin, measured down the slope
  const dk=1.5*I, Ls=(E+.12)*q, yR=Y+.12;
  const on=(g,d0,d1,n0,n1)=>{ const P=(d,n)=>[Math.max(0,d/q+n*s/q)*g, zb(0)+ct-d*s/q+n/q]; return [P(d0,n0),P(d1,n0),P(d1,n1),P(d0,n1)]; };
  { const n=Math.ceil(Ls/(5.25*I)), w=Ls/n, jn=[ry[3],ry[5],ry[ry.length-5]]; for(const g of [-1,1]) for(let i=0;i<n;i++){ const j=jn[i%3];
      for(const [a,b] of [[-yR,j-.005],[j+.005,yR]]) add('roofing','2x6 T&G','Roof deck board','x',on(g,i*w,(i+1)*w-.01,0,dk),a,b,'y',b-a,{mat:'deck',board:1}); } }
  const metal=(pts,a,b,ar)=>add('roofing','Metal roofing','Standing seam metal','x',pts,a,b,'d+',Ls,{mat:'metal',sheet:1,board:1,slope:0,lb:ar*1.5});
  { const n=Math.round(2*yR/(16*I)), w=2*yR/n; for(const g of [-1,1]){ for(let i=0;i<n;i++) metal(on(g,0,Ls+.08,dk+.01,dk+.03),-yR+i*w,-yR+(i+1)*w-.004,w*Ls); for(let i=0;i<=n;i++) metal(on(g,.25,Ls+.08,dk+.03,dk+.13),-yR+i*w-.02,-yR+i*w+.02,0); }
    for(const g of [-1,1]) metal(on(g,0,.5,dk+.13,dk+.17),-yR-.03,yR+.03,0); }
  for(const g of [-1,1]) for(const e of [-1,1]) add('roofing','2x8','Gable trim board','x',on(g,0,Ls,-.5,dk),e*yR,e*(yR+dk),'d+',1,{slope:-g*s,mat:'dark'});
  for(const g of [-1,1]) for(const [a,b] of [[-yR,0],[0,yR]]) add('roofing','2x8','Eave trim board','x',rect(g*(E+.01),g*(E+.01+dk),zb(E)-.08,zb(E)-.08+7.25*I),a,b-.005,'y',yR,{mat:'dark'});

  // ---- lattice band under the roof
  const zr=zb(ex+h4), band='band';
  for(const g of [-1,1]){ beam(band,'4x4','Band top rail','y',g*ex,-Fy,Fy,zr-2*h4);
    ys.forEach(y=>post(band,'4x4','Band post',g*ex,y,zC,zr-2*h4));
    for(let i=0;i<3;i++){ const a=ys[i]+3.5*I, b=ys[i+1]-3.5*I, n=Math.max(2,Math.round((b-a)/1.55)), w=(b-a+2*h4)/n;
      for(let k=0;k<n;k++){ const u0=a+k*w, u1=u0+w-2*h4; if(k) post(band,'4x4','Band post',g*ex,u0-h4,zC0,zr-2*h4);
        X(band,'2x4','Band X-brace','y',u0,u1,zC0,zr-2*h4,g*(ex+.02));
        const zm=(zC0+zr-2*h4)/2; for(const z of [zC0+.02,zm-.0625,zr-2*h4-.145]) beam(band,'2x2','Lattice bar','y',g*(ex+h4-.0625+.06),u0,u1,z,{mat:'dark'});
        for(const u of [u0+.0625,u1-.0625]) add(band,'2x2','Lattice bar','y',rect(u-.0625,u+.0625,zC0+.145,zr-2*h4-.145),g*(ex+h4-.065),g*(ex+h4+.06),'z',zr-zC0-.58,{mat:'dark'}); }
      add(band,'Clear panel','Clear panel','y',rect(a,b,zC0,zr-2*h4),g*(ex-h4),g*(ex-h4-.02),'z',1,{mat:'glaze',sheet:1,lb:(b-a)*(zr-zC0)}); } }
  for(const e of [-1,1]){ const y=e*ey, zm=zC+1.02, edges=[-ex,-gx-.6,-h6,h6,gx+.6,ex];
    for(const x of [-ex,-gx-.6,gx+.6,ex]) if(Math.abs(x)<ex) post(band,'4x4','Gable band post',x,y,zC,zb(Math.abs(x)+h4));
    for(const [a,b] of [[-ex+h4,-gx-.6-h4],[-gx-.6+h4,-h6],[h6,gx+.6-h4],[gx+.6+h4,ex-h4]]){
      beam(band,'2x4','Gable band rail','x',y,a,b,zm); X(band,'2x4','Gable band X-brace','x',a,b,zC,zm,y);
      const n=Math.round((b-a)/.42); for(let i=0;i<n;i++){ const x=a+(i+.5)*(b-a)/n, z0=zm+3.5*I, l=x-.0625,r=x+.0625; if(zb(Math.max(Math.abs(l),Math.abs(r)))-z0<.1) continue;
        add(band,'2x2','Gable lattice bar','x',[[l,z0],[r,z0],[r,zb(r)],[l,zb(l)]],y-.0625,y+.0625,'z',zb(x)-z0,{mat:'dark'}); } 
      add(band,'Clear panel','Clear panel','x',[[a,zC],[b,zC],[b,zb(b)],[a,zb(a)]],y-e*.15,y-e*.17,'z',1,{mat:'glaze',sheet:1,lb:(b-a)*2}); } }

  // ---- walls. n = distance outward from the frame face, pl = the axis a wall runs along, g = outward sign
  const face=(pl,g,n)=>g*((pl==='y'?Fx:Fy)+n), mid=pl=>pl==='y'?ex:ey;
  const zW=F+2.7, zT=zPl-.42, zb0=.3, sill=F+3, head=F+6, hb=Math.min(2.55,m-h6-.02), bz=F+1.5, BP=1.5;
  const fit=c=>[2.5,2,1.5].find(v=>v<=c-.3);
  // Solid wall is kept at every corner, at least 2 ft 2 in wide, so the plywood can brace the building.
  const SEG=2.14, dF=(gx+Fx)/2, slot=Fy-3.1>m+h6+.8?Fy-3.1:0, sc=(m+ey)/2, sw=Math.min(2,fit(ey-m-2*h6));
  const win=(u,w)=>[u-w/2,u+w/2,sill,head], door=[-17*I-.1,17*I+.1,F,F+6.8];
  const walls=[ // [axis, outward sign, post positions, openings, painted discs]
    ['x',-1,[-ex,-gx,gx,ex],[door],[-dF,dF]], ['x',1,[-ex,-gx,gx,ex],[win(0,2.5)],[-dF,dF]],
    ['y',1,ys,[win(-sc,sw),win(sc,sw)],[-1.5,1.5]], ['y',-1,ys,[...(slot?[win(-slot,1.5)]:[]),[-hb,hb,bz,zPl-.3],...(slot?[win(slot,1.5)]:[])],[-(Fy-1.2),Fy-1.2]] ];
  // a flat skin with holes cut in it
  const skin=(layer,nom,name,pl,g,u0,u1,z0,z1,n0,n1,holes,o)=>{ const cut=[u0,u1,...holes.flatMap(h=>[h[0],h[1]])].filter(u=>u>=u0&&u<=u1).sort((a,b)=>a-b);
    for(let i=0;i<cut.length-1;i++){ const a=cut[i],b=cut[i+1]; if(b-a<.02) continue; const h=holes.find(h=>h[0]<=a+.01&&h[1]>=b-.01); const seg=h?[[z0,h[2]],[h[3],z1]]:[[z0,z1]];
      seg.forEach(([c,d])=>d-c>.02&&add(layer,nom,name,pl,rect(a,b,c,d),face(pl,g,n0),face(pl,g,n1),'z',d-c,{sheet:1,...o,lb:(o.psf||1.5)*(b-a)*(d-c),area:(b-a)*(d-c)})); } };
  const boards=(layer,name,pl,u0,u1,zA,zB,f0,f1,holes,mat)=>{ const cuts=new Set([zA,zB]); for(let z=zA+7*I;z<zB-.12;z+=7*I) cuts.add(z); holes.forEach(h=>{cuts.add(h[2]);cuts.add(h[3]);});
    const c=[...cuts].filter(z=>z>=zA&&z<=zB).sort((a,b)=>a-b); for(let i=0;i<c.length-1;i++){ const a=c[i],b=c[i+1]; if(b-a<.04) continue; let seg=[[u0,u1]];
      holes.forEach(h=>{ if(a<h[3]-.01&&b>h[2]+.01) seg=seg.flatMap(([p,r])=>p<h[1]&&r>h[0]?[[p,h[0]],[h[1],r]]:[[p,r]]); });
      seg.forEach(([p,r])=>{ if(r-p>.06) add(layer,'1x8',name,pl,rect(p,r,a,b-.012),f0,f1,pl,r-p,{mat,board:1}); }); } };
  const out=(layer,nom,name,pl,g,u0,u1,z0,z1,n0,n1,axis,o={})=>add(layer,nom,name,pl,rect(u0,u1,z0,z1),face(pl,g,n0),face(pl,g,n1),axis,axis==='z'?z1-z0:axis===pl?u1-u0:n1-n0,{mat:'dark',board:1,...o});
  const NB=PL+1.5*I; // outer face of the red boards
  // stepped cornice: ledge, a row of little beam ends, a wider ledge
  const cornice=(layer,pl,g,c,w,z,n0)=>{ out(layer,'2x4','Cornice ledge',pl,g,c-w/2-.1,c+w/2+.1,z,z+.1,n0,n0+.25,pl); const k=Math.max(3,Math.round(w/.42)); for(let i=0;i<=k;i++){ const u=c-w/2+i*w/k; out(layer,'2x2','Cornice block',pl,g,u-.0625,u+.0625,z+.1,z+.225,n0,n0+.38,'n',{mat:'gold'}); }
    out(layer,'2x6','Cornice cap',pl,g,c-w/2-.22,c+w/2+.22,z+.225,z+.34,n0,n0+.46,pl); };
  const k1=(B-PL-.07)/(zW-zb0), nf=z=>PL+.07+(zW-z)*k1;
  let solid={x:1e9,y:1e9}, stucco=0, ply=0;
  walls.forEach(([pl,g,pp,ho,di])=>{ const c=g*mid(pl), end=(pl==='y'?Fy:Fx), rab=pl==='y'&&g===-1, isDoor=h=>h===door;
    // studs between the posts
    for(let i=0;i<pp.length-1;i++){ const a=pp[i]+h6,b=pp[i+1]-h6, h0=ho.find(h=>h[0]>=a-.01&&h[1]<=b+.01), t=.0625, h=h0&&rab&&h0[2]===bz?[h0[0],h0[1],bz-9*I,h0[3]]:h0, // the bay sill sits lower, under the bay corbels
       st=(u,z0,z1)=>z1-z0>.15&&add('walls','2x6','Stud',pl,rect(u-t,u+t,z0,z1),c-h6,c+h6,'z',z1-z0,{mat:'stud'}), pt=(n,u0,u1,z)=>add('walls','2x6',n,pl,rect(u0,u1,z,z+2*t),c-h6,c+h6,pl,u1-u0,{mat:'stud'});
      if(h&&isDoor(h)) { pt('Bottom plate',a,h[0],F); pt('Bottom plate',h[1],b,F); } else pt('Bottom plate',a,b,F); pt('Top plate',a,b,zPl-2*t);
      const n=Math.ceil((b-a)/(16*I)), us=[a+t,b-t]; for(let k=1;k<n;k++) us.push(a+k*(b-a)/n);
      us.forEach(u=>{ if(h&&u>h[0]-.07&&u<h[1]+.07){ if(!isDoor(h)) st(u,F+2*t,h[2]-2*t); if(h[3]<zPl-1) st(u,h[3]+5.5*I,zPl-2*t); } else st(u,F+2*t,zPl-2*t); });
      if(h){ for(const u of [h[0]-t,h[1]+t]) if(u>a+2*t&&u<b-2*t) st(u,F+2*t,zPl-2*t); if(!isDoor(h)) pt('Window sill',h[0],h[1],h[2]-2*t); if(h[3]<zPl-.6) add('walls','4x6','Header',pl,rect(h[0],h[1],h[3],h[3]+5.5*I),c-h4,c+h4,pl,h[1]-h[0],{mat:'stud'}); } }
    skin('walls','Plywood','Wall plywood, 1/2 in',pl,g,-end,end,zP,zPl,0,PL,ho,{mat:'ply'});
    ply+=2*end*(zPl-zP); { const e=[-end,...ho.flatMap(h=>[h[0],h[1]]),end]; let t=0; for(let i=0;i<e.length;i+=2) if(e[i+1]-e[i]>=SEG) t+=e[i+1]-e[i]; solid[pl]=Math.min(solid[pl],t); }
    // sloping white base on tapered wedges. The ends flare so the corners slope both ways
    const lo=ho.filter(h=>h[2]<zW).map(h=>isDoor(h)?[h[0]-.14,h[1]+.14,F-.12]:[h[0],h[1],h[2]-.42]), cuts=[-(end+PL+.07),...lo.flatMap(h=>[h[0],h[1]]),end+PL+.07];
    const slab=(a,b,z1,ka,kb)=>{ if(z1-zb0<.05) return; const f=(n,z)=>[face(pl,g,n),z]; const A=(b-a)*(z1-zb0); stucco+=A;
      add('skin','Stucco','White stucco base',pl==='y'?'x':'y',[f(nf(zb0)-.07,zb0),f(nf(zb0),zb0),f(nf(z1),z1),f(nf(z1)-.07,z1)],a,b,pl,b-a,{mat:'white',sheet:1,lb:A*9,ka,kb,zt:zW}); };
    for(let i=0;i<cuts.length-1;i++){ const h=lo.find(h=>h[0]===cuts[i]); slab(cuts[i],cuts[i+1],h?h[2]:zW,i===0?k1:0,i===cuts.length-2?k1:0); }
    { const n=Math.ceil(2*end/(16*I)); for(let i=0;i<=n;i++){ const u=-end+.0625+i*(2*end-.125)/n; if(lo.some(h=>u>h[0]-.06&&u<h[1]+.06)) continue; const f=(a,z)=>[face(pl,g,a),z]; add('walls','2x4','Base wedge, ripped to a taper',pl==='y'?'x':'y',[f(PL,zb0),f(nf(zb0)-.07,zb0),f(PL+.005,zW)],u-.0625,u+.0625,'z',zW-zb0,{mat:'stud'}); } }
    // ledge with little blocks, red boards, white strip
    const e1=end+NB, seg=(f)=>{ let s=[[-e1,e1]]; ho.filter(h=>h[2]<zW).forEach(h=>s=s.flatMap(([p,r])=>[[p,h[0]-.14],[h[1]+.14,r]])); s.forEach(f); };
    seg(([a,b])=>{ out('skin','2x4','Base ledge',pl,g,a,b,zW,zW+.11,PL,.33,pl); const n=Math.round((b-a)/.75); for(let i=0;i<n;i++){ const u=a+(i+.5)*(b-a)/n; out('skin','2x2','Ledge block',pl,g,u-.0625,u+.0625,zW-.125,zW,PL,.3,'n'); } });
    boards('skin','Red board',pl,-e1,e1,zW+.11,zT,face(pl,g,PL+.75*I),face(pl,g,NB),ho.map(h=>[h[0]-(rab&&h[2]===bz?0:.1),h[1]+(rab&&h[2]===bz?0:.1),h[2]-.1,h[3]+.05]),'red');
    { const n=Math.ceil(2*end/(16*I)); for(let i=0;i<=n;i++){ const u=-end+.0625+i*(2*end-.125)/n; if(ho.some(h=>u>h[0]-.1&&u<h[1]+.1)) continue; add('walls','2x2','Furring strip, ripped',pl,rect(u-.0625,u+.0625,zW,zPl-.02),face(pl,g,PL),face(pl,g,PL+.75*I),'z',zPl-zW,{mat:'stud'}); } }
    skin('skin','Stucco','White top strip',pl,g,-e1,e1,zT,zPl-.01,PL,NB+.02,rab?[[-hb,hb,bz,zPl]]:[],{mat:'white',psf:5});
    // openings
    ho.forEach(h=>{ if(rab&&h[2]===bz) return; const w=h[1]-h[0], c0=(h[0]+h[1])/2, D0=isDoor(h);
      for(const [a,b] of [[h[0]-.16,h[0]+.02],[h[1]-.02,h[1]+.16]]) out('skin','2x4',D0?'Door casing':'Window casing',pl,g,a,b,D0?F-.1:h[2]-.1,h[3]+.05,PL,NB+.14,'z');
      if(!D0) out('skin','2x6','Window sill board',pl,g,h[0]-.24,h[1]+.24,h[2]-.2,h[2]-.08,PL,NB+.24,pl);
      cornice('skin',pl,g,c0,w+.1,h[3]+.05,NB); if(!D0) wins.push({pl,g,u0:h[0],u1:h[1],z0:h[2],z1:h[3],f:face(pl,g,PL),layer:'skin'}); });
    di.forEach(u=>discs.push({pl,g,u,z:F+4.5,f:face(pl,g,NB)})); });

  // ---- rabsel, the projecting window bay in the middle of the left wall
  { const ly='rabsel', fx=n=>-(Fx+n), zt=zPl-.02, nW=hb>2.4?2:1, ww=nW===2?2:2.5, n4=4;
    for(let i=0;i<n4;i++){ const y=-(hb-.2)+i*2*(hb-.2)/(n4-1); carved(ly,'4x6','Bay joist','x',y,fx(BP+.32),fx(-2.5),bz-5.5*I,true,false); carved(ly,'4x4','Bay corbel','x',y,fx(BP-.3),fx(-1.9),bz-9*I,true,false); }
    beam(ly,'4x6','Seat beam','y',fx(-2.3),-hb,hb,bz-11*I); for(const y of [-hb+h4,hb-h4]) post(ly,'4x4','Seat leg',fx(-2.3),y,F,bz-11*I);
    { const n=8, a=fx(BP), b=fx(-2.5), w=(b-a)/n; for(let i=0;i<n;i++) add(ly,'2x6','Bay floor and seat board','x',rect(a+i*w,a+(i+1)*w-.01,bz,bz+.125),-hb,hb,'y',2*hb,{mat:'deck',board:1}); }
    const z0=bz+.125, xf=fx(BP)+h4; const py=nW===2?[-hb+h4,0,hb-h4]:[-hb+h4,hb-h4];
    py.forEach(y=>post(ly,'4x4','Bay post',xf,y,z0,zt-2*h4)); for(const y of [-hb+h4,hb-h4]) post(ly,'4x4','Bay post',-(Fx+NB+h4),y,z0,zt-2*h4);
    beam(ly,'4x4','Bay head','y',xf,-hb,hb,zt-2*h4); for(const k of [-1,1]) beam(ly,'4x4','Bay head, side','x',k*(hb-h4),xf+h4,fx(0),zt-2*h4);
    const holes=[]; (nW===2?[-hb/2,hb/2]:[0]).forEach(c=>{ holes.push([c-ww/2,c+ww/2,sill,head]); wins.push({pl:'y',g:-1,u0:c-ww/2,u1:c+ww/2,z0:sill,z1:head,f:fx(BP)+.02,layer:ly}); });
    boards(ly,'Bay panel board','y',-hb,hb,z0,zt-2*h4,fx(BP-.14),fx(BP-.08),holes,'red'); for(const k of [-1,1]) boards(ly,'Bay panel board','x',fx(BP-.2),fx(NB),z0,zt-2*h4,k*(hb-.1),k*(hb-.16),[],'red');
    const O2=(nom,nm,u0,u1,a,b,n0,n1,ax,mat='dark')=>out(ly,nom,nm,'y',-1,u0,u1,a,b,n0,n1,ax,{mat});
    O2('2x6','Bay sill board',-hb-.06,hb+.06,sill-.16,sill-.04,BP-.1,BP+.2,'y'); O2('2x4','Bay base board',-hb-.05,hb+.05,z0,z0+.29,BP-.02,BP+.08,'y','gold');
    { const nP=nW*2; for(let i=1;i<nP;i++) if(py.every(y=>Math.abs(y-(-hb+i*2*hb/nP))>.3)) O2('2x4','Bay panel divider',-hb+i*2*hb/nP-.07,-hb+i*2*hb/nP+.07,z0+.29,sill-.16,BP-.08,BP+.03,'z'); }
    cornice(ly,'y',-1,0,2*hb-.3,head+.08,BP); cornice(ly,'y',-1,0,2*hb-.3,head+.52,BP+.16); O2('2x8','Bay cap board',-hb-.08,hb+.08,zt-.33,zt-.2,BP-.1,BP+.72,'y'); }

  // ---- steps
  { const r=F/3; for(const i of [0,1]) add('steps','Stone',i?'Stone step, upper':'Stone step, lower','y',rect(-L/2-2.05+i*1.05,-L/2-.02+(i?0:-1.0),0,r*(i+1)),-2.3+i*.25,2.3-i*.25,'x',4.6-i*.5,{mat:'stone',sheet:1,lb:0}); }

  M.forEach(m=>{ if(m.axis[0]!=='d'||m.sheet) return; const h=Math.hypot(1,m.slope), t=m.pts.map(([u,z])=>(u+z*m.slope)/h); m.len=Math.max(...t)-Math.min(...t); });

  const D={W,L,O,pitch,s,q,Fx,Fy,ex,ey,m,ys,gx,hb,BP,F,G:sill,zPl,zC0,zC,zE,zR,xo,E,Y,rw,ct,h6,h4,dk,yR,bw:W,bl:L,nPads:spots.length,nWin:wins.length,discs,solid,stucco,ply,
    peak:zb(0)+ct+(dk+.17)*q, eave:zb(E), walls:W*L, bay:2*hb*(BP-B), inside:(2*Fx-4*h6)*(2*Fy-4*h6), roofArea:2*Ls*2*yR, roofPlan:4*(E+.12)*yR, clear:zC0-F, post};
  D.gross=D.walls+D.bay;
  // Pads 28 in square, made as thick as it takes to hold the wide roof down in wind.
  let dep=10*I; const PW=28*I, conc=d=>D.nPads*(PW*PW*d+.785*(zP+.5)); const need=uplift(M,D); while(dep<2&&need>.9*.6*(weight(M)+conc(dep)*150)) dep+=2*I;
  D.pad=dep; D.padW=PW; D.concrete=conc(dep); D.up=need; D.hold=.6*(weight(M)+D.concrete*150);
  spots.forEach(([x,y])=>{ add('footing','Concrete','Pad, 28 in square','x',rect(x-PW/2,x+PW/2,-.5-dep,-.5),y-PW/2,y+PW/2,'x',PW,{mat:'concrete',sheet:1,vol:PW*PW*dep}); add('footing','Concrete','Pier, 12 in','x',rect(x-.5,x+.5,-.5,zP),y-.5,y+.5,'z',zP+.5,{mat:'concrete',sheet:1,vol:.785*(zP+.5)}); });
  const door3={x0:-17*I,x1:17*I,z0:F,z1:F+80*I,y:-Fy+.12};
  return {members:M, wins, door:door3, hw, D};
}

// Net wind uplift at 85 mph on a wooded site: velocity pressure about 11 psf, doubled on the eaves where wind also pushes from below.
export function uplift(ms,D){ const over=4*D.Fx*D.Fy; return 11*2*(D.roofPlan-over)+11*1.2*over; }

export const volume = m => { if(m.vol) return m.vol; let a=0; const p=m.pts; for(let i=0;i<p.length;i++){const [x,y]=p[i],[u,v]=p[(i+1)%p.length];a+=x*v-u*y;} return Math.abs(a/2)*(m.b-m.a); };
export const lbs = m => m.lb ?? volume(m)*PCF;
export const weight = ms => ms.filter(m=>m.mat!=='concrete'&&m.nom!=='Stone').reduce((t,m)=>t+lbs(m),0);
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

// First-pass hand checks. Douglas fir-larch No.1 values, snow load duration 1.15.
export function checks({members,D}, snow=50){
  const S=n=>{const [t,d]=ACTUAL[n];return t*d*d/6}, In=n=>{const [t,d]=ACTUAL[n];return t*d**3/12}, out=[];
  const DL=15,q=snow+DL,floor=52, put=(name,use,lim,unit,how)=>out.push({name,use,lim,unit,how,r:use/lim});
  const sp=2*D.ey/Math.round(D.ey), a=D.xo, tot=D.E+.12;           // rafter: ridge to eave beam, then a tail
  const Re=q*tot*tot/2/a, Rr=2*(q*tot-Re);                            // lb per ft on each eave beam and on the ridge
  const spR=Math.max(2*D.ey/Math.round(D.ey), (D.Y-.15-D.ey)/2), span=Math.max(2*D.m,D.ey-D.m), cant=D.Y-.15-D.ey, trib=Math.max(D.m+(D.ey-D.m)/2, cant+(D.ey-D.m)/2);
  put('Rafters, bending', q*spR*a*a/8*12/S('4x6'), 1000*1.3*1.15,'psi',`4x6s ${spR.toFixed(1)} ft apart, spanning ${a.toFixed(1)} ft from ridge to eave beam`);
  put('Rafters, sag', 5*q*spR/12*(a*12)**4/(384*1.7e6*In('4x6')), a*12/240,'in','Limit is span / 240');
  put('Ridge past the gable, bending', Rr*cant*cant/2*12/(2*S('4x10')),1000*1.2*1.15,'psi',`Two bolted 4x10s reaching ${cant.toFixed(1)} ft past the end wall`);
  put('Eave beam past the gable, bending', Re*cant*cant/2*12/(2*S('2x10')),1000*1.1*1.15,'psi',`Two bolted 2x10s reaching ${cant.toFixed(1)} ft past the end wall`);
  const arm=D.xo-D.ex, Mc=Re*trib*arm*12;
  put('Crossing beams, carrying the eaves', Mc/(2*S('4x10')),1000*1.2*1.15,'psi',`Two bolted 4x10s reaching ${arm.toFixed(1)} ft past the post, as if the brackets were not there`);
  const tIn=D.m+(D.ey-D.m)/2, P=Rr*tIn, Ms=P*2*D.ex/4*12-DL/q*Re*tIn*arm*12;
  put('Crossing beams, under the king posts', Ms/(2*S('4x10')),1000*1.2*1.15,'psi',`Ridge load of about ${(P/1000).toFixed(1)} kips at mid span, with no snow on the eaves to help`);
  const js=2*D.Fx-.58, jt=16/12; put('Floor joists, bending', floor*jt*js*js/8*12/S('2x10'),850*1.1*1.15,'psi',`2x10s (No. 2) 16 in apart, spanning ${js.toFixed(1)} ft`);
  const corner=Re*(cant+(D.ey-D.m)/2)*(1+arm/(2*D.ex)), side=Re*tIn*(1+arm/(2*D.ex))+P/2, gpost=Rr*(cant+(D.ey-D.m)/2)/2, wall=(D.zPl)*14, f=floor*D.Fx*tIn;
  const pmax=Math.max(corner+wall*3.5+floor*D.Fx*1.2, side+wall*tIn+f, gpost+wall*3)+150*(D.padW**2*D.pad+.785*1.17);
  put('Busiest pad, soil below', pmax/D.padW**2,1500,'psf',`About ${(pmax/1000).toFixed(1)} kips on a 28 in square pad`);
  put('Wind lifting the roof', D.up/1000, D.hold/1000,'kips',`85 mph, no snow. Needs straps from rafters to beams, posts and piers. Pads are ${Math.round(D.pad*12)} in thick for weight`);
  // upper half of the wall plus the roof edge, shared by two walls. Only wall pieces wide enough to brace (2 ft 2 in or more) count
  const Vx=16*(D.L*(D.zC-D.zPl/2)+2*D.Y*(D.peak-D.zC))/2/D.solid.x, Vy=16*(D.W*(D.zC-D.zPl/2)+2*D.E*(D.peak-D.zC))/2/D.solid.y, k=Vx>=Vy?'x':'y';
  put('Walls racking in wind', Math.max(Vx,Vy), 365,'lb/ft',`85 mph on the ${k==='x'?'long side':'end'}, resisted by ${D.solid[k].toFixed(1)} ft of solid plywood wall`);
  return {list:out, wt:weight(members), P};
}
