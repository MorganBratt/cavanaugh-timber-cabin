// What this design needs besides lumber, for the cost estimate. Each row: [id in ../prices/prices.csv, quantity].
// Lumber comes straight from the takeoff in cabin.js, so it is not listed here.
const sum=(C,nom)=>C.members.filter(m=>m.nom===nom).reduce((t,m)=>t+(m.area||0),0);
export const sheets=(C,nom,spare=1.15)=>Math.ceil(sum(C,nom)*spare/32);
// Curved pieces waste a lot of a sheet, so they get half again. Roof plywood counts both layers.
export const floorPly=C=>sheets(C,'Floor plywood'), curvePly=C=>sheets(C,'Curve plywood',1.5), roofPly=C=>sheets(C,'Roof plywood',1.15);
// Six glue lines in each bent timber, both faces wetted, at about 70 sq ft of glue line a gallon, plus the glued ends.
export const glueGal=C=>C.D.sweep?Math.ceil(((C.D.nL-1)*7.25/12*(C.D.sweepLen.Hall+C.D.sweepLen.Entry)+30)/70*2)/2:0;
export const ringBolts=C=>C.hw.length;
export const extras=C=>{ const D=C.D, yd=D.concrete/27, trt=C.members.filter(m=>m.nom==='2x8'&&/treated/.test(m.name)), n=l=>C.members.filter(m=>m.layer===l&&!m.sheet).length;
  return [['concrete',yd],['shortload',yd<5?1:0],['rebar',yd],['treating',trt.reduce((t,m)=>t+m.len,0)],['postbase8',8],['holddown',16],['bolt34',ringBolts(C)],['washer34',ringBolts(C)*2],['screw',(n('brace')+n('knee'))*4],['ply12',sheets(C,'Plywood')],['ply34',floorPly(C)+curvePly(C)],['ply38',roofPly(C)],['wrap',sheets(C,'Plywood')*32],
    ...(D.cedar?[['shakes',D.roofA*1.12]]:[['asphalt',Math.ceil(D.roofA*1.15/33.3)]]),['membrane',D.roofA*1.1],['capmetal',Math.ceil(D.capLin*1.1)],['standoff',D.nBr],...(D.sweep?[['epoxy',glueGal(C)]]:[['bolt12',60]]),
    ['win24',2],['win30',3],['win36',1],['door',1],['hanger',D.nRaft*2],['tie',D.nRaft*4+40],['strap',20+24],['bolt58',18],['fasteners',1],['flashing',1],['stain',2],['gravel',1],['capstone',24]]; };
