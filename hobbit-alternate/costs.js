// What this design needs besides lumber, for the cost estimate. Each row: [id in ../prices/prices.csv, quantity].
// Lumber comes straight from the takeoff in cabin.js, so it is not listed here.
export const sheets=({members:M},nom,spare=1.15)=>Math.ceil(M.filter(m=>m.nom===nom).reduce((t,m)=>t+(m.area||0),0)*spare/32);
// The eight-sided floor and the curved pieces waste a lot of a sheet, so 3/4 in plywood is counted in two parts.
const sum=(C,f)=>C.members.filter(m=>m.nom==='Floor plywood'&&f(m)).reduce((t,m)=>t+(m.area||0),0);
export const floorPly=C=>Math.ceil(sum(C,m=>m.layer==='deck')*1.25/32), curvePly=C=>Math.ceil(sum(C,m=>m.layer!=='deck')*1.5/32), ply34=C=>floorPly(C)+curvePly(C);
export const roofPly=C=>sheets(C,'Roof plywood',1.35), rollArea=C=>Math.ceil(sumRoll(C)*1.15), treated=C=>C.members.filter(m=>m.nom==='2x8'&&/treated/.test(m.name));
const sumRoll=C=>C.D.tunA.reduce((a,b)=>a+b,0);
export const extras=C=>{ const D=C.D, yd=D.concrete/27, trt=treated(C);
  return [['concrete',yd],['shortload',1],['rebar',yd],['treating',trt.reduce((t,m)=>t+m.len,0)],['anchor',17],['holddown',8],['ply12',sheets(C,'Plywood')],['ply34',ply34(C)],['ply58',roofPly(C)],['wrap',sheets(C,'Plywood')*32],
    ...(D.live?[['rubber',400],['soil',C.members.filter(m=>m.mat==='soil').reduce((t,m)=>t+m.area,0)*4/12/27*1.1]]:[['shakes',D.domeA*1.15],['underlay',D.domeA*1.15]]),['rollroof',rollArea(C)],['skydome',1],
    ['win24',2],['win30',2],['win36',1],...(D.round?[['plankdoor',1],['roundhinge',3]]:[['door',1]]),['hanger',trt.length*2],['tie',56],['strap',28],['bolt58',16],['fasteners',1],['flashing',1],['stain',1],['gravel',1],['step',2]]; };
