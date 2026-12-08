(() => {
'use strict';

const COLORS = {
  blue:'#0057a8', blue2:'#0075c9', navy:'#173d5b', green:'#2f8b43', green2:'#4cae50',
  red:'#e40046', orange:'#f39200', gray:'#9aa8b2', light:'#dce5ec', bt:'#0b4f86', mt:'#6fa8dc'
};
const MONTHS = ['JAN','FEV','MAR','ABR','MAI','JUN','JUL','AGO','SET','OUT','NOV','DEZ'];
const MONTHS_LONG = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
const DEFAULT_TARGETS = {
  TMA:[602,557,482,391,328,318,321,347,327,368,389,419],
  TMP:[469,434,375,304,256,247,250,270,255,287,303,326],
  TMD:[49,45,39,32,27,26,26,28,27,30,32,34],
  TME:[85,79,68,55,46,45,45,49,46,52,55,59]
};
const FINAL_STATES = ['CUMPLIMENTADO','CERRADO','VALIDADO','CONCLUIDO','CONCLUÍDO','FINALIZADO','ENCERRADO','FECHADO'];
const ACTIVE_TOKENS = ['ACTIVO','ATIVO','ABERTO','EM CURSO','PENDENTE','DESPACHADO','AGUARDANDO'];
const INVALID_TEAM = new Set(['','-','--','---','N/D','NA','N/A','NULL','SEM EQUIPE','0']);
const DB_NAME = 'EmergencyTMAPlatformV4';
const DB_VERSION = 1;
const STORE_NAME = 'state';
const RECURRENCE_WINDOW_DAYS = 15;

const state = {
  incidents:[], tma:[], modal:[], callbacks:[], callbackMap:new Map(), targets:structuredClone(DEFAULT_TARGETS), useIncAsTma:true,
  meta:{incidents:null,tma:null,modal:null,callbacks:null,mappings:{}},
  filters:{dateStart:'',dateEnd:'',tension:'ALL',service:'ALL',shift:'ALL',shiftBasis:'END',process:'ALL',cause:'ALL',team:'ALL',feeder:'ALL',set:'ALL'},
  activeTab:'realtime', pending:{incidents:null,tma:null,modal:null,callbacks:null},
  actions:[], alerts:[], quality:{}, renderTimer:null, detailRows:[], detailExportRows:[], detailFile:'detalhamento',
  tableSort:{rtProcessSummary:{index:1,dir:'desc'},rtVehicleSummary:{index:1,dir:'desc'},rtCallbackStatus:{index:1,dir:'asc'}}, rtCallbackFilter:'ALL', rtCallbackSearch:''
};

const $ = (id) => document.getElementById(id);
const qsa = (sel, root=document) => [...root.querySelectorAll(sel)];
const esc = (v) => String(v ?? '').replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
const norm = (v) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]+/g,' ').trim();
const compactNorm = (v) => norm(v).replace(/\s+/g,'');
const clamp = (n,a,b) => Math.min(b,Math.max(a,n));
const sum = (arr) => arr.reduce((a,b)=>a+(Number.isFinite(b)?b:0),0);
const mean = (arr) => { const v=arr.filter(Number.isFinite); return v.length?sum(v)/v.length:null; };
const median = (arr) => { const v=arr.filter(Number.isFinite).sort((a,b)=>a-b); if(!v.length)return null; const m=Math.floor(v.length/2); return v.length%2?v[m]:(v[m-1]+v[m])/2; };
const round = (n,d=0) => Number.isFinite(n)?Number(n.toFixed(d)):null;
const fmtInt = (n) => Number.isFinite(n)?Math.round(n).toLocaleString('pt-BR'):'—';
const fmt1 = (n) => Number.isFinite(n)?n.toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1}):'—';
const fmt2 = (n) => Number.isFinite(n)?n.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}):'—';
const fmtPct = (n,d=1) => Number.isFinite(n)?`${n.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d})}%`:'—';
const fmtMin = (n) => Number.isFinite(n)?`${fmtInt(n)} min`:'—';
const pad2 = (n) => String(n).padStart(2,'0');
const isoDate = (d) => d instanceof Date && !isNaN(d)?`${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`:'';
const brDate = (d,withTime=false) => d instanceof Date && !isNaN(d) ? d.toLocaleString('pt-BR', withTime?{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}:{day:'2-digit',month:'2-digit',year:'numeric'}) : '—';
const dateKey = (d) => isoDate(d);
const dayStart = (d) => new Date(d.getFullYear(),d.getMonth(),d.getDate());
const dayEnd = (d) => new Date(d.getFullYear(),d.getMonth(),d.getDate(),23,59,59,999);
const daysBetween = (a,b) => (dayStart(b)-dayStart(a))/86400000;
const minutesBetween = (a,b) => (b-a)/60000;
const hoursBetween = (a,b) => (b-a)/3600000;
const unique = (arr) => [...new Set(arr.filter(v=>v!==null&&v!==undefined&&String(v).trim()!==''))];
const groupBy = (arr,fn) => { const m=new Map(); for(const x of arr){const k=fn(x);if(!m.has(k))m.set(k,[]);m.get(k).push(x);} return m; };
const sortDesc = (arr,fn) => [...arr].sort((a,b)=>(fn(b)||0)-(fn(a)||0));
const topN = (entries,n=10) => [...entries].sort((a,b)=>b[1]-a[1]).slice(0,n);
const truthyText = (v) => ['SIM','S','YES','TRUE','1'].includes(norm(v));
const placeholder = (v) => INVALID_TEAM.has(norm(v));

function toast(message,type='success',timeout=3200){
  const el=document.createElement('div'); el.className=`toast ${type}`; el.textContent=message; $('toastZone').appendChild(el);
  setTimeout(()=>el.remove(),timeout);
}
function setLoading(on,text='Processando...'){ $('loading').classList.toggle('hidden',!on); $('loadingText').textContent=text; }
function debounce(fn,wait=220){let t;return(...args)=>{clearTimeout(t);t=setTimeout(()=>fn(...args),wait)}}
function safeFileName(s){return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9_-]+/g,'_').replace(/^_+|_+$/g,'').slice(0,80)||'exportacao'}

function toNumber(v){
  if(v===null||v===undefined||v==='') return null;
  if(typeof v==='number') return Number.isFinite(v)?v:null;
  if(v instanceof Date) return null;
  let s=String(v).trim(); if(!s||['-','--','---','N/A','NA'].includes(norm(s)))return null;
  s=s.replace(/R\$/gi,'').replace(/\s/g,'');
  if(/^[-+]?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s=s.replace(/\./g,'').replace(',','.');
  else if(/^[-+]?\d+(,\d+)$/.test(s)) s=s.replace(',','.');
  else s=s.replace(/,/g,'');
  const n=Number(s); return Number.isFinite(n)?n:null;
}
function durationToMinutes(v){
  if(typeof v==='number') return v<2?v*1440:v;
  const s=String(v??'').trim(); if(!s)return null;
  const m=s.match(/^(\d+):([0-5]?\d)(?::([0-5]?\d))?$/); if(m)return Number(m[1])*60+Number(m[2])+Number(m[3]||0)/60;
  return toNumber(v);
}
function excelSerialToDate(serial,date1904=false){
  if(!Number.isFinite(serial))return null;
  const whole=Math.floor(serial),fraction=serial-whole;
  const epoch=date1904?Date.UTC(1904,0,1):Date.UTC(1899,11,30);
  const utc=new Date(epoch+whole*86400000+Math.round(fraction*86400000));
  return new Date(utc.getUTCFullYear(),utc.getUTCMonth(),utc.getUTCDate(),utc.getUTCHours(),utc.getUTCMinutes(),utc.getUTCSeconds(),utc.getUTCMilliseconds());
}
function parseDate(v){
  if(v instanceof Date && !isNaN(v)) return new Date(v.getTime());
  if(typeof v==='number' && v>20000 && v<100000) return excelSerialToDate(v,false);
  if(v===null||v===undefined)return null;
  const s=String(v).trim(); if(!s||['-','--','---','N/A','NA','NULL'].includes(norm(s)))return null;
  let m=s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})(?:[ T](\d{1,2}):?(\d{2})?(?::?(\d{2}))?)?$/);
  if(m){const d=new Date(Number(m[3]),Number(m[2])-1,Number(m[1]),Number(m[4]||0),Number(m[5]||0),Number(m[6]||0));return isNaN(d)?null:d;}
  m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):?(\d{2})?(?::?(\d{2}))?)?/);
  if(m){const d=new Date(Number(m[1]),Number(m[2])-1,Number(m[3]),Number(m[4]||0),Number(m[5]||0),Number(m[6]||0));return isNaN(d)?null:d;}
  const d=new Date(s); return isNaN(d)?null:d;
}
function normalizeIncidentNumber(v){
  if(v===null||v===undefined)return '';
  let s=String(v).trim().replace(/\.0$/,'');
  if(/^\d+$/.test(s)&&s.length<10)s=s.padStart(10,'0');
  return s;
}
function shiftOf(d){ if(!(d instanceof Date)||isNaN(d))return '—'; const h=d.getHours(); if(h>=23||h<=6)return 'A'; if(h>=7&&h<=14)return 'B'; return 'C'; }
function tensionGroup(raw){const n=norm(raw);if(n.includes('BT'))return 'BT';if(n.includes('MT'))return 'MT';if(n==='AT'||n.includes('ALTA TENSAO'))return 'AT';return n||'OUTROS';}
function validTeam(code){
  const raw=String(code??'').trim();
  const c=norm(raw);
  if(!raw||!c)return false;
  const invalid=['N A','N D','NA','NULL','SEM EQUIPE','SEM EQUIPE ATRIBUIDA','SEM EQUIPE ATRIBUÍDA','SEM EQUIPE DESLOCADA','0','0 0','---','--','-','N/A'];
  if(invalid.includes(c))return false;
  if(c.includes('SEM EQUIPE'))return false;
  return true;
}
function isRemote(cause){return norm(cause).includes('ATENDIMENTO REMOTO');}
function classifyProcess(codeRaw){
  const cod=String(codeRaw??'').trim(); const u=cod.toUpperCase();
  const starts=(p)=>u.startsWith(p); const contains=(p)=>u.includes(p); const afterSG=starts('SG')?u:'';
  if(starts('CP'))return 'APOIO CAMPOS';
  if(starts('MC'))return 'APOIO MACAÉ';
  if(starts('AR'))return 'APOIO ARARUAMA';
  if(starts('NI'))return 'APOIO NITERÓI';
  if(starts('PE'))return 'APOIO SERRANA';
  if(u==='MG005SLP-B'||u==='MG026LRP-B')return 'CORTE E RELIGAÇÃO';
  if(starts('MG'))return 'APOIO MAGÉ';
  if(starts('CF'))return 'APOIO CABO FRIO';
  if(starts('SG')&&['SXE','LXE','RXE','SX','SOE','ROE','LOE'].some(x=>afterSG.includes(x)))return 'INSOURCING OFICIAL';
  if(starts('SG')&&['SOP','LOP','ROP'].some(x=>afterSG.includes(x)))return 'OFICIAL 3C';
  if(starts('SG')&&['LRP','SRP'].some(x=>afterSG.includes(x)))return 'CORTE E RELIGAÇÃO';
  if(contains('OSM'))return 'OSM';
  if(starts('SG')&&contains('ORD2'))return 'ORD2';
  if(['LPE','PPP','LPP','PPE'].some(x=>contains(x)))return 'PERDAS';
  if(starts('SG')&&['LLP','SLP'].some(x=>afterSG.includes(x)))return 'NOVAS LIGAÇÕES';
  if(starts('SG')&&contains('SMP'))return 'MANUTENÇÃO COMPEL';
  if(starts('SG')&&contains('SME'))return 'MANUTENÇÃO';
  if(starts('SG')&&['SDE','SDP'].some(x=>afterSG.includes(x)))return 'PODA';
  if(contains('---')||!validTeam(u))return 'SEM EQUIPE';
  return 'FORA DO PADRÃO';
}

function classifyVehicle(codeRaw){
  const code=String(codeRaw??'').trim().toUpperCase();
  if(!code||code.includes('---')||code.length<6)return 'FORA DO PADRÃO';
  return ({S:'Cesto',L:'Leve',R:'Tracionado',M:'Metropolitana'})[code[5]]||'FORA DO PADRÃO';
}
function isProgrammed(r){return norm(r?.cause).includes('PROGRAMADA');}
function isUnproductive(r){return norm(r?.priority).includes('IMPRODUTIV');}
function isOsm(r){return truthyText(r?.osm)||norm(r?.process)==='OSM'||norm(r?.team).includes('OSM');}
function conhValue(r){
  if(Number.isFinite(r?.conh))return Math.max(0,r.conh);
  if(Number.isFinite(r?.chiTmp))return Math.max(0,r.chiTmp);
  if(Number.isFinite(r?.affected)&&Number.isFinite(r?.tma))return Math.max(0,r.affected*r.tma/60);
  return 0;
}
function callbackOutcome(c){return String(c?.returnType||c?.result||c?.action||c?.reason||c?.contact||'NÃO INFORMADO').trim()||'NÃO INFORMADO';}
function looksLikeBrUser(v){return /^BR[\s._-]*\d+/i.test(String(v??'').trim());}
function callbackDisplayUser(c){
  const candidates=[c?.userName,c?.user,c?.userId].map(v=>String(v??'').trim()).filter(Boolean);
  for(const value of candidates){
    const embedded=value.match(/^BR[\s._-]*\d+\s*[-–—:]\s*(.+)$/i);
    if(embedded&&embedded[1]&&!looksLikeBrUser(embedded[1]))return embedded[1].trim();
    if(!looksLikeBrUser(value))return value;
  }
  return 'NÃO INFORMADO';
}
const REALTIME_CITIES=[
  {name:'São Gonçalo',lat:-22.8268,lon:-43.0634},
  {name:'Niterói',lat:-22.8832,lon:-43.1034},
  {name:'Itaboraí',lat:-22.7446,lon:-42.8595},
  {name:'Tanguá',lat:-22.7303,lon:-42.7146},
  {name:'Rio Bonito',lat:-22.7181,lon:-42.6276}
];
function realtimeMunicipality(r){
  const text=norm([r?.branch,r?.pole,r?.set,r?.electricPoint,r?.observation].filter(Boolean).join(' '));
  if(text.includes('SAO GONCALO'))return 'São Gonçalo';
  if(text.includes('NITEROI'))return 'Niterói';
  if(text.includes('ITABORAI'))return 'Itaboraí';
  if(text.includes('TANGUA'))return 'Tanguá';
  if(text.includes('RIO BONITO'))return 'Rio Bonito';
  return '';
}

function ntSegment(r){const n=norm(r?.ntRaw);if(n.includes('MT'))return 'MT';if(n.includes('BT'))return 'BT';if(n.includes('AT'))return 'AT';return n||'OUTROS';}

function isActiveRecord(r){
  const s=norm(r.state); if(ACTIVE_TOKENS.some(t=>s.includes(t)))return true;
  if(!r.endDate && !FINAL_STATES.some(t=>s.includes(norm(t))))return true;
  return false;
}
function isFinalRecord(r){return !isActiveRecord(r) && !!r.endDate;}
function affectedClients(r){return Math.max(0,...[r.clientsCurrent,r.clients3,r.clientsMax,r.notices].filter(Number.isFinite));}
function serviceClass(r){
  // No Tempo Real, qualquer equipe atribuída diferente dos marcadores de ausência
  // tem prioridade sobre causa/status e deve ser considerada “com equipe”.
  if(validTeam(r?.team)||(r?._dataset==='modal'&&validTeam(r?.teamAssigned)))return 'WITH';
  if(isRemote(r?.cause))return 'REMOTE';
  return 'WITHOUT';
}
function targetForDate(metric,d){if(!(d instanceof Date)||isNaN(d))return null;return state.targets[metric]?.[d.getMonth()]??null;}
function targetMean(rows,metric){return mean(rows.map(r=>targetForDate(metric,r.endDate||r.startDate)).filter(Number.isFinite));}
function excessMinutes(r){const target=targetForDate('TMA',r.endDate||r.startDate);return Number.isFinite(r.tma)&&Number.isFinite(target)?Math.max(0,r.tma-target):0;}
function periodDays(){
  const a=parseDate(state.filters.dateStart),b=parseDate(state.filters.dateEnd); if(!a||!b)return 1; return Math.max(1,Math.round(daysBetween(a,b))+1);
}

const HEADER_ALIASES = {
  number:['NUMERO','NÚMERO','NUMERO INCIDENCIA','NUMERO DA INCIDENCIA','INCIDENCIA','N INCIDENCIA','ID INCIDENCIA'],
  nt:['NT','TENSAO','NIVEL DE TENSAO','NÍVEL DE TENSÃO'], state:['ESTADO','STATUS','SITUACAO','SITUAÇÃO'],
  startDate:['DATA INICIO','DATA INÍCIO','DT INICIO','INICIO','ABERTURA','DATA ABERTURA','DATA'],
  endDate:['DATA FIM','DT FIM','FIM','DATA ENCERRAMENTO','DATA CONCLUSAO','DATA CONCLUSÃO'],
  prevDate:['DATA PREV ATENDIMENTO','PREVISAO ATENDIMENTO','DATA PREVISAO','DATA PREVISÃO'], duration:['DURACAO','DURAÇÃO'],
  pole:['POLO'], branch:['SUCURSAL','BASE','REGIONAL'], cause:['CAUSA','CAUSA FINAL','DESCRICAO CAUSA'],
  clientsCurrent:['CLTS ATUAL','CLI ATUAL','CLIENTES ATUAL','CLI AF ATUAL'], clients24:['CLI AF 24HS ATUAL','CLI AF > 24HS ATUAL','CLIENTES AFETADOS 24H'],
  norm3:['NORM 3 MIN','NORM < 3 MIN','CLI NORM < 3 MIN'], clients3:['CLI AF 3 MIN','CLIENTES AFETADOS 3 MIN','CLI AF > 3 MIN'], clientsMax:['CLI AF MAX','CLIENTES AFETADOS MAX','CLI MAX'],
  chiTmp:['CLI X TMP','CHIXTMP','CHI S EXP','CHI'], conh:['CONH','CON H','CLIENTE HORA'], riskComp:['RISCO COMPEN','RISCO COMPENSACAO','RISCO COMPENSAÇÃO'],
  set:['CONJUNTO'], cd:['CD'], feeder:['AL','ALIMENTADOR'], electricPoint:['PONTO ELETRICO','PONTO ELÉTRICO','DISPOSITIVO'],
  priority:['PRIORIDADE'], notices:['AVISOS','N AVISOS','Nº AVISOS'], clientNumber:['N CLIENTE','Nº CLIENTE','NUMERO CLIENTE'], complaintType:['TIPO RECLAMACAO','TIPO RECLAMAÇÃO'],
  callback:['CALLBACK'], callbackResult:['RESULTADO LIGACAO PRODUTIVO','RESULTADO LIGAÇÃO PRODUTIVO','RESULTADO LIGACAO','RESULTADO CALLBACK'], callbackReason:['MOTIVO PRODUTIVO','MOTIVO CALLBACK','ACAO CALLBACK','AÇÃO CALLBACK'],
  mr:['MR'], mrStart:['INICIO MR','INÍCIO MR'], type:['TIPO'], executionStatus:['STATUS EXECUCAO','STATUS EXECUÇÃO'], teamAssigned:['EQUIPE ATRIBUIDA','EQUIPE ATRIBUÍDA'], team:['EQUIPE DESL','EQUIPE DESLOCADA','PREFIXO EQUIPE','PREFIXO DA EQUIPE DESLOCADA','EQUIPE'],
  tmp:['TMP'], tmd:['TMD'], tme:['TME'], tma:['TMA','TMAE'], tmaForecast:['TMA PREVISTO','PREVISAO TMA','PREVISÃO TMA'], firstManeuver:['T PRIMEIRA MANOBRA','TEMPO PRIMEIRA MANOBRA'],
  compLevel:['NIVEL COMPENSACAO','NÍVEL COMPENSAÇÃO'], compensation:['COMPENSACAO','COMPENSAÇÃO'], uraStatus:['STATUS URA'], uraResult:['RESULTADO URA'], botResult:['RESULTADO BOT'], botReason:['MOTIVO BOT'],
  essential:['CLIENTE ESSENCIAL'], osm:['OSM'], ord2:['ORD 2','ORDEM 2','ORD2'], attention:['PONTO ATENCAO','PONTO ATENÇÃO'], grouping:['TIPO AGRUPAMENTO'], golden:['CUMPRE REGRAS OURO'], risk:['AREA RISCO','ÁREA RISCO'], lat:['LATITUDE'], lon:['LONGITUDE'], observation:['OBSERVACAO','OBSERVAÇÃO'],
  callbackDate:['DATA CALLBACK','DATA CONTATO','DATA LIGACAO','DATA LIGAÇÃO'], callbackContact:['CONTATO','HOUVE CONTATO','CLIENTE ATENDEU'], callbackType:['TIPO RETORNO','TIPO DE RETORNO','RETORNO','CLASSIFICACAO RETORNO','CLASSIFICAÇÃO RETORNO','STATUS RETORNO'], callbackAction:['ACAO','AÇÃO','RESULTADO','TRATATIVA'], callbackPhone:['TELEFONE','FONE'], callbackUserName:['NOME DO USUARIO','NOME USUARIO','NOME DO OPERADOR','NOME OPERADOR','NOME DO ATENDENTE','NOME ATENDENTE','ATENDENTE','COLABORADOR','RESPONSAVEL','RESPONSÁVEL','USUARIO CALLBACK','USUÁRIO CALLBACK','USUARIO','USUÁRIO'], callbackUser:['MATRICULA','MATRÍCULA','BR','ID USUARIO','ID USUÁRIO','LOGIN']
};
const INCIDENT_REQUIRED = ['number','nt','state','startDate','endDate','cause','team'];
const REALTIME_REQUIRED = ['number','state','startDate','nt','team'];
const CALLBACK_REQUIRED = ['number'];

function findHeader(headers,aliases){
  const normalized=headers.map(norm); const compact=headers.map(compactNorm);
  for(const a of aliases){const na=norm(a),ca=compactNorm(a);let i=normalized.indexOf(na);if(i>=0)return i;i=compact.indexOf(ca);if(i>=0)return i;}
  for(const a of aliases){
    const na=norm(a);if(na.length<5)continue;
    const i=normalized.findIndex(h=>{
      if(h.length<5)return false;
      const contained=h.includes(na)||na.includes(h);
      const similarity=Math.min(h.length,na.length)/Math.max(h.length,na.length);
      const hTokens=h.split(' ').filter(Boolean),aTokens=na.split(' ').filter(Boolean);
      if((hTokens.length===1)!==(aTokens.length===1))return false;
      return contained&&similarity>=0.72;
    });
    if(i>=0)return i;
  }
  return -1;
}
function buildMapping(headers,type='incidents'){
  const fields=type==='callbacks'?['number','callbackDate','callbackContact','callbackType','callbackAction','callbackResult','callbackReason','callbackPhone','callbackUserName','callbackUser','observation']:Object.keys(HEADER_ALIASES).filter(k=>!k.startsWith('callbackDate')&&!k.startsWith('callbackContact')&&!k.startsWith('callbackAction')&&!k.startsWith('callbackPhone'));
  const map={}; for(const f of fields){const i=findHeader(headers,HEADER_ALIASES[f]||[]); if(i>=0)map[f]=headers[i];}
  return map;
}
function getRaw(obj,header){return header?obj[header]:null;}
function normalizeIncident(raw,mapping,index=0,dataset='incidents'){
  const r={
    _index:index, number:normalizeIncidentNumber(getRaw(raw,mapping.number)), ntRaw:String(getRaw(raw,mapping.nt)??'').trim(), state:String(getRaw(raw,mapping.state)??'').trim(),
    startDate:parseDate(getRaw(raw,mapping.startDate)), endDate:parseDate(getRaw(raw,mapping.endDate)), prevDate:parseDate(getRaw(raw,mapping.prevDate)), durationMinutes:durationToMinutes(getRaw(raw,mapping.duration)),
    pole:String(getRaw(raw,mapping.pole)??'').trim(), branch:String(getRaw(raw,mapping.branch)??'').trim(), cause:String(getRaw(raw,mapping.cause)??'').trim(),
    clientsCurrent:toNumber(getRaw(raw,mapping.clientsCurrent)), clients24:toNumber(getRaw(raw,mapping.clients24)), norm3:toNumber(getRaw(raw,mapping.norm3)), clients3:toNumber(getRaw(raw,mapping.clients3)), clientsMax:toNumber(getRaw(raw,mapping.clientsMax)), chiTmp:toNumber(getRaw(raw,mapping.chiTmp)), conh:toNumber(getRaw(raw,mapping.conh)), riskComp:toNumber(getRaw(raw,mapping.riskComp)),
    set:String(getRaw(raw,mapping.set)??'').trim(), cd:String(getRaw(raw,mapping.cd)??'').trim(), feeder:String(getRaw(raw,mapping.feeder)??'').trim(), electricPoint:String(getRaw(raw,mapping.electricPoint)??'').trim(),
    priority:String(getRaw(raw,mapping.priority)??'').trim(), notices:toNumber(getRaw(raw,mapping.notices)), clientNumber:String(getRaw(raw,mapping.clientNumber)??'').trim(), complaintType:String(getRaw(raw,mapping.complaintType)??'').trim(),
    callback:String(getRaw(raw,mapping.callback)??'').trim(), callbackResult:String(getRaw(raw,mapping.callbackResult)??'').trim(), callbackReason:String(getRaw(raw,mapping.callbackReason)??'').trim(),
    mr:String(getRaw(raw,mapping.mr)??'').trim(), mrStart:parseDate(getRaw(raw,mapping.mrStart)), type:String(getRaw(raw,mapping.type)??'').trim(), executionStatus:String(getRaw(raw,mapping.executionStatus)??'').trim(),
    teamAssigned:String(getRaw(raw,mapping.teamAssigned)??'').trim(), team:String(getRaw(raw,mapping.team)??'').trim(),
    tmp:toNumber(getRaw(raw,mapping.tmp)), tmd:toNumber(getRaw(raw,mapping.tmd)), tme:toNumber(getRaw(raw,mapping.tme)), tma:toNumber(getRaw(raw,mapping.tma)), tmaForecast:toNumber(getRaw(raw,mapping.tmaForecast)), firstManeuver:toNumber(getRaw(raw,mapping.firstManeuver)),
    compLevel:String(getRaw(raw,mapping.compLevel)??'').trim(), compensation:String(getRaw(raw,mapping.compensation)??'').trim(), uraStatus:String(getRaw(raw,mapping.uraStatus)??'').trim(), uraResult:String(getRaw(raw,mapping.uraResult)??'').trim(), botResult:String(getRaw(raw,mapping.botResult)??'').trim(), botReason:String(getRaw(raw,mapping.botReason)??'').trim(),
    essential:String(getRaw(raw,mapping.essential)??'').trim(), osm:String(getRaw(raw,mapping.osm)??'').trim(), ord2:String(getRaw(raw,mapping.ord2)??'').trim(), attention:String(getRaw(raw,mapping.attention)??'').trim(), grouping:String(getRaw(raw,mapping.grouping)??'').trim(), golden:String(getRaw(raw,mapping.golden)??'').trim(), risk:String(getRaw(raw,mapping.risk)??'').trim(), lat:toNumber(getRaw(raw,mapping.lat)), lon:toNumber(getRaw(raw,mapping.lon)), observation:String(getRaw(raw,mapping.observation)??'').trim(),
    _dataset:dataset, _raw:raw
  };
  if(dataset==='modal'&&validTeam(r.teamAssigned))r.team=r.teamAssigned;
  r.tension=tensionGroup(r.ntRaw); r.startShift=shiftOf(r.startDate); r.endShift=shiftOf(r.endDate); r.process=classifyProcess(r.team); r.vehicleType=classifyVehicle(r.team); r.service=serviceClass(r); r.active=isActiveRecord(r); r.final=isFinalRecord(r); r.improductive=isUnproductive(r);
  r.affected=dataset==='modal'&&Number.isFinite(r.clientsCurrent)?Math.max(0,r.clientsCurrent):affectedClients(r);
  if(!Number.isFinite(r.tma)&&r.startDate&&r.endDate)r.tma=minutesBetween(r.startDate,r.endDate);
  if(!Number.isFinite(r.durationMinutes)&&r.startDate&&r.endDate)r.durationMinutes=minutesBetween(r.startDate,r.endDate);
  return r;
}
function normalizeCallback(raw,mapping,index=0){
  const userName=String(getRaw(raw,mapping.callbackUserName)??'').trim();
  const userId=String(getRaw(raw,mapping.callbackUser)??'').trim();
  const callback={_index:index,number:normalizeIncidentNumber(getRaw(raw,mapping.number)),date:parseDate(getRaw(raw,mapping.callbackDate)),contact:String(getRaw(raw,mapping.callbackContact)??'').trim(),returnType:String(getRaw(raw,mapping.callbackType)??'').trim(),action:String(getRaw(raw,mapping.callbackAction)??'').trim(),result:String(getRaw(raw,mapping.callbackResult)??'').trim(),reason:String(getRaw(raw,mapping.callbackReason)??'').trim(),phone:String(getRaw(raw,mapping.callbackPhone)??'').trim(),userName,userId,user:userName||userId,observation:String(getRaw(raw,mapping.observation)??'').trim(),_raw:raw};
  callback.user=callbackDisplayUser(callback);
  return callback;
}

// ---------- IndexedDB ----------
function openDb(){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(DB_NAME,DB_VERSION);
    req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains(STORE_NAME))db.createObjectStore(STORE_NAME);};
    req.onsuccess=()=>resolve(req.result); req.onerror=()=>reject(req.error);
  });
}
async function dbSet(key,value){try{const db=await openDb();await new Promise((res,rej)=>{const tx=db.transaction(STORE_NAME,'readwrite');tx.objectStore(STORE_NAME).put(value,key);tx.oncomplete=res;tx.onerror=()=>rej(tx.error);});db.close();}catch(e){console.warn('IndexedDB set',e);}}
async function dbGet(key){try{const db=await openDb();const value=await new Promise((res,rej)=>{const tx=db.transaction(STORE_NAME,'readonly');const r=tx.objectStore(STORE_NAME).get(key);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});db.close();return value;}catch(e){console.warn('IndexedDB get',e);return null;}}
async function dbClear(){try{const db=await openDb();await new Promise((res,rej)=>{const tx=db.transaction(STORE_NAME,'readwrite');tx.objectStore(STORE_NAME).clear();tx.oncomplete=res;tx.onerror=()=>rej(tx.error);});db.close();}catch(e){console.warn(e);}}
function serializeRecord(r){const o={...r};delete o._raw;return o;}
async function persistState(){
  await dbSet('incidents',state.incidents.map(serializeRecord));
  await dbSet('tma',state.tma.map(serializeRecord));
  await dbSet('modal',state.modal.map(serializeRecord));
  await dbSet('callbacks',state.callbacks.map(x=>{const o={...x};delete o._raw;return o;}));
  await dbSet('targets',state.targets); await dbSet('meta',state.meta); await dbSet('useIncAsTma',state.useIncAsTma);
}
async function restoreState(){
  const [inc,tma,modal,cb,targets,meta,useIncAsTma]=await Promise.all(['incidents','tma','modal','callbacks','targets','meta','useIncAsTma'].map(dbGet));
  if(Array.isArray(inc)&&inc.length)state.incidents=rehydrateIncidents(inc);
  if(Array.isArray(tma)&&tma.length)state.tma=rehydrateIncidents(tma);
  if(Array.isArray(modal)&&modal.length)state.modal=rehydrateIncidents(modal);
  if(Array.isArray(cb)&&cb.length)state.callbacks=cb.map(x=>({...x,date:parseDate(x.date)}));
  if(targets)state.targets=targets; if(meta)state.meta=meta; if(typeof useIncAsTma==='boolean')state.useIncAsTma=useIncAsTma;
  rebuildCallbackMap();
}
function rehydrateIncidents(rows){return rows.map(r=>{const x={...r,startDate:parseDate(r.startDate),endDate:parseDate(r.endDate),prevDate:parseDate(r.prevDate),mrStart:parseDate(r.mrStart)};if(x._dataset==='modal'&&validTeam(x.teamAssigned))x.team=x.teamAssigned;x.tension=tensionGroup(x.ntRaw);x.startShift=shiftOf(x.startDate);x.endShift=shiftOf(x.endDate);x.process=classifyProcess(x.team);x.vehicleType=classifyVehicle(x.team);x.service=serviceClass(x);x.active=isActiveRecord(x);x.final=isFinalRecord(x);x.improductive=isUnproductive(x);x.affected=x._dataset==='modal'&&Number.isFinite(x.clientsCurrent)?Math.max(0,x.clientsCurrent):affectedClients(x);return x;});}

// ---------- XLSX / CSV parser (offline, via JSZip + OOXML) ----------
function parseXml(text){const doc=new DOMParser().parseFromString(text,'application/xml');if(doc.getElementsByTagName('parsererror').length)throw new Error('XML inválido no arquivo Excel');return doc;}
function tagNodes(parent,tag){return [...parent.getElementsByTagName(tag)];}
function directTagChildren(parent,tag){return [...parent.childNodes].filter(n=>n.nodeType===1&&(n.localName===tag||n.nodeName===tag));}
function resolveZipPath(base,target){if(target.startsWith('/'))return target.replace(/^\/+/, '');const parts=(base+'/'+target).split('/');const out=[];for(const part of parts){if(!part||part==='.')continue;if(part==='..')out.pop();else out.push(part);}return out.join('/');}
function colLettersToIndex(ref){const m=String(ref).match(/^([A-Z]+)/i);if(!m)return 0;let n=0;for(const c of m[1].toUpperCase())n=n*26+(c.charCodeAt(0)-64);return n-1;}
function extractTextNodes(node){return [...node.getElementsByTagName('t')].map(t=>t.textContent||'').join('');}
function isDateFormatCode(code){
  const cleaned=String(code||'').replace(/"[^"]*"/g,'').replace(/\\./g,'').replace(/\[[^\]]*\]/g,'').toLowerCase();
  return /(^|[^a-z])[dmyhs]+([^a-z]|$)/.test(cleaned) || /(dd|mm|yy|hh|ss)/.test(cleaned);
}
function parseStyles(doc){
  const custom=new Map(); tagNodes(doc,'numFmt').forEach(n=>custom.set(Number(n.getAttribute('numFmtId')),n.getAttribute('formatCode')||''));
  const dateBuiltins=new Set([14,15,16,17,18,19,20,21,22,27,30,36,45,46,47,50,57]);
  const styles=[]; const cellXfs=tagNodes(doc,'cellXfs')[0]; if(cellXfs) directTagChildren(cellXfs,'xf').forEach(x=>{const id=Number(x.getAttribute('numFmtId')||0);styles.push(dateBuiltins.has(id)||isDateFormatCode(custom.get(id)));});
  return styles;
}
async function parseXlsx(arrayBuffer,type){
  const zip=await JSZip.loadAsync(arrayBuffer);
  const workbookFile=zip.file('xl/workbook.xml'); if(!workbookFile)throw new Error('Estrutura XLSX não reconhecida');
  const wbDoc=parseXml(await workbookFile.async('string'));
  const workbookPr=tagNodes(wbDoc,'workbookPr')[0];const date1904=['1','true'].includes((workbookPr?.getAttribute('date1904')||'').toLowerCase());
  const relDoc=parseXml(await zip.file('xl/_rels/workbook.xml.rels').async('string'));
  const relMap=new Map(); tagNodes(relDoc,'Relationship').forEach(r=>relMap.set(r.getAttribute('Id'),r.getAttribute('Target')));
  let shared=[]; const ss=zip.file('xl/sharedStrings.xml'); if(ss){const d=parseXml(await ss.async('string'));shared=tagNodes(d,'si').map(extractTextNodes);}
  let styleDates=[];const sf=zip.file('xl/styles.xml');if(sf)styleDates=parseStyles(parseXml(await sf.async('string')));
  const sheets=[];
  for(const sh of tagNodes(wbDoc,'sheet')){
    const name=sh.getAttribute('name')||'Planilha'; const rid=sh.getAttribute('r:id')||sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id');
    let target=relMap.get(rid);if(!target)continue;target=resolveZipPath('xl',target);
    const f=zip.file(target);if(!f)continue; const doc=parseXml(await f.async('string'));
    const matrix=[];
    const sheetData=tagNodes(doc,'sheetData')[0]; if(!sheetData)continue; tagNodes(sheetData,'row').forEach(row=>{
      const rnum=Number(row.getAttribute('r')||matrix.length+1)-1; if(!matrix[rnum])matrix[rnum]=[];
      tagNodes(row,'c').forEach(c=>{
        const ref=c.getAttribute('r')||'A1';const col=colLettersToIndex(ref);const t=c.getAttribute('t')||'';const sidx=Number(c.getAttribute('s')||0);
        const vNode=tagNodes(c,'v')[0];let val=null;
        if(t==='inlineStr')val=extractTextNodes(c);
        else if(t==='s')val=shared[Number(vNode?.textContent||0)]??'';
        else if(t==='b')val=(vNode?.textContent||'0')==='1';
        else if(t==='str')val=vNode?.textContent||'';
        else if(t==='e')val=`#${vNode?.textContent||'ERRO'}`;
        else if(vNode){const n=Number(vNode.textContent);val=Number.isFinite(n)?(styleDates[sidx]?excelSerialToDate(n,date1904):n):vNode.textContent;}
        matrix[rnum][col]=val;
      });
    });
    sheets.push({name,matrix});
  }
  if(!sheets.length)throw new Error('Nenhuma planilha legível foi encontrada');
  return chooseSheetAndNormalize(sheets,type);
}
function parseDelimited(text){
  text=text.replace(/^\uFEFF/,''); const first=(text.split(/\r?\n/).find(x=>x.trim())||'');
  const candidates=[';','\t',','];const delimiter=candidates.map(d=>[d,(first.match(new RegExp(d==='\t'?'\\t':`\\${d}`,'g'))||[]).length]).sort((a,b)=>b[1]-a[1])[0][0];
  const rows=[];let row=[],field='',quoted=false;
  for(let i=0;i<text.length;i++){
    const ch=text[i];
    if(quoted){if(ch==='"'&&text[i+1]==='"'){field+='"';i++;}else if(ch==='"')quoted=false;else field+=ch;}
    else if(ch==='"')quoted=true;
    else if(ch===delimiter){row.push(field);field='';}
    else if(ch==='\n'){row.push(field.replace(/\r$/,''));rows.push(row);row=[];field='';}
    else field+=ch;
  }
  if(field.length||row.length){row.push(field.replace(/\r$/,''));rows.push(row);}
  return rows;
}
function scoreHeaderRow(row,type){
  if(!Array.isArray(row))return -1;
  const required=type==='callbacks'?CALLBACK_REQUIRED:type==='modal'?REALTIME_REQUIRED:INCIDENT_REQUIRED;
  const fields=type==='callbacks'?required.concat(['callbackDate','callbackResult','callbackAction','callbackContact']):type==='modal'?required.concat(['duration','clientsCurrent','conh','executionStatus','callback','feeder','electricPoint']):required.concat(['tma','tmp','tmd','tme','feeder','set']);
  let score=0;for(const f of fields){if(findHeader(row,HEADER_ALIASES[f]||[])>=0)score+=required.includes(f)?4:1;}
  score+=Math.min(3,row.filter(v=>String(v??'').trim()).length/10);return score;
}
function detectHeader(matrix,type){let best={index:0,score:-1};for(let i=0;i<Math.min(35,matrix.length);i++){const s=scoreHeaderRow(matrix[i]||[],type);if(s>best.score)best={index:i,score:s};}return best;}
function uniqueHeaders(row){const used=new Map();return row.map((v,i)=>{let h=String(v??'').trim()||`COL_${i+1}`;const k=norm(h);const n=(used.get(k)||0)+1;used.set(k,n);return n>1?`${h}_${n}`:h;});}
function matrixToObjects(matrix,headerIndex){
  const headers=uniqueHeaders(matrix[headerIndex]||[]);const objects=[];
  for(let i=headerIndex+1;i<matrix.length;i++){const row=matrix[i]||[];if(!row.some(v=>v!==null&&v!==undefined&&String(v).trim()!==''))continue;const o={};headers.forEach((h,j)=>o[h]=row[j]??null);objects.push(o);}
  return {headers,objects};
}
function chooseSheetAndNormalize(sheets,type){
  const ranked=sheets.map(s=>({...s,det:detectHeader(s.matrix,type)})).sort((a,b)=>b.det.score-a.det.score||b.matrix.length-a.matrix.length);const chosen=ranked[0];
  const {headers,objects}=matrixToObjects(chosen.matrix,chosen.det.index);const mapping=buildMapping(headers,type);
  const required=type==='callbacks'?CALLBACK_REQUIRED:type==='modal'?REALTIME_REQUIRED:INCIDENT_REQUIRED;const missing=required.filter(f=>!mapping[f]);
  if(missing.length)console.warn('Campos obrigatórios não detectados',missing);
  const rows=type==='callbacks'?objects.map((o,i)=>normalizeCallback(o,mapping,i)).filter(r=>r.number):objects.map((o,i)=>normalizeIncident(o,mapping,i,type)).filter(r=>r.number||r.startDate||r.cause);
  return {rows,meta:{sheetName:chosen.name,headerRow:chosen.det.index+1,headers,mapping,missing,rawRows:objects.length,score:chosen.det.score}};
}
async function readFile(file,type){
  const name=file.name||'arquivo';const ext=name.toLowerCase().split('.').pop();
  if(ext==='csv'){const text=await file.text();return chooseSheetAndNormalize([{name:'CSV',matrix:parseDelimited(text)}],type);}
  if(!['xlsx','xlsm'].includes(ext))throw new Error('Use um arquivo .xlsx, .xlsm ou .csv');
  return parseXlsx(await file.arrayBuffer(),type);
}

function rebuildCallbackMap(){
  const map=new Map(); for(const c of state.callbacks){if(!map.has(c.number))map.set(c.number,[]);map.get(c.number).push(c);} for(const arr of map.values())arr.sort((a,b)=>(a.date||0)-(b.date||0));state.callbackMap=map;
}
function callbacksFor(r){
  const arr=[...(state.callbackMap.get(r.number)||[])];
  if(r.callback&&norm(r.callback)!=='SEM CALLBACK')arr.push({number:r.number,date:null,contact:r.callback,returnType:r.callbackResult,action:r.callbackReason,result:r.callbackResult,reason:r.callbackReason,phone:'',user:'NÃO INFORMADO',observation:''});
  return arr;
}
function callbackSummary(r){
  const a=callbacksFor(r); if(!a.length)return {count:0,contact:'Não',summary:'Sem callback'};
  const parts=a.map(x=>[x.date?brDate(x.date,true):'',callbackDisplayUser(x),x.contact,x.result,x.action,x.reason].filter(Boolean).join(' — '));return {count:a.length,contact:'Sim',summary:parts.join(' | '),last:a[a.length-1]};
}

// ---------- Filters and analytics ----------
function currentRange(){
  const a=parseDate(state.filters.dateStart),b=parseDate(state.filters.dateEnd);return {start:a?dayStart(a):null,end:b?dayEnd(b):null};
}
function inRange(d){const {start,end}=currentRange();if(!(d instanceof Date)||isNaN(d))return false;return (!start||d>=start)&&(!end||d<=end);}
function passesCommon(r){
  const f=state.filters;
  if(f.tension!=='ALL'){
    if(f.tension==='MT'){if(r.tension!=='MT')return false;}else if(norm(r.ntRaw)!==norm(f.tension)&&r.tension!==f.tension)return false;
  }
  if(f.service!=='ALL'&&r.service!==f.service)return false;
  const sh=r._dataset==='modal'?r.startShift:(f.shiftBasis==='START'?r.startShift:r.endShift);if(f.shift!=='ALL'&&sh!==f.shift)return false;
  if(f.process!=='ALL'&&r.process!==f.process)return false;
  if(f.cause!=='ALL'&&r.cause!==f.cause)return false;
  if(f.team!=='ALL'&&r.team!==f.team)return false;
  if(f.feeder!=='ALL'&&r.feeder!==f.feeder)return false;
  if(f.set!=='ALL'&&r.set!==f.set)return false;
  return true;
}
function filteredIncidents(kind='all'){
  let rows=state.incidents.filter(passesCommon);
  if(kind==='active')return rows.filter(r=>r.active);
  if(kind==='history')return rows.filter(r=>r.final && inRange(r.endDate));
  if(kind==='entered')return rows.filter(r=>inRange(r.startDate));
  if(kind==='exited')return rows.filter(r=>r.final&&inRange(r.endDate));
  return rows.filter(r=>inRange(state.filters.shiftBasis==='START'?r.startDate:(r.endDate||r.startDate)));
}
function filteredTma(){const src=state.tma.length?state.tma:(state.useIncAsTma?state.incidents:[]);return src.filter(r=>passesCommon(r)&&r.final&&inRange(r.endDate)&&Number.isFinite(r.tma));}
function allFilteredTmaNoDate(){const src=state.tma.length?state.tma:(state.useIncAsTma?state.incidents:[]);return src.filter(r=>passesCommon(r)&&r.final&&Number.isFinite(r.tma));}
function dailySeries(){
  const common=state.incidents.filter(passesCommon);const {start,end}=currentRange();if(!start||!end)return [];
  const out=[];for(let d=new Date(start);d<=end;d.setDate(d.getDate()+1)){
    const k=dateKey(d);const entered=common.filter(r=>dateKey(r.startDate)===k);const exited=common.filter(r=>r.final&&dateKey(r.endDate)===k);const prodExited=exited.filter(r=>r.service==='WITH'&&!isProgrammed(r));const teams=unique(prodExited.map(r=>r.team));
    out.push({date:new Date(d),key:k,entered:entered.length,exited:exited.length,teams:teams.length,productivity:teams.length?prodExited.length/teams.length:0,enteredRows:entered,exitedRows:exited,productivityRows:prodExited});
  }return out;
}
function aggregateMetrics(){
  const entered=filteredIncidents('entered'),exited=filteredIncidents('exited'),hist=filteredIncidents('history'),active=filteredIncidents('active'),tma=filteredTma(),daily=dailySeries();
  const prodRows=exited.filter(r=>r.service==='WITH'&&!isProgrammed(r));const teams=unique(prodRows.map(r=>r.team));
  const avgTeams=mean(daily.map(x=>x.teams));const productivity=teams.length?prodRows.length/teams.length:null;const tmaAvg=mean(tma.map(r=>r.tma));const target=targetMean(tma,'TMA');
  return {entered,exited,hist,active,tma,daily,teams,avgTeams,productivity,tmaAvg,target,tmaGap:Number.isFinite(tmaAvg)&&Number.isFinite(target)?tmaAvg-target:null};
}
function valueCounts(rows,fn){const m=new Map();for(const r of rows){const k=fn(r)||'NÃO INFORMADO';m.set(k,(m.get(k)||0)+1);}return m;}
function groupStats(rows,keyFn){
  const g=groupBy(rows,keyFn);return [...g].map(([key,arr])=>({key,count:arr.length,tma:mean(arr.map(r=>r.tma)),tmp:mean(arr.map(r=>r.tmp)),tmd:mean(arr.map(r=>r.tmd)),tme:mean(arr.map(r=>r.tme)),excess:sum(arr.map(excessMinutes)),teams:unique(arr.filter(r=>r.service==='WITH').map(r=>r.team)).length,rows:arr}));
}
function driversBy(rows,keyFn,limit=10){return groupStats(rows,keyFn).filter(x=>x.key&&x.key!=='---').sort((a,b)=>b.excess-a.excess).slice(0,limit);}
function ageHours(r,now=new Date()){return r.startDate?Math.max(0,hoursBetween(r.startDate,now)):0;}
function ageBucket(h){if(h<1)return '< 1h';if(h<3)return '1–3h';if(h<6)return '3–6h';if(h<12)return '6–12h';if(h<24)return '12–24h';return '> 24h';}
function thresholdTag(v,target){if(!Number.isFinite(v)||!Number.isFinite(target))return 'neutral';return v<=target?'good':'bad';}
function gapText(v,target){if(!Number.isFinite(v)||!Number.isFinite(target))return 'Sem base';const gap=v-target;return `${gap>0?'+':''}${fmtInt(gap)} vs meta`;}
function kpiHtml(label,value,sub='',tone='navy',attrs=''){return `<div class="kpi-card ${tone}${attrs?' clickable':''}" ${attrs}><div class="kpi-label">${esc(label)}</div><div class="kpi-value">${value}</div><div class="kpi-sub">${sub}</div></div>`;}
function badge(text,tone='navy'){return `<span class="tag ${tone}">${esc(text)}</span>`;}

function dataDateBounds(){
  let minTime=Infinity;
  let maxTime=-Infinity;

  for(const r of state.incidents){
    for(const d of [r.startDate,r.endDate]){
      if(!(d instanceof Date)||isNaN(d))continue;
      const t=d.getTime();
      if(t<minTime)minTime=t;
      if(t>maxTime)maxTime=t;
    }
  }

  if(!Number.isFinite(minTime)||!Number.isFinite(maxTime))return null;
  return {min:new Date(minTime),max:new Date(maxTime)};
}
function setDefaultDates(force=false){
  const bounds=dataDateBounds();if(!bounds)return;if(force||!state.filters.dateEnd){state.filters.dateEnd=isoDate(bounds.max);let start=new Date(bounds.max);start.setDate(start.getDate()-30);if(start<bounds.min)start=new Date(bounds.min);state.filters.dateStart=isoDate(start);}syncFilterControls();
}
function syncFilterControls(){
  const map={fDateStart:'dateStart',fDateEnd:'dateEnd',fTension:'tension',fService:'service',fShift:'shift',fShiftBasis:'shiftBasis',fProcess:'process',fCause:'cause',fTeam:'team',fFeeder:'feeder',fSet:'set'};
  for(const [id,k] of Object.entries(map)){if($(id))$(id).value=state.filters[k]??'ALL';}
}
function readFilters(){
  const map={fDateStart:'dateStart',fDateEnd:'dateEnd',fTension:'tension',fService:'service',fShift:'shift',fShiftBasis:'shiftBasis',fProcess:'process',fCause:'cause',fTeam:'team',fFeeder:'feeder',fSet:'set'};
  for(const [id,k] of Object.entries(map))state.filters[k]=$(id).value;
}
function fillSelect(id,values,label='Todos'){
  const sel=$(id),current=sel.value;sel.innerHTML=`<option value="ALL">${esc(label)}</option>`+values.map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join('');sel.value=values.includes(current)?current:'ALL';
}
function refreshFilterOptions(){
  const rows=[...state.incidents,...state.modal];
  fillSelect('fProcess',unique(rows.map(r=>r.process)).sort(),'Todos');fillSelect('fCause',unique(rows.map(r=>r.cause)).sort(),'Todas');fillSelect('fTeam',unique(rows.filter(r=>validTeam(r.team)).map(r=>r.team)).sort(),'Todas');fillSelect('fFeeder',unique(rows.map(r=>r.feeder)).sort(),'Todos');fillSelect('fSet',unique(rows.map(r=>r.set)).sort(),'Todos');
}

// ---------- Plotly helpers ----------
const PLOT_CONFIG={responsive:true,displaylogo:false,displayModeBar:'hover',modeBarButtonsToRemove:['lasso2d','select2d','autoScale2d'],toImageButtonOptions:{format:'png',filename:'grafico',scale:2}};
function baseLayout(title=''){
  return {title:title?{text:title,font:{size:14,color:COLORS.navy}}:undefined,margin:{l:50,r:20,t:title?45:20,b:50},paper_bgcolor:'#fff',plot_bgcolor:'#fff',font:{family:'Segoe UI,Arial',size:11,color:'#344955'},legend:{orientation:'h',y:-.2,x:0},hoverlabel:{bgcolor:'#173d5b',font:{color:'#fff'}},xaxis:{gridcolor:'#eef2f4',zeroline:false,automargin:true},yaxis:{gridcolor:'#eef2f4',zeroline:false,automargin:true}};
}
function plot(id,data,layout={},clickHandler=null){
  const el=$(id);if(!el)return;const merged={...baseLayout(),...layout};merged.xaxis={...baseLayout().xaxis,...(layout.xaxis||{})};merged.yaxis={...baseLayout().yaxis,...(layout.yaxis||{})};
  Plotly.react(el,data,merged,PLOT_CONFIG).then(()=>{if(el.removeAllListeners)el.removeAllListeners('plotly_click');if(clickHandler)el.on('plotly_click',clickHandler);});
}
function emptyPlot(id,message='Sem dados para os filtros selecionados'){
  plot(id,[],{annotations:[{text:message,showarrow:false,x:.5,y:.5,xref:'paper',yref:'paper',font:{size:13,color:'#7b8a95'}}],xaxis:{visible:false},yaxis:{visible:false},margin:{l:10,r:10,t:10,b:10}});
}
function horizontalBar(id,items,valueKey,labelKey,{color=COLORS.blue,title='',suffix='',clickRows=null}={}){
  if(!items.length)return emptyPlot(id);const rev=[...items].reverse();const vals=rev.map(x=>x[valueKey]);const labels=rev.map(x=>x[labelKey]);
  plot(id,[{type:'bar',orientation:'h',x:vals,y:labels,marker:{color},text:vals.map(v=>`${fmt1(v)}${suffix}`),textposition:'outside',cliponaxis:false,customdata:rev.map(x=>x.key??x[labelKey]),hovertemplate:'%{y}<br>%{x:.1f}'+suffix+'<extra></extra>'}],{title:title?{text:title}:undefined,margin:{l:125,r:55,t:title?40:15,b:35},xaxis:{rangemode:'tozero'}},clickRows?ev=>{const k=ev.points[0].customdata;openDetails(String(k),clickRows(k));}:null);
}
function normalizedSortValue(v){
  if(v instanceof Date)return v.getTime();
  if(Number.isFinite(v))return v;
  if(v===null||v===undefined)return '';
  const text=String(v).trim();
  const numeric=text.replace(/\s*(?:h|min|%)$/i,'').replace(/\./g,'').replace(',','.');
  if(/^-?\d+(?:\.\d+)?$/.test(numeric))return Number(numeric);
  return norm(text);
}

/* TABELAS_TEMPO_REAL_ORDENACAO_EXCEL_V1 */
const REALTIME_TABLE_IDS=new Set([
  'rtTable','rtConh','rtImpactTable','rt24hRiskTable','rtTeams',
  'rtProcessSummary','rtVehicleSummary',
  'rtCallbackStatus','rtFeederTable'
]);
const tableExportRegistry=new Map();

function tableCellRawValue(column,row){
  try{
    if(typeof column.exportValue==='function')return column.exportValue(row);
    if(typeof column.sortValue==='function')return column.sortValue(row);
    if(typeof column.value==='function')return column.value(row);
    if(typeof column.html==='function'){
      const temp=document.createElement('div');
      temp.innerHTML=String(column.html(row)??'');
      return temp.textContent.trim();
    }
  }catch(error){
    console.warn('Falha ao obter valor da tabela:',error);
  }
  return '';
}

function tableColumnIsNumeric(column,rows){
  const values=rows
    .slice(0,Math.min(rows.length,80))
    .map(row=>normalizedSortValue(tableCellRawValue(column,row)))
    .filter(value=>value!==''&&value!==null&&value!==undefined);

  if(!values.length)return false;
  return values.filter(value=>typeof value==='number'&&Number.isFinite(value)).length>=Math.ceil(values.length*.7);
}

function orderedTableRows(containerId,columns,rows){
  const ordered=[...rows];
  const sortState=state.tableSort[containerId];
  if(!sortState||!columns[sortState.index])return ordered;

  const column=columns[sortState.index];
  const getter=column.sortValue||column.exportValue||column.value||
    (column.html?(row)=>tableCellRawValue(column,row):null);

  if(!getter)return ordered;

  ordered.sort((a,b)=>{
    const av=normalizedSortValue(getter(a));
    const bv=normalizedSortValue(getter(b));

    const aEmpty=av===''||av===null||av===undefined;
    const bEmpty=bv===''||bv===null||bv===undefined;
    if(aEmpty!==bEmpty)return aEmpty?1:-1;

    let comparison=0;
    if(typeof av==='number'&&typeof bv==='number'){
      comparison=av-bv;
    }else{
      comparison=String(av).localeCompare(
        String(bv),
        'pt-BR',
        {numeric:true,sensitivity:'base'}
      );
    }
    return sortState.dir==='asc'?comparison:-comparison;
  });
  return ordered;
}

function xmlEscape(value){
  return String(value??'')
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;')
    .replace(/'/g,'&apos;');
}

function excelColumnName(index){
  let name='';
  let current=index+1;
  while(current>0){
    const remainder=(current-1)%26;
    name=String.fromCharCode(65+remainder)+name;
    current=Math.floor((current-1)/26);
  }
  return name;
}

function excelSafeSheetName(value){
  const cleaned=String(value||'Tabela')
    .replace(/[\\/*?:[\]]/g,' ')
    .replace(/\s+/g,' ')
    .trim();
  return (cleaned||'Tabela').slice(0,31);
}

function excelSafeFileName(value){
  return String(value||'tabela')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g,'')
    .replace(/[^a-zA-Z0-9_-]+/g,'_')
    .replace(/^_+|_+$/g,'')
    .toLowerCase()||'tabela';
}

async function downloadTableXlsx(containerId){
  const config=tableExportRegistry.get(containerId);
  if(!config){
    toast('Tabela ainda não está disponível para exportação.','error');
    return;
  }
  if(typeof JSZip!=='function'){
    toast('Componente de exportação Excel não foi carregado.','error');
    return;
  }

  const {columns,rows,title}=config;
  const exportColumns=columns.filter(column=>column.exportable!==false);
  const ordered=orderedTableRows(containerId,columns,rows);
  const sheetName=excelSafeSheetName(title);

  const headerCells=exportColumns.map((column,index)=>{
    const ref=`${excelColumnName(index)}1`;
    return `<c r="${ref}" t="inlineStr" s="1"><is><t>${xmlEscape(column.label)}</t></is></c>`;
  }).join('');

  const dataRows=ordered.map((row,rowIndex)=>{
    const excelRow=rowIndex+2;
    const cells=exportColumns.map((column,columnIndex)=>{
      const ref=`${excelColumnName(columnIndex)}${excelRow}`;
      const raw=tableCellRawValue(column,row);
      const normalized=normalizedSortValue(raw);

      if(typeof normalized==='number'&&Number.isFinite(normalized)){
        return `<c r="${ref}" t="n"><v>${normalized}</v></c>`;
      }

      return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(raw)}</t></is></c>`;
    }).join('');
    return `<row r="${excelRow}">${cells}</row>`;
  }).join('');

  const lastColumn=excelColumnName(Math.max(0,exportColumns.length-1));
  const lastRow=Math.max(1,ordered.length+1);

  const worksheet=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <dimension ref="A1:${lastColumn}${lastRow}"/>
  <sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
  <sheetFormatPr defaultRowHeight="15"/>
  <sheetData>
    <row r="1">${headerCells}</row>
    ${dataRows}
  </sheetData>
  <autoFilter ref="A1:${lastColumn}${lastRow}"/>
</worksheet>`;

  const workbook=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"
 xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets><sheet name="${xmlEscape(sheetName)}" sheetId="1" r:id="rId1"/></sheets>
</workbook>`;

  const styles=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="2">
    <font><sz val="11"/><name val="Calibri"/></font>
    <font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF173D5B"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="2">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
  </cellXfs>
  <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

  const zip=new JSZip();
  zip.file('[Content_Types].xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`);
  zip.folder('_rels').file('.rels',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`);
  zip.folder('xl').file('workbook.xml',workbook);
  zip.folder('xl').folder('_rels').file('workbook.xml.rels',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`);
  zip.folder('xl').folder('worksheets').file('sheet1.xml',worksheet);
  zip.folder('xl').file('styles.xml',styles);

  const blob=await zip.generateAsync({
    type:'blob',
    mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    compression:'DEFLATE',
    compressionOptions:{level:6}
  });

  const link=document.createElement('a');
  link.href=URL.createObjectURL(blob);
  link.download=`${excelSafeFileName(title)}_${isoDate(new Date())}.xlsx`;
  document.body.appendChild(link);
  link.click();
  const objectUrl=link.href;
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(objectUrl),1500);
  toast(`Excel exportado: ${fmtInt(ordered.length)} registro(s).`,'success');
}

function realtimeTableTitle(containerId){
  const titles={
    rtTable:'Resumo de incidências ativas',
    rtConh:'Top 5 ConH',
    rtImpactTable:'Maiores afetações',
    rt24hRiskTable:'Incidências ativas ordenadas por duração',
    rtTeams:'Equipes com incidência ativa',
    rtProcessSummary:'Equipes atuando por processo',
    rtVehicleSummary:'Equipes por tipo de viatura',
    rtCallbackStatus:'Ativas com e sem callback',
    rtFeederTable:'Incidências ativas por alimentador'
  };
  return titles[containerId]||containerId;
}

function ensureRealtimeTableExportButton(containerId){
  if(!REALTIME_TABLE_IDS.has(containerId))return;
  const tableContainer=$(containerId);
  const panel=tableContainer?.closest('.panel');
  const header=panel?.querySelector(':scope > .panel-head');
  if(!header||header.querySelector(`[data-table-xlsx="${containerId}"]`))return;

  const button=document.createElement('button');
  button.type='button';
  button.className='btn small table-xlsx-btn';
  button.dataset.tableXlsx=containerId;
  button.innerHTML='⇩ Excel';
  button.title=`Exportar ${realtimeTableTitle(containerId)} em formato Excel`;
  button.addEventListener('click',()=>downloadTableXlsx(containerId));
  header.appendChild(button);
}

function renderTable(containerId,columns,rows,{limit=300,empty='Sem registros',rowClass=null,footerRow=null,sortable=false}={}){
  const el=$(containerId);
  if(!el)return;

  const forceSortable=REALTIME_TABLE_IDS.has(containerId);
  const allowSort=sortable||forceSortable;
  const title=realtimeTableTitle(containerId);

  tableExportRegistry.set(containerId,{
    columns,
    rows:[...rows],
    title
  });

  ensureRealtimeTableExportButton(containerId);

  if(!rows.length){
    el.innerHTML=`<div style="padding:25px;text-align:center;color:#7b8a95">${esc(empty)}</div>`;
    return;
  }

  const ordered=orderedTableRows(containerId,columns,rows);
  const sortState=state.tableSort[containerId];
  const shown=ordered.slice(0,limit);

  const footer=footerRow
    ?`<tfoot><tr>${columns.map(c=>`<td class="${c.class||''}">${c.html?c.html(footerRow):esc(c.value?c.value(footerRow)??'':'')}</td>`).join('')}</tr></tfoot>`
    :'';

  const headers=columns.map((column,index)=>{
    const canSort=allowSort&&column.sortable!==false&&Boolean(
      column.sortValue||column.exportValue||column.value||column.html
    );

    if(!canSort){
      return `<th class="${column.class||''}">${esc(column.label)}</th>`;
    }

    const active=sortState&&sortState.index===index;
    const arrow=active?(sortState.dir==='desc'?'▼':'▲'):'↕';
    const numeric=tableColumnIsNumeric(column,rows);
    const firstDirection=numeric?'do maior para o menor':'em ordem alfabética';

    return `<th class="sortable-header ${column.class||''}">
      <button type="button"
        class="sort-header-btn ${column.class||''} ${active?'active':''}"
        data-table-sort="${index}"
        title="Ordenar ${active?(sortState.dir==='desc'?'do menor para o maior':'do maior para o menor'):firstDirection}">
        <span>${esc(column.label)}</span>
        <span class="sort-arrow">${arrow}</span>
      </button>
    </th>`;
  }).join('');

  el.innerHTML=`<table>
    <thead><tr>${headers}</tr></thead>
    <tbody>${shown.map((row,index)=>`<tr class="${rowClass?rowClass(row):''}" data-row="${index}">
      ${columns.map(column=>`<td class="${column.class||''}">${column.html?column.html(row):esc(column.value?column.value(row)??'':'')}</td>`).join('')}
    </tr>`).join('')}</tbody>
    ${footer}
  </table>
  ${rows.length>limit?`<div style="padding:8px;color:#6c7b86">Exibindo ${fmtInt(limit)} de ${fmtInt(rows.length)} registros. Ordene pelos cabeçalhos ou exporte o Excel completo.</div>`:''}`;

  if(allowSort){
    qsa('[data-table-sort]',el).forEach(button=>button.addEventListener('click',()=>{
      const index=Number(button.dataset.tableSort);
      const current=state.tableSort[containerId];
      let direction;

      if(current&&current.index===index){
        direction=current.dir==='desc'?'asc':'desc';
      }else{
        direction=tableColumnIsNumeric(columns[index],rows)?'desc':'asc';
      }

      state.tableSort[containerId]={index,dir:direction};

      if(REALTIME_TABLE_IDS.has(containerId)&&state.activeTab==='realtime'){
        renderRealtime();
      }else{
        renderTable(containerId,columns,rows,{limit,empty,rowClass,footerRow,sortable});
      }
    }));
  }
}
function openDetails(title,rows,options={}){
  const safeRows=Array.isArray(rows)?rows:[];const cols=options.columns||detailColumns();
  state.detailRows=safeRows;state.detailExportRows=options.exportRows||safeRows.map(r=>r?.number?exportIncidentObject(r):r);state.detailFile=safeFileName(options.fileName||title||'detalhamento');
  $('drawerTitle').textContent=`${title} — ${fmtInt(safeRows.length)} registro(s)`;$('drawerBackdrop').classList.remove('hidden');$('detailDrawer').classList.remove('hidden');
  const tmp=document.createElement('div');tmp.id='__tempDetail';$('drawerContent').innerHTML='';$('drawerContent').appendChild(tmp);renderTable('__tempDetail',cols,safeRows,{limit:1000});
}
function closeDetails(){$('drawerBackdrop').classList.add('hidden');$('detailDrawer').classList.add('hidden');}
function detailColumns(){return [
  {label:'Número',value:r=>r.number},{label:'Tensão',value:r=>r.ntRaw},{label:'Estado',value:r=>r.state},{label:'Status execução',value:r=>r.executionStatus},{label:'Entrada',value:r=>brDate(r.startDate,true)},{label:'Saída',value:r=>brDate(r.endDate,true)},{label:'Turno',value:r=>r.endShift||r.startShift},{label:'TMA',value:r=>fmtInt(r.tma),class:'num'},
  {label:'Causa',value:r=>r.cause},{label:'Equipe',value:r=>r.team},{label:'Processo',value:r=>r.process},{label:'Viatura',value:r=>r.vehicleType||classifyVehicle(r.team)},{label:'OSM',value:r=>isOsm(r)?'SIM':'NÃO'},{label:'AL',value:r=>r.feeder},{label:'Conjunto',value:r=>r.set},{label:'Cliente',value:r=>r.clientNumber},{label:'Clientes afetados',value:r=>fmtInt(r.affected),class:'num'},{label:'ConH',value:r=>fmt1(r._dataset==='modal'?realtimeConH(r):conhValue(r)),class:'num'},{label:'Observação',value:r=>r.observation||'---'}
];}
function callbackColumns(){return [
  {label:'Incidência',value:r=>r.incidentNumber||r.number},{label:'Data',value:r=>brDate(r.date,true)},{label:'Usuário',value:r=>callbackDisplayUser(r)},{label:'Contato',value:r=>r.contact},{label:'Tipo de retorno',value:r=>callbackOutcome(r)},{label:'Resultado',value:r=>r.result},{label:'Ação',value:r=>r.action},{label:'Motivo',value:r=>r.reason},{label:'Telefone',value:r=>r.phone},{label:'Observação',value:r=>r.observation}
];}

// ---------- Diagnostic engine ----------
function assessDataQuality(){
  const rows=state.incidents;const tmaSrc=state.tma.length?state.tma:state.incidents;const nums=valueCounts(rows,r=>r.number);const duplicateRows=[...nums.values()].filter(n=>n>1).reduce((a,b)=>a+b,0);
  const missingStart=rows.filter(r=>!r.startDate).length,missingEnd=rows.filter(r=>!r.endDate&&!r.active).length,missingTeam=rows.filter(r=>r.final&&!validTeam(r.team)&&!isRemote(r.cause)).length,missingTma=tmaSrc.filter(r=>r.final&&!Number.isFinite(r.tma)).length;
  const componentMismatch=tmaSrc.filter(r=>r.final&&[r.tma,r.tmp,r.tmd,r.tme].every(Number.isFinite)&&Math.abs(r.tma-(r.tmp+r.tmd+r.tme))>3).length;
  return {rows:rows.length,duplicates:duplicateRows,missingStart,missingEnd,missingTeam,missingTma,componentMismatch};
}
function buildDiagnostics(m=aggregateMetrics()){
  const alerts=[],actions=[];const tmaRows=m.tma;const target=m.target,tma=m.tmaAvg;
  const stageActual={TMP:mean(tmaRows.map(r=>r.tmp)),TMD:mean(tmaRows.map(r=>r.tmd)),TME:mean(tmaRows.map(r=>r.tme))};
  const stageTarget={TMP:targetMean(tmaRows,'TMP'),TMD:targetMean(tmaRows,'TMD'),TME:targetMean(tmaRows,'TME')};
  const stageGaps=Object.keys(stageActual).map(k=>({k,actual:stageActual[k],target:stageTarget[k],gap:(stageActual[k]??0)-(stageTarget[k]??0)})).sort((a,b)=>b.gap-a.gap);
  const drivers=driversBy(tmaRows,r=>r.cause,5),processDrivers=driversBy(tmaRows,r=>r.process,5),feederDrivers=driversBy(tmaRows,r=>r.feeder,5);
  const activeAges=m.active.map(r=>ageHours(r));const aged3=activeAges.filter(h=>h>=3).length,aged6=activeAges.filter(h=>h>=6).length;
  const daily=m.daily;const avgEntry=mean(daily.map(x=>x.entered)),avgExit=mean(daily.map(x=>x.exited));
  const shiftStats=groupStats(m.exited.filter(r=>r.service==='WITH'&&!isProgrammed(r)),r=>r.endShift).map(x=>({...x,productivity:x.teams?x.count/x.teams:null})).sort((a,b)=>(a.productivity??99)-(b.productivity??99));
  if(Number.isFinite(tma)&&Number.isFinite(target)){
    const gap=tma-target;
    alerts.push({level:gap>target*.15?'high':gap>0?'medium':'low',title:gap>0?'TMA acima da meta':'TMA dentro da meta',text:`Resultado de ${fmtInt(tma)} para meta ponderada de ${fmtInt(target)} (${gap>0?'+':''}${fmtInt(gap)}).`});
    if(gap>0)actions.push({priority:'P1',title:'Recuperar o desvio do TMA',evidence:`TMA ${fmtInt(tma)}, ${fmtInt(gap)} acima da meta.`,action:'Abrir rotina diária por componente TMP/TMD/TME, turno e causa; definir dono para os 3 maiores ofensores e acompanhar redução semanal.',owner:'Operação + Manutenção',deadline:'D+7'});
  }
  const worstStage=stageGaps[0];
  if(worstStage&&worstStage.gap>0){
    const guide={TMP:'reduzir tempo de despacho/priorização, revisar login, fila sem equipe e critérios de OSM',TMD:'reposicionar equipes por faixa horária, revisar roteirização, área de risco e tempo até chegada',TME:'atacar diagnóstico, acesso, material, apoio técnico e causas de maior duração'};
    alerts.push({level:worstStage.gap>20?'high':'medium',title:`Maior desvio no ${worstStage.k}`,text:`${fmtInt(worstStage.actual)} versus meta ${fmtInt(worstStage.target)} (${worstStage.gap>0?'+':''}${fmtInt(worstStage.gap)}).`});
    actions.push({priority:worstStage.gap>20?'P1':'P2',title:`Plano específico para ${worstStage.k}`,evidence:`Componente com maior gap: ${fmtInt(worstStage.gap)}.`,action:`Priorizar ações para ${guide[worstStage.k]}.`,owner:worstStage.k==='TME'?'Manutenção / Campo':'Operação / Despacho',deadline:'D+14'});
  }
  if(drivers[0]&&drivers[0].excess>0){
    const share=sum(drivers.map(x=>x.excess))?drivers[0].excess/sum(tmaRows.map(excessMinutes))*100:0;
    alerts.push({level:'high',title:'Causa concentradora de impacto',text:`${drivers[0].key} acumula ${fmtInt(drivers[0].excess)} minutos acima da meta (${fmtPct(share)} do excesso).`});
    actions.push({priority:'P1',title:`Tratativa da causa: ${drivers[0].key}`,evidence:`${fmtInt(drivers[0].count)} ocorrências, TMA médio ${fmtInt(drivers[0].tma)} e excesso ${fmtInt(drivers[0].excess)}.`,action:'Realizar Pareto técnico por dispositivo/alimentador, revisar recorrência, material aplicado, diagnóstico e efetividade do encerramento.',owner:'Manutenção + Engenharia',deadline:'D+15'});
  }
  if(feederDrivers[0]&&feederDrivers[0].key&&feederDrivers[0].key!=='---')actions.push({priority:'P2',title:`Foco no alimentador ${feederDrivers[0].key}`,evidence:`${fmtInt(feederDrivers[0].count)} ocorrências e ${fmtInt(feederDrivers[0].excess)} de excesso.`,action:'Abrir plano de reincidência por ponto elétrico, causa e intervalo entre eventos; programar inspeção dirigida e validar proteção.',owner:'Dono do alimentador',deadline:'D+20'});
  if(aged3>0){alerts.push({level:aged6?'high':'medium',title:'Backlog envelhecido',text:`${fmtInt(aged3)} incidências ativas acima de 3h, sendo ${fmtInt(aged6)} acima de 6h.`});actions.push({priority:aged6?'P1':'P2',title:'Sala de situação para backlog',evidence:`${fmtInt(m.active.length)} ativas; ${fmtInt(aged3)} com mais de 3h.`,action:'Escalonar casos sem equipe, ≥50 clientes, cliente essencial, OSM/ORD2 e maior ConH; registrar previsão e próximo passo.',owner:'Tempo Real / Despacho',deadline:'Imediato'});}
  if(Number.isFinite(avgEntry)&&Number.isFinite(avgExit)&&avgEntry>avgExit*1.08){alerts.push({level:'medium',title:'Entrada superior à retirada',text:`Média diária de ${fmt1(avgEntry)} entradas versus ${fmt1(avgExit)} retiradas.`});actions.push({priority:'P2',title:'Rebalancear capacidade diária',evidence:`Demanda supera retirada em ${fmt1(avgEntry-avgExit)} ocorrência/dia.`,action:'Ajustar reforço por turno com base na curva horária, reservar capacidade para backlog e monitorar produtividade por processo.',owner:'Planejamento + Operação',deadline:'D+7'});}
  if(shiftStats[0]&&Number.isFinite(shiftStats[0].productivity)){const s=shiftStats[0];actions.push({priority:'P3',title:`Melhorar produtividade do turno ${s.key}`,evidence:`${fmt2(s.productivity)} ocorrência por equipe identificada no período.`,action:'Comparar composição da carteira, tempo de deslocamento e mix de processo com os demais turnos; replicar práticas do turno de melhor resultado.',owner:'Supervisão do turno',deadline:'D+14'});}
  if(processDrivers[0]&&processDrivers[0].key==='SEM EQUIPE')actions.push({priority:'P1',title:'Reduzir incidências sem equipe',evidence:`SEM EQUIPE concentra ${fmtInt(processDrivers[0].count)} registros válidos de TMA.`,action:'Revisar fila, critérios de atendimento remoto, despacho e cobertura de escala por turno.',owner:'Despacho',deadline:'D+7'});
  const quality=assessDataQuality();if(quality.componentMismatch>0)alerts.push({level:'medium',title:'Inconsistência na decomposição',text:`${fmtInt(quality.componentMismatch)} registros apresentam TMA diferente de TMP + TMD + TME em mais de 3 minutos.`});
  if(!alerts.length)alerts.push({level:'low',title:'Sem alertas críticos nos filtros atuais',text:'Mantenha o acompanhamento da tendência, backlog e reincidências para preservar o resultado.'});
  if(!actions.length)actions.push({priority:'P3',title:'Sustentar o resultado',evidence:'Indicadores dentro dos parâmetros nos filtros atuais.',action:'Manter rotina de Pareto, verificação de backlog e comparação por turno/processo.',owner:'Gestão operacional',deadline:'Semanal'});
  state.alerts=alerts;state.actions=actions;state.quality=quality;return {alerts,actions,stageActual,stageTarget,stageGaps,drivers,processDrivers,feederDrivers,quality};
}
function alertHtml(a){return `<div class="alert-card ${a.level}"><h4>${esc(a.title)}</h4><p>${esc(a.text)}</p></div>`;}
function actionHtml(a){return `<div class="action-card"><div class="action-priority ${a.priority}">${esc(a.priority)}</div><div><h4>${esc(a.title)}</h4><p><strong>Evidência:</strong> ${esc(a.evidence)}<br><strong>Ação:</strong> ${esc(a.action)}<br><strong>Responsável sugerido:</strong> ${esc(a.owner)} • <strong>Prazo:</strong> ${esc(a.deadline)}</p></div></div>`;}


function historicalRecordByNumber(number){
  if(!number)return null;for(let i=state.incidents.length-1;i>=0;i--){if(state.incidents[i].number===number)return state.incidents[i];}return null;
}
function enrichRealtimeRecord(r){
  const h=historicalRecordByNumber(r.number);if(!h)return r;const x={...r,_historical:h};
  for(const f of ['clientNumber','lat','lon','set','branch','pole','priority','notices','complaintType','observation','chiTmp']){
    const empty=x[f]===null||x[f]===undefined||x[f]===''||x[f]==='---';if(empty&&h[f]!==null&&h[f]!==undefined&&h[f]!=='')x[f]=h[f];
  }
  x.vehicleType=classifyVehicle(x.team);x.improductive=isUnproductive(x);return x;
}
function realtimeBacklogRows(rows=realtimeRows(),now=new Date()){const today=dayStart(now);return rows.filter(r=>r.startDate&&r.startDate<today);}
function recurrenceInfo(r){
  const client=String(r?.clientNumber??'').trim();const currentStart=r?.startDate;if(!client||!currentStart)return null;
  let best=null,bestGap=Infinity;
  for(const h of state.incidents){
    if(h.number===r.number||String(h.clientNumber??'').trim()!==client||!h.final||h.service!=='WITH'||!h.endDate)continue;
    const gap=hoursBetween(h.endDate,currentStart);if(gap<0||gap>RECURRENCE_WINDOW_DAYS*24)continue;
    if(gap<bestGap){best=h;bestGap=gap;}
  }
  if(!best)return null;return {previous:best,hours:bestGap,days:Math.max(1,Math.ceil(bestGap/24)),label:`${Math.max(1,Math.ceil(bestGap/24))}d`};
}
function callbacksForRows(rows){
  const out=[];for(const r of rows){for(const c of callbacksFor(r))out.push({...c,incidentNumber:r.number,incident:r});}return out;
}
function exportCallbackObject(c){return {'Incidência':c.incidentNumber||c.number,'Data Callback':c.date,'Usuário':callbackDisplayUser(c),'Contato':c.contact,'Tipo Retorno':callbackOutcome(c),'Resultado':c.result,'Ação':c.action,'Motivo':c.reason,'Telefone':c.phone,'Observação':c.observation};}
function renderCallbackUserChart(id,incidentRows){
  const cbs=callbacksForRows(incidentRows);
  if(!cbs.length)return emptyPlot(id,'Nenhum callback relacionado às incidências selecionadas');
  const users=groupStats(cbs,c=>callbackDisplayUser(c)).sort((a,b)=>b.count-a.count).slice(0,10).map(x=>x.key);
  const outcomes=groupStats(cbs,c=>callbackOutcome(c)).sort((a,b)=>b.count-a.count).slice(0,8).map(x=>x.key);
  const palette=[COLORS.navy,COLORS.blue2,COLORS.green,COLORS.green2,COLORS.orange,COLORS.mt,COLORS.red,'#8d6cab'];
  const traces=outcomes.map((outcome,i)=>({
    type:'bar',name:outcome,x:users,
    y:users.map(u=>cbs.filter(c=>callbackDisplayUser(c)===u&&callbackOutcome(c)===outcome).length),
    marker:{color:palette[i%palette.length]},
    text:users.map(u=>{const n=cbs.filter(c=>callbackDisplayUser(c)===u&&callbackOutcome(c)===outcome).length;return n||'';}),
    textposition:'inside',textfont:{size:11,color:'#ffffff'},
    customdata:users.map(u=>`${u}|||${outcome}`),
    hovertemplate:'Usuário: %{x}<br>Tipo de retorno: '+esc(outcome)+'<br>Quantidade: %{y}<extra></extra>'
  }));
  const totals=users.map(u=>cbs.filter(c=>callbackDisplayUser(c)===u).length);
  traces.push({type:'scatter',mode:'text',name:'Total',x:users,y:totals.map(v=>v+0.35),text:totals.map(v=>String(v)),textposition:'top center',textfont:{color:COLORS.navy,size:12,family:'Segoe UI Semibold, Segoe UI, Arial'},customdata:users.map(u=>`${u}|||__TOTAL__`),hoverinfo:'skip',showlegend:false});
  plot(id,traces,{barmode:'stack',margin:{l:55,r:20,t:15,b:105},xaxis:{tickangle:-18,automargin:true},yaxis:{title:'Quantidade de callbacks',rangemode:'tozero',dtick:1},legend:{orientation:'h',y:-0.34,font:{size:10}},font:{size:12}},ev=>{const [u,o]=String(ev.points[0].customdata).split('|||');const subset=cbs.filter(c=>callbackDisplayUser(c)===u&&(o==='__TOTAL__'||callbackOutcome(c)===o));openDetails(o==='__TOTAL__'?`Callback — ${u}`:`Callback — ${u} — ${o}`,subset,{columns:callbackColumns(),exportRows:subset.map(exportCallbackObject),fileName:`callback_${u}_${o==='__TOTAL__'?'todos':o}`});});
}
function processDailyTeamData(rows){
  const {start,end}=currentRange();if(!start||!end)return {dates:[],processes:[],values:new Map(),rows};
  const processes=groupStats(rows,r=>r.process).sort((a,b)=>b.count-a.count).slice(0,9).map(x=>x.key);const dates=[];for(let d=new Date(start);d<=end;d.setDate(d.getDate()+1))dates.push(dateKey(d));
  const values=new Map();for(const p of processes){values.set(p,dates.map(k=>unique(rows.filter(r=>dateKey(r.endDate)===k&&r.process===p).map(r=>r.team)).length));}
  return {dates,processes,values,rows};
}
function renderDailyTeamsByProcess(id,rows){
  const d=processDailyTeamData(rows);if(!d.dates.length||!rows.length)return emptyPlot(id);
  const traces=d.processes.map(p=>({type:'bar',name:p,x:d.dates,y:d.values.get(p),text:d.values.get(p).map(v=>v||''),textposition:'inside',customdata:d.dates.map(k=>`${k}|||${p}`),hovertemplate:'%{x|%d/%m}<br>'+esc(p)+': %{y} equipe(s)<extra></extra>'}));
  plot(id,traces,{barmode:'stack',margin:{l:45,r:15,t:15,b:65},xaxis:{type:'date',tickformat:'%d/%m'},yaxis:{title:'Equipes distintas',rangemode:'tozero'},legend:{orientation:'h',y:-.28,font:{size:9}}},ev=>{const [k,p]=String(ev.points[0].customdata).split('|||');openDetails(`Equipes — ${p} — ${k}`,rows.filter(r=>dateKey(r.endDate)===k&&r.process===p));});
}
function dailyProductivityStats(rows){
  const {start,end}=currentRange();const out=[];if(!start||!end)return out;
  for(let d=new Date(start);d<=end;d.setDate(d.getDate()+1)){
    const k=dateKey(d),a=rows.filter(r=>dateKey(r.endDate)===k),teams=unique(a.map(r=>r.team));out.push({date:new Date(d),key:k,count:a.length,teams:teams.length,prod:teams.length?a.length/teams.length:null,rows:a});
  }return out;
}
function shiftDailyStats(rows){
  const daily=dailyProductivityStats(rows);return ['A','B','C'].map(s=>{const dayRows=daily.map(d=>{const a=d.rows.filter(r=>r.endShift===s),teams=unique(a.map(r=>r.team));return {count:a.length,teams:teams.length,prod:teams.length?a.length/teams.length:null,rows:a};});return {key:s,total:sum(dayRows.map(x=>x.count)),avgProduction:mean(dayRows.map(x=>x.count)),avgTeams:mean(dayRows.map(x=>x.teams)),avgProd:mean(dayRows.map(x=>x.prod)),rows:rows.filter(r=>r.endShift===s)};});
}
function topConhRows(limit=20){return sortDesc(filteredIncidents('exited'),conhValue).slice(0,limit);}
function selectedImprodProcess(){return $('improdProcessFilter')?.value||'ALL';}
function improductivitySourceRows(){const rows=productivityRows(),process=selectedImprodProcess();return process==='ALL'?rows:rows.filter(r=>r.process===process);}
function unproductiveTeamStats(limit=20,sourceRows=null){
  const rows=sourceRows||improductivitySourceRows(),stats=groupStats(rows,r=>r.team).map(x=>({...x,total:x.count,improductive:x.rows.filter(isUnproductive).length,rate:x.count?x.rows.filter(isUnproductive).length/x.count*100:0,vehicle:classifyVehicle(x.key),process:classifyProcess(x.key)})).filter(x=>x.improductive>0).sort((a,b)=>b.rate-a.rate||b.improductive-a.improductive);return stats.slice(0,limit);
}

// ---------- Views ----------
function renderExecutiveMetaCards(tmaRows){
  const container=$('chartExecTma');
  if(!container)return;
  if(!tmaRows.length){container.innerHTML='<div class="map-empty">Sem dados de TMA para os filtros selecionados</div>';return;}
  const end=parseDate(state.filters.dateEnd)||new Date();
  const all=allFilteredTmaNoDate();
  const metrics=['TMA','TMP','TMD','TME'];
  const hints={TMA:'resultado geral',TMP:'tempo até o despacho',TMD:'tempo de deslocamento',TME:'tempo de execução'};
  const monthData=[];
  for(let offset=2;offset>=0;offset--){
    const d=new Date(end.getFullYear(),end.getMonth()-offset,1);
    monthData.push({year:d.getFullYear(),month:d.getMonth(),label:MONTHS[d.getMonth()]});
  }
  container.innerHTML=metrics.map(metric=>{
    const field=metric.toLowerCase();
    const actual=mean(tmaRows.map(r=>r[field]));
    const target=targetMean(tmaRows,metric);
    const good=Number.isFinite(actual)&&Number.isFinite(target)&&actual<=target;
    const status=Number.isFinite(actual)&&Number.isFinite(target)?(good?'META ATINGIDA':'FORA DA META'):'SEM META';
    const trend=monthData.map(m=>{
      const monthRows=all.filter(r=>r.endDate&&r.endDate.getFullYear()===m.year&&r.endDate.getMonth()===m.month);
      return {...m,value:mean(monthRows.map(r=>r[field]))};
    });
    const maxVal=Math.max(1,...trend.map(x=>Number.isFinite(x.value)?x.value:0),Number.isFinite(target)?target:0);
    return `<div class="exec-meta-card ${good?'good':'bad'}" data-exec-metric="${metric}">
      <div class="exec-meta-top"><div><div class="exec-meta-title">${metric}</div><div class="exec-meta-hint">← ${hints[metric]}</div></div><span class="exec-meta-pill">${status}</span></div>
      <div class="exec-meta-main"><span class="exec-meta-actual">${fmtInt(actual)}</span><span class="exec-meta-target">meta ${fmtInt(target)}</span></div>
      <div class="exec-meta-trend">${trend.map((x,i)=>`<div class="exec-trend-item ${i===trend.length-1?'current':''}"><span class="exec-trend-value">${fmtInt(x.value)}</span><span class="exec-trend-bar" style="height:${Math.max(5,Math.round((Number.isFinite(x.value)?x.value:0)/maxVal*42))}px"></span><span class="exec-trend-month">${x.label}</span></div>`).join('')}</div>
    </div>`;
  }).join('');
  qsa('[data-exec-metric]',container).forEach(card=>card.addEventListener('click',()=>openDetails(`${card.dataset.execMetric} — incidências do período`,tmaRows)));
}
function renderExecutive(){
  const m=aggregateMetrics(),diag=buildDiagnostics(m);const balance=m.entered.length-m.exited.length;const target=m.target;const live=realtimeRows(),backlog=realtimeBacklogRows(live);
  $('execKpis').innerHTML=[
    kpiHtml('Entradas',fmtInt(m.entered.length),`${fmt1(m.entered.length/periodDays())} por dia`,'blue'),
    kpiHtml('Retiradas',fmtInt(m.exited.length),`${fmt1(m.exited.length/periodDays())} por dia`,'green'),
    kpiHtml('Saldo do período',`${balance>0?'+':''}${fmtInt(balance)}`,balance>0?'Pressão de novas entradas':'Retiradas ≥ entradas',balance>0?'red':'green'),
    kpiHtml('Backlog herdado',fmtInt(backlog.length),`D-1 e anteriores entre ${fmtInt(live.length)} ativas`,backlog.length?'orange':'green'),
    kpiHtml('TMA realizado',fmtInt(m.tmaAvg),`<span class="delta ${thresholdTag(m.tmaAvg,target)}">${gapText(m.tmaAvg,target)}</span>`,thresholdTag(m.tmaAvg,target)==='good'?'green':'red'),
    kpiHtml('Meta ponderada',fmtInt(target),`${fmtInt(m.tma.length)} incidências válidas`,'navy'),
    kpiHtml('Média de equipes/dia',fmt1(m.avgTeams),`Prefixos com retirada`,'blue'),
    kpiHtml('Produtividade simples',fmt2(m.productivity),`Retiradas com equipe / equipes únicas`,'green')
  ].join('');
  if(m.daily.length){
    const x=m.daily.map(d=>d.date),entered=m.daily.map(d=>d.entered),exited=m.daily.map(d=>d.exited),teams=m.daily.map(d=>d.teams);
    plot('chartExecDaily',[
      {type:'bar',name:'Entradas',x,y:entered,marker:{color:COLORS.blue2},text:entered.map(fmtInt),textposition:'outside',cliponaxis:false,customdata:m.daily.map(d=>d.key)},
      {type:'bar',name:'Retiradas',x,y:exited,marker:{color:COLORS.green2},text:exited.map(fmtInt),textposition:'outside',cliponaxis:false,customdata:m.daily.map(d=>d.key)},
      {type:'scatter',mode:'lines+markers+text',name:'Equipes',x,y:teams,yaxis:'y2',line:{color:COLORS.red,width:2},marker:{size:6},text:teams.map(v=>v?fmtInt(v):''),textposition:'top center',customdata:m.daily.map(d=>d.key)}
    ],{barmode:'group',margin:{l:45,r:50,t:20,b:50},xaxis:{type:'date',tickformat:'%d/%m'},yaxis:{title:'Ocorrências',rangemode:'tozero'},yaxis2:{title:'Equipes',overlaying:'y',side:'right',rangemode:'tozero',showgrid:false},legend:{orientation:'h',y:-.22}},ev=>{
      const p=ev.points[0],k=p.customdata,d=m.daily.find(x=>x.key===k);if(!d)return;openDetails(`${p.data.name} em ${k}`,p.data.name==='Entradas'?d.enteredRows:d.exitedRows);
    });
  }else emptyPlot('chartExecDaily');
  const tmaRows=m.tma;
  renderExecutiveMetaCards(tmaRows);
  renderDailyTeamsByProcess('chartExecTeamsProcess',m.exited.filter(r=>r.service==='WITH'&&!isProgrammed(r)));
  $('execAlerts').innerHTML=diag.alerts.slice(0,4).map(alertHtml).join('');$('execActions').innerHTML=diag.actions.slice(0,4).map(actionHtml).join('');
  renderPareto('chartExecDrivers',driversBy(tmaRows,r=>r.cause,12),k=>filteredTma().filter(r=>r.cause===k));
}

function renderPareto(id,items,detailFn){
  if(!items.length||sum(items.map(x=>x.excess))<=0)return emptyPlot(id,'Nenhum excesso de TMA no período');
  const sorted=[...items].sort((a,b)=>b.excess-a.excess);const total=sum(sorted.map(x=>x.excess));let acc=0;const cumulative=new Map(sorted.map(x=>[x.key,(acc+=x.excess)/total*100]));const rev=[...sorted].reverse();
  plot(id,[
    {type:'bar',orientation:'h',name:'Excesso total',x:rev.map(x=>x.excess),y:rev.map(x=>x.key),marker:{color:rev.map(x=>cumulative.get(x.key)<=80?COLORS.blue:COLORS.mt)},text:rev.map(x=>`${fmtInt(x.excess)} • ${fmtInt(x.count)} incidências`),textposition:'outside',cliponaxis:false,customdata:rev.map(x=>x.key),hovertemplate:'%{y}<br>Excesso total: %{x:.0f}<extra></extra>'},
    {type:'scatter',mode:'lines+markers+text',name:'% acumulado',x:rev.map(x=>cumulative.get(x.key)),y:rev.map(x=>x.key),xaxis:'x2',line:{color:COLORS.red,width:2},marker:{size:7},text:rev.map(x=>`${Math.round(cumulative.get(x.key))}%`),textposition:'middle right',customdata:rev.map(x=>x.key),hovertemplate:'%{y}<br>Acumulado: %{x:.1f}%<extra></extra>'}
  ],{margin:{l:210,r:85,t:20,b:45},xaxis:{title:'Excesso de TMA',rangemode:'tozero'},xaxis2:{overlaying:'x',side:'top',range:[0,110],ticksuffix:'%',showgrid:false},yaxis:{automargin:true},legend:{orientation:'h',y:-.12}},ev=>{const k=ev.points[0].customdata;openDetails(`Causa: ${k}`,detailFn(k));});
}

function realtimeRows(){
  const source=state.modal.length?state.modal:state.incidents;
  return source.filter(passesCommon).filter(r=>state.modal.length?r.active:isActiveRecord(r)).map(r=>state.modal.length?enrichRealtimeRecord(r):r);
}

function realtimeAgeHours(r,now=new Date()){
  if(r._dataset==='modal'&&Number.isFinite(r.durationMinutes))return Math.max(0,r.durationMinutes/60);
  return ageHours(r,now);
}
function realtimeConH(r,now=new Date()){
  if(Number.isFinite(r.conh))return Math.max(0,r.conh);
  if(Number.isFinite(r.chiTmp))return Math.max(0,r.chiTmp);
  return r.affected*realtimeAgeHours(r,now);
}

function openRealtimeTeamGroup(kind,key){
  const now=new Date();
  const withTeam=realtimeRows().filter(r=>r.service==='WITH');
  const isTotal=norm(key)==='TOTAL';
  const subset=withTeam.filter(r=>isTotal||(kind==='process'?r.process===key:(r.vehicleType||classifyVehicle(r.team))===key));
  const teams=groupStats(subset,r=>r.team).sort((a,b)=>b.count-a.count||String(a.key).localeCompare(String(b.key),'pt-BR'));
  const detail=teams.map(x=>({team:x.key,process:classifyProcess(x.key),vehicle:classifyVehicle(x.key),count:x.count,clients:sum(x.rows.map(r=>r.clientsCurrent)),conh:sum(x.rows.map(r=>realtimeConH(r,now))),numbers:x.rows.map(r=>r.number).join(', ')}));
  const label=isTotal?'Todas as equipes':kind==='process'?`Processo: ${key}`:`Tipo de viatura: ${key}`;
  openDetails(`${label} — equipes com incidência ativa`,detail,{
    columns:[
      {label:'Equipe',value:x=>x.team},{label:'Processo',value:x=>x.process},{label:'Viatura',value:x=>x.vehicle},
      {label:'Incidências',value:x=>fmtInt(x.count),class:'num'},{label:'Clientes',value:x=>fmtInt(x.clients),class:'num'},
      {label:'ConH',value:x=>fmtInt(x.conh),class:'num'},{label:'Números das incidências',value:x=>x.numbers,class:'wrap'}
    ],
    exportRows:detail.map(x=>({Equipe:x.team,Processo:x.process,Viatura:x.vehicle,'Incidências':x.count,Clientes:x.clients,ConH:Math.round(x.conh),'Números das incidências':x.numbers})),
    fileName:`equipes_${kind}_${key}`
  });
}

function currentCallbackView(rows=realtimeRows()){
  const q=norm(state.rtCallbackSearch||'');
  return rows.filter(r=>{
    const c=callbackSummary(r),matchesStatus=state.rtCallbackFilter==='ALL'||(state.rtCallbackFilter==='WITH'?c.count>0:c.count===0);
    if(!matchesStatus)return false;
    if(!q)return true;
    const hay=norm([r.number,r.team,r.executionStatus,c.last?callbackDisplayUser(c.last):'',c.last?callbackOutcome(c.last):''].join(' '));
    return hay.includes(q);
  });
}



function currentRealtimeDurationHours(r,now=new Date()){
  const duration=realtimeAgeHours(r,now);
  if(Number.isFinite(duration))return Math.max(0,duration);
  if(r?.startDate instanceof Date&&!Number.isNaN(r.startDate.getTime())){
    return Math.max(0,(now-r.startDate)/36e5);
  }
  return 0;
}

function hoursUntil24(r,now=new Date()){
  return Math.max(0,24-currentRealtimeDurationHours(r,now));
}

function risk24RowClass(r,now=new Date()){
  const duration=currentRealtimeDurationHours(r,now);
  if(duration>=48)return 'risk24-overdue';
  if(duration>=30)return 'risk24-critical';
  if(duration>=24)return 'risk24-high';
  if(duration>=12)return 'risk24-medium';
  return 'risk24-watch';
}

function durationBinLabel(start,end){
  return `${fmtInt(start)}–${fmtInt(end)}h`;
}

function renderRealtime(){
  const rows=realtimeRows(),now=new Date(),backlog=realtimeBacklogRows(rows,now);const withTeam=rows.filter(r=>r.service==='WITH'),without=rows.filter(r=>r.service!=='WITH'),teams=unique(withTeam.map(r=>r.team));
  const crit50=rows.filter(r=>r.affected>=50);const statusCount=(label)=>rows.filter(r=>norm(r.executionStatus)===norm(label)).length;const callbackDoneRows=rows.filter(r=>callbackSummary(r).count>0);const osmRows=rows.filter(isOsm);
  const totalClients=sum(rows.map(r=>r.clientsCurrent));const totalConh=sum(rows.map(r=>realtimeConH(r,now)));const oldest=backlog.length?Math.max(...backlog.map(r=>realtimeAgeHours(r,now))):0;
  $('rtKpis').innerHTML=[
    kpiHtml('Incidências ativas',fmtInt(rows.length),`${fmtInt(withTeam.length)} com equipe • ${fmtInt(without.length)} sem equipe`,'red','data-rt-action="all"'),
    kpiHtml('Equipes atribuídas',fmtInt(teams.length),`${fmtInt(withTeam.length)} incidências alocadas`,'green','data-rt-action="teams"'),
    kpiHtml('Aguardando despacho',fmtInt(without.length),`Todas as ativas sem equipe atribuída`,'orange','data-rt-action="waiting"'),
    kpiHtml('Despachado / Em execução',`${fmtInt(statusCount('Despachado'))} / ${fmtInt(statusCount('Em Execução'))}`,`${fmtInt(statusCount('Executado'))} executadas ainda ativas`,'blue','data-rt-action="dispatched"'),
    kpiHtml('Backlog herdado',fmtInt(backlog.length),`D-1 e anteriores • mais antigo ${fmt1(oldest)}h`,'orange','data-rt-action="backlog"'),
    kpiHtml('BT',fmtInt(rows.filter(r=>r.tension==='BT').length),`Com equipe: ${fmtInt(rows.filter(r=>r.tension==='BT'&&r.service==='WITH').length)}`,'blue','data-rt-action="bt"'),
    kpiHtml('MT',fmtInt(rows.filter(r=>r.tension==='MT').length),`Com equipe: ${fmtInt(rows.filter(r=>r.tension==='MT'&&r.service==='WITH').length)}`,'navy','data-rt-action="mt"'),
    kpiHtml('OSM',fmtInt(osmRows.length),`${fmtInt(osmRows.filter(r=>r.service==='WITH').length)} com equipe`,'blue','data-rt-action="osm"'),
    kpiHtml('Clientes afetados atuais',fmtInt(totalClients),`${fmtInt(crit50.length)} incidências com ≥ 50`,'red','data-rt-action="clients"'),
    kpiHtml('ConH total',fmtInt(totalConh),`Somatório das ativas`,'navy','data-rt-action="conh"'),
    kpiHtml('Callback realizado',fmtInt(callbackDoneRows.length),`${fmtInt(rows.length-callbackDoneRows.length)} sem callback`,'green','data-rt-action="callback"')
  ].join('');
  $('rtKpis').onclick=e=>{const card=e.target.closest('[data-rt-action]');if(!card)return;const a=card.dataset.rtAction;let subset=rows,title='Incidências ativas';
    if(a==='teams'){subset=withTeam;title='Ativas com equipe atribuída';}else if(a==='waiting'){subset=without;title='Aguardando despacho — sem equipe atribuída';}else if(a==='dispatched'){subset=rows.filter(r=>['DESPACHADO','EM EXECUCAO','EM EXECUÇÃO'].includes(norm(r.executionStatus)));title='Despachadas / em execução';}else if(a==='backlog'){subset=backlog;title='Backlog herdado D-1+';}else if(a==='bt'){subset=rows.filter(r=>r.tension==='BT');title='Ativas BT';}else if(a==='mt'){subset=rows.filter(r=>r.tension==='MT');title='Ativas MT';}else if(a==='osm'){subset=osmRows;title='Ativas OSM';}else if(a==='clients'){subset=crit50;title='Ativas com ≥ 50 clientes';}else if(a==='conh'){subset=sortDesc(rows,r=>realtimeConH(r,now));title='Ativas por ConH';}else if(a==='callback'){const cbs=callbacksForRows(callbackDoneRows);return openDetails('Callbacks realizados',cbs,{columns:callbackColumns(),exportRows:cbs.map(exportCallbackObject),fileName:'callbacks_realizados'});}openDetails(title,subset);
  };
  const sorted=[...rows].sort((a,b)=>realtimeAgeHours(b,now)-realtimeAgeHours(a,now));const sourceLabel=state.modal.length?`Tabela Incidência Modal • ${fmtInt(state.modal.length)} linha(s) importada(s)`:'Fallback: incidências ativas da base histórica';
  $('rtTableCount').textContent=`${fmtInt(sorted.length)} registro(s) • ${sourceLabel}`;
  renderTable('rtTable',[
    {label:'Reincidência',sortValue:r=>{const rec=recurrenceInfo(r);return rec?rec.label:'';},html:r=>{const rec=recurrenceInfo(r);return rec?`<button class="recurrence-btn" data-recurrence="${esc(r.number)}"><span class="recurrence-square"></span>${esc(rec.label)}</button>`:'—';}},
    {label:'Número',value:r=>r.number},{label:'Status execução',sortValue:r=>r.executionStatus||'',html:r=>badge(r.executionStatus||'Não informado',norm(r.executionStatus).includes('AGUARDANDO')?'orange':norm(r.executionStatus).includes('EXECU')?'green':'blue')},{label:'Tensão',value:r=>r.ntRaw},{label:'Entrada',value:r=>brDate(r.startDate,true),sortValue:r=>r.startDate},{label:'Duração',value:r=>`${fmt1(realtimeAgeHours(r,now))}h`,sortValue:r=>realtimeAgeHours(r,now),class:'num'},
    {label:'Equipe',value:r=>r.team||'---'},{label:'Processo',value:r=>r.process},{label:'Viatura',value:r=>r.vehicleType},{label:'OSM',sortValue:r=>isOsm(r)?1:0,html:r=>badge(isOsm(r)?'SIM':'NÃO',isOsm(r)?'blue':'neutral')},{label:'Causa',value:r=>r.cause},{label:'AL',value:r=>r.feeder},{label:'Clientes',value:r=>fmtInt(r.clientsCurrent),sortValue:r=>r.clientsCurrent,class:'num'},{label:'ConH',value:r=>fmtInt(realtimeConH(r,now)),sortValue:r=>realtimeConH(r,now),class:'num'},
    {label:'Callback',sortValue:r=>callbackSummary(r).count,html:r=>{const c=callbackSummary(r);return `<button class="recurrence-btn" data-callback-inc="${esc(r.number)}" title="${esc(c.summary)}">${c.count?`${c.count} contato(s)`:'Sem callback'}</button>`;}}
  ],sorted,{limit:500,sortable:true});
  qsa('[data-recurrence]',$('rtTable')).forEach(b=>b.addEventListener('click',()=>{const r=rows.find(x=>x.number===b.dataset.recurrence),rec=r&&recurrenceInfo(r);if(rec)openDetails(`Reincidência ${rec.label} — cliente ${r.clientNumber}`,[r,rec.previous],{fileName:`reincidencia_${r.clientNumber}`});}));
  qsa('[data-callback-inc]',$('rtTable')).forEach(b=>b.addEventListener('click',()=>{const r=rows.find(x=>x.number===b.dataset.callbackInc),cbs=r?callbacksForRows([r]):[];openDetails(`Callback — incidência ${b.dataset.callbackInc}`,cbs,{columns:callbackColumns(),exportRows:cbs.map(exportCallbackObject),fileName:`callback_${b.dataset.callbackInc}`});}));
  const buckets=['< 1h','1–3h','3–6h','6–12h','12–24h','> 24h'];const counts=buckets.map(b=>backlog.filter(r=>ageBucket(realtimeAgeHours(r,now))===b).length);
  if(backlog.length)plot('chartRtAging',[{type:'bar',x:buckets,y:counts,marker:{color:counts.map((_,i)=>i>=4?COLORS.red:i>=2?COLORS.orange:COLORS.blue2)},text:counts.map(fmtInt),textposition:'outside',cliponaxis:false,customdata:buckets}],{margin:{l:40,r:15,t:10,b:45},yaxis:{rangemode:'tozero'}},ev=>{const b=ev.points[0].customdata;openDetails(`Backlog D-1+ ${b}`,backlog.filter(r=>ageBucket(realtimeAgeHours(r,now))===b));});else emptyPlot('chartRtAging','Sem backlog herdado de D-1 ou anteriores');
  const conh=sortDesc(rows,r=>realtimeConH(r,now)).slice(0,5);renderTable('rtConh',[{label:'Ranking',value:r=>conh.indexOf(r)+1},{label:'Número',value:r=>r.number},{label:'ConH',value:r=>fmtInt(realtimeConH(r,now)),sortValue:r=>realtimeConH(r,now),class:'num'},{label:'Clientes',value:r=>fmtInt(r.clientsCurrent),sortValue:r=>r.clientsCurrent,class:'num'},{label:'Equipe',value:r=>r.team||'---'}],conh,{limit:5,sortable:true});

  const impactAll=sortDesc(rows,r=>Number.isFinite(r.clientsCurrent)?r.clientsCurrent:0);
  const totalImpact=sum(rows.map(r=>Number(r.clientsCurrent)||0));
  const mtImpact=sum(rows.filter(r=>String(r.ntRaw||'').toUpperCase().includes('MT')).map(r=>Number(r.clientsCurrent)||0));
  const mtImpactPct=totalImpact>0?(mtImpact/totalImpact)*100:0;
  const mtCount=rows.filter(r=>String(r.ntRaw||'').toUpperCase().includes('MT')).length;
  const top5Impact=sum(impactAll.slice(0,5).map(r=>Number(r.clientsCurrent)||0));
  const top5ImpactPct=totalImpact>0?(top5Impact/totalImpact)*100:0;
  if($('rtExecutiveSummary')){
    $('rtExecutiveSummary').innerHTML=`Na Base de São Gonçalo estamos no momento com <strong>${fmtInt(mtCount)} incidências MT</strong>. Temos <strong>${fmtInt(totalImpact)} clientes afetados</strong>, onde concentramos <strong>${fmt1(top5ImpactPct)}% dos impactos nas 5 maiores ocorrências</strong>. Atuamos no momento com <strong>X Equipes</strong>. As <strong>${fmtInt(mtCount)} incidências MT representam ${fmt1(mtImpactPct)}% da afetação total</strong>.`;
  }

  function renderImpactRanking(){
    const limitValue=$('rtImpactLimit')?.value||'5';
    const selectedLimit=limitValue==='ALL'?impactAll.length:Math.max(1,Number(limitValue)||5);
    const impactRows=impactAll.slice(0,selectedLimit);
    const selectedImpact=sum(impactRows.map(r=>Number(r.clientsCurrent)||0));
    const selectedImpactPct=totalImpact>0?(selectedImpact/totalImpact)*100:0;
    const selectedLabel=limitValue==='ALL'?'Todas':`Top ${selectedLimit}`;

    if($('rtImpactTitle'))$('rtImpactTitle').textContent=`${selectedLabel} maiores afetações`;

    renderTable('rtImpactTable',[
      {label:'#',value:r=>impactRows.indexOf(r)+1,sortValue:r=>impactRows.indexOf(r)+1,class:'num'},
      {label:'Incidência',value:r=>r.number},
      {label:'NT',value:r=>r.ntRaw||'---'},
      {label:'Equipe',value:r=>r.team||r.teamAssigned||'---'},
      {label:'AL',value:r=>r.feeder||'---'},
      {label:'Duração',value:r=>`${fmt1(realtimeAgeHours(r,now))}h`,sortValue:r=>realtimeAgeHours(r,now),class:'num'},
      {label:'Afetação',value:r=>fmtInt(r.clientsCurrent),sortValue:r=>Number(r.clientsCurrent)||0,class:'num impact-value'},
      {label:'Observação',html:r=>observacaoEmergenciaCell(r.number),sortable:false,class:'rt-observation-cell'}
    ],impactRows,{limit:Math.max(5,impactRows.length),empty:'Nenhuma incidência ativa com afetação informada',sortable:true});

    if($('rtImpactMetrics')&&!$('rtImpactShareValue'))$('rtImpactMetrics').innerHTML=`
      <div class="impact-summary-card red"><span class="label" id="rtImpactShareLabel">Participação do Top 5</span><span class="value" id="rtImpactShareValue">0%</span></div>
      <div class="impact-summary-card orange"><span class="label" id="rtImpactSelectedLabel">Afetação total do Top 5</span><span class="value" id="rtImpactSelectedValue">0</span></div>
      <div class="impact-summary-card blue"><span class="label">Afetação total das ativas</span><span class="value">${fmtInt(totalImpact)}</span></div>
      <div class="impact-summary-card"><span class="label">Afetação MT / total</span><span class="value">${fmtInt(mtImpact)} • ${fmt1(mtImpactPct)}%</span></div>`;

    if($('rtImpactShareLabel'))$('rtImpactShareLabel').textContent=`Participação do ${selectedLabel}`;
    if($('rtImpactShareValue'))$('rtImpactShareValue').textContent=`${fmt1(selectedImpactPct)}%`;
    if($('rtImpactSelectedLabel'))$('rtImpactSelectedLabel').textContent=`Afetação total do ${selectedLabel}`;
    if($('rtImpactSelectedValue'))$('rtImpactSelectedValue').textContent=fmtInt(selectedImpact);
  }

  renderImpactRanking();
  if($('rtImpactLimit'))$('rtImpactLimit').onchange=renderImpactRanking;


  const durationRows=rows
    .map(r=>({
      ...r,
      _durationHours:currentRealtimeDurationHours(r,now)
    }))
    .sort((a,b)=>b._durationHours-a._durationHours);

  if($('rt24hCutoff')){
    $('rt24hCutoff').textContent='Todas as incidências ativas, da maior para a menor duração';
  }
  if($('rt24hSummary')){
    const over48=durationRows.filter(r=>r._durationHours>=48).length;
    const over30=durationRows.filter(r=>r._durationHours>=30&&r._durationHours<48).length;
    const over24=durationRows.filter(r=>r._durationHours>=24&&r._durationHours<30).length;
    $('rt24hSummary').textContent=`${fmtInt(durationRows.length)} incidência(s) ativa(s) • ${fmtInt(over48)} acima de 48h • ${fmtInt(over30)} entre 30h e 48h • ${fmtInt(over24)} entre 24h e 30h`;
  }

  renderTable('rt24hRiskTable',[
    {label:'Incidência',value:r=>r.number},
    {label:'Equipe',value:r=>r.team||r.teamAssigned||'---'},
    {label:'Atribuição',value:r=>(String(r.team||r.teamAssigned||'---').trim()==='---'?'Não':'Sim'),sortValue:r=>(String(r.team||r.teamAssigned||'---').trim()==='---'?0:1)},
    {label:'NT',value:r=>r.ntRaw||'---'},
    {label:'AL',value:r=>r.feeder||'---'},
    {label:'Cli Af Atual',value:r=>fmtInt(r.clientsCurrent),sortValue:r=>Number(r.clientsCurrent)||0,class:'num impact-value'},
    {label:'Duração',value:r=>`${fmt1(r._durationHours)}h`,sortValue:r=>r._durationHours,class:'num'}
  ],durationRows,{
    limit:500,
    sortable:true,
    rowClass:r=>risk24RowClass(r,now),
    empty:'Nenhuma incidência ativa com duração disponível.'
  });

  if(durationRows.length){
    const buckets=[
      {
        key:'GT48',
        label:'Acima de 48h',
        selected:durationRows.filter(r=>r._durationHours>48),
        colorKey:'deepRed'
      },
      {
        key:'30_48',
        label:'30h–48h',
        selected:durationRows.filter(r=>r._durationHours>=30&&r._durationHours<=48),
        colorKey:'red'
      },
      {
        key:'24_30',
        label:'24h–30h',
        selected:durationRows.filter(r=>r._durationHours>=24&&r._durationHours<30),
        colorKey:'orange'
      },
      {
        key:'16_24',
        label:'16h–24h',
        selected:durationRows.filter(r=>r._durationHours>=16&&r._durationHours<24),
        colorKey:'yellow'
      },
      {
        key:'8_16',
        label:'8h–16h',
        selected:durationRows.filter(r=>r._durationHours>=8&&r._durationHours<16),
        colorKey:'lightYellow'
      },
      {
        key:'0_8',
        label:'0h–8h',
        selected:durationRows.filter(r=>r._durationHours>=0&&r._durationHours<8),
        colorKey:'blue'
      }
    ];

    const colorPairs={
      deepRed:{light:'#f3a7b3',dark:'#a80d2d'},
      red:{light:'#efaaaa',dark:'#d64545'},
      orange:{light:'#f7c59a',dark:'#f2994a'},
      yellow:{light:'#f8e6a0',dark:'#e0b900'},
      lightYellow:{light:'#fff0b8',dark:'#e4c650'},
      blue:{light:'#a9d0f5',dark:'#2f80ed'}
    };

    const chartBuckets=buckets.map(bucket=>{
      const btRows=bucket.selected.filter(r=>{
        const nt=String(r.ntRaw||'').toUpperCase();
        return !nt.includes('MT');
      });
      const mtRows=bucket.selected.filter(r=>{
        const nt=String(r.ntRaw||'').toUpperCase();
        return nt.includes('MT');
      });
      const withTeamRows=bucket.selected.filter(r=>{
        const team=String(r.team||r.teamAssigned||'---').trim();
        return team&&team!=='---';
      });
      const withoutTeamRows=bucket.selected.filter(r=>{
        const team=String(r.team||r.teamAssigned||'---').trim();
        return !team||team==='---';
      });
      return {
        ...bucket,
        btRows,
        mtRows,
        bt:btRows.length,
        mt:mtRows.length,
        withTeamRows,
        withoutTeamRows,
        withTeam:withTeamRows.length,
        withoutTeam:withoutTeamRows.length,
        total:bucket.selected.length,
        colors:colorPairs[bucket.colorKey]
      };
    });

    const labels=chartBuckets.map(b=>b.label);
    const totalAnnotations=chartBuckets.map(b=>({
      x:b.label,
      y:b.total,
      text:`<b>${fmtInt(b.total)}</b>`,
      showarrow:false,
      yshift:13,
      font:{size:11,color:'#243447'}
    }));

    plot('chartRtDurationBins',[
      {
        type:'bar',
        name:'BT',
        x:labels,
        y:chartBuckets.map(b=>b.bt),
        marker:{color:chartBuckets.map(b=>b.colors.light)},
        text:chartBuckets.map(b=>b.bt?fmtInt(b.bt):''),
        textposition:'inside',
        textfont:{color:'#1f2937',size:11},
        customdata:chartBuckets.map(b=>({key:b.key,segment:'BT'})),
        hovertemplate:'<b>%{x}</b><br>BT: %{y}<extra></extra>'
      },
      {
        type:'bar',
        name:'MT',
        x:labels,
        y:chartBuckets.map(b=>b.mt),
        marker:{color:chartBuckets.map(b=>b.colors.dark)},
        text:chartBuckets.map(b=>b.mt?fmtInt(b.mt):''),
        textposition:'inside',
        textfont:{color:'#ffffff',size:11},
        customdata:chartBuckets.map(b=>({key:b.key,segment:'MT'})),
        hovertemplate:'<b>%{x}</b><br>MT: %{y}<extra></extra>'
      }
    ],{
      margin:{l:15,r:15,t:35,b:72},
      xaxis:{
        title:'Faixa de duração das incidências abertas',
        tickangle:-25,
        automargin:true,
        showgrid:false,
        zeroline:false
      },
      yaxis:{
        showticklabels:false,
        showgrid:false,
        zeroline:false,
        rangemode:'tozero'
      },
      plot_bgcolor:'#ffffff',
      paper_bgcolor:'#ffffff',
      bargap:.24,
      barmode:'stack',
      showlegend:false,
      annotations:totalAnnotations
    },ev=>{
      const data=ev.points[0].customdata;
      const bucket=chartBuckets.find(b=>b.key===data.key);
      if(!bucket)return;
      const selected=data.segment==='MT'?bucket.mtRows:bucket.btRows;
      openDetails(`Duração: ${bucket.label} • ${data.segment}`,selected);
    });

    plot('chartRtTeamAssignmentBins',[
      {
        type:'bar',
        name:'Sem equipe atribuída',
        x:labels,
        y:chartBuckets.map(b=>b.withoutTeam),
        marker:{color:chartBuckets.map(b=>b.colors.light)},
        text:chartBuckets.map(b=>b.withoutTeam?fmtInt(b.withoutTeam):''),
        textposition:'inside',
        textfont:{color:'#1f2937',size:11},
        customdata:chartBuckets.map(b=>({key:b.key,segment:'WITHOUT'})),
        hovertemplate:'<b>%{x}</b><br>Sem equipe atribuída: %{y}<extra></extra>'
      },
      {
        type:'bar',
        name:'Com equipe atribuída',
        x:labels,
        y:chartBuckets.map(b=>b.withTeam),
        marker:{color:chartBuckets.map(b=>b.colors.dark)},
        text:chartBuckets.map(b=>b.withTeam?fmtInt(b.withTeam):''),
        textposition:'inside',
        textfont:{color:'#ffffff',size:11},
        customdata:chartBuckets.map(b=>({key:b.key,segment:'WITH'})),
        hovertemplate:'<b>%{x}</b><br>Com equipe atribuída: %{y}<extra></extra>'
      }
    ],{
      margin:{l:15,r:15,t:35,b:72},
      xaxis:{
        title:'Faixa de duração das incidências abertas',
        tickangle:-25,
        automargin:true,
        showgrid:false,
        zeroline:false
      },
      yaxis:{
        showticklabels:false,
        showgrid:false,
        zeroline:false,
        rangemode:'tozero'
      },
      plot_bgcolor:'#ffffff',
      paper_bgcolor:'#ffffff',
      bargap:.24,
      barmode:'stack',
      showlegend:false,
      annotations:totalAnnotations
    },ev=>{
      const data=ev.points[0].customdata;
      const bucket=chartBuckets.find(b=>b.key===data.key);
      if(!bucket)return;
      const selected=data.segment==='WITH'?bucket.withTeamRows:bucket.withoutTeamRows;
      const label=data.segment==='WITH'?'Com equipe atribuída':'Sem equipe atribuída';
      openDetails(`Duração: ${bucket.label} • ${label}`,selected);
    });
  }else{
    emptyPlot(
      'chartRtDurationBins',
      'Nenhuma incidência ativa com duração disponível.'
    );
    emptyPlot(
      'chartRtTeamAssignmentBins',
      'Nenhuma incidência ativa com duração disponível.'
    );
  }


  const durationSummaryPeriods=[
    {key:'GT48',label:'Acima de 48h',rows:durationRows.filter(r=>r._durationHours>48)},
    {key:'30_48',label:'30h–48h',rows:durationRows.filter(r=>r._durationHours>=30&&r._durationHours<=48)},
    {key:'24_30',label:'24h–30h',rows:durationRows.filter(r=>r._durationHours>=24&&r._durationHours<30)},
    {key:'16_24',label:'16h–24h',rows:durationRows.filter(r=>r._durationHours>=16&&r._durationHours<24)},
    {key:'8_16',label:'8h–16h',rows:durationRows.filter(r=>r._durationHours>=8&&r._durationHours<16)},
    {key:'0_8',label:'0h–8h',rows:durationRows.filter(r=>r._durationHours>=0&&r._durationHours<8)}
  ].map(period=>{
    const mtRows=period.rows.filter(r=>String(r.ntRaw||'').toUpperCase().includes('MT'));
    const btRows=period.rows.filter(r=>!String(r.ntRaw||'').toUpperCase().includes('MT'));
    const assignedRows=period.rows.filter(r=>{
      const team=String(r.team||r.teamAssigned||'---').trim();
      return team&&team!=='---';
    });
    const unassignedRows=period.rows.filter(r=>{
      const team=String(r.team||r.teamAssigned||'---').trim();
      return !team||team==='---';
    });
    return {
      ...period,
      mtRows,btRows,assignedRows,unassignedRows,
      mt:mtRows.length,
      bt:btRows.length,
      assigned:assignedRows.length,
      unassigned:unassignedRows.length,
      affected:sum(period.rows.map(r=>Number(r.clientsCurrent)||0))
    };
  }).filter(period=>
    period.mt!==0||
    period.bt!==0||
    period.assigned!==0||
    period.unassigned!==0||
    period.affected!==0
  );

  if($('rtDurationSummaryTable')){
    window.__durationSummarySort=window.__durationSummarySort||{key:'periodOrder',dir:1};
    window.__durationDetailSort=window.__durationDetailSort||{};
    window.__durationExpandedSelection=window.__durationExpandedSelection||null;
    window.__selectedUnassignedPeriod=window.__selectedUnassignedPeriod||null;

    const periodOrder={GT48:0,'30_48':1,'24_30':2,'16_24':3,'8_16':4,'0_8':5};

    const compareValues=(a,b,dir)=>{
      const av=a??'',bv=b??'';
      if(typeof av==='number'&&typeof bv==='number')return (av-bv)*dir;
      return String(av).localeCompare(String(bv),'pt-BR',{numeric:true,sensitivity:'base'})*dir;
    };

    const periodSortValue=(period,key)=>{
      if(key==='periodOrder')return periodOrder[period.key]??999;
      if(key==='label')return period.label;
      return Number(period[key])||0;
    };

    const isAssignedRow=r=>{
      const team=String(r.team||r.teamAssigned||'---').trim();
      return Boolean(team&&team!=='---');
    };

    const assignmentLabel=r=>isAssignedRow(r)?'Sim':'Não';

    const detailSortValue=(r,key)=>{
      if(key==='number')return r.number||'';
      if(key==='team')return r.team||r.teamAssigned||'---';
      if(key==='assignment')return assignmentLabel(r);
      if(key==='nt')return r.ntRaw||'---';
      if(key==='feeder')return r.feeder||'---';
      if(key==='duration')return Number(r._durationHours)||0;
      if(key==='affected')return Number(r.clientsCurrent)||0;
      return '';
    };

    const rowsForSelection=(period,selection)=>{
      if(selection==='MT')return period.mtRows;
      if(selection==='BT')return period.btRows;
      if(selection==='ASSIGNED')return period.assignedRows;
      if(selection==='UNASSIGNED')return period.unassignedRows;
      return period.rows;
    };

    const selectionLabel=selection=>{
      if(selection==='MT')return 'MT';
      if(selection==='BT')return 'BT';
      if(selection==='ASSIGNED')return 'Com atribuição';
      if(selection==='UNASSIGNED')return 'Sem atribuição';
      return 'Todas as incidências';
    };

    const sortButton=(scope,key,label,numeric=false,periodKey='',selection='ALL')=>{
      const state=scope==='period'
        ?window.__durationSummarySort
        :(window.__durationDetailSort[`${periodKey}|${selection}`]||{key:'duration',dir:-1});
      const active=state.key===key;
      const arrow=active?(state.dir===1?'▲':'▼'):'↕';
      const attrs=scope==='period'
        ?`data-duration-summary-sort="${esc(key)}"`
        :`data-duration-detail-sort="${esc(key)}" data-duration-detail-period="${esc(periodKey)}" data-duration-detail-selection="${esc(selection)}"`;
      return `<button type="button" class="sort-header-btn ${numeric?'num':''} ${active?'active':''}" ${attrs}>
        <span>${esc(label)}</span><span class="sort-arrow">${arrow}</span>
      </button>`;
    };

    const durationExportRows=(periods,selection='ALL')=>periods.flatMap(period=>
      rowsForSelection(period,selection).map(r=>({
        Periodo:period.label,
        Recorte:selectionLabel(selection),
        Incidencia:r.number||'---',
        Equipe:r.team||r.teamAssigned||'---',
        Atribuicao:assignmentLabel(r),
        'Nivel de Tensao':r.ntRaw||'---',
        Alimentador:r.feeder||'---',
        'Duracao (horas)':round(Number(r._durationHours)||0,2),
        'Afetacao (Cli Af Atual)':Number(r.clientsCurrent)||0
      }))
    );

    const renderDurationSummary=()=>{
      const summaryState=window.__durationSummarySort;
      const sortedPeriods=[...durationSummaryPeriods].sort((a,b)=>
        compareValues(
          periodSortValue(a,summaryState.key),
          periodSortValue(b,summaryState.key),
          summaryState.dir
        )
      );

      if(!sortedPeriods.length){
        $('rtDurationSummaryTable').innerHTML='<div class="map-empty">Nenhum período possui valores diferentes de zero.</div>';
        return;
      }

      const header=`<table><thead><tr>
        <th class="sortable-header">${sortButton('period','label','Período')}</th>
        <th class="sortable-header num">${sortButton('period','mt','MT',true)}</th>
        <th class="sortable-header num">${sortButton('period','bt','BT',true)}</th>
        <th class="sortable-header num">${sortButton('period','assigned','Inc. atribuídas',true)}</th>
        <th class="sortable-header num">${sortButton('period','unassigned','Sem atribuição',true)}</th>
        <th class="sortable-header num">${sortButton('period','affected','Cli Af Atual',true)}</th>
      </tr></thead><tbody>`;

      const body=sortedPeriods.map(period=>{
        const expanded=window.__durationExpandedSelection;
        const isExpanded=expanded?.periodKey===period.key;
        const selection=isExpanded?expanded.selection:'ALL';
        const selectedRows=rowsForSelection(period,selection);
        const detailState=window.__durationDetailSort[`${period.key}|${selection}`]||{key:'duration',dir:-1};

        const incidenceRows=[...selectedRows].sort((a,b)=>{
          const primary=compareValues(
            detailSortValue(a,detailState.key),
            detailSortValue(b,detailState.key),
            detailState.dir
          );
          if(primary!==0)return primary;
          return String(a.number||'').localeCompare(String(b.number||''),'pt-BR',{numeric:true});
        });

        const details=isExpanded?`<div class="duration-team-wrap duration-incidence-detail">
          <div class="duration-export-actions">
            <strong>${esc(period.label)} • ${esc(selectionLabel(selection))} • ${fmtInt(incidenceRows.length)} incidências</strong>
            <button class="btn small duration-period-export" type="button"
              data-export-duration-period="${esc(period.key)}"
              data-export-duration-selection="${esc(selection)}">⇩ Exportar este recorte</button>
          </div>
          <table>
            <thead><tr>
              <th class="sortable-header">${sortButton('detail','number','Incidência',false,period.key,selection)}</th>
              <th class="sortable-header">${sortButton('detail','team','Equipe',false,period.key,selection)}</th>
              <th class="sortable-header">${sortButton('detail','assignment','Atribuição',false,period.key,selection)}</th>
              <th class="sortable-header">${sortButton('detail','nt','Nível de Tensão',false,period.key,selection)}</th>
              <th class="sortable-header">${sortButton('detail','feeder','Alimentador',false,period.key,selection)}</th>
              <th class="sortable-header num">${sortButton('detail','duration','Duração',true,period.key,selection)}</th>
              <th class="sortable-header num">${sortButton('detail','affected','Afetação (Cli Af Atual)',true,period.key,selection)}</th>
            </tr></thead>
            <tbody>${incidenceRows.map(r=>`<tr data-duration-incidence="${esc(r.number)}" title="Clique para abrir os detalhes da incidência">
              <td><button class="incidence-link" data-duration-incidence-button="${esc(r.number)}">${esc(r.number||'---')}</button></td>
              <td>${esc(r.team||r.teamAssigned||'---')}</td>
              <td><span class="assignment-tag ${isAssignedRow(r)?'yes':'no'}">${assignmentLabel(r)}</span></td>
              <td>${esc(r.ntRaw||'---')}</td>
              <td>${esc(r.feeder||'---')}</td>
              <td class="num">${fmt1(r._durationHours)}h</td>
              <td class="num duration-summary-afetacao">${fmtInt(Number(r.clientsCurrent)||0)}</td>
            </tr>`).join('')}</tbody>
          </table>
        </div>`:'';

        const cellButton=(value,cellSelection,title)=>`<button type="button"
          class="duration-summary-value-btn ${isExpanded&&selection===cellSelection?'active':''}"
          data-duration-cell-period="${esc(period.key)}"
          data-duration-cell-selection="${esc(cellSelection)}"
          title="${esc(title)}">${fmtInt(value)}</button>`;

        return `<tr class="duration-period-row" data-duration-period="${esc(period.key)}">
          <td><button type="button"
            class="duration-period-label-btn ${isExpanded&&selection==='ALL'?'active':''}"
            data-duration-cell-period="${esc(period.key)}"
            data-duration-cell-selection="ALL">
            <span class="duration-summary-toggle">${isExpanded?'−':'+'}</span>${esc(period.label)}
          </button></td>
          <td class="num">${cellButton(period.mt,'MT',`Expandir somente MT de ${period.label}`)}</td>
          <td class="num">${cellButton(period.bt,'BT',`Expandir somente BT de ${period.label}`)}</td>
          <td class="num">${cellButton(period.assigned,'ASSIGNED',`Expandir somente incidências atribuídas de ${period.label}`)}</td>
          <td class="num">${cellButton(period.unassigned,'UNASSIGNED',`Expandir somente incidências sem atribuição de ${period.label}`)}</td>
          <td class="num">${cellButton(period.affected,'ALL',`Expandir todas as incidências de ${period.label}`)}</td>
        </tr>
        ${isExpanded?`<tr class="duration-summary-detail" data-duration-detail="${esc(period.key)}"><td colspan="6">${details}</td></tr>`:''}`;
      }).join('');

      const totals={
        mt:sum(durationSummaryPeriods.map(p=>p.mt)),
        bt:sum(durationSummaryPeriods.map(p=>p.bt)),
        assigned:sum(durationSummaryPeriods.map(p=>p.assigned)),
        unassigned:sum(durationSummaryPeriods.map(p=>p.unassigned)),
        affected:sum(durationSummaryPeriods.map(p=>p.affected))
      };

      const footer=`</tbody><tfoot><tr>
        <td>TOTAL</td>
        <td class="num">${fmtInt(totals.mt)}</td>
        <td class="num">${fmtInt(totals.bt)}</td>
        <td class="num">${fmtInt(totals.assigned)}</td>
        <td class="num">${fmtInt(totals.unassigned)}</td>
        <td class="num duration-summary-afetacao">${fmtInt(totals.affected)}</td>
      </tr></tfoot></table>`;

      $('rtDurationSummaryTable').innerHTML=header+body+footer;

      qsa('[data-duration-summary-sort]',$('rtDurationSummaryTable')).forEach(button=>button.addEventListener('click',ev=>{
        ev.stopPropagation();
        const key=button.dataset.durationSummarySort;
        const current=window.__durationSummarySort;
        window.__durationSummarySort={
          key,
          dir:current.key===key?-current.dir:(key==='label'?1:-1)
        };
        renderDurationSummary();
      }));

      qsa('[data-duration-cell-period]',$('rtDurationSummaryTable')).forEach(button=>button.addEventListener('click',ev=>{
        ev.stopPropagation();
        const periodKey=button.dataset.durationCellPeriod;
        const selection=button.dataset.durationCellSelection||'ALL';
        const current=window.__durationExpandedSelection;
        window.__durationExpandedSelection=
          current?.periodKey===periodKey&&current?.selection===selection
            ?null
            :{periodKey,selection};
        renderDurationSummary();
      }));

      qsa('[data-duration-detail-sort]',$('rtDurationSummaryTable')).forEach(button=>button.addEventListener('click',ev=>{
        ev.stopPropagation();
        const periodKey=button.dataset.durationDetailPeriod;
        const selection=button.dataset.durationDetailSelection||'ALL';
        const stateKey=`${periodKey}|${selection}`;
        const key=button.dataset.durationDetailSort;
        const current=window.__durationDetailSort[stateKey]||{key:'duration',dir:-1};
        window.__durationDetailSort[stateKey]={
          key,
          dir:current.key===key?-current.dir:(['number','team','assignment','nt','feeder'].includes(key)?1:-1)
        };
        window.__durationExpandedSelection={periodKey,selection};
        renderDurationSummary();
      }));

      qsa('[data-export-duration-period]',$('rtDurationSummaryTable')).forEach(button=>button.addEventListener('click',ev=>{
        ev.stopPropagation();
        const period=durationSummaryPeriods.find(p=>p.key===button.dataset.exportDurationPeriod);
        const selection=button.dataset.exportDurationSelection||'ALL';
        if(!period)return;
        downloadCsv(
          `incidencias_${String(period.key).replace(/[^a-z0-9]+/gi,'_')}_${String(selection).toLowerCase()}_${isoDate(new Date())}.csv`,
          durationExportRows([period],selection)
        );
      }));

      qsa('[data-duration-incidence]',$('rtDurationSummaryTable')).forEach(row=>row.addEventListener('click',ev=>{
        ev.stopPropagation();
        const number=row.dataset.durationIncidence;
        const selected=durationRows.filter(r=>String(r.number)===String(number));
        openDetails(`Incidência ${number}`,selected);
      }));
    };

    if($('btnExportDurationAll'))$('btnExportDurationAll').onclick=()=>downloadCsv(
      `resumo_faixas_duracao_${isoDate(new Date())}.csv`,
      durationExportRows(durationSummaryPeriods,'ALL')
    );

    const renderUnassignedByPeriod=()=>{
      const periodsWithUnassigned=durationSummaryPeriods.filter(period=>period.unassigned>0);
      const tabsEl=$('rtUnassignedPeriodTabs');
      const tableEl=$('rtUnassignedPeriodTable');
      const infoEl=$('rtUnassignedPeriodInfo');
      const exportBtn=$('btnExportUnassignedPeriod');
      if(!tabsEl||!tableEl)return;

      if(!periodsWithUnassigned.length){
        tabsEl.innerHTML='';
        tableEl.innerHTML='<div class="map-empty">Não existem incidências sem atribuição nas faixas exibidas.</div>';
        if(infoEl)infoEl.textContent='';
        if(exportBtn)exportBtn.disabled=true;
        return;
      }

      const validKeys=new Set(periodsWithUnassigned.map(p=>p.key));
      if(!(window.__selectedUnassignedPeriods instanceof Set)){
        window.__selectedUnassignedPeriods=new Set([periodsWithUnassigned[0].key]);
      }
      window.__selectedUnassignedPeriods=new Set(
        [...window.__selectedUnassignedPeriods].filter(key=>validKeys.has(key))
      );
      if(!window.__selectedUnassignedPeriods.size){
        window.__selectedUnassignedPeriods.add(periodsWithUnassigned[0].key);
      }

      const selectedPeriods=periodsWithUnassigned.filter(
        period=>window.__selectedUnassignedPeriods.has(period.key)
      );

      const rows=selectedPeriods.flatMap(period=>
        period.unassignedRows.map(r=>({...r,_selectedPeriodLabel:period.label,_selectedPeriodKey:period.key}))
      );

      tabsEl.innerHTML=`
        <button type="button"
          class="unassigned-period-tab ${window.__selectedUnassignedPeriods.size===periodsWithUnassigned.length?'selected':''}"
          data-unassigned-period-all="1">
          Todos (${fmtInt(sum(periodsWithUnassigned.map(p=>p.unassigned)))})
        </button>
        ${periodsWithUnassigned.map(period=>`
          <button type="button"
            class="unassigned-period-tab ${window.__selectedUnassignedPeriods.has(period.key)?'selected':''}"
            data-unassigned-period="${esc(period.key)}">
            ${esc(period.label)} (${fmtInt(period.unassigned)})
          </button>`).join('')}
        <div class="unassigned-period-help">Clique para selecionar um período. Use Ctrl + clique para acrescentar ou retirar outros períodos.</div>
      `;

      const selectedLabels=selectedPeriods.map(p=>p.label);
      if(infoEl)infoEl.textContent=`${selectedLabels.join(' + ')}: ${fmtInt(rows.length)} incidências sem atribuição`;

      window.__unassignedPeriodSort=window.__unassignedPeriodSort||{key:'affected',dir:-1};

      const unassignedSortValue=(r,key)=>{
        if(key==='period')return r._selectedPeriodLabel||'';
        if(key==='number')return r.number||'';
        if(key==='nt')return r.ntRaw||'---';
        if(key==='affected')return Number(r.clientsCurrent)||0;
        if(key==='feeder')return r.feeder||'---';
        if(key==='osm')return isOsm(r)?1:0;
        return '';
      };

      const unassignedSortButton=(key,label,numeric=false)=>{
        const state=window.__unassignedPeriodSort;
        const active=state.key===key;
        const arrow=active?(state.dir===1?'▲':'▼'):'↕';
        return `<button type="button"
          class="sort-header-btn ${numeric?'num':''} ${active?'active':''}"
          data-unassigned-sort="${esc(key)}">
          <span>${esc(label)}</span><span class="sort-arrow">${arrow}</span>
        </button>`;
      };

      const sortedRows=[...rows].sort((a,b)=>{
        const state=window.__unassignedPeriodSort;
        const av=unassignedSortValue(a,state.key);
        const bv=unassignedSortValue(b,state.key);
        if(typeof av==='number'&&typeof bv==='number')return (av-bv)*state.dir;
        return String(av).localeCompare(String(bv),'pt-BR',{numeric:true,sensitivity:'base'})*state.dir;
      });

      tableEl.innerHTML=`<table>
        <thead><tr>
          <th class="sortable-header">${unassignedSortButton('period','Período')}</th>
          <th class="sortable-header">${unassignedSortButton('number','Incidência')}</th>
          <th class="sortable-header">${unassignedSortButton('nt','NT')}</th>
          <th class="sortable-header num">${unassignedSortButton('affected','Afetação',true)}</th>
          <th class="sortable-header">${unassignedSortButton('feeder','AL')}</th>
          <th class="sortable-header">${unassignedSortButton('osm','OSM')}</th>
        </tr></thead>
        <tbody>${sortedRows.map(r=>`<tr data-unassigned-incidence="${esc(r.number)}" title="Clique para abrir os detalhes">
          <td>${esc(r._selectedPeriodLabel||'---')}</td>
          <td><button class="incidence-link" type="button">${esc(r.number||'---')}</button></td>
          <td>${esc(r.ntRaw||'---')}</td>
          <td class="num duration-summary-afetacao">${fmtInt(Number(r.clientsCurrent)||0)}</td>
          <td>${esc(r.feeder||'---')}</td>
          <td>${isOsm(r)?'<span class="tag blue">SIM</span>':'<span class="tag">NÃO</span>'}</td>
        </tr>`).join('')}</tbody>
        <tfoot><tr>
          <td>${fmtInt(selectedPeriods.length)} período(s)</td>
          <td>TOTAL</td>
          <td></td>
          <td class="num duration-summary-afetacao">${fmtInt(sum(rows.map(r=>Number(r.clientsCurrent)||0)))}</td>
          <td>${fmtInt(rows.length)} incidências</td>
          <td>${fmtInt(rows.filter(isOsm).length)} OSM</td>
        </tr></tfoot>
      </table>`;

      qsa('[data-unassigned-sort]',tableEl).forEach(button=>button.addEventListener('click',ev=>{
        ev.stopPropagation();
        const key=button.dataset.unassignedSort;
        const current=window.__unassignedPeriodSort;
        window.__unassignedPeriodSort={
          key,
          dir:current.key===key?-current.dir:(['period','number','nt','feeder'].includes(key)?1:-1)
        };
        renderUnassignedByPeriod();
      }));

      qsa('[data-unassigned-period]',tabsEl).forEach(button=>button.addEventListener('click',ev=>{
        const key=button.dataset.unassignedPeriod;

        if(ev.ctrlKey||ev.metaKey){
          if(window.__selectedUnassignedPeriods.has(key)){
            if(window.__selectedUnassignedPeriods.size>1){
              window.__selectedUnassignedPeriods.delete(key);
            }
          }else{
            window.__selectedUnassignedPeriods.add(key);
          }
        }else{
          window.__selectedUnassignedPeriods=new Set([key]);
        }

        renderUnassignedByPeriod();
      }));

      const allButton=tabsEl.querySelector('[data-unassigned-period-all]');
      if(allButton)allButton.addEventListener('click',()=>{
        if(window.__selectedUnassignedPeriods.size===periodsWithUnassigned.length){
          window.__selectedUnassignedPeriods=new Set([periodsWithUnassigned[0].key]);
        }else{
          window.__selectedUnassignedPeriods=new Set(periodsWithUnassigned.map(p=>p.key));
        }
        renderUnassignedByPeriod();
      });

      qsa('[data-unassigned-incidence]',tableEl).forEach(row=>row.addEventListener('click',()=>{
        const number=row.dataset.unassignedIncidence;
        openDetails(`Incidência ${number}`,durationRows.filter(r=>String(r.number)===String(number)));
      }));

      if(exportBtn){
        exportBtn.disabled=false;
        exportBtn.textContent=selectedPeriods.length>1?'⇩ Exportar períodos':'⇩ Exportar período';
        exportBtn.onclick=()=>downloadCsv(
          `incidencias_sem_atribuicao_${selectedPeriods.map(p=>p.key).join('_')}_${isoDate(new Date())}.csv`,
          rows.map(r=>({
            Periodo:r._selectedPeriodLabel||'---',
            Incidencia:r.number||'---',
            'Nivel de Tensao':r.ntRaw||'---',
            'Afetacao (Cli Af Atual)':Number(r.clientsCurrent)||0,
            Alimentador:r.feeder||'---',
            OSM:isOsm(r)?'SIM':'NÃO'
          }))
        );
      }
    };

    renderDurationSummary();
    renderUnassignedByPeriod();
  }

  const teamStats=groupStats(withTeam,r=>r.team).sort((a,b)=>b.count-a.count);renderTable('rtTeams',[{label:'Equipe',value:x=>x.key},{label:'Processo',value:x=>classifyProcess(x.key)},{label:'Viatura',value:x=>classifyVehicle(x.key)},{label:'Qtd. incidências',value:x=>fmtInt(x.count),class:'num'},{label:'Clientes',value:x=>fmtInt(sum(x.rows.map(r=>r.clientsCurrent))),class:'num'},{label:'Maior duração',value:x=>`${fmt1(Math.max(...x.rows.map(r=>realtimeAgeHours(r,now))))}h`,class:'num'}],teamStats,{limit:200,sortable:true});
  const pstats=groupStats(withTeam,r=>r.process).sort((a,b)=>b.count-a.count).slice(0,12);if(pstats.length){const rev=[...pstats].reverse();plot('chartRtProcess',[{type:'bar',orientation:'h',x:rev.map(x=>x.count),y:rev.map(x=>x.key),marker:{color:COLORS.green},text:rev.map(x=>`${fmtInt(x.count)} • ${fmtInt(x.teams)} eq.`),textposition:'outside',cliponaxis:false,customdata:rev.map(x=>x.key)}],{margin:{l:180,r:65,t:10,b:40},xaxis:{title:'Incidências atribuídas',rangemode:'tozero'}},ev=>{const p=ev.points[0].customdata;openDetails(`Processo: ${p}`,withTeam.filter(r=>r.process===p));});}else emptyPlot('chartRtProcess');
  const summaryTotal={key:'TOTAL',teams:teams.length,count:withTeam.length,rows:withTeam};
  if($('rtProcessSummaryInfo'))$('rtProcessSummaryInfo').textContent=`Total: ${fmtInt(teams.length)} equipes distintas • ${fmtInt(withTeam.length)} incidências atribuídas`;
  if($('rtVehicleSummaryInfo'))$('rtVehicleSummaryInfo').textContent=`Total: ${fmtInt(teams.length)} equipes distintas • classificação pelo 6º caractere do prefixo`;
  const procSummary=groupStats(withTeam,r=>r.process).sort((a,b)=>b.teams-a.teams||b.count-a.count);renderTable('rtProcessSummary',[
    {label:'Processo',value:x=>x.key,sortValue:x=>x.key},
    {label:'Equipes',html:x=>`<button class="cell-drill" data-team-group="process" data-team-key="${esc(x.key)}" title="Clique para visualizar as equipes">${fmtInt(x.teams)}</button>`,sortValue:x=>x.teams,class:'num'},
    {label:'Incidências',value:x=>fmtInt(x.count),sortValue:x=>x.count,class:'num'},
    {label:'Clientes',value:x=>fmtInt(sum(x.rows.map(r=>r.clientsCurrent))),sortValue:x=>sum(x.rows.map(r=>r.clientsCurrent)),class:'num'},
    {label:'ConH',value:x=>fmtInt(sum(x.rows.map(r=>realtimeConH(r,now)))),sortValue:x=>sum(x.rows.map(r=>realtimeConH(r,now))),class:'num'}
  ],procSummary,{limit:100,footerRow:summaryTotal,sortable:true});
  const vehicleSummary=groupStats(withTeam,r=>r.vehicleType||classifyVehicle(r.team)).sort((a,b)=>b.teams-a.teams||b.count-a.count);renderTable('rtVehicleSummary',[
    {label:'Tipo de viatura',value:x=>x.key,sortValue:x=>x.key},
    {label:'Equipes',html:x=>`<button class="cell-drill" data-team-group="vehicle" data-team-key="${esc(x.key)}" title="Clique para visualizar as equipes">${fmtInt(x.teams)}</button>`,sortValue:x=>x.teams,class:'num'},
    {label:'Incidências',value:x=>fmtInt(x.count),sortValue:x=>x.count,class:'num'},
    {label:'Clientes',value:x=>fmtInt(sum(x.rows.map(r=>r.clientsCurrent))),sortValue:x=>sum(x.rows.map(r=>r.clientsCurrent)),class:'num'},
    {label:'ConH',value:x=>fmtInt(sum(x.rows.map(r=>realtimeConH(r,now)))),sortValue:x=>sum(x.rows.map(r=>realtimeConH(r,now))),class:'num'}
  ],vehicleSummary,{limit:20,footerRow:summaryTotal,sortable:true});
  renderCallbackUserChart('chartRtCallbackUser',rows);
  const cbWith=rows.filter(r=>callbackSummary(r).count>0).length,cbWithout=rows.length-cbWith;
  if($('rtCbCountAll'))$('rtCbCountAll').textContent=fmtInt(rows.length);
  if($('rtCbCountWith'))$('rtCbCountWith').textContent=fmtInt(cbWith);
  if($('rtCbCountWithout'))$('rtCbCountWithout').textContent=fmtInt(cbWithout);
  if($('rtCallbackAlert'))$('rtCallbackAlert').innerHTML=`<strong>${fmtInt(cbWithout)}</strong> ativa(s) sem callback — priorizadas como fora do padrão • ${fmtInt(cbWith)} com callback`;
  qsa('[data-callback-filter]').forEach(b=>b.classList.toggle('active',b.dataset.callbackFilter===state.rtCallbackFilter));
  if($('rtCallbackSearch')&&$('rtCallbackSearch').value!==state.rtCallbackSearch)$('rtCallbackSearch').value=state.rtCallbackSearch;
  const callbackStatus=currentCallbackView(rows).map(r=>{const c=callbackSummary(r);return {row:r,count:c.count,last:c.last,summary:c.summary};}).sort((a,b)=>(a.count>0)-(b.count>0)||realtimeAgeHours(b.row,now)-realtimeAgeHours(a.row,now));
  renderTable('rtCallbackStatus',[
    {label:'Número',value:x=>x.row.number,sortValue:x=>x.row.number},
    {label:'Situação',html:x=>badge(x.count?'Com callback':'Sem callback',x.count?'green':'red'),sortValue:x=>x.count>0?1:0},
    {label:'Qtd.',value:x=>fmtInt(x.count),sortValue:x=>x.count,class:'num'},
    {label:'Usuário',value:x=>x.last?callbackDisplayUser(x.last):'—',sortValue:x=>x.last?callbackDisplayUser(x.last):''},
    {label:'Tipo retorno',value:x=>x.last?callbackOutcome(x.last):'—',sortValue:x=>x.last?callbackOutcome(x.last):''},
    {label:'Equipe',value:x=>x.row.team||'---',sortValue:x=>x.row.team||''},
    {label:'Status',value:x=>x.row.executionStatus,sortValue:x=>x.row.executionStatus},
    {label:'Dados',html:x=>`<button class="recurrence-btn" data-cb-open="${esc(x.row.number)}">Abrir</button>`,sortable:false}
  ],callbackStatus,{limit:500,sortable:true,rowClass:x=>x.count?'':'callback-missing',empty:'Nenhuma incidência encontrada para o filtro aplicado.'});
  const feeders=groupStats(rows,r=>r.feeder||'NÃO INFORMADO').sort((a,b)=>b.count-a.count);renderTable('rtFeederTable',[{label:'Alimentador',value:x=>x.key},{label:'Ativas',value:x=>fmtInt(x.count),class:'num'},{label:'Com equipe',value:x=>fmtInt(x.rows.filter(r=>r.service==='WITH').length),class:'num'},{label:'Sem equipe',value:x=>fmtInt(x.rows.filter(r=>r.service!=='WITH').length),class:'num'},{label:'Clientes',value:x=>fmtInt(sum(x.rows.map(r=>r.clientsCurrent))),class:'num'},{label:'ConH',value:x=>fmtInt(sum(x.rows.map(r=>realtimeConH(r,now)))),class:'num'},{label:'Dados',html:x=>`<button class="recurrence-btn" data-feeder-open="${esc(x.key)}">Abrir</button>`}],feeders,{limit:200,sortable:true});
  qsa('[data-feeder-open]',$('rtFeederTable')).forEach(b=>b.addEventListener('click',()=>{const f=b.dataset.feederOpen;openDetails(`Incidências ativas — alimentador ${f}`,rows.filter(r=>(r.feeder||'NÃO INFORMADO')===f),{fileName:`ativas_alimentador_${f}`});}));
  const mapped=rows.filter(r=>Number.isFinite(r.lat)&&Number.isFinite(r.lon));
  const unmapped=rows.filter(r=>!Number.isFinite(r.lat)||!Number.isFinite(r.lon));
  const cityAgg=REALTIME_CITIES.map(city=>({city,rows:unmapped.filter(r=>realtimeMunicipality(r)===city.name)})).filter(x=>x.rows.length);
  const mapTraces=[{type:'scattermapbox',name:'Localidades',lat:REALTIME_CITIES.map(c=>c.lat),lon:REALTIME_CITIES.map(c=>c.lon),mode:'markers+text',text:REALTIME_CITIES.map(c=>c.name),textposition:'top right',marker:{size:8,color:'#91a4b2',symbol:'circle'},hoverinfo:'skip',showlegend:false}];
  if(mapped.length)mapTraces.push({type:'scattermapbox',name:'Incidências com coordenada',lat:mapped.map(r=>r.lat),lon:mapped.map(r=>r.lon),mode:'markers',text:mapped.map(r=>`${r.number}<br>${r.feeder||'Alimentador não informado'}<br>${r.clientsCurrent||0} clientes`),customdata:mapped.map(r=>`INC|||${r.number}`),marker:{size:mapped.map(r=>clamp(10+Math.sqrt(Math.max(0,r.clientsCurrent||0)),10,24)),color:mapped.map(r=>realtimeAgeHours(r,now)),colorscale:'Blues',showscale:true,colorbar:{title:'Horas'},opacity:0.88},hovertemplate:'%{text}<extra></extra>'});
  if(cityAgg.length)mapTraces.push({type:'scattermapbox',name:'Sem coordenadas — consolidado por localidade',lat:cityAgg.map(x=>x.city.lat),lon:cityAgg.map(x=>x.city.lon),mode:'markers+text',text:cityAgg.map(x=>fmtInt(x.rows.length)),textposition:'middle center',customdata:cityAgg.map(x=>`MUN|||${x.city.name}`),marker:{size:cityAgg.map(x=>clamp(18+Math.sqrt(x.rows.length)*3,18,34)),color:COLORS.orange,opacity:0.85},hovertext:cityAgg.map(x=>`${x.city.name}<br>${x.rows.length} incidência(s) sem coordenadas`),hovertemplate:'%{hovertext}<extra></extra>'});
  plot('chartRtMap',mapTraces,{margin:{l:5,r:5,t:5,b:5},legend:{orientation:'h',y:-.08,font:{size:9}},mapbox:{style:'open-street-map',center:{lat:-22.78,lon:-42.90},zoom:8.45}},ev=>{const data=String(ev.points[0].customdata||'');const [kind,key]=data.split('|||');if(kind==='INC')openDetails(`Incidência ${key}`,rows.filter(r=>r.number===key));if(kind==='MUN')openDetails(`Incidências ativas — ${key}`,unmapped.filter(r=>realtimeMunicipality(r)===key),{fileName:`ativas_${key}`});});
}

function renderIncidents(){
  const entered=filteredIncidents('entered'),exited=filteredIncidents('exited'),daily=dailySeries();const all=state.incidents.filter(r=>passesCommon(r)&&(inRange(r.startDate)||inRange(r.endDate)));const teams=unique(exited.filter(r=>r.service==='WITH').map(r=>r.team));const prod=teams.length?exited.filter(r=>r.service==='WITH').length/teams.length:null;
  $('incKpis').innerHTML=[
    kpiHtml('Entradas',fmtInt(entered.length),`${fmt1(entered.length/periodDays())} por dia`,'blue'),kpiHtml('Retiradas',fmtInt(exited.length),`${fmt1(exited.length/periodDays())} por dia`,'green'),
    kpiHtml('Equipes únicas',fmtInt(teams.length),`Com produção no período`,'navy'),kpiHtml('Produtividade simples',fmt2(prod),`Retiradas/equipe única`,'green'),
    kpiHtml('BT retiradas',fmtInt(exited.filter(r=>r.tension==='BT').length),fmtPct(exited.length?exited.filter(r=>r.tension==='BT').length/exited.length*100:0),'blue'),
    kpiHtml('MT retiradas',fmtInt(exited.filter(r=>r.tension==='MT').length),fmtPct(exited.length?exited.filter(r=>r.tension==='MT').length/exited.length*100:0),'navy'),
    kpiHtml('Com equipe',fmtInt(exited.filter(r=>r.service==='WITH').length),fmtPct(exited.length?exited.filter(r=>r.service==='WITH').length/exited.length*100:0),'green'),
    kpiHtml('Sem equipe/remoto',fmtInt(exited.filter(r=>r.service!=='WITH').length),fmtPct(exited.length?exited.filter(r=>r.service!=='WITH').length/exited.length*100:0),'orange')
  ].join('');
  if(daily.length){const x=daily.map(d=>d.date);plot('chartIncDaily',[
    {type:'bar',name:'Entradas',x,y:daily.map(d=>d.entered),marker:{color:COLORS.blue2},text:daily.map(d=>fmtInt(d.entered)),textposition:'outside',cliponaxis:false,customdata:daily.map(d=>d.key)},
    {type:'bar',name:'Retiradas',x,y:daily.map(d=>d.exited),marker:{color:COLORS.green2},text:daily.map(d=>fmtInt(d.exited)),textposition:'outside',cliponaxis:false,customdata:daily.map(d=>d.key)},
    {type:'scatter',name:'Equipes',x,y:daily.map(d=>d.teams),yaxis:'y2',mode:'lines+markers+text',line:{color:COLORS.red},text:daily.map(d=>d.teams||''),textposition:'top center',customdata:daily.map(d=>d.key)}
  ],{barmode:'group',margin:{l:45,r:48,t:15,b:50},xaxis:{type:'date',tickformat:'%d/%m'},yaxis:{title:'Ocorrências'},yaxis2:{title:'Equipes',overlaying:'y',side:'right',showgrid:false},legend:{orientation:'h',y:-.22}},ev=>{const p=ev.points[0],d=daily.find(x=>x.key===p.customdata);openDetails(`${p.data.name} — ${p.customdata}`,p.data.name==='Entradas'?d.enteredRows:d.exitedRows);});}else emptyPlot('chartIncDaily');
  const shifts=['A','B','C'];const shiftStats=shifts.map(s=>({key:s,entered:entered.filter(r=>r.startShift===s),exited:exited.filter(r=>r.endShift===s)}));
  if(entered.length||exited.length)plot('chartShiftMatrix',[
    {type:'bar',name:'Entradas',x:shifts,y:shiftStats.map(x=>x.entered.length),marker:{color:COLORS.blue2},text:shiftStats.map(x=>fmtInt(x.entered.length)),textposition:'outside',cliponaxis:false,customdata:shifts},
    {type:'bar',name:'Saídas',x:shifts,y:shiftStats.map(x=>x.exited.length),marker:{color:COLORS.green2},text:shiftStats.map(x=>fmtInt(x.exited.length)),textposition:'outside',cliponaxis:false,customdata:shifts},
    {type:'scatter',name:'Saldo E−S',x:shifts,y:shiftStats.map(x=>x.entered.length-x.exited.length),yaxis:'y2',mode:'lines+markers+text',line:{color:COLORS.red,width:2},text:shiftStats.map(x=>`${x.entered.length-x.exited.length>0?'+':''}${x.entered.length-x.exited.length}`),textposition:'top center',customdata:shifts}
  ],{barmode:'group',margin:{l:45,r:55,t:15,b:50},yaxis:{title:'Ocorrências',rangemode:'tozero'},yaxis2:{title:'Saldo',overlaying:'y',side:'right',zeroline:true,showgrid:false},legend:{orientation:'h',y:-.2}},ev=>{const s=ev.points[0].customdata,name=ev.points[0].data.name,item=shiftStats.find(x=>x.key===s);openDetails(`${name} — turno ${s}`,name==='Entradas'?item.entered:name==='Saídas'?item.exited:[...item.entered,...item.exited]);});else emptyPlot('chartShiftMatrix');
  const hours=[...Array(24).keys()];const he=hours.map(h=>entered.filter(r=>r.startDate?.getHours()===h).length),hx=hours.map(h=>exited.filter(r=>r.endDate?.getHours()===h).length);
  if(entered.length||exited.length)plot('chartHourly',[{type:'bar',name:'Entradas',x:hours,y:he,marker:{color:COLORS.blue2},text:he.map(v=>v||''),textposition:'outside',cliponaxis:false},{type:'bar',name:'Saídas',x:hours,y:hx,marker:{color:COLORS.green2},text:hx.map(v=>v||''),textposition:'outside',cliponaxis:false}],{barmode:'group',margin:{l:40,r:10,t:10,b:45},xaxis:{title:'Hora',dtick:1},legend:{orientation:'h',y:-.25}});else emptyPlot('chartHourly');
  const tensionLabels=['BT','MT RAMAL','MT TRONCO','AT','OUTROS'];const tensionCounts=tensionLabels.map(t=>exited.filter(r=>t==='OUTROS'?!['BT','MT','AT'].includes(r.tension):t==='BT'?r.tension==='BT':t==='AT'?r.tension==='AT':norm(r.ntRaw)===norm(t)).length);
  plot('chartTension',[{type:'bar',x:tensionLabels,y:tensionCounts,marker:{color:[COLORS.bt,COLORS.mt,COLORS.navy,COLORS.red,COLORS.gray]},text:tensionCounts.map(fmtInt),textposition:'outside',cliponaxis:false,customdata:tensionLabels}],{margin:{l:45,r:10,t:10,b:50},yaxis:{rangemode:'tozero'}},ev=>{const t=ev.points[0].customdata;openDetails(`Tensão: ${t}`,exited.filter(r=>t==='BT'?r.tension==='BT':t==='AT'?r.tension==='AT':t==='OUTROS'?!['BT','MT','AT'].includes(r.tension):norm(r.ntRaw)===norm(t)));});
  const causes=groupStats(exited,r=>r.cause).sort((a,b)=>b.count-a.count).slice(0,10);if(causes.length)horizontalBar('chartCauses',causes,'count','key',{color:COLORS.green,clickRows:k=>exited.filter(r=>r.cause===k)});else emptyPlot('chartCauses');
  const term=norm($('incidentSearch').value);const searched=term?all.filter(r=>[r.number,r.cause,r.team,r.process,r.feeder,r.set,r.electricPoint,r.complaintType].some(v=>norm(v).includes(term))):all;const sorted=[...searched].sort((a,b)=>(b.startDate||0)-(a.startDate||0));$('incTableCount').textContent=`${fmtInt(sorted.length)} registro(s)`;
  renderTable('incTable',[
    {label:'Número',value:r=>r.number},{label:'Estado',html:r=>badge(r.state,r.active?'red':'green')},{label:'Tensão',value:r=>r.ntRaw},{label:'Entrada',value:r=>brDate(r.startDate,true)},{label:'Saída',value:r=>brDate(r.endDate,true)},
    {label:'Turno E/S',value:r=>`${r.startShift}/${r.endShift}`},{label:'Duração',value:r=>fmtMin(r.durationMinutes),class:'num'},{label:'Causa',value:r=>r.cause},{label:'Equipe',value:r=>r.team||'---'},{label:'Processo',value:r=>r.process},{label:'Viatura',value:r=>r.vehicleType||classifyVehicle(r.team)},
    {label:'Atendimento',html:r=>badge(r.service==='WITH'?'Com equipe':r.service==='REMOTE'?'Remoto':'Sem equipe',r.service==='WITH'?'green':r.service==='REMOTE'?'blue':'orange')},{label:'AL',value:r=>r.feeder},{label:'Conjunto',value:r=>r.set},{label:'Clientes',value:r=>fmtInt(r.affected),class:'num'},{label:'ConH',value:r=>fmt1(conhValue(r)),class:'num'},{label:'TMA',value:r=>fmtInt(r.tma),class:'num'}
  ],sorted,{limit:500});
}

function renderTma(){
  const rows=filteredTma(),target=targetMean(rows,'TMA');
  const sourceExclusive=state.tma.length>0;
  $('tmaFallbackBanner').classList.toggle('hidden',sourceExclusive);
  const avgTma=mean(rows.map(r=>r.tma)),avgTmp=mean(rows.map(r=>r.tmp)),avgTmd=mean(rows.map(r=>r.tmd)),avgTme=mean(rows.map(r=>r.tme));
  const metaStatus=(actual,goal)=>Number.isFinite(actual)&&Number.isFinite(goal)?(actual<=goal?'META ATINGIDA':'FORA DA META'):'SEM META';
  const metaTone=(actual,goal)=>Number.isFinite(actual)&&Number.isFinite(goal)?(actual<=goal?'green':'red'):'navy';
  $('tmaKpis').innerHTML=[
    kpiHtml('TMA Geral',fmtInt(avgTma),`Meta ${fmtInt(target)} • ${metaStatus(avgTma,target)}`,metaTone(avgTma,target)),
    kpiHtml('TMP',fmtInt(avgTmp),`Meta ${fmtInt(targetMean(rows,'TMP'))} • ${metaStatus(avgTmp,targetMean(rows,'TMP'))}`,metaTone(avgTmp,targetMean(rows,'TMP'))),
    kpiHtml('TMD',fmtInt(avgTmd),`Meta ${fmtInt(targetMean(rows,'TMD'))} • ${metaStatus(avgTmd,targetMean(rows,'TMD'))}`,metaTone(avgTmd,targetMean(rows,'TMD'))),
    kpiHtml('TME',fmtInt(avgTme),`Meta ${fmtInt(targetMean(rows,'TME'))} • ${metaStatus(avgTme,targetMean(rows,'TME'))}`,metaTone(avgTme,targetMean(rows,'TME'))),
    kpiHtml('Incidências válidas',fmtInt(rows.length),'Base considerada no indicador','navy'),
    kpiHtml('BT',fmtInt(mean(rows.filter(r=>r.tension==='BT').map(r=>r.tma))),`${fmtInt(rows.filter(r=>r.tension==='BT').length)} ocorrências`,'blue'),
    kpiHtml('MT',fmtInt(mean(rows.filter(r=>r.tension==='MT').map(r=>r.tma))),`${fmtInt(rows.filter(r=>r.tension==='MT').length)} ocorrências`,'orange'),
    kpiHtml('OSM',fmtInt(mean(rows.filter(isOsm).map(r=>r.tma))),`${fmtInt(rows.filter(isOsm).length)} ocorrências`,'green')
  ].join('');
  const year=parseDate(state.filters.dateEnd)?.getFullYear()||new Date().getFullYear();
  const allYear=allFilteredTmaNoDate().filter(r=>r.endDate?.getFullYear()===year);
  const monthly=MONTHS.map((m,i)=>{const a=allYear.filter(r=>r.endDate.getMonth()===i);return {month:m,actual:mean(a.map(r=>r.tma)),target:state.targets.TMA[i],count:a.length,rows:a};});
  const validMonths=monthly.filter(x=>x.count>0);
  if(validMonths.length){
    plot('chartTmaMonthly',[
      {type:'bar',name:'Realizado',x:validMonths.map(x=>x.month),y:validMonths.map(x=>x.actual),marker:{color:validMonths.map(x=>(x.actual??0)<=x.target?COLORS.green:'#e46b3b')},text:validMonths.map(x=>fmtInt(x.actual)),textposition:'outside',cliponaxis:false,customdata:validMonths.map(x=>x.month),hovertemplate:'%{x}<br>Realizado: %{y:.0f}<extra></extra>'},
      {type:'scatter',name:'Meta',x:validMonths.map(x=>x.month),y:validMonths.map(x=>x.target),mode:'lines+markers+text',line:{color:COLORS.navy,width:3},marker:{size:8},text:validMonths.map(x=>`Meta ${fmtInt(x.target)}`),textposition:'top center',customdata:validMonths.map(x=>x.month),hovertemplate:'%{x}<br>Meta: %{y:.0f}<extra></extra>'},
      {type:'scatter',name:'Quantidade',x:validMonths.map(x=>x.month),y:validMonths.map(x=>x.actual),mode:'text',text:validMonths.map(x=>`${fmtInt(x.count)} ocorr.`),textposition:'top center',textfont:{size:11,color:'#495764'},hoverinfo:'skip',showlegend:false}
    ],{margin:{l:50,r:20,t:25,b:60},yaxis:{title:'TMA médio',rangemode:'tozero'},legend:{orientation:'h',y:-.22},font:{size:12}},ev=>{const mo=ev.points[0].customdata,item=validMonths.find(x=>x.month===mo);openDetails(`${mo}/${year}`,item?.rows||[]);});
  }else emptyPlot('chartTmaMonthly','Sem TMA no ano selecionado');
  const shifts=['A','B','C'];
  const comps=[{k:'TMP',color:COLORS.blue2},{k:'TMD',color:COLORS.orange},{k:'TME',color:COLORS.green2}];
  if(rows.length){
    plot('chartTmaComponents',comps.map(c=>({type:'bar',name:c.k,x:shifts,y:shifts.map(s=>mean(rows.filter(r=>r.endShift===s).map(r=>r[c.k.toLowerCase()]))||0),marker:{color:c.color},text:shifts.map(s=>fmtInt(mean(rows.filter(r=>r.endShift===s).map(r=>r[c.k.toLowerCase()])))),textposition:'inside',textfont:{size:12,color:'#fff'},customdata:shifts})),{barmode:'stack',margin:{l:55,r:20,t:20,b:50},yaxis:{title:'Tempo médio por turno',rangemode:'tozero'},legend:{orientation:'h',y:-.2},font:{size:12}},ev=>{const sh=ev.points[0].x;openDetails(`TMA — turno ${sh}`,rows.filter(r=>r.endShift===sh));});
  }else emptyPlot('chartTmaComponents');
  const totalRows=Math.max(rows.length,1);
  const causeStats=groupStats(rows,r=>r.cause).filter(x=>x.key&&x.key!=='---').map(x=>({...x,avgExcess:mean(x.rows.map(excessMinutes)),share:x.count/totalRows*100})).sort((a,b)=>b.excess-a.excess||b.share-a.share).slice(0,12);
  if(causeStats.length){
    const rev=[...causeStats].reverse();
    plot('chartTmaCause',[
      {type:'bar',orientation:'h',name:'TMA médio',x:rev.map(x=>x.tma),y:rev.map(x=>x.key),marker:{color:rev.map(x=>(x.tma??0)<=(target??Infinity)?COLORS.green:'#d94f70')},text:rev.map(x=>fmtInt(x.tma)),textposition:'outside',cliponaxis:false,customdata:rev.map(x=>x.key),hovertemplate:'%{y}<br>TMA médio: %{x:.0f}<extra></extra>'},
      {type:'scatter',mode:'markers+text',name:'% representativo',x:rev.map(x=>x.share),y:rev.map(x=>x.key),xaxis:'x2',marker:{color:COLORS.navy,size:9},text:rev.map(x=>`${fmtPct(x.share)} • ${fmtInt(x.count)}`),textposition:'middle right',customdata:rev.map(x=>x.key),hovertemplate:'%{y}<br>% incidências TMA: %{x:.1f}%<extra></extra>'}
    ],{margin:{l:265,r:110,t:18,b:50},xaxis:{title:'TMA médio',rangemode:'tozero'},xaxis2:{title:'% representativo • quantidade',overlaying:'x',side:'top',showgrid:false,rangemode:'tozero'},shapes:Number.isFinite(target)?[{type:'line',xref:'x',yref:'paper',x0:target,x1:target,y0:0,y1:1,line:{color:COLORS.navy,width:2,dash:'dash'}}]:[],legend:{orientation:'h',y:-.18},font:{size:12}},ev=>{const k=ev.points[0].customdata;if(k)openDetails(`Causa: ${k}`,rows.filter(r=>r.cause===k));});
  }else emptyPlot('chartTmaCause');
  renderTable('tmaCauseTable',[{label:'Causa',value:x=>x.key},{label:'Quantidade',value:x=>fmtInt(x.count),class:'num'},{label:'% represent.',value:x=>fmtPct(x.share),class:'num'},{label:'TMA médio',value:x=>fmtInt(x.tma),class:'num'},{label:'Excesso médio',value:x=>fmtInt(x.avgExcess),class:'num'},{label:'Excesso total',value:x=>fmtInt(x.excess),class:'num'}],causeStats,{limit:30});
  const feederStats=groupStats(rows,r=>r.feeder).filter(x=>x.key&&x.key!=='---').sort((a,b)=>(b.tma||0)-(a.tma||0)||b.count-a.count).slice(0,10);
  if(feederStats.length){
    const rev=[...feederStats].reverse();
    plot('chartTmaFeeder',[
      {type:'bar',orientation:'h',name:'TMA médio',x:rev.map(x=>x.tma),y:rev.map(x=>x.key),marker:{color:COLORS.blue},text:rev.map(x=>fmt1(x.tma)),textposition:'outside',cliponaxis:false,customdata:rev.map(x=>x.key),hovertemplate:'Alimentador: %{y}<br>TMA médio: %{x:.1f}<extra></extra>'},
      {type:'scatter',mode:'markers+text',name:'Quantidade',x:rev.map(x=>x.count),y:rev.map(x=>x.key),xaxis:'x2',marker:{color:COLORS.navy,size:9},text:rev.map(x=>fmtInt(x.count)),textposition:'middle right',customdata:rev.map(x=>x.key),hovertemplate:'Alimentador: %{y}<br>Quantidade: %{x}<extra></extra>'}
    ],{margin:{l:125,r:70,t:15,b:45},xaxis:{title:'TMA médio',rangemode:'tozero'},xaxis2:{title:'Quantidade de incidências',overlaying:'x',side:'top',showgrid:false,rangemode:'tozero'},legend:{orientation:'h',y:-.18},font:{size:12}},ev=>{const k=ev.points[0].customdata;openDetails(`Alimentador ${k}`,rows.filter(r=>r.feeder===k));});
  }else emptyPlot('chartTmaFeeder');
  const setStats=groupStats(rows,r=>r.set).filter(x=>x.key&&x.key!=='---').sort((a,b)=>(b.tma||0)-(a.tma||0)||b.count-a.count).slice(0,10);
  if(setStats.length){
    const rev=[...setStats].reverse();
    plot('chartTmaSet',[
      {type:'bar',orientation:'h',name:'TMA médio',x:rev.map(x=>x.tma),y:rev.map(x=>x.key),marker:{color:COLORS.green},text:rev.map(x=>fmt1(x.tma)),textposition:'outside',cliponaxis:false,customdata:rev.map(x=>x.key),hovertemplate:'Conjunto: %{y}<br>TMA médio: %{x:.1f}<extra></extra>'},
      {type:'scatter',mode:'markers+text',name:'Quantidade',x:rev.map(x=>x.count),y:rev.map(x=>x.key),xaxis:'x2',marker:{color:'#5d6d7a',size:9},text:rev.map(x=>fmtInt(x.count)),textposition:'middle right',customdata:rev.map(x=>x.key),hovertemplate:'Conjunto: %{y}<br>Quantidade: %{x}<extra></extra>'}
    ],{margin:{l:145,r:70,t:15,b:45},xaxis:{title:'TMA médio',rangemode:'tozero'},xaxis2:{title:'Quantidade de incidências',overlaying:'x',side:'top',showgrid:false,rangemode:'tozero'},legend:{orientation:'h',y:-.18},font:{size:12}},ev=>{const k=ev.points[0].customdata;openDetails(`Conjunto ${k}`,rows.filter(r=>r.set===k));});
  }else emptyPlot('chartTmaSet');
  const tensionSegs=[{key:'BT',rows:rows.filter(r=>r.tension==='BT'),group:'Tensão'},{key:'MT',rows:rows.filter(r=>r.tension==='MT'),group:'Tensão'},{key:'OSM Sim',rows:rows.filter(isOsm),group:'Segmento'},{key:'OSM Não',rows:rows.filter(r=>!isOsm(r)),group:'Segmento'}].map(x=>({...x,tma:mean(x.rows.map(r=>r.tma)),count:x.rows.length})).filter(x=>x.count);
  if(tensionSegs.length){
    plot('chartTmaSegments',[
      {type:'bar',x:tensionSegs.map(x=>x.key),y:tensionSegs.map(x=>x.tma),marker:{color:tensionSegs.map(x=>x.group==='Tensão'?COLORS.blue2:COLORS.green)},text:tensionSegs.map(x=>`${fmtInt(x.tma)} • ${fmtInt(x.count)}`),textposition:'outside',cliponaxis:false,customdata:tensionSegs.map(x=>x.key),hovertemplate:'%{x}<br>TMA médio: %{y:.0f}<extra></extra>'},
      {type:'scatter',name:'Meta',x:tensionSegs.map(x=>x.key),y:tensionSegs.map(()=>target),mode:'lines+markers',line:{color:COLORS.navy,dash:'dash'},marker:{size:6}}
    ],{margin:{l:50,r:20,t:20,b:75},yaxis:{title:'TMA médio',rangemode:'tozero'},showlegend:false,font:{size:12}},ev=>{const seg=ev.points[0].customdata,item=tensionSegs.find(x=>x.key===seg);if(item)openDetails(seg,item.rows);});
  }else emptyPlot('chartTmaSegments');
  const outside=rows.filter(r=>{const t=targetForDate('TMA',r.endDate);return Number.isFinite(t)&&r.tma>t;}).sort((a,b)=>excessMinutes(b)-excessMinutes(a));
  $('tmaTableCount').textContent=`${fmtInt(outside.length)} fora da meta • agrupamento por tensão e turno abaixo`;
  const outsideGroups=groupStats(outside,r=>`${ntSegment(r)}|||${r.endShift}`).map(x=>{const [segment,turno]=String(x.key).split('|||');return {...x,segment,turno,avgExcess:mean(x.rows.map(excessMinutes))};}).sort((a,b)=>b.excess-a.excess||b.count-a.count);
  renderTable('tmaOutsideGroup',[{label:'Tensão',value:x=>x.segment},{label:'Turno',value:x=>x.turno},{label:'Quantidade',value:x=>fmtInt(x.count),class:'num'},{label:'TMA médio',value:x=>fmtInt(x.tma),class:'num'},{label:'Excesso médio',value:x=>fmtInt(x.avgExcess),class:'num'},{label:'Excesso total',value:x=>fmtInt(x.excess),class:'num'}],outsideGroups,{limit:50});
  renderTable('tmaTable',[
    {label:'Número',value:r=>r.number},{label:'Tensão',value:r=>r.ntRaw},{label:'Saída',value:r=>brDate(r.endDate,true)},{label:'Turno',value:r=>r.endShift},{label:'TMA',html:r=>badge(`${fmtInt(r.tma)}`,'red')},{label:'Meta',value:r=>fmtInt(targetForDate('TMA',r.endDate)),class:'num'},{label:'Excesso',value:r=>fmtInt(excessMinutes(r)),class:'num'},{label:'TMP',value:r=>fmtInt(r.tmp),class:'num'},{label:'TMD',value:r=>fmtInt(r.tmd),class:'num'},{label:'TME',value:r=>fmtInt(r.tme),class:'num'},{label:'Causa',value:r=>r.cause},{label:'Equipe',value:r=>r.team},{label:'Processo',value:r=>r.process},{label:'AL',value:r=>r.feeder},{label:'ConH',value:r=>fmt1(conhValue(r)),class:'num'}
  ],outside,{limit:500});
}

function productivityRows(){return filteredIncidents('exited').filter(r=>r.service==='WITH'&&!isProgrammed(r));}
function buildTeamProductivity(){
  const rows=productivityRows(),g=groupBy(rows,r=>r.team);return [...g].map(([team,a])=>{const days=unique(a.map(r=>dateKey(r.endDate))).length,improductive=a.filter(isUnproductive).length;return {team,process:classifyProcess(team),vehicle:classifyVehicle(team),count:a.length,days,perDay:days?a.length/days:null,tma:mean(a.map(r=>r.tma)),clients:sum(a.map(r=>r.affected)),improductive,improductiveRate:a.length?improductive/a.length*100:0,rows:a};}).sort((a,b)=>b.count-a.count);
}

function renderProductivity(){
  const rows=productivityRows(),exited=filteredIncidents('exited').filter(r=>!isProgrammed(r)),daily=dailyProductivityStats(rows),teamStats=buildTeamProductivity();
  const processList=unique(rows.map(r=>r.process).filter(Boolean)).sort((a,b)=>a.localeCompare(b,'pt-BR'));
  const processSelect=$('improdProcessFilter');
  if(processSelect){const current=processSelect.value||'ALL';processSelect.innerHTML='<option value="ALL">Todos os processos</option>'+processList.map(p=>`<option value="${esc(p)}">${esc(p)}</option>`).join('');processSelect.value=processList.includes(current)?current:'ALL';}
  const improdSource=improductivitySourceRows();
  const teams=teamStats.length;const avgDailyTeams=mean(daily.map(d=>d.teams));const simpleProd=teams?rows.length/teams:null;const avgDailyProd=mean(daily.map(d=>d.prod));const improdRows=improdSource.filter(isUnproductive);const improd=unproductiveTeamStats(20,improdSource);
  $('prodKpis').innerHTML=[
    kpiHtml('Produção com equipe',fmtInt(rows.length),`${fmt1(rows.length/periodDays())} por dia`,'green'),kpiHtml('Equipes deslocadas',fmtInt(teams),`Prefixos únicos no período`,'blue'),
    kpiHtml('Média equipes/dia',fmt1(avgDailyTeams),`Contagem distinta por fechamento`,'navy'),kpiHtml('Produtividade simples',fmt2(simpleProd),`Produção total / equipes únicas`,'green'),
    kpiHtml('Produtividade média diária',fmt2(avgDailyProd),`Média de produção/equipe por dia`,'green'),kpiHtml('TMA com equipe',fmtInt(mean(rows.map(r=>r.tma))),`${fmtInt(rows.filter(r=>Number.isFinite(r.tma)).length)} casos`,'blue'),
    kpiHtml('Incidências improdutivas',fmtInt(improdRows.length),`${fmtPct(improdSource.length?improdRows.length/improdSource.length*100:0)} • ${selectedImprodProcess()==='ALL'?'todos os processos':selectedImprodProcess()}`,'red'),kpiHtml('Produção sem equipe',fmtInt(exited.filter(r=>r.service!=='WITH').length),`Inclui atendimento remoto`,'orange')
  ].join('');
  if(improd.length){
    const rev=[...improd].reverse();
    plot('chartProdUnproductive',[{type:'bar',orientation:'h',name:'% improdutivas',x:rev.map(x=>x.rate),y:rev.map(x=>x.key),marker:{color:rev.map(x=>x.rate>=20?COLORS.red:x.rate>=10?COLORS.orange:COLORS.green2)},text:rev.map(x=>`${fmtInt(x.improductive)} de ${fmtInt(x.total)} • ${fmtPct(x.rate)}`),textposition:'outside',cliponaxis:false,customdata:rev.map(x=>x.key),hovertemplate:'Equipe: %{y}<br>Improdutividade: %{x:.1f}%<extra></extra>'}],{margin:{l:135,r:110,t:15,b:45},xaxis:{title:'Percentual de improdutividade',rangemode:'tozero'},showlegend:false},ev=>{const team=ev.points[0].customdata,item=improd.find(x=>x.key===team);openDetails(`Incidências improdutivas — ${team}`,item?item.rows.filter(isUnproductive):[]);});
  }else emptyPlot('chartProdUnproductive','Nenhuma incidência com “Improdutiva” na coluna Prioridade para os filtros selecionados');
  renderTable('prodUnproductiveSummaryTable',[{label:'Ranking',value:r=>improd.indexOf(r)+1},{label:'Equipe',value:r=>r.key},{label:'Processo',value:r=>r.process},{label:'Viatura',value:r=>r.vehicle},{label:'Total atendido',value:r=>fmtInt(r.total),class:'num'},{label:'Improdutivas',value:r=>fmtInt(r.improductive),class:'num'},{label:'%',html:r=>badge(fmtPct(r.rate),r.rate>=20?'red':r.rate>=10?'orange':'green')}],improd,{limit:20,empty:'Nenhuma incidência improdutiva no período. Verifique os filtros de data e a coluna Prioridade.'});
  const ss=shiftDailyStats(rows);if(rows.length)plot('chartProdShift',[
    {type:'bar',name:'Produção média/dia',x:ss.map(x=>x.key),y:ss.map(x=>x.avgProduction),marker:{color:COLORS.blue},text:ss.map(x=>fmt1(x.avgProduction)),textposition:'outside',cliponaxis:false,customdata:ss.map(x=>x.key)},
    {type:'bar',name:'Equipes médias/dia',x:ss.map(x=>x.key),y:ss.map(x=>x.avgTeams),marker:{color:COLORS.mt},text:ss.map(x=>fmt1(x.avgTeams)),textposition:'outside',cliponaxis:false,customdata:ss.map(x=>x.key)},
    {type:'scatter',name:'Prod./equipe média',x:ss.map(x=>x.key),y:ss.map(x=>x.avgProd),yaxis:'y2',mode:'lines+markers+text',line:{color:COLORS.red,width:2},text:ss.map(x=>fmt2(x.avgProd)),textposition:'top center',customdata:ss.map(x=>x.key)}
  ],{barmode:'group',margin:{l:50,r:55,t:20,b:50},yaxis:{title:'Média por dia',rangemode:'tozero'},yaxis2:{title:'Produtividade',overlaying:'y',side:'right',showgrid:false,rangemode:'tozero'},legend:{orientation:'h',y:-.2}},ev=>{const s=ev.points[0].customdata;openDetails(`Turno ${s}`,ss.find(x=>x.key===s)?.rows||[]);});else emptyPlot('chartProdShift');
  const ps=groupStats(rows,r=>r.process).map(x=>({...x,prod:x.teams?x.count/x.teams:null})).sort((a,b)=>b.count-a.count).slice(0,12);if(ps.length){const rev=[...ps].reverse();plot('chartProdProcess',[
    {type:'bar',orientation:'h',name:'Produção',x:rev.map(x=>x.count),y:rev.map(x=>x.key),marker:{color:COLORS.green},text:rev.map(x=>`${fmtInt(x.count)} • ${fmtInt(x.teams)} eq.`),textposition:'outside',cliponaxis:false,customdata:rev.map(x=>x.key)},
    {type:'scatter',mode:'markers+text',name:'Prod./equipe',x:rev.map(x=>x.prod),y:rev.map(x=>x.key),xaxis:'x2',marker:{color:COLORS.red,size:9},text:rev.map(x=>fmt2(x.prod)),textposition:'middle right',customdata:rev.map(x=>x.key)}
  ],{margin:{l:190,r:75,t:20,b:45},xaxis:{title:'Produção',rangemode:'tozero'},xaxis2:{title:'Produtividade',overlaying:'x',side:'top',showgrid:false,rangemode:'tozero'},legend:{orientation:'h',y:-.12}},ev=>{const p=ev.points[0].customdata;openDetails(`Processo: ${p}`,rows.filter(r=>r.process===p));});}else emptyPlot('chartProdProcess');
  renderTable('prodTeamTable',[
    {label:'Ranking',value:r=>teamStats.indexOf(r)+1},{label:'Equipe',value:r=>r.team},{label:'Processo',value:r=>r.process},{label:'Viatura',value:r=>r.vehicle},{label:'Produção',value:r=>fmtInt(r.count),class:'num'},{label:'Dias ativos',value:r=>fmtInt(r.days),class:'num'},{label:'Prod./dia',value:r=>fmt2(r.perDay),class:'num'},{label:'TMA',value:r=>fmtInt(r.tma),class:'num'},{label:'Improd.',value:r=>fmtInt(r.improductive),class:'num'},{label:'% improd.',html:r=>badge(fmtPct(r.improductiveRate),r.improductiveRate>=20?'red':r.improductiveRate>=10?'orange':'green')}
  ],teamStats,{limit:300});
  if(daily.length){plot('chartCapacity',[
    {type:'bar',name:'Retiradas com equipe',x:daily.map(d=>d.date),y:daily.map(d=>d.count),marker:{color:COLORS.blue2},text:daily.map(d=>fmtInt(d.count)),textposition:'outside',cliponaxis:false,customdata:daily.map(d=>d.key)},
    {type:'bar',name:'Equipes deslocadas',x:daily.map(d=>d.date),y:daily.map(d=>d.teams),marker:{color:COLORS.green2},text:daily.map(d=>d.teams||''),textposition:'outside',cliponaxis:false,customdata:daily.map(d=>d.key)},
    {type:'scatter',name:'Produtividade',x:daily.map(d=>d.date),y:daily.map(d=>d.prod),yaxis:'y2',mode:'lines+markers+text',line:{color:COLORS.red,width:2},marker:{size:7},text:daily.map(d=>Number.isFinite(d.prod)?fmt1(d.prod):''),textposition:'top center',customdata:daily.map(d=>d.key)}
  ],{barmode:'group',margin:{l:45,r:70,t:20,b:55},xaxis:{type:'date',tickformat:'%d/%m'},yaxis:{title:'Quantidade',rangemode:'tozero'},yaxis2:{title:'Produtividade',overlaying:'y',side:'right',showgrid:false,rangemode:'tozero'},legend:{orientation:'h',y:-.25},font:{size:12}},ev=>{const k=ev.points[0].customdata,d=daily.find(x=>x.key===k);openDetails(`Produção em ${k}`,d?.rows||[]);});}else emptyPlot('chartCapacity');
  renderDailyTeamsByProcess('chartProdDailyProcess',rows);renderCallbackUserChart('chartProdCallbackUser',exited);
  const conh=topConhRows(20);renderTable('prodConhTable',[{label:'Ranking',value:r=>conh.indexOf(r)+1},{label:'Número',value:r=>r.number},{label:'ConH',value:r=>fmt1(conhValue(r)),class:'num'},{label:'Clientes',value:r=>fmtInt(r.affected),class:'num'},{label:'TMA',value:r=>fmtInt(r.tma),class:'num'},{label:'Equipe',value:r=>r.team},{label:'Processo',value:r=>r.process},{label:'AL',value:r=>r.feeder}],conh,{limit:20});
  const improdDetails=improdRows.sort((a,b)=>(b.endDate?.getTime?.()||0)-(a.endDate?.getTime?.()||0));renderTable('prodUnproductiveDetailTable',[{label:'Número',value:r=>r.number},{label:'Saída',value:r=>brDate(r.endDate,true)},{label:'Equipe',value:r=>r.team},{label:'Processo',value:r=>r.process},{label:'Viatura',value:r=>r.vehicleType||classifyVehicle(r.team)},{label:'Causa',value:r=>r.cause},{label:'Prioridade',value:r=>r.priority},{label:'TMA',value:r=>fmtInt(r.tma),class:'num'},{label:'AL',value:r=>r.feeder},{label:'Clientes',value:r=>fmtInt(r.affected),class:'num'}],improdDetails,{limit:500,empty:'Nenhuma incidência improdutiva no período. O critério utiliza a coluna Prioridade.'});
}

function renderTargetTable(container='targetTable',editable=false){
  const id=container;const rows=['TMA','TMP','TMD','TME'];
  const html=`<table><thead><tr><th>Indicador</th>${MONTHS.map(m=>`<th class="num">${m}</th>`).join('')}</tr></thead><tbody>${rows.map(metric=>`<tr><td><strong>${metric}</strong></td>${state.targets[metric].map((v,i)=>editable?`<td><input type="number" min="0" step="1" data-target="${metric}" data-month="${i}" value="${v}"></td>`:`<td class="num">${fmtInt(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  $(id).innerHTML=html;
}
function renderDiagnostics(){
  const m=aggregateMetrics(),d=buildDiagnostics(m);const worst=d.stageGaps[0],top=d.drivers[0];const aged3=m.active.filter(r=>ageHours(r)>=3).length;
  $('diagSummary').innerHTML=[
    `<div class="quality-card"><strong class="${m.tmaGap>0?'delta bad':'delta good'}">${Number.isFinite(m.tmaGap)?`${m.tmaGap>0?'+':''}${fmtInt(m.tmaGap)}`:'—'}</strong><span>Gap TMA x meta ponderada</span></div>`,
    `<div class="quality-card"><strong>${esc(worst?.k||'—')}</strong><span>Maior desvio de componente: ${Number.isFinite(worst?.gap)?`${fmtInt(worst.gap)}`: 'sem dados'}</span></div>`,
    `<div class="quality-card"><strong>${fmtInt(aged3)}</strong><span>Incidências ativas acima de 3 horas</span></div>`,
    `<div class="quality-card"><strong style="font-size:15px">${esc(top?.key||'—')}</strong><span>Maior causa por excesso: ${fmtInt(top?.excess)}</span></div>`
  ].join('');
  $('diagActions').innerHTML=d.actions.map(actionHtml).join('');renderTargetTable('targetTable',false);
  const q=d.quality;$('diagQuality').innerHTML=[
    ['Linhas importadas',q.rows],['Números duplicados',q.duplicates],['Sem data início',q.missingStart],['Finalizadas sem data fim',q.missingEnd],['Com causa técnica e sem equipe',q.missingTeam],['Sem TMA',q.missingTma],['TMA ≠ TMP+TMD+TME',q.componentMismatch]
  ].map(([l,v])=>`<div class="metric-line"><span>${esc(l)}</span><strong>${fmtInt(v)}</strong></div>`).join('');
  const proc=d.processDrivers;if(proc.length)horizontalBar('chartDiagProcess',proc,'excess','key',{color:COLORS.red,clickRows:k=>filteredTma().filter(r=>r.process===k)});else emptyPlot('chartDiagProcess');
  const feeders=groupStats(filteredTma(),r=>r.feeder).filter(x=>x.key&&x.key!=='---'&&x.count>=2&&Number.isFinite(x.tma));
  if(feeders.length){const maxCount=Math.max(...feeders.map(x=>x.count));plot('chartDiagScatter',[{type:'scatter',mode:'markers+text',x:feeders.map(x=>x.count),y:feeders.map(x=>x.tma),text:feeders.map(x=>x.key),textposition:'top center',marker:{size:feeders.map(x=>10+25*x.count/maxCount),color:feeders.map(x=>x.excess),colorscale:'RdYlGn',reversescale:true,showscale:true,colorbar:{title:'Excesso'}},customdata:feeders.map(x=>x.key),hovertemplate:'%{text}<br>Volume: %{x}<br>TMA: %{y:.0f}<extra></extra>'}],{margin:{l:55,r:30,t:20,b:55},xaxis:{title:'Incidências'},yaxis:{title:'TMA médio',rangemode:'tozero'},shapes:Number.isFinite(m.target)?[{type:'line',x0:0,x1:1,xref:'paper',y0:m.target,y1:m.target,line:{color:COLORS.navy,dash:'dash'}}]:[]},ev=>{const k=ev.points[0].customdata;openDetails(`Alimentador: ${k}`,filteredTma().filter(r=>r.feeder===k));});}else emptyPlot('chartDiagScatter');
}
function sourceCard(label,key,required=false){
  const meta=state.meta[key],rows=key==='incidents'?state.incidents:key==='tma'?state.tma:key==='modal'?state.modal:state.callbacks;const status=rows.length?'Carregada':(key==='tma'?'Usando base de incidências':key==='modal'?'Fallback para ativos históricos':'Não carregada');
  return `<div class="source-card"><h4>${esc(label)} ${required?badge('Obrigatória','blue'):badge('Opcional','green')}</h4><p><strong>Status:</strong> ${esc(status)}</p><p><strong>Arquivo:</strong> ${esc(meta?.fileName||'—')}</p><p><strong>Planilha:</strong> ${esc(meta?.sheetName||'—')}</p><p><strong>Linha de cabeçalho:</strong> ${meta?.headerRow||'—'}</p><p><strong>Registros:</strong> ${fmtInt(rows.length)}</p><p><strong>Atualização:</strong> ${meta?.loadedAt?brDate(parseDate(meta.loadedAt),true):'—'}</p></div>`;
}
function renderData(){
  $('sourceCards').innerHTML=sourceCard('Base de Incidências','incidents',true)+sourceCard('Base de TMA','tma')+sourceCard('Base Tempo Real','modal',true)+sourceCard('Base de Callback','callbacks');
  const rows=[];for(const key of ['incidents','tma','modal','callbacks']){const mp=state.meta.mappings?.[key]||state.meta[key]?.mapping||{};for(const [canonical,source] of Object.entries(mp))rows.push({base:key,canonical,source});}
  renderTable('mappingTable',[{label:'Base',value:r=>r.base},{label:'Campo da plataforma',value:r=>r.canonical},{label:'Coluna reconhecida',value:r=>r.source}],rows,{limit:500,empty:'Importe uma base para visualizar o mapeamento.'});
  $('businessRules').innerHTML=`<div class="grid equal-two">
    <div><div class="metric-line"><span>Estado ACTIVO</span><strong>Excluído de TMA, produção e retiradas</strong></div><div class="metric-line"><span>Tempo Real</span><strong>Usa exclusivamente a Base Tempo Real quando carregada</strong></div><div class="metric-line"><span>Com equipe</span><strong>Equipe diferente de vazio, “-” ou “---”</strong></div><div class="metric-line"><span>Sem equipe</span><strong>Remoto ou prefixo ausente/---</strong></div><div class="metric-line"><span>Turno A</span><strong>23:00–06:59</strong></div><div class="metric-line"><span>Turno B</span><strong>07:00–14:59</strong></div><div class="metric-line"><span>Turno C</span><strong>15:00–22:59</strong></div></div>
    <div><div class="metric-line"><span>Backlog Tempo Real</span><strong>Ativas com entrada anterior ao dia atual (D-1 e anteriores)</strong></div><div class="metric-line"><span>Equipes atribuídas</span><strong>Prefixos válidos distintos nas incidências ativas</strong></div><div class="metric-line"><span>Produtividade diária</span><strong>Média de retiradas com equipe / equipes deslocadas por dia</strong></div><div class="metric-line"><span>Improdutiva</span><strong>Prioridade contém “Improdutiva”; percentual = improdutivas / total atendido pela equipe; causas Programada excluídas</strong></div><div class="metric-line"><span>Excesso TMA</span><strong>máx(TMA − meta mensal, 0)</strong></div><div class="metric-line"><span>ConH</span><strong>ConH; fallback Cli x TMP; depois clientes × TMA / 60</strong></div><div class="metric-line"><span>Reincidência</span><strong>Mesmo Nº Cliente em até 15 dias, com ocorrência anterior finalizada e equipe</strong></div><div class="metric-line"><span>Viatura</span><strong>6º caractere: S Cesto, L Leve, R Tracionado, M Metropolitana</strong></div></div>
  </div>`;
}

// ---------- Status, navigation and rendering ----------
function updateStatus(){
  const setPill=(id,label,count,meta,mode='')=>{const el=$(id);el.className='source-pill '+(count?'ok':mode==='warn'?'warn':'');el.innerHTML=`<span class="dot"></span>${esc(label)}: ${count?`${fmtInt(count)} linhas`:(mode||'não carregada')}${meta?.loadedAt?` • ${brDate(parseDate(meta.loadedAt),true)}`:''}`;};
  setPill('pillInc','Incidências',state.incidents.length,state.meta.incidents);
  setPill('pillTma','TMA',state.tma.length,state.meta.tma,state.tma.length?'':'usando incidências');
  setPill('pillModal','Tempo Real',state.modal.length,state.meta.modal,state.modal.length?'':'fallback histórico');
  setPill('pillCb','Callback',state.callbacks.length,state.meta.callbacks,state.callbacks.length?'':'não carregada');
  const has=state.incidents.length>0||state.modal.length>0;$('emptyState').classList.toggle('hidden',has);qsa('.tab-panel').forEach(p=>p.style.display=has?'':'none');
}
function renderActiveTab(){
  if(!state.incidents.length&&!state.modal.length){updateStatus();return;}
  updateStatus();refreshFilterOptions();syncFilterControls();
  const map={executive:renderExecutive,realtime:renderRealtime,incidents:renderIncidents,tma:renderTma,productivity:renderProductivity,diagnostics:renderDiagnostics,data:renderData};
  try{map[state.activeTab]?.();}catch(e){console.error(e);toast(`Erro ao renderizar: ${e.message}`,'error',6000);}
  setTimeout(()=>qsa(`#tab-${state.activeTab} .js-plotly-plot`).forEach(el=>Plotly.Plots.resize(el)),80);
}
const scheduleRender=debounce(()=>{readFilters();renderActiveTab();},180);
function setTab(tab){
  state.activeTab=tab;qsa('.tab-btn').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));qsa('.tab-panel').forEach(p=>p.classList.toggle('active',p.id===`tab-${tab}`));
  const titles={executive:'Visão Executiva',realtime:'Tempo Real',incidents:'Consulta de Incidências',tma:'TMA e Metas',productivity:'Produtividade e Recursos',diagnostics:'Diagnóstico e Ações',data:'Dados e Exportação'};$('pageHeading').textContent=titles[tab]||'Plataforma Emergência';renderActiveTab();
}
function resetFilters(){
  const bounds=dataDateBounds();state.filters={dateStart:bounds?isoDate(bounds.min):'',dateEnd:bounds?isoDate(bounds.max):'',tension:'ALL',service:'ALL',shift:'ALL',shiftBasis:'END',process:'ALL',cause:'ALL',team:'ALL',feeder:'ALL',set:'ALL'};syncFilterControls();renderActiveTab();
}
function updateClock(){const now=new Date();$('liveClock').textContent=`Atualização visual: ${now.toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'})}`;}

// ---------- Import workflow ----------
function openImport(){renderTargetTable('targetEditTable',true);$('useIncAsTma').checked=state.useIncAsTma;$('importModal').classList.remove('hidden');}
function closeImport(){$('importModal').classList.add('hidden');}
function statusEl(type){return type==='incidents'?$('statusInc'):type==='tma'?$('statusTma'):type==='modal'?$('statusModal'):$('statusCb');}
function fileInput(type){return type==='incidents'?$('fileInc'):type==='tma'?$('fileTma'):type==='modal'?$('fileModal'):$('fileCb');}
async function handleImportFile(file,type){
  if(!file)return;const el=statusEl(type);el.className='file-status';el.textContent=`Lendo ${file.name}...`;setLoading(true,`Lendo ${file.name}...`);
  try{const result=await readFile(file,type);state.pending[type]={result,file};el.className='file-status ok';el.textContent=`✓ ${fmtInt(result.rows.length)} linhas • planilha “${result.meta.sheetName}” • cabeçalho na linha ${result.meta.headerRow}${result.meta.missing.length?` • Atenção: faltam ${result.meta.missing.join(', ')}`:''}`;toast(`${file.name} processado com sucesso`);}
  catch(e){console.error(e);state.pending[type]=null;el.className='file-status error';el.textContent=`Erro: ${e.message}`;toast(`Falha ao ler ${file.name}: ${e.message}`,'error',6000);}
  finally{setLoading(false);}
}
function saveTargetsFromEditor(){
  qsa('#targetEditTable input[data-target]').forEach(inp=>{const m=inp.dataset.target,i=Number(inp.dataset.month),v=Number(inp.value);if(Number.isFinite(v)&&v>=0)state.targets[m][i]=v;});
}
async function applyImports(){
  saveTargetsFromEditor();state.useIncAsTma=$('useIncAsTma').checked;if(!state.pending.incidents&&!state.incidents.length){toast('Selecione a base de incidências.','error');return;}
  setLoading(true,'Aplicando bases e recalculando indicadores...');
  try{
    const now=new Date();
    for(const type of ['incidents','tma','modal','callbacks']){const p=state.pending[type];if(!p)continue;state[type]=p.result.rows;state.meta[type]={fileName:p.file.name,sheetName:p.result.meta.sheetName,headerRow:p.result.meta.headerRow,headers:p.result.meta.headers,mapping:p.result.meta.mapping,missing:p.result.meta.missing,loadedAt:now};state.meta.mappings=state.meta.mappings||{};state.meta.mappings[type]=p.result.meta.mapping;}
    if(!$('useIncAsTma').checked&&!state.pending.tma&&!state.tma.length)toast('Base TMA não carregada; os cartões de TMA ficarão sem dados.','error');
    rebuildCallbackMap();state.pending={incidents:null,tma:null,modal:null,callbacks:null};setDefaultDates(!!state.meta.incidents);refreshFilterOptions();await persistState();closeImport();setTab(state.modal.length?'realtime':'executive');toast('Bases aplicadas e painéis atualizados.');
  }catch(e){console.error(e);toast(`Erro ao aplicar bases: ${e.message}`,'error',6000);}finally{setLoading(false);}
}
async function saveTargetsOnly(){saveTargetsFromEditor();state.useIncAsTma=$('useIncAsTma').checked;await dbSet('targets',state.targets);await dbSet('useIncAsTma',state.useIncAsTma);closeImport();renderActiveTab();toast('Metas salvas.');}
function setupDropZones(){
  qsa('.file-drop').forEach(zone=>{const type=zone.dataset.filetype,input=fileInput(type);zone.addEventListener('dragover',e=>{e.preventDefault();zone.classList.add('drag')});zone.addEventListener('dragleave',()=>zone.classList.remove('drag'));zone.addEventListener('drop',e=>{e.preventDefault();zone.classList.remove('drag');const f=e.dataTransfer.files?.[0];if(f)handleImportFile(f,type)});input.addEventListener('change',()=>handleImportFile(input.files?.[0],type));});
}

// ---------- CSV exports ----------
function csvValue(v){
  if(v instanceof Date)v=brDate(v,true);if(v===null||v===undefined)v='';let s=String(v);if(/[;"\r\n]/.test(s))s='"'+s.replace(/"/g,'""')+'"';return s;
}
function downloadCsv(filename,rows){
  if(!rows.length){toast('Não há dados para exportar com os filtros atuais.','error');return;}const headers=unique(rows.flatMap(r=>Object.keys(r)));const content='\uFEFF'+headers.map(csvValue).join(';')+'\r\n'+rows.map(r=>headers.map(h=>csvValue(r[h])).join(';')).join('\r\n');const blob=new Blob([content],{type:'text/csv;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);toast(`Arquivo ${filename} gerado.`);
}
function exportIncidentObject(r){const cb=callbackSummary(r);return {
  Numero:r.number,NT:r.ntRaw,Estado:r.state,'Status Execucao':r.executionStatus,'Data Inicio':r.startDate,'Data Fim':r.endDate,'Data Previsao':r.prevDate,'Duracao Min':r.durationMinutes,Polo:r.pole,Sucursal:r.branch,Causa:r.cause,'Clientes Atual':r.clientsCurrent,'Clientes >24h':r.clients24,'Cli Norm <3 Min':r.norm3,'Cli Af >3 Min':r.clients3,'Cli Af Max':r.clientsMax,'Cli x TMP':r.chiTmp,ConH:r.conh,'Risco Compen':r.riskComp,Conjunto:r.set,CD:r.cd,Alimentador:r.feeder,'Ponto Eletrico':r.electricPoint,Prioridade:r.priority,Avisos:r.notices,'N Cliente':r.clientNumber,'Tipo Reclamacao':r.complaintType,'Equipe Atribuida':r.teamAssigned,'Equipe Deslocada':r.team,Processo:r.process,'Tipo Viatura':r.vehicleType||classifyVehicle(r.team),'Improdutiva':isUnproductive(r)?'SIM':'NÃO','Atendimento':r.service==='WITH'?'COM EQUIPE':r.service==='REMOTE'?'ATENDIMENTO REMOTO':'SEM EQUIPE','Turno Entrada':r.startShift,'Turno Saida':r.endShift,TMP:r.tmp,TMD:r.tmd,TME:r.tme,TMA:r.tma,'TMA Previsto':r.tmaForecast,'Meta TMA':targetForDate('TMA',r.endDate||r.startDate),'Excesso TMA':excessMinutes(r),'Clientes Afetados':r.affected,OSM:r.osm,'ORD 2':r.ord2,'Area Risco':r.risk,'Qtd Callback':cb.count,'Resumo Callback':cb.summary,Observacao:r.observation
};}
function executiveRows(){const m=aggregateMetrics(),d=buildDiagnostics(m);return [
  {Indicador:'Entradas',Resultado:m.entered.length,Meta:'',Desvio:'',Periodo:`${state.filters.dateStart} a ${state.filters.dateEnd}`},
  {Indicador:'Retiradas',Resultado:m.exited.length,Meta:'',Desvio:m.exited.length-m.entered.length,Periodo:`${state.filters.dateStart} a ${state.filters.dateEnd}`},
  {Indicador:'Backlog ativo',Resultado:m.active.length,Meta:'',Desvio:'',Periodo:'Tempo real'},
  {Indicador:'TMA',Resultado:round(m.tmaAvg,1),Meta:round(m.target,1),Desvio:round(m.tmaGap,1),Periodo:`${state.filters.dateStart} a ${state.filters.dateEnd}`},
  {Indicador:'Média de equipes/dia',Resultado:round(m.avgTeams,2),Meta:'',Desvio:'',Periodo:`${state.filters.dateStart} a ${state.filters.dateEnd}`},
  {Indicador:'Produtividade',Resultado:round(m.productivity,2),Meta:'',Desvio:'',Periodo:`${state.filters.dateStart} a ${state.filters.dateEnd}`},
  ...d.alerts.map((a,i)=>({Indicador:`Alerta ${i+1}`,Resultado:a.title,Meta:'',Desvio:a.level,Periodo:a.text}))
];}
function actionRows(){return state.actions.length?state.actions.map(a=>({Prioridade:a.priority,Desvio:a.title,Evidencia:a.evidence,Acao:a.action,Responsavel:a.owner,Prazo:a.deadline})):buildDiagnostics().actions.map(a=>({Prioridade:a.priority,Desvio:a.title,Evidencia:a.evidence,Acao:a.action,Responsavel:a.owner,Prazo:a.deadline}));}
function productivityExport(){return buildTeamProductivity().map((x,i)=>({Ranking:i+1,Equipe:x.team,Processo:x.process,'Tipo Viatura':x.vehicle,Producao:x.count,'Dias Ativos':x.days,'Produtividade Dia':round(x.perDay,2),'TMA Medio':round(x.tma,1),'Clientes Afetados':x.clients,'Improdutivas':x.improductive,'% Improdutivas':round(x.improductiveRate,2)}));}
function realtimeGroupedSummaryExport(rows,keyFn,label,now=new Date()){
  const withTeam=rows.filter(r=>r.service==='WITH');
  const stats=groupStats(withTeam,keyFn).sort((a,b)=>b.teams-a.teams||b.count-a.count);
  const output=stats.map(x=>({[label]:x.key,Equipes:x.teams,'Incidências':x.count,Clientes:sum(x.rows.map(r=>r.clientsCurrent)),ConH:Math.round(sum(x.rows.map(r=>realtimeConH(r,now))))}));
  output.push({[label]:'TOTAL',Equipes:unique(withTeam.map(r=>r.team)).length,'Incidências':withTeam.length,Clientes:sum(withTeam.map(r=>r.clientsCurrent)),ConH:Math.round(sum(withTeam.map(r=>realtimeConH(r,now))))});
  return output;
}
function exportBy(type){
  readFilters();const stamp=isoDate(new Date()),rt=realtimeRows();
  if(type==='incidents')downloadCsv(`incidencias_filtradas_${stamp}.csv`,state.incidents.filter(r=>passesCommon(r)&&(inRange(r.startDate)||inRange(r.endDate))).map(exportIncidentObject));
  else if(type==='active')downloadCsv(`incidencias_ativas_${stamp}.csv`,rt.map(exportIncidentObject));
  else if(type==='rtBacklog')downloadCsv(`backlog_D1_mais_${stamp}.csv`,realtimeBacklogRows(rt).map(exportIncidentObject));
  else if(type==='rtNoTeam')downloadCsv(`incidencias_ativas_sem_equipe_${stamp}.csv`,rt.filter(r=>r.service!=='WITH').map(exportIncidentObject));
  else if(type==='rtWithCallback')downloadCsv(`incidencias_ativas_com_callback_${stamp}.csv`,rt.filter(r=>callbackSummary(r).count>0).map(exportIncidentObject));
  else if(type==='rtWithoutCallback')downloadCsv(`ativas_sem_callback_${stamp}.csv`,rt.filter(r=>callbackSummary(r).count===0).map(exportIncidentObject));
  else if(type==='rtCallbackFiltered')downloadCsv(`ativas_callback_visao_${stamp}.csv`,currentCallbackView(rt).map(exportIncidentObject));
  else if(type==='rtProcessSummary')downloadCsv(`equipes_atuando_por_processo_${stamp}.csv`,realtimeGroupedSummaryExport(rt,r=>r.process,'Processo'));
  else if(type==='rtVehicleSummary')downloadCsv(`equipes_por_tipo_de_viatura_${stamp}.csv`,realtimeGroupedSummaryExport(rt,r=>r.vehicleType||classifyVehicle(r.team),'Tipo de viatura'));
  else if(type==='conhTop20')downloadCsv(`top20_conh_${stamp}.csv`,topConhRows(20).map(exportIncidentObject));
  else if(type==='unproductiveTop20')downloadCsv(`top20_equipes_improdutivas_${stamp}.csv`,unproductiveTeamStats(20,improductivitySourceRows()).map((x,i)=>({Ranking:i+1,Equipe:x.key,Processo:x.process,'Tipo Viatura':x.vehicle,'Total Atendido':x.total,'Improdutivas':x.improductive,'% Improdutivas':round(x.rate,2)})));
  else if(type==='unproductiveDetails')downloadCsv(`incidencias_improdutivas_${stamp}.csv`,improductivitySourceRows().filter(isUnproductive).map(exportIncidentObject));
  else if(type==='tma')downloadCsv(`base_tma_filtrada_${stamp}.csv`,filteredTma().map(exportIncidentObject));
  else if(type==='productivity')downloadCsv(`produtividade_equipes_${stamp}.csv`,productivityExport());
  else if(type==='actions')downloadCsv(`plano_acao_tma_${stamp}.csv`,actionRows());
  else downloadCsv(`resumo_executivo_${stamp}.csv`,executiveRows());
}

// ---------- Demo data for internal validation ----------
function seededRandom(seed){let x=seed%2147483647;return()=>{x=x*16807%2147483647;return(x-1)/2147483646;};}
function buildDemoData(){
  const rnd=seededRandom(20260720),causes=['ATENDIMENTO REMOTO','DEFEITO EM CONEXAO RAMAL CONCENTRICO','DEFEITO EM CONEXAO DE MEDIDOR','MANUTENÇAO ENTORNO','JUMP PARTIDO','GALHO/FOLHA','DEGRADAÇÃO MATERIAL','RAMAL DE LIGAÇÃO SUBSTITUÍDO'],feeders=['ALC10','ALC16','GXD04','GXD06','VDP12','SPT05','NVS02','GAB08'],sets=['Alcântara','Guaxindiba','Venda das Pedras','Sete Pontes','Neves'],teams=['SG001SOE-A','SG002SOE-B','SG003SOE-C','SG004SOP-B','SG005LRP-B','SG006SME-C','---'];
  const rows=[];const endBase=new Date(2026,6,19,23,0);for(let i=0;i<900;i++){const start=new Date(endBase.getTime()-Math.floor(rnd()*40*24*60)*60000);const active=i<28;const tma=Math.round(180+rnd()*420+(rnd()<.18?250:0));const end=active?null:new Date(start.getTime()+tma*60000);const cause=causes[Math.floor(rnd()*causes.length)],team=cause==='ATENDIMENTO REMOTO'?'---':teams[Math.floor(rnd()*teams.length)];const nt=rnd()<.1?(rnd()<.5?'MT RAMAL':'MT TRONCO'):'BT';const tmp=Math.round(tma*.72),tmd=Math.round(tma*.1),tme=tma-tmp-tmd;const raw={};const r=normalizeIncident(raw,{},i);Object.assign(r,{number:String(28980000+i).padStart(10,'0'),ntRaw:nt,state:active?'ACTIVO':'CUMPLIMENTADO',startDate:start,endDate:end,cause,team,feeder:feeders[Math.floor(rnd()*feeders.length)],set:sets[Math.floor(rnd()*sets.length)],electricPoint:`SG${Math.floor(rnd()*99999)}`,notices:Math.ceil(rnd()*8),clientsCurrent:active?Math.ceil(rnd()*70):0,clients3:Math.ceil(rnd()*80),clientsMax:Math.ceil(rnd()*120),tmp,tmd,tme,tma,osm:rnd()<.03?'SIM':'NÃO',ord2:rnd()<.04?'Sim':'Não',complaintType:'FALTA DE ENERGIA',observation:'Dado sintético para validação'});r.tension=tensionGroup(r.ntRaw);r.startShift=shiftOf(r.startDate);r.endShift=shiftOf(r.endDate);r.process=classifyProcess(r.team);r.vehicleType=classifyVehicle(r.team);r.service=serviceClass(r);r.active=isActiveRecord(r);r.final=isFinalRecord(r);r.improductive=isUnproductive(r);r.affected=affectedClients(r);rows.push(r);}return rows;
}

// ---------- Event wiring ----------
function bindEvents(){
  qsa('.tab-btn').forEach(b=>b.addEventListener('click',()=>setTab(b.dataset.tab)));

  const shell=document.querySelector('.app-shell');
  const toggleSidebar=$('btnToggleSidebar');
  const savedCollapsed=localStorage.getItem('emergency_filters_collapsed')==='1';
  if(shell&&savedCollapsed)shell.classList.add('filters-collapsed');
  if(toggleSidebar){
    const syncToggle=()=>{
      const collapsed=shell?.classList.contains('filters-collapsed');
      toggleSidebar.innerHTML=collapsed?'☰ Exibir filtros':'☰ Recolher filtros';
      toggleSidebar.setAttribute('aria-expanded',collapsed?'false':'true');
    };
    syncToggle();
    toggleSidebar.addEventListener('click',()=>{
      shell?.classList.toggle('filters-collapsed');
      localStorage.setItem('emergency_filters_collapsed',shell?.classList.contains('filters-collapsed')?'1':'0');
      syncToggle();
      setTimeout(()=>qsa(`#tab-${state.activeTab} .js-plotly-plot`).forEach(el=>Plotly.Plots.resize(el)),260);
    });
  }

  if($('btnExpandImpact'))$('btnExpandImpact').addEventListener('click',()=>{
    const button=$('btnExpandImpact');
    button.dataset.expanded=button.dataset.expanded==='1'?'0':'1';
    if(state.activeTab==='realtime')renderRealtime();
  });
  ['fDateStart','fDateEnd','fTension','fService','fShift','fShiftBasis','fProcess','fCause','fTeam','fFeeder','fSet'].forEach(id=>$(id).addEventListener('change',scheduleRender));
  $('btnApplyFilters').addEventListener('click',()=>{readFilters();renderActiveTab()});$('btnResetFilters').addEventListener('click',resetFilters);
  $('incidentSearch').addEventListener('input',debounce(()=>{if(state.activeTab==='incidents')renderIncidents();},180));
  if($('improdProcessFilter'))$('improdProcessFilter').addEventListener('change',()=>{if(state.activeTab==='productivity')renderProductivity();});
  $('btnImport').addEventListener('click',openImport);$('btnEmptyImport').addEventListener('click',openImport);$('closeImport').addEventListener('click',closeImport);$('cancelImport').addEventListener('click',closeImport);
  $('applyImports').addEventListener('click',applyImports);$('saveTargetsOnly').addEventListener('click',saveTargetsOnly);$('btnEditTargets').addEventListener('click',openImport);
  $('btnRealtimeRefresh').addEventListener('click',renderRealtime);$('btnPrint').addEventListener('click',()=>window.print());$('btnExportSummary').addEventListener('click',()=>exportBy('executive'));
  qsa('[data-export]').forEach(b=>b.addEventListener('click',()=>exportBy(b.dataset.export)));
  qsa('[data-callback-filter]').forEach(b=>b.addEventListener('click',()=>{state.rtCallbackFilter=b.dataset.callbackFilter||'ALL';if(state.activeTab==='realtime')renderRealtime();}));
  if($('rtCallbackSearch'))$('rtCallbackSearch').addEventListener('input',debounce(e=>{state.rtCallbackSearch=e.target.value||'';if(state.activeTab==='realtime')renderRealtime();},180));
  ['rtProcessSummary','rtVehicleSummary'].forEach(id=>{const el=$(id);if(el)el.addEventListener('click',e=>{const b=e.target.closest('[data-team-group]');if(b)openRealtimeTeamGroup(b.dataset.teamGroup,b.dataset.teamKey);});});
  if($('rtCallbackStatus'))$('rtCallbackStatus').addEventListener('click',e=>{const b=e.target.closest('[data-cb-open]');if(!b)return;const r=realtimeRows().find(x=>x.number===b.dataset.cbOpen),cbs=r?callbacksForRows([r]):[];if(cbs.length)openDetails(`Callback — incidência ${b.dataset.cbOpen}`,cbs,{columns:callbackColumns(),exportRows:cbs.map(exportCallbackObject),fileName:`callback_${b.dataset.cbOpen}`});else if(r)openDetails(`Incidência sem callback — ${b.dataset.cbOpen}`,[r],{fileName:`incidencia_sem_callback_${b.dataset.cbOpen}`});});
  $('closeDrawer').addEventListener('click',closeDetails);$('drawerBackdrop').addEventListener('click',closeDetails);$('exportDrawer').addEventListener('click',()=>downloadCsv(`${state.detailFile}_${isoDate(new Date())}.csv`,state.detailExportRows));
  $('btnClearData').addEventListener('click',async()=>{if(!confirm('Limpar todas as bases e metas salvas neste navegador?'))return;await dbClear();state.incidents=[];state.tma=[];state.modal=[];state.callbacks=[];state.callbackMap=new Map();state.targets=structuredClone(DEFAULT_TARGETS);state.useIncAsTma=true;state.meta={incidents:null,tma:null,modal:null,callbacks:null,mappings:{}};updateStatus();toast('Dados locais removidos.');});
  setupDropZones();
}


/* SUPABASE_EMERGENCIA_TEMPO_REAL_OBS_48H_V1 */
const EMERG_SUPABASE_URL='https://fjgfwfnnhebfvuvvjsui.supabase.co';
const EMERG_SUPABASE_KEY='sb_publishable_QexGHESAqtHDVlI1h3aM1Q_Cew_cax7';
const EMERG_SUPABASE_HEADERS={
  'apikey':EMERG_SUPABASE_KEY,
  'Authorization':`Bearer ${EMERG_SUPABASE_KEY}`,
  'Content-Type':'application/json'
};
let emergenciaObservacoes=new Map();
let emergenciaObservacoesDraft=new Map();
let emergenciaSupabaseUltimaCarga='';

async function emergenciaSupabaseRequest(path,options={}){
  const response=await fetch(EMERG_SUPABASE_URL+'/rest/v1/'+path,{
    cache:'no-store',...options,
    headers:{...EMERG_SUPABASE_HEADERS,...(options.headers||{})}
  });
  if(!response.ok){
    const txt=await response.text().catch(()=>'');
    throw new Error(`Supabase HTTP ${response.status}: ${txt.slice(0,500)}`);
  }
  if(response.status===204)return null;
  const txt=await response.text();
  return txt?JSON.parse(txt):null;
}

async function carregarObservacoesEmergencia(){
  const agora=new Date().toISOString();
  const rows=await emergenciaSupabaseRequest(
    'incidencia_observacoes_emergencia?select=numero,observacao,atualizado_em,expira_em&expira_em=gt.'+
    encodeURIComponent(agora)
  );
  const mapa=new Map();
  (rows||[]).forEach(r=>{const n=String(r.numero||'').trim();if(n)mapa.set(n,r);});
  emergenciaObservacoes=mapa;
}

function escAttrEmergencia(v){
  return String(v??'').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
}
function observacaoEmergenciaRegistro(numero){return emergenciaObservacoes.get(String(numero||'').trim())||null}
function observacaoEmergenciaValor(numero){
  const n=String(numero||'').trim();
  if(emergenciaObservacoesDraft.has(n))return emergenciaObservacoesDraft.get(n);
  return observacaoEmergenciaRegistro(n)?.observacao||'';
}
function observacaoEmergenciaCell(numero){
  const n=String(numero||'').trim(),reg=observacaoEmergenciaRegistro(n),valor=observacaoEmergenciaValor(n);
  let status='Expira 48h após a última edição';
  if(reg?.atualizado_em){const d=new Date(reg.atualizado_em);if(!Number.isNaN(d.getTime()))status='Atualizada '+d.toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'});}
  return `<div class="rt-observation-wrap"><div style="flex:1;min-width:0">
    <textarea class="rt-observation-input" maxlength="1000" data-obs-input="${escAttrEmergencia(n)}" placeholder="Adicionar observação...">${escAttrEmergencia(valor)}</textarea>
    <span class="rt-observation-status">${escAttrEmergencia(status)}</span>
  </div><button type="button" class="rt-observation-save" data-obs-save="${escAttrEmergencia(n)}">Salvar</button></div>`;
}

async function salvarObservacaoEmergencia(numero,observacao){
  const n=String(numero||'').trim(),texto=String(observacao||'').trim();
  if(!n)return;
  if(!texto){
    await emergenciaSupabaseRequest('incidencia_observacoes_emergencia?numero=eq.'+encodeURIComponent(n),{method:'DELETE',headers:{'Prefer':'return=minimal'}});
    emergenciaObservacoes.delete(n);emergenciaObservacoesDraft.delete(n);return;
  }
  const retorno=await emergenciaSupabaseRequest('incidencia_observacoes_emergencia?on_conflict=numero',{
    method:'POST',headers:{'Prefer':'resolution=merge-duplicates,return=representation'},
    body:JSON.stringify([{numero:n,observacao:texto}])
  });
  const reg=Array.isArray(retorno)?retorno[0]:retorno;
  if(reg)emergenciaObservacoes.set(n,reg);
  emergenciaObservacoesDraft.delete(n);
}

async function carregarTempoRealEmergenciaSupabase(){
  const rows=await emergenciaSupabaseRequest('tempo_real_emergencia?select=numero,dados,atualizado_em&order=atualizado_em.desc');
  if(!Array.isArray(rows))return false;
  const assinatura=rows.length?String(rows[0]?.atualizado_em||'')+'|'+rows.length:'0';
  if(assinatura===emergenciaSupabaseUltimaCarga&&state.modal.length)return false;
  const compactos=rows.map(x=>x?.dados||{}).filter(Boolean);
  state.modal=rehydrateIncidents(compactos.map((r,i)=>autoExpandRow(r,'modal',i)));
  state.meta.modal={fileName:'Supabase — tempo_real_emergencia',sheetName:'Tempo Real',headerRow:1,headers:[],mapping:{},missing:[],loadedAt:rows.length&&rows[0]?.atualizado_em?new Date(rows[0].atualizado_em):new Date()};
  emergenciaSupabaseUltimaCarga=assinatura;
  return true;
}

async function atualizarTempoRealEObservacoesSupabase(forcar=false){
  try{
    const mudou=await carregarTempoRealEmergenciaSupabase();
    await carregarObservacoesEmergencia();
    if((mudou||forcar)&&state.activeTab==='realtime'){refreshFilterOptions();renderRealtime();}
    else if(state.activeTab==='realtime')renderRealtime();
    return true;
  }catch(error){console.warn('Supabase Emergência indisponível; mantendo último dado válido.',error);return false;}
}

document.addEventListener('input',e=>{
  const input=e.target.closest?.('[data-obs-input]');if(!input)return;
  emergenciaObservacoesDraft.set(String(input.dataset.obsInput||''),input.value);
});
document.addEventListener('click',async e=>{
  const btn=e.target.closest?.('[data-obs-save]');if(!btn)return;
  const numero=String(btn.dataset.obsSave||'').trim(),wrap=btn.closest('.rt-observation-wrap'),input=wrap?.querySelector('[data-obs-input]');
  if(!input)return;
  btn.disabled=true;btn.textContent='Salvando...';
  try{
    await salvarObservacaoEmergencia(numero,input.value);
    await carregarObservacoesEmergencia();
    if(state.activeTab==='realtime')renderRealtime();
    toast(String(input.value||'').trim()?`Observação da incidência ${numero} salva por 48h.`:`Observação da incidência ${numero} removida.`,'success',3500);
  }catch(error){console.error(error);toast(`Falha ao salvar observação: ${error.message}`,'error',6000);btn.disabled=false;btn.textContent='Salvar';}
});


/* AUTO_DATA_EMERGENCIA_V1 */
const AUTO_DATA_BASE = 'dados_emergencia/';
let autoManifest = null;

const AUTO_KEYS = {
  n:'number', nt:'ntRaw', st:'state', di:'startDate', df:'endDate',
  dp:'prevDate', du:'durationMinutes', po:'pole', su:'branch', ca:'cause',
  cc:'clientsCurrent', c24:'clients24', c3n:'norm3', c3:'clients3',
  cm:'clientsMax', cx:'chiTmp', ch:'conh', rc:'riskComp', co:'set',
  cd:'cd', al:'feeder', pe:'electricPoint', pr:'priority', av:'notices',
  cl:'clientNumber', tr:'complaintType', cb:'callback',
  ea:'teamAssigned', eq:'team', tmp:'tmp', tmd:'tmd', tme:'tme',
  tma:'tma', tpv:'tmaForecast', ce:'essential', osm:'osm', o2:'ord2',
  ar:'risk', lat:'lat', lon:'lon', ob:'observation', tp:'type',
  se:'executionStatus'
};

function autoExpandRow(raw,dataset,index){
  const row={_index:index,_dataset:dataset};
  for(const [shortKey,value] of Object.entries(raw||{})){
    const fullKey=AUTO_KEYS[shortKey];
    if(fullKey)row[fullKey]=value;
  }
  row.number=normalizeIncidentNumber(row.number);
  row.ntRaw=String(row.ntRaw??'').trim();
  row.state=String(row.state??'').trim();
  row.startDate=parseDate(row.startDate);
  row.endDate=parseDate(row.endDate);
  row.prevDate=parseDate(row.prevDate);

  if(typeof row.durationMinutes!=='number'){
    row.durationMinutes=durationToMinutes(row.durationMinutes);
  }

  for(const key of [
    'clientsCurrent','clients24','norm3','clients3','clientsMax',
    'chiTmp','conh','riskComp','notices','tmp','tmd','tme','tma',
    'tmaForecast','lat','lon'
  ]){
    row[key]=toNumber(row[key]);
  }

  for(const key of [
    'pole','branch','cause','set','cd','feeder','electricPoint',
    'priority','clientNumber','complaintType','callback','teamAssigned',
    'team','essential','osm','ord2','risk','observation','type',
    'executionStatus'
  ]){
    row[key]=String(row[key]??'').trim();
  }
  return row;
}

async function autoFetchJsonGzip(fileName){
  const response=await fetch(AUTO_DATA_BASE+fileName+'?v='+Date.now(),{cache:'no-store'});
  if(!response.ok)throw new Error(`Falha ao carregar ${fileName}: HTTP ${response.status}`);
  if(typeof DecompressionStream!=='function'){
    throw new Error('Navegador sem suporte à descompactação GZIP. Use Chrome ou Edge atualizado.');
  }
  const decompressed=response.body.pipeThrough(new DecompressionStream('gzip'));
  const text=await new Response(decompressed).text();
  return JSON.parse(text);
}

async function autoFetchManifest(){
  const response=await fetch(AUTO_DATA_BASE+'manifest.json?v='+Date.now(),{cache:'no-store'});
  if(!response.ok)throw new Error(`Falha ao carregar manifest.json: HTTP ${response.status}`);
  return response.json();
}

function autoMeta(dataset,manifestInfo,generatedAt){
  return {
    fileName:manifestInfo?.arquivo||`${dataset}.json.gz`,
    sheetName:'Publicação automática',
    headerRow:1,
    headers:[],
    mapping:{},
    missing:[],
    loadedAt:parseDate(manifestInfo?.modificado_em)||parseDate(generatedAt)||new Date()
  };
}

async function loadPublishedData(){
  const manifest=await autoFetchManifest();
  const files=manifest.arquivos||{};
  const [incPayload,tmaPayload,modalPayload]=await Promise.all([
    autoFetchJsonGzip(files.incidents?.arquivo||'incidents.json.gz'),
    autoFetchJsonGzip(files.tma?.arquivo||'tma.json.gz'),
    autoFetchJsonGzip(files.modal?.arquivo||'modal.json.gz')
  ]);

  state.incidents=rehydrateIncidents((incPayload.rows||[]).map((r,i)=>autoExpandRow(r,'incidents',i)));
  state.tma=rehydrateIncidents((tmaPayload.rows||[]).map((r,i)=>autoExpandRow(r,'tma',i)));
  state.modal=rehydrateIncidents((modalPayload.rows||[]).map((r,i)=>autoExpandRow(r,'modal',i)));
  state.callbacks=[];
  state.callbackMap=new Map();
  state.useIncAsTma=false;
  state.meta={
    incidents:autoMeta('incidents',files.incidents,manifest.gerado_em),
    tma:autoMeta('tma',files.tma,manifest.gerado_em),
    modal:autoMeta('modal',files.modal,manifest.gerado_em),
    callbacks:null,
    mappings:{}
  };
  autoManifest=manifest;
  rebuildCallbackMap();
  await atualizarTempoRealEObservacoesSupabase(true);
}

async function refreshPublishedRealtime(){
  await atualizarTempoRealEObservacoesSupabase(false);
}


/* CALLBACK_OPERVIEW_PUBLICADO_V1 */
const CALLBACK_OPERVIEW_BASE = 'dados_emergencia/';
let callbackOperViewSha = '';

async function callbackOperViewFetchJsonGzip(fileName){
  const response=await fetch(
    CALLBACK_OPERVIEW_BASE+fileName+'?v='+Date.now(),
    {cache:'no-store'}
  );
  if(!response.ok)throw new Error(`Falha ao carregar ${fileName}: HTTP ${response.status}`);
  if(typeof DecompressionStream!=='function')throw new Error('Navegador sem suporte a GZIP.');
  const stream=response.body.pipeThrough(new DecompressionStream('gzip'));
  const text=await new Response(stream).text();
  return JSON.parse(text);
}

async function callbackOperViewFetchManifest(){
  const response=await fetch(
    CALLBACK_OPERVIEW_BASE+'callback_manifest.json?v='+Date.now(),
    {cache:'no-store'}
  );
  if(!response.ok)throw new Error(`Falha ao carregar callback_manifest.json: HTTP ${response.status}`);
  return response.json();
}

function callbackOperViewNormalizar(raw,index=0){
  const userName=String(raw?.['Nome Usuário']??'').trim();
  const userId=String(raw?.['Usuário']??'').trim();
  const result=String(raw?.['Resultado Ligação']??'').trim();
  const action=String(raw?.['Medida Adotada']??'').trim();
  const reason=String(raw?.['Motivo - Normal']??'').trim();

  const callback={
    _index:index,
    number:normalizeIncidentNumber(raw?.['Número']),
    date:parseDate(raw?.['Data Ligação']),
    contact:result,
    returnType:result,
    action,
    result,
    reason,
    phone:'',
    userName,
    userId,
    user:userName||userId,
    observation:String(raw?.['Observação']??'').trim(),
    clientNumber:String(raw?.['Nº Cliente']??'').trim(),
    branch:String(raw?.['Sucursal']??'').trim(),
    company:String(raw?.['Empresa']??'').trim(),
    profile:String(raw?.['Perfil']??'').trim(),
    noticeNumber:String(raw?.['NúmeroAviso']??'').trim(),
    _raw:raw
  };

  callback.user=callbackDisplayUser(callback);
  return callback;
}

async function carregarCallbackOperViewPublicado(forcar=false){
  const manifest=await callbackOperViewFetchManifest();
  const novoSha=String(manifest?.fonte_sha256||'');

  if(!forcar && novoSha && callbackOperViewSha && novoSha===callbackOperViewSha){
    return false;
  }

  const payload=await callbackOperViewFetchJsonGzip(
    manifest?.arquivo_publico||'callback.json.gz'
  );

  const callbacks=(payload?.rows||[])
    .map((raw,index)=>callbackOperViewNormalizar(raw,index))
    .filter(callback=>callback.number);

  state.callbacks=callbacks;
  state.meta.callbacks={
    fileName:manifest?.arquivo_publico||'callback.json.gz',
    sheetName:'OperView - Ligações Callback',
    headerRow:1,
    headers:Array.isArray(manifest?.colunas)?manifest.colunas:[],
    mapping:{
      number:'Número',
      callbackDate:'Data Ligação',
      callbackResult:'Resultado Ligação',
      callbackAction:'Medida Adotada',
      callbackReason:'Motivo - Normal',
      callbackUser:'Usuário',
      callbackUserName:'Nome Usuário',
      observation:'Observação'
    },
    missing:[],
    loadedAt:parseDate(manifest?.gerado_em)||new Date()
  };

  callbackOperViewSha=novoSha;
  rebuildCallbackMap();
  console.info('[Callback OperView] carregados:',state.callbacks.length,'registros');
  return true;
}

async function atualizarCallbackOperViewPublicado(){
  try{
    const mudou=await carregarCallbackOperViewPublicado(false);
    if(mudou){
      if(state.activeTab==='realtime'||state.activeTab==='productivity')renderActiveTab();
      else updateStatus();
      console.info('[Callback OperView] base pública atualizada.');
    }
  }catch(error){
    console.warn('[Callback OperView] atualização automática falhou:',error);
  }
}


async function init(){
  state.activeTab='realtime';
  bindEvents();
  updateClock();
  setInterval(updateClock,1000);
  setInterval(()=>{
    if(state.activeTab==='realtime'&&(state.modal.length||state.incidents.length))renderRealtime();
  },60000);

  setLoading(true,'Carregando bases publicadas...');
  try{
    await loadPublishedData();
    await carregarCallbackOperViewPublicado(true);
    setDefaultDates(true);
    refreshFilterOptions();
    syncFilterControls();
    renderActiveTab();
    toast(
      `Bases automáticas carregadas: ${fmtInt(state.incidents.length)} incidências, `+
      `${fmtInt(state.tma.length)} registros TMA e ${fmtInt(state.modal.length)} no Tempo Real.`,
      'success',
      5000
    );
  }catch(e){
    console.error('Falha nas bases publicadas:',e);
    toast('Não foi possível carregar as bases publicadas. Tentando dados salvos no navegador.','error',6000);
    await restoreState();try{await carregarCallbackOperViewPublicado(true);}catch(callbackError){console.warn('Base pública de Callback OperView indisponível.',callbackError);}

    if(!state.incidents.length&&new URLSearchParams(location.search).get('demo')==='1'){
      state.incidents=buildDemoData();
      state.meta.incidents={fileName:'DEMO SINTÉTICO',sheetName:'Demo',headerRow:1,loadedAt:new Date(),mapping:{}};
    }

    if(state.incidents.length||state.modal.length){
      setDefaultDates(false);
      refreshFilterOptions();
      syncFilterControls();
      renderActiveTab();
    }else{
      updateStatus();
    }
  }finally{
    setLoading(false);
  }

  setInterval(refreshPublishedRealtime,30000);
}
window.EmergencyPlatform={state,readFile,renderActiveTab,setTab,buildDemoData};
setInterval(atualizarCallbackOperViewPublicado,300000);
document.addEventListener('DOMContentLoaded',init);
})();
