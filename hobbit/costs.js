// What this design needs besides lumber, for the cost estimate. Each row: [id in ../prices/prices.csv, quantity].
// Lumber comes straight from the takeoff in cabin.js, so it is not listed here.
export const sheets=({members:M},nom,spare=1.15)=>Math.ceil(M.filter(m=>m.nom===nom).reduce((t,m)=>t+(m.area||0),0)*spare/32);
// Rings and discs waste a lot of a sheet, so 3/4 in plywood is counted from the nesting, not the area.
export const ply34=C=>8*Math.ceil(C.D.L/8)/2-2+(C.D.round?4+4+2:3+1)+2+(C.D.live?2:0);
export const extras=C=>{ const D=C.D, yd=D.concrete/27, trt=C.members.filter(m=>m.name==='Floor joist, treated').reduce((t,m)=>t+m.len,0);
  return [['concrete',yd],['shortload',1],['rebar',yd],['treating',trt],['anchor',17],['holddown',4],['ply12',sheets(C,'Plywood')],['ply34',ply34(C)],['ply58',sheets(C,'Roof plywood',1.1)],['wrap',sheets(C,'Plywood')*32],
    ...(D.live?[['rubber',D.roofA*1.15],['soil',D.roofA*4/12/27*1.1]]:[['rollroof',D.roofA*1.12]]),
    ['win24',4],['win30',1],...(D.round?[['plankdoor',1],['roundhinge',3]]:[['door',1]]),['hanger',C.members.filter(m=>m.name==='Floor joist, treated').length*2+D.nRib],['tie',D.nRib+10],['strap',8],['bolt58',16],['fasteners',1],['flashing',1],['stain',1],['gravel',1],['step',2]]; };
