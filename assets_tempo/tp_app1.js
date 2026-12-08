
const DIA_DATA  = window.__TP_DATA.dia;
const HIST_DATA = window.__TP_DATA.hist;
const META = {"login": 8, "desp": 10, "desl": 25};
const FULL = {"login": 6, "desl": 20};
const ZERO = {"login": 10, "desl": 30};
const META_ISOLADO = {"desp_p": 10, "desl_p": 25};
const DATA_DIA = "08/12/2026";
const FONTES = {"painel": "Produtividade UO TR - RJ - Painel Acompanhamento.csv", "scanner": "Scanner 4.0 - RJ - Deslocamentos.csv"};

/* ---------- utilitários ---------- */
const esc = s => String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const fmt = (v,d=1,su='') => (v==null||isNaN(v))?'—':(Number(v).toFixed(d)+su);
const avg = arr => {const v=arr.filter(x=>x!=null&&!isNaN(x)); return v.length?v.reduce((a,b)=>a+b,0)/v.length:null;};
const pct = (n,d) => d>0?(n/d)*100:null;
function _inSel(vals,val){return Array.isArray(vals)&&vals.length>0&&vals.includes(String(val||''));}
const _normTxt = s => String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();

/* isolados: subtração direta; nulo se faltar componente */
function isolados(r){
  r.desp_p = (r.desp!=null && r.login!=null) ? r.desp - r.login : null;
  r.desl_p = (r.desl!=null && r.desp!=null) ? r.desl - r.desp  : null;
}
DIA_DATA.forEach(isolados); HIST_DATA.forEach(isolados);

/* classificação */
function clsLogin(v){if(v==null)return 'p-na';if(v<=FULL.login)return 'p-cheia';if(v<=META.login)return 'p-ok';if(v<=ZERO.login)return 'p-parc';return 'p-zero';}
function clsDesl(v){if(v==null)return 'p-na';if(v<=FULL.desl)return 'p-cheia';if(v<=META.desl)return 'p-ok';if(v<=ZERO.desl)return 'p-parc';return 'p-zero';}
function clsDesp(v){if(v==null)return 'p-na';return v<=META.desp?'p-ok':'p-parc';}
function clsIsolado(v,k){if(v==null)return 'p-na';return v<=META_ISOLADO[k]?'p-ok':'p-parc';}
const pill=(v,cls,d=0)=>`<span class="pill ${cls}">${fmt(v,d)}</span>`;

/* ---------- multiselect ---------- */
function setMultiOptions(id,items,selected,onChange){
  const root=document.getElementById(id); if(!root) return;
  const selSet=new Set(selected==null?items:selected);
  root.innerHTML='<button type="button" class="ms-btn"></button><div class="ms-menu"></div>';
  const btn=root.querySelector('.ms-btn'), menu=root.querySelector('.ms-menu');
  function updateBtn(){const vals=getMultiValues(id);btn.textContent=vals.length===items.length?'Todas':(vals.length===0?'Nenhuma':vals.length+' selecionadas');}
  menu.innerHTML=['<label class="ms-row all"><input type="checkbox" class="ms-all"> Selecionar todos</label>']
    .concat(items.map(v=>`<label class="ms-row"><input type="checkbox" class="ms-opt" value="${esc(v)}" ${selSet.has(v)?'checked':''}> ${esc(v)}</label>`)).join('');
  const all=menu.querySelector('.ms-all');
  function syncAll(){const o=[...menu.querySelectorAll('.ms-opt')];all.checked=o.length>0&&o.every(x=>x.checked);all.indeterminate=o.some(x=>x.checked)&&!all.checked;updateBtn();}
  btn.addEventListener('click',e=>{e.stopPropagation();document.querySelectorAll('.ms.open').forEach(x=>{if(x!==root)x.classList.remove('open')});root.classList.toggle('open');});
  menu.addEventListener('click',e=>e.stopPropagation());
  all.addEventListener('click',()=>{const o=[...menu.querySelectorAll('.ms-opt')];const todos=o.length>0&&o.every(x=>x.checked);o.forEach(x=>x.checked=!todos);syncAll();if(onChange)onChange();});
  menu.querySelectorAll('.ms-opt').forEach(o=>o.addEventListener('change',()=>{syncAll();if(onChange)onChange();}));
  syncAll();
}
function getMultiValues(id){const r=document.getElementById(id);return r?[...r.querySelectorAll('.ms-opt:checked')].map(o=>o.value):[];}
function setMultiValues(id,values){const r=document.getElementById(id);if(!r)return;const s=new Set(values);r.querySelectorAll('.ms-opt').forEach(o=>o.checked=s.has(o.value));const all=r.querySelector('.ms-all');const o=[...r.querySelectorAll('.ms-opt')];if(all){all.checked=o.length>0&&o.every(x=>x.checked);all.indeterminate=o.some(x=>x.checked)&&!all.checked;}const b=r.querySelector('.ms-btn');if(b){const v=getMultiValues(id);b.textContent=v.length===o.length?'Todas':(v.length===0?'Nenhuma':v.length+' selecionadas');}}
document.addEventListener('click',()=>document.querySelectorAll('.ms.open').forEach(x=>x.classList.remove('open')));

/* ---------- navegação ---------- */
document.querySelectorAll('.nb').forEach(b=>b.addEventListener('click',()=>{
  document.querySelectorAll('.nb').forEach(x=>x.classList.remove('on'));
  document.querySelectorAll('.pg').forEach(x=>x.classList.remove('on'));
  b.classList.add('on');document.getElementById(b.dataset.p).classList.add('on');
  if(b.dataset.p==='p2') p2Charts();
}));

/* ================= CARTÕES ================= */
/* Métricas de um recorte, para um indicador */
function stats(rows,k){
  const v=rows.filter(r=>r[k]!=null);
  return {media:avg(rows.map(r=>r[k])), n:v.length,
          meta:(k in META)?pct(v.filter(r=>r[k]<=META[k]).length,v.length):null,
          nMeta:(k in META)?v.filter(r=>r[k]<=META[k]).length:null,
          isoladoMeta:(k in META_ISOLADO)?pct(v.filter(r=>r[k]<=META_ISOLADO[k]).length,v.length):null,
          nIsoladoMeta:(k in META_ISOLADO)?v.filter(r=>r[k]<=META_ISOLADO[k]).length:null,
          cheia:(k in FULL)?pct(v.filter(r=>r[k]<=FULL[k]).length,v.length):null,
          nCheia:(k in FULL)?v.filter(r=>r[k]<=FULL[k]).length:null,
          zero:(k in ZERO)?pct(v.filter(r=>r[k]>ZERO[k]).length,v.length):null,
          nZero:(k in ZERO)?v.filter(r=>r[k]>ZERO[k]).length:null};
}
const cardHTML=(l,txt,sub,col,w)=>`<div class="card"><div class="cl">${l}</div><div class="cv" style="color:${col}"><span>${txt}</span></div><div class="cdlt">${sub||''}</div><div class="cb"><div class="cbf" style="width:${Math.min(100,Math.max(0,w||0))}%;background:${col}"></div></div></div>`;
const colPct=(v,alvo)=>(v==null)?'var(--muted)':(v>=alvo?'var(--ok)':'var(--bad)');
const colMin=(v,alvo)=>(v==null)?'var(--muted)':(v<=alvo?'var(--ok)':'var(--bad)');

function renderCards(elId, rows, extras){
  const L=stats(rows,'login'), D=stats(rows,'desp'), X=stats(rows,'desl'),
        DP=stats(rows,'desp_p'), XP=stats(rows,'desl_p');
  const G=[];
  /* — Recorte — */
  G.push({t:'Recorte', s:extras.sub, c:extras.recorte});
  /* — Login — */
  G.push({t:'1º Login', s:'meta ≤ '+META.login+' min · cheia ≤ '+FULL.login+' · zero > '+ZERO.login, c:[
    cardHTML('Média', fmt(L.media,1,' m'), L.n+' registros válidos', colMin(L.media,META.login), (L.media/15)*100),
    cardHTML('Dentro da meta', fmt(L.meta,1,'%'), L.nMeta+' de '+L.n+' · ≤ '+META.login+' m', colPct(L.meta,80), L.meta),
    cardHTML('Pontuação cheia', fmt(L.cheia,1,'%'), L.nCheia+' de '+L.n+' · ≤ '+FULL.login+' m', 'var(--cheia)', L.cheia),
    cardHTML('Sem pontuação', fmt(L.zero,1,'%'), L.nZero+' de '+L.n+' · > '+ZERO.login+' m', 'var(--bad)', L.zero),
  ]});
  /* — Despacho — */
  G.push({t:'1º Despacho', s:'meta ≤ '+META.desp+' min · isolado = 1º Desp − 1º Login (meta ≤ '+META_ISOLADO.desp_p+')', c:[
    cardHTML('Média acum.', fmt(D.media,1,' m'), D.n+' registros válidos', colMin(D.media,META.desp), (D.media/20)*100),
    cardHTML('Dentro da meta', fmt(D.meta,1,'%'), D.nMeta+' de '+D.n+' · ≤ '+META.desp+' m', colPct(D.meta,80), D.meta),
    cardHTML('Média isolada', fmt(DP.media,1,' m'), 'sem o tempo de login', colMin(DP.media,META_ISOLADO.desp_p), (DP.media/20)*100),
    cardHTML('Isolado na meta', fmt(DP.isoladoMeta,1,'%'), DP.nIsoladoMeta+' de '+DP.n+' · ≤ '+META_ISOLADO.desp_p+' m', colPct(DP.isoladoMeta,80), DP.isoladoMeta),
  ]});
  /* — Deslocamento — */
  G.push({t:'1º Deslocamento', s:'meta ≤ '+META.desl+' min · cheia ≤ '+FULL.desl+' · zero > '+ZERO.desl+' · isolado = 1º Desl − 1º Desp (meta ≤ '+META_ISOLADO.desl_p+')', c:[
    cardHTML('Média acum.', fmt(X.media,1,' m'), X.n+' registros válidos', colMin(X.media,META.desl), (X.media/35)*100),
    cardHTML('Dentro da meta', fmt(X.meta,1,'%'), X.nMeta+' de '+X.n+' · ≤ '+META.desl+' m', colPct(X.meta,80), X.meta),
    cardHTML('Pontuação cheia', fmt(X.cheia,1,'%'), X.nCheia+' de '+X.n+' · ≤ '+FULL.desl+' m', 'var(--cheia)', X.cheia),
    cardHTML('Sem pontuação', fmt(X.zero,1,'%'), X.nZero+' de '+X.n+' · > '+ZERO.desl+' m', 'var(--bad)', X.zero),
    cardHTML('Média isolada', fmt(XP.media,1,' m'), 'sem o tempo de despacho', colMin(XP.media,META_ISOLADO.desl_p), (XP.media/35)*100),
    cardHTML('Isolado na meta', fmt(XP.isoladoMeta,1,'%'), XP.nIsoladoMeta+' de '+XP.n+' · ≤ '+META_ISOLADO.desl_p+' m', colPct(XP.isoladoMeta,80), XP.isoladoMeta),
  ]});
  document.getElementById(elId).innerHTML=G.map(g=>
    `<div class="cgrp"><div class="cgrp-h"><b>${g.t}</b><span>${g.s||''}</span></div><div class="cards">${g.c.join('')}</div></div>`
  ).join('');
}

/* ================= GRÁFICO SVG (linha + área + rótulos) ================= */
const PAL={login:'#0048a8', desp:'#7b4bc0', desl:'#00806a', cheia:'#00408f', zero:'#c62828'};
function niceStep(raw){
  const p=Math.pow(10,Math.floor(Math.log10(raw))), f=raw/p;
  return (f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*p;
}
function svgChart(elId, labels, series, opts){
  opts=opts||{};
  const el=document.getElementById(elId); if(!el) return;
  const n=labels.length;
  if(!n){el.innerHTML='<div style="padding:26px;text-align:center;color:var(--muted);font-family:var(--mono);font-size:.65rem">Sem dados no recorte</div>';return;}
  const W=Math.max(360, el.clientWidth||520), H=opts.h||236;
  const M={l:44,r:14,t:16,b:36};
  const iw=W-M.l-M.r, ih=H-M.t-M.b;
  /* Eixo Y ajustado ao intervalo dos dados (não ancorado em zero) */
  const vals=[].concat(...series.map(s=>s.data)).filter(v=>v!=null&&!isNaN(v));
  if(!vals.length){el.innerHTML='<div style="padding:26px;text-align:center;color:var(--muted);font-family:var(--mono);font-size:.65rem">Sem dados no recorte</div>';return;}
  let mn=Math.min(...vals), mx=Math.max(...vals);
  if(mx===mn){mx=mn+(Math.abs(mn)*0.1||1); mn=mn-(Math.abs(mn)*0.1||1);}
  const pad=(mx-mn)*0.18;
  const step=niceStep((mx+pad-(mn-pad))/4);
  let y0=Math.floor((mn-pad)/step)*step, y1=Math.ceil((mx+pad)/step)*step;
  if(mn>=0 && y0<0) y0=0;
  if(opts.max100 && y1>100) y1=100;
  if(y1<=y0) y1=y0+step;
  const X=i=>M.l+(n===1?iw/2:(i*iw)/(n-1));
  const Y=v=>M.t+ih-((v-y0)/(y1-y0))*ih;
  const ticks=[]; for(let t=y0;t<=y1+1e-9;t+=step) ticks.push(+t.toFixed(6));
  const every=Math.max(1,Math.ceil(n/14));
  const lblEvery=Math.max(1,Math.ceil(n/(opts.lblDens||10)));
  let s='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="xMidYMid meet" font-family="var(--mono)">';
  /* grade + eixo Y */
  ticks.forEach(t=>{
    s+='<line x1="'+M.l+'" x2="'+(W-M.r)+'" y1="'+Y(t).toFixed(1)+'" y2="'+Y(t).toFixed(1)+'" stroke="#e3e7f2" stroke-width="1"/>';
    s+='<text x="'+(M.l-6)+'" y="'+(Y(t)+3).toFixed(1)+'" text-anchor="end" font-size="8.5" fill="#7a82a0">'+(+t).toFixed(step<1?1:0)+'</text>';
  });
  /* linhas de meta */
  (opts.refs||[]).forEach(r=>{
    if(r.v<y0||r.v>y1) return;
    s+='<line x1="'+M.l+'" x2="'+(W-M.r)+'" y1="'+Y(r.v).toFixed(1)+'" y2="'+Y(r.v).toFixed(1)+'" stroke="'+r.c+'" stroke-width="1.2" stroke-dasharray="5,4" opacity=".8"/>';
    s+='<text x="'+(W-M.r-2)+'" y="'+(Y(r.v)-3).toFixed(1)+'" text-anchor="end" font-size="8" fill="'+r.c+'">'+r.l+'</text>';
  });
  /* eixo X */
  labels.forEach((L,i)=>{ if(i%every) return;
    s+='<text x="'+X(i).toFixed(1)+'" y="'+(H-M.b+13)+'" text-anchor="middle" font-size="8.5" fill="#7a82a0">'+esc(L)+'</text>';
  });
  /* séries */
  series.forEach(se=>{
    const pts=se.data.map((v,i)=>v==null?null:[X(i),Y(v)]).filter(p=>p);
    if(!pts.length) return;
    s+='<path d="M'+pts.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join('L')+'L'+pts[pts.length-1][0].toFixed(1)+','+(M.t+ih)+'L'+pts[0][0].toFixed(1)+','+(M.t+ih)+'Z" fill="'+se.c+'" opacity=".14"/>';
    s+='<path d="M'+pts.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join('L')+'" fill="none" stroke="'+se.c+'" stroke-width="2" stroke-linejoin="round"/>';
    se.data.forEach((v,i)=>{ if(v==null) return;
      s+='<circle cx="'+X(i).toFixed(1)+'" cy="'+Y(v).toFixed(1)+'" r="2.4" fill="#fff" stroke="'+se.c+'" stroke-width="1.6"/>';
      if(i%lblEvery===0||i===n-1){
        s+='<text x="'+X(i).toFixed(1)+'" y="'+(Y(v)-7).toFixed(1)+'" text-anchor="middle" font-size="8.5" font-weight="700" fill="'+se.c+'" stroke="#fff" stroke-width="2.4" paint-order="stroke">'+fmt(v,opts.dec==null?1:opts.dec,opts.su||'')+'</text>';
      }
    });
  });
  s+='</svg>';
  el.innerHTML=s+(series.length>1?'<div class="cleg">'+series.map(x=>'<span><i style="background:'+x.c+'"></i>'+esc(x.n)+'</span>').join('')+'</div>':'');
}

/* ================= PÁGINA 1 — DIA ================= */
const allBasesD=[...new Set(DIA_DATA.map(r=>r.base))].sort();
const allTurnD =[...new Set(DIA_DATA.map(r=>r.turno))].sort();
const allFxD   =[...new Set(DIA_DATA.map(r=>r.faixa))].sort();
const allTeqD  =[...new Set(DIA_DATA.map(r=>r.tipo_eq))].sort();
const allVeicD =[...new Set(DIA_DATA.map(r=>r.tipo))].sort();
const allEmpD  =[...new Set(DIA_DATA.map(r=>r.emp))].sort();
const allEqD   =[...new Set(DIA_DATA.map(r=>r.eq))].sort();
let p1sC='login', p1sD=1;

function p1Rows(){
  const b=getMultiValues('p1basems'), t=getMultiValues('p1tms'), fx=getMultiValues('p1fxms'),
        te=getMultiValues('p1teqms'), v=getMultiValues('p1vms'), e=getMultiValues('p1ems'), q=getMultiValues('p1eqms');
  return DIA_DATA.filter(r=>_inSel(b,r.base)&&_inSel(t,r.turno)&&_inSel(fx,r.faixa)&&_inSel(te,r.tipo_eq)&&_inSel(v,r.tipo)&&_inSel(e,r.emp)&&_inSel(q,r.eq));
}
function p1R(){
  const rows=p1Rows();
  renderCards('p1cds',rows,{sub:'dia '+(DATA_DIA||''), recorte:[
    cardHTML('Equipes', rows.length, 'no recorte', 'var(--hi)', 100),
    cardHTML('Com login', rows.filter(r=>r.login!=null).length, 'de '+rows.length+' equipes', 'var(--hi2)', pct(rows.filter(r=>r.login!=null).length,rows.length)),
    cardHTML('Com deslocamento', rows.filter(r=>r.desl!=null).length, 'de '+rows.length+' equipes', 'var(--hi2)', pct(rows.filter(r=>r.desl!=null).length,rows.length)),
  ]});
  const sorted=[...rows].sort((a,b)=>{
    let x=a[p1sC], y=b[p1sC];
    if(x==null)x=p1sD>0?Infinity:-Infinity; if(y==null)y=p1sD>0?Infinity:-Infinity;
    return (typeof x==='string')?p1sD*String(x).localeCompare(String(y)):p1sD*(x-y);
  });
  document.getElementById('p1tb').innerHTML=sorted.map(r=>{
    const bdg=[r.tipo&&r.tipo!=='Sem Tipo'?`<span class="bdg">${r.tipo[0]}</span>`:'',
               r.emp==='Parceira'?`<span class="bdg" style="color:#e65100">P</span>`:''].join('');
    return `<tr>
      <td class="ec">${esc(r.eq)}${bdg}</td><td class="ec" style="font-size:.68rem;color:var(--muted)">${esc(r.base)}</td>
      <td>${esc(r.turno)}</td><td>${esc(r.tipo)}</td><td style="font-size:.6rem;color:var(--muted)">${esc(r.tipo_eq)}</td>
      <td>${esc(r.ic||'—')}</td><td>${esc(r.lg||'—')}</td>
      <td class="sep">${pill(r.login,clsLogin(r.login))}</td>
      <td>${pill(r.desp,clsDesp(r.desp))}</td>
      <td>${pill(r.desl,clsDesl(r.desl))}</td>
      <td class="sep">${pill(r.desp_p,clsIsolado(r.desp_p,'desp_p'))}</td>
      <td>${pill(r.desl_p,clsIsolado(r.desl_p,'desl_p'))}</td>
    </tr>`;
  }).join('');
  document.getElementById('p1sub').textContent =
    (DATA_DIA?('Dia '+DATA_DIA+' · '):'')+rows.length+' equipes · fonte: '+FONTES.painel;
}
document.querySelectorAll('#p1tbl th[data-c]').forEach(th=>th.addEventListener('click',()=>{
  const c=th.dataset.c; p1sD=(p1sC===c)?-p1sD:1; p1sC=c;
  document.querySelectorAll('#p1tbl th').forEach(t=>{t.classList.remove('on');delete t.dataset.a;});
  th.classList.add('on'); th.dataset.a=p1sD===1?' ↑':' ↓'; p1R();
}));
setMultiOptions('p1basems',allBasesD,allBasesD,p1R);
setMultiOptions('p1tms',allTurnD,allTurnD,p1R);
setMultiOptions('p1fxms',allFxD,allFxD,p1R);
setMultiOptions('p1teqms',allTeqD,allTeqD,p1R);
setMultiOptions('p1vms',allVeicD,allVeicD,p1R);
setMultiOptions('p1ems',allEmpD,allEmpD,p1R);
setMultiOptions('p1eqms',allEqD,allEqD,p1R);
document.getElementById('p1rst').addEventListener('click',()=>{
  ['p1basems','p1tms','p1fxms','p1teqms','p1vms','p1ems','p1eqms'].forEach((id,i)=>
    setMultiValues(id,[allBasesD,allTurnD,allFxD,allTeqD,allVeicD,allEmpD,allEqD][i]));
  p1R();
});
document.getElementById('p1note').innerHTML =
  'Acumulado = minutos contados a partir do Início Calendário (colunas 1º Login / 1º Desp / 1º Desl. da base Painel).<br>'+
  'Isolado = subtração direta; fica vazio quando falta um dos componentes. Não há régua oficial para os isolados: usam META_ISOLADO = {desp ≤ '+META_ISOLADO.desp_p+', desl ≤ '+META_ISOLADO.desl_p+'}, ajustável no topo do script.<br>'+
  '"Faixa Horária" é a coluna Período da base (Manhã/Tarde/Noite); "Turno" é o último caractere do código da equipe (A/B/C).';

/* ================= PÁGINA 2 — HISTÓRICO ================= */
const allDates=[...new Set(HIST_DATA.map(r=>r.dt))].sort();
const dtd={}; HIST_DATA.forEach(r=>dtd[r.dt]=r.dtd);
const allBasesH=[...new Set(HIST_DATA.map(r=>r.base))].sort();
const allTurnH =[...new Set(HIST_DATA.map(r=>r.turno))].sort();
const allFxH   =[...new Set(HIST_DATA.map(r=>r.faixa))].sort();
const allTeqH  =[...new Set(HIST_DATA.map(r=>r.tipo_eq))].sort();
const allVeicH =[...new Set(HIST_DATA.map(r=>r.tipo))].sort();
const allEmpH  =[...new Set(HIST_DATA.map(r=>r.emp))].sort();
const allEqH   =[...new Set(HIST_DATA.map(r=>r.eq))].sort();
function baseDefault(){const sg=allBasesH.filter(b=>_normTxt(b).includes('sao goncalo'));return sg.length?sg:allBasesH;}
const BASE_PRESET=baseDefault();
let p2sC='login', p2sD=1;

(function fillDates(){
  ['p2i','p2f'].forEach((id,i)=>{
    const s=document.getElementById(id);
    allDates.forEach(d=>{const o=document.createElement('option');o.value=d;o.textContent=dtd[d]||d;s.appendChild(o);});
    s.value=allDates[i===0?0:allDates.length-1];
    s.addEventListener('change',p2R);
  });
})();

/* chave/rótulo do Período escolhido */
const PERKEY={dia:r=>r.dt, sem:r=>r.semk, mes:r=>r.mesk};
const PERLBL={dia:r=>r.dlbl, sem:r=>r.seml, mes:r=>r.mesl};
const PERNOME={dia:'Diário', sem:'Semanal', mes:'Mensal'};
const perAtual=()=>document.getElementById('p2per').value;

function p2Rows(){
  const ini=document.getElementById('p2i').value, fim=document.getElementById('p2f').value;
  const b=getMultiValues('p2basems'), t=getMultiValues('p2tms'), fx=getMultiValues('p2fxms'),
        te=getMultiValues('p2teqms'), v=getMultiValues('p2vms'), e=getMultiValues('p2ems'), q=getMultiValues('p2eqms');
  return HIST_DATA.filter(r=>r.dt>=ini&&r.dt<=fim&&_inSel(b,r.base)&&_inSel(t,r.turno)&&_inSel(fx,r.faixa)&&
                             _inSel(te,r.tipo_eq)&&_inSel(v,r.tipo)&&_inSel(e,r.emp)&&_inSel(q,r.eq));
}
/* agrupa por período: [{k, lbl, rows}] em ordem cronológica */
function porPeriodo(rows){
  const per=perAtual(), mp={};
  rows.forEach(r=>{const k=PERKEY[per](r); if(!mp[k])mp[k]={k:k,lbl:PERLBL[per](r),rows:[]}; mp[k].rows.push(r);});
  return Object.values(mp).sort((a,b)=>String(a.k).localeCompare(String(b.k)));
}
function agrupar(rows,modo){
  const per=perAtual(), mp={};
  rows.forEach(r=>{
    const pl=PERLBL[per](r), pk=PERKEY[per](r);
    const k = modo==='eq'? r.eq : (modo==='per'? pl : r.eq+' · '+pl);
    const ord = modo==='eq'? r.eq : (modo==='per'? pk : pk+'|'+r.eq);
    if(!mp[k]) mp[k]={key:k, ord:ord, rows:[], dias:new Set()};
    mp[k].rows.push(r); mp[k].dias.add(r.dt);
  });
  return Object.values(mp).map(g=>{
    const R=g.rows, nL=R.filter(r=>r.login!=null), nD=R.filter(r=>r.desp!=null), nX=R.filter(r=>r.desl!=null);
    return {key:g.key, ord:g.ord, dias:g.dias.size, n:R.length,
      login:avg(R.map(r=>r.login)), desp:avg(R.map(r=>r.desp)), desl:avg(R.map(r=>r.desl)),
      desp_p:avg(R.map(r=>r.desp_p)), desl_p:avg(R.map(r=>r.desl_p)),
      pml:pct(nL.filter(r=>r.login<=META.login).length,nL.length),
      pmd:pct(nD.filter(r=>r.desp<=META.desp).length,nD.length),
      pmx:pct(nX.filter(r=>r.desl<=META.desl).length,nX.length)};
  });
}
function p2Charts(){
  const grupos=porPeriodo(p2Rows());
  const labels=grupos.map(g=>g.lbl);
  const nome=PERNOME[perAtual()];
  ['p2c1sub','p2c2sub','p2c3sub'].forEach((id,i)=>{
    document.getElementById(id).textContent='Média de minutos por período ('+nome.toLowerCase()+') · '+grupos.length+' pontos · meta ≤ '+[META.login,META.desp,META.desl][i]+' min';
  });
  const md=(g,k)=>avg(g.rows.map(r=>r[k]));
  svgChart('p2c1',labels,[{n:'1º Login',c:PAL.login,data:grupos.map(g=>md(g,'login'))}],
           {su:'',dec:1,refs:[{v:META.login,c:'#c62828',l:'meta '+META.login}]});
  svgChart('p2c2',labels,[{n:'1º Despacho',c:PAL.desp,data:grupos.map(g=>md(g,'desp'))}],
           {su:'',dec:1,refs:[{v:META.desp,c:'#c62828',l:'meta '+META.desp}]});
  svgChart('p2c3',labels,[{n:'1º Deslocamento',c:PAL.desl,data:grupos.map(g=>md(g,'desl'))}],
           {su:'',dec:1,refs:[{v:META.desl,c:'#c62828',l:'meta '+META.desl}]});
  const share=(g,k,cmp)=>{const v=g.rows.filter(r=>r[k]!=null); return pct(v.filter(cmp).length,v.length);};
  svgChart('p2c4',labels,[
    {n:'Pontuação cheia (≤ '+FULL.login+')',c:PAL.cheia,data:grupos.map(g=>share(g,'login',r=>r.login<=FULL.login))},
    {n:'Sem pontuação (> '+ZERO.login+')',c:PAL.zero,data:grupos.map(g=>share(g,'login',r=>r.login>ZERO.login))},
  ],{su:'%',dec:0,max100:true,lblDens:8});
  svgChart('p2c5',labels,[
    {n:'Pontuação cheia (≤ '+FULL.desl+')',c:PAL.cheia,data:grupos.map(g=>share(g,'desl',r=>r.desl<=FULL.desl))},
    {n:'Sem pontuação (> '+ZERO.desl+')',c:PAL.zero,data:grupos.map(g=>share(g,'desl',r=>r.desl>ZERO.desl))},
  ],{su:'%',dec:0,max100:true,lblDens:8});
}
function p2R(){
  const rows=p2Rows(), modo=document.getElementById('p2grp').value;
  renderCards('p2cds',rows,{sub:PERNOME[perAtual()], recorte:[
    cardHTML('Equipes', new Set(rows.map(r=>r.eq)).size, 'no recorte', 'var(--hi)', 100),
    cardHTML('Dias', new Set(rows.map(r=>r.dt)).size, 'com movimento', 'var(--hi2)', 100),
    cardHTML('Períodos', porPeriodo(rows).length, PERNOME[perAtual()].toLowerCase(), 'var(--hi2)', 100),
  ]});
  const data=agrupar(rows,modo);
  const sorted=[...data].sort((a,b)=>{
    let x=(p2sC==='key')?a.ord:a[p2sC], y=(p2sC==='key')?b.ord:b[p2sC];
    if(x==null)x=p2sD>0?Infinity:-Infinity; if(y==null)y=p2sD>0?Infinity:-Infinity;
    return (typeof x==='string')?p2sD*String(x).localeCompare(String(y)):p2sD*(x-y);
  });
  const pf=v=>v==null?'<span class="pill p-na">—</span>':`<span class="pill ${v>=80?'p-ok':(v>=50?'p-parc':'p-zero')}">${fmt(v,0,'%')}</span>`;
  document.getElementById('p2tb').innerHTML=sorted.map(r=>`<tr>
      <td class="ec g-recorte">${esc(r.key)}</td>
      <td class="g-recorte" style="color:var(--muted)">${r.dias}</td>
      <td class="sep g-login">${pill(r.login,clsLogin(r.login),1)}</td>
      <td class="g-despacho">${pill(r.desp,clsDesp(r.desp),1)}</td>
      <td class="g-deslocamento">${pill(r.desl,clsDesl(r.desl),1)}</td>
      <td class="sep g-isolado-desp">${pill(r.desp_p,clsIsolado(r.desp_p,'desp_p'),1)}</td>
      <td class="g-isolado-desl">${pill(r.desl_p,clsIsolado(r.desl_p,'desl_p'),1)}</td>
      <td class="sep g-meta-login">${pf(r.pml)}</td>
      <td class="g-meta-desp">${pf(r.pmd)}</td>
      <td class="g-meta-desl">${pf(r.pmx)}</td>
    </tr>`).join('');
  document.getElementById('p2sub').textContent =
    dtd[document.getElementById('p2i').value]+' a '+dtd[document.getElementById('p2f').value]+
    ' · cálculo '+PERNOME[perAtual()].toLowerCase()+' · '+new Set(rows.map(r=>r.eq)).size+' equipes · fonte: '+FONTES.scanner;
  if(document.getElementById('p2').classList.contains('on')) p2Charts();
}
document.querySelectorAll('#p2tbl th[data-c]').forEach(th=>th.addEventListener('click',()=>{
  const c=th.dataset.c; p2sD=(p2sC===c)?-p2sD:1; p2sC=c;
  document.querySelectorAll('#p2tbl th').forEach(t=>{t.classList.remove('on');delete t.dataset.a;});
  th.classList.add('on'); th.dataset.a=p2sD===1?' ↑':' ↓'; p2R();
}));
setMultiOptions('p2basems',allBasesH,BASE_PRESET,p2R);
setMultiOptions('p2tms',allTurnH,allTurnH,p2R);
setMultiOptions('p2fxms',allFxH,allFxH,p2R);
setMultiOptions('p2teqms',allTeqH,allTeqH,p2R);
setMultiOptions('p2vms',allVeicH,allVeicH,p2R);
setMultiOptions('p2ems',allEmpH,allEmpH,p2R);
setMultiOptions('p2eqms',allEqH,allEqH,p2R);
document.getElementById('p2grp').addEventListener('change',p2R);
document.getElementById('p2per').addEventListener('change',p2R);
document.getElementById('p2rst').addEventListener('click',()=>{
  document.getElementById('p2i').value=allDates[0];
  document.getElementById('p2f').value=allDates[allDates.length-1];
  setMultiValues('p2basems',BASE_PRESET);
  ['p2tms','p2fxms','p2teqms','p2vms','p2ems','p2eqms'].forEach((id,i)=>
    setMultiValues(id,[allTurnH,allFxH,allTeqH,allVeicH,allEmpH,allEqH][i]));
  document.getElementById('p2grp').value='eq'; document.getElementById('p2per').value='dia'; p2R();
});
document.getElementById('p2note').innerHTML =
  'Histórico usa a base Scanner com FiltroRepetidoEquipeData = 1 e a coluna 1º Login Corrigido.<br>'+
  'Período (cálculo) = Diário / Semanal / Mensal comanda o eixo X dos gráficos e a agregação da tabela. Semana começa na segunda-feira.<br>'+
  'As médias por período são calculadas a partir dos registros válidos do período. O eixo Y de cada gráfico se ajusta ao intervalo dos dados — não parte de zero.';

let _rz; window.addEventListener('resize',()=>{clearTimeout(_rz);_rz=setTimeout(()=>{if(document.getElementById('p2').classList.contains('on'))p2Charts();},180);});
document.getElementById('navinfo').textContent = 'Gerado em '+"08/12/2026 12:23";
p1R(); p2R();
