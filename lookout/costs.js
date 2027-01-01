// What this design needs besides lumber, for the cost estimate. Each row: [id in ../prices/prices.csv, quantity].
// Lumber comes straight from the takeoff in cabin.js, so it is not listed here.
export const extras=({members:M,D,hw})=>{ const ar=nom=>M.filter(m=>m.nom===nom).reduce((t,m)=>t+(m.area||0),0), sheets=nom=>Math.ceil(ar(nom)*1.12/32), yd=D.concrete/27;
  return [['concrete',yd],['shortload',yd<5?1:0],['rebar',yd],['postbase',11],['ply12',sheets('Plywood')],['ply34',sheets('Floor plywood')],['ply58',sheets('Roof plywood')],['underlay',D.roofArea*1.1],['shakes',ar('Shingles')],
    ['sash',D.nWin],['door',1],['bolt58',hw.length],['washer58',hw.length*2],['hinge',24],['wingbolt',16],['strap',4],['tie',D.nRaft+20],['fasteners',1],['flashing',1],['stain',1],['gravel',1]]; };
