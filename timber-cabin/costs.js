// What this design needs besides lumber, for the cost estimate. Each row: [id in ../prices/prices.csv, quantity].
// Lumber comes straight from the takeoff in cabin.js, so it is not listed here.
export const extras=({members:M,D,hw,wins})=>{ const n=k=>M.filter(k).length, win=w=>wins.filter(o=>Math.round((o.u1-o.u0)*12)===w).length, yd=D.concrete/27;
  const screws=n(m=>/rafter/i.test(m.name)&&m.nom==='4x8')*4+n(m=>m.layer==='cross2')*10+n(m=>m.layer==='knee')*4+n(m=>m.layer==='brace')*4;
  return [['concrete',yd],['shortload',yd<5?1:0],['rebar',yd],['postbase8',8],['membrane',D.roofArea*1.1],['win30',win(30)],['win24',win(24)],['win18',win(18)],['door',1],
    ['bolt34',hw.length],['washer34',hw.length*2],['screw',screws],['fasteners',1],['flashing',1],['stain',1],['gravel',1]]; };
