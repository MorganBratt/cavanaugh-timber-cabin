// What this design needs besides lumber, for the cost estimate. Each row: [id in ../prices/prices.csv, quantity].
// Lumber comes straight from the takeoff in cabin.js, so it is not listed here.
export const extras=({members:M,D,wins})=>{ const ar=nom=>M.filter(m=>m.nom===nom).reduce((t,m)=>t+(m.area||0),0), sheets=nom=>Math.ceil(ar(nom)*1.12/32), win=w=>wins.filter(o=>Math.round((o.u1-o.u0)*12)===w).length, yd=D.concrete/27;
  return [['concrete',yd],['shortload',yd<5?1:0],['rebar',yd],['anchor',D.anchors],['holddown',4],['ply12',sheets('Plywood')],['ply34',sheets('Floor plywood')],['ply58',sheets('Roof plywood')],['wrap',ar('Plywood')*1.1],
    ['underlay',D.roofArea*1.1],['asphalt',Math.ceil(ar('Shingles')*1.1/33.3)],['win30',win(30)],['win24',win(24)],['win18',win(18)],['door',1],
    ['tie',2*D.nRaft+30],['strap',2*D.braces.length],['fasteners',1],['flashing',1],['stain',1],['gravel',1]]; };
