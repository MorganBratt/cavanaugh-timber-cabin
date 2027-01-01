// What this design needs besides lumber, for the cost estimate. Each row: [id in ../prices/prices.csv, quantity].
// Lumber comes straight from the takeoff in cabin.js, so it is not listed here.
export const extras=({members:M,D})=>{ const ar=(nom,re=/./)=>M.filter(m=>m.nom===nom&&re.test(m.name)).reduce((t,m)=>t+(m.area||0),0), sheets=a=>Math.ceil(a*1.12/32), yd=D.concrete/27;
  return [['concrete',yd],['shortload',yd<5?1:0],['rebar',yd],['holddown',8],['anchor',D.npier],['ply12',sheets(ar('Plywood',/1\/2|Eave|Band/))],['ply34',sheets(ar('Plywood',/3\/4/))],['membrane',D.roofA*1.1],[D.thatch?'thatch':'standing',D.roofA*1.05],
    ['win30',3],['win36',2],['shoji',4],['plankdoor',1],['barnrail',1],['screw',200],['strap',16],['hanger',16],['fasteners',1],['plaster',D.plasA],['rope',D.lash.length*12],['capstone',D.nstone],['tatami',4],['flashing',1],['stain',1],['gravel',1]]; };
