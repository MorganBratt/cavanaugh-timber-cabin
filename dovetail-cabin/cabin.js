// Parametric cabin of bought, squared timbers with half-dovetail corners.
// Units are feet; z is up. The door faces -y. Two kinds of piece: wall timbers (a run of cross-sections, so the dovetails, notches and
// corbels are really cut) and prisms (an outline in the (x,z) or (y,z) plane, given a thickness along the other axis).

export const ACTUAL = { // nominal size -> planed inches
  '6x8':[5.5,7.5],'4x8':[3.5,7.25],'6x8 treated':[5.5,7.5],'4x8 treated':[3.5,7.25],'2x12':[1.5,11.25],'2x8':[1.5,7.25],'2x6':[1.5,5.5],'2x4':[1.5,3.5],'1x8':[.75,7.25],'1x6':[.75,5.5]
};
const I = 1/12, PCF = 34, WET = 41, TREATED = 53, DRY = 34; // lb per cubic foot: framing lumber, green timbers as delivered, pressure treated timbers, timbers once dry

export const LAYERS = [
  {id:'footing', who:'You, with a concrete delivery or a mixer', name:'Ten concrete piers', step:'Dig ten holes past the 12 in frost line by hand, shifting one a few inches if it meets a big root. Pour a 30 in square pad in each, then a 12 in round pier.'},
  {id:'sill', who:'You and a helper', name:'First timbers', step:'Bolt the two long treated timbers to the piers over sill seal. Cut the first dovetails on them, then drop the two end timbers on. Check the diagonals until they match.'},
  {id:'joists', who:'You', name:'Floor joists', step:'Bolt a 2x8 ledger along the inside of each long timber and hang 2x8 joists, no more than 16 in apart.'},
  {id:'deck', who:'You', name:'Plank floor', step:'Lay 2x6 tongue and groove planks. This is your dry, level workbench for cutting the rest of the timbers.'},
  {id:'walls', who:'You and a helper', name:'Dovetailed walls', step:'Every corner uses the same two cuts, so make one plywood pattern and mark every timber from it. Cut on sawhorses, set the timber, and pin it to the one below. Cut the pieces beside the openings to length first, so few are full length. The top two long timbers step out to carry the roof.'},
  {id:'gable', who:'You', name:'Framed gables', step:'Frame the two triangles with studs and board them. There are no corners up there for a dovetail to lock. An upright offcut of wall timber carries each end of the ridge.'},
  {id:'roof', who:'You and a helper', name:'Ridge and rafters', step:'Lift four 2x12s one at a time and bolt them together in place, so there is no heavy ridge to hoist. Then set the 2x6 rafters, notched over the ridge and the top timbers.'},
  {id:'sheath', who:'You', name:'Roof boards and plywood', step:'Nail 1x6 tongue and groove boards across the rafters, good face down. They are the ceiling. Nail 1/2 in plywood on top, which stiffens the roof against wind and earthquakes.'},
  {id:'cover', who:'You', name:'Roof covering', step:'Roll out underlayment, then screw down metal panels cut to length. Metal is light, sheds snow and needles, and does not burn. Cedar shakes look older and weigh a little more.'},
  {id:'open', who:'You', name:'Door and windows', step:'Line each opening with a frame that slides on a wood key and is not nailed to the timbers. Keep the gap at the top, because the walls shrink down a little as they dry.'},
  {id:'chink', who:'You', name:'Chinking', step:'Push foam backer rod into each gap from both sides and tool flexible log chinking over it. Leave this until the timbers have had a few dry months.'},
  {id:'step', who:'You', name:'Steps and stones', step:'Stack six treated timbers for the steps, with 3/4 in spacers between the layers so every rise is 6 1/4 in. Lay loose stones between the piers, leaving gaps for air.'},
  {id:'furn', who:'You', name:'Furniture', step:'Optional, and not in the materials list. A table under the big window, a bench and some shelves.'}
];

export function build(p = {}) {
  const nomT = p.wall===6?'6x8':'4x8', metal = p.metal ?? 1;
  const T=ACTUAL[nomT][0]*I, h=ACTUAL[nomT][1]*I, c=8*I, e=1.5*I, W=12-2*e, L=16-2*e, ds=.25; // T thick, h tall, c rise per course, e how far tails stick out, ds dovetail slope 1 in 4
  const xo=W/2, yo=L/2, xw=xo-T/2, yw=yo-T/2, zb=10*I, NL=13, NG=12, t=1.5*I, n1=.75*I, s=8/12, q=Math.hypot(1,s);
  const M=[], rods=[], wins=[];
  const add=(layer,nom,name,plane,pts,a,b,axis,len,o={})=>{ if(a>b)[a,b]=[b,a]; const m={id:M.length,layer,nom,name,plane,pts,a,b,axis,len,mat:'stud',...o}; M.push(m); return m; };
  const rect=(u0,u1,z0,z1)=>[[u0,z0],[u1,z0],[u1,z1],[u0,z1]];
  const zL=k=>zb+h/2+k*c, zG=k=>zL(k)+c/2, zT=zL(NL-1)+h/2; // centre heights of long and end timbers, top of the long walls
  const F=zb+8.75*I, OF=2, OB=1.25, yF=-yo-OF, yB=yo+OB, xe=xo+18*I;

  // ---- piers. The end ones sit under the ridge posts
  const piers=[]; for(const g of [-1,1]) for(const j of [-1,-1/3,1/3,1]) piers.push([g*xw,j*yw,zb]); for(const g of [-1,1]) piers.push([0,g*yw,zG(0)-h/2]);
  const oct=[...Array(24)].map((_,i)=>{ const a=(i+.5)*2*Math.PI/24; return [.5*Math.cos(a),.5*Math.sin(a)]; });
  for(const [x,y,top] of piers){ add('footing','Concrete','Footing pad, 30 in square x 10 in','x',rect(x-1.25,x+1.25,-1-10*I,-1),y-1.25,y+1.25,'x',2.5,{mat:'concrete',sheet:1,vol:6.25*10*I});
    add('footing','Concrete','Round pier, 12 in','x',oct.map(([a,b])=>[x+a,b]),-1,top,'y',top+1,{mat:'concrete',sheet:1,vol:Math.PI*.25*(top+1),up:y}); }

  // ---- openings. k0..k1 are the courses taken out
  const op=(wall,name,size,u,w,k0,k1,z,lo)=>({wall,name,size,u0:u-w/2,u1:u+w/2,k0,k1,z0:lo??z(k0-1)+h/2,z1:z(k1+1)-h/2});
  const O=[op('front','Door','34 x 78',2.2,37.5*I,1,NG-2,zG,F),op('right','Big window','36 x 36',.4,39.5*I,6,10,zL),op('left','Side window','24 x 36',-2.6,27.5*I,6,10,zL),op('back','Back window','24 x 36',-2.7,27.5*I,5,9,zG)];

  // ---- wall timbers. A station is [position along, bottom, top at the inside face, top at the outside face]
  const wall=(w,k)=>{ const gab=w==='front'||w==='back', zc=(gab?zG:zL)(k), sg=w==='front'||w==='left'?-1:1, at=sg*(gab?yw:xw), cr=gab?xw:yw, full=(gab?xo:yo)+e;
    const out=!gab&&k>=NL-2?(k===NL-1?OF:1):0, over=gab||k>0, under=gab||k<NL-1; // over: sits on a crossing timber. under: a crossing timber sits on it
    const cuts=O.filter(o=>o.wall===w&&k>=o.k0&&k<=o.k1), seg=[]; let u=-(out?yo+out:full); for(const o of cuts){ seg.push([u,o.u0]); u=o.u1; } seg.push([u,full]);
    for(const [a,b] of seg){ const bot=zc-h/2, top=zc+h/2, S=[], R=u=>{ const d=cr-Math.abs(u); return Math.max(bot,zc-c/4+ds*d); }, hi=zc+c/4+ds*T/2, lo=zc+c/4-ds*T/2;
      const joint=(u,fl)=>[u,over?R(u):bot,...(under?[hi,lo]:[top,top])], plain=u=>[u,bot,top,top];
      if(a<-cr){ const i=-(cr-T/2); if(out){ const cut=Math.min(.45,out*.6); S.push([a,bot+.3,top,top],[a+cut,bot,top,top],plain(-(cr+T/2)),joint(-(cr+T/2))); } else S.push(joint(a)); S.push(joint(i),plain(i)); } else S.push(plain(a));
      if(w==='front'&&k===0){ const d=O[0]; S.push(plain(d.u0),[d.u0,bot,F,F],[d.u1,bot,F,F],plain(d.u1)); }
      if(b>cr){ const i=cr-T/2; S.push(plain(i),joint(i),joint(b)); } else S.push(plain(b));
      let vol=0; for(let i=1;i<S.length;i++){ const A=S[i-1],B=S[i]; vol+=(B[0]-A[0])*T*(((A[2]+A[3])/2-A[1])+((B[2]+B[3])/2-B[1]))/2; }
      const name=k===0?(gab?'First end timber':'First long timber'):out?(k===NL-1?'Top timber, carries the porch eave':'Stepped timber, under the top one'):cuts.length?(w==='front'?'Timber beside the door':'Timber beside a window'):gab?'End wall timber':'Long wall timber';
      M.push({id:M.length,layer:k===0?'sill':'walls',nom:k===0&&!gab?nomT+' treated':nomT,name,tim:1,al:gab?'x':'y',at,sg,T,S,a,b,len:b-a,vol,lv:gab?2*k+1:2*k,mat:'tim'}); } };
  for(let k=0;k<NL;k++) for(const w of ['left','right','front','back']) if(w==='left'||w==='right'||k<NG) wall(w,k);

  // ---- floor
  const xi=xo-T-.004, jt=F-t, jb=jt-7.25*I, yi=yo-T-.01;
  for(const g of [-1,1]) add('joists','2x8','Ledger, bolted to the first timber','x',rect(g*xi,g*(xi-t),jb,jt),-yi+.05,yi-.05,'y',2*yi-.1,{mat:'timber'});
  const nj=Math.ceil((2*yi-.2)/(16*I)), js=(2*yi-.2-t)/nj; for(let i=0;i<=nj;i++){ const y=-yi+.1+t/2+i*js; add('joists','2x8','Floor joist','x',rect(-xi+t,xi-t,jb,jt),y-t/2,y+t/2,'x',2*(xi-t),{mat:'timber'}); }
  const nb=Math.ceil(2*xi/(5.1*I)), bw=2*xi/nb; for(let i=0;i<nb;i++){ const cut=[0,1,-1][i%3]*js*2+(nj%2?js/2:0); for(const [a,b] of [[-yi,cut],[cut,yi]]) add('deck','2x6','Floor plank','x',rect(-xi+i*bw,-xi+(i+1)*bw-.008,jt,F),a,b-.004,'y',b-a,{mat:'deck'}); }

  // ---- roof. U(x) is the underside of the rafters, N(x,n) a point on the slope, n out from that underside
  const seat=2.5*I, xs=xo-seat, zr=zT+s*xs, U=x=>zr-s*Math.abs(x), N=(g,x,n)=>[g*(x+n*s/q),zr-s*x+n/q], rd=5.5*I, rw=2*t, zR=U(rw-seat), zRb=zR-11.25*I;
  for(let i=0;i<4;i++) add('roof','2x12','Ridge ply','x',rect(-rw+i*t+.003,-rw+(i+1)*t-.003,zRb,zR),yF,yB,'y',yB-yF,{mat:'timber'});
  const up=rd*q, nr=8, rs=(2*yw)/nr, ry=[yF+t/2,...[...Array(nr+1)].map((_,i)=>-yw+i*rs),yB-t/2];
  for(const y of ry) for(const g of [-1,1]) add('roof','2x6','Rafter','x',[[0,zR],[rw,zR],[rw,U(rw)],[xs,zT],[xo,zT],[xo,U(xo)],[xe,U(xe)],[xe,U(xe)+up],[0,zr+up]].map(([x,z])=>[g*x,z]),y-t/2,y+t/2,'d',1,{slope:-g*s,mat:'timber'});
  for(let i=0;i<nr;i++) for(const g of [-1,1]) add('roof','2x8','Block between rafters','x',[[xs-t,zT],[xs,zT],[xs,U(xs)+up],[xs-t,U(xs-t)+up]].map(([x,z])=>[g*x,z]),-yw+i*rs+t/2,-yw+(i+1)*rs-t/2,'y',rs-t,{mat:'timber'});
  const nro=Math.round((xe*q)/(5.1*I)), pr=xe/nro; for(const g of [-1,1]) for(let i=0;i<nro;i++){ const cut=ry[[4,6,5][i%3]]; for(const [a,b] of [[yF,cut],[cut,yB]]) add('sheath','1x6','Roof board','x',[N(g,i?i*pr:-rd*s/q,rd),N(g,(i+1)*pr-.008,rd),N(g,(i+1)*pr-.008,rd+n1),N(g,i?i*pr:-(rd+n1)*s/q,rd+n1)],a,b-.004,'y',b-a,{mat:'deck',board:1}); }
  const n2=rd+n1, n3=n2+.5*I; let roofA=0;
  const slab=(layer,nom,name,n0,na,x1,o={})=>{ for(const g of [-1,1]){ const A=x1*q*(yB-yF); if(nom==='Plywood') roofA+=A; add(layer,nom,name,'x',[N(g,-n0*s/q,n0),N(g,x1,n0),N(g,x1,na),N(g,-na*s/q,na)],yF,yB,'y',yB-yF,{sheet:1,area:A,vol:A*(na-n0),slope:-g*s,...o}); } };
  slab('sheath','Plywood','Roof plywood, 1/2 in',n2,n3,xe,{mat:'ply'});
  for(const g of [-1,1]){ const x0=xe+.1; add('sheath','1x8','Eave board','x',[[g*(x0-.1),U(xe)+up-7.25*I],[g*(x0-.1+n1),U(xe)+up-7.25*I],[g*(x0-.1+n1),U(xe)+up-.07],[g*(x0-.1),U(xe)+up-.07]],yF,yB,'y',yB-yF,{mat:'edge'});
    for(const [y0,y1] of [[yF-n1,yF],[yB,yB+n1]]) add('sheath','1x8','Gable edge board','x',[N(g,-(n3-7.25*I)*s/q,n3-7.25*I),N(g,xe,n3-7.25*I),N(g,xe,n3),N(g,-n3*s/q,n3)],y0,y1,'d',1,{slope:-g*s,mat:'edge'}); }
  const th=metal?.02:.12, LSl=xe+.12;
  if(metal){ for(const g of [-1,1]){ const np=Math.ceil((yB-yF+.1)/3), y0=yF-.09, tot=yB-yF+.18; for(let i=0;i<np;i++){ const a=y0+i*3, b=Math.min(a+3,y0+tot), A=(b-a)*LSl*q; add('cover','Metal','Roof panel, 3 ft wide','x',[N(g,-n3*s/q,n3),N(g,LSl,n3),N(g,LSl,n3+.02),N(g,-(n3+.02)*s/q,n3+.02)],a,b-.004,'d',LSl*q,{slope:-g*s,mat:'steel',sheet:1,area:A,vol:A*.0015}); for(const r of [0,1,2]) if(a+r+.06<b) add('cover','Metal','Roof panel rib','x',[N(g,.02,n3),N(g,LSl,n3),N(g,LSl,n3+.085),N(g,.02,n3+.085)],a+r,a+r+.07,'d',1,{slope:-g*s,mat:'steel',sheet:1,vol:1e-4}); }
      add('cover','Metal','Ridge cap','x',[N(g,-(n3+.09)*s/q,n3+.09),N(g,.5,n3+.09),N(g,.5,n3+.11),N(g,-(n3+.11)*s/q,n3+.11)],yF-.1,yB+.1,'y',yB-yF,{slope:-g*s,mat:'steel',sheet:1,vol:.01}); } }
  else { const LS=LSl*q, nc=Math.round(LS/(10*I)), cs=LS/nc; for(const g of [-1,1]) for(let i=0;i<nc;i++){ const d0=i*cs, d1=d0+cs, P=[N(g,d0/q,n3),N(g,d1/q,n3),N(g,d1/q,n3+.115),N(g,d0/q,n3+.035)]; let u=yF-.1, j=0; while(u<yB+.05){ let w=.32+((j*7+i*5+(g>0?3:0))%11)/11*.38; if(u+w>yB-.15) w=yB+.1-u; add('cover','Shakes','Cedar shakes','x',P,u,u+w-.012,'d',1,{slope:-g*s,mat:'shake',sheet:1,board:1,area:cs*w,vol:cs*w*.06}); u+=w; j++; } }
    for(const g of [-1,1]) add('cover','1x6','Ridge board','x',[N(g,-.06,n3+.09),N(g,5.5*I/q,n3+.12),N(g,5.5*I/q,n3+.12+n1),N(g,-.06,n3+.09+n1)],yF-.1,yB+.1,'y',yB-yF+.2,{mat:'trim'}); }

  // ---- framed gables
  const zg=zG(NG-1)+h/2, nomS=nomT==='6x8'?'2x6':'2x4', sd=ACTUAL[nomS][1]*I, xg=xo-T-.01, pw=h/2;
  for(const g of [-1,1]){ const y0=g*yw-sd/2, y1=g*yw+sd/2; add('gable',nomS,'Gable plate','x',rect(-xg,xg,zg,zg+t),y0,y1,'x',2*xg,{mat:'timber'});
    add('gable',nomT,'Ridge post, from an offcut','x',rect(-pw,pw,zg+t,zRb),g*yw-T/2,g*yw+T/2,'z',zRb-zg-t,{mat:'timber'});
    for(const k of [-1,1]) for(const x of [1.75,3.5,xg-t/2]) add('gable',nomS,'Gable stud','x',[[k*(x-t/2),zg+t],[k*(x+t/2),zg+t],[k*(x+t/2),U(x+t/2)],[k*(x-t/2),U(x-t/2)]],y0,y1,'z',U(x-t/2)-zg-t,{mat:'timber'});
    const so=g*yo, face=(z0,top,o0,o1,nom,name,mat,step)=>{ const n=Math.ceil(2*xg/step), w=2*xg/n; for(let i=0;i<n;i++){ const a=-xg+i*w, b=a+w-.01, P=[[a,z0],[b,z0],[b,top(b)]]; if(a<0&&b>0) P.push([0,top(0)]); P.push([a,top(a)]); add('gable',nom,name,'x',P,so+g*o0,so+g*o1,'z',Math.max(top(a),top(b))-z0,{mat}); } };
    add('gable','Plywood','Gable plywood, 1/2 in','x',[[-xg,zg-.02],[xg,zg-.02],[xg,U(xg)+up-.01],[0,U(0)+up-.01],[-xg,U(xg)+up-.01]],so,so+g*.5*I,'x',2*xg,{mat:'ply',sheet:1,area:xg*(U(xg)+U(0)+2*up-2*zg),vol:xg*(U(xg)+U(0)+2*up-2*zg)*.5*I});
    face(zg-.09,x=>U(x)+up-.012,.5*I,.5*I+n1,'1x8','Gable siding','siding',7*I);
    const rows=Math.ceil((U(0)-zg)/(5.1*I)); for(let i=0;i<rows;i++) for(const k of [-1,1]){ const a=zg+i*5.1*I, b=Math.min(a+5.1*I-.008,zRb), lim=z=>Math.min(xg,(zr-z)/s), x0=pw; if(a>=zRb-.05) continue; add('gable','1x6','Gable lining','x',[[k*x0,a],[k*lim(a),a],[k*lim(b),b],[k*x0,b]],so-g*(T+.002),so-g*(T+n1),'x',lim(a)-x0,{mat:'deck',board:1}); } }

  // ---- frames in the openings, with the settling gap on top covered by loose boards
  for(const o of O){ const gab=o.wall==='front'||o.wall==='back', door=o.name==='Door', sg=o.wall==='left'||o.wall==='front'?-1:1, at=sg*(gab?yw:xw), pl=gab?'x':'y', nom=nomT==='6x8'?'2x8':'2x6', d=ACTUAL[nom][1]*I/2, set=(door?3:2.5)*I, zt=o.z1-set, B=(n,u0,u1,z0,z1,ax,len)=>add('open',nom,n,pl,rect(u0,u1,z0,z1),at-d,at+d,ax,len,{mat:'trim'});
    B(door?'Door head':'Window head',o.u0+.01,o.u1-.01,zt-t,zt,'x',o.u1-o.u0-.02); for(const u of [o.u0+.01,o.u1-t-.01]) B(door?'Door jamb':'Window jamb',u,u+t,o.z0,zt-t,'z',zt-t-o.z0);
    for(const f of [-1,1]){ const a=at+f*(T/2+.002), b=a+f*n1; add('open','1x6','Trim over the settling gap',pl,rect(o.u0-.3,o.u1+.3,zt-.1,zt-.1+5.5*I),a,b,'x',o.u1-o.u0+.6,{mat:'trim'}); for(const u of [o.u0-.3,o.u1-.06]) add('open','1x6','Side trim',pl,rect(u,u+.36,o.z0,zt-.1),a,b,'z',zt-.1-o.z0,{mat:'trim'}); if(!door) add('open','1x6','Trim under the window',pl,rect(o.u0-.38,o.u1+.38,o.z0-5.5*I+.02,o.z0+.02),a,b+f*.03,'x',o.u1-o.u0+.76,{mat:'trim'}); }
    Object.assign(o,{at,sg,gab,a:o.u0+t+.01,b:o.u1-t-.01,lo:o.z0,hi:zt-t,set}); if(!door) wins.push(o); }

  // ---- chinking in every gap, set back from the faces
  for(const w of ['left','right','front','back']){ const gab=w==='front'||w==='back', sg=w==='front'||w==='left'?-1:1, at=sg*(gab?yw:xw), z=gab?zG:zL, end=(gab?xw:yw)-T/2, n=gab?NG:NL;
    for(let k=0;k<n-1;k++){ const cut=O.filter(o=>o.wall===w&&k+1>=o.k0&&k<=o.k1), seg=[]; let u=-end; for(const o of cut){ seg.push([u,o.u0]); u=o.u1; } seg.push([u,end]); for(const [a,b] of seg) add('chink','Chinking','Chinking over backer rod',gab?'x':'y',rect(a,b,z(k)+h/2,z(k+1)-h/2),at-T/2+.035,at+T/2-.035,'x',b-a,{mat:'mortar',sheet:1,area:b-a,vol:.02}); } }

  // ---- steel rods from the first timber to the top of the wall, clear of the corners
  const rod=(x,y,long)=>{ rods.push([x,y]); const z0=(long?zL:zG)(0)-h/2+.05, z1=long?zT+.02:zg+.02; add('walls','Steel','Threaded rod, 5/8 in','x',rect(x-.026,x+.026,z0,z1),y-.026,y+.026,'z',z1-z0,{mat:'metal',sheet:1,area:0,lb:(z1-z0)*1.04}); };
  for(const g of [-1,1]) for(const j of [-1,1]){ rod(g*xw,j*(yw-1),1); } for(const o of O.slice(1,3)) for(const u of [o.u0-.4,o.u1+.4]) rod(o.at,u,1); for(const x of [-(xw-1),O[0].u0-.4,O[0].u1+.4]) rod(x,-yw,0); for(const x of [-(xw-1),O[3].u1+.4,xw-1]) rod(x,yw,0);

  // ---- two steps of stacked treated timber
  const dx=(O[0].u0+O[0].u1)/2, sh=5.5*I, sw=7.5*I; for(let i=0;i<4;i++) add('step','6x8 treated','Step timber','y',rect(-yo-.14-(i+1)*sw,-yo-.14-i*sw-.01,n1,n1+sh),dx-2,dx+2,'x',4,{mat:'timber'}); for(let i=0;i<2;i++) add('step','6x8 treated','Step timber','y',rect(-yo-.14-(i+1)*sw,-yo-.14-i*sw-.01,2*n1+sh,2*n1+2*sh),dx-2,dx+2,'x',4,{mat:'timber'});

  M.forEach(m=>{ if(m.tim||m.axis[0]!=='d'||m.sheet) return; const g=Math.hypot(1,m.slope), v=m.pts.map(([u,z])=>(u+z*m.slope)/g); m.len=Math.max(...v)-Math.min(...v); });
  const sum=f=>M.filter(f).reduce((a,m)=>a+m.vol,0);
  const D={W,L,xo,yo,xw,yw,T,h,c,e,F,zb,zE:zT,zr,xe,yF,yB,s,q,metal,nomT,peak:zr+(n3+th)*q,gross:W*L,inside:(W-2*T)*(L-2*T),crown:(W+2*e)*(L+2*e),roofPlan:2*xe*(yB-yF),roofA,concrete:sum(m=>m.mat==='concrete'),eave:zT-F,js,rs,span:2*(xi-t),O,rods:rods.length,OF,OB,piers,r:T/2,door:O[0],ds,zg,zL,zG};
  return {members:M,wins,D};
}

export const volume = m => { if(m.vol) return m.vol; let a=0; const p=m.pts; for(let i=0;i<p.length;i++){const [x,y]=p[i],[u,v]=p[(i+1)%p.length];a+=x*v-u*y;} return Math.abs(a/2)*(m.b-m.a); };
export const isTimber = nom => /^[46]x8/.test(nom);
// Timbers are weighed as they arrive, before any notch is cut.
export const lbs = m => m.lb ?? (isTimber(m.nom)?m.len*ACTUAL[m.nom][0]*ACTUAL[m.nom][1]/144*(/treated/.test(m.nom)?TREATED:WET):volume(m)*PCF);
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

// First-pass hand checks. Framing is No. 2 Douglas fir, 4x8s the same with its size bonus, 6x8s a No. 2 post at 750 psi. Snow load duration 1.15, wind and earthquake 1.6.
export function checks({members,D}, snow=50){
  const out=[], put=(name,use,lim,unit,how)=>out.push({name,use,lim,unit,how,r:use/lim}), [b,d]=ACTUAL[D.nomT], Ft=D.nomT==='4x8'?900*1.3:750;
  const dead=(D.metal?8:10)*D.q, wr=snow+dead, B=2*D.yw, w=wr*D.xw+16; // the ridge takes half of each slope
  const a=D.OF+D.T/2, ob=D.OB+D.T/2, S4=4*1.5*11.25**2/6, I4=4*1.5*11.25**3/12;
  put('Ridge, bending',w*B*B/8*12/S4,900*1.15*1.15,'psi',`Four 2x12s bolted together, spanning ${B.toFixed(1)} ft between the gable posts and carrying half the roof at ${Math.round(wr)} lb per sq ft`);
  const wl=(dead*D.xw+16)*1.5+snow*D.xw; put('Ridge, sag',5*wl/12*(B*12)**4/(384*1.6e6*I4),B*12/240,'in','Full snow, with half as much again added to the roof weight for slow creep');
  put('Rafters, bending',wr*D.rs*D.xw**2/8*12/(1.5*5.5**2/6),900*1.3*1.15*1.15,'psi',`2x6s about ${Math.round(D.rs*12)} in apart, from ridge to wall`);
  put('Floor joists, bending',52*D.js*D.span**2/8*12/(1.5*7.25**2/6),900*1.2*1.15,'psi',`2x8s about ${Math.round(D.js*12)} in apart, spanning ${D.span.toFixed(1)} ft, with 40 lb per sq ft of people and things`);
  put('Long wall pushed sideways by wind',16*(D.eave/2+2)*B*B/8*12/(2*d*b*b/6),Ft*1.6,'psi',`The top two timbers alone, lying flat and spanning ${B.toFixed(1)} ft from corner to corner, with the rest of the wall ignored`);
  put('Top timber over the big window',(wr*(D.xw/2+1.5)*(40/12)**2/8)*12/(b*d*d/6),Ft*1.15,'psi','One timber carrying the rafters across the opening');
  const Rf=w*((B+a)**2-ob**2)/(2*B), P=Rf+D.W/2*D.eave*b/12*.95*DRY+6.1*150*.45; put('Soil under the door wall pier',P/6.25,1500,'psf','A 30 in square pad straight under the front ridge post. 1,500 psf is the usual limit for untested soil');
  const walls=members.filter(m=>m.tim).reduce((t,m)=>t+m.vol*DRY,0), roofW=dead*D.roofPlan, gab=2*350, up=roofW+gab+.5*walls+.2*snow*D.roofPlan, V=.7*.83/2*up, pins=5, pin=1118*1.6;
  put('Pins between timbers, earthquake',V/2/pins,pin,'lb','Force on each 5/8 in steel pin in the door wall, at the top of the D1 range, with a fifth of the snow on the roof. Five pins a course, with the dovetails and rods held in reserve');
  const wt=roofW+gab+walls+D.W*D.L*8; put('Tipping over, earthquake',V*D.zE/1000,.6*(wt+.2*snow*D.roofPlan)*D.xw/1000,'kip-ft','Sideways push at the eaves against the weight of the cabin');
  put('Tipping over, wind',16*D.L*D.peak*D.peak/2/1000,.6*wt*D.xw/1000,'kip-ft','16 lb per sq ft over the full height of a long side, against the weight of the cabin with no snow. Roof uplift is not checked');
  D.wt=wt; D.roofW=roofW; D.wallW=walls; return {list:out,wt};
}
