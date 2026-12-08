
(function(){
  const $=id=>document.getElementById(id);
  const rst=$('p2rst'); if(!rst||typeof HIST_DATA==='undefined') return;

  /* ===================== parâmetros ===================== */
  const K_SHRINK=5;            /* pseudo-dias do ajuste para amostras pequenas */
  const LIM_TEND={pp:3,min:1}; /* abaixo disso a tendência é "estável" */
  const MESES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  const mesNome=k=>{const m=String(k).match(/^(\d{4})-(\d{2})$/);return m?MESES[+m[2]-1]+' de '+m[1]:k;};
  const CRIT={geral:'Score geral (% de dias na meta)',desl:'1º Deslocamento acumulado',login:'1º Login',desp_p:'Despacho isolado',desl_p:'Deslocamento isolado'};
  const METAS={login:META.login,desp_p:META_ISOLADO.desp_p,desl_p:META_ISOLADO.desl_p,desl:META.desl,desp:META.desp};
  const CURTO={geral:'score geral',desl:'1º deslocamento acumulado',login:'1º login',desp_p:'despacho isolado',desl_p:'deslocamento isolado'};
  const ETAPA={login:'Login',desp_p:'Despacho',desl_p:'Deslocamento'};
  let ULT=null;

  /* ===================== botão na barra de filtros ===================== */
  const fg=document.createElement('div'); fg.className='fg';
  fg.innerHTML='<label>&nbsp;</label><button class="br rm-alt" id="rmAbrir" title="Equipes mais ofensoras e melhores do mês, em PNG">Relatório do mês (PNG)</button>';
  rst.closest('.fg').after(fg);
  const meses=[...new Set(HIST_DATA.map(r=>r.mesk))].sort();
  $('rmMes').innerHTML=meses.map(m=>`<option value="${m}">${esc(mesNome(m))}</option>`).join('');

  /* ===================== dados ===================== */
  const FILTROS=[['p2basems','Base'],['p2tms','Turno'],['p2fxms','Faixa'],['p2teqms','Tipo equipe'],['p2vms','Veículo'],['p2ems','Empresa'],['p2eqms','Equipes']];
  const totalOpc=id=>{const r=$(id);return r?r.querySelectorAll('.ms-opt').length:0;};
  const resumoFiltros=()=>FILTROS.map(([id,n])=>{const v=getMultiValues(id);if(v.length===totalOpc(id))return null;
    return n+': '+(v.length<=3?v.join(', '):v.length+' selecionadas');}).filter(Boolean);
  function linhasMes(mes){
    const v=FILTROS.map(([id])=>getMultiValues(id));
    return HIST_DATA.filter(r=>r.mesk===mes&&_inSel(v[0],r.base)&&_inSel(v[1],r.turno)&&_inSel(v[2],r.faixa)&&
      _inSel(v[3],r.tipo_eq)&&_inSel(v[4],r.tipo)&&_inSel(v[5],r.emp)&&_inSel(v[6],r.eq));
  }
  const isoP=r=>{const dp=(r.desp!=null&&r.login!=null)?r.desp-r.login:null,xp=(r.desl!=null&&r.desp!=null)?r.desl-r.desp:null;return {dp,xp};};
  const vals=(R,k)=>R.map(r=>r[k]).filter(v=>v!=null&&!isNaN(v));
  const media=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
  const dp=a=>{if(a.length<2)return null;const m=media(a);return Math.sqrt(a.reduce((s,v)=>s+(v-m)*(v-m),0)/(a.length-1));};
  const quant=(a,q)=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y),p=(s.length-1)*q,i=Math.floor(p);return s[i]+(s[Math.min(i+1,s.length-1)]-s[i])*(p-i);};
  const naMeta=(R,k,lim)=>{const v=vals(R,k);return {n:v.length,h:v.filter(x=>x<=lim).length};};
  const pctOf=o=>o.n?100*o.h/o.n:null;

  function metricas(R){
    const L=naMeta(R,'login',META.login),D=naMeta(R,'desp',META.desp),X=naMeta(R,'desl',META.desl);
    const zx=vals(R,'desl');
    return {
      dias:new Set(R.map(r=>r.dt)).size,
      login:media(vals(R,'login')),desp:media(vals(R,'desp')),desl:media(vals(R,'desl')),
      desp_p:media(vals(R,'desp_p')),desl_p:media(vals(R,'desl_p')),
      dpDesl:dp(vals(R,'desl')),
      L,D,X,pl:pctOf(L),pd:pctOf(D),px:pctOf(X),
      zero:zx.length?100*zx.filter(v=>v>ZERO.desl).length/zx.length:null,
      foraDesl:zx.filter(v=>v>META.desl).length,
      geral:(()=>{const p=[pctOf(L),pctOf(D),pctOf(X)].filter(v=>v!=null);return p.length?media(p):null;})()
    };
  }

  const mesAnterior=m=>{const [a,b]=m.split('-').map(Number);return b===1?(a-1)+'-12':a+'-'+String(b-1).padStart(2,'0');};
  const MES_CURTO=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
  const mesCurto=k=>{const m=String(k).match(/^(\d{4})-(\d{2})$/);return m?MES_CURTO[+m[2]-1]+'/'+m[1].slice(2):k;};
  function calcular(){
    const mes=$('rmMes').value,crit=$('rmCrit').value,N=+$('rmN').value,min=+$('rmMin').value;
    const atual=calcularMes(mes,crit,N,min);
    const ant=mesAnterior(mes);atual.mesAnt=ant;atual.temAnt=meses.includes(ant);
    atual.reinc=[];
    if(atual.temAnt){const P=calcularMes(ant,crit,N,min);const pos={};P.ofens.forEach((o,i)=>pos[o.eq]=i+1);
      atual.ofens.forEach((o,i)=>{if(pos[o.eq]){o.reinc=pos[o.eq];atual.reinc.push({eq:o.eq,agora:i+1,antes:pos[o.eq],dias:o.dias,v:o});}});
      atual.nAvalAnt=P.aval.length;}
    return atual;
  }
  function calcularMes(mes,crit,N,min){
    const rows=linhasMes(mes).map(r=>{const o=Object.assign({},r);if(o.desp_p===undefined){const z=isoP(o);o.desp_p=z.dp;o.desl_p=z.xp;}return o;});
    const G=metricas(rows);
    /* referência do recorte para o ajuste (shrinkage) */
    const ref={pl:G.pl,pd:G.pd,px:G.px,login:G.login,desl:G.desl,desp_p:G.desp_p,desl_p:G.desl_p};
    const shP=(o,p0)=>o.n?100*(o.h+K_SHRINK*(p0||0)/100)/(o.n+K_SHRINK):null;
    const shM=(a,m0)=>a.length?(a.reduce((x,y)=>x+y,0)+K_SHRINK*(m0||0))/(a.length+K_SHRINK):null;
    const mp={};rows.forEach(r=>{(mp[r.eq]=mp[r.eq]||[]).push(r);});
    const todas=Object.entries(mp).map(([eq,R])=>{
      const m=metricas(R);m.eq=eq;m.rows=R;
      m.tipo=(R.find(r=>r.tipo&&r.tipo!=='Sem Tipo')||R[0]).tipo||'—';
      const ps=[shP(m.L,ref.pl),shP(m.D,ref.pd),shP(m.X,ref.px)].filter(v=>v!=null);
      m.adj={geral:ps.length?media(ps):null,desl:shM(vals(R,'desl'),ref.desl),login:shM(vals(R,'login'),ref.login),
             desp_p:shM(vals(R,'desp_p'),ref.desp_p),desl_p:shM(vals(R,'desl_p'),ref.desl_p)};
      /* gargalo: etapa isolada com maior excesso relativo sobre a meta */
      const exc=['login','desp_p','desl_p'].map(k=>({k,v:m[k],r:m[k]==null?-1:m[k]/METAS[k]})).sort((a,b)=>b.r-a.r)[0];
      m.garg=exc&&exc.r>1?{k:exc.k,ex:exc.v-METAS[exc.k]}:null;
      /* tendência: 2ª quinzena x 1ª quinzena */
      const q1=R.filter(r=>+r.dt.slice(8,10)<=15),q2=R.filter(r=>+r.dt.slice(8,10)>15);
      const d1=new Set(q1.map(r=>r.dt)).size,d2=new Set(q2.map(r=>r.dt)).size;
      if(d1>=2&&d2>=2){
        if(crit==='geral'){const a=metricas(q1).geral,b=metricas(q2).geral;m.tend=(a!=null&&b!=null)?{d:b-a,u:'pp',melhor:b>a}:null;}
        else{const a=media(vals(q1,crit)),b=media(vals(q2,crit));m.tend=(a!=null&&b!=null)?{d:b-a,u:'min',melhor:b<a}:null;}
      } else m.tend=null;
      return m;});
    const aval=todas.filter(o=>o.dias>=min&&o.adj[crit]!=null);
    const piorPrimeiro=(a,b)=>crit==='geral'?(a.adj.geral-b.adj.geral)||((b.desl||0)-(a.desl||0)):(b.adj[crit]-a.adj[crit])||((a.adj.geral||0)-(b.adj.geral||0));
    const ord=[...aval].sort(piorPrimeiro);
    const ofens=ord.slice(0,N),ids=new Set(ofens.map(o=>o.eq));
    const melhores=[...ord].reverse().filter(o=>!ids.has(o.eq)).slice(0,N);
    return {mes,crit,N,min,rows,G,todas,aval,ofens,melhores,fora:todas.length-aval.length,filtros:resumoFiltros()};
  }

  /* ===================== achados (texto) ===================== */
  const f1=v=>v==null?'—':v.toFixed(1).replace('.',',');
  const f0=v=>v==null?'—':String(Math.round(v));
  const f0p=v=>v==null?'—':Math.round(v)+'%';
  const plural=(n,s,p)=>n+' '+(n===1?s:p);
  /* ===================== desenho ===================== */
  const SANS='"Segoe UI","DM Sans",Arial,sans-serif',MONO='Consolas,"DM Mono",monospace';
  const COR={cheia:['#1a4f9c','#fff'],ok:['#d2eedd','#005f2e'],parc:['#fbeec4','#5f4a00'],zero:['#f6d5d5','#a01414'],na:['#eef0f6','#7a82a0']};
  const TXT={cheia:'#00408f',ok:'#00a050',parc:'#8a6a00',zero:'#c62828',na:'#7a82a0'};
  const RED='#c62828',GRN='#00804a',INK='#1a1f35',MUT='#7a82a0',BRD='#d4d8e8';
  function cls(k,v){if(v==null)return'na';
    if(k==='login'){if(v<=FULL.login)return'cheia';if(v<=META.login)return'ok';if(v<=ZERO.login)return'parc';return'zero';}
    if(k==='desl'){if(v<=FULL.desl)return'cheia';if(v<=META.desl)return'ok';if(v<=ZERO.desl)return'parc';return'zero';}
    if(k==='pct')return v>=80?'ok':(v>=50?'parc':'zero');
    if(k==='zero')return v<=10?'ok':(v<=25?'parc':'zero');
    return v<=METAS[k]?'ok':'parc';}
  function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
  function pillC(c,cx,cy,txt,k,w){const [bg,fg]=COR[k];w=w||66;rr(c,cx-w/2,cy-12,w,24,5);c.fillStyle=bg;c.fill();
    c.fillStyle=fg;c.font='700 15px '+MONO;c.textAlign='center';c.textBaseline='middle';c.fillText(txt,cx,cy+1);c.textBaseline='alphabetic';}
  function corta(c,t,w){t=String(t);if(c.measureText(t).width<=w)return t;while(t.length>1&&c.measureText(t+'…').width>w)t=t.slice(0,-1);return t+'…';}
  function quebra(c,t,w){const p=t.split(' '),L=[];let l='';p.forEach(x=>{const n=l?l+' '+x:x;if(c.measureText(n).width>w&&l){L.push(l);l=x;}else l=n;});if(l)L.push(l);return L;}
  function caixa(c,x,y,w,h){rr(c,x,y,w,h,10);c.fillStyle='#fff';c.fill();c.strokeStyle=BRD;c.lineWidth=1;c.stroke();}
  function tituloSec(c,x,y,t,sub){c.textAlign='left';c.fillStyle=INK;c.font='700 19px '+SANS;c.fillText(t,x,y);
    if(sub){const w=c.measureText(t).width;c.fillStyle=MUT;c.font='400 14px '+SANS;c.fillText(sub,x+w+12,y);}}

  const COLS=[
    {n:'#',w:40},{n:'Equipe',w:190,al:'l'},{n:'Veículo',w:104},{n:'Dias',w:52},
    {n:'Login',w:84,k:'login'},{n:'Desp. isol.',w:92,k:'desp_p'},{n:'Desl. isol.',w:92,k:'desl_p'},{n:'1º Desloc.',w:96,k:'desl'},
    {n:'% Login',w:82},{n:'% Desp.',w:82},{n:'% Desl.',w:82},{n:'Sem pont.',w:90},{n:'Score aj.',w:92,k:'geral'},
    {n:'Tendência',w:178},{n:'Gargalo',w:180,al:'l'}];

  function desenhar(R){
    const W=1600,S=2,PAD=32,IW=W-PAD*2,rowH=36;
    const c0=document.createElement('canvas').getContext('2d');
    const insH=320;
    const nO=Math.max(R.ofens.length,1),nM=Math.max(R.melhores.length,1);
    const hF=R.filtros.length?24:0;
    const yKpi=150+hF,yLeg=yKpi+112,hLeg=234,yIns=yLeg+hLeg+20,yDist=yIns+insH+24,hDist=(R.temAnt&&R.reinc.length)?Math.max(180,110+Math.ceil(R.reinc.length/3)*34):130,yT1=yDist+hDist+30;
    const hT1=96+rowH*nO,yT2=yT1+hT1+24,hT2=96+rowH*nM,yMet=yT2+hT2+30,H=yMet+54;
    const cv=document.createElement('canvas');cv.width=W*S;cv.height=H*S;
    const c=cv.getContext('2d');c.scale(S,S);
    c.fillStyle='#f0f2f7';c.fillRect(0,0,W,H);

    /* --- cabeçalho --- */
    c.fillStyle='#002060';c.fillRect(0,0,W,108);
    c.fillStyle='#fff';c.textAlign='left';c.font='700 32px '+SANS;
    c.fillText('TEMPO DE PLATAFORMA — EQUIPES OFENSORAS E MELHORES',PAD,50);
    c.font='400 19px '+SANS;c.fillStyle='#c9d6f2';
    c.fillText(mesNome(R.mes).toUpperCase()+'   ·   Ranking por: '+CRIT[R.crit]+'   ·   mínimo de '+plural(R.min,'dia','dias')+' no mês',PAD,86);
    c.fillStyle=INK;c.font='600 17px '+SANS;
    c.fillText(plural(R.aval.length,'equipe avaliada','equipes avaliadas')+(R.fora?'  ·  '+R.fora+' fora do ranking por terem menos de '+plural(R.min,'dia','dias'):'')+
      '  ·  '+plural(R.G.dias,'dia','dias')+' com movimento  ·  '+R.rows.length+' registros equipe×dia',PAD,138);
    if(hF){c.font='400 15px '+SANS;c.fillStyle=MUT;c.fillText(corta(c,'Filtros aplicados: '+R.filtros.join('  ·  '),IW),PAD,138+hF);}

    /* --- KPIs do recorte --- */
    const G=R.G,kp=[['Score geral',f0p(G.geral),cls('pct',G.geral),'média dos 3 % na meta'],
      ['1º Login',f1(G.login)+' min',cls('login',G.login),'meta ≤ '+META.login],
      ['Despacho isolado',f1(G.desp_p)+' min',cls('desp_p',G.desp_p),'meta ≤ '+METAS.desp_p],
      ['Desloc. isolado',f1(G.desl_p)+' min',cls('desl_p',G.desl_p),'meta ≤ '+METAS.desl_p],
      ['1º Desloc. acum.',f1(G.desl)+' min',cls('desl',G.desl),'meta ≤ '+META.desl+(G.dpDesl!=null?' · DP '+f1(G.dpDesl):'')],
      ['Desloc. na meta',f0p(G.px),cls('pct',G.px),G.X.h+' de '+G.X.n+' registros'],
      ['Desloc. sem pontuação',f0p(G.zero),cls('zero',G.zero),'> '+ZERO.desl+' min']];
    const cw=(IW-10*(kp.length-1))/kp.length;
    kp.forEach((k,i)=>{const x=PAD+i*(cw+10),y=yKpi;caixa(c,x,y,cw,96);c.fillStyle=COR[k[2]][0];c.fillRect(x+1,y+90,cw-2,5);
      c.textAlign='left';c.fillStyle=MUT;c.font='700 12px '+SANS;c.fillText(k[0].toUpperCase(),x+14,y+24);
      c.fillStyle=TXT[k[2]];c.font='700 28px '+SANS;c.fillText(k[1],x+14,y+58);
      c.fillStyle=MUT;c.font='400 13px '+SANS;c.fillText(corta(c,k[3],cw-24),x+14,y+80);});

    /* --- legenda: entenda os tempos --- */
    caixa(c,PAD,yLeg,IW,hLeg);
    tituloSec(c,PAD+20,yLeg+32,'Entenda os tempos','do início do turno até a equipe sair para o 1º atendimento');
    const tx0=PAD+90,tx3=PAD+IW-90,seg=(tx3-tx0)/3,tX=[tx0,tx0+seg,tx0+2*seg,tx3],tyB=yLeg+136;
    const ETS=[['LOGIN',PAL.login,'do início do turno até a equipe logar',META.login],
               ['DESPACHO ISOLADO',PAL.desp,'de logar até receber o 1º serviço',METAS.desp_p],
               ['DESLOCAMENTO ISOLADO',PAL.desl,'de receber o serviço até sair para o local',METAS.desl_p]];
    ETS.forEach(([n,cr,d,m],i)=>{const a=tX[i],b=tX[i+1],mid=(a+b)/2;
      c.fillStyle=cr;rr(c,a,tyB-7,b-a,14,7);c.fill();
      c.textAlign='center';c.font='800 16px '+SANS;c.fillText(n,mid,yLeg+64);
      c.fillStyle=INK;c.font='400 15px '+SANS;c.fillText(d,mid,yLeg+88);
      c.fillStyle=MUT;c.font='600 13px '+SANS;c.fillText('meta ≤ '+m+' min',mid,yLeg+108);});
    [['Início do turno','#002060'],['1º Login',PAL.login],['1º Despacho',PAL.desp],['1º Deslocamento',PAL.desl]].forEach(([n,cr],i)=>{
      c.fillStyle='#fff';c.beginPath();c.arc(tX[i],tyB,11,0,7);c.fill();c.strokeStyle=cr;c.lineWidth=4;c.stroke();c.lineWidth=1;
      c.fillStyle=INK;c.font='700 14px '+SANS;c.textAlign='center';c.fillText(n,tX[i],tyB+32);});
    const yBr=yLeg+192;c.strokeStyle='#002060';c.lineWidth=1.5;c.beginPath();
    c.moveTo(tX[0],yBr-8);c.lineTo(tX[0],yBr);c.lineTo(tX[3],yBr);c.lineTo(tX[3],yBr-8);c.stroke();c.lineWidth=1;
    c.fillStyle='#002060';c.font='700 15px '+SANS;c.textAlign='center';
    c.fillText('1º DESLOCAMENTO ACUMULADO = Login + Despacho isolado + Deslocamento isolado  (meta ≤ '+META.desl+' min)',(tX[0]+tX[3])/2,yBr+24);

    /* --- evolução dia a dia --- */
    const wIns=IW*0.56;caixa(c,PAD,yIns,wIns,insH);
    {
      const geral=R.crit==='geral',k=R.crit;
      tituloSec(c,PAD+20,yIns+34,'Evolução dia a dia',geral?'% de registros dentro da meta em cada dia (média das 3 etapas)':'tempo médio em cada dia — '+CURTO[k]);
      const porDia={};R.rows.forEach(r=>{(porDia[r.dt]=porDia[r.dt]||[]).push(r);});
      const dias=Object.keys(porDia).sort();
      const serie=dias.map(d=>{const Rr=porDia[d];return geral?metricas(Rr).geral:media(vals(Rr,k));});
      const ok=serie.filter(v=>v!=null);
      if(ok.length){
        const mediaMes=geral?R.G.geral:media(vals(R.rows,k)),meta=geral?null:METAS[k];
        let lo=Math.min(...ok,meta!=null?meta:Infinity,mediaMes),hi=Math.max(...ok,meta!=null?meta:-Infinity,mediaMes);
        if(geral){lo=Math.max(0,Math.floor((lo-5)/10)*10);hi=Math.min(100,Math.ceil((hi+5)/10)*10);}else{const pd=(hi-lo)*.15||5;lo=Math.max(0,lo-pd);hi=hi+pd;}
        const st=(()=>{const r=(hi-lo)/5,pw=Math.pow(10,Math.floor(Math.log10(r))),f=r/pw;return (f<=1?1:f<=2?2:f<=5?5:10)*pw;})();
        lo=Math.floor(lo/st)*st;hi=Math.ceil(hi/st)*st;
        const gx=PAD+64,gw=wIns-90,gt=yIns+66,gb=yIns+insH-60,gh=gb-gt;
        const Xd=i=>gx+(dias.length===1?gw/2:gw*i/(dias.length-1)),Yv=v=>gb-gh*(v-lo)/(hi-lo);
        c.font='400 12px '+MONO;c.textAlign='right';
        for(let t=lo;t<=hi+1e-9;t+=st){c.strokeStyle='#e3e7f2';c.beginPath();c.moveTo(gx,Yv(t));c.lineTo(gx+gw,Yv(t));c.stroke();c.fillStyle=MUT;c.fillText((+t.toFixed(1))+(geral?'%':''),gx-8,Yv(t)+4);}
        if(meta!=null){c.strokeStyle=RED;c.lineWidth=1.5;c.setLineDash([6,5]);c.beginPath();c.moveTo(gx,Yv(meta));c.lineTo(gx+gw,Yv(meta));c.stroke();c.setLineDash([]);c.lineWidth=1;
          c.fillStyle=RED;c.font='700 12px '+SANS;c.textAlign='right';c.fillText('meta '+meta+' min',gx+gw,Yv(meta)-6);}
        c.strokeStyle='#7a82a0';c.setLineDash([2,4]);c.beginPath();c.moveTo(gx,Yv(mediaMes));c.lineTo(gx+gw,Yv(mediaMes));c.stroke();c.setLineDash([]);
        const cor='#0048a8';
        c.fillStyle='rgba(0,72,168,.10)';c.beginPath();let first=true;
        serie.forEach((v,i)=>{if(v==null)return;if(first){c.moveTo(Xd(i),gb);c.lineTo(Xd(i),Yv(v));first=false;}else c.lineTo(Xd(i),Yv(v));});
        const lastI=serie.map((v,i)=>v==null?-1:i).filter(i=>i>=0).pop();c.lineTo(Xd(lastI),gb);c.closePath();c.fill();
        c.strokeStyle=cor;c.lineWidth=2.5;c.beginPath();first=true;
        serie.forEach((v,i)=>{if(v==null)return;if(first){c.moveTo(Xd(i),Yv(v));first=false;}else c.lineTo(Xd(i),Yv(v));});c.stroke();c.lineWidth=1;
        const ruim=v=>v==null?false:(geral?v<mediaMes:v>(meta!=null?meta:mediaMes));
        serie.forEach((v,i)=>{if(v==null)return;c.beginPath();c.arc(Xd(i),Yv(v),4,0,7);c.fillStyle='#fff';c.fill();c.strokeStyle=ruim(v)?RED:GRN;c.lineWidth=2.5;c.stroke();c.lineWidth=1;});
        const pior=serie.reduce((b,v,i)=>v==null?b:(b<0||(geral?v<serie[b]:v>serie[b])?i:b),-1),melhor=serie.reduce((b,v,i)=>v==null?b:(b<0||(geral?v>serie[b]:v<serie[b])?i:b),-1);
        [[pior,RED,'pior dia'],[melhor,GRN,'melhor dia']].forEach(([i,cr,t])=>{if(i<0)return;const v=serie[i];c.fillStyle=cr;c.font='700 13px '+SANS;
          c.textAlign=i<dias.length*0.15?'left':(i>dias.length*0.85?'right':'center');
          let yy=Yv(v)+((geral?cr===RED:cr===GRN)?22:-12);if(yy>gb-6)yy=Yv(v)-12;if(yy<gt+4)yy=Yv(v)+22;c.fillText(t+': '+(geral?f0p(v):f1(v)+' min')+' ('+dias[i].slice(8,10)+'/'+dias[i].slice(5,7)+')',Xd(i),yy);});
        const ev=Math.max(1,Math.ceil(dias.length/16));c.fillStyle=MUT;c.font='400 12px '+MONO;c.textAlign='center';
        dias.forEach((d,i)=>{if(i%ev&&i!==dias.length-1)return;c.fillText(d.slice(8,10),Xd(i),gb+18);});
        let lx=PAD+20;const ly=yIns+insH-14;c.textAlign='left';c.font='400 13px '+SANS;
        [[GRN,geral?'acima da média do mês':'dentro da meta'],[RED,geral?'abaixo da média do mês':'acima da meta']].forEach(([cr,t])=>{c.beginPath();c.arc(lx+6,ly-4,5,0,7);c.strokeStyle=cr;c.lineWidth=2.5;c.stroke();c.lineWidth=1;
          c.fillStyle=INK;c.fillText(t,lx+16,ly);lx+=c.measureText(t).width+40;});
        c.strokeStyle='#7a82a0';c.setLineDash([2,4]);c.beginPath();c.moveTo(lx,ly-4);c.lineTo(lx+26,ly-4);c.stroke();c.setLineDash([]);
        c.fillStyle=INK;c.fillText('média do mês: '+(geral?f0p(mediaMes):f1(mediaMes)+' min'),lx+32,ly);
      } else {c.fillStyle=MUT;c.font='400 15px '+SANS;c.textAlign='center';c.fillText('Sem dados no mês',PAD+wIns/2,yIns+insH/2);}
    }

    /* --- decomposição do tempo até o 1º deslocamento --- */
    const xD=PAD+wIns+20,wD=IW-wIns-20;caixa(c,xD,yIns,wD,insH);
    tituloSec(c,xD+20,yIns+34,'Onde o tempo é gasto');
    c.fillStyle=MUT;c.font='400 13px '+SANS;c.fillText('minutos médios até o 1º deslocamento, por etapa',xD+20,yIns+54);
    const grp=[['Melhores',[].concat(...R.melhores.map(o=>o.rows)),GRN],['Recorte',R.rows,'#002060'],['Ofensoras',[].concat(...R.ofens.map(o=>o.rows)),RED]]
      .map(([n,rows,cor])=>({n,cor,l:media(vals(rows,'login'))||0,d:Math.max(0,media(vals(rows,'desp_p'))||0),x:Math.max(0,media(vals(rows,'desl_p'))||0)}));
    const mx=Math.max(META.desl*1.15,...grp.map(g=>g.l+g.d+g.x))*1.08;
    const bx=xD+110,bw=wD-110-70,bh=34,by0=yIns+82,gap=(insH-82-56-bh*3)/2;
    const X=v=>bx+bw*v/mx;
    grp.forEach((g,i)=>{const y=by0+i*(bh+gap);c.textAlign='right';c.fillStyle=g.cor;c.font='700 15px '+SANS;c.fillText(g.n,bx-12,y+bh/2+5);
      let x0=bx;[[g.l,PAL.login],[g.d,PAL.desp],[g.x,PAL.desl]].forEach(([v,cr])=>{const w=X(v)-bx;if(w<=0)return;c.fillStyle=cr;c.fillRect(x0,y,w,bh);
        if(w>34){c.fillStyle='#fff';c.font='700 13px '+MONO;c.textAlign='center';c.fillText(f1(v),x0+w/2,y+bh/2+5);}x0+=w;});
      c.fillStyle=INK;c.font='700 15px '+MONO;c.textAlign='left';c.fillText(f1(g.l+g.d+g.x),x0+8,y+bh/2+5);});
    const xm=X(META.desl);c.strokeStyle=RED;c.setLineDash([5,4]);c.beginPath();c.moveTo(xm,by0-8);c.lineTo(xm,by0+3*bh+2*gap+8);c.stroke();c.setLineDash([]);
    c.fillStyle=RED;c.font='600 12px '+SANS;c.textAlign='center';c.fillText('meta '+META.desl,xm,by0-12);
    const ly=yIns+insH-22;let lx=xD+20;
    [['Login',PAL.login],['Despacho isolado',PAL.desp],['Deslocamento isolado',PAL.desl]].forEach(([n,cr])=>{c.fillStyle=cr;c.fillRect(lx,ly-11,14,14);
      c.fillStyle=INK;c.font='400 14px '+SANS;c.textAlign='left';c.fillText(n,lx+20,ly);lx+=c.measureText(n).width+46;});

    /* --- reincidentes (linha inteira, lista em 3 colunas) --- */
    {
      const xR=PAD,wR=IW;caixa(c,xR,yDist,wR,hDist);
      tituloSec(c,xR+20,yDist+32,'Reincidentes','ofensoras deste mês que também estavam entre as ofensoras de '+mesCurto(R.mesAnt));
      if(!R.temAnt){c.fillStyle=MUT;c.font='400 16px '+SANS;c.textAlign='left';c.fillText('Sem dados de '+mesCurto(R.mesAnt)+' para comparar.',xR+20,yDist+84);}
      else{
        const n=R.reinc.length,tot=R.ofens.length;
        c.textAlign='left';c.fillStyle=n?RED:GRN;c.font='800 44px '+SANS;const big=n+' de '+tot;c.fillText(big,xR+20,yDist+110);
        c.fillStyle=INK;c.font='400 16px '+SANS;
        c.fillText((n?(n===1?'equipe repetiu':'equipes repetiram'):'nenhuma equipe repetiu')+' da lista de '+mesCurto(R.mesAnt),xR+20,yDist+138);
        if(n){
          const x0=xR+360,colW=(wR-360-20)/3,y0=yDist+70;
          const nCol=Math.min(3,Math.ceil(n/Math.ceil(n/3)));
          for(let k=0;k<nCol;k++){const cx=x0+k*colW;c.fillStyle=MUT;c.font='700 12px '+SANS;c.textAlign='left';c.fillText('EQUIPE',cx+10,y0);
            c.textAlign='center';c.fillText(mesCurto(R.mes).toUpperCase(),cx+colW-120,y0);c.fillText(mesCurto(R.mesAnt).toUpperCase(),cx+colW-45,y0);
            c.strokeStyle=BRD;c.beginPath();c.moveTo(cx+6,y0+8);c.lineTo(cx+colW-10,y0+8);c.stroke();}
          const porCol=Math.ceil(n/3);
          R.reinc.forEach((x,i)=>{const k=Math.floor(i/porCol),j=i%porCol,cx=x0+k*colW,y=y0+32+j*34;
            if(j%2){c.fillStyle='#f7f8fc';c.fillRect(cx+4,y-21,colW-12,32);}
            c.fillStyle=INK;c.font='700 16px '+MONO;c.textAlign='left';c.fillText(x.eq,cx+10,y);
            c.fillStyle=RED;c.font='800 16px '+SANS;c.textAlign='center';c.fillText('#'+x.agora,cx+colW-120,y);
            c.fillStyle='#a01414';c.font='600 15px '+SANS;c.fillText('#'+x.antes,cx+colW-45,y);});
        }
      }
    }

    /* --- tabelas --- */
    const destaque={geral:'Score aj.',login:'Login',desp_p:'Desp. isol.',desl_p:'Desl. isol.',desl:'1º Desloc.'}[R.crit];
    function tabela(y0,h,titulo,sub,cor,lista){
      caixa(c,PAD,y0,IW,h);
      c.save();rr(c,PAD,y0,IW,46,10);c.clip();c.fillStyle=cor;c.fillRect(PAD,y0,IW,46);c.restore();
      c.fillStyle='#fff';c.font='700 20px '+SANS;c.textAlign='left';c.fillText(titulo,PAD+18,y0+30);
      c.font='400 14px '+SANS;c.fillStyle='rgba(255,255,255,.85)';c.fillText(sub,PAD+18+c.measureText(titulo).width*1.45+20,y0+30);
      let cx=PAD+10;const P={};COLS.forEach(col=>{P[col.n]={x:cx,w:col.w,al:col.al};cx+=col.w;});
      const yH=y0+76;
      COLS.forEach(col=>{const p=P[col.n];const hi=col.n===destaque;c.font=(hi?'800 ':'700 ')+'13px '+SANS;c.fillStyle=hi?cor:MUT;
        c.textAlign=p.al==='l'?'left':'center';c.fillText(col.n.toUpperCase(),p.al==='l'?p.x:p.x+p.w/2,yH);
        if(hi){c.fillStyle=cor;c.fillRect(p.x+6,yH+6,p.w-12,3);}});
      c.strokeStyle=BRD;c.beginPath();c.moveTo(PAD+10,yH+12);c.lineTo(PAD+IW-10,yH+12);c.stroke();
      if(!lista.length){c.fillStyle=MUT;c.font='400 16px '+SANS;c.textAlign='center';c.fillText('Nenhuma equipe no recorte',PAD+IW/2,yH+42);return;}
      lista.forEach((o,i)=>{const y=yH+14+i*rowH+rowH/2;
        if(i%2){c.fillStyle='#f7f8fc';c.fillRect(PAD+2,y-rowH/2,IW-4,rowH);}
        const ctr=n=>P[n].x+P[n].w/2;
        c.textBaseline='middle';
        c.fillStyle=cor;c.font='800 16px '+SANS;c.textAlign='center';c.fillText(String(i+1),ctr('#'),y+1);
        c.fillStyle=INK;c.font='700 16px '+MONO;c.textAlign='left';const nmEq=corta(c,o.eq,P['Equipe'].w-8);c.fillText(nmEq,P['Equipe'].x,y+1);
        if(o.reinc&&lista===R.ofens){const bx2=P['Equipe'].x+c.measureText(nmEq).width+8;c.font='700 11px '+SANS;const tw=c.measureText('REINC.').width+10;c.textBaseline='alphabetic';rr(c,bx2,y-9,tw,18,4);c.fillStyle='#f6d5d5';c.fill();c.fillStyle='#a01414';c.textAlign='left';c.fillText('REINC.',bx2+5,y+4);c.textBaseline='middle';}
        c.fillStyle=MUT;c.font='400 14px '+SANS;c.textAlign='center';c.fillText(corta(c,o.tipo,P['Veículo'].w-8),ctr('Veículo'),y+1);
        c.font='400 15px '+MONO;c.fillText(String(o.dias),ctr('Dias'),y+1);
        c.textBaseline='alphabetic';
        pillC(c,ctr('Login'),y,f1(o.login),cls('login',o.login));
        pillC(c,ctr('Desp. isol.'),y,f1(o.desp_p),cls('desp_p',o.desp_p));
        pillC(c,ctr('Desl. isol.'),y,f1(o.desl_p),cls('desl_p',o.desl_p));
        pillC(c,ctr('1º Desloc.'),y,f1(o.desl),cls('desl',o.desl));
        pillC(c,ctr('% Login'),y,f0p(o.pl),cls('pct',o.pl),58);
        pillC(c,ctr('% Desp.'),y,f0p(o.pd),cls('pct',o.pd),58);
        pillC(c,ctr('% Desl.'),y,f0p(o.px),cls('pct',o.px),58);
        pillC(c,ctr('Sem pont.'),y,f0p(o.zero),cls('zero',o.zero),58);
        pillC(c,ctr('Score aj.'),y,f0p(o.adj.geral),cls('pct',o.adj.geral),62);
        c.textBaseline='middle';c.textAlign='center';c.font='700 14px '+SANS;
        if(!o.tend){c.fillStyle=MUT;c.fillText('—',ctr('Tendência'),y+1);}
        else{const t=o.tend,est=Math.abs(t.d)<LIM_TEND[t.u];c.fillStyle=est?MUT:(t.melhor?GRN:RED);
          c.fillText(est?'estável':((t.melhor?'▲ melhora ':'▼ piora ')+(t.d>0?'+':'')+(t.u==='pp'?f0(t.d)+' pp':f1(t.d)+' min')),ctr('Tendência'),y+1);}
        c.textAlign='left';
        if(o.garg){c.fillStyle=INK;c.font='700 14px '+SANS;const n=ETAPA[o.garg.k];c.fillText(n,P['Gargalo'].x,y+1);
          c.fillStyle=RED;c.font='400 13px '+SANS;c.fillText('+'+f1(o.garg.ex)+' min',P['Gargalo'].x+c.measureText(n).width+18,y+1);}
        else{c.fillStyle=GRN;c.font='600 14px '+SANS;c.fillText('todas na meta',P['Gargalo'].x,y+1);}
        c.textBaseline='alphabetic';});
    }
    tabela(yT1,hT1,'▼  MAIS OFENSORAS','ordenadas da pior para a menos pior',RED,R.ofens);
    tabela(yT2,hT2,'▲  MELHORES EQUIPES','ordenadas da melhor para a menos melhor',GRN,R.melhores);

    { let lx=PAD+70; const ly=yMet; c.textAlign='left'; c.fillStyle=INK; c.font='700 13px '+SANS; c.fillText('Cores:',PAD,ly+4);
      [['cheia','pontuação cheia'],['ok','dentro da meta'],['parc','fora da meta, ainda pontua'],['zero','sem pontuação']].forEach(([k,t])=>{
        rr(c,lx,ly-9,20,15,4);c.fillStyle=COR[k][0];c.fill();c.fillStyle=INK;c.font='400 13px '+SANS;c.textAlign='left';c.fillText(t,lx+26,ly+3);lx+=26+c.measureText(t).width+20;});
      c.fillStyle='#a01414';c.font='700 11px '+SANS;rr(c,lx,ly-9,52,16,4);c.fillStyle='#f6d5d5';c.fill();c.fillStyle='#a01414';c.fillText('REINC.',lx+6,ly+3);
      c.fillStyle=INK;c.font='400 13px '+SANS;c.fillText('= também foi ofensora no mês anterior',lx+60,ly+3); }
    const ag=new Date(),dd=n=>String(n).padStart(2,'0');
    c.fillStyle=MUT;c.font='600 13px '+SANS;c.textAlign='left';
    c.fillText('Gerado em '+dd(ag.getDate())+'/'+dd(ag.getMonth()+1)+'/'+ag.getFullYear()+' '+dd(ag.getHours())+':'+dd(ag.getMinutes())+'  ·  Plataforma Operacional  ·  fonte: '+
      ((typeof FONTES!=='undefined'&&FONTES.scanner)||'Scanner'),PAD,yMet+30);
    return cv;
  }

  function render(){ULT=calcular();const cv=desenhar(ULT);$('rmPrev').innerHTML='';$('rmPrev').appendChild(cv);}
  function abrir(){
    const fim=$('p2f')&&$('p2f').value,mes=fim?fim.slice(0,7):null;
    $('rmMes').value=(mes&&meses.includes(mes))?mes:meses[meses.length-1];
    $('rmOv').classList.add('on');document.body.style.overflow='hidden';requestAnimationFrame(render);
  }
  function fechar(){$('rmOv').classList.remove('on');document.body.style.overflow='';}
  $('rmAbrir').addEventListener('click',abrir);
  $('rmX').addEventListener('click',fechar);
  $('rmOv').addEventListener('click',e=>{if(e.target.id==='rmOv')fechar();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('rmOv').classList.contains('on'))fechar();});
  ['rmMes','rmCrit','rmN','rmMin'].forEach(id=>$(id).addEventListener('change',render));
  $('rmPng').addEventListener('click',()=>{
    const cv=$('rmPrev').querySelector('canvas');if(!cv||!ULT)return;
    cv.toBlob(b=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);
      a.download='Tempo_Plataforma_ofensoras_melhores_'+ULT.mes+'_'+ULT.crit+'.png';
      document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);},'image/png');
  });
})();
