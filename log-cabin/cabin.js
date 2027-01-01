// Parametric round-log cabin inspired by Richard Proenneke's 1968 cabin at Twin Lakes, Alaska.
// Units are feet; z is up. The door faces -y. Two kinds of piece: round logs (a centre line, a radius and a fix() that carves notches
// and grooves) and prisms (an outline in the (x,z) or (y,z) plane, given a thickness along the other axis).

export const ACTUAL = { // nominal size -> actual inches
  '1x6':[.75,5.5],'1x8':[.75,7.25],'2x6':[1.5,5.5],'2x8':[1.5,7.25],'12 in log':[12,12],'10 in log':[10,10],'8 in log':[8,8],'5 in pole':[5,5],'3 in pole':[3,3]
};
const I = 1/12, PCF = 34, WET = 45, DRY = 32; // lb per cubic foot: sawn lumber, logs as you lift them (part dried), logs in the finished cabin
export const isLog = nom => / in (log|pole)$/.test(nom);

export const LAYERS = [
  {id:'footing', who:'You, with a concrete delivery', name:'Twelve concrete piers', step:'Dig twelve holes past the 12 in frost line. Pour a 30 in square pad in each, then a 12 in round pier. The Park Service put the original on twelve concrete piers in 2003, after its first logs rotted on the ground.'},
  {id:'sill', who:'You and helpers', name:'Sill logs', step:'Set the two long logs first, then saddle notch the two short ones over them. Put a strip of sill seal and a metal shield on each pier, and bolt the logs down.'},
  {id:'joists', who:'You', name:'Floor joists', step:'Flatten the inside of the long sill logs with a broadaxe, bolt on a 2x8 ledger and hang 2x8 joists, 16 in apart.'},
  {id:'deck', who:'You', name:'Plank floor', step:'Lay 2x6 tongue and groove planks. This gives you a flat, dry platform to work from. The original had a gravel floor.'},
  {id:'walls', who:'You and helpers', name:'Log walls', step:'Peel each log, set it in place, scribe it to the log below, roll it back and cut the notch and groove. Alternate the thick ends. Build the walls solid and saw the openings out later, as he did. Pin each log to the one below.'},
  {id:'roof', who:'You, with a hired lift', name:'Eave logs, gables, purlins and ridge', step:'Set the two eave logs, stack the gable logs, and cut them to the slope. Then lift the two purlins and the ridge. Three logs this heavy are worth half a day of a telehandler, or a patient weekend with a winch and ramps.'},
  {id:'poles', who:'You', name:'Roof poles', step:'Lay peeled 3 in poles side by side from the ridge to past the eave log, and nail each one at all three logs. They are the ceiling you see from inside.'},
  {id:'sheath', who:'You', name:'Roof deck and rubber', step:'Nail 1/2 in plywood over the poles, which ties the roof together in an earthquake. Roll out one sheet of rubber roofing over the top. Add a pole along each eave and boards up the ends to hold the sod.'},
  {id:'sod', who:'You and helpers', name:'Roof covering', step:'Sod: about 5 in of light soil, moss and grass over a drainage mat. Bucket it up evenly on both sides. Shakes: 24 in cedar, 10 in showing. They weigh about a tenth as much.'},
  {id:'open', who:'You', name:'Door and windows', step:'Saw out the openings and line them with 2x8 frames that slide on a wood key, not nailed to the logs. Leave the gap above each one, because green logs settle. Then hang the plank Dutch door on its wooden hinges.'},
  {id:'step', who:'You', name:'Stones and step', step:'Stack loose stones between the piers to close the gap, leaving space for air, and set a split log for a step.'},
  {id:'furn', who:'You', name:'Furniture', step:'Optional, and not in the materials list. A table under the big window, a bench where the bunk was, shelves, and slab tables by the door.'}
];

export function build(p = {}) {
  const fire = p.fire ?? 0, sod = p.sod ?? 1;
  const W=146*I, L=194*I, r=4*I, c=7.25*I, s=5/12, q=Math.hypot(1,s), n1=.75*I, t=1.5*I; // W x L to the outside of the logs, r log radius, c rise per course
  const xo=W/2, yo=L/2, xw=xo-r, yw=yo-r, CR=9*I, zb=10*I, NL=12; // xw,yw wall centre lines, CR log ends past the corner
  const M=[], rods=[], wins=[];
  const add=(layer,nom,name,plane,pts,a,b,axis,len,o={})=>{ if(a>b)[a,b]=[b,a]; const m={id:M.length,layer,nom,name,plane,pts,a,b,axis,len,mat:'stud',...o}; M.push(m); return m; };
  const rect=(u0,u1,z0,z1)=>[[u0,z0],[u1,z0],[u1,z1],[u0,z1]];
  const log=(layer,nom,name,p0,p1,R,o={})=>{ const len=Math.hypot(p1[0]-p0[0],p1[1]-p0[1],p1[2]-p0[2]), k=o.taper??.012, sg=M.length%2?1:-1; const m={id:M.length,layer,nom,name,log:1,p0,p1,r0:R+sg*k,r1:R-sg*k,len,vol:Math.PI*R*R*len,mat:'log',...o}; M.push(m); return m; };
  const wz=k=>zb+r+k*c, gz=k=>wz(k)+c/2; // centre heights: long walls, gable walls

  // ---- levels
  const F=zb+2*r-.01+t, RE=5*I, RR=6*I, zE=wz(NL-1)+r+RE-.06, zr=zE+RE*q+s*xw, zP=x=>zr-s*Math.abs(x); // zP is the underside of the roof poles
  const OS=18*I, OF=42*I, OB=18*I, xe=xo+OS, yF=-yo-OF, yB=yo+OB, xp=xw/2;

  // ---- piers
  const gx=[-xw,-xw/3,xw/3,xw], gy=[-yw,-yw/3,yw/3,yw], piers=[]; gx.forEach((x,i)=>gy.forEach((y,j)=>{ if(i===0||i===3||j===0||j===3) piers.push([x,y,i===0||i===3?zb:gz(0)-r]); }));
  const oct=(R,n)=>[...Array(n)].map((_,i)=>{ const a=(i+.5)*2*Math.PI/n; return [R*Math.cos(a),R*Math.sin(a)]; });
  for(const [x,y,top] of piers){ add('footing','Concrete','Footing pad, 30 in square x 10 in','x',rect(x-1.25,x+1.25,-1-10*I,-1),y-1.25,y+1.25,'x',2.5,{mat:'concrete',sheet:1,vol:6.25*10*I});
    add('footing','Concrete','Round pier, 12 in','x',oct(.5,24).map(([a,b])=>[x+a,b]),-1,top+.02,'y',top+1,{mat:'concrete',sheet:1,vol:Math.PI*.25*(top+1),up:y}); }

  // ---- openings, in whole courses. u runs along the wall
  const op=(wall,name,u,w,k0,k1,z)=>({wall,name,u0:u-w/2,u1:u+w/2,k0,k1,z0:z(k0)-c/2,z1:z(k1)+c/2});
  const fw=3*I, O=[op('front','Door',.1,32*I+fw,1,11,gz),op('right','Big window',.6,26*I+fw,5,9,wz),op('right','Small window',-4.1,23*I+fw,7,9,wz),op('left','Side window',-4.2,26*I+fw,7,9,wz)];
  if(fire) O.push(op('back','Fireplace',0,4.6,0,7,gz));

  let sticks=0;
  // ---- log walls. Each log is carved over the log below it and over the two it crosses at the corners
  const dense=(a,len)=>{ const o=[]; for(let i=-7;i<=7;i++) o.push((a+i/7*(r+.02))/len); return o; };
  const wallLog=(wall,k)=>{ const gab=wall==='front'||wall==='back', z0=(gab?gz:wz)(k), sg=wall==='front'||wall==='left'?-1:1, at=sg*(gab?yw:xw), jit=(((k*7+sg*3)%5)-2)*.02, half=(gab?xo:yo)+CR+jit, cross=gab?xw:yw;
    const gable=gab&&z0>zE-.2, zc=z0-c/2, hasCross=gab?k<NL:k>0, lim=z=>(zr-.015-z)/s, full=gable?Math.min(half,lim(z0-r)):half;
    const cuts=O.filter(o=>o.wall===wall&&k>=o.k0&&k<=o.k1).sort((a,b)=>a.u0-b.u0), seg=[]; let u=-full; for(const o of cuts){ seg.push([u,o.u0]); u=o.u1; } seg.push([u,full]); const sid=cuts.length?++sticks:0, whole=2*full-(full===half?2*jit:0); // a log with openings is laid whole and sawn out later
    for(const [a,b] of seg){ const len=b-a, nom=len-(full===half?(a===-full?jit:0)+(b===full?jit:0):0), P=v=>gab?[v,at,z0]:[at,v,z0];
      const fix=v=>{ const al=gab?v[0]:v[1], ac=(gab?v[1]:v[0])-at; let z=v[2]; if(k>0&&Math.abs(ac)<r) z=Math.max(z,z0-c+Math.sqrt(r*r-ac*ac)); if(hasCross) for(const g of [-1,1]){ const d=al-g*cross; if(Math.abs(d)<r) z=Math.max(z,zc+Math.sqrt(r*r-d*d)); } v[2]=z;
        if(gab){ const m=lim(z); if(Math.abs(v[0])>m) v[0]=Math.sign(v[0])*Math.max(m,.02); } return v; };
      const rings=[]; if(hasCross) for(const g of [-1,1]) if(g*cross>a&&g*cross<b) rings.push(...dense(g*cross-a,len));
      const layer=k===0?'sill':gable?'roof':'walls', short=cuts.length>0; log(layer,'8 in log',k===0?(gab?'Short sill log':'Long sill log')+(short?', beside the fireplace':''):gable?(short?'Gable log, beside the door':'Gable log'):short?(gab?'Wall log, beside the '+(wall==='back'?'fireplace':'door'):'Wall log, beside a window'):gab?'Short wall log':'Long wall log',P(a),P(b),r,{fix,rings,hew:1,len:nom,...(sid?{stick:{id:sid,len:whole,at:a+full}}:{})}); } };
  for(let k=0;k<16;k++) for(const w of ['left','right','front','back']) if(w==='front'||w==='back'||k<NL) wallLog(w,k);

  // ---- eave logs, purlins, ridge: they run out 3 ft 6 in at the door. The ridge stops at the wall when there is a chimney
  const big=(nom,name,x,R,y1)=>log('roof',nom,name,[x,yF+.12,zP(x)-R*q],[x,y1??yB-.12,zP(x)-R*q],R,{hew:1,taper:.02});
  for(const g of [-1,1]){ big('10 in log','Eave log',g*xw,RE); big('12 in log','Purlin',g*xp,RR); } big('12 in log','Ridge log',0,RR,fire?yo+.1:undefined);

  // ---- floor
  const xi=xw-r+.06, jt=F-t, jb=jt-7.25*I, yi=yw-r+.05;
  for(const g of [-1,1]) add('joists','2x8','Ledger, bolted to the sill log','x',rect(g*xi,g*(xi-t),jb,jt),-yi+.1,yi-.1,'y',2*yi-.2,{mat:'timber'});
  const nj=Math.ceil((2*yi-.3)/(16*I)), js=(2*yi-.3-t)/nj; for(let i=0;i<=nj;i++){ const y=-yi+.15+t/2+i*js; add('joists','2x8','Floor joist','x',rect(-xi+t,xi-t,jb,jt),y-t/2,y+t/2,'x',2*(xi-t),{mat:'timber'}); }
  const fh=xw-r+.03, nb=Math.ceil(2*fh/(5.1*I)), bw=2*fh/nb; for(let i=0;i<nb;i++){ const cut=[0,1,-1][i%3]*js*2+(nj%2?js/2:0), y0=-yi+.04, y1=yi-.04; for(const [a,b] of [[y0,cut],[cut,y1]]) add('deck','2x6','Floor plank','x',rect(-fh+i*bw,-fh+(i+1)*bw-.008,jt,F),a,b-.004,'y',b-a,{mat:'deck'}); }

  // ---- roof. N(x,n): a point on the slope, n out from the underside of the poles
  const N=(g,x,n)=>[g*(x+n*s/q),zP(x)+n/q], dp=3*I, sx=1.55, gap=.2; // sx half width of the chimney stack
  const np=Math.round((yB-yF)/(dp+.006)), ps=(yB-yF)/np;
  for(const g of [-1,1]) for(let i=0;i<np;i++){ const y=yF+(i+.5)*ps, x0=fire&&y>yo-.25?sx+gap:.02, a=N(g,x0,dp/2), b=N(g,xe,dp/2); log('poles','3 in pole',x0>1?'Roof pole, beside the chimney':'Roof pole',[a[0],y,a[1]],[b[0],y,b[1]],dp/2,{board:1,seg:10,mat:'pole',taper:.008}); }
  const ply=.5*I, n2=dp+ply+.01, th=sod?5*I:.01, bays=fire?[[yF,yo-.25,0],[yo-.25,yB,sx+gap]]:[[yF,yB,0]]; let roofA=0;
  const slab=(layer,nom,name,n0,na,x1,o={},ins=0)=>{ for(const g of [-1,1]) for(const [y0,y1,x0] of bays){ const A=(x1-x0)*q*(y1-y0); if(nom==='Plywood') roofA+=A; add(layer,nom,name,'x',[N(g,x0?x0:-n0*s/q,n0),N(g,x1,n0),N(g,x1,na),N(g,x0?x0:-na*s/q,na)],y0+(y0===yF?ins:0),y1-(y1===yB?ins:0),'y',y1-y0,{sheet:1,area:A,vol:A*(na-n0),slope:-g*s,...o}); } };
  slab('sheath','Plywood','Roof plywood, 1/2 in',dp,dp+ply,xe,{mat:'ply'}); slab('sheath','Rubber','Rubber roofing',dp+ply,n2,xe-.02,{mat:'rubber'});
  if(sod){ slab('sod','Sod','Sod and moss, about 5 in',n2,n2+th,xe-5.4*I,{mat:'sod'},t);
    for(const g of [-1,1]){ const a=N(g,xe-2.6*I,n2+2.5*I); log('sheath','5 in pole','Eave pole, holds the sod',[a[0],yF,a[1]],[a[0],yB,a[1]],2.5*I,{hew:1}); } }
  else { const LS=(xe+.1)*q, nc=Math.round(LS/(10*I)), cs=LS/nc; for(const g of [-1,1]) for(const [y0,y1,x0] of bays) for(let i=0;i<nc;i++){ const d0=i*cs, d1=d0+cs; if(d0/q<x0-.3) continue; const P=[N(g,Math.max(x0,d0/q),n2),N(g,d1/q,n2),N(g,d1/q,n2+.115),N(g,Math.max(x0,d0/q),n2+.035)]; let u=y0-.06, j=0; while(u<y1+.05){ let w=.32+((j*7+i*5+(g>0?3:0))%11)/11*.38; if(u+w>y1-.15) w=y1+.06-u; add('sod','Shakes','Cedar shakes','x',P,u,u+w-.012,'d-',1,{slope:-g*s,mat:'shake',sheet:1,board:1,area:cs*w,vol:cs*w*.06}); u+=w; j++; } }
    for(const g of [-1,1]) for(const [y0,y1,x0] of bays) if(!x0) add('sod','1x6','Ridge board','x',[N(g,-.06,n2+.07),N(g,5.5*I/q,n2+.1),N(g,5.5*I/q,n2+.1+n1),N(g,-.06,n2+.07+n1)],y0-.06,y1+.05,'y',y1-y0+.1,{mat:'trim',board:1}); }
  const bh=sod?n2+th-.03:n2+.02; for(const g of [-1,1]) for(const [y,b] of [[yF,0],[yB,1]]){ const x0=b&&fire?sx+gap:0, lo=bh-7.25*I; add('sheath','2x8','Gable edge board','x',[N(g,x0?x0:-lo*s/q,lo),N(g,xe,lo),N(g,xe,bh),N(g,x0?x0:-bh*s/q,bh)],b?yB:yF-t,b?yB+t:yF,'d'+(g<0?'+':'-'),1,{slope:-g*s,mat:'edge'}); }

  // ---- frames in the openings, with a settling gap of 6% above, covered by a loose board
  for(const o of O){ if(o.name==='Fireplace') continue; const gab=o.wall==='front', sg=o.wall==='left'||o.wall==='front'?-1:1, at=sg*(gab?yw:xw), pl=gab?'x':'y', d=3.625*I, H=o.z1-o.z0, set=.06*H, zt=o.z1-set-.02, zs=o.z0+.05, T=(n,u0,u1,z0,z1,ax,len)=>add('open','2x8',n,pl,rect(u0,u1,z0,z1),at-d,at+d,ax,len,{mat:'trim'});
    T(gab?'Door sill':'Window sill',o.u0,o.u1,zs-t+.02,zs,'x',o.u1-o.u0); T(gab?'Door head':'Window head',o.u0,o.u1,zt-t,zt,'x',o.u1-o.u0); for(const u of [o.u0,o.u1-t]) T(gab?'Door jamb':'Window jamb',u,u+t,zs,zt-t,'z',zt-t-zs);
    for(const f of [-1,1]) add('open','1x6','Board over the settling gap',pl,rect(o.u0-.12,o.u1+.12,zt-.07,o.z1+.13),at+f*(r-.01),at+f*(r-.01+n1),'x',o.u1-o.u0+.24,{mat:'trim',board:1});
    Object.assign(o,{at,sg,gab,a:o.u0+t,b:o.u1-t,lo:zs,hi:zt-t,set}); if(!gab) wins.push(o); }

  // ---- steel rods from the piers up through the walls
  const rod=(x,y,z0,z1)=>{ rods.push([x,y]); add('walls','Steel','Threaded rod, 5/8 in','x',rect(x-.026,x+.026,z0,z1),y-.026,y+.026,'z',z1-z0,{mat:'metal',sheet:1,area:0,lb:(z1-z0)*1.04}); };
  for(const [x,y,top] of piers){ const corner=Math.abs(x)>xw-.1&&Math.abs(y)>yw-.1, side=Math.abs(x)>xw-.1; if(fire&&y>yw-.1&&!corner) continue; rod(x,y,top-.6,side?zE+RE-.1:gz(13)); }

  // ---- split log step
  log('step','12 in log','Split log step',[-1.6,-yo-1.1,.28],[1.8,-yo-1.1,.28],.5,{fix:v=>{ v[2]=Math.min(v[2],.82); return v; }, hew:1});

  // ---- fireplace, only when switched on
  if(fire){ const S=(n,x0,x1,z0,z1,y0,y1)=>add('fire','Stone',n,'x',rect(x0,x1,z0,z1),y0,y1,'x',x1-x0,{mat:'mortar',sheet:1,vol:(x1-x0)*(z1-z0)*(y1-y0)}), yi0=yw-r-.25, ya=yo+1.9, top=gz(7)+c/2-.03;
    S('Fireplace footing',-2.9,2.9,-2,-.1,yo-1.4,yo+2.5); S('Hearth and base',-2.25,2.25,-.1,F+.06,yi0,ya); for(const g of [-1,1]) S('Fireplace side',g*1.2,g*2.25,F+.06,F+2.3,yi0,ya); S('Firebox back',-1.2,1.2,F+.06,F+2.3,yo+.9,ya); S('Breast, over the fire',-2.25,2.25,F+2.3,top,yi0,ya); S('Shoulder',-1.95,1.95,top,top+1,yo+.12,ya); S('Chimney stack',-1.35,1.35,top+1,zr+3,yo+.15,yo+1.75); }

  M.forEach(m=>{ if(m.log||m.axis[0]!=='d'||m.sheet) return; const g=Math.hypot(1,m.slope), v=m.pts.map(([u,z])=>(u+z*m.slope)/g); m.len=Math.max(...v)-Math.min(...v); });
  const sum=f=>M.filter(f).reduce((a,m)=>a+m.vol,0);
  const D={W,L,xo,yo,xw,yw,F,zb,zE,zr,xe,yF,yB,xp,s,q,r,c,fire,sod,peak:zr+(n2+th)*q,gross:W*L,inside:(W-4*r)*(L-4*r),crown:(W+2*CR)*(L+2*CR),roofPlan:2*xe*(yB-yF),roofA,concrete:sum(m=>m.mat==='concrete'),stone:fire?sum(m=>m.mat==='mortar'):0,lowHead:zE-RE-F,highHead:zP(0)-2*RR*q-F,js,span:2*(xi-t),O,rods:rods.length,OF,OB,piers,np,door:O[0],gz,wz};
  return {members:M,wins,hw:[],D};
}

export const volume = m => { if(m.vol) return m.vol; let a=0; const p=m.pts; for(let i=0;i<p.length;i++){const [x,y]=p[i],[u,v]=p[(i+1)%p.length];a+=x*v-u*y;} return Math.abs(a/2)*(m.b-m.a); };
export const lbs = m => m.lb ?? volume(m)*(m.log?WET:PCF);
// Scribner log rule for logs (the sawmill way to count a log's lumber), plain nominal size for lumber. Poles are too thin to count.
export const nominalBF = (nom,ft) => { if(/log/.test(nom)){ const d=parseInt(nom)-.7; return (.79*d*d-2*d-4)*ft/16; } if(/pole/.test(nom)) return 0; const [a,b]=nom.split('x').map(Number); return a*b/12*ft; };
const rank = nom => isLog(nom)?1000+parseInt(nom):nominalBF(nom,1);
// A wall log that crosses an opening is bought and laid whole, so its pieces stay together in one stick.
// Pack cut lengths into even stock lengths (first fit, longest first).
export function takeoff(ms){
  const by={}; ms.forEach(m=>{ if(!m.sheet) (by[m.nom]??=[]).push(m); });
  return Object.entries(by).map(([nom,list])=>{
    const units=new Map(); list.forEach(m=>{ const k=m.stick?'s'+m.stick.id:m.id; const u=units.get(k)||{len:m.stick?m.stick.len:m.len,ms:[]}; u.ms.push(m); units.set(k,u); }); const sorted=[...units.values()].sort((a,b)=>b.len-a.len), feet=b=>b.reduce((t,x)=>t+x.size,0);
    const pack=base=>{ const bins=[]; sorted.forEach(w=>{ const need=w.len+.03; let b=bins.find(b=>b.left>=need);
      if(!b){ const size=Math.max(Math.ceil((w.len-1e-6)/2)*2, base); b={size,left:size+.03}; bins.push(b);} b.items??=[]; const at=b.size+.03-b.left; w.ms.forEach(m=>b.items.push({m,at:at+(m.stick?m.stick.at:0)})); b.left-=need; }); return bins; };
    const bins=[18,16,14,12,10,8].map(pack).reduce((a,b)=>feet(b)<feet(a)?b:a);
    const stock={}; bins.forEach(b=>stock[b.size]=(stock[b.size]||0)+1);
    const parts={}; list.forEach(m=>{ const p=parts[m.name]??={n:0,lo:1e9,hi:0}; p.n++; p.lo=Math.min(p.lo,m.len); p.hi=Math.max(p.hi,m.len); });
    return {nom,bins,count:list.length,stock,parts,lf:feet(bins),bf:nominalBF(nom,feet(bins)),heavy:Math.max(...list.map(lbs))};
  }).sort((a,b)=>rank(b.nom)-rank(a.nom));
}

// First-pass hand checks. Logs are taken at the strength of No. 2 sawn Douglas fir timbers, 875 psi. Snow load duration 1.15.
export function checks({members,D}, snow=50){
  const out=[], put=(name,use,lim,unit,how)=>out.push({name,use,lim,unit,how,r:use/lim}), Sr=d=>Math.PI*d**3/32, Ir=d=>Math.PI*d**4/64;
  const cover=D.sod?45:5, dead=(Math.PI/4*.25*DRY+2+cover)*D.q, wr=snow+dead, trib=D.xp, self=Math.PI/4*DRY, w=wr*trib+self, B=2*D.yw, kind=D.sod?'wet sod':'cedar shakes', Fb=875;
  put('Ridge and purlins, bending',w*B*B/8*12/Sr(12),Fb*1.15,'psi',`12 in logs spanning ${B.toFixed(1)} ft, carrying ${Math.round(wr)} lb per sq ft of snow and ${kind}`);
  const wl=(dead*trib+self)*1.5+snow*trib; put('Ridge and purlins, sag',5*wl/12*(B*12)**4/(384*1.3e6*Ir(12)),B*12/180,'in','With full snow, and half as much again added to the roof weight because green logs creep over the years');
  const a=D.OF+D.r; put('Ridge and purlins, porch overhang',w*a*a/2*12/Sr(12),Fb*1.15,'psi','The 3 ft 6 in that sticks out over the door');
  const sp=D.xp*D.q; put('Roof poles, bending',wr*.25*sp*sp/8*12/Sr(2.75),Fb*1.15,'psi','3 in poles, checked at 2 3/4 in, resting on logs about 3 ft apart');
  put('Floor joists, bending',52*D.js*D.span**2/8*12/(1.5*7.25**2/6),850*1.2*1.15,'psi',`2x8s about 16 in apart, spanning ${D.span.toFixed(1)} ft from sill log to sill log`);
  const Rf=w*((B+a)**2-(D.OB+D.r)**2)/(2*B), pg=2*D.xw/3, share=(D.xw-D.xp)/pg, P=Rf/2+Rf*share+pg*9*Math.PI/4*8/12*DRY*.9+6.1*150*.45; put('Soil under the busiest pier',P/6.25,1500,'psf','A 30 in square pad under the door wall, where the ridge and purlins come down. 1,500 psf is the usual limit for untested soil');
  const roofW=dead*D.roofPlan, logs=members.filter(m=>m.log&&m.nom!=='3 in pole').reduce((t,m)=>t+m.vol*DRY,0), up=roofW+.5*logs+.2*snow*D.roofPlan, V=.7*.83/2*up, pin=1118*1.6;
  put('Pins between logs, earthquake',V/2/4,pin,'lb','Force on each 5/8 in steel pin in the door wall, at the top of the D1 range, with a fifth of the snow on the roof. Four pins a course, with the threaded rods held in reserve');
  const wood=roofW+logs+1500; put('Tipping over, earthquake',V*D.zE/1000,.6*(wood+.2*snow*D.roofPlan)*D.xw/1000,'kip-ft','Sideways push at the eaves against the weight of the cabin. Wind at 85 mph is a much smaller push than this');
  D.wt=wood; D.roofW=roofW; return {list:out,wt:wood};
}
