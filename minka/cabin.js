// Parametric one-room minka in the gassho style: a low post and beam box with a steep, separate roof of paired sasu timbers on top.
// Units are feet; z is up. The door is in the gable facing -y, the veranda (engawa) is on the -x side.
// Every stick is a prism: an outline in the (x,z) or (y,z) plane, given a thickness along the other axis.

export const ACTUAL = { // nominal size -> planed inches
  '8x8':[7.5,7.5],'6x10':[5.5,9.5],'6x8':[5.5,7.5],'6x6':[5.5,5.5],'6x6 treated':[5.5,5.5],'4x8 treated':[3.5,7.25],'4x6':[3.5,5.5],'4x6 treated':[3.5,5.5],'4x4':[3.5,3.5],'4x4 treated':[3.5,3.5],
  '2x6':[1.5,5.5],'2x6 treated':[1.5,5.5],'2x4':[1.5,3.5],'1x8':[.75,7.25],'1x6':[.75,5.5]
};
const I = 1/12, PCF = 34, TREATED = 45; // lb per cubic foot

export const LAYERS = [
  {id:'footing', who:'You, with a concrete delivery or a mixer', name:'Piers and stones', step:'Dig past the 12 in frost line by hand and pour a pad and round pier under each main post. Cap each with a flat stone, the way a minka post stands on a stone. Steel dowels and straps run through to hold the house down.'},
  {id:'sill', who:'You and a helper', name:'Sills and earth floor', step:'Bolt treated 6x6 sills to the piers and check the diagonals. Pour a thin tinted slab for the doma, the ground-level work floor inside the door.'},
  {id:'posts', who:'You and a helper', name:'Posts and through-ties', step:'Stand the 6x6 posts and the big 8x8 daikokubashira. Slide the 2x6 nuki through slots in the posts and drive wedges beside them. The wedges pull the frame tight.'},
  {id:'keta', who:'You and two helpers', name:'Long beams', step:'Set the long beams: one over each side wall, and the ushibari down the middle on the big post. Each is two pieces joined over a post, so nobody lifts a full-length timber.'},
  {id:'hari', who:'You and two helpers', name:'Crossing beams', step:'Lay six 6x8s across the long beams, 3 ft apart. Their ends run out past the walls, with a slot near each tip for the roof timbers.'},
  {id:'floor', who:'You', name:'Raised floor', step:'Hang treated joists, lay the veranda boards, and cover the room with plywood and tatami. Do this now and you have a level place to work on the roof.'},
  {id:'sasu', who:'You and two helpers', name:'Praying-hands frames', step:'Cross and lap two 4x6 sasu flat on the floor, tie them with the cross pieces, then tip the pair up. The feet drop into the slots in the crossing beams and a steel pin locks each one.'},
  {id:'koya', who:'You and a helper', name:'Ridge, roof poles and braces', step:'Lay the ridge pole in the crotch of the crossed sasu, tie on the 4x4 roof poles, then the 2x4 rafters. Big crossed braces under each slope stop the frames from leaning like dominoes. Rope lashings go over structural screws.'},
  {id:'sheath', who:'You and a helper', name:'Roof boards and plywood', step:'Nail on 1x6 boards, good face down, then 1/2 in plywood. Work from roof jacks and a harness, because this slope is too steep to stand on.'},
  {id:'cover', who:'Hire a roofer, or you with scaffolding', name:'Roof covering', step:'Cover the roof, then set the crossed ridge timbers astride the top. They sit on the ridge cap and are strapped, not cut through it.'},
  {id:'gable', who:'You', name:'Gable walls', step:'Frame the two tall triangles and board them. Each has a paper-screen style window that lights the roof space.'},
  {id:'walls', who:'You', name:'Wall panels', step:'Fill between the posts with studs and plywood, set back so the posts show on both sides. Plaster above, boards below. The plywood does the bracing that Japanese mud walls and nuki used to do.'},
  {id:'open', who:'You', name:'Door, windows and shoji', step:'Hang the sliding plank door on its rail, fit the three stock windows behind wood lattices, and set the sliding screens along the veranda.'},
  {id:'furn', who:'You', name:'Stones and furniture', step:'Optional, and mostly not in the materials list. Stepping stones, a chest, cushions and a hook over the sand hearth, which is for looks and not for fire.'}
];

export function build(p = {}) {
  const pitch=p.pitch??16, thatch=p.thatch??1, s=pitch/12, q=Math.hypot(1,s), t=1.5*I, n1=.75*I;
  const X=6, Y=7.5, h=2.75*I, xo=X+h, yo=Y+h, ys=[-7.5,-4.5,-1.5,1.5,4.5,7.5], dm=-1.5, xv=-3, xd=-3.5; // half-ken grid of 3 ft. dm: doma line, xv: shoji line, xd: door post
  const zs=.5, zS=zs+5.5*I, F=1.6, zk=8, zH=zk+9.5*I, zT=zH+7.5*I, zN=7.15, zNs=6.62; // stone top, sill top, tatami, long beam bottom, crossing beam bottom and top, nuki heights on gables and sides
  const M=[], wins=[], lash=[];
  const add=(layer,nom,name,plane,pts,a,b,axis,len,o={})=>{ if(a>b)[a,b]=[b,a]; const m={id:M.length,layer,nom,name,plane,pts,a,b,axis,len,mat:'timber',...o}; M.push(m); return m; };
  const rect=(u0,u1,z0,z1)=>[[u0,z0],[u1,z0],[u1,z1],[u0,z1]], dim=n=>ACTUAL[n].map(v=>v*I);
  const post=(layer,nom,name,x,y,z0,z1,o)=>{ const [a,b]=dim(nom); add(layer,nom,name,'x',rect(x-a/2,x+a/2,z0,z1),y-b/2,y+b/2,'z',z1-z0,o); };
  const beam=(layer,nom,name,al,c,u0,u1,z,o)=>{ const [a,b]=dim(nom); add(layer,nom,name,al,rect(u0,u1,z,z+b),c-a/2,c+a/2,al,u1-u0,o); };

  // ---- piers with flat stones on top
  const piers=[...ys.map(y=>[X,y]),[-X,-7.5],[-X,-4.5],[-X,dm],[-X,Y],[xd,-Y],[0,-Y],[xv,Y],[0,Y],[0,dm],[xv,dm]], PW=28*I, small=[[xv,1.5],[xv,4.5],[1.5,1.5],[1.5,4.5],[-X,1.5],[-X,4.5]];
  const oct=(r,n=20)=>[...Array(n)].map((_,i)=>{ const a=(i+.5)*2*Math.PI/n; return [r*Math.cos(a),r*Math.sin(a)]; });
  const round=(layer,nom,name,x,y,r,z0,z1,o)=>add(layer,nom,name,'x',oct(r).map(([a,b])=>[x+a,b]),z0,z1,'y',z1-z0,{mat:'concrete',sheet:1,vol:Math.PI*r*r*(z1-z0),up:y,...o});
  for(const [x,y] of piers){ add('footing','Concrete','Footing pad, 28 in square x 10 in','x',rect(x-PW/2,x+PW/2,-1-10*I,-1),y-PW/2,y+PW/2,'x',PW,{mat:'concrete',sheet:1,vol:PW*PW*10*I}); round('footing','Concrete','Round pier, 14 in',x,y,7*I,-1,.28); round('footing','Stone','Flat cap stone',x,y,.66,.28,zs,{mat:'stone'}); }
  for(const [x,y] of small){ round('footing','Concrete','Small pier under the floor, 12 in',x,y,.5,-1,.15); round('footing','Stone','Flat cap stone, small',x,y,.5,.15,.3,{mat:'stone'}); }

  // ---- sills, and the doma slab
  const G='6x6 treated';
  beam('sill',G,'Side sill','y',X,-yo,yo,zs); beam('sill',G,'Side sill','y',-X,-yo,dm+h,zs); beam('sill',G,'End sill','x',-Y,-X+h,xd+h,zs); beam('sill',G,'End sill','x',-Y,-h,X-h,zs); beam('sill',G,'End sill','x',Y,-xo,X-h,zs); beam('sill',G,'Veranda end sill','x',dm,-X+h,xv+h,zs);
  add('sill','2x6 treated','Door threshold','x',rect(xd+h,-h,zs,zs+t),-Y-h,-Y+h,'x',-xd-2*h,{mat:'dark'});
  add('sill','Concrete','Doma floor, 4 in tinted slab','x',rect(-X+h,X-h,zs-4*I,zs-.02),-Y+h,dm+h,'x',11.5,{mat:'earth',sheet:1,vol:(2*X-2*h)*(dm+Y)*4*I});

  // ---- posts
  const P='6x6', pn='Post';
  ys.forEach(y=>post('posts',P,pn,X,y,zS,zk)); for(const y of [-7.5,dm]) post('posts',P,pn,-X,y,zS,zk); post('posts',P,'Veranda corner post',-X,Y,zS,zk);
  post('posts',P,'Door post',xd,-Y,zS,zH); post('posts',P,pn,0,-Y,zS,zk); post('posts',P,pn,0,Y,zS,zk); post('posts',P,pn,xv,Y,zS,zH); post('posts',P,pn,xv,dm,zS,zH);
  post('posts','8x8','Daikokubashira, the big post',0,dm,zs,zk);
  // nuki: thin ties threaded through the posts, tips and wedges showing at the corners
  const nuki=(al,c,u0,u1,z)=>{ beam('posts','2x6','Nuki, tie through the posts',al,c,u0,u1,z); };
  const po=.34, wedge=(al,c,u,z,g)=>{ const a=u+g*.03, b=u+g*.13; add('posts','Wedge','Oak wedge',al,rect(Math.min(a,b),Math.max(a,b),z-.1,z+.56),c-.14,c+.14,'z',.66,{sheet:1,mat:'dark'}); };
  nuki('y',X,-yo-po,dm,zNs); nuki('y',X,dm,yo+po,zNs); nuki('y',-X,-yo-po,dm+h+.2,zNs); nuki('x',-Y,-xo-po,0,zN); nuki('x',-Y,0,xo+po,zN); nuki('x',Y,-xo-po,0,zN); nuki('x',Y,0,xo+po,zN); nuki('x',dm,-xo+.05,xv+h+.2,zN);
  for(const g of [-1,1]){ wedge('y',X,g*yo,zNs,g); wedge('x',-Y,g*xo,zN,g); wedge('x',Y,g*xo,zN,g); } wedge('y',-X,-yo,zNs,-1);

  // ---- long beams
  for(const g of [-1,1]){ beam('keta','6x10','Long side beam, short piece','y',g*X,-yo-.5,dm,zk); beam('keta','6x10','Long side beam, long piece','y',g*X,dm,yo+.5,zk); }
  beam('keta','6x10','Ushibari, center beam, short piece','y',0,-yo-.5,dm,zk); beam('keta','6x10','Ushibari, center beam, long piece','y',0,dm,yo+.5,zk);
  // ---- crossing beams, with chamfered tips
  const xh=7, foot=6.7; ys.forEach(y=>{ const z0=zH,z1=zT; add('hari','6x8','Crossing beam','x',[[-xh+.28,z0],[xh-.28,z0],[xh,z0+.28],[xh,z1],[-xh,z1],[-xh,z0+.28]],y-h,y+h,'x',2*xh); });

  // ---- floor
  const jt=F-.23, jb=jt-5.5*I, gb=jb-5.5*I, jy0=dm+1.75*I;
  for(const x of [xv,1.5]) beam('floor','4x6 treated','Floor girder','y',x,jy0,Y-h,gb); for(const [x,y] of small) if(x>-X) round('floor','4x4 treated','Short floor post',x,y,.01,.3,gb,{hide:1});
  M.filter(m=>m.hide).forEach(m=>{ const [x,y]=small.filter(v=>v[0]>-X)[M.filter(k=>k.hide).indexOf(m)]; Object.assign(m,{pts:rect(x-1.75*I,x+1.75*I,.3,gb),a:y-1.75*I,b:y+1.75*I,axis:'z',len:gb-.3,sheet:0,vol:0,mat:'timber',up:undefined}); });
  beam('floor','4x8 treated','Veranda edge beam','y',-X,dm+h,Y-h,jt-7.25*I); for(const y of [1.5,4.5]) post('floor','4x4 treated','Short floor post',-X,y,.3,jt-7.25*I);
  beam('floor','2x6 treated','Ledger','y',X-h-t/2,jy0,Y-h,jb);
  beam('floor','4x6','Step-up beam, doma side','x',dm,xv+h,-3.75*I,jt+.06-5.5*I,{mat:'dark'}); beam('floor','4x6','Step-up beam, doma side','x',dm,3.75*I,X-h,jt+.06-5.5*I,{mat:'dark'});
  const nj=7, j0=jy0+.07, js=(Y-h-.07-j0)/nj; for(let i=0;i<=nj;i++) beam('floor','2x6 treated','Floor joist','x',j0+i*js,-X+1.75*I,X-h-t,jb);
  { const w0=-X-1.75*I-.1, w1=xv-1.75*I, n=Math.round((w1-w0)/(5.6*I)), w=(w1-w0)/n; for(let i=0;i<n;i++) add('floor','2x6','Veranda board','x',rect(w0+i*w,w0+(i+1)*w-.012,jt,jt+t),dm+h,Y-h,'y',Y-dm-2*h,{mat:'dark'}); }
  const fx0=xv+1.75*I, fx1=X-h, fy0=dm+1.75*I, fy1=Y-h; add('floor','Plywood','Floor plywood, 3/4 in','x',rect(fx0,fx1,jt,jt+n1),fy0,fy1,'x',fx1-fx0,{mat:'ply',sheet:1,area:(fx1-fx0)*(fy1-fy0),vol:(fx1-fx0)*(fy1-fy0)*n1});
  { const u=(fx1-fx0)/3, v=(fy1-fy0)/3, a=jt+n1, e=.005; for(const [x0,x1,y0,y1,ax] of [[0,2,0,1,'x'],[2,3,0,2,'y'],[1,3,2,3,'x'],[0,1,1,3,'y']]){ const A=fx0+x0*u+e,B=fx0+x1*u-e,C=fy0+y0*v+e,D=fy0+y1*v-e; add('floor','Tatami','Tatami mat','x',rect(A,B,a,F),C,D,ax,Math.max(B-A,D-C),{mat:'tatami',sheet:1,vol:(B-A)*(D-C)*(F-a)*.45});
      if(ax==='x') for(const y of [C,D-.09]) add('floor','Tatami','Tatami edge cloth','x',rect(A,B,F,F+.006),y,y+.09,'x',1,{mat:'cloth',sheet:1,vol:1e-4}); else for(const x of [A,B-.09]) add('floor','Tatami','Tatami edge cloth','x',rect(x,x+.09,F,F+.006),C,D,'y',1,{mat:'cloth',sheet:1,vol:1e-4}); }
    var hearth={x0:fx0+u,x1:fx0+2*u,y0:fy0+v,y1:fy0+2*v,z:a}; const H=hearth, r=.29; for(const y of [H.y0,H.y1-r]) add('floor','4x4','Hearth frame','x',rect(H.x0,H.x1,a,a+3.5*I),y,y+r,'x',H.x1-H.x0,{mat:'dark'}); for(const x of [H.x0,H.x1-r]) add('floor','4x4','Hearth frame','x',rect(x,x+r,a,a+3.5*I),H.y0+r,H.y1-r,'y',H.y1-H.y0-2*r,{mat:'dark'});
    add('floor','Sand','Sand in the hearth','x',rect(H.x0+r,H.x1-r,a,a+.15),H.y0+r,H.y1-r,'x',2,{mat:'sand',sheet:1,vol:.6}); }

  // ---- roof. n is measured out from the top face of the sasu
  const zr=zT+s*foot, N=(g,x,n)=>[g*(x+n*s/q),zr-s*x+n/q], top=n=>[0,zr+n*q], sd=5.5*I, nP=3.5*I, nR=7*I, nB=nR+n1, nY=nB+.5*I, nC=nY+(thatch?.2:.03);
  const yF=-Y-2.5, yB=Y+2, xe=(zr+nP/q-6.7)/s, ext=.5/q; // the eave line is set so its underside stays 6 ft 8 in off the ground
  const on=(g,x0,x1,n0,n1)=>[N(g,x0,n0),N(g,x1,n0),N(g,x1,n1),N(g,x0,n1)], yS=ys.slice(1,-1);
  ys.forEach((y,i)=>{ for(const g of [-1,1]){ const lo=(zr-zT+.12)/s, und=x=>zr-s*x-sd*q; // foot drops into its slot
      add('sasu','4x6','Sasu, main roof timber','x',[N(g,-ext,0),[g*lo,zT-.12],[g*(lo-sd*q/s),zT-.12],N(g,-ext,-sd)],y-1.75*I+(g>0?.004:0),y+1.75*I+(g>0?.004:0),'d',1,{slope:-g*s}); }
    const tie=(nom,name,z)=>{ const b=ACTUAL[nom][1]*I, x1=(zr-z-b)/s-.03; for(const f of [-1,1]) add('sasu',nom,name,'x',rect(-x1,x1,z,z+b),y+f*(1.75*I+.005),y+f*(3.25*I+.005),'x',2*x1); };
    if(i&&i<ys.length-1) tie('2x6','Roof tie, one each side',zT+(zr-zT)*.5); tie('2x4','Top tie, one each side',zr-2.0); });
  // big crossed braces against the underside of the sasu
  for(const g of [-1,1]) for(const [a,b] of [[-7.5,-1.5],[1.5,7.5]]) for(const d of [-1,1]){ const x0=5.3,x1=1.2, k=d*g*(x1-x0)/(b-a), m=(x0+x1)/2, n0=-sd-(d>0?0:t)-.004, hw=5.5*I/2*Math.hypot(1,(x1-x0)*q/(b-a))/q, L=Math.hypot(b-a,(x1-x0)*q)+.3;
      add('koya','2x6','Roof brace, crossed','x',[N(g,m-hw,n0),N(g,m+hw,n0),N(g,m+hw,n0-t),N(g,m-hw,n0-t)].map(v=>[...v,k]),a-.15,b+.15,'d',L,{slope:-g*s,fix:1,skew:1}); }
  { const w=1.75*I; for(const [a,b] of [[yF+.02,1.5],[1.5,yB-.02]]) add('koya','4x4','Ridge pole','x',[[0,zr],[w,zr+w*s],[w,zr+nP*q-w*s],[0,zr+nP*q],[-w,zr+nP*q-w*s],[-w,zr+w*s]],a,b,'y',b-a); }
  const pu=[6.32,4.35,2.4,.55]; pu.forEach((x,i)=>{ const w=1.75*I/q, j=i%2?-1.5:1.5; for(const g of [-1,1]){ for(const [a,b] of [[yF+.02,j],[j,yB-.02]]) add('koya','4x4','Roof pole','x',on(g,x-w,x+w,0,nP),a,b,'y',b-a); yS.concat(ys[0],ys[5]).forEach(y=>lash.push([g,x,y])); } });
  const nr=13, r0=yF+t/2, rs=(yB-yF-t)/nr; for(let i=0;i<=nr;i++) for(const g of [-1,1]){ const y=r0+i*rs; add('koya','2x4','Rafter','x',[top(nP),N(g,xe,nP),N(g,xe,nR),top(nR)],y-t/2,y+t/2,'d',1,{slope:-g*s}); }
  { const n=Math.round(xe*q/(5.1*I)), w=xe/n; for(const g of [-1,1]) for(let i=0;i<n;i++){ const c=r0+rs*[4,8,6][i%3], x0=i?i*w:-nR*s/q; for(const [a,b] of [[yF,c],[c,yB]]) add('sheath','1x6','Roof board','x',[i?N(g,x0,nR):top(nR),N(g,(i+1)*w-.006,nR),N(g,(i+1)*w-.006,nB),i?N(g,x0,nB):top(nB)],a,b-.004,'y',b-a,{mat:'deck',board:1}); } }
  let roofA=0; for(const g of [-1,1]){ const A=(xe+nB*s/q)*q*(yB-yF); roofA+=A; add('sheath','Plywood','Roof plywood, 1/2 in','x',[top(nB),N(g,xe,nB),N(g,xe,nY),top(nY)],yF,yB,'y',yB-yF,{mat:'ply',sheet:1,area:A,vol:A*.5*I,slope:-g*s}); }
  const cv=thatch?{nom:'Thatch',mat:'thatch'}:{nom:'Metal',mat:'steel'};
  if(thatch){ const nc=8, w=(xe+.12)/nc; for(const g of [-1,1]){ for(let i=0;i<nc;i++) add('cover','Thatch','Reed-look thatch, laid in courses','x',[i?N(g,i*w-.02,nY):top(nY),N(g,(i+1)*w,nY),N(g,(i+1)*w+.02,nC+.03),i?N(g,i*w-.02,nC+.005):top(nC)],yF-.16,yB+.16,'d',1,{slope:-g*s,mat:'thatch',sheet:1,area:w*q*(yB-yF),vol:w*q*(yB-yF)*.1});
      add('cover','Thatch','Thick eave edge','x',[N(g,xe+.005,nP-.12),N(g,xe+.16,nP-.02),N(g,xe+.14,nC+.05),N(g,xe+.005,nC)],yF-.16,yB+.16,'d',1,{slope:-g*s,mat:'edge',sheet:1,vol:1.2});
      for(const [a,b] of [[yF-.17,yF-.005],[yB+.005,yB+.17]]) add('cover','Thatch','Thick gable edge','x',[top(nP-.1),N(g,xe+.15,nP-.1),N(g,xe+.15,nC),top(nC)],a,b,'d',1,{slope:-g*s,mat:'edge',sheet:1,vol:.8}); } }
  else for(const g of [-1,1]){ const np=Math.ceil((yB-yF+.1)/1.5), tot=yB-yF+.16, w=tot/np; for(let i=0;i<np;i++){ const a=yF-.08+i*w; add('cover','Metal','Standing seam panel','x',[top(nY),N(g,xe+.1,nY),N(g,xe+.1,nC),top(nC)],a,a+w-.003,'d',1,{slope:-g*s,mat:'steel',sheet:1,area:w*xe*q,vol:w*xe*q*.0015}); add('cover','Metal','Standing seam','x',[N(g,.1,nC),N(g,xe+.1,nC),N(g,xe+.1,nC+.1),N(g,.1,nC+.1)],a,a+.05,'d',1,{slope:-g*s,mat:'steel',sheet:1,vol:1e-4}); }
      add('cover','1x8','Eave board','x',on(g,xe+.005,xe+.005+n1/q,nP-.02,nP+7.25*I-.02),yF,yB,'y',yB-yF,{mat:'dark'}); for(const [a,b] of [[yF-n1,yF-.004],[yB+.004,yB+n1]]) add('cover','1x8','Gable edge board','x',[top(nP-.02),N(g,xe,nP-.02),N(g,xe,nP+7.25*I-.02),top(nP+7.25*I-.02)],a,b,'d',1,{slope:-g*s,mat:'dark'}); }
  // ridge cap, ridge pole on top, and crossed timbers astride it
  const nK=nC+(thatch?.2:.06), nU=nK+3.5*I; for(const g of [-1,1]) add('cover',cv.nom,'Ridge cap','x',[top(nC-.04),N(g,1.15,nC-.04),N(g,1.2,nK),top(nK)],yF-.2,yB+.2,'d',1,{slope:-g*s,mat:cv.mat,sheet:1,vol:.5});
  const UX=.55, un=6, uy=i=>yF+1.1+i*(yB-yF-2.2)/(un-1); for(let i=0;i<un;i++) for(const g of [-1,1]){ const y=uy(i)+g*1.76*I, x0=-nU*s/q-UX, x1=2.5/q; add('cover','4x4','Ridge straddler, crossed','x',[N(g,x0,nK),N(g,x1,nK),N(g,x1,nU),N(g,x0,nU)],y-1.75*I,y+1.75*I,'d',1,{slope:-g*s,mat:'dark'}); }
  { const w=1.75*I, zb=zr+nU*q; for(const [a,b] of [[yF-.3,-.25],[-.25,yB+.3]]) add('cover','4x4','Ridge top pole','x',[[0,zb],[w,zb+w*s],[w,zb+w*s+3.5*I],[-w,zb+w*s+3.5*I],[-w,zb+w*s]],a,b,'y',b-a,{mat:'dark'}); }

  // ---- wall panels, set back between the posts. sg: outward
  const face=(pl,at,sg)=>{ const o=(a,b)=>[at+sg*a,at+sg*b]; return {plas:o(h-.075,h-.035),ply:o(h-.117,h-.075),stud:o(h-.4,h-.125),inn:o(h-.444,h-.409),win:o(-.1,.13)}; }; let plyA=0, plasA=0;
  const kw=3.55; // boards below this height outside, plaster above
  const panel=(pl,at,sg,a,b,z0,z1,zn,o={})=>{ const f=face(pl,at,sg), A=(n,nm,zz0,zz1,r,mat,nn='x',e={})=>add('walls',n,nm,pl,rect(a+.004,b-.004,zz0,zz1),r[0],r[1],nn,b-a,{mat,sheet:1,area:(b-a)*(zz1-zz0),vol:(b-a)*(zz1-zz0)*Math.abs(r[1]-r[0]),...e});
      A('Plywood','Wall plywood, 1/2 in',z0,z1,f.ply,'ply'); plyA+=(b-a)*(z1-z0); A('Plaster','Earth-color plaster, inside',z0,z1,f.inn,'plaster2'); plasA+=(b-a)*(z1-z0);
      if(z1>kw){ const c=Math.max(z0,kw); A('Plaster','Earth-color plaster',c,z1,f.plas,'plaster'); plasA+=(b-a)*(z1-c); } if(z0<kw){ const c=Math.min(z1,kw), n=Math.max(1,Math.round((b-a)/(5.4*I))), w=(b-a)/n; for(let i=0;i<n;i++) add('walls','1x6','Wall board','y'===pl?'y':'x',rect(a+i*w,a+(i+1)*w-.012,z0,c),f.plas[0]-sg*.022,f.plas[1],'z',c-z0,{mat:'siding',board:1}); }
      const segs=zn>z0&&zn<z1?[[z0,zn],[zn+5.5*I,z1]]:[[z0,z1]], us=b-a>4?[a+t/2,a+(b-a)/4,(a+b)/2,b-(b-a)/4,b-t/2]:[a+t/2,(a+b)/2,b-t/2]; for(const [c,d] of segs) if(d-c>.2) us.forEach(u=>add('walls','2x4','Wall stud',pl,rect(u-t/2,u+t/2,c,d),f.stud[0],f.stud[1],'z',d-c,{mat:'stud'}));
      if(o.half&&z1-z0>2){ const u=(a+b)/2, [c,d]=o.half; for(const [v0,v1] of [[h-.05,h-.05+n1],[h-.444-n1+.02,h-.444+.02]]) add('walls','1x6','Half post, trim only',pl,rect(u-2.75*I,u+2.75*I,c,d),at+sg*v0,at+sg*v1,'z',d-c,{mat:'dark'}); } };
  const frame=(pl,at,sg,a,b,z0,z1,name)=>{ const f=face(pl,at,sg); for(const z of [z0-t,z1]) add('walls','2x4',z<z0?'Window sill plate':'Window head plate',pl,rect(a,b,z,z+t),f.stud[0],f.stud[1],'x',b-a,{}); wins.push({pl,at,sg,a,b,lo:z0,hi:z1,name}); };
  const bay=(pl,at,sg,a,b,z1,zn,win,half)=>{ if(win){ panel(pl,at,sg,a,b,zS,win-t,zn); frame(pl,at,sg,a,b,win,win+3,'Window'); panel(pl,at,sg,a,b,win+3+t,z1,zn); } else panel(pl,at,sg,a,b,zS,z1,zn,half?{half:[zS,z1]}:{}); };
  for(let i=0;i<5;i++) bay('y',X,1,ys[i]+h,ys[i+1]-h,zk,zNs,i===1||i===3?3.3:0); bay('y',-X,-1,-Y+h,dm-h,zk,zNs,0,1);
  bay('x',-Y,-1,-X+h,xd-h,zH,zN); bay('x',-Y,-1,h,X-h,zH,zN,0,1); bay('x',Y,1,-X+h,xv-h,zH,zN); bay('x',Y,1,xv+h,-h,zH,zN,3.3); bay('x',Y,1,h,X-h,zH,zN,0,1);
  bay('x',dm,1,-X+h,xv-h,zH,zN); panel('x',-Y,-1,xd+h,-h,zN+5.5*I,zH,0);
  // closing the gap between the long beams and the roof
  const zc=x=>zr-s*(x-nR*s/q)+nR/q; for(const g of [-1,1]) for(let i=0;i<5;i++){ const a=ys[i]+h,b=ys[i+1]-h; add('walls','Plywood','Eave closure, plywood and plaster','y',rect(a,b,zH,zc(X)-.03),g*(X-.04),g*(X+.04),'x',b-a,{mat:'plaster',sheet:1,area:(b-a)*1.9,vol:(b-a)*.15}); plyA+=(b-a)*1.9; }
  for(let i=2;i<5;i++) for(let j=0;j<6;j++){ const w=(X+xv-h)/6, x=-X+h+j*w; add('walls','1x6','Veranda ceiling board','x',rect(x,x+w-.01,zT,zT+n1),ys[i],ys[i+1]-.01,'y',3,{mat:'deck',board:1}); }

  // ---- shoji line along the veranda: track, head and the band above
  beam('open','4x6','Shoji head track','y',xv,dm+h,Y-h,F+5.95,{mat:'dark'}); add('open','2x6','Shoji floor track','y',rect(dm+h,Y-h,F-.1,F+.025),xv-.229,xv+.229,'y',Y-dm-2*h,{mat:'dark'});
  for(const [a,b] of [[dm+h,1.5-h],[1.5+h,4.5-h],[4.5+h,Y-h]]) add('open','Plywood','Band over the shoji, plywood and plaster','y',rect(a,b,F+5.95+5.5*I,zT),xv-.09,xv+.09,'x',b-a,{mat:'plaster',sheet:1,area:(b-a)*1.3,vol:(b-a)*.1}); for(const y of [1.5,4.5]) add('open','Plywood','Band over the shoji, plywood and plaster','y',rect(y-h,y+h,F+5.95+5.5*I,zH),xv-.09,xv+.09,'x',2*h,{mat:'plaster',sheet:1,area:.2,vol:.03});
  const shoji={y0:dm+h,y1:Y-h,z0:F+.025,z1:F+5.95,x:xv}, door={a:xd+h,b:-h,lo:zs+t,hi:zN,y:-yo};
  add('open','2x4','Door rail','x',rect(xd-.05,3.2,zN+.12,zN+.12+3.5*I),-yo-.2,-yo-.2+t,'x',3.25-xd,{mat:'dark'});

  // ---- gable triangles
  const ut=x=>zr-sd*q-s*Math.abs(x), ww=1.53, w0=zT+1.35, w1=w0+3.05, hx=z=>(zr-sd*q-z)/s;
  for(const g of [-1,1]){ const at=g*Y, o=(a,b)=>[at+g*a,at+g*b]; const tri=(x0,x1,z0,z1,r,nom,name,mat,ax,e={})=>{ // the part of the triangle inside a box
        const P=[[x0,z0],[x1,z0]], up=x=>Math.min(z1,ut(x)), br=[x1]; for(const c of [0,hx(z1),-hx(z1)]) if(c>x0+1e-4&&c<x1-1e-4) br.push(c); br.push(x0); br.sort((a,b)=>b-a).forEach(x=>P.push([x,Math.max(z0,up(x))])); const A=Math.abs(P.reduce((t,[x,y],i)=>{ const [u,v]=P[(i+1)%P.length]; return t+x*v-u*y; },0)/2); if(A<.02) return; add('gable',nom,name,'x',P.filter((p,i)=>!i||Math.hypot(p[0]-P[i-1][0],p[1]-P[i-1][1])>1e-4),r[0],r[1],ax,ax==='z'?Math.max(up(x0),up(x1),x0<0&&x1>0?up(0):0)-z0:x1-x0,{mat,area:A,vol:A*Math.abs(r[1]-r[0]),...e}); };
    const X0=hx(zT)-.02, T=99; for(const [r,nm,mat] of [[o(-.03,.012),'Gable plywood, 1/2 in','ply'],[o(-.36,-.325),'Plaster inside the gable','plaster2']]) for(const b of [[-X0,-ww,zT,T],[ww,X0,zT,T],[-ww,ww,zT,w0],[-ww,ww,w1,T]]){ tri(...b,r,mat==='ply'?'Plywood':'Plaster',nm,mat,'x',{sheet:1}); }
    const n=Math.round(2*X0/.6), w=2*X0/n, cut=[]; for(let i=0;i<=n;i++) cut.push(-X0+i*w); cut.push(-ww,ww); cut.sort((a,b)=>a-b); for(let i=0;i<cut.length-1;i++){ const a=cut[i],b=cut[i+1]; if(b-a<.03) continue; const B=(z0,z1)=>tri(a,b-.01,z0,z1,o(.014,.014+n1),'1x8','Gable board','siding','z',{board:1}); if(a>=-ww-.01&&b<=ww+.01){ B(zT,w0); B(w1,T); } else B(zT,T); }
    const S=o(-.325,-.033); for(const k of [-1,1]) for(const x of [ww+t/2,3.1,4.5]) if(ut(x+t/2)>zT+.2) add('gable','2x4','Gable stud','x',[[k*(x-t/2),zT],[k*(x+t/2),zT],[k*(x+t/2),ut(x+t/2)],[k*(x-t/2),ut(x-t/2)]],S[0],S[1],'z',ut(x-t/2)-zT,{mat:'stud'}); for(const z of [w0-t,w1]) add('gable','2x4','Gable window plate','x',rect(-ww,ww,z,z+t),S[0],S[1],'x',2*ww,{mat:'stud'});
    for(const k of [-1,1]) add('gable','1x8','Filler board above the sasu','x',[top(.004),N(k,foot-.1,.004),N(k,foot-.1,nR-.004),top(nR-.004)],...o(-.03,-.03+n1),'d',1,{slope:-k*s,mat:'siding'});
    wins.push({pl:'x',at,sg:g,a:-ww,b:ww,lo:w0,hi:w1,name:'Gable window'}); }

  M.forEach(m=>{ if(m.fix||m.axis[0]!=='d'||m.sheet) return; const g=Math.hypot(1,m.slope), v=m.pts.map(([u,z])=>(u+z*m.slope)/g); m.len=Math.max(...v)-Math.min(...v); });
  const sum=f=>M.filter(f).reduce((a,m)=>a+m.vol,0), xE=xe+nC*s/q, W=2*xo, L=2*yo;
  const D={W,L,X,Y,xo,yo,h,F,zs,zS,zk,zH,zT,zN,zr,xe,xE,yF,yB,s,q,pitch,thatch,ys,pu,rs,js,N,sd,nP,nK,nU,lash,hearth,shoji,door,dm,xv,xd,PW,deg:Math.atan(s)*180/Math.PI,peak:zr+nU*q+UX*s,cap:zr+nK*q,eave:zr-s*xe+nP/q,gross:W*L,inside:W*L-(Y-dm)*(-xv+X-6+h),room:(fx1-fx0)*(fy1-fy0),veranda:(X+xv)*(Y-dm-h),domaA:(2*X-2*h)*(dm+Y-h),roofPlan:2*xE*(yB-yF),roofA,plyA,plasA,concrete:sum(m=>m.nom==='Concrete'),npier:piers.length,nstone:piers.length+small.length,foot};
  return {members:M,wins,D};
}

export const volume = m => { if(m.skew) return m.len*1.5*5.5/144; if(m.vol) return m.vol; let a=0; const p=m.pts; for(let i=0;i<p.length;i++){const [x,y]=p[i],[u,v]=p[(i+1)%p.length];a+=x*v-u*y;} return Math.abs(a/2)*(m.b-m.a); };
export const lbs = m => volume(m)*(/treated/.test(m.nom)?TREATED:PCF);
export const nominalBF = (nom,ft) => { const [a,b]=nom.split('x').map(v=>parseInt(v)); return a*b/12*ft; };
// Pack cut lengths into even stock lengths (first fit, longest first).
export function takeoff(ms){
  const by={}; ms.forEach(m=>{ if(!m.sheet) (by[m.nom]??=[]).push(m); });
  return Object.entries(by).map(([nom,list])=>{
    const sorted=[...list].sort((a,b)=>b.len-a.len), feet=b=>b.reduce((t,x)=>t+x.size,0);
    const pack=base=>{ const bins=[]; sorted.forEach(m=>{ const need=m.len+.03; let b=bins.find(b=>b.left>=need);
      if(!b){ const size=Math.max(Math.ceil((m.len-1e-6)/2)*2, base); b={size,left:size+.03}; bins.push(b);} b.items??=[]; b.items.push({m,at:b.size+.03-b.left}); b.left-=need; }); return bins; };
    const bins=[16,14,12,10,8].map(pack).reduce((a,b)=>feet(b)<feet(a)?b:a);
    const stock={}; bins.forEach(b=>stock[b.size]=(stock[b.size]||0)+1);
    const parts={}; list.forEach(m=>{ const p=parts[m.name]??={n:0,lo:1e9,hi:0}; p.n++; p.lo=Math.min(p.lo,m.len); p.hi=Math.max(p.hi,m.len); });
    return {nom,bins,count:list.length,stock,parts,lf:feet(bins),bf:nominalBF(nom,feet(bins)),heavy:Math.max(...list.map(lbs))};
  }).sort((a,b)=>nominalBF(b.nom,1)-nominalBF(a.nom,1));
}

// First-pass hand checks. 2x and 4x lumber is No. 2 Douglas fir with its size bonus, 6x10 beams No. 1 at 1,350 psi. Snow load duration 1.15, wind and earthquake 1.6.
export function checks({members,D}, snow=50){
  const out=[], put=(name,use,lim,unit,how)=>out.push({name,use,lim,unit,how,r:use/lim}), S=(b,d)=>b*d*d/6;
  const roofLb=members.filter(m=>['sasu','koya','sheath'].includes(m.layer)).reduce((t,m)=>t+lbs(m),0)+members.filter(m=>m.layer==='cover'&&!m.sheet).reduce((t,m)=>t+lbs(m),0)+D.roofA*(D.thatch?5.75:2);
  const dead=roofLb/D.roofPlan, wr=snow+dead, sp=3, half=D.foot; // lb per sq ft of plan
  const V=wr*D.xE*sp, rise=D.zr-D.zT, Hz=wr*sp*half*half/2/rise, w=wr*sp, Mb=w*half*half/8;
  const ax=(V*D.s+Hz)/D.q/(3.5*5.5), fb=Mb*12/S(3.5,5.5); put('Main roof timbers, sasu',fb+ax,900*1.3*1.15,'psi',`4x6s 3 ft apart, full snow, bending and push along the timber added together. The ties at mid height are ignored`);
  put('Main roof timbers in wind',16*sp*(half*D.q)**2/8*12/S(3.5,5.5),900*1.3*1.6,'psi',`16 lb per sq ft square on to a ${(half*D.q).toFixed(1)} ft long slope`);
  put('Spreading at the feet',Hz,2.5*3.5*180*1.15,'lb','Outward push of each sasu against the 3 1/2 x 2 1/2 in of wood left beyond its slot. Steep roofs push out far less than low ones');
  const ps=D.pu[1]-D.pu[2], c=-D.Y-D.yF, perp=ps*D.q*((snow/D.q+dead/D.q)*1); put('Roof poles past the gable',perp*c*c/2*12/S(3.5,3.5),900*1.5*1.15,'psi',`4x4s about ${(ps*D.q).toFixed(1)} ft apart, holding up ${ftx(c)} of roof beyond the front wall`);
  const tail=(D.xe-D.pu[0])*D.q, wt2=(snow/D.q/D.q+dead/D.q/D.q)*D.rs; put('Rafter tails at the eaves',wt2*tail*tail/2*12/S(1.5,3.5),900*1.5*1.15*1.15,'psi',`2x4s ${Math.round(D.rs*12)} in apart, running ${ftx(tail)} past the lowest pole`);
  put('Long beam over the veranda',V*3*12/S(5.5,9.5)+20*81/8*12/S(5.5,9.5),1350*1.15,'psi','A 6x10 spanning 9 ft with two crossing beams landing on it, so the view stays open');
  put('Floor joists, bending',50*D.js*4.5**2/8*12/S(1.5,5.5),900*1.3,'psi','2x6s on girders 4 1/2 ft apart, with 40 lb per sq ft of people and things');
  const wallH=D.zH-D.zS, pl=5.54, side=(D.cap-D.eave)*(D.yB-D.yF)+D.L*(D.eave-D.zH/2), Vw=16*side/2; put('Front wall pushed by wind',Vw,pl*532,'lb','Half the wind on a long side, against the 5 1/2 ft plywood panel beside the door, nailed at 4 in. The narrow panel on the other side of the door is ignored');
  const wt=members.reduce((t,m)=>t+(['Concrete','Stone','Metal','Thatch','Plaster','Sand'].includes(m.nom)?0:lbs(m)),0)+D.roofA*(D.thatch?5.75:2)+D.plasA*3+600;
  const Ve=.7*.83/6.5*(wt+.2*snow*D.roofPlan)/2; put('Front wall, earthquake',Ve,pl*380,'lb','Half the sideways push at the top of the D1 range, with a fifth of the snow on the roof');
  const arm=D.X, Mo=16*((D.cap-D.eave)*(D.yB-D.yF)*(D.cap+D.eave)/2+D.L*D.eave**2/2), hold=wt+D.concrete*150*.9; put('Tipping over in wind',Mo/1000,.6*hold*arm/1000,'kip-ft',`85 mph on the long side, no snow, against the weight of the house and its footings. Without the footings it would use ${Math.round(Mo/(.6*wt*arm)*100)}%, so the posts must be strapped down`);
  const Pp=V*1.5+V/2+1100; put('Soil under the veranda corner',Pp/(D.PW*D.PW),1500,'psf','The busiest 28 in square pad. 1,500 psf is the usual limit for untested soil');
  Object.assign(D,{wt,roofLb,dead,thrust:Hz}); return {list:out,wt};
}
const ftx=f=>{ const i=Math.round(f*12); return `${Math.floor(i/12)} ft${i%12?' '+i%12+' in':''}`; };
