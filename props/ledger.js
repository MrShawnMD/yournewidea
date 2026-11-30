(function(){
const $=id=>document.getElementById(id);
const money=n=>(n<0?'−':'')+'$'+Math.abs(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const signed=n=>(n>0?'+':'')+money(n);
const pct=(w,n)=>n?Math.round(w/n*100)+'%':'—';
const net=b=>b.r==='W'?b.pays-b.cost:b.r==='L'?-b.cost:0;
const verdict=r=>r==='W'?'<span class="verdict v-won">Won</span>':r==='L'?'<span class="verdict v-lost">Lost</span>':'<span class="verdict v-open">Open</span>';
const mark=r=>r==='W'?'<span class="mark w">✓</span>':r==='L'?'<span class="mark l">✕</span>':'<span class="mark p">…</span>';
let D;
function picks(){const o=[];D.bets.forEach(b=>b.legs?b.legs.forEach(l=>o.push(l)):o.push(b));return o}
function srow(label,w,n,extra){const bad=n&&w/n<.5;return `<div class="srow"><span>${label}</span><span class="rec">${w}-${n-w} · ${pct(w,n)}${extra?`<small>${extra}</small>`:''}</span><div class="meter ${bad?'bad':''}"><i style="width:${n?w/n*100:0}%"></i></div></div>`}
function render(){
  const S=D.bets.filter(b=>b.r!=='P'),W=S.filter(b=>b.r==='W');
  const staked=S.reduce((a,b)=>a+b.cost,0),profit=S.reduce((a,b)=>a+net(b),0);
  const pk=picks().filter(p=>p.r!=='P'),pkW=pk.filter(p=>p.r==='W').length;
  const open=D.bets.filter(b=>b.r==='P');
  $('stamp').textContent='Updated '+new Date().toLocaleString('en-US',{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+'.';
  $('call').innerHTML=`<p style="font-weight:700;opacity:.8">Since Wed Nov 25</p><div class="big">${signed(profit)}</div><p><b>${W.length}-${S.length-W.length} on bets, ${pct(pkW,pk.length)} of picks right.</b> ${money(staked)} put down, ${money(staked+profit)} back.</p>${open.length?`<p class="sub">${open.length} bet still open, ${money(open.reduce((a,b)=>a+b.cost,0))} in to win ${money(open.reduce((a,b)=>a+b.pays,0))}.</p>`:''}`;
  $('tiles').innerHTML=[['Return',Math.round(profit/staked*100)+'%','profit on money in'],['Bets won',`${W.length}-${S.length-W.length}`,pct(W.length,S.length)+' cashed'],['Picks right',pct(pkW,pk.length),`${pkW} of ${pk.length}`],['Money in',money(staked),`${S.length} settled bets`]].map(([k,v,s])=>`<div class="gcard"><p class="meta">${k}</p><h3>${v}</h3><p class="meta">${s}</p></div>`).join('');
  const m={};pk.forEach(p=>(m[p.mkt]=m[p.mkt]||[]).push(p));
  $('byMkt').innerHTML='<div class="srow" style="color:var(--chalk-dim);font-size:12.5px"><span>BY STAT · every pick</span><span></span></div>'+Object.entries(m).sort((a,b)=>b[1].length-a[1].length).map(([k,a])=>srow(k,a.filter(p=>p.r==='W').length,a.length)).join('');
  const st=S.filter(b=>!b.legs),cb=S.filter(b=>b.legs);
  const pr=a=>a.reduce((x,b)=>x+net(b),0);
  $('byType').innerHTML='<div class="srow" style="color:var(--chalk-dim);font-size:12.5px"><span>BY BET TYPE</span><span></span></div>'+srow('Straight bets',st.filter(b=>b.r==='W').length,st.length,signed(pr(st)))+srow('Combos',cb.filter(b=>b.r==='W').length,cb.length,signed(pr(cb)));
  $('byDay').innerHTML=D.days.map(d=>{const a=D.bets.filter(b=>b.day===d.id&&b.r!=='P');if(!a.length)return '';const w=a.filter(b=>b.r==='W').length,p=pr(a);return `<div class="srow"><span>${d.label}<span class="meta" style="display:block;margin:0">${d.sub}</span></span><span class="rec ${p>=0?'pos':'neg2'}">${signed(p)}<small>${w}-${a.length-w} · ${money(a.reduce((x,b)=>x+b.cost,0))} in</small></span></div>`}).join('');
  $('ledger').innerHTML=D.days.map(d=>{const a=D.bets.filter(b=>b.day===d.id);if(!a.length)return '';const p=pr(a.filter(b=>b.r!=='P'));
    return `<div class="day"><h3>${d.label}<span class="meta" style="display:block;font-weight:400;margin:2px 0 0">${d.sub}</span></h3><p class="meta"><span class="${p>=0?'pos':'neg2'}">${signed(p)}</span>${d.link?` · <a href="${d.link}" style="color:var(--chalk-dim)">live page</a>`:''}</p></div><div class="box">`+a.map(b=>{
      const n=net(b);const sub=b.legs?`${b.legs.length} picks · ${money(b.cost)} to win ${b.pays?money(b.pays):'—'}`:`${b.game} · ${money(b.cost)} to win ${money(b.pays)}`;
      return `<div class="bet"><div><div class="nm">${b.name}</div><div class="sub">${sub}</div></div><div class="res">${verdict(b.r)}<span class="amt ${n>0?'pos':n<0?'neg2':''}">${b.r==='P'?'—':signed(n)}</span></div>${b.legs?`<ul class="legs">${b.legs.map(l=>`<li class="${l.r==='L'?'lost':''}">${mark(l.r)}<span>${l.name} <span class="meta" style="margin:0">· ${l.game}${l.espn&&l.espn.now!=null&&l.r==='P'?` · ${l.espn.now} so far`:''}</span></span></li>`).join('')}</ul>`:''}</div>`}).join('')+'</div>'}).join('');
}
async function settle(){
  for(const b of D.bets.filter(b=>b.r==='P'&&b.legs)){
    for(const l of b.legs){const q=l.espn;if(!q||l.r!=='P')continue;
      try{const d=await(await fetch('https://site.api.espn.com/apis/site/v2/sports/football/nfl/summary?event='+q.event+'&_='+Date.now())).json();
        const st=d.header.competitions[0].status.type.state;let v=0;
        (d.boxscore.players||[]).forEach(t=>t.statistics.forEach(c=>{if(c.name===q.cat)c.athletes.forEach(a=>{if(a.athlete.displayName===q.player)v=parseFloat(a.stats[c.keys.indexOf(q.stat)])||0})}));
        q.now=st==='pre'?null:v;if(v>=q.target)l.r='W';else if(st==='post')l.r='L';
      }catch(e){}}
    if(b.legs.some(l=>l.r==='L'))b.r='L';else if(b.legs.every(l=>l.r==='W'))b.r='W';
  }
  render();
}
fetch('mybets.json?'+Date.now()).then(r=>r.json()).then(j=>{D=j;render();settle();setInterval(settle,60000)});
})();
