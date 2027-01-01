// What this design needs besides lumber, for the cost estimate. Each row: [id in ../prices/prices.csv, quantity].
// Lumber comes straight from the takeoff in cabin.js, so it is not listed here.
export const extras=({members:M,D})=>{ const ar=nom=>M.filter(m=>m.nom===nom).reduce((t,m)=>t+(m.area||0),0), yd=D.concrete/27;
  const rod=M.filter(m=>m.nom==='Steel').reduce((t,m)=>t+m.len,0), pins=M.filter(m=>m.tim).reduce((t,m)=>t+Math.max(2,Math.ceil(m.len/3)+1),0);
  return [['concrete',yd],['shortload',yd<5?1:0],['rebar',yd],['postbase',D.piers.length],['ply12',Math.ceil(D.roofA*1.1/32)+3],['underlay',D.roofA*1.1],[D.metal?'panel':'shakes',D.roofA*1.05],
    ['win36',1],['win24',2],['plankdoor',1],['rod58',rod],['rodset',D.rods],['pin',pins],['hanger',26],['tie',M.filter(m=>m.name==='Rafter').length*2],['fasteners',1],['chinking',ar('Chinking')*2],['flashing',1],['stain',1],['gravel',1]]; };
