// Shared cost estimate. Reads prices.csv, adds up one design's lumber and extras, and draws the cost section.
// To change a price, edit prices.csv. Nothing in this file needs to change.
const num=n=>Math.round(n).toLocaleString('en-US');
export const usd=n=>'$'+num(n), round=n=>Math.round(n/100)*100, unitUsd=n=>'$'+n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const day=s=>{ const [y,m,d]=s.split('-').map(Number); return new Date(y,m-1,d).toLocaleDateString('en-US',{day:'numeric',month:'long',year:'numeric'}); };

export function parseCSV(t){ const rows=[]; let r=[''], q=false; t=t.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
  for(let i=0;i<t.length;i++){ const c=t[i]; if(q){ if(c==='"'){ if(t[i+1]==='"'){ r[r.length-1]+='"'; i++; } else q=false; } else r[r.length-1]+=c; }
    else if(c==='"') q=true; else if(c===',') r.push(''); else if(c==='\n'){ rows.push(r); r=['']; } else r[r.length-1]+=c; }
  if(r.length>1||r[0]) rows.push(r); const h=rows.shift(); return rows.filter(x=>x.length>1).map(x=>Object.fromEntries(h.map((k,i)=>[k.trim(),(x[i]??'').trim()]))); }

export async function loadPrices(url=new URL('prices.csv',import.meta.url)){
  const res=await fetch(url,{cache:'no-cache'}); if(!res.ok) throw Error('prices.csv did not load'); return readPrices(await res.text()); }
export function readPrices(text){ const rows=parseCSV(text), items=new Map(), set={};
  rows.forEach(r=>{ const price=parseFloat(String(r.price).replace(/[$,]/g,'')); if(!Number.isFinite(price)) return; r.price=price; r.follows=(parseFloat(r.follows_lumber_percent)||0)/100;
    r.group==='Settings'?set[r.id]=price:items.set(r.id,r); });
  return {rows,items,set,groups:[...new Set([...items.values()].map(r=>r.group))],date:day(rows.map(r=>r.checked).filter(d=>/^\d{4}-\d\d-\d\d$/.test(d)).sort().at(-1)||'2027-01-01')}; }

const isBoard=nom=>/^1x|T&G/.test(nom);
// T: lumber takeoff. extras: [[id, quantity]]. move: change in lumber prices, percent. own: the visitor's prices by id.
export function estimate(P,T,extras,move=0,own={}){ const lines=[], missing=[];
  const add=(id,qty,x={})=>{ if(!(qty>0)) return; const p=P.items.get(id); if(!p){ missing.push(id); return; }
    const price=own[id]??p.price, scale=1+move/100*p.follows; lines.push({id,p,qty,price,now:price*scale,cost:qty*price*scale,...x}); };
  T.forEach(r=>{ const ft=r.bins.reduce((t,b)=>t+b.size,0), spare=isBoard(r.nom)?P.set.spare/100:0, long=spare?0:r.bins.reduce((t,b)=>t+(b.size>20?b.size:0),0); // boards can be bought shorter and joined
    add(r.nom,(ft+long*P.set.long/100)*(1+spare),{show:ft*(1+spare),extra:long?`Cost includes ${P.set.long}% extra on ${num(long)} ft of sticks longer than 20 ft`:''}); });
  extras.forEach(([id,q])=>add(id,q));
  const groups=P.groups.map(g=>({name:g,lines:lines.filter(l=>l.p.group===g)})).filter(g=>g.lines.length); groups.forEach(g=>g.cost=g.lines.reduce((t,l)=>t+l.cost,0));
  const sub=lines.reduce((t,l)=>t+l.cost,0), tax=sub*P.set.tax/100, total=sub+tax;
  return {lines,groups,sub,tax,total,missing,low:total*(1+P.set.low/100),high:total*(1+P.set.high/100)}; }
const qtyText=l=>{ const q=l.show??l.qty, u=l.p.unit; return (['cu yd','ton'].includes(u)?q.toFixed(1):num(q))+(u==='each'?'':' '+u+(q>1&&/^(sheet|bundle|ton|lot)$/.test(u)?'s':'')); };
const NOTE='Materials only. It leaves out labor, delivery, tool and lift rental, engineering, insulation and furniture.';

// ---- the visitor's own prices, kept in this browser and shared by all the designs
const KEY='cabin-own-prices'; let memory={};
export const readOwn=()=>{ try{ const o=JSON.parse(localStorage.getItem(KEY)||'{}'); return Object.fromEntries(Object.entries(o).filter(([,v])=>Number.isFinite(v)&&v>=0)); }catch{ return memory; } };
const saveOwn=o=>{ memory=o; try{ localStorage.setItem(KEY,JSON.stringify(o)); }catch{} };
export function downloadPrices(P,own){ const H=['id','group','item','unit','price','follows_lumber_percent','basis','source','note','checked'], q=s=>/[",\n]/.test(s)?`"${s.replace(/"/g,'""')}"`:s, t=new Date(), iso=`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`;
  const body=P.rows.map(r=>H.map(h=>{ const mine=own[r.id]!==undefined&&own[r.id]!==r.price; return q(String(mine?h==='price'?own[r.id]:h==='checked'?iso:h==='basis'?'My quote':h==='source'?'':r[h]:r[h]??'')); }).join(','));
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([[H.join(','),...body].join('\n')+'\n'],{type:'text/csv'})); a.download='prices.csv'; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),5000); }

const CSS=`#costs .head{display:flex;flex-wrap:wrap;gap:16px 48px}#costs .head b{display:block;font:600 40px/1 "Zilla Slab",serif}#costs .head span{color:var(--soft)}
#costs .mk{display:grid;gap:8px;max-width:760px}#costs .mk .seg{flex-wrap:wrap}#costs .mk .seg button{flex:1 1 150px;margin:0 0 -1px -1px;border-radius:0}
#costs details{border-bottom:1px solid var(--line)}#costs summary{display:flex;gap:12px;align-items:baseline;min-height:48px;padding:11px 0;cursor:pointer;font-weight:700}#costs summary::before{content:"+";width:14px;color:var(--kemar)}#costs details[open] summary::before{content:"\\2212"}#costs summary::-webkit-details-marker{display:none}#costs summary span{margin-left:auto;font-variant-numeric:tabular-nums}
#costs input[type=number]{font:inherit;width:96px;min-height:40px;padding:4px 8px;border:1px solid var(--line);border-radius:4px;background:#fff;color:var(--ink);text-align:right}#costs input.own{border-color:var(--kemar);font-weight:700}
#costs .sum{display:flex;justify-content:space-between;padding:11px 0;font-weight:700}#costs small{color:var(--soft);font-size:14px;display:block}
@media(max-width:600px){#costs td small{display:none}#costs input[type=number]{width:80px}}
#costfact{border-bottom:1px solid var(--line);padding-bottom:12px}
@media print{body.cost-print>*:not(#costs){display:none!important}body.cost-print #costs{padding:0}body.cost-print #costs .mk,body.cost-print #costs .row{display:none}body.cost-print #costs input{border:0;background:none}}`;

export async function mount(box,fact,name,get){ const P=await loadPrices(); let own=readOwn(), move=0;
  document.head.append(Object.assign(document.createElement('style'),{textContent:CSS}));
  const el=(p,t,txt,c)=>{ const e=document.createElement(t); if(txt!=null) e.textContent=txt; if(c) e.className=c; p.append(e); return e; };
  const inn=el(box,'div',null,'in'); el(inn,'h2','What the materials might cost'); const head=el(inn,'div',null,'head'), lead=el(inn,'p');
  const mk=el(inn,'div',null,'mk'); el(mk,'h3','If the housing market changes'); const seg=el(mk,'div',null,'seg'); seg.setAttribute('role','group'); seg.setAttribute('aria-label','Lumber market');
  const sign=v=>v>0?`up ${v}%`:v<0?`down ${-v}%`:'no change';
  const opts=[[0,'Today'],[P.set.soft,'Softer market'],[P.set.slump,'2009-style slump'],[P.set.spike,'Tariff squeeze']].map(([v,t])=>{ const b=el(seg,'button',t); b.onclick=()=>{ move=v; draw(); }; return [v,b]; });
  const lab=el(mk,'label'), labt=el(lab,'span'), rng=el(lab,'input'); Object.assign(rng,{type:'range',min:-50,max:50,step:5}); rng.oninput=()=>{ move=+rng.value; draw(); };
  const fol=id=>`${Math.round((P.items.get(id)?.follows||0)*100)}%`; el(mk,'p',`Each price follows only part of a change in lumber prices. We assume framing lumber follows ${fol('2x4')} of it, big timbers ${fol('6x8')}, and concrete ${fol('concrete')}.`);
  const out=P.rows.find(r=>r.id==='soft')?.source, sl=P.rows.find(r=>r.id==='slump')?.source, np=el(mk,'p'); const link=(p,u,t)=>{ if(/^https:\/\//.test(u||'')){ const a=el(p,'a',t); a.href=u; } else p.append(t); };
  link(np,sl,'Lumber lost almost half its price'); np.append(' in the 2005 to 2009 housing crash. For 2027, '); link(np,out,'one industry forecast'); np.append(` expects prices to hold within a range, with more risk of falling than rising. The softer market setting, ${sign(P.set.soft)}, is our own guess.`);
  const list=el(inn,'div'), foot=el(inn,'div'), row=el(inn,'div',null,'row');
  const btn=(t,f)=>{ const b=el(row,'button',t); b.onclick=f; return b; };
  btn('Print this cost sheet',()=>{ const open=[...list.querySelectorAll('details')].map(d=>[d,d.open]); open.forEach(([d])=>d.open=true); document.body.classList.add('cost-print'); const done=()=>{ document.body.classList.remove('cost-print'); open.forEach(([d,o])=>d.open=o); removeEventListener('afterprint',done); }; addEventListener('afterprint',done); print(); });
  btn('Download prices (CSV)',()=>downloadPrices(P,own)); const reset=btn('Clear my prices',()=>{ own={}; saveOwn(own); draw(true); }); const a=el(row,'a','Price list, sources and how to update it'); a.href=new URL('./',import.meta.url);
  let rows=[], shape='';
  function draw(force){ const {T,extras}=get(), E=estimate(P,T,extras,move,own), today=estimate(P,T,extras,0,own), soft=estimate(P,T,extras,P.set.soft,own);
    head.textContent=''; const big=(v,t)=>{ const d=el(head,'div'); el(d,'b',v); el(d,'span',t); };
    const named=opts.find(([v])=>v===move); big(usd(round(E.total)),move===0?'at today\'s prices, with sales tax':`with lumber prices ${sign(move)}, with sales tax`); big(`${usd(round(E.low))} to ${usd(round(E.high))}`,'likely range'); move===0?big(usd(round(soft.total)),'if the market softens'):big(`${E.total<today.total?'-':'+'}${usd(round(Math.abs(E.total-today.total)))}`,'compared with today');
    lead.textContent=`A ballpark for stores and mills in Western Washington, checked ${P.date}. ${NOTE} All wood is priced as bought.`+(E.missing.length?` There is no price yet for: ${E.missing.join(', ')}.`:'');
    labt.textContent=`Lumber prices: ${sign(move)}`; rng.value=move; opts.forEach(([v,b])=>b.setAttribute('aria-pressed',v===move)); reset.hidden=!Object.keys(own).length;
    const sh=E.lines.map(l=>l.id).join(); if(force||sh!==shape){ const was=new Set([...list.querySelectorAll('details[open]')].map(d=>d.dataset.g)); list.textContent=''; rows=[]; shape=sh;
      E.groups.forEach(g=>{ const d=el(list,'details'); d.dataset.g=g.name; d.open=was.has(g.name); const s=el(d,'summary',g.name), gs=el(s,'span'), tb=el(el(d,'div',null,'scroll'),'table'), hr=el(el(tb,'thead'),'tr'); ['Item','Amount','Today\'s price','Cost'].forEach((t,i)=>el(hr,'th',t,i?'n':'')); const b=el(tb,'tbody'); rows.push({g:g.name,gs});
        g.lines.forEach(l=>{ const tr=el(b,'tr'), n=el(tr,'td',l.p.item); const note=[l.p.basis==='Listed'?'':l.p.basis,l.p.note,l.extra].filter(Boolean).join('. '); if(note) el(n,'small',note); const q=el(tr,'td',null,'n'), pc=el(tr,'td',null,'n'), i=el(pc,'input'); Object.assign(i,{type:'number',min:0,step:'any',value:l.price}); i.setAttribute('aria-label',`Price for ${l.p.item}, per ${l.p.unit}`);
          i.onchange=()=>{ const v=parseFloat(i.value); if(Number.isFinite(v)&&v>=0&&v!==l.p.price) own[l.id]=v; else { delete own[l.id]; i.value=l.p.price; } saveOwn(own); draw(); }; pc.append(` / ${l.p.unit}`); rows.push({id:l.id,q,i,c:el(tr,'td',null,'n')}); }); }); }
    rows.forEach(r=>{ if(r.g){ r.gs.textContent=usd(E.groups.find(g=>g.name===r.g).cost); return; } const l=E.lines.find(l=>l.id===r.id); r.q.textContent=qtyText(l); r.c.textContent=usd(l.cost); r.i.className=own[r.id]!==undefined?'own':''; });
    foot.textContent=''; const line=(t,v)=>{ const d=el(foot,'div',null,'sum'); el(d,'span',t); el(d,'span',v); }; line(`Sales tax, ${P.set.tax}%`,usd(E.tax)); line('Total',usd(E.total));
    fact.textContent=''; el(fact,'b',`Materials: about ${usd(round(E.total))}`); fact.append(move===0?' at today\'s prices. ':` with lumber ${sign(move)}. `); const f=el(fact,'a','See the costs'); f.href='#costs'; }
  draw();
  const rate=nom=>{ const p=P.items.get(nom); return p&&(own[nom]??p.price)*(1+move/100*p.follows); };
  return {update:()=>draw(), piece:m=>{ const r=rate(m.nom); return r&&m.len?` About ${r*m.len<10?unitUsd(r*m.len):usd(r*m.len)} of wood.`:''; }, size:nom=>{ const {T,extras}=get(), l=estimate(P,T,extras,move,own).lines.find(l=>l.id===nom); return l?` About ${usd(l.cost)} for all of it.`:''; }}; }

// ---- the cost sheet in the PDF drawings, as an HTML string
export function sheet(P,T,extras,url){ const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;'), E=estimate(P,T,extras), S=estimate(P,T,extras,P.set.soft), X=estimate(P,T,extras,P.set.slump), at=(e,id)=>e.lines.find(l=>l.id===id).cost;
  if(E.missing.length) throw Error('No price for '+E.missing.join(', '));
  const big=(v,t)=>`<div><b style="font:600 34px/1 Z;display:block">${v}</b>${t}</div>`;
  const table=E.groups.map(g=>`<table style="font-size:12.5px;break-inside:avoid;margin-bottom:9px"><tr><th>${g.name}</th><th class="n" style="width:.85in">Amount</th><th class="n" style="width:1in">Price</th><th class="n" style="width:.65in">Today</th><th class="n" style="width:.65in">Softer</th><th class="n" style="width:.85in">Your quote</th></tr>${g.lines.map(l=>`<tr><td>${esc(l.p.item)}${l.p.basis==='Estimate'?' *':''}${l.extra?`<br><span style="font-size:11.5px">${l.extra}</span>`:''}</td><td class="n">${qtyText(l)}</td><td class="n">${unitUsd(l.price)} / ${l.p.unit}</td><td class="n">${usd(l.cost)}</td><td class="n">${usd(at(S,l.id))}</td><td></td></tr>`).join('')}<tr><td><b>Subtotal</b></td><td></td><td></td><td class="n"><b>${usd(g.cost)}</b></td><td class="n"><b>${usd(S.groups.find(x=>x.name===g.name).cost)}</b></td><td></td></tr></table>`).join('');
  return {title:'What the materials might cost',sub:`A ballpark for Western Washington at prices checked ${P.date}. Materials only.`,
    body:`<div style="display:flex;gap:.5in;margin:4px 0 12px">${big(usd(round(E.total)),`today, with ${P.set.tax}% sales tax`)}${big(`${usd(round(E.low))} to ${usd(round(E.high))}`,'likely range')}${big(usd(round(S.total)),`softer market, lumber down ${-P.set.soft}%`)}${big(usd(round(X.total)),`2009-style slump, lumber down ${-P.set.slump}%`)}<p style="margin:0 0 0 auto;max-width:5in">${NOTE} All wood is priced as bought. Lines marked * are estimates, and the rest come from a listed price or price range.</p></div>
    <div style="column-count:2;column-gap:.4in">${table}<div style="break-inside:avoid"><h2>Updating this sheet</h2><p style="margin:0">Prices change. For current ones, open ${esc(url)} and press "Print this cost sheet". You can type in your own quotes there first. Every design shares one price list, prices/prices.csv, so changing a price there updates them all.</p></div></div>`}; }
