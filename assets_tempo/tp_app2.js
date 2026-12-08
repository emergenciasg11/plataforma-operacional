
(function(){
  const $=id=>document.getElementById(id);
  const DSEM=['dom','seg','ter','qua','qui','sex','sáb'];
  const isoDia=(()=>{const m=String(DATA_DIA||'').match(/^(\d{2})\/(\d{2})\/(\d{4})$/);return m?m[3]+'-'+m[2]+'-'+m[1]:null;})();
  function semInfo(dt){const d=new Date(dt+'T12:00:00');const w=(d.getDay()+6)%7;d.setDate(d.getDate()-w);
    const k=d.toISOString().slice(0,10);return {k:k,l:'Sem '+k.slice(8,10)+'/'+k.slice(5,7)};}
  const MESES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];

  let EQ=null, ALL=[], sC='dt', sD=-1;

  /* registros da equipe: histórico + o dia atual (parcial) se ainda não estiver no histórico */
  function linhasEquipe(eq){
    const h=HIST_DATA.filter(r=>r.eq===eq).map(r=>Object.assign({},r,{hoje:false}));
    if(isoDia && !h.some(r=>r.dt===isoDia)){
      DIA_DATA.filter(r=>r.eq===eq).forEach(r=>{
        const s=semInfo(isoDia);
        h.push(Object.assign({},r,{dt:isoDia,dtd:DATA_DIA,dlbl:DATA_DIA.slice(0,5),semk:s.k,seml:s.l,
          mesk:isoDia.slice(0,7),mesl:MESES[+isoDia.slice(5,7)-1]+'/'+isoDia.slice(2,4),hoje:true}));
      });
    }
    h.forEach(r=>{if(r.desp_p===undefined){r.desp_p=(r.desp!=null&&r.login!=null)?r.desp-r.login:null;r.desl_p=(r.desl!=null&&r.desp!=null)?r.desl-r.desp:null;}});
    return h.sort((a,b)=>a.dt.localeCompare(b.dt));
  }

  function filtrar(){
    const i=$('heqI').value, f=$('heqF').value, sit=$('heqSit').value;
    return ALL.filter(r=>{
      if(r.dt<i||r.dt>f) return false;
      if(sit==='fora') return (r.login!=null&&r.login>META.login)||(r.desp!=null&&r.desp>META.desp)||(r.desl!=null&&r.desl>META.desl);
      if(sit==='zero') return (r.login!=null&&r.login>ZERO.login)||(r.desl!=null&&r.desl>ZERO.desl);
      if(sit==='cheia') return r.login!=null&&r.login<=FULL.login&&r.desl!=null&&r.desl<=FULL.desl;
      return true;
    });
  }

  function agrupa(rows){
    const per=$('heqPer').value;
    if(per==='dia') return rows.map(r=>Object.assign({},r,{k:r.dt,lbl:r.dlbl,dias:1}));
    const K=per==='sem'?'semk':'mesk', L=per==='sem'?'seml':'mesl', mp={};
    rows.forEach(r=>{(mp[r[K]]=mp[r[K]]||{k:r[K],lbl:r[L],rows:[]}).rows.push(r);});
    return Object.values(mp).map(g=>{const R=g.rows,o={k:g.k,dt:g.k,lbl:g.lbl,dias:R.length,hoje:R.some(r=>r.hoje)};
      ['login','desp','desl','desp_p','desl_p'].forEach(c=>o[c]=avg(R.map(r=>r[c])));return o;});
  }

  const COLS=[
    {c:'dt',t:'Data / Período',l:1},{c:'dsem',t:'Dia'},{c:'turno',t:'Turno'},{c:'faixa',t:'Faixa'},{c:'tipo',t:'Veículo'},{c:'tipo_eq',t:'Tipo'},
    {c:'dias',t:'Dias'},
    {c:'login',t:'1º Login',s:1},{c:'desp',t:'1º Despacho'},{c:'desl',t:'1º Desloc.'},
    {c:'desp_p',t:'Desp. isolado',s:1},{c:'desl_p',t:'Desloc. isolado'}
  ];

  function render(){
    if(!EQ) return;
    const per=$('heqPer').value, dia=per==='dia';
    const rows=filtrar(), data=agrupa(rows);
    /* cartões */
    const nD=new Set(rows.map(r=>r.dt)).size;
    const L=stats(rows,'login'), D=stats(rows,'desp'), X=stats(rows,'desl');
    $('heqCds').innerHTML=`<div class="cgrp"><div class="cgrp-h"><b>Resumo do filtro</b><span>${nD} de ${ALL.length} dias · médias em minutos</span></div><div class="cards">${[
      cardHTML('Dias', nD, 'no filtro', 'var(--hi)', pct(nD,ALL.length)),
      cardHTML('Login média', fmt(L.media,1,' m'), 'meta ≤ '+META.login, colMin(L.media,META.login), (L.media/15)*100),
      cardHTML('Login meta', fmt(L.meta,0,'%'), L.nMeta+' de '+L.n+' dias', colPct(L.meta,80), L.meta),
      cardHTML('Desp. média', fmt(D.media,1,' m'), 'meta ≤ '+META.desp, colMin(D.media,META.desp), (D.media/20)*100),
      cardHTML('Desp. meta', fmt(D.meta,0,'%'), D.nMeta+' de '+D.n+' dias', colPct(D.meta,80), D.meta),
      cardHTML('Desloc. média', fmt(X.media,1,' m'), 'meta ≤ '+META.desl, colMin(X.media,META.desl), (X.media/35)*100),
      cardHTML('Desloc. meta', fmt(X.meta,0,'%'), X.nMeta+' de '+X.n+' dias', colPct(X.meta,80), X.meta),
      cardHTML('Desl. s/ pont.', fmt(X.zero,0,'%'), X.nZero+' dias > '+ZERO.desl+' m', 'var(--bad)', X.zero),
    ].join('')}</div></div>`;
    /* gráfico (ordem cronológica) */
    const ch=[...data].sort((a,b)=>String(a.k).localeCompare(String(b.k)));
    $('heqCsub').textContent='Minutos por '+(dia?'dia':(per==='sem'?'semana (média)':'mês (média)'))+' · '+ch.length+' pontos · metas: login ≤ '+META.login+', desp ≤ '+META.desp+', desloc ≤ '+META.desl;
    svgChart('heqCh',ch.map(g=>g.lbl),[
      {n:'1º Login',c:PAL.login,data:ch.map(g=>g.login)},
      {n:'1º Despacho',c:PAL.desp,data:ch.map(g=>g.desp)},
      {n:'1º Deslocamento',c:PAL.desl,data:ch.map(g=>g.desl)},
    ],{dec:dia?0:1,lblDens:dia?14:10,refs:[{v:META.desl,c:'#c62828',l:'meta desloc '+META.desl}]});
    /* tabela */
    const cols=COLS.filter(x=>dia?x.c!=='dias':['dt','dias','login','desp','desl','desp_p','desl_p'].includes(x.c));
    $('heqTh').innerHTML=cols.map(x=>`<th data-c="${x.c}"${x.s?' class="sep"':''}${sC===x.c?` data-a="${sD===1?' ↑':' ↓'}"`:''}>${x.t}</th>`).join('');
    $('heqTh').querySelectorAll('th').forEach(th=>th.onclick=()=>{const c=th.dataset.c;sD=(sC===c)?-sD:(c==='dt'?-1:1);sC=c;render();});
    data.forEach(r=>{r.dsem=dia?DSEM[new Date(r.dt+'T12:00:00').getDay()]:'';});
    const srt=[...data].sort((a,b)=>{const c=sC==='dsem'?'dt':(cols.some(x=>x.c===sC)?sC:'dt');let x=a[c],y=b[c];
      if(x==null)x=sD>0?Infinity:-Infinity;if(y==null)y=sD>0?Infinity:-Infinity;
      return typeof x==='string'?sD*x.localeCompare(y):sD*(x-y);});
    const d=dia?0:1;
    const cel={
      dt:r=>`<td class="l"><b>${esc(dia?r.dtd:r.lbl)}</b>${r.hoje?' <span class="bdg" style="color:#b26a00">hoje</span>':''}</td>`,
      dsem:r=>`<td style="color:var(--muted)">${r.dsem}</td>`,
      turno:r=>`<td>${esc(r.turno||'—')}</td>`, faixa:r=>`<td>${esc(r.faixa||'—')}</td>`,
      tipo:r=>`<td>${esc(r.tipo||'—')}</td>`, tipo_eq:r=>`<td style="font-size:.6rem;color:var(--muted)">${esc(r.tipo_eq||'—')}</td>`,
      dias:r=>`<td style="color:var(--muted)">${r.dias}</td>`,
      login:r=>`<td class="sep">${pill(r.login,clsLogin(r.login),d)}</td>`,
      desp:r=>`<td>${pill(r.desp,clsDesp(r.desp),d)}</td>`,
      desl:r=>`<td>${pill(r.desl,clsDesl(r.desl),d)}</td>`,
      desp_p:r=>`<td class="sep">${pill(r.desp_p,clsIsolado(r.desp_p,'desp_p'),d)}</td>`,
      desl_p:r=>`<td>${pill(r.desl_p,clsIsolado(r.desl_p,'desl_p'),d)}</td>`,
    };
    $('heqTb').innerHTML=srt.length?srt.map(r=>`<tr${r.hoje?' class="hoje"':''}>${cols.map(x=>cel[x.c](r)).join('')}</tr>`).join('')
      :`<tr><td colspan="${cols.length}" class="heq-empty">Nenhum dia no filtro selecionado</td></tr>`;
    const f0=ALL[0], f1=ALL[ALL.length-1];
    $('heqSub').textContent=[f0&&f0.base, f0&&('Turno '+f0.turno), f0&&f0.tipo, f0&&f0.emp].filter(Boolean).join(' · ')+
      (ALL.length?' · histórico de '+f0.dtd+' a '+f1.dtd+' · '+ALL.length+' dias':'');
  }

  function preencheDatas(){
    const ds=ALL.map(r=>r.dt);
    ['heqI','heqF'].forEach((id,i)=>{const s=$(id);
      s.innerHTML=ds.map(d=>`<option value="${d}">${esc((ALL.find(r=>r.dt===d)||{}).dtd||d)}</option>`).join('');
      s.value=ds.length?ds[i===0?0:ds.length-1]:'';});
    $('heqQk').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.d==='0'));
  }

  window.abrirHistoricoEquipe=function(eq){
    EQ=eq; ALL=linhasEquipe(eq); sC='dt'; sD=-1;
    $('heqEq').textContent=eq;
    $('heqSit').value='todos'; $('heqPer').value='dia';
    preencheDatas();
    $('heqOv').classList.add('on'); document.body.style.overflow='hidden';
    if(!ALL.length){$('heqCds').innerHTML='';$('heqCh').innerHTML='';$('heqTh').innerHTML='';
      $('heqTb').innerHTML='<tr><td class="heq-empty">Esta equipe ainda não tem registros no histórico.</td></tr>';
      $('heqSub').textContent='';return;}
    requestAnimationFrame(render);
  };
  function fechar(){$('heqOv').classList.remove('on');document.body.style.overflow='';EQ=null;}

  /* atalhos de período */
  $('heqQk').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!ALL.length)return;
    $('heqQk').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
    const n=+b.dataset.d, fim=ALL[ALL.length-1].dt;
    let ini=ALL[0].dt;
    if(n>0){const d=new Date(fim+'T12:00:00');d.setDate(d.getDate()-(n-1));const lim=d.toISOString().slice(0,10);
      ini=(ALL.find(r=>r.dt>=lim)||ALL[ALL.length-1]).dt;}
    $('heqI').value=ini;$('heqF').value=fim;render();});
  ['heqI','heqF'].forEach(id=>$(id).addEventListener('change',()=>{
    $('heqQk').querySelectorAll('button').forEach(x=>x.classList.remove('on'));
    if($('heqI').value>$('heqF').value){const t=$('heqI').value;$('heqI').value=$('heqF').value;$('heqF').value=t;}
    render();}));
  ['heqPer','heqSit'].forEach(id=>$(id).addEventListener('change',render));
  $('heqX').addEventListener('click',fechar);
  $('heqOv').addEventListener('click',e=>{if(e.target.id==='heqOv')fechar();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&EQ)fechar();});
  let rz;window.addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(EQ)render();},180);});

  /* exportar CSV (separador ; para abrir direto no Excel pt-BR) */
  $('heqCsv').addEventListener('click',()=>{
    if(!EQ) return;
    const per=$('heqPer').value, data=agrupa(filtrar()).sort((a,b)=>String(a.k).localeCompare(String(b.k)));
    const n=v=>v==null?'':String(Math.round(v*10)/10).replace('.',',');
    const head=per==='dia'?['Equipe','Data','Dia','Turno','Faixa','Veículo','Tipo','1º Login','1º Despacho','1º Desloc.','Desp. isolado','Desloc. isolado','Observação']
                          :['Equipe','Período','Dias','1º Login (média)','1º Despacho (média)','1º Desloc. (média)','Desp. isolado (média)','Desloc. isolado (média)'];
    const lines=data.map(r=>per==='dia'
      ?[EQ,r.dtd,DSEM[new Date(r.dt+'T12:00:00').getDay()],r.turno,r.faixa,r.tipo,r.tipo_eq,n(r.login),n(r.desp),n(r.desl),n(r.desp_p),n(r.desl_p),r.hoje?'dia atual (parcial)':'']
      :[EQ,r.lbl,r.dias,n(r.login),n(r.desp),n(r.desl),n(r.desp_p),n(r.desl_p)]);
    const csv='﻿'+[head].concat(lines).map(l=>l.map(v=>{v=String(v==null?'':v);return /[;"\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}).join(';')).join('\r\n');
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
    a.download='historico_'+EQ+'_'+$('heqI').value+'_a_'+$('heqF').value+'.csv';document.body.appendChild(a);a.click();
    setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);
  });

  /* clique na equipe — aba Dia */
  $('p1tb').addEventListener('click',e=>{const td=e.target.closest('td');if(!td||td.cellIndex!==0)return;
    const eq=td.childNodes[0]&&td.childNodes[0].textContent.trim();if(eq)abrirHistoricoEquipe(eq);});
  /* clique na equipe — aba Histórico (tabela por Equipe ou Equipe × Período) */
  $('p2tb').addEventListener('click',e=>{const td=e.target.closest('td.eqlink');if(!td)return;
    abrirHistoricoEquipe(td.dataset.eq);});
  function marcaP2(){const modo=$('p2grp').value;if(modo==='per')return;
    $('p2tb').querySelectorAll('tr').forEach(tr=>{const td=tr.cells[0];if(!td||td.classList.contains('eqlink'))return;
      const eq=td.textContent.split(' · ')[0].trim();if(!eq)return;td.classList.add('eqlink');td.dataset.eq=eq;td.title='Ver histórico diário de '+eq;});}
  new MutationObserver(marcaP2).observe($('p2tb'),{childList:true});
  marcaP2();
  $('p1tb').title='Clique no código da equipe para ver o histórico diário';
})();
