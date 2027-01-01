// What this design needs besides lumber, for the cost estimate. Each row: [id in ../prices/prices.csv, quantity].
// Lumber comes straight from the takeoff in cabin.js, so it is not listed here.
export const extras=({members:M,D,hw,wins})=>{ const ar=nom=>M.filter(m=>m.nom===nom).reduce((t,m)=>t+(m.area||m.lb||0),0), win=w=>wins.filter(o=>Math.round((o.u1-o.u0)*12)===w).length, yd=D.concrete/27;
  const strip=M.filter(m=>m.name==='White top strip').reduce((t,m)=>t+m.area,0), joists=M.filter(m=>m.name==='Floor joist').reduce((t,m)=>t+Math.ceil(m.len/2)*2,0);
  return [['concrete',yd],['shortload',yd<5?1:0],['rebar',yd],['postbase',D.nPads],['treating',joists],['ply12',Math.ceil(ar('Plywood')*1.1/32)],['wrap',ar('Plywood')*1.1],['membrane',D.roofArea*1.1],['standing',D.roofArea*1.05],
    ['win30',win(30)],['win24',win(24)],['win18',win(18)],['door',1],['bolt34',hw.length],['washer34',hw.length*2],['hanger',20],['tie',M.filter(m=>m.name==='Rafter').length*2],['strap',24],['fasteners',1],
    ['stucco',D.stucco+strip],['clear',ar('Clear panel')*1.1],['step',2],['flashing',1],['stain',1],['gravel',1]]; };
