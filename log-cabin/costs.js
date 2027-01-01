// What this design needs besides lumber, for the cost estimate. Each row: [id in ../prices/prices.csv, quantity].
// Lumber comes straight from the takeoff in cabin.js, so it is not listed here.
export const extras=({members:M,D})=>{ const ar=nom=>M.filter(m=>m.nom===nom).reduce((t,m)=>t+(m.area||0),0), logs=M.filter(m=>m.log&&m.nom==='8 in log'), yd=D.concrete/27;
  const rod=M.filter(m=>m.nom==='Steel').reduce((t,m)=>t+m.pts[2][1]-m.pts[0][1],0), pins=logs.reduce((t,m)=>t+Math.max(2,Math.ceil(m.len/3)+1),0), gap=logs.reduce((t,m)=>t+m.len,0)*2;
  return [['concrete',yd],['shortload',yd<5?1:0],['rebar',yd],['postbase',12],['ply12',Math.ceil(ar('Plywood')*1.1/32)],...(D.sod?[['rubber',D.roofA*1.15],['soil',D.roofA*5/12/27]]:[['underlay',D.roofA*1.1],['shakes',D.roofA*1.05]]),
    ['win24',3],['plankdoor',1],['rod58',rod],['rodset',D.rods],['pin',pins],['hanger',24],['fasteners',1],['chinking',gap],['flashing',1],['stain',1],['gravel',1],...(D.fire?[['fireplace',D.stone*150/2000]]:[])]; };
