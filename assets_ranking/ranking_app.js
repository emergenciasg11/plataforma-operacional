
if(window.Chart && window.ChartDataLabels){Chart.register(window.ChartDataLabels);}
if(window.Chart && window.ChartAnnotation){Chart.register(window.ChartAnnotation);}
const RAW = __PO_GZ(window.__PO_EXT.RAW);
const CAUSE_RAW = __PO_GZ(window.__PO_EXT.CAUSE_RAW);
let USAR_OFICIAL = true;
const DASHBOARD_VERSAO = "V83_TEXTOS_MENSAL_POR_TURNO";

// FÓRMULAS OFICIAIS — copiadas do arquivo referência ranking_oficial (1).html.
// Alteração V30: somente o HTML OFICIAL usa este bloco.
// O HTML CORRIGIDO permanece com as fórmulas atuais da V22.
const SC_OFICIAL={
  efic:v=>v==null?0:v<=80?0:v>=115?11.7:v*0.5-40,
  util:v=>v==null?0:v<=60?0:v>=88?11.2:v*0.4-24,
  ativ:v=>v==null?0:v<=1?0:v>=5.5?16.5:v*4.412-4.413,
  tt:v=>v==null?0:v<=40?0:v>=65?23.33:v*1.5-60,
  ts:v=>v==null?0:v>=72?0:v<=45?18.41:v*(-0.682)+49.1,
  ti:v=>v==null?0:v>=28?0:v<=17?13.75:v*(-1.25)+35,
  login:v=>v==null?0:v>=12?0:v<=7?13.6:v*(-2.72)+32.64,
  desloc:v=>v==null?0:v>=30?0:v<=20?13.6:v*(-1.36)+40.8,
  retorno:v=>v==null?0:v>=50?0:v<=35?7.5:v*(-0.5)+25
};

// FÓRMULAS CORRIGIDAS — usam as rampas matematicamente ajustadas
// e tratam TMR Secundário/Improdutivo vazio como pontuação máxima.
const SC_CORRIGIDO={
  efic:v=>v==null?0:v<=80?0:v>=115?11.7:v*0.3343-26.744,
  util:v=>v==null?0:v<=60?0:v>=88?11.2:v*0.4-24,
  ativ:v=>v==null?0:v<=1?0:v>=5.5?16.5:v*3.6667-3.6667,
  tt:v=>v==null?0:v<=40?0:v>=65?23.33:v*0.9332-37.328,
  ts:v=>v==null?18.41:v>=72?0:v<=45?18.41:v*(-0.682)+49.1,
  ti:v=>v==null?13.75:v>=28?0:v<=17?13.75:v*(-1.25)+35,
  login:v=>v==null?0:v>=12?0:v<=7?13.6:v*(-2.72)+32.64,
  desloc:v=>v==null?0:v>=30?0:v<=20?13.6:v*(-1.36)+40.8,
  retorno:v=>v==null?0:v>=50?0:v<=35?7.5:v*(-0.5)+25
};

function _SC(){ return USAR_OFICIAL ? SC_OFICIAL : SC_CORRIGIDO; }
const SC={
  efic:v=>_SC().efic(v),
  util:v=>_SC().util(v),
  ativ:v=>_SC().ativ(v),
  tt:v=>_SC().tt(v),
  ts:v=>_SC().ts(v),
  ti:v=>_SC().ti(v),
  login:v=>_SC().login(v),
  desloc:v=>_SC().desloc(v),
  retorno:v=>_SC().retorno(v)
};
const PM={efic:11.7,util:11.2,ativ:16.5,tt:23.33,ts:18.41,ti:13.75,login:13.6,desloc:13.6,retorno:7.5};
const INV=['ts','ti','login','despacho','desloc','retorno','tml','imp','rei','ord2'];
const INV_VARS=['ts','ti','login','despacho','desloc','retorno','tml','imp','rei','ord2'];
const META={classif:null,efic:100,util:85,ativ:4.5,tt:50,ts:40,ti:20,login:8,despacho:10,desloc:25,retorno:40,tml:25};
const VLBL={classif:'Score',efic:'Efic(%)',util:'Util(%)',tt:'Task(%)',ativ:'Ativ/Dia',
            ts:'TMR Sec(m)',ti:'TMR Imp(m)',login:'Login(m)',despacho:'Despacho(m)',desloc:'Desl(m)',retorno:'Ret(m)',tml:'TML(m)',imp:'Improdutivos/dia',rei:'Reincidentes/dia',ord2:'Ordem 2/dia'};
const TC={A:'#1565c0',B:'#2e7d32',C:'#f57f17'};

const MET_KEYS=['efic','util','tt','ativ','ts','ti','login','despacho','desloc','retorno','tml'];
function av(a){return a.length?a.reduce((s,v)=>s+v,0)/a.length:null;}
function validNum(v){return v!=null && !isNaN(v) && isFinite(v);}

// Formatação de períodos. Corrige erro V11: _fmtDay não definido.
function _yearsCount(){
  const ys=new Set((RAW||[]).map(r=>String(r.dt || "").slice(0,4)).filter(y=>y));
  return ys.size || 1;
}
function _fmtDay(dt){
  const s=String(dt || "");
  if(!/^\d{4}-\d{2}-\d{2}/.test(s))return s;
  const yy=s.slice(0,4), mm=s.slice(5,7), dd=s.slice(8,10);
  return _yearsCount()>1?`${dd}/${mm}/${yy}`:`${dd}/${mm}`;
}
function _fmtMonth(dt){
  const s=String(dt || "");
  if(!/^\d{4}-\d{2}/.test(s))return s;
  const yy=s.slice(0,4), mm=s.slice(5,7);
  const mes=_monthName(mm);
  return _yearsCount()>1?`${mes}/${yy}`:mes;
}
function _monthName(mm){
  const nomes={'01':'Janeiro','02':'Fevereiro','03':'Março','04':'Abril','05':'Maio','06':'Junho','07':'Julho','08':'Agosto','09':'Setembro','10':'Outubro','11':'Novembro','12':'Dezembro'};
  return nomes[String(mm).padStart(2,'0')] || String(mm);
}
function _weekOfMonth(d){
  if(!(d instanceof Date) || isNaN(d))return 1;
  return Math.ceil(d.getDate()/7);
}

function pointsFromMetrics(m){
  return{efic:SC.efic(m.efic),util:SC.util(m.util),ativ:SC.ativ(m.ativ),tt:SC.tt(m.tt),
         ts:SC.ts(m.ts),ti:SC.ti(m.ti),login:SC.login(m.login),desloc:SC.desloc(m.desloc),retorno:SC.retorno(m.retorno)};
}

// ── AGGREGATE per equipe ──────────────────────────────────────────────────────
function aggEq(rows){
  const m={};
  for(const r of rows){
    if(!m[r.eq])m[r.eq]=emptyAgg({eq:r.eq,tipo:r.tipo,local:r.local,emp:r.emp,turno:r.turno,_d:new Set()});
    pushAgg(m[r.eq],r);
    m[r.eq]._d.add(r.dt);
  }
  return Object.values(m).map(x=>{
    const z=metricFromAgg(x);
    const prod=z.efic!=null&&z.util!=null?z.efic*z.util/100:null,dias=x._d.size;
    const pp=pointsFromMetrics(z);
    const p={pe:pp.efic,pu:pp.util,pa:pp.ativ,pt:pp.tt,pts:pp.ts,pti:pp.ti,pl:pp.login,pd:pp.desloc,pr:pp.retorno};
    const sc=z.classif;
    return{eq:x.eq,tipo:x.tipo,local:x.local,emp:x.emp,turno:x.turno,dias,prod,sc,...z,...p};
  }).sort((a,b)=>b.sc-a.sc).map((r,i)=>({...r,pos:i+1}));
}

// ── AGGREGATE by date (equipes selecionadas → valor por dia) ──────────────────
function aggByDate(rows){
  const byDate={};
  for(const r of rows){
    if(!byDate[r.dt])byDate[r.dt]=emptyAgg({key:r.dt});
    pushAgg(byDate[r.dt],r);
  }
  return Object.keys(byDate).sort().map(dt=>({dt,...metricFromAggMeanScore(byDate[dt])}));
}

// ── AGGREGATE turno × date ────────────────────────────────────────────────────
function aggTurnoDate(rows){
  const m={};
  for(const r of rows){
    const k=(r.turno||'?')+'|'+r.dt;
    if(!m[k])m[k]=emptyAgg({turno:r.turno||'?',dt:r.dt});
    pushAgg(m[k],r);
  }
  return Object.values(m).sort((a,b)=>(a.dt+a.turno).localeCompare(b.dt+b.turno)).map(x=>({turno:x.turno,dt:x.dt,...metricFromAggMeanScore(x)}));
}

function periodInfo(dt,period){
  const per=String(period||'dia').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
  const d=new Date(dt+'T00:00:00');
  if(per==='mes'||per==='mensal')return{key:dt.slice(0,7),label:_fmtMonth(dt)};
  if(per==='semana'||per==='semanal'){
    const wom=_weekOfMonth(d);
    const mm=dt.slice(5,7), yy=dt.slice(0,4);
    const mes=_monthName(mm);
    // Rótulo semanal em duas linhas no eixo X: 1ª Semana / Março.
    // Chart.js aceita label como array para quebra de linha.
    const label=_yearsCount()>1?[`${wom}ª Semana`,`${mes}/${yy}`]:[`${wom}ª Semana`,mes];
    return{key:`${yy}-${mm}-S${String(wom).padStart(2,'0')}`,label};
  }
  return{key:dt,label:_fmtDay(dt)};
}

function _isWeeklyPeriod(period){
  const per=String(period||'dia').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
  return per==='semana'||per==='semanal';
}
function _applyChartTitlePeriod(canvasId,period){
  const h=document.getElementById(canvasId)?.closest('.cc')?.querySelector('h3');
  if(!h)return;
  if(!h.dataset.baseTitle)h.dataset.baseTitle=h.textContent.replace(/\s+por Semana$/,'');
  h.textContent=h.dataset.baseTitle+(_isWeeklyPeriod(period)?' por Semana':'');
}

function rowMetrics(r){
  return{
    efic:r.TR>0?r.TP/r.TR*100:null,
    util:r.HD>0?r.HT/r.HD*100:null,
    tt:r.HD>0?r.TT/r.HD*100:null,
    ativ:r.ativ??null,
    ts:r.ts??null,
    ti:r.ti??null,
    login:r.login??null,
    despacho:r.despacho??null,
    desloc:r.desloc??null,
    retorno:r.retorno??null,
    tml:(r.TLq&&r.TLq>0)?(r.TLs/r.TLq):(r.tml??null)
  };
}
function rowScore(r){
  const p=pointsFromMetrics(rowMetrics(r));
  return Object.values(p).reduce((s,v)=>s+v,0);
}
function baseMetricsFromAgg(x){
  return{
    efic:x.TR>0?x.TP/x.TR*100:null,
    util:x.HD>0?x.HT/x.HD*100:null,
    tt:x.HD>0?x.TT/x.HD*100:null,
    ativ:av(x._a),ts:av(x._ts),ti:av(x._ti),login:av(x._lg),despacho:av(x._dp),desloc:av(x._dl),retorno:av(x._rt),
    tml:(x.TLq&&x.TLq>0)?(x.TLs/x.TLq):av(x._tm),
    // médias diárias mantidas nos cartões; totais inteiros usados nas tabelas/gráficos de quantidade
    imp:av(x._imp),rei:av(x._rei),ord2:av(x._ord2),
    imp_total:x._imp.reduce((s,v)=>s+(Number(v)||0),0),
    rei_total:x._rei.reduce((s,v)=>s+(Number(v)||0),0),
    ord2_total:x._ord2.reduce((s,v)=>s+(Number(v)||0),0)
  };
}
function scoreFromMetrics(m){
  const p=pointsFromMetrics(m);
  return Object.values(p).reduce((s,v)=>s+v,0);
}
function scoreFromAgg(x){
  return scoreFromMetrics(baseMetricsFromAgg(x));
}
function meanTeamScore(rows){
  // Fonte única para Score médio: exatamente a mesma lista de equipes calculada na Página 1.
  // Não há valor fixo/hardcoded aqui. O Score da base/grupo é a média simples dos Scores das equipes.
  if(!rows||!rows.length)return null;
  const vals=aggEq(rows).map(r=>r.sc).filter(validNum);
  return vals.length?av(vals):null;
}
function metricFromAgg(x){
  const m=baseMetricsFromAgg(x);
  const classif=scoreFromMetrics(m);
  return{...m,classif};
}
function metricFromAggMeanScore(x){
  const m=baseMetricsFromAgg(x);
  const equipes=aggEq(x._rows||[]);
  const medias=['efic','util','tt','ativ','ts','ti','login','despacho','desloc','retorno','tml','imp','rei','ord2'];
  for(const k of medias){
    const v=avgMetric(equipes,k);
    if(v!=null&&!isNaN(Number(v)))m[k]=Number(v);
  }
  const sc=avgMetric(equipes,'sc');
  const classif=validNum(sc)?Number(sc):scoreFromMetrics(m);
  return{...m,classif};
}
function emptyAgg(extra={}){
  const obj={TP:0,TR:0,HT:0,HD:0,TT:0,TLs:0,TLq:0,_a:[],_ts:[],_ti:[],_lg:[],_dp:[],_dl:[],_rt:[],_tm:[],_imp:[],_rei:[],_ord2:[],_rows:[],_sc:[],_of_classif:[]};
  for(const k of MET_KEYS)obj['_of_'+k]=[];
  return Object.assign(obj,extra);
}
function pushAgg(x,r){
  x.TP+=r.TP||0;x.TR+=r.TR||0;x.HT+=r.HT||0;x.HD+=r.HD||0;x.TT+=r.TT||0;
  x.TLs+=r.TLs||0;x.TLq+=r.TLq||0;
  if(r.ativ!=null)x._a.push(r.ativ);if(r.ts!=null)x._ts.push(r.ts);if(r.ti!=null)x._ti.push(r.ti);
  if(r.login!=null)x._lg.push(r.login);if(r.despacho!=null)x._dp.push(r.despacho);if(r.desloc!=null)x._dl.push(r.desloc);if(r.retorno!=null)x._rt.push(r.retorno);if(r.tml!=null)x._tm.push(r.tml);
  if(r.imp!=null)x._imp.push(Number(r.imp)||0);if(r.rei!=null)x._rei.push(Number(r.rei)||0);if(r.ord2!=null)x._ord2.push(Number(r.ord2)||0);
  if(x._rows)x._rows.push(r);
  const rs=rowScore(r); if(validNum(rs))x._sc.push(Number(rs));
  if(USAR_OFICIAL){
    for(const k of MET_KEYS){const v=r['of_'+k];if(validNum(v))x['_of_'+k].push(Number(v));}
    const sc=r.of_classif;if(validNum(sc))x._of_classif.push(Number(sc));
  }
}
function aggByPeriod(rows,period){
  const m={};
  for(const r of rows){const p=periodInfo(r.dt,period);if(!m[p.key])m[p.key]=emptyAgg({key:p.key,label:p.label});pushAgg(m[p.key],r);}
  return Object.values(m).sort((a,b)=>a.key.localeCompare(b.key)).map(x=>({dt:x.key,label:x.label,...metricFromAggMeanScore(x)}));
}
function aggTurnoPeriod(rows,period){
  const m={};
  for(const r of rows){const p=periodInfo(r.dt,period);const k=(r.turno||'?')+'|'+p.key;if(!m[k])m[k]=emptyAgg({turno:r.turno||'?',key:p.key,label:p.label});pushAgg(m[k],r);}
  return Object.values(m).sort((a,b)=>(a.key+a.turno).localeCompare(b.key+b.turno)).map(x=>({turno:x.turno,dt:x.key,label:x.label,...metricFromAggMeanScore(x)}));
}
function aggEqByPeriod(rows,period){
  const m={};
  for(const r of rows){const p=periodInfo(r.dt,period);const k=r.eq+'|'+p.key;if(!m[k])m[k]=emptyAgg({eq:r.eq,key:p.key,label:p.label});pushAgg(m[k],r);}
  return Object.values(m).sort((a,b)=>(a.key+a.eq).localeCompare(b.key+b.eq)).map(x=>({eq:x.eq,dt:x.key,label:x.label,...metricFromAgg(x)}));
}
function aggBaseByPeriod(rows,period){
  const m={};
  for(const r of rows){
    const base=r.base||'Sem Base';
    const p=periodInfo(r.dt,period);
    const k=base+'|'+p.key;
    if(!m[k])m[k]=emptyAgg({base:base,key:p.key,label:p.label});
    pushAgg(m[k],r);
  }
  return Object.values(m).sort((a,b)=>(a.key+a.base).localeCompare(b.key+b.base)).map(x=>({base:x.base,dt:x.key,label:x.label,...metricFromAggMeanScore(x)}));
}
function aggBase(rows){
  const m={};
  for(const r of rows){
    const base=r.base||'Sem Base';
    if(!m[base])m[base]=emptyAgg({base:base,_dias:new Set()});
    pushAgg(m[base],r);
    if(r.dt)m[base]._dias.add(r.dt);
  }
  return Object.values(m).map(x=>({base:x.base,dias:x._dias.size,...metricFromAggMeanScore(x)})).sort((a,b)=>(b.classif??-1)-(a.classif??-1));
  // V22: a tabela da página Por Bases usa a mesma regra da Página 1: média simples dos scores das equipes.
}

// ── COLORS ────────────────────────────────────────────────────────────────────
function clC(v){
  if(v==null)return'var(--muted)';
  // Score: azul >=90 | verde >=80 | laranja >=70 | vermelho <70
  if(v>=90){const t=(v-90)/20;return t>.6?'#1565c0':t>.3?'#1e88e5':'#42a5f5';}
  if(v>=80)return'#2e7d32';
  if(v>=70)return'#f57f17';
  return'#c62828';
}
const DESEMPENHO_OPTS=['Excelente','Bom','Atenção','Crítico'];
function desempenhoClasse(sc){
  if(sc==null||isNaN(sc))return 'Sem classificação';
  if(sc>=90)return 'Excelente';
  if(sc>=80)return 'Bom';
  if(sc>=70)return 'Atenção';
  return 'Crítico';
}
const MCG={efic:{g:100},util:{g:85},ativ:{g:4.5},tt:{g:50},ts:{g:40},ti:{g:20},retorno:{g:40},tml:{g:25}};
function mC(k,v){
  if(v==null)return'var(--muted)';
  if(k==='ts')return Number(v)<=40?'#1565c0':(Number(v)<=50?'#f57f17':'#c62828');
  if(k==='desloc'){
    const n=Number(v);
    if(n<21)return '#1565c0';
    if(n<=25)return '#2e7d32';
    if(n<36)return '#f57f17';
    return '#c62828';
  }
  const p=SC[k]?.(v)??0,mx=PM[k]??0;
  if(Math.abs(p-mx)<.05){if(k==='retorno'&&v<10)return'#e65100';return'#1565c0';}
  if(p===0)return'#c62828';
  const mc=MCG[k];if(!mc)return'#f57f17';
  return(INV.includes(k)?v<=(mc.g??Infinity):v>=(mc.g??-Infinity))?'#2e7d32':'#f57f17';
}
function pC(p,k){
  const mx=PM[k]??0;if(p==null||isNaN(p))return'var(--muted)';
  if(Math.abs(p-mx)<.05)return'#1565c0';if(p===0)return'#c62828';
  return p/mx>=.6?'#2e7d32':'#f57f17';
}
function fmtV(v,d=1,su=''){
  if(v==null||isNaN(v))return'<span style="color:var(--muted)">—</span>';
  return v.toFixed(d)+su;
}
function isLowerBetter(k){
  return ['ts','ti','login','despacho','desloc','retorno','tml'].includes(k);
}
function deltaColor(k,delta){
  if(delta==null||isNaN(delta))return 'var(--muted)';
  if(Math.abs(delta)<0.0001)return 'var(--muted)';
  const good=isLowerBetter(k)?delta<0:delta>0;
  return good?'#2e7d32':'#c62828';
}
function deltaIcon(k,delta){
  if(delta==null||isNaN(delta))return '•';
  if(Math.abs(delta)<0.0001)return '→';
  const good=isLowerBetter(k)?delta<0:delta>0;
  return good?'▲':'▼';
}
const CARD_METAS={
  efic:{op:'≥',v:100,d:0,s:'%'},
  util:{op:'≥',v:85,d:0,s:'%'},
  tt:{op:'≥',v:50,d:0,s:'%'},
  ativ:{op:'≥',v:4.5,d:1,s:''},
  ts:{op:'≤',v:40,d:0,s:' m'},
  ti:{op:'≤',v:20,d:0,s:' m'},
  login:{op:'≤',v:8,d:0,s:' m'},
  despacho:{op:'≤',v:10,d:0,s:' m'},
  desloc:{op:'≤',v:25,d:0,s:' m'},
  retorno:{op:'≤',v:40,d:0,s:' m'},
  tml:{op:'≤',v:25,d:0,s:' m'},
  imp:{op:'=',v:0,d:0,s:''},
  rei:{op:'=',v:0,d:0,s:''},
  ord2:{op:'=',v:0,d:0,s:''}
};
function fmtDelta(k,deltaPct,dec=1,su='%'){
  if(deltaPct==null||isNaN(deltaPct))return '<span style="color:var(--muted)">sem base inicial</span>';
  const col=deltaColor(k,deltaPct),ico=deltaIcon(k,deltaPct),sinal=deltaPct>0?'+':'';
  return `<span style="color:${col}">${ico} ${sinal}${deltaPct.toFixed(dec)}${su} vs início</span>`;
}
function fmtMetaInline(k){
  const m=CARD_METAS[k];
  if(!m)return '';
  return `<span class="cmeta">/${Number(m.v).toFixed(m.d)}${m.s}</span>`;
}
function avgMetricSimple(arr,k){
  const lista=Array.isArray(arr)?arr:[];
  const valores=lista
    .map(r=>(r&&typeof r==='object')?r[k]:r)
    .filter(v=>v!=null&&!isNaN(Number(v)))
    .map(Number);
  return valores.length?valores.reduce((s,v)=>s+v,0)/valores.length:null;
}

function avgMetric(arr,k){
  const lista=Array.isArray(arr)?arr:[];
  const validos=lista.filter(r=>r&&typeof r==='object'&&r[k]!=null&&!isNaN(Number(r[k]))&&r.dias!=null&&!isNaN(Number(r.dias))&&Number(r.dias)>0);
  if(validos.length){
    const totalDias=validos.reduce((s,r)=>s+Number(r.dias),0);
    if(totalDias>0){
      return validos.reduce((s,r)=>s+(Number(r[k])*Number(r.dias)),0)/totalDias;
    }
  }
  const valores=lista
    .map(r=>(r&&typeof r==='object')?r[k]:r)
    .filter(v=>v!=null&&!isNaN(Number(v)))
    .map(Number);
  return valores.length?valores.reduce((s,v)=>s+v,0)/valores.length:null;
}
function weightedTeamScore(arr){
  const valid=(arr||[]).filter(r=>r.sc!=null&&!isNaN(Number(r.sc))&&r.dias!=null&&!isNaN(Number(r.dias))&&Number(r.dias)>0);
  const totalDias=valid.reduce((s,r)=>s+Number(r.dias),0);
  return totalDias>0?valid.reduce((s,r)=>s+(Number(r.sc)*Number(r.dias)),0)/totalDias:null;
}

function _p1MonthKey(dateStr){
  if(!dateStr)return '';
  const s=String(dateStr);
  return s.length>=7?s.slice(0,7):s;
}
function _p1AddDays(dateStr,days){
  if(!dateStr)return '';
  const d=new Date(String(dateStr)+'T12:00:00');
  if(isNaN(d.getTime()))return dateStr;
  d.setDate(d.getDate()+Number(days||0));
  const y=d.getFullYear();
  const m=String(d.getMonth()+1).padStart(2,'0');
  const dd=String(d.getDate()).padStart(2,'0');
  return `${y}-${m}-${dd}`;
}
function fmtDeltaMonth(k,deltaPct,dec=1,su='%'){
  if(deltaPct==null||isNaN(deltaPct))return '<span style="color:var(--muted)">sem mês base</span>';
  const col=deltaColor(k,deltaPct),ico=deltaIcon(k,deltaPct),sinal=deltaPct>0?'+':'';
  return `<span style="color:${col}">${ico} ${sinal}${deltaPct.toFixed(dec)}${su} vs mês base</span>`;
}

// ── CHART BUILDER ─────────────────────────────────────────────────────────────
let CHS={};
function _safeCanvas(id){
  const canvas=document.getElementById(id); if(!canvas)return null;
  const parent=canvas.parentElement; const w=Math.max(360,(parent?.clientWidth||720)-20); const h=220;
  canvas.width=w; canvas.height=h; canvas.style.width='100%'; canvas.style.height=h+'px';
  return canvas.getContext('2d');
}
function _valsFlat(arr){return arr.filter(v=>v!=null&&!isNaN(v)).map(Number);}
function _drawFallbackBar(id,xlabels,values,yLbl,metaVal,colors){
  const ctx=_safeCanvas(id); if(!ctx)return;
  const W=ctx.canvas.width,H=ctx.canvas.height; ctx.clearRect(0,0,W,H);
  ctx.font='11px DM Mono, monospace'; ctx.fillStyle='#7a82a0'; ctx.fillText(yLbl,10,16);
  const vals=_valsFlat(values); if(metaVal!=null)vals.push(Number(metaVal));
  if(!vals.length){ctx.fillStyle='#7a82a0';ctx.fillText('Sem dados para o filtro selecionado',20,60);return;}
  const max=Math.max(...vals,1)*1.15, min=Math.min(0,...vals);
  const L=44,R=12,T=28,B=40,plotW=W-L-R,plotH=H-T-B;
  ctx.strokeStyle='#e8eaf0'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(L,T); ctx.lineTo(L,H-B); ctx.lineTo(W-R,H-B); ctx.stroke();
  const n=Math.max(values.length,1), gap=4, bw=Math.max(4,(plotW/n)-gap);
  values.forEach((v,i)=>{ if(v==null||isNaN(v))return; const x=L+i*(plotW/n)+gap/2; const y=H-B-((Number(v)-min)/(max-min))*plotH; const bh=H-B-y; ctx.fillStyle=colors?.[i]||'#1565c0'; ctx.fillRect(x,y,bw,bh); ctx.fillStyle='#333'; ctx.font='10px DM Mono, monospace'; ctx.textAlign='center'; ctx.fillText(String(Math.round(Number(v))),x+bw/2,Math.max(T+9,y-3)); if(i%Math.ceil(n/8||1)===0){ctx.save();ctx.translate(x+bw/2,H-B+12);ctx.rotate(-0.55);ctx.fillStyle='#7a82a0';ctx.fillText(String(xlabels[i]||''),0,0);ctx.restore();} });
  if(metaVal!=null){const y=H-B-((Number(metaVal)-min)/(max-min))*plotH;ctx.strokeStyle='#f57f17';ctx.setLineDash([6,4]);ctx.beginPath();ctx.moveTo(L,y);ctx.lineTo(W-R,y);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#f57f17';ctx.textAlign='left';ctx.fillText('Meta '+metaVal,L+4,y-4);}
  ctx.textAlign='left';
}
function _drawFallbackGrouped(id,xlabels,datasets,yLbl,metaVal){
  const ctx=_safeCanvas(id); if(!ctx)return;
  const W=ctx.canvas.width,H=ctx.canvas.height; ctx.clearRect(0,0,W,H);
  ctx.font='11px DM Mono, monospace'; ctx.fillStyle='#7a82a0'; ctx.fillText(yLbl,10,16);
  const vals=[]; datasets.forEach(ds=>ds.data.forEach(v=>{if(v!=null&&!isNaN(v))vals.push(Number(v));})); if(metaVal!=null)vals.push(Number(metaVal));
  if(!vals.length){ctx.fillStyle='#7a82a0';ctx.fillText('Sem dados para o filtro selecionado',20,60);return;}
  const max=Math.max(...vals,1)*1.15, min=Math.min(0,...vals); const L=44,R=12,T=32,B=42,plotW=W-L-R,plotH=H-T-B;
  ctx.strokeStyle='#e8eaf0';ctx.beginPath();ctx.moveTo(L,T);ctx.lineTo(L,H-B);ctx.lineTo(W-R,H-B);ctx.stroke();
  const n=xlabels.length||1, m=Math.max(datasets.length,1), groupW=plotW/n, bw=Math.max(3,(groupW-6)/m);
  datasets.forEach((ds,j)=>{ctx.fillStyle=ds.backgroundColor||ds.borderColor||'#1565c0';ds.data.forEach((v,i)=>{if(v==null||isNaN(v))return;const x=L+i*groupW+3+j*bw;const y=H-B-((Number(v)-min)/(max-min))*plotH;ctx.fillRect(x,y,bw,H-B-y);ctx.fillStyle='#333';ctx.font='9px DM Mono, monospace';ctx.textAlign='center';ctx.fillText(String(Math.round(Number(v))),x+bw/2,Math.max(T+9,y-2));ctx.fillStyle=ds.backgroundColor||ds.borderColor||'#1565c0';});});
  xlabels.forEach((lab,i)=>{if(i%Math.ceil(n/8||1)===0){ctx.save();ctx.translate(L+i*groupW+groupW/2,H-B+12);ctx.rotate(-0.55);ctx.fillStyle='#7a82a0';ctx.textAlign='center';ctx.fillText(String(lab||''),0,0);ctx.restore();}});
  if(metaVal!=null){const y=H-B-((Number(metaVal)-min)/(max-min))*plotH;ctx.strokeStyle='#f57f17';ctx.setLineDash([6,4]);ctx.beginPath();ctx.moveTo(L,y);ctx.lineTo(W-R,y);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#f57f17';ctx.textAlign='left';ctx.fillText('Meta '+metaVal,L+4,y-4);}
  let lx=L,ly=H-12;datasets.slice(0,8).forEach(ds=>{ctx.fillStyle=ds.borderColor||ds.backgroundColor||'#1565c0';ctx.fillRect(lx,ly-8,8,8);ctx.fillStyle='#333';ctx.textAlign='left';ctx.fillText(ds.label,lx+12,ly);lx+=Math.min(120, String(ds.label).length*7+28);});
}
function _drawFallbackLine(id,xlabels,datasets,yLbl,metaVal){
  const ctx=_safeCanvas(id); if(!ctx)return;
  const W=ctx.canvas.width,H=ctx.canvas.height; ctx.clearRect(0,0,W,H);
  ctx.font='11px DM Mono, monospace'; ctx.fillStyle='#7a82a0'; ctx.fillText(yLbl,10,16);
  const vals=[]; datasets.forEach(ds=>ds.data.forEach(v=>{if(v!=null&&!isNaN(v))vals.push(Number(v));})); if(metaVal!=null)vals.push(Number(metaVal));
  if(!vals.length){ctx.fillStyle='#7a82a0';ctx.fillText('Sem dados para o filtro selecionado',20,60);return;}
  const max=Math.max(...vals,1)*1.15, min=Math.min(0,...vals); const L=44,R=12,T=32,B=42,plotW=W-L-R,plotH=H-T-B;
  ctx.strokeStyle='#e8eaf0';ctx.beginPath();ctx.moveTo(L,T);ctx.lineTo(L,H-B);ctx.lineTo(W-R,H-B);ctx.stroke();
  const n=Math.max(xlabels.length,1);
  datasets.forEach(ds=>{ctx.strokeStyle=ds.borderColor||'#1565c0';ctx.fillStyle=ds.borderColor||'#1565c0';ctx.lineWidth=2;ctx.beginPath();let started=false;ds.data.forEach((v,i)=>{if(v==null||isNaN(v)){started=false;return;}const x=L+(n===1?plotW/2:i*(plotW/(n-1)));const y=H-B-((Number(v)-min)/(max-min))*plotH;if(!started){ctx.moveTo(x,y);started=true;}else ctx.lineTo(x,y);});ctx.stroke();ds.data.forEach((v,i)=>{if(v==null||isNaN(v))return;const x=L+(n===1?plotW/2:i*(plotW/(n-1)));const y=H-B-((Number(v)-min)/(max-min))*plotH;ctx.beginPath();ctx.arc(x,y,3,0,Math.PI*2);ctx.fill();ctx.fillStyle='#333';ctx.font='9px DM Mono, monospace';ctx.textAlign='center';ctx.fillText(String(Math.round(Number(v))),x,Math.max(T+9,y-5));ctx.fillStyle=ds.borderColor||'#1565c0';});});
  xlabels.forEach((lab,i)=>{if(i%Math.ceil(n/8||1)===0){ctx.save();ctx.translate(L+(n===1?plotW/2:i*(plotW/(n-1))),H-B+12);ctx.rotate(-0.55);ctx.fillStyle='#7a82a0';ctx.textAlign='center';ctx.fillText(String(lab||''),0,0);ctx.restore();}});
  if(metaVal!=null){const y=H-B-((Number(metaVal)-min)/(max-min))*plotH;ctx.strokeStyle='#f57f17';ctx.setLineDash([6,4]);ctx.beginPath();ctx.moveTo(L,y);ctx.lineTo(W-R,y);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#f57f17';ctx.textAlign='left';ctx.fillText('Meta '+metaVal,L+4,y-4);}
  let lx=L,ly=H-12;datasets.slice(0,8).forEach(ds=>{ctx.fillStyle=ds.borderColor||'#1565c0';ctx.fillRect(lx,ly-8,8,8);ctx.fillStyle='#333';ctx.textAlign='left';ctx.fillText(ds.label,lx+12,ly);lx+=Math.min(120,String(ds.label).length*7+28);});
}



const ENEL_COLORS={
  yellow:'#f2c230',
  green:'#00a050',
  blue:'#002060',
  muted:'#b4b9d2'
};
function _rgba(hex,alpha){return _rgbaFromRgb(_hexToRgb(hex),alpha);}
function _fmtDataLabel(v,yLbl,metricKey){
  if(v==null||isNaN(v))return null;
  const lbl=String(yLbl||'').toLowerCase();
  const isDecimal=(metricKey==='ativ') || (metricKey==='util') || lbl.includes('ativ') || lbl.includes('util');
  return isDecimal ? Number(v).toFixed(1) : String(Math.round(Number(v)));
}
function _setMetaLegend(canvasId,show){
  const h=document.getElementById(canvasId)?.closest('.cc')?.querySelector('h3');
  if(!h)return;
  h.querySelectorAll('.meta-legend').forEach(e=>e.remove());
  if(!show)return;
  const lg=document.createElement('span');
  lg.className='meta-legend';
  lg.setAttribute('aria-label','Legenda de meta');
  lg.innerHTML='<b>Meta</b><span class="meta-dot fora"></span><span>Fora</span><span class="meta-dot prox"></span><span>Próximo</span><span class="meta-dot dentro"></span><span>Dentro</span>';
  h.appendChild(lg);
}
function _setVariationBadge(canvasId,show,pct,metricKey){
  const h=document.getElementById(canvasId)?.closest('.cc')?.querySelector('h3');
  if(!h)return;
  h.querySelectorAll('.variation-badge').forEach(e=>e.remove());
  if(!show||pct==null||isNaN(pct))return;
  const good=INV_VARS.includes(metricKey||'') ? Number(pct)<0 : Number(pct)>0;
  const neutral=Math.abs(Number(pct))<0.0001;
  const badge=document.createElement('span');
  badge.className='variation-badge';
  badge.style.color=neutral?'#7a82a0':(good?'#2e7d32':'#c62828');
  const sinal=Number(pct)>0?'+':'';
  badge.textContent=`Inicial → Final: ${sinal}${Number(pct).toFixed(1)}%`;
  h.appendChild(badge);
}
function _varColorByMetric(metricKey,pct){
  if(pct==null||isNaN(pct)||Math.abs(Number(pct))<0.0001)return '#7a82a0';
  const good=INV_VARS.includes(metricKey||'') ? Number(pct)<0 : Number(pct)>0;
  return good?'#2e7d32':'#c62828';
}
function _varPrefixByMetric(metricKey,pct){
  if(pct==null||isNaN(pct)||Math.abs(Number(pct))<0.0001)return '→ ';
  const good=INV_VARS.includes(metricKey||'') ? Number(pct)<0 : Number(pct)>0;
  return good?'▲ ':'▼ ';
}
function _hexToRgb(hex){
  const h=String(hex||'').replace('#','');
  if(h.length!==6)return {r:198,g:40,b:40};
  return {r:parseInt(h.slice(0,2),16),g:parseInt(h.slice(2,4),16),b:parseInt(h.slice(4,6),16)};
}
function _mix(c1,c2,t){
  t=Math.max(0,Math.min(1,Number(t)||0));
  const a=_hexToRgb(c1),b=_hexToRgb(c2);
  return {r:Math.round(a.r+(b.r-a.r)*t),g:Math.round(a.g+(b.g-a.g)*t),b:Math.round(a.b+(b.b-a.b)*t)};
}
function _rgbaFromRgb(c,a){return `rgba(${c.r},${c.g},${c.b},${a})`;}
function _progressiveMetaColor(v,metaVal,metricKey,alpha){
  // Mantida como fallback individual. A escala principal dos gráficos usa
  // _smartProgressiveMetaColors(), que normaliza pelas barras visíveis do gráfico.
  if(v==null||isNaN(v))return _rgba(ENEL_COLORS.muted,alpha);
  if(metaVal==null||isNaN(metaVal))return _rgba(ENEL_COLORS.blue,alpha);
  const value=Number(v), meta=Number(metaVal);
  const isInv=INV_VARS.includes(metricKey||'');
  const atingiu=isInv ? value<=meta : value>=meta;
  if(atingiu)return _rgba(ENEL_COLORS.blue,alpha);
  const progresso=isInv ? meta/Math.max(value,0.0001) : value/Math.max(meta,0.0001);
  return _colorByProgress(progresso, alpha);
}
function _colorByProgress(progress, alpha){
  // Página Por Equipes: cores por FAIXAS FIXAS, sem gradiente.
  // Ruim = amarelo; próximo da meta = verde; meta atingida = azul.
  const p=Math.max(0,Math.min(0.999,Number(progress)||0));
  const cor = p < 0.70 ? ENEL_COLORS.yellow : ENEL_COLORS.green;
  return _rgba(cor,alpha);
}
function _smartProgressiveMetaColors(values,metaVal,metricKey,alpha){
  if(metaVal==null||isNaN(metaVal))return values.map(v=>_barColor(v,metaVal,metricKey,alpha,false));
  const meta=Number(metaVal);
  const isInv=INV_VARS.includes(metricKey||'');
  const nums=values.map(v=>v==null||isNaN(v)?null:Number(v));

  // Barras que ainda não atingiram a meta.
  const bad=nums.filter(v=>v!=null && (isInv ? v>meta : v<meta));
  if(!bad.length){
    return nums.map(v=>v==null?_rgba(ENEL_COLORS.muted,alpha):_rgba(ENEL_COLORS.blue,alpha));
  }

  let worst;
  if(isInv){
    // Menor é melhor: pior é o maior valor acima da meta.
    worst=Math.max(...bad);
  }else{
    // Maior é melhor: pior é o menor valor abaixo da meta.
    worst=Math.min(...bad);
  }

  return nums.map(v=>{
    if(v==null)return _rgba(ENEL_COLORS.muted,alpha);
    const atingiu=isInv ? v<=meta : v>=meta;
    if(atingiu)return _rgba(ENEL_COLORS.blue,alpha);

    let progress;
    if(isInv){
      // worst -> 0; meta -> 1
      const den=Math.max(worst-meta,0.0001);
      progress=(worst-v)/den;
    }else{
      // worst -> 0; meta -> 1
      const den=Math.max(meta-worst,0.0001);
      progress=(v-worst)/den;
    }

    // Pequena base para evitar tudo extremamente vermelho quando há pouca dispersão.
    progress=Math.max(0.05,Math.min(0.98,progress));
    return _colorByProgress(progress,alpha);
  });
}
function _fixedGoalColor(v,metaVal,metricKey,alpha){
  if(v==null||isNaN(v))return _rgba(ENEL_COLORS.muted,alpha);
  if(metaVal==null||isNaN(metaVal))return _rgba(ENEL_COLORS.blue,alpha);
  const isInv=INV_VARS.includes(metricKey||'');
  return (isInv?Number(v)<=Number(metaVal):Number(v)>=Number(metaVal)) ? _rgba(ENEL_COLORS.blue,alpha) : _rgba(ENEL_COLORS.yellow,alpha);
}
function _barColor(v,metaVal,metricKey,alpha,progressiveMeta){
  return progressiveMeta ? _progressiveMetaColor(v,metaVal,metricKey,alpha) : _fixedGoalColor(v,metaVal,metricKey,alpha);
}


function _dynamicBarAxisBounds(values,opts={}){
  const vals=(values||[]).filter(v=>v!=null&&!isNaN(v)).map(Number);
  if(!vals.length)return {min:undefined,max:undefined};
  let lo=Math.min(...vals), hi=Math.max(...vals);
  const includeZero=opts&&opts.includeZero===true;
  if(lo===hi){
    const pad=Math.max(1,Math.abs(hi)*0.10);
    let mn=lo-pad, mx=hi+pad;
    if(includeZero && mn>0) mn=0;
    if(mn<0 && lo>=0) mn=0;
    return {min:mn,max:mx};
  }
  const range=hi-lo;
  const pad=Math.max(range*0.18,Math.abs(hi)*0.025,0.8);
  let mn=lo-pad, mx=hi+pad;
  if(includeZero && mn>0) mn=0;
  if(mn<0 && lo>=0) mn=0;
  return {min:mn,max:mx};
}

function mkBarChart(id,xlabels,values,yLbl,metaVal,baselineVal,metricKey,progressiveMeta=false,showMonthVariation=false){
  if(CHS[id]){CHS[id].destroy();delete CHS[id];}
  const ctx=document.getElementById(id)?.getContext('2d');if(!ctx)return;
  const isP9LabelText=String(id||'').startsWith('p9c-');
  const isP2FocusText=false;
  const fs={subtitle:11,label:isP9LabelText?13:9,varLabel:isP9LabelText?12:8,axis:9,axisTitle:9,annot:9};
  const isInv=INV_VARS.includes(metricKey||'');
  _setMetaLegend(id, progressiveMeta && metaVal!=null);
  _setVariationBadge(id,false,null,metricKey);
  if(!window.Chart){const fallbackColors=progressiveMeta?_smartProgressiveMetaColors(values,metaVal,metricKey,1):values.map(v=>_barColor(v,metaVal,metricKey,1,false));_drawFallbackBar(id,xlabels,values,yLbl,metaVal,fallbackColors);return;}
  const barColors=progressiveMeta?_smartProgressiveMetaColors(values,metaVal,metricKey,0.75):values.map(v=>_barColor(v,metaVal,metricKey,0.75,false));
  const valsY=values.filter(v=>v!=null&&!isNaN(v)).map(Number);
  if(metaVal!=null&&!isNaN(metaVal)) valsY.push(Number(metaVal));
  if(baselineVal!=null&&!isNaN(baselineVal)) valsY.push(Number(baselineVal));
  const _axis=_dynamicBarAxisBounds(valsY,{});
  const yMin=_axis.min;
  const yMax=_axis.max;
  const annots=[];
  if(metaVal!=null){
    annots.push({type:'line',yMin:metaVal,yMax:metaVal,borderColor:'#f57f17',borderWidth:2,borderDash:[7,4],
      label:{display:true,content:`Meta: ${metaVal}`,color:'#f57f17',backgroundColor:'rgba(255,245,220,.9)',
             font:{size:fs.annot,family:'DM Mono,monospace',weight:isP2FocusText?'700':'500'},position:'start',yAdjust:-12}});
  }
  if(baselineVal!=null){
    annots.push({type:'line',yMin:baselineVal,yMax:baselineVal,borderColor:'#7b1fa2',borderWidth:2,borderDash:[4,4],
      label:{display:true,content:`Início: ${Number(baselineVal).toFixed(1)}`,color:'#7b1fa2',backgroundColor:'rgba(240,225,255,.9)',
             font:{size:fs.annot,family:'DM Mono,monospace',weight:isP2FocusText?'700':'500'},position:'end',yAdjust:-12}});
  }
  const firstVal=values.find(v=>v!=null&&!isNaN(v));
  const lastVal=[...values].reverse().find(v=>v!=null&&!isNaN(v));
  const totalVar=(showMonthVariation&&firstVal!=null&&lastVal!=null&&Math.abs(Number(firstVal))>0.0001)?((Number(lastVal)-Number(firstVal))/Math.abs(Number(firstVal))*100):null;
  _setVariationBadge(id, showMonthVariation&&totalVar!=null, totalVar, metricKey);
  CHS[id]=new Chart(ctx,{
    type:'bar',
    data:{labels:xlabels,datasets:[{label:yLbl,data:values,backgroundColor:barColors,
      borderColor:barColors.map(c=>c.replace('0.75','1')),borderWidth:1,borderRadius:3}]},
    options:{
      responsive:true,maintainAspectRatio:true,
      layout:{padding:{top:20}},
      plugins:{
        legend:{display:false},
        subtitle:{display:false},
        tooltip:{callbacks:{label:c=>c.raw!=null?`${yLbl}: ${Number(c.raw).toFixed(2)}`:null}},
        datalabels:{labels:{
          valor:{display:true,anchor:'end',align:'top',color:'#333',font:{size:fs.label,family:'DM Mono,monospace',weight:isP2FocusText?'700':'500'},formatter:v=>_fmtDataLabel(v,yLbl,metricKey),clamp:true,clip:false,offset:isP2FocusText?4:2},
          variacao:{display:ctx=>showMonthVariation&&ctx.dataIndex>0&&ctx.dataset.data?.[ctx.dataIndex]!=null&&ctx.dataset.data?.[ctx.dataIndex-1]!=null&&Math.abs(Number(ctx.dataset.data[ctx.dataIndex-1]))>0.0001,anchor:'end',align:'top',offset:18,color:ctx=>{const v=Number(ctx.dataset.data[ctx.dataIndex]),p=Number(ctx.dataset.data[ctx.dataIndex-1]);const pct=(v-p)/Math.abs(p)*100;return _varColorByMetric(metricKey,pct);},font:{size:fs.varLabel,family:'DM Mono,monospace',weight:'700'},formatter:(v,ctx)=>{const p=Number(ctx.dataset.data[ctx.dataIndex-1]);const pct=(Number(v)-p)/Math.abs(p)*100;return (pct>0?'+':'')+pct.toFixed(1)+'%';}}
        }},
        annotation:annots.length?{annotations:annots}:undefined
      },
      scales:{
        x:{ticks:{color:'#7a82a0',font:{size:fs.axis,weight:isP2FocusText?'700':'500'},maxRotation:40},grid:{color:'#e8eaf0'}},
        y:{title:{display:true,text:yLbl,color:'#7a82a0',font:{size:fs.axisTitle,weight:isP2FocusText?'700':'500'}},
           min:yMin,
           suggestedMax:yMax,
           ticks:{color:'#7a82a0',font:{size:fs.axis,weight:isP2FocusText?'700':'500'}},grid:{color:'#eef0f8'}}
      }
    }
  });
}

function mkBarChartGrouped(id,xlabels,datasets,yLbl,metaVal,opts={}){
  const monthlyText=opts&&opts.monthlyText===true;
  const fs=monthlyText?{legend:14,data:12,axis:13,axisTitle:13,annot:12}:{legend:10,data:8,axis:9,axisTitle:9,annot:9};
  if(CHS[id]){CHS[id].destroy();delete CHS[id];}
  const ctx=document.getElementById(id)?.getContext('2d');if(!ctx)return;
  if(!window.Chart){_drawFallbackGrouped(id,xlabels,datasets,yLbl,metaVal);return;}
  const valsY=[];
  for(const ds of datasets||[]){for(const v of (ds.data||[])){if(v!=null&&!isNaN(v)) valsY.push(Number(v));}}
  if(metaVal!=null&&!isNaN(metaVal)) valsY.push(Number(metaVal));
  const _axis=_dynamicBarAxisBounds(valsY,{});
  const yMin=_axis.min;
  const yMax=_axis.max;
  const annots=[];
  if(metaVal!=null){
    annots.push({type:'line',yMin:metaVal,yMax:metaVal,borderColor:'#f57f17',borderWidth:2,borderDash:[7,4],
      label:{display:true,content:`Meta: ${metaVal}`,color:'#f57f17',backgroundColor:'rgba(255,245,220,.9)',
             font:{size:fs.annot,family:'DM Mono,monospace',weight:monthlyText?'700':'500'},position:'start',yAdjust:-12}});
  }
  CHS[id]=new Chart(ctx,{
    type:'bar',
    data:{labels:xlabels,datasets},
    options:{
      responsive:true,maintainAspectRatio:true,
      layout:{padding:{top:20}},
      plugins:{
        legend:{display:true,labels:{color:'#333',font:{size:fs.legend,weight:monthlyText?'700':'500'},boxWidth:monthlyText?16:12}},
        tooltip:{callbacks:{label:c=>c.raw!=null?`${c.dataset.label}: ${Number(c.raw).toFixed(2)}`:null}},
        datalabels:{display:true,anchor:'end',align:'top',color:'#333',
          font:{size:fs.data,family:'DM Mono,monospace',weight:monthlyText?'700':'500'},
          formatter:v=>_fmtDataLabel(v,yLbl,''),clamp:true,clip:false,offset:1},
        annotation:annots.length?{annotations:annots}:undefined
      },
      scales:{
        x:{ticks:{color:'#7a82a0',font:{size:fs.axis,weight:monthlyText?'700':'500'},maxRotation:40},grid:{color:'#e8eaf0'}},
        y:{title:{display:true,text:yLbl,color:'#7a82a0',font:{size:fs.axisTitle,weight:monthlyText?'700':'500'}},
           min:yMin,
           max:yMax,
           ticks:{color:'#7a82a0',font:{size:fs.axis,weight:monthlyText?'700':'500'}},grid:{color:'#eef0f8'}}
      }
    }
  });
}

function eqHashColor(name){
  const palette=['#1565c0','#2e7d32','#6a1b9a','#00838f','#c62828','#5d4037','#283593','#558b2f','#ad1457','#455a64','#0277bd','#7b1fa2'];
  let h=0;
  for(let i=0;i<String(name).length;i++){h=((h<<5)-h)+String(name).charCodeAt(i);h|=0;}
  return palette[Math.abs(h)%palette.length];
}

function mkLineChart(id,xlabels,datasets,yLbl,metaVal,metricKey=null){
  if(CHS[id]){CHS[id].destroy();delete CHS[id];}
  const ctx=document.getElementById(id)?.getContext('2d');if(!ctx)return;
  if(!window.Chart){_drawFallbackLine(id,xlabels,datasets,yLbl,metaVal);return;}
  const annots=[];
  if(metaVal!=null){
    annots.push({type:'line',yMin:metaVal,yMax:metaVal,borderColor:'#f57f17',borderWidth:2,borderDash:[7,4],
      label:{display:true,content:`Meta: ${metaVal}`,color:'#f57f17',backgroundColor:'rgba(255,245,220,.9)',
             font:{size:9,family:'DM Mono,monospace'},position:'start',yAdjust:-12}});
  }
  CHS[id]=new Chart(ctx,{
    type:'line',
    data:{labels:xlabels,datasets},
    options:{
      responsive:true,
      maintainAspectRatio:true,
      interaction:{mode:'index',intersect:false},
      plugins:{
        legend:{display:true,position:'bottom',labels:{color:'#333',font:{size:9},boxWidth:10,usePointStyle:true}},
        tooltip:{callbacks:{label:c=>c.raw!=null?`${c.dataset.label}: ${Number(c.raw).toFixed(2)}`:null}},
        datalabels:{display:true,align:'top',anchor:'end',color:'#333',font:{size:8,family:'DM Mono,monospace'},formatter:v=>_fmtDataLabel(v,yLbl,metricKey),clamp:true,clip:false,offset:2},
        annotation:annots.length?{annotations:annots}:undefined
      },
      elements:{
        line:{tension:.25,borderWidth:2},
        point:{radius:3,hoverRadius:5}
      },
      scales:{
        x:{ticks:{color:'#7a82a0',font:{size:8},maxRotation:40},grid:{color:'#e8eaf0'}},
        y:{title:{display:true,text:yLbl,color:'#7a82a0',font:{size:9}},
           ticks:{color:'#7a82a0',font:{size:9}},grid:{color:'#eef0f8'}}
      }
    }
  });
}


const INCID_DATA = __PO_GZ(window.__PO_EXT.INCID_DATA);
function _incidMesLabel(m){
  const L=['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  const i=(Number(m)-1);
  return (i>=0&&i<12)?L[i]:String(m);
}

window.addEventListener('error',e=>{console.error('Dashboard error:', e.message, e.filename, e.lineno);});
document.addEventListener('DOMContentLoaded',()=>{
  const allDates=[...new Set(RAW.map(r=>r.dt))].sort();
  const dtd={};RAW.forEach(r=>{if(!dtd[r.dt])dtd[r.dt]=r.dtd||r.dt;});
  const allEqs=[...new Set(RAW.map(r=>r.eq))].sort();
  const allBases=[...new Set(RAW.map(r=>r.base||'Sem Base'))].sort();
  const allEmps=[...new Set(RAW.map(r=>r.emp||'Sem Empresa'))].sort();
  const allTurnos=['A','B','C'];
  const allTipos=[...new Set(RAW.map(r=>r.tipo||'Sem Tipo'))].sort();
  const allTiposFinal=allTipos.length?allTipos:['Pesado','Leve','Tracionado'];
  const allTipoEqs=(()=>{const v=[...new Set(RAW.map(r=>r.tipo_eq).filter(Boolean))].sort();return v.length?v:['Operação','Extra'];})();
  const TIPO_EQ_PADRAO=allTipoEqs.filter(v=>v!=='Perdas');
  function _inSel(vals,val){return Array.isArray(vals)&&vals.length>0&&vals.includes(String(val||''));}
  const _normTxt=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
  function defaultBaseSelection(){
    const sg=allBases.filter(b=>_normTxt(b).includes('sao goncalo'));
    return sg.length?sg:(allBases.length?allBases.slice(0,1):[]);
  }
  const BASE_PRESET=defaultBaseSelection();

  // Garante que o filtro Período da página Por Equipes preserve Diário, Semanal e Mensal.
  const _p2periodInit=document.getElementById('p2period');
  if(_p2periodInit){
    _p2periodInit.innerHTML='<option value="dia">Diário</option><option value="semana">Semanal</option><option value="mes">Mensal</option>';
    _p2periodInit.value='semana';
  }

  function fillSel(id,dates,def){
    const s=document.getElementById(id);if(!s)return;
    dates.forEach(d=>{const o=document.createElement('option');o.value=d;o.textContent=dtd[d]||d;s.appendChild(o);});
    s.value=dates[def<0?dates.length+def:def]||dates[0];
  }
  ['fi','ff','p2i','p2f','p3i','p3f','p4i','p4f','p5i','p5f','p6i','p6f','p8i','p8f','p9i','p9f','p10i','p10f','p11i','p11f','p12i','p12f','p13i','p13f'].forEach((id,i)=>fillSel(id,allDates,i%2===0?0:-1));

  const MAX_DIAS_GLOBAL=Math.max(1,allDates.length||1);
  function _syncDiasFilter(minId,maxId){
    const mn=document.getElementById(minId),mx=document.getElementById(maxId);
    if(!mn||!mx)return [1,MAX_DIAS_GLOBAL];
    mn.min=1;mx.min=1;mn.max=MAX_DIAS_GLOBAL;mx.max=MAX_DIAS_GLOBAL;
    let a=parseInt(mn.value||'1'),b=parseInt(mx.value||String(MAX_DIAS_GLOBAL));
    if(!a||a<1)a=1;if(!b||b<1)b=MAX_DIAS_GLOBAL;
    if(a>MAX_DIAS_GLOBAL)a=MAX_DIAS_GLOBAL;if(b>MAX_DIAS_GLOBAL)b=MAX_DIAS_GLOBAL;
    if(a>b){if(document.activeElement===mn){b=a;mx.value=b;}else{a=b;mn.value=a;}}
    mn.value=a;mx.value=b;
    const ml=document.getElementById(minId+'_lbl'),xl=document.getElementById(maxId+'_lbl');
    if(ml)ml.textContent='≥ '+a;if(xl)xl.textContent='≤ '+b;
    return [a,b];
  }
  function getDiasFilter(minId,maxId){return _syncDiasFilter(minId,maxId);}
  function initDiasFilter(minId,maxId,onChange){
    const mn=document.getElementById(minId),mx=document.getElementById(maxId);if(!mn||!mx)return;
    mn.min=1;mx.min=1;mn.max=MAX_DIAS_GLOBAL;mx.max=MAX_DIAS_GLOBAL;mn.value=1;mx.value=MAX_DIAS_GLOBAL;
    _syncDiasFilter(minId,maxId);[mn,mx].forEach(el=>el.addEventListener('input',()=>{_syncDiasFilter(minId,maxId);if(onChange)onChange();}));
  }
  function _eqDiasMap(rows){const mp={};rows.forEach(r=>{const e=r.eq||'';if(!e)return;if(!mp[e])mp[e]=new Set();if(r.dt)mp[e].add(r.dt);});const out={};Object.keys(mp).forEach(e=>out[e]=mp[e].size);return out;}
  function filterRowsByDiasRange(rows,diasMin,diasMax){const dm=_eqDiasMap(rows);return rows.filter(r=>{const d=dm[r.eq]||0;return d>=diasMin&&d<=diasMax;});}
  function _diasOkSet(rows,diasMin,diasMax){const dm=_eqDiasMap(rows);return new Set(Object.keys(dm).filter(e=>dm[e]>=diasMin&&dm[e]<=diasMax));}

  function setMultiOptions(id,items,selected,onChange){
    const root=document.getElementById(id);if(!root)return;
    const title=root.dataset.title||'Itens';
    const selSet=new Set(selected==null?items:selected);
    const jaInicializado = root.dataset.initialized === '1';
    root.innerHTML=`<button type="button" class="ms-btn"></button><div class="ms-menu"></div>`;
    root.dataset.initialized = '1';
    const btn=root.querySelector('.ms-btn'),menu=root.querySelector('.ms-menu');
    function updateBtn(){const vals=getMultiValues(id);btn.textContent=vals.length===items.length?'Todas':(vals.length===0?'Nenhuma':`${vals.length} selecionadas`);}
    const rows=[`<label class="ms-row all"><input type="checkbox" class="ms-all"> Selecionar todos</label>`]
      .concat(items.map(v=>`<label class="ms-row"><input type="checkbox" class="ms-opt" value="${String(v).replaceAll('&','&amp;').replaceAll('"','&quot;')}" ${selSet.has(v)?'checked':''}> ${v}</label>`));
    menu.innerHTML=rows.join('');
    const all=menu.querySelector('.ms-all');
    function syncAll(){const opts=[...menu.querySelectorAll('.ms-opt')];all.checked=opts.length>0&&opts.every(o=>o.checked);all.indeterminate=opts.some(o=>o.checked)&&!all.checked;updateBtn();}
    btn.addEventListener('click',e=>{e.stopPropagation();document.querySelectorAll('.ms.open').forEach(x=>{if(x!==root)x.classList.remove('open')});root.classList.toggle('open');});
    menu.addEventListener('click',e=>e.stopPropagation());
    all.addEventListener('click',(e)=>{
      const opts=[...menu.querySelectorAll('.ms-opt')];
      const allWereSelected=opts.length>0&&opts.every(o=>o.checked);
      opts.forEach(o=>o.checked=!allWereSelected);
      // Marca quando o usuário limpou tudo clicando em "Selecionar todos".
      // A Timeline usa essa flag para não repovoar automaticamente o filtro de equipes.
      root.dataset.userCleared = allWereSelected ? '1' : '0';
      syncAll();
      if(onChange)onChange();
    });
    menu.querySelectorAll('.ms-opt').forEach(o=>o.addEventListener('change',()=>{root.dataset.userCleared='0';syncAll();if(onChange)onChange();}));
    syncAll();
  }
  function getMultiValues(id){const root=document.getElementById(id);if(!root)return[];return[...root.querySelectorAll('.ms-opt:checked')].map(o=>o.value);}
  function setMultiValues(id,values){const root=document.getElementById(id);if(!root)return;const set=new Set(values);root.querySelectorAll('.ms-opt').forEach(o=>o.checked=set.has(o.value));const all=root.querySelector('.ms-all');if(all){const opts=[...root.querySelectorAll('.ms-opt')];all.checked=opts.length>0&&opts.every(o=>o.checked);all.indeterminate=opts.some(o=>o.checked)&&!all.checked;}const btn=root.querySelector('.ms-btn');if(btn){const vals=getMultiValues(id);const items=[...root.querySelectorAll('.ms-opt')];btn.textContent=vals.length===items.length?'Todas':vals.length===0?'Nenhuma':`${vals.length} selecionadas`;}}
  // Exposição global necessária para a página Timeline, cujas funções ficam fora do bloco DOMContentLoaded.
  // Sem isso, os filtros multi-select de Equipe e Atividade ficam vazios/inoperantes.
  window.setMultiOptions=setMultiOptions;
  window.getMultiValues=getMultiValues;
  window.setMultiValues=setMultiValues;

  document.addEventListener('click',()=>document.querySelectorAll('.ms.open').forEach(x=>x.classList.remove('open')));



  // ── V184: filtro complementar de datas da Página 1 ─────────────────────
  let p1DateLabelToRaw={};

  function p1SelectedRawDates(){
    return getMultiValues('fdatems').map(v=>p1DateLabelToRaw[v]||v);
  }

  function p1DateChangeKeepPosition(){
    const root=document.getElementById('fdatems');
    const menu=root?.querySelector('.ms-menu');
    const menuTop=menu?menu.scrollTop:0;
    const pageX=window.scrollX||0;
    const pageY=window.scrollY||0;

    p1R();

    requestAnimationFrame(()=>{
      if(root) root.classList.add('open');
      const menuNow=root?.querySelector('.ms-menu');
      if(menuNow) menuNow.scrollTop=menuTop;
      window.scrollTo(pageX,pageY);
    });
  }

  function refreshP1DateOptions(){
    const ini=document.getElementById('fi')?.value||allDates[0];
    const fim=document.getElementById('ff')?.value||allDates[allDates.length-1];
    const available=allDates.filter(d=>d>=ini&&d<=fim);

    p1DateLabelToRaw={};
    const labels=available.map(d=>{
      const label=(dtd&&dtd[d])?dtd[d]:d;
      p1DateLabelToRaw[label]=d;
      return label;
    });

    setMultiOptions('fdatems',labels,labels,p1DateChangeKeepPosition);
    p1R();
  }


  // ── V185: Datas específicas nas demais páginas ─────────────────────────
  const EXTRA_DATE_MAPS={};

  function extraDateConfig(key){
    const cfg={
      p2:{i:'p2i',f:'p2f',ms:'p2datems',render:()=>p2R(true)},
      p3:{i:'p3i',f:'p3f',ms:'p3datems',render:()=>p3R()},
      p5:{i:'p5i',f:'p5f',ms:'p5datems',render:()=>p5R(true)},
      p6:{i:'p6i',f:'p6f',ms:'p6datems',render:()=>p6R()},
      p8:{i:'p8i',f:'p8f',ms:'p8datems',render:()=>p8R(true)},
      p4a:{i:'p4a_i',f:'p4a_f',ms:'p4adatems',render:()=>p4R(true)},
      p4b:{i:'p4b_i',f:'p4b_f',ms:'p4bdatems',render:()=>p4R(true)}
    };
    return cfg[key]||null;
  }

  function extraDateValues(key){
    const cfg=extraDateConfig(key);
    if(!cfg)return[];
    const mp=EXTRA_DATE_MAPS[key]||{};
    return getMultiValues(cfg.ms).map(v=>mp[v]||v);
  }

  function extraDateIncludes(key,rawDate){
    const vals=extraDateValues(key);
    return vals.length>0 && vals.includes(rawDate);
  }

  function extraDateChangeKeepPosition(key){
    const cfg=extraDateConfig(key); if(!cfg)return;
    const root=document.getElementById(cfg.ms);
    const menu=root?.querySelector('.ms-menu');
    const menuTop=menu?menu.scrollTop:0;
    const pageX=window.scrollX||0, pageY=window.scrollY||0;

    cfg.render();

    requestAnimationFrame(()=>{
      if(root)root.classList.add('open');
      const menuNow=root?.querySelector('.ms-menu');
      if(menuNow)menuNow.scrollTop=menuTop;
      window.scrollTo(pageX,pageY);
    });
  }

  function refreshExtraDates(key,renderAfter=true){
    const cfg=extraDateConfig(key); if(!cfg)return;
    const root=document.getElementById(cfg.ms); if(!root)return;

    let ini=document.getElementById(cfg.i)?.value||allDates[0];
    let fim=document.getElementById(cfg.f)?.value||allDates[allDates.length-1];
    if(ini&&fim&&ini>fim){const t=ini;ini=fim;fim=t;}

    const available=allDates.filter(d=>d>=ini&&d<=fim);
    const mp={};
    const labels=available.map(d=>{
      const label=(dtd&&dtd[d])?dtd[d]:d;
      mp[label]=d;
      return label;
    });
    EXTRA_DATE_MAPS[key]=mp;

    setMultiOptions(cfg.ms,labels,labels,()=>extraDateChangeKeepPosition(key));
    if(renderAfter)cfg.render();
  }

  function initExtraDates(key){
    const cfg=extraDateConfig(key); if(!cfg)return;
    const root=document.getElementById(cfg.ms); if(!root)return;

    refreshExtraDates(key,false);

    [cfg.i,cfg.f].forEach(id=>{
      const el=document.getElementById(id);
      if(!el || el.dataset.extraDateBound==='1')return;
      el.dataset.extraDateBound='1';
      el.addEventListener('change',()=>refreshExtraDates(key,true));
    });
  }

  const P2_TABLE_METRIC_LABELS=[
    'Classificação / Score (pontos)',
    'Eficiência (%)',
    'Utilização (%)',
    'Task Time (%)',
    'Ativ/Equipe/Dia',
    'TMR Secundário (min)',
    'TMR Improdutivo (min)',
    '1º Login (min)',
    '1º Despacho (min)',
    '1º Deslocamento (min)',
    'Retorno à Base (min)',
    'TML - Tempo Médio de Deslocamento (min)',
    'Improdutivos (Qtd)',
    'Reincidentes (Qtd)',
    'Ordem 2 (Qtd)'
  ];

  setMultiOptions('fbasems',allBases,BASE_PRESET,p1R);
  setMultiOptions('ftms',allTurnos,allTurnos,p1R);
  setMultiOptions('fems',allEmps,allEmps,p1R);
  setMultiOptions('fvms',allTiposFinal,allTiposFinal,p1R);
  setMultiOptions('fteqms',allTipoEqs,TIPO_EQ_PADRAO,p1R);
  setMultiOptions('fdesems',DESEMPENHO_OPTS,DESEMPENHO_OPTS,p1R);
  refreshP1DateOptions();
  setMultiOptions('p2basems',allBases,BASE_PRESET,()=>p2R(true));
  setMultiOptions('p2tms',allTurnos,allTurnos,()=>p2R(true));
  setMultiOptions('p2ems',allEmps,allEmps,()=>p2R(true));
  setMultiOptions('p2vms',allTiposFinal,allTiposFinal,()=>p2R(true));
  setMultiOptions('p2teqms',allTipoEqs,TIPO_EQ_PADRAO,()=>p2R(true));
  setMultiOptions('p2desems',DESEMPENHO_OPTS,DESEMPENHO_OPTS,()=>p2R(true));
  setMultiOptions('p2indicms',P2_TABLE_METRIC_LABELS,P2_TABLE_METRIC_LABELS,()=>p2R(false));
  setMultiOptions('p3basems',allBases,BASE_PRESET,p3R);
  setMultiOptions('p3turnoms',allTurnos,allTurnos,p3R);
  setMultiOptions('p3ems',allEmps,allEmps,p3R);
  setMultiOptions('p3vms',allTiposFinal,allTiposFinal,p3R);
  setMultiOptions('p3teqms',allTipoEqs,TIPO_EQ_PADRAO,p3R);
  setMultiOptions('p4basems',allBases,BASE_PRESET,p4R);
  setMultiOptions('p4tms',allTurnos,allTurnos,p4R);
  setMultiOptions('p4ems',allEmps,allEmps,p4R);
  setMultiOptions('p4vms',allTiposFinal,allTiposFinal,p4R);
  setMultiOptions('p4teqms',allTipoEqs,TIPO_EQ_PADRAO,p4R);
  setMultiOptions('fqms',allEqs,allEqs,p1R);
  setMultiOptions('p4eqms',allEqs,[],p4R);
  setMultiOptions('p5tms',allTurnos,allTurnos,p5R);
  setMultiOptions('p5ems',allEmps,allEmps,p5R);
  setMultiOptions('p5vms',allTiposFinal,allTiposFinal,p5R);
  setMultiOptions('p5teqms',allTipoEqs,TIPO_EQ_PADRAO,p5R);
  setMultiOptions('p5focusms',allBases,[],p5R);
  setMultiOptions('p6basems',allBases,BASE_PRESET,p6R);
  setMultiOptions('p6empms',allEmps,allEmps,p6R);
  setMultiOptions('p6teqms',allTipoEqs,TIPO_EQ_PADRAO,p6R);
  setMultiOptions('p6eqms',allEqs,allEqs,p6R);
  setMultiOptions('p8basems',allBases,BASE_PRESET,()=>p8R(true));
  setMultiOptions('p8tms',allTurnos,allTurnos,()=>p8R(true));
  setMultiOptions('p8ems',allEmps,allEmps,()=>p8R(true));
  setMultiOptions('p8vms',allTiposFinal,allTiposFinal,()=>p8R(true));
  setMultiOptions('p8teqms',allTipoEqs,TIPO_EQ_PADRAO,()=>p8R(true));
  setMultiOptions('p8eqms',allEqs,allEqs,p8R);
  setMultiOptions('p8desems',DESEMPENHO_OPTS,DESEMPENHO_OPTS,p8R);


  initExtraDates('p2');
  initExtraDates('p3');
  initExtraDates('p5');
  initExtraDates('p6');
  initExtraDates('p8');

  // p2 filters: variable + qty
  ['p2var','p2sel'].forEach(id=>document.getElementById(id)?.addEventListener('change',()=>p2R(true)));
  document.getElementById('p2period')?.addEventListener('change',()=>p2R(true));
  document.getElementById('p2period')?.addEventListener('input',()=>p2R(true));


  // Inicialização reforçada — Apresentação e Tabela Variáveis
  setMultiOptions('p9basems',allBases,BASE_PRESET,p9R);
  setMultiOptions('p9tms',allTurnos,allTurnos,p9R);
  setMultiOptions('p9ems',allEmps,allEmps,p9R);
  setMultiOptions('p9vms',allTiposFinal,allTiposFinal,p9R);
  setMultiOptions('p9teqms',allTipoEqs,TIPO_EQ_PADRAO,p9R);
  setMultiOptions('p9desems',DESEMPENHO_OPTS,DESEMPENHO_OPTS,p9R);
  setMultiOptions('p9eqms',allEqs,allEqs,p9R);

  setMultiOptions('p10basems',allBases,BASE_PRESET,p10R);
  setMultiOptions('p10tms',allTurnos,allTurnos,p10R);
  setMultiOptions('p10ems',allEmps,allEmps,p10R);
  setMultiOptions('p10vms',allTiposFinal,allTiposFinal,p10R);
  setMultiOptions('p10teqms',allTipoEqs,TIPO_EQ_PADRAO,p10R);
  setMultiOptions('p10desems',DESEMPENHO_OPTS,DESEMPENHO_OPTS,p10R);
  setMultiOptions('p10indicms',P2_TABLE_METRIC_LABELS,P2_TABLE_METRIC_LABELS,p10R);
  setMultiOptions('p10eqms',allEqs,allEqs,p10R);
  setMultiOptions('p11basems',allBases,(typeof BASE_PRESET!=='undefined'?BASE_PRESET:allBases),p11R);
  setMultiOptions('p11tms',allTurnos,allTurnos,p11R);
  setMultiOptions('p11ems',allEmps,allEmps,p11R);
  setMultiOptions('p11teqms',allTipoEqs,TIPO_EQ_PADRAO,p11R);
  setMultiOptions('p11eqms',allEqs,allEqs,p11R);
  setMultiOptions('p12basems',allBases,BASE_PRESET,()=>p12R(false));
  setMultiOptions('p12tms',allTurnos,allTurnos,()=>p12R(false));
  setMultiOptions('p12ems',allEmps,allEmps,()=>p12R(false));
  setMultiOptions('p12vms',allTiposFinal,allTiposFinal,()=>p12R(false));
  setMultiOptions('p12teqms',allTipoEqs,TIPO_EQ_PADRAO,()=>p12R(false));
  setMultiOptions('p12statusms',['Produtiva','Improdutiva'],['Produtiva','Improdutiva'],()=>p12R(false));
  setMultiOptions('p12eqms',allEqs,allEqs,()=>p12R(true));
  setMultiOptions('p13basems',allBases,BASE_PRESET,()=>p13R(false));
  setMultiOptions('p13tms',allTurnos,allTurnos,()=>p13R(false));
  setMultiOptions('p13ems',allEmps,allEmps,()=>p13R(false));
  setMultiOptions('p13vms',allTiposFinal,allTiposFinal,()=>p13R(false));
  setMultiOptions('p13teqms',allTipoEqs,TIPO_EQ_PADRAO,()=>p13R(false));
  setMultiOptions('p13desems',DESEMPENHO_OPTS,DESEMPENHO_OPTS,()=>p13R(false));
  setMultiOptions('p13indicms',['Classificação / Score','Eficiência','Utilização','Task Time','Ativ/Equipe/Dia','1º Login','1º Despacho','1º Deslocamento','Retorno à Base','TMR Secundário','TMR Improdutivo','TML','Improdutivos/dia','Reincidentes/dia','Ordem 2/dia'],['Classificação / Score','Eficiência','Utilização','Task Time','Ativ/Equipe/Dia','1º Login','1º Despacho','1º Deslocamento','Retorno à Base','TMR Secundário','TMR Improdutivo','TML','Improdutivos/dia','Reincidentes/dia','Ordem 2/dia'],()=>p13R(true));
  setMultiOptions('p13eqms',allEqs,allEqs,()=>p13R(true));

  // ── FILTER HELPERS ────────────────────────────────────────────────────────

  const P14_BLUE='#002060';
  const P14_BLUE2='#2f6fb2';
  const P14_GRAY='#9aa1b3';
  const P14_PALETTE=['#002060','#2f6fb2','#5b7fb4','#9aa1b3','#c5c9d3'];

  function _p14Fmt(n){return Number(n||0).toLocaleString('pt-BR');}
  function _p14Pct(v){return (Number(v||0)).toFixed(0).replace('.',',')+'%';}
  function _p14Destroy(id){if(CHS[id]){try{CHS[id].destroy();}catch(_e){} delete CHS[id];}}
  function _p14TopEntries(rows, field, limit){
    const m={}; rows.forEach(r=>{const k=r[field]||'Sem Informação'; m[k]=(m[k]||0)+1;});
    return Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,limit||10);
  }
  function _p14TopPctEntries(rows, field, limit){
    const pairs=_p14TopEntries(rows,field,limit||10);
    const total=rows.length||1;
    return pairs.map(([k,v])=>[k,(v/total)*100,v]);
  }

  function _p14Bar(id, labels, values, yLbl, opts){
    opts=opts||{}; _p14Destroy(id);
    const cv=document.getElementById(id); if(!cv)return; const ctx=cv.getContext('2d'); if(!ctx)return;
    const horizontal=!!opts.horizontal;
    const color=opts.color||P14_BLUE;
    CHS[id]=new Chart(ctx,{type:'bar',data:{labels,datasets:[{label:yLbl,data:values,backgroundColor:color+'e6',borderColor:color,borderWidth:1,borderRadius:4}]},options:{
      indexAxis:horizontal?'y':'x',responsive:true,maintainAspectRatio:false,layout:{padding:{top:18,right:8,bottom:4,left:4}},
      plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>`${yLbl}: ${_p14Fmt(c.raw)}`}},datalabels:{display:true,anchor:'end',align:'end',color:'#333',font:{size:9,family:'DM Mono,monospace',weight:'700'},formatter:v=>_p14Fmt(v),clamp:true,clip:false,offset:2}},
      scales:{x:{ticks:{color:'#7a82a0',font:{size:9},maxRotation:opts.xRot||0},grid:{color:'#eef0f8'},title:{display:horizontal,text:yLbl,color:'#7a82a0',font:{size:9}}},y:{ticks:{color:'#7a82a0',font:{size:9}},grid:{color:'#eef0f8'},beginAtZero:true,title:{display:!horizontal,text:yLbl,color:'#7a82a0',font:{size:9}}}}
    }});
  }

  function _p14PctBar(id, labels, pctValues, rawValues, yLbl, opts){
    opts=opts||{}; _p14Destroy(id);
    const cv=document.getElementById(id); if(!cv)return; const ctx=cv.getContext('2d'); if(!ctx)return;
    const horizontal=!!opts.horizontal;
    CHS[id]=new Chart(ctx,{type:'bar',data:{labels,datasets:[{label:yLbl,data:pctValues,rawVals:rawValues,backgroundColor:(opts.color||P14_BLUE)+'e6',borderColor:(opts.color||P14_BLUE),borderWidth:1,borderRadius:4}]},options:{
      indexAxis:horizontal?'y':'x',responsive:true,maintainAspectRatio:false,layout:{padding:{top:18,right:18,bottom:4,left:4}},
      plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>`${yLbl}: ${Number(c.raw||0).toFixed(1).replace('.',',')}% (${_p14Fmt(c.dataset.rawVals[c.dataIndex]||0)})`}},datalabels:{display:true,anchor:'end',align:'end',color:'#333',font:{size:9,family:'DM Mono,monospace',weight:'700'},formatter:(v,c)=>`${Number(v||0).toFixed(0).replace('.',',')}%`,clamp:true,clip:false,offset:2}},
      scales:{x:{ticks:{color:'#7a82a0',font:{size:9},callback:v=>horizontal?v:v+'%'},grid:{color:'#eef0f8'},max:horizontal?100:undefined},y:{ticks:{color:'#7a82a0',font:{size:9}},grid:{color:'#eef0f8'},beginAtZero:true,max:horizontal?undefined:100}}
    }});
  }

  function _p14Mensal(id, mesesOrd, totalVals, ord2Vals){
    _p14Destroy(id);
    const cv=document.getElementById(id); if(!cv)return; const ctx=cv.getContext('2d'); if(!ctx)return;
    const labels=mesesOrd.map(_incidMesLabel);
    const pctVals=totalVals.map((t,i)=>t?ord2Vals[i]/t*100:0);
    CHS[id]=new Chart(ctx,{type:'bar',data:{labels,datasets:[
      {label:'Ordem 2',data:ord2Vals,backgroundColor:P14_GRAY+'dd',borderColor:P14_GRAY,borderWidth:1,borderRadius:4,datalabels:{formatter:v=>_p14Fmt(v),align:'end',anchor:'end',offset:0}},
      {label:'Total de Incidências',data:totalVals,backgroundColor:P14_BLUE2+'dd',borderColor:P14_BLUE2,borderWidth:1,borderRadius:4,datalabels:{labels:{valor:{formatter:v=>_p14Fmt(v),align:'end',anchor:'end',offset:0,color:'#333',font:{size:9,family:'DM Mono,monospace',weight:'700'}},pct:{formatter:(v,c)=>_p14Pct(pctVals[c.dataIndex]),align:'end',anchor:'end',offset:18,color:P14_BLUE,font:{size:10,family:'DM Mono,monospace',weight:'900'}}}}}
    ]},options:{responsive:true,maintainAspectRatio:false,layout:{padding:{top:34,right:8,bottom:4,left:4}},plugins:{legend:{display:true,position:'top',labels:{color:'#333',font:{size:10},boxWidth:12}},tooltip:{callbacks:{afterLabel:c=>c.datasetIndex===1?`% Ordem 2: ${_p14Pct(pctVals[c.dataIndex])}`:null}},datalabels:{display:true,color:'#333',font:{size:9,family:'DM Mono,monospace',weight:'700'},clip:false,clamp:true}},scales:{x:{ticks:{color:'#7a82a0',font:{size:9}},grid:{color:'#eef0f8'}},y:{beginAtZero:true,ticks:{color:'#7a82a0',font:{size:9},precision:0},grid:{color:'#eef0f8'},title:{display:true,text:'Quantidade',color:'#7a82a0',font:{size:9}}}}}});
  }

  function _p14StackPctTurno(id, rowsOrd2){
    _p14Destroy(id);
    const cv=document.getElementById(id); if(!cv)return; const ctx=cv.getContext('2d'); if(!ctx)return;
    const causas=_p14TopEntries(rowsOrd2,'causa',8).map(x=>x[0]);
    const turnos=['A','B','C'].filter(t=>rowsOrd2.some(r=>(r.turno||'Sem Turno')===t));
    const totalsByTurno={}; rowsOrd2.forEach(r=>{const t=r.turno||'Sem Turno'; totalsByTurno[t]=(totalsByTurno[t]||0)+1;});
    const ds=turnos.map((t,i)=>({label:'Turno '+t,data:causas.map(c=>{const n=rowsOrd2.filter(r=>(r.turno||'Sem Turno')===t&&(r.causa||'Sem Causa')===c).length; return totalsByTurno[t]?n/totalsByTurno[t]*100:0;}),backgroundColor:P14_PALETTE[i%P14_PALETTE.length]+'dd',borderColor:P14_PALETTE[i%P14_PALETTE.length],borderWidth:1,borderRadius:3}));
    CHS[id]=new Chart(ctx,{type:'bar',data:{labels:causas,datasets:ds},options:{responsive:true,maintainAspectRatio:false,layout:{padding:{top:18,right:8,bottom:4,left:4}},plugins:{legend:{display:true,position:'top',labels:{color:'#333',font:{size:10},boxWidth:12}},tooltip:{callbacks:{label:c=>`${c.dataset.label}: ${Number(c.raw||0).toFixed(1).replace('.',',')}%`}},datalabels:{display:true,anchor:'end',align:'top',color:'#333',font:{size:8,family:'DM Mono,monospace',weight:'700'},formatter:v=>v>=4?Number(v).toFixed(0).replace('.',',')+'%':'',clip:false,clamp:true}},scales:{x:{ticks:{color:'#7a82a0',font:{size:9},maxRotation:25},grid:{color:'#eef0f8'}},y:{beginAtZero:true,ticks:{color:'#7a82a0',font:{size:9},callback:v=>v+'%'},grid:{color:'#eef0f8'},title:{display:true,text:'% dentro do turno',color:'#7a82a0',font:{size:9}}}}}});
  }

  function p14R(){
    const meses=getMultiValues('p14mesms').map(Number);
    const eqs=getMultiValues('p14eqms');
    const veics=getMultiValues('p14veicms');
    const causas=getMultiValues('p14causams');
    const turnos=getMultiValues('p14turnoms');
    const turnosEq=getMultiValues('p14turnoeqms');
    const processos=getMultiValues('p14procms');

    const rows=INCID_DATA.filter(r=>
      _inSel(meses.map(String),String(r.mes))&&
      _inSel(eqs,r.eq||'Sem Equipe')&&
      _inSel(veics,r.veic||'Sem Tipo Veículo')&&
      _inSel(causas,r.causa||'Sem Ordem 2')&&
      _inSel(turnos,r.turno||'Sem Turno')&&
      _inSel(turnosEq,r.turno_eq||'Sem Turno')&&
      _inSel(processos,r.processo||'Sem Processo')
    );
    const rowsOrd2=rows.filter(r=>Number(r.ord2||0)===1);

    const total=rows.length, ord2=rowsOrd2.length, pct=total?ord2/total*100:0;
    const kt=document.getElementById('p14k-total'), ko=document.getElementById('p14k-ord2'), kp=document.getElementById('p14k-pct');
    if(kt)kt.textContent=_p14Fmt(total); if(ko)ko.textContent=_p14Fmt(ord2); if(kp)kp.textContent=_p14Pct(pct);

    const mesesOrd=[1,2,3,4,5,6,7,8,9,10,11,12].filter(m=>meses.includes(m));
    const totalByMes={}, ord2ByMes={};
    rows.forEach(r=>{totalByMes[r.mes]=(totalByMes[r.mes]||0)+1; if(Number(r.ord2||0)===1)ord2ByMes[r.mes]=(ord2ByMes[r.mes]||0)+1;});
    _p14Mensal('p14c-mensal',mesesOrd,mesesOrd.map(m=>totalByMes[m]||0),mesesOrd.map(m=>ord2ByMes[m]||0));

    const procPairs=_p14TopEntries(rows,'processo',10);
    _p14Bar('p14c-processo',procPairs.map(x=>x[0]),procPairs.map(x=>x[1]),'Qtd Incidências',{horizontal:true,color:P14_BLUE2});

    const eqPairs=_p14TopEntries(rowsOrd2,'eq',10);
    _p14Bar('p14c-equipes',eqPairs.map(x=>x[0]),eqPairs.map(x=>x[1]),'Qtd Ordem 2',{horizontal:true,color:P14_BLUE});

    const turnoPairs=_p14TopEntries(rowsOrd2,'turno',5);
    _p14Bar('p14c-turno',turnoPairs.map(x=>x[0]),turnoPairs.map(x=>x[1]),'Qtd Ordem 2',{color:P14_GRAY});

    const causaPct=_p14TopPctEntries(rowsOrd2,'causa',10);
    _p14PctBar('p14c-causas',causaPct.map(x=>x[0]),causaPct.map(x=>x[1]),causaPct.map(x=>x[2]),'% Ordem 2',{horizontal:true,color:P14_BLUE});

    _p14StackPctTurno('p14c-causas-turno',rowsOrd2);

    const veicPairs=_p14TopEntries(rowsOrd2.filter(r=>(r.veic||'')!=='Fora do Padrão'),'veic',10);
    _p14Bar('p14c-veiculos',veicPairs.map(x=>x[0]),veicPairs.map(x=>x[1]),'Qtd Ordem 2',{horizontal:true,color:P14_BLUE2});
  }

  (function _p14Setup(){
    const allMesesIncid=[...new Set(INCID_DATA.map(r=>r.mes))].filter(m=>m!=null).sort((a,b)=>a-b);
    const allMesesLbl=allMesesIncid.map(String);
    const allEqsIncid=[...new Set(INCID_DATA.map(r=>r.eq||'Sem Equipe'))].sort();
    const allVeicsIncid=[...new Set(INCID_DATA.map(r=>r.veic||'Sem Tipo Veículo'))].sort();
    const allCausasIncid=[...new Set(INCID_DATA.map(r=>r.causa||'Sem Ordem 2'))].sort();
    const allTurnosIncid=[...new Set(INCID_DATA.map(r=>r.turno||'Sem Turno'))].sort();
    const allTurnosEqIncid=[...new Set(INCID_DATA.map(r=>r.turno_eq||'Sem Turno'))].sort();
    const allProcIncid=[...new Set(INCID_DATA.map(r=>r.processo||'Sem Processo'))].sort();

    setMultiOptions('p14mesms',allMesesLbl,allMesesLbl,p14R);
    setMultiOptions('p14eqms',allEqsIncid,allEqsIncid,p14R);
    setMultiOptions('p14veicms',allVeicsIncid,allVeicsIncid,p14R);
    setMultiOptions('p14causams',allCausasIncid,allCausasIncid,p14R);
    setMultiOptions('p14turnoms',allTurnosIncid,allTurnosIncid,p14R);
    setMultiOptions('p14turnoeqms',allTurnosEqIncid,allTurnosEqIncid,p14R);
    setMultiOptions('p14procms',allProcIncid,allProcIncid,p14R);

    document.getElementById('p14brs')?.addEventListener('click',function(){
      setMultiValues('p14mesms',allMesesLbl);
      setMultiValues('p14eqms',allEqsIncid);
      setMultiValues('p14veicms',allVeicsIncid);
      setMultiValues('p14causams',allCausasIncid);
      setMultiValues('p14turnoms',allTurnosIncid);
      setMultiValues('p14turnoeqms',allTurnosEqIncid);
      setMultiValues('p14procms',allProcIncid);
      p14R();
    });

    p14R();
  })();

  function grRows(pfx,extraEq){
    const ini=document.getElementById(pfx+'i').value||allDates[0];
    const fim=document.getElementById(pfx+'f').value||allDates[allDates.length-1];
    const turnos=getMultiValues(pfx+'tms');
    const emps=getMultiValues(pfx+'ems');
    const tipos=getMultiValues(pfx+'vms');
    const tipoEqs=getMultiValues(pfx+'teqms');
    return RAW.filter(r=>window._v133RawFilter(r)&&r.dt>=ini&&r.dt<=fim&&_inSel(turnos,r.turno||'')&&_inSel(emps,r.emp||'Sem Empresa')&&_inSel(tipos,r.tipo||'Sem Tipo')&&_inSel(tipoEqs,r.tipo_eq||'Sem Tipo Equipe')&&(!extraEq||extraEq.includes(r.eq)));
  }

  const INV_VARS=['ts','ti','login','despacho','desloc','retorno','tml','imp','rei','ord2'];

  function getP2EqsSorted(allRows){
    // Returns [{eq, varVal, sc, emp, turno, tipo, dias}, ...] sorted by chosen variable
    const vk=document.getElementById('p2var').value;
    const sel=document.getElementById('p2sel').value;
    const aggd=aggEq(allRows); // already sorted by sc desc
    // For the chosen variable, re-sort
    const inv=INV_VARS.includes(vk);
    const sorted=[...aggd].filter(r=>r[vk]!=null).sort((a,b)=>inv?(a[vk]-b[vk]):(b[vk]-a[vk]));
    // Append equipes with null value at end
    const nulls=aggd.filter(r=>r[vk]==null);
    const all=[...sorted,...nulls];
    if(sel==='top5') return all.slice(0,5);
    if(sel==='top10')return all.slice(0,10);
    if(sel==='bot5') return all.slice(-5).reverse();
    if(sel==='bot10')return all.slice(-10).reverse();
    return all;
  }

  

function p2PeriodoAtual(){
  const el=document.getElementById('p2period');
  let per=(el&&el.value?String(el.value):'semana').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').trim();
  if(['diario','dia','d','daily'].includes(per))return 'dia';
  if(['semanal','semana','sem','week','weekly'].includes(per))return 'semana';
  if(['mensal','mes','m','month','monthly'].includes(per))return 'mes';
  return 'semana';
}
function aggP2ByPeriod(rows,period){
  const per=p2PeriodoAtual();
  const m={};
  for(const r of (rows||[])){
    if(!r||!r.dt)continue;
    let key,label;
    if(per==='dia'){
      key=String(r.dt);
      label=_fmtDay(String(r.dt));
    }else if(per==='semana'){
      const dt=String(r.dt);
      const d=new Date(dt+'T00:00:00');
      const wom=_weekOfMonth(d);
      const mm=dt.slice(5,7), yy=dt.slice(0,4);
      const mes=_monthName(mm);
      key=`${yy}-${mm}-S${String(wom).padStart(2,'0')}`;
      label=_yearsCount()>1?[`${wom}ª Semana`,`${mes}/${yy}`]:[`${wom}ª Semana`,mes];
    }else{
      const dt=String(r.dt);
      key=dt.slice(0,7);
      label=_fmtMonth(dt);
    }
    if(!m[key])m[key]=emptyAgg({key:key,label:label});
    pushAgg(m[key],r);
  }
  return Object.values(m).sort((a,b)=>String(a.key).localeCompare(String(b.key))).map(x=>({dt:x.key,label:x.label,...metricFromAggMeanScore(x)}));
}
function selectedP2Eqs(){return getMultiValues('p2eqms');}
function refreshP2Options(){
  const ini=document.getElementById('p2i').value||allDates[0];
  const fim=document.getElementById('p2f').value||allDates[allDates.length-1];
  const turnos=getMultiValues('p2tms');
  const emps=getMultiValues('p2ems');
  const tipos=getMultiValues('p2vms');
  const tipoEqs=getMultiValues('p2teqms');
  const bases=getMultiValues('p2basems');
  const [diasMin2,diasMax2]=getDiasFilter('p2dias','p2diasmax');
  const atuais=selectedP2Eqs();
  const rowsBase=RAW.filter(r=>window._v133RawFilter(r)&&r.dt>=ini&&r.dt<=fim&&_inSel(turnos,r.turno||'')&&_inSel(emps,r.emp||'Sem Empresa')&&_inSel(tipos,r.tipo||'Sem Tipo')&&_inSel(tipoEqs,r.tipo_eq||'Sem Tipo Equipe')&&(bases.length===0?false:bases.includes(r.base||'Sem Base')));
  const rows=filterRowsByDiasRange(rowsBase,diasMin2,diasMax2);
  const eqs=[...new Set(rows.map(r=>r.eq))].sort();
  const root=document.getElementById('p2eqms');
  const manter=(root&&root.dataset.initialized==='1')?atuais.filter(e=>eqs.includes(e)):eqs;
  setMultiOptions('p2eqms',eqs,manter,p2R);
}
function selectedP8Eqs(){return getMultiValues('p8eqms');}
function refreshP8Options(){
  const ini=document.getElementById('p8i').value||allDates[0];
  const fim=document.getElementById('p8f').value||allDates[allDates.length-1];
  const turnos=getMultiValues('p8tms');
  const emps=getMultiValues('p8ems');
  const tipos=getMultiValues('p8vms');
  const tipoEqs=getMultiValues('p8teqms');
  const bases=getMultiValues('p8basems');
  const [diasMin,diasMax]=getDiasFilter('p8dias','p8diasmax');
  const atuais=selectedP8Eqs();
  const rowsBase=RAW.filter(r=>window._v133RawFilter(r)&&r.dt>=ini&&r.dt<=fim&&_inSel(turnos,r.turno||'')&&_inSel(emps,r.emp||'Sem Empresa')&&_inSel(tipos,r.tipo||'Sem Tipo')&&_inSel(tipoEqs,r.tipo_eq||'Sem Tipo Equipe')&&(bases.length===0?false:bases.includes(r.base||'Sem Base')));
  const rows=filterRowsByDiasRange(rowsBase,diasMin,diasMax);
  const eqs=[...new Set(rows.map(r=>r.eq))].sort();
  const root=document.getElementById('p8eqms');
  const manter=(root&&root.dataset.initialized==='1')?atuais.filter(e=>eqs.includes(e)):eqs;
  setMultiOptions('p8eqms',eqs,manter,p8R);
}


  // ── PAGE 1 ────────────────────────────────────────────────────────────────
  let sC='pos',sD=1;
  function p1R(){
    const ini=document.getElementById('fi').value||allDates[0];
    const fim=document.getElementById('ff').value||allDates[allDates.length-1];
    const datasPeriodo=p1SelectedRawDates();
    const turnos=getMultiValues('ftms');
    const emps=getMultiValues('fems');
    const tipos=getMultiValues('fvms');
    const tipoEqs=getMultiValues('fteqms');
    const bases=getMultiValues('fbasems');
    const eqs=getMultiValues('fqms');
    const desempenhoSel=getMultiValues('fdesems');
    const [diasMin,diasMax]=getDiasFilter('fdias','fdiasmax');
    const rowsBase=RAW.filter(r=>window._v133RawFilter(r)&&r.dt>=ini&&r.dt<=fim&&_inSel(turnos,r.turno||'')&&_inSel(emps,r.emp||'Sem Empresa')&&_inSel(tipos,r.tipo||'Sem Tipo')&&_inSel(tipoEqs,r.tipo_eq||'Sem Tipo Equipe')&&(bases.length===0?false:bases.includes(r.base||'Sem Base'))&&(eqs.length===0?false:eqs.includes(r.eq)));
    const _v183DateFiltered=rowsBase.filter(r=>_inSel(datasPeriodo,r.dt));
    rowsBase.length=0; rowsBase.push(..._v183DateFiltered);
    const rows=filterRowsByDiasRange(rowsBase,diasMin,diasMax);
    let data=aggEq(rows);
    if(desempenhoSel.length){data=data.filter(r=>desempenhoSel.includes(desempenhoClasse(r.sc)));}
    const av=(arr,k)=>avgMetric(arr,k);
    const mesmoDia = ini===fim;

    // V161: comparação mensal dos cartões.
    // Mês atual = mês da data final; mês base = mês do dia anterior à data inicial.
    const mesFinal=_p1MonthKey(fim);
    const mesBase=_p1MonthKey(_p1AddDays(ini,-1));
    const _p1RowsMes=(mes)=>RAW.filter(r=>_p1MonthKey(r.dt)===mes&&_inSel(turnos,r.turno||'')&&_inSel(emps,r.emp||'Sem Empresa')&&_inSel(tipos,r.tipo||'Sem Tipo')&&_inSel(tipoEqs,r.tipo_eq||'Sem Tipo Equipe')&&(bases.length===0?false:bases.includes(r.base||'Sem Base'))&&(eqs.length===0?false:eqs.includes(r.eq)));
    let dataMesFinal=aggEq(filterRowsByDiasRange(_p1RowsMes(mesFinal),diasMin,diasMax));
    let dataMesBase=aggEq(filterRowsByDiasRange(_p1RowsMes(mesBase),diasMin,diasMax));
    if(desempenhoSel.length){
      dataMesFinal=dataMesFinal.filter(r=>desempenhoSel.includes(desempenhoClasse(r.sc)));
      dataMesBase=dataMesBase.filter(r=>desempenhoSel.includes(desempenhoClasse(r.sc)));
    }

    const CDS=[
      {l:'Score médio',k:'sc',fn:v=>v?.toFixed(1),dfn:d=>fmtDelta('sc',d,1,'%'),cl:v=>clC(v),mx:110},
      {l:'Eficiência',k:'efic',fn:v=>v?.toFixed(1)+'%',dfn:d=>fmtDelta('efic',d,1,'%'),cl:v=>mC('efic',v),mx:200},
      {l:'Utilização',k:'util',fn:v=>v?.toFixed(1)+'%',dfn:d=>fmtDelta('util',d,1,'%'),cl:v=>mC('util',v),mx:100},
      {l:'Task Time',k:'tt',fn:v=>v?.toFixed(1)+'%',dfn:d=>fmtDelta('tt',d,1,'%'),cl:v=>mC('tt',v),mx:100},
      {l:'Ativ/Dia',k:'ativ',fn:v=>v?.toFixed(1),dfn:d=>fmtDelta('ativ',d,1,'%'),cl:v=>mC('ativ',v),mx:8},
      {l:'TMR Sec',k:'ts',fn:v=>v?.toFixed(1)+' m',dfn:d=>fmtDelta('ts',d,1,'%'),cl:v=>mC('ts',v),mx:72},
      {l:'TMR Imp',k:'ti',fn:v=>v?.toFixed(1)+' m',dfn:d=>fmtDelta('ti',d,1,'%'),cl:v=>mC('ti',v),mx:28},
      {l:'1ºLogin',k:'login',fn:v=>v?.toFixed(0)+' m',dfn:d=>fmtDelta('login',d,1,'%'),cl:v=>mC('login',v),mx:15},{l:'1ºDespacho',k:'despacho',fn:v=>v?.toFixed(0)+' m',dfn:d=>fmtDelta('despacho',d,1,'%'),cl:v=>(v==null?'var(--muted)':(v<=10?'#1565c0':v<=15?'#2e7d32':v<=20?'#f57f17':'#c62828')),mx:20},
      {l:'1ºDesl',k:'desloc',fn:v=>v?.toFixed(0)+' m',dfn:d=>fmtDelta('desloc',d,1,'%'),cl:v=>mC('desloc',v),mx:30},
      {l:'Retorno',k:'retorno',fn:v=>v?.toFixed(0)+' m',dfn:d=>fmtDelta('retorno',d,1,'%'),cl:v=>mC('retorno',v),mx:60},
      {l:'TML',k:'tml',fn:v=>v?.toFixed(1)+' m',dfn:d=>fmtDelta('tml',d,1,'%'),cl:v=>mC('tml',v),mx:50},
      {l:'Equipes',k:null,fn:()=>data.length,dfn:()=>`${rows.length} equipe-dias`,cl:()=>'var(--muted)',mx:1,sp:true},
    ];
    const renderCardBlock=(avgFn,titulo,descricao,indice)=>{
      const configByKey=Object.fromEntries(CDS.filter(c=>c.k).map(c=>[c.k,c]));
      const valueOf=k=>avgFn(data,k);
      const monthValue=(arr,k)=>avgFn(arr,k);
      const deltaOf=k=>{
        const atual=monthValue(dataMesFinal,k);
        const base=monthValue(dataMesBase,k);
        return atual!=null&&base!=null&&Math.abs(Number(base))>0.0001
          ?((atual-base)/Math.abs(base))*100:null;
      };
      const deltaHtml=k=>fmtDeltaMonth(k,deltaOf(k),1,'%');

      const scoreCfg=configByKey.sc;
      const score=valueOf('sc');
      const scoreColor=scoreCfg.cl(score);
      const scorePct=Math.max(0,Math.min(100,Number(score)||0));
      const equipeDias=rows.length;

      const kpiKeys=['efic','util','tt','ativ'];
      const kpis=kpiKeys.map(k=>{
        const c=configByKey[k];
        const v=valueOf(k);
        const col=c.cl(v);
        const max=Number(c.mx)||100;
        const pct=Math.max(0,Math.min(100,((Number(v)||0)/max)*100));
        const meta=Number(META[k]);
        const metaPct=isFinite(meta)?Math.max(0,Math.min(100,(meta/max)*100)):0;
        const metaLabel=isFinite(meta)
          ?`meta ${k==='ativ'?meta.toFixed(1):meta.toFixed(0)}${['efic','util','tt'].includes(k)?'%':''}`
          :'';
        return`
          <article class="v170-panel v170-kpi">
            <div class="v170-kpi-title">${c.l.toUpperCase()}</div>
            <div class="v170-kpi-value" style="color:${col}">
              ${v!=null?c.fn(v):'—'}
              <span class="v170-meta-inline">${isFinite(meta)?'/ '+(k==='ativ'?meta.toFixed(1):meta.toFixed(0))+(['efic','util','tt'].includes(k)?'%':''):''}</span>
            </div>
            <div class="v170-progress">
              <div class="v170-progress-fill" style="width:${pct}%;background:${col}"></div>
              <i class="v170-progress-target" style="left:${metaPct}%"></i>
            </div>
            <div class="v170-kpi-foot">
              <span>${metaLabel}</span>
              <span>${deltaHtml(k)}</span>
            </div>
          </article>`;
      }).join('');

      const timeKeys=['login','despacho','desloc','ti','ts','retorno','tml'];
      const timeLabels={
        login:'1º LOGIN',
        despacho:'1º DESPACHO',
        desloc:'1º DESLOCAMENTO',
        ti:'TMR IMPREVISTO',
        ts:'TMR SECUNDÁRIO',
        retorno:'RETORNO À BASE',
        tml:'TML'
      };
      const axisMax=45;
      const timeRows=timeKeys.map(k=>{
        const c=configByKey[k];
        const v=valueOf(k);
        const col=c.cl(v);
        const meta=Number(META[k]);
        const width=Math.max(0,Math.min(100,((Number(v)||0)/axisMax)*100));
        const target=Math.max(0,Math.min(100,(meta/axisMax)*100));
        const shown=v==null?'—':(k==='login'||k==='despacho'||k==='desloc'||k==='retorno'
          ?Number(v).toFixed(0):Number(v).toFixed(1).replace('.',','));
        return`
          <div class="v170-time-row">
            <div class="v170-time-label">${timeLabels[k]}</div>
            <div class="v170-time-track">
              <div class="v170-time-bar" style="width:${width}%;background:${col}"></div>
              <div class="v170-time-target" style="left:${target}%"></div>
            </div>
            <div class="v170-time-value" style="color:${col}">
              ${shown} m <small>/${meta}</small>
            </div>
          </div>`;
      }).join('');

      return`
        <section class="v170-method">
          <div class="v170-method-head">
            <div class="v170-method-index">${indice}</div>
            <div>
              <div class="v170-method-title">${titulo}</div>
              <div class="v170-method-desc">${descricao}</div>
            </div>
            <div class="v170-method-tag">${indice==='01'?'REFERÊNCIA ANTERIOR':'PONDERADO POR DIAS'}</div>
          </div>

          <div class="v170-dashboard">
            <article class="v170-panel v170-score">
              <div class="v170-panel-head">
                SCORE MÉDIO
                <span class="meta">meta 100</span>
              </div>
              <div class="v170-ring-wrap">
                <div class="v170-ring" style="background:conic-gradient(${scoreColor} ${scorePct}%,#eef0f2 0)">
                  <div class="v170-ring-inner">
                    <div class="v170-score-value" style="color:${scoreColor}">
                      ${score!=null?Number(score).toFixed(1):'—'}
                    </div>
                    
                  </div>
                </div>
              </div>
              <div class="v170-score-delta">${deltaHtml('sc')}</div>
              <div class="v170-score-stats">
                <div class="v170-score-stat">
                  <strong>${data.length.toLocaleString('pt-BR')}</strong>
                  <span>EQUIPES</span>
                </div>
                <div class="v170-score-stat">
                  <strong>${equipeDias.toLocaleString('pt-BR')}</strong>
                  <span>EQUIPE-DIAS</span>
                </div>
              </div>
            </article>

            <div class="v170-right">
              <div class="v170-kpis">${kpis}</div>
              <article class="v170-panel v170-timing">
                <div class="v170-timing-head">
                  <div class="v170-timing-title">RÉGUA DE TEMPOS</div>
                  <div class="v170-timing-sub">minutos · eixo comum 0–45</div>
                  <div class="v170-timing-legend">
                    <span><i class="v170-legend-target"></i>meta</span>
                  </div>
                </div>
                <div class="v170-axis">
                  <div></div>
                  <div class="v170-axis-track">
                    <span style="left:0%">0</span>
                    <span style="left:22.222%">10</span>
                    <span style="left:44.444%">20</span>
                    <span style="left:66.666%">30</span>
                    <span style="left:88.888%">40 min</span>
                  </div>
                  <div></div>
                </div>
                ${timeRows}
              </article>
            </div>
          </div>
        </section>`;
    };

    document.getElementById('cds').innerHTML=
      renderCardBlock(
        avgMetricSimple,
        'Cálculo antigo — Média simples',
        'Cada equipe possui o mesmo peso, independentemente dos dias trabalhados.',
        '01'
      )+
      renderCardBlock(
        avgMetric,
        'Cálculo novo — Média ponderada por Dias',
        'Cada equipe é ponderada pelos dias trabalhados dentro do período e dos filtros selecionados.',
        '02'
      );

    const sorted=[...data].sort((a,b)=>{
      let va=a[sC],vb=b[sC];
      if(va==null)va=sD>0?Infinity:-Infinity;if(vb==null)vb=sD>0?Infinity:-Infinity;
      return typeof va==='string'?sD*va.localeCompare(vb):sD*(va-vb);
    });
    document.getElementById('tb').innerHTML=sorted.map(r=>{
      const bdg=[((window._v135SgActiveForPage?window._v135SgActiveForPage('p1'):window._v133ShowLocal)&&r.local)?`<span class="bdg" style="color:var(--muted)">${r.local}</span>`:(r.tipo?`<span class="bdg" style="color:var(--muted)">${r.tipo[0]}</span>`:''),
                 r.emp==='Parceira'?`<span class="bdg" style="color:#e65100">P</span>`:''].filter(Boolean).join('');
      return`<tr>
        <td><span class="rk" style="color:${clC(r.sc)}">${r.pos}</span></td>
        <td class="ec">${r.eq}${bdg}</td>
        <td style="font-family:'Rajdhani',sans-serif;font-weight:700;font-size:.95rem;color:${clC(r.sc)}">${r.sc.toFixed(1)}</td>
        <td style="color:var(--muted)">${r.dias}</td>
        <td class="sep" style="color:${mC('efic',r.efic)}">${fmtV(r.efic,1,'%')}</td><td style="color:${pC(r.pe,'efic')};font-size:.62rem">${r.pe.toFixed(1)}</td>
        <td style="color:${mC('util',r.util)}">${fmtV(r.util,1,'%')}</td><td style="color:${pC(r.pu,'util')};font-size:.62rem">${r.pu.toFixed(1)}</td>
        <td style="color:var(--muted)">${fmtV(r.prod,1,'%')}</td>
        <td style="color:${mC('ativ',r.ativ)}">${fmtV(r.ativ,1)}</td><td style="color:${pC(r.pa,'ativ')};font-size:.62rem">${r.pa.toFixed(1)}</td>
        <td class="sep" style="color:${mC('tt',r.tt)}">${fmtV(r.tt,1,'%')}</td><td style="color:${pC(r.pt,'tt')};font-size:.62rem">${r.pt.toFixed(1)}</td>
        <td class="sep" style="color:${mC('ts',r.ts)}">${fmtV(r.ts,1,' m')}</td><td style="color:${pC(r.pts,'ts')};font-size:.62rem">${r.pts.toFixed(1)}</td>
        <td style="color:${mC('ti',r.ti)}">${fmtV(r.ti,1,' m')}</td><td style="color:${pC(r.pti,'ti')};font-size:.62rem">${r.pti.toFixed(1)}</td>
        <td class="sep" style="color:${mC('login',r.login)}">${fmtV(r.login,0,' m')}</td><td style="color:${pC(r.pl,'login')};font-size:.62rem">${r.pl.toFixed(1)}</td>
        <td style="color:${(r.despacho==null?'var(--muted)':(r.despacho<=10?'#1565c0':(r.despacho<=15?'#2e7d32':(r.despacho<=20?'#f57f17':'#c62828'))))}">${fmtV(r.despacho,0,' m')}</td>
        <td style="color:${mC('desloc',r.desloc)}">${fmtV(r.desloc,0,' m')}</td><td style="color:${pC(r.pd,'desloc')};font-size:.62rem">${r.pd.toFixed(1)}</td>
        <td style="color:${mC('retorno',r.retorno)}">${fmtV(r.retorno,0,' m')}</td><td style="color:${pC(r.pr,'retorno')};font-size:.62rem">${r.pr.toFixed(1)}</td>
        <td class="sep" style="color:${mC('tml',r.tml)}">${fmtV(r.tml,1,' m')}</td>
      </tr>`;
    }).join('');
  }
  document.querySelectorAll('th[data-col]').forEach(th=>{
    th.addEventListener('click',()=>{const c=th.dataset.col;sD=sC===c?-sD:-1;sC=c;
      document.querySelectorAll('th').forEach(t=>{t.classList.remove('on');delete t.dataset.a;});
      th.classList.add('on');th.dataset.a=sD===1?' ↑':' ↓';p1R();});
  });
  ['fi','ff'].forEach(id=>document.getElementById(id)?.addEventListener('change',refreshP1DateOptions));
  ['ft','fe','fv'].forEach(id=>document.getElementById(id)?.addEventListener('change',p1R));
  initDiasFilter('fdias','fdiasmax',p1R);
  document.getElementById('brs').addEventListener('click',()=>{
    document.getElementById('fi').value=allDates[0];document.getElementById('ff').value=allDates[allDates.length-1];
    ['ft','fe','fv'].forEach(id=>document.getElementById(id).value='');setMultiValues('fbasems',BASE_PRESET);setMultiValues('fqms',allEqs);setMultiValues('fdesems',DESEMPENHO_OPTS);refreshP1DateOptions();
  });

  // ── PAGE 2 — 11 GRÁFICOS, BARRA POR DIA, EQUIPES AGREGADAS ──────────────

  function _variationPct(prevVal,currVal){
    if(prevVal==null||currVal==null||isNaN(prevVal)||isNaN(currVal)||Math.abs(Number(prevVal))<0.0001)return null;
    return (Number(currVal)-Number(prevVal))/Math.abs(Number(prevVal))*100;
  }
  function _variationClass(metricKey,pct){
    if(pct==null||isNaN(pct)||Math.abs(Number(pct))<0.05)return 'var-neutral';
    const isInv=INV_VARS.includes(metricKey||'');
    const good=isInv ? Number(pct)<0 : Number(pct)>0;
    return good?'var-good':'var-bad';
  }
  function _variationTxt(pct){
    if(pct==null||isNaN(pct))return '—';
    const n=Number(pct);
    return (n>0?'+':'')+n.toFixed(1)+'%';
  }
  function _tableMetaFor(metricKey){
    const item=(P2M||[]).find(m=>m.k===metricKey);
    if(item&&item.meta!=null&&!isNaN(item.meta))return Number(item.meta);
    return (META&&META[metricKey]!=null&&!isNaN(META[metricKey]))?Number(META[metricKey]):null;
  }
  function _goalClass(metricKey,value){
    if(value==null||isNaN(value))return 'goal-neutral';
    const meta=_tableMetaFor(metricKey);
    if(meta==null||isNaN(meta))return 'goal-neutral';
    const v=Number(value);
    if((metricKey||'')==='classif'){
      if(v>=80)return 'goal-dentro';
      if(v>=70)return 'goal-prox';
      return 'goal-fora';
    }
    const isInv=INV_VARS.includes(metricKey||'');
    const dentro=isInv ? v<=meta : v>=meta;
    if(dentro)return 'goal-dentro';
    const progresso=isInv ? meta/Math.max(v,0.0001) : v/Math.max(meta,0.0001);
    return progresso>=0.70?'goal-prox':'goal-fora';
  }
  function _fmtTableVal(metricKey,value,label){
    if(value==null||isNaN(value))return '—';
    if(['imp','rei','ord2'].includes(metricKey))return String(Math.round(Number(value)));
    if(['ativ','util','classif'].includes(metricKey))return Number(value).toFixed(1);
    if(metricKey==='efic'||metricKey==='tt')return Number(value).toFixed(1);
    return String(Math.round(Number(value)));
  }
  function renderP2MonthlyTable(rows){
    const box=document.getElementById('p2MonthlyTable');
    if(!box)return;
    const meses=aggByPeriod(rows,'mes');
    if(!meses.length){box.innerHTML='<div class="p2-monthly-note">Sem dados para montar o resumo mensal.</div>';return;}
    const indicadoresSelecionados=getMultiValues('p2indicms');
    const _p10Order=['classif','efic','util','tt','ativ','login','despacho','desloc','retorno','ts','ti','tml','imp','rei','ord2'];
    const metrics=_p10Order.map(k=>P2M.find(m=>m.k===k)).filter(Boolean).map(m=>({k:m.k,lbl:m.lbl})).filter(m=>!indicadoresSelecionados.length || indicadoresSelecionados.includes(m.lbl));
    if(!metrics.length){box.innerHTML='<div class="p2-monthly-note">Nenhum indicador selecionado para exibir na tabela.</div>';return;}
    let head='<tr><th>Variável</th>';
    meses.forEach((m,i)=>{
      head+=`<th>${Array.isArray(m.label)?m.label.join(' '):m.label}</th>`;
      if(i<meses.length-1)head+=`<th class="col-var">Variação</th>`;
    });
    if(meses.length>1)head+='<th class="col-var">Variação início → fim</th>';
    head+='</tr>';

    let body='';
    metrics.forEach(meta=>{
      const valorKey=['imp','rei','ord2'].includes(meta.k)?(meta.k+'_total'):meta.k;
      const vals=meses.map(m=>m[valorKey]);
      body+=`<tr><td>${meta.lbl}</td>`;
      vals.forEach((v,i)=>{
        body+=`<td class="${_goalClass(meta.k,v)}">${_fmtTableVal(meta.k,v,meta.lbl)}</td>`;
        if(i<vals.length-1){
          const pct=_variationPct(v,vals[i+1]);
          body+=`<td class="col-var ${_variationClass(meta.k,pct)}">${_variationTxt(pct)}</td>`;
        }
      });
      if(vals.length>1){
        const pctTot=_variationPct(vals[0],vals[vals.length-1]);
        body+=`<td class="col-var ${_variationClass(meta.k,pctTot)}">${_variationTxt(pctTot)}</td>`;
      }
      body+='</tr>';
    });
    const legend='<div class="p2-monthly-legend"><b>Meta</b><span class="meta-dot fora"></span><span>Fora</span><span class="meta-dot prox"></span><span>Próximo</span><span class="meta-dot dentro"></span><span>Dentro</span></div>';
    box.innerHTML=`${legend}<div class="p2-monthly-table-wrap"><table class="p2-monthly-table"><thead>${head}</thead><tbody>${body}</tbody></table></div><div class="p2-monthly-note">As células dos meses usam o mesmo padrão dos gráficos: amarelo = fora, verde = próximo e azul = dentro. As colunas de variação usam fundo lilás para não competir com as cores de meta; verde/vermelho indicam melhora/piora conforme o sentido do indicador.</div>`;
  }


  function renderP2Distribuicao(rows, cfg){
    const id=cfg.id;
    if(CHS[id]){CHS[id].destroy();delete CHS[id];}
    const canvas=document.getElementById(id);
    if(!canvas)return;
    const box=canvas.parentElement;
    const cont={};
    (rows||[]).forEach(r=>{
      const obj=r[cfg.field]||{};
      Object.keys(obj).forEach(k=>{
        const label=(k&&String(k).trim())?String(k).trim():cfg.emptyLabel;
        const val=Number(obj[k]||0);
        if(val>0)cont[label]=(cont[label]||0)+val;
      });
    });
    const arr=Object.entries(cont).sort((a,b)=>b[1]-a[1]).slice(0,cfg.limit||18);
    if(box){
      const h=Math.max(250, Math.min(440, arr.length*20 + 72));
      box.style.height=h+'px';
      canvas.style.height='100%';
    }
    if(!arr.length){
      const ctx=canvas.getContext('2d');
      if(ctx){ctx.clearRect(0,0,canvas.width,canvas.height);}
      return;
    }
    const labels=arr.map(x=>x[0]);
    const values=arr.map(x=>x[1]);
    const total=values.reduce((ss,v)=>ss+Number(v||0),0);
    const bg=cfg.bg||'rgba(21,101,192,0.78)';
    const bd=cfg.bd||'rgba(21,101,192,1)';
    if(!window.Chart){_drawFallbackBar(id,labels,values,cfg.fallbackTitle||cfg.subtitlePrefix,null,values.map(()=>bg));return;}
    CHS[id]=new Chart(canvas.getContext('2d'),{
      type:'bar',
      data:{labels,datasets:[{label:cfg.datasetLabel,data:values,backgroundColor:bg,borderColor:bd,borderWidth:1,borderRadius:4}]},
      options:{
        indexAxis:'y',responsive:true,maintainAspectRatio:false,
        layout:{padding:{right:46,top:0,bottom:0,left:0}},
        plugins:{
          legend:{display:false},
          subtitle:{display:true,text:`${cfg.subtitlePrefix}: ${total}`,color:'#7a82a0',font:{size:11,family:'DM Mono,monospace',weight:'700'},padding:{bottom:2}},
          tooltip:{callbacks:{label:c=>`Qtd: ${Number(c.raw||0).toFixed(0)}`}},
          datalabels:{display:true,anchor:'end',align:'right',offset:4,clip:false,color:'#333',font:{size:10,family:'DM Mono,monospace',weight:'700'},formatter:v=>Number(v||0).toFixed(0)}
        },
        scales:{
          x:{beginAtZero:true,suggestedMax:Math.max(...values)*1.08,ticks:{precision:0,color:'#7a82a0',font:{size:9}},grid:{color:'#eef0f8'},title:{display:true,text:cfg.xTitle||'Quantidade',color:'#7a82a0',font:{size:9}}},
          y:{ticks:{color:'#4a4f64',font:{size:9},autoSkip:false,padding:2},grid:{display:false}}
        }
      }
    });
  }

  function renderP2CausasImprodutivos(rows){
    renderP2Distribuicao(rows,{id:'p2c-causa-imp',field:'imp_causas',emptyLabel:'Sem causa informada',datasetLabel:'Qtd improdutivos',subtitlePrefix:'Total de improdutivos com causa',xTitle:'Quantidade de improdutivos',bg:'rgba(21,101,192,0.78)',bd:'rgba(21,101,192,1)',fallbackTitle:'Qtd improdutivos por causa'});
  }

  function renderP2CausasReincidentes(rows){
    renderP2Distribuicao(rows,{id:'p2c-causa-rei',field:'rei_causas',emptyLabel:'Sem causa informada',datasetLabel:'Qtd reincidentes',subtitlePrefix:'Total de reincidentes com causa',xTitle:'Quantidade de reincidentes',bg:'rgba(21,101,192,0.78)',bd:'rgba(21,101,192,1)',fallbackTitle:'Qtd reincidentes por causa'});
  }

  function renderP2ResultadoOrdem2(rows){
    renderP2Distribuicao(rows,{id:'p2c-resultado-ord2',field:'ord2_resultados',emptyLabel:'Sem resultado informado',datasetLabel:'Qtd Ordem 2',subtitlePrefix:'Total de Ordem 2 com resultado',xTitle:'Quantidade de casos Ordem 2',bg:'rgba(21,101,192,0.78)',bd:'rgba(21,101,192,1)',fallbackTitle:'Qtd Ordem 2 por resultado'});
  }

  function renderP2CausasOrdem2(rows){
    renderP2Distribuicao(rows,{id:'p2c-causa-ord2',field:'ord2_causas',emptyLabel:'Sem causa informada',datasetLabel:'Qtd Ordem 2',subtitlePrefix:'Total de Ordem 2 com causa',xTitle:'Quantidade de casos Ordem 2',bg:'rgba(21,101,192,0.78)',bd:'rgba(21,101,192,1)',fallbackTitle:'Qtd Ordem 2 por causa'});
  }

  function renderP2Top10Equipes(rows,cfg){
    const id=cfg.id;
    if(CHS[id]){CHS[id].destroy();delete CHS[id];}
    const canvas=document.getElementById(id);
    if(!canvas)return;
    const box=canvas.parentElement;
    const cont={};
    (rows||[]).forEach(r=>{
      const eq=(r.eq&&String(r.eq).trim())?String(r.eq).trim():'Sem equipe';
      const v=Number(r[cfg.field]||0);
      if(v>0)cont[eq]=(cont[eq]||0)+v;
    });
    const arr=Object.entries(cont).sort((a,b)=>b[1]-a[1]).slice(0,10);
    if(box){
      const h=Math.max(260, Math.min(360, arr.length*26 + 72));
      box.style.height=h+'px';
      canvas.style.height='100%';
    }
    if(!arr.length){
      const ctx=canvas.getContext('2d');
      if(ctx){ctx.clearRect(0,0,canvas.width,canvas.height);}
      return;
    }
    const labels=arr.map(x=>x[0]);
    const values=arr.map(x=>x[1]);
    const total=values.reduce((ss,v)=>ss+Number(v||0),0);
    const bg='rgba(21,101,192,0.78)';
    const bd='rgba(21,101,192,1)';
    if(!window.Chart){_drawFallbackBar(id,labels,values,cfg.datasetLabel,null,values.map(()=>bg));return;}
    CHS[id]=new Chart(canvas.getContext('2d'),{
      type:'bar',
      data:{labels,datasets:[{label:cfg.datasetLabel,data:values,backgroundColor:bg,borderColor:bd,borderWidth:1,borderRadius:4}]},
      options:{
        indexAxis:'y',responsive:true,maintainAspectRatio:false,
        layout:{padding:{right:46,top:0,bottom:0,left:0}},
        plugins:{
          legend:{display:false},
          subtitle:{display:true,text:`Total no Top 10: ${total}`,color:'#7a82a0',font:{size:11,family:'DM Mono,monospace',weight:'700'},padding:{bottom:2}},
          tooltip:{callbacks:{label:c=>`Qtd: ${Number(c.raw||0).toFixed(0)}`}},
          datalabels:{display:true,anchor:'end',align:'right',offset:4,clip:false,color:'#333',font:{size:10,family:'DM Mono,monospace',weight:'700'},formatter:v=>Number(v||0).toFixed(0)}
        },
        scales:{
          x:{beginAtZero:true,suggestedMax:Math.max(...values)*1.08,ticks:{precision:0,color:'#7a82a0',font:{size:9}},grid:{color:'#eef0f8'},title:{display:true,text:cfg.xTitle||'Quantidade',color:'#7a82a0',font:{size:9}}},
          y:{ticks:{color:'#4a4f64',font:{size:9},autoSkip:false,padding:2},grid:{display:false}}
        }
      }
    });
  }

  function renderP2Top10Criticos(rows){
    renderP2Top10Equipes(rows,{id:'p2c-top10-imp',field:'imp',datasetLabel:'Qtd improdutivos',xTitle:'Quantidade de improdutivos'});
    renderP2Top10Equipes(rows,{id:'p2c-top10-rei',field:'rei',datasetLabel:'Qtd reincidentes',xTitle:'Quantidade de reincidentes'});
    renderP2Top10Equipes(rows,{id:'p2c-top10-ord2',field:'ord2',datasetLabel:'Qtd Ordem 2',xTitle:'Quantidade de Ordem 2'});
  }

  const P2M=[
    {id:'p2c-classif', k:'classif',  lbl:'Classificação / Score (pontos)',       meta:null},
    {id:'p2c-efic',    k:'efic',     lbl:'Eficiência (%)',                       meta:100},
    {id:'p2c-util',    k:'util',     lbl:'Utilização (%)',                       meta:85},
    {id:'p2c-tt',      k:'tt',       lbl:'Task Time (%)',                        meta:50},
    {id:'p2c-ativ',    k:'ativ',     lbl:'Ativ/Equipe/Dia',                      meta:4.5},
    {id:'p2c-ts',      k:'ts',       lbl:'TMR Secundário (min)',                 meta:40},
    {id:'p2c-ti',      k:'ti',       lbl:'TMR Improdutivo (min)',                meta:20},
    {id:'p2c-login',   k:'login',    lbl:'1º Login (min)',                       meta:8},
    {id:'p2c-despacho',k:'despacho', lbl:'1º Despacho (min)',                    meta:10},
    {id:'p2c-desloc',  k:'desloc',   lbl:'1º Deslocamento (min)',                meta:25},
    {id:'p2c-retorno', k:'retorno',  lbl:'Retorno à Base (min)',                 meta:40},
    {id:'p2c-tml',     k:'tml',      lbl:'TML - Tempo Médio de Deslocamento (min)',meta:25},
    {id:'p2c-imp',     k:'imp',      lbl:'Improdutivos (Qtd)',                    meta:null},
    {id:'p2c-rei',     k:'rei',      lbl:'Reincidentes (Qtd)',                    meta:null},
    {id:'p2c-ord2',    k:'ord2',     lbl:'Ordem 2 (Qtd)',                         meta:null},
  ];

  
function _p2BaseRowsSemEquipe(){
  const ini=document.getElementById('p2i').value||allDates[0];
  const fim=document.getElementById('p2f').value||allDates[allDates.length-1];
  const turnos=getMultiValues('p2tms');
  const emps=getMultiValues('p2ems');
  const tipos=getMultiValues('p2vms');
  const tipoEqs=getMultiValues('p2teqms');
  const bases=getMultiValues('p2basems');
  return RAW.filter(r=>window._v133RawFilter(r)&&r.dt>=ini&&r.dt<=fim&&_inSel(turnos,r.turno||'')&&_inSel(emps,r.emp||'Sem Empresa')&&_inSel(tipos,r.tipo||'Sem Tipo')&&_inSel(tipoEqs,r.tipo_eq||'Sem Tipo Equipe')&&(bases.length===0?false:bases.includes(r.base||'Sem Base')));
}


  // V179 — Página 2: linha profissional com rótulos em TODOS os pontos válidos.
  function mkP2TrendChartV179(id,xlabels,values,yLbl,metaVal,metricKey){
    mkP9TrendChart(id,xlabels,values,yLbl,metaVal,metricKey);
    const ch=CHS[id];
    if(!ch)return;
    ch.options.plugins=ch.options.plugins||{};
    ch.options.plugins.datalabels=ch.options.plugins.datalabels||{};
    ch.options.plugins.datalabels.display=function(ctx){
      const v=ctx && ctx.dataset && ctx.dataset.data ? ctx.dataset.data[ctx.dataIndex] : null;
      return v!==null && v!==undefined && Number.isFinite(Number(v));
    };
    ch.options.plugins.datalabels.anchor='end';
    ch.options.plugins.datalabels.align='top';
    ch.options.plugins.datalabels.offset=2;
    ch.options.plugins.datalabels.clamp=true;
    ch.options.plugins.datalabels.clip=false;
    ch.options.plugins.datalabels.font={size:8,weight:'700',family:'DM Mono'};
    ch.options.layout=ch.options.layout||{};
    ch.options.layout.padding={left:6,right:10,top:22,bottom:4};
    ch.update('none');
  }

  // V179 — Página 3: barras agrupadas lado a lado com rótulos em todas as barras.
  function mkP3BarsV179(id,xlabels,datasets,yLbl,metaVal,opts){
    mkBarChartGrouped(id,xlabels,datasets,yLbl,metaVal,opts||{});
    const ch=CHS[id];
    if(!ch)return;
    ch.options.plugins=ch.options.plugins||{};
    ch.options.plugins.datalabels=ch.options.plugins.datalabels||{};
    ch.options.plugins.datalabels.display=function(ctx){
      const v=ctx && ctx.dataset && ctx.dataset.data ? ctx.dataset.data[ctx.dataIndex] : null;
      return v!==null && v!==undefined && Number.isFinite(Number(v));
    };
    ch.options.plugins.datalabels.anchor='end';
    ch.options.plugins.datalabels.align='end';
    ch.options.plugins.datalabels.offset=1;
    ch.options.plugins.datalabels.clamp=true;
    ch.options.plugins.datalabels.clip=false;
    ch.options.plugins.datalabels.font={size:8,weight:'700',family:'DM Mono'};
    ch.options.scales=ch.options.scales||{};
    if(ch.options.scales.x) ch.options.scales.x.stacked=false;
    if(ch.options.scales.y) ch.options.scales.y.stacked=false;
    (ch.data.datasets||[]).forEach(function(ds){ds.categoryPercentage=.78;ds.barPercentage=.88;});
    ch.options.layout=ch.options.layout||{};
    ch.options.layout.padding={left:4,right:8,top:20,bottom:2};
    ch.update('none');
  }

  function p2R(){
  // Página Por Equipes restaurada para a lógica da V71: a cada renderização,
  // as opções dependentes são recalculadas antes da agregação por período.
  refreshP2Options();
  const ini=document.getElementById('p2i').value||allDates[0];
  const fim=document.getElementById('p2f').value||allDates[allDates.length-1];
  const periodo=document.getElementById('p2period')?.value||'semana';
  const turnos=getMultiValues('p2tms');
  const emps=getMultiValues('p2ems');
  const tipos=getMultiValues('p2vms');
  const tipoEqs=getMultiValues('p2teqms');
  const bases=getMultiValues('p2basems');
  const eqs=selectedP2Eqs();
  const desempenhoSel=getMultiValues('p2desems');
  const [diasMin2,diasMax2]=getDiasFilter('p2dias','p2diasmax');

  const rowsBase=RAW.filter(r=>
    r.dt>=ini && r.dt<=fim&&extraDateIncludes('p2',r.dt) &&
    _inSel(turnos,r.turno||'') &&
    _inSel(emps,r.emp||'Sem Empresa') &&
    _inSel(tipos,r.tipo||'Sem Tipo') &&
    _inSel(tipoEqs,r.tipo_eq||'Sem Tipo Equipe') &&
    (bases.length===0 ? false : bases.includes(r.base||'Sem Base')) &&
    (eqs.length===0 ? false : eqs.includes(r.eq))
  );

  let rows=filterRowsByDiasRange(rowsBase,diasMin2,diasMax2);
  if(desempenhoSel.length && desempenhoSel.length<DESEMPENHO_OPTS.length){
    const eqOk=new Set(aggEq(rows).filter(r=>desempenhoSel.includes(desempenhoClasse(r.sc))).map(r=>r.eq));
    rows=rows.filter(r=>eqOk.has(r.eq));
  }

  renderP2MonthlyTable(rows);
  renderP2Top10Criticos(rows);
  renderP2CausasImprodutivos(rows);
  renderP2CausasReincidentes(rows);
  renderP2ResultadoOrdem2(rows);
  renderP2CausasOrdem2(rows);

  const byPeriod=aggByPeriod(rows,periodo);
  const xlabels=byPeriod.map(x=>x.label);
  P2M.forEach(({id,k,lbl,meta})=>{
    _applyChartTitlePeriod(id,periodo);
    _setMetaLegend(id, meta!=null);
    const kGraf=['imp','rei','ord2'].includes(k)?(k+'_total'):k;
    const values=byPeriod.map(x=>x[kGraf]!=null?Number(Number(x[kGraf]).toFixed(2)):null);
    if(periodo==='dia'||periodo==='semana'){
      mkP9TrendChart(id,xlabels,values,lbl,meta,k);
    }else{
      mkBarChart(id,xlabels,values,lbl,meta,null,k,true,true);
    }
  });
}

['p2i','p2f','p2period'].forEach(id=>document.getElementById(id)?.addEventListener('change',p2R));
initDiasFilter('p2dias','p2diasmax',p2R);

  // ── PAGE 3 — UM GRÁFICO POR VARIÁVEL, AGRUPADO POR TURNO ─────────────
  const P3M=[
    {id:'p3c-classif',k:'classif',lbl:'Score',meta:null},{id:'p3c-efic',k:'efic',lbl:'Efic(%)',meta:100},
    {id:'p3c-util',k:'util',lbl:'Util(%)',meta:85},{id:'p3c-tt',k:'tt',lbl:'Task(%)',meta:50},
    {id:'p3c-ativ',k:'ativ',lbl:'Ativ/Dia',meta:4.5},{id:'p3c-ts',k:'ts',lbl:'TMRSec',meta:40},
    {id:'p3c-ti',k:'ti',lbl:'TMRImp',meta:20},{id:'p3c-login',k:'login',lbl:'Login(m)',meta:8},
    {id:'p3c-despacho',k:'despacho',lbl:'Desp(m)',meta:10},
    {id:'p3c-desloc',k:'desloc',lbl:'Desl(m)',meta:25},{id:'p3c-retorno',k:'retorno',lbl:'Ret(m)',meta:40},
    {id:'p3c-tml',k:'tml',lbl:'TML(m)',meta:25},
  ];
  function p3R(){
    const ini=document.getElementById('p3i').value||allDates[0];
    const fim=document.getElementById('p3f').value||allDates[allDates.length-1];
    const periodo=document.getElementById('p3period')?.value||'dia';
    document.getElementById('p3')?.classList.toggle('p3-mensal', periodo==='mes');
    const turnos=getMultiValues('p3turnoms');
    const emps=getMultiValues('p3ems');
    const tipos=getMultiValues('p3vms');
    const tipoEqs=getMultiValues('p3teqms');
    const bases=getMultiValues('p3basems');
    const [diasMin3,diasMax3]=getDiasFilter('p3dias','p3diasmax');
    const rowsBase=RAW.filter(r=>window._v133RawFilter(r)&&r.dt>=ini&&r.dt<=fim&&extraDateIncludes('p3',r.dt)&&(turnos.length===0?false:turnos.includes(r.turno||'?'))&&_inSel(emps,r.emp||'Sem Empresa')&&_inSel(tipos,r.tipo||'Sem Tipo')&&_inSel(tipoEqs,r.tipo_eq||'Sem Tipo Equipe')&&(bases.length===0?false:bases.includes(r.base||'Sem Base')));
    const rows=filterRowsByDiasRange(rowsBase,diasMin3,diasMax3);
    const periods=aggByPeriod(rows,periodo).map(x=>({key:x.dt,label:x.label}));
    const xlabels=periods.map(x=>x.label);
    const td=aggTurnoPeriod(rows,periodo);
    P3M.forEach(({id,k,lbl,meta})=>{
      _applyChartTitlePeriod(id,periodo);
      const tmap={};td.forEach(x=>{if(!tmap[x.turno])tmap[x.turno]={};tmap[x.turno][x.dt]=x[k]!=null?Number(x[k].toFixed(2)):null;});
      const datasets=turnos.map(t=>({label:`Turno ${t}`,data:periods.map(p=>tmap[t]?.[p.key]??null),backgroundColor:(TC[t]||'#999')+'bb',borderColor:TC[t]||'#999',borderWidth:1,borderRadius:3}));
      mkBarChartGrouped(id,xlabels,datasets,lbl,meta,{monthlyText:periodo==='mes'});
    });
  }
  ['p3i','p3f','p3e','p3v','p3period'].forEach(id=>document.getElementById(id)?.addEventListener('change',p3R));
  initDiasFilter('p3dias','p3diasmax',p3R);


  // ── PAGE 4 — COMPARAÇÃO ENTRE EQUIPES EM BARRAS ─────────────────────────
  const P4M=[
    {id:'p4c-classif',k:'classif',lbl:'Score',   meta:null},
    {id:'p4c-efic',   k:'efic',   lbl:'Efic(%)', meta:100},
    {id:'p4c-util',   k:'util',   lbl:'Util(%)', meta:85},
    {id:'p4c-tt',     k:'tt',     lbl:'Task(%)', meta:50},
    {id:'p4c-ativ',   k:'ativ',   lbl:'Ativ/Dia',meta:4.5},
    {id:'p4c-ts',     k:'ts',     lbl:'TMRSec',  meta:40},
    {id:'p4c-ti',     k:'ti',     lbl:'TMRImp',  meta:20},
    {id:'p4c-login',  k:'login',  lbl:'Login(m)',meta:8},
    {id:'p4c-despacho',k:'despacho',lbl:'Desp(m)', meta:10},
    {id:'p4c-desloc', k:'desloc', lbl:'Desl(m)', meta:25},
    {id:'p4c-retorno',k:'retorno',lbl:'Ret(m)',  meta:40},
    {id:'p4c-tml',    k:'tml',    lbl:'TML(m)',  meta:25},
  ];

  function selectedP4Eqs(){
    return getMultiValues('p4eqms');
  }

  function setP4Eqs(eqList){
    setMultiValues('p4eqms',eqList);
  }

  function aggEqByDate(rows){
    const m={};
    for(const r of rows){
      const k=r.eq+'|'+r.dt;
      if(!m[k])m[k]={eq:r.eq,dt:r.dt,TP:0,TR:0,HT:0,HD:0,TT:0,TLs:0,TLq:0,_a:[],_ts:[],_ti:[],_lg:[],_dp:[],_dl:[],_rt:[],_tm:[],_sc:[]};
      const x=m[k];
      x.TP+=r.TP||0;x.TR+=r.TR||0;x.HT+=r.HT||0;x.HD+=r.HD||0;x.TT+=r.TT||0;
      x.TLs+=r.TLs||0;x.TLq+=r.TLq||0;
      if(r.ativ!=null)x._a.push(r.ativ);if(r.ts!=null)x._ts.push(r.ts);if(r.ti!=null)x._ti.push(r.ti);
      if(r.login!=null)x._lg.push(r.login);if(r.despacho!=null)x._dp.push(r.despacho);if(r.desloc!=null)x._dl.push(r.desloc);
      if(r.retorno!=null)x._rt.push(r.retorno);if(r.tml!=null)x._tm.push(r.tml);
      const rs=rowScore(r); if(validNum(rs))x._sc.push(Number(rs));
    }
    const av=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:null;
    return Object.values(m).map(x=>{
      const efic=x.TR>0?x.TP/x.TR*100:null,util=x.HD>0?x.HT/x.HD*100:null,tt=x.HD>0?x.TT/x.HD*100:null;
      const ativ=av(x._a),ts=av(x._ts),ti=av(x._ti),login=av(x._lg),despacho=av(x._dp),desloc=av(x._dl),retorno=av(x._rt),tml=(x.TLq&&x.TLq>0)?(x.TLs/x.TLq):av(x._tm);
      const p={efic:SC.efic(efic),util:SC.util(util),ativ:SC.ativ(ativ),tt:SC.tt(tt),
               ts:SC.ts(ts),ti:SC.ti(ti),login:SC.login(login),desloc:SC.desloc(desloc),retorno:SC.retorno(retorno)};
      const classif=Object.values(p).reduce((s,v)=>s+v,0);
      return{eq:x.eq,dt:x.dt,efic,util,tt,ativ,ts,ti,login,despacho,desloc,retorno,tml,classif};
    });
  }

  function refreshP4Options(){
    const ini=document.getElementById('p4i').value||allDates[0];
    const fim=document.getElementById('p4f').value||allDates[allDates.length-1];
    const turnos=getMultiValues('p4tms');
    const periodo=document.getElementById('p4period')?.value||'dia';
    const emps=getMultiValues('p4ems');
    const tipos=getMultiValues('p4vms');
    const tipoEqs=getMultiValues('p4teqms');
    const bases=getMultiValues('p4basems');
    const [diasMin4,diasMax4]=getDiasFilter('p4dias','p4diasmax');
    const atuais=selectedP4Eqs();
    const rowsBase=RAW.filter(r=>window._v133RawFilter(r)&&r.dt>=ini&&r.dt<=fim&&_inSel(turnos,r.turno||'')&&_inSel(emps,r.emp||'Sem Empresa')&&_inSel(tipos,r.tipo||'Sem Tipo')&&_inSel(tipoEqs,r.tipo_eq||'Sem Tipo Equipe')&&(bases.length===0?false:bases.includes(r.base||'Sem Base')));
    const rows=filterRowsByDiasRange(rowsBase,diasMin4,diasMax4);
    const eqs=[...new Set(rows.map(r=>r.eq))].sort();
    const manter=atuais.filter(e=>eqs.includes(e));
    setMultiOptions('p4eqms',eqs,manter,p4R);
  }

  function p4R(){
    refreshP4Options();
    const ini=document.getElementById('p4i').value||allDates[0];
    const fim=document.getElementById('p4f').value||allDates[allDates.length-1];
    const turnos=getMultiValues('p4tms');
    const periodo=document.getElementById('p4period')?.value||'dia';
    const emps=getMultiValues('p4ems');
    const tipos=getMultiValues('p4vms');
    const tipoEqs=getMultiValues('p4teqms');
    const bases=getMultiValues('p4basems');
    const [diasMin4,diasMax4]=getDiasFilter('p4dias','p4diasmax');
    let eqs=selectedP4Eqs();

    const baseRows=filterRowsByDiasRange(RAW.filter(r=>window._v133RawFilter(r)&&r.dt>=ini&&r.dt<=fim&&_inSel(turnos,r.turno||'')&&_inSel(emps,r.emp||'Sem Empresa')&&_inSel(tipos,r.tipo||'Sem Tipo')&&_inSel(tipoEqs,r.tipo_eq||'Sem Tipo Equipe')&&(bases.length===0?false:bases.includes(r.base||'Sem Base'))),diasMin4,diasMax4);

    const rows=baseRows.filter(r=>eqs.includes(r.eq));
    const periods=aggByPeriod(rows,periodo).map(x=>({key:x.dt,label:x.label}));
    const xlabels=periods.map(x=>x.label);
    const ag=aggEqByPeriod(rows,periodo);
    const map={};
    ag.forEach(x=>{if(!map[x.eq])map[x.eq]={};map[x.eq][x.dt]=x;});

    P4M.forEach(({id,k,lbl,meta})=>{
      _applyChartTitlePeriod(id,periodo);
      const datasets=eqs.map(eq=>{
        const col=eqHashColor(eq);
        return{
          label:eq,
          data:periods.map(p=>map[eq]?.[p.key]?.[k]!=null?Number(map[eq][p.key][k].toFixed(2)):null),
          borderColor:col,
          backgroundColor:col+'bb',
          borderWidth:1,
          borderRadius:3
        };
      });
      mkBarChartGrouped(id,xlabels,datasets,lbl,meta);
    });
  }

  ['p4i','p4f','p4t','p4e','p4v','p4period'].forEach(id=>document.getElementById(id)?.addEventListener('change',()=>{refreshP4Options();p4R();}));
  initDiasFilter('p4dias','p4diasmax',()=>{refreshP4Options();p4R();});
  document.getElementById('p4top5')?.addEventListener('click',()=>{
    const ini=document.getElementById('p4i').value||allDates[0];
    const fim=document.getElementById('p4f').value||allDates[allDates.length-1];
    const turnos=getMultiValues('p4tms');
    const emps=getMultiValues('p4ems');
    const tipos=getMultiValues('p4vms');
    const tipoEqs=getMultiValues('p4teqms');
    const bases=getMultiValues('p4basems');
    const [diasMin4,diasMax4]=getDiasFilter('p4dias','p4diasmax');
    const rows=filterRowsByDiasRange(RAW.filter(r=>window._v133RawFilter(r)&&r.dt>=ini&&r.dt<=fim&&_inSel(turnos,r.turno||'')&&_inSel(emps,r.emp||'Sem Empresa')&&_inSel(tipos,r.tipo||'Sem Tipo')&&_inSel(tipoEqs,r.tipo_eq||'Sem Tipo Equipe')&&(bases.length===0?false:bases.includes(r.base||'Sem Base'))),diasMin4,diasMax4);
    setP4Eqs(aggEq(rows).slice(0,2).map(r=>r.eq));
    p4R();
    p5R();
    p6R();
  });
  document.getElementById('p4clear')?.addEventListener('click',()=>{setP4Eqs([]);p4R();});



  // ── PAGE 5 — COMPARAÇÃO POR BASES ───────────────────────────────────────
  const P5M=[
    {id:'p5c-classif',k:'classif',lbl:'Score',meta:null},{id:'p5c-efic',k:'efic',lbl:'Efic(%)',meta:100},
    {id:'p5c-util',k:'util',lbl:'Util(%)',meta:85},{id:'p5c-tt',k:'tt',lbl:'Task(%)',meta:50},
    {id:'p5c-ativ',k:'ativ',lbl:'Ativ/Base/Dia',meta:4.5},{id:'p5c-ts',k:'ts',lbl:'TMRSec',meta:40},
    {id:'p5c-ti',k:'ti',lbl:'TMRImp',meta:20},{id:'p5c-login',k:'login',lbl:'Login(m)',meta:8},
    {id:'p5c-despacho',k:'despacho',lbl:'Desp(m)',meta:10},
    {id:'p5c-desloc',k:'desloc',lbl:'Desl(m)',meta:25},{id:'p5c-retorno',k:'retorno',lbl:'Ret(m)',meta:40},
    {id:'p5c-tml',k:'tml',lbl:'TML(m)',meta:25},
  ];
  const P5_LABELS={classif:'Score',efic:'Eficiência',util:'Utilização',tt:'Task Time',ativ:'Ativ/Base/Dia',ts:'TMR Sec.',ti:'TMR Imp.',login:'1º Login',despacho:'1º Desp.',desloc:'1º Desloc.',retorno:'Retorno',tml:'TML'};

  function _p5NormTxt(v){return String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();}
  function _p5IsSaoGoncalo(v){return _p5NormTxt(v).includes('SAO GONCALO');}
  const P5_FOCUS_COLORS=['#1565c0','#2e7d32','#6a1b9a','#00838f','#f57f17','#c62828','#283593','#558b2f'];
  const P5_NEUTRAL_COLORS=['#8a8f98','#a0a5ad','#6f7680','#b4b8bf','#7d838c','#c5c8ce','#90969f','#686f79'];
  function _p5BaseFromGroup(label){return String(label||'').split(' — ')[0];}
  function _p5FocusIndex(base,focus){return (focus||[]).findIndex(x=>String(x)===String(base));}
  function _p5ColorForGroup(label,idx,focus){
    const base=_p5BaseFromGroup(label);
    const fidx=_p5FocusIndex(base,focus);
    if(fidx>=0)return P5_FOCUS_COLORS[fidx%P5_FOCUS_COLORS.length];
    return P5_NEUTRAL_COLORS[Math.abs(idx)%P5_NEUTRAL_COLORS.length];
  }
  function _p5IsFocusedGroup(label,focus){return _p5FocusIndex(_p5BaseFromGroup(label),focus)>=0;}
  function p5BarColor(label,idx,focus){return _p5ColorForGroup(label,idx,focus||[]);}
  function _p5EnsureLineCanvas(barId){
    const bar=document.getElementById(barId); if(!bar)return null;
    const lid=barId.replace('p5c-','p5l-');
    let c=document.getElementById(lid);
    if(c)return c;
    // fallback: only used if an older HTML block is loaded without the static line canvas
    if(!bar.parentElement)return null;
    const wrap=document.createElement('div');
    wrap.className='p5-line-wrap';
    const h=document.createElement('h3');
    h.textContent='Evolução em linha';
    c=document.createElement('canvas');
    c.id=lid;
    wrap.appendChild(h);
    wrap.appendChild(c);
    bar.parentElement.appendChild(wrap);
    return c;
  }
  function mkP5LineChart(barId,xlabels,datasets,yLbl,metaVal,metricKey=null){
    const canvas=_p5EnsureLineCanvas(barId); if(!canvas)return;
    const id=canvas.id;
    if(CHS[id]){try{CHS[id].destroy();}catch(e){} delete CHS[id];}
    const ctx=canvas.getContext('2d'); if(!ctx||!window.Chart)return;
    const vals=[];
    for(const ds of datasets||[]){for(const v of (ds.data||[])){if(v!=null&&!isNaN(v))vals.push(Number(v));}}
    if(metaVal!=null&&!isNaN(metaVal))vals.push(Number(metaVal));
    let yMin,yMax;
    if(vals.length){
      const mn=Math.min(...vals), mx=Math.max(...vals);
      const span=Math.max(mx-mn, Math.abs(mx)*0.05, 1);
      yMin=mn-span*0.18;
      yMax=mx+span*0.22;
      if(mn>0 && yMin<=0)yMin=mn*0.90; else if(mn===0)yMin=0;
    }
    const annots=[];
    if(metaVal!=null&&!isNaN(metaVal)){
      annots.push({type:'line',yMin:metaVal,yMax:metaVal,borderColor:'#f57f17',borderWidth:2,borderDash:[7,4],
        label:{display:true,content:`Meta: ${metaVal}`,color:'#f57f17',backgroundColor:'rgba(255,245,220,.9)',font:{size:9,family:'DM Mono,monospace'},position:'start',yAdjust:-12}});
    }
    CHS[id]=new Chart(ctx,{
      type:'line',
      data:{labels:xlabels,datasets},
      options:{
        responsive:true,maintainAspectRatio:true,
        interaction:{mode:'index',intersect:false},
        layout:{padding:{top:18,right:14,bottom:4,left:4}},
        plugins:{
          legend:{display:true,position:'bottom',labels:{color:'#333',font:{size:9},boxWidth:10,usePointStyle:true}},
          tooltip:{callbacks:{label:c=>c.raw!=null?`${c.dataset.label}: ${Number(c.raw).toFixed(2)}`:null}},
          datalabels:{display:true,align:'top',anchor:'end',color:'#333',font:{size:8,family:'DM Mono,monospace',weight:'700'},formatter:v=>_fmtDataLabel(v,yLbl,metricKey),clamp:true,clip:false,offset:3},
          annotation:annots.length?{annotations:annots}:undefined
        },
        elements:{line:{tension:.22,borderWidth:3.2},point:{radius:4,hoverRadius:6,borderWidth:1.5}},
        scales:{
          x:{ticks:{color:'#7a82a0',font:{size:8},maxRotation:40,autoSkip:false},grid:{color:'#e8eaf0'}},
          y:{min:yMin,suggestedMax:yMax,title:{display:true,text:yLbl,color:'#7a82a0',font:{size:9,weight:'600'}},ticks:{color:'#7a82a0',font:{size:9}},grid:{color:'#eef0f8'}}
        }
      }
    });
  }

  function getP5SelectedBases(){
    return [...document.querySelectorAll('#p5basebody input[type="checkbox"]:checked')].map(x=>x.value);
  }
  function getP5BasesSorted(rows){
    const vk=document.getElementById('p5var')?.value||'classif';
    const a=aggBase(rows);
    a.sort((x,y)=>{
      const xv=x[vk],yv=y[vk];
      if(xv==null&&yv==null)return String(x.base).localeCompare(String(y.base));
      if(xv==null)return 1;if(yv==null)return -1;
      return isLowerBetter(vk)?xv-yv:yv-xv;
    });
    return a;
  }
  function renderP5BaseTable(baseList,vk){
    const body=document.getElementById('p5basebody');if(!body)return;
    document.getElementById('p5varcol').textContent=P5_LABELS[vk]||'Variável';
    const atual=new Set(getP5SelectedBases());
    const preSel=atual.size?atual:new Set(defaultBaseSelection());
    body.innerHTML=baseList.map((r,i)=>{
      const val=r[vk],d=['efic','util','tt'].includes(vk)?1:1,s=['efic','util','tt'].includes(vk)?'%':'';
      const marcado=preSel.has(r.base)?'checked':'';
      return `<tr>
        <td class="chkcell"><input type="checkbox" value="${String(r.base).replaceAll('&','&amp;').replaceAll('"','&quot;')}" ${marcado}></td>
        <td class="ec">${r.base}</td>
        <td>${fmtV(val,d,s)}</td>
        <td>${fmtV(r.classif,1,'')}</td>
        <td>${r.dias??''}</td>
      </tr>`;
    }).join('');
    body.querySelectorAll('input[type="checkbox"]').forEach(ch=>ch.addEventListener('change',()=>p5R(false)));
  }
  
// V141 — funções auxiliares que o V140 usou sem definir.
// p5GroupAggByPeriod: agrega rows por grupo (Base ou Base — Empresa) x período.
// p5GroupOrder      : ordem estável dos grupos exibidos, seguindo o filtro Base.
function p5GroupAggByPeriod(rows, period, separado){
  const m = {};
  for(const r of rows){
    const base = r.base || 'Sem Base';
    const grupo = separado ? (base + ' — ' + (r.emp || 'Sem Empresa')) : base;
    const pi = periodInfo(r.dt, period);
    const k = grupo + '|' + pi.key;
    if(!m[k]) m[k] = emptyAgg({grupo:grupo, key:pi.key, label:pi.label});
    pushAgg(m[k], r);
  }
  return Object.values(m)
    .sort(function(a,b){ return (a.key + a.grupo).localeCompare(b.key + b.grupo); })
    .map(function(x){
      var mm = metricFromAggMeanScore(x);
      return Object.assign({grupo:x.grupo, dt:x.key, label:x.label}, mm);
    });
}
function p5GroupOrder(selBases, rows, separado){
  var bases = Array.isArray(selBases) ? selBases.slice() : [];
  if(!separado) return bases;
  // Preserva a ordem das bases selecionadas; dentro de cada base, empresas em ordem alfabética.
  var empByBase = {};
  for(var i=0;i<rows.length;i++){
    var r = rows[i];
    var b = r.base || 'Sem Base';
    if(bases.indexOf(b) < 0) continue;
    if(!empByBase[b]) empByBase[b] = new Set();
    empByBase[b].add(r.emp || 'Sem Empresa');
  }
  var out = [];
  for(var j=0;j<bases.length;j++){
    var b2 = bases[j];
    var emps = empByBase[b2] ? Array.from(empByBase[b2]).sort() : [];
    for(var e=0;e<emps.length;e++){ out.push(b2 + ' — ' + emps[e]); }
  }
  return out;
}

  function p5R(redrawTable=true){
    const ini=document.getElementById('p5i').value||allDates[0];
    const fim=document.getElementById('p5f').value||allDates[allDates.length-1];
    const periodo=document.getElementById('p5period')?.value||'dia';
    const turnos=getMultiValues('p5tms');
    const emps=getMultiValues('p5ems');
    const classe=document.getElementById('p5classe')?.value||'junto';
    const separado=classe==='separado';
    const tipos=getMultiValues('p5vms');
    const tipoEqs=getMultiValues('p5teqms');
    const focusBases=getMultiValues('p5focusms');
    const vk=document.getElementById('p5var')?.value||'classif';
    const [diasMin5,diasMax5]=getDiasFilter('p5dias','p5diasmax');
    const allRows=filterRowsByDiasRange(RAW.filter(r=>window._v133RawFilter(r)&&r.dt>=ini&&r.dt<=fim&&extraDateIncludes('p5',r.dt)&&_inSel(turnos,r.turno||'')&&_inSel(emps,r.emp||'Sem Empresa')&&_inSel(tipos,r.tipo||'Sem Tipo')&&_inSel(tipoEqs,r.tipo_eq||'Sem Tipo Equipe')),diasMin5,diasMax5);
    const baseList=getP5BasesSorted(allRows);
    if(redrawTable)renderP5BaseTable(baseList,vk);
    let selBases=getP5SelectedBases();
    if(!selBases.length && baseList.length){
      const fallback=new Set(defaultBaseSelection().filter(b=>baseList.includes(b)));
      const finalFallback=fallback.size?fallback:new Set(baseList.slice(0,Math.min(baseList.length,6)));
      document.querySelectorAll('#p5basebody input[type="checkbox"]').forEach(cb=>{cb.checked=finalFallback.has(cb.value);});
      selBases=getP5SelectedBases();
    }
    const rows=selBases.length?allRows.filter(r=>selBases.includes(r.base||'Sem Base')):[];
    const periods=aggByPeriod(rows,periodo).map(x=>({key:x.dt,label:x.label}));
    const xlabels=periods.map(x=>x.label);
    const ag=p5GroupAggByPeriod(rows,periodo,separado);
    const map={};ag.forEach(x=>{if(!map[x.grupo])map[x.grupo]={};map[x.grupo][x.dt]=x;});
    const grupos=p5GroupOrder(selBases,rows,separado).filter(g=>map[g]);
    P5M.forEach(({id,k,lbl,meta})=>{
      _applyChartTitlePeriod(id,periodo);
      const datasets=grupos.map((g,idx)=>{
        const col=p5BarColor(g,idx,focusBases);
        const focused=_p5IsFocusedGroup(g,focusBases);
        const arr=periods.map(p=>map[g]?.[p.key]?.[k]!=null?Number(map[g][p.key][k].toFixed(2)):null);
        return{label:g,data:arr,backgroundColor:focused?col+'d9':col+'99',borderColor:col,borderWidth:focused?2.5:1,borderRadius:3,pointBackgroundColor:col,pointBorderColor:'#ffffff',pointRadius:focused?4.5:3.5,pointHoverRadius:6,tension:.22,fill:false};
      });
      mkBarChartGrouped(id,xlabels,datasets,lbl,meta);
      const lineDatasets=datasets.map(ds=>({label:ds.label,data:ds.data,borderColor:ds.borderColor,backgroundColor:ds.borderColor,pointBackgroundColor:ds.borderColor,pointBorderColor:'#ffffff',borderWidth:ds.borderWidth>=2?4.0:3.0,pointRadius:ds.pointRadius>=4?5:4,pointHoverRadius:7,tension:.22,fill:false}));
      mkP5LineChart(id,xlabels,lineDatasets,lbl,meta,k);
    });
    // ── V98: Gráfico empilhado — 1º Deslocamento + Deslocamento até a 1ª Incidência ─────────
    (function renderP5StackedDesloc(){
      const cid='p5c-deslocfirst';
      if(CHS[cid]){try{CHS[cid].destroy();}catch(_e){} delete CHS[cid];}
      const ctx=document.getElementById(cid)?.getContext('2d'); if(!ctx) return;
      if(!window.Chart) return;
      _applyChartTitlePeriod && _applyChartTitlePeriod(cid,periodo);
      const dAgg={};
      for(const r of rows){
        const gName = separado ? `${r.base||'Sem Base'} — ${r.emp||'Sem Empresa'}` : (r.base||'Sem Base');
        if(!dAgg[gName]) dAgg[gName]={dSum:0,dCnt:0,tSum:0,tCnt:0};
        if(r.desloc!=null && !isNaN(r.desloc)){ dAgg[gName].dSum+=Number(r.desloc); dAgg[gName].dCnt++; }
        if(r.t1stloc!=null && !isNaN(r.t1stloc)){ dAgg[gName].tSum+=Number(r.t1stloc); dAgg[gName].tCnt++; }
      }
      const xs = grupos.filter(g=>dAgg[g] && (dAgg[g].dCnt>0 || dAgg[g].tCnt>0));
      const dVals = xs.map(g=>dAgg[g].dCnt>0 ? Number((dAgg[g].dSum/dAgg[g].dCnt).toFixed(2)) : null);
      const tVals = xs.map(g=>dAgg[g].tCnt>0 ? Number((dAgg[g].tSum/dAgg[g].tCnt).toFixed(2)) : null);
      const dColors=xs.map((g,i)=>p5BarColor(g,i,focusBases));
      const tColors=xs.map((g,i)=>p5BarColor(g,i+3,focusBases));
      const borderWidths = xs.map((g,i)=>_p5IsFocusedGroup(g,focusBases)?2.5:1);
      const totSeries = xs.map((_,i)=>(Number(dVals[i])||0)+(Number(tVals[i])||0));
      const _stkAxis=_dynamicBarAxisBounds(totSeries,{});
      const yMin=_stkAxis.min, yMax=_stkAxis.max;
      const totalLabelPlugin = {id:'p5StackedTotal',afterDatasetsDraw(chart){const {ctx:cx, scales:{x:xs2,y:ys2}} = chart;if(!xs2 || !ys2) return;cx.save();cx.font='700 10px DM Mono, monospace';cx.fillStyle='#333';cx.textAlign='center';cx.textBaseline='bottom';totSeries.forEach((tot,i)=>{if(!(tot>0)) return;const x=xs2.getPixelForValue(i);const y=ys2.getPixelForValue(tot)-4;cx.fillText(`${tot.toFixed(1)}m`,x,y);});cx.restore();}};
      CHS[cid]=new Chart(ctx,{type:'bar',data:{labels:xs,datasets:[
          {label:'1º Deslocamento',data:dVals,backgroundColor:dColors.map(c=>c+'cc'),borderColor:dColors,borderWidth:borderWidths,borderRadius:3,stack:'desloc'},
          {label:'Até 1ª Incidência',data:tVals,backgroundColor:tColors.map(c=>c+'99'),borderColor:tColors,borderWidth:borderWidths,borderRadius:3,stack:'desloc'}]},
        options:{responsive:true, maintainAspectRatio:true,layout:{padding:{top:24,right:10,bottom:4,left:4}},plugins:{legend:{display:true,position:'top',labels:{color:'#333',font:{size:10},boxWidth:12}},tooltip:{callbacks:{label:c=>c.raw!=null?`${c.dataset.label}: ${Number(c.raw).toFixed(2)} min`:null,footer:items=>{const idx=items?.[0]?.dataIndex;return idx!=null?`Total: ${Number(totSeries[idx]||0).toFixed(2)} min`:'';}}},datalabels:{display:true,anchor:'center',align:'center',color:'#1a1f35',font:{size:9,family:'DM Mono,monospace',weight:'700'},formatter:v=>(v!=null&&Number(v)>0)?`${Number(v).toFixed(1)}m`:null,clip:true}},scales:{x:{stacked:true, ticks:{color:'#7a82a0', font:{size:9}, maxRotation:40, autoSkip:false}, grid:{color:'#e8eaf0'}},y:{stacked:true, min:yMin, max:yMax, title:{display:true, text:'Minutos (médias por equipe)', color:'#7a82a0', font:{size:10, weight:'600'}}, ticks:{color:'#7a82a0', font:{size:9}}, grid:{color:'#eef0f8'}}}},plugins:[totalLabelPlugin]});
    })();
  }
  ['p5i','p5f','p5period','p5t','p5e','p5classe','p5v','p5var'].forEach(id=>document.getElementById(id)?.addEventListener('change',()=>p5R(true)));
  initDiasFilter('p5dias','p5diasmax',()=>p5R(true));
  initDiasFilter('p8dias','p8diasmax',p8R);

  // ── PAGE 6 — COMPOSIÇÃO DO SCORE POR BASE × EMPRESA ───────────────────────
  const SCORE_COMP = [
    {p:'pe',  raw:'efic',    label:'Eficiência',    color:'#002060', max:PM.efic},
    {p:'pu',  raw:'util',    label:'Utilização',    color:'#00a050', max:PM.util},
    {p:'pt',  raw:'tt',      label:'Task Time',     color:'#ffd421', max:PM.tt},
    {p:'pa',  raw:'ativ',    label:'Ativ/Dia',      color:'#5b9bd5', max:PM.ativ},
    {p:'pts', raw:'ts',      label:'TMR Sec',       color:'#8064a2', max:PM.ts},
    {p:'pti', raw:'ti',      label:'TMR Imp',       color:'#9bbb59', max:PM.ti},
    {p:'pl',  raw:'login',   label:'Login',         color:'#f79646', max:PM.login},
    {p:'pd',  raw:'desloc',  label:'Deslocamento',  color:'#c0504d', max:PM.desloc},
    {p:'pr',  raw:'retorno', label:'Retorno',       color:'#7f7f7f', max:PM.retorno},
  ];

  function _clearP6Charts(){
    Object.keys(CHS).filter(k=>k.startsWith('p6c-')).forEach(k=>{try{CHS[k].destroy();}catch(e){} delete CHS[k];});
  }

  function scoreCompForRows(rows){
    const teams=aggEq(rows);
    const out={raw:{}, maxHit:{}, teamCount:teams.length};
    SCORE_COMP.forEach(c=>{
      const valsPts=teams.map(t=>t[c.p]).filter(validNum);
      const valsRaw=teams.map(t=>t[c.raw]).filter(validNum);
      out[c.p]=valsPts.length?av(valsPts):0;
      out.raw[c.raw]=valsRaw.length?av(valsRaw):null;

      const maxPts=Number(c.max||0);
      const hits=valsPts.filter(v=>validNum(v) && maxPts>0 && Number(v)>=maxPts-0.0001).length;
      const pct=valsPts.length?(hits/valsPts.length*100):null;
      out.maxHit[c.p]={hits,total:valsPts.length,pct};
    });
    out.total=SCORE_COMP.reduce((s,c)=>s+(Number(out[c.p])||0),0);
    return out;
  }

  function _fmtP6Val(v,digits=1){return validNum(v)?Number(v).toFixed(digits):'—';}
  function _fmtP6Pct(v){return validNum(v)?`${Number(v).toFixed(1)}%`:'—';}
  function _fmtP6Metric(rawKey,v){
    if(!validNum(v))return '—';
    if(['efic','util','tt'].includes(rawKey))return `${Number(v).toFixed(1)}%`;
    if(rawKey==='ativ')return Number(v).toFixed(1);
    return `${Number(v).toFixed(1)} min`;
  }
  function _fmtP6MetricDiff(rawKey,v){
    if(!validNum(v))return '—';
    const s=v>0?'+':'';
    if(['efic','util','tt'].includes(rawKey))return `${s}${Number(v).toFixed(1)} p.p.`;
    if(rawKey==='ativ')return `${s}${Number(v).toFixed(1)}`;
    return `${s}${Number(v).toFixed(1)} min`;
  }
  function _p6LabelText(v){return Number(v||0).toFixed(1);}
  function _p6TextColor(datasetIndex){return [2,3,5,6,8].includes(datasetIndex)?'#1a1f35':'#ffffff';}

  function mkStackedScoreChart(id,xlabels,series,title,comboInfo){
    if(CHS[id]){CHS[id].destroy();delete CHS[id];}
    const ctx=document.getElementById(id)?.getContext('2d');if(!ctx)return;
    const totals=xlabels.map((_,i)=>SCORE_COMP.reduce((s,c)=>s+(Number(series[c.p]?.[i])||0),0));
    const xMax=totals.length?Math.max(...totals,1)*1.16:100;
    const datasets=SCORE_COMP.map(c=>({
      label:c.label,
      data:series[c.p]||[],
      backgroundColor:c.color+'cc',
      borderColor:c.color,
      borderWidth:1,
      borderRadius:3,
      stack:'score'
    }));
    CHS[id]=new Chart(ctx,{
      type:'bar',
      data:{labels:xlabels,datasets},
      options:{
        indexAxis:'y',
        responsive:true,
        maintainAspectRatio:false,
        layout:{padding:{top:8,right:54,bottom:6,left:8}},
        plugins:{
          legend:{display:true,position:'top',align:'center',labels:{color:'#333',font:{size:11},boxWidth:12,usePointStyle:true,pointStyle:'rectRounded'}},
          tooltip:{callbacks:{
            title:items=>{
              const idx=items?.[0]?.dataIndex;
              const info=comboInfo?.[idx];
              return info?`${info.base} — ${info.emp}`:'';
            },
            label:c=>{
              const meta=SCORE_COMP[c.datasetIndex];
              const idx=c.dataIndex;
              const info=comboInfo?.[idx];
              if(!meta||!info)return `${c.dataset.label}: ${_fmtP6Val(c.raw)} pts`;
              const lines=[
                `${meta.label}: ${_fmtP6Val(c.raw)} pts`,
                `Pontuação máxima: ${_fmtP6Val(meta.max)} pts`,
                `Equipes na pontuação máxima: ${info.maxHit?.[meta.p]?.hits ?? 0}/${info.maxHit?.[meta.p]?.total ?? 0} (${_fmtP6Pct(info.maxHit?.[meta.p]?.pct)})`,
                `Valor: ${_fmtP6Metric(meta.raw, info.raw?.[meta.raw])}`
              ];
              comboInfo.forEach((other,j)=>{
                if(j===idx)return;
                const otherPts=Number(series[meta.p]?.[j]||0);
                const dPts=Number(c.raw||0)-otherPts;
                const hereRaw=info.raw?.[meta.raw];
                const thereRaw=other.raw?.[meta.raw];
                const dRaw=(validNum(hereRaw)&&validNum(thereRaw))?(hereRaw-thereRaw):null;
                lines.push(`Dif. p/ ${other.base} — ${other.emp}: ${(dPts>0?'+':'')+Number(dPts).toFixed(1)} pts | valor ${_fmtP6MetricDiff(meta.raw,dRaw)}`);
              });
              return lines;
            },
            footer:items=>{
              const idx=items?.[0]?.dataIndex;
              const info=comboInfo?.[idx];
              return idx!=null?`Score: ${_fmtP6Val(totals[idx])}${info?` | Equipes: ${info.teamCount}`:''}`:'';
            }
          }},
          datalabels:{
            clip:false,
            clamp:true,
            labels:{
              segment:{
                display:ctx=>Number(ctx.dataset.data?.[ctx.dataIndex]||0)>=1.0,
                anchor:'center',align:'center',offset:0,
                color:ctx=>_p6TextColor(ctx.datasetIndex),
                font:{size:10,family:'DM Mono,monospace',weight:'700'},
                formatter:(v)=>_p6LabelText(v)
              },
              total:{
                display:ctx=>ctx.datasetIndex===SCORE_COMP.length-1,
                anchor:'end',align:'right',offset:6,clip:false,clamp:true,
                color:'#1a1f35',
                font:{size:11,family:'DM Mono,monospace',weight:'700'},
                formatter:(v,ctx)=>Number(totals[ctx.dataIndex]||0).toFixed(1)
              }
            }
          }
        },
        scales:{
          x:{stacked:true,beginAtZero:true,suggestedMax:xMax,title:{display:true,text:'Pontuação',color:'#7a82a0',font:{size:10}},ticks:{color:'#7a82a0',font:{size:10}},grid:{color:'#eef0f8'}},
          y:{stacked:true,ticks:{color:ctx=>{const lab=xlabels?.[ctx.index];const base=Array.isArray(lab)?String(lab[0]||''):String(lab||'');const norm=base.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();return norm.includes('SAO GONCALO')?'#00a050':'#1a1f35';},font:{size:10,weight:'600'}},grid:{color:'#e8eaf0'}}
        }
      }
    });
  }

  function p6R(){
    _clearP6Charts();
    const wrap=document.getElementById('p6charts');if(!wrap)return;
    const ini=document.getElementById('p6i').value||allDates[0];
    const fim=document.getElementById('p6f').value||allDates[allDates.length-1];
    const bases=getMultiValues('p6basems');
    const emps=getMultiValues('p6empms');
    const tipoEqs=getMultiValues('p6teqms');
    const eqs=getMultiValues('p6eqms');
    wrap.innerHTML='';
    if(!bases.length || !emps.length || !tipoEqs.length || !eqs.length){
      wrap.innerHTML='<div class="cc full"><h3>Selecione pelo menos uma Base, uma Empresa, um Tipo de Equipe e uma Equipe</h3></div>';
      return;
    }

    const rowsPeriodo=RAW.filter(r=>window._v133RawFilter(r)&&r.dt>=ini&&r.dt<=fim&&extraDateIncludes('p6',r.dt)&&eqs.includes(r.eq)&&_inSel(tipoEqs,r.tipo_eq||'Sem Tipo Equipe'));
    const labels=[];
    const series={};
    const comboInfo=[];
    const combos=[];
    SCORE_COMP.forEach(c=>series[c.p]=[]);

    bases.forEach(base=>{
      emps.forEach(emp=>{
        const comboRows=rowsPeriodo.filter(r=>(r.base||'Sem Base')===base && r.emp===emp);
        if(!comboRows.length)return;
        const comp=scoreCompForRows(comboRows);
        combos.push({base, emp, comp, total:Number(comp.total||0)});
      });
    });
    combos.sort((a,b)=>b.total-a.total);
    combos.forEach(({base,emp,comp})=>{
      labels.push([base, emp]);
      comboInfo.push({base, emp, raw:comp.raw, maxHit:comp.maxHit, teamCount:comp.teamCount});
      SCORE_COMP.forEach(c=>series[c.p].push(Number((comp[c.p]||0).toFixed(2))));
    });

    if(!labels.length){
      wrap.innerHTML='<div class="cc full"><h3>Sem dados para os filtros selecionados</h3></div>';
      return;
    }

    const cid='p6c-main';
    const h=Math.max(420, labels.length*82 + 150);
    const card=document.createElement('div');
    card.className='cc full p6-score-card';
    card.innerHTML=`<h3>Composição do Score por Base × Empresa</h3><div class="p6-canvas-wrap" style="height:${h}px"><canvas id="${cid}"></canvas></div>`;
    wrap.appendChild(card);
    mkStackedScoreChart(cid,labels,series,'Composição do Score por Base × Empresa',comboInfo);
  }
  ['p6i','p6f'].forEach(id=>document.getElementById(id)?.addEventListener('change',p6R));



  // ── PAGE 8 — MEDIDORES DE META ───────────────────────────────────────────
  const P8_METRICS=[
    // start = limite real de início de pontuação no ranking.
    // meta  = limite para ficar dentro da meta.
    // max   = limite para pontuação máxima.
    {k:'efic',lbl:'Eficiência',suf:'%',dec:1,dir:'up',start:80,meta:100,max:115,axis:130},
    {k:'util',lbl:'Utilização',suf:'%',dec:1,dir:'up',start:60,meta:85,max:88,axis:100},
    {k:'tt',lbl:'Task Time',suf:'%',dec:1,dir:'up',start:40,meta:50,max:65,axis:75},
    {k:'ativ',lbl:'Ativ/Equipe/Dia',suf:'',dec:1,dir:'up',start:1,meta:4.5,max:5.5,axis:6},
    {k:'ts',lbl:'TMR Secundário',suf:' min',dec:1,dir:'down',start:72,meta:40,max:35,axis:72},
    {k:'ti',lbl:'TMR Improdutivo',suf:' min',dec:1,dir:'down',start:28,meta:20,max:17,axis:28},
    {k:'login',lbl:'1º Login',suf:' min',dec:1,dir:'down',start:12,meta:8,max:7,axis:16},
    {k:'despacho',lbl:'1º Despacho',suf:' min',dec:1,dir:'down',start:21,meta:10,max:8,axis:21},
    {k:'desloc',lbl:'1º Deslocamento',suf:' min',dec:1,dir:'down',start:30,meta:25,max:20,axis:36},
    {k:'retorno',lbl:'Retorno à Base',suf:' min',dec:1,dir:'down',start:50,meta:40,max:35,axis:50},
    {k:'tml',lbl:'TML',suf:' min',dec:1,dir:'down',start:45,meta:25,max:20,axis:45}
  ];
  const P8_COLORS={fora:'#f57f17',dentro:'#2e7d32',max:'#1565c0',muted:'#e8eaf0',needle:'#1a1f35'};
  function _p8Fmt(v,m){return validNum(v)?Number(v).toFixed(m.dec)+(m.suf||''):'—';}
  function _p8Progress(v,m){
    if(!validNum(v))return 0;
    if(m.dir==='up')return Math.max(0,Math.min(100,Number(v)/Number(m.axis||m.max||1)*100));
    if(Number(v)<=Number(m.max))return 100;
    if(Number(v)>=Number(m.axis))return 0;
    return Math.max(0,Math.min(100,(Number(m.axis)-Number(v))/(Number(m.axis)-Number(m.max))*100));
  }
  function _p8ThresholdProgress(th,m){
    if(m.dir==='up')return Math.max(0,Math.min(100,Number(th)/Number(m.axis||m.max||1)*100));
    if(Number(th)<=Number(m.max))return 100;
    if(Number(th)>=Number(m.axis))return 0;
    return Math.max(0,Math.min(100,(Number(m.axis)-Number(th))/(Number(m.axis)-Number(m.max))*100));
  }
  function _p8Status(v,m){
    if(!validNum(v))return {txt:'Sem dados',cls:'nodata',color:'#7a82a0'};
    if(m.dir==='up'){
      if(Number(v)>=m.max)return {txt:'Pontuação máxima',cls:'max',color:P8_COLORS.max};
      if(Number(v)>=m.meta)return {txt:'Dentro da meta',cls:'dentro',color:P8_COLORS.dentro};
      return {txt:'Fora da meta',cls:'fora',color:P8_COLORS.fora};
    }
    if(Number(v)<=m.max)return {txt:'Pontuação máxima',cls:'max',color:P8_COLORS.max};
    if(Number(v)<=m.meta)return {txt:'Dentro da meta',cls:'dentro',color:P8_COLORS.dentro};
    return {txt:'Fora da meta',cls:'fora',color:P8_COLORS.fora};
  }
  function _p8Score(v,m){
    if(!validNum(v))return null;
    if(SC && typeof SC[m.k]==='function' && PM && validNum(PM[m.k])){
      return {pts:Math.max(0,Number(SC[m.k](v))||0),max:Number(PM[m.k]),label:'pts'};
    }
    const prog=_p8Progress(v,m);
    return {pts:prog,max:100,label:'%'};
  }
  function _p8ScoreText(v,m){
    const s=_p8Score(v,m);
    if(!s)return '—';
    if(s.label==='pts')return `${s.pts.toFixed(1)}<small>/${s.max.toFixed(1)} pts</small>`;
    return `${s.pts.toFixed(0)}<small>% meta</small>`;
  }
  function _p8Polar(cx,cy,r,pct){
    const ang=(180-(pct*180/100))*Math.PI/180;
    return {x:cx+r*Math.cos(ang), y:cy-r*Math.sin(ang)};
  }
  function _p8Arc(cx,cy,r,a,b){
    a=Math.max(0,Math.min(100,a));b=Math.max(0,Math.min(100,b));
    if(b<a){const t=a;a=b;b=t;}
    if(Math.abs(b-a)<0.001)return '';
    const p1=_p8Polar(cx,cy,r,a),p2=_p8Polar(cx,cy,r,b);
    const large=(b-a)>50?1:0;
    return `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  function _p8GaugeSvg(v,m,st){
    const pct=Math.max(0,Math.min(100,_p8Progress(v,m)));
    const metaP=_p8ThresholdProgress(m.meta,m);
    const maxP=_p8ThresholdProgress(m.max,m);
    const a1=Math.min(metaP,maxP),a2=Math.max(metaP,maxP);
    const nd=_p8Polar(60,60,36,pct);
    const glow=st?.color||P8_COLORS.muted;
    const activeColor=st?.color||P8_COLORS.muted;
    const activeArc = pct>0.001 ? `<path d="${_p8Arc(60,60,47,0,pct)}" fill="none" stroke="${activeColor}" stroke-width="10" stroke-linecap="round" opacity=".96"/>` : '';
    return `<svg class="gauge-svg" viewBox="0 0 120 78" role="img" aria-label="${m.lbl}">
      <path d="${_p8Arc(60,60,47,0,100)}" fill="none" stroke="rgba(255,255,255,.72)" stroke-width="18" stroke-linecap="round"/>
      <path d="${_p8Arc(60,60,47,0,a1)}" fill="none" stroke="rgba(245,127,23,.22)" stroke-width="14" stroke-linecap="butt"/>
      <path d="${_p8Arc(60,60,47,a1,a2)}" fill="none" stroke="rgba(46,125,50,.20)" stroke-width="14" stroke-linecap="butt"/>
      <path d="${_p8Arc(60,60,47,a2,100)}" fill="none" stroke="rgba(21,101,192,.20)" stroke-width="14" stroke-linecap="butt"/>
      <path d="${_p8Arc(60,60,35,0,100)}" fill="none" stroke="rgba(0,32,96,.08)" stroke-width="2"/>
      ${activeArc}
      <circle cx="60" cy="60" r="7" fill="${glow}" opacity=".18"/>
      <line x1="60" y1="60" x2="${nd.x.toFixed(2)}" y2="${nd.y.toFixed(2)}" stroke="${P8_COLORS.needle}" stroke-width="3.1" stroke-linecap="round"/>
      <circle cx="60" cy="60" r="5" fill="${P8_COLORS.needle}"/>
    </svg>`;
  }
  function _p8MetaText(m){
    const op=m.dir==='up'?'≥':'≤';
    return `Meta ${op} ${Number(m.meta).toFixed(m.dec)}${m.suf||''} · Máx. ${op} ${Number(m.max).toFixed(m.dec)}${m.suf||''}`;
  }
  function _p8Plain(v,m){
    return Number(v).toFixed(m.dec)+(m.suf||'');
  }
  function _p8RangeHtml(m){
    const meta=_p8Plain(m.meta,m), max=_p8Plain(m.max,m);
    if(m.dir==='up'){
      return `<div class="echarts-gauge-side-title">Intervalos</div>
        <div class="echarts-gauge-range-row"><i class="echarts-gauge-range-dot fora"></i><span>Laranja: abaixo de ${meta}</span></div>
        <div class="echarts-gauge-range-row"><i class="echarts-gauge-range-dot dentro"></i><span>Verde: de ${meta} até antes de ${max}</span></div>
        <div class="echarts-gauge-range-row"><i class="echarts-gauge-range-dot max"></i><span>Azul: a partir de ${max}</span></div>`;
    }
    return `<div class="echarts-gauge-side-title">Intervalos</div>
      <div class="echarts-gauge-range-row"><i class="echarts-gauge-range-dot fora"></i><span>Laranja: acima de ${meta}</span></div>
      <div class="echarts-gauge-range-row"><i class="echarts-gauge-range-dot dentro"></i><span>Verde: de ${max} até ${meta}</span></div>
      <div class="echarts-gauge-range-row"><i class="echarts-gauge-range-dot max"></i><span>Azul: até ${max}</span></div>`;
  }
  function _p8ScoreStartText(m){
    const v = validNum(m.start) ? m.start : m.meta;
    const comp = m.dir==='up' ? 'Acima de' : 'Abaixo de';
    return `${comp} ${_p8Plain(v,m)}`;
  }
  function _p8RuleHtml(m,v){
    const op=m.dir==='up'?'≥':'≤';
    const s=_p8Score(v,m);
    let atual='—';
    if(s){atual = s.label==='pts' ? `${s.pts.toFixed(1)} / ${s.max.toFixed(1)} pts` : `${s.pts.toFixed(0)}% da meta`;}
    return `<div class="echarts-gauge-side-title">Pontuação</div>
      <div class="echarts-gauge-rule-line">Começa a pontuar: <b>${_p8ScoreStartText(m)}</b></div>
      <div class="echarts-gauge-rule-line">Meta: <b>${op} ${_p8Plain(m.meta,m)}</b></div>
      <div class="echarts-gauge-rule-line">Pontuação máxima: <b>${op} ${_p8Plain(m.max,m)}</b></div>
      <div class="echarts-gauge-rule-line">Pontuação atual: <b>${atual}</b></div>`;
  }
  function _p8ScorePct(v,m){
    const s=_p8Score(v,m);
    if(s && validNum(s.pts) && validNum(s.max) && Number(s.max)>0){
      return Math.max(0,Math.min(100,(Number(s.pts)||0)/Number(s.max)*100));
    }
    return Math.max(0,Math.min(100,_p8Progress(v,m)));
  }
  function _p8ThresholdScorePct(th,m){
    const s=_p8Score(th,m);
    if(s && validNum(s.pts) && validNum(s.max) && Number(s.max)>0){
      return Math.max(0,Math.min(100,(Number(s.pts)||0)/Number(s.max)*100));
    }
    return Math.max(0,Math.min(100,_p8ThresholdProgress(th,m)));
  }
  function _p8GaugeOption(val,m,st){
    const pct=validNum(val)?_p8ScorePct(val,m):0;
    let metaPct=_p8ThresholdScorePct(m.meta,m);
    let maxPct=_p8ThresholdScorePct(m.max,m);
    if(maxPct<metaPct){const t=metaPct;metaPct=maxPct;maxPct=t;}
    metaPct=Math.max(2,Math.min(94,metaPct));
    maxPct=Math.max(metaPct+2,Math.min(98,maxPct));
    const detailTxt=validNum(val)?Number(val).toFixed(m.dec)+(m.suf||''):'—';
    return {
      animation:true,
      tooltip:{show:false},
      series:[{
        type:'gauge',
        startAngle:180,
        endAngle:0,
        min:0,
        max:100,
        radius:'98%',
        center:['50%','70%'],
        splitNumber:4,
        axisLine:{
          roundCap:true,
          lineStyle:{
            width:18,
            color:[[metaPct/100,P8_COLORS.fora],[maxPct/100,P8_COLORS.dentro],[1,P8_COLORS.max]]
          }
        },
        progress:{
          show:validNum(val),
          roundCap:true,
          width:18,
          itemStyle:{color:st.color||P8_COLORS.muted,shadowBlur:2,shadowColor:'rgba(0,0,0,.12)'}
        },
        pointer:{show:true,length:'62%',width:5,itemStyle:{color:P8_COLORS.needle}},
        anchor:{show:true,showAbove:true,size:11,itemStyle:{color:P8_COLORS.needle,borderColor:'rgba(255,255,255,.75)',borderWidth:3}},
        axisTick:{show:false},
        splitLine:{show:false},
        axisLabel:{show:false},
        title:{show:false},
        detail:{
          show:true,
          offsetCenter:[0,'35%'],
          formatter:detailTxt,
          color:'#10182f',
          fontFamily:'Rajdhani, sans-serif',
          fontSize:24,
          fontWeight:900
        },
        data:[{value:pct}]
      }]
    };
  }
  function p8R(skipRefresh){
    if(!skipRefresh)refreshP8Options();
    const wrap=document.getElementById('p8gauges');if(!wrap)return;
    wrap.className='echarts-gauge-grid';
    if(window._p8GaugeCharts){window._p8GaugeCharts.forEach(ch=>{try{ch.dispose();}catch(e){}});}
    window._p8GaugeCharts=[];
    const ini=document.getElementById('p8i').value||allDates[0];
    const fim=document.getElementById('p8f').value||allDates[allDates.length-1];
    const turnos=getMultiValues('p8tms');
    const emps=getMultiValues('p8ems');
    const tipos=getMultiValues('p8vms');
    const tipoEqs=getMultiValues('p8teqms');
    const bases=getMultiValues('p8basems');
    const eqs=getMultiValues('p8eqms');
    const desempenhoSel=getMultiValues('p8desems');
    const [diasMin,diasMax]=getDiasFilter('p8dias','p8diasmax');
    const rowsBase=RAW.filter(r=>window._v133RawFilter(r)&&r.dt>=ini&&r.dt<=fim&&extraDateIncludes('p8',r.dt)&&_inSel(turnos,r.turno||'')&&_inSel(emps,r.emp||'Sem Empresa')&&_inSel(tipos,r.tipo||'Sem Tipo')&&_inSel(tipoEqs,r.tipo_eq||'Sem Tipo Equipe')&&(bases.length===0?false:bases.includes(r.base||'Sem Base'))&&(eqs.length===0?false:eqs.includes(r.eq)));
    let rows=filterRowsByDiasRange(rowsBase,diasMin,diasMax);
    let teams=aggEq(rows);
    if(desempenhoSel.length){teams=teams.filter(r=>desempenhoSel.includes(desempenhoClasse(r.sc)));}
    if(!teams.length){wrap.innerHTML='<div class="cc full"><h3>Sem dados para os filtros selecionados</h3></div>';return;}

    const html=['<div class="echarts-gauge-legend"><span><i class="echarts-gauge-dot" style="background:#f57f17"></i>Fora da meta</span><span><i class="echarts-gauge-dot" style="background:#2e7d32"></i>Dentro da meta</span><span><i class="echarts-gauge-dot" style="background:#1565c0"></i>Pontuação máxima</span></div>'];
    P8_METRICS.forEach((m,idx)=>{
      const vals=teams.map(t=>t[m.k]).filter(validNum);
      const val=vals.length?av(vals):null;
      const st=_p8Status(val,m);
      html.push(`<div class="echarts-gauge-card gauge-${st.cls}">
        <div class="echarts-gauge-head">
          <div class="echarts-gauge-title">${m.lbl}</div>
          <div class="echarts-gauge-score" title="Pontuação atingida">${_p8ScoreText(val,m)}</div>
        </div>
        <div class="echarts-gauge-body">
          <div class="echarts-gauge-side">${_p8RangeHtml(m)}</div>
          <div class="echarts-gauge-main"><div class="echarts-gauge-chart" id="p8echart-${idx}"></div></div>
          <div class="echarts-gauge-side">${_p8RuleHtml(m,val)}</div>
        </div>
        <div class="echarts-gauge-bottom"><div></div><div class="echarts-gauge-status" style="color:${st.color}">${st.txt}</div></div>
      </div>`);
    });
    wrap.innerHTML=html.join('');
    if(!window.echarts){return;}
    setTimeout(()=>{
      P8_METRICS.forEach((m,idx)=>{
        const el=document.getElementById(`p8echart-${idx}`);if(!el)return;
        const vals=teams.map(t=>t[m.k]).filter(validNum);
        const val=vals.length?av(vals):null;
        const st=_p8Status(val,m);
        const ch=echarts.init(el,null,{renderer:'svg'});
        ch.setOption(_p8GaugeOption(val,m,st));
        window._p8GaugeCharts.push(ch);
      });
    },0);
  }
  ['p8i','p8f','p8t','p8e','p8v'].forEach(id=>document.getElementById(id)?.addEventListener('change',()=>p8R()));
  window.addEventListener('resize',()=>{if(window._p8GaugeCharts){window._p8GaugeCharts.forEach(ch=>{try{ch.resize();}catch(e){}});}});




  // PAGE 9 - APRESENTACAO POR EQUIPES (base visual/logica V71)
  const P9M=[
    {id:'p9c-classif', k:'classif',  lbl:'Classificacao / Score (pontos)',       meta:null},
    {id:'p9c-efic',    k:'efic',     lbl:'Eficiencia (%)',                       meta:100},
    {id:'p9c-util',    k:'util',     lbl:'Utilizacao (%)',                       meta:85},
    {id:'p9c-tt',      k:'tt',       lbl:'Task Time (%)',                        meta:50},
    {id:'p9c-ativ',    k:'ativ',     lbl:'Ativ/Equipe/Dia',                      meta:4.5},
    {id:'p9c-ts',      k:'ts',       lbl:'TMR Secundario (min)',                 meta:40},
    {id:'p9c-ti',      k:'ti',       lbl:'TMR Improdutivo (min)',                meta:20},
    {id:'p9c-login',   k:'login',    lbl:'1º Login (min)',                       meta:8},
    {id:'p9c-despacho',k:'despacho', lbl:'1º Despacho (min)',                    meta:10},
    {id:'p9c-desloc',  k:'desloc',   lbl:'1º Deslocamento (min)',                meta:25},
    {id:'p9c-retorno', k:'retorno',  lbl:'Retorno a Base (min)',                 meta:40},
    {id:'p9c-tml',     k:'tml',      lbl:'TML - Tempo Medio de Deslocamento (min)',meta:25},
    {id:'p9c-imp',     k:'imp',      lbl:'Improdutivos (Qtd)',                    meta:null},
    {id:'p9c-rei',     k:'rei',      lbl:'Reincidentes (Qtd)',                    meta:null},
    {id:'p9c-ord2',    k:'ord2',     lbl:'Ordem 2 (Qtd)',                         meta:null},
  ];
  function selectedP9Eqs(){return getMultiValues('p9eqms');}
  function _p9BaseRowsSemEquipe(){
    const ini=document.getElementById('p9i').value||allDates[0];
    const fim=document.getElementById('p9f').value||allDates[allDates.length-1];
    const turnos=getMultiValues('p9tms');
    const emps=getMultiValues('p9ems');
    const tipos=getMultiValues('p9vms');
    const tipoEqs=getMultiValues('p9teqms');
    const bases=getMultiValues('p9basems');
    return RAW.filter(r=>window._v133RawFilter(r)&&r.dt>=ini&&r.dt<=fim&&_inSel(turnos,r.turno||'')&&_inSel(emps,r.emp||'Sem Empresa')&&_inSel(tipos,r.tipo||'Sem Tipo')&&_inSel(tipoEqs,r.tipo_eq||'Sem Tipo Equipe')&&(bases.length===0?false:bases.includes(r.base||'Sem Base')));
  }
  function refreshP9Options(){
    const atuais=selectedP9Eqs();
    const desempenhoSel=getMultiValues('p9desems');
    const [diasMin,diasMax]=getDiasFilter('p9dias','p9diasmax');
    const baseSemEquipe=_p9BaseRowsSemEquipe();
    let baseRows=filterRowsByDiasRange(baseSemEquipe,diasMin,diasMax);
    // Na página Apresentação o objetivo é exibir os gráficos. Se o filtro de dias zerar
    // o recorte semanal/diário, usamos o recorte base como fallback, como ocorria na V71.
    if(!baseRows.length && baseSemEquipe.length){baseRows=baseSemEquipe;}
    if(desempenhoSel.length && desempenhoSel.length<DESEMPENHO_OPTS.length){
      const eqOk=new Set(aggEq(baseRows).filter(r=>desempenhoSel.includes(desempenhoClasse(r.sc))).map(r=>r.eq));
      baseRows=baseRows.filter(r=>eqOk.has(r.eq));
    }
    const eqs=[...new Set(baseRows.map(r=>r.eq))].sort();
    const root=document.getElementById('p9eqms');
    const manter=(root&&root.dataset.initialized==='1'&&atuais.length)?atuais.filter(e=>eqs.includes(e)):eqs;
    setMultiOptions('p9eqms',eqs,manter.length?manter:eqs,p9R);
  }

function mkP9TrendChart(id,xlabels,values,yLbl,metaVal,metricKey){
  if(CHS[id]){CHS[id].destroy();delete CHS[id];}
  const ctx=document.getElementById(id)?.getContext('2d');if(!ctx)return;
  if(!window.Chart){
    _drawFallbackLine(id,xlabels,[{label:yLbl,data:values}],yLbl,metaVal);
    return;
  }

  const nums=(values||[]).map(v=>v==null||isNaN(v)?null:Number(v));
  const validIdx=nums.map((v,i)=>v==null?null:i).filter(i=>i!=null);
  const lastIdx=validIdx.length?validIdx[validIdx.length-1]:-1;
  const firstIdx=validIdx.length?validIdx[0]:-1;
  const lastVal=lastIdx>=0?nums[lastIdx]:null;
  const firstVal=firstIdx>=0?nums[firstIdx]:null;
  const totalVar=(firstVal!=null&&lastVal!=null&&Math.abs(firstVal)>0.0001)
    ?((lastVal-firstVal)/Math.abs(firstVal))*100:null;

  _setMetaLegend(id,false);
  _setVariationBadge(id,totalVar!=null,totalVar,metricKey);

  const annots={};
  if(metaVal!=null&&!isNaN(metaVal)){
    annots.meta={
      type:'line',
      yMin:Number(metaVal),yMax:Number(metaVal),
      borderColor:'#596273',
      borderWidth:1,
      borderDash:[5,4],
      label:{
        display:true,
        content:`meta ${metaVal}`,
        position:'end',
        color:'#596273',
        backgroundColor:'rgba(255,255,255,.9)',
        borderWidth:0,
        font:{size:8,family:'Consolas,monospace',weight:'500'},
        yAdjust:-7
      }
    };
  }

  const all=nums.filter(v=>v!=null);
  if(metaVal!=null&&!isNaN(metaVal))all.push(Number(metaVal));
  const bounds=_dynamicBarAxisBounds(all,{includeZero:false});

  CHS[id]=new Chart(ctx,{
    type:'line',
    data:{
      labels:xlabels,
      datasets:[{
        label:yLbl,
        data:nums,
        borderColor:'#315B73',
        backgroundColor:'rgba(49,91,115,.08)',
        fill:true,
        tension:.28,
        borderWidth:2,
        pointRadius:(c)=>c.dataIndex===lastIdx?4:2,
        pointHoverRadius:5,
        pointBackgroundColor:'#FFFFFF',
        pointBorderColor:'#315B73',
        pointBorderWidth:2,
        spanGaps:true
      }]
    },
    options:{
      responsive:true,
      maintainAspectRatio:false,
      animation:{duration:220},
      interaction:{mode:'index',intersect:false},
      layout:{padding:{top:13,right:22,left:2,bottom:0}},
      plugins:{
        legend:{display:false},
        tooltip:{
          backgroundColor:'#171A20',
          borderColor:'#171A20',
          titleFont:{size:10},
          bodyFont:{size:10},
          callbacks:{
            label:c=>c.raw!=null?`${yLbl}: ${_fmtDataLabel(c.raw,yLbl,metricKey)}`:null
          }
        },
        datalabels:{
          display:c=>{
            const v=c&&c.dataset&&c.dataset.data ? c.dataset.data[c.dataIndex] : null;
            return v!==null && v!==undefined && Number.isFinite(Number(v));
          },
          anchor:'end',
          align:'top',
          offset:3,
          color:'#315B73',
          font:{size:9,family:'Consolas,monospace',weight:'700'},
          formatter:v=>_fmtDataLabel(v,yLbl,metricKey),
          clamp:true,
          clip:false
        },
        annotation:{annotations:annots}
      },
      scales:{
        x:{
          grid:{display:false},
          border:{color:'#DFE3E8'},
          ticks:{
            color:'#778091',
            font:{size:8},
            maxRotation:0,
            autoSkip:true,
            callback:function(value,index){
              const raw=this.getLabelForValue(value);
              if(Array.isArray(raw)){
                const wk=String(raw[0]||'').replace(/Semana/i,'S').replace(/ª|º/g,'').trim();
                const mon=String(raw[1]||'').slice(0,3).toLowerCase();
                return `${wk}/${mon}`;
              }
              return raw;
            }
          }
        },
        y:{
          min:bounds.min,
          suggestedMax:bounds.max,
          beginAtZero:false,
          border:{display:false},
          grid:{color:'#E8EBEF',lineWidth:1},
          ticks:{color:'#778091',font:{size:8},maxTicksLimit:5},
          title:{display:false}
        }
      }
    }
  });
}

  function p9R(){
    refreshP9Options();
    const periodo=document.getElementById('p9period')?.value||'semana';
    const desempenhoSel=getMultiValues('p9desems');
    const [diasMin,diasMax]=getDiasFilter('p9dias','p9diasmax');
    const baseSemEquipe=_p9BaseRowsSemEquipe();
    let rows=filterRowsByDiasRange(baseSemEquipe,diasMin,diasMax);
    if(!rows.length && baseSemEquipe.length){rows=baseSemEquipe;}
    const eqs=selectedP9Eqs();
    // Diferente da página Por Equipes operacional, aqui seleção vazia não deve zerar todos os gráficos.
    // Se o multiselect estiver vazio, a Apresentação mostra todas as equipes disponíveis no recorte.
    if(eqs.length){rows=rows.filter(r=>eqs.includes(r.eq));}
    if(desempenhoSel.length && desempenhoSel.length<DESEMPENHO_OPTS.length){
      const eqOk=new Set(aggEq(rows).filter(r=>desempenhoSel.includes(desempenhoClasse(r.sc))).map(r=>r.eq));
      rows=rows.filter(r=>eqOk.has(r.eq));
    }
    const byPeriod=aggByPeriod(rows,periodo);
    const xlabels=byPeriod.map(x=>x.label);
    P9M.forEach(({id,k,lbl,meta})=>{
      _applyChartTitlePeriod(id,periodo);
      _setMetaLegend(id, meta!=null);
      const values=byPeriod.map(x=>x[k]!=null?Number(Number(x[k]).toFixed(2)):null);
      const showBarVariation = (periodo==='mes');
      if(periodo==='semana'||periodo==='dia'){
        mkP9TrendChart(id,xlabels,values,lbl,meta,k);
      }else{
        mkBarChart(id,xlabels,values,lbl,meta,null,k,true,showBarVariation);
      }
      if(!showBarVariation){
        const validVals=values.filter(v=>v!=null&&!isNaN(v));
        const firstVal=validVals.length?Number(validVals[0]):null;
        const lastVal=validVals.length?Number(validVals[validVals.length-1]):null;
        const totalVar=(firstVal!=null&&lastVal!=null&&Math.abs(firstVal)>0.0001)?((lastVal-firstVal)/Math.abs(firstVal)*100):null;
        _setVariationBadge(id,totalVar!=null,totalVar,k);
      }
    });
  }
  
  ['p9i','p9f','p9period','p9t','p9e','p9v'].forEach(id=>document.getElementById(id)?.addEventListener('change',p9R));
  initDiasFilter('p9dias','p9diasmax',p9R);


  // ── PAGE 10 — TABELA VARIÁVEIS POR PERÍODO ───────────────────────────────
  function _p10BaseRowsSemEquipe(){
    const ini=document.getElementById('p10i')?.value||allDates[0];
    const fim=document.getElementById('p10f')?.value||allDates[allDates.length-1];
    const turnos=getMultiValues('p10tms');
    const emps=getMultiValues('p10ems');
    const tipos=getMultiValues('p10vms');
    const tipoEqs=getMultiValues('p10teqms');
    const bases=getMultiValues('p10basems');
    return RAW.filter(r=>window._v133RawFilter(r)&&r.dt>=ini&&r.dt<=fim&&_inSel(turnos,r.turno||'')&&_inSel(emps,r.emp||'Sem Empresa')&&_inSel(tipos,r.tipo||'Sem Tipo')&&_inSel(tipoEqs,r.tipo_eq||'Sem Tipo Equipe')&&(bases.length===0?false:bases.includes(r.base||'Sem Base')));
  }
  function selectedP10Eqs(){return getMultiValues('p10eqms');}
  function refreshP10Options(){
    const atuais=selectedP10Eqs();
    const desempenhoSel=getMultiValues('p10desems');
    const [diasMin,diasMax]=getDiasFilter('p10dias','p10diasmax');
    let rows=filterRowsByDiasRange(_p10BaseRowsSemEquipe(),diasMin,diasMax);
    if(desempenhoSel.length && desempenhoSel.length<DESEMPENHO_OPTS.length){
      const eqOk=new Set(aggEq(rows).filter(r=>desempenhoSel.includes(desempenhoClasse(r.sc))).map(r=>r.eq));
      rows=rows.filter(r=>eqOk.has(r.eq));
    }
    const eqs=[...new Set(rows.map(r=>r.eq))].sort();
    const root=document.getElementById('p10eqms');
    const jaIni=(root&&root.dataset.initialized==='1');
    const manter=jaIni?atuais.filter(e=>eqs.includes(e)):eqs;
    setMultiOptions('p10eqms',eqs,jaIni?manter:eqs,p10R);
  }
  function _p10MetricPoints(periodRow,k){
    if(!periodRow)return null;
    if(k==='classif')return validNum(periodRow.classif)?Number(periodRow.classif):null;
    if(['imp','rei','ord2','despacho','tml'].includes(k))return null;
    const p=pointsFromMetrics(periodRow);
    return validNum(p[k])?Number(p[k]):null;
  }
  function _p10FmtPts(v){return validNum(v)?Number(v).toFixed(1):'—';}
  function _p10DeltaPts(a,b){
    if(!validNum(a)||!validNum(b))return {txt:'—',cls:'var-neutral'};
    const d=Number(b)-Number(a);
    const cls=Math.abs(d)<0.05?'var-neutral':(d>0?'var-good':'var-bad');
    return {txt:(d>0?'+':'')+d.toFixed(1)+' pts',cls};
  }

  function p10ToggleCompactMax(){
    const card=document.getElementById('p10CompactCard')||document.querySelector('.p10-compact-card');
    if(!card)return;
    const opened=card.classList.toggle('p10-maximized');
    document.body.classList.toggle('p10-max-open',opened);
    const btn=[...card.querySelectorAll('.p10-mini-btn')].find(b=>(b.textContent||'').toLowerCase().includes('max')||(b.textContent||'').toLowerCase().includes('rest'));
    if(btn)btn.textContent=opened?'Restaurar':'Maximizar';
  }
  function p10ToggleCompactPrint(){
    const card=document.getElementById('p10CompactCard')||document.querySelector('.p10-compact-card');
    if(!card)return;
    const on=card.classList.toggle('p10-print-mode');
    document.body.classList.toggle('p10-print-only',on);
    const btn=[...card.querySelectorAll('.p10-mini-btn')].find(b=>(b.textContent||'').toLowerCase().includes('print')||(b.textContent||'').toLowerCase().includes('normal'));
    if(btn)btn.textContent=on?'Modo normal':'Modo print';
  }
  document.addEventListener('keydown',ev=>{
    if(ev.key==='Escape'){
      const card=document.getElementById('p10CompactCard')||document.querySelector('.p10-compact-card');
      if(card&&card.classList.contains('p10-maximized'))p10ToggleCompactMax();
    }
  });

  function p10R(){
    refreshP10Options();
    const periodo=document.getElementById('p10period')?.value||'semana';
    const eqs=selectedP10Eqs();
    const desempenhoSel=getMultiValues('p10desems');
    const [diasMin,diasMax]=getDiasFilter('p10dias','p10diasmax');
    let rows=filterRowsByDiasRange(_p10BaseRowsSemEquipe(),diasMin,diasMax);
    if(eqs.length){rows=rows.filter(r=>eqs.includes(r.eq));}else{rows=[];}
    if(desempenhoSel.length && desempenhoSel.length<DESEMPENHO_OPTS.length){
      const eqOk=new Set(aggEq(rows).filter(r=>desempenhoSel.includes(desempenhoClasse(r.sc))).map(r=>r.eq));
      rows=rows.filter(r=>eqOk.has(r.eq));
    }
    const box=document.getElementById('p10TableBox');
    if(!box)return;
    const periodRows=aggByPeriod(rows,periodo);
    if(!periodRows.length){box.innerHTML='<div class="p10-note">Sem dados para montar a tabela no recorte selecionado.</div>';const cb=document.getElementById('p10CompactTableBox');if(cb)cb.innerHTML='<div class="p10-note">Sem dados para montar a tabela compacta no recorte selecionado.</div>';return;}
    const indicadoresSelecionados=getMultiValues('p10indicms');
    const metrics=P2M.map(m=>({k:m.k,lbl:m.lbl})).filter(m=>!indicadoresSelecionados.length || indicadoresSelecionados.includes(m.lbl));
    if(!metrics.length){box.innerHTML='<div class="p10-note">Nenhum indicador selecionado para exibir na tabela.</div>';const cb=document.getElementById('p10CompactTableBox');if(cb)cb.innerHTML='<div class="p10-note">Nenhum indicador selecionado para exibir na tabela compacta.</div>';return;}
    const lblPeriod=p=>Array.isArray(p.label)?p.label.join(' '):p.label;
    let head='<tr><th>Variável</th><th>Linha</th>';
    periodRows.forEach((p,i)=>{head+=`<th>${lblPeriod(p)}</th>`;if(i<periodRows.length-1)head+='<th class="col-var">Alteração</th>';});
    if(periodRows.length>1)head+='<th class="col-var">Alteração início → fim</th>';
    head+='</tr>';
    let body='';
    metrics.forEach(meta=>{
      const valorKey=['imp','rei','ord2'].includes(meta.k)?(meta.k+'_total'):meta.k;
      const vals=periodRows.map(p=>p[valorKey]);
      const pts=periodRows.map(p=>_p10MetricPoints(p,meta.k));
      body+=`<tr><td rowspan="2">${meta.lbl}</td><td>Valor</td>`;
      vals.forEach((v,i)=>{
        body+=`<td class="${_goalClass(meta.k,v)}">${_fmtTableVal(meta.k,v,meta.lbl)}</td>`;
        if(i<vals.length-1){const pct=_variationPct(v,vals[i+1]);body+=`<td class="col-var ${_variationClass(meta.k,pct)}">${_variationTxt(pct)}</td>`;}
      });
      if(vals.length>1){const pctTot=_variationPct(vals[0],vals[vals.length-1]);body+=`<td class="col-var ${_variationClass(meta.k,pctTot)}">${_variationTxt(pctTot)}</td>`;}
      body+='</tr>';
      body+=`<tr class="p10-points-row"><td>Pontuação</td>`;
      pts.forEach((v,i)=>{
        body+=`<td class="goal-neutral">${_p10FmtPts(v)}</td>`;
        if(i<pts.length-1){const d=_p10DeltaPts(v,pts[i+1]);body+=`<td class="col-var ${d.cls}">${d.txt}</td>`;}
      });
      if(pts.length>1){const d=_p10DeltaPts(pts[0],pts[pts.length-1]);body+=`<td class="col-var ${d.cls}">${d.txt}</td>`;}
      body+='</tr>';
    });
    const legend='<div class="p10-legend"><b>Meta</b><span class="meta-dot fora"></span><span>Fora</span><span class="meta-dot prox"></span><span>Próximo</span><span class="meta-dot dentro"></span><span>Dentro</span></div>';
    box.innerHTML=`${legend}<div class="p10-table-wrap"><table class="p10-table"><thead>${head}</thead><tbody>${body}</tbody></table></div><div class="p10-note">Cada variável aparece em duas linhas: valor do indicador e pontuação correspondente. As colunas de alteração do valor seguem a direção correta do indicador; as colunas de alteração da pontuação mostram diferença em pontos.</div>`;

    const compactBox=document.getElementById('p10CompactTableBox');
    if(compactBox){
      let head2='<tr><th class="p10-var-head">Variável</th><th class="p10-line-head">L</th>';
      periodRows.forEach(p=>{head2+=`<th>${lblPeriod(p)}</th>`;});
      head2+='</tr>';
      let body2='';
      metrics.forEach(meta=>{
        const valorKey=['imp','rei','ord2'].includes(meta.k)?(meta.k+'_total'):meta.k;
        const vals=periodRows.map(p=>p[valorKey]);
        const pts=periodRows.map(p=>_p10MetricPoints(p,meta.k));
        body2+=`<tr><td class="p10-var-cell" rowspan="2">${meta.lbl}</td><td class="p10-line-cell" title="Valor">V</td>`;
        vals.forEach(v=>{
          body2+=`<td class="${_goalClass(meta.k,v)}">${_fmtTableVal(meta.k,v,meta.lbl)}</td>`;
        });
        body2+='</tr>';
        body2+=`<tr class="p10-compact-points-row"><td class="p10-line-cell" title="Pontuação">P</td>`;
        pts.forEach(v=>{
          body2+=`<td class="goal-neutral">${meta.k==='classif'?'—':_p10FmtPts(v)}</td>`;
        });
        body2+='</tr>';
      });
      compactBox.innerHTML=`${legend}<div class="p10-compact-wrap"><table class="p10-compact-table"><thead>${head2}</thead><tbody>${body2}</tbody></table></div><div class="p10-note">Tabela compacta com valor (V) e pontuação (P), sem colunas de alteração. A coluna L foi mantida estreita apenas para separar as duas linhas de cada variável.</div>`;
    }
  }
  ['p10i','p10f','p10period'].forEach(id=>document.getElementById(id)?.addEventListener('change',p10R));
  initDiasFilter('p10dias','p10diasmax',p10R);


  // ═══════════════════════════════════════════════════════════════════
  // PAGE 11 — FEEDBACK OPERACIONAL (V113)
  // ═══════════════════════════════════════════════════════════════════
  const FB_OP={efic:100,util:85,ativ:4.5,tt:50,ts:40,ti:20,login:8,desloc:25,retorno:40};
  const FB_MAX={efic:115,util:88,ativ:5.5,tt:65,ts:45,ti:17,login:7,desloc:20,retorno:35};
  const FB_ZERO={efic:80,util:60,ativ:1,tt:40,ts:72,ti:28,login:12,desloc:30,retorno:50};
  const FB_PTS={efic:11.7,util:11.2,ativ:16.5,tt:23.33,ts:18.41,ti:13.75,login:13.6,desloc:13.6,retorno:7.5};
  const FB_INV=new Set(['ts','ti','login','desloc','retorno']);
  const FB_LBL={efic:'Eficiência',util:'Utilização',ativ:'Atividades / Dia',tt:'Task Time',ts:'TMR Secundário',ti:'TMR Improdutivo',login:'Login',desloc:'Deslocamento',retorno:'Retorno a Base'};
  const FB_UNIT={efic:'%',util:'%',ativ:'',tt:'%',ts:'min',ti:'min',login:'min',desloc:'min',retorno:'min',tml:'min',despacho:'min'};
  const FB_KEYS=['efic','util','ativ','tt','ts','ti','login','desloc','retorno'];
  const FB_CLASS_LBL={otima:'Ótima',boa:'Boa',ruim:'Mediana',mruim:'Ruim',pessima:'Muito Ruim'};

  function fbClassify(k,v){
    if(v==null||isNaN(v))return null;
    const op=FB_OP[k],max=FB_MAX[k],zero=FB_ZERO[k];
    const spread=Math.abs(zero-max);
    if(FB_INV.has(k)){
      if(v<=max)return 'otima';
      if(v<=op)return 'boa';
      if(v<zero)return 'ruim';
      if(v<=zero+spread)return 'mruim';
      return 'pessima';
    }else{
      if(v>=max)return 'otima';
      if(v>=op)return 'boa';
      if(v>zero)return 'ruim';
      if(v>=Math.max(0,zero-spread))return 'mruim';
      return 'pessima';
    }
  }
  function fbFmt(v,k){
    if(v==null||isNaN(v))return '—';
    const u=FB_UNIT[k]||'';
    const d=(k==='ativ')?1:1;
    return v.toFixed(d).replace('.',',')+(u?(' '+u):'');
  }
  function fbFmtPts(v){return (v==null||isNaN(v))?'—':v.toFixed(2).replace('.',',');}
  function _p11FmtDt(s){const m=String(s||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?`${m[3]}/${m[2]}/${m[1]}`:s;}

  function _p11DateRange(){
    let ini=document.getElementById('p11i')?.value||allDates[0];
    let fim=document.getElementById('p11f')?.value||allDates[allDates.length-1];
    // Evita recorte vazio quando o usuário deixa início maior que fim.
    if(ini&&fim&&ini>fim){const tmp=ini;ini=fim;fim=tmp;}
    return [ini,fim];
  }
  function _p11Rows(){
    const [ini,fim]=_p11DateRange();
    const turnos=getMultiValues('p11tms');
    const emps=getMultiValues('p11ems');
    const tipoEqs=getMultiValues('p11teqms');
    const bases=getMultiValues('p11basems');
    return RAW.filter(r=>window._v133RawFilter(r)&&r.dt>=ini&&r.dt<=fim
      &&_inSel(turnos,r.turno||'')
      &&_inSel(emps,r.emp||'Sem Empresa')
      &&_inSel(tipoEqs,r.tipo_eq||'Sem Tipo Equipe')
      &&_inSel(bases,r.base||'Sem Base'));
  }
  function refreshP11Options(){
    const rows=_p11Rows();
    const eqs=[...new Set(rows.map(r=>r.eq))].sort();
    const root=document.getElementById('p11eqms');
    const jaIni=(root&&root.dataset.initialized==='1');
    const atuais=getMultiValues('p11eqms');
    const manter=jaIni?atuais.filter(e=>eqs.includes(e)):eqs;
    setMultiOptions('p11eqms',eqs,jaIni?manter:eqs,p11R);
  }
  function _p11PeerMetrics(allRows,tgt){
    if(!tgt)return {};
    const peers=allRows.filter(r=>r.eq!==tgt.eq&&r.emp===tgt.emp&&r.turno===tgt.turno);
    if(!peers.length)return {};
    const agg=emptyAgg({});
    peers.forEach(r=>pushAgg(agg,r));
    return metricFromAgg(agg);
  }
  function _p11SeverityCount(rows,key,thr,mult){
    let total=0,severe=0,worst=null;
    rows.forEach(r=>{
      const v=r[key];
      if(v==null||isNaN(v))return;
      if(worst==null||v>worst)worst=v;
      if(v>thr){total++;if(v>=thr*mult)severe++;}
    });
    return {total,severe,worst};
  }
  function _p11RecPill(n,d){const p=d>0?n/d*100:0;if(n===0)return ['sem','Sem desvios'];if(p<=15)return ['pont','Pontual'];if(p<=35)return ['rec','Recorrente'];return ['sist','Sistemático'];}
  function _p11SevPill(n){if(n===0)return ['ref','Baixa'];if(n<=2)return ['mruim','Média'];return ['pessima','Alta'];}
  // Coleta desvios reais da Timeline (TL_DATA + tlBars) por equipe e janela de datas.
  // Retorna, por atividade, total de ocorrências, dias com desvio, qtd graves e pior valor.
  function _p11TLDesvios(eq,ini,fim){
    const empty=()=>({total:0,dDes:new Set(),grave:0,pior:null});
    const out={diasTrab:new Set(),pl:empty(),de:empty(),rp:empty(),in:empty(),al:empty(),rb:empty()};
    if(typeof TL_DATA==='undefined'||typeof tlBars!=='function')return out;
    const recs=TL_DATA.filter(r=>r.eq===eq&&r.dt>=ini&&r.dt<=fim);
    recs.forEach(r=>{
      out.diasTrab.add(r.dt);
      let bars;try{bars=tlBars(r);}catch(_e){return;}
      (bars||[]).forEach(b=>{
        let cat,sev;
        switch(b.tp){
          case 'Plataforma':         cat=out.pl; sev=50;  break;
          case 'Deslocamento':       cat=out.de; sev=50;  break;
          case 'Reparo':
          case 'Reparo Improdutivo': cat=out.rp; sev=120; break;
          case 'Intervalo':          cat=out.in; sev=25;  break;
          case 'Almoço':             cat=out.al; sev=140; break;
          case 'Retorno a Base':     cat=out.rb; sev=80;  break;
          default: return;
        }
        cat.total++;
        const v=(b.tp==='Retorno a Base'&&b.rv!=null)?b.rv:b.dur;
        if(cat.pior==null||v>cat.pior)cat.pior=v;
        if(b.bd){
          cat.dDes.add(r.dt);
          if(v>=sev)cat.grave++;
        }
      });
    });
    return out;
  }


  function _p11RelModo(){
    return document.getElementById('p11rel')?.value || 'gestao';
  }
  const FB_SUP_LBL={efic:'Eficiência',util:'Utilização',ativ:'Atividades / Dia',tt:'Task Time',ts:'TMR Secundário',ti:'TMR Improdutivo',login:'1º Login',desloc:'1º Deslocamento',retorno:'Retorno à Base'};
  const FB_SUP_TXT={
    login:'realizar login em até <b>6 minutos após a abertura do turno</b>. Exemplo: turno das 6h = login até 6h06.',
    desloc:'realizar a saída da base em até <b>20 minutos após a abertura do turno</b>, garantindo mais tempo disponível para atividades em campo.',
    efic:'realizar cada atividade dentro do tempo esperado para o tipo de serviço, mantendo a qualidade e evitando demora excessiva na execução.',
    util:'manter a equipe em deslocamento ou reparo durante o máximo de tempo possível no turno, evitando demora para sair da base, tempo ocioso entre incidências, intervalo de almoço acima de 60 minutos e retorno à base antecipado.',
    ativ:'aproveitar melhor o turno com o máximo de atividades possíveis, a partir de saída rápida da base, deslocamentos curtos, reparos eficientes, pouco tempo parado entre incidências, almoço no horário correto e retorno à base somente próximo ao fim do turno.',
    ti:'fechar atividades improdutivas o mais rápido possível após confirmar que não há serviço produtivo a executar.',
    tt:'reduzir deslocamentos longos e tempo ocioso entre incidências, aumentando a proporção do turno dedicada a reparos, sem aumentar artificialmente o tempo de execução.',
    ts:'reduzir o tempo entre a liberação de uma atividade e o início do próximo deslocamento, evitando perda de tempo entre uma incidência e outra.',
    retorno:'controlar melhor o intervalo e o fim do turno. A equipe deve tirar o intervalo entre a <b>4ª e a 6ª hora de trabalho</b> e retornar à base em até <b>40 minutos</b>, preferencialmente apenas quando faltarem no máximo <b>30 minutos</b> para o término do turno.'
  };
  function _p11FocusSupervisao(eqM,pp,tmlCls,tmlV,despCls,despV,tlD,diasTrab){
    const out=[];
    const add=(k)=>{
      if(!FB_SUP_TXT[k])return;
      out.push('Melhorar <b>'+FB_SUP_LBL[k]+'</b>'+(eqM&&eqM[k]!=null?' (atual '+fbFmt(eqM[k],k)+')':'')+' — '+FB_SUP_TXT[k]);
    };
    FB_KEYS.forEach(k=>{
      const c=fbClassify(k,eqM[k]);
      const p=validNum(pp[k])?pp[k]:0;
      const perdido=FB_PTS[k]-p;
      if(c==='pessima'||c==='mruim'||(c==='ruim'&&perdido>=1))add(k);
    });
    if(despCls&&despCls!=='boa'&&despCls!=='otima'){
      out.push('Melhorar <b>1º Despacho</b>'+(despV!=null?' (atual '+fbFmt(despV,'despacho')+')':'')+' — reduzir o tempo de despacho para que a OS chegue mais cedo à equipe e o início do atendimento não seja atrasado.');
    }
    if(tmlCls&&tmlCls!=='boa'&&tmlCls!=='otima'){
      out.push('Melhorar <b>TML</b>'+(tmlV!=null?' (atual '+fbFmt(tmlV,'tml')+')':'')+' — reduzir o tempo entre uma OS e outra, evitando perda operacional entre incidências e ajudando Eficiência, Utilização e Task Time.');
    }
    if(tlD&&tlD.rp&&tlD.rp.total>0){
      out.push('Manter o foco em <b>reparos durante o turno</b> — a equipe executou <b>'+tlD.rp.total+' reparo(s)</b> em '+diasTrab+' dia(s) trabalhado(s), média de '+(tlD.rp.total/Math.max(1,diasTrab)).toFixed(1).replace('.',',')+' por dia.');
    }
    if(out.length===0){
      out.push('Manter a disciplina operacional do turno: login no início da jornada, saída rápida da base, deslocamentos curtos, intervalo no horário correto e retorno à base apenas próximo ao fim do turno.');
    }
    return out;
  }

  function _p11FbCard(eq, rows, allRowsForPeers, modo){
    // Agregação da equipe
    const agg=emptyAgg({eq,_d:new Set()});
    rows.forEach(r=>{pushAgg(agg,r);agg._d.add(r.dt);});
    const eqM=metricFromAgg(agg);
    const sample=rows[0]||{};
    const peerM=_p11PeerMetrics(allRowsForPeers,sample);
    const dias=agg._d.size;

    // Pontuação por indicador
    const pp=pointsFromMetrics(eqM);
    let total=0, maxTotal=0, lost=0;
    FB_KEYS.forEach(k=>{
      const p=pp[k];
      if(validNum(p))total+=p;
      maxTotal+=FB_PTS[k];
      lost+=(FB_PTS[k]-(validNum(p)?p:0));
    });
    const pctMax=maxTotal>0?(total/maxTotal*100):0;
    const pctLost=maxTotal>0?(lost/maxTotal*100):0;

    // Classificação geral
    const cls=FB_KEYS.map(k=>fbClassify(k,eqM[k])).filter(c=>c);
    const nP=cls.filter(c=>c==='pessima').length;
    const nM=cls.filter(c=>c==='mruim').length;
    const nR=cls.filter(c=>c==='ruim').length;
    const nB=cls.filter(c=>c==='boa').length;
    const nO=cls.filter(c=>c==='otima').length;
    let geral='Dentro do Esperado',geralCls='boa';
    if(nP>=2){geral='Crítico';geralCls='pessima';}
    else if(nP>=1||nM>=2){geral='Requer Atenção';geralCls='mruim';}
    else if(nR>=3){geral='Abaixo do Esperado';geralCls='ruim';}
    else if(nO>=5){geral='Excelente';geralCls='otima';}

    // Linhas da tabela de pontuação
    let rowsHtml='';
    FB_KEYS.forEach(k=>{
      const v=eqM[k], pv=peerM[k], c=fbClassify(k,v);
      const p=pp[k], pmax=FB_PTS[k];
      const pct=pmax>0?Math.max(0,Math.min(100,((validNum(p)?p:0)/pmax)*100)):0;
      const barB=c==='otima'?'b1':c==='boa'?'b2':c==='ruim'?'b3':c==='mruim'?'b4':'b5';
      const u=FB_UNIT[k]||'';
      const metaStr=FB_INV.has(k)?('≤ '+FB_MAX[k]+(u?(' '+u):'')):('≥ '+FB_MAX[k]+(u?u:''));
      const notCap=pmax-(validNum(p)?p:0);
      rowsHtml+='<tr>'+
        '<td class="ind">'+FB_LBL[k]+'</td>'+
        '<td class="c val">'+metaStr+'</td>'+
        '<td class="c val">'+fbFmt(pv,k)+'</td>'+
        '<td class="c val">'+fbFmt(v,k)+'</td>'+
        '<td class="c"><span class="fb-pill fb-'+(c||'ref')+'">'+(FB_CLASS_LBL[c]||'—')+'</span></td>'+
        '<td class="r"><span class="fb-bar '+barB+'"><i style="width:'+pct.toFixed(0)+'%"></i></span><span class="val">'+fbFmtPts(p)+' / '+pmax.toFixed(2).replace('.',',')+'</span></td>'+
        '<td class="r val" style="color:#a04a00">−'+fbFmtPts(notCap)+'</td>'+
      '</tr>';
    });

    // Indicadores de referência
    const tmlV=eqM.tml, despV=eqM.despacho;
    let tmlCls=null;
    if(tmlV!=null){
      if(tmlV<=20)tmlCls='otima';
      else if(tmlV<=25)tmlCls='boa';
      else if(tmlV<30)tmlCls='ruim';
      else if(tmlV<=40)tmlCls='mruim';
      else tmlCls='pessima';
    }
    let despCls=null;
    if(despV!=null){
      if(despV<=7)despCls='otima';
      else if(despV<=10)despCls='boa';
      else if(despV<15)despCls='ruim';
      else if(despV<=20)despCls='mruim';
      else despCls='pessima';
    }

    // Severidade de desvios — TIMELINE-based (TL_DATA + tlBars)
    const [_tlIni,_tlFim]=_p11DateRange();
    const tlD=_p11TLDesvios(eq,_tlIni,_tlFim);
    const diasTrab=tlD.diasTrab.size||dias;

    function desvRowTL(lbl,limStr,c,diasT){
      const dDes=c.dDes.size;
      const [rc,rt]=_p11RecPill(dDes,diasT);
      const [sc,st]=_p11SevPill(c.grave);
      return '<tr>'+
        '<td class="ind">'+lbl+'</td>'+
        '<td class="c val">'+limStr+'</td>'+
        '<td class="c val">'+c.total+'</td>'+
        '<td class="c val">'+dDes+' de '+diasT+'</td>'+
        '<td class="c val" style="color:'+(c.grave>0?'var(--fb-pessima)':'inherit')+';font-weight:'+(c.grave>0?700:400)+'">'+c.grave+'</td>'+
        '<td class="c val">'+(c.pior!=null?c.pior.toFixed(1).replace('.',',')+' min':'—')+'</td>'+
        '<td class="c"><span class="fb-pill fb-'+rc+'">'+rt+'</span></td>'+
        '<td class="c"><span class="fb-pill fb-'+sc+'">'+st+'</span></td>'+
      '</tr>';
    }

    // Narrativa
    const aten=[], pos=[], opo=[];
    FB_KEYS.forEach(k=>{
      const c=fbClassify(k,eqM[k]);
      const v=eqM[k], pmax=FB_PTS[k], p=validNum(pp[k])?pp[k]:0, perdido=pmax-p;
      if(c==='pessima'){aten.push('<b>'+FB_LBL[k]+'</b> em <b>Muito Ruim</b> — '+fbFmt(v,k)+' muito longe do limite. Perda de <b>'+fbFmtPts(pmax)+' pontos</b>.');}
      else if(c==='mruim'){aten.push('<b>'+FB_LBL[k]+'</b> em <b>Ruim</b> — '+fbFmt(v,k)+' zerou a pontuação mas próximo de recuperar. Perda de <b>'+fbFmtPts(pmax)+' pontos</b>.');}
      else if(c==='ruim'&&perdido>=1){opo.push('Melhorar <b>'+FB_LBL[k]+'</b> (atual '+fbFmt(v,k)+') recupera até <b>'+fbFmtPts(perdido)+' pontos</b>.');}
      else if(c==='otima'){pos.push('<b>'+FB_LBL[k]+'</b> em '+fbFmt(v,k)+' — pontuação máxima atingida.');}
      else if(c==='boa'){pos.push('<b>'+FB_LBL[k]+'</b> em '+fbFmt(v,k)+' — dentro da meta operacional.');}
    });
    // Indicadores de referência também entram nos Pontos de Atenção quando ruins
    if(tmlCls==='pessima')aten.push('<b>TML</b> em <b>Muito Ruim</b> — '+fbFmt(tmlV,'tml')+' indica atrasos generalizados entre OSs. Apesar de não pontuar diretamente, prejudica Eficiência, Utilização e Task Time.');
    else if(tmlCls==='mruim')aten.push('<b>TML</b> em <b>Ruim</b> — '+fbFmt(tmlV,'tml')+' acima dos 30 min de limite. Afeta os indicadores que dependem do tempo entre OSs.');
    else if(tmlCls==='ruim')opo.push('Melhorar o <b>TML</b> (atual '+fbFmt(tmlV,'tml')+') contribui indiretamente para Eficiência, Utilização e Task Time.');
    else if(tmlCls==='otima'||tmlCls==='boa')pos.push('<b>TML</b> em '+fbFmt(tmlV,'tml')+' — bom controle de tempo entre OSs, sustenta a pontuação dos demais indicadores.');

    if(despCls==='pessima')aten.push('<b>Despacho</b> em <b>Muito Ruim</b> — '+fbFmt(despV,'despacho')+' indica demora no envio das OSs. Embora seja referência, afeta indiretamente o início efetivo da operação.');
    else if(despCls==='mruim')aten.push('<b>Despacho</b> em <b>Ruim</b> — '+fbFmt(despV,'despacho')+' acima do limite. Vale validar o fluxo de despacho.');
    else if(despCls==='ruim')opo.push('Reduzir o tempo de <b>Despacho</b> (atual '+fbFmt(despV,'despacho')+') libera as OSs mais cedo para a equipe.');

    if(tlD.pl.grave>0)aten.push('<b>Plataforma</b> com '+tlD.pl.grave+' caso(s) grave(s) — pior: '+tlD.pl.pior.toFixed(1).replace('.',',')+' min.');
    if(tlD.de.grave>0)aten.push('<b>Deslocamento entre OSs</b> com '+tlD.de.grave+' caso(s) grave(s) — pior: '+tlD.de.pior.toFixed(1).replace('.',',')+' min.');
    if(tlD.rp.grave>0)aten.push('<b>Reparo</b> com '+tlD.rp.grave+' caso(s) grave(s) — pior: '+tlD.rp.pior.toFixed(1).replace('.',',')+' min.');
    if(tlD.rb.grave>0)aten.push('<b>Retorno a Base</b> com '+tlD.rb.grave+' caso(s) grave(s) — pior: '+tlD.rb.pior.toFixed(1).replace('.',',')+' min.');
    if(tlD.rp.total>0)opo.push('Equipe executou <b>'+tlD.rp.total+' reparo(s)</b> em '+diasTrab+' dia(s) trabalhado(s) — '+(tlD.rp.total/Math.max(1,diasTrab)).toFixed(1).replace('.',',')+' por dia.');
    if(pos.length===0)pos.push('Equipe trabalhou em <b>'+diasTrab+' dia(s)</b> no período avaliado.');

    function bullets(arr){return arr.length?('<ul>'+arr.map(s=>'<li>'+s+'</li>').join('')+'</ul>'):'<ul><li style="color:var(--fb-muted);font-style:italic">—</li></ul>';}

    const [ini,fim]=_p11DateRange();
    const relModo=modo||_p11RelModo();
    const pageCls=(relModo==='supervisao')?'fb-page supervisao':'fb-page';
    const opoFinal=(relModo==='supervisao')?_p11FocusSupervisao(eqM,pp,tmlCls,tmlV,despCls,despV,tlD,diasTrab):opo;
    const footerModo=(relModo==='supervisao')?'Supervisão':'Gestão';

    return '<div class="'+pageCls+'">'+
      '<div class="fb-hdr">'+
        '<div><h1>Feedback Operacional</h1><div class="sub">Ranking Operacional · RJ · Enel Brasil</div></div>'+
        '<div style="text-align:right"><div class="lbl">Período de Análise</div><div class="val">'+_p11FmtDt(ini)+' — '+_p11FmtDt(fim)+' · '+dias+' dia(s)</div></div>'+
      '</div>'+
      '<div class="fb-ident">'+
        '<div><div class="lbl">Equipe</div><div class="val eq">'+eq+'</div></div>'+
        '<div><div class="lbl">Base</div><div class="val">'+(sample.base||'—')+'</div></div>'+
        '<div><div class="lbl">Turno</div><div class="val">'+(sample.turno||'—')+'</div></div>'+
        '<div><div class="lbl">Empresa</div><div class="val">'+(sample.emp||'—')+'</div></div>'+
        '<div><div class="lbl">Tipo</div><div class="val">'+(sample.tipo_eq||sample.tipo||'—')+'</div></div>'+
      '</div>'+
      '<div class="fb-super-score">'+
        '<div class="fb-gc score"><div class="lbl">Pontuação Atual da Equipe</div><div class="v">'+total.toFixed(2).replace('.',',')+' <span style="font-size:.82rem;color:var(--fb-muted);font-weight:500">/ '+maxTotal.toFixed(2).replace('.',',')+'</span></div><div class="desc">'+pctMax.toFixed(1).replace('.',',')+'% da pontuação máxima no período</div></div>'+
      '</div>'+
      '<div class="fb-geral fb-gestao-only">'+
        '<div class="fb-gc '+geralCls+'"><div class="lbl">Classificação Geral</div><div class="v">'+geral+'</div><div class="desc">'+(nP+nM)+' zerados · '+nR+' fora da meta · '+(nB+nO)+' ok</div></div>'+
        '<div class="fb-gc score"><div class="lbl">Pontuação no Ranking</div><div class="v">'+total.toFixed(2).replace('.',',')+' <span style="font-size:.82rem;color:var(--fb-muted);font-weight:500">/ '+maxTotal.toFixed(2).replace('.',',')+'</span></div><div class="desc">'+pctMax.toFixed(1).replace('.',',')+'% da pontuação máxima</div></div>'+
        '<div class="fb-gc lost"><div class="lbl">Pontuação Não Capturada</div><div class="v">'+pctLost.toFixed(1).replace('.',',')+'%</div><div class="desc">do total possível ('+lost.toFixed(2).replace('.',',')+' pts)</div></div>'+
      '</div>'+
      '<div class="fb-sec fb-gestao-only">Indicadores que Pontuam no Ranking <small>· Meta = valor para atingir 100% da pontuação</small></div>'+
      '<table class="fb-tbl fb-gestao-only"><thead><tr>'+
        '<th>Indicador</th><th class="c">Meta</th><th class="c">Pares</th><th class="c">Equipe</th>'+
        '<th class="c">Classificação</th><th class="r">Pontos</th><th class="r">Não Capturado</th>'+
      '</tr></thead><tbody>'+
        rowsHtml+
        '<tr class="fb-total"><td colspan="5">Total do Período</td><td class="r">'+total.toFixed(2).replace('.',',')+' / '+maxTotal.toFixed(2).replace('.',',')+'</td><td class="r" style="color:var(--fb-pessima)">−'+lost.toFixed(2).replace('.',',')+'</td></tr>'+
      '</tbody></table>'+
      '<div class="fb-legend fb-gestao-only"><b style="color:var(--fb-ink2)">Classes:</b>'+
        '<span><i class="otima"></i>Ótima (pontuação máx)</span>'+
        '<span><i class="boa"></i>Boa (dentro da meta op)</span>'+
        '<span><i class="ruim"></i>Mediana (fora da meta, pontua)</span>'+
        '<span><i class="mruim"></i>Ruim (zerou, próximo)</span>'+
        '<span><i class="pessima"></i>Muito Ruim (zerou, muito longe)</span>'+
      '</div>'+
      '<div class="fb-sec fb-gestao-only">Indicadores de Referência <small>· não pontuam, contextualizam a operação</small></div>'+
      '<table class="fb-tbl fb-gestao-only"><thead><tr><th>Indicador</th><th class="c">Meta</th><th class="c">Pares</th><th class="c">Equipe</th><th class="c">Classificação</th><th>Observação</th></tr></thead><tbody>'+
        '<tr class="ref"><td class="ind">TML</td><td class="c val">≤ 25 min</td><td class="c val">'+fbFmt(peerM.tml,'tml')+'</td><td class="c val">'+fbFmt(tmlV,'tml')+'</td><td class="c"><span class="fb-pill fb-'+(tmlCls||'ref')+'">'+(FB_CLASS_LBL[tmlCls]||'—')+'</span></td><td style="font-size:.74rem">'+((tmlV==null)?'Sem dados.':(tmlV<=25?'Dentro da meta — sustenta os indicadores que pontuam.':(tmlV<=30?'Levemente acima da meta — atenção.':(tmlV<=40?'Acima da meta — atrasos entre OSs prejudicam Efic/Util/TT.':'Muito acima da meta — impacto forte nos indicadores que dependem de tempo entre OSs.'))))+'</td></tr>'+
        '<tr class="ref"><td class="ind">Despacho</td><td class="c val">≤ 10 min</td><td class="c val">'+fbFmt(peerM.despacho,'despacho')+'</td><td class="c val">'+fbFmt(despV,'despacho')+'</td><td class="c"><span class="fb-pill fb-'+(despCls||'ref')+'">'+(FB_CLASS_LBL[despCls]||'—')+'</span></td><td style="font-size:.74rem">'+((despV==null)?'Sem dados.':(despV<=10?'Dentro da meta de referência.':(despV<=15?'Levemente acima da meta.':(despV<=20?'Acima da meta — demora no despacho.':'Muito acima da meta.'))))+'</td></tr>'+
      '</tbody></table>'+
      '<div class="fb-sec fb-gestao-only">Frequência e Severidade de Desvios <small>· baseado na Timeline · denominador = dias trabalhados pela equipe</small></div>'+
      '<table class="fb-tbl fb-gestao-only"><thead><tr>'+
        '<th>Atividade</th><th class="c">Limite</th><th class="c">Quantidade</th><th class="c">Dias c/ Desvio</th>'+
        '<th class="c">Desvios Graves</th><th class="c">Pior Valor</th><th class="c">Recorrência</th><th class="c">Severidade</th>'+
      '</tr></thead><tbody>'+
        desvRowTL('Plataforma (IC → 1ª OS)','25 min',tlD.pl,diasTrab)+
        desvRowTL('Deslocamento (entre OSs)','25 min',tlD.de,diasTrab)+
        desvRowTL('Reparo','60 min',tlD.rp,diasTrab)+
        desvRowTL('Intervalo','10 min',tlD.in,diasTrab)+
        desvRowTL('Almoço','70 min',tlD.al,diasTrab)+
        desvRowTL('Retorno a Base','40 min',tlD.rb,diasTrab)+
      '</tbody></table>'+
      '<div class="fb-legend fb-gestao-only">'+
        '<b style="color:var(--fb-ink2)">Recorrência:</b>'+
        '<span><i class="sem"></i>Sem desvios</span>'+
        '<span><i class="pont"></i>Pontual (≤15%)</span>'+
        '<span><i class="rec"></i>Recorrente (15–35%)</span>'+
        '<span><i class="sist"></i>Sistemático (&gt;35%)</span>'+
        '&nbsp;&nbsp;<b style="color:var(--fb-ink2)">Severidade:</b> valores ≥ 2× o limite.'+
      '</div>'+
      '<div class="fb-sec">Síntese para a Supervisão</div>'+
      '<div class="fb-narr">'+
        '<div class="fb-grp atn"><div class="gt">⚠ Pontos de Atenção</div>'+bullets(aten)+'</div>'+
        '<div class="fb-grp pos"><div class="gt">✓ Reconhecimentos</div>'+bullets(pos)+'</div>'+
        '<div class="fb-grp opo"><div class="gt">→ Foco para o Próximo Ciclo</div>'+bullets(opoFinal)+'</div>'+
      '</div>'+
      '<div class="fb-ftr">Relatório '+footerModo+' gerado automaticamente · Gerador Ranking V120</div>'+
    '</div>';
  }

  function p11R(){
    refreshP11Options();
    const allRows=_p11Rows();
    const modo=_p11RelModo();
    const eqsSel=getMultiValues('p11eqms');
    const eqs=eqsSel.length?eqsSel:[...new Set(allRows.map(r=>r.eq))].sort();
    const container=document.getElementById('p11Container');
    if(!container)return;
    if(!eqs.length){container.innerHTML='<div class="fb-empty">Sem equipes no recorte atual.</div>';return;}
    if(eqs.length>50){container.innerHTML='<div class="fb-empty">Muitas equipes selecionadas ('+eqs.length+'). Refine o filtro para gerar feedback (máx 50 por vez).</div>';return;}
    const cards=[];
    eqs.forEach(eq=>{
      const rows=allRows.filter(r=>r.eq===eq);
      if(rows.length)cards.push(_p11FbCard(eq,rows,allRows,modo));
    });
    container.innerHTML=cards.length?cards.join(''):'<div class="fb-empty">Sem dados para as equipes selecionadas.</div>';
  }

  window.p11R = p11R;
  document.getElementById('p11pdf')?.addEventListener('click',()=>window.print());
  ['p11i','p11f','p11rel'].forEach(id=>document.getElementById(id)?.addEventListener('change',p11R));



  // PAGE 13 — BOXPLOTS E HISTOGRAMAS INTERATIVOS POR INDICADOR (V126)
  const P13_METRICS = [
    {k:'classif',label:'Classificação / Score',unit:'pts',dec:1},
    {k:'efic',label:'Eficiência',unit:'%',dec:1},
    {k:'util',label:'Utilização',unit:'%',dec:1},
    {k:'tt',label:'Task Time',unit:'%',dec:1},
    {k:'ativ',label:'Ativ/Equipe/Dia',unit:'',dec:1},
    {k:'login',label:'1º Login',unit:'min',dec:1},
    {k:'despacho',label:'1º Despacho',unit:'min',dec:1},
    {k:'desloc',label:'1º Deslocamento',unit:'min',dec:1},
    {k:'retorno',label:'Retorno à Base',unit:'min',dec:1},
    {k:'ts',label:'TMR Secundário',unit:'min',dec:1},
    {k:'ti',label:'TMR Improdutivo',unit:'min',dec:1},
    {k:'tml',label:'TML',unit:'min',dec:1},
    {k:'imp',label:'Improdutivos/dia',unit:'',dec:1},
    {k:'rei',label:'Reincidentes/dia',unit:'',dec:1},
    {k:'ord2',label:'Ordem 2/dia',unit:'',dec:1}
  ];
  const P13_LABELS=P13_METRICS.map(function(x){return x.label;});

  function _p13SafeNumber(v){
    const n=Number(v);
    return (v==null || isNaN(n) || !isFinite(n)) ? null : n;
  }
  function _p13Esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function _p13Fmt(v,dec,unit){
    const n=_p13SafeNumber(v);
    if(n==null)return '—';
    const txt=n.toFixed(dec==null?1:dec).replace('.',',');
    return unit ? (txt+' '+unit) : txt;
  }
  function _p13Quantile(sorted,q){
    if(!sorted || !sorted.length)return null;
    const pos=(sorted.length-1)*q;
    const base=Math.floor(pos);
    const rest=pos-base;
    if(sorted[base+1]!==undefined)return sorted[base]+rest*(sorted[base+1]-sorted[base]);
    return sorted[base];
  }
  function _p13ItemsHtml(items,cfg,limit){
    const arr=(items||[]).slice().sort(function(a,b){return (a.value-b.value)||String(a.eq||'').localeCompare(String(b.eq||''));});
    const lim=limit||25;
    const shown=arr.slice(0,lim).map(function(it){return '<div class="row"><span class="eq">'+_p13Esc(it.eq||'Sem Equipe')+(it.label?' <span class="muted">('+_p13Esc(it.label)+')</span>':'')+'</span><span class="val">'+_p13Fmt(it.value,cfg.dec,cfg.unit)+'</span></div>';}).join('');
    const extra=arr.length>lim ? '<div class="muted">+ '+(arr.length-lim)+' outros registros no mesmo ponto/faixa.</div>' : '';
    return shown+extra;
  }
  function _p13NearestItems(sortedItems,target,maxN){
    if(!sortedItems || !sortedItems.length || target==null)return [];
    const eps=Math.max(1e-9,Math.abs(target)*1e-9);
    const exact=sortedItems.filter(function(it){return Math.abs(it.value-target)<=eps;});
    if(exact.length)return exact;
    return sortedItems.slice().sort(function(a,b){return Math.abs(a.value-target)-Math.abs(b.value-target);}).slice(0,maxN||12);
  }
  function _p13StatsItems(items){
    const arr=(items||[]).map(function(it){
      const v=_p13SafeNumber(it && it.value);
      if(v==null)return null;
      return {eq:(it.eq||'Sem Equipe'),label:(it.label||''),value:v};
    }).filter(Boolean).sort(function(a,b){return a.value-b.value;});
    if(!arr.length)return null;
    const vals=arr.map(function(it){return it.value;});
    const mean=vals.reduce(function(s,v){return s+v;},0)/vals.length;
    const q1=_p13Quantile(vals,.25), median=_p13Quantile(vals,.5), q3=_p13Quantile(vals,.75);
    const iqr=(q3!=null && q1!=null) ? (q3-q1) : 0;
    const loFence=q1-1.5*iqr, hiFence=q3+1.5*iqr;
    const normItems=arr.filter(function(it){return it.value>=loFence && it.value<=hiFence;});
    const outlierItems=arr.filter(function(it){return it.value<loFence || it.value>hiFence;});
    const whiskerMin=normItems.length ? normItems[0].value : arr[0].value;
    const whiskerMax=normItems.length ? normItems[normItems.length-1].value : arr[arr.length-1].value;
    return {
      items:arr,normalItems:normItems,outlierItems:outlierItems,values:vals,normalValues:normItems.map(function(it){return it.value;}),
      n:arr.length,min:arr[0].value,q1:q1,median:median,q3:q3,max:arr[arr.length-1].value,mean:mean,iqr:iqr,loFence:loFence,hiFence:hiFence,
      whiskerMin:whiskerMin,whiskerMax:whiskerMax,outliers:outlierItems.map(function(it){return it.value;}),outN:outlierItems.length,
      q1Items:_p13NearestItems(arr,q1,12),medianItems:_p13NearestItems(arr,median,12),q3Items:_p13NearestItems(arr,q3,12),
      whiskerMinItems:arr.filter(function(it){return it.value===whiskerMin;}),whiskerMaxItems:arr.filter(function(it){return it.value===whiskerMax;}),
      minItems:arr.filter(function(it){return it.value===arr[0].value;}),maxItems:arr.filter(function(it){return it.value===arr[arr.length-1].value;}),
      meanItems:_p13NearestItems(arr,mean,12)
    };
  }
  function _p13Stats(vals){
    return _p13StatsItems((vals||[]).map(function(v,i){return {eq:'Registro '+(i+1),label:'',value:v};}));
  }
  function _p13ScaleNice(min,max){
    min=_p13SafeNumber(min);max=_p13SafeNumber(max);
    if(min==null || max==null)return {min:0,max:1};
    if(min===max){const pad=Math.max(1,Math.abs(min)*.12);return {min:min-pad,max:max+pad};}
    const pad=(max-min)*.12;
    let a=min-pad,b=max+pad;
    if(a>0 && min>=0)a=0;
    if(a===b)b=a+1;
    return {min:a,max:b};
  }
  function _p13RoundRectPath(ctx,x,y,w,h,r){
    r=Math.min(r||0,Math.abs(w)/2,Math.abs(h)/2);
    ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);
  }
  function _p13ShowTT(html,evt){
    const tt=document.getElementById('p13TT');if(!tt)return;
    tt.innerHTML=html;tt.style.display='block';
    const pad=14;let x=evt.clientX+pad,y=evt.clientY+pad;
    const r=tt.getBoundingClientRect();
    if(x+r.width>window.innerWidth-8)x=evt.clientX-r.width-pad;
    if(y+r.height>window.innerHeight-8)y=evt.clientY-r.height-pad;
    tt.style.left=Math.max(8,x)+'px';tt.style.top=Math.max(8,y)+'px';
  }
  function _p13HideTT(){const tt=document.getElementById('p13TT');if(tt)tt.style.display='none';}
  function _p13AttachTooltip(canvas){
    if(!canvas || canvas.dataset.p13tt==='1')return;
    canvas.dataset.p13tt='1';
    canvas.addEventListener('mousemove',function(evt){
      const r=canvas.getBoundingClientRect();const sx=canvas.width/(window.devicePixelRatio||1)/r.width;const sy=canvas.height/(window.devicePixelRatio||1)/r.height;
      const x=(evt.clientX-r.left)*sx,y=(evt.clientY-r.top)*sy;
      const hits=canvas._p13Hits||[];
      let best=null,bestD=Infinity;
      hits.forEach(function(h){
        let ok=false,d=999999;
        if(h.rect){ok=x>=h.rect.x && x<=h.rect.x+h.rect.w && y>=h.rect.y && y<=h.rect.y+h.rect.h;d=ok?0:999999;}
        else {d=Math.hypot(x-h.x,y-h.y);ok=d<=(h.r||10);}
        if(ok && d<bestD){best=h;bestD=d;}
      });
      if(best)_p13ShowTT(best.html,evt);else _p13HideTT();
    });
    canvas.addEventListener('mouseleave',_p13HideTT);
  }
  function _p13DrawBox(canvas,stats,cfg,showOutliers){
    const parent=canvas ? canvas.parentElement : null;
    const rect=parent ? parent.getBoundingClientRect() : null;
    const W=Math.max(500,Math.floor(rect && rect.width ? rect.width : 760));
    const H=Math.max(195,Math.floor(rect && rect.height ? rect.height : 205));
    const dpr=window.devicePixelRatio || 1;
    canvas.width=W*dpr;canvas.height=H*dpr;canvas.style.width='100%';canvas.style.height='100%';canvas._p13Hits=[];
    _p13AttachTooltip(canvas);
    const ctx=canvas.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
    ctx.font='11px DM Mono, monospace';ctx.textBaseline='middle';
    if(!stats){ctx.fillStyle='#7a82a0';ctx.textAlign='left';ctx.fillText('Sem dados para o filtro selecionado',24,H/2);return;}
    const maxForScale=showOutliers?stats.max:stats.whiskerMax;
    const minForScale=showOutliers?stats.min:stats.whiskerMin;
    const scale=_p13ScaleNice(minForScale,maxForScale);
    const L=70,R=34,T=45,B=36,plotW=W-L-R,y=Math.round(T+(H-T-B)/2);
    const denom=(scale.max-scale.min)||1;
    const xVal=function(v){return L+((Number(v)-scale.min)/denom)*plotW;};
    ctx.fillStyle='#f8fafc';ctx.fillRect(L,T,plotW,H-T-B);
    ctx.strokeStyle='#e2e8f0';ctx.lineWidth=1;
    for(let i=0;i<=4;i++){
      const x=L+i*plotW/4;ctx.beginPath();ctx.moveTo(x,T);ctx.lineTo(x,H-B);ctx.stroke();
      const val=scale.min+i*(scale.max-scale.min)/4;
      ctx.fillStyle='#7a82a0';ctx.textAlign='center';ctx.fillText(_p13Fmt(val,cfg.dec,cfg.unit),x,H-16);
    }
    const xmin=xVal(stats.whiskerMin),xmax=xVal(stats.whiskerMax),xq1=xVal(stats.q1),xq3=xVal(stats.q3),xmed=xVal(stats.median),xmean=xVal(stats.mean);
    ctx.strokeStyle='#002060';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(xmin,y);ctx.lineTo(xmax,y);ctx.stroke();
    ctx.beginPath();ctx.moveTo(xmin,y-22);ctx.lineTo(xmin,y+22);ctx.moveTo(xmax,y-22);ctx.lineTo(xmax,y+22);ctx.stroke();
    const bx=Math.min(xq1,xq3),bw=Math.max(4,Math.abs(xq3-xq1));
    ctx.fillStyle='rgba(0,32,96,.16)';ctx.strokeStyle='#002060';ctx.lineWidth=2.5;ctx.beginPath();_p13RoundRectPath(ctx,bx,y-34,bw,68,8);ctx.fill();ctx.stroke();
    ctx.strokeStyle='#111827';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(xmed,y-37);ctx.lineTo(xmed,y+37);ctx.stroke();
    ctx.fillStyle='#c62828';ctx.beginPath();ctx.arc(xmean,y,6,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();
    if(showOutliers && stats.outlierItems && stats.outlierItems.length){ctx.fillStyle='#f57f17';ctx.strokeStyle='#8a4b00';ctx.lineWidth=1.2;stats.outlierItems.forEach(function(it,i){const ox=xVal(it.value);const oy=y+((i%5)-2)*8;ctx.beginPath();ctx.arc(ox,oy,4.2,0,Math.PI*2);ctx.fill();ctx.stroke();canvas._p13Hits.push({x:ox,y:oy,r:9,html:'<b>Outlier — '+_p13Esc(cfg.label)+'</b>'+_p13ItemsHtml([it],cfg,5)});});}
    function addHit(title,value,x,items,kind){
      canvas._p13Hits.push({x:x,y:y,r:18,html:'<b>'+_p13Esc(title)+' — '+_p13Esc(cfg.label)+'</b><div class="muted">Valor: '+_p13Fmt(value,cfg.dec,cfg.unit)+'</div>'+_p13ItemsHtml(items||[],cfg,20)});
    }
    addHit('Extremo inferior / haste inferior',stats.whiskerMin,xmin,stats.whiskerMinItems,'min');
    addHit('Q1',stats.q1,xq1,stats.q1Items,'q1');
    addHit('Q2 / Mediana',stats.median,xmed,stats.medianItems,'q2');
    addHit('Média',stats.mean,xmean,stats.meanItems,'mean');
    addHit('Q3',stats.q3,xq3,stats.q3Items,'q3');
    addHit('Extremo superior / haste superior',stats.whiskerMax,xmax,stats.whiskerMaxItems,'max');
    canvas._p13Hits.push({rect:{x:bx,y:y-34,w:bw,h:68},html:'<b>Caixa Q1–Q3 — '+_p13Esc(cfg.label)+'</b><div class="muted">Q1: '+_p13Fmt(stats.q1,cfg.dec,cfg.unit)+' | Q2: '+_p13Fmt(stats.median,cfg.dec,cfg.unit)+' | Q3: '+_p13Fmt(stats.q3,cfg.dec,cfg.unit)+'</div>'});
    function lab(txt,x,dy,color){ctx.font='10px DM Mono, monospace';ctx.fillStyle=color||'#1f2937';ctx.textAlign='center';const xx=Math.max(L+12,Math.min(W-R-12,x));ctx.fillText(txt,xx,y+dy);}
    lab('h.inf '+_p13Fmt(stats.whiskerMin,cfg.dec,cfg.unit),xmin,-50,'#64748b');
    lab('Q1 '+_p13Fmt(stats.q1,cfg.dec,cfg.unit),xq1,50,'#002060');
    lab('med '+_p13Fmt(stats.median,cfg.dec,cfg.unit),xmed,-64,'#111827');
    lab('méd '+_p13Fmt(stats.mean,cfg.dec,cfg.unit),xmean,64,'#c62828');
    lab('Q3 '+_p13Fmt(stats.q3,cfg.dec,cfg.unit),xq3,50,'#002060');
    lab('h.sup '+_p13Fmt(stats.whiskerMax,cfg.dec,cfg.unit),xmax,-50,'#64748b');
    ctx.textAlign='left';ctx.fillStyle='#7a82a0';ctx.font='10px DM Mono, monospace';ctx.fillText('n='+stats.n+' | outliers='+(showOutliers?stats.outN:'removidos'),L,T-18);
  }
  function _p13BuildBinsItems(items,binChoice){
    const arr=(items||[]).map(function(it){const v=_p13SafeNumber(it && it.value);return v==null?null:{eq:it.eq||'Sem Equipe',label:it.label||'',value:v};}).filter(Boolean).sort(function(a,b){return a.value-b.value;});
    if(!arr.length)return null;
    let min=arr[0].value,max=arr[arr.length-1].value;
    if(min===max){return {bins:[{lo:min-.5,hi:max+.5,count:arr.length,items:arr}],min:min-.5,max:max+.5,width:1};}
    let width=null;
    if(binChoice && binChoice!=='auto')width=Number(binChoice);
    if(!width || isNaN(width) || width<=0){
      const k=Math.max(5,Math.min(18,Math.ceil(Math.sqrt(arr.length))));
      width=(max-min)/k;
    }
    if(width<=0)width=(max-min)/8;
    let start=Math.floor(min/width)*width;
    let end=Math.ceil(max/width)*width;
    let nBins=Math.ceil((end-start)/width);
    if(nBins<1)nBins=1;
    if(nBins>60){nBins=60;width=(end-start)/nBins;}
    const bins=[];
    for(let i=0;i<nBins;i++)bins.push({lo:start+i*width,hi:start+(i+1)*width,count:0,items:[]});
    arr.forEach(function(it){
      // V162 — limite superior inclusivo: 0–10 inclui 10; >10–20 inclui 20.
      const pos=(it.value-start)/width;
      let idx=(Math.abs(it.value-start)<1e-9)?0:Math.ceil(pos-1e-12)-1;
      if(idx<0)idx=0;
      if(idx>=bins.length)idx=bins.length-1;
      bins[idx].count++;
      bins[idx].items.push(it);
    });
    return {bins:bins,min:start,max:start+nBins*width,width:width};
  }
  function _p13BuildBins(vals,binChoice){return _p13BuildBinsItems((vals||[]).map(function(v,i){return {eq:'Registro '+(i+1),value:v};}),binChoice);}
  function _p13DrawHist(canvas,items,cfg,binChoice){
    const parent=canvas ? canvas.parentElement : null;
    const rect=parent ? parent.getBoundingClientRect() : null;
    const W=Math.max(500,Math.floor(rect && rect.width ? rect.width : 760));
    const H=Math.max(195,Math.floor(rect && rect.height ? rect.height : 205));
    const dpr=window.devicePixelRatio || 1;
    canvas.width=W*dpr;canvas.height=H*dpr;canvas.style.width='100%';canvas.style.height='100%';canvas._p13Hits=[];
    _p13AttachTooltip(canvas);
    const ctx=canvas.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
    ctx.font='10px DM Mono, monospace';ctx.textBaseline='middle';
    const spec=_p13BuildBinsItems(items,binChoice);
    if(!spec){ctx.fillStyle='#7a82a0';ctx.textAlign='left';ctx.fillText('Sem dados para o histograma',24,H/2);return;}
    const bins=spec.bins,maxCount=Math.max(1,...bins.map(function(b){return b.count;}));
    const L=46,R=22,T=28,B=42,plotW=W-L-R,plotH=H-T-B;
    ctx.fillStyle='#f8fafc';ctx.fillRect(L,T,plotW,plotH);
    ctx.strokeStyle='#e2e8f0';ctx.lineWidth=1;
    for(let i=0;i<=4;i++){const yy=T+plotH-i*plotH/4;ctx.beginPath();ctx.moveTo(L,yy);ctx.lineTo(W-R,yy);ctx.stroke();ctx.fillStyle='#7a82a0';ctx.textAlign='right';ctx.fillText(String(Math.round(i*maxCount/4)),L-7,yy);}
    const gap=Math.min(4,Math.max(1,plotW/bins.length*.08));
    const bw=plotW/bins.length;
    bins.forEach(function(b,i){
      const h=(b.count/maxCount)*plotH;
      const x=L+i*bw+gap/2,yy=T+plotH-h,w=Math.max(1,bw-gap);
      ctx.fillStyle='rgba(0,32,96,.22)';ctx.strokeStyle='#002060';ctx.lineWidth=1;
      ctx.fillRect(x,yy,w,h);ctx.strokeRect(x,yy,w,h);
      if(b.count>0){ctx.fillStyle='#1f2937';ctx.textAlign='center';ctx.font='10px DM Mono, monospace';ctx.fillText(String(b.count),x+w/2,Math.max(T+7,yy-8));}
      canvas._p13Hits.push({rect:{x:x,y:T,w:w,h:plotH},html:'<b>Histograma — '+_p13Esc(cfg.label)+'</b><div class="muted">Faixa: '+(i===0?'':'> ')+_p13Fmt(b.lo,cfg.dec,cfg.unit)+' até '+_p13Fmt(b.hi,cfg.dec,cfg.unit)+' (limite superior inclusivo) | qtd: '+b.count+'</div>'+_p13ItemsHtml(b.items,cfg,35)});
    });
    ctx.fillStyle='#7a82a0';ctx.textAlign='center';ctx.font='10px DM Mono, monospace';
    for(let i=0;i<=4;i++){const x=L+i*plotW/4;const val=spec.min+i*(spec.max-spec.min)/4;ctx.fillText(_p13Fmt(val,cfg.dec,cfg.unit),x,H-18);}
    ctx.textAlign='left';ctx.fillStyle='#7a82a0';ctx.fillText('bins='+(binChoice==='auto'?'auto':_p13Fmt(spec.width,cfg.dec,cfg.unit)),L,T-14);
  }
  function _p13RowsSemEquipe(){
    let ini=(document.getElementById('p13i') && document.getElementById('p13i').value) || allDates[0];
    let fim=(document.getElementById('p13f') && document.getElementById('p13f').value) || allDates[allDates.length-1];
    if(ini && fim && ini>fim){const t=ini;ini=fim;fim=t;}
    const bases=getMultiValues('p13basems'),turnos=getMultiValues('p13tms'),emps=getMultiValues('p13ems'),tipos=getMultiValues('p13vms'),tipoEqs=getMultiValues('p13teqms');
    return RAW.filter(function(r){return window._v133RawFilter(r)&&r.dt>=ini && r.dt<=fim && _inSel(bases,r.base||'Sem Base') && _inSel(turnos,r.turno||'') && _inSel(emps,r.emp||'Sem Empresa') && _inSel(tipos,r.tipo||'Sem Tipo') && _inSel(tipoEqs,r.tipo_eq||'Sem Tipo Equipe');});
  }
  function refreshP13Options(){
    const rows=_p13RowsSemEquipe();
    const dias=getDiasFilter('p13dias','p13diasmax');
    const ok=_diasOkSet(rows,dias[0],dias[1]);
    const eqs=[...new Set(rows.map(function(r){return r.eq;}).filter(function(e){return e && ok.has(e);} ))].sort();
    const root=document.getElementById('p13eqms');
    const init=root && root.dataset.initialized==='1';
    const atuais=getMultiValues('p13eqms');
    const manter=init ? atuais.filter(function(e){return eqs.includes(e);}) : eqs;
    setMultiOptions('p13eqms',eqs,init?manter:eqs,function(){p13R(true);});
  }
  function _p13DataRows(skipRefresh){
    if(!skipRefresh)refreshP13Options();
    const eqs=getMultiValues('p13eqms');
    const desempenhoSel=getMultiValues('p13desems');
    const dias=getDiasFilter('p13dias','p13diasmax');
    let rows=filterRowsByDiasRange(_p13RowsSemEquipe(),dias[0],dias[1]).filter(function(r){return _inSel(eqs,r.eq||'');});
    if(desempenhoSel.length && desempenhoSel.length<DESEMPENHO_OPTS.length){const eqOk=new Set(aggEq(rows).filter(function(r){return desempenhoSel.includes(desempenhoClasse(r.sc));}).map(function(r){return r.eq;}));rows=rows.filter(function(r){return eqOk.has(r.eq);});}
    return rows;
  }
  function _p13Units(rows,period){
    const m={};
    rows.forEach(function(r){const p=periodInfo(r.dt,period);const k=(r.eq||'Sem Equipe')+'||'+p.key;if(!m[k])m[k]=emptyAgg({eq:r.eq||'Sem Equipe',key:p.key,label:p.label});pushAgg(m[k],r);});
    return Object.values(m).map(function(x){return Object.assign({eq:x.eq,dt:x.key,label:x.label},metricFromAgg(x));});
  }
  function p13R(skipRefresh){
    const rows=_p13DataRows(skipRefresh);
    const period=(document.getElementById('p13period') && document.getElementById('p13period').value) || 'semana';
    const units=_p13Units(rows,period);
    const indicSel=getMultiValues('p13indicms');
    const showOutliers=((document.getElementById('p13outlier')||{}).value||'sim')==='sim';
    const binChoice=((document.getElementById('p13bin')||{}).value||'auto');
    const metrics=P13_METRICS.filter(function(m){return !indicSel.length || indicSel.includes(m.label);});
    const grid=document.getElementById('p13Grid');
    const note=document.getElementById('p13Note');
    if(note)note.textContent=rows.length+' equipe-dias no recorte | '+units.length+' valores agregados por equipe e período ('+(period==='dia'?'diário':period==='mes'?'mensal':'semanal')+'). Outliers: '+(showOutliers?'incluídos':'removidos')+'.';
    if(!grid)return;
    if(!metrics.length){grid.innerHTML='<div class="p13-empty">Selecione pelo menos um indicador.</div>';return;}
    grid.innerHTML=metrics.map(function(m){return '<div class="p13-card"><h3>'+m.label+'</h3><div class="p13-sub">Boxplot e histograma usando os mesmos valores do recorte selecionado</div><div class="p13-row-wrap"><div class="p13-chart-block"><div class="p13-chart-title">Boxplot</div><div class="p13-box-wrap"><canvas id="p13c-'+m.k+'"></canvas></div></div><div class="p13-chart-block"><div class="p13-chart-title">Histograma</div><div class="p13-hist-wrap"><canvas id="p13h-'+m.k+'"></canvas></div></div></div></div>';}).join('');
    metrics.forEach(function(m){
      const items=units.map(function(u){return {eq:u.eq||'Sem Equipe',label:u.label||'',value:u[m.k]};}).filter(function(it){return it.value!=null && !isNaN(it.value);});
      const baseStats=_p13StatsItems(items);
      const plotItems=(showOutliers || !baseStats) ? items : baseStats.normalItems;
      const stats=_p13StatsItems(plotItems);
      const c=document.getElementById('p13c-'+m.k);if(c)_p13DrawBox(c,stats,m,showOutliers);
      const h=document.getElementById('p13h-'+m.k);if(h)_p13DrawHist(h,plotItems,m,binChoice);
    });
  }
  window.p13R=p13R;
  ['p13i','p13f','p13period','p13outlier','p13bin'].forEach(function(id){const el=document.getElementById(id);if(el)el.addEventListener('change',function(){p13R(false);});});
  initDiasFilter('p13dias','p13diasmax',function(){p13R(false);});

  // PAGE 12 — ANALISE POR CAUSAS (V120)
  let p12Chart=null;
  function _p12DateRange(){
    let ini=document.getElementById('p12i')?.value||allDates[0];
    let fim=document.getElementById('p12f')?.value||allDates[allDates.length-1];
    if(ini&&fim&&ini>fim){const t=ini;ini=fim;fim=t;}
    return [ini,fim];
  }
  function _p12PeriodKey(dt,period){
    if(period==='mes')return String(dt||'').slice(0,7);
    if(period==='semana'){
      const d=new Date(String(dt||'')+'T00:00:00');
      if(isNaN(d))return String(dt||'');
      const day=(d.getDay()+6)%7;
      d.setDate(d.getDate()-day);
      return d.toISOString().slice(0,10);
    }
    return String(dt||'');
  }
  function _p12PeriodLabel(k,period){
    if(!k)return '';
    if(period==='mes'){
      const [y,m]=k.split('-');return `${m}/${y}`;
    }
    if(period==='semana'){
      const d=new Date(k+'T00:00:00');
      if(isNaN(d))return k;
      const end=new Date(d);end.setDate(end.getDate()+6);
      const f=x=>String(x.getDate()).padStart(2,'0')+'/'+String(x.getMonth()+1).padStart(2,'0');
      return f(d)+' a '+f(end);
    }
    return dtd[k]||k;
  }
  function _p12Rows(){
    const [ini,fim]=_p12DateRange();
    const bases=getMultiValues('p12basems');
    const turnos=getMultiValues('p12tms');
    const emps=getMultiValues('p12ems');
    const tipos=getMultiValues('p12vms');
    const tipoEqs=getMultiValues('p12teqms');
    const eqs=getMultiValues('p12eqms');
    const sts=getMultiValues('p12statusms');
    return (CAUSE_RAW||[]).filter(r=>window._v133RawFilter(r)&&r.dt>=ini&&r.dt<=fim
      &&_inSel(bases,r.base||'Sem Base')
      &&_inSel(turnos,r.turno||'')
      &&_inSel(emps,r.emp||'Sem Empresa')
      &&_inSel(tipos,r.tipo||'Sem Tipo')
      &&_inSel(tipoEqs,r.tipo_eq||'Sem Tipo Equipe')
      &&_inSel(eqs,r.eq||'')
      &&_inSel(sts,r.status||'Produtiva')
    );
  }
  function refreshP12Options(){
    const [ini,fim]=_p12DateRange();
    const bases=getMultiValues('p12basems');
    const turnos=getMultiValues('p12tms');
    const emps=getMultiValues('p12ems');
    const tipos=getMultiValues('p12vms');
    const tipoEqs=getMultiValues('p12teqms');
    const rows=(CAUSE_RAW||[]).filter(r=>window._v133RawFilter(r)&&r.dt>=ini&&r.dt<=fim
      &&_inSel(bases,r.base||'Sem Base')
      &&_inSel(turnos,r.turno||'')
      &&_inSel(emps,r.emp||'Sem Empresa')
      &&_inSel(tipos,r.tipo||'Sem Tipo')
      &&_inSel(tipoEqs,r.tipo_eq||'Sem Tipo Equipe'));
    const eqs=[...new Set(rows.map(r=>r.eq).filter(Boolean))].sort();
    const root=document.getElementById('p12eqms');
    const init=root&&root.dataset.initialized==='1';
    const atuais=getMultiValues('p12eqms');
    const manter=init?atuais.filter(e=>eqs.includes(e)):eqs;
    setMultiOptions('p12eqms',eqs,init?manter:eqs,()=>p12R(true));
  }
  function p12R(skipRefresh){
    if(!skipRefresh)refreshP12Options();
    const rows=_p12Rows();
    const period=document.getElementById('p12period')?.value||'semana';
    const grp=document.getElementById('p12grp')?.value||'geral';
    const note1=document.getElementById('p12LineNote'); if(note1) note1.textContent=`${rows.length} atividades no recorte`;
    const note2=document.getElementById('p12TableNote'); if(note2) note2.textContent=`${rows.length} atividades no recorte`;
    const mp={};
    rows.forEach(r=>{
      if(r.tr==null||isNaN(r.tr))return;
      const pk=_p12PeriodKey(r.dt,period);
      const g=grp==='base'?(r.base||'Sem Base'):(grp==='eq'?(r.eq||'Sem Equipe'):'Geral');
      const k=pk+'||'+g;
      if(!mp[k])mp[k]={p:pk,g,sm:0,ct:0};
      mp[k].sm+=Number(r.tr);mp[k].ct++;
    });
    const periods=[...new Set(Object.values(mp).map(x=>x.p))].sort();
    let groups=[...new Set(Object.values(mp).map(x=>x.g))].sort();
    if(groups.length>8){
      const qtd={};Object.values(mp).forEach(x=>{qtd[x.g]=(qtd[x.g]||0)+x.ct;});
      groups=groups.sort((a,b)=>(qtd[b]||0)-(qtd[a]||0)).slice(0,8);
    }
    const datasets=groups.map(g=>({label:g,data:periods.map(p=>{const x=mp[p+'||'+g];return x&&x.ct?+(x.sm/x.ct).toFixed(1):null;}),tension:.25,borderWidth:4,pointRadius:3,pointHoverRadius:5,spanGaps:true}));
    if(p12Chart){try{p12Chart.destroy();}catch(e){}}
    const ctx=document.getElementById('p12Line');
    if(ctx){
      p12Chart=new Chart(ctx,{type:'line',data:{labels:periods.map(function(p){return _p12PeriodLabel(p,period);}),datasets:datasets},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:groups.length>1,position:'bottom'},tooltip:{callbacks:{label:function(c){var y=(c&&c.parsed&&c.parsed.y!=null&&!isNaN(c.parsed.y))?Number(c.parsed.y).toFixed(1):'—';return (c&&c.dataset?c.dataset.label:'Valor')+': '+y+' min';}}}},scales:{y:{beginAtZero:false,title:{display:true,text:'Tempo médio de reparo (min)'}},x:{ticks:{maxRotation:0,autoSkip:true}}}}});
    }
    const cm={};
    rows.forEach(r=>{
      const c=(r.causa||'Sem causa').trim()||'Sem causa';
      if(!cm[c])cm[c]={causa:c,trSm:0,trCt:0,tpSm:0,tpCt:0,qtd:0,imp:0};
      cm[c].qtd++;
      if(r.status==='Improdutiva')cm[c].imp++;
      if(r.tr!=null&&!isNaN(r.tr)){cm[c].trSm+=Number(r.tr);cm[c].trCt++;}
      if(r.tp!=null&&!isNaN(r.tp)){cm[c].tpSm+=Number(r.tp);cm[c].tpCt++;}
    });
    const data=Object.values(cm).map(x=>({causa:x.causa,status:x.imp>x.qtd/2?'Improdutiva':'Produtiva',qtd:x.qtd,tr:x.trCt?x.trSm/x.trCt:null,tp:x.tpCt?x.tpSm/x.tpCt:null,diff:(x.trCt&&x.tpCt)?(x.trSm/x.trCt)-(x.tpSm/x.tpCt):null})).sort((a,b)=>b.qtd-a.qtd).slice(0,30);
    const box=document.getElementById('p12TableBox');
    if(!box)return;
    if(!data.length){box.innerHTML='<div class="p12-empty">Sem causas no recorte atual.</div>';return;}
    box.innerHTML='<div class="p12-table-wrap"><table class="p12-table"><thead><tr>'+['#','Causa','Status','Qtd','Tempo de execução','Tempo padrão','Diferença'].map(h=>`<th>${h}</th>`).join('')+'</tr></thead><tbody>'+data.map((r,i)=>{
      const cls=r.status==='Improdutiva'?'imp':'prod';
      const fmt=v=>v==null||isNaN(v)?'—':v.toFixed(1).replace('.',',')+' min';
      const diff=r.diff==null?'—':(r.diff>0?'+':'')+r.diff.toFixed(1).replace('.',',')+' min';
      return `<tr><td class="p12-num">${i+1}</td><td class="causa">${r.causa}</td><td><span class="p12-badge ${cls}">${r.status}</span></td><td class="p12-num">${r.qtd}</td><td class="p12-num">${fmt(r.tr)}</td><td class="p12-num">${fmt(r.tp)}</td><td class="p12-num">${diff}</td></tr>`;
    }).join('')+'</tbody></table></div>';
  }

  // V159 — Boxplot/histograma individual das 5 principais causas na página Causas
  const P12_DIST_CHARTS={};
  function _p12DestroyDistCharts(){
    Object.keys(P12_DIST_CHARTS).forEach(function(k){try{P12_DIST_CHARTS[k].destroy();}catch(e){}});
    Object.keys(P12_DIST_CHARTS).forEach(function(k){delete P12_DIST_CHARTS[k];});
  }
  function _p12FmtMin(v){return (v==null||isNaN(v))?'—':Number(v).toFixed(1).replace('.',',')+' min';}
  function _p12DrawStdLineBox(canvas,stats,tp,showOutliers,label){
    if(!canvas||tp==null||isNaN(tp)||!stats)return;
    const dpr=window.devicePixelRatio||1;
    const W=canvas.width/dpr,H=canvas.height/dpr;
    const maxForScale=showOutliers?stats.max:stats.whiskerMax;
    const minForScale=showOutliers?stats.min:stats.whiskerMin;
    const scale=_p13ScaleNice(minForScale,maxForScale);
    const L=70,R=34,T=45,B=36,plotW=W-L-R;
    const denom=(scale.max-scale.min)||1;
    const x=L+((Number(tp)-scale.min)/denom)*plotW;
    if(x<L||x>W-R)return;
    const ctx=canvas.getContext('2d');ctx.save();ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.strokeStyle='#c62828';ctx.lineWidth=3;ctx.setLineDash([7,5]);ctx.beginPath();ctx.moveTo(x,T-8);ctx.lineTo(x,H-B+8);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle='#c62828';ctx.font='10px DM Mono, monospace';ctx.textAlign='center';ctx.textBaseline='bottom';ctx.fillText('TP '+_p12FmtMin(tp),Math.max(L+28,Math.min(W-R-28,x)),T-10);
    ctx.restore();
    canvas._p13Hits=canvas._p13Hits||[];
    canvas._p13Hits.push({x:x,y:(T+(H-T-B)/2),r:18,html:'<b>Tempo padrão — '+_p13Esc(label||'Causa')+'</b><div class="muted">'+_p12FmtMin(tp)+'</div>'});
  }
  function _p12DrawStdLineHist(canvas,items,cfg,binChoice,tp,label){
    if(!canvas||tp==null||isNaN(tp))return;
    const spec=_p13BuildBinsItems(items,binChoice);
    if(!spec)return;
    const dpr=window.devicePixelRatio||1;
    const W=canvas.width/dpr,H=canvas.height/dpr;
    const L=46,R=22,T=28,B=42,plotW=W-L-R,plotH=H-T-B;
    const denom=(spec.max-spec.min)||1;
    const x=L+((Number(tp)-spec.min)/denom)*plotW;
    if(x<L||x>W-R)return;
    const ctx=canvas.getContext('2d');ctx.save();ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.strokeStyle='#c62828';ctx.lineWidth=3;ctx.setLineDash([7,5]);ctx.beginPath();ctx.moveTo(x,T-8);ctx.lineTo(x,T+plotH+8);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle='#c62828';ctx.font='10px DM Mono, monospace';ctx.textAlign='center';ctx.textBaseline='bottom';ctx.fillText('TP '+_p12FmtMin(tp),Math.max(L+28,Math.min(W-R-28,x)),T-10);
    ctx.restore();
    canvas._p13Hits=canvas._p13Hits||[];
    canvas._p13Hits.push({x:x,y:T+plotH/2,r:18,html:'<b>Tempo padrão — '+_p13Esc(label||'Causa')+'</b><div class="muted">'+_p12FmtMin(tp)+'</div>'});
  }
  function _p12RenderVehicleChart(id,rows,tp,causa){
    const ctx=document.getElementById(id); if(!ctx)return;
    const mp={};
    rows.forEach(function(r){
      const v=(r.tipo||'Sem Tipo Veículo');
      if(r.tr==null||isNaN(r.tr))return;
      if(!mp[v])mp[v]={s:0,c:0};
      mp[v].s+=Number(r.tr);mp[v].c++;
    });
    const arr=Object.keys(mp).map(function(k){return {tipo:k,media:mp[k].c?mp[k].s/mp[k].c:null,qtd:mp[k].c};}).filter(function(x){return x.media!=null;}).sort(function(a,b){return b.media-a.media;});
    if(P12_DIST_CHARTS[id]){try{P12_DIST_CHARTS[id].destroy();}catch(e){}}
    P12_DIST_CHARTS[id]=new Chart(ctx,{type:'bar',data:{labels:arr.map(function(x){return x.tipo;}),datasets:[{label:'Tempo médio de execução',data:arr.map(function(x){return +x.media.toFixed(1);}),backgroundColor:'rgba(0,32,96,.22)',borderColor:'#002060',borderWidth:1.5}]},options:{responsive:true,maintainAspectRatio:false,layout:{padding:{top:18,right:8,left:4,bottom:4}},plugins:{legend:{display:false},tooltip:{callbacks:{label:function(c){const i=c.dataIndex;const x=arr[i];return 'Tempo médio: '+_p12FmtMin(x.media)+' | qtd: '+x.qtd;}}},datalabels:{anchor:'end',align:'top',offset:2,color:'#1f2937',font:{family:'DM Mono',size:10,weight:'700'},formatter:function(v){return String(v).replace('.',',');}}},scales:{y:{beginAtZero:false,title:{display:true,text:'Tempo médio (min)'}},x:{ticks:{maxRotation:0,autoSkip:false}}}}});
    if(tp!=null&&!isNaN(tp)){
      // Linha horizontal aproximada usando plugin afterDraw local
      P12_DIST_CHARTS[id].options.plugins.p12StdLine={tp:tp,causa:causa};
      try{P12_DIST_CHARTS[id].update();}catch(e){}
    }
  }
  // Plugin global leve para linha de tempo padrão nos gráficos de veículo da p12.
  if(!window.__p12StdLinePluginRegistered){
    window.__p12StdLinePluginRegistered=true;
    Chart.register({id:'p12StdLine',afterDraw:function(chart,args,opts){
      const cfg=chart.options&&chart.options.plugins&&chart.options.plugins.p12StdLine;
      if(!cfg||cfg.tp==null||isNaN(cfg.tp)||!chart.scales||!chart.scales.y)return;
      const y=chart.scales.y.getPixelForValue(Number(cfg.tp));
      const area=chart.chartArea;if(!area||y<area.top||y>area.bottom)return;
      const ctx=chart.ctx;ctx.save();ctx.strokeStyle='#c62828';ctx.lineWidth=2.5;ctx.setLineDash([7,5]);ctx.beginPath();ctx.moveTo(area.left,y);ctx.lineTo(area.right,y);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#c62828';ctx.font='10px DM Mono, monospace';ctx.textAlign='right';ctx.fillText('TP '+_p12FmtMin(cfg.tp),area.right-4,y-6);ctx.restore();
    }});
  }
  function _p12RenderCauseDistributions(rows,topTable){
    const box=document.getElementById('p12CauseDistBox'); if(!box)return;
    const note=document.getElementById('p12DistNote');
    _p12DestroyDistCharts();
    const showOutliers=((document.getElementById('p12outlier')||{}).value||'sim')==='sim';
    const binChoice=((document.getElementById('p12bin')||{}).value||'auto');
    const top=(topTable||[]).slice(0,5).map(function(x){return x.causa;});
    if(note)note.textContent=(rows||[]).length+' atividades no recorte | '+top.length+' causas principais';
    if(!top.length){box.innerHTML='<div class="p12-empty">Sem causas no recorte atual.</div>';return;}
    box.innerHTML='<div class="p12-cause-grid">'+top.map(function(c,i){
      const safe='p12cause'+i;
      return '<div class="p12-cause-card"><h3>'+(i+1)+'. '+_p13Esc(c)+'</h3><div class="p12-cause-sub" id="'+safe+'-sub"></div><div class="p12-cause-row three"><div class="p12-chart-block"><div class="p12-chart-title">Boxplot — tempo de execução</div><div class="p12-box-wrap"><canvas id="'+safe+'-box"></canvas></div></div><div class="p12-chart-block"><div class="p12-chart-title">Histograma — tempo de execução</div><div class="p12-hist-wrap"><canvas id="'+safe+'-hist"></canvas></div></div><div class="p12-chart-block"><div class="p12-chart-title">Tipo de veículo — tempo médio</div><div class="p12-veic-wrap"><canvas id="'+safe+'-veic"></canvas></div></div></div></div>';
    }).join('')+'</div>';
    top.forEach(function(c,i){
      const causeRows=(rows||[]).filter(function(r){return ((r.causa||'Sem causa').trim()||'Sem causa')===c;});
      const tpVals=causeRows.map(function(r){return r.tp;}).filter(function(v){return v!=null&&!isNaN(v);});
      const tp=tpVals.length?tpVals.reduce(function(s,v){return s+Number(v);},0)/tpVals.length:null;
      const items=causeRows.map(function(r){return {eq:r.eq||'Sem Equipe',label:(r.dt||'')+' | '+(r.base||'Sem Base')+' | '+(r.turno||'Sem Turno')+' | '+(r.tipo||'Sem Tipo'),value:r.tr};}).filter(function(it){return it.value!=null&&!isNaN(it.value);});
      const baseStats=_p13StatsItems(items);
      const plotItems=(showOutliers||!baseStats)?items:baseStats.normalItems;
      const stats=_p13StatsItems(plotItems);
      const cfg={label:c,dec:1,unit:'min'};
      const sub=document.getElementById('p12cause'+i+'-sub');
      if(sub)sub.textContent='Qtd: '+causeRows.length+' | valores válidos: '+items.length+' | tempo padrão médio: '+_p12FmtMin(tp)+' | outliers: '+(showOutliers?'incluídos':'removidos');
      const bc=document.getElementById('p12cause'+i+'-box');
      if(bc){_p13DrawBox(bc,stats,cfg,showOutliers);_p12DrawStdLineBox(bc,stats,tp,showOutliers,c);}
      const hc=document.getElementById('p12cause'+i+'-hist');
      if(hc){_p13DrawHist(hc,plotItems,cfg,binChoice);_p12DrawStdLineHist(hc,plotItems,cfg,binChoice,tp,c);}
      _p12RenderVehicleChart('p12cause'+i+'-veic',causeRows,tp,c);
    });
  }
  ['p12outlier','p12bin'].forEach(function(id){const el=document.getElementById(id);if(el)el.addEventListener('change',function(){p12R(true);});});

  window.p12R=p12R;
  ['p12i','p12f','p12period','p12grp'].forEach(id=>document.getElementById(id)?.addEventListener('change',()=>p12R(false)));


  // V128 — Comparação de pontuação entre períodos + causas ajustadas
  function _p4FillDateSelect(id, val){
    const el=document.getElementById(id); if(!el || el.options.length)return;
    el.innerHTML=(allDates||[]).map(d=>`<option value="${d}">${dtd[d]||d}</option>`).join('');
    if(val && (allDates||[]).includes(val))el.value=val;
  }
  function _p4Range(iId,fId){
    let ini=document.getElementById(iId)?.value||allDates[0];
    let fim=document.getElementById(fId)?.value||allDates[allDates.length-1];
    if(ini&&fim&&ini>fim){const t=ini;ini=fim;fim=t;}
    return [ini,fim];
  }
  function _p4SyncScoreFilter(){
    const mn=document.getElementById('p4scoremin'), mx=document.getElementById('p4scoremax');
    if(!mn||!mx)return [0,100];
    let a=parseFloat(mn.value||'0'), b=parseFloat(mx.value||'100');
    if(isNaN(a))a=0;if(isNaN(b))b=100;
    a=Math.max(0,Math.min(100,a)); b=Math.max(0,Math.min(100,b));
    if(a>b){ if(document.activeElement===mn){b=a;mx.value=b;} else {a=b;mn.value=a;} }
    mn.value=a; mx.value=b;
    const ml=document.getElementById('p4scoremin_lbl'), xl=document.getElementById('p4scoremax_lbl');
    if(ml)ml.textContent='≥ '+a.toFixed(0); if(xl)xl.textContent='≤ '+b.toFixed(0);
    return [a,b];
  }
  function _p4InitV128(){
    if(window._p4v128init)return;
    window._p4v128init=true;
    const mid=Math.max(0,Math.floor((allDates.length-1)/2));
    _p4FillDateSelect('p4a_i',allDates[0]);
    _p4FillDateSelect('p4a_f',allDates[mid]||allDates[allDates.length-1]);
    _p4FillDateSelect('p4b_i',allDates[Math.min(mid+1,allDates.length-1)]||allDates[0]);
    _p4FillDateSelect('p4b_f',allDates[allDates.length-1]);
    initExtraDates('p4a');
    initExtraDates('p4b');
    setMultiOptions('p4basems',allBases,BASE_PRESET,()=>p4R(true));
    setMultiOptions('p4tms',allTurnos,allTurnos,()=>p4R(true));
    setMultiOptions('p4ems',allEmps,allEmps,()=>p4R(true));
    setMultiOptions('p4vms',allTiposFinal,allTiposFinal,()=>p4R(true));
    setMultiOptions('p4teqms',allTipoEqs,TIPO_EQ_PADRAO,()=>p4R(true));
    setMultiOptions('p4eqms',allEqs,allEqs,()=>p4R(true));
    setMultiOptions('p4desems',DESEMPENHO_OPTS,DESEMPENHO_OPTS,()=>p4R(true));
    ['p4a_i','p4a_f','p4b_i','p4b_f'].forEach(id=>document.getElementById(id)?.addEventListener('change',()=>p4R(true)));
    ['p4scoremin','p4scoremax'].forEach(id=>document.getElementById(id)?.addEventListener('input',()=>{_p4SyncScoreFilter();p4R(true);}));
    _p4SyncScoreFilter();
    setupDiasFilter('p4dias','p4diasmax',()=>p4R(true));
    const a=document.getElementById('p4scrollA'), b=document.getElementById('p4scrollB');
    if(a&&b){let lock=false;const sync=(src,dst)=>{if(lock)return;lock=true;dst.scrollLeft=src.scrollLeft;setTimeout(()=>lock=false,0);};a.addEventListener('scroll',()=>sync(a,b));b.addEventListener('scroll',()=>sync(b,a));}
  }
  function _p4BaseRows(ini,fim,dateKey){
    const bases=getMultiValues('p4basems');
    const turnos=getMultiValues('p4tms');
    const emps=getMultiValues('p4ems');
    const tipos=getMultiValues('p4vms');
    const tipoEqs=getMultiValues('p4teqms');
    const eqs=getMultiValues('p4eqms');
    return RAW.filter(r=>window._v133RawFilter(r)&&r.dt>=ini&&r.dt<=fim&&extraDateIncludes(dateKey,r.dt)
      &&_inSel(bases,r.base||'Sem Base')
      &&_inSel(turnos,r.turno||'')
      &&_inSel(emps,r.emp||'Sem Empresa')
      &&_inSel(tipos,r.tipo||'Sem Tipo')
      &&_inSel(tipoEqs,r.tipo_eq||'Sem Tipo Equipe')
      &&_inSel(eqs,r.eq||''));
  }
  function _p4Fmt(v,dec=1,su=''){
    if(v==null||isNaN(v))return '<span class="p4-empty">—</span>';
    return Number(v).toFixed(dec).replace('.',',')+su;
  }
  function _p4FmtInt(v){return v==null||isNaN(v)?'<span class="p4-empty">—</span>':String(Math.round(Number(v)));}
  function _p4Delta(a,b,k,dec=1,su=''){
    if(a==null||b==null||isNaN(a)||isNaN(b))return '<span class="p4-empty">—</span>';
    const d=Number(b)-Number(a); const cls=Math.abs(d)<.0001?'p4-delta-neutral':(_p4IsGoodDelta(k,d)?'p4-delta-good':'p4-delta-bad');
    return `<span class="${cls}">${d>0?'+':''}${d.toFixed(dec).replace('.',',')}${su}</span>`;
  }
  function _p4IsLowerBetter(k){return ['ts','ti','login','despacho','desloc','retorno','tml','imp','rei','ord2','imp_total','rei_total','ord2_total'].includes(k);}
  function _p4IsGoodDelta(k,d){if(d==null||isNaN(d)||Math.abs(d)<.0001)return null;return _p4IsLowerBetter(k)?d<0:d>0;}
  function _p4CellClass(prev,curr,k,isScore){
    if(prev==null||curr==null||isNaN(prev)||isNaN(curr))return '';
    const d=Number(curr)-Number(prev); if(Math.abs(d)<.0001)return isScore?'p4-delta-neutral':'p4-var-neutral';
    const good=_p4IsGoodDelta(k,d);
    return isScore?(good?'p4-score-good':'p4-score-bad'):(good?'p4-var-good':'p4-var-bad');
  }
  const P4_COLS=[
    ['sc','Score',v=>_p4Fmt(v,1),'classif'],['dias','Dias',v=>_p4FmtInt(v),'dias'],
    ['efic','Efic%',v=>_p4Fmt(v,1,'%'),'efic'],['util','Util%',v=>_p4Fmt(v,1,'%'),'util'],['tt','Task%',v=>_p4Fmt(v,1,'%'),'tt'],['ativ','Ativ/D',v=>_p4Fmt(v,1),'ativ'],
    ['ts','TMR Sec',v=>_p4Fmt(v,1),'ts'],['ti','TMR Imp',v=>_p4Fmt(v,1),'ti'],['login','Login',v=>_p4Fmt(v,1),'login'],['despacho','Despacho',v=>_p4Fmt(v,1),'despacho'],['desloc','Desloc',v=>_p4Fmt(v,1),'desloc'],['retorno','Retorno',v=>_p4Fmt(v,1),'retorno'],['tml','TML',v=>_p4Fmt(v,1),'tml'],
    ['imp_total','Improd',v=>_p4FmtInt(v),'imp'],['rei_total','Reinc',v=>_p4FmtInt(v),'rei'],['ord2_total','Ordem2',v=>_p4FmtInt(v),'ord2']
  ];
  function _p4TableHTML(rows,otherMap,deltaMode){
    const head='<thead><tr><th class="eq-sticky">Equipe</th>'+P4_COLS.map(c=>`<th>${c[1]}</th>`).join('')+(deltaMode?'<th>Δ Score</th>':'')+'</tr></thead>';
    const body='<tbody>'+rows.map(r=>{
      const o=otherMap?otherMap[r.eq]:null;
      const tds=P4_COLS.map(c=>{
        const key=c[0], metric=c[3];
        const prev=o?o[key]:null;
        const cls=deltaMode? _p4CellClass(prev,r[key],metric,key==='sc') : '';
        const extra=(key==='sc'?'p4-score ':'')+cls;
        return `<td class="${extra.trim()}">${c[2](r[key])}</td>`;
      }).join('');
      const d=deltaMode?`<td>${_p4Delta(o?o.sc:null,r.sc,'classif',1)}</td>`:'';
      return `<tr><td class="eq-sticky">${r.eq}</td>${tds}${d}</tr>`;
    }).join('')+'</tbody>';
    return head+body;
  }
  function p4R(skipInit){
    _p4InitV128();
    const [aIni,aFim]=_p4Range('p4a_i','p4a_f');
    const [bIni,bFim]=_p4Range('p4b_i','p4b_f');
    const [diasMin,diasMax]=getDiasFilter('p4dias','p4diasmax');
    const desempenhoSel=getMultiValues('p4desems');
    const [scoreMin,scoreMax]=_p4SyncScoreFilter();
    let rowsA=filterRowsByDiasRange(_p4BaseRows(aIni,aFim,'p4a'),diasMin,diasMax);
    let dataA=aggEq(rowsA);
    if(desempenhoSel.length){dataA=dataA.filter(r=>desempenhoSel.includes(desempenhoClasse(r.sc)));}
    dataA=dataA.filter(r=>r.sc!=null&&!isNaN(r.sc)&&Number(r.sc)>=scoreMin&&Number(r.sc)<=scoreMax);
    const eqsA=dataA.map(r=>r.eq);
    const rowsB=_p4BaseRows(bIni,bFim,'p4b').filter(r=>eqsA.includes(r.eq));
    const mapB={};aggEq(rowsB).forEach(r=>mapB[r.eq]=r);
    const dataB=eqsA.map(eq=>mapB[eq]||{eq,sc:null,dias:0,efic:null,util:null,tt:null,ativ:null,ts:null,ti:null,login:null,despacho:null,desloc:null,retorno:null,tml:null,imp_total:null,rei_total:null,ord2_total:null});
    const mapA={};dataA.forEach(r=>mapA[r.eq]=r);
    const note=document.getElementById('p4note'); if(note) note.textContent=`${eqsA.length} equipes selecionadas no Período 1. O Período 2 usa exatamente a mesma lista de equipes.`;
    const tA=document.getElementById('p4tableA'), tB=document.getElementById('p4tableB');
    if(tA)tA.innerHTML=dataA.length?_p4TableHTML(dataA,null,false):'<tbody><tr><td class="p4-empty" style="padding:18px">Sem equipes no Período 1 com os filtros selecionados.</td></tr></tbody>';
    if(tB)tB.innerHTML=dataB.length?_p4TableHTML(dataB,mapA,true):'<tbody><tr><td class="p4-empty" style="padding:18px">Sem equipes para comparar.</td></tr></tbody>';
  }
  window.p4R=p4R;

  // V128 — Análise por Causas: rótulos acima da linha + Fr% e Acum%
  function p12R(skipRefresh){
    if(!skipRefresh)refreshP12Options();
    const rows=_p12Rows();
    const period=document.getElementById('p12period')?.value||'semana';
    const grp=document.getElementById('p12grp')?.value||'geral';
    const note1=document.getElementById('p12LineNote'); if(note1) note1.textContent=`${rows.length} atividades no recorte`;
    const note2=document.getElementById('p12TableNote'); if(note2) note2.textContent=`${rows.length} atividades no recorte`;
    const mp={};
    rows.forEach(r=>{if(r.tr==null||isNaN(r.tr))return;const pk=_p12PeriodKey(r.dt,period);const g=grp==='base'?(r.base||'Sem Base'):(grp==='eq'?(r.eq||'Sem Equipe'):'Geral');const k=pk+'||'+g;if(!mp[k])mp[k]={p:pk,g,sm:0,ct:0};mp[k].sm+=Number(r.tr);mp[k].ct++;});
    const periods=[...new Set(Object.values(mp).map(x=>x.p))].sort();
    let groups=[...new Set(Object.values(mp).map(x=>x.g))].sort();
    if(groups.length>8){const qtd={};Object.values(mp).forEach(x=>{qtd[x.g]=(qtd[x.g]||0)+x.ct;});groups=groups.sort((a,b)=>(qtd[b]||0)-(qtd[a]||0)).slice(0,8);}
    const datasets=groups.map(g=>({label:g,data:periods.map(p=>{const x=mp[p+'||'+g];return x&&x.ct?+(x.sm/x.ct).toFixed(1):null;}),tension:.25,borderWidth:4,pointRadius:3,pointHoverRadius:5,spanGaps:true,datalabels:{align:'top',anchor:'end',offset:10,clip:false,backgroundColor:'rgba(255,255,255,.88)',borderColor:'rgba(212,216,232,.9)',borderWidth:1,borderRadius:4,padding:3,color:'#1a1f35',font:{family:'DM Mono',size:9,weight:'700'},formatter:v=>v==null?'':Number(v).toFixed(1).replace('.',',')}}));
    if(p12Chart){try{p12Chart.destroy();}catch(e){}}
    const ctx=document.getElementById('p12Line');
    if(ctx){p12Chart=new Chart(ctx,{type:'line',data:{labels:periods.map(p=>_p12PeriodLabel(p,period)),datasets},options:{responsive:true,maintainAspectRatio:false,layout:{padding:{top:30,right:16,left:8,bottom:8}},plugins:{legend:{display:groups.length>1,position:'bottom'},tooltip:{callbacks:{label:function(c){const y=c.parsed&&c.parsed.y;return `${c.dataset.label}: ${y==null?'—':Number(y).toFixed(1)} min`;}}}},scales:{y:{beginAtZero:false,title:{display:true,text:'Tempo médio de reparo (min)'}},x:{ticks:{maxRotation:0,autoSkip:true}}}}});}
    const cm={};
    rows.forEach(r=>{const c=(r.causa||'Sem causa').trim()||'Sem causa';if(!cm[c])cm[c]={causa:c,trSm:0,trCt:0,tpSm:0,tpCt:0,qtd:0,imp:0};cm[c].qtd++;if(r.status==='Improdutiva')cm[c].imp++;if(r.tr!=null&&!isNaN(r.tr)){cm[c].trSm+=Number(r.tr);cm[c].trCt++;}if(r.tp!=null&&!isNaN(r.tp)){cm[c].tpSm+=Number(r.tp);cm[c].tpCt++;}});
    const total=Object.values(cm).reduce((s,x)=>s+x.qtd,0)||1;
    let acum=0;
    const data=Object.values(cm).map(x=>({causa:x.causa,status:x.imp>x.qtd/2?'Improdutiva':'Produtiva',qtd:x.qtd,tr:x.trCt?x.trSm/x.trCt:null,tp:x.tpCt?x.tpSm/x.tpCt:null,diff:(x.trCt&&x.tpCt)?(x.trSm/x.trCt)-(x.tpSm/x.tpCt):null})).sort((a,b)=>b.qtd-a.qtd).slice(0,30).map(x=>{acum+=x.qtd;return Object.assign(x,{fr:x.qtd/total,facum:acum/total});});
    const box=document.getElementById('p12TableBox'); if(!box)return;
    _p12RenderPoloTables(rows);
    if(!data.length){box.innerHTML='<div class="p12-empty">Sem causas no recorte atual.</div>';return;}
    box.innerHTML='<div class="p12-table-wrap"><table class="p12-table"><thead><tr>'+['#','Causa','Status','Qtd','Fr%','Acum%','Tempo exec.','Tempo padrão','Dif.'].map(h=>`<th>${h}</th>`).join('')+'</tr></thead><tbody>'+data.map((r,i)=>{const cls=r.status==='Improdutiva'?'imp':'prod';const fmt=v=>v==null||isNaN(v)?'—':v.toFixed(1).replace('.',',')+' min';const pct=v=>(v*100).toFixed(1).replace('.',',')+'%';const diff=r.diff==null?'—':(r.diff>0?'+':'')+r.diff.toFixed(1).replace('.',',')+' min';return `<tr><td class="p12-num">${i+1}</td><td class="causa">${r.causa}</td><td><span class="p12-badge ${cls}">${r.status}</span></td><td class="p12-num">${r.qtd}</td><td class="p12-num">${pct(r.fr)}</td><td class="p12-num">${pct(r.facum)}</td><td class="p12-num">${fmt(r.tr)}</td><td class="p12-num">${fmt(r.tp)}</td><td class="p12-num">${diff}</td></tr>`;}).join('')+'</tbody></table></div>';

    if(typeof _p12RenderCauseDistributions==='function'){
      try{_p12RenderCauseDistributions(rows, data);}catch(e){console.warn('p12 dist erro',e);}
    }

  }
  window.p12R=p12R;


  // V131 — Tabela Equipes × Top 10 Causas por Polo
  function _p12RenderPoloTables(allRows){
    const wrap=document.getElementById('p12PoloBox');
    if(!wrap)return;
    if(!allRows||!allRows.length){wrap.innerHTML='';return;}
    const polos={};
    allRows.forEach(r=>{
      const p=String(r.base||'Sem Polo').trim()||'Sem Polo';
      (polos[p]=polos[p]||[]).push(r);
    });
    const sortedPolos=Object.keys(polos).sort((a,b)=>a.localeCompare(b,'pt-BR'));
    const fmtMin=v=>(v==null||isNaN(v))?'—':Number(v).toFixed(1).replace('.',',')+' min';
    const fmtNum=v=>(v==null||isNaN(v))?'—':Number(v).toFixed(1).replace('.',',');
    const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    wrap.innerHTML=sortedPolos.map(polo=>{
      const rows=polos[polo]||[];
      const causeQty={};
      rows.forEach(r=>{
        const c=String(r.causa||'Sem causa').trim()||'Sem causa';
        causeQty[c]=(causeQty[c]||0)+1;
      });
      const top10=Object.entries(causeQty)
        .sort((a,b)=>b[1]-a[1] || a[0].localeCompare(b[0],'pt-BR'))
        .slice(0,10).map(x=>x[0]);
      const teamData={};
      rows.forEach(r=>{
        const eq=String(r.eq||'Sem Equipe').trim()||'Sem Equipe';
        if(!teamData[eq])teamData[eq]={dias:new Set(),causaTr:{},allTrSm:0,allTrCt:0,qtd:0};
        const t=teamData[eq];
        if(r.dt)t.dias.add(r.dt);
        t.qtd++;
        if(r.tr!=null&&!isNaN(r.tr)){t.allTrSm+=Number(r.tr);t.allTrCt++;}
        const c=String(r.causa||'Sem causa').trim()||'Sem causa';
        if(top10.includes(c)){
          if(!t.causaTr[c])t.causaTr[c]={sm:0,ct:0};
          if(r.tr!=null&&!isNaN(r.tr)){t.causaTr[c].sm+=Number(r.tr);t.causaTr[c].ct++;}
        }
      });
      const eqs=Object.keys(teamData).sort((a,b)=>a.localeCompare(b,'pt-BR'));
      if(!eqs.length)return '';
      const head='<thead><tr><th class="p12p-eq">Equipe</th>'
        +top10.map(c=>`<th class="p12p-cause" title="${esc(c)}">${esc(c)}</th>`).join('')
        +'<th class="p12p-extra">Dias</th><th class="p12p-extra">Serv/dia</th><th class="p12p-extra">TMR Geral</th></tr></thead>';
      const body='<tbody>'+eqs.map(eq=>{
        const t=teamData[eq];
        const dias=t.dias.size;
        const servDia=dias?(t.qtd/dias):null;
        const tmrGeral=t.allTrCt?(t.allTrSm/t.allTrCt):null;
        const cells=top10.map(c=>{
          const x=t.causaTr[c]; const v=(x&&x.ct)?(x.sm/x.ct):null;
          return `<td class="p12-num">${fmtMin(v)}</td>`;
        }).join('');
        return `<tr><td class="p12p-eq">${esc(eq)}</td>${cells}<td class="p12p-extra">${dias||'—'}</td><td class="p12p-extra">${fmtNum(servDia)}</td><td class="p12p-extra p12p-tmrgeral">${fmtMin(tmrGeral)}</td></tr>`;
      }).join('')+'</tbody>';
      return `<div class="p12-card p12p-card"><div class="p12-head"><h3>TOP 10 causas por equipe — ${esc(polo)}</h3><span class="p12-note">${rows.length} atividades | ${eqs.length} equipes</span></div><div class="p12p-table-wrap"><table class="p12p-table">${head}${body}</table></div></div>`;
    }).join('') || '<div class="p12p-empty">Sem dados por polo no recorte atual.</div>';
  }


  // V132 — Ordenação clicável nas tabelas Causas por Polo
  function _p12SortCellValue(txt){
    const raw=String(txt==null?'':txt).trim();
    if(!raw || raw==='—')return {empty:true,num:null,str:''};
    let cleaned=raw.replace(/min/ig,'').replace(/%/g,'').replace(/\s/g,'');
    cleaned=cleaned.replace(/\./g,'').replace(',', '.').replace(/[^0-9.\-]/g,'');
    const n=Number(cleaned);
    if(Number.isFinite(n))return {empty:false,num:n,str:null};
    return {empty:false,num:null,str:raw.toLocaleLowerCase('pt-BR')};
  }
  function _p12AttachPoloTableSort(wrap){
    if(!wrap)return;
    wrap.querySelectorAll('table.p12p-table').forEach(table=>{
      const ths=Array.from(table.querySelectorAll('thead th'));
      ths.forEach((th,colIdx)=>{
        if(th.dataset.sortReady==='1')return;
        th.dataset.sortReady='1';
        th.classList.add('p12p-sortable');
        th.title=(th.title?th.title+'\n':'')+'Clique para ordenar crescente/decrescente';
        th.addEventListener('click',()=>{
          const dir=th.dataset.sortDir==='asc'?'desc':'asc';
          ths.forEach(h=>{h.classList.remove('p12p-asc','p12p-desc');delete h.dataset.sortDir;});
          th.dataset.sortDir=dir;
          th.classList.add(dir==='asc'?'p12p-asc':'p12p-desc');
          const tbody=table.tBodies&&table.tBodies[0];
          if(!tbody)return;
          const rows=Array.from(tbody.rows);
          rows.sort((ra,rb)=>{
            const a=_p12SortCellValue(ra.cells[colIdx]?ra.cells[colIdx].textContent:'');
            const b=_p12SortCellValue(rb.cells[colIdx]?rb.cells[colIdx].textContent:'');
            if(a.empty&&b.empty)return 0;
            if(a.empty)return 1;
            if(b.empty)return -1;
            let cmp=0;
            if(a.num!==null&&b.num!==null)cmp=a.num-b.num;
            else cmp=String(a.str??a.num).localeCompare(String(b.str??b.num),'pt-BR',{numeric:true,sensitivity:'base'});
            return dir==='asc'?cmp:-cmp;
          });
          rows.forEach(r=>tbody.appendChild(r));
        });
      });
    });
  }
  if(typeof _p12RenderPoloTables==='function' && typeof _p12RenderPoloTables_V131_ORIG==='undefined'){
    var _p12RenderPoloTables_V131_ORIG=_p12RenderPoloTables;
    _p12RenderPoloTables=function(allRows){
      _p12RenderPoloTables_V131_ORIG(allRows);
      _p12AttachPoloTableSort(document.getElementById('p12PoloBox'));
    };
  }

  // ── NAV ───────────────────────────────────────────────────────────────────
  [['nb1','p1',p1R],['nb2','p2',p2R],['nb3','p3',p3R],['nb4','p4',p4R],['nb5','p5',p5R],['nb6','p6',p6R],['nb7','p7',()=>{tlInitOnce();tlApply();}],['nb8','p8',p8R],['nb9','p9',p9R],['nb10','p10',p10R],['nb11','p11',p11R],['nb12','p12',p12R],['nb13','p13',p13R],['nb14','p14',p14R]].forEach(([bid,pid,rfn])=>{
    document.getElementById(bid).addEventListener('click',()=>{
      ['p1','p2','p3','p4','p5','p6','p7','p8','p9','p10','p11','p12','p13','p14'].forEach(p=>document.getElementById(p).classList.remove('on'));
      ['nb1','nb2','nb3','nb4','nb5','nb6','nb7','nb8','nb9','nb10','nb11','nb12','nb13','nb14'].forEach(b=>document.getElementById(b).classList.remove('on'));
      document.getElementById(pid).classList.add('on');
      document.getElementById(bid).classList.add('on');
      rfn();
    });
  });

  // Filtro destacado em cada página: alterna entre fórmulas oficiais e corrigidas no mesmo HTML.
  function rerenderFormulaMode(){
    p1R();
    p2R();
    p3R();
    p4R();
    p5R();
    p6R();
    p8R();
    if(typeof p9R==='function')p9R();
    if(typeof p10R==='function')p10R();
    if(typeof p11R==='function')p11R();
    if(typeof p13R==='function')p13R();
    if(document.getElementById('p7')?.classList.contains('on')){tlApply();}
  }
  function syncFormulaModeSelects(){
    document.querySelectorAll('.formulaModeSelect').forEach(sel=>{
      sel.value = USAR_OFICIAL ? 'oficial' : 'corrigido';
    });
  }
  function setFormulaMode(mode){
    USAR_OFICIAL = (mode === 'oficial');
    syncFormulaModeSelects();
    rerenderFormulaMode();
  }
  document.querySelectorAll('.formulaModeSelect').forEach(sel=>{
    sel.value = USAR_OFICIAL ? 'oficial' : 'corrigido';
    sel.addEventListener('change',()=>setFormulaMode(sel.value));
  });
  syncFormulaModeSelects();

  p1R();
});


// ═══════════════════════════════════════════════════════════════════════════
// TIMELINE EQUIPES — página p7   (integrado V46)
// ═══════════════════════════════════════════════════════════════════════════
function _tlInSel(vals,val){return Array.isArray(vals)&&vals.length>0&&vals.includes(String(val||''));}
function _tlDateRange(a,b){return (a&&b&&a>b)?[b,a]:[a,b];}
function _tlInDate(dt,a,b){const r=_tlDateRange(a,b);return (!r[0]||dt>=r[0])&&(!r[1]||dt<=r[1]);}
const TL_DATA = __PO_GZ(window.__PO_EXT.TL_DATA);
const TL_CAUSE_TP={"defeitoemconexaodemedidor": 30.0, "manutencaoentorno": 65.0, "ramaldeligacaosubstituido": 90.0, "endereconaolocalizado": 30.0, "defeitoemramaldeligacao": 60.0, "defeitoemconexao": 90.0, "jumppartido": 90.0, "defeitoemmedidor": 50.0, "degradacaomaterial": 140.0, "passaro": 50.0, "defeitotemporarionaoidentificado": 50.0, "defeitoemconcentradorrededat": 90.0, "defintcomcorrecaocoelce": 30.0, "defeitoemconexaoramalconcentrico": 60.0, "casafechada": 20.0, "vegetacao": 140.0, "roubo": 380.0, "defeitoemtransformador": 190.0, "condutorpartido": 300.0, "incidenciasemafetacao": 40.0, "animais": 70.0, "sobrecarga": 210.0, "transferenciaeretransferenciadecargas": 95.0, "padraoquebrado": 50.0, "ramalbambo": 60.0, "corpoestranho": 80.0, "pipa": 60.0, "estavanormal": 35.0, "condutortrancado": 65.0, "grandeclientedefeitointerno": 60.0, "descargasatmosfericas": 80.0, "arvoretombada": 270.0, "terceirosacidental": 100.0, "verificacaoniveldetensao": 60.0, "luzcortada": 20.0, "niveldetensaonormal": 50.0, "condutorbambo": 190.0, "oscilacaoprovocadaporterceiros": 35.0, "registroindevidodareclamacao": 30.0, "defeitointernocliente": 30.0, "arearisco": 45.0, "defeitoemchaveseccionadora": 190.0, "chuva": 60.0, "bornefundido": 50.0, "desligamentoemergencial": 175.0, "posteabalroado": 600.0, "vandalismo": 200.0, "defeitoemramalconcentrico": 60.0, "outrascausasdeterceiros": 45.0, "defeitoemisolador": 60.0, "erronamontagemouinstalacao": 170.0, "inundacao": 200.0, "deslgreligamentoporsolicitacaodocliente": 70.0, "falhaequipamentoprotecao": 110.0, "eloinadequado": 50.0, "falhadeajustedaprotecao": 180.0, "ucfechada": 30.0, "condutorsoltodoisolador": 120.0, "defeitonodisjuntornotrafo": 75.0, "incendio": 50.0, "falhademanobra": 60.0, "defeitoemreguladortensao": 80.0};
const TL_BASE_MS = new Date('2025-04-01T00:00:00').getTime();
function tlM2D(m){ return m==null?null:new Date(TL_BASE_MS+m*60000); }
function tlDiff(a,b){ if(a==null||b==null)return null; const v=b-a; return v>0?Math.round(v*10)/10:null; }

const TL_COLOR={'Plataforma':'#111','Deslocamento':'#4E79A7','Reparo':'#59A14F',
  'Reparo Improdutivo':'#E15759','Intervalo':'#8F8F8F','Almoço':'#F28E2B','Retorno a Base':'#111'};
const TL_ATIVS=['Plataforma','Deslocamento','Reparo','Reparo Improdutivo','Intervalo','Almoço','Retorno a Base'];
const TL_DARK=new Set(['Intervalo','Almoço']);
const TL_CARDS=[
  {key:'avgP',lbl:'Plataforma',  unit:'min',color:'#111',  hi:25,lo:null},
  {key:'avgD',lbl:'Deslocamento',unit:'min',color:'#4E79A7',hi:25,lo:9},
  {key:'avgR',lbl:'Reparo',      unit:'min',color:'#59A14F',hi:60,lo:9},
  {key:'avgI',lbl:'Intervalo',   unit:'min',color:'#8F8F8F',hi:10,lo:null},
  {key:'avgA',lbl:'Almoço',      unit:'min',color:'#F28E2B',hi:70,lo:null},
  {key:'avgRet',lbl:'Retorno Base',unit:'min',color:'#333',hi:40,lo:null},
  {key:'nRep',lbl:'Qtd Reparos', unit:'OS', color:'#2E7D32',hi:null,lo:null,dia:true},
  {key:'alrt',lbl:'Alertas 🔴',  unit:'',   color:'#B71C1C',hi:null,lo:null,dia:true},
];


function tlNormCause(v){
  return String(v||'')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g,'')
    .toLowerCase()
    .replace(/[^a-z0-9]/g,'');
}
function tlTempoPadraoCausa(causa){
  const k=tlNormCause(causa);
  const v=TL_CAUSE_TP[k];
  const n=Number(v);
  return Number.isFinite(n)?n:null;
}

function tlBars(r){
  const bs=[];
  const {ic,fc,lo,ii,fi,ret}=r;
  const firstAC=r.os.map(o=>o[0]).filter(v=>v!=null).reduce((a,b)=>a<b?a:b,Infinity);
  if(ic!=null&&firstAC!==Infinity){const d=tlDiff(ic,firstAC);if(d)bs.push({tp:'Plataforma',i:ic,f:firstAC,dur:d,nr:null,ca:null,bd:d>25});}
  for(let x=0;x<r.os.length;x++){
    const [ac,nl,lib,nr,ca,imp,res,obs,cod]=r.os[x];
    if(ac!=null&&nl!=null&&nl>ac){const d=tlDiff(ac,nl);if(d)bs.push({tp:'Deslocamento',i:ac,f:nl,dur:d,nr,ca,res,obs,cod,bd:d<9||d>25});}
    if(nl!=null&&lib!=null&&lib>nl){const d=tlDiff(nl,lib);if(d)bs.push({tp:imp?'Reparo Improdutivo':'Reparo',i:nl,f:lib,dur:d,nr,ca,res,obs,cod,bd:d<9||d>60});}
    if(x<r.os.length-1){const nAC=r.os[x+1][0];if(lib!=null&&nAC!=null&&nAC>lib){const d=tlDiff(lib,nAC);if(d&&d<300)bs.push({tp:'Intervalo',i:lib,f:nAC,dur:d,nr:null,ca:null,bd:d>10});}}
  }
  if(ii!=null&&fi!=null&&fi>ii){const d=tlDiff(ii,fi);if(d)bs.push({tp:'Almoço',i:ii,f:fi,dur:d,nr:null,ca:null,bd:d>70});}
  const lastLib=r.os.map(o=>o[2]).filter(v=>v!=null).reduce((a,b)=>a>b?a:b,-Infinity);
  if(lo!=null&&lastLib>-Infinity&&lo>lastLib){const d=tlDiff(lastLib,lo);const rv=ret!=null?ret:d;if(d)bs.push({tp:'Retorno a Base',i:lastLib,f:lo,dur:d,nr:null,ca:null,bd:rv>40,rv});}
  return bs.sort((a,b)=>a.i-b.i);
}


let TL_DATE_LABEL_TO_RAW={};

function tlSelectedRawDates(){
  return window.getMultiValues('tlDatems').map(v=>TL_DATE_LABEL_TO_RAW[v]||v);
}
function tlExtraDateIncludes(rawDate){
  const root=document.getElementById('tlDatems');

  // Enquanto o multiselect ainda não tiver sido construído,
  // o filtro complementar NÃO deve restringir a Timeline.
  if(!root || !root.querySelector('.ms-btn')) return true;

  const vals=tlSelectedRawDates();

  // Depois de inicializado:
  // - tudo marcado = todas as datas disponíveis;
  // - seleção parcial = somente as datas marcadas;
  // - nenhuma marcada = nenhum registro.
  return vals.length>0 && vals.includes(rawDate);
}
function tlDateChangeKeepPosition(){
  const root=document.getElementById('tlDatems');
  const menu=root?.querySelector('.ms-menu');
  const menuTop=menu?menu.scrollTop:0;
  const pageX=window.scrollX||0, pageY=window.scrollY||0;
  tlApply();
  requestAnimationFrame(()=>{
    if(root)root.classList.add('open');
    const menuNow=root?.querySelector('.ms-menu');
    if(menuNow)menuNow.scrollTop=menuTop;
    window.scrollTo(pageX,pageY);
  });
}
function tlRefreshDateOptions(renderAfter=true){
  const ini=document.getElementById('tlDataIni')?.value||'';
  const fim=document.getElementById('tlDataFim')?.value||'';
  let a=ini,b=fim;if(a&&b&&a>b){const t=a;a=b;b=t;}
  const dates=[...new Set(TL_DATA.map(r=>r.dt).filter(d=>(!a||d>=a)&&(!b||d<=b)))].sort();
  TL_DATE_LABEL_TO_RAW={};
  const labels=dates.map(d=>{
    const rec=TL_DATA.find(r=>r.dt===d);
    const label=rec?.dtd||d;
    TL_DATE_LABEL_TO_RAW[label]=d;
    return label;
  });
  window.setMultiOptions('tlDatems',labels,labels,tlDateChangeKeepPosition);
  if(renderAfter)tlApply();
}

let _tlInit=false;
function tlInitOnce(){
  if(_tlInit)return;
  if(!window.setMultiOptions || !window.getMultiValues || !window.setMultiValues){setTimeout(tlInitOnce,50);return;}
  _tlInit=true;
  const dates=[...new Set(TL_DATA.map(r=>r.dt))].sort().reverse();
  const selI=document.getElementById('tlDataIni');
  const selF=document.getElementById('tlDataFim');
  selI.innerHTML=''; selF.innerHTML='';
  dates.forEach(d=>{
    const r=TL_DATA.find(x=>x.dt===d);
    selI.add(new Option(r.dtd,d));
    selF.add(new Option(r.dtd,d));
  });
  // V178: por padrão mostra todo o intervalo disponível, do primeiro dia até ontem.
  const dIni=dates.length?dates[dates.length-1]:'';
  const dFim=dates.length?dates[0]:'';
  selI.value=dIni;
  selF.value=dFim;
  const pref=[...new Set(TL_DATA.map(r=>String(r.eq||'').slice(0,2)).filter(Boolean))].sort();
  window.setMultiOptions('tlPerms',['Manhã','Tarde','Noite'],['Manhã','Tarde','Noite'],tlApply);
  window.setMultiOptions('tlTipoEqms',['Operação','Extra'],['Operação','Extra'],tlApply);
  window.setMultiOptions('tlBasems',pref,pref.includes('SG')?['SG']:pref,tlApply);
  window.setMultiOptions('tlAtivms',TL_ATIVS,TL_ATIVS,tlApply);
  tlRefreshDateOptions(false);
  document.getElementById('tlScoreOrder')?.addEventListener('change',tlApply);

  if(selI.dataset.v188DateBound!=='1'){
    selI.dataset.v188DateBound='1';
    selI.addEventListener('change',()=>tlRefreshDateOptions(true));
  }
  if(selF.dataset.v188DateBound!=='1'){
    selF.dataset.v188DateBound='1';
    selF.addEventListener('change',()=>tlRefreshDateOptions(true));
  }


  const tlOrder=document.getElementById('tlScoreOrder');
  if(tlOrder && tlOrder.dataset.v188OrderBound!=='1'){
    tlOrder.dataset.v188OrderBound='1';
    tlOrder.addEventListener('change',tlApply);
  }

  tlRebuildEq(TL_DATA);
  tlApply();
}
function tlRebuildEq(recs){
  const eqs=[...new Set(recs.map(r=>r.eq).filter(Boolean))].sort();
  const root=document.getElementById('tlEqms');
  const prev=window.getMultiValues('tlEqms');
  const keep=prev.filter(e=>eqs.includes(e));

  // Regra de alternância na Timeline:
  // - Se o usuário clicou em "Selecionar todos" quando todas estavam marcadas,
  //   o filtro fica vazio de forma intencional e NÃO deve ser repovoado automaticamente.
  // - Se ainda é a primeira montagem da página, inicia com todas as equipes disponíveis.
  // - Se mudou data/prefixo/período e havia seleção parcial, preserva apenas as equipes ainda existentes.
  const jaInicializado = root && root.dataset.initialized === '1';
  const userCleared = root && root.dataset.userCleared === '1';
  let selected;
  if(userCleared){
    selected = [];
  }else if(jaInicializado){
    selected = keep.length ? keep : eqs;
  }else{
    selected = eqs;
  }
  window.setMultiOptions('tlEqms',eqs,selected,tlApply);
  if(root) root.dataset.userCleared = userCleared ? '1' : '0';
}
function tlAtivSelecionadas(){
  const vals=window.getMultiValues('tlAtivms');
  return vals.length?vals:TL_ATIVS;
}
function tlTipoEquipeFromEq(eq){
  const s=String(eq||'').trim().toUpperCase();
  if(!s)return '';

  // Regra principal do painel: 4º caractere de trás para frente.
  // Ex.: SG001SOE-B -> O = Operação | SG001SXE-B -> X = Extra.
  if(s.length>=4){
    const c=s.charAt(s.length-4);
    if(c==='O')return 'Operação';
    if(c==='X')return 'Extra';
    if(c==='P')return 'Perdas';
  }

  // Fallback específico da Timeline: alguns prefixos do Scanner aparecem encurtados,
  // como SG0001SX-A, onde o X fica no 3º caractere de trás para frente.
  // Sem esse fallback, o filtro Tipo Equipe remove todos os registros e a Timeline fica em branco.
  const antesDoSufixo=s.split('-')[0]||s;
  const finalCodigo=antesDoSufixo.slice(-3);
  if(finalCodigo.includes('X'))return 'Extra';
  if(finalCodigo.includes('O'))return 'Operação';

  return '';
}
function tlGetFiltered(){
  const vI=document.getElementById('tlDataIni').value,
        vF=document.getElementById('tlDataFim').value,
        vP=window.getMultiValues('tlPerms'),
        vT=window.getMultiValues('tlTipoEqms'),
        vB=window.getMultiValues('tlBasems'),
        eqs=window.getMultiValues('tlEqms'),
        atvs=tlAtivSelecionadas();
  const allAtiv=atvs.length===TL_ATIVS.length;
  return TL_DATA
    .filter(r=>window._v133TlFilter(r)&&_tlInDate(r.dt,vI,vF)&&tlExtraDateIncludes(r.dt)&&_tlInSel(vP,r.per||'')&&_tlInSel(vT,tlTipoEquipeFromEq(r.eq))&&(vB.length===0?false:vB.some(p=>String(r.eq||'').startsWith(p)))&&(eqs.length>0&&eqs.includes(r.eq)))
    .map(r=>{const bars=tlBars(r);return{...r,bars:allAtiv?bars:bars.filter(b=>atvs.includes(b.tp))};})
    .filter(r=>r.bars.length>0||allAtiv);
}

// ── V186: ordenação Timeline por Score Equipe × Dia ──────────────────────
function tlScoreMapForRecords(recs){
  const wanted=new Set((recs||[]).map(r=>`${r.dt}|${r.eq}`));
  const byDate={};

  (RAW||[]).forEach(r=>{
    const key=`${r.dt}|${r.eq}`;
    if(!wanted.has(key))return;
    if(!byDate[r.dt])byDate[r.dt]=[];
    byDate[r.dt].push(r);
  });

  const scoreMap={};
  Object.keys(byDate).forEach(dt=>{
    // aggEq é a mesma fonte de Score utilizada pelo Ranking.
    aggEq(byDate[dt]).forEach(t=>{
      scoreMap[`${dt}|${t.eq}`]=validNum(t.sc)?Number(t.sc):null;
    });
  });

  return scoreMap;
}

function tlOrderByTeamDayScore(recs){
  const mode=document.getElementById('tlScoreOrder')?.value||'';
  if(!mode)return recs;

  const scoreMap=tlScoreMapForRecords(recs);

  // Ordenação GLOBAL:
  // cada régua representa uma combinação Equipe × Dia e concorre
  // diretamente com todas as demais réguas do período selecionado.
  return [...recs].sort((a,b)=>{
    const sa=scoreMap[`${a.dt}|${a.eq}`];
    const sb=scoreMap[`${b.dt}|${b.eq}`];

    const va=validNum(sa), vb=validNum(sb);

    // Sem Score fica sempre no final.
    if(!va && !vb){
      const dc=String(a.dt||'').localeCompare(String(b.dt||''));
      return dc!==0 ? dc : String(a.eq||'').localeCompare(String(b.eq||''),'pt-BR');
    }
    if(!va)return 1;
    if(!vb)return -1;

    // Crescente = menor pontuação no topo.
    // Decrescente = maior pontuação no topo.
    if(sa!==sb){
      return mode==='asc' ? (sa-sb) : (sb-sa);
    }

    // Desempate apenas para estabilidade visual.
    const dc=String(a.dt||'').localeCompare(String(b.dt||''));
    return dc!==0 ? dc : String(a.eq||'').localeCompare(String(b.eq||''),'pt-BR');
  });
}

function tlApply(){
  const vI=document.getElementById('tlDataIni').value,
        vF=document.getElementById('tlDataFim').value,
        vP=window.getMultiValues('tlPerms'),
        vT=window.getMultiValues('tlTipoEqms'),
        vB=window.getMultiValues('tlBasems');
  tlRebuildEq(TL_DATA.filter(r=>window._v133TlFilter(r)&&_tlInDate(r.dt,vI,vF)&&tlExtraDateIncludes(r.dt)&&_tlInSel(vP,r.per||'')&&_tlInSel(vT,tlTipoEquipeFromEq(r.eq))&&(vB.length===0?false:vB.some(p=>String(r.eq||'').startsWith(p)))));
  const recs=tlOrderByTeamDayScore(tlGetFiltered());
  tlCards(recs);tlDraw(recs);
  const selI=document.getElementById('tlDataIni'), selF=document.getElementById('tlDataFim');
  const txtI=selI.options[selI.selectedIndex]?.text||'';
  const txtF=selF.options[selF.selectedIndex]?.text||'';
  const periodo=(vP.length===0?'Nenhum período':(vP.length===3?'Todos os períodos':vP.join(', ')));
  document.getElementById('tlSub').textContent='Scanner Deslocamentos · RJ · '+txtI+' até '+txtF+' · '+periodo;
}
function tlReset(){
  const _tlOrd=document.getElementById('tlScoreOrder');if(_tlOrd)_tlOrd.value='';
  const dates=[...new Set(TL_DATA.map(r=>r.dt))].sort().reverse();
  const dIni=dates.length?dates[dates.length-1]:'';
  const dFim=dates.length?dates[0]:'';
  document.getElementById('tlDataIni').value=dIni;
  document.getElementById('tlDataFim').value=dFim;
  const pref=[...new Set(TL_DATA.map(r=>String(r.eq||'').slice(0,2)).filter(Boolean))];
  window.setMultiValues('tlPerms',['Manhã','Tarde','Noite']);
  window.setMultiValues('tlTipoEqms',['Operação','Extra']);
  window.setMultiValues('tlBasems',pref.includes('SG')?['SG']:pref);
  window.setMultiValues('tlAtivms',TL_ATIVS);
  const tlEqRoot=document.getElementById('tlEqms');
  if(tlEqRoot) tlEqRoot.dataset.userCleared='0';
  tlRebuildEq(TL_DATA.filter(r=>_tlInSel(['Manhã','Tarde','Noite'],r.per||'')&&_tlInSel(['Operação','Extra'],tlTipoEquipeFromEq(r.eq))));
  tlApply();
}
function tlCards(recs){
  let sP=0,nP=0,sD=0,nD=0,sR=0,nR=0,sI=0,nI=0,sA=0,nA=0,sRet=0,nRet=0;
  let sRepDia=0,nRepDia=0,sAltDia=0,nAltDia=0;
  recs.forEach(r=>{
    // Cartões em média por equipe/dia: evita somatório quando o filtro seleciona apenas 1 dia.
    const allBars=tlBars(r);
    const pl=allBars.filter(b=>b.tp==='Plataforma'),de=allBars.filter(b=>b.tp==='Deslocamento'),
          re=allBars.filter(b=>b.tp==='Reparo'||b.tp==='Reparo Improdutivo'),
          it=allBars.filter(b=>b.tp==='Intervalo'),al=allBars.filter(b=>b.tp==='Almoço'),
          rt=allBars.filter(b=>b.tp==='Retorno a Base');
    if(pl.length){sP+=pl.reduce((s,b)=>s+b.dur,0)/pl.length;nP++;}
    if(de.length){sD+=de.reduce((s,b)=>s+b.dur,0)/de.length;nD++;}
    if(re.length){sR+=re.reduce((s,b)=>s+b.dur,0)/re.length;nR++;}
    if(it.length){sI+=it.reduce((s,b)=>s+b.dur,0)/it.length;nI++;}
    if(al.length){sA+=al.reduce((s,b)=>s+b.dur,0)/al.length;nA++;}
    if(rt.length){sRet+=(rt[0].rv!=null?rt[0].rv:rt[0].dur);nRet++;}
    const qtdRep=(r.nr!=null&&!isNaN(r.nr))?Number(r.nr):((r.nos!=null&&!isNaN(r.nos))?Number(r.nos):re.length);
    sRepDia+=qtdRep;nRepDia++;
    sAltDia+=allBars.filter(b=>b.bd).length;nAltDia++;
  });
  const avg=(s,n)=>n>0?Math.round(s/n*10)/10:null;
  const eqDias=recs.length||0;
  const vals={
    avgP:avg(sP,nP),avgD:avg(sD,nD),avgR:avg(sR,nR),avgI:avg(sI,nI),avgA:avg(sA,nA),avgRet:avg(sRet,nRet),
    nRep:avg(sRepDia,nRepDia),alrt:avg(sAltDia,nAltDia)
  };
  const el=document.getElementById('tlCards');el.innerHTML='';
  TL_CARDS.forEach(def=>{
    const v=vals[def.key];
    const isAl=v!=null&&((def.hi!=null&&v>def.hi)||(def.lo!=null&&v<def.lo));
    const c=document.createElement('div');c.className='tl-card';c.style.background=def.color;
    const disp=v!=null?(Number.isInteger(v)?v:v.toFixed(1)):'—';
    const sub=def.dia?`${def.unit} · média por equipe/dia · ${eqDias} eq-dia`:`${def.unit} · média · ${eqDias} eq-dia`;
    c.innerHTML=`<div class="tl-cl">${def.lbl}</div><div class="tl-cv${isAl?' tl-alert':''}">${disp}</div><div class="tl-cu">${sub}</div>`;
    el.appendChild(c);
  });
}
function tlDraw(recs){
  const labEl=document.getElementById('tlLabels'),canEl=document.getElementById('tlCanvas'),axEl=document.getElementById('tlAxis');
  labEl.innerHTML='';canEl.innerHTML='';axEl.innerHTML='';
  const tlRowScoreMap=tlScoreMapForRecords(recs);
  if(!recs.length){labEl.innerHTML='';canEl.style.width='100%';axEl.style.width='100%';canEl.innerHTML='<div class="tl-nodata">Nenhuma equipe para os filtros selecionados.</div>';return;}

  // Com vários dias selecionados, desenha cada linha pela hora do dia.
  // Isso evita que os dias seguintes fiquem deslocados para muito longe à direita.
  const dayBase=(r)=>{
    const cand=[r.ic,r.fc,r.lo,r.ii,r.fi].concat((r.bars||[]).flatMap(b=>[b.i,b.f])).filter(v=>v!=null);
    if(!cand.length)return 0;
    return Math.floor(Math.min(...cand)/1440)*1440;
  };
  const local=(m,r)=>m==null?null:(m-dayBase(r));

  let tMin=Infinity,tMax=-Infinity;
  recs.forEach(r=>{
    [r.ic,r.fc].forEach(m=>{const lm=local(m,r);if(lm!=null){tMin=Math.min(tMin,lm);tMax=Math.max(tMax,lm);}});
    r.bars.forEach(b=>{const li=local(b.i,r),lf=local(b.f,r);if(li!=null){tMin=Math.min(tMin,li);}if(lf!=null){tMax=Math.max(tMax,lf);}});
  });
  if(!isFinite(tMin))return;
  tMin=Math.max(0,Math.floor(tMin/60)*60);
  tMax=Math.ceil(tMax/60)*60;
  if(tMax<=tMin)tMax=tMin+60;
  const totM=tMax-tMin;
  const panW=document.getElementById('tlPanel').offsetWidth||1100;
  const PPM=Math.max((panW-150)/totM,1.35);
  const cW=Math.max(900,Math.round(totM*PPM));
  const rowH=38;
  const bodyH=Math.max(490,recs.length*rowH);
  canEl.style.width=cW+'px';axEl.style.width=cW+'px';
  canEl.style.minHeight=bodyH+'px';labEl.style.minHeight=bodyH+'px';
  function px(m,r){const lm=local(m,r);return lm==null?null:Math.round((lm-tMin)*PPM);}
  function fmtLocal(m){
    const mm=((Math.round(m)%1440)+1440)%1440;
    const h=String(Math.floor(mm/60)).padStart(2,'0');
    const mi=String(mm%60).padStart(2,'0');
    return `${h}:${mi}`;
  }
  const grids=[];for(let m=tMin;m<=tMax;m+=60)grids.push(m);
  grids.forEach(m=>{const x=Math.round((m-tMin)*PPM);const gl=document.createElement('div');gl.className='tl-gline';gl.style.left=x+'px';gl.style.height=bodyH+'px';canEl.appendChild(gl);});
  const showDate=(document.getElementById('tlDataIni').value!==document.getElementById('tlDataFim').value);
  recs.forEach(r=>{
    const lbl=document.createElement('div');lbl.className='tl-rlabel';
    lbl.textContent=showDate?r.eq+' '+r.dtd:r.eq;

    const rowScore=tlRowScoreMap[`${r.dt}|${r.eq}`];
    const scoreOk=validNum(rowScore);
    const scoreTxt=scoreOk ? Number(rowScore).toFixed(1).replace('.',',') : 'Sem pontuação';

    // Tooltip nativo de fallback.
    lbl.title=r.eq+' · '+r.dtd+' · '+r.per+' · Pontuação: '+scoreTxt;

    // Tooltip visual da própria Timeline.
    lbl.style.cursor='help';
    lbl.addEventListener('mouseenter',e=>{
      const TT=document.getElementById('tlTT');
      if(!TT)return;

      TT.innerHTML=`<b>${r.eq}</b>
        <div class="ttr"><span class="ttk">Data</span><span class="ttv">${r.dtd}</span></div>
        <div class="ttr"><span class="ttk">Período</span><span class="ttv">${r.per||'—'}</span></div>
        <div class="ttr"><span class="ttk">Pontuação</span><span class="ttv"><b>${scoreTxt}</b></span></div>`;

      TT.style.display='block';
      tlMoveTT(e);
    });
    lbl.addEventListener('mousemove',tlMoveTT);
    lbl.addEventListener('mouseleave',()=>{
      const TT=document.getElementById('tlTT');
      if(TT)TT.style.display='none';
    });

    labEl.appendChild(lbl);
    const crow=document.createElement('div');crow.className='tl-crow';
    r.bars.forEach(b=>{
      const x1=px(b.i,r),x2=px(b.f,r);if(x1===null||x2===null)return;
      const w=Math.max(x2-x1,1);
      const bar=document.createElement('div');bar.className='tl-bar';
      bar.style.left=x1+'px';bar.style.width=w+'px';bar.style.background=TL_COLOR[b.tp]||'#999';
      if(b.tp==='Retorno a Base')bar.style.opacity='0.78';
      if(w>16){const bl=document.createElement('div');bl.className='tl-blbl'+(TL_DARK.has(b.tp)?' tl-dk':'');bl.textContent=Math.round(b.dur);bar.appendChild(bl);}
      bar.addEventListener('mouseenter',e=>{
        const TT=document.getElementById('tlTT');
        const fmt=m=>{const d=tlM2D(m);return d?d.toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}):'—';};
        TT.innerHTML=`<b>${b.tp}</b>
          <div class="ttr"><span class="ttk">Equipe</span><span class="ttv">${r.eq}</span></div>
          <div class="ttr"><span class="ttk">Data</span><span class="ttv">${r.dtd}</span></div>
          ${b.nr?`<div class="ttr"><span class="ttk">OS</span><span class="ttv">${b.nr}</span></div>`:''}
          <div class="ttr"><span class="ttk">Início</span><span class="ttv">${fmt(b.i)}</span></div>
          <div class="ttr"><span class="ttk">Fim</span><span class="ttv">${fmt(b.f)}</span></div>
          <div class="ttr"><span class="ttk">Duração</span><span class="ttv">${Math.round(b.dur)} min</span></div>
          ${(b.tp==='Reparo'||b.tp==='Reparo Improdutivo')?`<div class="ttr"><span class="ttk">Tempo padrão</span><span class="ttv">${(()=>{const _tp=tlTempoPadraoCausa(b.ca);return _tp!=null?_tp.toFixed(1).replace('.',',')+' min':'—';})()}</span></div>`:''}
          ${b.rv!=null?`<div class="ttr"><span class="ttk">Retorno</span><span class="ttv">${b.rv} min</span></div>`:''}
          ${b.ca&&b.ca.trim()?`<div class="ttr"><span class="ttk">Causa</span><span class="ttv" style="max-width:140px;white-space:normal">${b.ca}</span></div>`:''}
          ${b.res&&String(b.res).trim()?`<div class="ttr"><span class="ttk">Resultado</span><span class="ttv">${tlSafeV178(b.res)}</span></div>`:''}
          ${b.cod&&String(b.cod).trim()?`<div class="ttr"><span class="ttk">Cód. Resultado</span><span class="ttv">${tlSafeV178(b.cod)}</span></div>`:''}
          ${b.obs&&String(b.obs).trim()?`<div class="tl-ttobs"><strong>Observação</strong>${tlSafeV178(b.obs)}</div>`:''}
          ${b.bd?'<div class="ttwarn">⚠ Fora do limite</div>':''}`;
        TT.style.display='block';tlMoveTT(e);
      });
      bar.addEventListener('mousemove',tlMoveTT);
      bar.addEventListener('mouseleave',()=>document.getElementById('tlTT').style.display='none');
      crow.appendChild(bar);
      if(b.bd){const brd=document.createElement('div');brd.className='tl-bbrd';brd.style.left=x1+'px';brd.style.width=w+'px';crow.appendChild(brd);}
    });
    if(r.ic!=null){const x=px(r.ic,r);if(x!==null){const tk=document.createElement('div');tk.className='tl-tick-mark';tk.style.left=x+'px';tk.style.background='#0000FF';crow.appendChild(tk);}}
    if(r.fc!=null){const x=px(r.fc,r);if(x!==null){const tk=document.createElement('div');tk.className='tl-tick-mark';tk.style.left=x+'px';tk.style.background='#FF0000';crow.appendChild(tk);}}
    canEl.appendChild(crow);
  });
  grids.forEach(m=>{const x=Math.round((m-tMin)*PPM);const lbl=document.createElement('div');lbl.className='tl-axlbl';lbl.style.left=x+'px';lbl.textContent=fmtLocal(m);axEl.appendChild(lbl);});
}
function tlMoveTT(e){
  const TT=document.getElementById('tlTT');
  let x=e.clientX+14,y=e.clientY-10;
  if(x+270>window.innerWidth)x=e.clientX-274;
  if(y+185>window.innerHeight)y=e.clientY-190;
  TT.style.left=x+'px';TT.style.top=y+'px';
}
window.addEventListener('resize',()=>{if(document.getElementById('p7').classList.contains('on'))tlDraw(tlOrderByTeamDayScore(tlGetFiltered()));});
// ═══════════════════════════════════════════════════════════════════════════

