
'use strict';
/* ============================================================
   1. CONFIG
   ============================================================ */
const COL = {
  numero:'Número', nt:'NT', estado:'Estado', dataInicio:'Data Início', dataFim:'Data Fim',
  dataPrev:'Data Prev Atendimento', duracao:'Duração', polo:'Polo', sucursal:'Sucursal',
  causa:'Causa', nCliente:'Nº Cliente', equipe:'Equipe Atribuída', equipeDesl:'Equipe Desl.',
  tipo:'Tipo', processo:'Processo', nomeMes:'Nome do Mês', mes:'Mês', ano:'Ano',
  areaRisco:'Área Risco', prioridade:'Prioridade', tipoReclamacao:'Tipo Reclamação',
  avisos:'Avisos', observacao:'Observação', cliAf3min:'Cli Af 3 min', al:'AL', pontoEletrico:'Ponto Elétrico',
  turnoHoraFim:'Turno hora fim', viatura:'Viatura ', tipoInstalacao:'Tipo de Instalação',
  comEquipe:'COM EQUIPE/SEM EQUIPE', ordem2Obs:'Ordem 2 OBS', concat:'CONCAT',
  dt:'DT', causasOrdem2:'CAUSAS ORDEM 2', equipeOrdem2:'Equipe Ordem2',
  processoOrdem2:'Processo Ordem2', viaturaOrdem2:'Viatura Ordem2',
  convergencia:'CONVERGENCIA'
};
const PRINCIPAL_SCHEMA_VERSION = 11;
const CALLBACK_FLOW_SCHEMA_VERSION = 2;
function normalizeHeaderKey(v){
  // Memorizado: é chamado milhões de vezes ao processar a base de avisos.
  const cache=normalizeHeaderKey.__cache||(normalizeHeaderKey.__cache=new Map());
  const text=String(v==null?'':v);
  let out=cache.get(text);
  if(out!==undefined)return out;
  out=text
    .normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .toUpperCase().replace(/N[º°]/g,'N').replace(/[^A-Z0-9]/g,'');
  if(cache.size>20000)cache.clear();
  cache.set(text,out);
  return out;
}
/* A base principal já foi recebida com pequenas variações de cabeçalho
   (ponto final, acento, espaço no fim e nomes mais descritivos). Mantemos
   internamente os nomes históricos usados pela plataforma, mas aceitamos
   essas variações na importação e também ao restaurar uma carga já salva. */
const PRINCIPAL_FIELD_ALIASES = [
  [COL.numero, ['Numero','Número da Incidência','Numero da Incidencia','Nº Incidência','N° Incidência','Incidência','Incidencia']],
  [COL.nt, ['N.T.','Numero NT','Número NT','Nível de Tensão','Nivel de Tensao','Nivel Tensao']],
  [COL.convergencia, ['Convergência','Convergencia','CONVERGÊNCIA']],
  [COL.estado, ['Status','Situação','Situacao','Estado da Incidência','Estado da Incidencia']],
  [COL.dataInicio, ['Data Inicio','Data/Hora Início','Data Hora Início','Data Hora Inicio','Data de Início','Data de Inicio','Abertura','Data Abertura']],
  [COL.dataFim, ['Data Fim ','Data/Hora Fim','Data Hora Fim','Data de Fim','Data Encerramento','Encerramento','Data Conclusão','Data Conclusao']],
  [COL.dataPrev, ['Data Prev. Atendimento','Data Prevista Atendimento','Data/Hora Prev Atendimento','Previsão Atendimento','Previsao Atendimento']],
  [COL.duracao, ['Duracao','Tempo de Duração','Tempo de Duracao']],
  [COL.polo, ['Pólo']],
  [COL.sucursal, ['Regional','Unidade','Agência','Agencia']],
  [COL.causa, ['Causa Atual','Causa da Incidência','Causa da Incidencia','Diagnóstico','Diagnostico']],
  [COL.nCliente, ['N° Cliente','Nº do Cliente','N° do Cliente','Numero Cliente','Número Cliente','Número do Cliente','Numero do Cliente','Cliente','Código Cliente','Codigo Cliente']],
  [COL.equipe, ['Equipe Atribuida','Equipe Atrib.','Equipe Designada']],
  [COL.equipeDesl, ['Equipe Desl','Equipe Deslocada','Equipe de Deslocamento','Equipe Desloc.','Equipe Executora']],
  [COL.comEquipe, ['Com Equipe/Sem Equipe','COM EQUIPE / SEM EQUIPE','Com Equipe','Equipe?','Possui Equipe']],
  [COL.ordem2Obs, ['Ordem 2 Obs','ORDEM 2 OBS','Ordem2 OBS','Ordem 2?','O2 OBS']],
  [COL.dt, ['D.T.','Indicador DT','Flag DT']],
  [COL.causasOrdem2, ['Causas Ordem 2','Causa Ordem 2','CAUSAS ORDEM2','Causa Ordem2']],
  [COL.equipeOrdem2, ['Equipe Ordem 2','EQUIPE ORDEM2','Equipe O2']],
  [COL.processoOrdem2, ['Processo Ordem 2','PROCESSO ORDEM2','Processo O2']],
  [COL.viaturaOrdem2, ['Viatura Ordem 2','VIATURA ORDEM2','Viatura O2']],
  [COL.tipo, ['Tipo Incidência','Tipo Incidencia']],
  [COL.processo, ['Processo Operacional','Macroprocesso']],
  [COL.nomeMes, ['Nome do Mes','Mês Nome','Mes Nome']],
  [COL.mes, ['Mes','Mês Referência','Mes Referencia']],
  [COL.ano, ['Ano Referência','Ano Referencia']],
  [COL.areaRisco, ['Area Risco','Área de Risco','Area de Risco']],
  [COL.prioridade, ['Prioridade Atendimento']],
  [COL.tipoReclamacao, ['Tipo Reclamação ','Tipo Reclamacao','Tipo de Reclamação','Tipo de Reclamacao']],
  [COL.avisos, ['Aviso']],
  [COL.observacao, ['Observacao','Observações','Observacoes']],
  [COL.cliAf3min, ['Cli Af 3 Min','CLI AF 3MIN','Clts > 3 min','CLTS > 3 MIN','Clts>3min','Cliente Afetado 3 min','Clientes Afetados 3 min']],
  [COL.al, ['A.L.']],
  [COL.pontoEletrico, ['Ponto Eletrico','Ponto Elétrico ']],
  [COL.turnoHoraFim, ['Turno Hora Fim','Turno hora fim ','Turno H. Fim','Turno do Encerramento']],
  [COL.viatura, ['Viatura','Nº Viatura','N° Viatura','Numero Viatura','Número Viatura']],
  [COL.tipoInstalacao, ['Tipo Instalação','Tipo Instalacao','Tipo de Instalacao','Tipo Ligação','Tipo Ligacao','Tipo de Ligação','Tipo de Ligacao']],
  [COL.concat, ['Concat','Chave CONCAT','Chave Concat']]
];
function principalColumnSourceMap(keys){
  const originals=[...new Set((keys||[]).filter(k=>k!=null&&String(k).trim()!==''))];
  const byNormalized=new Map();
  originals.forEach(k=>{
    const nk=normalizeHeaderKey(k);
    if(nk&&!byNormalized.has(nk))byNormalized.set(nk,k);
  });
  const result=new Map();
  for(const [target,aliases] of PRINCIPAL_FIELD_ALIASES){
    for(const candidate of [target,...aliases]){
      const source=byNormalized.get(normalizeHeaderKey(candidate));
      if(source!=null){result.set(target,source);break}
    }
  }
  /* Segunda camada de reconhecimento: cobre cabeçalhos descritivos novos sem
     depender da posição da coluna. As regras são deliberadamente específicas
     para não confundir, por exemplo, Número da Incidência com Nº do Cliente. */
  const normalizedOriginals=originals.map(source=>({source,key:normalizeHeaderKey(source)}));
  const findByRule=(target,predicate)=>{
    if(result.has(target))return;
    const hit=normalizedOriginals.find(item=>item.key&&predicate(item.key));
    if(hit)result.set(target,hit.source);
  };
  findByRule(COL.numero,k=>(k==='NUMERO'||k==='NUMEROINCIDENCIA'||k==='NUMERODAOCORRENCIA'||k==='IDINCIDENCIA'||k==='IDOCORRENCIA')&&!k.includes('CLIENTE'));
  findByRule(COL.nCliente,k=>(k.includes('CLIENTE')&&(k.includes('NUMERO')||k.startsWith('NCLIENTE')||k.includes('CODIGO')))&&!k.includes('NOME'));
  findByRule(COL.dataInicio,k=>k.includes('DATA')&&(k.includes('INICIO')||k.includes('ABERTURA')));
  findByRule(COL.dataFim,k=>k.includes('DATA')&&(k.includes('FIM')||k.includes('ENCERR')||k.includes('CONCLUSAO')||k.includes('FECHAMENTO')));
  findByRule(COL.equipeDesl,k=>k.includes('EQUIPE')&&(k.includes('DESL')||k.includes('DESLOC')||k.includes('EXECUT')));
  findByRule(COL.comEquipe,k=>k.includes('EQUIPE')&&k.includes('COM')&&k.includes('SEM'));
  findByRule(COL.causa,k=>(k.startsWith('CAUSA')||k.startsWith('DIAGNOSTICO'))&&!k.includes('ORDEM2'));
  findByRule(COL.processo,k=>k.includes('PROCESSO')&&!k.includes('ORDEM2'));
  findByRule(COL.ordem2Obs,k=>k==='ORDEM2OBS'||k==='O2OBS');
  findByRule(COL.dt,k=>k==='DT'||k==='INDICADORDT'||k==='FLAGDT');
  findByRule(COL.causasOrdem2,k=>k==='CAUSASORDEM2'||k==='CAUSAORDEM2');
  findByRule(COL.equipeOrdem2,k=>k==='EQUIPEORDEM2'||k==='EQUIPEO2');
  findByRule(COL.processoOrdem2,k=>k==='PROCESSOORDEM2'||k==='PROCESSOO2');
  findByRule(COL.viaturaOrdem2,k=>k==='VIATURAORDEM2'||k==='VIATURAO2');
  return result;
}
function normalizePrincipalRows(rows){
  const keys=new Set();
  for(const row of (rows||[]).slice(0,200)){
    Object.keys(row||{}).forEach(k=>{if(!k.startsWith('__'))keys.add(k)});
  }
  const mapping=principalColumnSourceMap([...keys]);
  let copied=0;
  for(const row of rows||[]){
    for(const [target,source] of mapping){
      if(source===target)continue;
      const sourceValue=row[source];
      if(sourceValue!=null&&String(sourceValue).trim()!=='' &&
         (row[target]==null||String(row[target]).trim()==='')){
        row[target]=sourceValue;
        copied++;
      }
    }
  }
  return {mapping,copied};
}
function principalHeaderScore(row){
  const mapping=principalColumnSourceMap(row||[]);
  let score=0;
  if(mapping.has(COL.numero))score+=2;
  if(mapping.has(COL.nCliente))score+=2;
  if(mapping.has(COL.dataInicio))score+=1;
  if(mapping.has(COL.dataFim))score+=2;
  if(mapping.has(COL.equipeDesl))score+=2;
  if(mapping.has(COL.comEquipe))score+=2;
  if(mapping.has(COL.causa))score+=1;
  if(mapping.has(COL.processo))score+=1;
  if(mapping.has(COL.causasOrdem2))score+=2;
  if(mapping.has(COL.ordem2Obs))score+=2;
  if(mapping.has(COL.dt))score+=2;
  if(mapping.has(COL.equipeOrdem2))score+=1;
  if(mapping.has(COL.processoOrdem2))score+=1;
  if(mapping.has(COL.viaturaOrdem2))score+=1;
  return score;
}
/* Colunas da aba BUSCA EXECUÇÃO (opcional) — cruzada com Consulta
   Incidência pela coluna CONCAT para trazer a Observação Eorder. */
const COLBE = { concat:'CONCAT', obsEorder:'Observações Eorder' };
/* Colunas da BASE DE REINCIDÊNCIA (planilha de referência, só p/ Parâmetro
   "Reincidência Conexão"). Estrutura mais enxuta que a base principal —
   cada linha já É uma reincidência, pronta, sem precisar recalcular. */
const COL2 = {
  numero:'Número', nCliente:'Nº Cliente', dataInicio:'Data Início', dataFim:'Data Fim', causa:'Causa',
  equipe:'Equipe', reincidencias:'Reincidências', numeroRein:'Número Rein', numeroRein2:'Número Rein.2',
  mes:'Mês', sucursal:'Sucursal', estado:'Estado', processo:'Processo'
};
function reincidenciaColumnSourceMap(keys){
  const originals=[...new Set((keys||[]).filter(key=>hasValidValue(key)))];
  const byNormalized=new Map(originals.map(key=>[normalizeHeaderKey(key),key]));
  const aliases=[
    [COL2.numero,['Numero','Número da Incidência','Numero da Incidencia','Nº Incidência','N Incidencia']],
    [COL2.nCliente,['N° Cliente','N Cliente','Número Cliente','Numero Cliente','Número do Cliente','Numero do Cliente']],
    [COL2.dataInicio,['Data Inicio','Início','Inicio']],
    [COL2.dataFim,['Data Fim','Fim','Data Encerramento']],
    [COL2.causa,['Descrição da Causa','Descricao da Causa']],
    [COL2.equipe,['Equipe Geradora','Equipe Responsável','Equipe Responsavel']],
    [COL2.reincidencias,['Reincidência','Reincidencia','Qtd Reincidências','Qtd Reincidencias','Quantidade Reincidências']],
    [COL2.numeroRein,['Número Rein.','Numero Rein','Número Reincidente','Numero Reincidente','Nova Incidência','Nova Incidencia']],
    [COL2.numeroRein2,['Numero Rein.2','Número Rein 2','Numero Rein 2']],
    [COL2.mes,['Mes']],
    [COL2.sucursal,[]],
    [COL2.estado,[]],
    [COL2.processo,[]]
  ];
  const map=new Map();
  for(const [canonical,list] of aliases){
    const found=[canonical,...list].map(normalizeHeaderKey).map(key=>byNormalized.get(key)).find(Boolean);
    if(found)map.set(canonical,found);
  }
  return map;
}
function reincidenciaHeaderInfo(row){
  const mapping=reincidenciaColumnSourceMap(row||[]);let score=0;
  if(mapping.has(COL2.numero))score+=2;
  if(mapping.has(COL2.nCliente))score+=2;
  if(mapping.has(COL2.dataFim))score+=2;
  if(mapping.has(COL2.equipe))score+=1;
  if(mapping.has(COL2.reincidencias))score+=4;
  if(mapping.has(COL2.numeroRein))score+=4;
  if(mapping.has(COL2.numeroRein2))score+=1;
  return {
    mapping,score,
    signature:mapping.has(COL2.reincidencias)&&(mapping.has(COL2.numeroRein)||mapping.has(COL2.numeroRein2))
  };
}
function normalizeReincidenciaRows(rows){
  if(!rows.length)return {rows,mapping:new Map()};
  const keys=[...new Set(rows.flatMap(row=>Object.keys(row||{})))];
  const mapping=reincidenciaColumnSourceMap(keys);
  return {
    mapping,
    rows:rows.map(row=>{
      const normalized={...row};
      for(const [canonical,source] of mapping)normalized[canonical]=row[source];
      return normalized;
    })
  };
}
/* Fiscalização Reincidente — planilha preenchida pelos supervisores.
   O vínculo analítico é feito somente pelo Número do Cliente. O número
   da incidência permanece como informação de auditoria e detalhamento. */
const COLF = {
  id:'ID', supervisor:'Nome do Supervisor', data:'Data', cliente:'Número do cliente',
  incidencia:'Número da incidência', tipoLigacao:'Tipo de Ligação',
  confirmado:'Atendimento fiscalização é de fato reincidente?',
  normalizado:'O cliente no ato da fiscalização estava normalizado?',
  observacao:'O que foi mal feito no atendimento anterior que fez o cliente reclamar de novo?'
};
const COLV = {
  numero:'Número', nomeCliente:'Nome Cliente', telefone1:'Telefone 1', telefone2:'Telefone 2',
  nt:'NT', estado:'Estado', dataInicio:'Data Início', dataFim:'Data Fim', polo:'Polo',
  sucursal:'Sucursal', causa:'Causa', cliAf3min:'Cli Af 3 min', conjunto:'Conjunto',
  avisos:'Avisos', nCliente:'Nº Cliente', tipoReclamacao:'Tipo Reclamação',
  equipeDesl:'Equipe Desl.', observacao:'Observação', processo:'Processo'
};
const COLCB = {
  numero:'Número', estado:'Estado', data:'Data', dataPrevisao:'Data Previsão',
  duracao:'Duração', tipo:'Tipo', sucursal:'Sucursal', pontoEletrico:'Ponto Elétrico',
  alimentador:'Alimentador', nivelTensao:'Nivel de Tensão', prioridade:'Prioridade',
  avisos:'Nº Avisos', cliAfAtual:'Cli Af Atual', cliAf24:'Cli Af. > 24hs Atual',
  cliNorm3:'Cli Norm < 3 Min', cliAf3:'Cli Af > 3 min', equipe:'Equipe',
  statusExecucao:'Status Execução', tipoReclamacao:'Tipo Reclamação', causa:'Causa',
  callback:'Callback', observacao:'Observação'
};
const COLAV = {
  numero:'Número', nCliente:'Nº Cliente', nomeCliente:'Nome Cliente',
  telefone1:'Telefone 1', telefone2:'Telefone 2', numeroAviso:'NúmeroAviso'
};
/* extracao_avisos_geonline é a fonte cadastral única da plataforma.
   Ela alimenta, sem cópia persistida, tanto a Validação Pós-Atendimento
   quanto o Callback Contingência. */
function avisosGeonlineColumnSourceMap(keys){
  const originals=[...new Set((keys||[]).filter(k=>k!=null&&String(k).trim()!==''))];
  const byNormalized=new Map(originals.map(k=>[normalizeHeaderKey(k),k]));
  const aliases=[
    [COLAV.numero,['Número da Incidência','Numero da Incidencia','Nº Incidência','N Incidencia','Incidência','Incidencia']],
    [COLAV.numeroAviso,['Número Aviso','Numero Aviso','Nº Aviso','N Aviso','NumeroAviso']],
    [COLAV.nCliente,['Número Cliente','Numero Cliente','Nº do Cliente','Codigo Cliente','Código Cliente','Cliente']],
    [COLAV.nomeCliente,['Nome do Cliente','Cliente Nome','Nome']],
    [COLAV.telefone1,['Telefone','Telefone Principal','Telefone1','Tel 1','Tel1','Fone 1','Celular 1','WhatsApp 1']],
    [COLAV.telefone2,['Telefone Secundário','Telefone Secundario','Telefone2','Tel 2','Tel2','Fone 2','Celular 2','WhatsApp 2']],
    [COLV.dataInicio,['Data Inicio','Data de Início','Data de Inicio','Data Abertura','Data da Incidência','Data da Incidencia','Abertura']],
    [COLV.dataFim,['Data de Fim','Data Encerramento','Data de Encerramento','Data Fechamento','Fim']],
    [COLV.equipeDesl,['Equipe Desl','Equipe Deslocada','Equipe']],
    [COLV.tipoReclamacao,['Tipo de Reclamação','Tipo de Reclamacao']],
    [COLV.cliAf3min,['Cli Af > 3 min','Cli Af 3 Min','Clientes Afetados']],
    [COLV.observacao,['Observacao','Observações','Observacoes']],
    [COLV.processo,['Processo Operacional']]
  ];
  const map=new Map();
  for(const [target,names] of aliases){
    for(const name of [target,...names]){
      const source=byNormalized.get(normalizeHeaderKey(name));
      if(source!=null){map.set(target,source);break}
    }
  }
  return map;
}
function normalizeAvisosGeonlineRows(rows){
  const keys=new Set();
  for(const row of (rows||[]).slice(0,250))Object.keys(row||{}).forEach(k=>keys.add(k));
  const mapping=avisosGeonlineColumnSourceMap([...keys]);
  for(const row of rows||[]){
    for(const [target,source] of mapping){
      if(source!==target&&(row[target]==null||String(row[target]).trim()===''))row[target]=row[source];
    }
    for(const idField of [COLAV.numero,COLAV.numeroAviso,COLAV.nCliente]){
      if(row[idField]!=null)row[idField]=String(row[idField]).trim().replace(/[.,]0+$/,'');
    }
  }
  return mapping;
}
function callbackAvisoValue(row,aliases){
  if(!row)return null;
  // O mapa de cabeçalhos de cada linha fica guardado e só é refeito quando a
  // linha ganha ou perde colunas. Antes ele era montado a cada chamada, o que
  // travava a página com a base de avisos grande.
  const keys=Object.keys(row);
  const store=callbackAvisoValue.__maps||(callbackAvisoValue.__maps=new WeakMap());
  let cached=typeof row==='object'?store.get(row):null;
  if(!cached||cached.count!==keys.length){
    cached={count:keys.length,map:new Map(keys.map(k=>[normalizeHeaderKey(k),k]))};
    if(typeof row==='object')store.set(row,cached);
  }
  const byNormalized=cached.map;
  for(const alias of aliases){
    const source=byNormalized.get(normalizeHeaderKey(alias));
    if(source!=null&&hasValidValue(row[source]))return row[source];
  }
  return null;
}
function callbackAvisoHeaderScore(row,sheetName,fileName){
  const mapping=avisosGeonlineColumnSourceMap(row||[]);
  let score=0;
  if(mapping.has(COLAV.numero))score+=4;
  if(mapping.has(COLAV.numeroAviso))score+=2;
  if(mapping.has(COLAV.nCliente))score+=2;
  if(mapping.has(COLAV.nomeCliente))score+=1;
  if(mapping.has(COLAV.telefone1))score+=4;
  if(mapping.has(COLAV.telefone2))score+=1;
  if(mapping.has(COLV.dataInicio)||mapping.has(COLV.dataFim))score+=1;
  const sourceName=normalizeHeaderKey(`${sheetName||''} ${fileName||''}`);
  if(sourceName.includes('EXTRACAOAVISOSGEONLINE')||sourceName.includes('VALIDACAOPOSATENDIMENTO'))score+=6;
  else if(sourceName.includes('AVISO'))score+=2;
  return score;
}
function callbackColumnSourceMap(keys){
  const originals=[...new Set((keys||[]).filter(k=>k!=null&&String(k).trim()!==''))];
  const byNormalized=new Map(originals.map(k=>[normalizeHeaderKey(k),k]));
  const aliases=[
    [COLCB.numero,['Número da Incidência','Numero da Incidencia','Incidência','Incidencia']],
    [COLCB.estado,['Status','Situação','Situacao']],
    [COLCB.data,['Data Início','Data Inicio','Abertura']],
    [COLCB.dataPrevisao,['Data Previsao','Previsão','Previsao']],
    [COLCB.duracao,['Duracao','ACTIVO','Ativo']],
    [COLCB.nivelTensao,['Nível de Tensão','Nivel Tensao','NT']],
    [COLCB.avisos,['N Avisos','Nº Avisos ','Avisos']],
    [COLCB.cliAfAtual,['Clts Atual','CLI AF ATUAL','Clientes Afetados Atual']],
    [COLCB.statusExecucao,['Status Execucao','Status da Execução','Status da Execucao']],
    [COLCB.equipe,['Equipe Atribuída','Equipe Atribuida']],
    [COLCB.callback,['Resultado Callback']],
    [COLCB.observacao,['Observacao','Observações','Observacoes']]
  ];
  const map=new Map();
  for(const [target,names] of aliases){
    for(const name of [target,...names]){
      const source=byNormalized.get(normalizeHeaderKey(name));
      if(source!=null){map.set(target,source);break}
    }
  }
  return map;
}
function normalizeCallbackRows(rows){
  const keys=new Set();
  for(const row of (rows||[]).slice(0,100))Object.keys(row||{}).forEach(k=>keys.add(k));
  const mapping=callbackColumnSourceMap([...keys]);
  for(const row of rows||[]){
    for(const [target,source] of mapping){
      if(source!==target&&(row[target]==null||String(row[target]).trim()===''))row[target]=row[source];
    }
  }
  return mapping;
}
/* Duas listas de causas permitidas para reincidência, selecionáveis
   pelo filtro "Parâmetro":
   - GERAL: lista ampla, sem atendimento remoto (40 causas).
   - CONEXÃO: lista mais restrita (14 causas), encontrada na base de
     referência da Operacao — só defeitos de conexão/medição. */
const CAUSAS_PERMITIDAS_GERAL = new Set([
  'ANIMAIS','ÁRVORE TOMBADA','BORNE FUNDIDO','CALAMIDADE PUBLICA','CAUSA','CONDUTOR PARTIDO',
  'CONDUTOR TRANÇADO','CS COM MAL CONTATO','CS QUEIMADO','DEF EM CONEXAO MED RAMAL CONCÊNTRICO',
  'DEF INT COM CORREÇÃO COELCE','DEFEITO EM CHAVE FUSIVEL','DEFEITO EM CONCENTRADOR - REDE DAT',
  'DEFEITO EM CONEXAO','DEFEITO EM CONEXAO DE MEDIDOR','DEFEITO EM CONEXAO RAMAL CONCENTRICO',
  'DEFEITO EM CONEXAO RAMAL CONVECIONAL','DEFEITO EM MEDIÇÃO SELADA','DEFEITO EM MEDIDOR',
  'DEFEITO EM MEDIDOR RAMAL CONCÊNTRICO','DEFEITO EM RAMAL CONCÊNTRICO','DEFEITO EM RAMAL DE LIGAÇÃO',
  'DEFEITO EM TRANSFORMADOR','DEFEITO RAMAL DE LIGAÇÃO CABO AL','DEFEITO TEMPORÁRIO NÃO IDENTIFICADO',
  'DEGRADAÇÃO MATERIAL','DESCARGAS ATMOSFÉRICAS','DESLIGAMENTO EMERGENCIAL','DIA CRITICO INTERNO INT',
  'GALHO/FOLHA','JUMP PARTIDO','MEDIDOR QUEIMADO SUBSTITUÍDO','PADRAO QUEBRADO','PÁSSARO','PIPA',
  'POSTE ABALROADO','RAMAL DE LIGAÇÃO SUBSTITUÍDO','ROUBO','SOBRECARGA','VEGETAÇÃO'
]);
const CAUSAS_PERMITIDAS_CONEXAO = new Set([
  'DEFEITO EM CONEXAO RAMAL CONCENTRICO','DEFEITO EM CONEXAO DE MEDIDOR','DEFEITO EM CONEXAO',
  'CS COM MAL CONTATO','JUMP PARTIDO','RAMAL DE LIGAÇÃO SUBSTITUÍDO','DEFEITO EM MEDIDOR',
  'DEFEITO EM RAMAL DE LIGAÇÃO','DEFEITO EM CONCENTRADOR - REDE DAT','MEDIDOR QUEIMADO SUBSTITUÍDO',
  'BORNE FUNDIDO','DEFEITO EM MEDIÇÃO SELADA','DEFEITO EM CONEXAO RAMAL CONVECIONAL',
  'DEFEITO RAMAL DE LIGAÇÃO CABO AL'
]);
/* Classificação fornecida em AGRUPAMENTO DE CAUSAS REINCIDENTES.xlsx.
   Uma causa pode pertencer a mais de um grupo; por isso o mapa guarda Sets
   e a reincidência por grupo usa a interseção entre os grupos das causas. */
const CAUSE_GROUP_RELATIONS = [
  ['DEFEITO EM CONEXAO','RAMAL'],['DEFEITO EM CONEXAO RAMAL CONCENTRICO','RAMAL'],
  ['DEFEITO EM CONEXAO RAMAL CONVECIONAL','RAMAL'],['DEFEITO EM RAMAL CONCÊNTRICO','RAMAL'],
  ['DEFEITO EM RAMAL DE LIGAÇÃO','RAMAL'],['DEFEITO RAMAL DE LIGAÇÃO CABO AL','RAMAL'],
  ['RAMAL DE LIGAÇÃO SUBSTITUÍDO','RAMAL'],['DEFEITO EM CONEXAO RAMAL SUBTERRANEO','RAMAL'],
  ['CONDUTOR TRANÇADO','RAMAL'],['CONDUTOR PARTIDO','RAMAL'],['JUMP PARTIDO','RAMAL'],
  ['DEFEITO EM CONEXÃO','RAMAL'],['CS COM MAL CONTATO','RAMAL'],
  ['DEF EM CONEXAO MED RAMAL CONCÊNTRICO','RAMAL'],['DEFEITO EM CONEXAO','MEDIDOR'],
  ['DEFEITO EM CONEXÃO','MEDIDOR'],['BORNE FUNDIDO','MEDIDOR'],
  ['DEFEITO EM MEDIÇÃO SELADA','MEDIDOR'],['DEF EM CONEXAO MED RAMAL CONCÊNTRICO','MEDIDOR'],
  ['DEFEITO EM CONEXAO DE MEDIDOR','MEDIDOR'],['DEFEITO EM MEDIDOR RAMAL CONCÊNTRICO','MEDIDOR'],
  ['DEFEITO EM MEDIDOR','MEDIDOR'],['MEDIDOR QUEIMADO SUBSTITUÍDO','MEDIDOR'],
  ['VEGETAÇÃO','VEGETAÇÃO'],['GALHO/FOLHA','VEGETAÇÃO'],
  ['DEFEITO TEMPORÁRIO NÃO IDENTIFICADO','VEGETAÇÃO'],['ÁRVORE TOMBADA','VEGETAÇÃO'],
  ['ANIMAIS','ANIMAIS'],['PÁSSARO','ANIMAIS'],['TERCEIROS ACIDENTAL','TERCEIROS ACIDENTAL'],
  ['PIPA','PIPA'],['CORPO ESTRANHO','CORPO ESTRANHO'],
  ['DEF INT COM CORREÇÃO COELCE','DEF INT COM CORREÇÃO COELCE'],['CS QUEIMADO','CS QUEIMADO'],
  ['DESCARGAS ATMOSFÉRICAS','DESCARGAS ATMOSFÉRICAS'],['CONDUTOR BAMBO','CONDUTOR BAMBO'],
  ['DEGRADAÇÃO MATERIAL','DEGRADAÇÃO MATERIAL'],['DEFEITO EM TRANSFORMADOR','DEFEITO EM TRANSFORMADOR'],
  ['DEFEITO EM ISOLADOR','DEFEITO EM ISOLADOR'],
  ['DEFEITO EM CONCENTRADOR - REDE DAT','DEFEITO EM CONCENTRADOR - REDE DAT'],
  ['CONDUTOR SOLTO DO ISOLADOR','CONDUTOR SOLTO DO ISOLADOR'],['POSTE ABALROADO','POSTE ABALROADO'],
  ['DEFEITO NO DISJUNTOR NO TRAFO','DEFEITO NO DISJUNTOR NO TRAFO'],['PADRAO QUEBRADO','PADRAO QUEBRADO'],
  ['SOBRECARGA','SOBRECARGA']
];

const GC_CANONICAL_CAUSE_GROUP_RELATIONS=[
  ['DEFEITO EM CONEXAO','RAMAL'],
  ['DEFEITO EM CONEXAO RAMAL CONCENTRICO','RAMAL'],
  ['DEFEITO EM CONEXAO RAMAL CONVECIONAL','RAMAL'],
  ['DEFEITO EM RAMAL CONCÊNTRICO','RAMAL'],
  ['DEFEITO EM RAMAL DE LIGAÇÃO','RAMAL'],
  ['DEFEITO RAMAL DE LIGAÇÃO CABO AL','RAMAL'],
  ['RAMAL DE LIGAÇÃO SUBSTITUÍDO','RAMAL'],
  ['DEFEITO EM CONEXAO RAMAL SUBTERRANEO','RAMAL'],
  ['CONDUTOR TRANÇADO','RAMAL'],
  ['CONDUTOR PARTIDO','RAMAL'],
  ['JUMP PARTIDO','RAMAL'],
  ['DEFEITO EM CONEXÃO','RAMAL'],
  ['CS COM MAL CONTATO','RAMAL'],
  ['DEF EM CONEXAO MED RAMAL CONCÊNTRICO','RAMAL'],

  ['DEFEITO EM CONEXAO','MEDIDOR'],
  ['DEFEITO EM CONEXÃO','MEDIDOR'],
  ['BORNE FUNDIDO','MEDIDOR'],
  ['DEFEITO EM MEDIÇÃO SELADA','MEDIDOR'],
  ['DEF EM CONEXAO MED RAMAL CONCÊNTRICO','MEDIDOR'],
  ['DEFEITO EM CONEXAO DE MEDIDOR','MEDIDOR'],
  ['DEFEITO EM MEDIDOR RAMAL CONCÊNTRICO','MEDIDOR'],
  ['DEFEITO EM MEDIDOR','MEDIDOR'],
  ['MEDIDOR QUEIMADO SUBSTITUÍDO','MEDIDOR'],

  ['VEGETAÇÃO','VEGETAÇÃO'],
  ['GALHO/FOLHA','VEGETAÇÃO'],
  ['DEFEITO TEMPORÁRIO NÃO IDENTIFICADO','VEGETAÇÃO'],
  ['ÁRVORE TOMBADA','VEGETAÇÃO'],

  ['ANIMAIS','ANIMAIS'],
  ['PÁSSARO','ANIMAIS'],

  ['TERCEIROS ACIDENTAL','TERCEIROS ACIDENTAL'],
  ['PIPA','PIPA'],
  ['CORPO ESTRANHO','CORPO ESTRANHO'],
  ['DEF INT COM CORREÇÃO COELCE','DEF INT COM CORREÇÃO COELCE'],
  ['CS QUEIMADO','CS QUEIMADO'],
  ['DESCARGAS ATMOSFÉRICAS','DESCARGAS ATMOSFÉRICAS'],
  ['CONDUTOR BAMBO','CONDUTOR BAMBO'],
  ['DEGRADAÇÃO MATERIAL','DEGRADAÇÃO MATERIAL'],
  ['DEFEITO EM TRANSFORMADOR','DEFEITO EM TRANSFORMADOR'],
  ['DEFEITO EM ISOLADOR','DEFEITO EM ISOLADOR'],
  ['DEFEITO EM CONCENTRADOR - REDE DAT','DEFEITO EM CONCENTRADOR - REDE DAT'],
  ['CONDUTOR SOLTO DO ISOLADOR','CONDUTOR SOLTO DO ISOLADOR'],
  ['POSTE ABALROADO','POSTE ABALROADO'],
  ['DEFEITO NO DISJUNTOR NO TRAFO','DEFEITO NO DISJUNTOR NO TRAFO'],
  ['PADRAO QUEBRADO','PADRAO QUEBRADO'],
  ['SOBRECARGA','SOBRECARGA']
];

function gcCanonicalCauseGroupRelations(){
  const map=new Map();
  for(const [cause,group] of GC_CANONICAL_CAUSE_GROUP_RELATIONS){
    const key=normalizeHeaderKey(cause);
    if(!map.has(key))map.set(key,new Set());
    map.get(key).add(group);
  }
  return map;
}
const GC_CANONICAL_CAUSE_GROUP_MAP=gcCanonicalCauseGroupRelations();
let GC_HISTORICAL_UNMAPPED_CAUSES=new Set();

function gcRefreshHistoricalUnmappedCauses(){
  const canonical=new Set([...GC_CANONICAL_CAUSE_GROUP_MAP.keys()]);
  const unmapped=[];
  for(const cause of (S.distinct?.causas||[])){
    const text=String(cause||'').trim();
    const key=normalizeHeaderKey(text);
    if(!key||canonical.has(key))continue;
    unmapped.push(text);
  }
  S.historicalUnmappedCauses=[...new Set(unmapped)].sort((a,b)=>a.localeCompare(b,'pt-BR'));
  GC_HISTORICAL_UNMAPPED_CAUSES=new Set(S.historicalUnmappedCauses.map(normalizeHeaderKey));
}
const CAUSE_GROUP_MAP = (()=>{const map=new Map();for(const [cause,group] of CAUSE_GROUP_RELATIONS){const key=normalizeHeaderKey(cause);if(!map.has(key))map.set(key,new Set());map.get(key).add(group)}return map})();
const GROUP_REINCIDENCE_MAX_MS = 30*86400000;
let _groupRecurrenceCache={key:'',evaluations:[],events:[]};
function causeGroups(value){
  const key=normalizeHeaderKey(value);
  if(!key)return new Set();
  if(GC_CANONICAL_CAUSE_GROUP_MAP.has(key))return new Set(GC_CANONICAL_CAUSE_GROUP_MAP.get(key));
  if(GC_HISTORICAL_UNMAPPED_CAUSES.has(key))return new Set(['NÃO REINCIDENTE']);

  // Fallback apenas durante a inicialização, antes da lista histórica ser montada.
  const legacy=CAUSE_GROUP_MAP.get(key);
  if(legacy&&legacy.size)return new Set(legacy);
  return new Set();
}
function sharedCauseGroups(a,b){const ga=causeGroups(a),gb=causeGroups(b),shared=[];for(const group of ga)if(gb.has(group))shared.push(group);return shared}
function isGroupReincidenceEligible(row){return !!row&&isIndicatorRow(row)&&!isAtendimentoRemoto(row)&&isValidClientId(row[COL.nCliente])&&hasValidValue(row[COL.equipeDesl])&&causeGroups(row[COL.causa]).size>0}
function buildGroupRecurrenceEvaluations(sourceRows){
  const byClient=new Map(),evaluations=[];
  for(const row of sourceRows||[]){
    if(!isGroupReincidenceEligible(row))continue;
    const client=String(row[COL.nCliente]).trim();
    if(!byClient.has(client))byClient.set(client,[]);
    byClient.get(client).push(row);
  }

  for(const [client,rows] of byClient){
    rows.sort((a,b)=>(a.__dataFim-b.__dataFim)||String(a[COL.numero]||'').localeCompare(String(b[COL.numero]||'')));
    if(rows.length<2)continue;

    // A sequência mantém um "grupo efetivo".
    // Causas que pertencem a mais de um grupo são resolvidas pelo grupo que
    // já vinha ativo na sequência. Em uma quebra, a incidência atual passa
    // a ser a origem de uma nova sequência.
    let activeGroups=new Set(causeGroups(rows[0][COL.causa]));

    for(let i=1;i<rows.length;i++){
      const current=rows[i],previous=rows[i-1];
      const diffMs=current.__dataFim-previous.__dataFim;
      const diasDesdeAnterior=Math.floor(diffMs/86400000);
      const previousGroups=[...causeGroups(previous[COL.causa])];
      const currentGroups=[...causeGroups(current[COL.causa])];
      const activeBefore=[...activeGroups];

      const dentroJanela=diffMs>=0&&diffMs<=GROUP_REINCIDENCE_MAX_MS;
      const shared=activeBefore.filter(group=>currentGroups.includes(group));
      const mesmoGrupo=dentroJanela&&shared.length>0;
      const confirmada=mesmoGrupo;

      let previousEffectiveGroups;
      let currentEffectiveGroups;
      let motivo;

      if(confirmada){
        // O grupo compartilhado resolve causas ambíguas e passa a reger
        // a continuação da sequência.
        previousEffectiveGroups=[...shared];
        currentEffectiveGroups=[...shared];
        activeGroups=new Set(shared);
        motivo=`Continuidade do grupo: ${shared.join(' / ')}`;
      }else{
        previousEffectiveGroups=activeBefore.length?activeBefore:previousGroups;
        currentEffectiveGroups=[...currentGroups];
        activeGroups=new Set(currentGroups);

        if(!dentroJanela){
          motivo=`Fora da janela de 30 dias (${diasDesdeAnterior} dia(s)); nova sequência iniciada`;
        }else{
          motivo=`Quebra da sequência: ${previousEffectiveGroups.join(' / ')||'sem grupo'} x ${currentGroups.join(' / ')||'sem grupo'}`;
        }
      }

      evaluations.push({
        client,
        row:current,
        current,
        previous,
        previousRow:previous,
        previousGroups,
        currentGroups,
        previousEffectiveGroups,
        currentEffectiveGroups,
        groups:confirmada?[...shared]:[],
        group:confirmada?shared.join(' / '):'',
        diffMs,
        diasDesdeAnterior,
        dentroJanela,
        mesmoGrupo,
        confirmada,
        status:confirmada?'MESMO GRUPO':'NÃO CONFIRMADA',
        motivo,
        incGeradora:previous[COL.numero],
        equipeGeradora:previous[COL.equipeDesl],
        classificacao:confirmada?'REINCIDENTE':'NÃO CONFIRMADA'
      });
    }
  }
  return evaluations;
}

function buildGroupRecurrenceEvents(sourceRows){return buildGroupRecurrenceEvaluations(sourceRows).filter(item=>item.confirmada)}
function refreshGroupRecurrenceCache(){
  const key=[
    S.processedAt||'',
    S.baseCompleta.length,
    Object.keys(GC_INC_STATE||{}).length
  ].join('|');

  if(_groupRecurrenceCache.key!==key){
    // Usa o mesmo motor de memória paralela da página Correção.
    // Cada grupo mantém sua própria referência por 30 dias.
    // Ex.: G1,G2,G1,G2 => o 3º é reincidente de G1 e o 4º de G2.
    const parallel=gcBuildParallelGroupEvaluations(S.baseCompleta||[]);
    const evaluations=parallel.evaluations||[];
    _groupRecurrenceCache={
      key,
      evaluations,
      events:evaluations.filter(item=>item.confirmada),
      rowMeta:parallel.rowMeta,
      rowsByClient:parallel.rowsByClient
    };
  }
  return _groupRecurrenceCache;
}
function allGroupRecurrenceEvaluations(){return refreshGroupRecurrenceCache().evaluations}
function allGroupRecurrenceEvents(){return refreshGroupRecurrenceCache().events}
function getFilteredGroupEvaluations(){
  return allGroupRecurrenceEvaluations().filter(event=>
    matchesFilters(event.row) &&
    Number(event.row?.[COL.cliAf3min])===CLI_AF_3MIN_EXIGIDO
  );
}
function getFilteredGroupRecurrences(){
  return allGroupRecurrenceEvents().filter(event=>
    matchesFilters(event.row) &&
    Number(event.row?.[COL.cliAf3min])===CLI_AF_3MIN_EXIGIDO
  );
}
function recurrenceIndicatorLabel(value){
  const mode=value||(S.filters&&S.filters.parametro)||'conexao';
  if(mode==='conexao_grupo')return 'Reincidência Conexão por Grupo';
  if(mode==='grupo')return 'Reincidência por Grupo';
  if(mode==='geral')return 'Reincidência Geral';
  return 'Reincidência Conexão';
}
function isConnectionBasedIndicator(value){
  const mode=value||(S.filters&&S.filters.parametro)||'conexao';
  return mode==='conexao'||mode==='conexao_grupo';
}
function causasPermitidasAtivas(){
  return (S.filters && isConnectionBasedIndicator()) ? CAUSAS_PERMITIDAS_CONEXAO : CAUSAS_PERMITIDAS_GERAL;
}
const SENTINEL_VALUES = new Set(['---','--','-','N/D','ND','NULL','N/A','NA','[]','','0']);
function hasValidValue(v){
  if(v==null) return false;
  const s = String(v).trim();
  if(s==='') return false;
  if(SENTINEL_VALUES.has(s.toUpperCase())) return false;
  return true;
}
function isValidClientId(v){ return hasValidValue(v); }
const MESES_NOMES = ['','Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const CLASS_COLORS = {GERADORA:'#3457d5', REINCIDENTE:'#d97a29', 'NÃO ANALISADA':'#8a968f'};

/* ============================================================
   2. STATE
   ============================================================ */
function makeDefaultFilters(){
  return {
    anos:new Set([2026]), meses:new Set(), dateFrom:null, dateTo:null,
    polos:new Set(), equipes:new Set(), causas:new Set(), processos:new Set(), nts:new Set(),
    clienteSearch:'', cliAf3minMin:null, cliAf3minMax:null,
    clienteAfetado:'todos', defeitoConexao:false,
    parametro:'conexao', granularity:'diario'
  };
}
function makeValidationFilters(){
  return {
    dateFrom:null,dateTo:null,equipes:new Set(),processos:new Set(),causas:new Set(),
    statuses:new Set(),resolucoes:new Set(),responsaveis:new Set(),reincidencias:new Set(),search:''
  };
}
function makeCallbackFilters(){
  return {
    analyst:'',situation:'all',tension:'',duration:'',
    cliAfAtual:'',avisos:'',search:''
  };
}
function makeCallbackDiagnosticFilters(){
  return {dateFrom:'',dateTo:'',analyst:'',tension:'',comh:'',situation:''};
}
function makeFiscalizacaoFilters(){
  return {indicador:'conexao',dateFrom:'',dateTo:'',supervisor:'',tipoLigacao:'',confirmado:'',qualidade:'',resultado:'',faixa:'',causa:'',search:''};
}
const ORDER2_SHARED_FILTERS=makeDefaultFilters();
const S = {
  baseCompleta: [],
  fileName: '',
  processedAt: null,
  distinct: { polos:[], sucursais:[], equipes:[], causas:[], processos:[], nts:[], anos:[], meses:[] },
  historicalUnmappedCauses:[],
  stats: { totalLido:0, semData:0, semCliente:0, semEquipe:0, causaExcluidaReinc:0, elegiveis:0, grupos:0, clientesUnicos:0, clientesReincidentes:0, totalReincidencias:0 },
  filtersByTab: { dashboard: makeDefaultFilters(), visaoCliente: makeDefaultFilters(), visaoEquipe: makeDefaultFilters(), diagnostico: makeDefaultFilters(), analiseCausa: makeDefaultFilters(), analiseGrupoCausa: makeDefaultFilters(), ordem2:ORDER2_SHARED_FILTERS, ordem2Diagnostico:ORDER2_SHARED_FILTERS },
  filters: null,
  currentTab:'upload',
  pager: { visao:{page:1,size:50}, ranking:{page:1,size:50,topN:20}, rankingEquipe:{page:1,size:50,topN:20} },
  sort: { visao:{key:'__dataFim',dir:-1} },
  search: { visao:'' },
  charts: {},
  renderKeys: {},
  diagnostico: { selection:{type:'unresolved',dateKey:null,label:'Atendimentos sem solução definitiva'}, page:1, size:25, drillOpen:true },
  /* Base de Reincidência (opcional) — usada exclusivamente quando o
     Parâmetro ativo é "Reincidência Conexão". Traz os casos de
     reincidência já prontos (planilha de referência da Operacao), em vez
     de recalculados pelo motor de causas/equipe/30 dias. */
  baseReincidencia: [],
  reincidenciaFileName: '',
  reincidenciaProcessedAt: null,
  reincidenciaStats: { totalLido:0, semCliente:0, semData:0 },
  validationBase: [],
  validationFileName: '',
  validationProcessedAt: null,
  validationStats: {totalLido:0,novos:0,atualizados:0,duplicados:0,semNumero:0},
  validationContacts: {},
  validationAnalysts: [],
  validationFilters: makeValidationFilters(),
  validationVersion: 0,
  validationView: 'queue',
  validationPage: 1,
  callbackBase: [],
  /* Fonte integral da Tabela Incidência Modal. Nunca recebe o filtro de
     Nº Avisos; callbackBase é somente a carteira operacional derivada. */
  callbackSourceBase: [],
  callbackFileName: '',
  callbackProcessedAt: null,
  callbackStats: {totalLido:0,elegiveis:0,novos:0,atualizados:0,encerrados:0,duplicados:0,ignoradosAvisos:0},
  callbackAvisosBase: [],
  callbackAvisosFileName: '',
  callbackAvisosProcessedAt: null,
  callbackAvisosStats: {totalLido:0,comNumero:0,incidenciasUnicas:0,comTelefone:0},
  callbackContacts: {},
  callbackAnalysts: [],
  callbackAssignments: {},
  /* A carteira ativa e o histórico permanente são universos independentes.
     callbackHistoryBase guarda o último retrato operacional de toda incidência
     que já passou pela fila; callbackTransitions registra entradas e saídas de
     cada fotografia completa importada da Tabela Incidência Modal. */
  callbackHistoryBase: {},
  callbackTransitions: [],
  callbackView: 'active',
  callbackDiagnosticFilters: makeCallbackDiagnosticFilters(),
  callbackFilters: makeCallbackFilters(),
  callbackSelectedKey: null,
  callbackVersion: 0,
  callbackPage: 1,
  callbackPageSize: 20,
  callbackLastDistribution: null,
  actions: [],
  actionAudit: [],
  actionVersion: 0,
  actionView:'gestao',
  actionUI: {search:'',status:'',processo:'',responsavel:'',dateFrom:'',dateTo:''},
  fiscalizacaoBase: [],
  fiscalizacaoFileName: '',
  fiscalizacaoProcessedAt: null,
  fiscalizacaoStats: {totalLido:0,semCliente:0,clientesUnicos:0,incidenciasUnicas:0,vinculosConfirmados:0,vinculosProvaveis:0,revisaoManual:0},
  fiscalizacaoFilters: makeFiscalizacaoFilters(),
  fiscalizacaoPage:1,
  fiscalizacaoPageSize:20,
  fiscalizacaoVersion:0,
  causeUI:{indicator:'conexao',currentYear:2026,periodMode:'equivalent',cause:'',team:'',customerType:'',search:'',selectedCause:'',page:1,pageSize:10},
  causeDrillRows:[],
  analiseGrupoCausaSearch:'',
  analiseGrupoCausaDateFrom:'',
  analiseGrupoCausaDateTo:'',
  analiseGrupoCausaActionFilter:'todos',
  analiseGrupoCausaCurrentClient:'',
  analiseGrupoCausaNextClient:'',
  analiseGrupoCausaExpanded:new Set(),
  analiseGrupoCausaCorrections:{},
  analiseGrupoCausaCorrectionsLoaded:false,
  analiseGrupoCausaCorrectionsLoading:false,
  analiseGrupoCausaCorrectionsMode:'local',
  teamUI: {minIncidents:0,minDays:0,sort:'pct_desc'},
  processUI: {sort:'reinc_desc'},
  order2UI:{year:2026,month:'',months:[],dateFrom:'',dateTo:'',team:'',cause:'',process:'',turno:'',client:'',vehicleOrder2Filter:'',compareYearA:2025,compareYearB:2026,compareMetric:'count',processSort:'orders',vehicleSort:'rate',excludedView:'month'},
  principalReimportRequired:false,
  order2Version:0,
  order2DrillRows:[],
  order2DrillTitle:'',
  /* Cruzamento Consulta Incidência x Busca Execução (pela coluna CONCAT)
     pra trazer a Observação Eorder. */
  obsEorderStats: null
};
S.filters = S.filtersByTab.visaoCliente;

/* ============================================================
   3. UTILITIES
   ============================================================ */
function normCausa(v){ return (v==null?'':String(v)).trim().toUpperCase(); }
function normalizeNumero(v){
  if(v==null) return '';
  const raw=String(v).trim(), digits=raw.replace(/\D/g,'');
  if(!digits) return raw;
  return digits.replace(/^0+/,'')||'0';
}
function formatNumero(v){
  const raw=String(v==null?'':v).trim(), digits=raw.replace(/\D/g,'');
  return digits ? digits.padStart(10,'0') : (raw||'—');
}
const CAUSAS_ATENDIMENTO_REMOTO = new Set(['TESTE REMOTO','ATENDIMENTO REMOTO']);
const CAUSAS_EXCLUIDAS_DA_INCIDENCIA = new Set(['ATENDIMENTO REMOTO']);
function isAtendimentoRemoto(r, causaCol){
  return CAUSAS_ATENDIMENTO_REMOTO.has(normCausa(r && r[causaCol||COL.causa]));
}
function isExcluidaDaIncidencia(r, causaCol){
  return CAUSAS_EXCLUIDAS_DA_INCIDENCIA.has(normCausa(r && r[causaCol||COL.causa]));
}
function fmtNum(n){ return (n==null||isNaN(n)) ? '—' : Number(n).toLocaleString('pt-BR'); }
function fmtPct(n){ return (n==null||isNaN(n)) ? '—' : Number(n).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+'%'; }
function fmtDate(d){
  if(!(d instanceof Date) || isNaN(d)) return '—';
  const dd=String(d.getDate()).padStart(2,'0'), mm=String(d.getMonth()+1).padStart(2,'0');
  return `${dd}/${mm}/${d.getFullYear()}`;
}
function fmtDateTime(d){
  if(!(d instanceof Date) || isNaN(d)) return '—';
  const dd=String(d.getDate()).padStart(2,'0'), mm=String(d.getMonth()+1).padStart(2,'0');
  const hh=String(d.getHours()).padStart(2,'0'), mi=String(d.getMinutes()).padStart(2,'0');
  return `${dd}/${mm}/${d.getFullYear()} ${hh}:${mi}`;
}
/* Normaliza a coluna CONCAT pra cruzar Consulta Incidência x Busca
   Execução mesmo com pequenas diferenças de formatação (a Consulta
   Incidência inclui espaço após o número e segundos no horário; a
   Busca Execução não tem espaço e corta os segundos). Remove todos os
   espaços e descarta os segundos finais (":SS"), mantendo só até o minuto. */
function normalizeConcat(s){
  if(s==null) return '';
  let str = String(s).trim().replace(/\s+/g, '');
  str = str.replace(/(:\d{2}):\d{2}$/, '$1');
  return str;
}
function esc(s){
  if(s==null) return '';
  return String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function truncate(s, n){
  if(s==null) return '';
  const str = String(s);
  return str.length>n ? str.slice(0,n)+'…' : str;
}
function parseDateVal(v){
  if(v instanceof Date && !isNaN(v)) return v;
  if(typeof v === 'number' && isFinite(v)){
    const ms = Math.round((v - 25569) * 86400 * 1000);
    const d = new Date(ms);
    if(!isNaN(d)) return d;
  }
  if(typeof v === 'string'){
    const s = v.trim();
    let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
    if(m) return new Date(+m[3], +m[2]-1, +m[1], +(m[4]||0), +(m[5]||0), +(m[6]||0));
    m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/);
    if(m) return new Date(+m[1], +m[2]-1, +m[3], +(m[4]||0), +(m[5]||0), +(m[6]||0));
    const d = new Date(s);
    if(!isNaN(d)) return d;
  }
  return null;
}
function badgeHtml(cls){
  const map = {GERADORA:'gerou', REINCIDENTE:'reinc', 'NÃO ANALISADA':'na'};
  const k = map[cls] || 'na';
  return `<span class="badge ${k}">${esc(cls||'—')}</span>`;
}
function downloadBlob(content, filename, mime){
  const blob = new Blob([content], {type:mime});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(()=>URL.revokeObjectURL(url), 2000);
}
function exportRowsXlsx(rows, filename, sheetName){
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, (sheetName||'Dados').slice(0,31));
  XLSX.writeFile(wb, filename);
}
function exportRowsCsv(rows, filename){
  const ws = XLSX.utils.json_to_sheet(rows);
  const csv = XLSX.utils.sheet_to_csv(ws);
  downloadBlob('\uFEFF'+csv, filename, 'text/csv;charset=utf-8');
}

/* ============================================================
   PERSISTÊNCIA LOCAL (IndexedDB) — mantém a base carregada mesmo
   depois de fechar o navegador/arquivo. Importar uma nova base
   substitui automaticamente a anterior (mesma chave fixa).
   ============================================================ */
const IDB_NAME = 'ReincidenciaPlataformaDB';
const IDB_VERSION = 6;
function idbOpen(){
  return new Promise((resolve, reject)=>{
    if(!window.indexedDB){ reject(new Error('IndexedDB indisponível')); return; }
    const req = indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = (e)=>{
      const db = e.target.result;
      if(!db.objectStoreNames.contains('principal')) db.createObjectStore('principal');
      if(!db.objectStoreNames.contains('reincidencia')) db.createObjectStore('reincidencia');
      if(!db.objectStoreNames.contains('validacaoPos')) db.createObjectStore('validacaoPos');
      if(!db.objectStoreNames.contains('validacaoContatos')) db.createObjectStore('validacaoContatos');
      if(!db.objectStoreNames.contains('acoes')) db.createObjectStore('acoes');
      if(!db.objectStoreNames.contains('callbackBase')) db.createObjectStore('callbackBase');
      if(!db.objectStoreNames.contains('callbackAvisos')) db.createObjectStore('callbackAvisos');
      if(!db.objectStoreNames.contains('callbackContatos')) db.createObjectStore('callbackContatos');
      if(!db.objectStoreNames.contains('fiscalizacao')) db.createObjectStore('fiscalizacao');
    };
    req.onsuccess = ()=>resolve(req.result);
    req.onerror = ()=>reject(req.error);
  });
}
async function idbSave(storeName, value){
  try{
    const db = await idbOpen();
    return await new Promise((resolve,reject)=>{
      const tx = db.transaction(storeName,'readwrite');
      tx.objectStore(storeName).put(value, 'current');
      tx.oncomplete = ()=>resolve(true);
      tx.onerror = ()=>reject(tx.error);
    });
  }catch(err){ console.error('Não foi possível salvar localmente:', err); return false; }
}
async function idbLoad(storeName){
  try{
    const db = await idbOpen();
    return await new Promise((resolve,reject)=>{
      const tx = db.transaction(storeName,'readonly');
      const req = tx.objectStore(storeName).get('current');
      req.onsuccess = ()=>resolve(req.result || null);
      req.onerror = ()=>reject(req.error);
    });
  }catch(err){ console.error('Não foi possível carregar dados salvos:', err); return null; }
}
async function idbDelete(storeName){
  try{
    const db = await idbOpen();
    return await new Promise((resolve,reject)=>{
      const tx = db.transaction(storeName,'readwrite');
      tx.objectStore(storeName).delete('current');
      tx.oncomplete = ()=>resolve(true);
      tx.onerror = ()=>reject(tx.error);
    });
  }catch(err){ console.error('Não foi possível apagar dados salvos:', err); return false; }
}
async function salvarBasePrincipalLocal(){
  await idbSave('principal', {
    schemaVersion: PRINCIPAL_SCHEMA_VERSION,
    fileName: S.fileName, processedAt: S.processedAt,
    rows: S.baseCompleta, distinct: S.distinct, stats: S.stats, obsEorderStats: S.obsEorderStats
  });
}
async function salvarBaseReincidenciaLocal(){
  await idbSave('reincidencia', {
    fileName: S.reincidenciaFileName, processedAt: S.reincidenciaProcessedAt,
    rows: S.baseReincidencia, stats: S.reincidenciaStats
  });
}
async function salvarBaseValidacaoLocal(){
  /* Compatibilidade com chamadas antigas: a visão de Validação é derivada
     da fonte central callbackAvisos e não mantém mais uma cópia própria. */
  return true;
}
async function salvarContatosValidacaoLocal(){
  await idbSave('validacaoContatos',{
    contacts:S.validationContacts,analysts:S.validationAnalysts,updatedAt:new Date()
  });
}
async function salvarAcoesLocal(){
  await idbSave('acoes',{
    actions:S.actions,audit:S.actionAudit,updatedAt:new Date()
  });
}
async function salvarFiscalizacaoLocal(){
  await idbSave('fiscalizacao',{
    fileName:S.fiscalizacaoFileName,processedAt:S.fiscalizacaoProcessedAt,
    rows:S.fiscalizacaoBase.map(row=>{const clean={...row};for(const key of Object.keys(clean))if(key.startsWith('__'))delete clean[key];return clean}),
    stats:S.fiscalizacaoStats
  });
}
function callbackCleanRow(row){
  const clean={...(row||{})};
  delete clean.__main;delete clean.__avisosRows;delete clean.__phones;
  return clean;
}
async function salvarBaseCallbackLocal(){
  const rows=S.callbackBase.map(callbackCleanRow);
  const sourceRows=S.callbackSourceBase.map(callbackCleanRow);
  await idbSave('callbackBase',{
    fileName:S.callbackFileName,processedAt:S.callbackProcessedAt,
    rows,sourceRows,stats:S.callbackStats
  });
}
function avisosGeonlineCleanRow(row){
  const clean={...(row||{})};
  for(const key of Object.keys(clean)){
    if(key.startsWith('__')&&!['__avisosCentralKey','__avisoKey','__importedAt','__updatedAt'].includes(key))delete clean[key];
  }
  return clean;
}
async function salvarBaseCallbackAvisosLocal(){
  await idbSave('callbackAvisos',{
    fileName:S.callbackAvisosFileName,processedAt:S.callbackAvisosProcessedAt,
    rows:S.callbackAvisosBase.map(avisosGeonlineCleanRow),stats:S.callbackAvisosStats
  });
}
async function salvarCallbackOperacaoLocal(){
  await idbSave('callbackContatos',{
    flowSchemaVersion:CALLBACK_FLOW_SCHEMA_VERSION,
    contacts:S.callbackContacts,analysts:S.callbackAnalysts,
    assignments:S.callbackAssignments,lastDistribution:S.callbackLastDistribution,
    historyBase:S.callbackHistoryBase,transitions:S.callbackTransitions,
    updatedAt:new Date()
  });

  // Persistência compartilhada no Supabase.
  // A RPC faz MERGE das atribuições, evitando que um navegador antigo
  // apague atribuições gravadas por outro usuário.
  try{
    await callbackSupabaseRpc(
      'callback_estado_salvar_operacao',
      {
        p_assignments:S.callbackAssignments||{},
        p_last_distribution:S.callbackLastDistribution
          ? new Date(S.callbackLastDistribution).toISOString()
          : null
      }
    );
  }catch(error){
    console.warn(
      'Persistência compartilhada do Callback no Supabase indisponível:',
      error
    );
  }
}
async function tentarRestaurarDoLocal(){
  setLoading(true, 'Carregando base salva…', 'Você já tinha importado dados antes — recuperando automaticamente', 30);
  let restaurouAlgo = false;
  let salvoPrincipal = null;
  try{
    salvoPrincipal = await idbLoad('principal');
    if(salvoPrincipal && salvoPrincipal.rows && salvoPrincipal.rows.length){
      if(Number(salvoPrincipal.schemaVersion)!==PRINCIPAL_SCHEMA_VERSION){
        /* A base principal é apenas uma cópia local da planilha importada. Não
           restauramos cargas de versões anteriores quando a regra da Ordem 2
           mudou: isso evita comparar a tabela dinâmica atual com um recorte
           antigo mantido silenciosamente no navegador. */
        S.principalReimportRequired=true;
        salvoPrincipal=null;
      }else{
        S.baseCompleta = salvoPrincipal.rows;
        S.fileName = salvoPrincipal.fileName;
        S.processedAt = salvoPrincipal.processedAt;
        S.distinct = salvoPrincipal.distinct;
        S.stats = salvoPrincipal.stats;
        S.obsEorderStats = salvoPrincipal.obsEorderStats || null;
        restaurouAlgo = true;
      }
    }
    const salvoReinc = await idbLoad('reincidencia');
    if(salvoReinc && salvoReinc.rows && salvoReinc.rows.length){
      S.baseReincidencia = salvoReinc.rows;
      S.reincidenciaFileName = salvoReinc.fileName;
      S.reincidenciaProcessedAt = salvoReinc.processedAt;
      S.reincidenciaStats = salvoReinc.stats;
      restaurouAlgo = true;
    }
    const salvoValidacao = await idbLoad('validacaoPos');
    const salvoContatos = await idbLoad('validacaoContatos');
    if(salvoContatos){
      S.validationContacts=salvoContatos.contacts||{};
      S.validationAnalysts=salvoContatos.analysts||[];
    }
    const salvoAcoes = await idbLoad('acoes');
    if(salvoAcoes){
      S.actions=Array.isArray(salvoAcoes.actions)?salvoAcoes.actions:[];
      S.actionAudit=Array.isArray(salvoAcoes.audit)?salvoAcoes.audit:[];
      S.actionVersion++;
    }
    const salvoFiscalizacao=await idbLoad('fiscalizacao');
    if(salvoFiscalizacao&&Array.isArray(salvoFiscalizacao.rows)&&salvoFiscalizacao.rows.length){
      S.fiscalizacaoBase=salvoFiscalizacao.rows;
      S.fiscalizacaoFileName=salvoFiscalizacao.fileName||'Fiscalização Reincidente';
      S.fiscalizacaoProcessedAt=parseDateVal(salvoFiscalizacao.processedAt)||salvoFiscalizacao.processedAt;
      S.fiscalizacaoStats=salvoFiscalizacao.stats||S.fiscalizacaoStats;
      S.fiscalizacaoVersion++;
      restaurouAlgo=true;
    }
    const salvoCallback = await idbLoad('callbackBase');
    if(salvoCallback&&((Array.isArray(salvoCallback.rows)&&salvoCallback.rows.length)||(Array.isArray(salvoCallback.sourceRows)&&salvoCallback.sourceRows.length))){
      S.callbackBase=Array.isArray(salvoCallback.rows)?salvoCallback.rows:[];
      S.callbackSourceBase=Array.isArray(salvoCallback.sourceRows)&&salvoCallback.sourceRows.length
        ? salvoCallback.sourceRows
        : salvoCallback.rows;
      S.callbackFileName=salvoCallback.fileName||'Tabela Incidência Modal';
      S.callbackProcessedAt=parseDateVal(salvoCallback.processedAt)||salvoCallback.processedAt;
      S.callbackStats=salvoCallback.stats||S.callbackStats;
      restaurouAlgo=true;
    }
    const salvoCallbackAvisos=await idbLoad('callbackAvisos');
    if(salvoCallbackAvisos&&Array.isArray(salvoCallbackAvisos.rows)&&salvoCallbackAvisos.rows.length){
      S.callbackAvisosBase=salvoCallbackAvisos.rows;
      S.callbackAvisosFileName=salvoCallbackAvisos.fileName||'extracao_avisos_geonline';
      S.callbackAvisosProcessedAt=parseDateVal(salvoCallbackAvisos.processedAt)||salvoCallbackAvisos.processedAt;
      S.callbackAvisosStats=salvoCallbackAvisos.stats||S.callbackAvisosStats;
      restaurouAlgo=true;
    }
    /* Migração automática da estrutura antiga: quando havia uma cópia
       exclusiva para Validação, ela passa a ser a fonte geonline central. */
    if(!S.callbackAvisosBase.length&&salvoValidacao&&Array.isArray(salvoValidacao.rows)&&salvoValidacao.rows.length){
      S.callbackAvisosBase=salvoValidacao.rows;
      S.callbackAvisosFileName=salvoValidacao.fileName||'extracao_avisos_geonline';
      S.callbackAvisosProcessedAt=parseDateVal(salvoValidacao.processedAt)||salvoValidacao.processedAt||new Date();
      S.callbackAvisosStats=salvoValidacao.stats||S.callbackAvisosStats;
      await salvarBaseCallbackAvisosLocal();
      restaurouAlgo=true;
    }
    if(S.callbackAvisosBase.length){
      syncAvisosGeonlineConsumers();
      if(salvoValidacao)await idbDelete('validacaoPos');
    }
    const salvoCallbackOperacao=await idbLoad('callbackContatos');
    if(salvoCallbackOperacao){
      S.callbackContacts=salvoCallbackOperacao.contacts||{};
      purgeCallbackSystemStatusContacts();
      S.callbackAnalysts=Array.isArray(salvoCallbackOperacao.analysts)?salvoCallbackOperacao.analysts:[];
      S.callbackAssignments=salvoCallbackOperacao.assignments||{};
      S.callbackLastDistribution=parseDateVal(salvoCallbackOperacao.lastDistribution)||salvoCallbackOperacao.lastDistribution||null;
      S.callbackHistoryBase=salvoCallbackOperacao.historyBase||{};
      S.callbackTransitions=Number(salvoCallbackOperacao.flowSchemaVersion)===CALLBACK_FLOW_SCHEMA_VERSION&&Array.isArray(salvoCallbackOperacao.transitions)
        ? salvoCallbackOperacao.transitions
        : [];
      if(Object.keys(S.callbackHistoryBase).length||Object.keys(S.callbackContacts).length)restaurouAlgo=true;
    }
    /* Migração silenciosa: versões anteriores já tinham os contatos separados,
       mas ainda não mantinham o retrato histórico das incidências. */
    for(const row of S.callbackBase){
      const key=normalizeCallbackKey(row[COLCB.numero]);if(!key)continue;
      const old=S.callbackHistoryBase[key]||{};
      S.callbackHistoryBase[key]={...old,key,row:callbackCleanRow(row),active:true,
        firstSeen:old.firstSeen||row.__importedAt||S.callbackProcessedAt||new Date(),
        lastSeen:old.lastSeen||row.__updatedAt||S.callbackProcessedAt||new Date(),closedAt:null};
    }
    /* Migração para o fluxo integral: versões anteriores calculavam entradas
       e saídas depois do filtro de Nº Avisos. O histórico operacional é
       preservado, mas as transições incompatíveis são descartadas. */
    if(salvoCallbackOperacao&&Number(salvoCallbackOperacao.flowSchemaVersion)!==CALLBACK_FLOW_SCHEMA_VERSION){
      const activeSourceKeys=new Set(S.callbackSourceBase.map(row=>normalizeCallbackKey(row[COLCB.numero])).filter(Boolean));
      for(const entry of Object.values(S.callbackHistoryBase||{}))entry.active=activeSourceKeys.has(entry.key);
      for(const row of S.callbackSourceBase){
        const key=normalizeCallbackKey(row[COLCB.numero]);if(!key)continue;
        const old=S.callbackHistoryBase[key]||{};
        S.callbackHistoryBase[key]={...old,key,row:callbackCleanRow(row),active:true,
          firstSeen:old.firstSeen||S.callbackProcessedAt||new Date(),lastSeen:S.callbackProcessedAt||new Date(),closedAt:null};
      }
    }
    enrichCallbackBase();
    if(S.fiscalizacaoBase.length)linkFiscalizacaoToReincidencia();
  }catch(err){
    console.error('Falha ao restaurar dados salvos:', err);
  }
  setLoading(false);
  if(restaurouAlgo){
    if(S.baseCompleta.length){
      const needsPrincipalRepair = !salvoPrincipal || salvoPrincipal.schemaVersion !== PRINCIPAL_SCHEMA_VERSION ||
        !S.distinct || !Array.isArray(S.distinct.anos) || S.distinct.anos.length===0 ||
        !S.stats || (S.stats.totalLido>0 && S.stats.elegiveis===0);
      if(needsPrincipalRepair){
        setLoading(true,'Revalidando a base principal…','Atualizando colunas, datas, filtros e relacionamentos',55);
        processRawRows(S.baseCompleta,S.fileName,new Map(),{
          isRestore:true,persistRepair:true,processedAt:S.processedAt
        });
      }else{
        /* Datas antigas podem ter sido serializadas como texto por versões
           anteriores. Esta passagem é barata e evita filtros vazios. */
        normalizePrincipalRows(S.baseCompleta);
        for(const row of S.baseCompleta){
          row.__dataInicio=parseDateVal(row.__dataInicio)||parseDateVal(row[COL.dataInicio]);
          row.__dataFim=parseDateVal(row.__dataFim)||parseDateVal(row[COL.dataFim]);
          row.__dataFimValida=!!row.__dataFim;
          row.__ano=Number(row.__ano)||Number(row[COL.ano])||(row.__dataFim?row.__dataFim.getFullYear():null);
          row.__mes=Number(row.__mes)||Number(row[COL.mes])||(row.__dataFim?row.__dataFim.getMonth()+1:null);
        }
        onDataReady(true);
      }
    }
    else{
      setLoading(false);refreshNavAvailability();enrichValidationBase();enrichCallbackBase();renderUploadSummary();
      switchTab(S.validationBase.length?'validacaoPos':(S.callbackBase.length||Object.keys(S.callbackHistoryBase||{}).length)?'callbackContingencia':'upload');
    }
  } else { renderUploadScreenInitial(); }
}

function destroyChart(id){ if(S.charts[id]){ S.charts[id].destroy(); delete S.charts[id]; } }
function stamp(){ const d=new Date(); return d.toISOString().slice(0,10); }
function setLoading(show, stage, detail, pct){
  const el = document.getElementById('loadingOverlay');
  if(show){
    el.classList.add('show');
    document.getElementById('loadStage').textContent = stage||'Processando…';
    document.getElementById('loadDetail').textContent = detail||'';
    document.getElementById('loadProgress').style.width = (pct||5)+'%';
  } else {
    el.classList.remove('show');
  }
}
function yieldUI(){ return new Promise(r=>setTimeout(r,0)); }

/* ============================================================
   4. FILE IMPORT
   ============================================================ */
function sheetPreviewRows(ws,maxRows=80){
  if(!ws||!ws['!ref'])return[];
  const bounds=XLSX.utils.decode_range(ws['!ref']);
  const endRow=Math.min(bounds.e.r,Math.max(1,maxRows)-1);
  return XLSX.utils.sheet_to_json(ws,{
    header:1,defval:null,raw:true,blankrows:true,
    range:{s:{r:0,c:0},e:{r:endRow,c:bounds.e.c}}
  });
}
function sheetRowsFromHeader(ws,headerRowIdx){
  /* Lê diretamente a partir da linha detectada. Assim não criamos antes uma
     matriz gigante em memória e todas as colunas adicionais continuam no
     objeto original, disponíveis na Base completa e nas exportações. */
  return XLSX.utils.sheet_to_json(ws,{
    range:Math.max(0,Number(headerRowIdx)||0),
    defval:null,raw:true,blankrows:false
  });
}
function ensureImportedRows(rows,label){
  if(!Array.isArray(rows)||!rows.length){
    throw new Error(`A planilha ${label} foi reconhecida, mas não possui registros abaixo do cabeçalho. Exporte novamente o relatório com os dados visíveis e tente importar o arquivo gerado.`);
  }
  return rows;
}
/* Leitor incremental para arquivos operacionais muito grandes. Algumas
   exportações do Excel passam a declarar centenas de milhões de bytes no XML
   quando novas colunas são inseridas/formatadas. Nesses casos, transformar a
   aba inteira em uma única string faz o navegador perder a aba antes mesmo de
   localizar o cabeçalho. O leitor abaixo descompacta e interpreta linha a
   linha, mantendo a identificação de colunas totalmente independente da ordem. */
function zipDirectory(buffer){
  const bytes=new Uint8Array(buffer), view=new DataView(buffer);
  let eocd=-1;
  for(let p=Math.max(0,bytes.length-22);p>=Math.max(0,bytes.length-65557);p--){
    if(view.getUint32(p,true)===0x06054b50){eocd=p;break}
  }
  if(eocd<0)return new Map();
  const count=view.getUint16(eocd+10,true), offset=view.getUint32(eocd+16,true);
  const decoder=new TextDecoder('utf-8');
  const entries=new Map();let p=offset;
  for(let i=0;i<count&&p+46<=bytes.length;i++){
    if(view.getUint32(p,true)!==0x02014b50)break;
    const method=view.getUint16(p+10,true), compressedSize=view.getUint32(p+20,true);
    const uncompressedSize=view.getUint32(p+24,true), nameLen=view.getUint16(p+28,true);
    const extraLen=view.getUint16(p+30,true), commentLen=view.getUint16(p+32,true);
    const localOffset=view.getUint32(p+42,true);
    const name=decoder.decode(bytes.subarray(p+46,p+46+nameLen)).replace(/^\/+/, '');
    entries.set(name,{name,method,compressedSize,uncompressedSize,localOffset});
    p+=46+nameLen+extraLen+commentLen;
  }
  return entries;
}
function zipCompressedSlice(buffer,entry){
  const view=new DataView(buffer), p=entry.localOffset;
  if(view.getUint32(p,true)!==0x04034b50)throw new Error('Entrada ZIP inválida: '+entry.name);
  const nameLen=view.getUint16(p+26,true), extraLen=view.getUint16(p+28,true);
  return new Uint8Array(buffer,p+30+nameLen+extraLen,entry.compressedSize);
}
async function* zipTextChunks(buffer,entry){
  const compressed=zipCompressedSlice(buffer,entry);
  if(entry.method===0){yield new TextDecoder().decode(compressed);return}
  if(entry.method!==8)throw new Error('Método de compactação não suportado na entrada '+entry.name+'.');
  if(typeof DecompressionStream==='undefined')throw new Error('Este navegador precisa ser atualizado para importar esta base de grande porte.');
  let stream;
  try{stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw'))}
  catch(_){stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate'))}
  const reader=stream.getReader(), decoder=new TextDecoder();
  try{
    while(true){
      const part=await reader.read();if(part.done)break;
      const text=decoder.decode(part.value,{stream:true});if(text)yield text;
    }
    const tail=decoder.decode();if(tail)yield tail;
  }finally{try{await reader.cancel()}catch(_){}}
}
async function zipEntryText(buffer,entry){
  let text='';for await(const chunk of zipTextChunks(buffer,entry))text+=chunk;return text;
}
function xmlDecode(value){
  return String(value==null?'':value)
    .replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"')
    .replace(/&apos;/g,"'").replace(/&amp;/g,'&')
    .replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16)))
    .replace(/_x([0-9a-f]{4})_/gi,(_,n)=>String.fromCharCode(parseInt(n,16)));
}
async function readXlsxSharedStrings(buffer,entries){
  const entry=entries.get('xl/sharedStrings.xml');if(!entry)return[];
  const out=[];let carry='';
  for await(const chunk of zipTextChunks(buffer,entry)){
    carry+=chunk;let end;
    while((end=carry.indexOf('</si>'))>=0){
      const start=carry.lastIndexOf('<si',end);
      if(start>=0){
        const block=carry.slice(start,end+5);let value='';
        for(const match of block.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g))value+=xmlDecode(match[1]);
        out.push(value);
      }
      carry=carry.slice(end+5);
    }
    if(carry.length>100000)carry=carry.slice(-100000);
  }
  return out;
}
function xlsxColumnIndex(ref){
  const letters=(String(ref||'').match(/^[A-Z]+/i)||[''])[0].toUpperCase();let n=0;
  for(const ch of letters)n=n*26+(ch.charCodeAt(0)-64);
  return Math.max(0,n-1);
}
function xmlAttr(source,name){
  const m=String(source||'').match(new RegExp('(?:^|\\s)'+name+'="([^"]*)"'));
  return m?xmlDecode(m[1]):'';
}
function parseXlsxRowXml(block,sharedStrings){
  /* Células autoconclusivas precisam ser reconhecidas primeiro. Se a opção
     com </c> vier antes, uma célula vazia <c .../> captura também a próxima
     célula preenchida e desloca os campos posteriores da linha. Em bases
     grandes isso alterava DT, CAUSAS ORDEM 2 e Viatura Ordem2. */
  const row=[];const cells=block.match(/<c\b[^>]*\/>|<c\b[\s\S]*?<\/c>/g)||[];
  for(const cell of cells){
    const open=(cell.match(/^<c\b[^>]*>/)||cell.match(/^<c\b[^>]*\/>/)||[''])[0];
    const ci=xlsxColumnIndex(xmlAttr(open,'r')), type=xmlAttr(open,'t');
    const vm=cell.match(/<v>([\s\S]*?)<\/v>/);let value=vm?xmlDecode(vm[1]):null;
    if(type==='s')value=sharedStrings[Number(value)]??'';
    else if(type==='inlineStr'){
      value='';for(const tm of cell.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g))value+=xmlDecode(tm[1]);
    }else if(type==='b')value=value==='1';
    else if(type!=='str'&&type!=='e'&&value!==null&&value!==''){
      const number=Number(value);if(Number.isFinite(number))value=number;
    }
    if(type!=='e'&&value!==null)row[ci]=value;
  }
  return row;
}
async function* streamXlsxRows(buffer,entry,sharedStrings,maxRows=Infinity){
  let carry='',count=0;
  for await(const chunk of zipTextChunks(buffer,entry)){
    carry+=chunk;let end;
    while((end=carry.indexOf('</row>'))>=0){
      const start=carry.lastIndexOf('<row',end);
      const block=start>=0?carry.slice(start,end+6):'';
      carry=carry.slice(end+6);
      if(!block)continue;
      yield parseXlsxRowXml(block,sharedStrings);
      if(++count>=maxRows)return;
    }
    const last=carry.lastIndexOf('<row');
    if(last>0)carry=carry.slice(last);
    else if(carry.length>250000)carry=carry.slice(-250000);
  }
}
async function xlsxSheetDirectory(buffer,entries){
  const wbEntry=entries.get('xl/workbook.xml'), relEntry=entries.get('xl/_rels/workbook.xml.rels');
  if(!wbEntry||!relEntry)return[];
  const [workbookXml,relsXml]=await Promise.all([zipEntryText(buffer,wbEntry),zipEntryText(buffer,relEntry)]);
  const rels=new Map();
  for(const m of relsXml.matchAll(/<Relationship\b([^>]*)\/?\s*>/g)){
    const id=xmlAttr(m[1],'Id'),target=xmlAttr(m[1],'Target');
    if(id&&target)rels.set(id,('xl/'+target.replace(/^\.\.\//,'').replace(/^\//,'')).replace(/\/\.\//g,'/'));
  }
  const sheets=[];
  for(const m of workbookXml.matchAll(/<sheet\b([^>]*)\/?\s*>/g)){
    const name=xmlAttr(m[1],'name'),id=xmlAttr(m[1],'r:id')||xmlAttr(m[1],'id');
    const path=rels.get(id);if(path&&entries.has(path))sheets.push({name,path,entry:entries.get(path)});
  }
  return sheets;
}
function uniqueImportedHeaders(row){
  const used=new Map();return (row||[]).map((value,index)=>{
    let name=value==null?'':String(value).trim();if(!name)return'';
    const key=normalizeHeaderKey(name)||('COLUNA'+(index+1));const n=(used.get(key)||0)+1;used.set(key,n);
    return n===1?name:`${name} (${n})`;
  });
}
async function handleLargePrincipalWorkbook(buffer,fileName,entries){
  setLoading(true,'Preparando base de grande porte…','Lendo dicionário de colunas e valores',18);await yieldUI();
  const [sharedStrings,sheets]=await Promise.all([readXlsxSharedStrings(buffer,entries),xlsxSheetDirectory(buffer,entries)]);
  let best=null;
  for(const sheet of sheets){
    let idx=0;
    for await(const row of streamXlsxRows(buffer,sheet.entry,sharedStrings,80)){
      const score=principalHeaderScore(row||[]);
      const mapping=principalColumnSourceMap(row||[]);
      const complete=[COL.numero,COL.nCliente,COL.dataFim,COL.equipeDesl,COL.comEquipe].every(col=>mapping.has(col));
      if(!best||score>best.score)best={sheet,headerRow:idx,score,row,complete};
      idx++;
    }
  }
  if(!best||best.score<10||!best.complete)return false;
  setLoading(true,'Base central identificada…',`${best.sheet.name} · cabeçalhos reconhecidos automaticamente`,38);await yieldUI();
  const headers=uniqueImportedHeaders(best.row), rows=[];let rowIndex=0,lastUpdate=0;
  for await(const values of streamXlsxRows(buffer,best.sheet.entry,sharedStrings)){
    if(rowIndex++<=best.headerRow)continue;
    if(!values||values.every(v=>v==null||String(v).trim()===''))continue;
    const obj={};
    for(let c=0;c<headers.length;c++)if(headers[c]&&values[c]!=null)obj[headers[c]]=values[c];
    rows.push(obj);
    if(rows.length-lastUpdate>=10000){
      lastUpdate=rows.length;
      const pct=Math.min(72,42+Math.round(30*(rows.length/Math.max(rows.length+50000,230000))));
      setLoading(true,'Convertendo registros…',`${fmtNum(rows.length)} linhas processadas`,pct);await yieldUI();
    }
  }
  const normalized=normalizePrincipalRows(rows);
  const required=[COL.numero,COL.nCliente,COL.dataFim,COL.equipeDesl,COL.comEquipe];
  const missing=required.filter(col=>!normalized.mapping.has(col));
  if(missing.length)throw new Error('A base central foi localizada, mas faltam as colunas: '+missing.join(', ')+'.');
  let mapaObsEorder=new Map();
  const busca=sheets.find(s=>normalizeHeaderKey(s.name)==='BUSCAEXECUCAO');
  if(busca){
    let headersBusca=null,idx=0;
    for await(const values of streamXlsxRows(buffer,busca.entry,sharedStrings)){
      if(idx++===0){headersBusca=uniqueImportedHeaders(values);continue}
      const obj={};for(let c=0;c<headersBusca.length;c++)if(headersBusca[c]&&values[c]!=null)obj[headersBusca[c]]=values[c];
      const key=obj[COLBE.concat];if(key!=null&&String(key).trim()!=='')mapaObsEorder.set(normalizeConcat(key),obj[COLBE.obsEorder]);
    }
  }
  S.obsEorderStats={abaEncontrada:!!busca,linhasLidas:mapaObsEorder.size,comConcat:mapaObsEorder.size};
  processRawRows(rows,fileName,mapaObsEorder);return true;
}
function fiscalizacaoColumnSourceMap(keys){
  const originals=[...new Set((keys||[]).filter(key=>hasValidValue(key)))];
  const byNormalized=new Map(originals.map(key=>[normalizeHeaderKey(key),key]));
  const aliases=[
    [COLF.id,['Identificador','Response ID','Id Resposta']],
    [COLF.supervisor,['Supervisor','Nome Supervisor','Responsável','Responsavel']],
    [COLF.data,['Data da fiscalização','Data Fiscalização','Data Fiscalizacao']],
    [COLF.cliente,['Número do Cliente','Numero do cliente','Numero Cliente','Nº Cliente','N Cliente','Cliente']],
    [COLF.incidencia,['Numero da incidencia','Número da Incidência','Numero Incidencia','Nº Incidência','Incidência']],
    [COLF.tipoLigacao,['Tipo Ligação','Tipo Ligacao','Ligação','Ligacao']],
    [COLF.confirmado,['Atendimento fiscalização é de fato reincidente','Fiscalização é reincidente','Fiscalizacao e reincidente','É reincidente','E reincidente']],
    [COLF.normalizado,['Cliente estava normalizado','Estava normalizado','Fornecimento normalizado']],
    [COLF.observacao,['O que foi mal feito no atendimento anterior','Diagnóstico do supervisor','Diagnostico do supervisor','Observação','Observacao']]
  ];
  const map=new Map();
  for(const [canonical,list] of aliases){
    const found=[canonical,...list].map(normalizeHeaderKey).map(key=>byNormalized.get(key)).find(Boolean);
    if(found)map.set(canonical,found);
  }
  return map;
}
function fiscalizacaoHeaderScore(row){
  const map=fiscalizacaoColumnSourceMap(row||[]);let score=0;
  if(map.has(COLF.cliente))score+=3;
  if(map.has(COLF.supervisor))score+=2;
  if(map.has(COLF.data))score+=2;
  if(map.has(COLF.incidencia))score+=1;
  if(map.has(COLF.tipoLigacao))score+=1;
  if(map.has(COLF.confirmado))score+=2;
  if(map.has(COLF.observacao))score+=2;
  return score;
}
function detectWorkbookType(wb,fileName){
  let bestValidation=null, bestRecurrence=null, bestCallback=null, bestAvisos=null, bestFiscalizacao=null;
  let bestPrincipal={type:'principal',sheetName:wb.SheetNames[0],headerRow:0,score:0};
  for(const sheetName of wb.SheetNames){
    const ws=wb.Sheets[sheetName];
    const raw=sheetPreviewRows(ws,80);
    raw.forEach((row,idx)=>{
      const heads=new Set((row||[]).map(v=>normalizeHeaderKey(v)));
      const validationScore=['NUMERO','NOMECLIENTE','TELEFONE1','TELEFONE2','NCLIENTE','EQUIPEDESL','DATAFIM'].filter(h=>heads.has(h)).length;
      const recurrenceInfo=reincidenciaHeaderInfo(row||[]);
      const recurrenceScore=recurrenceInfo.score;
      const callbackScore=['NUMERO','ESTADO','DATA','DURACAO','NAVISOS','CLIAFATUAL','NIVELDETENSAO','STATUSEXECUCAO','CALLBACK'].filter(h=>heads.has(h)).length;
      const avisosScore=callbackAvisoHeaderScore(row||[],sheetName,fileName);
      const principalScore=principalHeaderScore(row||[]);
      const fiscalizacaoScore=fiscalizacaoHeaderScore(row||[]);
      if(fiscalizacaoScore>=9&&(!bestFiscalizacao||fiscalizacaoScore>bestFiscalizacao.score)){
        bestFiscalizacao={type:'fiscalizacao',sheetName,headerRow:idx,score:fiscalizacaoScore};
      }
      if(validationScore>=6&&(!bestValidation||validationScore>bestValidation.score)){
        bestValidation={type:'callbackAvisos',sheetName,headerRow:idx,score:validationScore};
      }
      if(recurrenceScore>=8&&recurrenceInfo.signature&&(!bestRecurrence||recurrenceScore>bestRecurrence.score)){
        bestRecurrence={type:'reincidencia',sheetName,headerRow:idx,score:recurrenceScore,signature:true};
      }
      if(callbackScore>=6&&(!bestCallback||callbackScore>bestCallback.score)){
        bestCallback={type:'callback',sheetName,headerRow:idx,score:callbackScore};
      }
      const sourceName=normalizeHeaderKey(`${sheetName} ${fileName}`);
      const avisoNamed=sourceName.includes('EXTRACAOAVISOSGEONLINE')||sourceName.includes('VALIDACAOPOSATENDIMENTO')||sourceName.includes('AVISO');
      if(((avisoNamed&&avisosScore>=8)||avisosScore>=11)&&(!bestAvisos||avisosScore>bestAvisos.score)){
        bestAvisos={type:'callbackAvisos',sheetName,headerRow:idx,score:avisosScore};
      }
      if(principalScore>bestPrincipal.score){
        const principalMapping=principalColumnSourceMap(row||[]);
        const complete=[COL.numero,COL.nCliente,COL.dataFim,COL.equipeDesl,COL.comEquipe].every(col=>principalMapping.has(col));
        bestPrincipal={type:'principal',sheetName,headerRow:idx,score:principalScore,complete};
      }
    });
  }
  /* Uma base central completa deve vencer planilhas auxiliares existentes no
     mesmo arquivo. Isso permite inserir/reordenar abas e colunas livremente. */
  if(bestPrincipal.score>=10&&bestPrincipal.complete)return bestPrincipal;
  if(bestFiscalizacao)return bestFiscalizacao;
  if(bestCallback)return bestCallback;
  if(bestAvisos)return bestAvisos;
  if(bestValidation)return bestValidation;
  if(bestRecurrence)return bestRecurrence;
  if(bestPrincipal.score>=10)return bestPrincipal;
  return bestPrincipal;
}
async function handleFile(file){
  try{
    setLoading(true,'Lendo arquivo…', file.name, 8);
    await yieldUI();
    const buf = await file.arrayBuffer();
    setLoading(true,'Interpretando planilha…','Convertendo colunas e linhas', 25);
    await yieldUI();
    const zipEntries=zipDirectory(buf);
    const oversizedWorksheet=[...zipEntries.values()].some(entry=>
      /^xl\/worksheets\/sheet\d+\.xml$/i.test(entry.name)&&entry.uncompressedSize>350000000
    );
    if(oversizedWorksheet){
      const imported=await handleLargePrincipalWorkbook(buf,file.name,zipEntries);
      if(imported)return;
    }
    /* Modo esparso: colunas acrescentadas ou formatadas até o fim da planilha
       não criam milhões de células vazias em memória. */
    const wb = XLSX.read(buf, {type:'array', cellDates:true, dense:false});
    const detected=detectWorkbookType(wb,file.name);
    const wsName = detected.sheetName || wb.SheetNames[0];
    const ws = wb.Sheets[wsName];
    if(detected.type==='fiscalizacao'){
      setLoading(true,'Base identificada…','Fiscalização Reincidente · análise por Número do Cliente',42);
      await yieldUI();
      const fiscalRows=ensureImportedRows(sheetRowsFromHeader(ws,detected.headerRow),'Fiscalização Reincidente');
      processFiscalizacaoRows(fiscalRows,file.name);
      return;
    }
    if(detected.type==='callback'){
      setLoading(true,'Base identificada…','Tabela Incidência Modal · Callback Contingência',42);
      await yieldUI();
      const callbackRows=ensureImportedRows(sheetRowsFromHeader(ws,detected.headerRow),'Tabela Incidência Modal');
      processCallbackRows(callbackRows,file.name);
      return;
    }
    if(detected.type==='callbackAvisos'){
      setLoading(true,'Base identificada…','extracao_avisos_geonline · telefones do Callback',42);
      await yieldUI();
      const avisoRows=ensureImportedRows(sheetRowsFromHeader(ws,detected.headerRow),'extracao_avisos_geonline');
      processCallbackAvisosRows(avisoRows,file.name);
      return;
    }
    if(detected.type==='validacao'){
      setLoading(true,'Base identificada…','extracao_avisos_geonline · fonte central',42);
      await yieldUI();
      const validationRows=ensureImportedRows(sheetRowsFromHeader(ws,detected.headerRow),'extracao_avisos_geonline');
      processCallbackAvisosRows(validationRows,file.name);
      return;
    }
    if(detected.type==='reincidencia'){
      setLoading(true,'Base identificada…','Reincidência',42);
      await yieldUI();
      const recurrenceRows=sheetRowsFromHeader(ws,detected.headerRow);
      processReincidenciaRows(recurrenceRows,file.name);
      showCentralImportResult('reincidencia',file.name,S.reincidenciaStats);
      return;
    }
    setLoading(true,'Convertendo registros…','Isso pode levar um instante em bases grandes', 42);
    await yieldUI();
    if(detected.score<6){
      throw new Error('Não foi possível localizar as colunas essenciais da BASE INCIDÊNCIA - REINCIDÊNCIA (Número, Nº Cliente, Data Fim, Equipe Desl. e COM EQUIPE/SEM EQUIPE).');
    }
    const rows = sheetRowsFromHeader(ws,detected.headerRow);
    const normalizedPrincipal=normalizePrincipalRows(rows);
    const required=[COL.numero,COL.nCliente,COL.dataFim,COL.equipeDesl,COL.comEquipe];
    const missing=required.filter(col=>!normalizedPrincipal.mapping.has(col));
    if(missing.length){
      throw new Error('A base principal foi identificada, mas faltam as colunas: '+missing.join(', ')+'.');
    }
    setLoading(true,'Tratando datas e campos…', `${fmtNum(rows.length)} linhas encontradas`, 58);
    await yieldUI();

    /* Aba opcional "BUSCA EXECUÇÃO" — cruza pela coluna CONCAT pra trazer
       a Observação Eorder e complementar a Observação já existente. */
    const buscaExecucaoNome = wb.SheetNames.find(n => n.trim().toUpperCase() === 'BUSCA EXECUÇÃO' || n.trim().toUpperCase() === 'BUSCA EXECUCAO');
    let mapaObsEorder = new Map();
    let statsEorder = { abaEncontrada: !!buscaExecucaoNome, linhasLidas: 0, comConcat: 0 };
    if(buscaExecucaoNome){
      setLoading(true,'Lendo aba Busca Execução…','Cruzando pela coluna CONCAT', 66);
      await yieldUI();
      const wsBusca = wb.Sheets[buscaExecucaoNome];
      const linhasBusca = XLSX.utils.sheet_to_json(wsBusca, {defval:null, raw:true});
      statsEorder.linhasLidas = linhasBusca.length;
      for(const lb of linhasBusca){
        const chave = lb[COLBE.concat];
        if(chave==null || String(chave).trim()==='') continue;
        statsEorder.comConcat++;
        const chaveNorm = normalizeConcat(chave);
        if(chaveNorm && !mapaObsEorder.has(chaveNorm)) mapaObsEorder.set(chaveNorm, lb[COLBE.obsEorder]);
      }
    }
    S.obsEorderStats = statsEorder;

    /* Aba opcional TMA — cruza pelo Número da incidência e traz CONVERGENCIA.
       Apenas a classe IMPROCEDENTE-IMPRODUTIVO gera sinalização visual. */
    let mapaTma=new Map();
    let tmaNome=wb.SheetNames.find(n=>/^(BASE\s*)?TMA(E)?$/i.test(String(n).trim()));
    if(!tmaNome){
      tmaNome=wb.SheetNames.find(n=>{
        try{
          const sample=XLSX.utils.sheet_to_json(wb.Sheets[n],{defval:null,raw:true,range:0}).slice(0,3);
          return sample.some(r=>Object.keys(r||{}).some(k=>normalizeHeaderKey(k)==='CONVERGENCIA'));
        }catch(_){return false}
      });
    }
    if(tmaNome){
      setLoading(true,'Lendo base TMA…','Identificando incidências improdutivas',70);
      await yieldUI();
      const tmaRows=XLSX.utils.sheet_to_json(wb.Sheets[tmaNome],{defval:null,raw:true});
      for(const tr of tmaRows){
        const keys=Object.keys(tr||{});
        const numeroKey=keys.find(k=>['NUMERO','NUMERODAINCIDENCIA','INCIDENCIA','NINCIDENCIA'].includes(normalizeHeaderKey(k)));
        const convKey=keys.find(k=>normalizeHeaderKey(k)==='CONVERGENCIA');
        if(!numeroKey||!convKey)continue;
        const nk=normalizeNumero(tr[numeroKey]);
        if(nk&&!mapaTma.has(nk))mapaTma.set(nk,tr[convKey]);
      }
    }

    processRawRows(rows, file.name, mapaObsEorder,{mapaTma});
  }catch(err){
    console.error(err);
    setLoading(false);
    alert('Não foi possível ler o arquivo. Verifique se é um .xlsx válido exportado da operação.\n\nDetalhe técnico: '+err.message);
  }
}

function processRawRows(rows, fileName, mapaObsEorder, options){
  options=options||{};
  S.principalReimportRequired=false;
  normalizePrincipalRows(rows);
  const stats = { totalLido:rows.length, semData:0, semCliente:0, semEquipe:0, causaExcluidaReinc:0, elegiveis:0, grupos:0, clientesUnicos:0, clientesReincidentes:0, totalReincidencias:0 };
  const polos=new Set(), sucursais=new Set(), equipes=new Set(), causas=new Set(), processos=new Set(), nts=new Set(), anos=new Set(), meses=new Set();
  mapaObsEorder = mapaObsEorder || new Map();
  const mapaTma = options.mapaTma || new Map();
  let obsEorderEncontradas = 0;

  for(const r of rows){
    const d = parseDateVal(r[COL.dataFim]);
    r.__dataInicio = parseDateVal(r[COL.dataInicio]);
    r.__dataFim = d;
    r.__dataFimValida = !!d;
    if(!d) stats.semData++;
    // Referência temporal única da plataforma: Data Fim.
    // As colunas auxiliares Ano/Mês não devem deslocar registros para outro período.
    r.__ano = d ? d.getFullYear() : null;
    r.__mes = d ? d.getMonth()+1 : null;
    r.__classificacao = null;
    r.__grupoMesId = null; r.__posicaoReinc = null; r.__qtdGrupoMes = null; r.__qtdReincGrupoMes = null;
    r.__incGeradora = null; r.__equipeGeradora = null; r.__diasDesdeAnterior = null;
    r.__dataPrimeiraGrupo = null; r.__ultimaEquipeGrupo = null;
    r.__obsEorder = r.__obsEorder==null
      ? (r['Observações Eorder']!=null ? r['Observações Eorder'] : (r['Observacao Eorder']!=null?r['Observacao Eorder']:null))
      : r.__obsEorder;
    r.__dataFimExecucao = r.__dataFimExecucao==null
      ? (r['Data Fim Execução']!=null ? r['Data Fim Execução'] : (r['Data fim Execução']!=null?r['Data fim Execução']:null))
      : r.__dataFimExecucao;

    const numeroTma=normalizeNumero(r[COL.numero]);
    const convergenciaTma=
      (numeroTma&&mapaTma.has(numeroTma) ? mapaTma.get(numeroTma) : null) ??
      r[COL.convergencia] ??
      r['Convergência'] ??
      r['Convergencia'] ??
      null;
    r.__convergenciaTma=convergenciaTma;
    r.__improdutivo=normCausa(convergenciaTma)==='IMPROCEDENTE-IMPRODUTIVO';

    if(r[COL.concat]!=null && String(r[COL.concat]).trim()!==''){
      const chaveNorm = normalizeConcat(r[COL.concat]);
      if(chaveNorm && mapaObsEorder.has(chaveNorm)){
        const v = mapaObsEorder.get(chaveNorm);
        if(v!=null && String(v).trim()!==''){ r.__obsEorder = v; obsEorderEncontradas++; }
      }
    }

    if(r[COL.polo]) polos.add(r[COL.polo]);
    if(r[COL.sucursal]) sucursais.add(r[COL.sucursal]);
    if(hasValidValue(r[COL.equipeDesl])) equipes.add(String(r[COL.equipeDesl]).trim());
    if(r[COL.causa]) causas.add(r[COL.causa]);
    if(r[COL.processo]) processos.add(r[COL.processo]);
    if(hasValidValue(r[COL.nt])) nts.add(String(r[COL.nt]).trim());
    if(r.__ano) anos.add(r.__ano);
    if(r.__mes) meses.add(r.__mes);
  }

  setLoading(true,'Agrupando por cliente e mês…','Classificando geradoras e reincidências', 74);

  S.baseCompleta = rows;
  S.fileName = fileName;
  S.distinct.polos = [...polos].sort();
  S.distinct.sucursais = [...sucursais].sort();
  S.distinct.equipes = [...equipes].sort();
  S.distinct.causas = [...causas].sort();
  gcRefreshHistoricalUnmappedCauses();
  S.distinct.processos = [...processos].sort();
  S.distinct.nts = [...nts].sort((a,b)=>String(a).localeCompare(String(b),'pt-BR',{numeric:true}));
  S.distinct.anos = [...anos].sort((a,b)=>a-b);
  S.distinct.meses = [...meses].sort((a,b)=>a-b);
  S.obsEorderStats = Object.assign({}, S.obsEorderStats, { correspondencias: obsEorderEncontradas });

  setTimeout(()=>{ buildReincidenciaMensal(rows, stats, options); }, 30);
}

/* ============================================================
   5. PROCESSING ENGINE — REINCIDÊNCIA DENTRO DO MÊS
   Regra: agrupamento por Nº Cliente + Ano/Mês da Data Fim (não é
   janela de 30 dias — reinicia todo mês). A 1ª ocorrência do mês
   é GERADORA; as demais são REINCIDENTE. "Inc. Geradora" e
   "Equipe Geradora" referenciam a ocorrência/equipe IMEDIATAMENTE
   ANTERIOR dentro do mesmo grupo (a própria, quando é a GERADORA).
   Só entra na contagem quem teve Equipe Desl. de fato (ocorrências
   com "---" — sem equipe deslocada — ficam fora da reincidência).
   ============================================================ */
function buildReincidenciaMensal(baseRows, stats, options){
  options=options||{};
  const byGroup = new Map();

  for(const r of baseRows){
    if(!isValidClientId(r[COL.nCliente])){ stats.semCliente++; continue; }
    const causaN = normCausa(r[COL.causa]);
    if(!CAUSAS_PERMITIDAS_GERAL.has(causaN)){ stats.causaExcluidaReinc++; continue; }
    if(!hasValidValue(r[COL.equipeDesl])){ stats.semEquipe++; continue; }
    if(!r.__dataFimValida || !r.__ano || !r.__mes){ continue; }
    const cli = String(r[COL.nCliente]).trim();
    const gkey = cli+'|'+r.__ano+'-'+String(r.__mes).padStart(2,'0');
    if(!byGroup.has(gkey)) byGroup.set(gkey, []);
    byGroup.get(gkey).push(r);
  }

  const clientesSet = new Set();
  const clientesComReinc = new Set();
  let totalReinc = 0, elegiveis = 0;

  for(const [gkey, rows] of byGroup){
    rows.sort((a,b)=> (a.__dataFim - b.__dataFim) || String(a[COL.numero]).localeCompare(String(b[COL.numero])));
    const cli = gkey.split('|')[0];
    clientesSet.add(cli);
    const n = rows.length;
    elegiveis += n;
    const primeiraData = rows[0].__dataFim;
    const ultimaEquipeGrupo = rows[n-1][COL.equipeDesl];
    rows.forEach((row,i)=>{
      row.__grupoMesId = gkey;
      row.__posicaoReinc = i;
      row.__qtdGrupoMes = n;
      row.__qtdReincGrupoMes = n-1;
      row.__dataPrimeiraGrupo = primeiraData;
      row.__ultimaEquipeGrupo = ultimaEquipeGrupo;
      if(i===0){
        row.__classificacao = 'GERADORA';
        row.__incGeradora = row[COL.numero];
        row.__equipeGeradora = row[COL.equipeDesl];
      } else {
        row.__classificacao = 'REINCIDENTE';
        row.__incGeradora = rows[i-1][COL.numero];
        row.__equipeGeradora = rows[i-1][COL.equipeDesl];
        row.__diasDesdeAnterior = Math.floor((row.__dataFim - rows[i-1].__dataFim)/86400000);
        totalReinc++;
        clientesComReinc.add(cli);
      }
    });
  }

  baseRows.forEach(r=>{ if(!r.__classificacao) r.__classificacao='NÃO ANALISADA'; });

  stats.grupos = byGroup.size;
  stats.elegiveis = elegiveis;
  stats.clientesUnicos = clientesSet.size;
  stats.clientesReincidentes = clientesComReinc.size;
  stats.totalReincidencias = totalReinc;
  S.stats = stats;
  S.processedAt = options.processedAt ? (parseDateVal(options.processedAt)||new Date()) : new Date();

  setLoading(true,'Finalizando…','Preparando a visão cliente', 95);
  setTimeout(()=>{
    onDataReady(!!options.isRestore);
    if(options.persistRepair)salvarBasePrincipalLocal();
  }, 150);
}

function onDataReady(isRestore){
  setLoading(false);
  invalidateCache(true);
  refreshNavAvailability();
  document.getElementById('sidebarFoot').innerHTML =
    `<b style="color:#eafaf2">${esc(S.fileName)}</b><br>${fmtNum(S.stats.totalLido)} registros · ${fmtDateTime(S.processedAt)}`;
  document.getElementById('filterbar').classList.remove('hidden');
  if(S.baseReincidencia.length){
    vincularReincidenciaComBasePrincipal();
    if(S.fiscalizacaoBase.length)linkFiscalizacaoToReincidencia();
    if(!isRestore) salvarBaseReincidenciaLocal();
  }
  enrichValidationBase();
  enrichCallbackBase();
  if(S.validationBase.length && !isRestore) salvarBaseValidacaoLocal();
  refreshNavAvailability();
  renderFilterBar();
  renderUploadSummary();

  // Nunca trocar a página escolhida pelo usuário durante a carga.
  const abaAtual=S.currentTab;
  const abaSolicitada=typeof tabInicialDaUrl==='function'
    ? tabInicialDaUrl()
    : 'dashboard';

  if(abaAtual&&abaAtual!=='upload'){
    switchTab(abaAtual);
  }else if(
    [
      'dashboard','visaoCliente','visaoEquipe','diagnostico',
      'analiseCausa','acao','ordem2','ordem2Diagnostico',
      'validacaoPos','callbackContingencia'
    ].includes(abaSolicitada)
  ){
    switchTab(
      abaSolicitada==='dashboard' ? 'visaoCliente' : abaSolicitada
    );
  }

  if(!isRestore) salvarBasePrincipalLocal();
}
function refreshNavAvailability(){
  const hasReincData=S.baseCompleta.length>0||S.baseReincidencia.length>0;
  const hasActionData=hasReincData||S.fiscalizacaoBase.length>0;
  document.querySelectorAll('.nav-item[data-tab]').forEach(btn=>{
    const tab=btn.dataset.tab;
    if(tab==='upload')return;
    const enabled=tab==='dashboard'
      ? hasActionData
      : tab==='ordem2'
        ? S.baseCompleta.length>0
      : tab==='validacaoPos'
        ? S.validationBase.length>0
        : tab==='callbackContingencia'
          ? S.callbackBase.length>0||Object.keys(S.callbackHistoryBase||{}).length>0
        : hasReincData;
    if(enabled)btn.removeAttribute('disabled');else btn.setAttribute('disabled','');
  });
  document.querySelectorAll('.reincidente-tab[data-inner-tab]').forEach(btn=>{
    const tab=btn.dataset.innerTab;
    btn.disabled=tab==='acao'?!hasActionData:!hasReincData;
  });
  document.querySelectorAll('.ordem2-tab[data-order2-tab]').forEach(btn=>{btn.disabled=!S.baseCompleta.length});
  const foot=document.getElementById('sidebarFoot');
  if(!foot)return;
  const parts=[];
  if(S.baseCompleta.length)parts.push(`${fmtNum(S.baseCompleta.length)} incidências`);
  if(S.baseReincidencia.length)parts.push(`${fmtNum(S.baseReincidencia.length)} reincidências`);
  if(S.callbackSourceBase.length)parts.push(`${fmtNum(S.callbackSourceBase.length)} registros Modal`);
  if(S.callbackBase.length)parts.push(`${fmtNum(S.callbackBase.length)} callbacks ativos`);
  if(Object.keys(S.callbackHistoryBase||{}).length)parts.push(`${fmtNum(Object.keys(S.callbackHistoryBase).length)} no histórico`);
  if(S.callbackAvisosBase.length)parts.push(`${fmtNum(S.callbackAvisosStats.incidenciasUnicas||S.validationBase.length)} incidências geonline`);
  if(S.fiscalizacaoBase.length)parts.push(`${fmtNum(S.fiscalizacaoBase.length)} fiscalizações`);
  foot.innerHTML=parts.length?`<b style="color:#eafaf2">Bases carregadas</b><br>${parts.join(' · ')}`:'Nenhuma base carregada';
}

/* ============================================================
   5B. UPLOAD DA BASE DE REINCIDÊNCIA (opcional — Parâmetro Conexão)
   ============================================================ */
async function handleReincidenciaFile(file){
  try{
    setLoading(true,'Lendo base de reincidência…', file.name, 20);
    await yieldUI();
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, {type:'array', cellDates:true, dense:true});
    const wsName = wb.SheetNames[0];
    const ws = wb.Sheets[wsName];
    setLoading(true,'Interpretando planilha de reincidência…','', 55);
    await yieldUI();
    // A planilha de referência costuma ter linhas de título/em branco antes
    // do cabeçalho real — procura a linha que contém "Número" para achar o header.
    const raw = XLSX.utils.sheet_to_json(ws, {header:1, defval:null, raw:true});
    let headerRowIdx = raw.findIndex(row => row.some(cell => typeof cell==='string' && cell.trim()===COL2.numero));
    if(headerRowIdx === -1) headerRowIdx = 0;
    const header = raw[headerRowIdx];
    const rows = [];
    for(let i=headerRowIdx+1; i<raw.length; i++){
      const rowArr = raw[i];
      if(!rowArr || rowArr.every(c=>c==null || c==='')) continue;
      const obj = {};
      header.forEach((h,ci)=>{ if(h) obj[h] = rowArr[ci]; });
      rows.push(obj);
    }
    setLoading(true,'Processando linhas de reincidência…', `${fmtNum(rows.length)} linhas encontradas`, 80);
    await yieldUI();
    processReincidenciaRows(rows, file.name);
  }catch(err){
    console.error(err);
    setLoading(false);
    alert('Não foi possível ler a base de reincidência. Verifique se é um .xlsx válido.\n\nDetalhe técnico: '+err.message);
  }
}
function processReincidenciaRows(rows, fileName, options={}){
  const normalized=normalizeReincidenciaRows(rows);
  rows=normalized.rows;
  const stats = { totalLido:rows.length, semCliente:0, semData:0, vinculadas:0, reincidentesVinculadas:0 };
  const out = [];
  for(const r of rows){
    const cli = r[COL2.nCliente];
    if(!isValidClientId(cli)){ stats.semCliente++; continue; }
    const d = parseDateVal(r[COL2.dataFim]);
    if(!d){ stats.semData++; continue; }
    r.__dataInicio = parseDateVal(r[COL2.dataInicio]);
    r.__dataFim = d;
    // A reincidência também é agrupada exclusivamente pela Data Fim.
    r.__ano = d.getFullYear();
    r.__mes = d.getMonth()+1;
    r.__processoReincidencia = 'Não identificado';
    out.push(r);
  }
  S.baseReincidencia = out;
  S.reincidenciaFileName = fileName;
  S.reincidenciaProcessedAt = new Date();
  vincularReincidenciaComBasePrincipal(stats);
  if(S.fiscalizacaoBase.length)linkFiscalizacaoToReincidencia();
  S.reincidenciaStats = stats;
  setLoading(false);
  enrichValidationBase();
  invalidateCache(true);
  refreshNavAvailability();
  renderUploadSummary();
  if(S.currentTab !== 'upload'){ rerenderActiveTab(); }
  if(!options.skipPersist)salvarBaseReincidenciaLocal();
}
function fiscalizacaoTitleCase(value){
  return String(value==null?'':value).trim().replace(/\s+/g,' ').toLocaleLowerCase('pt-BR').replace(/(^|[\s'-])([a-záàâãéèêíïóôõöúç])/g,(m,p,c)=>p+c.toLocaleUpperCase('pt-BR'));
}
function fiscalizacaoYesNo(value){
  const key=normalizeHeaderKey(value);
  return key==='SIM'?'SIM':key==='NAO'?'NÃO':(hasValidValue(value)?String(value).trim():'Não informado');
}
function fiscalizacaoCanonicalRow(source,mapping,index){
  /* Preserva todas as respostas do Forms para que o drill-down mostre
     também tratativas e campos adicionais criados pelos supervisores. */
  const row={...source};
  for(const canonical of Object.values(COLF)){
    const original=mapping.get(canonical);
    row[canonical]=original?source[original]:null;
  }
  row[COLF.supervisor]=fiscalizacaoTitleCase(row[COLF.supervisor]);
  row[COLF.confirmado]=fiscalizacaoYesNo(row[COLF.confirmado]);
  row.__dataFiscalizacao=parseDateVal(row[COLF.data]);
  row.__clienteKey=normalizeNumero(row[COLF.cliente]);
  row.__incidenciaKey=normalizeNumero(row[COLF.incidencia]);
  row.__rowId=`fis-${normalizeNumero(row[COLF.id])||index+1}-${index}`;
  return row;
}
function fiscalizacaoLevenshtein(a,b){
  a=String(a||'');b=String(b||'');
  if(a===b)return 0;if(!a.length)return b.length;if(!b.length)return a.length;
  const prev=Array.from({length:b.length+1},(_,i)=>i),curr=new Array(b.length+1);
  for(let i=1;i<=a.length;i++){
    curr[0]=i;
    for(let j=1;j<=b.length;j++)curr[j]=Math.min(curr[j-1]+1,prev[j]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));
    for(let j=0;j<=b.length;j++)prev[j]=curr[j];
  }
  return prev[b.length];
}
function fiscalizacaoMatchClient(clientKey,candidateKeys){
  if(!clientKey)return {key:'',quality:'revisao',score:0,reason:'Número do cliente não informado'};
  if(candidateKeys.has(clientKey))return {key:clientKey,quality:'confirmado',score:100,reason:'Número do cliente normalizado com correspondência exata'};
  if(clientKey.length<6)return {key:'',quality:'revisao',score:0,reason:'Número curto demais para vínculo aproximado seguro'};
  const ranked=[];
  for(const key of candidateKeys){
    if(Math.abs(key.length-clientKey.length)>1||key.length<6)continue;
    const distance=fiscalizacaoLevenshtein(clientKey,key);
    let score=0,reason='';
    if(distance===1){score=92;reason='Uma diferença de digitação no Número do Cliente'}
    else if(distance===2&&clientKey.length>=8){score=84;reason='Duas diferenças de digitação no Número do Cliente'}
    if(clientKey.slice(-6)===key.slice(-6)){score=Math.max(score,89);reason='Seis últimos dígitos coincidentes'}
    if(score)ranked.push({key,score,reason,distance});
  }
  ranked.sort((a,b)=>b.score-a.score||a.distance-b.distance||a.key.localeCompare(b.key));
  const first=ranked[0],second=ranked[1];
  if(first&&first.score>=89&&(!second||first.score-second.score>=3))return {...first,quality:'provavel'};
  return {key:'',quality:'revisao',score:first?.score||0,reason:first?'Mais de um cliente possui compatibilidade semelhante':'Nenhuma correspondência segura encontrada'};
}
function fiscalizacaoRange(days,hasRecurrence){
  if(!hasRecurrence)return 'Sem nova reincidência';
  if(days<=1)return 'Até 24h';
  if(days<=7)return '2 a 7 dias';
  if(days<=15)return '8 a 15 dias';
  if(days<=30)return '16 a 30 dias';
  return 'Acima de 30 dias';
}
function fiscalizacaoRecurrenceIncidentKey(item){
  return normalizeNumero(item&&item[COL2.numeroRein])||normalizeNumero(item&&item[COL2.numero]);
}
function fiscalizacaoRecurrenceEventDate(item){
  return parseDateVal(item&&item.__nextDataFim)||parseDateVal(item&&item.__dataFim)||parseDateVal(item&&item[COL2.dataFim]);
}
function fiscalizacaoIndicator(){
  const value=S.fiscalizacaoFilters&&S.fiscalizacaoFilters.indicador;
  return value==='geral'||value==='grupo'?value:'conexao';
}
function fiscalizacaoIndicatorLabel(){
  return recurrenceIndicatorLabel(fiscalizacaoIndicator());
}
function fiscalizacaoIndicatorSourceLabel(){
  const indicator=fiscalizacaoIndicator();
  if(indicator==='grupo')return 'BASE INCIDÊNCIA - REINCIDÊNCIA + Agrupamento de Causas';
  return indicator==='geral'?'BASE INCIDÊNCIA - REINCIDÊNCIA':'Base Reincidente';
}
function fiscalizacaoGeneralEligible(row){
  return !!row&&!isAtendimentoRemoto(row)&&isValidClientId(row[COL.nCliente])&&
    CAUSAS_PERMITIDAS_GERAL.has(normCausa(row[COL.causa]))&&hasValidValue(row[COL.equipeDesl])&&!!row.__dataFimValida;
}
/* No indicador Geral, o histórico é calculado sobre a base central. Cada
   retorno elegível da cadeia de 30 dias é adaptado para a mesma estrutura
   analítica usada pela Base Reincidente, sem misturar ou duplicar fontes. */
function fiscalizacaoGeneralRecurrences(){
  const eligible=S.baseCompleta.filter(fiscalizacaoGeneralEligible);
  const byClient=new Map(),events=[];
  for(const row of eligible){
    const key=normalizeNumero(row[COL.nCliente]);if(!key)continue;
    if(!byClient.has(key))byClient.set(key,[]);byClient.get(key).push(row);
  }
  for(const rows of byClient.values()){
    rows.sort((a,b)=>(a.__dataFim-b.__dataFim)||String(a[COL.numero]||'').localeCompare(String(b[COL.numero]||'')));
    let previous=null;
    for(const current of rows){
      if(previous&&current.__dataFim-previous.__dataFim<=30*86400000)events.push({current,previous});
      previous=current;
    }
  }
  return events.map(({current,previous})=>{
    return {
      [COL2.nCliente]:current[COL.nCliente],
      [COL2.numero]:previous?.[COL.numero]||'',
      [COL2.numeroRein]:current[COL.numero]||'',
      [COL2.dataFim]:previous?.[COL.dataFim]||previous?.__dataFim||null,
      [COL2.causa]:previous?.[COL.causa]||'',
      [COL2.equipe]:previous?.[COL.equipeDesl]||'',
      [COL2.processo]:current[COL.processo]||'',
      __dataFim:previous?.__dataFim||null,
      __nextDataFim:current.__dataFim||null,
      __nextCausa:current[COL.causa]||'',
      __nextEquipeDesl:current[COL.equipeDesl]||'',
      __prevMain:previous,
      __nextMain:current,
      __fiscalIndicator:'geral'
    };
  });
}
/* O indicador por Grupo usa a base central e preserva relações multigrupo.
   Cada nova incidência aparece uma única vez, ainda que as duas causas
   compartilhem mais de um grupo. */
function fiscalizacaoGroupRecurrences(){
  return allGroupRecurrenceEvents().map(event=>{
    const current=event.row,previous=event.previous;
    return {
      [COL2.nCliente]:current?.[COL.nCliente]||'',
      [COL2.numero]:previous?.[COL.numero]||'',
      [COL2.numeroRein]:current?.[COL.numero]||'',
      [COL2.dataFim]:previous?.[COL.dataFim]||previous?.__dataFim||null,
      [COL2.causa]:previous?.[COL.causa]||'',
      [COL2.equipe]:previous?.[COL.equipeDesl]||'',
      [COL2.processo]:current?.[COL.processo]||'',
      __dataFim:previous?.__dataFim||null,
      __nextDataFim:current?.__dataFim||null,
      __nextCausa:current?.[COL.causa]||'',
      __nextEquipeDesl:current?.[COL.equipeDesl]||'',
      __prevMain:previous,
      __nextMain:current,
      __fiscalIndicator:'grupo',
      __group:event.group||'',
      __groups:event.groups||[]
    };
  });
}
let _fiscalizacaoActiveRecurrences=[];
function fiscalizacaoRecurrenceUniverse(){
  const indicator=fiscalizacaoIndicator();
  if(indicator==='geral')return fiscalizacaoGeneralRecurrences();
  if(indicator==='grupo')return fiscalizacaoGroupRecurrences();
  return S.baseReincidencia;
}
function fiscalizacaoFindAnchor(linked,incidenceKey,inspectionDate){
  if(!incidenceKey)return null;
  const candidates=[];
  for(const item of linked){
    const previousKey=normalizeNumero(item[COL2.numero]),recurrentKey=normalizeNumero(item[COL2.numeroRein]);
    if(recurrentKey===incidenceKey){
      const date=parseDateVal(item.__nextDataFim)||parseDateVal(item.__dataFim)||parseDateVal(item[COL2.dataFim]);
      candidates.push({item,date,key:recurrentKey,role:'reincidente',priority:2});
    }else if(previousKey===incidenceKey){
      const date=parseDateVal(item.__dataFim)||parseDateVal(item[COL2.dataFim]);
      candidates.push({item,date,key:previousKey,role:'anterior',priority:1});
    }
  }
  candidates.sort((a,b)=>b.priority-a.priority||Math.abs((a.date||0)-(inspectionDate||0))-Math.abs((b.date||0)-(inspectionDate||0)));
  return candidates[0]||null;
}
function linkFiscalizacaoToReincidencia(){
  const recurrenceUniverse=fiscalizacaoRecurrenceUniverse();
  _fiscalizacaoActiveRecurrences=recurrenceUniverse;
  const byClient=new Map();
  for(const recurrence of recurrenceUniverse){
    const key=normalizeNumero(recurrence[COL2.nCliente]);if(!key)continue;
    if(!byClient.has(key))byClient.set(key,[]);
    byClient.get(key).push(recurrence);
  }
  for(const list of byClient.values())list.sort((a,b)=>(a.__dataFim||0)-(b.__dataFim||0));
  const candidateKeys=new Set(byClient.keys());
  for(const row of S.fiscalizacaoBase){
    row.__dataFiscalizacao=parseDateVal(row.__dataFiscalizacao)||parseDateVal(row[COLF.data]);
    row.__clienteKey=normalizeNumero(row.__clienteKey||row[COLF.cliente]);
    row.__incidenciaKey=normalizeNumero(row.__incidenciaKey||row[COLF.incidencia]);
    const match=fiscalizacaoMatchClient(row.__clienteKey,candidateKeys);
    row.__matchKey=match.key;row.__matchQuality=match.quality;row.__matchScore=match.score;row.__matchReason=match.reason;
    const linked=match.key?(byClient.get(match.key)||[]):[];
    row.__allLinkedRecurrences=linked.slice().sort((a,b)=>(fiscalizacaoRecurrenceEventDate(a)||0)-(fiscalizacaoRecurrenceEventDate(b)||0));
    row.__reincidenceRecordCount=row.__allLinkedRecurrences.length;
    row.__fiscalizedAndRecurrent=row.__reincidenceRecordCount>=2;
    row.__matchedClientRaw=linked[0]?.[COL2.nCliente]||null;
    const inspectionDay=row.__dataFiscalizacao?new Date(row.__dataFiscalizacao.getFullYear(),row.__dataFiscalizacao.getMonth(),row.__dataFiscalizacao.getDate()):null;
    const anchor=fiscalizacaoFindAnchor(linked,row.__incidenciaKey,inspectionDay);
    row.__anchorFound=!!anchor;row.__anchorDate=anchor?.date||inspectionDay;row.__anchorIncident=anchor?.key||row.__incidenciaKey||'';row.__anchorRole=anchor?.role||'não localizado';
    const threshold=row.__anchorDate;
    row.__futureRecurrences=threshold?linked.filter(item=>{
      const eventKey=fiscalizacaoRecurrenceIncidentKey(item),eventDate=fiscalizacaoRecurrenceEventDate(item);
      if(!eventKey||!eventDate)return false;
      /* A própria incidência fiscalizada nunca é resultado posterior.
         Se ela aparece como Número da ocorrência anterior e Número Rein
         representa outra incidência, o novo Número Rein continua elegível. */
      if(eventKey===row.__incidenciaKey)return false;
      return eventDate>threshold;
    }).sort((a,b)=>(fiscalizacaoRecurrenceEventDate(a)||0)-(fiscalizacaoRecurrenceEventDate(b)||0)):[];
    row.__nextRecurrence=row.__futureRecurrences[0]||null;
    row.__reincidiuApos=!!row.__nextRecurrence;
    row.__posteriorDate=row.__nextRecurrence?fiscalizacaoRecurrenceEventDate(row.__nextRecurrence):null;
    row.__intervalDays=row.__nextRecurrence&&threshold&&row.__posteriorDate?Math.max(0,Math.floor((row.__posteriorDate-threshold)/86400000)):null;
    row.__range=fiscalizacaoRange(row.__intervalDays,row.__reincidiuApos);
    row.__posteriorCause=row.__nextRecurrence?(row.__nextRecurrence.__nextCausa||row.__nextRecurrence[COL2.causa]||'Não informado'):'—';
    row.__posteriorIncidence=row.__nextRecurrence?(row.__nextRecurrence[COL2.numeroRein]||row.__nextRecurrence[COL2.numero]||'—'):'—';
  }
  const valid=S.fiscalizacaoBase.filter(row=>row.__clienteKey);
  const uniqueClients=new Map();
  for(const row of valid){
    const key=row.__clienteKey;
    const old=uniqueClients.get(key);
    if(!old||((row.__dataFiscalizacao||0)>(old.__dataFiscalizacao||0)))uniqueClients.set(key,row);
  }
  S.fiscalizacaoStats={
    totalLido:S.fiscalizacaoBase.length,
    semCliente:S.fiscalizacaoBase.length-valid.length,
    clientesUnicos:uniqueClients.size,
    incidenciasUnicas:new Set(S.fiscalizacaoBase.map(row=>row.__incidenciaKey).filter(Boolean)).size,
    vinculosConfirmados:[...uniqueClients.values()].filter(row=>row.__matchQuality==='confirmado').length,
    vinculosProvaveis:[...uniqueClients.values()].filter(row=>row.__matchQuality==='provavel').length,
    revisaoManual:[...uniqueClients.values()].filter(row=>row.__matchQuality==='revisao').length
  };
  S.fiscalizacaoVersion++;
}
function processFiscalizacaoRows(rows,fileName){
  const mapping=fiscalizacaoColumnSourceMap(rows.length?Object.keys(rows[0]):[]);
  const required=[COLF.cliente,COLF.supervisor,COLF.data,COLF.confirmado,COLF.observacao];
  const missing=required.filter(column=>!mapping.has(column));
  if(missing.length)throw new Error('A base Fiscalização Reincidente foi identificada, mas faltam as colunas: '+missing.join(', ')+'.');
  const normalized=rows.map((row,index)=>fiscalizacaoCanonicalRow(row,mapping,index)).filter(row=>Object.values(COLF).some(column=>hasValidValue(row[column])));
  S.fiscalizacaoBase=normalized;
  S.fiscalizacaoFileName=fileName;
  S.fiscalizacaoProcessedAt=new Date();
  S.fiscalizacaoPage=1;
  linkFiscalizacaoToReincidencia();
  salvarFiscalizacaoLocal();
  setLoading(false);
  refreshNavAvailability();renderUploadSummary();
  if(S.currentTab!=='upload')rerenderActiveTab(true);
  showFiscalizacaoImportResult();
}
function showFiscalizacaoImportResult(){
  const stats=S.fiscalizacaoStats;
  document.getElementById('modalBox').classList.remove('wide');
  document.getElementById('modalTitle').textContent='Fiscalização Reincidente importada';
  document.getElementById('modalBody').innerHTML=`
    <div class="tag-note" style="color:var(--brand-dark)">✓ Base reconhecida e direcionada para <b>Ação › Fiscalização Reincidente</b></div>
    <div class="grid cols-3" style="margin-top:12px">
      <div class="card kpi"><div class="label">Registros</div><div class="value">${fmtNum(stats.totalLido)}</div></div>
      <div class="card kpi accent"><div class="label">Clientes únicos</div><div class="value">${fmtNum(stats.clientesUnicos)}</div></div>
      <div class="card kpi"><div class="label">Incidências únicas</div><div class="value">${fmtNum(stats.incidenciasUnicas)}</div></div>
    </div>
    <div class="tag-note" style="margin-top:12px"><b>Chave de cruzamento:</b> exclusivamente o Número do Cliente. Zeros à esquerda, pontos, traços e espaços são normalizados. Correspondências incertas permanecem em Revisão manual.</div>
    <div style="display:flex;justify-content:flex-end;margin-top:12px"><button class="btn sm primary" onclick="document.getElementById('modalBg').classList.remove('show');S.actionView='fiscalizacao';switchTab('acao')">Abrir análise</button></div>`;
  document.getElementById('modalBg').classList.add('show');
}
/* O Processo das análises de reincidência vem exclusivamente da
   incidência reincidente (Número Rein) localizada na base central
   BASE INCIDÊNCIA - REINCIDÊNCIA. A base oficial de reincidência
   define o universo, mas não fornece o Processo exibido. */
function centralReincidenceProcess(row){
  const value=row&&row.__nextMain&&row.__nextMain[COL.processo];
  return hasValidValue(value)?String(value).trim():'Não identificado';
}
function centralGeneratorTeam(row){
  const value=row&&row.__prevMain&&row.__prevMain[COL.equipeDesl];
  const fallback=row&&row[COL2.equipe];
  return hasValidValue(value)?String(value).trim():(hasValidValue(fallback)?String(fallback).trim():'');
}
function syncDistinctProcessesFromRecurrence(){
  const values=new Set(S.distinct.processos||[]);
  for(const row of S.baseReincidencia){
    const process=centralReincidenceProcess(row);
    row.__processoReincidencia=process;
    values.add(process);
  }
  S.distinct.processos=[...values].sort((a,b)=>String(a).localeCompare(String(b),'pt-BR'));
}
function processValidationRows(rows,fileName,options={}){
  /* Compatibilidade com arquivos e versões anteriores. Validação e Callback
     agora consomem a mesma fonte central extracao_avisos_geonline. */
  processCallbackAvisosRows(rows,fileName,options);
}
function normalizeCallbackKey(v){
  const raw=String(v==null?'':v).trim().toUpperCase().replace(/[.,]0+$/,'');
  const key=raw.replace(/[^A-Z0-9]/g,'');
  return /^\d+$/.test(key)?(key.replace(/^0+/,'')||'0'):key;
}
function callbackNumber(v){
  if(v==null||String(v).trim()==='')return null;
  const n=Number(String(v).replace(',','.'));
  return Number.isFinite(n)?n:null;
}
function callbackDurationMinutes(v){
  if(v==null)return 0;
  if(typeof v==='number'&&Number.isFinite(v)){
    return v<2?Math.round(v*1440):Math.round(v);
  }
  const s=String(v).trim();
  const m=s.match(/(\d+)\s*:\s*(\d{1,2})/);
  if(m)return Number(m[1])*60+Number(m[2]);
  const h=s.match(/(\d+(?:[.,]\d+)?)\s*h/i);
  return h?Math.round(Number(h[1].replace(',','.'))*60):0;
}
function callbackDurationLabel(minutes){
  const total=Math.max(0,Math.round(minutes||0));
  const d=Math.floor(total/1440),h=Math.floor((total%1440)/60),m=total%60;
  if(d)return `${d}d ${String(h).padStart(2,'0')}h`;
  return `${String(h).padStart(2,'0')}h${String(m).padStart(2,'0')}`;
}
function callbackTension(v){
  const s=String(v==null?'':v).trim().toUpperCase();
  return s.startsWith('MT')?'MT':s.startsWith('BT')?'BT':(s||'Não informado');
}
function callbackPhoneCandidates(source){
  const out=[];
  if(!source)return out;
  for(const [header,raw] of Object.entries(source)){
    if(header.startsWith('__')||!hasValidValue(raw))continue;
    const key=normalizeHeaderKey(header);
    if(!/(TELEFONE|CELULAR|WHATSAPP|FONE|^TEL[0-9]|CONTATO[0-9])/.test(key))continue;
    const text=String(raw).trim().replace(/[.,]0+$/,'');
    const matches=text.match(/(?:\+?\s*55[\s.-]*)?(?:\(?\d{2}\)?[\s.-]*)?\d{4,5}[\s.-]*\d{4}/g);
    const parts=matches&&matches.length?matches:text.split(/\s*(?:;|\||,|\n)\s*/);
    for(const part of parts){
      let digits=String(part).replace(/\D/g,'');
      if(digits.startsWith('0')&&(digits.length===11||digits.length===12))digits=digits.slice(1);
      if(digits.length>=8&&digits.length<=13)out.push({display:String(part).trim(),digits,header});
    }
  }
  return out;
}
function collectCallbackPhones(row,avisoRows){
  const out=[],seen=new Set();
  for(const source of [...(avisoRows||[]),row]){
    for(const phone of callbackPhoneCandidates(source)){
      const key=phone.digits.slice(-11);
      if(seen.has(key))continue;
      seen.add(key);
      out.push({...phone,source:'extracao_avisos_geonline'});
    }
  }
  return out.slice(0,6).map((p,i)=>({...p,label:i===0?'Telefone principal':i===1?'Telefone secundário':`Telefone alternativo ${i-1}`}));
}
function enrichCallbackBase(){
  if(!S.callbackBase.length)return;
  const mainByNumber=new Map(),avisosByNumber=new Map();
  for(const row of S.baseCompleta){
    const key=normalizeCallbackKey(row[COL.numero]);
    if(key&&!mainByNumber.has(key))mainByNumber.set(key,row);
  }
  for(const row of S.callbackAvisosBase){
    const key=normalizeCallbackKey(callbackAvisoValue(row,[COLAV.numero,'Número da Incidência','Incidência']));
    if(!key)continue;
    if(!avisosByNumber.has(key))avisosByNumber.set(key,[]);
    avisosByNumber.get(key).push(row);
  }
  for(const row of S.callbackBase){
    row.__callbackKey=normalizeCallbackKey(row[COLCB.numero]);
    row.__data=parseDateVal(row.__data)||parseDateVal(row[COLCB.data]);
    row.__durationMinutes=callbackDurationMinutes(row[COLCB.duracao]);
    row.__tension=callbackTension(row[COLCB.nivelTensao]);
    row.__avisos=callbackNumber(row[COLCB.avisos]);
    row.__cliAfAtual=callbackNumber(row[COLCB.cliAfAtual])||0;
    const main=mainByNumber.get(row.__callbackKey)||null;
    const avisoRows=avisosByNumber.get(row.__callbackKey)||[];
    const avisoPrincipal=avisoRows.find(r=>callbackPhoneCandidates(r).length)||avisoRows[0]||null;
    row.__main=main;
    row.__avisosRows=avisoRows;
    row.__client=callbackAvisoValue(avisoPrincipal,[COLAV.nCliente,'Número Cliente','Numero Cliente','Código Cliente','Codigo Cliente','Cliente'])||
      (main&&hasValidValue(main[COL.nCliente])?String(main[COL.nCliente]).trim():'');
    row.__clientName=callbackAvisoValue(avisoPrincipal,[COLAV.nomeCliente,'Nome do Cliente','Cliente Nome'])||'';
    row.__phones=collectCallbackPhones(row,avisoRows);
  }
}
function avisosGeonlineRecordKey(row){
  const notice=callbackAvisoValue(row,[COLAV.numeroAviso,'Número Aviso','Nº Aviso']);
  if(hasValidValue(notice))return `aviso:${normalizeCallbackKey(notice)}`;
  const incidence=normalizeCallbackKey(callbackAvisoValue(row,[COLAV.numero,'Número da Incidência','Incidência']));
  const client=normalizeCallbackKey(callbackAvisoValue(row,[COLAV.nCliente,'Número Cliente','Código Cliente','Cliente']));
  const phones=callbackPhoneCandidates(row).map(phone=>phone.digits.slice(-11)).sort().join('|');
  const date=callbackAvisoValue(row,[COLV.dataFim,COLV.dataInicio,'Data','Data da Incidência'])||'';
  return `linha:${incidence}|${client}|${phones}|${String(date).trim()}`;
}
function syncAvisosGeonlineConsumers(){
  normalizeAvisosGeonlineRows(S.callbackAvisosBase);
  const grouped=new Map();
  for(const source of S.callbackAvisosBase){
    const key=normalizeCallbackKey(callbackAvisoValue(source,[COLAV.numero,'Número da Incidência','Incidência']));
    if(!key)continue;
    if(!grouped.has(key))grouped.set(key,[]);
    grouped.get(key).push(source);
  }
  const validation=[];
  for(const [key,sources] of grouped){
    const row={};
    for(const source of sources){
      for(const [field,value] of Object.entries(source)){
        if(field.startsWith('__'))continue;
        if(!hasValidValue(row[field])&&hasValidValue(value))row[field]=value;
      }
    }
    row.__validationKey=key;
    row.__sourceRows=sources;
    row.__dataInicio=parseDateVal(row[COLV.dataInicio]);
    row.__dataFim=parseDateVal(row[COLV.dataFim])||row.__dataInicio;
    validation.push(row);
  }
  S.validationBase=validation.sort((a,b)=>(b.__dataFim||0)-(a.__dataFim||0));
  S.validationFileName=S.callbackAvisosFileName;
  S.validationProcessedAt=S.callbackAvisosProcessedAt;
  S.validationStats={
    totalLido:S.callbackAvisosStats.totalLido||S.callbackAvisosBase.length,
    novos:S.callbackAvisosStats.novos||0,atualizados:S.callbackAvisosStats.atualizados||0,
    duplicados:S.callbackAvisosStats.duplicados||0,semNumero:S.callbackAvisosStats.semNumero||0
  };
  enrichValidationBase();
  enrichCallbackBase();
  S.validationVersion++;
}
function processCallbackAvisosRows(rows,fileName,options={}){
  normalizeAvisosGeonlineRows(rows);
  const stats={totalLido:rows.length,comNumero:0,incidenciasUnicas:0,comTelefone:0,novos:0,atualizados:0,duplicados:0,semNumero:0};
  const merged=new Map();
  for(const previous of S.callbackAvisosBase){
    const recordKey=previous.__avisosCentralKey||avisosGeonlineRecordKey(previous);
    if(recordKey)merged.set(recordKey,previous);
  }
  const seen=new Set();
  for(const source of rows){
    const row={...source};
    const rawNumber=callbackAvisoValue(row,[COLAV.numero,'Número da Incidência','Numero da Incidencia','Incidência','Incidencia']);
    const key=normalizeCallbackKey(rawNumber);
    if(!key){stats.semNumero++;continue}
    stats.comNumero++;
    const recordKey=avisosGeonlineRecordKey(row);
    if(seen.has(recordKey)){stats.duplicados++;continue}
    seen.add(recordKey);
    const previous=merged.get(recordKey);
    row.__avisoKey=key;
    row.__avisosCentralKey=recordKey;
    row.__importedAt=previous&&previous.__importedAt?previous.__importedAt:new Date();
    row.__updatedAt=new Date();
    if(previous)stats.atualizados++;else stats.novos++;
    merged.set(recordKey,Object.assign({},previous||{},row));
  }
  const out=[...merged.values()],unique=new Set();
  for(const row of out){
    const key=normalizeCallbackKey(callbackAvisoValue(row,[COLAV.numero,'Número da Incidência','Incidência']));
    if(key)unique.add(key);
    if(callbackPhoneCandidates(row).length)stats.comTelefone++;
  }
  stats.incidenciasUnicas=unique.size;
  stats.totalCentral=out.length;
  S.callbackAvisosBase=out;
  S.callbackAvisosFileName=fileName;
  S.callbackAvisosProcessedAt=new Date();
  S.callbackAvisosStats=stats;
  S.callbackVersion++;
  syncAvisosGeonlineConsumers();
  for(const row of S.callbackBase){const entry=S.callbackHistoryBase[row.__callbackKey];if(entry)entry.row=callbackCleanRow(row)}
  setLoading(false);
  invalidateCache(true);
  refreshNavAvailability();
  renderUploadSummary();
  salvarBaseCallbackAvisosLocal();
  idbDelete('validacaoPos');
  salvarCallbackOperacaoLocal();
  if(!options.silent){
    showCentralImportResult('callbackAvisos',fileName,stats);
  }
  if(options.openTab!==false){
    switchTab(S.callbackBase.length?'callbackContingencia':'validacaoPos');
  }
}
function callbackLocalDateKey(value){
  const d=parseDateVal(value)||new Date(value);
  if(!(d instanceof Date)||isNaN(d))return '';
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function processCallbackRows(rows,fileName){
  normalizeCallbackRows(rows);
  const now=new Date();
  const stats={totalLido:rows.length,elegiveis:0,novos:0,atualizados:0,encerrados:0,duplicados:0,ignoradosAvisos:0,semNumero:0,novosCallback:0,atualizadosCallback:0};
  /* O Diagnóstico compara fotografias integrais da Tabela Modal. O filtro
     Nº Avisos = 0 ou 1 é aplicado somente mais abaixo, ao derivar a fila. */
  const hasPreviousSnapshot=!!S.callbackProcessedAt||S.callbackTransitions.length>0||S.callbackSourceBase.length>0;
  const previousSource=new Map(S.callbackSourceBase.map(row=>[normalizeCallbackKey(row[COLCB.numero]),row]).filter(([key])=>key));
  const fullCurrent=new Map(),fullSeen=new Set();
  for(const source of rows){
    const key=normalizeCallbackKey(source[COLCB.numero]);
    if(!key){stats.semNumero++;continue}
    if(fullSeen.has(key)){stats.duplicados++;continue}
    fullSeen.add(key);
    const previous=previousSource.get(key),historical=S.callbackHistoryBase[key]||{};
    const row={...source,__callbackKey:key};
    row.__importedAt=previous&&previous.__importedAt?previous.__importedAt:(historical.firstSeen||now);
    row.__updatedAt=now;
    row.__data=parseDateVal(row[COLCB.data]);
    row.__durationMinutes=callbackDurationMinutes(row[COLCB.duracao]);
    row.__avisos=callbackNumber(row[COLCB.avisos]);
    row.__cliAfAtual=callbackNumber(row[COLCB.cliAfAtual])||0;
    row.__tension=callbackTension(row[COLCB.nivelTensao]);
    fullCurrent.set(key,row);
  }
  /* A primeira carga apenas estabelece o estoque inicial. Movimentos passam
     a existir quando há uma fotografia anterior para comparação. */
  const entered=hasPreviousSnapshot?[...fullCurrent.keys()].filter(key=>!previousSource.has(key)):[];
  const exited=hasPreviousSnapshot?[...previousSource.keys()].filter(key=>!fullCurrent.has(key)):[];
  stats.novos=entered.length;
  stats.atualizados=[...fullCurrent.keys()].filter(key=>previousSource.has(key)).length;
  stats.encerrados=exited.length;
  /* A fonte permanece cheia, inclusive para consumidores futuros. */
  S.callbackSourceBase=rows.map(source=>callbackCleanRow(source));
  const previousActive=new Map(S.callbackBase.map(r=>[normalizeCallbackKey(r[COLCB.numero]),r]).filter(([k])=>k));
  const current=new Map();
  for(const [key,source] of fullCurrent){
    /* Todas as incidências ativas entram (sem filtro por Nº de Avisos). */
    stats.elegiveis++;
    const previous=previousActive.get(key);
    /* Cada arquivo é uma fotografia completa da contingência. Campos
       operacionais vêm exclusivamente da carga mais recente; o trabalho do
       analista continua separado em callbackContacts/callbackAssignments. */
    const row=Object.assign({},source);
    row.__callbackKey=key;
    const historical=S.callbackHistoryBase[key]||{};
    row.__importedAt=previous&&previous.__importedAt?previous.__importedAt:(historical.firstSeen||now);
    row.__updatedAt=now;
    row.__data=parseDateVal(row[COLCB.data]);
    row.__durationMinutes=callbackDurationMinutes(row[COLCB.duracao]);
    row.__avisos=notices;
    row.__cliAfAtual=callbackNumber(row[COLCB.cliAfAtual])||0;
    row.__tension=callbackTension(row[COLCB.nivelTensao]);
    if(previousActive.has(key))stats.atualizadosCallback++;else stats.novosCallback++;
    current.set(key,row);
  }
  const callbackEntered=[...current.keys()].filter(key=>!previousActive.has(key));
  for(const [key,row] of fullCurrent){
    const old=S.callbackHistoryBase[key]||{};
    S.callbackHistoryBase[key]={...old,key,row:callbackCleanRow(row),active:true,
      firstSeen:old.firstSeen||row.__importedAt||now,lastSeen:now,closedAt:null};
  }
  for(const key of exited){
    const row=previousSource.get(key),old=S.callbackHistoryBase[key]||{};
    S.callbackHistoryBase[key]={...old,key,row:callbackCleanRow(row),active:false,
      firstSeen:old.firstSeen||row.__importedAt||S.callbackProcessedAt||now,
      lastSeen:old.lastSeen||S.callbackProcessedAt||now,closedAt:now};
  }
  S.callbackTransitions.push({date:now,dateKey:callbackLocalDateKey(now),fileName,
    activeCount:fullCurrent.size,activeKeys:[...fullCurrent.keys()],entered,exited,updated:stats.atualizados,baseline:!hasPreviousSnapshot});
  S.callbackBase=[...current.values()].sort((a,b)=>(b.__durationMinutes||0)-(a.__durationMinutes||0));
  S.callbackFileName=fileName;
  S.callbackProcessedAt=now;
  if(typeof callbackNextRefresh!=='undefined')callbackNextRefresh=Date.now()+300000;
  S.callbackStats=stats;
  S.callbackVersion++;
  enrichCallbackBase();
  for(const row of S.callbackBase){
    const entry=S.callbackHistoryBase[row.__callbackKey];if(entry)entry.row=callbackCleanRow(row);
  }
  /* Novas incidências entram distribuídas de forma equilibrada quando já há
     analistas ativos. A desativação continua redistribuindo apenas casos abertos. */
  const activeAnalysts=callbackAnalystNames(true);
  if(activeAnalysts.length){
    const activeNames=new Set(activeAnalysts.map(a=>a.name));
    redistributeInactiveCallbackAssignments();
    const loads=new Map(activeAnalysts.map(a=>[a.name,0]));
    for(const row of S.callbackBase){
      const assigned=S.callbackAssignments[row.__callbackKey]||'';
      if(activeNames.has(assigned)&&!callbackIsFinalized(row))loads.set(assigned,loads.get(assigned)+1);
    }
    for(const row of S.callbackBase.filter(r=>!S.callbackAssignments[r.__callbackKey]&&!callbackIsFinalized(r))){
      const target=[...loads.entries()].sort((a,b)=>a[1]-b[1]||a[0].localeCompare(b[0],'pt-BR'))[0];
      S.callbackAssignments[row.__callbackKey]=target[0];loads.set(target[0],target[1]+1);
    }
    if(callbackEntered.length)S.callbackLastDistribution=now;
  }
  setLoading(false);
  refreshNavAvailability();
  renderUploadSummary();
  salvarBaseCallbackLocal();
  salvarCallbackOperacaoLocal();
  showCentralImportResult('callback',fileName,stats);
  switchTab('callbackContingencia');
}
function validationPhoneLabel(header,index,otherIndex){
  const key=normalizeHeaderKey(header);
  if(key===normalizeHeaderKey(COLV.telefone1)||key==='TELEFONEPRINCIPAL')return 'Telefone Principal';
  if(key===normalizeHeaderKey(COLV.telefone2)||key==='TELEFONESECUNDARIO')return 'Telefone Secundário';
  if(key.includes('ALTERNAT'))return 'Telefone Alternativo';
  return index===0?'Telefone Principal':`Outro número cadastrado${otherIndex>1?` ${otherIndex}`:''}`;
}
function collectValidationPhones(row,main,relatedValidationRows,relatedMainRows){
  const found=[],seen=new Set();
  const sources=[
    {data:row,source:'Base de validação'},
    {data:main,source:'Base principal'},
    ...(relatedValidationRows||[]).filter(item=>item!==row).map(data=>({data,source:'Base de validação · outro atendimento'})),
    ...(relatedMainRows||[]).filter(item=>item!==main).map(data=>({data,source:'Base principal · histórico do cliente'}))
  ];
  for(const source of sources){
    if(!source.data)continue;
    for(const [header,raw] of Object.entries(source.data)){
      if(header.startsWith('__')||!hasValidValue(raw))continue;
      const key=normalizeHeaderKey(header);
      if(!/(TELEFONE|CELULAR|WHATSAPP|FONE|^TEL[0-9]|CONTATO[0-9])/.test(key))continue;
      for(const part of String(raw).split(/\s*(?:;|\||,|\n|\/)\s*/)){
        const display=part.trim(),digits=display.replace(/\D/g,'');
        if(digits.length<8)continue;
        const dedupe=digits.slice(-11);
        if(seen.has(dedupe))continue;
        seen.add(dedupe);
        found.push({header,display,digits,label:'',source:source.source});
      }
    }
  }
  found.sort((a,b)=>{
    const rank=x=>{
      const k=normalizeHeaderKey(x.header);
      if(k===normalizeHeaderKey(COLV.telefone1)||k==='TELEFONEPRINCIPAL')return 0;
      if(k===normalizeHeaderKey(COLV.telefone2)||k==='TELEFONESECUNDARIO')return 1;
      if(k.includes('ALTERNAT'))return 2;
      return 3;
    };
    return rank(a)-rank(b);
  });
  let otherIndex=0;
  found.forEach((phone,index)=>{
    const known=normalizeHeaderKey(phone.header);
    if(known!==normalizeHeaderKey(COLV.telefone1)&&known!=='TELEFONEPRINCIPAL'&&known!==normalizeHeaderKey(COLV.telefone2)&&known!=='TELEFONESECUNDARIO'&&!known.includes('ALTERNAT'))otherIndex++;
    phone.label=validationPhoneLabel(phone.header,index,otherIndex);
  });
  return found;
}
function enrichValidationBase(){
  if(!S.validationBase.length)return;
  const mainByNumber=new Map(),mainByClient=new Map();
  for(const r of S.baseCompleta){
    const key=normalizeNumero(r[COL.numero]);
    if(key)mainByNumber.set(key,r);
    const clientKey=normalizeNumero(r[COL.nCliente]);
    if(clientKey){
      if(!mainByClient.has(clientKey))mainByClient.set(clientKey,[]);
      mainByClient.get(clientKey).push(r);
    }
  }
  const validationByClient=new Map();
  for(const row of S.validationBase){
    const main=mainByNumber.get(normalizeNumero(row[COLV.numero]))||null;
    const clientKey=normalizeNumero(row[COLV.nCliente]||(main&&main[COL.nCliente]));
    if(!clientKey)continue;
    if(!validationByClient.has(clientKey))validationByClient.set(clientKey,[]);
    validationByClient.get(clientKey).push(row);
  }
  const officialByPrevious=new Map(),officialByClient=new Map(),seenOfficial=new Set(),phonesByClient=new Map();
  for(const r of S.baseReincidencia){
    const key=normalizeNumero(r[COL2.numero]);
    if(key){
      const current=officialByPrevious.get(key);
      const dt=r.__nextDataInicio||r.__nextDataFim||null;
      if(!current||((dt||Infinity)<(current.__nextDataInicio||current.__nextDataFim||Infinity)))officialByPrevious.set(key,r);
    }
    const clientKey=normalizeNumero(r[COL2.nCliente]);
    const pairKey=`${clientKey}|${key}|${normalizeNumero(r.__nextNumero||r[COL2.numeroRein])}`;
    if(!clientKey||seenOfficial.has(pairKey)||isAtendimentoRemoto(r,COL2.causa))continue;
    seenOfficial.add(pairKey);
    if(!officialByClient.has(clientKey))officialByClient.set(clientKey,[]);
    officialByClient.get(clientKey).push(r);
  }
  for(const row of S.validationBase){
    const key=normalizeNumero(row[COLV.numero]);
    row.__validationKey=key;
    row.__dataInicio=row.__dataInicio instanceof Date?row.__dataInicio:parseDateVal(row[COLV.dataInicio]);
    row.__dataFim=row.__dataFim instanceof Date?row.__dataFim:parseDateVal(row[COLV.dataFim]);
    const main=mainByNumber.get(key)||null;
    row.__main=main;
    row.__processo=hasValidValue(row[COLV.processo])?row[COLV.processo]:(main?main[COL.processo]:null);
    const clientKey=normalizeNumero(row[COLV.nCliente]||(main&&main[COL.nCliente]));
    const phoneCacheKey=clientKey||`inc:${key}`;
    if(!phonesByClient.has(phoneCacheKey))phonesByClient.set(phoneCacheKey,collectValidationPhones(
      row,main,[...(row.__sourceRows||[]),...(validationByClient.get(clientKey)||[])],mainByClient.get(clientKey)
    ));
    row.__phones=phonesByClient.get(phoneCacheKey).map(phone=>({...phone}));
    row.__officialReincidence=officialByPrevious.get(key)||null;
    row.__reincNumero=null;row.__reincData=null;row.__reincHours=null;row.__reinc24=false;
    const off=row.__officialReincidence;
    if(off){
      const nextDate=off.__nextDataInicio||off.__nextDataFim||null;
      row.__reincNumero=off.__nextNumero||off[COL2.numeroRein]||null;
      row.__reincData=nextDate;
      if(nextDate&&row.__dataFim){
        const hours=(nextDate-row.__dataFim)/3600000;
        if(hours>=0){row.__reincHours=hours;row.__reinc24=hours<=24}
      }
    }
    const clientRows=(officialByClient.get(clientKey)||[]).slice().sort((a,b)=>{
      const ad=a.__nextDataInicio||a.__nextDataFim||a.__dataFim||0;
      const bd=b.__nextDataInicio||b.__nextDataFim||b.__dataFim||0;
      return bd-ad;
    });
    row.__reincHistory=clientRows.map(item=>{
      const previousDate=item.__dataFim||parseDateVal(item[COL2.dataFim])||null;
      const newDate=item.__nextDataInicio||item.__nextDataFim||null;
      const hours=previousDate&&newDate?(newDate-previousDate)/3600000:null;
      return {
        previousNumber:item[COL2.numero]||null,
        newNumber:item.__nextNumero||item[COL2.numeroRein]||null,
        previousDate,
        newDate,
        intervalHours:hours!=null&&hours>=0?hours:null,
        previousCause:(item.__prevMain&&item.__prevMain[COL.causa])||item[COL2.causa]||null,
        currentCause:item.__nextCausa||(item.__nextMain&&item.__nextMain[COL.causa])||null,
        previousTeam:(item.__prevMain&&item.__prevMain[COL.equipeDesl])||item[COL2.equipe]||null,
        currentTeam:item.__nextEquipeDesl||(item.__nextMain&&item.__nextMain[COL.equipeDesl])||null,
        status:(item.__nextMain&&item.__nextMain[COL.estado])||item[COL2.estado]||null
      };
    });
    row.__reincCount=row.__reincHistory.length;
    row.__isRecurrent=row.__reincCount>0;
    const last=row.__reincHistory[0]||null;
    row.__lastOccurrenceDate=last?(last.newDate||last.previousDate):null;
    row.__previousOccurrenceDate=last?last.previousDate:null;
    row.__previousCause=last?last.previousCause:null;
    row.__lastOccurrenceStatus=last?last.status:null;
    row.__lastReincIntervalHours=last?last.intervalHours:null;
  }
  S.validationVersion++;
}
function showCentralImportResult(type,fileName,stats){
  // V6: a plataforma não abre mais popup após cargas automáticas ou manuais.
  // O resultado permanece refletido nos cards, tabelas e indicadores.
  return;

  const isValidation=type==='validacao';
  const isCallback=type==='callback';
  const isCallbackAvisos=type==='callbackAvisos';
  const destination=isCallbackAvisos?'Fonte central › Validação Pós-Atendimento + Callback Contingência':isCallback?'Callback Contingência':isValidation?'Fonte central › Validação Pós-Atendimento + Callback Contingência':'Reincidente › Base oficial de reincidência';
  const details=isCallbackAvisos
    ? `<div class="grid cols-4" style="margin-top:12px"><div class="card kpi"><div class="label">Linhas lidas</div><div class="value">${fmtNum(stats.totalLido||0)}</div></div><div class="card kpi accent"><div class="label">Novos / atualizados</div><div class="value">${fmtNum(stats.novos||0)} / ${fmtNum(stats.atualizados||0)}</div></div><div class="card kpi warn"><div class="label">Incidências únicas</div><div class="value">${fmtNum(stats.incidenciasUnicas||0)}</div></div><div class="card kpi"><div class="label">Registros com telefone</div><div class="value">${fmtNum(stats.comTelefone||0)}</div></div></div>`
    : isCallback
    ? `<div class="grid cols-5" style="margin-top:12px"><div class="card kpi"><div class="label">Linhas lidas</div><div class="value">${fmtNum(stats.totalLido||0)}</div></div><div class="card kpi accent"><div class="label">Entraram na carteira</div><div class="value">${fmtNum(stats.novos||0)}</div></div><div class="card kpi warn"><div class="label">Permaneceram ativas</div><div class="value">${fmtNum(stats.atualizados||0)}</div></div><div class="card kpi"><div class="label">Saíram da carteira</div><div class="value">${fmtNum(stats.encerrados||0)}</div></div><div class="card kpi"><div class="label">Duplicados no arquivo</div><div class="value">${fmtNum(stats.duplicados||0)}</div></div></div>`
    : isValidation
    ? `<div class="grid cols-4" style="margin-top:12px"><div class="card kpi"><div class="label">Linhas lidas</div><div class="value">${fmtNum(stats.totalLido||0)}</div></div><div class="card kpi accent"><div class="label">Novos registros</div><div class="value">${fmtNum(stats.novos||0)}</div></div><div class="card kpi warn"><div class="label">Atualizados</div><div class="value">${fmtNum(stats.atualizados||0)}</div></div><div class="card kpi"><div class="label">Duplicados no arquivo</div><div class="value">${fmtNum(stats.duplicados||0)}</div></div></div>`
    : `<div class="tag-note" style="margin-top:12px">${fmtNum(stats.totalLido||0)} linha(s) lida(s) · ${fmtNum((stats.semCliente||0)+(stats.semData||0))} ignorada(s)</div>`;
  document.getElementById('modalTitle').textContent='Importar Base';
  document.getElementById('modalBody').innerHTML=`
    <div class="tag-note" style="color:var(--brand-dark)">✓ Base detectada automaticamente: <b>${isCallbackAvisos||isValidation?'extracao_avisos_geonline · fonte central':isCallback?'Tabela Incidência Modal':'Reincidência'}</b></div>
    <div class="mfield"><div class="k">Arquivo</div><div class="v">${esc(fileName)}</div></div>
    <div class="mfield"><div class="k">Destino</div><div class="v">${esc(destination)}</div></div>
    <div class="mfield"><div class="k">Regra</div><div class="v">${isCallbackAvisos||isValidation?'Uma única carga e um único armazenamento. A fonte alimenta simultaneamente a Validação Pós-Atendimento e o Callback Contingência; o vínculo com a Tabela Incidência Modal é 1:N pela coluna Número, mantendo NúmeroAviso separado e preservando todos os registros dos analistas.':isCallback?`A Tabela Incidência Modal completa foi preservada (${fmtNum(stats.totalLido||0)} registros). Somente a Carteira Ativa do Callback aplica Nº Avisos igual a 0 ou 1, resultando em ${fmtNum(stats.elegiveis||0)} elegível(is). Incidências ausentes saem da fila, mas contatos, observações, responsáveis e histórico permanecem salvos.`:'A base importada passa a ser a fonte oficial do indicador Reincidência Conexão.'}</div></div>
    ${details}`;
  document.getElementById('modalBox').classList.remove('wide');
  document.getElementById('modalBg').classList.add('show');
}
/* Vincula cada linha da base de Reincidência à base principal pelo
   Número da incidência, trazendo Processo, Polo, Sucursal, AL, Ponto
   Elétrico e Cli Af 3 min — assim os filtros gerais (Processo, Cli Af
   3 min etc.) funcionam também no Parâmetro "Reincidência Conexão".
   Chamada tanto ao subir a base de reincidência quanto ao subir/trocar
   a base principal, pra funcionar em qualquer ordem de upload. */
function vincularReincidenciaComBasePrincipal(statsOut){
  if(!S.baseReincidencia.length) return;
  const porNumero = new Map();
  for(const m of S.baseCompleta){
    const num = m[COL.numero];
    const key=normalizeNumero(num);
    if(key) porNumero.set(key, m);
  }
  let vinculadas = 0, reincidentesVinculadas=0;
  for(const r of S.baseReincidencia){
    const num = r[COL2.numero];
    const main = porNumero.get(normalizeNumero(num)) || null;
    const numeroReincidente =
      r[COL2.numeroRein] ??
      r[COL2.numeroRein2] ??
      r.__nextNumero ??
      null;
    const nextMain = porNumero.get(normalizeNumero(numeroReincidente)) || null;
    r.__prevMain=main;
    r.__nextMain=nextMain;
    if(main){
      r.__processo = main[COL.processo];
      r.__polo = main[COL.polo];
      r.__sucursal = main[COL.sucursal];
      r.__equipeAtribuida = main[COL.equipe];
      r.__al = main[COL.al];
      r.__pontoEletrico = main[COL.pontoEletrico];
      r.__cliAf3min = main[COL.cliAf3min];
      r.__turnoHoraFim = main[COL.turnoHoraFim];
      r.__tipoInstalacao = main[COL.tipoInstalacao];
      r.__dataInicio = r.__dataInicio || main.__dataInicio || parseDateVal(main[COL.dataInicio]);
      r.__linked = true;
      vinculadas++;
    } else {
      r.__processo = null; r.__polo = null; r.__sucursal = null; r.__equipeAtribuida = null;
      r.__al = null; r.__pontoEletrico = null; r.__cliAf3min = null; r.__turnoHoraFim = null;
      r.__tipoInstalacao = null; r.__linked = false;
    }
    if(nextMain){
      r.__nextNumero=nextMain[COL.numero];
      r.__nextDataInicio=nextMain.__dataInicio || parseDateVal(nextMain[COL.dataInicio]);
      r.__nextDataFim=nextMain.__dataFim || parseDateVal(nextMain[COL.dataFim]);
      r.__nextCausa=nextMain[COL.causa];
      r.__nextEquipeDesl=nextMain[COL.equipeDesl];
      r.__nextEquipeAtribuida=nextMain[COL.equipe];
      r.__nextProcesso=nextMain[COL.processo];
      r.__nextPolo=nextMain[COL.polo];
      r.__nextCliAf3min=nextMain[COL.cliAf3min];
      r.__nextTipoInstalacao=nextMain[COL.tipoInstalacao];
      r.__nextLinked=true;
      reincidentesVinculadas++;
    }else{
      r.__nextNumero=numeroReincidente||null; r.__nextDataInicio=null; r.__nextDataFim=null;
      r.__nextCausa=null; r.__nextEquipeDesl=null; r.__nextEquipeAtribuida=null;
      r.__nextProcesso=null; r.__nextPolo=null; r.__nextCliAf3min=null; r.__nextTipoInstalacao=null; r.__nextLinked=false;
    }
    r.__processoReincidencia=centralReincidenceProcess(r);
  }
  syncDistinctProcessesFromRecurrence();
  if(statsOut){ statsOut.vinculadas=vinculadas; statsOut.reincidentesVinculadas=reincidentesVinculadas; }
  else if(S.reincidenciaStats){ S.reincidenciaStats.vinculadas=vinculadas; S.reincidenciaStats.reincidentesVinculadas=reincidentesVinculadas; }
}
function conexaoGrupoCauseCodes(cause){
  const groups=[...causeGroups(cause)];
  const codes=groups.map(group=>{
    if(typeof gcGroupCode==='function')return gcGroupCode(group,cause)||group;
    return group;
  }).filter(Boolean);
  return new Set(codes);
}
function isConexaoGrupoRecurrence(r){
  // A Base de Reincidência define o vínculo oficial.
  // O critério de Grupo é aplicado sobre as causas das duas incidências
  // vinculadas na Base Principal.
  const causaAnterior =
    r?.__prevMain?.[COL.causa] ??
    r?.[COL2.causa] ??
    '';

  const causaPosterior =
    r?.__nextMain?.[COL.causa] ??
    r?.__nextCausa ??
    '';

  if(!hasValidValue(causaAnterior)||!hasValidValue(causaPosterior))return false;

  const anterior=conexaoGrupoCauseCodes(causaAnterior);
  const posterior=conexaoGrupoCauseCodes(causaPosterior);
  if(!anterior.size||!posterior.size)return false;

  for(const code of anterior){
    if(posterior.has(code))return true;
  }
  return false;
}
function clienteAfetadoClassFromValue(value){
  const n=Number(value);
  if(!Number.isFinite(n))return '';
  return n>=2?'coletivo':'individual';
}
function matchesClienteAfetadoFilterReincidencia(r){
  if(S.filters.parametro!=='conexao_grupo')return true;
  const selected=S.filters.clienteAfetado||'todos';
  if(selected==='todos')return true;

  const value=
    r?.__nextMain?.[COL.cliAf3min] ??
    r?.__cliAf3min ??
    r?.__nextCliAf3min ??
    null;

  return clienteAfetadoClassFromValue(value)===selected;
}

function matchesFiltersReincidencia(r){
  const f = S.filters;
  if(isAtendimentoRemoto(r, COL2.causa)) return false;
  if(!matchesClienteAfetadoFilterReincidencia(r)) return false;

  const current=r?.__nextMain||null;
  const dataFim =
    current?.__dataFim instanceof Date ? current.__dataFim :
    parseDateVal(current?.__dataFim) ||
    parseDateVal(current?.[COL.dataFim]) ||
    (r?.__dataFim instanceof Date?r.__dataFim:parseDateVal(r?.__dataFim)) ||
    parseDateVal(r?.[COL2.dataFim]);
  const ano=dataFim?dataFim.getFullYear():Number(r?.__ano)||null;
  const mes=dataFim?dataFim.getMonth()+1:Number(r?.__mes)||null;

  if(f.dateFrom || f.dateTo){
    if(!dataFim) return false;
    if(f.dateFrom && dataFim < f.dateFrom) return false;
    if(f.dateTo && dataFim > f.dateTo) return false;
  } else {
    if(f.anos.size && !f.anos.has(ano)) return false;
    if(f.meses.size && !f.meses.has(mes)) return false;
  }
  if(f.equipes.size){
    const equipe=S.filters.parametro==='conexao_grupo'
      ? String(r?.__nextMain?.[COL.equipeDesl]||r?.__nextEquipeDesl||'').trim()
      : centralGeneratorTeam(r);
    if(!f.equipes.has(equipe))return false;
  }
  if(f.causas.size){
    const causa=S.filters.parametro==='conexao_grupo'
      ? (r?.__nextMain?.[COL.causa]||r?.__nextCausa||r?.[COL2.causa])
      : r[COL2.causa];
    if(!f.causas.has(causa))return false;
  }
  if(f.processos.size){
    const processo=S.filters.parametro==='conexao_grupo'
      ? (r?.__nextMain?.[COL.processo]||r?.__nextProcesso||r?.[COL2.processo])
      : centralReincidenceProcess(r);
    if(!f.processos.has(processo))return false;
  }
  if(f.nts?.size){
    const nt=S.filters.parametro==='conexao_grupo'
      ? String(r?.__nextMain?.[COL.nt]||'').trim()
      : String(r?.__prevMain?.[COL.nt]||r?.__nextMain?.[COL.nt]||'').trim();
    if(!f.nts.has(nt))return false;
  }
  if(S.filters.parametro==='conexao_grupo' && f.defeitoConexao){
    const primeiraCausa=normCausa(r?.__prevMain?.[COL.causa] ?? r?.[COL2.causa] ?? '');
    const defeitos=new Set([
      'DEFEITO EM CONEXAO DE MEDIDOR',
      'DEFEITO EM CONEXAO RAMAL CONCENTRICO',
      'DEFEITO EM CONEXAO'
    ]);
    if(!defeitos.has(primeiraCausa))return false;
  }
  if(f.clienteSearch){
    const c = String(r[COL2.nCliente]||'').toLowerCase();
    if(!c.includes(f.clienteSearch.toLowerCase())) return false;
  }
  if(f.cliAf3minMin!=null || f.cliAf3minMax!=null){
    const v = Number(r.__cliAf3min);
    if(isNaN(v)) return false;
    if(f.cliAf3minMin!=null && v < f.cliAf3minMin) return false;
    if(f.cliAf3minMax!=null && v > f.cliAf3minMax) return false;
  }
  return true;
}
function diagnosticoConexaoGrupo(){
  const total=S.baseReincidencia.length;
  let comNumeroRein=0,vincAnterior=0,vincPosterior=0,duasCausas=0,mesmoGrupo=0;
  for(const r of S.baseReincidencia){
    const nr=r[COL2.numeroRein]??r[COL2.numeroRein2]??r.__nextNumero;
    if(hasValidValue(nr))comNumeroRein++;
    if(r.__prevMain)vincAnterior++;
    if(r.__nextMain)vincPosterior++;
    const ca=r.__prevMain?.[COL.causa]??r[COL2.causa];
    const cp=r.__nextMain?.[COL.causa]??r.__nextCausa;
    if(hasValidValue(ca)&&hasValidValue(cp))duasCausas++;
    if(isConexaoGrupoRecurrence(r))mesmoGrupo++;
  }
  return {total,comNumeroRein,vincAnterior,vincPosterior,duasCausas,mesmoGrupo};
}



function conexaoGrupoExtractNumbers(value){
  if(value==null)return [];
  if(typeof value==='number' && Number.isFinite(value)){
    const n=normalizeNumero(value);
    return n?[n]:[];
  }

  const text=String(value).trim();
  if(!text)return [];

  // A Base de Reincidência pode trazer mais de um número na mesma célula.
  // Não podemos remover todos os separadores e transformar dois números
  // em um único identificador.
  const tokens=text.match(/\d{6,}/g)||[];
  if(tokens.length){
    return [...new Set(tokens.map(normalizeNumero).filter(Boolean))];
  }

  const single=normalizeNumero(text);
  return single?[single]:[];
}

function conexaoGrupoOfficialRecurrentNumbers(row){
  const values=[
    row?.__nextNumero,
    row?.[COL2.numeroRein],
    row?.[COL2.numeroRein2],
    row?.__nextMain?.[COL.numero]
  ];
  return [...new Set(values.flatMap(conexaoGrupoExtractNumbers).filter(Boolean))];
}

function conexaoGrupoParallelModel(){
  const cacheKey=[
    S.processedAt||'',
    S.baseCompleta.length
  ].join('|');

  if(!S.__conexaoGrupoParallelCache || S.__conexaoGrupoParallelCache.key!==cacheKey){
    // Mesmo motor da aba Correção, mas sempre com causa/grupo ORIGINAL da base.
    // Correções posteriores do usuário nunca alteram o indicador histórico.
    const model=gcBuildParallelGroupEvaluations(
      S.baseCompleta||[],
      {rowCause:gcOriginalRowCause,rowGroups:gcOriginalRowGroups}
    );
    const byCurrent=new Map();
    const byClient=new Map();

    for(const ev of model.evaluations||[]){
      if(!ev.confirmada)continue;
      const currentKey=normalizeNumero(ev.current?.[COL.numero]);
      if(currentKey&&!byCurrent.has(currentKey))byCurrent.set(currentKey,ev);

      const client=gcClientKey(ev.current?.[COL.nCliente]);
      if(client){
        if(!byClient.has(client))byClient.set(client,[]);
        byClient.get(client).push(ev);
      }
    }

    for(const events of byClient.values()){
      events.sort((a,b)=>{
        const ad=a.current?.__dataFim||a.current?.__dataInicio||0;
        const bd=b.current?.__dataFim||b.current?.__dataInicio||0;
        return ad-bd;
      });
    }

    S.__conexaoGrupoParallelCache={key:cacheKey,model,byCurrent,byClient};
  }
  return S.__conexaoGrupoParallelCache;
}

function conexaoGrupoResolveCurrent(official,parallel,mainByNumber,usedCurrentKeys=null){
  // 1. Melhor cenário: vínculo já criado pela Base de Reincidência.
  if(official?.__nextMain){
    const key=normalizeNumero(official.__nextMain?.[COL.numero]);
    const ev=parallel.byCurrent.get(key);
    if(ev && !(usedCurrentKeys&&usedCurrentKeys.has(key))){
      return {current:official.__nextMain,event:ev,mode:'linked'};
    }
  }

  // 2. Tenta todos os números de reincidente existentes na linha.
  for(const key of conexaoGrupoOfficialRecurrentNumbers(official)){
    const ev=parallel.byCurrent.get(key);
    if(ev && !(usedCurrentKeys&&usedCurrentKeys.has(key))){
      return {current:mainByNumber.get(key)||ev.current,event:ev,mode:'number'};
    }
  }

  // 3. Fallback seguro por cliente + cronologia.
  // A Base de Reincidência define que houve uma próxima incidência.
  // Se o número não estiver vinculável, procuramos a primeira incidência
  // posterior do MESMO cliente e verificamos se ela é reincidente por grupo.
  const client=gcClientKey(official?.[COL2.nCliente]||official?.__prevMain?.[COL.nCliente]);
  if(!client)return null;

  const events=parallel.byClient.get(client)||[];
  if(!events.length)return null;

  const generator=
    official?.__prevMain ||
    mainByNumber.get(normalizeNumero(official?.[COL2.numero])) ||
    null;

  const baseDate=
    generator?.__dataFim ||
    generator?.__dataInicio ||
    official?.__dataFim ||
    parseDateVal(official?.[COL2.dataFim]) ||
    parseDateVal(official?.[COL2.dataInicio]);

  if(!(baseDate instanceof Date) || Number.isNaN(baseDate.getTime()))return null;

  const baseTime=baseDate.getTime();
  let best=null;

  for(const ev of events){
    const current=ev.current;
    const d=current?.__dataInicio||current?.__dataFim||parseDateVal(current?.[COL.dataInicio])||parseDateVal(current?.[COL.dataFim]);
    if(!(d instanceof Date)||Number.isNaN(d.getTime()))continue;

    const diff=d.getTime()-baseTime;
    if(diff<0 || diff>GROUP_REINCIDENCE_MAX_MS)continue;

    const currentKey=normalizeNumero(current?.[COL.numero]);

    // Se conhecemos o número gerador oficial, não aceitar a própria linha.
    if(currentKey===normalizeNumero(official?.[COL2.numero]))continue;

    // Uma reincidência já atribuída a outra linha oficial deste universo
    // não pode ser reutilizada. Isso é essencial em sequências G1,G1,G1:
    // a segunda e a terceira incidências precisam formar 2 reincidências.
    if(usedCurrentKeys&&usedCurrentKeys.has(currentKey))continue;

    if(!best || diff<best.diff){
      best={current,event:ev,mode:'client_date',diff};
    }
  }
  return best;
}

function buildConexaoGrupoUniverse(){
  const parallel=conexaoGrupoParallelModel();
  const mainByNumber=new Map();

  for(const row of S.baseCompleta||[]){
    const key=normalizeNumero(row?.[COL.numero]);
    if(key&&!mainByNumber.has(key))mainByNumber.set(key,row);
  }

  const out=[];
  const seen=new Set();
  const usedCurrentKeys=new Set();

  // Processar cronologicamente evita que um fallback de uma linha posterior
  // consuma a reincidência que pertence a uma linha anterior.
  const officialRows=[...(S.baseReincidencia||[])].sort((a,b)=>{
    const ac=gcClientKey(a?.[COL2.nCliente]||a?.__prevMain?.[COL.nCliente]);
    const bc=gcClientKey(b?.[COL2.nCliente]||b?.__prevMain?.[COL.nCliente]);
    const byClient=ac.localeCompare(bc,'pt-BR',{numeric:true});
    if(byClient)return byClient;

    const ad=
      a?.__prevMain?.__dataFim ||
      a?.__prevMain?.__dataInicio ||
      a?.__dataFim ||
      parseDateVal(a?.[COL2.dataFim]) ||
      parseDateVal(a?.[COL2.dataInicio]) ||
      new Date(0);

    const bd=
      b?.__prevMain?.__dataFim ||
      b?.__prevMain?.__dataInicio ||
      b?.__dataFim ||
      parseDateVal(b?.[COL2.dataFim]) ||
      parseDateVal(b?.[COL2.dataInicio]) ||
      new Date(0);

    return ad-bd;
  });

  for(const official of officialRows){
    const resolved=conexaoGrupoResolveCurrent(
      official,
      parallel,
      mainByNumber,
      usedCurrentKeys
    );
    if(!resolved)continue;

    const groupEvent=resolved.event;
    const current=resolved.current||groupEvent.current||null;
    const previous=groupEvent.previous||null;
    if(!current||!previous)continue;

    const recurrentNumber=normalizeNumero(current[COL.numero]);
    const dedupeKey=[
      gcClientKey(current[COL.nCliente]||official?.[COL2.nCliente]),
      recurrentNumber
    ].join('|');

    if(seen.has(dedupeKey))continue;
    seen.add(dedupeKey);
    usedCurrentKeys.add(recurrentNumber);

    const row={...official};
    row.__officialReincidenceRow=official;
    row.__prevMain=previous;
    row.__nextMain=current;
    row.__nextNumero=current[COL.numero];
    row[COL2.numeroRein]=current[COL.numero];

    // A linha analítica passa a representar a incidência reincidente atual.
    row[COL2.nCliente]=current[COL.nCliente];
    row[COL2.causa]=current[COL.causa];
    row[COL2.dataInicio]=current[COL.dataInicio];
    row[COL2.dataFim]=current[COL.dataFim];
    row[COL2.processo]=current[COL.processo];

    row.__dataInicio=current.__dataInicio||parseDateVal(current[COL.dataInicio]);
    row.__dataFim=current.__dataFim||parseDateVal(current[COL.dataFim]);
    row.__ano=current.__ano||(row.__dataFim?row.__dataFim.getFullYear():null);
    row.__mes=current.__mes||(row.__dataFim?row.__dataFim.getMonth()+1:null);

    row.__nextDataInicio=current.__dataInicio||parseDateVal(current[COL.dataInicio]);
    row.__nextDataFim=current.__dataFim||parseDateVal(current[COL.dataFim]);
    row.__nextCausa=current[COL.causa];
    row.__nextEquipeDesl=current[COL.equipeDesl];
    row.__nextEquipeAtribuida=current[COL.equipe];
    row.__nextProcesso=current[COL.processo];
    row.__nextPolo=current[COL.polo];
    row.__nextTipoInstalacao=current[COL.tipoInstalacao];
    row.__nextLinked=true;

    row.__cliAf3min=current[COL.cliAf3min];
    row.__nextCliAf3min=current[COL.cliAf3min];

    row.__grupoEvento=groupEvent;
    row.__grupoAtivo=groupEvent.group||'';
    row.__grupoDias=groupEvent.diasDesdeAnterior;
    row.__conexaoGrupoMatchMode=resolved.mode;
    row.__processoReincidencia=centralReincidenceProcess(row);

    out.push(row);
  }

  return out;
}

/* Diagnóstico específico do cruzamento Conexão x Grupo. */
function diagnosticoConexaoGrupoV2(){
  const official=S.baseReincidencia||[];
  const parallel=conexaoGrupoParallelModel();
  const mainByNumber=new Map(
    (S.baseCompleta||[])
      .map(r=>[normalizeNumero(r?.[COL.numero]),r])
      .filter(([k])=>k)
  );

  let comNumeroReincidente=0;
  let matchLinked=0;
  let matchNumber=0;
  let matchClientDate=0;
  let semMatch=0;

  for(const row of official){
    if(conexaoGrupoOfficialRecurrentNumbers(row).length)comNumeroReincidente++;
    const resolved=conexaoGrupoResolveCurrent(row,parallel,mainByNumber);
    if(!resolved){semMatch++;continue}
    if(resolved.mode==='linked')matchLinked++;
    else if(resolved.mode==='number')matchNumber++;
    else if(resolved.mode==='client_date')matchClientDate++;
  }

  const universe=buildConexaoGrupoUniverse();

  return {
    linhasBaseReincidencia:official.length,
    linhasComNumeroReincidente:comNumeroReincidente,
    reincidenciasGrupoBasePrincipal:parallel.byCurrent.size,
    matchVinculoDireto:matchLinked,
    matchPorNumero:matchNumber,
    matchPorClienteData:matchClientDate,
    semCorrespondencia:semMatch,
    universoConexaoPorGrupo:universe.length
  };
}

function getFilteredReincidenciaConexao(){
  const isGrupoConexao=S.filters.parametro==='conexao_grupo';
  const source=isGrupoConexao ? buildConexaoGrupoUniverse() : S.baseReincidencia;

  const key=filterCacheKey()+
    '|reinc:'+S.baseReincidencia.length+
    '|source:'+source.length+
    '|mode:'+(isGrupoConexao?'cg':'c')+
    '|vinc:'+String(S.reincidenciaStats?.vinculadas||0)+
    '|rvinc:'+String(S.reincidenciaStats?.reincidentesVinculadas||0);

  if(_filteredReincCache.has(key)) return _filteredReincCache.get(key);

  const result=source.filter(matchesFiltersReincidencia);

  _filteredReincCache.set(key,result);
  while(_filteredReincCache.size>6){
    _filteredReincCache.delete(_filteredReincCache.keys().next().value);
  }
  return result;
}
function usandoConexaoSemBase(){
  return isConnectionBasedIndicator() && S.baseReincidencia.length===0;
}

/* ============================================================
   6. FILTER ENGINE
   ============================================================ */
function isIndicatorRow(r){
  return normalizeHeaderKey(r[COL.comEquipe])==='COMEQUIPE' &&
    !!r.__dataFimValida && !isExcluidaDaIncidencia(r);
}
/* Elegibilidade de reincidência respeitando o filtro "Parâmetro" (Geral/Conexão)
   da aba atual — usada no ranking da Visão Cliente e na régua do tempo. */
function isReincElegivel(r){
  if(isAtendimentoRemoto(r)) return false;
  if(!isValidClientId(r[COL.nCliente])) return false;
  if(S.filters.parametro==='grupo') return isGroupReincidenceEligible(r);
  if(!causasPermitidasAtivas().has(normCausa(r[COL.causa]))) return false;
  if(!hasValidValue(r[COL.equipeDesl])) return false;
  if(!r.__dataFimValida) return false;
  return true;
}

function matchesFilters(r){
  const f = S.filters;
  const dataFim =
    r?.__dataFim instanceof Date ? r.__dataFim :
    parseDateVal(r?.__dataFim) || parseDateVal(r?.[COL.dataFim]);
  const ano = dataFim ? dataFim.getFullYear() : Number(r?.__ano)||Number(r?.[COL.ano])||null;
  const mes = dataFim ? dataFim.getMonth()+1 : Number(r?.__mes)||Number(r?.[COL.mes])||null;

  if(f.dateFrom || f.dateTo){
    if(!dataFim) return false;
    if(f.dateFrom && dataFim < f.dateFrom) return false;
    if(f.dateTo && dataFim > f.dateTo) return false;
  } else {
    if(f.anos.size && !f.anos.has(ano)) return false;
    if(f.meses.size && !f.meses.has(mes)) return false;
  }
  if(f.equipes.size && !f.equipes.has(String(r[COL.equipeDesl]||'').trim())) return false;
  if(f.causas.size && !f.causas.has(r[COL.causa])) return false;
  if(f.processos.size && !f.processos.has(r[COL.processo])) return false;
  if(f.nts?.size && !f.nts.has(String(r[COL.nt]||'').trim())) return false;
  if(f.clienteSearch){
    const c = String(r[COL.nCliente]||'').toLowerCase();
    if(!c.includes(f.clienteSearch.toLowerCase())) return false;
  }
  if(f.cliAf3minMin!=null || f.cliAf3minMax!=null){
    const v = Number(r[COL.cliAf3min]);
    if(isNaN(v)) return false;
    if(f.cliAf3minMin!=null && v < f.cliAf3minMin) return false;
    if(f.cliAf3minMax!=null && v > f.cliAf3minMax) return false;
  }
  return true;
}

function filterCacheKey(){
  return JSON.stringify({
    param:S.filters.parametro,
    a:[...S.filters.anos], m:[...S.filters.meses], df:S.filters.dateFrom, dt:S.filters.dateTo,
    e:[...S.filters.equipes], c:[...S.filters.causas], pr:[...S.filters.processos],
    nt:[...(S.filters.nts||[])],
    po:[...S.filters.polos],
    cs:S.filters.clienteSearch,
    nmin:S.filters.cliAf3minMin, nmax:S.filters.cliAf3minMax,
    ca:S.filters.clienteAfetado||'todos',
    dc:!!S.filters.defeitoConexao,
    gran:S.filters.granularity||'diario'
  });
}
const _filteredCache = new Map();
const _filteredReincCache = new Map();
const _clientRankingCache = new Map();
const _annualCompareCache = new Map();
const _clientAttentionCache = new Map();
const _indicatorAttentionRowsCache = new Map();
const _clientBehaviorCache = new Map();
const _diagnosticCache = new Map();
const _teamIncidenceStatsCache = new Map();
function getFiltered(){
  const key = filterCacheKey();
  if(_filteredCache.has(key)){
    const cached=_filteredCache.get(key);
    _filteredCache.delete(key); _filteredCache.set(key,cached);
    return cached;
  }
  const base = S.baseCompleta.filter(matchesFilters);
  const visao = base.filter(r=>r.__classificacao !== 'NÃO ANALISADA');
  const baseIndicador = base.filter(isIndicatorRow);
  const result={base, visao, baseIndicador};
  _filteredCache.set(key,result);
  while(_filteredCache.size>6) _filteredCache.delete(_filteredCache.keys().next().value);
  return result;
}
const _equipe30Cache = new Map();
function invalidateCache(allTabs){
  if(typeof gcInvalidateCorrectionModel==='function')gcInvalidateCorrectionModel();
  S.__conexaoGrupoParallelCache=null;
  if(allTabs) _filteredCache.clear();
  _filteredReincCache.clear();
  _clientRankingCache.clear();
  _annualCompareCache.clear();
  _clientAttentionCache.clear();
  _indicatorAttentionRowsCache.clear();
  _clientBehaviorCache.clear();
  _equipe30Cache.clear();
  _diagnosticCache.clear();
  _teamIncidenceStatsCache.clear();
  if(allTabs) S.renderKeys = {};
  else if(S.currentTab) delete S.renderKeys[S.currentTab];
}

/* ---- Filter bar UI ---- */
let _filterOptionData = {};
function renderFilterBar(){
  _filterOptionData = {};
  const bar = document.getElementById('filterbar');
  bar.innerHTML = `
    ${fchipParametro()}
    ${fchipMulti('anos','Ano', S.distinct.anos.map(String), S.filters.anos)}
    ${fchipMulti('meses','Mês', S.distinct.meses.map(m=>String(m)), S.filters.meses, m=>MESES_NOMES[+m])}
    ${fchipDate()}
    ${S.currentTab==='diagnostico'?fchipGranularity():''}
    ${fchipMulti('equipes','Equipe Desl.', S.distinct.equipes, S.filters.equipes, null, true)}
    ${fchipMulti('causas','Causa', S.distinct.causas, S.filters.causas, null, true)}
    ${fchipMulti('processos','Processo', S.distinct.processos, S.filters.processos, null, true)}
    ${fchipMulti('nts','NT', (S.distinct.nts||[]), S.filters.nts, null, true)}
    ${fchipCliente()}
    ${S.filters.parametro==='conexao_grupo'?fchipClienteAfetado():fchipNumberRange('cliAf3min','Cli Af 3 min')}
    ${S.filters.parametro==='conexao_grupo'?`<label class="filter-toggle-check" title="Mantém apenas reincidências cuja primeira causa é um dos defeitos de conexão definidos"><input type="checkbox" id="defeitoConexaoToggle" ${S.filters.defeitoConexao?'checked':''}><span>Defeito Conexão</span></label>`:''}
    <button class="clearall" id="btnClearFilters">Limpar filtros</button>
    <span class="resultcount" id="resultCount"></span>
  `;
  document.getElementById('btnClearFilters').onclick = ()=>{
    const f = S.filters;
    f.anos.clear(); f.meses.clear(); f.dateFrom=null; f.dateTo=null;
    f.polos.clear(); f.equipes.clear(); f.causas.clear(); f.processos.clear(); f.nts.clear();
    f.clienteSearch=''; f.parametro='conexao'; f.granularity='diario';
    f.cliAf3minMin=null; f.cliAf3minMax=null; f.clienteAfetado='todos'; f.defeitoConexao=false;
    invalidateCache(true); renderFilterBar(); forceRefreshFilteredView();
  };
  wireFilterPanels();
  updateResultCount();
}

function chipButtonInner(label, n){
  return `${label}${n?`<span class="count">${n}</span>`:''}<svg class="caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M6 9l6 6 6-6"/></svg>`;
}
function fchipMulti(key, label, options, selectedSet, labelFn, searchable){
  const n = selectedSet.size;
  _filterOptionData[key]={options,labelFn};
  return `
  <div class="fchip" data-fkey="${key}">
    <button class="${n?'active':''}" data-flabel="${esc(label)}">${chipButtonInner(label,n)}</button>
    <div class="fpanel ${options.length>10?'wide':''}">
      ${searchable?`<input type="text" class="search" placeholder="Buscar ${label.toLowerCase()}…" data-fsearch="${key}">`:''}
      <div class="opts" data-fopts="${key}"></div>
      <div class="actions"><button data-fall="${key}">Selecionar todos</button><button data-fnone="${key}">Limpar</button></div>
    </div>
  </div>`;
}
function mountFilterOptions(key){
  const optsEl=document.querySelector(`[data-fopts="${key}"]`);
  if(!optsEl || optsEl.dataset.mounted==='1') return;
  const cfg=_filterOptionData[key];
  if(!cfg) return;
  const selected=S.filters[key];
  optsEl.innerHTML=cfg.options.map(o=>{
    const value=(key==='anos'||key==='meses')?Number(o):o;
    return `<label><input type="checkbox" value="${esc(o)}" ${selected.has(value)?'checked':''}><span class="lbl">${esc(cfg.labelFn?cfg.labelFn(o):o)}</span></label>`;
  }).join('');
  optsEl.dataset.mounted='1';
  optsEl.querySelectorAll('input[type=checkbox]').forEach(cb=>{
    cb.onchange=()=>{
      const set=S.filters[key];
      let val=cb.value;
      if(key==='anos'||key==='meses') val=Number(val);
      if(cb.checked) set.add(val); else set.delete(val);
      invalidateCache(true); refreshChipButton(key); forceRefreshFilteredView();
    };
  });
}
function fchipDate(){
  const f = S.filters;
  const active = f.dateFrom||f.dateTo;
  return `
  <div class="fchip" data-fkey="datecustom">
    <button class="${active?'active':''}">Período personalizado${active?'<span class="count">✓</span>':''}
      <svg class="caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M6 9l6 6 6-6"/></svg>
    </button>
    <div class="fpanel">
      <div class="dlabel">De</div>
      <input type="date" id="dateFromInput" value="${f.dateFrom?toInputDate(f.dateFrom):''}">
      <div class="dlabel">Até</div>
      <input type="date" id="dateToInput" value="${f.dateTo?toInputDate(f.dateTo):''}">
      <div class="actions"><button id="dateApply">Aplicar</button><button id="dateClear">Limpar</button></div>
    </div>
  </div>`;
}
function toInputDate(d){ return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function fchipParametro(){
  const opts = [
    ['geral','Reincidência Geral'],
    ['conexao','Reincidência Conexão'],
    ['grupo','Reincidência por Grupo'],
    ['conexao_grupo','Reincidência Conexão por Grupo']
  ];
  const atual = S.filters.parametro || 'geral';
  const label = opts.find(o=>o[0]===atual)[1];
  return `
  <div class="fchip" data-fkey="parametro">
    <button class="active" data-flabel="Indicador">${chipButtonInner('Indicador: '+label, 0)}</button>
    <div class="fpanel">
      <div class="opts" data-fopts-radio="parametro">
        ${opts.map(([v,l])=>`<label><input type="radio" name="parametro" value="${v}" ${atual===v?'checked':''}><span class="lbl">${l}</span></label>`).join('')}
      </div>
      <div style="font-size:11px;color:var(--ink-faint);padding:6px 6px 2px;line-height:1.5">
        Geral: 40 causas. Conexão: base oficial de reincidência. Grupo: calculado na BASE INCIDÊNCIA - REINCIDÊNCIA. Conexão por Grupo: parte da Base de Reincidência e mantém somente os vínculos cujas causas anterior e posterior pertencem ao mesmo Grupo Causa.
      </div>
    </div>
  </div>`;
}
function fchipClienteAfetado(){
  const atual=S.filters.clienteAfetado||'todos';
  const opts=[
    ['todos','Todos'],
    ['individual','Individual'],
    ['coletivo','Coletivo']
  ];
  const label=opts.find(o=>o[0]===atual)?.[1]||'Todos';
  return `
  <div class="fchip" data-fkey="clienteAfetado">
    <button class="${atual!=='todos'?'active':''}" data-flabel="Cliente Afetado">${chipButtonInner('Cliente Afetado: '+label,0)}</button>
    <div class="fpanel">
      <div class="opts" data-fopts-radio="clienteAfetado">
        ${opts.map(([v,l])=>`<label><input type="radio" name="clienteAfetado" value="${v}" ${atual===v?'checked':''}><span class="lbl">${l}</span></label>`).join('')}
      </div>
      <div style="font-size:11px;color:var(--ink-faint);padding:6px 6px 2px;line-height:1.5">
        Individual: Clts &gt; 3 min igual a 0 ou 1. Coletivo: Clts &gt; 3 min maior ou igual a 2.
      </div>
    </div>
  </div>`;
}

function fchipGranularity(){
  const opts=[['diario','Diário'],['semanal','Semanal'],['mensal','Mensal'],['personalizado','Personalizado']];
  const atual=S.filters.granularity||'diario';
  const label=opts.find(o=>o[0]===atual)?.[1]||'Diário';
  return `
  <div class="fchip" data-fkey="granularity">
    <button class="active" data-flabel="Visão">${chipButtonInner('Visão: '+label,0)}</button>
    <div class="fpanel">
      <div class="opts" data-fopts-radio="granularity">
        ${opts.map(([v,l])=>`<label><input type="radio" name="granularity" value="${v}" ${atual===v?'checked':''}><span class="lbl">${l}</span></label>`).join('')}
      </div>
      <div style="font-size:11px;color:var(--ink-faint);padding:6px 6px 2px;line-height:1.45">A visão personalizada utiliza as datas informadas no filtro de período.</div>
    </div>
  </div>`;
}
function fchipNumberRange(key, label){
  const f = S.filters;
  const min = f[key+'Min'], max = f[key+'Max'];
  const active = (min!=null || max!=null);
  return `
  <div class="fchip" data-fkey="${key}range">
    <button class="${active?'active':''}">${esc(label)}${active?'<span class="count">✓</span>':''}
      <svg class="caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M6 9l6 6 6-6"/></svg>
    </button>
    <div class="fpanel">
      <div class="dlabel">Mínimo</div>
      <input type="number" id="${key}MinInput" value="${min!=null?min:''}" placeholder="0" min="0">
      <div class="dlabel">Máximo</div>
      <input type="number" id="${key}MaxInput" value="${max!=null?max:''}" placeholder="sem limite" min="0">
      <div class="actions"><button id="${key}RangeApply">Aplicar</button><button id="${key}RangeClear">Limpar</button></div>
    </div>
  </div>`;
}
function fchipCliente(){
  const v = S.filters.clienteSearch;
  return `<div class="fchip"><input type="text" class="ftext" id="clienteFilterInput" placeholder="Buscar Nº Cliente…" value="${esc(v)}"></div>`;
}
function refreshChipButton(key){
  const chip = document.querySelector(`.fchip[data-fkey="${key}"]`);
  if(!chip) return;
  const btn = chip.querySelector('button');
  const label = btn.dataset.flabel;
  const n = S.filters[key].size;
  btn.classList.toggle('active', n>0);
  btn.innerHTML = chipButtonInner(label, n);
}
function syncCheckboxesFromState(key){
  document.querySelectorAll(`[data-fopts="${key}"] input[type=checkbox]`).forEach(cb=>{
    let val = cb.value;
    if(key==='anos'||key==='meses') val = Number(val);
    cb.checked = S.filters[key].has(val);
  });
}
function applyPrincipalFilterChange(options={}){
  invalidateCache(true);
  if(options.renderBar)renderFilterBar();
  updateResultCount();
  rerenderActiveTab(true);
}

function forceRefreshFilteredView(){
  // Usa a aba que está realmente VISÍVEL no DOM como fonte da verdade.
  const activePanel=document.querySelector('.panel.active');
  const domTab=activePanel?.id?.startsWith('panel-')
    ? activePanel.id.slice('panel-'.length)
    : null;
  const tab=domTab||S.currentTab;

  S.currentTab=tab;

  // O objeto da barra e o objeto da aba passam a ser exatamente o mesmo.
  if(S.filtersByTab?.[tab]){
    S.filtersByTab[tab]=S.filters;
  }

  invalidateCache(true);
  updateResultCount();

  try{
    if(tab==='visaoCliente'){
      // Renderização direta: não depende de switchTab nem da chave antiga.
      renderVisaoCliente();
      S.renderKeys[tab]=activeRenderKey();
      const applyExpanders=()=>enableReincidenteExpanders(document.getElementById('panel-visaoCliente'));
      window.requestAnimationFrame?requestAnimationFrame(applyExpanders):setTimeout(applyExpanders,0);
      return;
    }

    rerenderActiveTab(true);
  }catch(error){
    console.error('Erro ao aplicar filtros em '+tab+':',error);
    const panel=document.getElementById('panel-'+tab);
    if(panel){
      panel.innerHTML=`<div class="empty-state">
        <div class="t1">Não foi possível aplicar os filtros</div>
        <div class="t2">${esc(error?.message||String(error))}</div>
      </div>`;
    }
  }
}

function wireFilterPanels(){
  document.querySelectorAll('.fchip').forEach(chip=>{
    const btn = chip.querySelector('button');
    const panel = chip.querySelector('.fpanel');
    if(!btn || !panel) return;
    btn.onclick = (e)=>{
      e.stopPropagation();
      const wasOpen = panel.classList.contains('open');
      document.querySelectorAll('.fpanel.open').forEach(p=>p.classList.remove('open'));
      if(!wasOpen){
        const opts=panel.querySelector('[data-fopts]');
        if(opts) mountFilterOptions(opts.dataset.fopts);
        panel.classList.add('open');
      }
    };
    panel.onclick = e=>e.stopPropagation();
  });
  document.querySelectorAll('[data-fopts-radio]').forEach(optsEl=>{
    const key = optsEl.dataset.foptsRadio;
    optsEl.querySelectorAll('input[type=radio]').forEach(rb=>{
      rb.onchange = ()=>{
        if(!rb.checked) return;
        S.filters[key] = rb.value;
        invalidateCache(true);
        document.querySelectorAll('.fpanel.open').forEach(p=>p.classList.remove('open'));
        renderFilterBar(); forceRefreshFilteredView();
      };
    });
  });
  document.querySelectorAll('[data-fsearch]').forEach(inp=>{
    inp.onclick = e=>e.stopPropagation();
    inp.oninput = ()=>{
      const key = inp.dataset.fsearch;
      const q = inp.value.toLowerCase();
      document.querySelectorAll(`[data-fopts="${key}"] label`).forEach(lbl=>{
        lbl.style.display = lbl.textContent.toLowerCase().includes(q) ? 'flex':'none';
      });
    };
  });
  document.querySelectorAll('[data-fall]').forEach(b=>{
    b.onclick = (e)=>{
      e.stopPropagation();
      const key = b.dataset.fall;
      const opts = key==='anos'?S.distinct.anos:key==='meses'?S.distinct.meses:(S.distinct[key]||[]);
      S.filters[key] = new Set(opts);
      syncCheckboxesFromState(key);
      invalidateCache(true); refreshChipButton(key); forceRefreshFilteredView();
    };
  });
  document.querySelectorAll('[data-fnone]').forEach(b=>{
    b.onclick = (e)=>{
      e.stopPropagation();
      const key = b.dataset.fnone;
      S.filters[key].clear();
      syncCheckboxesFromState(key);
      invalidateCache(true); refreshChipButton(key); forceRefreshFilteredView();
    };
  });

  const defeitoToggle=document.getElementById('defeitoConexaoToggle');
  if(defeitoToggle){
    defeitoToggle.onchange=(e)=>{
      e.stopPropagation();
      S.filters.defeitoConexao=!!defeitoToggle.checked;
      invalidateCache(true);
      forceRefreshFilteredView();
    };
  }

  const ci = document.getElementById('clienteFilterInput');
  if(ci){
    ci.onclick = e=>e.stopPropagation();
    let t;
    ci.oninput = ()=>{
      clearTimeout(t);
      t = setTimeout(()=>{
        S.filters.clienteSearch = ci.value.trim();
        invalidateCache(true); forceRefreshFilteredView();
      }, 280);
    };
  }
  const da = document.getElementById('dateApply');
  if(da){
    da.onclick = (e)=>{
      e.stopPropagation();
      const from = document.getElementById('dateFromInput').value;
      const to = document.getElementById('dateToInput').value;
      S.filters.dateFrom = from ? new Date(from+'T00:00:00') : null;
      S.filters.dateTo = to ? new Date(to+'T23:59:59') : null;
      invalidateCache(true); renderFilterBar(); forceRefreshFilteredView();
    };
  }
  const dc = document.getElementById('dateClear');
  if(dc){
    dc.onclick = (e)=>{
      e.stopPropagation();
      S.filters.dateFrom = null; S.filters.dateTo = null;
      invalidateCache(true); renderFilterBar(); forceRefreshFilteredView();
    };
  }
  const nra = document.getElementById('cliAf3minRangeApply');
  if(nra){
    nra.onclick = (e)=>{
      e.stopPropagation();
      const minVal = document.getElementById('cliAf3minMinInput').value;
      const maxVal = document.getElementById('cliAf3minMaxInput').value;
      S.filters.cliAf3minMin = minVal!=='' ? Number(minVal) : null;
      S.filters.cliAf3minMax = maxVal!=='' ? Number(maxVal) : null;
      invalidateCache(true); renderFilterBar(); forceRefreshFilteredView();
    };
  }
  const nrc = document.getElementById('cliAf3minRangeClear');
  if(nrc){
    nrc.onclick = (e)=>{
      e.stopPropagation();
      S.filters.cliAf3minMin = null; S.filters.cliAf3minMax = null;
      invalidateCache(true); renderFilterBar(); forceRefreshFilteredView();
    };
  }
}
function updateResultCount(){
  const el = document.getElementById('resultCount');
  if(!el) return;
  if(S.currentTab==='ordem2'||S.currentTab==='ordem2Diagnostico'){el.textContent='';return}
  if(S.currentTab==='diagnostico'){
    const analysis=getDiagnosticAnalysis();
    el.textContent=`${fmtNum(analysis.pairs.length)} vínculos de reincidência analisados`;
    return;
  }
  if(S.currentTab==='analiseCausa'){
    el.textContent='';
    return;
  }
  const {baseIndicador} = getFiltered();
  el.textContent = `${fmtNum(baseIndicador.length)} incidências contabilizadas no filtro atual`;
}

/* ============================================================
   7. NAV / TAB SWITCHING
   ============================================================ */
const TAB_META = {
  upload:{title:'Importar base de incidências', sub:'Envie o Excel exportado da operação para iniciar a análise'},
  dashboard:{title:'Reincidente', sub:'Visão executiva e analítica de reincidência — mês a mês e acumulado no ano'},
  visaoCliente:{title:'Reincidente', sub:'Visão Cliente — geradoras, reincidências e comportamento por intervalo'},
  visaoEquipe:{title:'Reincidente', sub:'Visão Equipe — equipes geradoras, ofensores e retornos em até 24 horas'},
  diagnostico:{title:'Reincidente', sub:'Diagnóstico de Causas — alertas automáticos, gargalos e impacto temporal'},
  analiseCausa:{title:'Reincidente', sub:'Análise por Causa — comparativo anual, tendências e diagnóstico automático'},
  analiseGrupoCausa:{title:'Reincidente', sub:'Correção — reincidência por Grupo Causa'},
  acao:{title:'Reincidente', sub:'Ação — registro, acompanhamento, evidências e resultados das iniciativas'},
  validacaoPos:{title:'Validação Pós-Atendimento',sub:'Registro de contatos, percepção do cliente e efetividade dos serviços'},
  callbackContingencia:{title:'Callback Contingência',sub:'Central operacional para confirmação do fornecimento e redução de deslocamentos desnecessários'}
  ,ordem2:{title:'Ordem 2',sub:'Análise mensal de incidências e Ordens 2 — BASE INCIDÊNCIA - REINCIDÊNCIA'}
  ,ordem2Diagnostico:{title:'Ordem 2',sub:'Diagnóstico — gargalos, causas, consistência das observações e pontos de atenção'}
};
function switchTab(tab){
  if(tab!=='callbackContingencia')closeCallbackRegisterDrawer();
  S.currentTab = tab;
  if(S.filtersByTab[tab]){
    S.filters = S.filtersByTab[tab];
  }
  const reincTabs=['dashboard','visaoCliente','visaoEquipe','diagnostico','analiseCausa','analiseGrupoCausa','acao'];
  const inReincidente=reincTabs.includes(tab);
  const order2Tabs=['ordem2','ordem2Diagnostico'];
  const inOrder2=order2Tabs.includes(tab);
  document.body.classList.toggle('diag-mode',tab==='diagnostico');
  document.body.classList.toggle('cause-mode',tab==='analiseCausa');
  document.body.classList.toggle('groupcause-mode',tab==='analiseGrupoCausa');
  document.body.classList.toggle('vpa-mode',tab==='validacaoPos');
  document.body.classList.toggle('action-mode',tab==='acao');
  document.body.classList.toggle('callback-mode',tab==='callbackContingencia');
  document.body.classList.toggle('order2-mode',inOrder2);
  document.body.classList.toggle('order2-diagnostic-mode',tab==='ordem2Diagnostico');
  document.querySelectorAll('.nav-item[data-tab]').forEach(b=>{
    const active=b.dataset.tab==='dashboard' ? inReincidente : b.dataset.tab==='ordem2' ? inOrder2 : b.dataset.tab===tab;
    b.classList.toggle('active',active);
    if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
  });
  const internalNav=document.getElementById('reincidenteTabs');
  if(internalNav)internalNav.classList.toggle('hidden',!inReincidente);
  const order2Nav=document.getElementById('ordem2Tabs');
  if(order2Nav)order2Nav.classList.toggle('hidden',!inOrder2);
  document.querySelectorAll('.reincidente-tab[data-inner-tab]').forEach(b=>{
    const active=b.dataset.innerTab===tab;
    b.classList.toggle('active',active);
    b.setAttribute('aria-selected',String(active));
  });
  document.querySelectorAll('.ordem2-tab[data-order2-tab]').forEach(b=>{const active=b.dataset.order2Tab===tab;b.classList.toggle('active',active);b.setAttribute('aria-selected',String(active))});
  document.querySelectorAll('.panel').forEach(p=>p.classList.remove('active'));
  document.getElementById('panel-'+tab).classList.add('active');
  document.getElementById('pageTitle').textContent = TAB_META[tab].title;
  document.getElementById('pageSubtitle').textContent = TAB_META[tab].sub;
  if(tab==='acao'&&S.actionView==='fiscalizacao')document.getElementById('pageSubtitle').textContent='Ação — efetividade das fiscalizações em campo e reincidência posterior';
  document.getElementById('filterbar').classList.toggle('hidden', tab==='upload'||tab==='diagnostico'||tab==='analiseCausa'||tab==='analiseGrupoCausa'||tab==='validacaoPos'||tab==='acao'||tab==='callbackContingencia'||inOrder2);
  if(S.filtersByTab[tab]&&tab!=='diagnostico'&&tab!=='analiseCausa'&&tab!=='analiseGrupoCausa'&&tab!=='validacaoPos'&&tab!=='acao'&&!inOrder2) renderFilterBar();
  renderTopbarActions(tab);
  rerenderActiveTab();
}
function activeRenderKey(){
  if(S.currentTab==='validacaoPos')return `vpa:${S.validationView}:${S.validationPage}:${S.validationBase.length}:${S.validationVersion}:${JSON.stringify(S.validationFilters,(k,v)=>v instanceof Set?[...v]:v)}`;
  if(S.currentTab==='callbackContingencia')return `callback:${S.callbackView}:${S.callbackBase.length}:${Object.keys(S.callbackHistoryBase||{}).length}:${(S.callbackTransitions||[]).length}:${S.callbackVersion}:${JSON.stringify(S.callbackFilters)}:${JSON.stringify(S.callbackDiagnosticFilters)}:${JSON.stringify(S.callbackAssignments)}`;
  if(S.currentTab==='acao')return `acao:${S.actionView}:${S.actionVersion}:${S.fiscalizacaoVersion}:${S.baseCompleta.length}:${S.baseReincidencia.length}:${S.fiscalizacaoBase.length}:${JSON.stringify(S.actionUI)}:${JSON.stringify(S.fiscalizacaoFilters)}`;
  if(S.currentTab==='analiseCausa')return `causa:${S.processedAt||''}:${S.reincidenciaProcessedAt||''}:${S.baseCompleta.length}:${S.baseReincidencia.length}:${JSON.stringify(S.causeUI)}`;
  if(S.currentTab==='analiseGrupoCausa')return `grupocausa:${S.processedAt||''}:${S.baseCompleta.length}:${S.analiseGrupoCausaSearch}:${S.analiseGrupoCausaDateFrom}:${S.analiseGrupoCausaDateTo}:${JSON.stringify(S.analiseGrupoCausaCorrections||{})}:${S.analiseGrupoCausaActionFilter||'todos'}:${JSON.stringify([...(S.filters?.nts||[])])}`;
  if(S.currentTab==='ordem2'||S.currentTab==='ordem2Diagnostico')return `ordem2:${S.currentTab}:${S.processedAt||''}:${S.baseCompleta.length}:${S.order2Version}:${JSON.stringify(S.order2UI)}`;
  return filterCacheKey()+'|principal:'+S.baseCompleta.length+'|reinc:'+S.baseReincidencia.length;
}
function rerenderActiveTab(force){
  const tab=S.currentTab;
  if(tab==='upload') return;
  updateResultCount();
  const key=activeRenderKey();
  const panel=document.getElementById('panel-'+tab);
  if(!force && panel && panel.childElementCount && S.renderKeys[tab]===key){
    if(tab==='dashboard' && window.requestAnimationFrame){
      requestAnimationFrame(()=>{ fitDashboardToViewport(); refreshChartsHighQuality(); });
    }
    return;
  }
  if(tab==='dashboard') renderDashboard();
  else if(tab==='visaoCliente') renderVisaoCliente();
  else if(tab==='visaoEquipe') renderVisaoEquipe();
  else if(tab==='diagnostico') renderDiagnostico();
  else if(tab==='analiseCausa') renderAnaliseCausa();
  else if(tab==='analiseGrupoCausa') renderAnaliseGrupoCausa();
  else if(tab==='acao') renderActions();
  else if(tab==='validacaoPos') renderValidacaoPos();
  else if(tab==='callbackContingencia') renderCallbackContingencia();
  else if(tab==='ordem2') renderOrder2();
  else if(tab==='ordem2Diagnostico') renderOrder2Diagnostico();
  S.renderKeys[tab]=key;
  if(['dashboard','visaoCliente','visaoEquipe','diagnostico','acao'].includes(tab)){
    const applyExpanders=()=>enableReincidenteExpanders(document.getElementById('panel-'+tab));
    window.requestAnimationFrame?requestAnimationFrame(applyExpanders):setTimeout(applyExpanders,0);
  }
}
function fitDashboardToViewport(){
  const wrapper=document.querySelector('.dashboard-ppt-scroll');
  const page=document.getElementById('dashboardPptPage');
  if(!wrapper || !page || page.classList.contains('ppt-exporting')) return;
  page.style.transform='none';
  page.style.left='0';
  page.style.margin='0';
  wrapper.style.height='auto';
  wrapper.style.overflow='hidden';
  if(window.innerWidth<=900){
    page.style.width='100%';
    page.style.height='auto';
    page.style.maxWidth='none';
    page.style.aspectRatio='auto';
    page.style.position='relative';
    wrapper.style.height='auto';
    wrapper.style.overflow='visible';
    return;
  }
  const baseWidth=1440,baseHeight=810;
  const wrapperWidth=Math.max(1,wrapper.clientWidth);
  const top=Math.max(0,wrapper.getBoundingClientRect().top);
  const availableHeight=Math.max(430,window.innerHeight-top-14);
  const widthScale=wrapperWidth/baseWidth;
  const heightScale=Math.max(.78,availableHeight/baseHeight);
  /*
   * Em telas amplas, a composição deve aproveitar a largura disponível.
   * O limite pela altura continua valendo nos notebooks, onde evita que
   * os componentes cresçam demais e mantém a leitura sem zoom manual.
   */
  const wideViewport=window.innerWidth>=1500;
  const maxScale=wideViewport?1.16:1;
  const scale=wideViewport
    ? Math.min(maxScale,widthScale)
    : Math.min(maxScale,widthScale,heightScale);
  const renderedWidth=baseWidth*scale,renderedHeight=baseHeight*scale;
  page.style.position='relative';
  page.style.width=baseWidth+'px';
  page.style.height=baseHeight+'px';
  page.style.maxWidth='none';
  page.style.aspectRatio='auto';
  page.style.transformOrigin='top left';
  page.style.transform=`scale(${scale})`;
  page.style.left=Math.max(0,(wrapperWidth-renderedWidth)/2)+'px';
  wrapper.style.height=Math.ceil(renderedHeight)+'px';
}
function highQualityChartRatio(){
  return Math.min(3,Math.max(2,(window.devicePixelRatio||1)*1.5));
}
function refreshChartsHighQuality(){
  Object.values(S.charts).forEach(chart=>{
    try{
      chart.options.devicePixelRatio=highQualityChartRatio();
      chart.resize();
      chart.update('none');
    }catch(_){}
  });
}
let _dashboardResizeTimer=null;
window.addEventListener('resize',()=>{
  clearTimeout(_dashboardResizeTimer);
  _dashboardResizeTimer=setTimeout(()=>{syncResponsiveSidebar();fitDashboardToViewport();refreshChartsHighQuality();},140);
},{passive:true});
const SIDEBAR_KEY='ReincidenciaPlataformaSidebarCollapsedV1';
function applySidebarState(collapsed,persist){
  document.body.classList.toggle('sidebar-collapsed',!!collapsed);
  const toggle=document.getElementById('sidebarToggle');
  if(toggle){toggle.setAttribute('aria-expanded',String(!collapsed));toggle.setAttribute('aria-label',collapsed?'Expandir menu lateral':'Minimizar menu lateral');toggle.title=collapsed?'Expandir menu lateral':'Minimizar menu lateral';}
  if(persist){try{localStorage.setItem(SIDEBAR_KEY,collapsed?'1':'0');}catch(_){}}
  requestAnimationFrame(fitDashboardToViewport);
  setTimeout(refreshChartsHighQuality,240);
}
function initViewControls(){
  let savedSidebar=null;
  try{savedSidebar=localStorage.getItem(SIDEBAR_KEY);}catch(_){}
  applySidebarState(window.innerWidth<=1320 ? true : (savedSidebar===null?false:savedSidebar==='1'),false);
  const sidebarToggle=document.getElementById('sidebarToggle'); if(sidebarToggle) sidebarToggle.onclick=()=>applySidebarState(!document.body.classList.contains('sidebar-collapsed'),true);
  document.querySelectorAll('.nav-item[data-tab]').forEach(btn=>btn.title=btn.textContent.trim());
}
function syncResponsiveSidebar(){
  if(window.innerWidth<=1320){
    if(!document.body.classList.contains('sidebar-collapsed'))applySidebarState(true,false);
    return;
  }
  let saved=null;
  try{saved=localStorage.getItem(SIDEBAR_KEY);}catch(_){}
  const shouldCollapse=saved==='1';
  if(document.body.classList.contains('sidebar-collapsed')!==shouldCollapse)applySidebarState(shouldCollapse,false);
}
initViewControls();
if(typeof ResizeObserver!=='undefined'){
  const responsiveObserver=new ResizeObserver(()=>{
    clearTimeout(_dashboardResizeTimer);
    _dashboardResizeTimer=setTimeout(()=>{fitDashboardToViewport();refreshChartsHighQuality();},90);
  });
  const observedMain=document.getElementById('main');
  if(observedMain)responsiveObserver.observe(observedMain);
}
function renderTopbarActions(tab){
  const el = document.getElementById('topbarActions');
  el.innerHTML = '';
  if(tab==='dashboard'){
    el.innerHTML = `
      <button class="btn sm" id="btnDashboardComments">Ação</button>
      <button class="btn sm primary" id="btnDashboardPptx">Baixar PowerPoint</button>`;
    document.getElementById('btnDashboardComments').onclick = ()=>switchTab('acao');
    document.getElementById('btnDashboardPptx').onclick = ()=>exportDashboardPptx();
  } else if(tab==='visaoCliente'){
    el.innerHTML = `
      <button class="btn sm" id="expVisaoCsv">Exportar CSV</button>
      <button class="btn sm" id="expVisaoXlsx">Exportar Excel</button>
      <button class="btn sm primary" id="expClientBehaviorPptx">Baixar apresentação</button>`;
    document.getElementById('expVisaoCsv').onclick = ()=>exportVisaoCliente('csv');
    document.getElementById('expVisaoXlsx').onclick = ()=>exportVisaoCliente('xlsx');
    document.getElementById('expClientBehaviorPptx').onclick = ()=>exportClientBehaviorPptx();
  } else if(tab==='visaoEquipe'){
    el.innerHTML = `
      <button class="btn sm" id="expEquipeCsv">Exportar CSV</button>
      <button class="btn sm" id="expEquipeXlsx">Exportar Excel</button>
      <button class="btn sm primary" id="expEquipe24hPptx">Baixar apresentação</button>`;
    document.getElementById('expEquipeCsv').onclick = ()=>exportVisaoEquipe('csv');
    document.getElementById('expEquipeXlsx').onclick = ()=>exportVisaoEquipe('xlsx');
    document.getElementById('expEquipe24hPptx').onclick = ()=>exportTeam24hPptx();
  } else if(tab==='diagnostico'){
    el.innerHTML = `
      <button class="btn sm" id="expDiagXlsx">Exportar casos</button>
      <button class="btn sm primary" id="expDiagPptx">Baixar apresentação</button>`;
    document.getElementById('expDiagXlsx').onclick=()=>exportAllDiagnosticCases();
    document.getElementById('expDiagPptx').onclick=()=>exportDiagnosticPptx();
  } else if(tab==='analiseCausa'){
    el.innerHTML = `
      <button class="btn sm" id="expCauseXlsx">Exportar casos</button>
      <button class="btn sm primary" id="expCausePptx">Baixar apresentação</button>`;
    document.getElementById('expCauseXlsx').onclick=()=>exportCauseAnalysisCases();
    document.getElementById('expCausePptx').onclick=()=>exportCauseAnalysisPptx();
  } else if(tab==='acao'){
    if(S.actionView==='fiscalizacao'){
      el.innerHTML = `<button class="btn sm" id="btnFiscalExport">Exportar casos</button><button class="btn sm primary" id="btnFiscalPptx">Baixar apresentação</button>`;
      document.getElementById('btnFiscalExport').onclick=()=>exportFiscalizacaoCases();
      document.getElementById('btnFiscalPptx').onclick=()=>exportFiscalizacaoPptx();
    }else{
      el.innerHTML = `<button class="btn sm primary" id="btnNewAction">Nova ação</button>`;
      document.getElementById('btnNewAction').onclick=()=>openActionForm();
    }
  } else if(tab==='callbackContingencia'){
    el.innerHTML = `<button class="btn sm" id="cbManageTop">Gerenciar analistas</button>`;
    document.getElementById('cbManageTop').onclick=()=>openCallbackAnalystManager();
  } else if(tab==='ordem2'||tab==='ordem2Diagnostico'){
    el.innerHTML = `<button class="btn sm" id="o2ExportTop">Exportar análises</button><button class="btn sm primary" id="o2PptTop">Baixar PowerPoint</button>`;
    document.getElementById('o2ExportTop').onclick=()=>exportOrder2Workbook();
    document.getElementById('o2PptTop').onclick=()=>exportOrder2Pptx();
  } else if(tab==='upload' && (S.baseCompleta.length||S.baseReincidencia.length||S.validationBase.length||S.callbackSourceBase.length||S.callbackBase.length||S.callbackAvisosBase.length||S.fiscalizacaoBase.length)){
    el.innerHTML = `<button class="btn sm" id="btnReupload">Importar nova base</button><button class="btn sm ghost" id="btnLimparTudo">Limpar dados salvos</button>`;
    document.getElementById('btnReupload').onclick = ()=>{ const fi=document.getElementById('fileInputMain'); fi.value=''; fi.click(); };
    document.getElementById('btnLimparTudo').onclick = ()=>{
      if(!confirm('Isso apaga todas as bases, contatos e apontamentos salvos neste navegador. Deseja continuar?')) return;
      S.baseCompleta = []; S.fileName=''; S.processedAt=null;
      S.baseReincidencia = []; S.reincidenciaFileName=''; S.reincidenciaProcessedAt=null;
      S.validationBase=[];S.validationFileName='';S.validationProcessedAt=null;S.validationContacts={};S.validationAnalysts=[];S.validationVersion++;
      S.callbackBase=[];S.callbackSourceBase=[];S.callbackFileName='';S.callbackProcessedAt=null;S.callbackContacts={};S.callbackAnalysts=[];S.callbackAssignments={};S.callbackHistoryBase={};S.callbackTransitions=[];S.callbackView='active';S.callbackDiagnosticFilters=makeCallbackDiagnosticFilters();S.callbackPage=1;S.callbackPageSize=20;S.callbackLastDistribution=null;S.callbackVersion++;
      S.callbackAvisosBase=[];S.callbackAvisosFileName='';S.callbackAvisosProcessedAt=null;
      S.actions=[];S.actionAudit=[];S.actionVersion++;
      S.fiscalizacaoBase=[];S.fiscalizacaoFileName='';S.fiscalizacaoProcessedAt=null;S.fiscalizacaoStats={totalLido:0,semCliente:0,clientesUnicos:0,incidenciasUnicas:0,vinculosConfirmados:0,vinculosProvaveis:0,revisaoManual:0};S.fiscalizacaoFilters=makeFiscalizacaoFilters();S.fiscalizacaoVersion++;
      idbDelete('principal'); idbDelete('reincidencia');idbDelete('validacaoPos');idbDelete('validacaoContatos');idbDelete('acoes');idbDelete('callbackBase');idbDelete('callbackAvisos');idbDelete('callbackContatos');idbDelete('fiscalizacao');
      document.querySelectorAll('.nav-item[data-tab]').forEach(b=>{ if(b.dataset.tab!=='upload') b.setAttribute('disabled',''); });
      document.getElementById('sidebarFoot').textContent = 'Nenhuma base carregada';
      document.getElementById('filterbar').classList.add('hidden');
      switchTab('upload');
      renderUploadScreenInitial();
    };
  }
}
document.querySelectorAll('.nav-item[data-tab]').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    if(btn.hasAttribute('disabled'))return;
    if(btn.dataset.tab==='dashboard'&&!S.baseCompleta.length&&!S.baseReincidencia.length&&(S.validationBase.length||S.callbackBase.length)){
      switchTab(S.validationBase.length?'validacaoPos':'callbackContingencia');
      return;
    }
    if(btn.dataset.tab==='dashboard'&&!S.baseCompleta.length&&!S.baseReincidencia.length&&S.fiscalizacaoBase.length){S.actionView='fiscalizacao';switchTab('acao');return}
    switchTab(btn.dataset.tab);
  });
});
document.querySelectorAll('.reincidente-tab[data-inner-tab]').forEach(btn=>{
  btn.addEventListener('click',()=>{
    if(btn.disabled)return;
    switchTab(btn.dataset.innerTab);
  });
});
document.querySelectorAll('.ordem2-tab[data-order2-tab]').forEach(btn=>{
  btn.addEventListener('click',()=>{if(!btn.disabled)switchTab(btn.dataset.order2Tab)});
});

/* ============================================================
   8. UPLOAD SCREEN
   ============================================================ */
function principalReimportNotice(){return S.principalReimportRequired?`<div class="tag-note" style="background:#fff3e2;border-color:#efb76e;color:#7b4808;margin-bottom:12px"><b>Atualização necessária:</b> a cópia antiga da BASE INCIDÊNCIA - REINCIDÊNCIA não foi restaurada porque pertence a uma classificação anterior da Ordem 2. Importe novamente a base oficial atual para carregar Ano, Mês, o histórico 2025/2026 e o universo analítico de Viatura Ordem2.</div>`:''}
function renderUploadScreenInitial(){
  const el = document.getElementById('panel-upload');
  el.innerHTML = `
    <div id="uploadScreen">
      <div class="upload-card">
        <div class="icon"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 12h16M4 18h16"/></svg></div>
        <h2>Importar Base</h2>
        <p>Envie a BASE INCIDÊNCIA - REINCIDÊNCIA, a base oficial Reincidente, a Fiscalização Reincidente, a Tabela Incidência Modal ou a extracao_avisos_geonline. A estrutura do arquivo define automaticamente o destino.</p>
        ${principalReimportNotice()}
        <div class="dropzone" id="dropzone">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2"/></svg>
          <div class="t1">Clique para selecionar ou arraste o arquivo .xlsx</div>
          <div class="t2">Importação centralizada · .xlsx ou .xls · processamento local</div>
        </div>
        <button class="btn" id="btnImportCallbackInitial" style="margin-top:10px">Selecionar arquivo para importação</button>
        <div class="upload-rules">
          <b>O que a plataforma faz automaticamente:</b><br>
          · Reconhece automaticamente <b>BASE INCIDÊNCIA - REINCIDÊNCIA</b>, <b>Reincidente</b>, <b>Fiscalização Reincidente</b>, <b>Tabela Incidência Modal</b> ou <b>extracao_avisos_geonline</b><br>
          · Cruza a <b>Fiscalização Reincidente exclusivamente pelo Número do Cliente</b>, normalizando zeros à esquerda e caracteres indevidos<br>
          · Importa a <b>extracao_avisos_geonline uma única vez</b> e alimenta simultaneamente Validação Pós-Atendimento e Callback Contingência<br>
          · Mantém <b>Número</b>, <b>Nº Cliente</b> e <b>NúmeroAviso</b> como identificadores distintos, sem duplicar registros<br>
          · Preserva a <b>Tabela Incidência Modal completa</b>, sem corte de registros<br>
          · Aplica <b>Nº Avisos = 0 ou 1 exclusivamente na Carteira Ativa do Callback Contingência</b><br>
          · Cruza Tabela Incidência Modal × extracao_avisos_geonline pela coluna <b>Número</b> para recuperar telefones e cadastro<br>
          · Preserva ligações, responsáveis, observações, ações e retornos já registrados<br>
          · Enriquece o campo <b>Processo</b> pelo cruzamento com a base principal<br>
          · Todo o processamento acontece localmente — nenhum dado sai do seu navegador
        </div>
      </div>
    </div>`;
  const dz = document.getElementById('dropzone');
  const fi = document.getElementById('fileInputMain');
  dz.onclick = ()=>{ fi.value=''; fi.click(); };
  document.getElementById('btnImportCallbackInitial').onclick=()=>{fi.value='';fi.click()};
  fi.onchange = ()=>{ if(fi.files[0]) handleFile(fi.files[0]); fi.value=''; };
  ['dragover','dragenter'].forEach(ev=>dz.addEventListener(ev, e=>{e.preventDefault(); dz.classList.add('drag');}));
  ['dragleave','drop'].forEach(ev=>dz.addEventListener(ev, e=>{e.preventDefault(); dz.classList.remove('drag');}));
  dz.addEventListener('drop', e=>{
    const f = e.dataTransfer.files[0];
    if(f) handleFile(f);
  });
}
function renderUploadSummary(){
  const el = document.getElementById('panel-upload');
  el.innerHTML = `
    ${principalReimportNotice()}
    <div class="tag-note">✓ Importação centralizada ativa — a estrutura do arquivo define automaticamente o destino da carga.</div>
    <div class="section-title">Bases carregadas</div>
    <div class="grid" style="grid-template-columns:repeat(5,minmax(0,1fr))">
      <div class="card kpi ${S.baseCompleta.length?'accent':''}"><div class="label">BASE INCIDÊNCIA - REINCIDÊNCIA</div><div class="value">${fmtNum(S.baseCompleta.length)}</div><div class="delta">${S.baseCompleta.length?`${esc(S.fileName)} · ${fmtDateTime(S.processedAt)}`:'Ainda não importada'}</div></div>
      <div class="card kpi ${S.baseReincidencia.length?'accent':''}"><div class="label">Reincidente</div><div class="value">${fmtNum(S.baseReincidencia.length)}</div><div class="delta">${S.baseReincidencia.length?`${esc(S.reincidenciaFileName)} · ${fmtDateTime(S.reincidenciaProcessedAt)}`:'Ainda não importada'}</div></div>
      <div class="card kpi ${S.callbackSourceBase.length?'accent':''}"><div class="label">Tabela Incidência Modal · base completa</div><div class="value">${fmtNum(S.callbackSourceBase.length)}</div><div class="delta">${S.callbackSourceBase.length?`${fmtNum(S.callbackBase.length)} elegíveis somente no Callback · ${fmtDateTime(S.callbackProcessedAt)}`:'Ainda não importada'}</div></div>
      <div class="card kpi ${S.callbackAvisosBase.length?'accent':''}"><div class="label">extracao_avisos_geonline · fonte central</div><div class="value">${fmtNum(S.callbackAvisosStats.incidenciasUnicas||S.validationBase.length)}</div><div class="delta">${S.callbackAvisosBase.length?`${fmtNum(S.callbackAvisosBase.length)} registros · alimenta Validação + Callback · ${fmtDateTime(S.callbackAvisosProcessedAt)}`:'Ainda não importada'}</div></div>
      <div class="card kpi ${S.fiscalizacaoBase.length?'accent':''}"><div class="label">Fiscalização Reincidente</div><div class="value">${fmtNum(S.fiscalizacaoBase.length)}</div><div class="delta">${S.fiscalizacaoBase.length?`${fmtNum(S.fiscalizacaoStats.clientesUnicos)} clientes · vínculo pelo Nº Cliente · ${fmtDateTime(S.fiscalizacaoProcessedAt)}`:'Ainda não importada'}</div></div>
    </div>
    <div class="card" style="margin-top:14px;padding:17px;display:flex;align-items:center;gap:14px">
      <div style="flex:1"><b>Importar ou atualizar uma base</b><div style="color:var(--ink-faint);font-size:11.5px;margin-top:5px">Selecione qualquer uma das cinco fontes. O sistema identifica o tipo, valida a estrutura e sincroniza somente a área correspondente.</div></div>
      <button class="btn primary" id="btnCentralImport">Importar Base</button>
    </div>
    <div class="section-title">Área de análise</div>
    <div class="card" style="cursor:${S.baseCompleta.length||S.baseReincidencia.length||S.validationBase.length||S.callbackBase.length||S.fiscalizacaoBase.length?'pointer':'default'};opacity:${S.baseCompleta.length||S.baseReincidencia.length||S.validationBase.length||S.callbackBase.length||S.fiscalizacaoBase.length?1:.5};padding:18px" onclick="${S.baseCompleta.length||S.baseReincidencia.length?`switchTab('dashboard')`:S.fiscalizacaoBase.length?`S.actionView='fiscalizacao';switchTab('acao')`:S.validationBase.length?`switchTab('validacaoPos')`:S.callbackBase.length?`switchTab('callbackContingencia')`:''}">
      <b>Reincidente →</b>
      <div style="color:var(--ink-faint);font-size:11.5px;margin-top:5px">Visão Geral · Visão Cliente · Visão Equipe · Diagnóstico de Causas · Análise por Causa · Ação/Fiscalização Reincidente · Validação Pós-Atendimento · Callback Contingência</div>
    </div>
  `;
  renderTopbarActions('upload');
  const central=document.getElementById('btnCentralImport');
  if(central)central.onclick=()=>{const fi=document.getElementById('fileInputMain');fi.value='';fi.click()};
  const fi=document.getElementById('fileInputMain');
  fi.onchange=()=>{if(fi.files[0])handleFile(fi.files[0]);fi.value=''};
}
function wireReincidenciaUpload(){
  const dz = document.getElementById('dropzoneReinc');
  const fi = document.getElementById('fileInputReinc');
  if(dz && fi){
    dz.onclick = ()=>fi.click();
    fi.onchange = ()=>{ if(fi.files[0]) handleReincidenciaFile(fi.files[0]); };
    ['dragover','dragenter'].forEach(ev=>dz.addEventListener(ev, e=>{e.preventDefault(); dz.classList.add('drag');}));
    ['dragleave','drop'].forEach(ev=>dz.addEventListener(ev, e=>{e.preventDefault(); dz.classList.remove('drag');}));
    dz.addEventListener('drop', e=>{ e.preventDefault(); const f=e.dataTransfer.files[0]; if(f) handleReincidenciaFile(f); });
  }
  const btnTrocar = document.getElementById('btnReuploadReinc');
  if(btnTrocar){
    btnTrocar.onclick = ()=>{
      S.baseReincidencia = []; S.reincidenciaFileName=''; S.reincidenciaProcessedAt=null;
      idbDelete('reincidencia');
      renderUploadSummary();
      if(S.currentTab !== 'upload'){ invalidateCache(); rerenderActiveTab(); }
    };
  }
}
/* Exibe uma tela utilizável imediatamente. A restauração das bases ocorre em
   segundo plano e jamais pode deixar o arquivo local com a página em branco. */
renderUploadScreenInitial();

const GESTAO_EMBEDDED=
  new URLSearchParams(window.location.search).get('embedded')==='1';

if(!GESTAO_EMBEDDED){
  tentarRestaurarDoLocal().catch(err=>{
    console.error('Falha inesperada na inicialização:',err);
    setLoading(false);
    renderUploadScreenInitial();
    refreshNavAvailability();
  });
}

/* ============================================================
   9. GENERIC TABLE HELPERS
   ============================================================ */
function sortRows(rows, key, dir){
  const out = rows.slice();
  out.sort((a,b)=>{
    let va = a[key], vb = b[key];
    if(va instanceof Date) va = va.getTime();
    if(vb instanceof Date) vb = vb.getTime();
    if(va==null && vb==null) return 0;
    if(va==null) return 1;
    if(vb==null) return -1;
    if(typeof va === 'number' && typeof vb === 'number') return (va-vb)*dir;
    return String(va).localeCompare(String(vb), 'pt-BR') * dir;
  });
  return out;
}
function pagerHtml(page, totalPages, totalItems, ns){
  return `<div class="pager">
    <button ${page<=1?'disabled':''} data-pg="1" data-pns="${ns}">« Primeira</button>
    <button ${page<=1?'disabled':''} data-pg="${page-1}" data-pns="${ns}">‹ Anterior</button>
    <span>Página ${page} de ${totalPages||1} · ${fmtNum(totalItems)} registros</span>
    <span class="spacer"></span>
    <button ${page>=totalPages?'disabled':''} data-pg="${page+1}" data-pns="${ns}">Próxima ›</button>
    <button ${page>=totalPages?'disabled':''} data-pg="${totalPages}" data-pns="${ns}">Última »</button>
  </div>`;
}
function wirePager(ns, renderFn){
  document.querySelectorAll(`[data-pns="${ns}"]`).forEach(b=>{
    b.onclick = ()=>{ S.pager[ns].page = Number(b.dataset.pg); renderFn(); };
  });
}
function sortHeaderHtml(cols, ns){
  return cols.map(c=>{
    const active = S.sort[ns].key === c.key;
    const arrow = active ? (S.sort[ns].dir===1?'▲':'▼') : '';
    return `<th data-sortkey="${c.key}" data-sns="${ns}">${c.label} ${active?`<span class="sort-ic">${arrow}</span>`:''}</th>`;
  }).join('');
}
function wireSortHeaders(ns, renderFn){
  document.querySelectorAll(`[data-sns="${ns}"]`).forEach(th=>{
    th.onclick = ()=>{
      const key = th.dataset.sortkey;
      if(S.sort[ns].key === key) S.sort[ns].dir *= -1;
      else { S.sort[ns].key = key; S.sort[ns].dir = 1; }
      S.pager[ns].page = 1;
      renderFn();
    };
  });
}
function emptyRow(n){ return `<tr><td colspan="${n}" style="text-align:center;color:var(--ink-faint);padding:20px">Sem dados no filtro atual</td></tr>`; }

/* Tabela completa da base principal. As colunas são obtidas da própria
   planilha, preservando a ordem de importação e acompanhando novas colunas
   que venham a ser acrescentadas em atualizações futuras da base. */
function getFullBaseColumns(rows){
  const seen = new Set(), cols = [];
  for(const r of (rows||[])){
    for(const key of Object.keys(r)){
      if(key.startsWith('__') || seen.has(key)) continue;
      seen.add(key); cols.push({key, label:key});
    }
  }
  if(!seen.has('Observações Eorder')) cols.push({key:'__obsEorder', label:'Observações Eorder'});
  return cols;
}
function fullBaseCellHtml(r, key){
  let v = r[key];
  if(v instanceof Date) v = fmtDateTime(v);
  const shown = v==null || String(v).trim()==='' ? '—' : String(v);
  if(key===COL.nCliente && isValidClientId(v)){
    return `<button class="table-link" onclick='event.stopPropagation();openClientTimeline(${JSON.stringify(String(v).trim())})'>${esc(shown)}</button>`;
  }
  if((key===COL.equipeDesl || key===COL.equipe || key===COL2.equipe) && hasValidValue(v)){
    return `<button class="table-link" onclick='event.stopPropagation();openEquipeDetail(${JSON.stringify(String(v).trim())})'>${esc(shown)}</button>`;
  }
  return esc(shown);
}
function fullBaseExportRow(r){
  const out = {};
  for(const key of Object.keys(r)){
    if(key.startsWith('__')) continue;
    const v = r[key];
    out[key] = v instanceof Date ? fmtDateTime(v) : v;
  }
  out['Observações Eorder'] = r.__obsEorder || null;
  return out;
}

/* ============================================================
   10. RANKING ENGINE
   ============================================================ */
/* Cadeia de reincidência de 30 dias corridos, calculada globalmente
   (todos os clientes de uma vez) — usa o mesmo critério de elegibilidade
   do motor mensal (causa permitida, cliente válido, equipe deslocada
   válida, data válida — via __classificacao!=='NÃO ANALISADA'), mas
   agrupa só por CLIENTE e aplica janela de 30 dias, igual à régua do
   tempo. É isso que alimenta o ranking, para não haver mais divergência
   entre o ranking e a régua ao clicar num cliente. */
function build30DayChainGlobal(eligibleRows){
  const byCliente = new Map();
  for(const r of eligibleRows){
    const cli = String(r[COL.nCliente]).trim();
    if(!byCliente.has(cli)) byCliente.set(cli, []);
    byCliente.get(cli).push(r);
  }
  const out = [];
  for(const [cli, rows] of byCliente){
    rows.sort((a,b)=> (a.__dataFim - b.__dataFim) || String(a[COL.numero]).localeCompare(String(b[COL.numero])));
    let buf = [], cicloIdx = 0;
    const closeCycle = ()=>{
      if(!buf.length) return;
      cicloIdx++;
      const cicloId = cli+'-C'+cicloIdx;
      const n = buf.length;
      buf.forEach((row,i)=>{
        out.push({
          row, cicloId,
          classificacao: i===0 ? 'GERADORA' : 'REINCIDENTE',
          incGeradora: i===0 ? row[COL.numero] : buf[i-1][COL.numero],
          equipeGeradora: i===0 ? row[COL.equipeDesl] : buf[i-1][COL.equipeDesl],
          diasDesdeAnterior: i===0 ? null : Math.floor((row.__dataFim - buf[i-1].__dataFim)/86400000)
        });
      });
      buf = [];
    };
    for(const row of rows){
      if(buf.length===0){ buf.push(row); continue; }
      const diff = row.__dataFim - buf[buf.length-1].__dataFim;
      if(diff <= JANELA_TIMELINE_MS) buf.push(row);
      else { closeCycle(); buf.push(row); }
    }
    closeCycle();
  }
  return out;
}

function computeRanking(filteredBaseRows, baseIndicadorRows){
  const totalsByClient = new Map();
  for(const r of baseIndicadorRows){
    if(!isValidClientId(r[COL.nCliente])) continue;
    const c = String(r[COL.nCliente]).trim();
    let o = totalsByClient.get(c);
    if(!o){ o={total:0,firstDate:null,firstEquipe:null,lastDate:null,lastEquipe:null}; totalsByClient.set(c,o); }
    o.total++;
    if(r.__dataFim && (!o.firstDate || r.__dataFim < o.firstDate)){ o.firstDate=r.__dataFim; o.firstEquipe=r[COL.equipeDesl]; }
    if(r.__dataFim && (!o.lastDate || r.__dataFim > o.lastDate)){ o.lastDate=r.__dataFim; o.lastEquipe=r[COL.equipeDesl]; }
  }

  const reincByClient = new Map();
  if(isConnectionBasedIndicator()){
    /* Fonte: Base de Reincidência.
       Em Conexão por Grupo, cada linha já foi adaptada para representar
       a incidência reincidente atual, portanto os filtros de mês/período
       e os dados do ranking usam a data/equipe/causa dessa incidência. */
    const linhas = getFilteredReincidenciaConexao();
    for(const r of linhas){
      const current=r.__nextMain||null;
      const c = String((current&&current[COL.nCliente])||r[COL2.nCliente]||'').trim();
      if(!isValidClientId(c)) continue;

      let o = reincByClient.get(c);
      if(!o){
        o={count:0,causaCounts:new Map(),ciclos:new Set(),firstDate:null,firstEquipe:null,lastDate:null,lastEquipe:null};
        reincByClient.set(c,o);
      }

      const cause=(current&&current[COL.causa])||r[COL2.causa]||'—';
      const date=(current&&current.__dataFim)||r.__dataFim||null;
      const team=(current&&current[COL.equipeDesl])||r.__nextEquipeDesl||'—';

      o.count++;
      o.causaCounts.set(cause,(o.causaCounts.get(cause)||0)+1);

      if(S.filters.parametro==='conexao_grupo'){
        const ev=r.__grupoEvento;
        const groupKey=ev
          ? `${c}-${gcGroupCode(ev.group,cause)||ev.group}-${normalizeNumero(ev.previous?.[COL.numero])}-${normalizeNumero(ev.current?.[COL.numero])}`
          : `${c}-${normalizeNumero(r.__nextNumero)}`;
        o.ciclos.add(groupKey);
      }else{
        o.ciclos.add(r.__ano+'-'+r.__mes);
      }

      if(date&&(!o.firstDate||date<o.firstDate)){o.firstDate=date;o.firstEquipe=team}
      if(date&&(!o.lastDate||date>o.lastDate)){o.lastDate=date;o.lastEquipe=team}
    }
  } else if(S.filters.parametro === 'grupo'){
    for(const event of getFilteredGroupRecurrences()){
      const r=event.row,c=String(r[COL.nCliente]||'').trim();if(!c)continue;
      let o=reincByClient.get(c);if(!o){o={count:0,causaCounts:new Map(),ciclos:new Set()};reincByClient.set(c,o)}
      o.count++;o.causaCounts.set(r[COL.causa],(o.causaCounts.get(r[COL.causa])||0)+1);o.ciclos.add(`${c}-${normalizeNumero(event.incGeradora)}-${normalizeNumero(r[COL.numero])}`);
    }
  } else {
    const eligible = filteredBaseRows.filter(isReincElegivel);
    const chain = build30DayChainGlobal(eligible);
    for(const item of chain){
      if(item.classificacao !== 'REINCIDENTE') continue;
      const r = item.row;
      const c = String(r[COL.nCliente]||'').trim(); if(!c) continue;
      let o = reincByClient.get(c);
      if(!o){ o={count:0,causaCounts:new Map(),ciclos:new Set()}; reincByClient.set(c,o); }
      o.count++;
      o.causaCounts.set(r[COL.causa], (o.causaCounts.get(r[COL.causa])||0)+1);
      o.ciclos.add(item.cicloId);
    }
  }
  const out = [];
  for(const [cliente, r] of reincByClient){
    const t = totalsByClient.get(cliente) || {
      total:0,
      firstDate:r.firstDate||null,
      firstEquipe:r.firstEquipe||null,
      lastDate:r.lastDate||null,
      lastEquipe:r.lastEquipe||null
    };
    if(!t.firstDate&&r.firstDate){t.firstDate=r.firstDate;t.firstEquipe=r.firstEquipe}
    if(!t.lastDate&&r.lastDate){t.lastDate=r.lastDate;t.lastEquipe=r.lastEquipe}
    let causaTop=null, causaTopQtd=0;
    for(const [causa,q] of r.causaCounts){
      if(q>causaTopQtd || (q===causaTopQtd && (causaTop===null || String(causa)<String(causaTop)))){ causaTop=causa; causaTopQtd=q; }
    }
    if(!isValidClientId(cliente) || r.count<=0)continue;
    out.push({
      cliente, reincidencias:r.count, totalIncidencias:t.total,
      pctReincidencia: t.total>0 ? (r.count/t.total*100) : 0,
      principalCausa:causaTop, principalCausaQtd:causaTopQtd,
      qtdCiclos:r.ciclos.size,
      primeiraIncidencia:t.firstDate, primeiraEquipe:t.firstEquipe,
      ultimaIncidencia:t.lastDate, ultimaEquipe:t.lastEquipe
    });
  }
  out.sort((a,b)=> b.reincidencias - a.reincidencias);
  return out;
}
function getClientRanking(){
  const key=filterCacheKey();
  if(_clientRankingCache.has(key)) return _clientRankingCache.get(key);
  const {base,baseIndicador}=getFiltered();
  const ranking=computeRanking(base,baseIndicador);
  _clientRankingCache.set(key,ranking);
  while(_clientRankingCache.size>6) _clientRankingCache.delete(_clientRankingCache.keys().next().value);
  return ranking;
}

/* ============================================================
   RANKING DE EQUIPE — reincidência de 30 dias corridos (não mês)
   Regra: uma incidência só entra nesta análise se: causa está na
   lista permitida, tem Nº Cliente válido, tem Equipe Desl. válida,
   tem Data Fim válida E "Cli Af 3 min" = 1 (vale tanto para a
   geradora quanto para a reincidente). Agrupa por CLIENTE (sem
   quebra por mês) e aplica janela de 30 dias corridos a partir da
   Data Fim anterior. "Equipe Geradora" de uma reincidência = a
   equipe do atendimento imediatamente anterior no mesmo ciclo.
   O denominador do percentual considera apenas incidências
   classificadas como COM EQUIPE, com Data Fim válida e sem
   Atendimento Remoto. */
const CLI_AF_3MIN_EXIGIDO = 1;
function isEquipeReincElegivel(r){
  if(isAtendimentoRemoto(r)) return false;
  if(!isValidClientId(r[COL.nCliente])) return false;
  if(S.filters.parametro==='grupo') return isGroupReincidenceEligible(r)&&Number(r[COL.cliAf3min])===CLI_AF_3MIN_EXIGIDO;
  if(!causasPermitidasAtivas().has(normCausa(r[COL.causa]))) return false;
  if(!hasValidValue(r[COL.equipeDesl])) return false;
  if(!r.__dataFimValida) return false;
  return Number(r[COL.cliAf3min]) === CLI_AF_3MIN_EXIGIDO;
}
function computeEquipe30DayRankingConexao(totalsByEquipe,daysByEquipe){
  const linhas = getFilteredReincidenciaConexao();
  const reincByEquipe = new Map();
  for(const r of linhas){
    const eq = centralGeneratorTeam(r);
    if(!hasValidValue(eq)) continue;
    const eqKey = String(eq).trim();
    const generator=r.__prevMain||null,recurrent=r.__nextMain||null;
    const returnCause=(recurrent&&recurrent[COL.causa])||r.__nextCausa||r[COL2.causa];
    const returnDate=(recurrent&&(recurrent.__dataInicio||recurrent.__dataFim))||r.__nextDataInicio||r.__nextDataFim||r.__dataFim;
    let o = reincByEquipe.get(eqKey);
    if(!o){ o={count:0, causaCounts:new Map(), firstDate:null, lastDate:null, casos:[]}; reincByEquipe.set(eqKey,o); }
    o.count++;
    o.causaCounts.set(returnCause, (o.causaCounts.get(returnCause)||0)+1);
    if(returnDate&&(!o.firstDate || returnDate < o.firstDate)) o.firstDate = returnDate;
    if(returnDate&&(!o.lastDate || returnDate > o.lastDate)) o.lastDate = returnDate;
    o.casos.push({
      cliente:String((recurrent&&recurrent[COL.nCliente])||r[COL2.nCliente]||'').trim(),
      causa:returnCause,numero:(recurrent&&recurrent[COL.numero])||r.__nextNumero||r[COL2.numeroRein],
      incGeradora:(generator&&generator[COL.numero])||r[COL2.numero],
      dataGeradora:(generator&&generator.__dataFim)||r.__dataFim,dataRetorno:returnDate,
      diasAteRetorno:null,equipeRetorno:(recurrent&&recurrent[COL.equipeDesl])||r.__nextEquipeDesl||'—'
    });
  }
  const out = [];
  for(const [equipe, r] of reincByEquipe){
    const total = totalsByEquipe.get(equipe) || 0;
    if(total<=0) continue;
    let causaTop=null, causaTopQtd=0;
    for(const [causa,q] of r.causaCounts){
      if(q>causaTopQtd || (q===causaTopQtd && (causaTop===null || String(causa)<String(causaTop)))){ causaTop=causa; causaTopQtd=q; }
    }
    out.push({
      equipe, reincidenciasGeradas:r.count, totalAtendimentos:total,
      pctReincidencia: total>0 ? (r.count/total*100) : 0,
      daysWorked:daysByEquipe.get(equipe)||0,
      principalCausa:causaTop, principalCausaQtd:causaTopQtd,
      primeiraReincidencia:r.firstDate, ultimaReincidencia:r.lastDate,
      casos:r.casos
    });
  }
  out.sort((a,b)=> b.pctReincidencia-a.pctReincidencia || b.reincidenciasGeradas-a.reincidenciasGeradas || a.equipe.localeCompare(b.equipe,'pt-BR'));
  return out;
}
function computeEquipeGroupRanking(totalsByEquipe,daysByEquipe){
  const reincByEquipe=new Map();
  for(const event of getFilteredGroupRecurrences()){
    const current=event.row,previous=event.previous;
    if(Number(current[COL.cliAf3min])!==CLI_AF_3MIN_EXIGIDO||Number(previous[COL.cliAf3min])!==CLI_AF_3MIN_EXIGIDO)continue;
    const team=String(previous[COL.equipeDesl]||'').trim();if(!hasValidValue(team))continue;
    let item=reincByEquipe.get(team);if(!item){item={count:0,causaCounts:new Map(),firstDate:null,lastDate:null,casos:[]};reincByEquipe.set(team,item)}
    item.count++;item.causaCounts.set(current[COL.causa],(item.causaCounts.get(current[COL.causa])||0)+1);
    if(!item.firstDate||current.__dataFim<item.firstDate)item.firstDate=current.__dataFim;if(!item.lastDate||current.__dataFim>item.lastDate)item.lastDate=current.__dataFim;
    item.casos.push({cliente:event.client,causa:current[COL.causa],numero:current[COL.numero],incGeradora:previous[COL.numero],dataGeradora:previous.__dataFim,dataRetorno:current.__dataFim,diasAteRetorno:event.diasDesdeAnterior,equipeRetorno:current[COL.equipeDesl],grupo:event.group});
  }
  const out=[];for(const [equipe,item] of reincByEquipe){const total=totalsByEquipe.get(equipe)||0;if(total<=0)continue;const cause=[...item.causaCounts].sort((a,b)=>b[1]-a[1]||String(a[0]).localeCompare(String(b[0])))[0]||[null,0];out.push({equipe,reincidenciasGeradas:item.count,totalAtendimentos:total,pctReincidencia:item.count/total*100,daysWorked:daysByEquipe.get(equipe)||0,principalCausa:cause[0],principalCausaQtd:cause[1],primeiraReincidencia:item.firstDate,ultimaReincidencia:item.lastDate,casos:item.casos})}
  out.sort((a,b)=>b.pctReincidencia-a.pctReincidencia||b.reincidenciasGeradas-a.reincidenciasGeradas||a.equipe.localeCompare(b.equipe,'pt-BR'));return out;
}
function computeEquipe30DayRanking(filteredRows){
  const totalsByEquipe = new Map(),incidenceRowsByEquipe=new Map();
  for(const r of filteredRows){
    if(!isIndicatorRow(r)) continue;
    const eq = r[COL.equipeDesl];
    if(!hasValidValue(eq)) continue;
    const team=String(eq).trim();
    totalsByEquipe.set(team,(totalsByEquipe.get(team)||0)+1);
    if(!incidenceRowsByEquipe.has(team))incidenceRowsByEquipe.set(team,[]);
    incidenceRowsByEquipe.get(team).push(r);
  }
  const daysByEquipe=new Map([...incidenceRowsByEquipe].map(([team,rows])=>[team,countTeamWorkedDays(rows)]));

  if(isConnectionBasedIndicator()) return computeEquipe30DayRankingConexao(totalsByEquipe,daysByEquipe);
  if(S.filters.parametro === 'grupo') return computeEquipeGroupRanking(totalsByEquipe,daysByEquipe);

  const eligible = filteredRows.filter(isEquipeReincElegivel);
  const byCliente = new Map();
  for(const r of eligible){
    const cli = String(r[COL.nCliente]).trim();
    if(!byCliente.has(cli)) byCliente.set(cli, []);
    byCliente.get(cli).push(r);
  }

  const reincByEquipe = new Map();
  for(const [cli, rows] of byCliente){
    rows.sort((a,b)=> (a.__dataFim - b.__dataFim) || String(a[COL.numero]).localeCompare(String(b[COL.numero])));
    let buf = [];
    const closeCycle = ()=>{
      const n = buf.length;
      for(let i=1;i<n;i++){
        const row = buf[i], prev = buf[i-1];
        const eq = String(prev[COL.equipeDesl]).trim();
        let o = reincByEquipe.get(eq);
        if(!o){ o={count:0, causaCounts:new Map(), firstDate:null, lastDate:null, casos:[]}; reincByEquipe.set(eq,o); }
        o.count++;
        o.causaCounts.set(row[COL.causa], (o.causaCounts.get(row[COL.causa])||0)+1);
        if(!o.firstDate || row.__dataFim < o.firstDate) o.firstDate = row.__dataFim;
        if(!o.lastDate || row.__dataFim > o.lastDate) o.lastDate = row.__dataFim;
        o.casos.push({
          cliente:cli, causa:row[COL.causa], numero:row[COL.numero], incGeradora:prev[COL.numero],
          dataGeradora:prev.__dataFim, dataRetorno:row.__dataFim,
          diasAteRetorno:Math.floor((row.__dataFim - prev.__dataFim)/86400000),
          equipeRetorno:row[COL.equipeDesl]
        });
      }
      buf = [];
    };
    for(const row of rows){
      if(buf.length===0){ buf.push(row); continue; }
      const diff = row.__dataFim - buf[buf.length-1].__dataFim;
      if(diff <= JANELA_TIMELINE_MS) buf.push(row);
      else { closeCycle(); buf.push(row); }
    }
    closeCycle();
  }

  const out = [];
  for(const [equipe, r] of reincByEquipe){
    const total = totalsByEquipe.get(equipe) || 0;
    if(total<=0) continue;
    let causaTop=null, causaTopQtd=0;
    for(const [causa,q] of r.causaCounts){
      if(q>causaTopQtd || (q===causaTopQtd && (causaTop===null || String(causa)<String(causaTop)))){ causaTop=causa; causaTopQtd=q; }
    }
    out.push({
      equipe, reincidenciasGeradas:r.count, totalAtendimentos:total,
      pctReincidencia: total>0 ? (r.count/total*100) : 0,
      daysWorked:daysByEquipe.get(equipe)||0,
      principalCausa:causaTop, principalCausaQtd:causaTopQtd,
      primeiraReincidencia:r.firstDate, ultimaReincidencia:r.lastDate,
      casos:r.casos
    });
  }
  out.sort((a,b)=> b.pctReincidencia-a.pctReincidencia || b.reincidenciasGeradas-a.reincidenciasGeradas || a.equipe.localeCompare(b.equipe,'pt-BR'));
  return out;
}
function getEquipe30Ranking(){
  const key = filterCacheKey();
  if(_equipe30Cache.has(key)) return _equipe30Cache.get(key);
  const {base} = getFiltered();
  const ranking = computeEquipe30DayRanking(base);
  _equipe30Cache.set(key,ranking);
  while(_equipe30Cache.size>6) _equipe30Cache.delete(_equipe30Cache.keys().next().value);
  return ranking;
}

/* ============================================================
   10B. DASHBOARD — visão executiva mês a mês
   ============================================================ */
function computeMonthlyDashboard(filteredBase){
  const byMonth=new Map();

  const ensure=(ano,mes)=>{
    const key=ano+'-'+String(mes).padStart(2,'0');
    if(!byMonth.has(key)){
      byMonth.set(key,{key,ano,mes,rows:[],indicatorRows:[],recurrenceRows:[]});
    }
    return byMonth.get(key);
  };

  for(const r of filteredBase){
    if(r.__ano==null||r.__mes==null)continue;
    const bucket=ensure(r.__ano,r.__mes);
    bucket.rows.push(r);
    if(isIndicatorRow(r))bucket.indicatorRows.push(r);
  }

  if(isConnectionBasedIndicator()){
    for(const r of getFilteredReincidenciaConexao()){
      if(r.__ano==null||r.__mes==null)continue;
      ensure(r.__ano,r.__mes).recurrenceRows.push(r);
    }
  }else if(S.filters.parametro==='grupo'){
    for(const event of getFilteredGroupRecurrences()){
      const r=event.row||event.current;
      if(!r||r.__ano==null||r.__mes==null)continue;
      ensure(r.__ano,r.__mes).recurrenceRows.push({...r,__grupoEvento:event,__grupoAtivo:event.group||''});
    }
  }else{
    for(const r of filteredBase){
      if(r.__classificacao!=='REINCIDENTE')continue;
      if(r.__ano==null||r.__mes==null)continue;
      ensure(r.__ano,r.__mes).recurrenceRows.push(r);
    }
  }

  const out=[...byMonth.values()].map(bucket=>{
    const indicador=bucket.indicatorRows.length;
    const reincidencias=bucket.recurrenceRows.length;
    return {
      key:bucket.key,
      ano:bucket.ano,
      mes:bucket.mes,
      indicador,
      reincidencias,
      pct:indicador?(reincidencias/indicador*100):0,
      indicatorRows:bucket.indicatorRows,
      recurrenceRows:bucket.recurrenceRows
    };
  });

  out.sort((a,b)=>a.ano-b.ano||a.mes-b.mes);
  return out;
}

function normalizeTurno(v){
  const s = String(v==null?'':v).trim().toUpperCase();
  if(!s) return 'Não informado';
  const m = s.match(/(?:TURNO\s*)?([ABC])(?:\b|$)/);
  return m ? 'Turno '+m[1] : 'Não informado';
}
function computeTurnoDashboard(filteredBase){
  const byMonth = new Map();
  const incidentTotals = new Map();
  for(const r of filteredBase){
    const turno=normalizeTurno(r[COL.turnoHoraFim]);
    if(isIndicatorRow(r) && ['Turno A','Turno B','Turno C'].includes(turno)){
      incidentTotals.set(turno,(incidentTotals.get(turno)||0)+1);
    }
    if(r.__ano==null || r.__mes==null) continue;
    const key = r.__ano+'-'+String(r.__mes).padStart(2,'0');
    if(!byMonth.has(key)) byMonth.set(key,{key,ano:r.__ano,mes:r.__mes,counts:new Map(),incidentCounts:new Map()});
    if(isIndicatorRow(r) && ['Turno A','Turno B','Turno C'].includes(turno)){
      const month=byMonth.get(key);
      month.incidentCounts.set(turno,(month.incidentCounts.get(turno)||0)+1);
    }
  }

  const reincRows = [];
  if(isConnectionBasedIndicator()){
    for(const r of getFilteredReincidenciaConexao()){
      reincRows.push({row:r, turno:r.__turnoHoraFim, ano:r.__ano, mes:r.__mes});
    }
  } else if(S.filters.parametro==='grupo'){
    for(const event of getFilteredGroupRecurrences()){const r=event.row;reincRows.push({row:r,turno:r[COL.turnoHoraFim],ano:r.__ano,mes:r.__mes,group:event.group});}
  } else {
    const chain = build30DayChainGlobal(filteredBase.filter(isReincElegivel));
    for(const item of chain){
      if(item.classificacao!=='REINCIDENTE') continue;
      const r = item.row;
      reincRows.push({row:r, turno:r[COL.turnoHoraFim], ano:r.__ano, mes:r.__mes});
    }
  }

  const totals = new Map();
  for(const item of reincRows){
    const turno = normalizeTurno(item.turno);
    if(!['Turno A','Turno B','Turno C'].includes(turno)) continue;
    totals.set(turno,(totals.get(turno)||0)+1);
    if(item.ano==null || item.mes==null) continue;
    const key = item.ano+'-'+String(item.mes).padStart(2,'0');
    if(!byMonth.has(key)) byMonth.set(key,{key,ano:item.ano,mes:item.mes,counts:new Map(),incidentCounts:new Map()});
    const month = byMonth.get(key);
    month.counts.set(turno,(month.counts.get(turno)||0)+1);
  }
  const months = [...byMonth.values()].sort((a,b)=>a.ano-b.ano || a.mes-b.mes);
  const total=[...totals.values()].reduce((a,b)=>a+b,0);
  return {totals, incidentTotals, months, total};
}

const INSTALLATION_TYPES = [
  {code:'B',label:'B · Bifásico',shortLabel:'Bifásico',color:'#00AEEF'},
  {code:'T',label:'T · Trifásico',shortLabel:'Trifásico',color:'#174A7E'},
  {code:'M',label:'M · Monofásico',shortLabel:'Monofásico',color:'#008556'},
  {code:'NI',label:'Não identificado',shortLabel:'Não identificado',color:'#A7B1AD'}
];
function installationTypeCode(value){
  const normalized=String(value==null?'':value).trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();
  if(normalized==='B'||normalized==='BIFASICO')return 'B';
  if(normalized==='T'||normalized==='TRIFASICO')return 'T';
  if(normalized==='M'||normalized==='MONOFASICO')return 'M';
  return 'NI';
}
function computeInstallationTypeAnalysis(filteredBase){
  const records=[];
  if(isConnectionBasedIndicator()){
    for(const official of getFilteredReincidenciaConexao()){
      const main=official.__prevMain||null;
      const raw=official.__tipoInstalacao;
      records.push({
        code:installationTypeCode(raw),raw,official,main,
        numero:official[COL2.numero],cliente:official[COL2.nCliente],
        dataFim:official.__dataFim,causa:official[COL2.causa],
        equipe:official[COL2.equipe],processo:official.__processo
      });
    }
  }else if(S.filters.parametro==='grupo'){
    for(const event of getFilteredGroupRecurrences()){
      const row=event.row,raw=row[COL.tipoInstalacao];records.push({code:installationTypeCode(raw),raw,row,main:row,numero:row[COL.numero],cliente:row[COL.nCliente],dataFim:row.__dataFim,causa:row[COL.causa],equipe:row[COL.equipeDesl],processo:row[COL.processo],group:event.group});
    }
  }else{
    const chain=build30DayChainGlobal(filteredBase.filter(isReincElegivel));
    for(const item of chain){
      if(item.classificacao!=='REINCIDENTE')continue;
      const row=item.row,raw=row[COL.tipoInstalacao];
      records.push({
        code:installationTypeCode(raw),raw,row,main:row,
        numero:row[COL.numero],cliente:row[COL.nCliente],
        dataFim:row.__dataFim,causa:row[COL.causa],
        equipe:row[COL.equipeDesl],processo:row[COL.processo]
      });
    }
  }
  const total=records.length;
  const items=INSTALLATION_TYPES.map(meta=>{
    const rows=records.filter(record=>record.code===meta.code);
    return {...meta,count:rows.length,pct:total?rows.length/total*100:0,rows};
  });
  return {total,items,records};
}
let _installationDrillRows=[];
function openInstallationTypeDetail(code){
  const analysis=computeInstallationTypeAnalysis(getFiltered().base);
  const item=analysis.items.find(entry=>entry.code===code);
  if(!item)return;
  _installationDrillRows=item.rows;
  document.getElementById('modalBox').classList.add('wide');
  document.getElementById('modalTitle').textContent=`${item.label} — ${fmtNum(item.count)} reincidência(s)`;
  document.getElementById('modalBody').innerHTML=`
    <div style="display:flex;justify-content:flex-end;margin-bottom:8px">
      <button type="button" class="gc-export-changes" onclick="exportDashboardMonthlyDrill()">Baixar tabela</button>
    </div>
    <div class="tag-note">Registros que originaram o indicador, respeitando todos os filtros da Visão Geral. Clique em uma incidência para abrir a base completa.</div>
    <div class="table-scroll compact installation-detail-wrap">
      <table class="installation-detail-table">
        <thead><tr><th>Número</th><th>Nº Cliente</th><th>Data Fim</th><th>Tipo de Instalação</th><th>Causa</th><th>Equipe</th><th>Processo</th><th>Base completa</th></tr></thead>
        <tbody>${item.rows.length?item.rows.map((record,index)=>`
          <tr>
            <td><button class="table-link" onclick="openInstallationRecordDetail(${index})">${esc(formatNumero(record.numero))}</button></td>
            <td>${esc(record.cliente||'—')}</td>
            <td>${fmtDateTime(record.dataFim)}</td>
            <td>${esc(item.label)}</td>
            <td>${esc(record.causa||'—')}</td>
            <td>${esc(record.equipe||'—')}</td>
            <td>${esc(record.processo||'—')}</td>
            <td><button class="table-link" onclick="openInstallationRecordDetail(${index})">Abrir →</button></td>
          </tr>`).join(''):`<tr><td colspan="8" style="padding:28px;color:var(--ink-faint)">Nenhum registro nesta categoria.</td></tr>`}</tbody>
      </table>
    </div>`;
  document.getElementById('modalBg').classList.add('show');
}
function openInstallationRecordDetail(index){
  const record=_installationDrillRows[index];
  if(!record)return;
  const main=record.main||record.row||null;
  if(main&&main[COL.numero]!=null){
    openRowModal(main[COL.numero]);
    return;
  }
  const source=record.official||record.row||{};
  document.getElementById('modalBox').classList.remove('wide');
  document.getElementById('modalTitle').textContent='Reincidência '+formatNumero(record.numero);
  document.getElementById('modalBody').innerHTML=Object.keys(source).filter(key=>!key.startsWith('__')).map(key=>`<div class="mfield"><div class="k">${esc(key)}</div><div class="v">${esc(source[key]??'—')}</div></div>`).join('');
  document.getElementById('modalBg').classList.add('show');
}

/* Ranking da Visão Geral: o universo vem da base oficial de
   reincidência, mas o Processo vem exclusivamente da ocorrência
   Número Rein vinculada à base central BASE INCIDÊNCIA -
   REINCIDÊNCIA. */
function processLabelFromBase(value){
  return hasValidValue(value)?String(value).trim():'Não identificado';
}
function isRankableProcess(value){
  if(!hasValidValue(value))return false;
  const normalized=attentionNorm(value);
  return normalized!=='FORA DO PADRAO'&&normalized!=='NAO IDENTIFICADO';
}
function processSortConfig(){
  const value=S.processUI?.sort||'reinc_desc';
  const configs={
    incidents_desc:{metric:'totalIncidences',label:'Maior volume de incidências',shortLabel:'Mais incidências'},
    reinc_desc:{metric:'recurrenceCount',label:'Maior quantidade de reincidências',shortLabel:'Mais reincidências'},
    pct_desc:{metric:'pctReincidence',label:'Maior percentual de reincidência',shortLabel:'Maior % reincidência'}
  };
  return configs[value]||configs.reinc_desc;
}
function sortProcessRanking(items){
  const metric=processSortConfig().metric;
  return (items||[]).slice().sort((a,b)=>
    Number(b[metric]||0)-Number(a[metric]||0) ||
    Number(b.recurrenceCount||0)-Number(a.recurrenceCount||0) ||
    Number(b.totalIncidences||0)-Number(a.totalIncidences||0) ||
    a.process.localeCompare(b.process,'pt-BR')
  );
}
function setDashboardProcessSort(value){
  S.processUI.sort=['incidents_desc','reinc_desc','pct_desc'].includes(value)?value:'reinc_desc';
  renderDashboard();
}
function computeProcessRanking(filteredBase){
  const records=[],incidenceGroups=new Map();
  const incidenceUniverse=(filteredBase||[]).filter(isIndicatorRow);
  for(const row of incidenceUniverse){
    const process=processLabelFromBase(row[COL.processo]);
    if(!isRankableProcess(process))continue;
    if(!incidenceGroups.has(process))incidenceGroups.set(process,[]);
    incidenceGroups.get(process).push(row);
  }
  if(isConnectionBasedIndicator()){
    for(const official of getFilteredReincidenciaConexao()){
      const main=official.__nextMain||null;
      const process=centralReincidenceProcess(official);
      if(!isRankableProcess(process))continue;
      records.push({
        process,
        numero:official.__nextNumero||official[COL2.numeroRein],
        cliente:(main&&main[COL.nCliente])||official[COL2.nCliente],
        dataFim:(main&&main.__dataFim)||official.__nextDataFim,
        causa:(main&&main[COL.causa])||official.__nextCausa,
        equipe:(main&&main[COL.equipeDesl])||official.__nextEquipeDesl,
        official,main
      });
    }
  }else if(S.filters.parametro==='grupo'){
    for(const event of getFilteredGroupRecurrences()){
      const row=event.row,process=processLabelFromBase(row[COL.processo]);if(!isRankableProcess(process))continue;records.push({process,numero:row[COL.numero],cliente:row[COL.nCliente],dataFim:row.__dataFim,causa:row[COL.causa],equipe:row[COL.equipeDesl],row,main:row,group:event.group});
    }
  }else{
    const chain=build30DayChainGlobal(filteredBase.filter(isReincElegivel));
    for(const item of chain){
      if(item.classificacao!=='REINCIDENTE')continue;
      const row=item.row;
      const process=processLabelFromBase(row[COL.processo]);
      if(!isRankableProcess(process))continue;
      records.push({
        process,
        numero:row[COL.numero],cliente:row[COL.nCliente],
        dataFim:row.__dataFim,causa:row[COL.causa],
        equipe:row[COL.equipeDesl],row,main:row
      });
    }
  }
  const grouped=new Map();
  for(const record of records){
    if(!grouped.has(record.process))grouped.set(record.process,[]);
    grouped.get(record.process).push(record);
  }
  const processes=new Set([...incidenceGroups.keys(),...grouped.keys()]);
  const totalIncidences=incidenceUniverse.length;
  const totalReincidences=records.length;
  const items=[...processes].map(process=>{
    const rows=grouped.get(process)||[];
    const incidenceRows=incidenceGroups.get(process)||[];
    const totalProcessIncidences=incidenceRows.length;
    const recurrenceCount=rows.length;
    return {
      process,rows,incidenceRows,
      totalIncidences:totalProcessIncidences,
      recurrenceCount,
      pctReincidence:totalProcessIncidences?recurrenceCount/totalProcessIncidences*100:0,
      operationShare:totalIncidences?totalProcessIncidences/totalIncidences*100:0,
      recurrenceShare:totalReincidences?recurrenceCount/totalReincidences*100:0,
      count:recurrenceCount,
      pct:totalReincidences?recurrenceCount/totalReincidences*100:0
    };
  });
  return {records,total:totalReincidences,totalIncidences,totalReincidences,items:sortProcessRanking(items)};
}
let _processRankingDrillRows=[];
function openProcessRankingDetail(encodedProcess){
  const process=decodeURIComponent(encodedProcess);
  const analysis=computeProcessRanking(getFiltered().base);
  const item=analysis.items.find(entry=>entry.process===process);
  if(!item)return;
  _processRankingDrillRows=item.rows;
  document.getElementById('modalBox').classList.add('wide');
  document.getElementById('modalTitle').textContent=`${item.process} — análise operacional`;
  document.getElementById('modalBody').innerHTML=`
    <div class="behavior-kpis" style="margin-bottom:10px">
      <div class="behavior-kpi"><div class="k">Total de incidências</div><div class="v">${fmtNum(item.totalIncidences)}</div></div>
      <div class="behavior-kpi orange"><div class="k">Total de reincidências</div><div class="v">${fmtNum(item.recurrenceCount)}</div></div>
      <div class="behavior-kpi"><div class="k">% Reincidência</div><div class="v">${fmtPct(item.pctReincidence)}</div></div>
      <div class="behavior-kpi"><div class="k">Participação na operação</div><div class="v">${fmtPct(item.operationShare)}</div></div>
    </div>
    <div class="tag-note">Reincidências que formam o numerador deste processo. O denominador considera as incidências elegíveis da base central, respeitando os filtros aplicados.</div>
    <div class="table-scroll compact installation-detail-wrap">
      <table class="installation-detail-table"><thead><tr><th>Processo</th><th>Número</th><th>Nº Cliente</th><th>Data Fim</th><th>Equipe</th><th>Causa</th><th>Base completa</th></tr></thead>
      <tbody>${item.rows.length?item.rows.map((record,index)=>`<tr>
        <td>${esc(record.process)}</td>
        <td><button class="table-link" onclick="openProcessRankingRecord(${index})">${esc(formatNumero(record.numero))}</button></td>
        <td>${esc(record.cliente||'—')}</td><td>${fmtDateTime(record.dataFim)}</td>
        <td>${esc(record.equipe||'—')}</td><td>${esc(record.causa||'—')}</td>
        <td><button class="table-link" onclick="openProcessRankingRecord(${index})">Abrir →</button></td>
      </tr>`).join(''):`<tr><td colspan="7" style="padding:28px">Nenhum registro.</td></tr>`}</tbody></table>
    </div>`;
  document.getElementById('modalBg').classList.add('show');
}
function openProcessRankingRecord(index){
  const record=_processRankingDrillRows[index];
  if(!record)return;
  const main=record.main||record.row||null;
  if(main&&main[COL.numero]!=null){openRowModal(main[COL.numero]);return}
  const source=record.official||record.row||{};
  document.getElementById('modalBox').classList.remove('wide');
  document.getElementById('modalTitle').textContent='Reincidência '+formatNumero(record.numero);
  document.getElementById('modalBody').innerHTML=Object.keys(source).filter(key=>!key.startsWith('__')).map(key=>`<div class="mfield"><div class="k">${esc(key)}</div><div class="v">${esc(source[key]??'—')}</div></div>`).join('');
  document.getElementById('modalBg').classList.add('show');
}
function openAllProcessRanking(){
  const analysis=computeProcessRanking(getFiltered().base);
  document.getElementById('modalBox').classList.add('wide');
  document.getElementById('modalTitle').textContent='Ranking completo de Reincidência por Processo';
  document.getElementById('modalBody').innerHTML=`
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-bottom:10px">
      <button type="button" class="gc-export-changes" onclick="exportDashboardMonthlyDrill()">Baixar tabela</button>
    </div>
    <div class="tag-note">Ordenação atual: <b>${esc(processSortConfig().label)}</b>. Selecione um processo para abrir os indicadores e os registros correspondentes.</div>
    <div class="table-scroll compact"><table><thead><tr><th>Posição</th><th>Processo</th><th>Incidências</th><th>Reincidências</th><th>% Reincidência</th><th>Participação na operação</th><th>Detalhamento</th></tr></thead><tbody>
    ${analysis.items.map((item,index)=>`<tr><td>${index+1}º</td><td>${esc(item.process)}</td><td>${fmtNum(item.totalIncidences)}</td><td>${fmtNum(item.recurrenceCount)}</td><td>${fmtPct(item.pctReincidence)}</td><td>${fmtPct(item.operationShare)}</td><td><button class="table-link" onclick="openProcessRankingDetail('${encodeURIComponent(item.process).replace(/'/g,'%27')}')">Abrir base →</button></td></tr>`).join('')||'<tr><td colspan="7">Sem processos no filtro atual.</td></tr>'}
    </tbody></table></div>`;
  document.getElementById('modalBg').classList.add('show');
}

function matchesNonPeriodBase(r){
  const f=S.filters;
  if(f.equipes.size && !f.equipes.has(String(r[COL.equipeDesl]||'').trim())) return false;
  if(f.causas.size && !f.causas.has(r[COL.causa])) return false;
  if(f.processos.size && !f.processos.has(r[COL.processo])) return false;
  if(f.clienteSearch && !String(r[COL.nCliente]||'').toLowerCase().includes(f.clienteSearch.toLowerCase())) return false;
  if(f.cliAf3minMin!=null || f.cliAf3minMax!=null){
    const v=Number(r[COL.cliAf3min]); if(isNaN(v)) return false;
    if(f.cliAf3minMin!=null && v<f.cliAf3minMin) return false;
    if(f.cliAf3minMax!=null && v>f.cliAf3minMax) return false;
  }
  return true;
}
function matchesNonPeriodReinc(r){
  const f=S.filters;
  if(isAtendimentoRemoto(r,COL2.causa)) return false;
  if(f.equipes.size && !f.equipes.has(centralGeneratorTeam(r))) return false;
  if(f.causas.size && !f.causas.has(r[COL2.causa])) return false;
  if(f.processos.size && !f.processos.has(centralReincidenceProcess(r))) return false;
  if(f.clienteSearch && !String(r[COL2.nCliente]||'').toLowerCase().includes(f.clienteSearch.toLowerCase())) return false;
  if(f.cliAf3minMin!=null || f.cliAf3minMax!=null){
    const v=Number(r.__cliAf3min); if(isNaN(v)) return false;
    if(f.cliAf3minMin!=null && v<f.cliAf3minMin) return false;
    if(f.cliAf3minMax!=null && v>f.cliAf3minMax) return false;
  }
  return true;
}
function annualComparisonReference(){
  const now=new Date();
  let year=now.getFullYear();
  if(S.filters.dateTo) year=S.filters.dateTo.getFullYear();
  else if(S.filters.dateFrom) year=S.filters.dateFrom.getFullYear();
  else if(S.filters.anos.size) year=Math.max(...S.filters.anos);
  let endMonth=(year===now.getFullYear()) ? now.getMonth()+1 : 12;
  if(S.filters.dateTo && S.filters.dateTo.getFullYear()===year) endMonth=S.filters.dateTo.getMonth()+1;
  else if(S.filters.meses.size) endMonth=Math.max(...S.filters.meses);
  return {year,endMonth:Math.max(1,Math.min(12,endMonth))};
}
function computeAnnualComparison(){
  const ref=annualComparisonReference();
  const key=filterCacheKey()+'|annual:'+ref.year+'-'+ref.endMonth+'|p:'+S.baseCompleta.length+'|r:'+S.baseReincidencia.length;
  if(_annualCompareCache.has(key)) return _annualCompareCache.get(key);
  const calculate=(year)=>{
    const periodBase=S.baseCompleta.filter(r=>r.__ano===year && r.__mes>=1 && r.__mes<=ref.endMonth && matchesNonPeriodBase(r));
    const incidencias=periodBase.filter(isIndicatorRow).length;
    let reincidencias=0;
    if(isConnectionBasedIndicator()){
      reincidencias=S.baseReincidencia.filter(r=>r.__ano===year && r.__mes>=1 && r.__mes<=ref.endMonth && matchesNonPeriodReinc(r)).length;
    }else if(S.filters.parametro==='grupo'){
      reincidencias=allGroupRecurrenceEvents().filter(event=>{const r=event.row;return r.__ano===year&&r.__mes>=1&&r.__mes<=ref.endMonth&&matchesNonPeriodBase(r)}).length;
    }else{
      const chain=build30DayChainGlobal(periodBase.filter(isReincElegivel));
      reincidencias=chain.reduce((n,item)=>n+(item.classificacao==='REINCIDENTE'?1:0),0);
    }
    return {year,incidencias,reincidencias,pct:incidencias?reincidencias/incidencias*100:0};
  };
  const current=calculate(ref.year), previous=calculate(ref.year-1);
  const result={year:ref.year,endMonth:ref.endMonth,current,previous,deltaPP:current.pct-previous.pct};
  _annualCompareCache.set(key,result);
  while(_annualCompareCache.size>6) _annualCompareCache.delete(_annualCompareCache.keys().next().value);
  return result;
}

/* Plugin leve pra mostrar o valor em cima de cada coluna/ponto do gráfico do dashboard */
const dashboardDataLabelsPlugin = {
  id: 'dashboardDataLabels',
  afterDatasetsDraw(chart){
    const ctx = chart.ctx;
    chart.data.datasets.forEach((dataset, i)=>{
      const meta = chart.getDatasetMeta(i);
      if(meta.hidden) return;
      ctx.save();
      ctx.font = "700 15px Inter, sans-serif";
      ctx.textAlign = 'center';
      meta.data.forEach((element, index)=>{
        const value = dataset.data[index];
        if(value==null) return;
        if(dataset.type==='line'){
          ctx.fillStyle = '#046b45';
          ctx.fillText(Number(value).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+'%', element.x, element.y - 12);
        } else {
          ctx.fillStyle = '#4c5a54';
          ctx.fillText(fmtNum(value), element.x, element.y - 8);
        }
      });
      ctx.restore();
    });
  }
};
const turnoDataLabelsPlugin = {
  id:'turnoDataLabels',
  afterDatasetsDraw(chart){
    const ctx=chart.ctx;
    const chartArea=chart.chartArea;
    const monthCount=Math.max(1,chart.data.labels?.length||1);
    const groupWidth=chartArea?chartArea.width/monthCount:60;
    const fontSize=groupWidth<58?10.5:groupWidth<78?11.5:12.5;
    const stagger=[30,15,0];
    chart.data.datasets.forEach((dataset,i)=>{
      const meta=chart.getDatasetMeta(i);
      if(meta.hidden) return;
      ctx.save();ctx.font=`700 ${fontSize}px Inter, sans-serif`;ctx.textAlign='center';ctx.fillStyle='#3f4d47';
      meta.data.forEach((element,index)=>{
        const value=Number(dataset.data[index]||0);
        if(value>0){
          const minY=(chartArea?.top||0)+fontSize;
          const labelY=Math.max(minY,element.y-4-(stagger[i]||0));
          ctx.fillText(fmtPct(value),element.x,labelY);
        }
      });
      ctx.restore();
    });
  }
};

let _dashboardCausaRankingFull = null;
function openCausaRankingModal(){
  if(!_dashboardCausaRankingFull){ return; }
  const { lista, total } = _dashboardCausaRankingFull;
  document.getElementById('modalBox').classList.add('wide');
  document.getElementById('modalTitle').textContent = 'Causas mais reincidentes';
  document.getElementById('modalBody').innerHTML = `
    <div class="table-scroll compact">
      <table><thead><tr><th>#</th><th>Causa</th><th class="num">Quantidade</th><th class="num">% Participação</th></tr></thead>
      <tbody>${lista.length ? lista.map(([causa,q],i)=>`
        <tr><td class="num">${i+1}</td><td>${esc(causa)}</td><td class="num">${fmtNum(q)}</td><td class="num">${fmtPct(q/total*100)}</td></tr>
      `).join('') : `<tr><td colspan="4" style="text-align:center;padding:30px;color:var(--ink-faint)">Sem dados no filtro atual</td></tr>`}</tbody>
      </table>
    </div>
  `;
  document.getElementById('modalBg').classList.add('show');
}

const DASHBOARD_COMMENTS_KEY='ReincidenciaPlataformaComentariosV1';
const ACTION_STATUSES=['Não iniciado','Em andamento','Concluído','Recorrente'];
function normalizeActionStatus(v){ return ACTION_STATUSES.includes(v)?v:'Não iniciado'; }
function actionStatusClass(v){ return v==='Em andamento'?'andamento':v==='Concluído'?'concluido':v==='Recorrente'?'recorrente':''; }
function getDashboardComments(){
  try{
    const v=JSON.parse(localStorage.getItem(DASHBOARD_COMMENTS_KEY)||'[]');
    return Array.isArray(v)?v.map(item=>Object.assign({},item,{status:normalizeActionStatus(item.status)})):[];
  }catch(_){ return []; }
}
function saveDashboardComment(){
  const input=document.getElementById('dashboardCommentInput');
  const textValue=input?input.value.trim():'';
  const statusInput=document.getElementById('dashboardActionStatus');
  const status=normalizeActionStatus(statusInput?statusInput.value:'Não iniciado');
  if(!textValue){ alert('Digite uma ação antes de salvar.'); return; }
  const comments=getDashboardComments();
  comments.unshift({text:textValue,status,createdAt:new Date().toISOString(),filter:activeFilterSummaryText()||'Sem filtros adicionais'});
  try{ localStorage.setItem(DASHBOARD_COMMENTS_KEY,JSON.stringify(comments.slice(0,30))); }
  catch(_){ alert('Não foi possível salvar a ação neste navegador.'); return; }
  delete S.renderKeys.dashboard;
  rerenderActiveTab(true);
  setTimeout(()=>focusDashboardComments(),60);
}
function deleteDashboardComment(index){
  const comments=getDashboardComments();
  comments.splice(index,1);
  localStorage.setItem(DASHBOARD_COMMENTS_KEY,JSON.stringify(comments));
  delete S.renderKeys.dashboard;
  rerenderActiveTab(true);
}
function updateDashboardActionStatus(index,value){
  const comments=getDashboardComments();
  if(!comments[index]) return;
  comments[index].status=normalizeActionStatus(value);
  localStorage.setItem(DASHBOARD_COMMENTS_KEY,JSON.stringify(comments));
  delete S.renderKeys.dashboard;
  rerenderActiveTab(true);
}
function focusDashboardComments(){
  const el=document.getElementById('dashboardCommentInput');
  if(el){ el.scrollIntoView({behavior:'smooth',block:'center'}); setTimeout(()=>el.focus(),250); }
}
function fmtCommentDate(v){
  const d=new Date(v); if(isNaN(d)) return '';
  return d.toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
}

const EXECUTIVE_TARGET_KEY='ReincidenciaPlataformaMetaExecutivaV1';
const EXECUTIVE_HIDDEN_KEY='ReincidenciaPlataformaResumoExecutivoOcultoV1';
function executiveSummaryHidden(){
  try{return localStorage.getItem(EXECUTIVE_HIDDEN_KEY)==='1'}catch(_){return false}
}
function executiveTargetValue(defaultValue){
  try{
    const raw=localStorage.getItem(EXECUTIVE_TARGET_KEY);
    const saved=raw===null?NaN:Number(raw);
    if(Number.isFinite(saved)&&saved>=0&&saved<=100)return saved;
  }catch(_){}
  return Math.max(0,Number(defaultValue)||0);
}
function saveExecutiveTarget(value){
  const raw=String(value??'').trim();
  if(!raw){
    try{localStorage.removeItem(EXECUTIVE_TARGET_KEY)}catch(_){}
    renderDashboard();
    return;
  }
  const parsed=Number(raw.replace(',','.'));
  if(!Number.isFinite(parsed)||parsed<0||parsed>100){
    alert('Informe uma meta entre 0 e 100%.');
    renderDashboard();
    return;
  }
  try{localStorage.setItem(EXECUTIVE_TARGET_KEY,String(parsed))}catch(_){}
  renderDashboard();
}
function toggleExecutiveSummary(){
  const summary=document.getElementById('executiveSummary');
  if(!summary)return;
  const hidden=!summary.classList.contains('is-hidden');
  summary.classList.toggle('is-hidden',hidden);
  try{localStorage.setItem(EXECUTIVE_HIDDEN_KEY,hidden?'1':'0')}catch(_){}
  const button=document.getElementById('executiveSummaryToggle');
  if(button)button.innerHTML=`<span>⌃</span>${hidden?'Exibir resumo':'Ocultar resumo'}`;
  requestAnimationFrame(()=>{fitDashboardToViewport();refreshChartsHighQuality()});
}
function executiveSparklineSvg(values){
  const clean=(values||[]).map(Number).filter(Number.isFinite).slice(-12);
  if(!clean.length)return '<svg class="executive-sparkline" viewBox="0 0 110 34" aria-label="Sem histórico mensal"><path class="line" d="M3 28 L107 28" opacity=".25"/></svg>';
  const min=Math.min(...clean),max=Math.max(...clean),range=Math.max(.1,max-min);
  const points=clean.map((value,index)=>{
    const x=clean.length===1?55:3+(104*index/(clean.length-1));
    const y=29-24*((value-min)/range);
    return [Number(x.toFixed(1)),Number(y.toFixed(1))];
  });
  const line=points.map(point=>point.join(',')).join(' ');
  const area=`3,31 ${line} 107,31`;
  const last=points[points.length-1];
  return `<svg class="executive-sparkline" viewBox="0 0 110 34" role="img" aria-label="Evolução dos últimos ${clean.length} meses"><polygon class="area" points="${area}"></polygon><polyline class="line" points="${line}"></polyline><circle class="dot" cx="${last[0]}" cy="${last[1]}" r="3"></circle></svg>`;
}
function executivePriorityScore(rate,reincidences,volume,totalReincidences,totalIncidences,target){
  const rateIndex=target>0?Number(rate||0)/target:(rate>0?1:0);
  const impact=Math.sqrt(Math.max(0,Number(reincidences||0))/Math.max(1,totalReincidences));
  const operation=Math.sqrt(Math.max(0,Number(volume||0))/Math.max(1,totalIncidences));
  return rateIndex*55+impact*30+operation*15;
}
function strongestExecutiveCandidate(items){
  return (items||[]).filter(Boolean).sort((a,b)=>b.score-a.score||b.reincidences-a.reincidences||String(a.name).localeCompare(String(b.name),'pt-BR'))[0]||null;
}
function computeExecutivePriorities({rankingClientes,teamRanking,turnoDash,totalReincidences,totalIncidences,target}){
  const minRepresentative=Math.max(20,Math.ceil(totalIncidences*.001));
  const topClient=rankingClientes[0]||null;
  const client=topClient?{
    type:'cliente',typeLabel:'Cliente',name:topClient.cliente,value:`${fmtNum(topClient.reincidencias)} reinc.`,
    detail:`${fmtPct(topClient.pctReincidencia)} das visitas · causa principal: ${topClient.principalCausa||'não identificada'}`,
    reincidences:topClient.reincidencias,volume:topClient.totalIncidencias,rate:topClient.pctReincidencia,
    score:executivePriorityScore(topClient.pctReincidencia,topClient.reincidencias,topClient.totalIncidencias,totalReincidences,totalIncidences,target)
  }:null;

  let representativeTeams=teamRanking.filter(item=>item.totalAtendimentos>=minRepresentative&&Number(item.daysWorked||0)>=2);
  if(!representativeTeams.length)representativeTeams=teamRanking.filter(item=>item.totalAtendimentos>0);
  const topTeam=representativeTeams[0]||null;
  const team=topTeam?{
    type:'equipe',typeLabel:'Equipe',name:topTeam.equipe,value:fmtPct(topTeam.pctReincidencia),
    detail:`${fmtNum(topTeam.reincidenciasGeradas)} reinc. em ${fmtNum(topTeam.totalAtendimentos)} atend. · ${fmtNum(topTeam.daysWorked||0)} dias trabalhados`,
    reincidences:topTeam.reincidenciasGeradas,volume:topTeam.totalAtendimentos,rate:topTeam.pctReincidencia,
    score:executivePriorityScore(topTeam.pctReincidencia,topTeam.reincidenciasGeradas,topTeam.totalAtendimentos,totalReincidences,totalIncidences,target)
  }:null;

  const turn=strongestExecutiveCandidate(['Turno A','Turno B','Turno C'].map(name=>{
    const reincidences=turnoDash.totals.get(name)||0,volume=turnoDash.incidentTotals.get(name)||0;
    if(!volume)return null;
    const rate=reincidences/volume*100;
    return {type:'turno',typeLabel:'Turno',name,value:fmtPct(rate),detail:`${fmtNum(reincidences)} reinc. em ${fmtNum(volume)} incidências do turno`,reincidences,volume,rate,score:executivePriorityScore(rate,reincidences,volume,totalReincidences,totalIncidences,target)};
  }));
  return [client,team,turn];
}
function executivePriorityCardHtml(item,index){
  if(!item)return `<div class="executive-priority p${index+1}" aria-disabled="true"><div class="executive-priority-head"><span class="executive-priority-rank">P${index+1}</span><span class="executive-priority-type">Sem dados</span></div><div class="executive-priority-name">Sem prioridade calculável</div><div class="executive-priority-detail">Aplique um período com dados para gerar a sinalização.</div></div>`;
  const encoded=encodeURIComponent(String(item.name)).replace(/'/g,'%27');
  return `<button class="executive-priority p${index+1}" onclick="openExecutivePriority('${item.type}','${encoded}')" title="Abrir detalhamento de ${esc(item.name)}"><span class="executive-priority-head"><span class="executive-priority-rank">P${index+1}</span><span class="executive-priority-type">${esc(item.typeLabel)}</span></span><span class="executive-priority-name">${esc(item.name)}</span><span class="executive-priority-value">${esc(item.value)}</span><span class="executive-priority-detail">${esc(item.detail)}</span></button>`;
}
function executiveSummaryHtml(data){
  const hidden=executiveSummaryHidden();
  const statusClass=data.status==='attention'?'attention':data.status==='critical'?'critical':'';
  const deltaClass=data.deltaPP==null?'neutral':data.deltaPP>0?'bad':'';
  const deltaText=data.deltaPP==null?'Sem comparação mensal':`${data.deltaPP>0?'▲':'▼'} ${fmtPct(Math.abs(data.deltaPP)).replace('%',' pp')} vs. mês anterior`;
  const priorityItems=[0,1,2].map(index=>executivePriorityCardHtml(data.priorities[index],index)).join('');
  return `
    <section class="executive-summary ${hidden?'is-hidden':''}" id="executiveSummary">
      <div class="executive-summary-head">
        <div class="executive-summary-title"><i></i><span>PAINEL EXECUTIVO</span><span>·</span><b>REINCIDÊNCIA</b></div>
        <div class="executive-summary-context">${esc(data.context)}</div>
        <button class="executive-summary-toggle" id="executiveSummaryToggle" type="button" onclick="toggleExecutiveSummary()"><span>⌃</span>${hidden?'Exibir resumo':'Ocultar resumo'}</button>
      </div>
      <div class="executive-summary-body">
        <div class="executive-anchor">
          <div class="executive-anchor-top"><span class="executive-status ${statusClass}">${esc(data.statusLabel)}</span><label class="executive-target">Meta <input type="text" inputmode="decimal" value="${String(data.target.toFixed(1)).replace('.',',')}" aria-label="Meta de reincidência" title="Meta editável; o padrão é o percentual do ano anterior" onchange="saveExecutiveTarget(this.value)"> %</label></div>
          <div class="executive-anchor-main"><div class="executive-anchor-value">${String(data.pct.toFixed(1)).replace('.',',')}<small>%</small></div><div class="executive-anchor-label">Reincidência do período filtrado</div></div>
          <div class="executive-anchor-foot"><div class="executive-delta ${deltaClass}">${deltaText}</div>${executiveSparklineSvg(data.monthlyPcts)}</div>
        </div>
        <div class="executive-support">
          <div class="executive-kpi"><div class="executive-kpi-label"><i></i>Incidências</div><div class="executive-kpi-value">${fmtNum(data.totalIncidences)}</div><div class="executive-kpi-note">atendimentos no filtro</div></div>
          <div class="executive-kpi orange"><div class="executive-kpi-label"><i></i>Reincidências</div><div class="executive-kpi-value">${fmtNum(data.totalReincidences)}</div><div class="executive-kpi-note">retornos confirmados</div></div>
          <div class="executive-kpi blue"><div class="executive-kpi-label"><i></i>Clientes reincidentes</div><div class="executive-kpi-value">${fmtNum(data.recurrentClients)}</div><div class="executive-kpi-note">com ao menos um retorno</div></div>
          <div class="executive-kpi red"><div class="executive-kpi-label"><i></i>Equipes acima da média</div><div class="executive-kpi-value">${fmtNum(data.teamsAboveAverage)}</div><div class="executive-kpi-note">de ${fmtNum(data.eligibleTeams)} equipes elegíveis</div></div>
        </div>
        <div class="executive-priorities">
          <div class="executive-priority-title">Prioridades de atuação <span>ordenadas por criticidade</span></div>
          <div class="executive-priority-grid">${priorityItems}</div>
        </div>
      </div>
    </section>`;
}
function executiveRecurrenceRecords(){
  const {base}=getFiltered(),records=[];
  if(isConnectionBasedIndicator()){
    for(const official of getFilteredReincidenciaConexao()){
      const main=official.__nextMain||null;
      records.push({
        client:String((main&&main[COL.nCliente])||official[COL2.nCliente]||'').trim(),
        number:(main&&main[COL.numero])||official.__nextNumero||official[COL2.numeroRein],
        date:(main&&main.__dataFim)||official.__nextDataFim||official.__dataFim,
        team:centralGeneratorTeam(official),turn:normalizeTurno(official.__turnoHoraFim),
        process:centralReincidenceProcess(official),cause:official[COL2.causa],
        main,source:official
      });
    }
  }else if(S.filters.parametro==='grupo'){
    for(const event of getFilteredGroupRecurrences()){
      const row=event.row;records.push({client:String(row[COL.nCliente]||'').trim(),number:row[COL.numero],date:row.__dataFim,team:event.equipeGeradora||row[COL.equipeDesl],turn:normalizeTurno(row[COL.turnoHoraFim]),process:processLabelFromBase(row[COL.processo]),cause:row[COL.causa],group:event.group,main:row,source:row});
    }
  }else{
    const chain=build30DayChainGlobal(base.filter(isReincElegivel));
    for(const item of chain){
      if(item.classificacao!=='REINCIDENTE')continue;
      const row=item.row;
      records.push({client:String(row[COL.nCliente]||'').trim(),number:row[COL.numero],date:row.__dataFim,team:item.equipeGeradora||row[COL.equipeDesl],turn:normalizeTurno(row[COL.turnoHoraFim]),process:processLabelFromBase(row[COL.processo]),cause:row[COL.causa],main:row,source:row});
    }
  }
  return records;
}
let _executivePriorityDrillRows=[];
function openExecutivePriority(type,encodedValue){
  const value=decodeURIComponent(encodedValue);
  if(type==='cliente'){openClientTimeline(value);return}
  if(type==='equipe'){openEquipeDetail(value);return}
  if(type==='processo'){openProcessRankingDetail(encodeURIComponent(value));return}
  const records=executiveRecurrenceRecords().filter(record=>type==='turno'?record.turn===value:String(record.cause||'').trim()===value);
  _executivePriorityDrillRows=records;
  const label=type==='turno'?'Turno':'Causa';
  document.getElementById('modalBox').classList.add('wide');
  document.getElementById('modalTitle').textContent=`${label} ${value} — ${fmtNum(records.length)} reincidência(s)`;
  document.getElementById('modalBody').innerHTML=`
    <div class="tag-note">Registros que originaram a prioridade executiva, respeitando todos os filtros aplicados.</div>
    <div class="table-scroll compact"><table><thead><tr><th>Cliente</th><th>Incidência</th><th>Data Fim</th><th>Equipe geradora</th><th>Turno</th><th>Processo</th><th>Causa</th><th>Base completa</th></tr></thead><tbody>
      ${records.length?records.map((record,index)=>`<tr><td><button class="table-link" onclick="openClientTimeline('${esc(record.client)}')">${esc(record.client||'—')}</button></td><td>${esc(formatNumero(record.number))}</td><td>${fmtDateTime(record.date)}</td><td>${esc(record.team||'—')}</td><td>${esc(record.turn||'—')}</td><td>${esc(record.process||'—')}</td><td>${esc(record.cause||'—')}</td><td><button class="table-link" onclick="openExecutivePriorityRecord(${index})">Abrir →</button></td></tr>`).join(''):'<tr><td colspan="8" style="padding:28px;text-align:center">Nenhum registro no filtro atual.</td></tr>'}
    </tbody></table></div>`;
  document.getElementById('modalBg').classList.add('show');
}
function openExecutivePriorityRecord(index){
  const record=_executivePriorityDrillRows[index];if(!record)return;
  if(record.main&&record.main[COL.numero]!=null){openRowModal(record.main[COL.numero]);return}
  const source=record.source||{};
  document.getElementById('modalBox').classList.remove('wide');
  document.getElementById('modalTitle').textContent='Reincidência '+formatNumero(record.number);
  document.getElementById('modalBody').innerHTML=Object.keys(source).filter(key=>!key.startsWith('__')).map(key=>`<div class="mfield"><div class="k">${esc(key)}</div><div class="v">${esc(source[key]??'—')}</div></div>`).join('');
  document.getElementById('modalBg').classList.add('show');
}

let _dashboardMonthlyDrillRows=[];

function dashboardMonthlyDrillMainRow(row){
  return row?.__nextMain || row?.row || row || null;
}

function dashboardMonthlyDrillValue(row,col,fallback='—'){
  const main=dashboardMonthlyDrillMainRow(row);
  const value=main?.[col];
  return value==null||String(value).trim()===''?fallback:value;
}

function dashboardMonthlyGroupLabel(row){
  if(!['grupo','conexao_grupo'].includes(S.filters.parametro))return '—';

  const event=row?.__grupoEvento;
  if(event?.group){
    const cause=dashboardMonthlyDrillValue(row,COL.causa,'');
    return gcGroupCode(event.group,cause)||event.group||'—';
  }

  const cause=dashboardMonthlyDrillValue(row,COL.causa,'');
  const groups=[...causeGroups(cause)];
  if(!groups.length)return '—';
  return groups.map(g=>gcGroupCode(g,cause)||g).join(', ');
}

function openDashboardMonthlyRecord(index){
  const row=_dashboardMonthlyDrillRows[index];
  if(!row)return;

  const main=dashboardMonthlyDrillMainRow(row);
  const numero=main?.[COL.numero] ?? row?.[COL2.numeroRein] ?? row?.[COL2.numero];

  if(main && main[COL.numero]!=null){
    openRowModal(main[COL.numero]);
    return;
  }

  document.getElementById('modalBox').classList.remove('wide');
  document.getElementById('modalTitle').textContent='Incidência '+formatNumero(numero);
  document.getElementById('modalBody').innerHTML=Object.keys(row||{})
    .filter(key=>!key.startsWith('__'))
    .map(key=>`<div class="mfield"><div class="k">${esc(key)}</div><div class="v">${esc(row[key]??'—')}</div></div>`)
    .join('');
  document.getElementById('modalBg').classList.add('show');
}

let DASHBOARD_MONTHLY_DRILL_EXPORT_ROWS=[];
let DASHBOARD_MONTHLY_DRILL_EXPORT_NAME='';

function exportDashboardMonthlyDrill(){
  const rows=DASHBOARD_MONTHLY_DRILL_EXPORT_ROWS||[];
  if(!rows.length){
    alert('Não há registros para exportar nesta tabela.');
    return;
  }

  if(typeof XLSX!=='undefined'&&typeof exportRowsXlsx==='function'){
    exportRowsXlsx(
      rows,
      `${DASHBOARD_MONTHLY_DRILL_EXPORT_NAME||'evolucao_mensal'}_${stamp()}.xlsx`,
      'Registros'
    );
    return;
  }

  const headers=Object.keys(rows[0]||{});
  const escCsv=v=>{
    const s=String(v??'');
    return /[;"\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;
  };

  const csv='\ufeff'+[
    headers.map(escCsv).join(';'),
    ...rows.map(row=>headers.map(h=>escCsv(row[h])).join(';'))
  ].join('\r\n');

  const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download=`${DASHBOARD_MONTHLY_DRILL_EXPORT_NAME||'evolucao_mensal'}_${stamp()}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}

function openDashboardMonthlyBar(month,datasetType){
  if(!month)return;

  const isRecurrence=datasetType==='reincidencias'||datasetType===1;
  const isIncidence=datasetType==='incidencias'||datasetType===0;
  if(!isRecurrence&&!isIncidence)return;

  const rows=isRecurrence
    ? (month.recurrenceRows||[])
    : (month.indicatorRows||[]);

  _dashboardMonthlyDrillRows=rows;

  const tipo=isRecurrence?'Reincidências':'Incidências';
  const mesLabel=(MESES_NOMES[month.mes]||String(month.mes))+'/'+month.ano;

  DASHBOARD_MONTHLY_DRILL_EXPORT_NAME=
    `${isRecurrence?'reincidencias':'incidencias'}_${month.ano}_${String(month.mes).padStart(2,'0')}`;

  DASHBOARD_MONTHLY_DRILL_EXPORT_ROWS=rows.map(row=>{
    const main=dashboardMonthlyDrillMainRow(row);
    const cliente=main?.[COL.nCliente]??row?.[COL2.nCliente]??'—';
    const numero=main?.[COL.numero]??row?.[COL2.numeroRein]??row?.[COL2.numero]??'—';
    const dataFim=main?.__dataFim??row?.__dataFim??parseDateVal(main?.[COL.dataFim])??parseDateVal(row?.[COL2.dataFim]);
    const equipe=main?.[COL.equipeDesl]??row?.__nextEquipeDesl??'—';
    const processo=main?.[COL.processo]??row?.__nextProcesso??row?.[COL2.processo]??'—';
    const causa=main?.[COL.causa]??row?.__nextCausa??row?.[COL2.causa]??'—';

    const result={
      'Cliente':cliente,
      'Incidência':formatNumero(numero),
      'Data Fim':dataFim?fmtDateTime(dataFim):'—',
      'Equipe':equipe,
      'Processo':processo,
      'Causa':causa
    };

    if(['grupo','conexao_grupo'].includes(S.filters.parametro)){
      result['Grupo']=dashboardMonthlyGroupLabel(row);
    }
    return result;
  });

  const modalBox=document.getElementById('modalBox');
  const modalTitle=document.getElementById('modalTitle');
  const modalBody=document.getElementById('modalBody');
  if(!modalBox||!modalTitle||!modalBody)return;

  modalBox.classList.add('wide');
  modalTitle.textContent=`${tipo} — ${mesLabel} — ${fmtNum(rows.length)} registro(s)`;

  const groupColumn=['grupo','conexao_grupo'].includes(S.filters.parametro);

  modalBody.innerHTML=`
    <div class="dashboard-monthly-export-toolbar">
      <div>
        <b>${esc(tipo)} de ${esc(mesLabel)}</b>
        <span>${fmtNum(rows.length)} registro(s)</span>
      </div>
      <button
        type="button"
        id="dashboardMonthlyExportButton"
        class="gc-export-changes dashboard-monthly-export-button"
      >⬇ Exportar tabela</button>
    </div>

    <div class="tag-note">
      Registros que compõem exatamente a barra de <b>${esc(tipo)}</b> de
      <b>${esc(mesLabel)}</b>, respeitando os filtros atualmente aplicados.
    </div>

    <div class="table-scroll compact">
      <table>
        <thead>
          <tr>
            <th>Cliente</th>
            <th>Incidência</th>
            <th>Data Fim</th>
            <th>Equipe</th>
            <th>Processo</th>
            <th>Causa</th>
            ${groupColumn?'<th>Grupo</th>':''}
            <th>Detalhes</th>
          </tr>
        </thead>
        <tbody>
          ${rows.length?rows.map((row,index)=>{
            const main=dashboardMonthlyDrillMainRow(row);
            const cliente=main?.[COL.nCliente]??row?.[COL2.nCliente]??'—';
            const numero=main?.[COL.numero]??row?.[COL2.numeroRein]??row?.[COL2.numero]??'—';
            const dataFim=main?.__dataFim??row?.__dataFim??parseDateVal(main?.[COL.dataFim])??parseDateVal(row?.[COL2.dataFim]);
            const equipe=main?.[COL.equipeDesl]??row?.__nextEquipeDesl??'—';
            const processo=main?.[COL.processo]??row?.__nextProcesso??row?.[COL2.processo]??'—';
            const causa=main?.[COL.causa]??row?.__nextCausa??row?.[COL2.causa]??'—';

            return `<tr>
              <td><button class="table-link" onclick="openClientTimeline('${esc(String(cliente))}')">${esc(cliente)}</button></td>
              <td>${esc(formatNumero(numero))}</td>
              <td>${dataFim?fmtDateTime(dataFim):'—'}</td>
              <td>${esc(equipe)}</td>
              <td>${esc(processo)}</td>
              <td>${esc(causa)}</td>
              ${groupColumn?`<td>${esc(dashboardMonthlyGroupLabel(row))}</td>`:''}
              <td><button class="table-link" onclick="openDashboardMonthlyRecord(${index})">Abrir →</button></td>
            </tr>`;
          }).join(''):`<tr><td colspan="${groupColumn?8:7}" style="padding:28px;text-align:center">Nenhum registro nesta barra.</td></tr>`}
        </tbody>
      </table>
    </div>`;

  const exportButton=document.getElementById('dashboardMonthlyExportButton');
  if(exportButton){
    exportButton.onclick=exportDashboardMonthlyDrill;
  }

  document.getElementById('modalBg')?.classList.add('show');
}



let _dashboardRenderToken=0;
function dashboardMonthlyDatasetType(dataset){
  const label=normalizeHeaderKey(dataset?.label||'');
  if(label.includes('REINCID'))return 'reincidencias';
  if(label.includes('INCID'))return 'incidencias';
  return '';
}

function dashboardMonthlyBarType(dataset){
  const label=normalizeHeaderKey(dataset?.label||'');
  if(label.includes('REINCID'))return 'reincidencias';
  if(label.includes('INCID'))return 'incidencias';
  return '';
}

function buildDashboardMonthlyBarHotspots(chart){
  if(!chart?.canvas)return;

  const canvas=chart.canvas;
  const wrap=canvas.closest('.ppt-chart-wrap')||canvas.parentElement;
  if(!wrap)return;

  if(getComputedStyle(wrap).position==='static')wrap.style.position='relative';

  wrap.querySelectorAll('.dashboard-monthly-hotspots').forEach(el=>el.remove());

  const overlay=document.createElement('div');
  overlay.className='dashboard-monthly-hotspots';
  overlay.style.position='absolute';
  overlay.style.left=canvas.offsetLeft+'px';
  overlay.style.top=canvas.offsetTop+'px';
  overlay.style.width=canvas.clientWidth+'px';
  overlay.style.height=canvas.clientHeight+'px';
  overlay.style.pointerEvents='none';
  overlay.style.zIndex='8';

  const monthly=chart.__monthlyRows||[];

  for(let datasetIndex=0;datasetIndex<(chart.data?.datasets||[]).length;datasetIndex++){
    const dataset=chart.data.datasets[datasetIndex];
    const type=dashboardMonthlyBarType(dataset);
    if(!type)continue;

    const meta=chart.getDatasetMeta(datasetIndex);
    if(!meta||meta.hidden||meta.type!=='bar')continue;

    (meta.data||[]).forEach((element,index)=>{
      const month=monthly[index];
      if(!month||!element)return;

      const props=typeof element.getProps==='function'
        ? element.getProps(['x','y','base','width'],true)
        : element;

      const cx=Number(props.x);
      const rawTop=Math.min(Number(props.y),Number(props.base));
      const rawBottom=Math.max(Number(props.y),Number(props.base));
      const width=Math.max(8,Number(props.width||0));

      if(!Number.isFinite(cx)||!Number.isFinite(rawTop)||!Number.isFinite(rawBottom))return;

      // Hitbox exatamente alinhado à barra. Para barras muito pequenas,
      // aumenta somente na vertical, mantendo o centro/coluna corretos.
      const realHeight=Math.max(1,rawBottom-rawTop);
      const hitHeight=Math.max(14,realHeight);
      const top=realHeight>=14
        ? rawTop
        : Math.max(0,rawBottom-hitHeight);

      const btn=document.createElement('button');
      btn.type='button';
      btn.className=`dashboard-monthly-bar-hotspot ${type}`;
      btn.dataset.monthIndex=String(index);
      btn.dataset.barType=type;
      btn.title=`Abrir ${type==='reincidencias'?'reincidências':'incidências'} de ${(MESES_NOMES[month.mes]||month.mes)}/${month.ano}`;
      btn.setAttribute('aria-label',btn.title);

      Object.assign(btn.style,{
        position:'absolute',
        left:(cx-width/2)+'px',
        top:top+'px',
        width:width+'px',
        height:hitHeight+'px',
        border:'0',
        padding:'0',
        margin:'0',
        background:'transparent',
        cursor:'pointer',
        pointerEvents:'auto'
      });

      btn.onclick=(event)=>{
        event.preventDefault();
        event.stopPropagation();
        openDashboardMonthlyBar(month,type);
      };

      overlay.appendChild(btn);
    });
  }

  wrap.appendChild(overlay);

  if(!canvas.__dashboardHotspotResizeObserver && typeof ResizeObserver!=='undefined'){
    canvas.__dashboardHotspotResizeObserver=new ResizeObserver(()=>{
      if(chart?.canvas?.isConnected){
        requestAnimationFrame(()=>buildDashboardMonthlyBarHotspots(chart));
      }
    });
    canvas.__dashboardHotspotResizeObserver.observe(canvas);
  }
}

function dashboardMonthlyClickedBar(chart,event){
  if(!chart||!event)return null;

  const x=Number(event.x);
  const y=Number(event.y);
  if(!Number.isFinite(x)||!Number.isFinite(y))return null;

  // Verifica diretamente a geometria das duas séries de barras.
  // Isso evita que a linha de % "roube" o clique da barra de Reincidências.
  for(const datasetIndex of [0,1]){
    const meta=chart.getDatasetMeta(datasetIndex);
    if(!meta||meta.hidden)continue;

    for(let index=0;index<(meta.data||[]).length;index++){
      const element=meta.data[index];
      if(element&&typeof element.inRange==='function'&&element.inRange(x,y,true)){
        return {datasetIndex,index};
      }
    }
  }

  // Fallback Chart.js.
  const hits=chart.getElementsAtEventForMode(
    event.native||event,
    'nearest',
    {intersect:true},
    false
  )||[];

  const barHit=hits.find(hit=>hit.datasetIndex===0||hit.datasetIndex===1);
  return barHit||null;
}

function dashboardMonthlyExactHit(chart,nativeEvent){
  if(!chart||!nativeEvent||!window.Chart)return null;

  let pos;
  try{
    // API oficial do Chart.js: corrige escala CSS, DPR e transform do dashboard.
    pos=Chart.helpers.getRelativePosition(nativeEvent,chart);
  }catch(_){
    return null;
  }

  const x=Number(pos?.x),y=Number(pos?.y);
  if(!Number.isFinite(x)||!Number.isFinite(y))return null;

  const hits=[];

  for(let datasetIndex=0;datasetIndex<(chart.data?.datasets||[]).length;datasetIndex++){
    const dataset=chart.data.datasets[datasetIndex];
    const barType=dashboardMonthlyBarType(dataset);
    if(!barType)continue;

    const meta=chart.getDatasetMeta(datasetIndex);
    if(!meta||meta.hidden||meta.type!=='bar')continue;

    (meta.data||[]).forEach((element,index)=>{
      if(!element)return;

      const props=typeof element.getProps==='function'
        ? element.getProps(['x','y','base','width'],true)
        : element;

      const cx=Number(props.x);
      const top=Math.min(Number(props.y),Number(props.base));
      const bottom=Math.max(Number(props.y),Number(props.base));
      const half=Math.max(3,Number(props.width||0)/2);

      if(!Number.isFinite(cx)||!Number.isFinite(top)||!Number.isFinite(bottom))return;

      // A área horizontal fica EXATAMENTE presa à barra/mês.
      // Reincidências têm barras muito baixas; permitir clique também
      // sobre o número exibido logo acima da barra, sem avançar para
      // nenhuma coluna vizinha.
      const extraTop=barType==='reincidencias'?34:4;
      const extraBottom=barType==='reincidencias'?8:4;

      if(
        x>=cx-half &&
        x<=cx+half &&
        y>=top-extraTop &&
        y<=bottom+extraBottom
      ){
        hits.push({datasetIndex,index,barType,dx:Math.abs(x-cx)});
      }
    });
  }

  hits.sort((a,b)=>a.dx-b.dx);
  return hits[0]||null;
}

function wireDashboardMonthlyExactClick(chart){
  if(!chart?.canvas)return;

  const canvas=chart.canvas;

  if(canvas.__monthlyExactClick){
    canvas.removeEventListener('click',canvas.__monthlyExactClick);
    canvas.removeEventListener('mousemove',canvas.__monthlyExactMove);
  }

  const move=event=>{
    const hit=dashboardMonthlyExactHit(chart,event);
    canvas.style.cursor=hit?'pointer':'default';
  };

  const click=event=>{
    const hit=dashboardMonthlyExactHit(chart,event);
    if(!hit)return;

    const monthly=chart.__monthlyRows||[];
    const month=monthly[hit.index];
    if(!month)return;

    event.preventDefault();
    event.stopPropagation();
    openDashboardMonthlyBar(month,hit.barType);
  };

  canvas.__monthlyExactClick=click;
  canvas.__monthlyExactMove=move;
  canvas.addEventListener('click',click);
  canvas.addEventListener('mousemove',move);
}

function renderDashboard(){
  if(!S.baseCompleta.length) return;
  const renderToken=++_dashboardRenderToken;
  const {base, baseIndicador} = getFiltered();
  const rankingClientes = getClientRanking();
  const totalReincAcumulado = rankingClientes.reduce((a,c)=>a+c.reincidencias,0);
  const totalIncid = baseIndicador.length;
  const pctAcumulado = totalIncid ? (totalReincAcumulado/totalIncid*100) : 0;

  const monthly = computeMonthlyDashboard(base);
  const turnoDash = computeTurnoDashboard(base);
  const annualComparison = computeAnnualComparison();
  const installationAnalysis = computeInstallationTypeAnalysis(base);
  const maxInstallationCount = Math.max(1,...installationAnalysis.items.map(item=>item.count));
  let deltaPP = null;
  if(monthly.length>=2){
    deltaPP = monthly[monthly.length-1].pct - monthly[monthly.length-2].pct;
  }

  const causaCounts = new Map();
  if(isConnectionBasedIndicator()){
    for(const r of getFilteredReincidenciaConexao()){
      const c = r[COL2.causa];
      causaCounts.set(c, (causaCounts.get(c)||0)+1);
    }
  } else if(S.filters.parametro === 'grupo'){
    for(const event of getFilteredGroupRecurrences()){const c=event.row[COL.causa];causaCounts.set(c,(causaCounts.get(c)||0)+1)}
  } else {
    const eligible = base.filter(isReincElegivel);
    const chain = build30DayChainGlobal(eligible);
    chain.forEach(item=>{
      if(item.classificacao!=='REINCIDENTE') return;
      const c = item.row[COL.causa];
      causaCounts.set(c, (causaCounts.get(c)||0)+1);
    });
  }
  const causaRankingFull = [...causaCounts.entries()].sort((a,b)=>b[1]-a[1]);
  const totalReincCausas = causaRankingFull.reduce((a,c)=>a+c[1],0) || 1;
  const causaRanking = causaRankingFull.slice(0,6);
  const maxCausa = causaRanking.length ? causaRanking[0][1] : 1;
  _dashboardCausaRankingFull = { lista: causaRankingFull, total: totalReincCausas };

  const topClientes = rankingClientes.slice(0,5);
  const maxClienteReinc = topClientes.length ? topClientes[0].reincidencias : 1;
  const allTeamRanking = getEquipe30Ranking();
  const dashboardTeamRanking = applyTeamAnalysisControls(allTeamRanking);
  const dashboardTeamSort = teamSortConfig();
  const topEquipes = dashboardTeamRanking.slice(0,5);
  const maxEquipeMetric = topEquipes.length ? Math.max(0.01,...topEquipes.map(e=>teamMetricValue(e,dashboardTeamSort.metric))) : 1;
  const processAnalysis=computeProcessRanking(base);
  const dashboardProcessSort=processSortConfig();
  const topProcesses=processAnalysis.items.slice(0,6);
  const maxProcessMetric=topProcesses.length?Math.max(0.01,...topProcesses.map(item=>Number(item[dashboardProcessSort.metric]||0))):1;
  const executiveTarget=executiveTargetValue(annualComparison.previous.pct);
  const executiveStatus=pctAcumulado<=executiveTarget?'ok':pctAcumulado<=executiveTarget+1?'attention':'critical';
  const executiveStatusLabel=executiveStatus==='ok'?'DENTRO DA META':executiveStatus==='attention'?'ATENÇÃO À META':'FORA DA META';
  const eligibleTeams=allTeamRanking.filter(item=>item.totalAtendimentos>0);
  const averageTeamRate=eligibleTeams.length?eligibleTeams.reduce((sum,item)=>sum+item.pctReincidencia,0)/eligibleTeams.length:0;
  const teamsAboveAverage=eligibleTeams.filter(item=>item.pctReincidencia>averageTeamRate).length;
  const executivePriorities=computeExecutivePriorities({
    rankingClientes,teamRanking:allTeamRanking,turnoDash,
    totalReincidences:totalReincAcumulado,totalIncidences:totalIncid,target:executiveTarget
  });
  const executiveContext=`Indicador: ${recurrenceIndicatorLabel()} · ${activeFilterSummaryText()||'Todos os dados'}${S.processedAt?' · base de '+fmtCommentDate(S.processedAt).replace(',',''):''}`;
  const executiveData={
    context:executiveContext,status:executiveStatus,statusLabel:executiveStatusLabel,target:executiveTarget,
    pct:pctAcumulado,deltaPP,monthlyPcts:monthly.slice(-12).map(item=>item.pct),
    totalIncidences:totalIncid,totalReincidences:totalReincAcumulado,
    recurrentClients:rankingClientes.filter(item=>item.reincidencias>0).length,
    teamsAboveAverage,eligibleTeams:eligibleTeams.length,priorities:executivePriorities
  };

  const el = document.getElementById('panel-dashboard');
  el.innerHTML = `
    ${usandoConexaoSemBase() ? `<div class="tag-note" style="background:var(--danger-bg);color:var(--danger)">⚠ Parâmetro em "Reincidência Conexão", mas nenhuma base de reincidência foi carregada. Vá em Importar base e envie a planilha de reincidência, ou troque o Parâmetro para "Geral".</div>` : ''}
    ${executiveSummaryHtml(executiveData)}
    <div class="dashboard-ppt-scroll">
      <section class="dashboard-ppt" id="dashboardPptPage">
        <header class="ppt-head">
          <div class="ppt-title-mark"></div>
          <div class="ppt-title"><h2>Acompanhamento de Reincidência</h2><p>Visão executiva · Polo São Gonçalo · ${esc(recurrenceIndicatorLabel())} · ${esc(activeFilterSummaryText()||'Todos os dados')}</p></div>
        </header>
        <div class="ppt-body">
          <aside class="ppt-left">
            <div class="ppt-card ppt-kpi"><div class="label">Total incidências</div><div class="value">${fmtNum(totalIncid)}</div></div>
            <div class="ppt-card ppt-kpi"><div class="label">Total reincidências</div><div class="value orange">${fmtNum(totalReincAcumulado)}</div></div>
            <div class="ppt-card ppt-kpi"><div class="label">% reincidência</div><div class="value green">${fmtPct(pctAcumulado)}</div>${deltaPP!=null?`<div class="delta">${deltaPP>=0?'▲':'▼'} ${fmtPct(Math.abs(deltaPP)).replace('%',' pp')} vs. mês anterior</div>`:''}</div>
            <div class="ppt-card ppt-year-card"><div class="label">Comparativo anual · Jan–${esc((MESES_NOMES[annualComparison.endMonth]||'').slice(0,3))}</div><div class="ppt-year-values"><span>${annualComparison.current.year}<b>${fmtPct(annualComparison.current.pct)}</b></span><span>${annualComparison.previous.year}<b>${fmtPct(annualComparison.previous.pct)}</b></span></div><div class="ppt-year-delta">${annualComparison.deltaPP>=0?'▲':'▼'} ${fmtPct(Math.abs(annualComparison.deltaPP)).replace('%',' pp')} no período equivalente</div></div>
            <div class="ppt-card ppt-causes" onclick="openCausaRankingModal()" style="cursor:pointer">
              <div class="ppt-card-title">Causas mais reincidentes</div>
              ${causaRanking.length?causaRanking.map(([causa,q])=>`<div class="ppt-cause"><div class="ppt-cause-row"><span title="${esc(causa)}">${esc(causa)}</span><b>${fmtPct(q/totalReincCausas*100)}</b></div><div class="ppt-track"><i style="width:${(q/maxCausa*100).toFixed(0)}%"></i></div></div>`).join(''):'<div class="ppt-no-comment">Sem dados no filtro atual</div>'}
            </div>
          </aside>

          <main class="ppt-center">
            <div class="ppt-card ppt-main-chart"><div class="ppt-card-title">Evolução mensal <span style="font-size:9px;font-weight:600;color:var(--ink-faint);margin-left:6px">clique nas barras para ver os casos</span></div><div class="ppt-chart-wrap"><canvas id="chartDashboardMensal"></canvas></div></div>
            <div class="ppt-rank-grid">
              <div class="ppt-card ppt-rank"><div class="ppt-card-title">Top 5 clientes mais reincidentes</div>${topClientes.length?topClientes.map(c=>`<div class="rank-line" style="cursor:pointer" onclick="openClientTimeline('${esc(c.cliente)}')"><span class="k">${esc(c.cliente)}</span><b>${fmtNum(c.reincidencias)} · ${fmtPct(c.pctReincidencia)}</b></div><div class="rank-bar"><i style="width:${(c.reincidencias/maxClienteReinc*100).toFixed(0)}%"></i></div>`).join(''):'<div class="ppt-no-comment">Sem dados</div>'}</div>
              <div class="ppt-card ppt-rank ppt-team-card">
                <div class="ppt-team-card-head"><div class="ppt-card-title">Ranking de equipes</div><span class="ppt-team-eligible">${fmtNum(dashboardTeamRanking.length)} elegíveis</span></div>
                ${dashboardTeamControlsHtml()}
                ${topEquipes.length?topEquipes.map(e=>`<div class="rank-line" style="cursor:pointer" onclick="openEquipeDetail('${esc(e.equipe)}')"><span class="k">${esc(e.equipe)}</span><b>${fmtNum(e.totalAtendimentos)} inc. · ${fmtNum(e.reincidenciasGeradas)} reinc. · ${fmtPct(e.pctReincidencia)} · ${fmtNum(e.daysWorked||0)}d</b></div><div class="rank-bar"><i style="width:${(teamMetricValue(e,dashboardTeamSort.metric)/maxEquipeMetric*100).toFixed(0)}%"></i></div>`).join(''):'<div class="ppt-no-comment">Nenhuma equipe atende aos critérios.</div>'}
              </div>
            </div>
            <div class="ppt-lower-grid">
              <div class="ppt-card ppt-turn-chart"><div class="ppt-card-title">Reincidência por turno — evolução mensal (%)</div><div class="ppt-chart-wrap"><canvas id="chartDashboardTurno"></canvas></div></div>
              <div class="ppt-card ppt-installation">
                <div class="ppt-installation-head">
                  <div><div class="ppt-card-title">Reincidências por tipo de instalação</div><div class="ppt-installation-sub">Quantidade e percentual · clique para abrir os casos</div></div>
                  <span class="ppt-installation-total">${fmtNum(installationAnalysis.total)} analisadas</span>
                </div>
                <div class="ppt-installation-rows">
                  ${installationAnalysis.items.map(item=>`
                    <button class="ppt-installation-row" onclick="openInstallationTypeDetail('${item.code}')" title="Abrir ${esc(item.label)}">
                      <span class="ppt-installation-label">${esc(item.label)}</span>
                      <span class="ppt-installation-track"><i style="width:${(item.count/maxInstallationCount*100).toFixed(1)}%;background:${item.color}"></i></span>
                      <strong>${fmtPct(item.pct)} · ${fmtNum(item.count)}</strong>
                    </button>`).join('')}
                </div>
              </div>
            </div>
          </main>

          <aside class="ppt-right">
            ${[['Turno A','a'],['Turno B','b'],['Turno C','c']].map(([turno,cls])=>{const qtd=turnoDash.totals.get(turno)||0,totalTurno=turnoDash.incidentTotals.get(turno)||0;return `<div class="ppt-card ppt-turn-card ${cls}"><div class="label">${turno}</div><div class="rate">${fmtPct(totalTurno?qtd/totalTurno*100:0)}</div><div class="detail">${fmtNum(qtd)} reincidências de ${fmtNum(totalTurno)} incidências</div></div>`;}).join('')}
            <div class="ppt-card ppt-process-ranking">
              <div class="ppt-process-head">
                <div class="ppt-card-title">Reincidência por Processo</div>
                <select class="ppt-process-sort" aria-label="Ordenar processos por" title="Ordenar processos por" onchange="setDashboardProcessSort(this.value)">
                  <option value="incidents_desc" ${S.processUI?.sort==='incidents_desc'?'selected':''}>Maior volume de incidências</option>
                  <option value="reinc_desc" ${(!S.processUI?.sort||S.processUI.sort==='reinc_desc')?'selected':''}>Maior quantidade de reincidências</option>
                  <option value="pct_desc" ${S.processUI?.sort==='pct_desc'?'selected':''}>Maior percentual de reincidência</option>
                </select>
              </div>
              ${topProcesses.length?topProcesses.map(item=>`
                <button class="ppt-process-row" onclick="openProcessRankingDetail('${encodeURIComponent(item.process).replace(/'/g,'%27')}')" title="${esc(item.process)}&#10;Total de incidências: ${fmtNum(item.totalIncidences)}&#10;Total de reincidências: ${fmtNum(item.recurrenceCount)}&#10;% Reincidência: ${fmtPct(item.pctReincidence)}&#10;Participação na operação: ${fmtPct(item.operationShare)}">
                  <span class="ppt-process-row-head"><span class="ppt-process-label">${esc(item.process)}</span><strong>${dashboardProcessSort.metric==='pctReincidence'?fmtPct(item.pctReincidence):fmtNum(item[dashboardProcessSort.metric])}</strong></span>
                  <span class="ppt-process-meta">${fmtNum(item.totalIncidences)} inc. · ${fmtNum(item.recurrenceCount)} reinc. · ${fmtPct(item.pctReincidence)} · ${fmtPct(item.operationShare)} da operação</span>
                  <span class="ppt-process-track"><i style="width:${(Number(item[dashboardProcessSort.metric]||0)/maxProcessMetric*100).toFixed(1)}%"></i></span>
                </button>`).join(''):'<div class="ppt-no-comment">Sem processos no filtro atual.</div>'}
              ${processAnalysis.items.length>6?'<button class="table-link" style="margin-top:auto;text-align:right" onclick="openAllProcessRanking()">Ver todos os processos →</button>':''}
            </div>
          </aside>
        </div>
      </section>
    </div>
  `;

  wireDashboardTeamControls();
  document.querySelectorAll('.dashboard-monthly-hotspots').forEach(el=>el.remove());
  destroyChart('chartDashboardMensal');
  const ctx = document.getElementById('chartDashboardMensal');
  if(ctx){
    const buildChart = ()=>{
      if(renderToken!==_dashboardRenderToken || !ctx.isConnected) return;
      try{
        if(!monthly.length) throw new Error('sem-dados');
        S.charts.chartDashboardMensal = new Chart(ctx, {
          type:'bar',
          data: {
            labels: monthly.map(m=>(MESES_NOMES[m.mes]||'?').slice(0,3)+'/'+String(m.ano).slice(2)),
            datasets: [
              {type:'bar', label:'Incidências', data:monthly.map(m=>m.indicador), backgroundColor:'#cfe3d9', yAxisID:'y', order:2, borderRadius:3},
              {type:'bar', label:'Reincidências', data:monthly.map(m=>m.reincidencias), backgroundColor:'#d97a29', yAxisID:'y', order:2, borderRadius:3},
              {type:'line', label:'% Reincidência', data:monthly.map(m=>Number((m.pct||0).toFixed(1))), borderColor:'#046b45', backgroundColor:'#046b45', yAxisID:'y1', tension:.3, borderWidth:2.5, pointRadius:3, order:1}
            ]
          },
          options: {
            responsive:true, maintainAspectRatio:false, animation:false, resizeDelay:120,
            devicePixelRatio:highQualityChartRatio(),
            scales:{
              y:{position:'left', display:false, grid:{display:false}, border:{display:false}},
              y1:{position:'right', display:false, grid:{display:false}, border:{display:false}},
              x:{grid:{display:false}, border:{display:false}, ticks:{display:true,autoSkip:false,maxRotation:0,minRotation:0,padding:9,color:'#3f4d47',font:{family:'Inter',size:13.5,weight:'700'}}}
            },
            plugins:{ legend:{display:false}, tooltip:{backgroundColor:'#141c19'} },
            onHover:()=>{},
            onClick:()=>{},
            layout:{ padding:{top:18,bottom:9,left:3,right:3} }
          },
          plugins:[dashboardDataLabelsPlugin]
        });

        // Clique nativo no canvas: independente da linha de percentual e do
        // mecanismo de hit-test do Chart.js.
        S.charts.chartDashboardMensal.__monthlyRows=monthly;
        wireDashboardMonthlyExactClick(S.charts.chartDashboardMensal);
      }catch(err){
        console.error('Erro ao montar gráfico do dashboard:', err);
        const wrap = ctx.closest ? ctx.closest('.ppt-chart-wrap') : null;
        if(wrap) wrap.innerHTML = `<div class="empty-state" style="padding:30px 10px">
          <div class="t1">Não foi possível montar o gráfico</div>
          <div class="t2">${monthly.length ? 'Erro ao renderizar — veja o console do navegador (F12) para detalhes.' : 'Nenhum registro com Ano/Mês válido no filtro atual.'}</div>
        </div>`;
      }
    };
    if(window.requestAnimationFrame) requestAnimationFrame(()=>requestAnimationFrame(buildChart));
    else setTimeout(buildChart, 30);
  }

  destroyChart('chartDashboardTurno');
  const ctxTurno = document.getElementById('chartDashboardTurno');
  if(ctxTurno){
    const turnos = ['Turno A','Turno B','Turno C'];
    const cores = {'Turno A':'#00AEEF','Turno B':'#003B7A','Turno C':'#046b45'};
    const buildTurnoChart = ()=>{
      if(renderToken!==_dashboardRenderToken || !ctxTurno.isConnected) return;
      try{
        S.charts.chartDashboardTurno = new Chart(ctxTurno,{
          type:'bar',
          data:{
            labels:turnoDash.months.map(m=>(MESES_NOMES[m.mes]||'?').slice(0,3)+'/'+String(m.ano).slice(2)),
            datasets:turnos.map(turno=>({
              label:turno,
              data:turnoDash.months.map(m=>{
                const reinc=m.counts.get(turno)||0, total=m.incidentCounts.get(turno)||0;
                return total ? Number((reinc/total*100).toFixed(1)) : 0;
              }),
              backgroundColor:cores[turno],borderRadius:3
            }))
          },
          options:{
            responsive:true,maintainAspectRatio:false,animation:false,resizeDelay:120,
            devicePixelRatio:highQualityChartRatio(),
            scales:{
              y:{beginAtZero:true,display:false,grid:{display:false},border:{display:false}},
              x:{grid:{display:false},border:{display:false},ticks:{display:true,autoSkip:false,maxRotation:0,minRotation:0,padding:9,color:'#3f4d47',font:{family:'Inter',size:13,weight:'700'}}}
            },
            plugins:{legend:{display:false},tooltip:{backgroundColor:'#141c19',callbacks:{label:c=>`${c.dataset.label}: ${fmtPct(c.parsed.y)}`}}},
            layout:{padding:{top:30,bottom:9,left:3,right:3}}
          },
          plugins:[turnoDataLabelsPlugin]
        });
      }catch(err){
        console.error('Erro ao montar gráfico mensal por turno:',err);
        const wrap=ctxTurno.closest?ctxTurno.closest('.ppt-chart-wrap'):null;
        if(wrap) wrap.innerHTML='<div class="empty-state" style="padding:30px 10px"><div class="t1">Não foi possível montar o gráfico por turno</div></div>';
      }
    };
    if(window.requestAnimationFrame) requestAnimationFrame(()=>requestAnimationFrame(buildTurnoChart));
    else setTimeout(buildTurnoChart,30);
  }
  if(window.requestAnimationFrame) requestAnimationFrame(fitDashboardToViewport);
  else setTimeout(fitDashboardToViewport,0);
  setTimeout(refreshChartsHighQuality,180);
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(refreshChartsHighQuality).catch(()=>{});
}

/* ============================================================
   SUBABA AÇÃO — GESTÃO, EVIDÊNCIAS, AUDITORIA E APRESENTAÇÃO
   ============================================================ */
const ACTION_MANAGEMENT_STATUSES=['Não iniciado','Em andamento','Concluído','Suspenso'];
let _actionEditId=null;
let _actionRemovedAttachments=new Set();
function actionStatusSlug(value){
  return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,'-');
}
function actionDateValue(value){
  const d=parseDateVal(value);if(!d)return '';
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function actionDateLabel(value){const d=parseDateVal(value);return d?fmtDate(d):'—'}
function actionProcesses(){
  const values=new Set((S.distinct.processos||[]).filter(hasValidValue));
  S.actions.forEach(action=>{if(hasValidValue(action.processo))values.add(String(action.processo).trim())});
  return [...values].sort((a,b)=>a.localeCompare(b,'pt-BR'));
}
function filteredActions(){
  const ui=S.actionUI;
  const search=String(ui.search||'').trim().toLowerCase();
  const from=parseDateVal(ui.dateFrom),to=parseDateVal(ui.dateTo);
  if(to)to.setHours(23,59,59,999);
  return S.actions.filter(action=>{
    if(search&&!`${action.titulo||''} ${action.descricao||''} ${action.observacoes||''} ${action.resultado||''}`.toLowerCase().includes(search))return false;
    if(ui.status&&action.status!==ui.status)return false;
    if(ui.processo&&action.processo!==ui.processo)return false;
    if(ui.responsavel&&action.responsavel!==ui.responsavel)return false;
    const date=parseDateVal(action.dataInicio);
    if(from&&(!date||date<from))return false;
    if(to&&(!date||date>to))return false;
    return true;
  }).sort((a,b)=>(parseDateVal(b.updatedAt)||0)-(parseDateVal(a.updatedAt)||0));
}
function actionKpiHtml(label,value,icon,cls=''){
  return `<div class="action-kpi ${cls}"><div class="icon">${icon}</div><div><small>${esc(label)}</small><b>${esc(value)}</b></div></div>`;
}
function actionThumb(action){
  const image=(action.attachments||[]).find(file=>String(file.type||'').startsWith('image/')&&file.data);
  return image?`<div class="action-thumb"><img src="${image.data}" alt="Evidência de ${esc(action.titulo)}"></div>`:`<div class="action-thumb">Sem imagem</div>`;
}
function setActionView(view){
  S.actionView=view==='fiscalizacao'?'fiscalizacao':'gestao';
  S.fiscalizacaoPage=1;S.actionVersion++;
  const subtitle=document.getElementById('pageSubtitle');if(subtitle)subtitle.textContent=S.actionView==='fiscalizacao'?'Ação — efetividade das fiscalizações em campo e reincidência posterior':'Ação — registro, acompanhamento, evidências e resultados das iniciativas';
  renderTopbarActions('acao');renderActions();
}
function actionSubtabsHtml(){
  return `<div class="action-subtabs" role="tablist" aria-label="Áreas de Ação">
    <button class="action-subtab ${S.actionView==='gestao'?'active':''}" onclick="setActionView('gestao')">Gestão de Ações <span class="action-subtab-badge">${fmtNum(S.actions.length)}</span></button>
    <button class="action-subtab ${S.actionView==='fiscalizacao'?'active':''}" onclick="setActionView('fiscalizacao')">Fiscalização Reincidente <span class="action-subtab-badge">${fmtNum(S.fiscalizacaoBase.length)}</span></button>
  </div>`;
}
function fiscalizacaoFilteredRows(){
  const f=S.fiscalizacaoFilters,from=parseDateVal(f.dateFrom),to=parseDateVal(f.dateTo);if(to)to.setHours(23,59,59,999);
  const search=String(f.search||'').trim().toLocaleLowerCase('pt-BR');
  return S.fiscalizacaoBase.filter(row=>{
    const date=row.__dataFiscalizacao||parseDateVal(row[COLF.data]);
    if(from&&(!date||date<from))return false;if(to&&(!date||date>to))return false;
    if(f.supervisor&&row[COLF.supervisor]!==f.supervisor)return false;
    if(f.tipoLigacao&&String(row[COLF.tipoLigacao]||'Não informado')!==f.tipoLigacao)return false;
    if(f.confirmado&&row[COLF.confirmado]!==f.confirmado)return false;
    if(f.qualidade&&row.__matchQuality!==f.qualidade)return false;
    if(f.resultado==='reincidiu'&&!row.__reincidiuApos)return false;
    if(f.resultado==='nao'&&row.__reincidiuApos)return false;
    if(f.faixa&&row.__range!==f.faixa)return false;
    if(f.causa&&row.__posteriorCause!==f.causa)return false;
    if(search&&!`${row[COLF.cliente]||''} ${row[COLF.incidencia]||''} ${row[COLF.supervisor]||''} ${row[COLF.observacao]||''} ${row.__posteriorCause||''}`.toLocaleLowerCase('pt-BR').includes(search))return false;
    return true;
  }).sort((a,b)=>(b.__dataFiscalizacao||0)-(a.__dataFiscalizacao||0)||String(a.__rowId).localeCompare(String(b.__rowId)));
}
function fiscalizacaoClientOutcomes(rows){
  const map=new Map();
  for(const row of rows){
    const key=row.__clienteKey||`sem-${row.__rowId}`,old=map.get(key);
    if(!old||(row.__dataFiscalizacao||0)>(old.__dataFiscalizacao||0))map.set(key,row);
  }
  return [...map.values()];
}
let _fiscalizacaoSearchTimer=null;
function fiscalizacaoSetFilter(key,value,debounce){
  S.fiscalizacaoFilters[key]=key==='indicador'?(['conexao','geral','grupo'].includes(value)?value:'conexao'):value;S.fiscalizacaoPage=1;
  if(key==='indicador')linkFiscalizacaoToReincidencia();
  if(debounce){clearTimeout(_fiscalizacaoSearchTimer);_fiscalizacaoSearchTimer=setTimeout(()=>{S.fiscalizacaoVersion++;renderActions()},180);return}
  S.fiscalizacaoVersion++;renderActions();
}
function fiscalizacaoClearFilters(){S.fiscalizacaoFilters=makeFiscalizacaoFilters();S.fiscalizacaoPage=1;linkFiscalizacaoToReincidencia();S.fiscalizacaoVersion++;renderActions()}
function fiscalizacaoKpi(label,value,legend,tone='#008556',action=''){
  return `<button type="button" class="fis-kpi" style="--tone:${tone}" ${action?`data-fis-action="${esc(action)}"`:''}><small>${esc(label)}</small><b>${esc(value)}</b><span>${esc(legend)}</span></button>`;
}
function fiscalizacaoClientHistoryCount(row){return Number(row&&row.__reincidenceRecordCount)||0}
function fiscalizacaoClientRowsByKey(clientKey){
  const key=normalizeNumero(clientKey);
  return S.fiscalizacaoBase.filter(row=>row.__clienteKey===key||row.__matchKey===key).sort((a,b)=>(b.__dataFiscalizacao||0)-(a.__dataFiscalizacao||0));
}
function fiscalizacaoOfficialHistoryByKey(clientKey){
  const key=normalizeNumero(clientKey);
  const source=_fiscalizacaoActiveRecurrences.length?_fiscalizacaoActiveRecurrences:fiscalizacaoRecurrenceUniverse();
  return source.filter(row=>normalizeNumero(row[COL2.nCliente])===key).slice().sort((a,b)=>(fiscalizacaoRecurrenceEventDate(a)||0)-(fiscalizacaoRecurrenceEventDate(b)||0));
}
function fiscalizacaoIntervalLabel(row){
  if(!row.__reincidiuApos)return '—';
  if(row.__intervalDays===0)return 'Mesmo dia';
  if(row.__intervalDays===1)return 'Até 24h';
  return `${fmtNum(row.__intervalDays)} dias`;
}
function fiscalizacaoBarRows(items,total,tone){
  const max=Math.max(1,...items.map(item=>item.value));
  return items.map(item=>`<button class="fis-bar" onclick="${item.onclick||''}" style="--tone:${item.tone||tone||'#008556'}"><strong title="${esc(item.label)}">${esc(item.label)}</strong><span class="fis-track"><i style="width:${item.value/max*100}%"></i></span><em>${fmtNum(item.value)} · ${fmtPct(total?item.value/total*100:0)}</em></button>`).join('');
}
function renderFiscalizacao(){
  if(!S.fiscalizacaoBase.length)return `<div class="fis-page">${renderFiscalizacaoEmpty()}</div>`;
  const indicator=fiscalizacaoIndicator(),indicatorLabel=fiscalizacaoIndicatorLabel(),sourceLabel=fiscalizacaoIndicatorSourceLabel();
  const sourceMissing=indicator==='conexao'?!S.baseReincidencia.length:!S.baseCompleta.length;
  const rows=fiscalizacaoFilteredRows(),clients=fiscalizacaoClientOutcomes(rows),totalClients=clients.length;
  const confirmed=clients.filter(row=>row.__matchQuality==='confirmado').length,probable=clients.filter(row=>row.__matchQuality==='provavel').length,review=clients.filter(row=>row.__matchQuality==='revisao').length;
  const recurred=clients.filter(row=>row.__reincidiuApos).length,notRecurred=totalClients-recurred,effectiveness=totalClients?notRecurred/totalClients*100:0;
  const fiscalizedRecurrent=clients.filter(row=>row.__fiscalizedAndRecurrent).length;
  const supervisors=[...new Set(S.fiscalizacaoBase.map(row=>row[COLF.supervisor]).filter(hasValidValue))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
  const types=[...new Set(S.fiscalizacaoBase.map(row=>String(row[COLF.tipoLigacao]||'Não informado')))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
  const ranges=['Até 24h','2 a 7 dias','8 a 15 dias','16 a 30 dias','Acima de 30 dias','Sem nova reincidência'].map((label,index)=>({label,value:clients.filter(row=>row.__range===label).length,tone:['#d43b3b','#e47b22','#e6a13b','#67b392','#2b8b6a','#008556'][index],onclick:`fiscalizacaoSetFilter('faixa','${label}')`}));
  const causeMap=new Map();clients.filter(row=>row.__reincidiuApos).forEach(row=>causeMap.set(row.__posteriorCause,(causeMap.get(row.__posteriorCause)||0)+1));
  const causes=[...causeMap.entries()].map(([label,value])=>({label,value,onclick:`fiscalizacaoSetFilter('causa',${JSON.stringify(label).replace(/"/g,'&quot;')})`})).sort((a,b)=>b.value-a.value||a.label.localeCompare(b.label,'pt-BR')).slice(0,6);
  const quick=clients.filter(row=>row.__reincidiuApos&&row.__intervalDays<=7).length;
  const intervalValues=clients.filter(row=>row.__reincidiuApos&&Number.isFinite(row.__intervalDays)).map(row=>row.__intervalDays).sort((a,b)=>a-b);
  const median=intervalValues.length?(intervalValues[Math.floor((intervalValues.length-1)/2)]+intervalValues[Math.ceil((intervalValues.length-1)/2)])/2:null;
  const markedYes=rows.filter(row=>row[COLF.confirmado]==='SIM').length;
  const supervisorPerformance=new Map();clients.forEach(row=>{const name=row[COLF.supervisor]||'Não informado',item=supervisorPerformance.get(name)||{name,total:0,recurred:0};item.total++;if(row.__reincidiuApos)item.recurred++;supervisorPerformance.set(name,item)});
  const criticalSupervisor=[...supervisorPerformance.values()].filter(item=>item.total>=2).sort((a,b)=>(b.recurred/b.total)-(a.recurred/a.total)||b.recurred-a.recurred)[0]||null;
  const pageCount=Math.max(1,Math.ceil(rows.length/S.fiscalizacaoPageSize));S.fiscalizacaoPage=Math.min(Math.max(1,S.fiscalizacaoPage),pageCount);
  const start=(S.fiscalizacaoPage-1)*S.fiscalizacaoPageSize,shown=rows.slice(start,start+S.fiscalizacaoPageSize);
  return `<div class="fis-page">
    <div class="fis-head"><div class="copy"><h2>Efetividade da Fiscalização em Campo</h2><p>${esc(indicatorLabel)} · fiscalizações realizadas pelos supervisores e reincidência após a ação em campo</p></div><div class="fis-actions"><button type="button" class="btn sm" data-fis-action="export">Exportar casos</button><button type="button" class="btn sm primary" data-fis-action="pptx">Baixar apresentação</button></div></div>
    ${sourceMissing?`<div class="tag-note" style="border-color:#efc27c;background:#fff8ec;color:#8a5a13"><b>Aguardando ${esc(sourceLabel)}.</b> A Fiscalização foi importada, mas a efetividade posterior deste indicador somente será calculada após a carga da fonte selecionada. O vínculo continuará sendo exclusivamente pelo Número do Cliente.</div>`:''}
    <div class="fis-filters">
      <div class="fis-filter"><label>INDICADOR</label><select onchange="fiscalizacaoSetFilter('indicador',this.value)"><option value="conexao" ${indicator==='conexao'?'selected':''}>Reincidência Conexão</option><option value="geral" ${indicator==='geral'?'selected':''}>Reincidência Geral</option><option value="grupo" ${indicator==='grupo'?'selected':''}>Reincidência por Grupo</option></select></div>
      <div class="fis-filter"><label>PERÍODO DA FISCALIZAÇÃO</label><div style="display:grid;grid-template-columns:1fr 1fr;gap:4px"><input type="date" value="${esc(S.fiscalizacaoFilters.dateFrom)}" onchange="fiscalizacaoSetFilter('dateFrom',this.value)"><input type="date" value="${esc(S.fiscalizacaoFilters.dateTo)}" onchange="fiscalizacaoSetFilter('dateTo',this.value)"></div></div>
      <div class="fis-filter"><label>SUPERVISOR</label><select onchange="fiscalizacaoSetFilter('supervisor',this.value)"><option value="">Todos</option>${supervisors.map(value=>`<option ${S.fiscalizacaoFilters.supervisor===value?'selected':''}>${esc(value)}</option>`).join('')}</select></div>
      <div class="fis-filter"><label>TIPO DE LIGAÇÃO</label><select onchange="fiscalizacaoSetFilter('tipoLigacao',this.value)"><option value="">Todos</option>${types.map(value=>`<option ${S.fiscalizacaoFilters.tipoLigacao===value?'selected':''}>${esc(value)}</option>`).join('')}</select></div>
      <div class="fis-filter"><label>É REINCIDENTE?</label><select onchange="fiscalizacaoSetFilter('confirmado',this.value)"><option value="">Todos</option><option ${S.fiscalizacaoFilters.confirmado==='SIM'?'selected':''}>SIM</option><option ${S.fiscalizacaoFilters.confirmado==='NÃO'?'selected':''}>NÃO</option></select></div>
      <div class="fis-filter"><label>QUALIDADE DO VÍNCULO</label><select onchange="fiscalizacaoSetFilter('qualidade',this.value)"><option value="">Todas</option><option value="confirmado" ${S.fiscalizacaoFilters.qualidade==='confirmado'?'selected':''}>Confirmado</option><option value="provavel" ${S.fiscalizacaoFilters.qualidade==='provavel'?'selected':''}>Provável</option><option value="revisao" ${S.fiscalizacaoFilters.qualidade==='revisao'?'selected':''}>Revisão manual</option></select></div>
      <div class="fis-filter"><label>BUSCA</label><input type="search" placeholder="Cliente, incidência ou diagnóstico..." value="${esc(S.fiscalizacaoFilters.search)}" oninput="fiscalizacaoSetFilter('search',this.value,true)"></div>
      <button class="btn sm" onclick="fiscalizacaoClearFilters()">Limpar filtros</button>
    </div>
    <div class="fis-note"><i>i</i><span>Indicador ativo: <b>${esc(indicatorLabel)}</b> · fonte: <b>${esc(sourceLabel)}</b>. O vínculo utiliza somente o Número do Cliente. A incidência fiscalizada é a referência temporal e nunca é contabilizada como nova reincidência; somente outra incidência posterior entra no resultado.</span></div>
    <div class="fis-kpis">
      ${fiscalizacaoKpi('CLIENTES FISCALIZADOS',fmtNum(totalClients),`${fmtNum(rows.length)} registros no filtro`,'#007e5b','clients-all')}
      ${fiscalizacaoKpi('CLIENTES FISCALIZADOS E REINCIDENTES',fmtNum(fiscalizedRecurrent),`${fmtPct(totalClients?fiscalizedRecurrent/totalClients*100:0)} · 2+ reincidências no indicador`,'#d43b3b','clients-history-recurrent')}
      ${fiscalizacaoKpi('REINCIDIRAM APÓS FISCALIZAÇÃO',fmtNum(recurred),`${fmtPct(totalClients?recurred/totalClients*100:0)} dos clientes`,'#e47b22','result-recurred')}
      ${fiscalizacaoKpi('NÃO REINCIDIRAM',fmtNum(notRecurred),`${fmtPct(effectiveness)} dos clientes`,'#2471c8','result-not')}
      ${fiscalizacaoKpi('EFETIVIDADE DA FISCALIZAÇÃO',fmtPct(effectiveness),'sem nova reincidência no período','#008556','result-not')}
    </div>
    <div class="fis-grid">
      <section class="fis-card"><div class="fis-card-head"><div class="copy"><h3>Tempo até nova reincidência</h3><p>Clientes mutuamente exclusivos conforme a fiscalização mais recente</p></div></div><div class="fis-bars">${fiscalizacaoBarRows(ranges,totalClients)}</div></section>
      <section class="fis-card"><div class="fis-card-head"><div class="copy"><h3>Principais causas após a fiscalização</h3><p>Causa da primeira reincidência posterior</p></div></div><div class="fis-bars">${causes.length?fiscalizacaoBarRows(causes,recurred,'#2471c8'):'<div class="fis-empty"><b>Sem reincidência posterior</b>Nenhuma causa encontrada no filtro atual.</div>'}</div></section>
      <section class="fis-card"><div class="fis-card-head" data-fis-action="diagnostic-all" role="button" tabindex="0" style="cursor:pointer"><div class="copy"><h3>Diagnóstico automático</h3><p>Clique no título ou em qualquer diagnóstico para explodir todos os casos e suas análises</p></div><button type="button" class="table-link" data-fis-action="diagnostic-all">Ver todos →</button></div><div class="fis-insights">
        <button type="button" class="fis-insight" data-fis-action="diagnostic-quick" style="--tone:#d43b3b"><i>!</i><div><b>${fmtNum(quick)} cliente(s) reincidiram em até 7 dias</b><span>Prioridade para revisão da solução aplicada em campo.</span></div></button>
        <button type="button" class="fis-insight" data-fis-action="diagnostic-recurred" style="--tone:#e47b22"><i>◷</i><div><b>Mediana até nova reincidência: ${median==null?'—':median.toLocaleString('pt-BR',{maximumFractionDigits:1})+' dias'}</b><span>Explode todos os clientes com retorno posterior.</span></div></button>
        <button type="button" class="fis-insight" data-fis-action="diagnostic-supervisor" style="--tone:#2471c8"><i>↗</i><div><b>${criticalSupervisor?`${esc(criticalSupervisor.name)}: ${fmtNum(criticalSupervisor.recurred)} de ${fmtNum(criticalSupervisor.total)} clientes reincidiram`:'Sem concentração por supervisor'}</b><span>Maior percentual entre supervisores com pelo menos dois clientes no filtro.</span></div></button>
        <button type="button" class="fis-insight" data-fis-action="diagnostic-marked"><i>✓</i><div><b>${fmtNum(markedYes)} fiscalização(ões) marcadas como reincidentes</b><span>Classificação informada pelos supervisores na planilha.</span></div></button>
        <button type="button" class="fis-insight" data-fis-action="diagnostic-review" style="--tone:#d43b3b"><i>?</i><div><b>${fmtNum(review)} cliente(s) exigem validação manual</b><span>Nenhuma associação aproximada é forçada automaticamente.</span></div></button>
      </div><div class="fis-quality"><b>Qualidade da importação</b>${fmtNum(S.fiscalizacaoStats.totalLido)} registros · ${fmtNum(S.fiscalizacaoStats.clientesUnicos)} clientes únicos · ${fmtNum(S.fiscalizacaoStats.incidenciasUnicas)} incidências informadas · ${fmtNum(confirmed)} vínculos exatos</div></section>
    </div>
    <section class="fis-table-card"><div class="fis-table-head"><div class="copy"><h3>Casos fiscalizados e resultado posterior</h3><p>Base completa da fiscalização; clique em qualquer linha para consultar todo o histórico do cliente</p></div><button type="button" class="btn sm" data-fis-action="export">Exportar seleção</button></div>
      <div class="fis-table-wrap"><table class="fis-table"><thead><tr><th>Vínculo</th><th>Cliente</th><th>Incidência fiscalizada</th><th>Data fiscalização</th><th>Supervisor</th><th>Tipo</th><th>Diagnóstico/observação do supervisor</th><th>Nova reincidência</th><th>Data posterior</th><th>Intervalo</th><th>Causa posterior</th><th>Abrir</th></tr></thead><tbody>${shown.length?shown.map(row=>`<tr data-fis-client="${esc(row.__matchKey||row.__clienteKey)}" data-fis-row="${esc(row.__rowId)}"><td><span class="fis-link-badge ${row.__matchQuality}">${row.__matchQuality==='confirmado'?'CONFIRMADO':row.__matchQuality==='provavel'?'PROVÁVEL':'REVISÃO'}</span></td><td><b>${esc(String(row[COLF.cliente]||'—'))}</b></td><td>${esc(formatNumero(row[COLF.incidencia]))}</td><td>${fmtDate(row.__dataFiscalizacao)}</td><td>${esc(row[COLF.supervisor]||'—')}</td><td>${esc(row[COLF.tipoLigacao]||'—')}</td><td class="left obs"><div class="fis-obs-clamp">${esc(row[COLF.observacao]||'—')}</div></td><td><span class="fis-result ${row.__reincidiuApos?'yes':'no'}">${row.__reincidiuApos?'SIM':'NÃO'}</span><br><small>${esc(formatNumero(row.__posteriorIncidence))}</small></td><td>${fmtDate(row.__posteriorDate)}</td><td>${esc(fiscalizacaoIntervalLabel(row))}</td><td class="left">${esc(row.__posteriorCause||'—')}</td><td><button type="button" class="table-link" data-fis-client="${esc(row.__matchKey||row.__clienteKey)}" data-fis-row="${esc(row.__rowId)}">Ver base →</button></td></tr>`).join(''):`<tr><td colspan="12"><div class="fis-empty"><b>Nenhum caso encontrado</b>Ajuste ou limpe os filtros aplicados.</div></td></tr>`}</tbody></table></div>
      <div class="fis-pagination"><span>${rows.length?`${fmtNum(start+1)}–${fmtNum(Math.min(start+shown.length,rows.length))} de ${fmtNum(rows.length)}`:'0 registro'}</span><div class="fis-pagination-actions"><button class="btn sm" ${S.fiscalizacaoPage<=1?'disabled':''} onclick="setFiscalizacaoPage(${S.fiscalizacaoPage-1})">← Anterior</button><button class="btn sm" ${S.fiscalizacaoPage>=pageCount?'disabled':''} onclick="setFiscalizacaoPage(${S.fiscalizacaoPage+1})">Próxima →</button></div></div>
    </section>
  </div>`;
}
function renderFiscalizacaoEmpty(){
  return `<div class="fis-head"><div class="copy"><h2>Efetividade da Fiscalização em Campo</h2><p>Fiscalizações realizadas pelos supervisores e reincidência após a ação em campo</p></div></div><div class="fis-table-card"><div class="fis-empty"><b>Importe a base Fiscalização Reincidente</b>A carga é feita pela área central Importar Base e será reconhecida automaticamente pelo cabeçalho.<div style="margin-top:13px"><button class="btn sm primary" onclick="switchTab('upload')">Ir para Importar Base</button></div></div></div>`;
}
function fiscalizacaoOpenCaseList(title,items,note){
  const normalized=(items||[]).map(item=>item&&item.row?item:{row:item,analysis:''}).filter(item=>item.row);
  const indicatorLabel=fiscalizacaoIndicatorLabel();
  document.getElementById('modalBox').classList.add('wide');
  document.getElementById('modalTitle').textContent=title;
  document.getElementById('modalBody').innerHTML=`
    <div class="fis-drill-note">${esc(note||'Registros que originaram o indicador, respeitando os filtros aplicados.')}</div>
    <div class="fis-history-wrap"><table class="fis-history-table"><thead><tr><th>Cliente</th><th>Fiscalizações</th><th>Reincidências em ${esc(indicatorLabel)}</th><th>Reincidências após fiscalização</th><th>Última fiscalização</th><th>Supervisor</th><th>Análise</th><th>Abrir base completa</th></tr></thead><tbody>${normalized.length?normalized.map(item=>{const row=item.row,key=row.__matchKey||row.__clienteKey,fiscalCount=fiscalizacaoClientRowsByKey(key).length;return `<tr data-fis-client="${esc(key)}"><td><b>${esc(row[COLF.cliente]||row.__matchedClientRaw||'—')}</b></td><td>${fmtNum(fiscalCount)}</td><td>${fmtNum(fiscalizacaoClientHistoryCount(row))}</td><td>${fmtNum((row.__futureRecurrences||[]).length)}</td><td>${fmtDate(row.__dataFiscalizacao)}</td><td>${esc(row[COLF.supervisor]||'—')}</td><td style="text-align:left;max-width:300px">${esc(item.analysis||'—')}</td><td><button type="button" class="table-link" data-fis-client="${esc(key)}">Ver base →</button></td></tr>`}).join(''):'<tr><td colspan="8" style="padding:28px;color:var(--ink-faint)">Nenhum caso encontrado para este diagnóstico.</td></tr>'}</tbody></table></div>
    <div style="display:flex;justify-content:flex-end;margin-top:12px"><button type="button" class="btn sm primary" onclick="document.getElementById('modalBg').classList.remove('show')">Fechar</button></div>`;
  document.getElementById('modalBg').classList.add('show');
}
function openFiscalizacaoClientsDrill(mode){
  const clients=fiscalizacaoClientOutcomes(fiscalizacaoFilteredRows());
  const selected=mode==='history-recurrent'?clients.filter(row=>row.__fiscalizedAndRecurrent):clients;
  const indicatorLabel=fiscalizacaoIndicatorLabel();
  fiscalizacaoOpenCaseList(
    mode==='history-recurrent'?'Clientes Fiscalizados e Reincidentes':'Clientes Fiscalizados',
    selected.map(row=>({row,analysis:row.__fiscalizedAndRecurrent?`${fmtNum(fiscalizacaoClientHistoryCount(row))} reincidências em ${indicatorLabel}; ${fmtNum((row.__futureRecurrences||[]).length)} ocorrência(s) diferente(s) após a fiscalização.`:'Cliente fiscalizado; histórico completo disponível no drill-down.'})),
    mode==='history-recurrent'?`Clientes cruzados pelo Número do Cliente com pelo menos duas reincidências no universo ${indicatorLabel}. A incidência fiscalizada não é contada novamente como retorno posterior.`:'Todos os clientes fiscalizados no filtro atual.'
  );
}
function openFiscalizacaoDiagnostic(type){
  const rows=fiscalizacaoFilteredRows(),clients=fiscalizacaoClientOutcomes(rows);
  let title='Diagnóstico Automático — todos os casos',note='Todos os achados automáticos do filtro atual.',items=[];
  if(type==='quick'){
    title='Reincidências em até 7 dias';note='Clientes com uma incidência diferente aberta após a fiscalização em intervalo de até 7 dias.';
    items=clients.filter(row=>row.__reincidiuApos&&row.__intervalDays<=7).map(row=>({row,analysis:`Retorno ${fiscalizacaoIntervalLabel(row)} após a ação; causa posterior: ${row.__posteriorCause||'Não informada'}.`}));
  }else if(type==='recurred'){
    title='Clientes com retorno posterior';note='Todos os clientes que apresentaram outra incidência após a fiscalização.';
    items=clients.filter(row=>row.__reincidiuApos).map(row=>({row,analysis:`${fmtNum((row.__futureRecurrences||[]).length)} reincidência(s) posterior(es); primeira em ${fiscalizacaoIntervalLabel(row)}.`}));
  }else if(type==='supervisor'){
    const performance=new Map();clients.forEach(row=>{const name=row[COLF.supervisor]||'Não informado',item=performance.get(name)||{name,total:0,recurred:0};item.total++;if(row.__reincidiuApos)item.recurred++;performance.set(name,item)});
    const critical=[...performance.values()].filter(item=>item.total>=2).sort((a,b)=>(b.recurred/b.total)-(a.recurred/a.total)||b.recurred-a.recurred)[0];
    title=critical?`Concentração por supervisor — ${critical.name}`:'Concentração por supervisor';note='Casos do supervisor com maior percentual de retorno entre aqueles com pelo menos dois clientes.';
    items=critical?clients.filter(row=>(row[COLF.supervisor]||'Não informado')===critical.name).map(row=>({row,analysis:row.__reincidiuApos?`Reincidiu ${fiscalizacaoIntervalLabel(row)} após a fiscalização.`:'Sem nova reincidência posterior.'})):[];
  }else if(type==='marked'){
    title='Fiscalizações marcadas como reincidentes';note='Registros classificados pelos supervisores como reincidentes na planilha de fiscalização.';
    items=rows.filter(row=>row[COLF.confirmado]==='SIM').map(row=>({row,analysis:`Supervisor marcou como reincidente; resultado posterior calculado: ${row.__reincidiuApos?'reincidiu':'não reincidiu'}.`}));
  }else if(type==='review'){
    title='Casos para revisão do vínculo';note='Clientes sem associação segura; nenhuma correspondência aproximada é forçada.';
    items=clients.filter(row=>row.__matchQuality==='revisao').map(row=>({row,analysis:row.__matchReason||'Vínculo não localizado.'}));
  }else{
    items=clients.map(row=>({row,analysis:row.__reincidiuApos?`Retorno ${fiscalizacaoIntervalLabel(row)} após a fiscalização; ${fmtNum((row.__futureRecurrences||[]).length)} ocorrência(s) posterior(es).`:`Sem nova reincidência posterior; ${fmtNum(fiscalizacaoClientHistoryCount(row))} reincidência(s) no indicador ${fiscalizacaoIndicatorLabel()}.`}));
  }
  fiscalizacaoOpenCaseList(title,items,note);
}
function fiscalizacaoAllFieldsHtml(row){
  const entries=Object.entries(row||{}).filter(([key,value])=>!key.startsWith('__')&&hasValidValue(value));
  return entries.map(([key,value])=>`<div class="fis-detail-box"><small>${esc(key)}</small><b>${esc(value instanceof Date?fmtDateTime(value):value)}</b></div>`).join('');
}
function openFiscalizacaoClientComplete(clientKey){
  const key=normalizeNumero(clientKey);if(!key)return;
  const fiscalRows=fiscalizacaoClientRowsByKey(key),history=fiscalizacaoOfficialHistoryByKey(key);
  const indicatorLabel=fiscalizacaoIndicatorLabel(),sourceLabel=fiscalizacaoIndicatorSourceLabel();
  const latest=fiscalRows[0]||null,anchor=latest&&latest.__anchorDate;
  const before=anchor?history.filter(item=>(fiscalizacaoRecurrenceEventDate(item)||0)<=anchor).length:0;
  const after=latest?(latest.__futureRecurrences||[]).length:0;
  const outcome=after?'AÇÃO COM RETORNO POSTERIOR':'SEM RETORNO POSTERIOR NO PERÍODO';
  document.getElementById('modalBox').classList.add('wide');
  document.getElementById('modalTitle').textContent=`Cliente fiscalizado ${latest?.[COLF.cliente]||latest?.__matchedClientRaw||key}`;
  document.getElementById('modalBody').innerHTML=`
    <div class="fis-detail-grid">${[
      ['CLIENTE NO UNIVERSO '+indicatorLabel.toUpperCase(),latest?.__matchedClientRaw||key],['FISCALIZAÇÕES',fmtNum(fiscalRows.length)],['TOTAL DE REINCIDÊNCIAS NO INDICADOR',fmtNum(history.length)],['RESULTADO DA AÇÃO',outcome],
      ['REGISTROS ATÉ A FISCALIZAÇÃO',fmtNum(before)],['REINCIDÊNCIAS APÓS A FISCALIZAÇÃO',fmtNum(after)],['ÚLTIMA FISCALIZAÇÃO',fmtDate(latest?.__dataFiscalizacao)],['ÚLTIMO SUPERVISOR',latest?.[COLF.supervisor]||'—']
    ].map(([label,value])=>`<div class="fis-detail-box"><small>${label}</small><b>${esc(value)}</b></div>`).join('')}</div>
    <div class="fis-detail-section"><h4>Fiscalizações, ações e observações dos supervisores</h4><div class="fis-history-wrap"><table class="fis-history-table"><thead><tr><th>Data</th><th>Incidência fiscalizada</th><th>Supervisor</th><th>Tipo</th><th>Normalizado no local?</th><th>Classificação</th><th>Tratativa/observação</th><th>Resultado posterior</th></tr></thead><tbody>${fiscalRows.length?fiscalRows.map(row=>`<tr><td>${fmtDateTime(row.__dataFiscalizacao)}</td><td>${esc(formatNumero(row[COLF.incidencia]))}</td><td>${esc(row[COLF.supervisor]||'—')}</td><td>${esc(row[COLF.tipoLigacao]||'—')}</td><td>${esc(row[COLF.normalizado]||'—')}</td><td>${esc(row[COLF.confirmado]||'—')}</td><td style="text-align:left;max-width:330px">${esc(row[COLF.observacao]||'—')}</td><td>${row.__reincidiuApos?`Reincidiu · ${esc(fiscalizacaoIntervalLabel(row))}`:'Sem nova reincidência'}</td></tr>`).join(''):'<tr><td colspan="8">Nenhuma fiscalização localizada.</td></tr>'}</tbody></table></div></div>
    ${fiscalRows.map((row,index)=>`<div class="fis-detail-section"><h4>Dados completos da fiscalização ${index+1} — ${fmtDateTime(row.__dataFiscalizacao)}</h4><div class="fis-detail-grid" style="padding:10px">${fiscalizacaoAllFieldsHtml(row)}</div></div>`).join('')}
    <div class="fis-detail-section"><h4>Histórico integral — ${esc(indicatorLabel)}</h4><div class="fis-history-wrap"><table class="fis-history-table"><thead><tr><th>#</th><th>Incidência anterior</th><th>Data Fim anterior</th><th>Incidência reincidente</th><th>Data da reincidência</th><th>Causa anterior</th><th>Causa atual</th><th>Equipe</th><th>Processo</th><th>Relação com a fiscalização</th></tr></thead><tbody>${history.length?history.map((item,index)=>{const eventKey=fiscalizacaoRecurrenceIncidentKey(item),eventDate=fiscalizacaoRecurrenceEventDate(item),isReference=fiscalRows.some(row=>eventKey===row.__incidenciaKey),relation=isReference?'Incidência fiscalizada — excluída do retorno':(anchor&&eventDate>anchor?'Após a fiscalização':'Antes/até a fiscalização');return `<tr><td>${index+1}</td><td>${esc(formatNumero(item[COL2.numero]))}</td><td>${fmtDateTime(item.__dataFim||item[COL2.dataFim])}</td><td><b>${esc(formatNumero(item[COL2.numeroRein]||item[COL2.numero]))}</b></td><td>${fmtDateTime(eventDate)}</td><td style="text-align:left">${esc(item[COL2.causa]||'—')}</td><td style="text-align:left">${esc(item.__nextCausa||item[COL2.causa]||'—')}</td><td>${esc(item.__nextEquipeDesl||centralGeneratorTeam(item)||item[COL2.equipe]||'—')}</td><td>${esc(centralReincidenceProcess(item)||item[COL2.processo]||'—')}</td><td>${esc(relation)}</td></tr>`}).join(''):`<tr><td colspan="10" style="padding:28px;color:var(--ink-faint)">Nenhuma reincidência localizada em ${esc(indicatorLabel)}.</td></tr>`}</tbody></table></div></div>
    <div class="fis-source">Fonte do indicador: ${esc(sourceLabel)}. Cruzamento exclusivamente pelo Número do Cliente. A incidência fiscalizada é exibida como referência, mas não é contada novamente como retorno posterior.</div>
    <div style="display:flex;justify-content:flex-end;gap:7px;margin-top:12px"><button type="button" class="btn sm primary" onclick="document.getElementById('modalBg').classList.remove('show')">Fechar</button></div>`;
  document.getElementById('modalBg').classList.add('show');
}
function bindFiscalizacaoInteractions(){
  if(document.documentElement.dataset.fisBound==='1')return;
  document.documentElement.dataset.fisBound='1';
  document.addEventListener('click',event=>{
    const actionEl=event.target.closest('[data-fis-action]');
    if(actionEl){
      event.preventDefault();event.stopPropagation();
      const action=actionEl.dataset.fisAction;
      if(action==='export')exportFiscalizacaoCases();
      else if(action==='pptx')exportFiscalizacaoPptx();
      else if(action==='clients-all')openFiscalizacaoClientsDrill('all');
      else if(action==='clients-history-recurrent')openFiscalizacaoClientsDrill('history-recurrent');
      else if(action==='result-recurred')fiscalizacaoSetFilter('resultado','reincidiu');
      else if(action==='result-not')fiscalizacaoSetFilter('resultado','nao');
      else if(action.startsWith('diagnostic-'))openFiscalizacaoDiagnostic(action.slice(11));
      return;
    }
    const clientEl=event.target.closest('[data-fis-client],[data-fis-row]');
    if(clientEl){event.preventDefault();event.stopPropagation();if(clientEl.dataset.fisClient)openFiscalizacaoClientComplete(clientEl.dataset.fisClient);else if(clientEl.dataset.fisRow)openFiscalizacaoDetail(clientEl.dataset.fisRow)}
  });
}
function setFiscalizacaoPage(page){S.fiscalizacaoPage=Math.max(1,Number(page)||1);S.fiscalizacaoVersion++;renderActions()}
function openFiscalizacaoDetail(id){
  const row=S.fiscalizacaoBase.find(item=>item.__rowId===id);if(!row)return;
  const history=row.__futureRecurrences||[];
  const indicatorLabel=fiscalizacaoIndicatorLabel(),sourceLabel=fiscalizacaoIndicatorSourceLabel();
  document.getElementById('modalBox').classList.add('wide');document.getElementById('modalTitle').textContent=`Fiscalização do cliente ${row[COLF.cliente]||'—'}`;
  document.getElementById('modalBody').innerHTML=`
    <div class="fis-detail-grid">${[['QUALIDADE DO VÍNCULO',row.__matchQuality==='confirmado'?'Confirmado':row.__matchQuality==='provavel'?'Provável':'Revisão manual'],['DATA DA FISCALIZAÇÃO',fmtDate(row.__dataFiscalizacao)],['SUPERVISOR',row[COLF.supervisor]||'—'],['TIPO DE LIGAÇÃO',row[COLF.tipoLigacao]||'—'],['NÚMERO DO CLIENTE INFORMADO',row[COLF.cliente]||'—'],['CLIENTE LOCALIZADO NA BASE',row.__matchedClientRaw||'—'],['INCIDÊNCIA DE REFERÊNCIA',formatNumero(row.__anchorIncident||row[COLF.incidencia])],['DATA DE REFERÊNCIA',fmtDateTime(row.__anchorDate)],['REFERÊNCIA LOCALIZADA?',row.__anchorFound?'Sim':'Não — utilizada a data da fiscalização'],['ID DO REGISTRO',row[COLF.id]||'—'],['FISCALIZAÇÃO É REINCIDENTE?',row[COLF.confirmado]||'—'],['CLIENTE ESTAVA NORMALIZADO?',row[COLF.normalizado]||'Não informado'],['RESULTADO POSTERIOR',row.__reincidiuApos?`Reincidiu · ${fiscalizacaoIntervalLabel(row)}`:'Sem nova reincidência']].map(([label,value])=>`<div class="fis-detail-box"><small>${label}</small><b>${esc(value)}</b></div>`).join('')}</div>
    <div class="fis-detail-section"><h4>Justificativa do vínculo e da contagem</h4><div class="fis-detail-body">${esc(row.__matchReason||'—')}${row.__matchScore?` · confiança ${fmtNum(row.__matchScore)}%`:''}. <b>O vínculo é feito somente pelo Número do Cliente. A incidência de referência ${esc(formatNumero(row.__anchorIncident||row[COLF.incidencia]))} foi excluída do resultado; apenas uma incidência de número diferente e com data posterior pode ser contabilizada.</b></div></div>
    <div class="fis-detail-section"><h4>Diagnóstico/observação do supervisor</h4><div class="fis-detail-body">${esc(row[COLF.observacao]||'Não informado')}</div></div>
    <div class="fis-detail-section"><h4>Histórico de reincidências após a fiscalização — ${esc(indicatorLabel)}</h4><div class="fis-detail-body" style="padding:0"><table class="fis-history-table"><thead><tr><th>Incidência</th><th>Data Fim</th><th>Causa</th><th>Equipe</th><th>Processo</th><th>Abrir base</th></tr></thead><tbody>${history.length?history.map(item=>`<tr><td>${esc(formatNumero(item[COL2.numeroRein]||item[COL2.numero]))}</td><td>${fmtDateTime(fiscalizacaoRecurrenceEventDate(item))}</td><td>${esc(item.__nextCausa||item[COL2.causa]||'—')}</td><td>${esc(item.__nextEquipeDesl||centralGeneratorTeam(item)||'—')}</td><td>${esc(centralReincidenceProcess(item)||item[COL2.processo]||'—')}</td><td><button class="table-link" onclick="openClientTimeline('${esc(row.__matchedClientRaw||row[COLF.cliente])}')">Abrir →</button></td></tr>`).join(''):'<tr><td colspan="6" style="padding:22px;color:var(--ink-faint)">Nenhuma reincidência posterior localizada.</td></tr>'}</tbody></table></div></div>
    <div class="fis-source">Fonte da fiscalização: ${esc(S.fiscalizacaoFileName||'Fiscalização Reincidente')} · Indicador: ${esc(indicatorLabel)} · fonte do resultado posterior: ${esc(sourceLabel)} · vínculo exclusivamente pelo Número do Cliente · a incidência fiscalizada é excluída da contagem.</div>
    <div style="display:flex;justify-content:flex-end;gap:7px;margin-top:12px">${row.__matchedClientRaw?`<button class="btn sm" onclick="openClientTimeline('${esc(row.__matchedClientRaw)}')">Ver cliente completo</button>`:''}<button class="btn sm primary" onclick="document.getElementById('modalBg').classList.remove('show')">Fechar</button></div>`;
  document.getElementById('modalBg').classList.add('show');
}
function fiscalizacaoExportRows(){
  const indicatorLabel=fiscalizacaoIndicatorLabel(),sourceLabel=fiscalizacaoIndicatorSourceLabel();
  return fiscalizacaoFilteredRows().map(row=>({
    'Indicador analisado':indicatorLabel,'Fonte do indicador':sourceLabel,
    'Qualidade do vínculo':row.__matchQuality==='confirmado'?'Confirmado':row.__matchQuality==='provavel'?'Provável':'Revisão manual',
    'Confiança do vínculo':row.__matchScore||0,'Motivo do vínculo':row.__matchReason||'',
    'Número do Cliente informado':String(row[COLF.cliente]||''),'Número do Cliente localizado':String(row.__matchedClientRaw||''),
    'Número da incidência fiscalizada':String(row[COLF.incidencia]||''),'Incidência de referência':String(row.__anchorIncident||row[COLF.incidencia]||''),'Data de referência':row.__anchorDate||'','Referência localizada no indicador':row.__anchorFound?'Sim':'Não','Data da fiscalização':row.__dataFiscalizacao||'',
    'Supervisor':row[COLF.supervisor]||'','Tipo de Ligação':row[COLF.tipoLigacao]||'',
    'Fiscalização marcada como reincidente':row[COLF.confirmado]||'','Cliente normalizado no local':row[COLF.normalizado]||'',
    'Diagnóstico/observação do supervisor':row[COLF.observacao]||'','Reincidiu após fiscalização':row.__reincidiuApos?'Sim':'Não',
    'Total de reincidências do cliente no indicador':fiscalizacaoClientHistoryCount(row),'Cliente fiscalizado e reincidente (2+ reincidências)':row.__fiscalizedAndRecurrent?'Sim':'Não',
    'Número da nova reincidência':row.__posteriorIncidence==='—'?'':String(row.__posteriorIncidence||''),'Data Fim da nova reincidência':row.__posteriorDate||'',
    'Intervalo em dias':row.__intervalDays==null?'':row.__intervalDays,'Faixa de tempo':row.__range||'','Causa posterior':row.__posteriorCause==='—'?'':row.__posteriorCause,
    'Quantidade de reincidências posteriores':(row.__futureRecurrences||[]).length
  }));
}
function exportFiscalizacaoCases(){const rows=fiscalizacaoExportRows();if(!rows.length){alert('Nenhum caso encontrado nos filtros atuais.');return}exportRowsXlsx(rows,`Fiscalizacao_Reincidente_${stamp()}.xlsx`,'Fiscalização')}
async function exportFiscalizacaoPptx(){
  const rows=fiscalizacaoFilteredRows(),clients=fiscalizacaoClientOutcomes(rows);if(!rows.length){alert('Nenhum caso encontrado nos filtros atuais.');return}
  const indicatorLabel=fiscalizacaoIndicatorLabel(),sourceLabel=fiscalizacaoIndicatorSourceLabel();
  /* O gerador fica armazenado como texto para não aumentar o tempo de
     abertura da plataforma. Carrega-o sob demanda antes da exportação. */
  if(!ensurePptxRuntime()){alert('O gerador interno de PowerPoint não pôde ser inicializado.');return}
  const total=clients.length,recurred=clients.filter(row=>row.__reincidiuApos).length,notRecurred=total-recurred,effectiveness=total?notRecurred/total*100:0,historyRecurrent=clients.filter(row=>row.__fiscalizedAndRecurrent).length;
  const rangeLabels=['Até 24h','2 a 7 dias','8 a 15 dias','16 a 30 dias','Acima de 30 dias','Sem nova reincidência'];
  const rangeData=rangeLabels.map(label=>({label,value:clients.filter(row=>row.__range===label).length}));
  const causeMap=new Map();clients.filter(row=>row.__reincidiuApos).forEach(row=>causeMap.set(row.__posteriorCause,(causeMap.get(row.__posteriorCause)||0)+1));
  const causes=[...causeMap.entries()].sort((a,b)=>b[1]-a[1]).slice(0,5);
  setLoading(true,'Gerando apresentação…','Montando gráficos nativos e indicadores',45);
  try{
    await yieldUI();
    const pptx=new PptxGenJS();pptx.layout='LAYOUT_WIDE';pptx.author='Equipe Operacional';pptx.company='Equipe Operacional';pptx.subject='Efetividade da Fiscalização Reincidente';pptx.title='Efetividade da Fiscalização em Campo';pptx.lang='pt-BR';
    const C={green:'008556',dark:'004B35',light:'EAF5F0',orange:'E57722',red:'D43B3B',blue:'2471C8',ink:'17241F',muted:'6F8078',border:'D8E4DE',white:'FFFFFF'};
    const addHeader=(slide,title,subtitle)=>{slide.background={color:'F3F7F5'};slide.addShape(pptx.ShapeType.rect,{x:0,y:0,w:13.333,h:.08,fill:{color:C.green},line:{color:C.green}});slide.addText(title,{x:.38,y:.2,w:8.8,h:.34,fontFace:'Arial',fontSize:20,bold:true,color:C.ink,margin:0});slide.addText(subtitle,{x:.38,y:.57,w:9.6,h:.22,fontFace:'Arial',fontSize:8.5,color:C.muted,margin:0});};
    const addKpi=(slide,x,y,w,label,value,legend,tone)=>{slide.addShape(pptx.ShapeType.roundRect,{x,y,w,h:.88,rectRadius:.05,fill:{color:C.white},line:{color:C.border,pt:.8}});slide.addShape(pptx.ShapeType.rect,{x,y,w:.045,h:.88,fill:{color:tone},line:{color:tone}});slide.addText(label,{x:x+.14,y:y+.09,w:w-.22,h:.14,fontFace:'Arial',fontSize:6.5,bold:true,color:C.muted,margin:0});slide.addText(value,{x:x+.14,y:y+.27,w:w-.22,h:.28,fontFace:'Arial',fontSize:18,bold:true,color:tone,margin:0});slide.addText(legend,{x:x+.14,y:y+.64,w:w-.22,h:.12,fontFace:'Arial',fontSize:6.5,color:C.muted,margin:0});};
    const slide=pptx.addSlide();addHeader(slide,'Efetividade da Fiscalização em Campo',`${indicatorLabel} · ${fmtNum(rows.length)} registros · fonte: ${sourceLabel} · vínculo pelo Número do Cliente`);
    const kpis=[['Clientes fiscalizados',fmtNum(total),`${fmtNum(rows.length)} registros`,C.green],['Fiscalizados e reincidentes',fmtNum(historyRecurrent),'2+ reincidências no indicador',C.red],['Reincidiram após fiscalização',fmtNum(recurred),fmtPct(total?recurred/total*100:0),C.orange],['Não reincidiram',fmtNum(notRecurred),fmtPct(effectiveness),C.blue],['Efetividade',fmtPct(effectiveness),'sem nova reincidência',C.green]];
    kpis.forEach((item,index)=>addKpi(slide,.38+index*2.54,.95,2.39,...item));
    slide.addShape(pptx.ShapeType.roundRect,{x:.38,y:2.02,w:6.15,h:4.78,fill:{color:C.white},line:{color:C.border}});slide.addText('Tempo até nova reincidência',{x:.58,y:2.2,w:3.5,h:.24,fontSize:13,bold:true,color:C.ink,margin:0});
    const rangeMax=Math.max(1,...rangeData.map(item=>item.value));rangeData.forEach((item,index)=>{const y=2.67+index*.58;const tone=item.label==='Sem nova reincidência'?C.green:index<2?C.red:C.orange;slide.addText(item.label,{x:.6,y:y+.03,w:1.35,h:.17,fontSize:7.5,bold:true,color:C.ink,margin:0});slide.addShape(pptx.ShapeType.roundRect,{x:1.95,y:y,w:3.45,h:.18,fill:{color:'E6EEEA'},line:{color:'E6EEEA'}});slide.addShape(pptx.ShapeType.roundRect,{x:1.95,y:y,w:Math.max(.04,3.45*item.value/rangeMax),h:.18,fill:{color:tone},line:{color:tone}});slide.addText(`${fmtNum(item.value)} · ${fmtPct(total?item.value/total*100:0)}`,{x:5.45,y:y+.02,w:.75,h:.16,fontSize:7,bold:true,color:C.ink,align:'right',margin:0});});
    slide.addShape(pptx.ShapeType.roundRect,{x:6.72,y:2.02,w:6.23,h:4.78,fill:{color:C.white},line:{color:C.border}});slide.addText('Principais causas após a fiscalização',{x:6.92,y:2.2,w:3.9,h:.24,fontSize:13,bold:true,color:C.ink,margin:0});
    const causeMax=Math.max(1,...causes.map(item=>item[1]));(causes.length?causes:[['Sem reincidência posterior',0]]).forEach((item,index)=>{const y=2.75+index*.68;slide.addText(item[0],{x:6.95,y:y,w:2.5,h:.24,fontSize:7.5,bold:true,color:C.ink,margin:0,breakLine:false,fit:'shrink'});slide.addShape(pptx.ShapeType.roundRect,{x:9.55,y:y+.02,w:2.4,h:.18,fill:{color:'E6EEEA'},line:{color:'E6EEEA'}});if(item[1])slide.addShape(pptx.ShapeType.roundRect,{x:9.55,y:y+.02,w:2.4*item[1]/causeMax,h:.18,fill:{color:C.blue},line:{color:C.blue}});slide.addText(fmtNum(item[1]),{x:11.92,y:y+.01,w:.55,h:.18,fontSize:7,bold:true,color:C.ink,align:'right',margin:0});});
    slide.addText(`Critério: ${indicatorLabel}, fonte ${sourceLabel}; vínculo pelo Número do Cliente. A incidência fiscalizada é a referência e fica excluída; somente outra incidência posterior é contabilizada.`,{x:.45,y:7.08,w:12.2,h:.18,fontSize:7,color:C.muted,italic:true,margin:0});
    const slide2=pptx.addSlide();addHeader(slide2,'Casos fiscalizados e resultado posterior',`${indicatorLabel} · registros priorizados para acompanhamento gerencial`);
    const tableRows=rows.slice(0,18).map(row=>[String(row[COLF.cliente]||''),fmtDate(row.__dataFiscalizacao),String(row[COLF.supervisor]||''),row.__matchQuality==='confirmado'?'Confirmado':row.__matchQuality==='provavel'?'Provável':'Revisão',row.__reincidiuApos?'Sim':'Não',fiscalizacaoIntervalLabel(row),String(row.__posteriorCause||'—')]);
    slide2.addTable([['Cliente','Data fiscalização','Supervisor','Vínculo','Reincidiu','Intervalo','Causa posterior'],...tableRows],{x:.38,y:1,w:12.55,h:5.75,border:{type:'solid',color:C.border,pt:.6},fill:C.white,color:C.ink,fontFace:'Arial',fontSize:7,margin:.045,align:'center',valign:'mid',rowH:.28,colW:[1.25,1.15,2.25,1.05,.8,.9,5.15],bold:false,autoFit:false});
    slide2.addShape(pptx.ShapeType.rect,{x:.38,y:1,w:12.55,h:.3,fill:{color:'EAF3EF'},line:{color:C.border,pt:.6}});slide2.addText(`Exibindo ${fmtNum(Math.min(rows.length,18))} de ${fmtNum(rows.length)} casos. A planilha completa pode ser exportada pelo dashboard.`,{x:.42,y:6.96,w:12,h:.16,fontSize:7,color:C.muted,margin:0});
    await pptx.writeFile({fileName:`Fiscalizacao_Reincidente_${stamp()}.pptx`,compression:true});setLoading(false);
  }catch(error){setLoading(false);console.error(error);alert(`Não foi possível gerar a apresentação da Fiscalização Reincidente.${error&&error.message?' Motivo: '+error.message:''}`);}
}
function renderActions(){
  const el=document.getElementById('panel-acao');if(!el)return;
  if(S.actionView==='fiscalizacao'){
    el.innerHTML=`<div class="action-page">${actionSubtabsHtml()}${renderFiscalizacao()}</div>`;
    bindFiscalizacaoInteractions();
    return;
  }
  const rows=filteredActions();
  const total=S.actions.length;
  const inProgress=S.actions.filter(a=>a.status==='Em andamento').length;
  const completed=S.actions.filter(a=>a.status==='Concluído').length;
  const confirmed=S.actions.filter(a=>a.status==='Concluído'&&hasValidValue(a.resultado)).length;
  const responsaveis=[...new Set(S.actions.map(a=>a.responsavel).filter(hasValidValue))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
  el.innerHTML=`
    <div class="action-page">
      ${actionSubtabsHtml()}
      <div class="action-head"><div><h2>Gestão de Ações de Reincidência</h2><p>Registro, acompanhamento, evidências e resultados das iniciativas</p></div></div>
      <div class="action-kpis">
        ${actionKpiHtml('Total de ações',fmtNum(total),'▣')}
        ${actionKpiHtml('Em andamento',fmtNum(inProgress),'◷','orange')}
        ${actionKpiHtml('Concluídas',fmtNum(completed),'✓')}
        ${actionKpiHtml('Impacto confirmado',fmtNum(confirmed),'◎','blue')}
      </div>
      <div class="action-toolbar">
        <input type="date" value="${esc(S.actionUI.dateFrom||'')}" aria-label="Data inicial" onchange="setActionFilter('dateFrom',this.value)">
        <input type="date" value="${esc(S.actionUI.dateTo||'')}" aria-label="Data final" onchange="setActionFilter('dateTo',this.value)">
        <select aria-label="Processo" onchange="setActionFilter('processo',this.value)"><option value="">Todos os processos</option>${actionProcesses().map(v=>`<option ${S.actionUI.processo===v?'selected':''}>${esc(v)}</option>`).join('')}</select>
        <select aria-label="Status" onchange="setActionFilter('status',this.value)"><option value="">Todos os status</option>${ACTION_MANAGEMENT_STATUSES.map(v=>`<option ${S.actionUI.status===v?'selected':''}>${v}</option>`).join('')}</select>
        <select aria-label="Responsável" onchange="setActionFilter('responsavel',this.value)"><option value="">Todos os responsáveis</option>${responsaveis.map(v=>`<option ${S.actionUI.responsavel===v?'selected':''}>${esc(v)}</option>`).join('')}</select>
        <input type="search" value="${esc(S.actionUI.search||'')}" placeholder="Buscar ação..." oninput="setActionFilter('search',this.value,true)">
      </div>
      ${renderActionManagement(rows)}
    </div>`;
}
function renderActionManagement(rows){
  return `<div class="action-management">
    <section class="action-panel"><div class="action-panel-head"><h3>Portfólio de ações</h3><span>${fmtNum(rows.length)} registro(s)</span></div>
      <div class="action-list">${rows.length?rows.map(action=>`
        <article class="action-card" onclick="openActionDetail('${action.id}')">
          ${actionThumb(action)}
          <div class="action-card-body">
            <div class="action-card-top"><h4>${esc(action.titulo)}</h4><span class="action-status ${actionStatusSlug(action.status)}">${esc(action.status)}</span></div>
            <div class="action-meta">
              <div><small>PROCESSO</small><b>${esc(action.processo||'—')}</b></div><div><small>RESPONSÁVEL</small><b>${esc(action.responsavel||'—')}</b></div>
              <div><small>INÍCIO</small><b>${actionDateLabel(action.dataInicio)}</b></div><div><small>CONCLUSÃO</small><b>${actionDateLabel(action.dataConclusao)}</b></div>
            </div>
            <div class="action-result"><b>Resultado:</b> ${esc(action.resultado||'Ainda não informado')}</div>
            <div class="action-card-foot" onclick="event.stopPropagation()"><span class="attachments">${(action.attachments||[]).length} anexo(s)</span>
              <button class="action-icon-btn" title="Ver detalhes" onclick="openActionDetail('${action.id}')">↗</button>
              <button class="action-icon-btn" title="Editar" onclick="openActionForm('${action.id}')">✎</button>
              <button class="action-icon-btn" title="Duplicar" onclick="duplicateAction('${action.id}')">⧉</button>
              <button class="action-icon-btn danger" title="Excluir" onclick="deleteAction('${action.id}')">⌫</button>
            </div>
          </div>
        </article>`).join(''):`<div class="action-empty"><b>Nenhuma ação encontrada</b>Crie uma nova ação ou ajuste os filtros aplicados.</div>`}</div>
    </section>
    <aside class="action-side">
      <div class="action-panel action-side-card"><h3>Distribuição por status</h3>${ACTION_MANAGEMENT_STATUSES.map(status=>{const count=S.actions.filter(a=>a.status===status).length,pct=totalSafe(count,S.actions.length);return `<div class="action-status-row"><span>${status}</span><span class="track"><i style="width:${pct}%"></i></span><b>${fmtNum(count)} · ${fmtPct(pct)}</b></div>`}).join('')}</div>
    </aside>
  </div>`;
}
function totalSafe(value,total){return total?value/total*100:0}
let _actionSearchTimer=null;
function setActionFilter(key,value,debounce){
  S.actionUI[key]=value;
  if(debounce){clearTimeout(_actionSearchTimer);_actionSearchTimer=setTimeout(()=>{S.actionVersion++;renderActions()},180)}
  else{S.actionVersion++;renderActions()}
}
function openActionForm(id){
  _actionEditId=id||null;_actionRemovedAttachments=new Set();
  const action=id?S.actions.find(item=>item.id===id):null;
  const value=(key)=>esc(action?.[key]||'');
  document.getElementById('modalBox').classList.add('wide');
  document.getElementById('modalTitle').textContent=action?'Editar ação':'Nova ação';
  document.getElementById('modalBody').innerHTML=`<form id="actionForm" onsubmit="event.preventDefault();saveActionForm()">
    <div class="action-form-grid">
      <div class="action-field full"><label>Título da ação *</label><input name="titulo" required value="${value('titulo')}"></div>
      <div class="action-field full"><label>Descrição da ação</label><textarea name="descricao">${value('descricao')}</textarea></div>
      <div class="action-field"><label>Data de início *</label><input type="date" name="dataInicio" required value="${actionDateValue(action?.dataInicio)}"></div>
      <div class="action-field"><label>Data de conclusão</label><input type="date" name="dataConclusao" value="${actionDateValue(action?.dataConclusao)}"></div>
      <div class="action-field"><label>Responsável *</label><input name="responsavel" required value="${value('responsavel')}" list="actionResponsibleList"><datalist id="actionResponsibleList">${[...new Set(S.actions.map(a=>a.responsavel).filter(hasValidValue))].map(v=>`<option value="${esc(v)}">`).join('')}</datalist></div>
      <div class="action-field"><label>Status *</label><select name="status">${ACTION_MANAGEMENT_STATUSES.map(v=>`<option ${action?.status===v?'selected':''}>${v}</option>`).join('')}</select></div>
      <div class="action-field"><label>Processo relacionado *</label><input name="processo" required value="${value('processo')}" list="actionProcessList"><datalist id="actionProcessList">${actionProcesses().map(v=>`<option value="${esc(v)}">`).join('')}</datalist></div>
      <div class="action-field full"><label>Observações</label><textarea name="observacoes">${value('observacoes')}</textarea></div>
      <div class="action-field full"><label>Evidências da ação executada</label><textarea name="evidencias">${value('evidencias')}</textarea></div>
      <div class="action-field full"><label>Resultado obtido</label><textarea name="resultado">${value('resultado')}</textarea></div>
      <div class="action-field full"><label>Impacto esperado</label><textarea name="impacto">${value('impacto')}</textarea></div>
      <div class="action-field full"><label>Anexos, imagens e fotos</label><input id="actionFiles" type="file" multiple accept="image/*,.pdf,.doc,.docx,.xlsx,.xls"><div class="analysis-note">Até 6 MB por arquivo. Os anexos permanecem salvos neste navegador.</div>
        <div class="action-attachments" id="actionExistingAttachments">${(action?.attachments||[]).map(file=>`<div class="action-attachment" data-attachment="${file.id}">${String(file.type||'').startsWith('image/')?`<img src="${file.data}" alt="${esc(file.name)}">`:''}<span>${esc(file.name)}</span><button type="button" onclick="removeActionAttachment('${file.id}')">×</button></div>`).join('')}</div>
      </div>
    </div>
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px"><button type="button" class="btn sm" onclick="document.getElementById('modalBg').classList.remove('show')">Cancelar</button><button type="submit" class="btn sm primary">${action?'Salvar alterações':'Criar ação'}</button></div>
  </form>`;
  document.getElementById('modalBg').classList.add('show');
}
function removeActionAttachment(id){_actionRemovedAttachments.add(id);document.querySelector(`[data-attachment="${id}"]`)?.remove()}
function fileToDataUrl(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(file)})}
async function saveActionForm(){
  const form=document.getElementById('actionForm');if(!form||!form.reportValidity())return;
  const old=_actionEditId?S.actions.find(item=>item.id===_actionEditId):null;
  const data=Object.fromEntries(new FormData(form).entries());
  const files=[...(document.getElementById('actionFiles')?.files||[])];
  const tooLarge=files.find(file=>file.size>6*1024*1024);
  if(tooLarge){alert(`O arquivo "${tooLarge.name}" excede o limite de 6 MB.`);return}
  setLoading(true,'Salvando ação…','Processando anexos e histórico',35);
  const attachments=(old?.attachments||[]).filter(file=>!_actionRemovedAttachments.has(file.id));
  try{
    for(const file of files)attachments.push({id:`att-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,name:file.name,type:file.type||'application/octet-stream',size:file.size,data:await fileToDataUrl(file)});
    const now=new Date().toISOString();
    const action={id:old?.id||`act-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,titulo:String(data.titulo||'').trim(),descricao:String(data.descricao||'').trim(),dataInicio:data.dataInicio||'',dataConclusao:data.dataConclusao||'',responsavel:String(data.responsavel||'').trim(),status:data.status||'Não iniciado',processo:String(data.processo||'').trim(),progresso:old?.progresso||0,observacoes:String(data.observacoes||'').trim(),evidencias:String(data.evidencias||'').trim(),resultado:String(data.resultado||'').trim(),impacto:String(data.impacto||'').trim(),attachments,createdAt:old?.createdAt||now,updatedAt:now,history:[...(old?.history||[])]};
    const changes=[];
    if(old){['titulo','descricao','dataInicio','dataConclusao','responsavel','status','processo','observacoes','evidencias','resultado','impacto'].forEach(key=>{if(String(old[key]??'')!==String(action[key]??''))changes.push(`${key}: "${old[key]??''}" → "${action[key]??''}"`)});if((old.attachments||[]).length!==attachments.length)changes.push(`anexos: ${(old.attachments||[]).length} → ${attachments.length}`)}
    else changes.push('Ação criada');
    action.history.unshift({at:now,actor:action.responsavel,changes});
    if(old)S.actions=S.actions.map(item=>item.id===action.id?action:item);else S.actions.unshift(action);
    S.actionAudit.unshift({at:now,actor:action.responsavel,title:action.titulo,summary:old?'Ação atualizada':'Ação criada',changes});
    S.actionVersion++;await salvarAcoesLocal();setLoading(false);document.getElementById('modalBg').classList.remove('show');renderActions();renderTopbarActions('acao');
  }catch(err){setLoading(false);console.error(err);alert('Não foi possível salvar a ação e seus anexos.')}
}
function openActionDetail(id){
  const action=S.actions.find(item=>item.id===id);if(!action)return;
  document.getElementById('modalBox').classList.add('wide');document.getElementById('modalTitle').textContent=action.titulo;
  const images=(action.attachments||[]).filter(file=>String(file.type||'').startsWith('image/'));
  document.getElementById('modalBody').innerHTML=`
    <div class="client-summary" style="grid-template-columns:repeat(3,minmax(0,1fr));margin-bottom:12px">${[['STATUS',action.status],['PROCESSO',action.processo],['RESPONSÁVEL',action.responsavel]].map(([k,v])=>`<div class="summary-card"><div class="k">${k}</div><div class="v" style="font-size:16px">${esc(v||'—')}</div></div>`).join('')}</div>
    ${(action.attachments||[]).length?`<div class="action-attachments">${(action.attachments||[]).map(file=>`<button type="button" class="action-attachment" onclick="downloadActionAttachment('${action.id}','${file.id}')">${String(file.type||'').startsWith('image/')?`<img src="${file.data}" alt="${esc(file.name)}">`:''}<span>${esc(file.name)}</span></button>`).join('')}</div>`:''}
    <div class="action-form-grid" style="margin-top:12px">${[['Descrição',action.descricao],['Observações',action.observacoes],['Evidências',action.evidencias],['Resultado obtido',action.resultado],['Impacto esperado',action.impacto]].map(([k,v])=>`<div class="action-field full"><label>${k}</label><div class="tag-note">${esc(v||'—')}</div></div>`).join('')}</div>
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px"><button class="btn sm" onclick="openActionForm('${action.id}')">Editar</button><button class="btn sm primary" onclick="document.getElementById('modalBg').classList.remove('show')">Fechar</button></div>`;
  document.getElementById('modalBg').classList.add('show');
}
function downloadActionAttachment(actionId,attachmentId){
  const action=S.actions.find(item=>item.id===actionId),file=(action?.attachments||[]).find(item=>item.id===attachmentId);
  if(!file?.data)return;
  const link=document.createElement('a');link.href=file.data;link.download=file.name||'anexo';document.body.appendChild(link);link.click();link.remove();
}
async function duplicateAction(id){
  const source=S.actions.find(item=>item.id===id);if(!source)return;
  const now=new Date().toISOString(),copy=JSON.parse(JSON.stringify(source));copy.id=`act-${Date.now()}-${Math.random().toString(36).slice(2,7)}`;copy.titulo=`${source.titulo} — cópia`;copy.status='Não iniciado';copy.progresso=0;copy.createdAt=now;copy.updatedAt=now;copy.history=[{at:now,actor:source.responsavel,changes:[`Duplicada a partir de "${source.titulo}"`]}];
  S.actions.unshift(copy);S.actionAudit.unshift({at:now,actor:copy.responsavel,title:copy.titulo,summary:'Ação duplicada'});S.actionVersion++;await salvarAcoesLocal();renderActions()
}
async function deleteAction(id){
  const action=S.actions.find(item=>item.id===id);if(!action||!confirm(`Excluir a ação "${action.titulo}"? O evento permanecerá no histórico de auditoria.`))return;
  const now=new Date().toISOString();S.actions=S.actions.filter(item=>item.id!==id);S.actionAudit.unshift({at:now,actor:action.responsavel,title:action.titulo,summary:'Ação excluída',snapshot:{titulo:action.titulo,status:action.status,processo:action.processo}});S.actionVersion++;await salvarAcoesLocal();renderActions()
}
function ensurePptxRuntime(){
  if(typeof PptxGenJS!=='undefined') return true;
  const source=document.getElementById('pptxRuntimeSource');
  if(!source) return false;
  const runtime=document.createElement('script');
  runtime.textContent=source.textContent;
  document.head.appendChild(runtime);
  runtime.remove();
  return typeof PptxGenJS!=='undefined';
}
function dashboardCanvasPng(id){
  try{
    const canvas=document.getElementById(id);
    if(!canvas||!canvas.width||!canvas.height)return '';
    return canvas.toDataURL('image/png',1.0);
  }catch(error){
    console.warn('Não foi possível capturar gráfico para o PowerPoint:',id,error);
    return '';
  }
}

async function exportDashboardPptx(){
  if(!document.getElementById('dashboardPptPage')){ alert('Abra a área Reincidente antes de exportar.'); return; }
  if(!ensurePptxRuntime()){
    alert('O componente de PowerPoint não foi carregado. Feche e abra novamente o arquivo HTML.'); return;
  }
  try{
    setLoading(true,'Gerando PowerPoint…','Montando gráficos e elementos nativos em formato 16:9',18);
    await yieldUI();
    const {base,baseIndicador}=getFiltered();
    const rankingClientes=getClientRanking();
    const totalIncid=baseIndicador.length;
    const totalReinc=rankingClientes.reduce((n,c)=>n+c.reincidencias,0);
    const pct=totalIncid?totalReinc/totalIncid*100:0;
    const monthly=computeMonthlyDashboard(base);
    const turnoDash=computeTurnoDashboard(base);
    const annual=computeAnnualComparison();
    const installationAnalysis=computeInstallationTypeAnalysis(base);
    const processAnalysis=computeProcessRanking(base);
    const topClientes=rankingClientes.slice(0,5);
    const topEquipes=applyTeamAnalysisControls(getEquipe30Ranking()).slice(0,5);
    const dashboardTeamSort=teamSortConfig();
    const causaCounts=new Map();
    if(isConnectionBasedIndicator()){
      getFilteredReincidenciaConexao().forEach(r=>causaCounts.set(r[COL2.causa],(causaCounts.get(r[COL2.causa])||0)+1));
    }else if(S.filters.parametro==='grupo'){
      getFilteredGroupRecurrences().forEach(event=>{const c=event.row[COL.causa];causaCounts.set(c,(causaCounts.get(c)||0)+1)});
    }else{
      build30DayChainGlobal(base.filter(isReincElegivel)).forEach(item=>{ if(item.classificacao==='REINCIDENTE'){const c=item.row[COL.causa];causaCounts.set(c,(causaCounts.get(c)||0)+1);} });
    }
    const causas=[...causaCounts.entries()].sort((a,b)=>b[1]-a[1]).slice(0,6);
    const totalCausas=[...causaCounts.values()].reduce((a,b)=>a+b,0)||1;
    const labels=monthly.map(m=>(MESES_NOMES[m.mes]||'?').slice(0,3)+'/'+String(m.ano).slice(2));
    const turnLabels=turnoDash.months.map(m=>(MESES_NOMES[m.mes]||'?').slice(0,3)+'/'+String(m.ano).slice(2));
    const pptx=new PptxGenJS();
    pptx.layout='LAYOUT_WIDE'; pptx.author='Equipe Operacional'; pptx.company='Equipe Operacional';
    pptx.subject='Acompanhamento de Reincidência'; pptx.title='Acompanhamento de Reincidência'; pptx.lang='pt-BR';
    const slide=pptx.addSlide();
    slide.background={color:'F1F5F3'};
    const SH=pptx.ShapeType;
    const addText=(value,x,y,w,h,opts={})=>slide.addText(String(value),Object.assign({x,y,w,h,fontFace:'Aptos',fontSize:9,color:'1A2823',margin:0,breakLine:false,fit:'shrink'},opts));
    const addCard=(x,y,w,h)=>slide.addShape(SH.roundRect,{x,y,w,h,rectRadius:.05,fill:{color:'FFFFFF'},line:{color:'DCE6E1',pt:.6}});
    const addKpi=(label,value,y,color='17241F')=>{addCard(.10,y,2.05,.55);addText(label.toUpperCase(),.22,y+.10,1.75,.12,{fontSize:7.5,bold:true,color:'7B8A83',charSpacing:.2});addText(value,.22,y+.23,1.75,.24,{fontSize:17,bold:true,color});};
    slide.addShape(SH.rect,{x:0,y:0,w:13.333,h:.08,fill:{color:'008556'},line:{color:'008556'}});
    slide.addShape(SH.rect,{x:0,y:.08,w:13.333,h:.72,fill:{color:'FFFFFF'},line:{color:'FFFFFF'}});
    slide.addShape(SH.rect,{x:.22,y:.20,w:.10,h:.42,fill:{color:'C7C7C7'},line:{color:'C7C7C7'}});
    addText('Acompanhamento de Reincidência',.45,.19,7.8,.28,{fontFace:'Aptos Display',fontSize:20,bold:true,color:'111111'});
    addText(`Visão executiva · Polo São Gonçalo · ${recurrenceIndicatorLabel()} · ${activeFilterSummaryText()||'Todos os dados'}`,.45,.51,9.7,.13,{fontSize:7.5,color:'68756F'});
    
    addKpi('Total incidências',fmtNum(totalIncid),.92);
    addKpi('Total reincidências',fmtNum(totalReinc),1.54,'D97A29');
    addKpi('% reincidência',fmtPct(pct),2.16,'046B45');
    addCard(.10,2.78,2.05,.78);
    addText(`COMPARATIVO ANUAL · JAN–${(MESES_NOMES[annual.endMonth]||'').slice(0,3).toUpperCase()}`,.22,2.88,1.78,.12,{fontSize:7.2,bold:true,color:'7B8A83'});
    addText(`${annual.current.year}\n${fmtPct(annual.current.pct)}`,.22,3.06,.72,.34,{fontSize:9,bold:true,color:'17241F'});
    addText(`${annual.previous.year}\n${fmtPct(annual.previous.pct)}`,1.10,3.06,.72,.34,{fontSize:9,bold:true,color:'17241F'});
    addText(`${annual.deltaPP>=0?'▲':'▼'} ${fmtPct(Math.abs(annual.deltaPP)).replace('%',' pp')}`,1.55,3.22,.43,.15,{fontSize:7,bold:true,color:'046B45',align:'right'});
    addCard(.10,3.64,2.05,3.68); addText('Causas mais reincidentes',.22,3.78,1.72,.16,{fontSize:9,bold:true});
    causas.forEach(([causa,q],i)=>{const y=4.08+i*.47;addText(causa,.22,y,1.50,.14,{fontSize:6.8,color:'59665F'});addText(fmtPct(q/totalCausas*100),1.73,y,.25,.14,{fontSize:6.8,bold:true,align:'right'});slide.addShape(SH.rect,{x:.22,y:y+.19,w:1.76,h:.025,fill:{color:'E7EEEA'},line:{color:'E7EEEA'}});slide.addShape(SH.rect,{x:.22,y:y+.19,w:1.76*(q/(causas[0]?.[1]||1)),h:.025,fill:{color:'046B45'},line:{color:'046B45'}});});
    addCard(2.24,.92,7.72,2.62); addText('Evolução mensal',2.38,1.05,2.2,.16,{fontSize:9,bold:true});
    if(labels.length){
      const monthlyPng=dashboardCanvasPng('chartDashboardMensal');
      if(monthlyPng){
        slide.addImage({data:monthlyPng,x:2.37,y:1.24,w:7.42,h:2.10});
      }else{
        addText('Gráfico mensal indisponível na captura.',2.55,2.05,6.9,.25,{fontSize:9,color:'75837D',align:'center'});
      }
    }
    addCard(2.24,3.62,3.34,1.55); addText('Top 5 clientes mais reincidentes',2.38,3.75,2.7,.15,{fontSize:8.5,bold:true});
    topClientes.forEach((c,i)=>{const y=4.03+i*.20;addText(c.cliente,2.38,y,1.35,.12,{fontSize:6.8,color:'59665F'});addText(`${fmtNum(c.reincidencias)} · ${fmtPct(c.pctReincidencia)}`,4.13,y,1.20,.12,{fontSize:6.8,bold:true,align:'right'});});
    addCard(5.66,3.62,4.30,1.55); addText(`Ranking de equipes · ${dashboardTeamSort.label}`,5.80,3.75,3.75,.15,{fontSize:8.2,bold:true});
    topEquipes.forEach((e,i)=>{const y=4.03+i*.20;addText(e.equipe,5.80,y,1.55,.12,{fontSize:6.8,color:'59665F'});addText(`${fmtNum(e.totalAtendimentos)} inc. · ${fmtNum(e.reincidenciasGeradas)} reinc. · ${fmtPct(e.pctReincidencia)} · ${fmtNum(e.daysWorked||0)}d`,7.30,y,2.42,.12,{fontSize:6.3,bold:true,align:'right'});});
    addCard(2.24,5.25,3.96,2.07); addText('Reincidência por turno — evolução mensal (%)',2.38,5.38,3.45,.16,{fontSize:8.5,bold:true});
    if(turnLabels.length){
      const turnoPng=dashboardCanvasPng('chartDashboardTurno');
      if(turnoPng){
        slide.addImage({data:turnoPng,x:2.37,y:5.58,w:3.66,h:1.55});
      }else{
        addText('Gráfico por turno indisponível na captura.',2.50,6.18,3.35,.20,{fontSize:7,color:'75837D',align:'center'});
      }
    }
    addCard(6.28,5.25,3.98,2.07);
    addText('Reincidências por tipo de instalação',6.42,5.38,2.62,.16,{fontSize:8.5,bold:true});
    addText(`${fmtNum(installationAnalysis.total)} analisadas`,9.15,5.39,.84,.12,{fontSize:6.3,bold:true,color:'007A50',align:'right'});
    const maxInstallation=Math.max(1,...installationAnalysis.items.map(item=>item.count));
    installationAnalysis.items.forEach((item,i)=>{
      const y=5.79+i*.32;
      addText(item.label,6.42,y,1.12,.13,{fontSize:6.8,bold:true});
      slide.addShape(SH.roundRect,{x:7.55,y:y+.02,w:1.40,h:.075,rectRadius:.02,fill:{color:'E7EEEA'},line:{color:'E7EEEA'}});
      slide.addShape(SH.roundRect,{x:7.55,y:y+.02,w:1.40*(item.count/maxInstallation),h:.075,rectRadius:.02,fill:{color:item.color.replace('#','')},line:{color:item.color.replace('#','')}});
      addText(`${fmtPct(item.pct)} · ${fmtNum(item.count)}`,9.04,y,.98,.13,{fontSize:6.8,bold:true,align:'right'});
    });
    addText('Base oficial de reincidência · campos complementados pela base principal',6.42,7.10,3.55,.11,{fontSize:5.8,color:'75837D'});
    const turnos=['Turno A','Turno B','Turno C'],turnColors=['00AEEF','003B7A','046B45'];
    turnos.forEach((turno,i)=>{const y=.92+i*.72,q=turnoDash.totals.get(turno)||0,t=turnoDash.incidentTotals.get(turno)||0;addCard(10.05,y,3.08,.63);slide.addShape(SH.rect,{x:10.05,y,w:.05,h:.63,fill:{color:turnColors[i]},line:{color:turnColors[i]}});addText(turno.toUpperCase(),10.23,y+.10,1.0,.10,{fontSize:7,bold:true,color:'7B8A83'});addText(fmtPct(t?q/t*100:0),10.23,y+.23,.85,.23,{fontSize:16,bold:true});addText(`${fmtNum(q)} reincidências de ${fmtNum(t)} incidências`,11.05,y+.31,1.62,.12,{fontSize:6.5,color:'59665F',align:'right'});});
    addCard(10.05,3.15,3.08,4.17);addText('Reincidência por Processo',10.23,3.28,2.36,.16,{fontSize:9,bold:true});
    const pptProcessSort=processSortConfig();
    addText(`Ordenação: ${pptProcessSort.label}`,10.23,3.47,2.36,.12,{fontSize:5.8,color:'75837D'});
    const pptProcesses=processAnalysis.items.slice(0,5);
    const maxPptProcess=pptProcesses.length?Math.max(0.01,...pptProcesses.map(item=>Number(item[pptProcessSort.metric]||0))):1;
    pptProcesses.forEach((item,i)=>{
      const y=3.76+i*.63;
      const primary=pptProcessSort.metric==='pctReincidence'?fmtPct(item.pctReincidence):fmtNum(item[pptProcessSort.metric]);
      addText(item.process,10.23,y,1.42,.12,{fontSize:6.8,bold:true,color:'263630'});
      addText(primary,11.92,y,.83,.12,{fontSize:6.8,bold:true,align:'right'});
      addText(`${fmtNum(item.totalIncidences)} inc. · ${fmtNum(item.recurrenceCount)} reinc. · ${fmtPct(item.pctReincidence)} · ${fmtPct(item.operationShare)} op.`,10.23,y+.16,2.32,.11,{fontSize:5.7,color:'68756F'});
      slide.addShape(SH.roundRect,{x:10.23,y:y+.34,w:2.33,h:.045,rectRadius:.02,fill:{color:'E7EEEA'},line:{color:'E7EEEA'}});
      slide.addShape(SH.roundRect,{x:10.23,y:y+.34,w:2.33*(Number(item[pptProcessSort.metric]||0)/maxPptProcess),h:.045,rectRadius:.02,fill:{color:'008556'},line:{color:'008556'}});
    });
    if(!pptProcesses.length)addText('Sem processos no filtro atual.',10.23,3.76,2.3,.2,{fontSize:8,color:'75837D'});
    setLoading(true,'Finalizando PowerPoint…','Salvando o slide com gráficos editáveis e alta definição',82);
    await pptx.writeFile({fileName:`Acompanhamento_Reincidencia_${stamp()}.pptx`});
    setLoading(false);
  }catch(err){
    console.error('Erro ao exportar PowerPoint:',err); setLoading(false);
    alert('Não foi possível gerar o PowerPoint. Detalhe técnico: '+err.message);
  }
}

/* ============================================================
   11. VISÃO CLIENTE — tabela + ranking
   ============================================================ */
const CLIENT_NEAR_OPENING_MS=2*60*60*1000;
const CLIENT_REINC_OPENING_MS=30*86400000;
const CLIENT_INTERVAL_BANDS=['Até 1h','1–4h','4–12h','12–24h','1–3 dias','4–7 dias','8–30 dias'];
function clientRowStart(r){
  let d=r.__dataInicio;
  if(!(d instanceof Date) || isNaN(d)){ d=parseDateVal(r[COL.dataInicio]); r.__dataInicio=d; }
  return d;
}
function clientRowEnd(r){
  let d=r.__dataFim;
  if(!(d instanceof Date) || isNaN(d)){ d=parseDateVal(r[COL.dataFim]); r.__dataFim=d; }
  return d;
}
function attentionNorm(v){ return v==null?'':String(v).trim().toUpperCase().replace(/\s+/g,' '); }
function sameOperationalContext(a,b){
  const causaA=attentionNorm(a[COL.causa]),causaB=attentionNorm(b[COL.causa]);
  if(causaA && causaB && causaA===causaB) return true;
  const procA=attentionNorm(a[COL.processo]),procB=attentionNorm(b[COL.processo]);
  const pontoA=attentionNorm(a[COL.pontoEletrico]),pontoB=attentionNorm(b[COL.pontoEletrico]);
  return !!(procA && procB && pontoA && pontoB && procA===procB && pontoA===pontoB);
}
function clientIntervalBand(ms){
  const h=Math.max(0,ms)/3600000;
  if(h<=1) return 'Até 1h'; if(h<=4) return '1–4h'; if(h<=12) return '4–12h'; if(h<=24) return '12–24h';
  if(h<=72) return '1–3 dias'; if(h<=168) return '4–7 dias'; if(h<=720) return '8–30 dias'; return 'Acima de 30 dias';
}
function matchesClientOpeningFilters(r){
  const f=S.filters,d=clientRowStart(r);
  if(!d) return false;
  if(f.dateFrom||f.dateTo){
    if(f.dateFrom&&d<f.dateFrom) return false;
    if(f.dateTo&&d>f.dateTo) return false;
  }else{
    if(f.anos.size&&!f.anos.has(d.getFullYear())) return false;
    if(f.meses.size&&!f.meses.has(d.getMonth()+1)) return false;
  }
  if(f.equipes.size&&!f.equipes.has(String(r[COL.equipeDesl]||'').trim())) return false;
  if(f.causas.size&&!f.causas.has(r[COL.causa])) return false;
  if(f.processos.size&&!f.processos.has(r[COL.processo])) return false;
  if(f.clienteSearch&&!String(r[COL.nCliente]||'').toLowerCase().includes(f.clienteSearch.toLowerCase())) return false;
  if(f.cliAf3minMin!=null||f.cliAf3minMax!=null){const v=Number(r[COL.cliAf3min]);if(isNaN(v))return false;if(f.cliAf3minMin!=null&&v<f.cliAf3minMin)return false;if(f.cliAf3minMax!=null&&v>f.cliAf3minMax)return false;}
  return true;
}
function analyzeClientAttention(rows){
  const valid=rows.filter(r=>!isAtendimentoRemoto(r,COL.causa) && clientRowStart(r)).slice().sort((a,b)=>clientRowStart(a)-clientRowStart(b));
  const buckets=new Map(CLIENT_INTERVAL_BANDS.map(b=>[b,0])),monthlyMap=new Map(),cases=[];
  let criticalCount=0,attentionCount=0,nearCount=0,simultaneousCount=0;
  for(let i=1;i<valid.length;i++){
    const current=valid[i],currentStart=clientRowStart(current),previous=valid[i-1],previousStart=clientRowStart(previous);
    const diff=Math.max(0,currentStart-previousStart),band=clientIntervalBand(diff),isReopening=diff<=CLIENT_REINC_OPENING_MS;
    const month=currentStart.getFullYear()+'-'+String(currentStart.getMonth()+1).padStart(2,'0');
    if(!monthlyMap.has(month)) monthlyMap.set(month,{month,total:0,critical:0,attention:0,near:0});
    const m=monthlyMap.get(month);
    if(isReopening){buckets.set(band,(buckets.get(band)||0)+1);m.total++;}
    const activePrior=valid.slice(0,i).filter(r=>{const end=clientRowEnd(r);return !end || end>=currentStart;}).reverse();
    const sameActive=activePrior.find(r=>sameOperationalContext(r,current));
    const anyActive=activePrior[0]||null;
    const near=diff<=CLIENT_NEAR_OPENING_MS,critical=!!sameActive,simultaneous=!!anyActive,attention=critical||simultaneous||near;
    const reference=sameActive||anyActive||previous;
    if(critical){criticalCount++;m.critical++;} if(attention){attentionCount++;m.attention++;} if(near){nearCount++;m.near++;} if(simultaneous) simultaneousCount++;
    if(isReopening||attention) cases.push({current,previous:reference,diffMs:diff,band,near,critical,simultaneous,isReopening,month,contextMatch:sameOperationalContext(reference,current)});
  }
  const monthly=[...monthlyMap.values()].filter(m=>m.total||m.attention);
  const totalReopenings=[...buckets.values()].reduce((a,b)=>a+b,0);
  return {validRows:valid.length,totalReopenings,criticalCount,attentionCount,nearCount,simultaneousCount,buckets,monthly,cases};
}
function aggregateClientAttention(base){
  const grouped=new Map();
  base.forEach(r=>{const c=String(r[COL.nCliente]||'').trim();if(!isValidClientId(c))return;if(!grouped.has(c))grouped.set(c,[]);grouped.get(c).push(r);});
  const clients=[];let critical=0,attention=0,near=0,reopenings=0;
  grouped.forEach((rows,cliente)=>{const analysis=analyzeClientAttention(rows);critical+=analysis.criticalCount;attention+=analysis.attentionCount;near+=analysis.nearCount;reopenings+=analysis.totalReopenings;if(analysis.attentionCount||analysis.totalReopenings)clients.push({cliente,analysis});});
  clients.sort((a,b)=>b.analysis.criticalCount-a.analysis.criticalCount||b.analysis.attentionCount-a.analysis.attentionCount||b.analysis.totalReopenings-a.analysis.totalReopenings);
  return {clients,critical,attention,near,reopenings,clientsCritical:clients.filter(c=>c.analysis.criticalCount>0).length};
}
function attentionIndicatorName(){ return recurrenceIndicatorLabel(); }
function getIndicatorAttentionRows(){
  const cacheKey=filterCacheKey()+'|principal:'+S.baseCompleta.length+'|reinc:'+S.baseReincidencia.length;
  if(_indicatorAttentionRowsCache.has(cacheKey)) return _indicatorAttentionRowsCache.get(cacheKey);
  let result;
  if(isConnectionBasedIndicator()){
    const mainByNumber=new Map();
    S.baseCompleta.forEach(r=>{if(r[COL.numero]!=null)mainByNumber.set(String(r[COL.numero]).trim(),r);});
    const seen=new Set(),rows=[];
    getFilteredReincidenciaConexao().forEach(r=>{
      const number=String(r[COL2.numero]||'').trim(),main=mainByNumber.get(number);
      /*
       * A base de reincidência é a fonte oficial do indicador Conexão.
       * A base principal apenas complementa os campos disponíveis. Quando
       * não houver vínculo pelo Número, o registro da base de reincidência
       * permanece na análise e na contagem.
       */
      if(number&&!seen.has(number)){seen.add(number);rows.push(main||r);}
    });
    result=rows;
  }else if(S.filters.parametro==='grupo'){
    result=getFilteredGroupRecurrences().map(event=>event.row);
  }else{
    const filtered=getFiltered().base.filter(isReincElegivel);
    result=build30DayChainGlobal(filtered).filter(item=>item.classificacao==='REINCIDENTE').map(item=>item.row);
  }
  _indicatorAttentionRowsCache.set(cacheKey,result);
  while(_indicatorAttentionRowsCache.size>4) _indicatorAttentionRowsCache.delete(_indicatorAttentionRowsCache.keys().next().value);
  return result;
}
function getClientAttentionOverview(){
  const key=filterCacheKey()+'|principal:'+S.baseCompleta.length+'|reinc:'+S.baseReincidencia.length;
  if(_clientAttentionCache.has(key)) return _clientAttentionCache.get(key);
  const result=aggregateClientAttention(getIndicatorAttentionRows());
  _clientAttentionCache.set(key,result);
  while(_clientAttentionCache.size>4) _clientAttentionCache.delete(_clientAttentionCache.keys().next().value);
  return result;
}
function sameCalendarDay(a,b){
  return a instanceof Date&&b instanceof Date&&!isNaN(a)&&!isNaN(b)&&a.getFullYear()===b.getFullYear()&&a.getMonth()===b.getMonth()&&a.getDate()===b.getDate();
}
function getConsolidatedAttentionCases(overview){
  const source=overview||getClientAttentionOverview(),out=[];
  source.clients.forEach(client=>client.analysis.cases.forEach(c=>{
    const currentStart=clientRowStart(c.current),previousStart=clientRowStart(c.previous);
    if(c.near&&sameCalendarDay(currentStart,previousStart)) out.push(Object.assign({cliente:client.cliente},c));
  }));
  return out.sort((a,b)=>clientRowStart(a.current)-clientRowStart(b.current));
}
function exportAttentionCasesXlsx(){
  const cases=getConsolidatedAttentionCases();
  if(!cases.length){alert('Nenhuma reincidência com abertura no mesmo dia e intervalo de até 2 horas foi encontrada nos filtros atuais.');return;}
  const filterText=activeFilterSummaryText()||'Todos os dados';
  const rows=cases.map(c=>({
    'Cliente':String(c.cliente),
    'Indicador':attentionIndicatorName(),
    'Classificação do alerta':c.critical?'Ponto crítico':c.simultaneous?'Simultânea':'Abertura próxima',
    'Incidência Atual':c.current[COL.numero],
    'Incidência Anterior':c.previous[COL.numero],
    'Data Início Atual':fmtDateTime(clientRowStart(c.current)),
    'Data Início Anterior':fmtDateTime(clientRowStart(c.previous)),
    'Data Fim Anterior':clientRowEnd(c.previous)?fmtDateTime(clientRowEnd(c.previous)):'Ainda ativa/sem encerramento',
    'Intervalo (horas)':Number((c.diffMs/3600000).toFixed(2)),
    'Faixa':c.band,
    'Causa Atual':c.current[COL.causa]||'—',
    'Causa Anterior':c.previous[COL.causa]||'—',
    'Mesmo Contexto':c.contextMatch?'Sim':'Não',
    'Processo Atual':c.current[COL.processo]||'—',
    'Processo Anterior':c.previous[COL.processo]||'—',
    'Ponto Elétrico Atual':c.current[COL.pontoEletrico]||'—',
    'Ponto Elétrico Anterior':c.previous[COL.pontoEletrico]||'—',
    'Equipe Desl. Atual':c.current[COL.equipeDesl]||'—',
    'Equipe Desl. Anterior':c.previous[COL.equipeDesl]||'—',
    'Filtros aplicados':filterText
  }));
  exportRowsXlsx(rows,`casos_reincidencia_mesmo_dia_ate_2h_${stamp()}.xlsx`,'Casos próximos');
}
function intervalDistributionHtml(analysis){
  const max=Math.max(1,...analysis.buckets.values());
  return `<div class="interval-grid">${CLIENT_INTERVAL_BANDS.map(b=>{const n=analysis.buckets.get(b)||0,pct=analysis.totalReopenings?n/analysis.totalReopenings*100:0;return `<div class="interval-item"><div class="row"><span>${b}</span><b>${fmtNum(n)} · ${fmtPct(pct)}</b></div><div class="bar"><i style="width:${n/max*100}%"></i></div></div>`;}).join('')}</div>`;
}
const REINC_BEHAVIOR_BANDS=[
  {key:'ate24h',label:'Até 24 horas',color:'#35b5df'},
  {key:'24ha4d',label:'Acima de 24h até 4 dias',color:'#0754a6'},
  {key:'4a8d',label:'Acima de 4 até 8 dias',color:'#008556'},
  {key:'8a15d',label:'Acima de 8 até 15 dias',color:'#55ad7f'},
  {key:'acima15d',label:'Acima de 15 dias',color:'#d97a29'}
];
function behaviorBandIndex(hours){
  if(hours<=24) return 0;
  if(hours<=96) return 1;
  if(hours<=192) return 2;
  if(hours<=360) return 3;
  return 4;
}
function mostFrequentEntry(map){
  let best='—',max=0;
  map.forEach((count,value)=>{if(count>max){max=count;best=value||'—';}});
  return best;
}
function computeClientBehavior(){
  const cacheKey=filterCacheKey()+'|principal:'+S.baseCompleta.length+'|reinc:'+S.baseReincidencia.length;
  if(_clientBehaviorCache.has(cacheKey)) return _clientBehaviorCache.get(cacheKey);
  const selected=getIndicatorAttentionRows().filter(r=>clientRowStart(r)&&isValidClientId(r[COL.nCliente]));
  const reincClients=new Set(selected.map(r=>String(r[COL.nCliente]).trim()));
  const openingsByClient=new Map();
  S.baseCompleta.forEach(r=>{
    const cliente=String(r[COL.nCliente]||'').trim(),start=clientRowStart(r);
    if(!isValidClientId(cliente)||!start||isAtendimentoRemoto(r,COL.causa)) return;
    if(!openingsByClient.has(cliente)) openingsByClient.set(cliente,[]);
    openingsByClient.get(cliente).push(r);
  });
  openingsByClient.forEach(rows=>rows.sort((a,b)=>clientRowStart(a)-clientRowStart(b)));
  const records=[];
  selected.forEach(reinc=>{
    const cliente=String(reinc[COL.nCliente]).trim(),start=clientRowStart(reinc),rows=openingsByClient.get(cliente)||[];
    const numero=String(reinc[COL.numero]||'').trim();
    let lo=0,hi=rows.length;
    while(lo<hi){const mid=(lo+hi)>>1;if(clientRowStart(rows[mid])<start)lo=mid+1;else hi=mid;}
    let next=null;
    for(let i=lo;i<rows.length;i++){
      const candidate=rows[i],candidateNumber=String(candidate[COL.numero]||'').trim();
      if(candidate===reinc||candidateNumber===numero) continue;
      if(clientRowStart(candidate)>=start){next=candidate;break;}
    }
    if(!next) return;
    const diffMs=Math.max(0,clientRowStart(next)-start),hours=diffMs/3600000,bandIndex=behaviorBandIndex(hours);
    records.push({cliente,reinc,next,diffMs,hours,bandIndex});
  });
  const bucketStats=REINC_BEHAVIOR_BANDS.map((band,index)=>({band,index,count:0,currentCauses:new Map(),previousCauses:new Map()}));
  const monthly=new Map();
  records.forEach(record=>{
    const stat=bucketStats[record.bandIndex];stat.count++;
    const currentCause=record.next[COL.causa]||'—',previousCause=record.reinc[COL.causa]||'—';
    stat.currentCauses.set(currentCause,(stat.currentCauses.get(currentCause)||0)+1);
    stat.previousCauses.set(previousCause,(stat.previousCauses.get(previousCause)||0)+1);
    const d=clientRowStart(record.reinc),month=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
    if(!monthly.has(month)) monthly.set(month,{total:0,counts:new Array(REINC_BEHAVIOR_BANDS.length).fill(0)});
    const m=monthly.get(month);m.total++;m.counts[record.bandIndex]++;
  });
  const denominator=records.length;
  const monthKeys=[...monthly.keys()].sort(),latestKey=monthKeys.at(-1)||null,previousKey=monthKeys.at(-2)||null;
  const latest=latestKey?monthly.get(latestKey):null,previous=previousKey?monthly.get(previousKey):null;
  const details=bucketStats.map(stat=>{
    const pct=denominator?stat.count/denominator*100:0;
    const latestPct=latest&&latest.total?latest.counts[stat.index]/latest.total*100:null;
    const previousPct=previous&&previous.total?previous.counts[stat.index]/previous.total*100:null;
    return {
      key:stat.band.key,label:stat.band.label,color:stat.band.color,count:stat.count,pct,
      currentCause:mostFrequentEntry(stat.currentCauses),previousCause:mostFrequentEntry(stat.previousCauses),
      deltaPP:latestPct!=null&&previousPct!=null?latestPct-previousPct:null
    };
  });
  const concentration=details.slice(0,2).reduce((sum,item)=>sum+item.pct,0);
  const principal=details.slice().sort((a,b)=>b.count-a.count)[0]||{label:'—',pct:0};
  const averageDays=denominator?records.reduce((sum,item)=>sum+item.diffMs,0)/denominator/86400000:0;
  const result={
    indicator:attentionIndicatorName(),selectedReincidences:selected.length,reincClients:reincClients.size,
    classifiedReincidences:denominator,classifiedClients:denominator,details,concentration,principal,averageDays,
    latestMonth:latestKey,previousMonth:previousKey,records
  };
  _clientBehaviorCache.set(cacheKey,result);
  while(_clientBehaviorCache.size>4) _clientBehaviorCache.delete(_clientBehaviorCache.keys().next().value);
  return result;
}
function behaviorPanelHtml(behavior){
  if(!behavior.classifiedReincidences){
    return `<div class="behavior-head"><div><h3>Distribuição das reincidências por faixa de tempo</h3><p>Tempo entre a ocorrência anterior e a próxima reincidência do mesmo cliente</p></div><button class="btn sm primary" onclick="exportClientBehaviorPptx()">Baixar apresentação</button></div><div class="behavior-card behavior-empty">Não há reincidências com abertura posterior identificada nos filtros atuais.</div>`;
  }
  const maxPct=Math.max(1,...behavior.details.map(d=>d.pct));
  const averageDays=Number(behavior.averageDays||0).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1});
  const ratio10=Math.max(0,Math.min(10,Math.round(behavior.concentration/10)));
  return `
    <div class="behavior-head">
      <div><h3>Distribuição das reincidências por faixa de tempo</h3><p>Tempo entre a ocorrência anterior e a próxima reincidência do mesmo cliente</p></div>
      <button class="btn sm primary" onclick="exportClientBehaviorPptx()">Baixar apresentação</button>
    </div>
    <div class="behavior-kpis">
      <div class="behavior-kpi"><div class="k">Reincidências analisadas</div><div class="v">${fmtNum(behavior.selectedReincidences)}</div></div>
      <div class="behavior-kpi blue"><div class="k">Concentração em até 4 dias</div><div class="v" style="color:#008556">${fmtPct(behavior.concentration)}</div></div>
      <div class="behavior-kpi orange"><div class="k">Faixa mais representativa</div><div class="v" style="color:#d97a29">${esc(behavior.principal.label)} <span style="font-size:14px">· ${fmtPct(behavior.principal.pct)}</span></div></div>
      <div class="behavior-kpi"><div class="k">Intervalo médio</div><div class="v" style="color:#008556">${averageDays} dias</div></div>
    </div>
    <div class="behavior-main">
      <div class="behavior-card">
        <h4>Distribuição percentual por faixa de tempo</h4>
        <div class="sub">% de reincidências · categorias mutuamente exclusivas</div>
        ${behavior.details.map(d=>`<div class="behavior-bar-row"><span>${esc(d.label)}</span><div class="behavior-track"><div class="behavior-fill" style="width:${d.pct/maxPct*100}%;background:${d.color}"></div></div><span class="behavior-pct">${fmtPct(d.pct)}</span></div>`).join('')}
      </div>
      <div class="behavior-card">
        <h4>Leitura executiva</h4>
        <div class="behavior-donut" style="--pct:${behavior.concentration.toFixed(2)}"><div class="behavior-donut-center"><b>${fmtPct(behavior.concentration)}</b><span>em até 4 dias</span></div></div>
        <div class="behavior-insight"><b>INSIGHT PRINCIPAL</b>${behavior.concentration>=50?`${ratio10} em cada 10 reincidências ocorrem nos primeiros 4 dias.`:`A maior concentração está na faixa ${esc(behavior.principal.label)}, com ${fmtPct(behavior.principal.pct)} das reincidências.`}</div>
      </div>
    </div>
    <div class="behavior-card">
      <h4>Detalhamento por faixa</h4>
      <div class="sub">Causas mais frequentes e variação percentual no último mês disponível</div>
      <div class="table-scroll compact"><table class="behavior-table"><thead><tr><th>Faixa</th><th>Reincidências</th><th>% reincidências</th><th>Causa atual mais frequente</th><th>Causa anterior mais frequente</th><th>Vs. mês anterior</th></tr></thead><tbody>
        ${behavior.details.map(d=>`<tr><td><b>${esc(d.label)}</b></td><td>${fmtNum(d.count)}</td><td><b>${fmtPct(d.pct)}</b></td><td>${esc(d.currentCause)}</td><td>${esc(d.previousCause)}</td><td>${d.deltaPP==null?'—':`${d.deltaPP>=0?'▲':'▼'} ${fmtPct(Math.abs(d.deltaPP)).replace('%',' pp')}`}</td></tr>`).join('')}
      </tbody></table></div>
    </div>
    <div class="behavior-foot">Regra: cada reincidência é classificada uma única vez pelo intervalo entre sua abertura e a próxima ocorrência do mesmo cliente. A análise respeita integralmente o indicador <b>${esc(behavior.indicator)}</b> e os filtros aplicados. Percentuais calculados sobre ${fmtNum(behavior.classifiedReincidences)} reincidência(s) com próxima abertura identificada.</div>`;
}
async function exportClientBehaviorPptx(){
  const behavior=computeClientBehavior();
  if(!behavior.classifiedReincidences){alert('Não há dados suficientes para gerar a apresentação nos filtros atuais.');return;}
  if(!ensurePptxRuntime()){alert('O componente de PowerPoint não foi carregado. Feche e abra novamente o arquivo HTML.');return;}
  try{
    setLoading(true,'Gerando apresentação…','Montando a análise de comportamento das reincidências em 16:9',20);
    await yieldUI();
    const pptx=new PptxGenJS();pptx.layout='LAYOUT_WIDE';pptx.author='Equipe Operacional';pptx.company='Equipe Operacional';pptx.subject='Distribuição das reincidências';pptx.title='Distribuição das reincidências por faixa de tempo';pptx.lang='pt-BR';
    const slide=pptx.addSlide();slide.background={color:'F1F5F3'};
    const SH=pptx.ShapeType,CT=pptx.ChartType;
    const addText=(value,x,y,w,h,opts={})=>slide.addText(String(value),Object.assign({x,y,w,h,fontFace:'Aptos',fontSize:10,color:'17241F',margin:0,fit:'shrink'},opts));
    const addCard=(x,y,w,h)=>slide.addShape(SH.roundRect,{x,y,w,h,rectRadius:.05,fill:{color:'FFFFFF'},line:{color:'DCE6E1',pt:.7}});
    slide.addShape(SH.rect,{x:0,y:0,w:13.333,h:.08,fill:{color:'008556'},line:{color:'008556'}});
    slide.addShape(SH.rect,{x:0,y:.08,w:13.333,h:.72,fill:{color:'FFFFFF'},line:{color:'FFFFFF'}});
    slide.addShape(SH.rect,{x:.22,y:.20,w:.10,h:.42,fill:{color:'C7C7C7'},line:{color:'C7C7C7'}});
    addText('Distribuição das reincidências por faixa de tempo',.45,.18,8.3,.30,{fontFace:'Aptos Display',fontSize:21,bold:true,color:'111111'});
    addText(`${behavior.indicator} · ${activeFilterSummaryText()||'Todos os dados'} · intervalo até a próxima reincidência do cliente`,.45,.51,10.3,.13,{fontSize:7.5,color:'68756F'});
    
    const averageDays=Number(behavior.averageDays||0).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1});
    const cards=[
      ['Reincidências analisadas',fmtNum(behavior.selectedReincidences),'008556'],
      ['Concentração em até 4 dias',fmtPct(behavior.concentration),'0754A6'],
      ['Faixa mais representativa',`${behavior.principal.label} · ${fmtPct(behavior.principal.pct)}`,'D97A29'],
      ['Intervalo médio',`${averageDays} dias`,'008556']
    ];
    cards.forEach((c,i)=>{const x=.22+i*3.24;addCard(x,.94,3.05,.68);slide.addShape(SH.rect,{x,y:.94,w:.05,h:.68,fill:{color:c[2]},line:{color:c[2]}});addText(c[0].toUpperCase(),x+.17,1.06,2.70,.12,{fontSize:7.2,bold:true,color:'7B8A83'});addText(c[1],x+.17,1.24,2.70,.24,{fontSize:18,bold:true,color:c[2]});});
    addCard(.22,1.78,8.35,3.35);addText('Distribuição percentual por faixa de tempo',.42,1.96,4.5,.18,{fontSize:11,bold:true});addText('% de reincidências · categorias mutuamente exclusivas',.42,2.18,4.7,.13,{fontSize:7.5,color:'7B8A83'});
    const maxBehaviorPct=Math.max(1,...behavior.details.map(d=>d.pct));
    behavior.details.forEach((d,i)=>{
      const y=2.48+i*.45;
      addText(d.label,.45,y,1.78,.18,{fontSize:8.5,color:'33463E',valign:'mid'});
      slide.addShape(SH.roundRect,{x:2.25,y:y+.02,w:5.30,h:.15,rectRadius:.03,fill:{color:'E9EFEC'},line:{color:'E9EFEC'}});
      slide.addShape(SH.roundRect,{x:2.25,y:y+.02,w:Math.max(.04,5.30*d.pct/maxBehaviorPct),h:.15,rectRadius:.03,fill:{color:d.color.replace('#','')},line:{color:d.color.replace('#','')}});
      addText(fmtPct(d.pct),7.66,y,0.62,.18,{fontSize:8.5,bold:true,color:'17241F',align:'right',valign:'mid'});
    });
    addCard(8.73,1.78,4.38,3.35);addText('Leitura executiva',8.95,1.96,2.2,.18,{fontSize:11,bold:true});
    slide.addChart(CT.doughnut,[{name:'Concentração',labels:['Até 4 dias','Acima de 4 dias'],values:[behavior.concentration/100,Math.max(0,1-behavior.concentration/100)]}],{x:9.05,y:2.25,w:2.30,h:2.05,holeSize:68,showLegend:false,showPercent:true,showValue:false,dataLabelPosition:'bestFit',dataLabelColor:'FFFFFF',dataLabelFontSize:9,chartColors:['008556','DCE6E1'],showTitle:false,showBorder:false});
    addText(`${fmtPct(behavior.concentration)} das reincidências ocorrem nos primeiros quatro dias.`,11.18,2.55,1.63,1.02,{fontSize:10,bold:true,color:'008556',valign:'mid'});
    addText('Cada reincidência é classificada uma única vez pelo intervalo observado.',8.98,4.48,3.82,.30,{fontSize:8,color:'59665F',italic:true});
    addCard(.22,5.28,12.89,1.88);addText('Detalhamento por faixa',.42,5.46,3.0,.16,{fontSize:11,bold:true});
    const tableRows=[
      [{text:'Faixa',options:{bold:true,color:'59665F'}},{text:'Reincidências',options:{bold:true,color:'59665F'}},{text:'% reincidências',options:{bold:true,color:'59665F'}},{text:'Causa atual mais frequente',options:{bold:true,color:'59665F'}},{text:'Causa anterior mais frequente',options:{bold:true,color:'59665F'}},{text:'Vs. mês anterior',options:{bold:true,color:'59665F'}}],
      ...behavior.details.map(d=>[d.label,fmtNum(d.count),fmtPct(d.pct),d.currentCause,d.previousCause,d.deltaPP==null?'—':`${d.deltaPP>=0?'▲':'▼'} ${fmtPct(Math.abs(d.deltaPP)).replace('%',' pp')}`])
    ];
    slide.addTable(tableRows,{x:.42,y:5.72,w:12.49,h:1.20,colW:[1.25,.75,.85,3.55,3.55,1.35],rowH:.17,fontFace:'Aptos',fontSize:7.2,color:'34463E',border:{type:'solid',color:'E1E9E5',pt:.4},fill:'FFFFFF',margin:.03,align:'center',valign:'mid',autoFit:false});
    addText(`Filtros aplicados integralmente ao indicador selecionado · ${behavior.classifiedReincidences} reincidência(s) com próxima abertura identificada`,.42,7.23,11.8,.12,{fontSize:7,color:'7B8A83'});
    setLoading(true,'Finalizando apresentação…','Salvando o PowerPoint com elementos editáveis',85);
    await pptx.writeFile({fileName:`Comportamento_Reincidencias_${stamp()}.pptx`,compression:true});
    setLoading(false);
  }catch(err){console.error('Erro ao exportar apresentação da Visão Cliente:',err);setLoading(false);alert('Não foi possível gerar a apresentação. Detalhe técnico: '+err.message);}
}





function diagnosticoFiltrosV25(){
  const activePanel=document.querySelector('.panel.active');
  const domTab=activePanel?.id?.replace(/^panel-/,'')||null;
  const panel=document.getElementById('panel-visaoCliente');
  return {
    domTab,
    currentTab:S.currentTab,
    mesmoObjeto:S.filters===S.filtersByTab?.visaoCliente,
    indicador:S.filters?.parametro,
    anos:[...(S.filters?.anos||[])],
    meses:[...(S.filters?.meses||[])],
    equipes:[...(S.filters?.equipes||[])],
    causas:[...(S.filters?.causas||[])],
    processos:[...(S.filters?.processos||[])],
    clienteAfetado:S.filters?.clienteAfetado,
    cacheKeyAtual:filterCacheKey(),
    cacheKeyRenderizado:panel?.dataset?.renderFilterKey||null,
    indicadorRenderizado:panel?.dataset?.renderIndicator||null
  };
}

function diagnosticoSincroniaFiltros(){
  const panel=document.getElementById('panel-visaoCliente');
  return {
    currentTab:S.currentTab,
    mesmoObjeto:S.filters===S.filtersByTab?.[S.currentTab],
    indicadorAtual:S.filters?.parametro,
    indicadorRenderizado:panel?.dataset?.renderIndicator||null,
    chaveAtual:filterCacheKey(),
    chaveRenderizada:panel?.dataset?.renderFilterKey||null,
    anos:[...(S.filters?.anos||[])],
    meses:[...(S.filters?.meses||[])],
    causas:[...(S.filters?.causas||[])],
    equipes:[...(S.filters?.equipes||[])],
    processos:[...(S.filters?.processos||[])],
    clienteAfetado:S.filters?.clienteAfetado
  };
}

function diagnosticoFiltrosVisaoClienteV2(){
  try{
    const {base,baseIndicador}=getFiltered();
    const reinc=isConnectionBasedIndicator()
      ? getFilteredReincidenciaConexao()
      : S.filters.parametro==='grupo'
        ? getFilteredGroupRecurrences()
        : [];
    const ranking=computeRanking(base,baseIndicador);
    return {
      indicador:recurrenceIndicatorLabel(),
      anos:[...S.filters.anos],
      meses:[...S.filters.meses],
      equipes:[...S.filters.equipes],
      causas:[...S.filters.causas],
      processos:[...S.filters.processos],
      clienteAfetado:S.filters.clienteAfetado,
      base:base.length,
      baseIndicador:baseIndicador.length,
      reincidencias:reinc.length,
      ranking:ranking.length
    };
  }catch(error){
    return {erro:error?.message||String(error),stack:error?.stack||''};
  }
}

function diagnosticoFiltrosVisaoCliente(){
  const f=S.filters;
  const ranking=getClientRanking();
  const base=getFiltered();
  const reinc=isConnectionBasedIndicator()
    ? getFilteredReincidenciaConexao()
    : S.filters.parametro==='grupo'
      ? getFilteredGroupRecurrences()
      : [];
  return {
    indicador:recurrenceIndicatorLabel(),
    anos:[...f.anos],
    meses:[...f.meses],
    periodo:[f.dateFrom,f.dateTo],
    equipes:[...f.equipes],
    causas:[...f.causas],
    processos:[...f.processos],
    cliente:f.clienteSearch,
    clienteAfetado:f.clienteAfetado,
    baseFiltrada:base.base.length,
    incidenciasIndicador:base.baseIndicador.length,
    reincidenciasFiltradas:reinc.length,
    clientesRanking:ranking.length,
    rankingTop5:ranking.slice(0,5)
  };
}

function diagnosticoRankingGrupoAtual(){
  const ranking=getClientRanking();
  const events=S.filters.parametro==='grupo'
    ? getFilteredGroupRecurrences()
    : S.filters.parametro==='conexao_grupo'
      ? getFilteredReincidenciaConexao()
      : [];
  return {
    indicador:recurrenceIndicatorLabel(),
    anos:[...S.filters.anos],
    meses:[...S.filters.meses],
    dateFrom:S.filters.dateFrom,
    dateTo:S.filters.dateTo,
    eventosFiltrados:events.length,
    clientesRanking:ranking.length,
    top5:ranking.slice(0,5)
  };
}

function clientGroupLegendHtml(){
  if(!['grupo','conexao_grupo'].includes(S.filters.parametro))return '';

  const codes=gcAllCorrectionCodes();
  return `<details class="client-group-legend">
    <summary>Legenda dos grupos</summary>
    <div class="client-group-legend-grid">
      ${codes.map(code=>`
        <div class="client-group-legend-item">
          ${gcGroupLogo(code,true,gcGroupLabel(code))}
          <span>${esc(gcGroupLabel(code))}</span>
        </div>`).join('')}
    </div>
  </details>`;
}

function renderVisaoCliente(){
  if(!S.baseCompleta.length) return;
  const {base, baseIndicador} = getFiltered();
  const totalIncid = baseIndicador.length;
  const ranking = getClientRanking();
  const totalReinc = ranking.reduce((a,c)=>a+c.reincidencias, 0);
  const pct = totalIncid ? (totalReinc/totalIncid*100) : 0;
  const behavior=computeClientBehavior();

  const el = document.getElementById('panel-visaoCliente');
  el.dataset.renderFilterKey=filterCacheKey();
  el.dataset.renderIndicator=S.filters.parametro||'';
  el.innerHTML = `
    ${usandoConexaoSemBase() ? `<div class="tag-note" style="background:var(--danger-bg);color:var(--danger)">⚠ Parâmetro em "Reincidência Conexão", mas nenhuma base de reincidência foi carregada. Vá em Importar base e envie a planilha de reincidência, ou troque o Parâmetro para "Geral". Os números abaixo estão zerados.</div>` : ''}
    <div class="tag-note">
      Total de incidências = registros <b>COM EQUIPE</b>, com Data Fim válida e sem Atendimento Remoto.
      Indicador ativo: <b>${esc(recurrenceIndicatorLabel())}</b>
      ${['grupo','conexao_grupo'].includes(S.filters.parametro)?' · regra: cada grupo mantém memória própria por até 30 dias; repetições do mesmo grupo contam mesmo com outros grupos entre elas.':' · janela de 30 dias conforme a regra vigente.'}
      · ${fmtNum(totalIncid)} incidências · ${fmtNum(totalReinc)} reincidências · ${fmtPct(pct)} de reincidência · ${fmtNum(ranking.length)} clientes reincidentes
      <span style="display:block;margin-top:4px;font-size:10px;color:var(--ink-faint)">
        Filtros aplicados: ${esc(activeFilterSummaryText()||'Todos os dados')}
      </span>
    </div>

    ${clientGroupLegendHtml()}
    ${behaviorPanelHtml(behavior)}

    <div class="section-title">Ranking de clientes com mais reincidência <span class="hint">clique no cliente para ver a régua do tempo</span>
      <select id="rankTopSel" style="margin-left:8px;font-size:12px;padding:4px 8px;border-radius:7px;border:1px solid var(--border)">
        ${[10,20,50,100].map(n=>`<option value="${n}" ${n===S.pager.ranking.topN?'selected':''}>Top ${n}</option>`).join('')}
        <option value="all" ${S.pager.ranking.topN==='all'?'selected':''}>Completo</option>
      </select>
    </div>
    <div class="table-scroll compact">
      <table><thead><tr>
        <th>#</th><th>Cliente</th><th class="num">Reincid.</th><th class="num">Total inc.</th>
        <th class="num">% Reincid.</th><th>Principal causa</th><th class="num">${S.filters.parametro==='grupo'?'Vínculos de grupo':'Ciclos (30 dias)'}</th>
        <th>1ª incidência</th><th>1ª equipe</th><th>Última incidência</th><th>Última equipe</th>
      </tr></thead>
      <tbody id="rankingBody"></tbody></table>
    </div>
  `;

  document.getElementById('rankTopSel').onchange = (e)=>{
    S.pager.ranking.topN = e.target.value==='all' ? 'all' : Number(e.target.value);
    renderRankingBody(ranking);
  };
  renderRankingBody(ranking);
}

function renderRankingBody(ranking){
  const topN = S.pager.ranking.topN;
  const list = topN==='all' ? ranking : ranking.slice(0, topN);
  document.getElementById('rankingBody').innerHTML = list.length ? list.map((c,i)=>`
    <tr>
      <td class="num">${i+1}</td>
      <td class="strong client-rank-link" style="cursor:pointer;color:var(--brand-dark)" data-client-rank="${encodeURIComponent(String(c.cliente||''))}">${esc(c.cliente)}</td>
      <td class="num">${fmtNum(c.reincidencias)}</td>
      <td class="num">${fmtNum(c.totalIncidencias)}</td>
      <td class="num">${fmtPct(c.pctReincidencia)}</td>
      <td>${esc(c.principalCausa||'—')}</td>
      <td class="num">${fmtNum(c.qtdCiclos)}</td>
      <td>${fmtDate(c.primeiraIncidencia)}</td>
      <td>${esc(c.primeiraEquipe||'—')}</td>
      <td>${fmtDate(c.ultimaIncidencia)}</td>
      <td>${esc(c.ultimaEquipe||'—')}</td>
    </tr>`).join('') : emptyRow(11);

  document.querySelectorAll('#rankingBody [data-client-rank]').forEach(cell=>{
    cell.onclick=(event)=>{
      event.preventDefault();
      event.stopPropagation();
      openClientTimeline(decodeURIComponent(cell.dataset.clientRank||''));
    };
  });
}

/* ============================================================
   12. RÉGUA DO TEMPO (timeline por cliente, ao clicar)
   ============================================================ */
function pluraliza(n, singular, plural){ return n===1 ? singular : plural; }

function activeFilterSummaryText(){
  const f = S.filters;
  const parts = [];
  parts.push('Indicador: '+recurrenceIndicatorLabel(f.parametro));
  if(f.dateFrom || f.dateTo) parts.push('Período: '+(f.dateFrom?fmtDate(f.dateFrom):'…')+' – '+(f.dateTo?fmtDate(f.dateTo):'…'));
  else {
    if(f.anos.size) parts.push('Ano: '+[...f.anos].sort((a,b)=>a-b).join(', '));
    if(f.meses.size) parts.push('Mês: '+[...f.meses].sort((a,b)=>a-b).map(m=>MESES_NOMES[m]).join(', '));
  }
  if(f.equipes.size) parts.push('Equipe: '+f.equipes.size+' selecionada(s)');
  if(f.causas.size) parts.push('Causa: '+f.causas.size+' selecionada(s)');
  if(f.processos.size) parts.push('Processo: '+f.processos.size+' selecionado(s)');
  if(f.nts?.size) parts.push('NT: '+[...f.nts].join(', '));
  if(f.defeitoConexao&&f.parametro==='conexao_grupo')parts.push('Defeito Conexão');
  if(f.cliAf3minMin!=null || f.cliAf3minMax!=null) parts.push('Cli Af 3 min: '+(f.cliAf3minMin!=null?f.cliAf3minMin:'…')+' – '+(f.cliAf3minMax!=null?f.cliAf3minMax:'…'));
  return parts.join(' · ');
}

/* Reincidência de 30 dias corridos a partir da Data Fim anterior — usada
   SOMENTE na régua do tempo (visual por cliente). O motor principal
   (ranking, tabela, totais) continua contando dentro do mês civil. */
const JANELA_TIMELINE_MS = 30 * 86400000;
function compute30DayChain(rows){
  let buf = [];
  const closeCycle = ()=>{
    if(!buf.length) return;
    const n = buf.length;
    buf.forEach((row,i)=>{
      row.__tlPosicao = i;
      row.__tlQtdCiclo = n;
      row.__tlDiasDesdeAnterior = null;
      if(i===0){
        row.__tlClassificacao = 'GERADORA';
        row.__tlIncGeradora = row[COL.numero];
        row.__tlEquipeGeradora = row[COL.equipeDesl];
      } else {
        row.__tlClassificacao = 'REINCIDENTE';
        row.__tlIncGeradora = buf[i-1][COL.numero];
        row.__tlEquipeGeradora = buf[i-1][COL.equipeDesl];
        row.__tlDiasDesdeAnterior = Math.floor((row.__dataFim - buf[i-1].__dataFim)/86400000);
      }
    });
    buf = [];
  };
  for(const row of rows){
    if(buf.length===0){ buf.push(row); continue; }
    const diff = row.__dataFim - buf[buf.length-1].__dataFim;
    if(diff <= JANELA_TIMELINE_MS) buf.push(row);
    else { closeCycle(); buf.push(row); }
  }
  closeCycle();
}

let _clienteDetailCtx = null;
function getClientReincidenceRows(cliente, elegiveis){
  if(S.filters.parametro==='grupo'){
    return getFilteredGroupRecurrences().filter(event=>gcClientKey(event.client)===gcClientKey(cliente)).map(event=>event.row);
  }
  if(!isConnectionBasedIndicator()){
    return elegiveis.filter(r=>r.__tlClassificacao==='REINCIDENTE');
  }
  const porNumero = new Map();
  for(const r of S.baseCompleta){
    if(r[COL.numero]!=null) porNumero.set(String(r[COL.numero]).trim(), r);
  }
  return getFilteredReincidenciaConexao()
    .filter(r=>String(r[COL2.nCliente]||'').trim()===cliente)
    .map(r=>porNumero.get(String(r[COL2.numero]||'').trim()) || r);
}
function openClientTimeline(cliente){
  try{
  cliente = String(cliente||'').trim();
  if(!isValidClientId(cliente)) return;
  const allRows = S.baseCompleta.filter(r=>String(r[COL.nCliente]||'').trim()===cliente);
  const rows = allRows.filter(matchesFilters);
  const filterSummary = activeFilterSummaryText();

  document.getElementById('modalBox').classList.add('wide');
  document.getElementById('modalTitle').textContent = 'Cliente '+cliente;

  if(!rows.length){
    document.getElementById('modalBody').innerHTML = `
      ${filterSummary?`<div class="tag-note">Filtro ativo: ${esc(filterSummary)}</div>`:''}
      <div class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/></svg>
        <div class="t1">Nenhuma incidência deste cliente no filtro atual</div>
        <div class="t2">Este cliente tem ${fmtNum(allRows.length)} incidência(s) fora do filtro selecionado. Ajuste ou limpe os filtros para vê-las.</div>
      </div>`;
    document.getElementById('modalBg').classList.add('show');
    return;
  }
  rows.sort((a,b)=> (a.__dataFim||0) - (b.__dataFim||0));

  const indicadorRows = rows.filter(isIndicatorRow);
  const elegiveis = rows.filter(isReincElegivel);
  if(S.filters.parametro==='grupo'){
    const clientEvents=getFilteredGroupRecurrences()
      .filter(item=>gcClientKey(item.client)===gcClientKey(cliente))
      .sort((a,b)=>(a.current?.__dataFim||0)-(b.current?.__dataFim||0));

    const eventByCurrent=new Map(
      clientEvents.map(ev=>[normalizeNumero(ev.current?.[COL.numero]),ev])
    );

    elegiveis.forEach((row,index)=>{
      const key=normalizeNumero(row?.[COL.numero]);
      const ev=eventByCurrent.get(key);

      row.__tlPosicao=index;
      row.__tlQtdCiclo=elegiveis.length;

      if(ev){
        row.__tlClassificacao='REINCIDENTE';
        row.__tlIncGeradora=ev.previous?.[COL.numero]||row[COL.numero];
        row.__tlEquipeGeradora=ev.previous?.[COL.equipeDesl]||row[COL.equipeDesl];
        row.__tlDiasDesdeAnterior=ev.diasDesdeAnterior;
        row.__grupoMesId='grupo-'+normalizeNumero(ev.previous?.[COL.numero]||row[COL.numero]);
      }else{
        row.__tlClassificacao='GERADORA';
        row.__tlIncGeradora=row[COL.numero];
        row.__tlEquipeGeradora=row[COL.equipeDesl];
        row.__tlDiasDesdeAnterior=null;
        row.__grupoMesId='grupo-'+key;
      }
    });

    for(const ev of clientEvents){
      const prevKey=normalizeNumero(ev.previous?.[COL.numero]);
      const currKey=normalizeNumero(ev.current?.[COL.numero]);
      const prevRow=elegiveis.find(r=>normalizeNumero(r?.[COL.numero])===prevKey);
      const currRow=elegiveis.find(r=>normalizeNumero(r?.[COL.numero])===currKey);
      if(prevRow&&currRow){
        const gid='grupo-'+prevKey;
        prevRow.__grupoMesId=gid;
        currRow.__grupoMesId=gid;
      }
    }
  }else compute30DayChain(elegiveis);
  const reincRows = getClientReincidenceRows(cliente, elegiveis)
    .slice().sort((a,b)=>(b.__dataFim||0)-(a.__dataFim||0));
  const reincCount = reincRows.length;
  const primeira = rows.find(r=>r.__dataFim);
  const ultima = [...rows].reverse().find(r=>r.__dataFim);

  _clienteDetailCtx = {
    cliente,
    indicadorRows: indicadorRows.slice().sort((a,b)=>(b.__dataFim||0)-(a.__dataFim||0)),
    baseRows: rows.slice().sort((a,b)=>(b.__dataFim||0)-(a.__dataFim||0)),
    reincRows,
    activeSubtab:'regua'
  };
  S.pager.clienteGeral = {page:1, size:50};
  S.pager.clienteReinc = {page:1, size:50};
  S.sort.clienteGeral = {key:COL.dataFim, dir:-1};
  S.sort.clienteReinc = {key:COL.dataFim, dir:-1};

  const groups = new Map();
  elegiveis.forEach(r=>{
    if(!groups.has(r.__grupoMesId)) groups.set(r.__grupoMesId, []);
    groups.get(r.__grupoMesId).push(r);
  });

  let reguaHtml = `
    ${filterSummary?`<div class="tag-note">Filtro ativo: ${esc(filterSummary)} — mostrando apenas incidências dentro deste filtro</div>`:''}
    <div class="tag-note">Reincidência considera 30 dias corridos a partir da Data Fim anterior — mesma regra do ranking. Os resumos abaixo agrupam visualmente por mês civil, mas a classificação Geradora/Reincidente segue os 30 dias (por isso um ciclo pode atravessar a virada do mês).</div>
  `;

  if(!groups.size){
    reguaHtml += `<div class="empty-state"><div class="t1">Sem incidências elegíveis para análise</div><div class="t2">Todas as ocorrências deste cliente foram excluídas (causa, sem equipe deslocada ou data inválida)</div></div>`;
  } else {
    for(const [gid, grows] of groups){
      const mesNum = grows[0].__mes, nomeMes = MESES_NOMES[mesNum]||'';
      const n = grows.length;
      const m = grows.filter(r=>r.__tlClassificacao==='REINCIDENTE').length;
      reguaHtml += `
        <div class="month-block">
          <div class="month-resumo-wrap">
            <div class="month-resumo">Resumo — <span class="n">${n}</span> ${pluraliza(n,'incidência','incidências')} no mês de ${nomeMes} — <span class="n">${m}</span> ${pluraliza(m,'reincidência','reincidências')} <span style="opacity:.7;font-weight:400">(30 dias)</span></div>
            <div class="month-chain-pad">
              <div class="chain">
                ${grows.map(r=>`
                  <div class="chain-node" style="cursor:pointer" onclick='openRowModal(${JSON.stringify(r[COL.numero])})' title="Clique para ver todas as informações desta incidência">
                    <div class="ord">${badgeHtml(r.__tlClassificacao)} · Posição ${r.__tlPosicao}</div>
                    <div class="causa">${esc(r[COL.causa]||'—')}</div>
                    <div class="meta">
                      <b>${esc(r[COL.numero])}</b><br>
                      ${fmtDate(r.__dataFim)}<br>
                      Equipe desl.: ${hasValidValue(r[COL.equipeDesl]) ? `<button class="table-link" onclick='event.stopPropagation();openEquipeDetail(${JSON.stringify(String(r[COL.equipeDesl]).trim())})'>${esc(r[COL.equipeDesl])}</button>` : '—'}<br>
                      Inc. geradora: ${esc(r.__tlIncGeradora)}<br>
                      AL: ${esc(r[COL.al]||'—')}<br>
                      Ponto Elétrico: ${esc(r[COL.pontoEletrico]||'—')}<br>
                      Processo: ${esc(r[COL.processo]||'—')}<br>
                      ${r.__tlDiasDesdeAnterior!=null ? `+${r.__tlDiasDesdeAnterior} dia(s) da anterior`:'Início do ciclo (30 dias)'}
                    </div>
                    <div class="obs">${esc(r[COL.observacao]) || '—'}${r.__obsEorder ? `<br><b style="font-style:normal;color:var(--brand-dark)">Obs. Eorder:</b> ${esc(r.__obsEorder)}` : ''}</div>
                  </div>`).join('')}
              </div>
            </div>
          </div>
        </div>`;
    }
  }

  const naoAnalisadas = rows.filter(r=>!isReincElegivel(r));
  if(naoAnalisadas.length){
    reguaHtml += `
    <div class="section-title" style="margin-top:8px">Outras ocorrências <span class="hint">Causa fora da lista permitida para reincidência / sem equipe deslocada / sem Data Fim — não entram na análise</span></div>
    <div class="table-scroll compact">
      <table><thead><tr><th>Número</th><th>Data Fim</th><th>Causa</th><th>Equipe Desl.</th></tr></thead>
      <tbody>${naoAnalisadas.map(r=>`<tr style="cursor:pointer" onclick='openRowModal(${JSON.stringify(r[COL.numero])})' title="Clique para ver todas as informações"><td class="strong">${esc(r[COL.numero])}</td><td>${fmtDate(r.__dataFim)}</td><td>${esc(r[COL.causa]||'—')}</td><td>${hasValidValue(r[COL.equipeDesl]) ? `<button class="table-link" onclick='event.stopPropagation();openEquipeDetail(${JSON.stringify(String(r[COL.equipeDesl]).trim())})'>${esc(r[COL.equipeDesl])}</button>` : '—'}</td></tr>`).join('')}</tbody></table>
    </div>`;
  }

  const body = `
    <div class="client-summary" style="grid-template-columns:repeat(4,minmax(0,1fr))">
      <div class="mini-kpi"><div class="l">Total incidências</div><div class="v">${fmtNum(indicadorRows.length)}</div></div>
      <div class="mini-kpi"><div class="l">Reincidências (30 dias)</div><div class="v" style="color:var(--reinc)">${fmtNum(reincCount)}</div></div>
      <div class="mini-kpi"><div class="l">Primeira incidência</div><div class="v" style="font-size:15px">${primeira?fmtDate(primeira.__dataFim):'—'}</div></div>
      <div class="mini-kpi"><div class="l">Última incidência</div><div class="v" style="font-size:15px">${ultima?fmtDate(ultima.__dataFim):'—'}</div></div>
    </div>
    <div class="subtabs">
      <button class="subtab-btn active" id="subtabBtnRegua">Régua do tempo</button>
      <button class="subtab-btn" id="subtabBtnClienteGeral">Base completa <span class="subtab-count">${fmtNum(rows.length)}</span></button>
      <button class="subtab-btn" id="subtabBtnClienteReinc">Base reincidente <span class="subtab-count">${fmtNum(reincRows.length)}</span></button>
      <span style="flex:1"></span>
      <button class="btn sm primary" id="btnExportClienteDetailXlsx" style="display:none">Exportar Excel</button>
    </div>
    <div id="subtabPanelRegua">${reguaHtml}</div>
    <div id="subtabPanelClienteGeral" style="display:none"></div>
    <div id="subtabPanelClienteReinc" style="display:none"></div>
  `;
  document.getElementById('modalBody').innerHTML = body;
  document.getElementById('modalBg').classList.add('show');

  document.getElementById('subtabBtnRegua').onclick = ()=>switchClienteDetailSubtab('regua');
  document.getElementById('subtabBtnClienteGeral').onclick = ()=>switchClienteDetailSubtab('geral');
  document.getElementById('subtabBtnClienteReinc').onclick = ()=>switchClienteDetailSubtab('reinc');
  document.getElementById('btnExportClienteDetailXlsx').onclick = ()=>exportClienteDetailXlsx();
  }catch(error){
    console.error('Erro ao abrir detalhe do cliente:',error);
    const modalBody=document.getElementById('modalBody');
    const modalTitle=document.getElementById('modalTitle');
    if(modalTitle)modalTitle.textContent='Cliente '+String(cliente||'');
    if(modalBody)modalBody.innerHTML=`<div class="empty-state"><div class="t1">Não foi possível abrir o detalhe do cliente</div><div class="t2">${esc(error?.message||String(error))}</div></div>`;
    document.getElementById('modalBg')?.classList.add('show');
  }
}

function switchClienteDetailSubtab(tab){
  if(!_clienteDetailCtx) return;
  _clienteDetailCtx.activeSubtab = tab;
  document.getElementById('subtabBtnRegua').classList.toggle('active', tab==='regua');
  document.getElementById('subtabBtnClienteGeral').classList.toggle('active', tab==='geral');
  document.getElementById('subtabBtnClienteReinc').classList.toggle('active', tab==='reinc');
  document.getElementById('subtabPanelRegua').style.display = tab==='regua' ? '' : 'none';
  document.getElementById('subtabPanelClienteGeral').style.display = tab==='geral' ? '' : 'none';
  document.getElementById('subtabPanelClienteReinc').style.display = tab==='reinc' ? '' : 'none';
  document.getElementById('btnExportClienteDetailXlsx').style.display = tab==='regua' ? 'none' : '';
  if(tab==='geral') renderClienteDetailGeral();
  if(tab==='reinc') renderClienteDetailReinc();
}

function renderClienteDetailGeral(){
  if(!_clienteDetailCtx) return;
  let rows = _clienteDetailCtx.baseRows.slice();
  rows = sortRows(rows, S.sort.clienteGeral.key, S.sort.clienteGeral.dir);
  const cols = getFullBaseColumns(rows.length ? rows : S.baseCompleta);
  const size = S.pager.clienteGeral.size;
  const totalPages = Math.max(1, Math.ceil(rows.length/size));
  S.pager.clienteGeral.page = Math.min(S.pager.clienteGeral.page, totalPages);
  const pageRows = rows.slice((S.pager.clienteGeral.page-1)*size, S.pager.clienteGeral.page*size);

  document.getElementById('subtabPanelClienteGeral').innerHTML = `
    <div class="tag-note">Tabela completa: todas as colunas da base principal. Clique em uma incidência, cliente ou equipe para abrir seus detalhes.</div>
    <div class="table-scroll compact"><table><thead><tr>${sortHeaderHtml(cols,'clienteGeral')}</tr></thead>
      <tbody>${pageRows.length ? pageRows.map(r=>`
        <tr style="cursor:pointer" onclick='openRowModal(${JSON.stringify(r[COL.numero])})'>
          ${cols.map(c=>`<td class="${c.key===COL.numero?'strong':''}">${fullBaseCellHtml(r,c.key)}</td>`).join('')}
        </tr>`).join('') : `<tr><td colspan="${cols.length}" style="text-align:center;padding:30px;color:var(--ink-faint)">Nenhuma incidência no filtro atual</td></tr>`}</tbody>
    </table></div>
    ${pagerHtml(S.pager.clienteGeral.page, totalPages, rows.length, 'clienteGeral')}
  `;
  wireSortHeaders('clienteGeral', renderClienteDetailGeral);
  wirePager('clienteGeral', renderClienteDetailGeral);
}

function renderClienteDetailReinc(){
  if(!_clienteDetailCtx) return;
  let rows = _clienteDetailCtx.reincRows.slice();
  rows = sortRows(rows, S.sort.clienteReinc.key, S.sort.clienteReinc.dir);
  const cols = getFullBaseColumns(rows.length ? rows : S.baseCompleta);
  const size = S.pager.clienteReinc.size;
  const totalPages = Math.max(1, Math.ceil(rows.length/size));
  S.pager.clienteReinc.page = Math.min(S.pager.clienteReinc.page, totalPages);
  const pageRows = rows.slice((S.pager.clienteReinc.page-1)*size, S.pager.clienteReinc.page*size);

  document.getElementById('subtabPanelClienteReinc').innerHTML = `
    <div class="tag-note">Somente registros contabilizados como reincidência no parâmetro e nos filtros atuais. Atendimento remoto permanece excluído.</div>
    <div class="table-scroll compact"><table><thead><tr>${sortHeaderHtml(cols,'clienteReinc')}</tr></thead>
      <tbody>${pageRows.length ? pageRows.map(r=>`
        <tr style="cursor:pointer" onclick='openRowModal(${JSON.stringify(r[COL.numero])})'>
          ${cols.map(c=>`<td class="${c.key===COL.numero?'strong':''}">${fullBaseCellHtml(r,c.key)}</td>`).join('')}
        </tr>`).join('') : `<tr><td colspan="${cols.length}" style="text-align:center;padding:30px;color:var(--ink-faint)">Nenhuma reincidência no filtro atual</td></tr>`}</tbody>
    </table></div>
    ${pagerHtml(S.pager.clienteReinc.page, totalPages, rows.length, 'clienteReinc')}
  `;
  wireSortHeaders('clienteReinc', renderClienteDetailReinc);
  wirePager('clienteReinc', renderClienteDetailReinc);
}

function exportClienteDetailXlsx(){
  if(!_clienteDetailCtx) return;
  const {cliente, baseRows, reincRows, activeSubtab} = _clienteDetailCtx;
  const source = activeSubtab==='reinc' ? reincRows : baseRows;
  const rows = source.map(fullBaseExportRow);
  if(!rows.length){ alert('Nenhuma incidência para exportar no filtro atual.'); return; }
  const sufixo = activeSubtab==='reinc' ? 'base_reincidente' : 'base_completa';
  exportRowsXlsx(rows, `cliente_${cliente}_${sufixo}_${stamp()}.xlsx`, activeSubtab==='reinc'?'Base Reincidente':'Base Completa');
}

/* ============================================================
   13. ROW DETAIL MODAL
   ============================================================ */
function openRowModal(numero){
  const key=normalizeNumero(numero);
  const row = S.baseCompleta.find(r=>normalizeNumero(r[COL.numero])===key);
  if(!row){ alert('Esta incidência não foi localizada na base principal carregada.'); return; }
  const derived = [
    ['Classificação', badgeHtml(row.__classificacao)],
    ['Grupo cliente-mês', row.__grupoMesId||'—'],
    ['Posição no mês', row.__posicaoReinc!=null?row.__posicaoReinc:'—'],
    ['Inc. Geradora', row.__incGeradora||'—'],
    ['Equipe Geradora', row.__equipeGeradora||'—'],
    ['Dias desde a anterior', row.__diasDesdeAnterior!=null?row.__diasDesdeAnterior:'—'],
    ['Observação Eorder', row.__obsEorder ? esc(row.__obsEorder) : '—'],
  ];
  let fields = derived.map(([k,v])=>`<div class="mfield"><div class="k">${k}</div><div class="v">${v}</div></div>`).join('');
  fields += Object.keys(row).filter(k=>!k.startsWith('__')).map(k=>{
    let v = row[k];
    if(v instanceof Date) v = fmtDateTime(v);
    return `<div class="mfield"><div class="k">${esc(k)}</div><div class="v">${esc(v==null?'—':v)}</div></div>`;
  }).join('');
  document.getElementById('modalBox').classList.remove('wide');
  document.getElementById('modalTitle').textContent = 'Incidência '+numero;
  document.getElementById('modalBody').innerHTML = fields;
  document.getElementById('modalBg').classList.add('show');
}
document.getElementById('modalClose').onclick = ()=>{document.getElementById('modalBg').classList.remove('show');document.getElementById('modalBox').classList.remove('o2-expanded-modal','reinc-expanded-modal')};
document.getElementById('modalBg').addEventListener('click', e=>{ if(e.target.id==='modalBg'){e.currentTarget.classList.remove('show');document.getElementById('modalBox').classList.remove('o2-expanded-modal','reinc-expanded-modal')} });

/* ============================================================
   13B. VISÃO EQUIPE — ranking + casos gerados
   ============================================================ */
function countTeamWorkedDays(rows){
  const days=new Set();
  for(const row of rows||[]){
    const date=row&&row.__dataFim;
    if(!(date instanceof Date)||isNaN(date))continue;
    days.add(`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`);
  }
  return days.size;
}
function teamMetricValue(item,metric){
  if(metric==='pct')return Number(item.pct??item.pctReincidencia??0);
  if(metric==='reinc')return Number(item.count??item.reincidenciasGeradas??0);
  return Number(item.totalIncidences??item.totalAtendimentos??0);
}
function teamSortConfig(){
  const value=S.teamUI?.sort||'pct_desc';
  const [metric,direction]=value.split('_');
  const labels={
    pct_desc:'Maior percentual de reincidência',
    reinc_desc:'Maior quantidade de reincidências',
    incidents_desc:'Maior quantidade de incidências',
    pct_asc:'Menor percentual de reincidência',
    reinc_asc:'Menor quantidade de reincidências',
    incidents_asc:'Menor quantidade de incidências'
  };
  return {metric,direction,label:labels[value]||labels.pct_desc};
}
function teamRankingComparator(a,b){
  const cfg=teamSortConfig(),av=teamMetricValue(a,cfg.metric),bv=teamMetricValue(b,cfg.metric);
  const primary=cfg.direction==='asc'?av-bv:bv-av;
  if(primary)return primary;
  const pctDiff=teamMetricValue(b,'pct')-teamMetricValue(a,'pct');
  if(pctDiff)return pctDiff;
  const reincDiff=teamMetricValue(b,'reinc')-teamMetricValue(a,'reinc');
  if(reincDiff)return reincDiff;
  return String(a.team||a.equipe||'').localeCompare(String(b.team||b.equipe||''),'pt-BR');
}
function applyTeamAnalysisControls(items){
  const minIncidents=Math.max(0,Number(S.teamUI?.minIncidents)||0);
  const minDays=Math.max(0,Number(S.teamUI?.minDays)||0);
  return (items||[]).filter(item=>
    teamMetricValue(item,'incidents')>=minIncidents &&
    Number(item.daysWorked||0)>=minDays
  ).slice().sort(teamRankingComparator);
}
function dashboardTeamControlsHtml(){
  const ui=S.teamUI||{minIncidents:0,minDays:0,sort:'pct_desc'};
  return `
    <div class="ppt-team-filter" aria-label="Critérios locais do ranking de equipes">
      <label class="ppt-team-filter-field" title="Mínimo de incidências">
        <span>Inc. mín.</span>
        <input id="dashboardTeamMinIncidents" type="number" min="0" step="1" list="dashboardTeamIncidencePresets" value="${Number(ui.minIncidents)||0}" aria-label="Mínimo de incidências">
        <datalist id="dashboardTeamIncidencePresets"><option value="0"><option value="50"><option value="100"><option value="200"><option value="300"></datalist>
      </label>
      <label class="ppt-team-filter-field" title="Mínimo de dias trabalhados">
        <span>Dias mín.</span>
        <input id="dashboardTeamMinDays" type="number" min="0" step="1" list="dashboardTeamDaysPresets" value="${Number(ui.minDays)||0}" aria-label="Mínimo de dias trabalhados">
        <datalist id="dashboardTeamDaysPresets"><option value="0"><option value="5"><option value="10"><option value="15"><option value="20"></datalist>
      </label>
      <label class="ppt-team-filter-field" title="Ordenar ranking por">
        <span>Ordenar por</span>
        <select id="dashboardTeamSortMode" aria-label="Ordenar ranking por">
          ${[
            ['pct_desc','Maior % reincidência'],
            ['reinc_desc','Mais reincidências'],
            ['incidents_desc','Mais incidências'],
            ['pct_asc','Menor % reincidência'],
            ['reinc_asc','Menos reincidências'],
            ['incidents_asc','Menos incidências']
          ].map(([value,label])=>`<option value="${value}" ${ui.sort===value?'selected':''}>${label}</option>`).join('')}
        </select>
      </label>
      <button class="ppt-team-filter-reset" id="dashboardTeamResetControls" type="button" title="Limpar critérios" aria-label="Limpar critérios">↺</button>
    </div>`;
}
function wireDashboardTeamControls(){
  const update=()=>{
    S.teamUI.minIncidents=Math.max(0,Math.floor(Number(document.getElementById('dashboardTeamMinIncidents')?.value)||0));
    S.teamUI.minDays=Math.max(0,Math.floor(Number(document.getElementById('dashboardTeamMinDays')?.value)||0));
    S.teamUI.sort=document.getElementById('dashboardTeamSortMode')?.value||'pct_desc';
    renderDashboard();
  };
  const minInc=document.getElementById('dashboardTeamMinIncidents');
  const minDays=document.getElementById('dashboardTeamMinDays');
  const sort=document.getElementById('dashboardTeamSortMode');
  const reset=document.getElementById('dashboardTeamResetControls');
  if(minInc)minInc.onchange=update;
  if(minDays)minDays.onchange=update;
  if(sort)sort.onchange=update;
  if(reset)reset.onclick=()=>{S.teamUI={minIncidents:0,minDays:0,sort:'pct_desc'};renderDashboard();};
}
function teamControlsHtml(){
  const ui=S.teamUI||{minIncidents:0,minDays:0,sort:'pct_desc'};
  return `
    <div class="team-analysis-controls">
      <div class="intro"><b>Critérios locais da análise de equipes</b><span>Compartilhados entre Visão Geral e Visão Equipe, além dos filtros gerais. Dias trabalhados = datas distintas da coluna Data Fim. Os valores mínimos são inclusivos.</span></div>
      <div class="team-control-field"><label>Mínimo de incidências</label><input id="teamMinIncidents" type="number" min="0" step="1" list="teamIncidencePresets" value="${Number(ui.minIncidents)||0}"><datalist id="teamIncidencePresets"><option value="0"><option value="50"><option value="100"><option value="200"><option value="300"></datalist></div>
      <div class="team-control-field"><label>Mínimo de dias trabalhados</label><input id="teamMinDays" type="number" min="0" step="1" list="teamDaysPresets" value="${Number(ui.minDays)||0}"><datalist id="teamDaysPresets"><option value="0"><option value="5"><option value="10"><option value="15"><option value="20"></datalist></div>
      <div class="team-control-field"><label>Ordenar ranking por</label><select id="teamSortMode">
        ${[
          ['pct_desc','Maior percentual de reincidência'],
          ['reinc_desc','Maior quantidade de reincidências'],
          ['incidents_desc','Maior quantidade de incidências'],
          ['pct_asc','Menor percentual de reincidência'],
          ['reinc_asc','Menor quantidade de reincidências'],
          ['incidents_asc','Menor quantidade de incidências']
        ].map(([value,label])=>`<option value="${value}" ${ui.sort===value?'selected':''}>${label}</option>`).join('')}
      </select></div>
      <button class="btn sm" id="teamResetControls">Limpar critérios</button>
    </div>`;
}
function wireTeamControls(){
  const update=()=>{
    S.teamUI.minIncidents=Math.max(0,Math.floor(Number(document.getElementById('teamMinIncidents')?.value)||0));
    S.teamUI.minDays=Math.max(0,Math.floor(Number(document.getElementById('teamMinDays')?.value)||0));
    S.teamUI.sort=document.getElementById('teamSortMode')?.value||'pct_desc';
    renderVisaoEquipe();
  };
  const minInc=document.getElementById('teamMinIncidents'),minDays=document.getElementById('teamMinDays'),sort=document.getElementById('teamSortMode'),reset=document.getElementById('teamResetControls');
  if(minInc)minInc.onchange=update;
  if(minDays)minDays.onchange=update;
  if(sort)sort.onchange=update;
  if(reset)reset.onclick=()=>{S.teamUI={minIncidents:0,minDays:0,sort:'pct_desc'};renderVisaoEquipe();};
}
function computeTeamIncidenceStats(){
  const cacheKey=filterCacheKey();
  if(_teamIncidenceStatsCache.has(cacheKey))return _teamIncidenceStatsCache.get(cacheKey);
  const rows=getFiltered().baseIndicador;
  const byTeam=new Map(),byProcess=new Map();
  for(const row of rows){
    const team=String(row[COL.equipeDesl]||'').trim();
    if(!hasValidValue(team))continue;
    if(!byTeam.has(team))byTeam.set(team,[]);
    byTeam.get(team).push(row);
    const process=teamComparisonProcess(row[COL.processo]);
    if(!process)continue;
    if(!byProcess.has(process))byProcess.set(process,new Map());
    const processTeams=byProcess.get(process);
    if(!processTeams.has(team))processTeams.set(team,[]);
    processTeams.get(team).push(row);
  }
  const result={rows,byTeam,byProcess};
  _teamIncidenceStatsCache.set(cacheKey,result);
  while(_teamIncidenceStatsCache.size>6)_teamIncidenceStatsCache.delete(_teamIncidenceStatsCache.keys().next().value);
  return result;
}
function computeTeam24hAnalysis(){
  const behavior=computeClientBehavior();
  const records=behavior.records.filter(record=>record.hours<=24);
  const incidenceStats=computeTeamIncidenceStats();
  const byTeam=new Map(),allCauses=new Map();
  let identifiedCases=0;
  records.forEach(record=>{
    const source=record.reinc;
    const team=isConnectionBasedIndicator()?centralGeneratorTeam(source):String(source[COL.equipeDesl]||'').trim();
    const cause=String(source[COL.causa]||source[COL2.causa]||'—').trim()||'—';
    allCauses.set(cause,(allCauses.get(cause)||0)+1);
    if(!hasValidValue(team)) return;
    identifiedCases++;
    let item=byTeam.get(team);
    if(!item){
      item={team,count:0,causes:new Map(),records:[]};
      byTeam.set(team,item);
    }
    item.count++;
    item.causes.set(cause,(item.causes.get(cause)||0)+1);
    item.records.push(record);
  });
  const total=records.length;
  const teamCandidates=[...byTeam.values()].map(item=>{
    const incidenceRows=incidenceStats.byTeam.get(item.team)||[];
    return {
      team:item.team,count:item.count,totalIncidences:incidenceRows.length,
      pct:incidenceRows.length?item.count/incidenceRows.length*100:0,
      daysWorked:countTeamWorkedDays(incidenceRows),
      principalCause:mostFrequentEntry(item.causes),records:item.records,incidenceRows
    };
  }).filter(item=>item.totalIncidences>0)
  const teams=applyTeamAnalysisControls(teamCandidates);
  const top5=teams.slice(0,5);
  const top5Count=top5.reduce((sum,item)=>sum+item.count,0);
  return {
    total,identifiedCases,teams,top5,
    participation:behavior.classifiedReincidences?total/behavior.classifiedReincidences*100:0,
    top5Concentration:total?top5Count/total*100:0,
    principalCause:mostFrequentEntry(allCauses),
    classifiedReincidences:behavior.classifiedReincidences,
    indicator:behavior.indicator
  };
}
function team24hPanelHtml(analysis){
  if(!analysis.teams.length){
    return `<div class="behavior-head"><div><h3>Análise dinâmica de equipes — reincidências em até 24 horas</h3><p>Equipe ofensora = Equipe Desl. da ocorrência anterior seguida por nova reincidência do mesmo cliente em até 24 horas</p></div><button class="btn sm primary" onclick="exportTeam24hPptx()">Baixar apresentação</button></div><div class="behavior-card behavior-empty">Nenhuma equipe atende aos critérios mínimos definidos para os filtros atuais.</div>`;
  }
  const sortCfg=teamSortConfig();
  const maxMetric=Math.max(0.01,...analysis.top5.map(item=>teamMetricValue(item,sortCfg.metric)));
  return `
    <div class="behavior-head">
      <div>
        <h3>Análise dinâmica de equipes — reincidências em até 24 horas</h3>
        <p>Equipe ofensora = Equipe Desl. da ocorrência anterior seguida por nova reincidência do mesmo cliente em até 24 horas</p>
      </div>
      <button class="btn sm primary" onclick="exportTeam24hPptx()">Baixar apresentação</button>
    </div>
    <div class="behavior-kpis">
      <div class="behavior-kpi"><div class="k">Reincidências em até 24h</div><div class="v">${fmtNum(analysis.total)}</div></div>
      <div class="behavior-kpi blue"><div class="k">Participação no total classificado</div><div class="v" style="color:#008556">${fmtPct(analysis.participation)}</div></div>
      <div class="behavior-kpi"><div class="k">Equipes identificadas</div><div class="v" style="color:#008556">${fmtNum(analysis.teams.length)}</div></div>
      <div class="behavior-kpi orange"><div class="k">Concentração do Top 5</div><div class="v" style="color:#d97a29">${fmtPct(analysis.top5Concentration)}</div></div>
    </div>
    <div class="behavior-main">
      <div class="behavior-card">
        <h4>Top 5 equipes por percentual de reincidência</h4>
        <div class="sub">Ordenação atual: ${esc(teamSortConfig().label)} · reincidências em até 24h ÷ total de incidências executadas pela equipe</div>
        ${analysis.top5.map((item,index)=>`
          <div class="behavior-bar-row">
            <button class="table-link" onclick="openEquipeDetail('${esc(item.team)}')" style="text-align:left">${index+1}. ${esc(item.team)}</button>
            <div class="behavior-track"><div class="behavior-fill" style="width:${teamMetricValue(item,sortCfg.metric)/maxMetric*100}%;background:${index===0?'#d97a29':'#008556'}"></div></div>
            <span class="behavior-pct">${fmtNum(item.totalIncidences)} inc. · ${fmtNum(item.count)} reinc. · ${fmtPct(item.pct)} · ${fmtNum(item.daysWorked)} dias</span>
          </div>`).join('')}
      </div>
      <div class="behavior-card">
        <h4>Leitura executiva</h4>
        <div class="behavior-donut" style="--pct:${analysis.top5Concentration.toFixed(2)}"><div class="behavior-donut-center"><b>${fmtPct(analysis.top5Concentration)}</b><span>concentrado no Top 5</span></div></div>
        <div class="behavior-insight"><b>TOPO DO RANKING · ${esc(teamSortConfig().label.toUpperCase())}</b>${analysis.top5.length?`${esc(analysis.top5[0].team)} — ${fmtPct(analysis.top5[0].pct)} (${fmtNum(analysis.top5[0].count)}/${fmtNum(analysis.top5[0].totalIncidences)}) · ${fmtNum(analysis.top5[0].daysWorked)} dias`:'—'}</div>
        <div class="behavior-insight" style="margin-top:8px"><b>CAUSA MAIS FREQUENTE</b>${esc(analysis.principalCause)}</div>
      </div>
    </div>
    <div class="behavior-card">
      <h4>Detalhamento das equipes</h4>
      <div class="sub">Ranking proporcional conforme o indicador e os filtros atualmente aplicados</div>
      <div class="table-scroll compact"><table class="behavior-table"><thead><tr><th>#</th><th>Equipe Desl.</th><th>Total de incidências</th><th>Reincidências até 24h</th><th>% Reincidência</th><th>Dias trabalhados</th><th>Causa mais frequente</th></tr></thead><tbody>
        ${analysis.top5.map((item,index)=>`<tr><td>${index+1}</td><td><button class="table-link" onclick="openEquipeDetail('${esc(item.team)}')">${esc(item.team)}</button></td><td>${fmtNum(item.totalIncidences)}</td><td>${fmtNum(item.count)}</td><td><b>${fmtPct(item.pct)}</b></td><td><span class="team-days-badge">${fmtNum(item.daysWorked)} dias</span></td><td>${esc(item.principalCause)}</td></tr>`).join('')}
      </tbody></table></div>
    </div>
    <div class="behavior-foot">Regra: % Reincidência = reincidências em até 24 horas ÷ total de incidências executadas pela equipe × 100. O denominador considera apenas COM EQUIPE, com Data Fim válida e sem Atendimento Remoto. ${analysis.identifiedCases<analysis.total?`${fmtNum(analysis.total-analysis.identifiedCases)} caso(s) sem equipe válida permanecem no total da faixa, mas não entram no ranking.`:''}</div>`;
}
async function exportTeam24hPptx(){
  const analysis=computeTeam24hAnalysis();
  if(!analysis.teams.length){alert('Não há equipe com reincidência em até 24 horas e incidência contabilizável nos filtros atuais.');return;}
  if(!ensurePptxRuntime()){alert('O componente de PowerPoint não foi carregado. Feche e abra novamente o arquivo HTML.');return;}
  try{
    setLoading(true,'Gerando apresentação…','Montando o ranking de equipes em até 24 horas',20);
    await yieldUI();
    const pptx=new PptxGenJS();pptx.layout='LAYOUT_WIDE';pptx.author='Equipe Operacional';pptx.company='Equipe Operacional';pptx.subject='Análise dinâmica das equipes em até 24 horas';pptx.title='Análise dinâmica de equipes — reincidências em até 24 horas';pptx.lang='pt-BR';
    const slide=pptx.addSlide();slide.background={color:'F1F5F3'};
    const SH=pptx.ShapeType,CT=pptx.ChartType;
    const addText=(value,x,y,w,h,opts={})=>slide.addText(String(value),Object.assign({x,y,w,h,fontFace:'Aptos',fontSize:10,color:'17241F',margin:0,fit:'shrink'},opts));
    const addCard=(x,y,w,h)=>slide.addShape(SH.roundRect,{x,y,w,h,rectRadius:.05,fill:{color:'FFFFFF'},line:{color:'DCE6E1',pt:.7}});
    slide.addShape(SH.rect,{x:0,y:0,w:13.333,h:.08,fill:{color:'008556'},line:{color:'008556'}});
    slide.addShape(SH.rect,{x:0,y:.08,w:13.333,h:.72,fill:{color:'FFFFFF'},line:{color:'FFFFFF'}});
    slide.addShape(SH.rect,{x:.22,y:.20,w:.10,h:.42,fill:{color:'C7C7C7'},line:{color:'C7C7C7'}});
    addText('Análise dinâmica de equipes — reincidências em até 24 horas',.45,.18,9.2,.30,{fontFace:'Aptos Display',fontSize:20,bold:true,color:'111111'});
    addText(`${analysis.indicator} · ${activeFilterSummaryText()||'Todos os dados'} · equipe ofensora: Equipe Desl. da ocorrência anterior`,.45,.51,10.7,.13,{fontSize:7.5,color:'68756F'});
    
    const cards=[
      ['Reincidências em até 24h',fmtNum(analysis.total),'008556'],
      ['Participação no total classificado',fmtPct(analysis.participation),'0754A6'],
      ['Equipes identificadas',fmtNum(analysis.teams.length),'008556'],
      ['Concentração do Top 5',fmtPct(analysis.top5Concentration),'D97A29']
    ];
    cards.forEach((c,i)=>{const x=.22+i*3.24;addCard(x,.94,3.05,.68);slide.addShape(SH.rect,{x,y:.94,w:.05,h:.68,fill:{color:c[2]},line:{color:c[2]}});addText(c[0].toUpperCase(),x+.17,1.06,2.70,.12,{fontSize:7.2,bold:true,color:'7B8A83'});addText(c[1],x+.17,1.24,2.70,.24,{fontSize:18,bold:true,color:c[2]});});
    const sortCfg=teamSortConfig();
    addCard(.22,1.78,8.10,3.12);addText('Top 5 equipes — análise dinâmica até 24h',.42,1.96,4.5,.18,{fontSize:11,bold:true});addText(`Ordenação: ${sortCfg.label} · reincidências em até 24h ÷ incidências da equipe`,.42,2.18,5.9,.13,{fontSize:7.5,color:'7B8A83'});
    const maxMetric=Math.max(.01,...analysis.top5.map(item=>teamMetricValue(item,sortCfg.metric)));
    analysis.top5.forEach((item,i)=>{
      const y=2.53+i*.42,color=i===0?'D97A29':'008556';
      addText(`${i+1}. ${item.team}`,.45,y,1.45,.18,{fontSize:9,bold:i===0,color:i===0?'D97A29':'33463E',valign:'mid'});
      slide.addShape(SH.roundRect,{x:1.96,y:y+.02,w:4.95,h:.16,rectRadius:.03,fill:{color:'E9EFEC'},line:{color:'E9EFEC'}});
      slide.addShape(SH.roundRect,{x:1.96,y:y+.02,w:Math.max(.04,4.95*teamMetricValue(item,sortCfg.metric)/maxMetric),h:.16,rectRadius:.03,fill:{color},line:{color}});
      addText(`${fmtNum(item.totalIncidences)} inc. · ${fmtNum(item.count)} reinc. · ${fmtPct(item.pct)} · ${fmtNum(item.daysWorked)}d`,6.30,y,1.74,.18,{fontSize:7.2,bold:true,color:'17241F',align:'right',valign:'mid'});
    });
    addCard(8.48,1.78,4.63,3.12);addText('Leitura executiva',8.70,1.96,2.2,.18,{fontSize:11,bold:true});
    slide.addChart(CT.doughnut,[{name:'Top 5',labels:['Top 5','Demais equipes'],values:[analysis.top5Concentration/100,Math.max(0,1-analysis.top5Concentration/100)]}],{x:8.77,y:2.28,w:2.18,h:1.92,holeSize:68,showLegend:false,showPercent:true,showValue:false,dataLabelPosition:'bestFit',dataLabelColor:'FFFFFF',dataLabelFontSize:9,chartColors:['008556','DCE6E1'],showTitle:false,showBorder:false});
    addText('TOPO DO RANKING',11.05,2.42,1.78,.12,{fontSize:7,bold:true,color:'7B8A83'});
    addText(analysis.top5.length?`${analysis.top5[0].team} — ${fmtPct(analysis.top5[0].pct)} (${fmtNum(analysis.top5[0].count)}/${fmtNum(analysis.top5[0].totalIncidences)}) · ${fmtNum(analysis.top5[0].daysWorked)}d`:'—',11.05,2.61,1.78,.36,{fontSize:9.5,bold:true,color:'008556'});
    addText('CAUSA MAIS FREQUENTE',11.05,3.20,1.78,.12,{fontSize:7,bold:true,color:'7B8A83'});
    addText(analysis.principalCause,11.05,3.39,1.78,.55,{fontSize:10,bold:true,color:'008556'});
    addText(`${fmtPct(analysis.top5Concentration)} das reincidências em até 24 horas estão concentradas nas cinco primeiras equipes.`,8.78,4.40,4.08,.25,{fontSize:8,color:'59665F',italic:true,align:'center'});
    addCard(.22,5.06,12.89,1.78);addText('Detalhamento das equipes',.42,5.24,3.0,.16,{fontSize:11,bold:true});
    const tableRows=[
      [{text:'#',options:{bold:true,color:'59665F'}},{text:'Equipe Desl.',options:{bold:true,color:'59665F'}},{text:'Total incidências',options:{bold:true,color:'59665F'}},{text:'Reincidências ≤24h',options:{bold:true,color:'59665F'}},{text:'% Reincidência',options:{bold:true,color:'59665F'}},{text:'Dias trabalhados',options:{bold:true,color:'59665F'}},{text:'Causa mais frequente',options:{bold:true,color:'59665F'}}],
      ...analysis.top5.map((item,index)=>[index+1,item.team,fmtNum(item.totalIncidences),fmtNum(item.count),fmtPct(item.pct),fmtNum(item.daysWorked),item.principalCause])
    ];
    slide.addTable(tableRows,{x:.42,y:5.50,w:12.49,h:1.08,colW:[.40,1.65,1.35,1.50,1.30,1.25,5.04],rowH:.18,fontFace:'Aptos',fontSize:7.5,color:'34463E',border:{type:'solid',color:'E1E9E5',pt:.4},fill:'FFFFFF',margin:.03,align:'center',valign:'mid',autoFit:false});
    addText(`Filtros aplicados integralmente · Denominador: COM EQUIPE, Data Fim válida e sem Atendimento Remoto · ${fmtNum(analysis.identifiedCases)} caso(s) com Equipe Desl. válida`,.42,7.08,11.8,.12,{fontSize:7,color:'7B8A83'});
    setLoading(true,'Finalizando apresentação…','Salvando o PowerPoint com elementos editáveis',85);
    await pptx.writeFile({fileName:`Equipes_Ofensoras_Ate_24h_${stamp()}.pptx`,compression:true});
    setLoading(false);
  }catch(err){console.error('Erro ao exportar equipes ofensoras em até 24h:',err);setLoading(false);alert('Não foi possível gerar a apresentação. Detalhe técnico: '+err.message);}
}
function buildTeamRecurrenceRecords(){
  const records=[];
  if(isConnectionBasedIndicator()){
    for(const official of getFilteredReincidenciaConexao()){
      const generator=official.__prevMain||null;
      const main=official.__nextMain||null;
      const team=centralGeneratorTeam(official);
      if(!hasValidValue(team))continue;
      records.push({
        team,
        process:centralReincidenceProcess(official),
        client:String((main&&main[COL.nCliente])||official[COL2.nCliente]||'').trim(),
        generatorNumber:(generator&&generator[COL.numero])||official[COL2.numero],
        number:(main&&main[COL.numero])||official.__nextNumero||official[COL2.numeroRein],
        generatorDate:(generator&&generator.__dataFim)||official.__dataFim,
        date:(main&&(main.__dataInicio||main.__dataFim))||official.__nextDataInicio||official.__nextDataFim,
        cause:(main&&main[COL.causa])||official.__nextCausa||official[COL2.causa],
        main,generator,official
      });
    }
  }else if(S.filters.parametro==='grupo'){
    for(const event of getFilteredGroupRecurrences()){
      const main=event.row,generator=event.previous,team=String(generator[COL.equipeDesl]||'').trim();if(!hasValidValue(team))continue;records.push({team,process:processLabelFromBase(main[COL.processo]),client:event.client,generatorNumber:generator[COL.numero],number:main[COL.numero],generatorDate:generator.__dataFim,date:main.__dataInicio||main.__dataFim,cause:main[COL.causa],group:event.group,main,generator,official:null});
    }
  }else{
    const {base}=getFiltered();
    const byNumber=new Map(base.map(row=>[normalizeNumero(row[COL.numero]),row]));
    const chain=build30DayChainGlobal(base.filter(isEquipeReincElegivel));
    for(const item of chain){
      if(item.classificacao!=='REINCIDENTE')continue;
      const main=item.row;
      const generator=byNumber.get(normalizeNumero(item.incGeradora))||null;
      const team=String(item.equipeGeradora||'').trim();
      if(!hasValidValue(team))continue;
      records.push({
        team,process:processLabelFromBase(main[COL.processo]),
        client:String(main[COL.nCliente]||'').trim(),
        generatorNumber:item.incGeradora,number:main[COL.numero],
        generatorDate:generator&&generator.__dataFim,date:main.__dataInicio||main.__dataFim,
        cause:main[COL.causa],main,generator,official:null
      });
    }
  }
  return records;
}
function teamComparisonProcess(value){
  if(!hasValidValue(value))return '';
  const normalized=attentionNorm(value);
  if(normalized==='INSOURCING OFICIAL')return 'INSOURCING OFICIAL';
  if(normalized==='OFICIAL 3C')return 'OFICIAL 3C';
  return '';
}
function computeTeamRecurrenceAnalysis(){
  const records=buildTeamRecurrenceRecords();
  const incidenceStats=computeTeamIncidenceStats();
  const grouped=new Map();
  for(const record of records){
    if(!grouped.has(record.team))grouped.set(record.team,[]);
    grouped.get(record.team).push(record);
  }
  const teamCandidates=[...grouped.entries()].map(([team,rows])=>{
    const incidenceRows=incidenceStats.byTeam.get(team)||[];
    return {
      team,rows,count:rows.length,totalIncidences:incidenceRows.length,
      pct:incidenceRows.length?rows.length/incidenceRows.length*100:0,
      daysWorked:countTeamWorkedDays(incidenceRows),incidenceRows
    };
  }).filter(item=>item.totalIncidences>0)
  const teams=applyTeamAnalysisControls(teamCandidates);
  const top5=teams.slice(0,5);
  const top5Count=top5.reduce((sum,item)=>sum+item.count,0);
  const processGroups=new Map();
  records.forEach(record=>{
    const process=teamComparisonProcess(record.process);
    if(!process)return;
    if(!processGroups.has(process))processGroups.set(process,[]);
    processGroups.get(process).push(record);
  });
  const processNames=['INSOURCING OFICIAL','OFICIAL 3C'];
  const processes=processNames.map(process=>{
    const rows=processGroups.get(process)||[];
    const byTeam=new Map(),denominatorTeams=incidenceStats.byProcess.get(process)||new Map();
    rows.forEach(record=>{
      if(!byTeam.has(record.team))byTeam.set(record.team,[]);
      byTeam.get(record.team).push(record);
    });
    const allTeams=new Set([...denominatorTeams.keys(),...byTeam.keys()]);
    const teamRows=[...allTeams].map(team=>{
      const teamRecords=byTeam.get(team)||[],incidenceRows=denominatorTeams.get(team)||[];
      return {
        team,rows:teamRecords,count:teamRecords.length,totalIncidences:incidenceRows.length,
        pct:incidenceRows.length?teamRecords.length/incidenceRows.length*100:0,
        daysWorked:countTeamWorkedDays(incidenceRows),incidenceRows
      };
    }).filter(item=>item.totalIncidences>0);
    const filteredTeams=applyTeamAnalysisControls(teamRows);
    const byPct=filteredTeams.slice().sort((a,b)=>b.pct-a.pct||b.count-a.count||a.team.localeCompare(b.team,'pt-BR'));
    const totalIncidences=filteredTeams.reduce((sum,item)=>sum+item.totalIncidences,0);
    const count=filteredTeams.reduce((sum,item)=>sum+item.count,0);
    return {process,rows,count,totalIncidences,teams:filteredTeams,worst:byPct[0],best:byPct[byPct.length-1]};
  }).filter(item=>item.teams.length);
  return {
    records,teams,top5,processes,
    top5Concentration:records.length?top5Count/records.length*100:0
  };
}
function teamRecurrencePanelHtml(analysis){
  if(!analysis.teams.length){
    return `<div class="team-rec-head"><div><h3>Ranking Dinâmico de Equipes</h3><p>Ranking geral e abertura por processo operacional</p></div></div><div class="behavior-card behavior-empty">Nenhuma equipe atende aos critérios mínimos definidos para os filtros atuais.</div>`;
  }
  const sortCfg=teamSortConfig();
  const maxMetric=Math.max(0.01,...analysis.top5.map(item=>teamMetricValue(item,sortCfg.metric)));
  const encoded=value=>encodeURIComponent(value).replace(/'/g,'%27');
  return `
    <div class="team-rec-head">
      <div><h3>Ranking Dinâmico de Equipes</h3><p>Critério ativo: ${esc(sortCfg.label)} · clique para abrir os registros</p></div>
      <div class="team-rec-actions"><button class="btn sm" onclick="exportTeamRecurrenceAll('csv')">Exportar CSV</button><button class="btn sm primary" onclick="exportTeamRecurrenceAll('xlsx')">Exportar Excel</button></div>
    </div>
    <div class="team-rec-layout">
      <section class="team-rec-rank">
        <h4>Ranking geral de equipes</h4><div class="team-rec-sub">Ordenação atual: ${esc(sortCfg.label)} · % Reincidência = reincidências ÷ incidências × 100</div>
        ${analysis.top5.map((item,index)=>`
          <div class="team-rec-row">
            <span class="team-rec-pos">${index+1}º</span>
            <button class="table-link" style="text-align:left" onclick="openTeamRecurrenceDrill('${encoded(item.team)}','')">${esc(item.team)}</button>
            <span class="team-rec-track"><i style="width:${teamMetricValue(item,sortCfg.metric)/maxMetric*100}%"></i></span>
            <span class="team-rec-value">${fmtNum(item.totalIncidences)} inc. · ${fmtNum(item.count)} reinc. · ${fmtPct(item.pct)} · ${fmtNum(item.daysWorked)} dias</span>
          </div>`).join('')}
      </section>
      <aside class="team-rec-summary">
        <div class="behavior-kpi"><div class="k">Reincidências analisadas</div><div class="v">${fmtNum(analysis.records.length)}</div></div>
        <div class="behavior-kpi blue"><div class="k">Equipes identificadas</div><div class="v">${fmtNum(analysis.teams.length)}</div></div>
        <div class="behavior-kpi orange"><div class="k">Mínimo de incidências</div><div class="v">${fmtNum(S.teamUI.minIncidents||0)}</div></div>
        <div class="behavior-kpi"><div class="k">Mínimo de dias</div><div class="v">${fmtNum(S.teamUI.minDays||0)}</div></div>
      </aside>
    </div>
    <div class="team-rec-head"><div><h3>Melhor e Pior Equipe por Processo</h3><p>Comparativo direcionado aos processos INSOURCING OFICIAL e OFICIAL 3C</p></div></div>
    <div class="team-process-grid">
      ${analysis.processes.map(item=>`
        <article class="team-process-card">
          <div class="team-process-card-head"><h4>${esc(item.process)}</h4><span>${fmtNum(item.totalIncidences)} incidência(s) · ${fmtNum(item.count)} reincidência(s)</span></div>
          <div class="team-process-line best"><small>Menor índice</small><button class="table-link" onclick="openTeamRecurrenceDrill('${encoded(item.best.team)}','${encoded(item.process)}')">${esc(item.best.team)}</button><b>${fmtNum(item.best.totalIncidences)} inc. · ${fmtNum(item.best.count)} reinc. · ${fmtPct(item.best.pct)} · ${fmtNum(item.best.daysWorked)} dias</b></div>
          <div class="team-process-line worst"><small>Maior índice</small><button class="table-link" onclick="openTeamRecurrenceDrill('${encoded(item.worst.team)}','${encoded(item.process)}')">${esc(item.worst.team)}</button><b>${fmtNum(item.worst.totalIncidences)} inc. · ${fmtNum(item.worst.count)} reinc. · ${fmtPct(item.worst.pct)} · ${fmtNum(item.worst.daysWorked)} dias</b></div>
        </article>`).join('')||'<div class="behavior-card behavior-empty">Nenhum registro de INSOURCING OFICIAL ou OFICIAL 3C identificado nos filtros atuais.</div>'}
    </div>`;
}
let _teamRecurrenceDrillRows=[];
let _teamRecurrenceDrillIncidenceRows=[];
let _teamRecurrenceDrillLabel='';
function openTeamRecurrenceDrill(encodedTeam,encodedProcess){
  const team=decodeURIComponent(encodedTeam||''),process=decodeURIComponent(encodedProcess||'');
  const rows=buildTeamRecurrenceRecords().filter(record=>record.team===team&&(!process||teamComparisonProcess(record.process)===process));
  const incidenceStats=computeTeamIncidenceStats();
  const incidenceRows=process
    ?(incidenceStats.byProcess.get(process)?.get(team)||[])
    :(incidenceStats.byTeam.get(team)||[]);
  _teamRecurrenceDrillRows=rows;
  _teamRecurrenceDrillIncidenceRows=incidenceRows;
  _teamRecurrenceDrillLabel=[team,process].filter(Boolean).join(' — ');
  const pct=incidenceRows.length?rows.length/incidenceRows.length*100:0;
  const daysWorked=countTeamWorkedDays(incidenceRows);
  document.getElementById('modalBox').classList.add('wide');
  document.getElementById('modalTitle').textContent=`Reincidências — ${_teamRecurrenceDrillLabel}`;
  document.getElementById('modalBody').innerHTML=`
    <div class="client-summary" style="grid-template-columns:repeat(4,minmax(0,1fr));margin-bottom:10px">
      <div class="mini-kpi"><div class="l">Total de incidências</div><div class="v">${fmtNum(incidenceRows.length)}</div></div>
      <div class="mini-kpi"><div class="l">Total de reincidências</div><div class="v" style="color:var(--reinc)">${fmtNum(rows.length)}</div></div>
      <div class="mini-kpi"><div class="l">% Reincidência</div><div class="v">${fmtPct(pct)}</div></div>
      <div class="mini-kpi"><div class="l">Dias trabalhados</div><div class="v">${fmtNum(daysWorked)}</div></div>
    </div>
    <div class="attention-actions"><span style="margin-right:auto;color:var(--ink-faint);font-size:10px">Registros que formam o numerador do indicador</span><button class="btn sm" id="teamRecOpenIncidences">Ver total de incidências</button><button class="btn sm" id="teamRecExportCsv">Exportar CSV</button><button class="btn sm primary" id="teamRecExportXlsx">Exportar Excel</button></div>
    <div class="table-scroll compact"><table class="team-rec-detail"><thead><tr><th>Equipe geradora</th><th>Processo</th><th>Cliente</th><th>Incidência anterior</th><th>Incidência reincidente</th><th>Data da reincidência</th><th>Causa</th><th>Base completa</th></tr></thead><tbody>
      ${rows.length?rows.map((record,index)=>`<tr><td>${esc(record.team)}</td><td>${esc(record.process||'—')}</td><td>${esc(record.client||'—')}</td><td>${hasValidValue(record.generatorNumber)?`<button class="table-link" onclick="openTeamRecurrenceGenerator(${index})">${esc(formatNumero(record.generatorNumber))}</button>`:'—'}</td><td>${hasValidValue(record.number)?`<button class="table-link" onclick="openTeamRecurrenceRecord(${index})">${esc(formatNumero(record.number))}</button>`:'—'}</td><td>${fmtDateTime(record.date)}</td><td>${esc(record.cause||'—')}</td><td><button class="table-link" onclick="openTeamRecurrenceRecord(${index})">Abrir →</button></td></tr>`).join(''):`<tr><td colspan="8" style="padding:28px">Nenhuma reincidência para esta equipe no recorte selecionado.</td></tr>`}
    </tbody></table></div>`;
  document.getElementById('modalBg').classList.add('show');
  document.getElementById('teamRecOpenIncidences').onclick=openTeamRecurrenceIncidenceBase;
  document.getElementById('teamRecExportCsv').onclick=()=>exportTeamRecurrenceDrill('csv');
  document.getElementById('teamRecExportXlsx').onclick=()=>exportTeamRecurrenceDrill('xlsx');
}
function openTeamRecurrenceIncidenceBase(){
  const rows=_teamRecurrenceDrillIncidenceRows;
  const cols=getFullBaseColumns(rows.length?rows:S.baseCompleta);
  document.getElementById('modalTitle').textContent=`Total de incidências — ${_teamRecurrenceDrillLabel}`;
  document.getElementById('modalBody').innerHTML=`
    <div class="tag-note">${fmtNum(rows.length)} incidência(s) utilizadas no denominador. Regra: COM EQUIPE, Data Fim válida e causa diferente de ATENDIMENTO REMOTO.</div>
    <div class="table-scroll compact"><table><thead><tr>${cols.map(c=>`<th>${esc(c.label||c.key)}</th>`).join('')}</tr></thead><tbody>
      ${rows.length?rows.map(row=>`<tr style="cursor:pointer" onclick='openRowModal(${JSON.stringify(row[COL.numero])})'>${cols.map(c=>`<td>${fullBaseCellHtml(row,c.key)}</td>`).join('')}</tr>`).join(''):`<tr><td colspan="${cols.length}" style="padding:28px">Nenhuma incidência contabilizável para esta equipe no recorte selecionado.</td></tr>`}
    </tbody></table></div>`;
}
function openTeamRecurrenceRecord(index){
  const record=_teamRecurrenceDrillRows[index];if(!record)return;
  if(record.main&&hasValidValue(record.main[COL.numero]))openRowModal(record.main[COL.numero]);
  else if(hasValidValue(record.number))openRowModal(record.number);
}
function openTeamRecurrenceGenerator(index){
  const record=_teamRecurrenceDrillRows[index];if(!record)return;
  if(record.generator&&hasValidValue(record.generator[COL.numero]))openRowModal(record.generator[COL.numero]);
  else if(hasValidValue(record.generatorNumber))openRowModal(record.generatorNumber);
}
function teamRecurrenceExportRows(rows){
  const incidenceStats=computeTeamIncidenceStats(),teamCounts=new Map(),processCounts=new Map();
  buildTeamRecurrenceRecords().forEach(record=>{
    const process=teamComparisonProcess(record.process);
    teamCounts.set(record.team,(teamCounts.get(record.team)||0)+1);
    if(process){
      const key=record.team+'|'+process;
      processCounts.set(key,(processCounts.get(key)||0)+1);
    }
  });
  return rows.map(record=>{
    const process=teamComparisonProcess(record.process),processKey=record.team+'|'+process;
    const totalIncidences=(incidenceStats.byTeam.get(record.team)||[]).length;
    const daysWorked=countTeamWorkedDays(incidenceStats.byTeam.get(record.team)||[]);
    const totalReincidences=teamCounts.get(record.team)||0;
    const processIncidences=process?(incidenceStats.byProcess.get(process)?.get(record.team)||[]).length:0;
    const processReincidences=process?(processCounts.get(processKey)||0):0;
    const processDays=process?countTeamWorkedDays(incidenceStats.byProcess.get(process)?.get(record.team)||[]):0;
    return Object.assign({
      'Equipe Geradora':record.team,'Processo':record.process,
      'Total Incidências da Equipe':totalIncidences,
      'Total Reincidências da Equipe':totalReincidences,
      '% Reincidência':totalIncidences?Number((totalReincidences/totalIncidences*100).toFixed(1)):0,
      'Dias Trabalhados':daysWorked,
      'Total Incidências Equipe no Processo':process?processIncidences:null,
      'Total Reincidências Equipe no Processo':process?processReincidences:null,
      '% Reincidência no Processo':process&&processIncidences?Number((processReincidences/processIncidences*100).toFixed(1)):null,
      'Dias Trabalhados no Processo':process?processDays:null,
      'Cliente':record.client,'Incidência Anterior':record.generatorNumber,'Incidência Reincidente':record.number,
      'Data da Ocorrência Anterior':fmtDateTime(record.generatorDate),
      'Data da Reincidência':fmtDateTime(record.date),'Causa':record.cause
    },record.main?fullBaseExportRow(record.main):{});
  });
}
function exportTeamRecurrenceDrill(fmt){
  const rows=teamRecurrenceExportRows(_teamRecurrenceDrillRows);
  if(!rows.length){alert('Nenhum registro associado para exportar.');return}
  const fname=`equipes_reincidentes_${_teamRecurrenceDrillLabel.replace(/[^a-z0-9]+/gi,'_')}_${stamp()}.${fmt}`;
  fmt==='xlsx'?exportRowsXlsx(rows,fname,'Reincidências'):exportRowsCsv(rows,fname);
}
function exportTeamRecurrenceAll(fmt){
  const allowedTeams=new Set(computeTeamRecurrenceAnalysis().teams.map(item=>item.team));
  const rows=teamRecurrenceExportRows(buildTeamRecurrenceRecords().filter(record=>allowedTeams.has(record.team)));
  if(!rows.length){alert('Nenhuma reincidência com equipe identificada para exportar.');return}
  const fname=`ranking_equipes_reincidentes_${stamp()}.${fmt}`;
  fmt==='xlsx'?exportRowsXlsx(rows,fname,'Casos do Ranking'):exportRowsCsv(rows,fname);
}

function renderVisaoEquipe(){
  if(!S.baseCompleta.length) return;
  const ranking = applyTeamAnalysisControls(getEquipe30Ranking());
  const totalReinc = ranking.reduce((a,e)=>a+e.reincidenciasGeradas, 0);
  const team24h=computeTeam24hAnalysis();
  const teamRecurrence=computeTeamRecurrenceAnalysis();

  const el = document.getElementById('panel-visaoEquipe');
  el.innerHTML = `
    ${usandoConexaoSemBase() ? `<div class="tag-note" style="background:var(--danger-bg);color:var(--danger)">⚠ Parâmetro em "Reincidência Conexão", mas nenhuma base de reincidência foi carregada. Vá em Importar base e envie a planilha de reincidência, ou troque o Parâmetro para "Geral".</div>` : ''}
    <div class="tag-note">${isConnectionBasedIndicator()?'Cada reincidência da base oficial conta 1 vez para a Equipe Desl. responsável pelo atendimento anterior.':S.filters.parametro==='grupo'?'Cada nova incidência elegível conta 1 vez para a equipe da ocorrência anterior quando houver intervalo mínimo de 30 dias e grupo de causa em comum.':'Reincidência gerada na janela de 30 dias, com Cli Af 3 min = 1.'} <b>% Reincidência da equipe = Total de Reincidências ÷ Total de Incidências da equipe × 100.</b> O denominador considera somente COM EQUIPE, com Data Fim válida e sem Atendimento Remoto. Indicador ativo: <b>${esc(recurrenceIndicatorLabel())}</b> · ${fmtNum(totalReinc)} reincidências no total · ${fmtNum(ranking.length)} equipes com pelo menos 1 reincidência gerada</div>

    ${teamControlsHtml()}
    <div class="team-filter-active">${fmtNum(ranking.length)} equipe(s) elegível(is) · mínimo de ${fmtNum(S.teamUI.minIncidents||0)} incidência(s) · mínimo de ${fmtNum(S.teamUI.minDays||0)} dia(s) trabalhado(s) · ordenação: ${esc(teamSortConfig().label)}</div>

    ${team24hPanelHtml(team24h)}

    ${teamRecurrencePanelHtml(teamRecurrence)}

    <div class="section-title">Ranking de equipes por percentual de reincidência <span class="hint">ordenado pelo maior índice · clique na equipe para ver os casos gerados</span>
      <select id="rankEquipeTopSel" style="margin-left:8px;font-size:12px;padding:4px 8px;border-radius:7px;border:1px solid var(--border)">
        ${[10,20,50,100].map(n=>`<option value="${n}" ${n===S.pager.rankingEquipe.topN?'selected':''}>Top ${n}</option>`).join('')}
        <option value="all" ${S.pager.rankingEquipe.topN==='all'?'selected':''}>Completo</option>
      </select>
    </div>
    <div class="table-scroll compact">
      <table><thead><tr>
        <th>#</th><th>Equipe</th><th class="num">Total de reincidências</th><th class="num">Total de incidências</th>
        <th class="num">% Reincidência</th><th class="num">Dias trabalhados</th><th>Principal causa</th><th>1ª reincidência</th><th>Última reincidência</th>
      </tr></thead>
      <tbody id="rankingEquipeBody"></tbody></table>
    </div>
  `;

  document.getElementById('rankEquipeTopSel').onchange = (e)=>{
    S.pager.rankingEquipe.topN = e.target.value==='all' ? 'all' : Number(e.target.value);
    renderEquipeRankingBody(ranking);
  };
  wireTeamControls();
  renderEquipeRankingBody(ranking);
}

function renderEquipeRankingBody(ranking){
  const topN = S.pager.rankingEquipe.topN;
  const list = topN==='all' ? ranking : ranking.slice(0, topN);
  document.getElementById('rankingEquipeBody').innerHTML = list.length ? list.map((e,i)=>`
    <tr>
      <td class="num">${i+1}</td>
      <td class="strong" style="cursor:pointer;color:var(--brand-dark)" onclick="openEquipeDetail('${esc(e.equipe)}')">${esc(e.equipe)}</td>
      <td class="num">${fmtNum(e.reincidenciasGeradas)}</td>
      <td class="num">${fmtNum(e.totalAtendimentos)}</td>
      <td class="num">${fmtPct(e.pctReincidencia)}</td>
      <td class="num"><span class="team-days-badge">${fmtNum(e.daysWorked||0)} dias</span></td>
      <td>${esc(e.principalCausa||'—')}</td>
      <td>${fmtDate(e.primeiraReincidencia)}</td>
      <td>${fmtDate(e.ultimaReincidencia)}</td>
    </tr>`).join('') : emptyRow(9);
}

let _equipeDetailCtx = null;
function openEquipeDetail(equipe){
  equipe = String(equipe||'').trim();
  if(!hasValidValue(equipe)) return;
  const ranking = getEquipe30Ranking();
  const entry = ranking.find(e=>e.equipe===equipe);
  const casos = entry ? entry.casos.slice().sort((a,b)=>(a.dataRetorno||0)-(b.dataRetorno||0)) : [];
  const filterSummary = activeFilterSummaryText();

  const {base} = getFiltered();
  const todasIncidencias = base.filter(r=>String(r[COL.equipeDesl]||'').trim()===equipe)
    .slice().sort((a,b)=>(b.__dataFim||0)-(a.__dataFim||0));
  const totalAtendimentos = todasIncidencias.filter(isIndicatorRow).length;
  const diasTrabalhados = countTeamWorkedDays(todasIncidencias.filter(isIndicatorRow));
  const pct = totalAtendimentos ? (casos.length/totalAtendimentos*100) : 0;
  const clientesDistintos = new Set(casos.map(c=>c.cliente)).size;

  _equipeDetailCtx = { equipe, casos, todasIncidencias, activeSubtab:'geral' };
  S.pager.equipeGeral = {page:1, size:50};
  S.sort.equipeGeral = {key:COL.dataFim, dir:-1};

  document.getElementById('modalBox').classList.add('wide');
  document.getElementById('modalTitle').textContent = 'Equipe '+equipe;

  const body = `
    ${filterSummary?`<div class="tag-note">Filtro ativo: ${esc(filterSummary)} — mostrando apenas dentro deste filtro</div>`:''}
    <div class="client-summary" style="grid-template-columns:repeat(5,minmax(0,1fr))">
      <div class="mini-kpi"><div class="l">Total de incidências</div><div class="v">${fmtNum(totalAtendimentos)}</div></div>
      <div class="mini-kpi"><div class="l">Total de reincidências</div><div class="v" style="color:var(--reinc)">${fmtNum(casos.length)}</div></div>
      <div class="mini-kpi"><div class="l">% Reincidência</div><div class="v">${fmtPct(pct)}</div></div>
      <div class="mini-kpi"><div class="l">Dias trabalhados</div><div class="v">${fmtNum(diasTrabalhados)}</div></div>
      <div class="mini-kpi"><div class="l">Clientes distintos (reincid.)</div><div class="v">${fmtNum(clientesDistintos)}</div></div>
    </div>
    <div class="subtabs">
      <button class="subtab-btn active" id="subtabBtnGeral">Base completa <span class="subtab-count">${fmtNum(todasIncidencias.length)}</span></button>
      <button class="subtab-btn" id="subtabBtnReinc">Reincidência <span class="subtab-count">${fmtNum(casos.length)}</span></button>
      <span style="flex:1"></span>
      <button class="btn sm" id="btnExportEquipeDetail">Exportar CSV</button>
      <button class="btn sm primary" id="btnExportEquipeDetailXlsx">Exportar Excel</button>
    </div>
    <div id="subtabPanelGeral"></div>
    <div id="subtabPanelReinc" style="display:none"></div>
  `;
  document.getElementById('modalBody').innerHTML = body;
  document.getElementById('modalBg').classList.add('show');

  renderEquipeDetailGeral();
  renderEquipeDetailReinc();

  document.getElementById('subtabBtnGeral').onclick = ()=>switchEquipeDetailSubtab('geral');
  document.getElementById('subtabBtnReinc').onclick = ()=>switchEquipeDetailSubtab('reinc');
  document.getElementById('btnExportEquipeDetail').onclick = ()=>exportEquipeDetailCurrent('csv');
  document.getElementById('btnExportEquipeDetailXlsx').onclick = ()=>exportEquipeDetailCurrent('xlsx');
}

function switchEquipeDetailSubtab(tab){
  if(!_equipeDetailCtx) return;
  _equipeDetailCtx.activeSubtab = tab;
  document.getElementById('subtabBtnGeral').classList.toggle('active', tab==='geral');
  document.getElementById('subtabBtnReinc').classList.toggle('active', tab==='reinc');
  document.getElementById('subtabPanelGeral').style.display = tab==='geral' ? '' : 'none';
  document.getElementById('subtabPanelReinc').style.display = tab==='reinc' ? '' : 'none';
}

function renderEquipeDetailGeral(){
  if(!_equipeDetailCtx) return;
  let rows = _equipeDetailCtx.todasIncidencias.slice();
  rows = sortRows(rows, S.sort.equipeGeral.key, S.sort.equipeGeral.dir);
  const cols = getFullBaseColumns(rows.length ? rows : S.baseCompleta);
  const size = S.pager.equipeGeral.size;
  const totalPages = Math.max(1, Math.ceil(rows.length/size));
  S.pager.equipeGeral.page = Math.min(S.pager.equipeGeral.page, totalPages);
  const pageRows = rows.slice((S.pager.equipeGeral.page-1)*size, S.pager.equipeGeral.page*size);

  document.getElementById('subtabPanelGeral').innerHTML = `
    <div class="tag-note">Tabela completa: todas as colunas da base principal. Clique em uma incidência, cliente ou equipe para abrir seus detalhes.</div>
    <div class="table-scroll compact"><table><thead><tr>${sortHeaderHtml(cols,'equipeGeral')}</tr></thead>
      <tbody>${pageRows.length ? pageRows.map(r=>`
        <tr style="cursor:pointer" onclick='openRowModal(${JSON.stringify(r[COL.numero])})'>
          ${cols.map(c=>`<td class="${c.key===COL.numero?'strong':''}">${fullBaseCellHtml(r,c.key)}</td>`).join('')}
        </tr>`).join('') : `<tr><td colspan="${cols.length}" style="text-align:center;padding:30px;color:var(--ink-faint)">Nenhum atendimento no filtro atual</td></tr>`}</tbody>
    </table></div>
    ${pagerHtml(S.pager.equipeGeral.page, totalPages, rows.length, 'equipeGeral')}
  `;
  wireSortHeaders('equipeGeral', renderEquipeDetailGeral);
  wirePager('equipeGeral', renderEquipeDetailGeral);
}

function renderEquipeDetailReinc(){
  if(!_equipeDetailCtx) return;
  const casos = _equipeDetailCtx.casos;
  document.getElementById('subtabPanelReinc').innerHTML = casos.length ? `
    <div class="table-scroll compact">
      <table><thead><tr>
        <th>Cliente</th><th>Causa do retorno</th><th>Incidência geradora</th><th>Sua visita (geradora)</th>
        <th>Data do retorno</th><th class="num">Dias até retorno</th><th>Equipe do retorno</th><th>Incidência retorno</th>
      </tr></thead>
      <tbody>${casos.map(c=>`
        <tr>
          <td class="strong"><button class="table-link" onclick='openClientTimeline(${JSON.stringify(String(c.cliente||'').trim())})'>${esc(c.cliente)}</button></td>
          <td>${esc(c.causa||'—')}</td>
          <td>${hasValidValue(c.incGeradora) ? `<button class="table-link" onclick='openRowModal(${JSON.stringify(c.incGeradora)})'>${esc(c.incGeradora)}</button>` : '—'}</td>
          <td>${fmtDate(c.dataGeradora)}</td>
          <td>${fmtDate(c.dataRetorno)}</td>
          <td class="num">${c.diasAteRetorno!=null?c.diasAteRetorno:'—'}</td>
          <td>${hasValidValue(c.equipeRetorno) ? `<button class="table-link" onclick='openEquipeDetail(${JSON.stringify(String(c.equipeRetorno).trim())})'>${esc(c.equipeRetorno)}</button>` : '—'}</td>
          <td>${hasValidValue(c.numero) ? `<button class="table-link" onclick='openRowModal(${JSON.stringify(c.numero)})'>${esc(c.numero)}</button>` : '—'}</td>
        </tr>`).join('')}</tbody></table>
    </div>` : `
    <div class="empty-state">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/></svg>
      <div class="t1">Nenhuma reincidência gerada por esta equipe no filtro atual</div>
      <div class="t2">A equipe tem atendimentos (veja a Tabela Geral), mas nenhum deles resultou em retorno dentro dos critérios ativos.</div>
    </div>`;
}

function exportEquipeDetailCurrent(fmt){
  if(!_equipeDetailCtx) return;
  const {equipe, casos, todasIncidencias, activeSubtab} = _equipeDetailCtx;
  if(activeSubtab==='geral'){
    const rows = todasIncidencias.map(fullBaseExportRow);
    if(!rows.length){ alert('Nenhum registro para exportar no filtro atual.'); return; }
    const fname = `equipe_${equipe}_todas_incidencias_${stamp()}.${fmt}`;
    fmt==='xlsx' ? exportRowsXlsx(rows, fname, 'Tabela Geral') : exportRowsCsv(rows, fname);
  } else {
    const rows = casos.map(c=>({
      'Equipe Geradora': equipe, 'Cliente': c.cliente, 'Causa do Retorno': c.causa,
      'Incidência Geradora': c.incGeradora, 'Data da Geradora': fmtDateTime(c.dataGeradora),
      'Incidência Retorno': c.numero, 'Data do Retorno': fmtDateTime(c.dataRetorno),
      'Dias até Retorno': c.diasAteRetorno, 'Equipe do Retorno': c.equipeRetorno
    }));
    if(!rows.length){ alert('Nenhuma reincidência para exportar no filtro atual.'); return; }
    const fname = `equipe_${equipe}_reincidencias_${stamp()}.${fmt}`;
    fmt==='xlsx' ? exportRowsXlsx(rows, fname, 'Reincidência') : exportRowsCsv(rows, fname);
  }
}

/* ============================================================
   13C. DIAGNÓSTICO DE CAUSAS — base de reincidência oficial
   ============================================================ */
const DIAG_ALERT_META={
  opening1h:{label:'Aberturas em até 1 hora',short:'Até 1h',tone:'red',explain:'Nova abertura do cliente em até 60 minutos da abertura anterior.'},
  overlap:{label:'Ocorrência anterior ainda ativa',short:'Sobreposição',tone:'red',explain:'A reincidência foi aberta antes do encerramento da ocorrência anterior.'},
  premature:{label:'Encerramento prematuro',short:'Encerramento',tone:'orange',explain:'Mesma causa reaberta em até 4 horas após o encerramento.'},
  unresolved:{label:'Atendimento sem solução definitiva',short:'Sem solução',tone:'orange',explain:'Mesma causa voltou em até 24 horas após o encerramento.'},
  teamFailure:{label:'Possível falha operacional da equipe',short:'Falha equipe',tone:'navy',explain:'Mesma causa e mesma equipe deslocada em retorno de até 24 horas.'},
  diagnosisChange:{label:'Mudança de diagnóstico em até 24h',short:'Mudança causa',tone:'blue',explain:'A causa registrada mudou no retorno ocorrido em até 24 horas.'},
  ambiguous:{label:'Vínculo de reincidência ambíguo',short:'Vínculo ambíguo',tone:'navy',explain:'A base informa mais de um vínculo para a mesma ocorrência reincidente.'}
};
function validDate(d){return d instanceof Date&&!isNaN(d);}
function hoursBetween(a,b){return validDate(a)&&validDate(b)?(b-a)/3600000:null;}
function diagDateKey(d){return validDate(d)?`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`:'';}
function startOfWeekKey(d){
  if(!validDate(d))return '';
  const x=new Date(d.getFullYear(),d.getMonth(),d.getDate()),day=(x.getDay()+6)%7;
  x.setDate(x.getDate()-day);
  return diagDateKey(x);
}
function diagPeriodKey(d,granularity){
  if(!validDate(d))return '';
  if(granularity==='mensal')return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
  if(granularity==='semanal')return startOfWeekKey(d);
  return diagDateKey(d);
}
function diagPeriodLabel(key,granularity){
  if(!key)return '—';
  if(granularity==='mensal'){const [y,m]=key.split('-');return `${MESES_NOMES[Number(m)].slice(0,3)}/${String(y).slice(-2)}`;}
  const [y,m,d]=key.split('-');
  return granularity==='semanal'?`Sem. ${d}/${m}`:`${d}/${m}`;
}
function diagnosticPairMatchesFilters(pair){
  const f=S.filters,d=pair.eventDate;
  if(!validDate(d))return false;
  if(f.dateFrom||f.dateTo){
    if(f.dateFrom&&d<f.dateFrom)return false;
    if(f.dateTo&&d>f.dateTo)return false;
  }else{
    if(f.anos.size&&!f.anos.has(d.getFullYear()))return false;
    if(f.meses.size&&!f.meses.has(d.getMonth()+1))return false;
  }
  if(f.equipes.size&&!f.equipes.has(pair.prevTeam)&&!f.equipes.has(pair.nextTeam))return false;
  if(f.polos.size&&!f.polos.has(pair.prevPolo)&&!f.polos.has(pair.nextPolo))return false;
  if(f.causas.size&&!f.causas.has(pair.prevCause)&&!f.causas.has(pair.nextCause))return false;
  if(f.processos.size&&!f.processos.has(pair.prevProcess)&&!f.processos.has(pair.nextProcess))return false;
  if(f.clienteSearch&&!String(pair.client||'').toLowerCase().includes(f.clienteSearch.toLowerCase()))return false;
  if(f.cliAf3minMin!=null||f.cliAf3minMax!=null){
    const v=Number(pair.cliAf3min);
    if(isNaN(v)||(f.cliAf3minMin!=null&&v<f.cliAf3minMin)||(f.cliAf3minMax!=null&&v>f.cliAf3minMax))return false;
  }
  return true;
}
function diagnosticMainMatchesContext(r,includePeriod){
  const f=S.filters;
  if(!isIndicatorRow(r))return false;
  if(f.equipes.size&&!f.equipes.has(String(r[COL.equipeDesl]||'').trim()))return false;
  if(f.polos.size&&!f.polos.has(String(r[COL.polo]||'').trim()))return false;
  if(f.causas.size&&!f.causas.has(r[COL.causa]))return false;
  if(f.processos.size&&!f.processos.has(r[COL.processo]))return false;
  if(f.clienteSearch&&!String(r[COL.nCliente]||'').toLowerCase().includes(f.clienteSearch.toLowerCase()))return false;
  if(f.cliAf3minMin!=null||f.cliAf3minMax!=null){
    const v=Number(r[COL.cliAf3min]);
    if(isNaN(v)||(f.cliAf3minMin!=null&&v<f.cliAf3minMin)||(f.cliAf3minMax!=null&&v>f.cliAf3minMax))return false;
  }
  if(includePeriod){
    const d=r.__dataInicio||r.__dataFim||parseDateVal(r[COL.dataInicio])||parseDateVal(r[COL.dataFim]);
    if(!validDate(d))return false;
    if(f.dateFrom||f.dateTo){
      if(f.dateFrom&&d<f.dateFrom)return false;
      if(f.dateTo&&d>f.dateTo)return false;
    }else{
      if(f.anos.size&&!f.anos.has(d.getFullYear()))return false;
      if(f.meses.size&&!f.meses.has(d.getMonth()+1))return false;
    }
  }
  return true;
}
function buildDiagnosticPairs(){
  const nextCounts=new Map();
  S.baseReincidencia.forEach(r=>{
    const k=normalizeNumero(r[COL2.numeroRein]);
    if(k)nextCounts.set(k,(nextCounts.get(k)||0)+1);
  });
  return S.baseReincidencia.map((r,index)=>{
    const prevMain=r.__prevMain||null,nextMain=r.__nextMain||null;
    const prevStart=r.__dataInicio||(prevMain&&(prevMain.__dataInicio||parseDateVal(prevMain[COL.dataInicio])))||null;
    const prevEnd=r.__dataFim||(prevMain&&(prevMain.__dataFim||parseDateVal(prevMain[COL.dataFim])))||null;
    const nextStart=r.__nextDataInicio||(nextMain&&(nextMain.__dataInicio||parseDateVal(nextMain[COL.dataInicio])))||null;
    const nextEnd=r.__nextDataFim||(nextMain&&(nextMain.__dataFim||parseDateVal(nextMain[COL.dataFim])))||null;
    const prevCause=String(r[COL2.causa]||(prevMain&&prevMain[COL.causa])||'').trim();
    const nextCause=String(r.__nextCausa||(nextMain&&nextMain[COL.causa])||'').trim();
    const prevTeam=String((prevMain&&prevMain[COL.equipeDesl])||r[COL2.equipe]||'').trim();
    const nextTeam=String(r.__nextEquipeDesl||(nextMain&&nextMain[COL.equipeDesl])||'').trim();
    const prevPolo=String(r.__polo||(prevMain&&prevMain[COL.polo])||'').trim();
    const nextPolo=String(r.__nextPolo||(nextMain&&nextMain[COL.polo])||'').trim();
    const gapOpening=hoursBetween(prevStart,nextStart),gapClose=hoursBetween(prevEnd,nextStart);
    const sameCause=!!prevCause&&!!nextCause&&normCausa(prevCause)===normCausa(nextCause);
    const sameTeam=hasValidValue(prevTeam)&&hasValidValue(nextTeam)&&prevTeam===nextTeam;
    const nextKey=normalizeNumero(r[COL2.numeroRein]);
    const ambiguous=hasValidValue(r[COL2.numeroRein2])||(nextKey&&(nextCounts.get(nextKey)||0)>1);
    const flags={
      opening1h:gapOpening!=null&&gapOpening>=0&&gapOpening<=1,
      overlap:gapClose!=null&&gapClose<0,
      premature:sameCause&&gapClose!=null&&gapClose>=0&&gapClose<=4,
      unresolved:sameCause&&gapClose!=null&&gapClose>=0&&gapClose<=24,
      teamFailure:sameCause&&sameTeam&&gapClose!=null&&gapClose>=0&&gapClose<=24,
      diagnosisChange:!sameCause&&!!nextCause&&gapClose!=null&&gapClose>=0&&gapClose<=24,
      ambiguous:!!ambiguous
    };
    const eventDate=nextStart||prevStart||prevEnd;
    return {
      id:index,row:r,prevMain,nextMain,client:r[COL2.nCliente]||(prevMain&&prevMain[COL.nCliente]),
      prevNumber:r[COL2.numero],nextNumber:r[COL2.numeroRein]||(nextMain&&nextMain[COL.numero]),
      prevStart,prevEnd,nextStart,nextEnd,prevCause,nextCause,prevTeam,nextTeam,prevPolo,nextPolo,
      prevProcess:r.__processo||(prevMain&&prevMain[COL.processo]),nextProcess:r.__nextProcesso||(nextMain&&nextMain[COL.processo]),
      cliAf3min:r.__cliAf3min||r.__nextCliAf3min,eventDate,gapOpening,gapClose,
      within24:gapOpening!=null&&gapOpening>=0&&gapOpening<=24,sameCause,sameTeam,flags
    };
  }).filter(p=>!isAtendimentoRemoto(p.row,COL2.causa)&&!(p.nextMain&&isAtendimentoRemoto(p.nextMain)));
}
function maxMetricItem(list,metric){
  return list.reduce((best,item)=>!best||metric(item)>metric(best)?item:best,null);
}
function getDiagnosticAnalysis(){
  const key=filterCacheKey()+`|diag:${S.baseReincidencia.length}:${S.baseCompleta.length}:${S.reincidenciaStats.reincidentesVinculadas||0}`;
  if(_diagnosticCache.has(key))return _diagnosticCache.get(key);
  const allPairs=buildDiagnosticPairs(),pairs=allPairs.filter(diagnosticPairMatchesFilters);
  const alerts={};
  Object.keys(DIAG_ALERT_META).forEach(type=>alerts[type]=pairs.filter(p=>p.flags[type]));
  alerts.within24=pairs.filter(p=>p.within24);
  const daily=new Map();
  pairs.forEach(p=>{
    const k=diagDateKey(p.eventDate);if(!k)return;
    if(!daily.has(k))daily.set(k,{key:k,date:p.eventDate,reinc:0,within24:0,critical:0,total:0,pct:0});
    const d=daily.get(k);d.reinc++;if(p.within24)d.within24++;
    if(Object.values(p.flags).some(Boolean))d.critical++;
  });
  S.baseCompleta.filter(r=>diagnosticMainMatchesContext(r,true)).forEach(r=>{
    const d=r.__dataInicio||r.__dataFim||parseDateVal(r[COL.dataInicio])||parseDateVal(r[COL.dataFim]),k=diagDateKey(d);
    if(!k)return;
    if(!daily.has(k))daily.set(k,{key:k,date:d,reinc:0,within24:0,critical:0,total:0,pct:0});
    daily.get(k).total++;
  });
  const dailyList=[...daily.values()].sort((a,b)=>a.key.localeCompare(b.key));
  dailyList.forEach(d=>d.pct=d.total?d.reinc/d.total*100:0);
  const maxVolume=maxMetricItem(dailyList,d=>d.reinc);
  const maxPct=maxMetricItem(dailyList.filter(d=>d.total>0),d=>d.pct);
  const max24=maxMetricItem(dailyList,d=>d.within24);
  const criticalDay=maxMetricItem(dailyList,d=>d.critical*10+d.reinc);
  const gran=S.filters.granularity==='personalizado'?'diario':(S.filters.granularity||'diario');
  const grouped=new Map();
  dailyList.forEach(d=>{
    const k=diagPeriodKey(d.date,gran);
    if(!grouped.has(k))grouped.set(k,{key:k,label:diagPeriodLabel(k,gran),reinc:0,total:0,within24:0,critical:0,pct:0});
    const g=grouped.get(k);g.reinc+=d.reinc;g.total+=d.total;g.within24+=d.within24;g.critical+=d.critical;
  });
  const series=[...grouped.values()].sort((a,b)=>a.key.localeCompare(b.key));
  series.forEach(g=>g.pct=g.total?g.reinc/g.total*100:0);
  const causeMap=new Map(),teamMap=new Map();
  pairs.forEach(p=>{
    if(p.prevCause)causeMap.set(p.prevCause,(causeMap.get(p.prevCause)||0)+1);
    if(p.flags.teamFailure&&p.prevTeam)teamMap.set(p.prevTeam,(teamMap.get(p.prevTeam)||0)+1);
  });
  const topCause=[...causeMap].sort((a,b)=>b[1]-a[1])[0]||['—',0];
  const topTeam=[...teamMap].sort((a,b)=>b[1]-a[1])[0]||['—',0];
  const linked=pairs.filter(p=>p.nextMain).length;
  const result={pairs,alerts,daily:dailyList,series,maxVolume,maxPct,max24,criticalDay,topCause,topTeam,linked};
  _diagnosticCache.set(key,result);
  while(_diagnosticCache.size>6)_diagnosticCache.delete(_diagnosticCache.keys().next().value);
  return result;
}
function diagnosticSvg(series){
  if(!series.length)return '<div class="empty-state"><div class="t1">Sem dados temporais no filtro atual</div><div class="t2">Ajuste o período ou confira o vínculo com a base principal.</div></div>';
  const W=900,H=250,L=28,R=18,T=25,B=38,plotH=H-T-B,plotW=W-L-R;
  const maxCount=Math.max(1,...series.map(s=>s.reinc)),maxPct=Math.max(1,...series.map(s=>s.pct));
  const step=plotW/series.length,barW=Math.max(4,Math.min(24,step*.48));
  const pts=[];
  const items=series.map((s,i)=>{
    const x=L+step*i+step/2,bh=s.reinc/maxCount*plotH*.82,y=H-B-bh,py=T+(1-s.pct/maxPct)*plotH;
    pts.push(`${x.toFixed(1)},${py.toFixed(1)}`);
    const showLabel=series.length<=18||i%Math.ceil(series.length/12)===0||i===series.length-1;
    return `<g data-diag-period="${esc(s.key)}" tabindex="0" aria-label="${esc(s.label)}: ${s.reinc} reincidências, ${fmtPct(s.pct)}">
      <rect x="${(x-barW/2).toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="3" fill="#c8ddd3"/>
      <text x="${x.toFixed(1)}" y="${Math.max(12,y-5).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="700" fill="#526159">${fmtNum(s.reinc)}</text>
      ${showLabel?`<text x="${x.toFixed(1)}" y="${H-15}" text-anchor="middle" font-size="8.5" fill="#73817a">${esc(s.label)}</text>`:''}
    </g>`;
  }).join('');
  const dots=series.map((s,i)=>{
    const x=L+step*i+step/2,py=T+(1-s.pct/maxPct)*plotH;
    return `<g data-diag-period="${esc(s.key)}" tabindex="0"><circle cx="${x.toFixed(1)}" cy="${py.toFixed(1)}" r="4" fill="#008556"/><text x="${x.toFixed(1)}" y="${Math.max(10,py-8).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="800" fill="#00764c">${fmtPct(s.pct)}</text></g>`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolução temporal de reincidências"><line x1="${L}" y1="${H-B}" x2="${W-R}" y2="${H-B}" stroke="#dce6e1"/><polyline points="${pts.join(' ')}" fill="none" stroke="#008556" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>${items}${dots}</svg>`;
}
function diagDayCard(label,item,metric,type){
  if(!item)return `<div class="diag-day"><div class="label">${esc(label)}</div><div class="date">—</div><div class="metric">Sem dados</div></div>`;
  return `<button type="button" class="diag-day diag-clickable" data-diag-date="${esc(item.key)}" data-diag-type="${type}"><div class="label">${esc(label)}</div><div class="date">${fmtDate(item.date)}</div><div class="metric">${esc(metric(item))}</div></button>`;
}
function dvIcon(name){
  const p={
    file:'<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v5h5M10 12h5M10 16h5"/>',
    download:'<path d="M12 3v12m0 0l-4-4m4 4l4-4M4 18v3h16v-3"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 10v7M12 7h.01"/>',
    reset:'<path d="M4 8V3m0 0h5M4 3l3.5 3.5A8 8 0 112 12"/>',
    clockAlert:'<circle cx="11" cy="11" r="7"/><path d="M11 7v5l3 2M19 15v3M19 21h.01"/>',
    overlap:'<circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/>',
    timer:'<circle cx="12" cy="13" r="8"/><path d="M12 13V8m-3-5h6M12 3v2M18 7l2-2"/>',
    check:'<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
    calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M8 14h.01M12 14h.01M16 14h.01"/>',
    percent:'<circle cx="8" cy="8" r="2"/><circle cx="16" cy="16" r="2"/><path d="M17 7L7 17"/>',
    warning:'<path d="M12 3L2.5 20h19z"/><path d="M12 9v5M12 17h.01"/>',
    change:'<path d="M7 7h11l-3-3m3 3l-3 3M17 17H6l3 3m-3-3l3-3"/>',
    database:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
    chevron:'<path d="M9 5l7 7-7 7"/>',
    down:'<path d="M5 9l7 7 7-7"/>',
    arrow:'<path d="M5 12h14m-5-5l5 5-5 5"/>',
    shield:'<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M9 12l2 2 4-5"/>',
    close:'<path d="M6 6l12 12M18 6L6 18"/>',
    search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="M16 16l5 5"/>'
  };
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p[name]||p.info}</svg>`;
}
function diagnosticDisplayBounds(){
  const f=S.filters,year=[...f.anos][0]||2026,now=new Date();
  const from=f.dateFrom||new Date(year,0,1);
  const to=f.dateTo||(year===now.getFullYear()?now:new Date(year,11,31,23,59,59));
  return {from,to};
}
function diagnosticDateInputValue(d){return validDate(d)?`${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`:'';}
function parseDiagnosticDateInput(value,endOfDay){
  const m=String(value||'').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if(!m)return null;
  const d=new Date(Number(m[3]),Number(m[2])-1,Number(m[1]),endOfDay?23:0,endOfDay?59:0,endOfDay?59:0);
  return validDate(d)&&d.getDate()===Number(m[1])&&d.getMonth()===Number(m[2])-1?d:null;
}
function diagnosticSelectOptions(values,selected,allLabel){
  return `<option value="">${esc(allLabel)}</option>${(values||[]).map(v=>`<option value="${esc(v)}" ${selected&&selected.has(v)?'selected':''}>${esc(v)}</option>`).join('')}`;
}
function diagnosticCriticalBreakdown(a,key){
  const day=a.pairs.filter(p=>diagDateKey(p.eventDate)===key);
  const count=t=>day.filter(p=>p.flags[t]).length;
  return `${fmtNum(count('overlap'))} sobreposição · ${fmtNum(count('premature'))} encerramentos · ${fmtNum(count('unresolved'))} retornos ≤24h`;
}

/* ============================================================
   ANÁLISE POR CAUSA — comparativo anual e drill-down
   ============================================================ */
let _causeEventsCache={key:'',rows:[]};
let _causeIncidenceEventsCache={key:'',rows:[]};
function causeIndicatorLabel(){return recurrenceIndicatorLabel(S.causeUI.indicator)}
/* A subaba usa exatamente a mesma referência da Visão Geral. Na Conexão,
   Data Fim e Causa são as colunas da Base Reincidente; no Geral, são os
   campos da ocorrência reincidente calculada na base central. */
function causeEventDate(row){
  return S.causeUI.indicator==='geral'
    ? (parseDateVal(row&&row.__nextDataFim)||parseDateVal(row&&row.__dataFim))
    : (parseDateVal(row&&row.__dataFim)||parseDateVal(row&&row[COL2.dataFim]));
}
function causeEventTeam(row){
  if(S.causeUI.indicator==='conexao')return centralGeneratorTeam(row)||'Não identificada';
  const current=row&&row.__nextEquipeDesl;
  return hasValidValue(current)?String(current).trim():'Não identificada';
}
function causeEventType(row){
  const current=row&&row.__nextMain&&row.__nextMain[COL.nt],previous=row&&row.__prevMain&&row.__prevMain[COL.nt];
  const value=hasValidValue(current)?current:previous;
  return hasValidValue(value)?String(value).trim().toUpperCase():'Não identificado';
}
function causeEventCause(row){
  const value=S.causeUI.indicator==='geral'?(row&&row.__nextCausa):(row&&row[COL2.causa]);
  const fallback=row&&row[COL2.causa];
  return hasValidValue(value)?String(value).trim():(hasValidValue(fallback)?String(fallback).trim():'Não identificada');
}
function causeEventProcess(row){
  const value=centralReincidenceProcess(row);
  return value||'Não identificado';
}
function causeAnalysisEvents(){
  const key=[S.causeUI.indicator,S.processedAt||'',S.reincidenciaProcessedAt||'',S.baseCompleta.length,S.baseReincidencia.length].join('|');
  if(_causeEventsCache.key===key)return _causeEventsCache.rows;
  if(S.causeUI.indicator==='grupo'){
    const rows=allGroupRecurrenceEvents().map((event,index)=>{const row=event.row,previous=event.previous,date=row.__dataFim,client=normalizeNumero(row[COL.nCliente]);return {id:`ca-group-${index}-${client}-${date.getTime()}`,row,date,year:date.getFullYear(),month:date.getMonth()+1,client,clientRaw:row[COL.nCliente]||client,cause:row[COL.causa]||'Não identificada',team:row[COL.equipeDesl]||'Não identificada',customerType:hasValidValue(row[COL.nt])?String(row[COL.nt]).trim().toUpperCase():'Não identificado',process:processLabelFromBase(row[COL.processo]),incident:row[COL.numero]||'',previousIncident:previous[COL.numero]||'',previousDate:previous.__dataFim,group:event.group,groupList:event.groups}});
    _causeEventsCache={key,rows};return rows;
  }
  const source=S.causeUI.indicator==='geral'?fiscalizacaoGeneralRecurrences():S.baseReincidencia;
  const rows=[];
  source.forEach((row,index)=>{
    if(isAtendimentoRemoto(row,COL2.causa)||CAUSAS_ATENDIMENTO_REMOTO.has(normCausa(causeEventCause(row))))return;
    const date=causeEventDate(row);if(!validDate(date))return;
    const client=normalizeNumero(row[COL2.nCliente]);if(!client)return;
    rows.push({
      id:`ca-${index}-${client}-${date.getTime()}`,row,date,year:date.getFullYear(),month:date.getMonth()+1,
      client,clientRaw:row[COL2.nCliente]||client,cause:causeEventCause(row),team:causeEventTeam(row),
      customerType:causeEventType(row),process:causeEventProcess(row),incident:row[COL2.numeroRein]||row[COL2.numero]||'',
      previousIncident:row[COL2.numero]||'',previousDate:parseDateVal(row.__dataFim)||parseDateVal(row[COL2.dataFim])
    });
  });
  _causeEventsCache={key,rows};return rows;
}
/* Denominador oficial do percentual: incidências da base central com
   COM EQUIPE, Data Fim válida e causa diferente de ATENDIMENTO REMOTO. */
function causeIncidenceEvents(){
  const key=[S.processedAt||'',S.baseCompleta.length].join('|');
  if(_causeIncidenceEventsCache.key===key)return _causeIncidenceEventsCache.rows;
  const rows=[];
  S.baseCompleta.forEach((row,index)=>{
    if(!isIndicatorRow(row))return;
    const date=parseDateVal(row.__dataFim)||parseDateVal(row[COL.dataFim]);if(!validDate(date))return;
    const client=normalizeNumero(row[COL.nCliente]);
    rows.push({id:`cai-${index}`,row,date,year:date.getFullYear(),month:date.getMonth()+1,client,incident:normalizeNumero(row[COL.numero]),cause:hasValidValue(row[COL.causa])?String(row[COL.causa]).trim():'Não identificada',team:hasValidValue(row[COL.equipeDesl])?String(row[COL.equipeDesl]).trim():'Não identificada',customerType:hasValidValue(row[COL.nt])?String(row[COL.nt]).trim().toUpperCase():'Não identificado'});
  });
  _causeIncidenceEventsCache={key,rows};return rows;
}
function causePeriodLimit(events){
  const mode=S.causeUI.periodMode||'equivalent',year=Number(S.causeUI.currentYear)||2026;
  if(mode==='q1')return 3;if(mode==='q2')return 6;if(mode==='q3')return 9;if(mode==='full')return 12;
  const months=events.filter(e=>e.year===year).map(e=>e.month).concat(causeIncidenceEvents().filter(e=>e.year===year).map(e=>e.month));
  return months.length?Math.max(...months):12;
}
function causeFrequencyMatch(count,bucket){
  if(!bucket)return true;if(bucket==='2')return count===2;if(bucket==='3')return count===3;if(bucket==='4')return count>=4;return true;
}
function causeAnalysisData(){
  const ui=S.causeUI,currentYear=Number(ui.currentYear)||2026,priorYear=currentYear-1,raw=causeAnalysisEvents(),limit=causePeriodLimit(raw);
  let events=raw.filter(e=>(e.year===currentYear||e.year===priorYear)&&e.month<=limit);
  if(ui.cause)events=events.filter(e=>e.cause===ui.cause);
  if(ui.team)events=events.filter(e=>e.team===ui.team);
  if(ui.customerType)events=events.filter(e=>e.customerType===ui.customerType);
  if(ui.search){const q=normalizeNumero(ui.search);events=events.filter(e=>e.client.includes(q)||normalizeNumero(e.incident).includes(q));}
  const current=events.filter(e=>e.year===currentYear),prior=events.filter(e=>e.year===priorYear);
  let incidenceEvents=causeIncidenceEvents().filter(e=>(e.year===currentYear||e.year===priorYear)&&e.month<=limit);
  if(ui.cause)incidenceEvents=incidenceEvents.filter(e=>e.cause===ui.cause);
  if(ui.team)incidenceEvents=incidenceEvents.filter(e=>e.team===ui.team);
  if(ui.customerType)incidenceEvents=incidenceEvents.filter(e=>e.customerType===ui.customerType);
  if(ui.search){const q=normalizeNumero(ui.search);incidenceEvents=incidenceEvents.filter(e=>e.client.includes(q)||e.incident.includes(q));}
  const currentIncidenceEvents=incidenceEvents.filter(e=>e.year===currentYear),priorIncidenceEvents=incidenceEvents.filter(e=>e.year===priorYear);
  const currentClients=new Set(current.map(e=>e.client)),priorClients=new Set(prior.map(e=>e.client));
  const monthly=[];
  for(let m=1;m<=limit;m++){
    const currentRows=current.filter(e=>e.month===m),priorRows=prior.filter(e=>e.month===m),currentIncidenceRows=currentIncidenceEvents.filter(e=>e.month===m),priorIncidenceRows=priorIncidenceEvents.filter(e=>e.month===m);
    monthly.push({month:m,current:currentRows.length,prior:priorRows.length,currentRows,priorRows,currentIncidences:currentIncidenceRows.length,priorIncidences:priorIncidenceRows.length,currentIncidenceRows,priorIncidenceRows,currentPct:currentIncidenceRows.length?currentRows.length/currentIncidenceRows.length*100:0,priorPct:priorIncidenceRows.length?priorRows.length/priorIncidenceRows.length*100:0});
  }
  const causeMap=new Map();
  for(const e of events){if(!causeMap.has(e.cause))causeMap.set(e.cause,{cause:e.cause,current:0,prior:0,currentRows:[],priorRows:[],monthly:Array.from({length:limit},(_,i)=>({month:i+1,current:0,prior:0}))});const c=causeMap.get(e.cause),isCurrent=e.year===currentYear;c[isCurrent?'current':'prior']++;c[isCurrent?'currentRows':'priorRows'].push(e);c.monthly[e.month-1][isCurrent?'current':'prior']++;}
  const causes=[...causeMap.values()].map(c=>{
    c.delta=c.current-c.prior;c.deltaPct=c.prior?c.delta/c.prior*100:(c.current?100:0);c.share=current.length?c.current/current.length*100:0;
    const growth=c.monthly.find(x=>x.current>x.prior);c.growthStart=growth?growth.month:null;
    let acceleration=null;c.monthly.forEach(x=>{const pct=x.prior?(x.current-x.prior)/x.prior*100:(x.current?100:0);if(!acceleration||pct>acceleration.pct)acceleration={month:x.month,pct,current:x.current,prior:x.prior}});c.acceleration=acceleration;return c;
  }).sort((a,b)=>b.current-a.current||b.delta-a.delta||a.cause.localeCompare(b.cause));
  const top5=causes.slice(0,5),top5Share=current.length?top5.reduce((n,c)=>n+c.current,0)/current.length*100:0;
  if(!ui.selectedCause||!causeMap.has(ui.selectedCause))ui.selectedCause=top5[0]?.cause||causes[0]?.cause||'';
  const selected=causeMap.get(ui.selectedCause)||top5[0]||null;
  const teamCounts=new Map(),typeCounts=new Map(),clientCounts=new Map();
  current.forEach(e=>{teamCounts.set(e.team,(teamCounts.get(e.team)||0)+1);typeCounts.set(e.customerType,(typeCounts.get(e.customerType)||0)+1);clientCounts.set(e.client,(clientCounts.get(e.client)||0)+1)});
  const topTeam=[...teamCounts].sort((a,b)=>b[1]-a[1])[0]||['—',0],topType=[...typeCounts].sort((a,b)=>b[1]-a[1])[0]||['—',0];
  const clients3=[...clientCounts].filter(([,n])=>n>=3),clients3Share=currentClients.size?clients3.length/currentClients.size*100:0;
  let critical={start:1,end:Math.min(3,limit),count:0};for(let m=1;m<=Math.max(1,limit-2);m++){const count=current.filter(e=>e.month>=m&&e.month<=m+2).length;if(count>critical.count)critical={start:m,end:Math.min(limit,m+2),count}}
  const overallGrowthMonth=monthly.find(x=>x.current>x.prior)||null;
  const maxGrowthMonth=[...monthly].sort((a,b)=>{const pa=a.prior?(a.current-a.prior)/a.prior*100:(a.current?100:0),pb=b.prior?(b.current-b.prior)/b.prior*100:(b.current?100:0);return pb-pa})[0]||null;
  const topPositive=[...causes].filter(c=>c.delta>0).sort((a,b)=>b.delta-a.delta)[0]||causes[0]||null;
  const topReduction=[...causes].filter(c=>c.delta<0).sort((a,b)=>a.delta-b.delta)[0]||null;
  return {events,current,prior,incidenceEvents,currentIncidenceEvents,priorIncidenceEvents,currentYear,priorYear,limit,currentClients,priorClients,monthly,causes,top5,top5Share,selected,topTeam,topType,clientCounts,clients3Share,critical,overallGrowthMonth,maxGrowthMonth,topPositive,topReduction,currentPct:currentIncidenceEvents.length?current.length/currentIncidenceEvents.length*100:0,priorPct:priorIncidenceEvents.length?prior.length/priorIncidenceEvents.length*100:0};
}
const CA_MONTHS=['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
function causeMonthLabel(m,year){return `${CA_MONTHS[m-1]}/${String(year).slice(-2)}`}
function causePctDelta(current,prior){return prior?(current-prior)/prior*100:(current?100:0)}
function causeFmtPp(value){return `${Number(value||0).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})} pp`}
function causeDeltaHtml(value){const cls=value>0?'up':'down',arrow=value>0?'▲':value<0?'▼':'•';return `<span class="trend ${cls}">${arrow} ${fmtPct(Math.abs(value))}</span>`}
function causeExpandButton(kind){return `<button class="ca-expand" type="button" data-ca-expand="${kind}" title="Abrir em tamanho maior"><span class="x">↗</span> Ampliar</button>`}
function causeComparisonBarsSvg(d){
  const W=1500,H=300,L=25,R=15,T=72,B=36,ph=H-T-B,n=Math.max(1,d.monthly.length),usable=W-230,step=usable/n,bar=Math.max(22,Math.min(34,step*.24)),monthMax=Math.max(1,...d.monthly.flatMap(x=>[x.prior,x.current])),accPrior=d.prior.length,accCurrent=d.current.length,accMax=Math.max(1,accPrior,accCurrent);
  let html=`<svg class="ca-chart ca-compare-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Comparativo mensal ${d.priorYear} e ${d.currentYear}" shape-rendering="geometricPrecision" text-rendering="geometricPrecision"><defs><marker id="caArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#17231e"/></marker></defs><line x1="${L}" y1="${H-B}" x2="${W-R}" y2="${H-B}" stroke="#26332e" stroke-width="1.4" vector-effect="non-scaling-stroke"/>`;
  const pair=(s,i,cx,max,drillPrefix)=>{const hp=s.prior/max*ph,hc=s.current/max*ph,yp=H-B-hp,yc=H-B-hc,pct=causePctDelta(s.current,s.prior),pctText=`${pct>0?'+':''}${Math.round(pct)}%`,ovalY=Math.max(17,Math.min(45,Math.min(yp,yc)-48)),priorX=cx-bar/2-5,currentX=cx+bar/2+5,priorLabelY=Math.max(T-7,yp-8),currentLabelY=Math.max(T-7,yc-8),priorStem=Math.max(ovalY+14,priorLabelY-14),currentStem=Math.max(ovalY+14,currentLabelY-14),drill=drillPrefix==='acc'?'all':'month';return `<g data-cause-drill="${drill}" data-cause-value="${drillPrefix==='acc'?'':`${d.priorYear}-${s.month}`}"><rect x="${cx-bar-5}" y="${yp}" width="${bar}" height="${Math.max(1,hp)}" fill="#0b347d"/><text x="${priorX}" y="${priorLabelY}" text-anchor="middle" font-size="11" font-weight="800" fill="#0b347d">${fmtNum(s.prior)}</text></g><g data-cause-drill="${drill}" data-cause-value="${drillPrefix==='acc'?'':`${d.currentYear}-${s.month}`}"><rect x="${cx+5}" y="${yc}" width="${bar}" height="${Math.max(1,hc)}" fill="#008556"/><text x="${currentX}" y="${currentLabelY}" text-anchor="middle" font-size="11" font-weight="900" fill="#008556">${fmtNum(s.current)}</text></g><path d="M${priorX} ${priorStem}V${ovalY}H${currentX}V${currentStem}" fill="none" stroke="#17231e" stroke-width="1.35" marker-end="url(#caArrow)" vector-effect="non-scaling-stroke"/><ellipse cx="${cx}" cy="${ovalY}" rx="27" ry="13" fill="#fff" stroke="#17231e" stroke-width="1.1" vector-effect="non-scaling-stroke"/><text x="${cx}" y="${ovalY+4}" text-anchor="middle" font-size="11" font-weight="900">${pctText}</text><text x="${cx}" y="${H-12}" text-anchor="middle" font-size="11" font-weight="650">${drillPrefix==='acc'?'Acumulado':CA_MONTHS[s.month-1]}</text>`};
  d.monthly.forEach((s,i)=>{const cx=L+step*i+step/2;html+=pair(s,i,cx,monthMax,'month')});
  const separator=W-195;html+=`<line x1="${separator}" y1="${T-10}" x2="${separator}" y2="${H-B+4}" stroke="#aab7b1" stroke-width="1.2" stroke-dasharray="5 5" vector-effect="non-scaling-stroke"/>`;
  html+=pair({prior:accPrior,current:accCurrent,month:0},n,W-92,accMax,'acc');
  html+=`<g transform="translate(${W/2-62},14)"><rect width="15" height="11" fill="#0b347d"/><text x="22" y="10" font-size="11" font-weight="750">${d.priorYear}</text><rect x="84" width="15" height="11" fill="#008556"/><text x="106" y="10" font-size="11" font-weight="750">${d.currentYear}</text></g></svg>`;return html;
}
function causeGrowthSvg(d,selected){
  if(!selected)return '<div class="ca-empty">Sem causa selecionada.</div>';
  const series=selected.monthly,W=900,H=300,L=20,R=28,T=48,B=32,pw=W-L-R,ph=H-T-B,max=Math.max(1,...series.flatMap(x=>[x.prior,x.current])),step=series.length>1?pw/(series.length-1):pw,priorPts=[],currentPts=[];
  const start=selected.growthStart,peak=selected.acceleration?.month;
  let html=`<svg class="ca-chart ca-growth-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Momento de crescimento por causa" shape-rendering="geometricPrecision" text-rendering="geometricPrecision">`;
  series.forEach((s,i)=>{const x=L+step*i,yp=T+ph-s.prior/max*ph,yc=T+ph-s.current/max*ph;priorPts.push(`${x},${yp}`);currentPts.push(`${x},${yc}`);html+=`<text x="${x}" y="${H-10}" text-anchor="middle">${CA_MONTHS[s.month-1]}</text>`});
  html+=`<polyline points="${priorPts.join(' ')}" fill="none" stroke="#0b347d" stroke-width="3.8" vector-effect="non-scaling-stroke"/><polyline points="${currentPts.join(' ')}" fill="none" stroke="#008556" stroke-width="3.8" vector-effect="non-scaling-stroke"/>`;
  series.forEach((s,i)=>{const x=L+step*i,yp=T+ph-s.prior/max*ph,yc=T+ph-s.current/max*ph,val=`${d.currentYear}-${s.month}::${encodeURIComponent(selected.cause)}`;let priorLabelY=Math.min(H-B-6,yp+17),currentLabelY=Math.max(17,yc-12);if(Math.abs(yp-yc)<25){if(yc<=yp){currentLabelY=Math.max(17,yc-13);priorLabelY=Math.min(H-B-6,yp+19)}else{priorLabelY=Math.max(17,yp-13);currentLabelY=Math.min(H-B-6,yc+19)}}const halo='paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round';html+=`<g data-cause-drill="causeMonth" data-cause-value="${val}"><circle cx="${x}" cy="${yp}" r="5.5" fill="#0b347d"/><circle cx="${x}" cy="${yc}" r="5.5" fill="#008556"/><text x="${x}" y="${currentLabelY}" text-anchor="middle" font-weight="850" fill="#008556" style="${halo}">${fmtNum(s.current)}</text><text x="${x}" y="${priorLabelY}" text-anchor="middle" font-weight="850" fill="#0b347d" style="${halo}">${fmtNum(s.prior)}</text></g>`});
  if(start){const i=start-1,x=L+step*i;html+=`<line x1="${x}" y1="${T}" x2="${x}" y2="${H-B}" stroke="#008556" stroke-dasharray="4 4"/><rect x="${Math.max(4,x-54)}" y="8" width="108" height="32" rx="6" fill="#eef8f3" stroke="#008556"/><text x="${x}" y="21" text-anchor="middle" fill="#008556" font-weight="800">Início do crescimento</text><text x="${x}" y="34" text-anchor="middle" fill="#008556">${causeMonthLabel(start,d.currentYear)}</text>`}
  if(peak&&peak!==start){const i=peak-1,x=L+step*i;html+=`<line x1="${x}" y1="${T}" x2="${x}" y2="${H-B}" stroke="#e17b25" stroke-dasharray="4 4"/><rect x="${Math.max(4,x-47)}" y="8" width="94" height="32" rx="6" fill="#fff3e7" stroke="#e17b25"/><text x="${x}" y="21" text-anchor="middle" fill="#d66b10" font-weight="800">Maior aceleração</text><text x="${x}" y="34" text-anchor="middle" fill="#d66b10">${causeMonthLabel(peak,d.currentYear)}</text>`}
  html+=`</svg>`;return `<div class="ca-chart-shell"><div class="ca-centered-legend"><span><i style="--legend:#0b347d"></i>${d.priorYear}</span><span><i style="--legend:#008556"></i>${d.currentYear}</span></div>${html}</div>`;
}
function causeProportionalInsight(d){
  const currentInc=d.currentIncidenceEvents.length,priorInc=d.priorIncidenceEvents.length,currentRec=d.current.length,priorRate=d.priorPct,currentRate=d.currentPct,incDelta=causePctDelta(currentInc,priorInc),rateDelta=currentRate-priorRate,relativeRate=causePctDelta(currentRate,priorRate),expected=priorRate?Math.round(currentInc*priorRate/100):null,difference=expected==null?null:currentRec-expected,equivalent=Math.abs(rateDelta)<=.2;
  if(!priorInc||!priorRate)return {tone:'#7a8b84',badge:'BASE',text:`Não há incidências e reincidências suficientes em ${d.priorYear} para calcular a equivalência proporcional.`};
  if(equivalent)return {tone:'#008556',badge:'SIM',text:`Proporcionalmente, os anos estão equivalentes: a taxa variou de ${fmtPct(priorRate)} em ${d.priorYear} para ${fmtPct(currentRate)} em ${d.currentYear} (${rateDelta>=0?'+':''}${causeFmtPp(rateDelta)}), apesar de o volume de incidências ter variado ${incDelta>=0?'+':''}${fmtPct(incDelta)}.`};
  if(rateDelta>0)return {tone:'#c93636',badge:'NÃO',text:`O maior volume de incidências não explica sozinho o aumento. As incidências variaram ${incDelta>=0?'+':''}${fmtPct(incDelta)}, mas a taxa de reincidência subiu de ${fmtPct(priorRate)} para ${fmtPct(currentRate)} (+${causeFmtPp(rateDelta)}; ${relativeRate>=0?'+':''}${fmtPct(relativeRate)} proporcionalmente). Mantida a taxa de ${d.priorYear}, seriam esperadas ${fmtNum(expected)} reincidências em ${d.currentYear}; ocorreram ${fmtNum(currentRec)} (${difference>=0?'+':''}${fmtNum(difference)}).`};
  return {tone:'#008556',badge:'MELHOR',text:`Mesmo com variação de ${incDelta>=0?'+':''}${fmtPct(incDelta)} no volume de incidências, a taxa caiu de ${fmtPct(priorRate)} em ${d.priorYear} para ${fmtPct(currentRate)} em ${d.currentYear} (${causeFmtPp(rateDelta)}). Mantida a proporção anterior, seriam esperadas ${fmtNum(expected)} reincidências; ocorreram ${fmtNum(currentRec)} (${difference>=0?'+':''}${fmtNum(difference)}).`};
}
function causeProportionalInsightHtml(d){const insight=causeProportionalInsight(d);return `<div class="ca-proportional-insight" style="--insight-tone:${insight.tone}"><div class="badge">${insight.badge}</div><div><b>Leitura proporcional — o volume de incidências explica o resultado?</b><span>${insight.text}</span></div></div>`}
function causeRateVolumeHtml(d){
  const W=1160,H=340,L=20,R=20,T=38,lineBottom=178,barTop=220,barBottom=305,n=Math.max(1,d.monthly.length),step=(W-L-R)/n,maxPct=Math.max(1,...d.monthly.flatMap(s=>[s.priorPct,s.currentPct])),pctAxis=Math.max(4,Math.ceil(maxPct/2)*2),maxInc=Math.max(1,...d.monthly.flatMap(s=>[s.priorIncidences,s.currentIncidences])),priorPts=[],currentPts=[];
  let svg=`<svg class="ca-rate-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Percentual de reincidência e volume de incidências" shape-rendering="geometricPrecision" text-rendering="geometricPrecision">`;
  d.monthly.forEach((s,i)=>{const x=L+step*(i+.5),yp=lineBottom-s.priorPct/pctAxis*(lineBottom-T),yc=lineBottom-s.currentPct/pctAxis*(lineBottom-T);priorPts.push(`${x},${yp}`);currentPts.push(`${x},${yc}`)});
  svg+=`<polyline points="${priorPts.join(' ')}" fill="none" stroke="#0b347d" stroke-width="3.4" vector-effect="non-scaling-stroke"/><polyline points="${currentPts.join(' ')}" fill="none" stroke="#008556" stroke-width="3.4" vector-effect="non-scaling-stroke"/>`;
  d.monthly.forEach((s,i)=>{const x=L+step*(i+.5),yp=lineBottom-s.priorPct/pctAxis*(lineBottom-T),yc=lineBottom-s.currentPct/pctAxis*(lineBottom-T),barW=Math.min(25,step*.22),priorH=s.priorIncidences/maxInc*(barBottom-barTop),currentH=s.currentIncidences/maxInc*(barBottom-barTop);let priorLabelY=Math.min(lineBottom-4,yp+17),currentLabelY=Math.max(T+10,yc-11);if(Math.abs(yp-yc)<24){if(yc<=yp){currentLabelY=Math.max(T+10,yc-13);priorLabelY=Math.min(lineBottom-4,yp+19)}else{priorLabelY=Math.max(T+10,yp-13);currentLabelY=Math.min(lineBottom-4,yc+19)}}const halo='paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round';svg+=`<g data-cause-drill="monthPair" data-cause-value="${s.month}"><circle cx="${x}" cy="${yp}" r="5" fill="#0b347d"/><text x="${x}" y="${priorLabelY}" text-anchor="middle" fill="#0b347d" font-weight="850" style="${halo}">${fmtPct(s.priorPct)}</text><circle cx="${x}" cy="${yc}" r="5" fill="#008556"/><text x="${x}" y="${currentLabelY}" text-anchor="middle" fill="#008556" font-weight="850" style="${halo}">${fmtPct(s.currentPct)}</text><rect x="${x-barW-3}" y="${barBottom-priorH}" width="${barW}" height="${Math.max(1,priorH)}" fill="#0b347d"/><rect x="${x+3}" y="${barBottom-currentH}" width="${barW}" height="${Math.max(1,currentH)}" fill="#008556"/><text x="${x-barW/2-3}" y="${barBottom-priorH-6}" text-anchor="middle" fill="#0b347d" font-weight="750" style="${halo}">${fmtNum(s.priorIncidences)}</text><text x="${x+barW/2+3}" y="${barBottom-currentH-6}" text-anchor="middle" fill="#008556" font-weight="750" style="${halo}">${fmtNum(s.currentIncidences)}</text><text x="${x}" y="${H-10}" text-anchor="middle" font-weight="700">${CA_MONTHS[s.month-1]}</text></g>`});
  svg+=`<text x="${W/2}" y="${barTop-30}" text-anchor="middle" font-weight="850" fill="#42554c">Total de incidências</text></svg>`;
  return `<div class="ca-rate-stack"><div class="ca-rate-layout"><div class="ca-chart-shell"><div class="ca-centered-legend"><span><i style="--legend:#0b347d"></i>${d.priorYear}</span><span><i style="--legend:#008556"></i>${d.currentYear}</span></div>${svg}<div class="ca-centered-legend bars"><span><i style="--legend:#0b347d"></i>${d.priorYear}</span><span><i style="--legend:#008556"></i>${d.currentYear}</span></div></div><aside class="ca-rate-summary"><div class="ca-rate-box prior"><small>Total incidências ${d.priorYear}</small><b>${fmtNum(d.priorIncidenceEvents.length)}</b></div><div class="ca-rate-box current"><small>Total incidências ${d.currentYear}</small><b>${fmtNum(d.currentIncidenceEvents.length)}</b></div><div class="ca-rate-box prior"><small>% reincidência ${d.priorYear}</small><b>${fmtPct(d.priorPct)}</b></div><div class="ca-rate-box current"><small>% reincidência ${d.currentYear}</small><b>${fmtPct(d.currentPct)}</b></div><p>Percentual calculado sobre o total de incidências<br><strong>Reincidências / Incidências × 100</strong></p></aside></div>${causeProportionalInsightHtml(d)}</div>`;
}
function causeTop5Html(d){
  const max=Math.max(1,...d.top5.flatMap(c=>[c.prior,c.current]));
  return `<table class="ca-ranking-table"><thead><tr><th>#</th><th>Causa</th><th>${d.priorYear}</th><th>${d.currentYear}</th><th>Var. %</th><th>Casos</th></tr></thead><tbody>${d.top5.map((c,i)=>`<tr data-cause-drill="cause" data-cause-value="${encodeURIComponent(c.cause)}"><td>${i+1}</td><td><b>${esc(c.cause)}</b></td><td><div class="ca-dual-bar"><i class="p" style="width:${Math.max(3,c.prior/max*78)}px"></i>${fmtNum(c.prior)}</div></td><td><div class="ca-dual-bar"><i class="c" style="width:${Math.max(3,c.current/max*78)}px"></i>${fmtNum(c.current)}</div></td><td class="ca-change ${c.deltaPct>=0?'up':'down'}">${c.deltaPct>=0?'+':''}${fmtPct(c.deltaPct)}</td><td><span class="table-link">Ver casos →</span></td></tr>`).join('')||'<tr><td colspan="6">Sem causas no filtro atual.</td></tr>'}</tbody></table>`;
}
function causeMonthlyTableHtml(d){
  const leaderOf=rows=>{const counts=new Map();rows.forEach(e=>counts.set(e.cause,(counts.get(e.cause)||0)+1));return [...counts].sort((a,b)=>b[1]-a[1]||String(a[0]).localeCompare(String(b[0])))[0]?.[0]||'—'};
  let priorAcc=0,currentAcc=0;
  const rows=d.monthly.map(s=>{priorAcc+=s.prior;currentAcc+=s.current;const delta=s.current-s.prior,volumePct=causePctDelta(s.current,s.prior),rateDelta=s.currentPct-s.priorPct,rateDeltaPct=causePctDelta(s.currentPct,s.priorPct),priorLeader=leaderOf(s.priorRows),currentLeader=leaderOf(s.currentRows),rateClass=rateDelta>0?'ca-status-up':rateDelta<0?'ca-status-down':'';return `<tr data-cause-drill="monthPair" data-cause-value="${s.month}"><td><b>${CA_MONTHS[s.month-1]}</b></td><td>${fmtNum(s.prior)}</td><td>${fmtPct(s.priorPct)}</td><td>${esc(priorLeader)}</td><td>${fmtNum(s.current)}</td><td>${fmtPct(s.currentPct)}</td><td>${esc(currentLeader)}</td><td class="${delta>0?'ca-status-up':'ca-status-down'}">${delta>=0?'+':''}${fmtNum(delta)}</td><td class="${volumePct>0?'ca-status-up':'ca-status-down'}">${volumePct>=0?'+':''}${fmtPct(volumePct)}</td><td class="${rateClass}">${rateDelta>=0?'+':''}${causeFmtPp(rateDelta)}</td><td class="${rateClass}">${rateDeltaPct>=0?'+':''}${fmtPct(rateDeltaPct)}</td><td>${fmtNum(priorAcc)}</td><td>${fmtNum(currentAcc)}</td><td class="${rateClass}">${rateDelta>0?'▲ Aumento':rateDelta<0?'▼ Redução':'• Estável'}</td><td><span class="table-link">Ver casos →</span></td></tr>`}).join('');
  const delta=d.current.length-d.prior.length,volumePct=causePctDelta(d.current.length,d.prior.length),rateDelta=d.currentPct-d.priorPct,rateDeltaPct=causePctDelta(d.currentPct,d.priorPct),priorLeader=leaderOf(d.prior),currentLeader=leaderOf(d.current),rateClass=rateDelta>0?'ca-status-up':rateDelta<0?'ca-status-down':'';
  return `<div class="ca-table-wrap" style="max-height:none"><table class="ca-month-table"><thead><tr><th>Mês</th><th>Reinc. ${d.priorYear}</th><th>% Reinc. ${d.priorYear}</th><th>Causa líder ${d.priorYear}</th><th>Reinc. ${d.currentYear}</th><th>% Reinc. ${d.currentYear}</th><th>Causa líder ${d.currentYear}</th><th>Var. abs.</th><th>Var. qtd. %</th><th>Var. taxa (pp)</th><th>Var. taxa %</th><th>Acum. ${d.priorYear}</th><th>Acum. ${d.currentYear}</th><th>Status da taxa</th><th>Abrir</th></tr></thead><tbody>${rows}<tr class="total" data-cause-drill="all" data-cause-value=""><td>Acumulado</td><td>${fmtNum(d.prior.length)}</td><td>${fmtPct(d.priorPct)}</td><td>${esc(priorLeader)}</td><td>${fmtNum(d.current.length)}</td><td>${fmtPct(d.currentPct)}</td><td>${esc(currentLeader)}</td><td class="${delta>0?'ca-status-up':'ca-status-down'}">${delta>=0?'+':''}${fmtNum(delta)}</td><td class="${volumePct>0?'ca-status-up':'ca-status-down'}">${volumePct>=0?'+':''}${fmtPct(volumePct)}</td><td class="${rateClass}">${rateDelta>=0?'+':''}${causeFmtPp(rateDelta)}</td><td class="${rateClass}">${rateDeltaPct>=0?'+':''}${fmtPct(rateDeltaPct)}</td><td>${fmtNum(d.prior.length)}</td><td>${fmtNum(d.current.length)}</td><td class="${rateClass}">${rateDelta>0?'▲ Aumento':rateDelta<0?'▼ Redução':'• Estável'}</td><td><span class="table-link">Ver casos →</span></td></tr></tbody></table></div>`}
function causeDiagnosticsHtml(d){const top=d.topPositive,reduction=d.topReduction,last4=d.monthly.slice(-4),lastAvg=last4.length?last4.reduce((n,s)=>n+causePctDelta(s.current,s.prior),0)/last4.length:0;return `<div class="ca-v2-diags"><div class="ca-v2-diag" data-cause-drill="cause" data-cause-value="${encodeURIComponent(top?.cause||'')}"><div class="p" style="--tone:#d71920">P1</div><div><b>${esc(top?.cause||'Sem aumento identificado')}</b><br><span>${top?`${top.delta>=0?'+':''}${fmtPct(top.deltaPct)} vs. ${d.priorYear} e lidera o aumento.`:'Nenhuma causa aumentou no período.'}</span></div><a>Ver casos →</a></div><div class="ca-v2-diag" data-cause-drill="cause" data-cause-value="${encodeURIComponent(reduction?.cause||'')}"><div class="p" style="--tone:#e66f0a">P2</div><div><b>${esc(reduction?.cause||'Sem redução identificada')}</b><br><span>${reduction?`${fmtPct(reduction.deltaPct)} vs. ${d.priorYear}.`:'Nenhuma redução encontrada.'}</span></div><a>Ver casos →</a></div><div class="ca-v2-diag" data-cause-drill="all" data-cause-value=""><div class="p" style="--tone:#008556">P3</div><div><b>Tendência dos últimos ${last4.length} meses</b><br><span>${lastAvg>0?'Aumento':'Redução'} médio(a) de ${fmtPct(Math.abs(lastAvg))}.</span></div><a>Ver casos →</a></div></div>`}
function causeFilterOptions(values,selected,all){return `<option value="">${esc(all)}</option>${values.map(v=>`<option value="${esc(v)}" ${v===selected?'selected':''}>${esc(v)}</option>`).join('')}`}
function renderAnaliseCausaLegacy(){
  const el=document.getElementById('panel-analiseCausa');if(!el)return;
  const d=causeAnalysisData(),ui=S.causeUI,years=[...new Set(causeAnalysisEvents().map(e=>e.year))].sort((a,b)=>b-a),causes=[...new Set(causeAnalysisEvents().map(e=>e.cause))].sort(),teams=[...new Set(causeAnalysisEvents().map(e=>e.team))].sort(),types=[...new Set(causeAnalysisEvents().map(e=>e.customerType))].sort();
  const currentClients=d.currentClients.size,priorClients=d.priorClients.size,varAbs=currentClients-priorClients,varPct=causePctDelta(currentClients,priorClients),avgCurrent=d.limit?d.current.length/d.limit:0,avgPrior=d.limit?d.prior.length/d.limit:0,maxTop=Math.max(1,...d.top5.map(c=>c.current));
  const selected=d.selected,selectedTitle=selected?selected.cause:'Nenhuma causa';
  const ranking=d.top5.map((c,i)=>`<div class="ca-rank-row" data-cause-drill="cause" data-cause-value="${encodeURIComponent(c.cause)}"><div class="pos">${i+1}º</div><div class="cause" title="${esc(c.cause)}">${esc(c.cause)}</div><div class="track"><div class="bar" style="width:${c.current/maxTop*100}%"></div></div><div class="count">${fmtNum(c.current)} · ${fmtPct(c.share)}</div><div class="delta ${c.delta>=0?'up':'down'}">${c.delta>=0?'+':''}${fmtNum(c.delta)}</div></div>`).join('');
  const tableRows=d.causes.map(c=>`<tr data-cause-drill="cause" data-cause-value="${encodeURIComponent(c.cause)}"><td><b>${esc(c.cause)}</b></td><td>${fmtNum(c.prior)}</td><td>${fmtNum(c.current)}</td><td>${c.delta>=0?'+':''}${fmtNum(c.delta)}</td><td>${c.delta>=0?'<span class="ca-pill bad">':'<span class="ca-pill">'}${c.deltaPct>=0?'+':''}${fmtPct(c.deltaPct)}</span></td><td>${fmtPct(c.share)}</td><td>${c.growthStart?causeMonthLabel(c.growthStart,d.currentYear):'—'}</td><td>${esc((c.currentRows.reduce((m,e)=>(m.set(e.team,(m.get(e.team)||0)+1),m),new Map())&&[...c.currentRows.reduce((m,e)=>(m.set(e.team,(m.get(e.team)||0)+1),m),new Map())].sort((a,b)=>b[1]-a[1])[0]?.[0])||'—')}</td><td>${fmtNum(new Set(c.currentRows.map(e=>e.client)).size)}</td><td><span class="ca-pill">Abrir →</span></td></tr>`).join('');
  const topContribution=d.topPositive&&Math.max(1,d.current.length-d.prior.length)?d.topPositive.delta/Math.max(1,d.current.length-d.prior.length)*100:0,maxMonth=d.maxGrowthMonth,monthGrowth=maxMonth?causePctDelta(maxMonth.current,maxMonth.prior):0;
  el.innerHTML=`<div class="ca-page">
    <div class="ca-filterbar">
      <div class="ca-filter"><label>Indicador</label><select id="caIndicator"><option value="conexao" ${ui.indicator==='conexao'?'selected':''}>Reincidência Conexão</option><option value="geral" ${ui.indicator==='geral'?'selected':''}>Reincidente Geral</option><option value="grupo" ${ui.indicator==='grupo'?'selected':''}>Reincidência por Grupo</option></select></div>
      <div class="ca-filter"><label>Comparativo anual</label><select id="caYear">${years.filter(y=>y>=2025).map(y=>`<option value="${y}" ${y===d.currentYear?'selected':''}>${y-1} x ${y}</option>`).join('')||`<option value="2026">2025 x 2026</option>`}</select></div>
      <div class="ca-filter"><label>Período</label><select id="caPeriod"><option value="equivalent" ${ui.periodMode==='equivalent'?'selected':''}>Período equivalente</option><option value="q1" ${ui.periodMode==='q1'?'selected':''}>Janeiro a março</option><option value="q2" ${ui.periodMode==='q2'?'selected':''}>Janeiro a junho</option><option value="q3" ${ui.periodMode==='q3'?'selected':''}>Janeiro a setembro</option><option value="full" ${ui.periodMode==='full'?'selected':''}>Ano completo</option></select></div>
      <div class="ca-filter"><label>Causa</label><select id="caCause">${causeFilterOptions(causes,ui.cause,'Todas as causas')}</select></div>
      <div class="ca-filter"><label>Equipe Desl.</label><select id="caTeam">${causeFilterOptions(teams,ui.team,'Todas as equipes')}</select></div>
      <div class="ca-filter"><label>NT</label><select id="caType">${causeFilterOptions(types,ui.customerType,'Todos os NT')}</select></div>
      <div class="ca-filter"><label>Buscar cliente/incidência</label><input id="caSearch" value="${esc(ui.search)}" placeholder="Digite o número..."></div>
      <button class="btn sm ca-clear" id="caClear">Limpar filtros</button>
    </div>
    <div class="ca-note">ⓘ Universo: <b>${causeIndicatorLabel()}</b>. A competência mensal utiliza a <b>Data Fim da reincidência</b>; os dois anos usam períodos equivalentes até ${CA_MONTHS[d.limit-1]}.</div>
    <div class="ca-kpis">
      <div class="ca-kpi clickable" style="--accent:#008556" data-cause-drill="year" data-cause-value="${d.currentYear}"><div class="lbl">Clientes reincidentes ${d.currentYear}</div><div class="val">${fmtNum(currentClients)}</div><div class="sub">${fmtNum(d.current.length)} reincidência(s) no período</div></div>
      <div class="ca-kpi clickable" style="--accent:#0b568f" data-cause-drill="year" data-cause-value="${d.priorYear}"><div class="lbl">Clientes reincidentes ${d.priorYear}</div><div class="val">${fmtNum(priorClients)}</div><div class="sub">mesmo intervalo do ano anterior</div></div>
      <div class="ca-kpi clickable" style="--accent:${varPct>0?'#cf3732':'#008556'}" data-cause-drill="all" data-cause-value=""><div class="lbl">Variação acumulada</div><div class="val">${varAbs>=0?'+':''}${fmtNum(varAbs)}</div><div class="sub">${causeDeltaHtml(varPct)} vs. ${d.priorYear}</div></div>
      <div class="ca-kpi clickable" style="--accent:#00a8e0" data-cause-drill="all" data-cause-value=""><div class="lbl">Média mensal</div><div class="val">${avgCurrent.toLocaleString('pt-BR',{maximumFractionDigits:1})}</div><div class="sub">${d.currentYear} · ${avgPrior.toLocaleString('pt-BR',{maximumFractionDigits:1})} em ${d.priorYear}</div></div>
      <div class="ca-kpi clickable" style="--accent:#e17b25" data-cause-drill="top5" data-cause-value=""><div class="lbl">Participação do Top 5</div><div class="val">${fmtPct(d.top5Share)}</div><div class="sub">${fmtNum(d.top5.reduce((n,c)=>n+c.current,0))} reincidência(s)</div></div>
    </div>
    <div class="ca-grid-main">
      <section class="ca-card"><div class="ca-card-head"><div><div class="ca-title">Comparativo geral de reincidência — ${d.priorYear} x ${d.currentYear}</div><div class="ca-subtitle">Quantidade de reincidências por mês · clique nas colunas para abrir os casos</div></div><div class="ca-legend"><span><i class="ca-dot" style="background:#99cfe8"></i>${d.priorYear}</span><span><i class="ca-dot" style="background:#008556"></i>${d.currentYear}</span></div></div>${d.events.length?causeMonthlySvg(d):'<div class="ca-empty">Nenhuma reincidência encontrada para os filtros selecionados.</div>'}</section>
      <section class="ca-card"><div class="ca-card-head"><div><div class="ca-title">Diagnóstico automático</div><div class="ca-subtitle">Prioridades geradas a partir do comparativo anual</div></div></div><div class="ca-diagnostics">
        <div class="ca-diag" style="--sev:#cf3732;--soft:#fde9e8" data-cause-drill="cause" data-cause-value="${encodeURIComponent(d.topPositive?.cause||'')}"><div class="icon">!</div><div><div class="name">Principal causa do aumento</div><div class="desc">${esc(d.topPositive?.cause||'Sem crescimento identificado')}</div></div><div class="metric">${d.topPositive?`+${fmtNum(d.topPositive.delta)}`:'—'}</div></div>
        <div class="ca-diag" style="--sev:#e17b25;--soft:#fff0e1" data-cause-drill="month" data-cause-value="${d.overallGrowthMonth?`${d.currentYear}-${d.overallGrowthMonth.month}`:''}"><div class="icon">↗</div><div><div class="name">Início do crescimento geral</div><div class="desc">Primeiro mês acima do período equivalente</div></div><div class="metric">${d.overallGrowthMonth?causeMonthLabel(d.overallGrowthMonth.month,d.currentYear):'—'}</div></div>
        <div class="ca-diag" style="--sev:#c99813;--soft:#fff6d9" data-cause-drill="month" data-cause-value="${maxMonth?`${d.currentYear}-${maxMonth.month}`:''}"><div class="icon">%</div><div><div class="name">Maior aceleração mensal</div><div class="desc">Maior variação contra o mesmo mês do ano anterior</div></div><div class="metric">${maxMonth?fmtPct(monthGrowth):'—'}</div></div>
        <div class="ca-diag" style="--sev:#008556;--soft:#e2f3eb" data-cause-drill="cause" data-cause-value="${encodeURIComponent(d.topReduction?.cause||'')}"><div class="icon">✓</div><div><div class="name">Maior redução observada</div><div class="desc">${esc(d.topReduction?.cause||'Nenhuma causa apresentou redução')}</div></div><div class="metric">${d.topReduction?fmtNum(d.topReduction.delta):'—'}</div></div>
      </div></section>
    </div>
    <div class="ca-grid-three">
      <section class="ca-card"><div class="ca-card-head"><div><div class="ca-title">Top 5 causas de reincidência</div><div class="ca-subtitle">Volume, participação e variação absoluta em ${d.currentYear}</div></div></div><div class="ca-ranking">${ranking||'<div class="ca-empty">Sem causas no filtro atual.</div>'}</div></section>
      <section class="ca-card"><div class="ca-card-head"><div><div class="ca-title">Momento de crescimento</div><div class="ca-subtitle">Curva mensal da causa selecionada</div></div><select id="caSelectedCause" style="max-width:210px;height:31px;border:1px solid #d3dfda;border-radius:7px;font-size:9px">${d.causes.map(c=>`<option value="${esc(c.cause)}" ${c.cause===selectedTitle?'selected':''}>${esc(c.cause)}</option>`).join('')}</select></div>${selected?causeMonthlySvg(d,selected):'<div class="ca-empty">Sem causa selecionada.</div>'}</section>
      <section class="ca-card"><div class="ca-card-head"><div><div class="ca-title">Concentrações críticas</div><div class="ca-subtitle">Aberturas automáticas do resultado atual</div></div></div><div class="ca-insights">
        <div class="ca-insight" style="--accent:#008556" data-cause-drill="team" data-cause-value="${encodeURIComponent(d.topTeam[0])}"><div class="lab">Equipe com maior volume</div><div class="big">${esc(d.topTeam[0])}</div><div class="small">${fmtNum(d.topTeam[1])} · ${fmtPct(d.current.length?d.topTeam[1]/d.current.length*100:0)}</div></div>
        <div class="ca-insight" style="--accent:#cf3732" data-cause-drill="frequency" data-cause-value="3"><div class="lab">Clientes 3x ou mais</div><div class="big">${fmtPct(d.clients3Share)}</div><div class="small">${fmtNum(d.clients3Share?d.clients3Share/100*d.currentClients.size:0)} clientes</div></div>
        <div class="ca-insight" style="--accent:#00a8e0" data-cause-drill="type" data-cause-value="${encodeURIComponent(d.topType[0])}"><div class="lab">Tipo mais concentrado</div><div class="big">${esc(d.topType[0])}</div><div class="small">${fmtNum(d.topType[1])} reincidência(s)</div></div>
        <div class="ca-insight" style="--accent:#e17b25" data-cause-drill="range" data-cause-value="${d.critical.start}-${d.critical.end}"><div class="lab">Período mais crítico</div><div class="big">${CA_MONTHS[d.critical.start-1]}–${CA_MONTHS[d.critical.end-1]}</div><div class="small">${fmtNum(d.critical.count)} reincidência(s)</div></div>
      </div></section>
    </div>
    <section class="ca-card"><div class="ca-card-head"><div><div class="ca-title">Detalhamento comparativo das causas</div><div class="ca-subtitle">Todas as causas do filtro atual · clique em uma linha para visualizar os registros</div></div><span class="ca-pill">${fmtNum(d.causes.length)} causa(s)</span></div><div class="ca-table-wrap"><table class="ca-table"><thead><tr><th>Causa</th><th>${d.priorYear}</th><th>${d.currentYear}</th><th>Var. abs.</th><th>Var. %</th><th>Participação</th><th>Início crescimento</th><th>Equipe destaque</th><th>Clientes</th><th>Casos</th></tr></thead><tbody>${tableRows||'<tr><td colspan="10">Nenhum registro encontrado.</td></tr>'}</tbody></table></div></section>
  </div>`;
  bindCauseAnalysisEvents();
}
function renderAnaliseCausa(){
  const el=document.getElementById('panel-analiseCausa');if(!el)return;
  const d=causeAnalysisData(),ui=S.causeUI,events=causeAnalysisEvents();
  const years=[...new Set(events.map(e=>e.year))].sort((a,b)=>b-a),causes=[...new Set(events.map(e=>e.cause))].sort(),teams=[...new Set(events.map(e=>e.team))].sort(),types=[...new Set(events.map(e=>e.customerType))].sort();
  const variation=causePctDelta(d.current.length,d.prior.length),top=d.top5[0]||null,selected=d.selected;
  el.innerHTML=`<div class="ca-page ca-v2">
    <div class="ca-filterbar">
      <div class="ca-filter"><label>Indicador</label><select id="caIndicator"><option value="conexao" ${ui.indicator==='conexao'?'selected':''}>Reincidência Conexão</option><option value="geral" ${ui.indicator==='geral'?'selected':''}>Reincidente Geral</option><option value="grupo" ${ui.indicator==='grupo'?'selected':''}>Reincidência por Grupo</option></select></div>
      <div class="ca-filter"><label>Comparativo</label><select id="caYear">${years.filter(y=>y>=2025).map(y=>`<option value="${y}" ${y===d.currentYear?'selected':''}>${y-1} x ${y}</option>`).join('')||'<option value="2026">2025 x 2026</option>'}</select></div>
      <div class="ca-filter"><label>Período</label><select id="caPeriod"><option value="equivalent" ${ui.periodMode==='equivalent'?'selected':''}>Período equivalente</option><option value="q1" ${ui.periodMode==='q1'?'selected':''}>Janeiro a março</option><option value="q2" ${ui.periodMode==='q2'?'selected':''}>Janeiro a junho</option><option value="q3" ${ui.periodMode==='q3'?'selected':''}>Janeiro a setembro</option><option value="full" ${ui.periodMode==='full'?'selected':''}>Ano completo</option></select></div>
      <div class="ca-filter"><label>Causa</label><select id="caCause">${causeFilterOptions(causes,ui.cause,'Todas as causas')}</select></div>
      <div class="ca-filter"><label>Equipe Desl.</label><select id="caTeam">${causeFilterOptions(teams,ui.team,'Todas as equipes')}</select></div>
      <div class="ca-filter"><label>NT</label><select id="caType">${causeFilterOptions(types,ui.customerType,'Todos os NT')}</select></div>
      <div class="ca-filter"><label>Buscar cliente</label><input id="caSearch" value="${esc(ui.search)}" placeholder="Nº do cliente..."></div>
      <button class="btn sm ca-clear" id="caClear">Limpar filtros</button>
    </div>
    <div class="ca-note">ⓘ Mesma fonte, universo e regra da <b>Visão Geral</b>. A competência mensal dos dois anos utiliza exclusivamente a <b>Data Fim</b> e períodos equivalentes até ${CA_MONTHS[d.limit-1]}.</div>
    <div class="ca-kpis">
      <div class="ca-kpi clickable" style="--accent:#0b347d" data-cause-drill="year" data-cause-value="${d.currentYear}"><div class="lbl">Reincidências ${d.currentYear}</div><div class="val">${fmtNum(d.current.length)}</div><div class="sub">mesma regra da Visão Geral</div></div>
      <div class="ca-kpi clickable" style="--accent:#7b8580" data-cause-drill="year" data-cause-value="${d.priorYear}"><div class="lbl">Reincidências ${d.priorYear}</div><div class="val">${fmtNum(d.prior.length)}</div><div class="sub">período equivalente</div></div>
      <div class="ca-kpi clickable" style="--accent:${variation>0?'#cf3732':'#008556'}" data-cause-drill="all" data-cause-value=""><div class="lbl">Variação acumulada</div><div class="val">${variation>=0?'+':''}${fmtPct(variation)}</div><div class="sub">${d.current.length-d.prior.length>=0?'+':''}${fmtNum(d.current.length-d.prior.length)} reincidência(s)</div></div>
      <div class="ca-kpi clickable" style="--accent:#e17b25" data-cause-drill="cause" data-cause-value="${encodeURIComponent(top?.cause||'')}"><div class="lbl">Causa de maior impacto</div><div class="val ca-kpi-text">${esc(top?.cause||'—')}</div><div class="sub">${top?`${fmtNum(top.current)} · ${fmtPct(top.share)}`:'sem dados no período'}</div></div>
    </div>
    <section class="ca-card ca-v2-main"><div class="ca-card-head"><div><div class="ca-title">Comparativo mensal de reincidências — ${d.priorYear} x ${d.currentYear}</div><div class="ca-subtitle">Quantidade, variação percentual mês a mês e acumulado · clique nas colunas para abrir os registros</div></div>${causeExpandButton('comparison')}</div>${d.events.length?causeComparisonBarsSvg(d):'<div class="ca-empty">Nenhuma reincidência encontrada para os filtros selecionados.</div>'}</section>
    <div class="ca-v2-lower">
      <section class="ca-card"><div class="ca-card-head"><div><div class="ca-title">Momento de crescimento por causa</div><div class="ca-subtitle">Valores mensais da causa selecionada · início do crescimento e maior aceleração</div></div><div class="ca-head-actions"><select id="caSelectedCause">${d.causes.map(c=>`<option value="${esc(c.cause)}" ${c.cause===selected?.cause?'selected':''}>${esc(c.cause)}</option>`).join('')}</select>${causeExpandButton('growth')}</div></div>${selected?causeGrowthSvg(d,selected):'<div class="ca-empty">Sem causa selecionada.</div>'}</section>
      <section class="ca-card"><div class="ca-card-head"><div><div class="ca-title">Top 5 causas — mesma regra da Visão Geral</div><div class="ca-subtitle">Volume nos dois anos, variação e abertura dos casos</div></div>${causeExpandButton('top5')}</div>${causeTop5Html(d)}</section>
    </div>
    <section class="ca-card ca-rate-card"><div class="ca-card-head"><div><div class="ca-title">% de reincidência e volume de incidências — ${d.priorYear} x ${d.currentYear}</div><div class="ca-subtitle">Percentual calculado sobre as incidências da base central · Data Fim · mesmos filtros e período equivalente</div></div>${causeExpandButton('rateVolume')}</div>${causeRateVolumeHtml(d)}</section>
    <section class="ca-card"><div class="ca-card-head"><div><div class="ca-title">Comparativo mês a mês</div><div class="ca-subtitle">Reincidências, taxas sobre incidências, variações e causa líder de ${d.priorYear} e ${d.currentYear}</div></div>${causeExpandButton('monthlyTable')}</div>${causeMonthlyTableHtml(d)}</section>
    <section class="ca-card"><div class="ca-card-head"><div><div class="ca-title">Diagnóstico automático</div><div class="ca-subtitle">Prioridades calculadas com os mesmos registros exibidos nos gráficos e na Visão Geral</div></div>${causeExpandButton('diagnostics')}</div>${causeDiagnosticsHtml(d)}</section>
  </div>`;
  bindCauseAnalysisEvents();
}
function bindCauseAnalysisEvents(){
  const bind=(id,key,cast=v=>v)=>{const node=document.getElementById(id);if(node)node.onchange=()=>{S.causeUI[key]=cast(node.value);S.causeUI.page=1;S.renderKeys.analiseCausa='';renderAnaliseCausa()}};
  bind('caIndicator','indicator');bind('caYear','currentYear',Number);bind('caPeriod','periodMode');bind('caCause','cause');bind('caTeam','team');bind('caType','customerType');bind('caSelectedCause','selectedCause');
  const search=document.getElementById('caSearch');if(search){let timer;search.oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>{S.causeUI.search=search.value.trim();S.renderKeys.analiseCausa='';renderAnaliseCausa()},250)}}
  const clear=document.getElementById('caClear');if(clear)clear.onclick=()=>{S.causeUI={indicator:S.causeUI.indicator,currentYear:2026,periodMode:'equivalent',cause:'',team:'',customerType:'',search:'',selectedCause:'',page:1,pageSize:10};S.renderKeys.analiseCausa='';renderAnaliseCausa()};
  document.querySelectorAll('#panel-analiseCausa [data-cause-drill]').forEach(node=>node.onclick=()=>openCauseAnalysisDrill(node.dataset.causeDrill,decodeURIComponent(node.dataset.causeValue||'')));
  document.querySelectorAll('#panel-analiseCausa [data-ca-expand]').forEach(node=>node.onclick=e=>{e.stopPropagation();openCauseAnalysisLarge(node.dataset.caExpand)});
}
function openCauseAnalysisLarge(kind){
  const d=causeAnalysisData(),selected=d.selected;let title='Análise por Causa',body='';
  if(kind==='comparison'){title=`Comparativo mensal — ${d.priorYear} x ${d.currentYear}`;body=causeComparisonBarsSvg(d)}
  else if(kind==='growth'){title=`Momento de crescimento — ${selected?.cause||'causa selecionada'}`;body=causeGrowthSvg(d,selected)}
  else if(kind==='top5'){title='Top 5 causas de reincidência';body=causeTop5Html(d)}
  else if(kind==='rateVolume'){title=`% de reincidência e volume de incidências — ${d.priorYear} x ${d.currentYear}`;body=causeRateVolumeHtml(d)}
  else if(kind==='monthlyTable'){title=`Comparativo mês a mês — ${d.priorYear} x ${d.currentYear}`;body=causeMonthlyTableHtml(d)}
  else {title='Diagnóstico automático';body=causeDiagnosticsHtml(d)}
  const box=document.getElementById('modalBox'),modalTitle=document.getElementById('modalTitle'),modalBody=document.getElementById('modalBody');if(!box||!modalTitle||!modalBody)return;
  box.classList.add('wide');modalTitle.textContent=title;modalBody.innerHTML=`<div class="ca-large-modal">${body}</div>`;document.getElementById('modalBg').classList.add('show');
  modalBody.querySelectorAll('[data-cause-drill]').forEach(node=>node.onclick=()=>openCauseAnalysisDrill(node.dataset.causeDrill,decodeURIComponent(node.dataset.causeValue||'')));
}
function causeDrillSelection(type,value){
  const d=causeAnalysisData();let rows=[];
  if(type==='year')rows=d.events.filter(e=>e.year===Number(value));
  else if(type==='cause')rows=d.current.filter(e=>e.cause===value);
  else if(type==='month'){const [y,m]=String(value).split('-').map(Number);rows=d.events.filter(e=>e.year===y&&e.month===m)}
  else if(type==='causeMonth'){const [period,cause]=String(value).split('::'),[y,m]=period.split('-').map(Number);rows=d.events.filter(e=>e.year===y&&e.month===m&&e.cause===(cause||''))}
  else if(type==='monthPair'){const month=Number(value);rows=d.events.filter(e=>e.month===month&&(e.year===d.currentYear||e.year===d.priorYear))}
  else if(type==='team')rows=d.current.filter(e=>e.team===value);
  else if(type==='type')rows=d.current.filter(e=>e.customerType===value);
  else if(type==='frequency'){const counts=new Map();d.current.forEach(e=>counts.set(e.client,(counts.get(e.client)||0)+1));rows=d.current.filter(e=>(counts.get(e.client)||0)>=Number(value))}
  else if(type==='range'){const [a,b]=String(value).split('-').map(Number);rows=d.current.filter(e=>e.month>=a&&e.month<=b)}
  else if(type==='top5'){const names=new Set(d.top5.map(c=>c.cause));rows=d.current.filter(e=>names.has(e.cause))}
  else rows=d.current;
  return rows.sort((a,b)=>b.date-a.date);
}
function causeDrillExportRows(rows){return rows.map(e=>({'Indicador':causeIndicatorLabel(),'Ano':e.year,'Mês':CA_MONTHS[e.month-1],'Nº Cliente':e.clientRaw,'Incidência reincidente':formatNumero(e.incident),'Data Fim reincidência':fmtDateTime(e.date),'Incidência anterior':formatNumero(e.previousIncident),'Data Fim anterior':fmtDateTime(e.previousDate),'Causa':e.cause,'Equipe Desl.':e.team,'Tipo cliente':e.customerType,'Processo':e.process}))}
function openCauseAnalysisDrill(type,value){
  if(!value&&type!=='all'&&type!=='top5')return;const rows=causeDrillSelection(type,value);S.causeDrillRows=rows;
  const labels={year:`Ano ${value}`,cause:`Causa: ${value}`,month:`Competência ${value}`,monthPair:`Mês: ${CA_MONTHS[Number(value)-1]} — comparativo anual`,causeMonth:'Causa e competência selecionadas',team:`Equipe: ${value}`,type:`Tipo: ${value}`,frequency:`Clientes ${value}x ou mais`,range:'Período crítico',top5:'Top 5 causas',all:'Resultado filtrado'};
  document.getElementById('modalBox').classList.add('wide');document.getElementById('modalTitle').textContent=`${labels[type]||'Casos'} — ${fmtNum(rows.length)} reincidência(s)`;
  document.getElementById('modalBody').innerHTML=`<div class="ca-modal-actions"><button class="btn sm" id="caExportDrill">Exportar seleção</button><button class="btn sm primary" onclick="document.getElementById('modalBg').classList.remove('show')">Fechar</button></div><div class="tag-note">Todos os registros que originaram o indicador. Clique no cliente para abrir o histórico completo disponível na plataforma.</div><div class="ca-table-wrap" style="max-height:520px"><table class="ca-table" style="min-width:1050px"><thead><tr><th>Cliente</th><th>Incidência</th><th>Data Fim</th><th>Causa</th><th>Equipe Desl.</th><th>Tipo</th><th>Processo</th><th>Inc. anterior</th><th>Abrir</th></tr></thead><tbody>${rows.length?rows.map(e=>`<tr><td><b>${esc(e.clientRaw)}</b></td><td>${esc(formatNumero(e.incident))}</td><td>${fmtDateTime(e.date)}</td><td>${esc(e.cause)}</td><td>${esc(e.team)}</td><td>${esc(e.customerType)}</td><td>${esc(e.process)}</td><td>${esc(formatNumero(e.previousIncident))}</td><td><button class="btn sm" onclick="document.getElementById('modalBg').classList.remove('show');openClientTimeline('${esc(e.client)}')">Ver cliente →</button></td></tr>`).join(''):'<tr><td colspan="9">Nenhum caso encontrado.</td></tr>'}</tbody></table></div>`;
  document.getElementById('modalBg').classList.add('show');const btn=document.getElementById('caExportDrill');if(btn)btn.onclick=()=>exportRowsXlsx(causeDrillExportRows(rows),`Analise_Causa_${stamp()}.xlsx`,'Casos');
}
function exportCauseAnalysisCases(){const d=causeAnalysisData();exportRowsXlsx(causeDrillExportRows(d.events),`Analise_por_Causa_${d.priorYear}_x_${d.currentYear}_${stamp()}.xlsx`,'Casos')}
async function exportCauseAnalysisPptx(){
  if(!ensurePptxRuntime()){alert('O componente de PowerPoint não foi carregado. Feche e abra novamente o arquivo HTML.');return}
  const d=causeAnalysisData(),maxMonth=d.maxGrowthMonth,monthGrowth=maxMonth?causePctDelta(maxMonth.current,maxMonth.prior):0;try{setLoading(true,'Gerando apresentação…','Montando o comparativo anual por causa em formato 16:9',20);await yieldUI();const pptx=new PptxGenJS();pptx.layout='LAYOUT_WIDE';pptx.author='Equipe Operacional';pptx.subject='Análise por Causa';pptx.title=`Análise por Causa ${d.priorYear} x ${d.currentYear}`;pptx.company='Equipe Operacional';pptx.lang='pt-BR';pptx.theme={headFontFace:'Arial',bodyFontFace:'Arial',lang:'pt-BR'};
    const addHeader=(slide,title,sub)=>{slide.background={color:'F4F8F6'};slide.addShape(pptx.ShapeType.rect,{x:0,y:0,w:13.333,h:.12,line:{color:'008556'},fill:{color:'008556'}});slide.addText(title,{x:.35,y:.22,w:8.8,h:.35,fontFace:'Arial',fontSize:22,bold:true,color:'10231C',margin:0});slide.addText(sub,{x:.35,y:.62,w:9.8,h:.22,fontSize:8.5,color:'667970',margin:0});};
    let slide=pptx.addSlide();addHeader(slide,`Análise por Causa — ${d.priorYear} x ${d.currentYear}`,`${causeIndicatorLabel()} · competência pela Data Fim · período equivalente até ${CA_MONTHS[d.limit-1]}`);
    const kpis=[['Reincidências '+d.currentYear,fmtNum(d.current.length)],['Reincidências '+d.priorYear,fmtNum(d.prior.length)],['Variação acumulada, %',`${causePctDelta(d.current.length,d.prior.length)>=0?'+':''}${fmtPct(causePctDelta(d.current.length,d.prior.length))}`],['Causa de maior impacto',d.top5[0]?.cause||'—']];kpis.forEach((k,i)=>{const x=.35+i*3.15;slide.addShape(pptx.ShapeType.roundRect,{x,y:1.05,w:2.9,h:.75,rectRadius:.05,line:{color:'D6E1DC'},fill:{color:'FFFFFF'}});slide.addText(k[0],{x:x+.12,y:1.16,w:2.6,h:.13,fontSize:7,bold:true,color:'73847D',margin:0});slide.addText(k[1],{x:x+.12,y:1.36,w:2.6,h:.28,fontSize:i===3?11:17,bold:true,color:i===2&&causePctDelta(d.current.length,d.prior.length)>0?'C93636':i===3?'E17B25':'0B347D',margin:0,fit:'shrink'})});
    slide.addChart(pptx.ChartType.bar,[{name:String(d.priorYear),labels:d.monthly.map(x=>CA_MONTHS[x.month-1]),values:d.monthly.map(x=>x.prior)},{name:String(d.currentYear),labels:d.monthly.map(x=>CA_MONTHS[x.month-1]),values:d.monthly.map(x=>x.current)}],{x:.35,y:2.05,w:8.15,h:4.75,barDir:'col',grouping:'clustered',catAxisLabelFontSize:8,showValAxis:false,valGridLine:{color:'FFFFFF',transparency:100},showLegend:true,legendPos:'b',showTitle:false,showValue:true,showCatName:false,chartColors:['0B347D','008556'],showPercent:false});
    slide.addText('Top 5 causas',{x:8.75,y:2.05,w:3.9,h:.25,fontSize:13,bold:true,color:'10231C',margin:0});d.top5.forEach((c,i)=>{const y=2.5+i*.72;slide.addText(`${i+1}º  ${c.cause}`,{x:8.75,y,w:2.55,h:.22,fontSize:8.5,bold:true,color:'1B3028',margin:0,breakLine:false});slide.addText(`${fmtNum(c.current)} · ${fmtPct(c.share)}`,{x:11.2,y,w:1.45,h:.22,fontSize:8.5,bold:true,color:'008556',align:'right',margin:0});slide.addShape(pptx.ShapeType.rect,{x:8.75,y:y+.3,w:3.9,h:.07,line:{color:'E2ECE7'},fill:{color:'E2ECE7'}});slide.addShape(pptx.ShapeType.rect,{x:8.75,y:y+.3,w:3.9*(c.current/Math.max(1,d.top5[0]?.current||1)),h:.07,line:{color:'008556'},fill:{color:'008556'}})});
    slide=pptx.addSlide();addHeader(slide,`% de reincidência e volume de incidências — ${d.priorYear} x ${d.currentYear}`,'Percentual = reincidências ÷ incidências da base central × 100 · competência pela Data Fim');
    slide.addChart(pptx.ChartType.line,[{name:String(d.priorYear),labels:d.monthly.map(x=>CA_MONTHS[x.month-1]),values:d.monthly.map(x=>Number(x.priorPct.toFixed(2)))},{name:String(d.currentYear),labels:d.monthly.map(x=>CA_MONTHS[x.month-1]),values:d.monthly.map(x=>Number(x.currentPct.toFixed(2)))}],{x:.35,y:1.18,w:9.2,h:2.65,catAxisLabelFontSize:8,showValAxis:false,valGridLine:{color:'FFFFFF',transparency:100},showLegend:true,legendPos:'b',showTitle:false,showValue:true,dataLabelPosition:'t',chartColors:['0B347D','008556'],lineSize:2,showCatName:false});
    slide.addChart(pptx.ChartType.bar,[{name:String(d.priorYear),labels:d.monthly.map(x=>CA_MONTHS[x.month-1]),values:d.monthly.map(x=>x.priorIncidences)},{name:String(d.currentYear),labels:d.monthly.map(x=>CA_MONTHS[x.month-1]),values:d.monthly.map(x=>x.currentIncidences)}],{x:.35,y:4.18,w:9.2,h:2.55,barDir:'col',grouping:'clustered',catAxisLabelFontSize:8,showValAxis:false,valGridLine:{color:'FFFFFF',transparency:100},showLegend:true,legendPos:'b',showTitle:false,showValue:true,chartColors:['0B347D','008556']});
    const rateCards=[['Total incidências '+d.priorYear,fmtNum(d.priorIncidenceEvents.length),'0B347D'],['Total incidências '+d.currentYear,fmtNum(d.currentIncidenceEvents.length),'008556'],['% reincidência '+d.priorYear,fmtPct(d.priorPct),'0B347D'],['% reincidência '+d.currentYear,fmtPct(d.currentPct),'008556']];rateCards.forEach((k,i)=>{const y=1.25+i*1.18;slide.addShape(pptx.ShapeType.roundRect,{x:9.85,y,w:3.05,h:.88,rectRadius:.05,line:{color:k[2]},fill:{color:'FFFFFF'}});slide.addText(k[0],{x:10.02,y:y+.12,w:2.7,h:.15,fontSize:7,bold:true,color:'6B7D75',margin:0});slide.addText(k[1],{x:10.02,y:y+.39,w:2.7,h:.29,fontSize:17,bold:true,color:k[2],margin:0})});
    const proportional=causeProportionalInsight(d);slide.addShape(pptx.ShapeType.roundRect,{x:9.85,y:6.05,w:3.05,h:.82,rectRadius:.04,line:{color:proportional.tone.replace('#','')},fill:{color:'FFFFFF'}});slide.addText(`Leitura proporcional · ${proportional.badge}`,{x:10.02,y:6.15,w:2.7,h:.16,fontSize:7.5,bold:true,color:proportional.tone.replace('#',''),margin:0});slide.addText(proportional.text,{x:10.02,y:6.35,w:2.7,h:.38,fontSize:6.2,color:'52655C',margin:0,fit:'shrink'});
    slide=pptx.addSlide();addHeader(slide,'Diagnóstico automático e detalhamento','Causas responsáveis pelo movimento do indicador e registros prioritários');
    const diagnostics=[['Principal aumento',d.topPositive?.cause||'—',d.topPositive?`+${fmtNum(d.topPositive.delta)} casos`:'—','C93636'],['Início do crescimento',d.overallGrowthMonth?causeMonthLabel(d.overallGrowthMonth.month,d.currentYear):'—','primeiro mês acima do ano anterior','E17B25'],['Maior aceleração',maxMonth?causeMonthLabel(maxMonth.month,d.currentYear):'—',maxMonth?fmtPct(monthGrowth):'—','C99813'],['Maior redução',d.topReduction?.cause||'—',d.topReduction?`${fmtNum(d.topReduction.delta)} casos`:'—','008556']];diagnostics.forEach((x,i)=>{const px=.35+i*3.15;slide.addShape(pptx.ShapeType.roundRect,{x:px,y:1.1,w:2.9,h:1.05,rectRadius:.04,line:{color:x[3]},fill:{color:'FFFFFF'}});slide.addText(x[0],{x:px+.13,y:1.22,w:2.55,h:.16,fontSize:7,bold:true,color:'71837A',margin:0});slide.addText(x[1],{x:px+.13,y:1.47,w:2.55,h:.24,fontSize:12,bold:true,color:x[3],margin:0,fit:'shrink'});slide.addText(x[2],{x:px+.13,y:1.8,w:2.55,h:.16,fontSize:7.5,color:'52655C',margin:0})});
    const rows=[['Causa',String(d.priorYear),String(d.currentYear),'Var. abs.','Var. %','Participação','Início']].concat(d.causes.slice(0,14).map(c=>[c.cause,fmtNum(c.prior),fmtNum(c.current),`${c.delta>=0?'+':''}${fmtNum(c.delta)}`,`${c.deltaPct>=0?'+':''}${fmtPct(c.deltaPct)}`,fmtPct(c.share),c.growthStart?causeMonthLabel(c.growthStart,d.currentYear):'—']));slide.addTable(rows,{x:.35,y:2.45,w:12.6,h:4.35,border:{type:'solid',color:'D9E4DF',pt:.5},fill:'FFFFFF',color:'25382F',fontFace:'Arial',fontSize:7.5,margin:.05,rowH:.25,colW:[4.1,1.1,1.1,1.1,1.1,1.25,1.45],bold:false,autoFit:false});
    await pptx.writeFile({fileName:`Analise_por_Causa_${d.priorYear}_x_${d.currentYear}_${stamp()}.pptx`,compression:true});setLoading(false)
  }catch(err){console.error(err);setLoading(false);alert('Não foi possível gerar a apresentação. Tente novamente.')}
}
function diagnosticSvgApproved(series,a){
  if(!series.length)return '<div class="empty-state" style="padding:36px 10px"><div class="t1">Sem dados temporais no filtro atual</div></div>';
  const data=series.slice(-60),W=780,H=150,L=8,R=8,T=24,B=20,ph=H-T-B,pw=W-L-R;
  const maxCount=Math.max(1,...data.map(s=>s.reinc)),maxPct=Math.max(1,...data.map(s=>s.pct)),step=pw/data.length,barW=Math.max(3,Math.min(10,step*.55)),pts=[];
  const special=new Map();
  if(a.maxVolume)special.set(a.maxVolume.key,{c:'#008556',label:fmtDate(a.maxVolume.date).slice(0,5)});
  if(a.max24)special.set(a.max24.key,{c:'#f07d00',label:fmtDate(a.max24.date).slice(0,5)});
  if(a.criticalDay)special.set(a.criticalDay.key,{c:'#e21b23',label:fmtDate(a.criticalDay.date).slice(0,5)});
  const labelEvery=Math.max(1,Math.ceil(data.length/10));
  const bars=data.map((s,i)=>{
    const x=L+step*i+step/2,bh=s.reinc/maxCount*ph*.78,y=H-B-bh,py=T+(1-s.pct/maxPct)*ph;
    pts.push(`${x.toFixed(1)},${py.toFixed(1)}`);
    const show=i%labelEvery===0||i===data.length-1;
    return `<g data-diag-period="${esc(s.key)}" tabindex="0"><title>${esc(s.label)} · ${fmtNum(s.reinc)} reincidências · ${fmtPct(s.pct)}</title><rect x="${(x-barW/2).toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(1,bh).toFixed(1)}" rx="1" fill="#8fd6aa" opacity=".85"/>${show?`<text x="${x.toFixed(1)}" y="${H-5}" text-anchor="middle" font-size="7.6" fill="#48587a">${esc(s.label)}</text>`:''}</g>`;
  }).join('');
  const dots=data.map((s,i)=>{
    const x=L+step*i+step/2,py=T+(1-s.pct/maxPct)*ph,sp=special.get(s.key),c=sp?sp.c:'#006f43',r=sp?4.7:3;
    return `<g data-diag-period="${esc(s.key)}" tabindex="0"><circle cx="${x.toFixed(1)}" cy="${py.toFixed(1)}" r="${r}" fill="${c}" stroke="#fff" stroke-width="1"/><title>${esc(s.label)} · ${fmtPct(s.pct)}</title>${sp?`<text x="${x.toFixed(1)}" y="${Math.max(9,py-8).toFixed(1)}" text-anchor="middle" font-size="8" font-weight="750" fill="#25365f">${sp.label}</text>`:''}</g>`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolução temporal e dias críticos"><line x1="${L}" y1="${H-B}" x2="${W-R}" y2="${H-B}" stroke="#bfc9d8" stroke-width=".8"/>${bars}<polyline points="${pts.join(' ')}" fill="none" stroke="#006f43" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>${dots}</svg>`;
}
function diagnosticSignalCard(type,label,count,detail,tone,soft,icon){
  return `<button type="button" class="dv-signal-card" style="--tone:${tone};--soft:${soft}" data-diag-type="${type}"><span class="dv-round-icon">${dvIcon(icon)}</span><span class="dv-signal-main"><span class="label">${esc(label)}</span><span class="number">${fmtNum(count)}</span><span class="detail">${esc(detail)}</span></span><span class="dv-arrow">${dvIcon('chevron')}</span><span class="dv-card-link">Ver casos ${dvIcon('arrow')}</span></button>`;
}
function diagnosticImpactCard(label,item,value,metric,type,tone,icon){
  const key=item&&item.key||'';
  return `<button type="button" class="dv-impact" style="--tone:${tone}" ${key?`data-diag-date="${esc(key)}" data-diag-type="${type}"`:''}><span class="dv-impact-icon">${dvIcon(icon)}</span><span><span class="label">${esc(label)}</span><span class="date">${esc(value)}</span><span class="metric">${esc(metric)}</span></span><span class="link">Ver base ${dvIcon('arrow')}</span></button>`;
}
function diagnosticPriority(type,severity,label,detail,count,tone,line,wash,icon){
  return `<button type="button" class="dv-priority" style="--tone:${tone};--line:${line};--wash:${wash}" data-diag-type="${type}"><span class="dv-pr-icon">${dvIcon(icon)}</span><span class="dv-severity">${esc(severity)}</span><span class="dv-pr-copy"><b>${esc(label)}</b><span>${esc(detail)}</span></span><span class="dv-pr-count">${fmtNum(count)}</span><span class="dv-pr-open">Abrir casos ${dvIcon('arrow')} ${dvIcon('chevron')}</span></button>`;
}
function renderDiagnostico(){
  const el=document.getElementById('panel-diagnostico');
  if(!S.baseReincidencia.length){
    el.innerHTML=`<div class="diag-v2"><div class="dv-head"><div class="dv-title"><h2>Central Automática de Diagnósticos</h2><p>Alertas, impacto temporal e registros detalhados — todos os elementos são clicáveis</p></div></div><div class="empty-state"><div class="t1">Importe a base de reincidência</div><div class="t2">O diagnóstico usa essa base como fonte oficial e a base principal apenas para completar os detalhes.</div><button class="btn primary" onclick="switchTab('upload')" style="margin-top:14px">Ir para importação</button></div></div>`;
    return;
  }
  const a=getDiagnosticAnalysis(),bounds=diagnosticDisplayBounds();
  const openingOverlap=a.alerts.opening1h.filter(p=>p.flags.overlap).length;
  const shortPrevious=a.alerts.unresolved.filter(p=>hoursBetween(p.prevStart,p.prevEnd)!=null&&hoursBetween(p.prevStart,p.prevEnd)<=2).length;
  const uniqueOpeningClients=new Set(a.alerts.opening1h.map(p=>String(p.client))).size;
  const teamSelected=[...S.filters.equipes][0]||'',causeSelected=[...S.filters.causas][0]||'',poloSelected=[...S.filters.polos][0]||'',ntSelected=[...(S.filters.nts||[])][0]||'';
  const criticalDetail=a.criticalDay?diagnosticCriticalBreakdown(a,a.criticalDay.key):'Sem casos críticos';
  el.innerHTML=`<div class="diag-v2">
    <div class="dv-head">
      <div class="dv-title"><h2>Central Automática de Diagnósticos</h2><p>Alertas, impacto temporal e registros detalhados — todos os elementos são clicáveis</p></div>
      <div class="dv-actions"><button class="dv-btn" id="diagHeaderExport">${dvIcon('file')} Exportar casos</button><button class="dv-btn primary" id="diagHeaderPptx">${dvIcon('download')} Baixar apresentação</button></div>
    </div>
    <div class="dv-toolbar">
      <div class="dv-control active">${dvIcon('file')}<label>Indicador:</label><select id="diagIndicator" aria-label="Indicador"><option value="conexao">Reincidência Conexão</option></select></div>
      <div class="dv-control active">${dvIcon('file')}<label>Granularidade:</label><select id="diagGranularity" aria-label="Granularidade"><option value="diario" ${S.filters.granularity==='diario'?'selected':''}>Diário</option><option value="semanal" ${S.filters.granularity==='semanal'?'selected':''}>Semanal</option><option value="mensal" ${S.filters.granularity==='mensal'?'selected':''}>Mensal</option></select></div>
      <div class="dv-control">${dvIcon('calendar')}<label>Data inicial:</label><input type="text" inputmode="numeric" id="diagDateFrom" value="${diagnosticDateInputValue(bounds.from)}" placeholder="dd/mm/aaaa"></div>
      <div class="dv-control">${dvIcon('calendar')}<label>Data final:</label><input type="text" inputmode="numeric" id="diagDateTo" value="${diagnosticDateInputValue(bounds.to)}" placeholder="dd/mm/aaaa"></div>
      <button class="dv-control active dv-period-btn" id="diagApplyPeriod">${dvIcon('calendar')} Período personalizado</button>
      <div class="dv-control"><select id="diagTeam" aria-label="Equipe deslocada">${diagnosticSelectOptions(S.distinct.equipes,new Set(teamSelected?[teamSelected]:[]),'Equipe Desl.')}</select></div>
      <div class="dv-control"><select id="diagCause" aria-label="Causa">${diagnosticSelectOptions(S.distinct.causas,new Set(causeSelected?[causeSelected]:[]),'Causa')}</select></div>
      <div class="dv-control"><select id="diagPolo" aria-label="Polo">${diagnosticSelectOptions(S.distinct.polos,new Set(poloSelected?[poloSelected]:[]),'Polo')}</select></div>
      <div class="dv-control"><select id="diagNt" aria-label="Nível de tensão">${diagnosticSelectOptions(S.distinct.nts||[],new Set(ntSelected?[ntSelected]:[]),'NT')}</select></div>
      <div class="dv-control search"><input id="diagClientSearch" value="${esc(S.filters.clienteSearch)}" placeholder="Buscar Nº Cliente" aria-label="Buscar número do cliente">${dvIcon('search')}</div>
    </div>
    <div class="dv-filter-note">${dvIcon('info')}<span>Clique em qualquer card, alerta, barra ou ponto do gráfico para abrir os registros que originaram o resultado.</span><span class="spacer"></span><button class="dv-clear" id="diagClearFilters">${dvIcon('reset')} Limpar filtros</button></div>
    <div class="dv-top-cards">
      ${diagnosticSignalCard('opening1h','Aberturas em até 1h',a.alerts.opening1h.length,openingOverlap===a.alerts.opening1h.length&&a.alerts.opening1h.length?'todos os casos com sobreposição':`${fmtNum(openingOverlap)} caso(s) com sobreposição`,'#d71920','#fdeced','clockAlert')}
      ${diagnosticSignalCard('overlap','Ocorrências sobrepostas',a.alerts.overlap.length,'nova abertura com ocorrência anterior ativa','#d71920','#fdeced','overlap')}
      ${diagnosticSignalCard('premature','Encerramentos prematuros',a.alerts.premature.length,'mesma causa reaberta em até 4h','#f36f00','#fff0e5','timer')}
      ${diagnosticSignalCard('unresolved','Sem solução definitiva',a.alerts.unresolved.length,'mesma causa reaberta em até 24h','#007a45','#eaf6ef','check')}
    </div>
    <div class="dv-mid-grid">
      <section class="dv-panel">
        <h3>Impacto temporal</h3>
        <div class="dv-impact-cards">
          ${diagnosticImpactCard('Maior volume',a.maxVolume,a.maxVolume?fmtDate(a.maxVolume.date):'—',a.maxVolume?`${fmtNum(a.maxVolume.reinc)} reincidências`:'Sem dados','date-volume','#008556','calendar')}
          ${diagnosticImpactCard('Maior % de reincidência',a.maxPct,a.maxPct?fmtDate(a.maxPct.date):'Cálculo dinâmico',a.maxPct?`${fmtPct(a.maxPct.pct)} · ${fmtNum(a.maxPct.reinc)} de ${fmtNum(a.maxPct.total)}`:'reincidências ÷ incidências totais do dia','date-pct','#008556','percent')}
          ${diagnosticImpactCard('Mais casos em até 24h',a.max24,a.max24?fmtDate(a.max24.date):'—',a.max24?`${fmtNum(a.max24.within24)} casos`:'Sem dados','date-within24','#f07d00','timer')}
          ${diagnosticImpactCard('Dia mais crítico',a.criticalDay,a.criticalDay?fmtDate(a.criticalDay.date):'—',a.criticalDay?`${fmtNum(a.criticalDay.critical)} casos críticos · ${criticalDetail}`:'Sem dados','date-critical','#e21b23','warning')}
        </div>
        <div class="dv-chart-title">Evolução ${S.filters.granularity==='mensal'?'mensal':S.filters.granularity==='semanal'?'semanal':'diária'} e dias críticos</div>
        <div class="dv-legend"><span class="dv-leg"><i style="--c:#8fd6aa"></i>Volume de reincidências (casos)</span><span class="dv-leg line"><i style="--c:#006f43"></i>% de reincidência (cálculo dinâmico)</span><span class="dv-leg dot"><i style="--c:#f07d00"></i>Casos ≤24h</span><span class="dv-leg dot"><i style="--c:#e21b23"></i>Dias críticos</span></div>
        <div class="dv-chart" id="diagTemporalChart">${diagnosticSvgApproved(a.series,a)}</div><div class="dv-chart-foot">Clique no dia para visualizar os registros</div>
      </section>
      <section class="dv-panel"><h3>Descobertas automáticas prioritárias</h3><div class="dv-priority-list">
        ${diagnosticPriority('opening1h','Crítico','Aberturas simultâneas ou próximas',`${fmtNum(uniqueOpeningClients)} clientes em até 1 hora; ${openingOverlap===a.alerts.opening1h.length&&a.alerts.opening1h.length?'todos com ocorrência anterior ativa':fmtNum(openingOverlap)+' com ocorrência anterior ativa'}.`,a.alerts.opening1h.length,'#d71920','#f2b5b7','#fff7f7','warning')}
        ${diagnosticPriority('premature','Crítico','Possível encerramento prematuro','Mesma causa reaberta em até 4 horas após o fechamento.',a.alerts.premature.length,'#d71920','#f2b5b7','#fff7f7','timer')}
        ${diagnosticPriority('unresolved','Alto','Atendimento sem solução definitiva',`Mesma causa reaberta em até 24 horas; ${fmtNum(shortPrevious)} atendimentos anteriores duraram menos de 2 horas.`,a.alerts.unresolved.length,'#ff7200','#ffd0a8','#fffaf5','warning')}
        ${diagnosticPriority('diagnosisChange','Atenção','Mudança de diagnóstico',`${fmtNum(a.alerts.diagnosisChange.length)} retornos em até 24 horas receberam causa diferente.`,a.alerts.diagnosisChange.length,'#f2a000','#f6d48c','#fffdf7','change')}
        ${diagnosticPriority('ambiguous','Dados','Vínculos ambíguos','Número reincidente associado a mais de uma ocorrência anterior.',a.alerts.ambiguous.length,'#0867d9','#b7d2f3','#f7fbff','database')}
      </div></section>
    </div>
    <div id="diagDrill"></div>
    <div class="dv-footnotes"><div class="dv-footnote">${dvIcon('shield')}O drill-down respeita integralmente todos os filtros aplicados. Incidências: COM EQUIPE, com Data Fim e sem ATENDIMENTO REMOTO.</div><div class="dv-footnote">${dvIcon('info')}O percentual diário utiliza a base principal com a mesma regra como denominador; o universo reincidente permanece definido pela base de reincidência.</div></div>
  </div>`;
  wireDiagnosticFilters();
  wireDiagnosticClicks();
  renderDiagnosticDrill(a);
}
function wireDiagnosticFilters(){
  const rerender=()=>{invalidateCache();delete S.renderKeys.diagnostico;rerenderActiveTab(true);};
  const one=(id,key)=>{const el=document.getElementById(id);if(!el)return;el.onchange=()=>{S.filters[key]=new Set(el.value?[el.value]:[]);rerender();};};
  const gran=document.getElementById('diagGranularity');if(gran)gran.onchange=()=>{S.filters.granularity=gran.value;rerender();};
  one('diagTeam','equipes');one('diagCause','causas');one('diagPolo','polos');
  const applyDates=()=>{
    const from=document.getElementById('diagDateFrom')?.value,to=document.getElementById('diagDateTo')?.value;
    const fromDate=parseDiagnosticDateInput(from,false),toDate=parseDiagnosticDateInput(to,true);
    if((from&&!fromDate)||(to&&!toDate)){alert('Informe as datas no formato dd/mm/aaaa.');return;}
    if(fromDate&&toDate&&fromDate>toDate){alert('A data inicial não pode ser posterior à data final.');return;}
    S.filters.dateFrom=fromDate;S.filters.dateTo=toDate;rerender();
  };
  const df=document.getElementById('diagDateFrom'),dt=document.getElementById('diagDateTo'),ap=document.getElementById('diagApplyPeriod');
  if(df)df.onchange=applyDates;if(dt)dt.onchange=applyDates;if(ap)ap.onclick=applyDates;
  const cs=document.getElementById('diagClientSearch');if(cs){let timer;cs.oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>{S.filters.clienteSearch=cs.value.trim();rerender();},260);};}
  const clear=document.getElementById('diagClearFilters');if(clear)clear.onclick=()=>{const f=S.filters;f.anos=new Set([2026]);f.meses.clear();f.dateFrom=null;f.dateTo=null;f.polos.clear();f.equipes.clear();f.causas.clear();f.processos.clear();f.clienteSearch='';f.cliAf3minMin=null;f.cliAf3minMax=null;f.clienteAfetado='todos';f.parametro='conexao';f.granularity='diario';rerender();};
  const ex=document.getElementById('diagHeaderExport'),pp=document.getElementById('diagHeaderPptx');if(ex)ex.onclick=()=>exportAllDiagnosticCases();if(pp)pp.onclick=()=>exportDiagnosticPptx();
}
function wireDiagnosticClicks(){
  document.querySelectorAll('#panel-diagnostico [data-diag-type]:not([data-diag-date])').forEach(node=>{
    node.onclick=()=>setDiagnosticSelection(node.dataset.diagType,null);
    node.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();node.click();}};
  });
  document.querySelectorAll('#panel-diagnostico [data-diag-date]').forEach(node=>{
    node.onclick=()=>setDiagnosticSelection(node.dataset.diagType,node.dataset.diagDate);
  });
  document.querySelectorAll('#diagTemporalChart [data-diag-period]').forEach(node=>{
    node.onclick=()=>setDiagnosticSelection('period',node.dataset.diagPeriod);
    node.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();node.click();}};
  });
}
function diagnosticSelectionRows(a,selection){
  const type=selection.type,dateKey=selection.dateKey;
  if(type==='period'){
    const gran=S.filters.granularity==='personalizado'?'diario':(S.filters.granularity||'diario');
    return a.pairs.filter(p=>diagPeriodKey(p.eventDate,gran)===dateKey);
  }
  if(type==='date-within24')return a.alerts.within24.filter(p=>diagDateKey(p.eventDate)===dateKey);
  if(type&&type.startsWith('date-'))return a.pairs.filter(p=>diagDateKey(p.eventDate)===dateKey);
  return a.alerts[type]||[];
}
function diagnosticSelectionLabel(selection){
  if(selection.type==='period')return `Período ${diagPeriodLabel(selection.dateKey,S.filters.granularity==='personalizado'?'diario':S.filters.granularity)}`;
  if(selection.type==='date-volume')return `Reincidências de ${selection.dateKey.split('-').reverse().join('/')}`;
  if(selection.type==='date-pct')return `Percentual de ${selection.dateKey.split('-').reverse().join('/')}`;
  if(selection.type==='date-within24')return `Casos em até 24h de ${selection.dateKey.split('-').reverse().join('/')}`;
  if(selection.type==='date-critical')return `Sinais críticos de ${selection.dateKey.split('-').reverse().join('/')}`;
  return DIAG_ALERT_META[selection.type]?.label||'Casos selecionados';
}
function setDiagnosticSelection(type,dateKey){
  S.diagnostico.selection={type,dateKey,label:diagnosticSelectionLabel({type,dateKey})};
  S.diagnostico.page=1;
  S.diagnostico.drillOpen=true;
  renderDiagnosticDrill(getDiagnosticAnalysis());
  document.getElementById('diagDrill')?.scrollIntoView({behavior:'smooth',block:'start'});
}
function diagnosticSignalList(pair){
  return Object.keys(DIAG_ALERT_META).filter(k=>pair.flags[k]).map(k=>DIAG_ALERT_META[k].short);
}
function diagnosticIntervalText(pair){
  if(pair.gapClose==null)return '—';
  if(pair.gapClose<0)return `${Math.abs(pair.gapClose).toFixed(1).replace('.',',')} h sobrepostas`;
  if(pair.gapClose<24)return `${pair.gapClose.toFixed(1).replace('.',',')} h`;
  return `${(pair.gapClose/24).toFixed(1).replace('.',',')} dias`;
}
function renderDiagnosticDrill(a){
  const host=document.getElementById('diagDrill');if(!host)return;
  if(S.diagnostico.drillOpen===false){host.innerHTML='';return;}
  const selection=S.diagnostico.selection||{type:'unresolved',dateKey:null};
  const rows=diagnosticSelectionRows(a,selection),size=S.diagnostico.size,pageCount=Math.max(1,Math.ceil(rows.length/size));
  S.diagnostico.page=Math.min(Math.max(1,S.diagnostico.page),pageCount);
  const start=(S.diagnostico.page-1)*size,shown=rows.slice(start,start+size);
  const title=diagnosticSelectionLabel(selection);
  host.innerHTML=`<section class="dv-drill"><div class="dv-drill-head"><span class="dv-drill-caret">${dvIcon('down')}</span><div class="dv-drill-title"><h3>Drill-down — ${esc(title)}: ${fmtNum(rows.length)} casos</h3><p>Base detalhada que originou o indicador — todas as colunas da base permanecem disponíveis.</p></div><div class="dv-drill-actions"><span class="dv-selected">Selecionado pelo card</span><button class="dv-btn" id="diagExportSelection">${dvIcon('download')} Exportar seleção</button><button class="dv-btn" id="diagCloseDrill">Fechar ${dvIcon('close')}</button></div></div>
    <div class="diag-table-wrap"><table class="diag-table"><thead><tr><th>Cliente</th><th>Inc. anterior</th><th>Inc. nova</th><th>Data fim anterior</th><th>Nova data início</th><th>Intervalo</th><th>Causa anterior</th><th>Causa atual</th><th>Equipe Desl. anterior</th><th>Equipe atual</th><th>Sinal</th><th>Ver base completa</th></tr></thead><tbody>
    ${shown.length?shown.map(p=>{const detailNumber=p.nextNumber||p.prevNumber;const signal=diagnosticSignalList(p)[0]||title;return `<tr><td><button class="linkbtn" onclick="openClientTimeline('${esc(p.client)}')">${esc(p.client||'—')}</button></td><td><button class="linkbtn" onclick="openRowModal('${esc(p.prevNumber)}')">${esc(formatNumero(p.prevNumber))}</button></td><td><button class="linkbtn" onclick="openRowModal('${esc(p.nextNumber)}')">${esc(formatNumero(p.nextNumber))}</button></td><td>${fmtDateTime(p.prevEnd)}</td><td>${fmtDateTime(p.nextStart)}</td><td>${esc(diagnosticIntervalText(p))}</td><td class="cause">${esc(p.prevCause||'—')}</td><td class="cause">${esc(p.nextCause||'—')}</td><td>${esc(p.prevTeam||'—')}</td><td>${esc(p.nextTeam||'—')}</td><td>${esc(signal)}</td><td><button class="dv-open-base" onclick="openRowModal('${esc(detailNumber)}')">Abrir ${dvIcon('arrow')}</button></td></tr>`;}).join(''):`<tr><td colspan="12" style="padding:26px;color:var(--ink-faint)">Nenhum caso compõe esta sinalização no filtro atual.</td></tr>`}
    </tbody></table></div>${pageCount>1?`<div class="diag-pager"><span>Página ${S.diagnostico.page} de ${pageCount} · ${fmtNum(rows.length)} registros</span><button id="diagPrev" ${S.diagnostico.page<=1?'disabled':''}>Anterior</button><button id="diagNext" ${S.diagnostico.page>=pageCount?'disabled':''}>Próxima</button></div>`:''}</section>`;
  document.getElementById('diagExportSelection').onclick=()=>exportDiagnosticCases();
  document.getElementById('diagCloseDrill').onclick=()=>{S.diagnostico.drillOpen=false;renderDiagnosticDrill(a);};
  const prev=document.getElementById('diagPrev'),next=document.getElementById('diagNext');
  if(prev)prev.onclick=()=>{S.diagnostico.page--;renderDiagnosticDrill(a);};
  if(next)next.onclick=()=>{S.diagnostico.page++;renderDiagnosticDrill(a);};
}
function diagnosticExportRow(p){
  const out={
    'Cliente':p.client,'Incidência anterior':formatNumero(p.prevNumber),'Nova incidência':formatNumero(p.nextNumber),
    'Data início anterior':fmtDateTime(p.prevStart),'Data fim anterior':fmtDateTime(p.prevEnd),
    'Data início nova':fmtDateTime(p.nextStart),'Data fim nova':fmtDateTime(p.nextEnd),
    'Intervalo após encerramento':diagnosticIntervalText(p),'Causa anterior':p.prevCause,'Causa atual':p.nextCause,
    'Equipe Desl. anterior':p.prevTeam,'Equipe Desl. atual':p.nextTeam,'Processo anterior':p.prevProcess,'Processo atual':p.nextProcess,
    'Sinalizações':diagnosticSignalList(p).join(' | ')
  };
  Object.keys(p.row||{}).filter(k=>!k.startsWith('__')).forEach(k=>out[`Base Reincidência · ${k}`]=p.row[k]);
  Object.keys(p.prevMain||{}).filter(k=>!k.startsWith('__')).forEach(k=>out[`Base principal anterior · ${k}`]=p.prevMain[k]);
  Object.keys(p.nextMain||{}).filter(k=>!k.startsWith('__')).forEach(k=>out[`Base principal nova · ${k}`]=p.nextMain[k]);
  return out;
}
function exportDiagnosticCases(){
  const a=getDiagnosticAnalysis(),rows=diagnosticSelectionRows(a,S.diagnostico.selection).map(diagnosticExportRow);
  if(!rows.length){alert('Nenhum caso na seleção atual para exportar.');return;}
  exportRowsXlsx(rows,`diagnostico_reincidencia_${stamp()}.xlsx`,'Casos diagnosticados');
}
function exportAllDiagnosticCases(){
  const a=getDiagnosticAnalysis();
  const rows=a.pairs.filter(p=>Object.values(p.flags).some(Boolean)).map(diagnosticExportRow);
  if(!rows.length){alert('Nenhum caso diagnosticado no filtro atual.');return;}
  exportRowsXlsx(rows,`diagnostico_reincidencia_todos_casos_${stamp()}.xlsx`,'Todos os casos');
}
async function exportDiagnosticPptx(){
  if(!ensurePptxRuntime()){alert('O componente de PowerPoint não foi carregado. Feche e abra novamente o arquivo HTML.');return;}
  try{
    setLoading(true,'Gerando apresentação…','Montando o diagnóstico em elementos nativos e formato 16:9',20);await yieldUI();
    const a=getDiagnosticAnalysis(),pptx=new PptxGenJS();pptx.layout='LAYOUT_WIDE';pptx.author='Equipe Operacional';pptx.company='Equipe Operacional';pptx.subject='Diagnóstico de Causas da Reincidência';pptx.title='Diagnóstico de Causas da Reincidência';pptx.lang='pt-BR';
    const SH=pptx.ShapeType,addHeader=(slide,title,sub)=>{
      slide.background={color:'F1F5F3'};slide.addShape(SH.rect,{x:0,y:0,w:13.333,h:.08,fill:{color:'008556'},line:{color:'008556'}});
      slide.addText(title,{x:.42,y:.20,w:9.5,h:.28,fontFace:'Aptos Display',fontSize:20,bold:true,color:'111111',margin:0,fit:'shrink'});
      slide.addText(sub,{x:.42,y:.52,w:10.8,h:.14,fontFace:'Aptos',fontSize:7.5,color:'68756F',margin:0,fit:'shrink'});
      
    };
    const addCard=(slide,x,y,w,h)=>slide.addShape(SH.roundRect,{x,y,w,h,rectRadius:.05,fill:{color:'FFFFFF'},line:{color:'DCE6E1',width:.7}});
    const slide=pptx.addSlide();addHeader(slide,'Central Automática de Diagnósticos',`Base oficial de reincidência · ${activeFilterSummaryText()||'Todos os dados'} · gerado em ${fmtDate(new Date())}`);
    const kpis=[['ABERTURAS ATÉ 1H',a.alerts.opening1h.length,'D71920'],['OCORRÊNCIAS SOBREPOSTAS',a.alerts.overlap.length,'D71920'],['ENCERRAMENTOS PREMATUROS',a.alerts.premature.length,'F36F00'],['SEM SOLUÇÃO DEFINITIVA',a.alerts.unresolved.length,'008556']];
    kpis.forEach((k,i)=>{const x=.42+i*3.18;addCard(slide,x,.90,2.95,.72);slide.addShape(SH.rect,{x,y:.90,w:.06,h:.72,fill:{color:k[2]},line:{color:k[2]}});slide.addText(k[0],{x:x+.18,y:1.02,w:2.45,h:.12,fontFace:'Aptos',fontSize:7.2,bold:true,color:'7B8A83',margin:0});slide.addText(fmtNum(k[1]),{x:x+.18,y:1.18,w:1.3,h:.27,fontFace:'Aptos Display',fontSize:19,bold:true,color:'17241F',margin:0});});
    addCard(slide,.42,1.82,8.15,4.98);slide.addText('Impacto temporal',{x:.62,y:2.02,w:2.3,h:.18,fontFace:'Aptos',fontSize:10,bold:true,color:'17241F',margin:0});
    const recent=a.series.slice(-16),max=Math.max(1,...recent.map(s=>s.reinc));recent.forEach((s,i)=>{const x=.72+i*.47,bh=2.55*s.reinc/max;slide.addShape(SH.rect,{x,y:5.53-bh,w:.25,h:bh,fill:{color:'C8DDD3'},line:{color:'C8DDD3'}});slide.addText(fmtNum(s.reinc),{x:x-.08,y:5.56-bh,w:.42,h:.12,fontSize:6,bold:true,color:'526159',align:'center',margin:0});slide.addText(s.label,{x:x-.10,y:5.64,w:.48,h:.16,fontSize:5.8,color:'68756F',align:'center',margin:0,fit:'shrink'});});
    slide.addText('O percentual representa reincidências ÷ incidências do mesmo dia/período.',{x:.62,y:6.35,w:6.8,h:.13,fontSize:7,color:'68756F',margin:0});
    addCard(slide,8.75,1.82,4.16,4.98);slide.addText('Alertas automáticos',{x:8.95,y:2.02,w:2.4,h:.18,fontSize:10,bold:true,color:'17241F',margin:0});
    [['opening1h','Aberturas simultâneas ou próximas','D71920'],['premature','Possível encerramento prematuro','D71920'],['unresolved','Atendimento sem solução definitiva','FF7200'],['diagnosisChange','Mudança de diagnóstico','F2A000'],['ambiguous','Vínculos ambíguos','0867D9']].forEach(([type,label,color],i)=>{const y=2.37+i*.67;slide.addShape(SH.rect,{x:8.95,y,w:.05,h:.48,fill:{color},line:{color:'FFFFFF',transparency:100}});slide.addText(label,{x:9.13,y:y+.06,w:2.8,h:.14,fontSize:7.4,bold:true,color:'17241F',margin:0,fit:'shrink'});slide.addText(fmtNum(a.alerts[type].length),{x:12.0,y:y+.05,w:.55,h:.22,fontSize:14,bold:true,color,align:'right',margin:0});});
    const slide2=pptx.addSlide();addHeader(slide2,'Dias críticos e leitura gerencial','Todos os indicadores abaixo podem ser detalhados na plataforma');
    const days=[['MAIOR VOLUME',a.maxVolume,d=>`${fmtNum(d.reinc)} reincidências`],['MAIOR PERCENTUAL',a.maxPct,d=>fmtPct(d.pct)],['MAIOR CONCENTRAÇÃO ATÉ 24H',a.max24,d=>`${fmtNum(d.within24)} casos`],['DIA MAIS CRÍTICO',a.criticalDay,d=>`${fmtNum(d.critical)} sinalizados`]];
    days.forEach((item,i)=>{const x=.42+i*3.18,d=item[1];addCard(slide2,x,.92,2.95,1.05);slide2.addText(item[0],{x:x+.18,y:1.08,w:2.45,h:.12,fontSize:7.2,bold:true,color:'7B8A83',margin:0});slide2.addText(d?fmtDate(d.date):'—',{x:x+.18,y:1.29,w:1.5,h:.22,fontSize:15,bold:true,color:'17241F',margin:0});slide2.addText(d?item[2](d):'Sem dados',{x:x+.18,y:1.58,w:2.4,h:.14,fontSize:7.5,bold:true,color:'008556',margin:0});});
    addCard(slide2,.42,2.25,12.49,1.35);slide2.addText('LEITURA AUTOMÁTICA',{x:.65,y:2.48,w:2.2,h:.13,fontSize:8,bold:true,color:'008556',margin:0});
    slide2.addText(`• ${a.topCause[0]} concentra ${a.pairs.length?fmtPct(a.topCause[1]/a.pairs.length*100):'0,0%'} dos vínculos.\n• ${a.topTeam[0]} lidera os sinais de mesma causa e mesma equipe em até 24h (${fmtNum(a.topTeam[1])} casos).\n• ${fmtNum(a.linked)} de ${fmtNum(a.pairs.length)} reincidências possuem a nova ocorrência localizada na base principal.`,{x:.65,y:2.76,w:11.8,h:.56,fontSize:9,color:'526159',breakLine:false,margin:0,fit:'shrink'});
    addCard(slide2,.42,3.88,12.49,2.92);slide2.addText('PRINCIPAIS CASOS SINALIZADOS',{x:.65,y:4.12,w:3.0,h:.14,fontSize:8.5,bold:true,color:'17241F',margin:0});
    const selected=diagnosticSelectionRows(a,S.diagnostico.selection).slice(0,9);selected.forEach((p,i)=>{const y=4.50+i*.23;slide2.addText(formatNumero(p.prevNumber),{x:.65,y,w:1.15,h:.12,fontSize:6.8,bold:true,color:'008556',margin:0});slide2.addText('→ '+formatNumero(p.nextNumber),{x:1.82,y,w:1.25,h:.12,fontSize:6.8,bold:true,color:'17241F',margin:0});slide2.addText(String(p.client||'—'),{x:3.14,y,w:1.0,h:.12,fontSize:6.8,color:'526159',margin:0});slide2.addText((p.prevCause||'—')+' → '+(p.nextCause||'—'),{x:4.20,y,w:5.8,h:.12,fontSize:6.6,color:'526159',margin:0,fit:'shrink'});slide2.addText(diagnosticSignalList(p).join(', '),{x:10.15,y,w:2.25,h:.12,fontSize:6.4,bold:true,color:'A44A23',margin:0,fit:'shrink'});});
    await pptx.writeFile({fileName:`Diagnostico_Reincidencia_${stamp()}.pptx`,compression:true});
  }catch(err){console.error(err);alert('Não foi possível gerar a apresentação.\n\nDetalhe técnico: '+err.message);}finally{setLoading(false);}
}

async function callbackSupabaseRpc(nome,payload={}){
  const response=await fetch(
    `${CALLBACK_SUPABASE_URL}/rest/v1/rpc/${nome}`,
    {
      method:'POST',
      headers:CALLBACK_SUPABASE_HEADERS,
      body:JSON.stringify(payload),
      cache:'no-store'
    }
  );
  let result=null;
  try{result=await response.json()}catch(_){}
  if(!response.ok){
    const detalhe=(result&&(
      result.message||result.error||result.hint||result.details
    ))||`HTTP ${response.status}`;
    throw new Error(detalhe);
  }
  return result;
}

async function salvarCadastroAnalistasCallbackServidor(){
  await callbackSupabaseRpc(
    'callback_estado_salvar_analistas',
    {
      p_analysts:Array.isArray(S.callbackAnalysts)?S.callbackAnalysts:[],
      p_assignments:S.callbackAssignments||{},
      p_last_distribution:S.callbackLastDistribution
        ? new Date(S.callbackLastDistribution).toISOString()
        : null
    }
  );
  return true;
}

function callbackReadyValue(row,aliases){
  if(!row)return null;
  const byNormalized=new Map(Object.keys(row).map(k=>[normalizeHeaderKey(k),k]));
  for(const alias of aliases){
    const source=byNormalized.get(normalizeHeaderKey(alias));
    if(source!=null&&hasValidValue(row[source]))return row[source];
  }
  return null;
}

function callbackReadyBool(value){
  const s=normalizeHeaderKey(value);
  return value===true||value===1||s==='TRUE'||s==='VERDADEIRO'||s==='SIM'||s==='1';
}

const CALLBACK_SYSTEM_STATUS_KEYS=['SEMCALLBACK','SEMCALLBACKREGISTRADO','SEMREGISTRO','PENDENTE','PRODUTIVO','IMPRODUTIVO'];
/* Remove "registros" que foram criados apenas a partir do status do sistema
   de origem (ex.: "Improdutivo"), sem nenhum dado de contato real. Eles
   bloqueavam a redistribuição, pois a incidência parecia já trabalhada. */
function purgeCallbackSystemStatusContacts(){
  let removed=0;
  for(const [key,items] of Object.entries(S.callbackContacts||{})){
    const kept=(items||[]).filter(item=>{
      const fake=item&&item.importedFromReadyBase===true&&!item.__eventoId&&
        !String(item.analyst||'').trim()&&!String(item.answered||'').trim()&&
        !String(item.contactType||'').trim()&&!String(item.notes||'').trim()&&
        CALLBACK_SYSTEM_STATUS_KEYS.includes(normalizeHeaderKey(item.situation||''));
      if(fake)removed++;
      return !fake;
    });
    if(kept.length)S.callbackContacts[key]=kept;else delete S.callbackContacts[key];
  }
  return removed;
}
function processCallbackReadyRows(rows,fileName,options={}){
  purgeCallbackSystemStatusContacts();
  normalizeCallbackRows(rows);
  const now=new Date(),activeRows=[],eligibleRows=[];
  const stats={totalLido:rows.length,elegiveis:0,novos:0,atualizados:0,encerrados:0,duplicados:0,ignoradosAvisos:0,semNumero:0,novosCallback:0,atualizadosCallback:0};
  const seen=new Set();
  for(const source of rows){
    const key=normalizeCallbackKey(callbackReadyValue(source,['Chave_Incidencia',COLCB.numero,'Número da Incidência']));
    if(!key){stats.semNumero++;continue}
    if(seen.has(key)){stats.duplicados++;continue}
    seen.add(key);
    source[COLCB.numero]=source[COLCB.numero]||callbackReadyValue(source,['Número','Numero','Número da Incidência'])||key;
    const status=String(callbackReadyValue(source,['Status_Carteira','Status Carteira'])||'ATIVA').trim().toUpperCase();
    const eligible=callbackReadyBool(callbackReadyValue(source,['Elegivel_Callback','Elegível Callback']))||[0,1].includes(callbackNumber(source[COLCB.avisos]));
    const row={...source,__callbackKey:key};
    row.__data=parseDateVal(row[COLCB.data]);
    row.__durationMinutes=callbackDurationMinutes(callbackReadyValue(row,['Duracao_Minutos',COLCB.duracao]));
    row.__avisos=callbackNumber(callbackReadyValue(row,['Numero_Avisos_Processado',COLCB.avisos]));
    row.__cliAfAtual=callbackNumber(row[COLCB.cliAfAtual])||0;
    row.__tension=callbackTension(row[COLCB.nivelTensao]);
    row.__importedAt=parseDateVal(callbackReadyValue(row,['Primeira_Aparicao']))||now;
    row.__updatedAt=parseDateVal(callbackReadyValue(row,['Ultima_Aparicao','Data_Atualizacao_Base']))||now;
    const active=status==='ATIVA';
    if(active)activeRows.push(row);
    /* Todas as incidências ativas entram na carteira, independente do Nº de Avisos. */
    if(active){eligibleRows.push(row);stats.elegiveis++}
    const old=S.callbackHistoryBase[key]||{};
    S.callbackHistoryBase[key]={...old,key,row:callbackCleanRow(row),active,
      firstSeen:parseDateVal(callbackReadyValue(row,['Primeira_Aparicao']))||old.firstSeen||row.__importedAt,
      lastSeen:parseDateVal(callbackReadyValue(row,['Ultima_Aparicao']))||old.lastSeen||row.__updatedAt,
      closedAt:active?null:(parseDateVal(callbackReadyValue(row,['Data_Saida']))||old.closedAt||row.__updatedAt)};
    const analyst=String(callbackReadyValue(row,['Analista','Responsável','Responsavel'])||'').trim();
    const answered=String(callbackReadyValue(row,['Cliente Atendeu','Atendeu'])||'').trim();
    const contactType=String(callbackReadyValue(row,['Tipo de Contato','Contato'])||'').trim();
    const situation=String(callbackReadyValue(row,['Situação do Cliente','Situacao do Cliente','Último Status','Ultimo Status'])||'').trim();
    const notes=String(callbackReadyValue(row,['Comentário','Comentario','Observações do Contato','Observacoes do Contato'])||'').trim();
    const contactDate=parseDateVal(callbackReadyValue(row,['Data do Último Contato','Data do Ultimo Contato','Data Contato']));

    // Só considera a base pronta como um registro de Callback quando há
    // conteúdo operacional real. Data isolada, "Sem callback" ou ausência
    // de responsável não pode gerar um novo registro e nunca pode se
    // sobrepor a um apontamento manual/Supabase já existente.
    // "Produtivo"/"Improdutivo" vem da coluna Callback do sistema de origem
    // (Tabela Incidência Modal) e NÃO é um contato feito pela equipe. Sem
    // analista/atendeu/tipo/comentário, não conta como registro.
    const normalizedSituation=normalizeHeaderKey(situation);
    const importedHasRealCallback=
      !!analyst ||
      !!answered ||
      !!contactType ||
      !!notes ||
      (
        !!situation &&
        !CALLBACK_SYSTEM_STATUS_KEYS.includes(normalizedSituation)
      );

    if(analyst)S.callbackAssignments[key]=analyst;

    if(importedHasRealCallback){
      if(!S.callbackContacts[key])S.callbackContacts[key]=[];

      const hasServerOrManualRecord=S.callbackContacts[key].some(item=>
        !!item.__eventoId || item.importedFromReadyBase!==true
      );

      // Se já existe um registro verdadeiro feito na plataforma/Supabase,
      // a fotografia automática da base não cria outro "estado" por cima.
      if(!hasServerOrManualRecord){
        const signature=`${contactDate?contactDate.toISOString():''}|${answered}|${contactType}|${situation}|${analyst}|${notes}`;
        const exists=S.callbackContacts[key].some(item=>`${parseDateVal(item.date)?.toISOString()||''}|${item.answered||''}|${item.contactType||''}|${item.situation||''}|${item.analyst||''}|${item.notes||''}`===signature);
        if(!exists)S.callbackContacts[key].push({
          date:contactDate||now,
          answered,
          contactType,
          situation,
          analyst,
          notes,
          importedFromReadyBase:true
        });
      }
    }
  }
  S.callbackSourceBase=activeRows.map(callbackCleanRow);
  S.callbackBase=eligibleRows;
  S.callbackFileName=fileName;
  S.callbackProcessedAt=now;
  S.callbackStats=stats;
  enrichCallbackBase();
  for(const row of S.callbackBase){const entry=S.callbackHistoryBase[row.__callbackKey];if(entry)entry.row=callbackCleanRow(row)}
  S.callbackVersion++;
  setLoading(false);invalidateCache(true);refreshNavAvailability();renderUploadSummary();
  salvarBaseCallbackLocal();salvarCallbackOperacaoLocal();
  if(!options.silent)showCentralImportResult('callback',fileName,stats);
  if(options.openTab!==false)switchTab('callbackContingencia');
}

const CALLBACK_SUPABASE_URL=window.SUPABASE_CONFIG?.url||'';
const CALLBACK_SUPABASE_KEY=window.SUPABASE_CONFIG?.publishableKey||'';
if(!CALLBACK_SUPABASE_URL||!CALLBACK_SUPABASE_KEY){
  console.error('Configuracao do Supabase nao encontrada. Verifique supabase_config.js');
}
const CALLBACK_SUPABASE_HEADERS={
  'apikey':CALLBACK_SUPABASE_KEY,
  'Content-Type':'application/json'
};

/* ============================================================
   13B. VALIDAÇÃO PÓS-ATENDIMENTO
   ============================================================ */
const VPA_STATUS=['Contato realizado','Não atendeu','Número inválido','Cliente indisponível','Retornar contato'];
const VPA_RESOLUCAO=['Sim','Não','Parcialmente'];
const VPA_WHATSAPP_MESSAGE=`Olá! Aqui é da Enel. Gostaríamos de saber se o serviço finalizado pela nossa equipe em campo foi efetivamente resolvido.

Estamos realizando uma pesquisa de acompanhamento para garantir a qualidade dos nossos serviços e a satisfação dos nossos clientes.

Agradecemos se puder nos informar se o problema foi solucionado.

Ficamos no aguardo do seu retorno.`;
function vpaWhatsAppDigits(value){
  let digits=String(value==null?'':value).replace(/\D/g,'');
  if(digits.startsWith('00'))digits=digits.slice(2);
  if(digits.startsWith('0')&&(digits.length===11||digits.length===12))digits=digits.slice(1);
  if((digits.length===12||digits.length===13)&&digits.startsWith('55'))return digits;
  if(digits.length===10||digits.length===11)return `55${digits}`;
  if(digits.length===8||digits.length===9)return `5521${digits}`;
  return digits;
}
function vpaWhatsAppUrl(value){
  return `https://wa.me/${vpaWhatsAppDigits(value)}?text=${encodeURIComponent(VPA_WHATSAPP_MESSAGE)}`;
}
function vpaKey(row){return row&&row.__validationKey||normalizeNumero(row&&row[COLV.numero])}
function vpaAttempts(rowOrKey){
  const key=typeof rowOrKey==='string'?rowOrKey:vpaKey(rowOrKey);
  const item=S.validationContacts[key];
  return item&&Array.isArray(item.attempts)?item.attempts:[];
}
function vpaLatest(row){
  const attempts=vpaAttempts(row);
  return attempts.length?attempts[attempts.length-1]:null;
}
function vpaDate(value){
  if(!value)return null;
  const d=value instanceof Date?value:new Date(value);
  return isNaN(d)?null:d;
}
function vpaIsoLocal(d){
  const x=d||new Date(),p=n=>String(n).padStart(2,'0');
  return `${x.getFullYear()}-${p(x.getMonth()+1)}-${p(x.getDate())}T${p(x.getHours())}:${p(x.getMinutes())}`;
}
const VPA_AUDIT_FIELDS=[
  ['date','Data da validação'],['responsavel','Responsável pelo contato'],
  ['telefoneUtilizado','Telefone utilizado'],['status','Status do contato'],
  ['resolvido','Problema resolvido'],['observacoes','Observações'],
  ['acao','Ação necessária'],['retorno','Retorno operacional']
];
function vpaAttemptSnapshot(attempt){
  return {
    date:attempt?.date||null,
    responsavel:attempt?.responsavel||'',
    telefoneUtilizado:attempt?.telefoneUtilizado||'',
    status:attempt?.status||null,
    resolvido:attempt?.resolvido||null,
    observacoes:attempt?.observacoes||'',
    acao:attempt?.acao||'',
    retorno:!!attempt?.retorno
  };
}
function vpaAuditValue(field,value){
  if(field==='date')return value?fmtDateTime(vpaDate(value)):'—';
  if(field==='retorno')return value?'Sim':'Não';
  return hasValidValue(value)?String(value):'—';
}
function vpaAttemptChanges(before,after){
  const changes={};
  for(const [field,label] of VPA_AUDIT_FIELDS){
    const previous=before[field],current=after[field];
    const same=field==='date'
      ? (vpaDate(previous)?.getTime()||0)===(vpaDate(current)?.getTime()||0)
      : String(previous??'')===String(current??'');
    if(same)continue;
    changes[field]={label,before:previous,after:current};
  }
  return changes;
}
function vpaFillValidationForm(attempt){
  const value=vpaAttemptSnapshot(attempt);
  const dateInput=document.getElementById('vpaCallDate');
  if(dateInput)dateInput.value=value.date?vpaIsoLocal(vpaDate(value.date)):vpaIsoLocal();
  const responsible=document.getElementById('vpaResponsible');if(responsible)responsible.value=value.responsavel;
  const phone=document.getElementById('vpaPhoneUsed');
  if(phone){
    if(value.telefoneUtilizado&&![...phone.options].some(option=>option.value===value.telefoneUtilizado)){
      phone.add(new Option(value.telefoneUtilizado,value.telefoneUtilizado));
    }
    phone.value=value.telefoneUtilizado;
  }
  document.querySelectorAll('input[name="vpaStatus"]').forEach(input=>input.checked=input.value===(value.status||'Contato realizado'));
  document.querySelectorAll('input[name="vpaResolution"]').forEach(input=>input.checked=input.value===value.resolvido);
  const notes=document.getElementById('vpaNotes');if(notes)notes.value=value.observacoes;
  const action=document.getElementById('vpaAction');if(action)action.value=value.acao;
  const operationalReturn=document.getElementById('vpaReturn');if(operationalReturn)operationalReturn.checked=value.retorno;
}
function clearValidationFields(){
  vpaFillValidationForm(null);
  const editActor=document.getElementById('vpaEditedBy');if(editActor)editActor.value='';
}
function startValidationEdit(key,attemptId){
  const drawer=document.getElementById('vpaDrawer');if(!drawer)return;
  const attempts=vpaAttempts(key),target=attempts.find(attempt=>attempt.id===attemptId)||attempts[attempts.length-1];
  if(!target)return;
  drawer.dataset.editAttemptId=target.id;
  vpaFillValidationForm(target);
  const note=document.getElementById('vpaEditNote');if(note){note.classList.add('show');note.textContent=`Modo de edição: corrigindo o registro de ${fmtDateTime(vpaDate(target.date))}. A versão anterior será preservada no histórico.`}
  const actorWrap=document.getElementById('vpaEditActorWrap');if(actorWrap)actorWrap.hidden=false;
  const cancel=document.getElementById('vpaCancelEdit');if(cancel)cancel.hidden=false;
  const edit=document.getElementById('vpaEditValidation');if(edit)edit.hidden=true;
  const saveClose=document.getElementById('vpaSaveClose');if(saveClose)saveClose.textContent='Salvar correção';
  const saveNext=document.getElementById('vpaSaveNext');if(saveNext)saveNext.textContent='Salvar correção e próximo →';
  document.getElementById('vpaCallDate')?.focus();
}
function cancelValidationEdit(key){openValidationContact(key)}
function vpaSelectValue(set){return set&&set.size?[...set][0]:''}
function vpaDistinct(rows,getter){return [...new Set(rows.map(getter).filter(hasValidValue))].sort((a,b)=>String(a).localeCompare(String(b),'pt-BR'))}
function ensureValidationDefaultPeriod(){
  const f=S.validationFilters;
  if(f.dateFrom||f.dateTo||!S.validationBase.length)return;
  const dates=S.validationBase.map(r=>r.__dataFim).filter(Boolean).sort((a,b)=>b-a);
  if(!dates.length)return;
  const d=dates[0];
  f.dateFrom=new Date(d.getFullYear(),d.getMonth(),1);
  f.dateTo=new Date(d.getFullYear(),d.getMonth()+1,0,23,59,59);
}
function vpaMatches(row){
  const f=S.validationFilters,d=row.__dataFim;
  if(f.dateFrom&&(!d||d<f.dateFrom))return false;
  if(f.dateTo&&(!d||d>f.dateTo))return false;
  if(f.equipes.size&&!f.equipes.has(row[COLV.equipeDesl]))return false;
  if(f.processos.size&&!f.processos.has(row.__processo))return false;
  if(f.causas.size&&!f.causas.has(row[COLV.causa]))return false;
  const latest=vpaLatest(row);
  const status=latest?latest.status:'Pendente';
  const resolucao=latest?latest.resolvido:null;
  const responsavel=latest?latest.responsavel:null;
  if(f.statuses.size&&!f.statuses.has(status))return false;
  if(f.resolucoes.size&&!f.resolucoes.has(resolucao))return false;
  if(f.responsaveis.size&&!f.responsaveis.has(responsavel))return false;
  const recurrenceFilter=f.reincidencias||new Set();
  if(recurrenceFilter.size){
    const selected=[...recurrenceFilter][0];
    if(selected==='reincidente'&&!row.__isRecurrent)return false;
    if(selected==='nao-reincidente'&&row.__isRecurrent)return false;
  }
  if(f.search){
    const q=f.search.toLowerCase();
    const text=[row[COLV.nCliente],row[COLV.numero],row[COLV.nomeCliente],...(row.__phones||[]).map(p=>p.display)].join(' ').toLowerCase();
    if(!text.includes(q))return false;
  }
  return true;
}
function getFilteredValidation(){return S.validationBase.filter(vpaMatches)}
function getValidationAnalysis(){
  const rows=getFilteredValidation();
  const contacted=rows.filter(r=>vpaLatest(r)?.status==='Contato realizado');
  const nonContacted=rows.filter(r=>vpaLatest(r)?.status!=='Contato realizado');
  const conclusive=contacted.filter(r=>VPA_RESOLUCAO.includes(vpaLatest(r)?.resolvido));
  const resolved=conclusive.filter(r=>vpaLatest(r).resolvido==='Sim');
  const persists=conclusive.filter(r=>vpaLatest(r).resolvido==='Não'||vpaLatest(r).resolvido==='Parcialmente');
  const critical=persists.filter(r=>r.__reinc24);
  const recurrent=rows.filter(r=>r.__isRecurrent);
  const returns=rows.filter(r=>vpaLatest(r)?.retorno===true);
  const overallRate=conclusive.length?resolved.length/conclusive.length:0;
  const teamMap=new Map();
  for(const r of conclusive){
    const team=r[COLV.equipeDesl]||'Sem equipe';
    if(!teamMap.has(team))teamMap.set(team,{team,total:0,resolved:0,rows:[]});
    const g=teamMap.get(team);g.total++;g.rows.push(r);if(vpaLatest(r).resolvido==='Sim')g.resolved++;
  }
  const belowTeams=[...teamMap.values()].map(g=>({...g,rate:g.total?g.resolved/g.total:0}))
    .filter(g=>g.rate<overallRate).sort((a,b)=>a.rate-b.rate||b.total-a.total);
  const dailyMap=new Map();
  for(const r of rows){
    const latest=vpaLatest(r);if(!latest)continue;
    const d=vpaDate(latest.date);if(!d)continue;
    const key=toInputDate(d);
    if(!dailyMap.has(key))dailyMap.set(key,{key,date:new Date(d.getFullYear(),d.getMonth(),d.getDate()),contacts:0,resolved:0,persists:0,critical:0,rows:[]});
    const g=dailyMap.get(key);g.rows.push(r);
    if(latest.status==='Contato realizado'){
      g.contacts++;
      if(latest.resolvido==='Sim')g.resolved++;
      if(latest.resolvido==='Não'||latest.resolvido==='Parcialmente')g.persists++;
      if(r.__reinc24&&latest.resolvido!=='Sim')g.critical++;
    }
  }
  const daily=[...dailyMap.values()].sort((a,b)=>a.date-b.date);
  const processMap=new Map();
  for(const r of persists){
    const p=r.__processo||'Sem processo';
    if(!processMap.has(p))processMap.set(p,[]);
    processMap.get(p).push(r);
  }
  const topProcess=[...processMap.entries()].sort((a,b)=>b[1].length-a[1].length)[0]||['—',[]];
  return {rows,contacted,nonContacted,conclusive,resolved,persists,critical,recurrent,returns,overallRate,belowTeams,daily,topProcess};
}
function vpaRowsByType(a,type,value){
  if(type==='all')return a.rows;
  if(type==='contacted')return a.contacted;
  if(type==='nonContacted')return a.nonContacted;
  if(type==='resolved')return a.resolved;
  if(type==='persists')return a.persists;
  if(type==='critical')return a.critical;
  if(type==='recurrent')return a.recurrent;
  if(type==='returns')return a.returns;
  if(type==='belowTeam')return a.belowTeams.flatMap(g=>g.rows);
  if(type==='process')return a.persists.filter(r=>(r.__processo||'Sem processo')===value);
  if(type==='day')return a.daily.find(d=>d.key===value)?.rows||[];
  return a.rows;
}
function vpaTypeLabel(type,value){
  return {all:'Todos os casos',contacted:'Clientes contatados',nonContacted:'Clientes não contatados',resolved:'Resolução confirmada',persists:'Problema persiste',critical:'Não resolvido + reincidência em até 24h',recurrent:'Clientes reincidentes priorizados',returns:'Retornos operacionais pendentes',belowTeam:'Equipes abaixo da média',process:`Processo ${value||''}`,day:`Contatos em ${value?fmtDate(new Date(value+'T12:00:00')):''}`}[type]||'Casos';
}
function vpaPriority(row){
  const latest=vpaLatest(row);
  if(row.__reinc24&&latest&&(latest.resolvido==='Não'||latest.resolvido==='Parcialmente'))return 'Crítica';
  if(row.__isRecurrent)return 'Prioritária';
  if(latest&&(latest.retorno||latest.resolvido==='Não'||latest.resolvido==='Parcialmente'))return 'Alta';
  return 'Normal';
}
function vpaSortedQueue(rows){
  const order={Crítica:0,Prioritária:1,Alta:2,Normal:3};
  return rows.slice().sort((x,y)=>(order[vpaPriority(x)]-order[vpaPriority(y)])||(y.__reincCount||0)-(x.__reincCount||0)||(y.__dataFim||0)-(x.__dataFim||0));
}
function vpaIntervalLabel(hours){
  if(hours==null||isNaN(hours))return '—';
  if(hours<1)return `${Math.max(1,Math.round(hours*60))} min`;
  if(hours<24)return `${hours.toFixed(1).replace('.',',')} h`;
  const days=hours/24;
  return `${days.toFixed(days<10?1:0).replace('.',',')} dia${days>=2?'s':''}`;
}
function vpaChartSvg(a){
  const data=a.daily.slice(-18),W=850,H=235,left=30,right=16,top=24,bottom=30,base=H-bottom;
  if(!data.length)return `<div style="height:235px;display:grid;place-items:center;color:#83908a;font-size:11px">Os contatos registrados aparecerão aqui em evolução diária.</div>`;
  const max=Math.max(1,...data.map(d=>d.contacts)),step=(W-left-right)/data.length,bw=Math.max(8,Math.min(26,step*.48));
  const points=data.map((d,i)=>{const x=left+step*i+step/2,pct=d.contacts?d.resolved/d.contacts:0,y=base-pct*(base-top-12);return{x,y,pct,d}}); 
  const path=points.map((p,i)=>`${i?'L':'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolução diária dos contatos e resolução">
    ${[.25,.5,.75,1].map(v=>`<line x1="${left}" y1="${base-v*(base-top)}" x2="${W-right}" y2="${base-v*(base-top)}" stroke="#edf1ef"/>`).join('')}
    <line x1="${left}" y1="${base}" x2="${W-right}" y2="${base}" stroke="#dfe6e3"/>
    ${data.map((d,i)=>{const x=left+step*i+(step-bw)/2,bh=(d.contacts/max)*(base-top-10);return `<g data-vpa-day="${d.key}" tabindex="0"><rect x="${x}" y="${base-bh}" width="${bw}" height="${bh}" rx="2" fill="#9ed9b9"/><title>${fmtDate(d.date)}: ${d.contacts} contatos</title></g>`}).join('')}
    <path d="${path}" fill="none" stroke="#007c49" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    ${points.map(p=>`<g data-vpa-day="${p.d.key}" tabindex="0"><circle cx="${p.x}" cy="${p.y}" r="${p.d.critical?6:3.5}" fill="${p.d.critical?'#dc2f2f':'#007c49'}" ${p.d.critical?'stroke="#fff" stroke-width="2"':''}/>${p.d.critical?`<text x="${p.x}" y="${p.y-10}" text-anchor="middle" font-size="8" font-weight="700" fill="#dc2f2f">${p.d.critical} crítico(s)</text>`:''}</g>`).join('')}
    ${data.map((d,i)=>(i===0||i===data.length-1||i%Math.max(1,Math.ceil(data.length/6))===0)?`<text x="${left+step*i+step/2}" y="${H-9}" text-anchor="middle" font-size="8" fill="#68778d">${String(d.date.getDate()).padStart(2,'0')}/${String(d.date.getMonth()+1).padStart(2,'0')}</text>`:'').join('')}
  </svg>`;
}
function renderValidacaoPos(){
  const el=document.getElementById('panel-validacaoPos');
  if(!S.validationBase.length){
    el.innerHTML=`<div class="vpa"><div class="vpa-head"><div class="vpa-title"><div class="vpa-crumb">Validação Pós-Atendimento</div><h2>Validação Pós-Atendimento</h2><p>Auditoria da percepção do cliente e da efetividade real dos serviços executados em campo</p></div><div class="vpa-actions"><button class="vpa-btn primary" id="vpaReloadEmpty">↻ Atualizar base</button></div></div><div class="vpa-empty"><h3>Carregando a base de Validação Pós-Atendimento</h3><p>A base é atualizada automaticamente pela automação integrada. Use o botão abaixo para tentar novamente.</p><button class="vpa-btn primary" id="vpaReloadEmpty2">Atualizar agora</button></div></div>`;
    ['vpaReloadEmpty','vpaReloadEmpty2'].forEach(id=>{
      const botao=document.getElementById(id);
      if(botao)botao.onclick=()=>atualizarValidacaoComReincidencia(true);
    });
    return;
  }
  ensureValidationDefaultPeriod();
  const a=getValidationAnalysis(),f=S.validationFilters,all=S.validationBase;
  const equipes=vpaDistinct(all,r=>r[COLV.equipeDesl]),processos=vpaDistinct(all,r=>r.__processo),causas=vpaDistinct(all,r=>r[COLV.causa]);
  const dateFromValue=f.dateFrom?toInputDate(f.dateFrom):'';
  const dateToValue=f.dateTo?toInputDate(f.dateTo):'';
  const option=(value,label,selected)=>`<option value="${esc(value)}" ${selected===value?'selected':''}>${esc(label)}</option>`;
  const rate=a.rows.length?a.contacted.length/a.rows.length*100:0,resolution=a.conclusive.length?a.resolved.length/a.conclusive.length*100:0;
  const queue=vpaSortedQueue(a.rows).slice(0,50);
  const belowRows=a.belowTeams.reduce((n,g)=>n+g.rows.length,0),topProcess=a.topProcess[0],topProcessCount=a.topProcess[1].length;
  el.innerHTML=`<div class="vpa">
    <div class="vpa-head"><div class="vpa-title"><div class="vpa-crumb">Validação Pós-Atendimento</div><h2>Validação Pós-Atendimento</h2><p>Auditoria da percepção do cliente e da efetividade real dos serviços executados em campo</p></div><div class="vpa-actions"><button class="vpa-btn contact" id="vpaRegister">☎ Registrar contato</button><button class="vpa-btn import" id="vpaReload">↻ Atualizar base</button><button class="vpa-btn" id="vpaExport">▣ Exportar casos</button><button class="vpa-btn primary" id="vpaPpt">⇩ Baixar apresentação</button></div></div>
    <div class="vpa-toolbar">
      <div class="vpa-control active"><input type="date" id="vpaDateFrom" value="${dateFromValue}" title="Data inicial"></div>
      <div class="vpa-control active"><input type="date" id="vpaDateTo" value="${dateToValue}" title="Data final"></div>
      <div class="vpa-control"><select data-vpa-filter="equipes"><option value="">Equipe Desl.</option>${equipes.map(v=>option(v,v,vpaSelectValue(f.equipes))).join('')}</select></div>
      <div class="vpa-control"><select data-vpa-filter="processos"><option value="">Processo</option>${processos.map(v=>option(v,v,vpaSelectValue(f.processos))).join('')}</select></div>
      <div class="vpa-control"><select data-vpa-filter="causas"><option value="">Causa</option>${causas.map(v=>option(v,v,vpaSelectValue(f.causas))).join('')}</select></div>
      <div class="vpa-control"><select data-vpa-filter="reincidencias"><option value="">Reincidência</option>${option('reincidente','Somente reincidentes',vpaSelectValue(f.reincidencias))}${option('nao-reincidente','Não reincidentes',vpaSelectValue(f.reincidencias))}</select></div>
      <div class="vpa-control"><select data-vpa-filter="statuses"><option value="">Status do contato</option>${['Pendente',...VPA_STATUS].map(v=>option(v,v,vpaSelectValue(f.statuses))).join('')}</select></div>
      <div class="vpa-control"><select data-vpa-filter="resolucoes"><option value="">Problema resolvido</option>${VPA_RESOLUCAO.map(v=>option(v,v,vpaSelectValue(f.resolucoes))).join('')}</select></div>
      <div class="vpa-control"><select data-vpa-filter="responsaveis"><option value="">Responsável</option>${S.validationAnalysts.map(v=>option(v,v,vpaSelectValue(f.responsaveis))).join('')}</select></div>
      <div class="vpa-control"><input id="vpaSearch" value="${esc(f.search)}" placeholder="Buscar Nº Cliente ou incidência"></div>
    </div>
    <div class="vpa-filter-note"><span><b aria-hidden="true">i</b> Última atualização: <b>${fmtDateTime(S.validationProcessedAt)}</b> · ${fmtNum(a.rows.length)} registros no filtro · clique em qualquer indicador para abrir os casos</span><span class="spacer"></span><button class="vpa-clear" id="vpaClear">↻ Limpar filtros</button></div>
    <div class="vpa-kpis">
      ${vpaKpi('CLIENTES NA BASE',a.rows.length,`${fmtNum(a.recurrent.length)} reincidentes priorizados`,'#0b68d7','all')}
      ${vpaKpi('CLIENTES CONTATADOS',a.contacted.length,`${fmtPct(rate)} da base filtrada`,'#008556','contacted')}
      ${vpaKpi('NÃO CONTATADOS',a.nonContacted.length,'inclui pendentes e sem sucesso','#ef7b13','nonContacted')}
      ${vpaKpi('TAXA DE CONTATO',fmtPct(rate),'contatos realizados ÷ base filtrada','#008556','contacted',true)}
      ${vpaKpi('PROBLEMA RESOLVIDO',fmtPct(resolution),'entre respostas conclusivas','#008556','resolved',true)}
      ${vpaKpi('PROBLEMA PERSISTE',a.persists.length,`${fmtNum(a.critical.length)} reincidiram em até 24h`,'#dc2f2f','persists')}
    </div>
    <div class="vpa-main">
      <section class="vpa-card"><div class="vpa-chart-head"><div><h3>Evolução diária dos contatos e da resolução</h3><div class="sub">Volume contatado e percentual de problemas resolvidos</div></div><div class="vpa-legend"><span><i style="--c:#9dd9b8"></i>Contatos</span><span><i style="--c:#007c49;border-radius:50%"></i>% resolvido</span><span><i style="--c:#dc2f2f;border-radius:50%"></i>Persistência + reincidência</span></div></div><div class="vpa-chart">${vpaChartSvg(a)}</div></section>
      <section class="vpa-card"><h3>Leitura executiva</h3><div class="sub">Resultado do contato e alertas automáticos priorizados</div>
        <div class="vpa-exec-grid"><button class="vpa-exec-mini" style="--tone:#008556" onclick="openValidationDrill('resolved')"><span class="label">RESOLUÇÃO CONFIRMADA</span><div class="value">${fmtPct(resolution)}</div><div class="detail">${fmtNum(a.resolved.length)} clientes</div></button><button class="vpa-exec-mini" style="--tone:#ef7b13" onclick="openValidationDrill('persists')"><span class="label">PARCIAL / NÃO RESOLVIDO</span><div class="value">${fmtPct(a.conclusive.length?a.persists.length/a.conclusive.length*100:0)}</div><div class="detail">${fmtNum(a.persists.length)} clientes</div></button></div>
        <div class="vpa-alerts">
          ${vpaAlert('!','Não resolvido + nova ocorrência em até 24h','Cliente relatou persistência e consta na base oficial de reincidência.',a.critical.length,'#dc2f2f','#fff3f3','critical','Abrir casos')}
          ${vpaAlert('↘','Equipe abaixo da média de resolução',a.belowTeams[0]?`${a.belowTeams[0].team} está ${fmtPct((a.overallRate-a.belowTeams[0].rate)*100)} abaixo da média.`:'Nenhuma equipe abaixo da média no filtro.',a.belowTeams.length,'#ef7b13','#fff8ef','belowTeam','Ver equipes')}
          ${vpaAlert('↗',`Concentração no processo ${topProcess}`,`${fmtNum(topProcessCount)} caso(s) parcial ou não resolvido no período.`,topProcessCount,'#c48600','#fffbed','process','Ver tendência',topProcess)}
          ${vpaAlert('↻','Retornos operacionais pendentes','Casos sinalizados para devolução à equipe de campo.',a.returns.length,'#008556','#f3faf7','returns','Tratar fila')}
        </div>
      </section>
    </div>
    <section class="vpa-card vpa-queue"><div class="vpa-queue-head"><div class="copy"><h3>Fila operacional de validação</h3><div class="sub">Casos reincidentes aparecem primeiro; selecione um registro para lançar a ligação e consultar todo o contexto</div></div><div class="vpa-pills"><button class="vpa-pill active" onclick="openValidationDrill('all')">Todos ${fmtNum(a.rows.length)}</button><button class="vpa-pill" onclick="openValidationDrill('recurrent')">Reincidentes ${fmtNum(a.recurrent.length)}</button><button class="vpa-pill" onclick="openValidationDrill('nonContacted')">Pendentes ${fmtNum(a.nonContacted.length)}</button><button class="vpa-pill" onclick="openValidationDrill('returns')">Retornar ${fmtNum(a.returns.length)}</button><button class="vpa-pill" onclick="openValidationDrill('critical')">Críticos ${fmtNum(a.critical.length)}</button></div></div>
      <div class="vpa-table-wrap"><table class="vpa-table"><thead><tr><th>Nº Cliente</th><th>Incidência</th><th>Data fim</th><th>Equipe Desl.</th><th>Processo</th><th>Causa</th><th>Responsável</th><th>Status do contato</th><th>Problema resolvido</th><th>Retorno operacional</th><th>Reincidência</th><th>Registro do contato</th></tr></thead><tbody>${queue.length?queue.map(vpaQueueRow).join(''):`<tr><td colspan="12" style="height:65px;color:#74817c">Nenhum registro no filtro atual.</td></tr>`}</tbody></table></div>
      <div class="vpa-foot"><span>✓ <b>Todos os indicadores, gráficos e alertas possuem drill-down.</b></span><span>✓ Os contatos ficam em histórico próprio e não são sobrescritos.</span><span>✓ A reincidência continua definida exclusivamente pela base oficial.</span></div>
    </section></div>`;
  wireValidationPage();
}
function vpaKpi(label,value,detail,tone,type,isText){
  return `<button class="vpa-kpi" style="--tone:${tone}" onclick="openValidationDrill('${type}')"><div class="label">${label}</div><div class="value">${isText?value:fmtNum(value)}</div><div class="detail">${detail}</div><span class="arrow">›</span></button>`;
}
function vpaAlert(icon,name,desc,count,tone,wash,type,open,value){
  return `<button class="vpa-alert" style="--tone:${tone};--soft:${wash};--wash:${wash}" onclick="openValidationDrill('${type}','${esc(value||'')}')"><span class="icon">${icon}</span><span><span class="name">${esc(name)}</span><span class="desc">${esc(desc)}</span></span><span class="count">${fmtNum(count)}</span><span class="open">${open} →</span></button>`;
}
function vpaQueueRow(row){
  const latest=vpaLatest(row),priority=vpaPriority(row),status=latest?.status||'Pendente',resolution=latest?.resolvido||'—';
  const rowClass=priority==='Crítica'?'critical':row.__isRecurrent?'recurrent':'';
  const recurrence=row.__isRecurrent?`<span class="vpa-tag red">Reincidente · ${fmtNum(row.__reincCount)}${row.__reinc24?' · ≤24h':''}</span>`:'—';
  return `<tr class="${rowClass}" data-vpa-contact="${vpaKey(row)}"><td>${esc(row[COLV.nCliente]||'—')}</td><td>${esc(formatNumero(row[COLV.numero]))}</td><td>${fmtDateTime(row.__dataFim)}</td><td>${esc(row[COLV.equipeDesl]||'—')}</td><td>${esc(row.__processo||'—')}</td><td>${esc(row[COLV.causa]||'—')}</td><td>${esc(latest?.responsavel||'—')}</td><td><span class="vpa-tag ${status==='Contato realizado'?'green':'amber'}">${esc(status)}</span></td><td><span class="vpa-tag ${resolution==='Sim'?'green':resolution==='Não'?'red':resolution==='Parcialmente'?'amber':''}">${esc(resolution)}</span></td><td>${latest?.retorno?'<span class="vpa-tag amber">Necessário</span>':'Não'}</td><td>${recurrence}</td><td><button class="vpa-open" onclick="event.stopPropagation();openValidationContact('${vpaKey(row)}')">Registrar contato →</button></td></tr>`;
}
function wireValidationPage(){
  const importBtn=document.getElementById('vpaImport');if(importBtn)importBtn.onclick=()=>{const fi=document.getElementById('fileInputMain');fi.value='';fi.click()};
  const registerBtn=document.getElementById('vpaRegister');if(registerBtn)registerBtn.onclick=()=>{
    const rows=vpaSortedQueue(getFilteredValidation()),candidate=rows.find(r=>!vpaLatest(r)||vpaLatest(r).status!=='Contato realizado')||rows[0];
    if(!candidate){alert('Nenhum registro disponível nos filtros atuais.');return}
    openValidationContact(vpaKey(candidate));
  };
  document.getElementById('vpaExport').onclick=exportValidationCases;
  document.getElementById('vpaPpt').onclick=exportValidationPptx;
  document.querySelectorAll('[data-vpa-filter]').forEach(sel=>sel.onchange=()=>{
    const key=sel.dataset.vpaFilter;S.validationFilters[key]=new Set(sel.value?[sel.value]:[]);S.validationVersion++;renderValidacaoPos();
  });
  const vpaDateFrom=document.getElementById('vpaDateFrom');
  const vpaDateTo=document.getElementById('vpaDateTo');
  if(vpaDateFrom)vpaDateFrom.onchange=e=>{
    S.validationFilters.dateFrom=e.target.value?new Date(e.target.value+'T00:00:00'):null;
    S.validationVersion++;renderValidacaoPos();
  };
  if(vpaDateTo)vpaDateTo.onchange=e=>{
    S.validationFilters.dateTo=e.target.value?new Date(e.target.value+'T23:59:59'):null;
    S.validationVersion++;renderValidacaoPos();
  };
  let timer;document.getElementById('vpaSearch').oninput=e=>{clearTimeout(timer);timer=setTimeout(()=>{S.validationFilters.search=e.target.value.trim();S.validationVersion++;renderValidacaoPos()},250)};
  document.getElementById('vpaClear').onclick=()=>{S.validationFilters=makeValidationFilters();S.validationVersion++;renderValidacaoPos()};
  document.querySelectorAll('[data-vpa-day]').forEach(node=>{node.onclick=()=>openValidationDrill('day',node.dataset.vpaDay);node.onkeydown=e=>{if(e.key==='Enter')node.click()}});
  document.querySelectorAll('[data-vpa-contact]').forEach(row=>row.onclick=()=>openValidationContact(row.dataset.vpaContact));
}
function openValidationDrill(type,value){
  const a=getValidationAnalysis(),rows=vpaRowsByType(a,type,value);
  document.getElementById('modalTitle').textContent=`${vpaTypeLabel(type,value)} — ${fmtNum(rows.length)} caso(s)`;
  document.getElementById('modalBox').classList.add('wide');
  document.getElementById('modalBody').innerHTML=`<div class="tag-note">Relação completa dos registros que originaram o indicador, respeitando todos os filtros aplicados.</div><div class="vpa-table-wrap" style="max-height:520px"><table class="vpa-table"><thead><tr><th>Nº Cliente</th><th>Incidência</th><th>Data fim</th><th>Equipe Desl.</th><th>Processo</th><th>Causa</th><th>Status</th><th>Resolução</th><th>Reincidência</th><th>Abrir</th></tr></thead><tbody>${rows.length?vpaSortedQueue(rows).map(r=>{const l=vpaLatest(r);return `<tr class="${r.__isRecurrent?'recurrent':''}"><td>${esc(r[COLV.nCliente]||'—')}</td><td>${esc(formatNumero(r[COLV.numero]))}</td><td>${fmtDateTime(r.__dataFim)}</td><td>${esc(r[COLV.equipeDesl]||'—')}</td><td>${esc(r.__processo||'—')}</td><td>${esc(r[COLV.causa]||'—')}</td><td>${esc(l?.status||'Pendente')}</td><td>${esc(l?.resolvido||'—')}</td><td>${r.__isRecurrent?`<span class="vpa-tag red">${fmtNum(r.__reincCount)} ocorrência(s)${r.__reinc24?' · ≤24h':''}</span>`:'—'}</td><td><button class="vpa-open" onclick="document.getElementById('modalBg').classList.remove('show');openValidationContact('${vpaKey(r)}')">Abrir →</button></td></tr>`}).join(''):`<tr><td colspan="10" style="height:70px">Nenhum caso neste indicador.</td></tr>`}</tbody></table></div>`;
  document.getElementById('modalBg').classList.add('show');
}
function openValidationContact(key){
  closeValidationContact();
  const row=S.validationBase.find(r=>vpaKey(r)===key);if(!row)return;
  const attempts=vpaAttempts(key),latest=vpaLatest(row);
  const bg=document.createElement('div');bg.className='vpa-drawer-bg';bg.id='vpaDrawerBg';bg.onclick=e=>{if(e.target===bg)closeValidationContact()};
  const drawer=document.createElement('aside');drawer.className='vpa-drawer';drawer.id='vpaDrawer';
  const phones=row.__phones||[];
  const phoneOptions=`<option value="">Selecione o telefone utilizado</option>${phones.map(phone=>`<option value="${esc(phone.display)}" ${latest?.telefoneUtilizado===phone.display?'selected':''}>${esc(phone.label)} · ${esc(phone.display)}</option>`).join('')}`;
  const phonePanel=`<div class="vpa-phone-panel"><div class="head"><b>☎ Telefones disponíveis</b><span>${fmtNum(phones.length)} número(s) · clique para abrir o WhatsApp</span></div><div class="vpa-phone-list">${phones.length?phones.map(phone=>`<a class="vpa-phone" href="${esc(vpaWhatsAppUrl(phone.digits))}" target="_blank" rel="noopener noreferrer" title="Abrir conversa no WhatsApp com ${esc(phone.display)}"><small>${esc(phone.label)} · ${esc(phone.source)}</small><b>${esc(phone.display)}</b><em>WhatsApp →</em></a>`).join(''):'<div class="vpa-case" style="grid-column:1/-1"><small>TELEFONES</small><b>Nenhum número válido localizado</b></div>'}</div></div>`;
  const recurrentBanner=row.__isRecurrent?`<div class="vpa-recurrent-banner"><b>CLIENTE REINCIDENTE</b><span>${fmtNum(row.__reincCount)} reincidência(s) registrada(s) · tratamento prioritário</span></div>`:'';
  const correlation=row.__reinc24
    ? `<div class="vpa-correlation"><div class="copy"><b>⚠ Reincidência crítica em até 24 horas</b><span>Nova ocorrência ${esc(formatNumero(row.__reincNumero))} na base oficial ${vpaIntervalLabel(row.__reincHours)} após o encerramento.</span></div><button class="vpa-btn" id="vpaBaseFull">Ver base completa →</button></div>`
    : row.__isRecurrent
      ? `<div class="vpa-correlation" style="background:#fff9ef;border-color:#efd1a5;border-left-color:#ef7b13"><div class="copy"><b style="color:#b65c00">Histórico de reincidência localizado</b><span>O cliente possui ${fmtNum(row.__reincCount)} reincidência(s) na base oficial. O histórico completo está disponível abaixo.</span></div><button class="vpa-btn" id="vpaBaseFull">Ver base completa →</button></div>`
      : `<div class="vpa-correlation" style="border-left-color:#008556;background:#f3faf7;border-color:#b9dfce"><div class="copy"><b style="color:#00764c">Sem reincidência oficial vinculada</b><span>Nenhum registro de reincidência foi localizado para este cliente na base oficial.</span></div><button class="vpa-btn" id="vpaBaseFull">Ver base completa →</button></div>`;
  const recurrenceSummary=row.__isRecurrent?`<div class="vpa-reinc-summary">${[
    ['REINCIDÊNCIAS',fmtNum(row.__reincCount)],
    ['ÚLTIMA OCORRÊNCIA',fmtDateTime(vpaDate(row.__lastOccurrenceDate))],
    ['INTERVALO',vpaIntervalLabel(row.__lastReincIntervalHours)],
    ['CAUSA ANTERIOR',row.__previousCause||'—'],
    ['STATUS DA ÚLTIMA',row.__lastOccurrenceStatus||'—']
  ].map(([k,v])=>`<div class="vpa-case"><small>${k}</small><b title="${esc(v)}">${esc(v)}</b></div>`).join('')}</div>`:'';
  const recurrenceHistory=(row.__reincHistory||[]).slice(0,8).map(item=>`<div class="vpa-event red"><b>${fmtDateTime(vpaDate(item.newDate||item.previousDate))} · ${esc(formatNumero(item.previousNumber))} → ${esc(formatNumero(item.newNumber))}</b><p>${esc(item.previousCause||'Causa anterior não informada')} → ${esc(item.currentCause||'Causa atual não informada')} · ${vpaIntervalLabel(item.intervalHours)} · ${esc(item.status||'status não informado')}</p></div>`).join('');
  const contactHistory=attempts.flatMap(a=>{
    const contact=`<div class="vpa-event ${a.resolvido==='Não'||a.resolvido==='Parcialmente'?'red':''}"><b>${fmtDateTime(vpaDate(a.date))} · ${esc(a.status)}</b><button class="vpa-audit-edit" onclick="startValidationEdit('${key}','${esc(a.id)}')">Editar este registro</button><button class="vpa-audit-edit" style="right:142px;color:#b42318;border-color:#efb0aa;background:#fff5f4" onclick="excluirReporteValidacao('${key}','${esc(a.id)}')">Excluir reporte</button><p>${esc(a.responsavel||'—')}${a.telefoneUtilizado?` · Telefone: ${esc(a.telefoneUtilizado)}`:''}${a.resolvido?` · Problema resolvido: ${esc(a.resolvido)}`:''}${a.retorno?' · retorno operacional solicitado':''}${a.observacoes?` · ${esc(a.observacoes)}`:''}</p></div>`;
    const revisions=(a.revisions||[]).map(revision=>{
      const changeText=Object.entries(revision.changes||{}).map(([field,change])=>`${esc(change.label)}: ${esc(vpaAuditValue(field,change.before))} → ${esc(vpaAuditValue(field,change.after))}`).join(' · ');
      return `<div class="vpa-event audit"><b>${fmtDateTime(vpaDate(revision.editedAt))} · Alteração por ${esc(revision.editedBy||'—')}</b><p>${changeText||'Alteração registrada sem diferença textual.'}</p></div>`;
    });
    return [contact,...revisions];
  });
  const history=[`<div class="vpa-event"><b>${fmtDateTime(row.__dataFim)} · Atendimento concluído</b><p>Equipe ${esc(row[COLV.equipeDesl]||'—')} · ${esc(row[COLV.causa]||'Causa não informada')}</p></div>`,
    ...contactHistory,
    row.__reinc24?`<div class="vpa-event red"><b>${fmtDateTime(row.__reincData)} · Nova ocorrência identificada</b><p>Vínculo confirmado na base oficial · intervalo de ${row.__reincHours.toFixed(1).replace('.',',')}h</p></div>`:''].join('');
  const priorityLabel=vpaPriority(row)==='Prioritária'?'REINCIDENTE':vpaPriority(row).toUpperCase();
  drawer.innerHTML=`<div class="vpa-drawer-head"><div class="copy"><h3>Registrar validação</h3><p>Cliente ${esc(row[COLV.nCliente]||'—')} · Incidência ${esc(formatNumero(row[COLV.numero]))}</p></div><span class="vpa-priority ${row.__isRecurrent?'recurrent':''}">PRIORIDADE ${priorityLabel}</span><button class="vpa-x" onclick="closeValidationContact()">×</button></div><div class="vpa-drawer-body">
    ${recurrentBanner}${phonePanel}<div class="vpa-case-grid" style="margin-top:8px">${[['CLIENTE',row[COLV.nomeCliente]],['DATA FIM',fmtDateTime(row.__dataFim)],['EQUIPE DESL.',row[COLV.equipeDesl]],['PROCESSO',row.__processo],['CAUSA',row[COLV.causa]],['TIPO RECLAMAÇÃO',row[COLV.tipoReclamacao]],['ESTADO',row[COLV.estado]]].map(([k,v])=>`<div class="vpa-case"><small>${k}</small><b title="${esc(v||'—')}">${esc(v||'—')}</b></div>`).join('')}</div>${correlation}${recurrenceSummary}
    <div class="vpa-section-label">Dados da ligação</div><div class="vpa-form-grid vpa-call-grid"><div class="vpa-field"><label>DATA E HORA DA LIGAÇÃO</label><input class="vpa-input" id="vpaCallDate" type="datetime-local" value="${vpaIsoLocal()}"></div><div class="vpa-field"><label>RESPONSÁVEL PELO CONTATO</label><input class="vpa-input" id="vpaResponsible" list="vpaAnalysts" value="${esc(latest?.responsavel||'')}" placeholder="Digite ou selecione o nome"><datalist id="vpaAnalysts">${S.validationAnalysts.map(n=>`<option value="${esc(n)}">`).join('')}</datalist></div><div class="vpa-field"><label>TELEFONE UTILIZADO</label><select class="vpa-input" id="vpaPhoneUsed">${phoneOptions}</select></div></div>
    <div class="vpa-edit-note" id="vpaEditNote"></div><div class="vpa-field" id="vpaEditActorWrap" hidden style="margin-top:8px"><label>RESPONSÁVEL PELA ALTERAÇÃO</label><input class="vpa-input" id="vpaEditedBy" list="vpaAnalysts" placeholder="Informe quem está realizando a correção"></div>
    <div class="vpa-field" style="margin-top:8px"><label>STATUS DO CONTATO</label><div class="vpa-choice-row">${VPA_STATUS.map((s,i)=>`<label class="vpa-choice"><input type="radio" name="vpaStatus" value="${esc(s)}" ${(latest?.status||'Contato realizado')===s?'checked':''}><span>${esc(s)}</span></label>`).join('')}</div></div>
    <div class="vpa-field" style="margin-top:8px"><label>PROBLEMA RESOLVIDO</label><div class="vpa-choice-row resolution">${VPA_RESOLUCAO.map(s=>`<label class="vpa-choice ${s==='Não'?'no':s==='Parcialmente'?'partial':''}"><input type="radio" name="vpaResolution" value="${esc(s)}" ${latest?.resolvido===s?'checked':''}><span>${esc(s)}</span></label>`).join('')}</div></div>
    <div class="vpa-form-grid" style="margin-top:8px"><div class="vpa-field"><label>OBSERVAÇÕES</label><textarea class="vpa-textarea" id="vpaNotes" placeholder="Registre a percepção do cliente"></textarea></div><div class="vpa-field"><label>AÇÃO NECESSÁRIA</label><textarea class="vpa-textarea" id="vpaAction" placeholder="Descreva a ação operacional"></textarea></div></div>
    <label class="vpa-return"><span class="copy"><b>Necessidade de retorno para a equipe operacional</b><br><small>O caso será incluído automaticamente na fila de devolução.</small></span><input type="checkbox" id="vpaReturn" ${latest?.retorno?'checked':''}></label>
    ${row.__isRecurrent?`<div class="vpa-section-label">Histórico resumido das reincidências</div><div class="vpa-history">${recurrenceHistory}</div>`:''}<div class="vpa-section-label">Histórico dos contatos e rastreabilidade</div><div class="vpa-history">${history}</div></div>
    <div class="vpa-drawer-foot"><span>A exclusão remove somente o reporte selecionado. A incidência permanece na fila de Validação.</span><button class="vpa-btn danger-lite" id="vpaClearFields">Limpar campos</button>${latest?'<button class="vpa-btn" id="vpaEditValidation">Editar validação</button>':''}<button class="vpa-btn" id="vpaCancelEdit" hidden>Cancelar alterações</button><button class="vpa-btn" id="vpaSaveClose">Salvar e fechar</button><button class="vpa-btn primary" id="vpaSaveNext">Salvar e próximo caso →</button></div>`;
  bg.appendChild(drawer);document.body.appendChild(bg);
  document.getElementById('vpaBaseFull').onclick=()=>openValidationBaseDetails(key);
  document.getElementById('vpaClearFields').onclick=clearValidationFields;
  const editValidation=document.getElementById('vpaEditValidation');if(editValidation)editValidation.onclick=()=>startValidationEdit(key,latest?.id);
  document.getElementById('vpaCancelEdit').onclick=()=>cancelValidationEdit(key);
  document.getElementById('vpaSaveClose').onclick=()=>saveValidationContact(key,false);
  document.getElementById('vpaSaveNext').onclick=()=>saveValidationContact(key,true);
}
function closeValidationContact(){document.getElementById('vpaDrawerBg')?.remove()}


async function excluirReporteValidacao(key,attemptId){
  const row=S.validationBase.find(r=>vpaKey(r)===key);
  if(!row)return;

  const attempts=vpaAttempts(key);
  const attempt=attempts.find(item=>item.id===attemptId);
  if(!attempt){
    alert('O reporte selecionado não foi localizado.');
    return;
  }

  const descricao=[
    `Incidência: ${formatNumero(row[COLV.numero])}`,
    `Data: ${fmtDateTime(vpaDate(attempt.date))}`,
    `Responsável: ${attempt.responsavel||'—'}`,
    `Status: ${attempt.status||'—'}`
  ].join('\n');

  if(!confirm(
    'Excluir somente este reporte?\n\n'
    + descricao
    + '\n\nA incidência continuará disponível na Validação Pós-Atendimento.'
  )){
    return;
  }

  try{
    const response=await fetch(
      '/api/excluir-apontamento-validacao',
      {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({
          Evento_Id:attemptId
        })
      }
    );

    const result=await response.json().catch(()=>({}));
    if(!response.ok||!result.ok){
      throw new Error(
        result.error||`HTTP ${response.status}`
      );
    }

    const item=S.validationContacts[key];
    if(item&&Array.isArray(item.attempts)){
      item.attempts=item.attempts.filter(
        registro=>registro.id!==attemptId
      );
      if(!item.attempts.length){
        delete S.validationContacts[key];
      }
    }

    salvarContatosValidacaoLocal();
    S.validationVersion++;
    callbackToast('Reporte excluído. A incidência foi mantida.');
    openValidationContact(key);

  }catch(error){
    console.error(error);
    alert(
      'Não foi possível excluir o reporte.\n\n'
      + error.message
    );
  }
}

async function enviarRegistroValidacaoServidor(row,attempt){
  const response=await fetch('/api/apontamento-validacao',{
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({
      Evento_Id:attempt.id||'',
      Chave_Incidencia:vpaKey(row),
      Numero_Incidencia:String(row[COLV.numero]||''),
      Numero_Cliente:String(row[COLV.nCliente]||''),
      Responsavel:attempt.responsavel||'',
      Data_Contato:attempt.date||new Date().toISOString(),
      Telefone_Utilizado:attempt.telefoneUtilizado||'',
      Status_Contato:attempt.status||'',
      Problema_Resolvido:attempt.resolvido||'',
      Observacoes:attempt.observacoes||'',
      Acao_Necessaria:attempt.acao||'',
      Retorno_Operacional:!!attempt.retorno
    })
  });
  const result=await response.json().catch(()=>({}));
  if(!response.ok||!result.ok)throw new Error(result.error||`HTTP ${response.status}`);
}

async function carregarRegistrosValidacaoServidor(){
  try{
    const response=await fetch(`/api/registros-validacao?t=${Date.now()}`,{cache:'no-cache'});
    if(!response.ok)return false;
    const result=await response.json();
    if(!result.ok||!Array.isArray(result.registros))return false;

    for(const item of result.registros){
      const key=normalizeCallbackKey(item.Chave_Incidencia||item['Número']||'');
      if(!key)continue;
      if(!S.validationContacts[key])S.validationContacts[key]={attempts:[]};
      const id=String(item.Evento_Id||`${key}_${item['Data do Contato']||''}`);
      if(S.validationContacts[key].attempts.some(a=>a.id===id))continue;
      S.validationContacts[key].attempts.push({
        id,
        date:item['Data do Contato']||item['Recebido pelo servidor em'],
        responsavel:item['Responsável']||'',
        telefoneUtilizado:item['Telefone Utilizado']||'',
        status:item['Status do Contato']||'',
        resolvido:item['Problema Resolvido']||null,
        observacoes:item['Observações']||'',
        acao:item['Ação Necessária']||'',
        retorno:item['Retorno Operacional']===true||String(item['Retorno Operacional']).toLowerCase()==='sim',
        createdAt:item['Recebido pelo servidor em'],
        revisions:[]
      });
      const nome=String(item['Responsável']||'').trim();
      if(nome&&!S.validationAnalysts.includes(nome))S.validationAnalysts.push(nome);
    }
    S.validationAnalysts.sort((a,b)=>a.localeCompare(b,'pt-BR'));
    salvarContatosValidacaoLocal();
    S.validationVersion++;
    if(S.currentTab==='validacaoPos')renderValidacaoPos();
    return true;
  }catch(error){
    console.warn('Registros da Validação indisponíveis:',error);
    return false;
  }
}

async function saveValidationContact(key,next){
  const row=S.validationBase.find(r=>vpaKey(r)===key);if(!row)return;
  const drawer=document.getElementById('vpaDrawer');
  const editAttemptId=drawer?.dataset.editAttemptId||'';
  const responsavel=document.getElementById('vpaResponsible').value.trim();
  const status=document.querySelector('input[name="vpaStatus"]:checked')?.value;
  const resolvido=document.querySelector('input[name="vpaResolution"]:checked')?.value||null;
  if(!responsavel){alert('Informe o responsável pelo contato.');return}
  if(!status){alert('Selecione o status do contato.');return}
  if(status==='Contato realizado'&&!resolvido){alert('Informe se o problema foi resolvido.');return}
  if(!S.validationContacts[key])S.validationContacts[key]={attempts:[]};
  const current={
    date:document.getElementById('vpaCallDate').value||new Date().toISOString(),
    responsavel,
    telefoneUtilizado:document.getElementById('vpaPhoneUsed').value||'',
    status,
    resolvido:status==='Contato realizado'?resolvido:null,
    observacoes:document.getElementById('vpaNotes').value.trim(),
    acao:document.getElementById('vpaAction').value.trim(),
    retorno:document.getElementById('vpaReturn').checked
  };
  let editedBy='';
  if(editAttemptId){
    editedBy=document.getElementById('vpaEditedBy').value.trim();
    if(!editedBy){alert('Informe o responsável pela alteração.');return}
    const target=S.validationContacts[key].attempts.find(attempt=>attempt.id===editAttemptId);
    if(!target){alert('O registro selecionado para edição não foi localizado. Feche e abra a validação novamente.');return}
    const before=vpaAttemptSnapshot(target),changes=vpaAttemptChanges(before,current);
    if(!Object.keys(changes).length){alert('Nenhuma alteração foi identificada no registro.');return}
    if(!Array.isArray(target.revisions))target.revisions=[];
    target.revisions.push({
      id:`rev_${Date.now()}_${Math.random().toString(36).slice(2,7)}`,
      editedAt:new Date().toISOString(),editedBy,changes,before,after:{...current}
    });
    Object.assign(target,current,{updatedAt:new Date().toISOString()});
  }else{
    S.validationContacts[key].attempts.push({
      id:`${Date.now()}_${Math.random().toString(36).slice(2,7)}`,
      ...current,createdAt:new Date().toISOString(),revisions:[]
    });
  }
  if(!S.validationAnalysts.includes(responsavel))S.validationAnalysts.push(responsavel);
  if(editedBy&&!S.validationAnalysts.includes(editedBy))S.validationAnalysts.push(editedBy);
  S.validationAnalysts.sort((a,b)=>a.localeCompare(b,'pt-BR'));S.validationVersion++;
  try{
    await enviarRegistroValidacaoServidor(row,vpaLatest(row));
    callbackToast('Registro da Validação salvo no servidor.');
  }catch(error){
    console.error(error);
    alert('Registro salvo localmente, mas não enviado ao servidor.\n\n'+error.message);
  }
  salvarContatosValidacaoLocal();closeValidationContact();renderValidacaoPos();
  if(next){const candidate=vpaSortedQueue(getFilteredValidation()).find(r=>!vpaLatest(r)||vpaLatest(r).status!=='Contato realizado');if(candidate)openValidationContact(vpaKey(candidate))}
}
function openValidationBaseDetails(key){
  const row=S.validationBase.find(r=>vpaKey(r)===key);if(!row)return;
  closeValidationContact();
  document.getElementById('modalTitle').textContent=`Base completa — ${formatNumero(row[COLV.numero])}`;
  document.getElementById('modalBox').classList.add('wide');
  const sourceFields=Object.keys(row).filter(k=>!k.startsWith('__'));
  const mainFields=row.__main?Object.keys(row.__main).filter(k=>!k.startsWith('__')):[];
  document.getElementById('modalBody').innerHTML=`<div class="subtabs"><button class="subtab-btn active">Base de validação <span class="subtab-count">${sourceFields.length}</span></button><button class="subtab-btn">Base principal vinculada <span class="subtab-count">${mainFields.length}</span></button></div><div style="margin-top:10px">${sourceFields.map(k=>`<div class="mfield"><div class="k">${esc(k)}</div><div class="v">${esc(row[k]??'—')}</div></div>`).join('')}${mainFields.length?`<div class="section-title">Informações complementares da base principal</div>${mainFields.map(k=>`<div class="mfield"><div class="k">${esc(k)}</div><div class="v">${esc(row.__main[k]??'—')}</div></div>`).join('')}`:''}</div>`;
  document.getElementById('modalBg').classList.add('show');
}
function validationExportRow(row){
  const latest=vpaLatest(row),out={},revisions=vpaAttempts(row).flatMap(attempt=>attempt.revisions||[]).sort((a,b)=>(vpaDate(a.editedAt)||0)-(vpaDate(b.editedAt)||0)),lastRevision=revisions[revisions.length-1]||null;
  Object.keys(row).filter(k=>!k.startsWith('__')).forEach(k=>out[k]=row[k]);
  out['Processo']=row.__processo||null;
  out['Telefones consolidados']=(row.__phones||[]).map(p=>`${p.label}: ${p.display}`).join(' | ')||null;
  out['Cliente reincidente']=row.__isRecurrent?'Sim':'Não';
  out['Quantidade de reincidências']=row.__reincCount||0;
  out['Data da última ocorrência']=row.__lastOccurrenceDate?fmtDateTime(vpaDate(row.__lastOccurrenceDate)):null;
  out['Intervalo da última reincidência (horas)']=row.__lastReincIntervalHours!=null?Number(row.__lastReincIntervalHours.toFixed(2)):null;
  out['Causa anterior']=row.__previousCause||null;
  out['Status da última ocorrência']=row.__lastOccurrenceStatus||null;
  out['Data da ligação']=latest?fmtDateTime(vpaDate(latest.date)):null;
  out['Responsável pelo contato']=latest?.responsavel||null;
  out['Telefone utilizado']=latest?.telefoneUtilizado||null;
  out['Status do contato']=latest?.status||'Pendente';
  out['Problema resolvido']=latest?.resolvido||null;
  out['Observações do contato']=latest?.observacoes||null;
  out['Ação necessária']=latest?.acao||null;
  out['Retorno operacional']=latest?.retorno?'Sim':'Não';
  out['Quantidade de alterações']=revisions.length;
  out['Última alteração em']=lastRevision?fmtDateTime(vpaDate(lastRevision.editedAt)):null;
  out['Última alteração por']=lastRevision?.editedBy||null;
  out['Campos da última alteração']=lastRevision?Object.values(lastRevision.changes||{}).map(change=>change.label).join(' | '):null;
  out['Reincidência oficial em até 24h']=row.__reinc24?'Sim':'Não';
  out['Nova incidência']=row.__reincNumero||null;
  out['Intervalo até reincidência (horas)']=row.__reincHours!=null?Number(row.__reincHours.toFixed(2)):null;
  return out;
}
function exportValidationCases(){
  const rows=[];
  for(const row of getFilteredValidation()){
    const history=vpaHistory(row);
    if(!history.length)continue;
    for(const attempt of history){
      rows.push({
        ...validationExportRow(row),
        'ID do Reporte':attempt.id||'',
        'Data do Reporte':fmtDateTime(vpaDate(attempt.date)),
        'Responsável do Reporte':attempt.responsavel||'',
        'Telefone Utilizado':attempt.telefoneUtilizado||'',
        'Status do Contato':attempt.status||'',
        'Problema Resolvido':attempt.resolvido||'',
        'Observações do Reporte':attempt.observacoes||'',
        'Ação Necessária':attempt.acao||'',
        'Retorno Operacional':attempt.retorno?'Sim':'Não'
      });
    }
  }
  if(!rows.length){
    alert('Nenhuma incidência com reporte no filtro atual.');
    return;
  }
  exportRowsXlsx(
    rows,
    `registros_validacao_pos_atendimento_${stamp()}.xlsx`,
    'Registros Validação'
  );
}
async function exportValidationPptx(){
  if(!ensurePptxRuntime()){alert('O componente de PowerPoint não foi carregado.');return}
  try{
    setLoading(true,'Gerando apresentação…','Validação Pós-Atendimento em formato 16:9',20);await yieldUI();
    const a=getValidationAnalysis(),pptx=new PptxGenJS();pptx.layout='LAYOUT_WIDE';pptx.author='Enel Brasil';pptx.company='Enel Brasil';pptx.subject='Validação Pós-Atendimento';pptx.title='Validação Pós-Atendimento';pptx.lang='pt-BR';
    const SH=pptx.ShapeType,slide=pptx.addSlide();slide.background={color:'F3F7F5'};slide.addShape(SH.rect,{x:0,y:0,w:13.333,h:.08,fill:{color:'008556'},line:{color:'008556'}});slide.addText('Validação Pós-Atendimento',{x:.42,y:.22,w:7.5,h:.32,fontFace:'Aptos Display',fontSize:21,bold:true,color:'071A4B',margin:0});slide.addText(`Auditoria da efetividade real · ${fmtNum(a.rows.length)} registros no filtro · ${fmtDate(new Date())}`,{x:.42,y:.57,w:9.5,h:.16,fontFace:'Aptos',fontSize:8,color:'68756F',margin:0});slide.addImage({data:ENEL_LOGO_DATA,x:11.92,y:.16,w:1.0,h:.55});
    const vals=[['CLIENTES NA BASE',a.rows.length,'0B68D7'],['CONTATADOS',a.contacted.length,'008556'],['NÃO CONTATADOS',a.nonContacted.length,'EF7B13'],['TAXA DE CONTATO',fmtPct(a.rows.length?a.contacted.length/a.rows.length*100:0),'008556'],['PROBLEMA RESOLVIDO',fmtPct(a.conclusive.length?a.resolved.length/a.conclusive.length*100:0),'008556'],['PROBLEMA PERSISTE',a.persists.length,'DC2F2F']];
    vals.forEach((k,i)=>{const x=.42+i*2.1;slide.addShape(SH.roundRect,{x,y:.92,w:1.92,h:.75,rectRadius:.05,fill:{color:'FFFFFF'},line:{color:'D7E0E7',width:.7}});slide.addShape(SH.rect,{x,y:.92,w:.05,h:.75,fill:{color:k[2]},line:{color:k[2]}});slide.addText(k[0],{x:x+.14,y:1.04,w:1.58,h:.11,fontSize:6.4,bold:true,color:'6D7C76',margin:0,fit:'shrink'});slide.addText(String(k[1]),{x:x+.14,y:1.21,w:1.55,h:.25,fontSize:17,bold:true,color:k[2],margin:0,fit:'shrink'});});
    slide.addShape(SH.roundRect,{x:.42,y:1.92,w:7.85,h:4.95,rectRadius:.05,fill:{color:'FFFFFF'},line:{color:'D7E0E7',width:.7}});slide.addText('Evolução diária dos contatos e da resolução',{x:.62,y:2.13,w:4.3,h:.18,fontSize:10,bold:true,color:'071A4B',margin:0});
    const daily=a.daily.slice(-18),max=Math.max(1,...daily.map(d=>d.contacts));daily.forEach((d,i)=>{const step=7.12/Math.max(1,daily.length),x=.72+i*step,bh=2.8*d.contacts/max;slide.addShape(SH.rect,{x,y:5.85-bh,w:Math.max(.12,step*.55),h:bh,fill:{color:'9DD9B8'},line:{color:'9DD9B8'}});slide.addText(`${String(d.date.getDate()).padStart(2,'0')}/${String(d.date.getMonth()+1).padStart(2,'0')}`,{x:x-.06,y:5.95,w:step+.1,h:.12,fontSize:5.7,color:'68756F',margin:0,align:'center',fit:'shrink'});});
    slide.addShape(SH.roundRect,{x:8.48,y:1.92,w:4.43,h:4.95,rectRadius:.05,fill:{color:'FFFFFF'},line:{color:'D7E0E7',width:.7}});slide.addText('Leitura executiva',{x:8.7,y:2.13,w:2.5,h:.18,fontSize:10,bold:true,color:'071A4B',margin:0});
    [['CRÍTICO','Não resolvido + reincidência em até 24h',a.critical.length,'DC2F2F'],['ATENÇÃO','Equipes abaixo da média de resolução',a.belowTeams.length,'EF7B13'],['TENDÊNCIA',`Concentração no processo ${a.topProcess[0]}`,a.topProcess[1].length,'C48600'],['RETORNO','Retornos operacionais pendentes',a.returns.length,'008556']].forEach((it,i)=>{const y=2.55+i*.78;slide.addShape(SH.roundRect,{x:8.7,y,w:3.98,h:.58,rectRadius:.04,fill:{color:i===0?'FFF3F3':'FAFCFB'},line:{color:it[3],transparency:45,width:.7}});slide.addText(it[0],{x:8.86,y:y+.08,w:.72,h:.12,fontSize:6.5,bold:true,color:it[3],margin:0});slide.addText(it[1],{x:9.55,y:y+.08,w:2.35,h:.25,fontSize:7.1,bold:true,color:'071A4B',margin:0,fit:'shrink'});slide.addText(fmtNum(it[2]),{x:12.0,y:y+.10,w:.45,h:.22,fontSize:15,bold:true,color:it[3],margin:0,align:'right'});});
    await pptx.writeFile({fileName:`Validacao_Pos_Atendimento_${stamp()}.pptx`,compression:true});
  }catch(err){console.error(err);alert('Não foi possível gerar a apresentação.\n\nDetalhe técnico: '+err.message)}finally{setLoading(false)}
}

/* ============================================================
   14. EXPORT
   ============================================================ */
function exportVisaoCliente(fmt){
  const {base, baseIndicador} = getFiltered();
  const full = getClientRanking();
  const topN = S.pager.ranking.topN;
  const list = topN==='all' ? full : full.slice(0, topN);
  const rows = list.map((c,i)=>({
    'Posição': i+1, 'Cliente': c.cliente, 'Reincidências': c.reincidencias, 'Total Incidências': c.totalIncidencias,
    '% Reincidência': Number(c.pctReincidencia.toFixed(1)), 'Principal Causa': c.principalCausa,
    'Quantidade Principal Causa': c.principalCausaQtd, 'Ciclos (30 dias)': c.qtdCiclos,
    'Data 1ª Incidência': fmtDate(c.primeiraIncidencia), '1ª Equipe': c.primeiraEquipe,
    'Última Incidência': fmtDate(c.ultimaIncidencia), 'Última Equipe': c.ultimaEquipe
  }));
  if(!rows.length){ alert('Nenhum cliente reincidente no filtro atual.'); return; }
  const fname = `ranking_clientes_reincidentes_${stamp()}.${fmt}`;
  fmt==='xlsx' ? exportRowsXlsx(rows, fname, 'Ranking') : exportRowsCsv(rows, fname);
}

function exportVisaoEquipe(fmt){
  const full = applyTeamAnalysisControls(getEquipe30Ranking());
  const topN = S.pager.rankingEquipe.topN;
  const list = topN==='all' ? full : full.slice(0, topN);
  const rows = list.map((e,i)=>({
    'Posição': i+1, 'Equipe': e.equipe, 'Total Reincidências': e.reincidenciasGeradas,
    'Total Incidências': e.totalAtendimentos, '% Reincidência': Number(e.pctReincidencia.toFixed(1)),
    'Dias Trabalhados':e.daysWorked||0,
    'Principal Causa': e.principalCausa, 'Quantidade Principal Causa': e.principalCausaQtd,
    '1ª Reincidência': fmtDate(e.primeiraReincidencia), 'Última Reincidência': fmtDate(e.ultimaReincidencia)
  }));
  if(!rows.length){ alert('Nenhuma equipe com reincidência gerada no filtro atual.'); return; }
  const fname = `ranking_equipes_reincidencia_${stamp()}.${fmt}`;
  fmt==='xlsx' ? exportRowsXlsx(rows, fname, 'Ranking Equipes') : exportRowsCsv(rows, fname);
}

/* ============================================================
   14B. CALLBACK CONTINGÊNCIA
   ============================================================ */
function callbackHistory(row){
  return (S.callbackContacts[row.__callbackKey]||[]).slice().sort((a,b)=>new Date(b.date)-new Date(a.date));
}
function callbackLatest(row){return callbackHistory(row)[0]||null}
function callbackDebounce(fn,wait){let timer;return (...args)=>{clearTimeout(timer);timer=setTimeout(()=>fn(...args),wait)}}
function callbackToast(message){
  const old=document.getElementById('callbackToast');if(old)old.remove();
  const el=document.createElement('div');el.id='callbackToast';el.textContent=message;
  el.style.cssText='position:fixed;right:20px;bottom:20px;z-index:3000;background:#004b37;color:#fff;padding:10px 14px;border-radius:8px;font:700 11px var(--font-ui);box-shadow:0 8px 24px rgba(0,0,0,.2)';
  document.body.appendChild(el);setTimeout(()=>el.remove(),2600);
}
function callbackSituationClass(value){
  const s=normalizeHeaderKey(value);
  if(s==='CLIENTECOMFORNECIMENTO')return 'supply';
  if(s==='CLIENTESEMFORNECIMENTO')return 'no-supply';
  if(s==='RETORNARCONTATO')return 'return';
  if(s==='NUMEROINVALIDO')return 'invalid';
  return '';
}
function callbackSituationLabel(row){
  const latest=callbackLatest(row);
  return latest&&latest.situation?latest.situation:'Pendente';
}
function callbackPriority(row){
  const latest=callbackLatest(row);
  if(latest&&latest.situation==='Cliente sem fornecimento')return 'P1';
  if((row.__durationMinutes||0)>1440||(row.__cliAfAtual||0)>100)return 'P1';
  if((row.__durationMinutes||0)>240||(row.__cliAfAtual||0)>20)return 'P2';
  return 'P3';
}
function callbackMatchesCliAf(row,filter){
  const n=row.__cliAfAtual||0;
  if(!filter)return true;
  if(filter==='0')return n===0;
  if(filter==='1-5')return n>=1&&n<=5;
  if(filter==='6-20')return n>=6&&n<=20;
  if(filter==='21-100')return n>=21&&n<=100;
  if(filter==='100+')return n>100;
  return true;
}
function callbackMatchesDuration(row,filter){
  const n=row.__durationMinutes||0;
  if(!filter)return true;
  if(filter==='2')return n<=120;
  if(filter==='2-4')return n>120&&n<=240;
  if(filter==='4-8')return n>240&&n<=480;
  if(filter==='8-24')return n>480&&n<=1440;
  if(filter==='24+')return n>1440;
  return true;
}
function callbackQueueEligible(row){
  /* Fila: todas as incidências BT ativas com telefone válido
     (sem filtro de Cli Af Atual). */
  return callbackHasValidPhone(row)
    && String(row?.__tension||'').trim().toUpperCase()==='BT';
}

function getFilteredCallback(){
  const f=S.callbackFilters||makeCallbackFilters();
  const q=String(f.search||'').trim().toUpperCase();
  return S.callbackBase.filter(row=>{
    if(!callbackQueueEligible(row))return false;
    const latest=callbackLatest(row),situation=latest&&latest.situation?latest.situation:'Pendente';
    const assigned=S.callbackAssignments[row.__callbackKey]||'';
    if(f.analyst&&assigned!==f.analyst)return false;
    if(f.situation&&f.situation!=='all'){
      if(f.situation==='pending'&&situation!=='Pendente')return false;
      if(f.situation!=='pending'&&situation!==f.situation)return false;
    }
    if(!callbackMatchesDuration(row,f.duration))return false;
    if(f.avisos!==''&&String(row.__avisos)!==String(f.avisos))return false;
    if(q){
      const hay=[row[COLCB.numero],row.__client,row.__clientName,row[COLCB.equipe],row[COLCB.pontoEletrico],...(row.__phones||[]).map(p=>p.digits)].join(' ').toUpperCase();
      if(!hay.includes(q))return false;
    }
    return true;
  }).sort((a,b)=>{
    const pa={P1:0,P2:1,P3:2}[callbackPriority(a)]-({P1:0,P2:1,P3:2}[callbackPriority(b)]);
    return pa||((b.__durationMinutes||0)-(a.__durationMinutes||0));
  });
}
function callbackMetrics(rows){
  const all=rows||S.callbackBase;
  let distributed=0,totalContacts=0,supply=0,noSupply=0,noAnswer=0,mt=0,bt=0,duration=0,over24=0;
  for(const row of all){
    if(S.callbackAssignments[row.__callbackKey])distributed++;
    const history=callbackHistory(row);totalContacts+=history.length;
    const latest=history[0]||null;
    if(latest&&latest.situation==='Cliente com fornecimento')supply++;
    if(latest&&latest.situation==='Cliente sem fornecimento')noSupply++;
    if(latest&&latest.situation==='Cliente não atendeu')noAnswer++;
    if(row.__tension==='MT')mt++;else if(row.__tension==='BT')bt++;
    duration+=row.__durationMinutes||0;if((row.__durationMinutes||0)>1440)over24++;
  }
  const contacted=all.filter(r=>callbackHistory(r).length).length;
  const treated=supply+noSupply;
  const pendingContact=Math.max(0,all.length-treated);
  return {pending:all.length-supply,distributed,totalContacts,supply,noSupply,noAnswer,mt,bt,
    avg:all.length?duration/all.length:0,over24,success:contacted?supply/contacted*100:0,contacted,
    treated,pendingContact,treatedPct:all.length?treated/all.length*100:0,
    supplySuccessPct:treated?supply/treated*100:0};
}
function callbackGreeting(){
  const h=new Date().getHours();
  return h<12?'Bom dia':h<18?'Boa tarde':'Boa noite';
}
function callbackWhatsappMessage(){
  return `${callbackGreeting()}! Falo em nome da Enel. Gostaria de saber se a energia já foi normalizada. Fico no aguardo!`;
}
function callbackPhoneDisplay(phone){
  let d=String(phone&&phone.digits||'');
  if(d.startsWith('55')&&(d.length===12||d.length===13))d=d.slice(2);
  if(d.length===11)return `(${d.slice(0,2)}) ${d.slice(2,7)}-${d.slice(7)}`;
  if(d.length===10)return `(${d.slice(0,2)}) ${d.slice(2,6)}-${d.slice(6)}`;
  return phone&&phone.display?phone.display:'—';
}
function callbackValidPhoneEntry(phone){
  let digits=String(phone&&phone.digits||'').replace(/\D/g,'');
  if(digits.startsWith('55')&&(digits.length===12||digits.length===13))digits=digits.slice(2);
  return digits.length===10||digits.length===11;
}
function callbackValidPhones(row){
  return (row&&Array.isArray(row.__phones)?row.__phones:[]).filter(callbackValidPhoneEntry);
}
function callbackHasValidPhone(row){
  return callbackValidPhones(row).length>0;
}
async function copyCallbackText(text){
  try{await navigator.clipboard.writeText(text);callbackToast('Copiado para a área de transferência.')}
  catch(_){const ta=document.createElement('textarea');ta.value=text;document.body.appendChild(ta);ta.select();document.execCommand('copy');ta.remove();callbackToast('Copiado para a área de transferência.')}
}
function openCallbackWhatsApp(key,index){
  const row=S.callbackBase.find(r=>r.__callbackKey===key);if(!row)return;
  const phone=callbackValidPhones(row)[Number(index)||0];if(!phone){alert('Nenhum telefone válido foi localizado para este cliente.');return}
  let digits=phone.digits.replace(/\D/g,'');
  if(digits.startsWith('0')&&(digits.length===11||digits.length===12))digits=digits.slice(1);
  if((digits.length===10||digits.length===11)&&!digits.startsWith('55'))digits='55'+digits;
  window.open(`https://wa.me/${digits}?text=${encodeURIComponent(callbackWhatsappMessage())}`,'_blank','noopener');
}
function callbackAnalystNames(activeOnly){
  return (S.callbackAnalysts||[]).map(a=>typeof a==='string'?{name:a,active:true}:a).filter(a=>a&&a.name&&(!activeOnly||a.active!==false));
}
function callbackIsFinalized(row){
  return callbackSituationLabel(row)==='Cliente com fornecimento';
}
function callbackAnalystWorkload(rows){
  const analysts=callbackAnalystNames(false);
  const map=new Map(analysts.map(a=>[a.name,{name:a.name,active:a.active!==false,total:0,supply:0,noSupply:0,pendingContact:0,treatedPct:0}]));
  for(const row of rows||[]){
    const name=S.callbackAssignments[row.__callbackKey]||'';
    if(!name)continue;
    if(!map.has(name))map.set(name,{name,active:false,total:0,supply:0,noSupply:0,pendingContact:0,treatedPct:0});
    const item=map.get(name);item.total++;
    const situation=callbackSituationLabel(row);
    if(situation==='Cliente com fornecimento')item.supply++;
    else if(situation==='Cliente sem fornecimento')item.noSupply++;
    else item.pendingContact++;
  }
  for(const item of map.values())item.treatedPct=item.total?(item.supply+item.noSupply)/item.total*100:0;
  return [...map.values()].sort((a,b)=>b.total-a.total||b.treatedPct-a.treatedPct||a.name.localeCompare(b.name,'pt-BR'));
}
function redistributeInactiveCallbackAssignments(){
  const active=callbackAnalystNames(true);
  if(!active.length)return 0;
  const activeNames=new Set(active.map(a=>a.name));
  const loads=new Map(active.map(a=>[a.name,0]));
  for(const row of S.callbackBase){
    if(!callbackQueueEligible(row))continue;
    const assigned=S.callbackAssignments[row.__callbackKey]||'';
    if(activeNames.has(assigned)&&!callbackIsFinalized(row))loads.set(assigned,loads.get(assigned)+1);
  }
  const orphaned=S.callbackBase.filter(row=>{
    if(!callbackQueueEligible(row))return false;
    const assigned=S.callbackAssignments[row.__callbackKey]||'';
    return assigned&&!activeNames.has(assigned)&&!callbackIsFinalized(row);
  });
  for(const row of orphaned){
    const target=[...loads.entries()].sort((a,b)=>a[1]-b[1]||a[0].localeCompare(b[0],'pt-BR'))[0];
    S.callbackAssignments[row.__callbackKey]=target[0];
    loads.set(target[0],target[1]+1);
  }
  if(orphaned.length)S.callbackLastDistribution=new Date();
  return orphaned.length;
}
function callbackOpenLoadByAnalyst(analysts){
  const loads=new Map((analysts||[]).map(a=>[a.name,{name:a.name,open:0,completedToday:0,totalAssigned:0}]));
  const today=callbackLocalDateKey(new Date());
  for(const row of S.callbackBase){
    if(!callbackQueueEligible(row))continue;
    const name=S.callbackAssignments[row.__callbackKey]||'';
    if(!loads.has(name))continue;
    const item=loads.get(name);item.totalAssigned++;
    if(!callbackIsFinalized(row))item.open++;
    const latest=callbackHistory(row)[0]||null;
    if(latest&&latest.situation==='Cliente com fornecimento'&&callbackLocalDateKey(latest.date)===today)item.completedToday++;
  }
  return loads;
}
function callbackSmartTarget(loads){
  return [...loads.values()].sort((a,b)=>a.open-b.open||b.completedToday-a.completedToday||a.totalAssigned-b.totalAssigned||a.name.localeCompare(b.name,'pt-BR'))[0]||null;
}
function distributeCallbackQueue(){
  const analysts=callbackAnalystNames(true);
  if(!analysts.length){openCallbackAnalystManager();return}
  const redistributed=redistributeInactiveCallbackAssignments();
  const loads=callbackOpenLoadByAnalyst(analysts);
  const candidates=S.callbackBase.filter(r=>callbackQueueEligible(r)&&!S.callbackAssignments[r.__callbackKey]&&!callbackIsFinalized(r));
  for(const row of candidates){
    const target=callbackSmartTarget(loads);if(!target)break;
    S.callbackAssignments[row.__callbackKey]=target.name;target.open++;target.totalAssigned++;
  }
  S.callbackLastDistribution=new Date();
  S.callbackVersion++;salvarCallbackOperacaoLocal();renderCallbackContingencia();
  callbackToast(`${fmtNum(candidates.length)} nova(s) e ${fmtNum(redistributed)} redistribuída(s). Priorizada a menor carteira aberta.`);
}

function redistributeCallbackQueueUntouched(){
  const analysts=callbackAnalystNames(true);
  if(!analysts.length){openCallbackAnalystManager();return}

  // Redistribui SOMENTE incidências elegíveis que ainda não possuem
  // nenhum registro de contato/histórico. Casos já trabalhados permanecem
  // com o analista atual para preservar continuidade e histórico.
  const candidates=S.callbackBase.filter(row=>
    callbackQueueEligible(row) &&
    callbackHistory(row).length===0 &&
    !callbackIsFinalized(row)
  );

  if(!candidates.length){
    callbackToast('Não há incidências sem registro para redistribuir.');
    return;
  }

  // Distribuição do zero, equilibrada apenas sobre o universo sem registro.
  // Ordena os nomes para manter comportamento determinístico entre execuções.
  const ativos=[...analysts]
    .map(a=>a.name)
    .sort((a,b)=>a.localeCompare(b,'pt-BR'));

  // Carga já existente: casos com registro, ainda abertos, que ficam com o
  // analista atual. Assim o total aberto de cada analista fica equilibrado.
  const candidatoKeys=new Set(candidates.map(r=>r.__callbackKey));
  const cargas=new Map(ativos.map(n=>[n,0]));
  for(const row of S.callbackBase){
    if(!callbackQueueEligible(row)||candidatoKeys.has(row.__callbackKey)||callbackIsFinalized(row))continue;
    const nome=S.callbackAssignments[row.__callbackKey]||'';
    if(cargas.has(nome))cargas.set(nome,cargas.get(nome)+1);
  }

  candidates
    .sort((a,b)=>{
      const da=parseDateVal(a.__data)?.getTime()||0;
      const db=parseDateVal(b.__data)?.getTime()||0;
      return da-db || String(a.__callbackKey).localeCompare(String(b.__callbackKey));
    })
    .forEach(row=>{
      // Entrega cada incidência a quem está com a menor carteira aberta,
      // contando os casos já trabalhados que continuam com o analista.
      const alvo=ativos.slice().sort((a,b)=>cargas.get(a)-cargas.get(b)||a.localeCompare(b,'pt-BR'))[0];
      S.callbackAssignments[row.__callbackKey]=alvo;
      cargas.set(alvo,cargas.get(alvo)+1);
    });

  S.callbackLastDistribution=new Date();
  S.callbackVersion++;
  salvarCallbackOperacaoLocal();
  renderCallbackContingencia();
  callbackToast(`${fmtNum(candidates.length)} incidência(s) sem registro redistribuída(s) entre ${fmtNum(ativos.length)} analista(s), equilibrando a carteira aberta.`);
}
function callbackFilterOptions(values,current,emptyLabel){
  return `<option value="">${emptyLabel}</option>${values.map(v=>`<option value="${esc(v)}" ${String(current)===String(v)?'selected':''}>${esc(v)}</option>`).join('')}`;
}
function callbackSupplyRowsToday(){
  const today=callbackLocalDateKey(new Date()),rows=[];
  const keys=new Set([...Object.keys(S.callbackHistoryBase||{}),...Object.keys(S.callbackContacts||{})]);
  for(const key of keys){
    const contacts=(S.callbackContacts[key]||[]).slice().sort((a,b)=>(parseDateVal(b.date)||0)-(parseDateVal(a.date)||0));
    const latest=contacts[0]||null;
    if(!latest||latest.situation!=='Cliente com fornecimento'||callbackLocalDateKey(latest.date)!==today)continue;
    const active=S.callbackBase.find(r=>r.__callbackKey===key);
    const historical=S.callbackHistoryBase[key]&&S.callbackHistoryBase[key].row;
    const row=active||historical;if(row)rows.push({...row,__callbackKey:key});
  }
  return rows.sort((a,b)=>(parseDateVal((S.callbackContacts[b.__callbackKey]||[]).slice().sort((x,y)=>(parseDateVal(y.date)||0)-(parseDateVal(x.date)||0))[0]?.date)||0)-(parseDateVal((S.callbackContacts[a.__callbackKey]||[]).slice().sort((x,y)=>(parseDateVal(y.date)||0)-(parseDateVal(x.date)||0))[0]?.date)||0));
}
function callbackSubnav(view){
  const historyCount=Object.keys(S.callbackHistoryBase||{}).length;
  return `<nav class="cb-subtabs" aria-label="Áreas do Callback Contingência">
    <button class="cb-subtab ${view==='active'?'active':''}" data-callback-view="active">Carteira Ativa</button>
    <button class="cb-subtab ${view==='diagnostic'?'active':''}" data-callback-view="diagnostic">Diagnóstico da Contingência</button>
    <span class="cb-history-badge">● Histórico permanente · ${fmtNum(historyCount)} incidência(s)</span>
  </nav>`;
}
function wireCallbackSubnav(){
  document.querySelectorAll('[data-callback-view]').forEach(button=>button.onclick=()=>{
    closeCallbackRegisterDrawer();S.callbackView=button.dataset.callbackView||'active';
    S.callbackVersion++;renderCallbackContingencia();
  });
}

function exportCallbackManualSnapshot(){
  const rows=[];
  const keys=new Set([...Object.keys(S.callbackHistoryBase||{}),...Object.keys(S.callbackContacts||{}),...Object.keys(S.callbackAssignments||{})]);
  for(const key of keys){
    const history=S.callbackHistoryBase[key]||{};
    const row=(S.callbackBase.find(r=>r.__callbackKey===key)||history.row||{});
    const contacts=(S.callbackContacts[key]||[]).slice().sort((a,b)=>(parseDateVal(b.date)||0)-(parseDateVal(a.date)||0));
    const latest=contacts[0]||null;
    if(!latest&&!S.callbackAssignments[key])continue;
    rows.push({
      'Chave_Incidencia':key,
      'Número':row[COLCB.numero]||key,
      'Analista':S.callbackAssignments[key]||latest?.analyst||'',
      'Cliente Atendeu':latest?.answered||'',
      'Tipo de Contato':latest?.contactType||'',
      'Situação do Cliente':latest?.situation||'',
      'Comentário':latest?.notes||'',
      'Data do Último Contato':latest?parseDateVal(latest.date):'',
      'Quantidade de Tentativas':contacts.length,
      'Exportado em':new Date()
    });
  }
  if(!rows.length){alert('Ainda não existem apontamentos manuais para exportar.');return}
  exportRowsXlsx(rows,'retorno_callback_atual.xlsx','Apontamentos');
  callbackToast(`${fmtNum(rows.length)} apontamento(s) exportado(s).`);
}

function renderCallbackSupply(el){
  const rows=callbackSupplyRowsToday(),analysts=callbackAnalystNames(false),f=S.callbackFilters;
  const filtered=rows.filter(row=>{
    if(!callbackQueueEligible(row))return false;
    if(f.analyst&&(S.callbackAssignments[row.__callbackKey]||'')!==f.analyst)return false;
    if(f.search){const q=String(f.search).toLowerCase(),hay=[row[COLCB.numero],row.__client,row.__clientName,...callbackValidPhones(row).map(p=>p.digits)].join(' ').toLowerCase();if(!hay.includes(q))return false}
    return true;
  });
  const tableRows=filtered.map(row=>callbackQueueRowHtml(row,null)).join('');
  el.innerHTML=`<div class="cb">${callbackSubnav('supply')}
    <div class="cb-head"><div class="copy"><h2>Com Fornecimento</h2><p>Casos tratados hoje com confirmação de fornecimento normalizado</p></div></div>
    <div class="cb-filterbar">
      <div class="cb-filter"><label>ANALISTA</label><select id="cbFilterAnalyst">${callbackFilterOptions(analysts.map(a=>a.name),f.analyst,'Todos os analistas')}</select></div>
      <div class="cb-filter"><label>BUSCA</label><input id="cbFilterSearch" value="${esc(f.search)}" placeholder="Incidência, cliente ou telefone..."></div>
      <button class="cb-btn danger" id="cbClearFilters">Limpar filtros</button>
    </div>
    <div class="cb-kpis">${callbackKpi('COM FORNECIMENTO HOJE',fmtNum(filtered.length),`${fmtNum(rows.length)} no total do dia`,'#00a86b','green')}</div>
    <section class="cb-card"><div class="cb-card-head"><div class="copy"><h3>Casos normalizados no dia</h3><p>Último registro do dia classificado como Cliente com fornecimento</p></div><span class="cb-status">${fmtNum(filtered.length)} registro(s)</span></div>
      <div class="cb-table-wrap"><table class="cb-table"><thead><tr><th>PRIO.</th><th>INCIDÊNCIA / CLIENTE</th><th>DATA</th><th>ATIVO</th><th>TENSÃO</th><th>CLI AF ATUAL</th><th>Nº AVISOS</th><th>TELEFONES VINCULADOS</th><th>TENT.</th><th>ÚLTIMO STATUS</th><th>ANALISTA</th><th>AÇÃO</th></tr></thead><tbody>${tableRows||`<tr><td colspan="12" class="cb-table-empty">Nenhum caso com fornecimento registrado hoje.</td></tr>`}</tbody></table></div>
    </section></div>`;
  wireCallbackEvents();
}
function renderCallbackContingencia(){
  const el=document.getElementById('panel-callbackContingencia');if(!el)return;
  const subtitle=document.getElementById('pageSubtitle');if(subtitle)subtitle.textContent=S.callbackView==='diagnostic'?'Diagnóstico gerencial, histórico permanente e efetividade da contingência':'Carteira Ativa operacional para confirmação do fornecimento';
  if(S.callbackView==='diagnostic'){renderCallbackDiagnostic(el);return}
  if(!S.callbackBase.length){
    el.innerHTML=`<div class="cb">${callbackSubnav('active')}<div class="cb-head"><div class="copy"><h2>Callback Contingência</h2><p>Carteira Ativa operacional</p></div><div class="cb-actions"><button class="cb-btn primary" id="cbReloadEmpty">↻ Atualizar base</button></div></div><div class="card" style="padding:55px;text-align:center"><h3>Nenhuma incidência ativa na fotografia atual</h3><p style="color:var(--ink-faint)">A carteira é carregada automaticamente pela automação integrada. Incidências ausentes na nova fotografia deixam a Carteira Ativa, mas contatos, analistas, atribuições e histórico permanecem preservados.</p><button class="cb-btn primary" id="cbReloadEmpty2" style="margin-top:14px">Atualizar agora</button></div></div>`;
    wireCallbackSubnav();
    ['cbReloadEmpty','cbReloadEmpty2'].forEach(id=>{
      const botao=document.getElementById(id);
      if(botao)botao.onclick=()=>carregarBaseLocalhost(true);
    });
    return;
  }
  const rows=getFilteredCallback(),metrics=callbackMetrics(rows),f=S.callbackFilters;
  const callbackTableView=S.callbackTableView==='supply'?'supply':'queue';
  const supplyRows=callbackSupplyRowsToday().filter(row=>{
    if(!callbackQueueEligible(row))return false;
    if(f.analyst&&(S.callbackAssignments[row.__callbackKey]||'')!==f.analyst)return false;
    if(f.search){const q=String(f.search).toLowerCase(),hay=[row[COLCB.numero],row.__client,row.__clientName,...callbackValidPhones(row).map(p=>p.digits)].join(' ').toLowerCase();if(!hay.includes(q))return false}
    return true;
  });
  const displayRows=callbackTableView==='supply'?supplyRows:rows;
  if(S.callbackSelectedKey&&!displayRows.some(r=>r.__callbackKey===S.callbackSelectedKey))S.callbackSelectedKey=null;
  const selected=displayRows.find(r=>r.__callbackKey===S.callbackSelectedKey)||null;
  const analysts=callbackAnalystNames(false),activeAnalysts=callbackAnalystNames(true);
  const eligibleRows=S.callbackBase.filter(callbackQueueEligible),overall=callbackMetrics(eligibleRows);
  const pageSize=Math.max(20,Number(S.callbackPageSize)||20);
  const totalPages=Math.max(1,Math.ceil(displayRows.length/pageSize));
  S.callbackPage=Math.min(Math.max(1,Number(S.callbackPage)||1),totalPages);
  const pageStart=(S.callbackPage-1)*pageSize,pageEnd=Math.min(displayRows.length,pageStart+pageSize);
  const pageRows=displayRows.slice(pageStart,pageEnd);
  const tableRows=pageRows.map(row=>callbackQueueRowHtml(row,selected)).join('');
  const distributionAverage=activeAnalysts.length?Math.ceil(overall.pending/activeAnalysts.length):0;
  const lastDistribution=S.callbackLastDistribution?fmtDateTime(parseDateVal(S.callbackLastDistribution)):'Ainda não realizada';
  el.innerHTML=`<div class="cb">
    ${callbackSubnav('active')}
    <div class="cb-head"><div class="copy"><h2>Callback Contingência</h2><p>Central operacional de contato · fila com todas as incidências BT ativas</p></div><div class="cb-actions"><button class="cb-btn" id="cbReload">↻ Atualizar base</button><button class="cb-btn" id="cbManage">Gerenciar analistas</button><button class="cb-btn" id="cbExport">Exportar fila</button></div></div>
    <section class="cb-portfolio">
      <div class="cb-portfolio-title"><small>CARTEIRA ATUAL</small><h3>Distribuição por carga aberta</h3><span class="cb-auto-badge">● Balanceamento dinâmico ativo</span></div>
      <div class="cb-portfolio-metric"><small>PENDENTES</small><b>${fmtNum(overall.pending)}</b><span>incidências abertas</span></div>
      <div class="cb-portfolio-metric"><small>DISTRIBUÍDAS</small><b>${fmtNum(overall.distributed)}</b><span>${eligibleRows.length?fmtPct(overall.distributed/eligibleRows.length*100):'0,0%'} da carteira contatável</span></div>
      <div class="cb-portfolio-metric"><small>ANALISTAS ATIVOS</small><b>${fmtNum(activeAnalysts.length)}</b><span>aptos a receber casos</span></div>
      <div class="cb-portfolio-metric"><small>INCIDÊNCIAS POR ANALISTA</small><b>${fmtNum(distributionAverage)}</b><span>média dos casos abertos</span></div>
      <div class="cb-portfolio-metric"><small>ÚLTIMA DISTRIBUIÇÃO</small><b style="font-size:12px">${esc(lastDistribution)}</b><span>registro persistido</span></div>
      <div class="cb-portfolio-action" style="display:flex;gap:8px;flex-wrap:wrap">
  <button class="cb-btn primary" id="cbDistribute">Distribuir carteira</button>
  <button class="cb-btn" id="cbRedistribute">Redistribuir sem registro</button>
</div>
      <div class="cb-portfolio-note"><b>Distribuir carteira:</b> envia apenas incidências ainda sem atribuição. <b>Redistribuir sem registro:</b> refaz a divisão das incidências elegíveis sem registro de contato, completando a carteira de quem tem menos casos abertos. Os casos já trabalhados continuam com o analista atual.</div>
    </section>
    <div class="cb-filterbar">
      <div class="cb-filter"><label>ANALISTA</label><select id="cbFilterAnalyst">${callbackFilterOptions(analysts.map(a=>a.name),f.analyst,'Todos os analistas')}</select></div>
      <div class="cb-filter"><label>SITUAÇÃO</label><select id="cbFilterSituation"><option value="all">Todas as situações</option><option value="pending" ${f.situation==='pending'?'selected':''}>Pendentes / abertas</option><option ${f.situation==='Cliente com fornecimento'?'selected':''}>Cliente com fornecimento</option><option ${f.situation==='Cliente sem fornecimento'?'selected':''}>Cliente sem fornecimento</option><option ${f.situation==='Informação inconclusiva'?'selected':''}>Informação inconclusiva</option><option ${f.situation==='Solicita retorno'?'selected':''}>Solicita retorno</option><option ${f.situation==='Outros'?'selected':''}>Outros</option><option ${f.situation==='Cliente não atendeu'?'selected':''}>Cliente não atendeu</option></select></div>
      <div class="cb-filter"><label>DURAÇÃO ATIVA</label><select id="cbFilterDuration"><option value="">Todas</option><option value="2" ${f.duration==='2'?'selected':''}>Até 2 horas</option><option value="2-4" ${f.duration==='2-4'?'selected':''}>2 a 4 horas</option><option value="4-8" ${f.duration==='4-8'?'selected':''}>4 a 8 horas</option><option value="8-24" ${f.duration==='8-24'?'selected':''}>8 a 24 horas</option><option value="24+" ${f.duration==='24+'?'selected':''}>Acima de 24 horas</option></select></div>
      <div class="cb-filter"><label>Nº AVISOS</label><select id="cbFilterAvisos"><option value="">0 e 1</option><option value="0" ${f.avisos==='0'?'selected':''}>0</option><option value="1" ${f.avisos==='1'?'selected':''}>1</option></select></div>
      <div class="cb-filter"><label>BUSCA</label><input id="cbFilterSearch" value="${esc(f.search)}" placeholder="Incidência, cliente ou telefone..."></div>
      <button class="cb-btn danger" id="cbClearFilters">Limpar filtros</button>
    </div>
    <div class="cb-kpis">
      ${callbackKpi('TOTAL DE INCIDÊNCIAS DISTRIBUÍDAS',metrics.distributed,rows.length?fmtPct(metrics.distributed/rows.length*100)+' da seleção':'0,0% da seleção','#0ca5df')}
      ${callbackKpi('INCIDÊNCIAS PENDENTES',metrics.pending,'ainda não normalizadas','#007e5b')}
      ${callbackKpi('CLIENTES COM FORNECIMENTO',metrics.supply,'normalizados','#00a86b','green')}
      ${callbackKpi('CLIENTES SEM FORNECIMENTO',metrics.noSupply,'prioridade operacional','#d33b3b','red')}
      ${callbackKpi('PENDENTE DE CONTATO',metrics.pendingContact,'sem conclusão da tratativa','#da6f18','orange')}
      ${callbackKpi('CARTEIRA TRATADA',fmtPct(metrics.treatedPct),f.analyst?`analista: ${esc(f.analyst)}`:'visão consolidada','#00a86b','green')}
      ${callbackKpi('TAXA DE SUCESSO',fmtPct(metrics.supplySuccessPct),'com fornecimento entre tratativas concluídas','#00a86b','green')}
    </div>
    <div class="cb-main queue-only">
      <section class="cb-card"><div class="cb-card-head"><div class="copy"><h3>Fila de Callback</h3><p>${callbackTableView==='supply'?'Casos do dia com fornecimento confirmado':'Todas as BT ativas · rolagem vertical, paginação e carregamento progressivo'}</p></div><span class="cb-status">${fmtNum(displayRows.length)} registro(s)</span></div>
        <div class="cb-table-inner-tabs">
          <button class="cb-table-inner-tab ${callbackTableView==='queue'?'active':''}" data-callback-table-view="queue">Fila de Callback <b>${fmtNum(rows.length)}</b></button>
          <button class="cb-table-inner-tab ${callbackTableView==='supply'?'active':''}" data-callback-table-view="supply">Com Fornecimento <b>${fmtNum(supplyRows.length)}</b></button>
        </div>
        <div class="cb-table-wrap"><table class="cb-table"><thead><tr><th>PRIO.</th><th>INCIDÊNCIA / CLIENTE</th><th>DATA</th><th>ATIVO</th><th>TENSÃO</th><th>CLI AF ATUAL</th><th>Nº AVISOS</th><th>TELEFONES VINCULADOS</th><th>TENT.</th><th>ÚLTIMO STATUS</th><th>ANALISTA</th><th>AÇÃO</th></tr></thead><tbody>${tableRows||`<tr><td colspan="12" class="cb-table-empty">${callbackTableView==='supply'?'Nenhum caso com fornecimento registrado hoje.':'Nenhum registro atende aos filtros selecionados.'}</td></tr>`}</tbody></table></div>
        <div class="cb-pagination"><span>Exibindo ${displayRows.length?pageStart+1:0}–${pageEnd} de ${fmtNum(displayRows.length)} registros</span><div class="cb-pagination-actions"><button class="cb-btn" id="cbPagePrev" ${S.callbackPage<=1?'disabled':''}>Anterior</button><span class="cb-btn current">Página ${S.callbackPage} de ${totalPages}</span><button class="cb-btn" id="cbPageNext" ${S.callbackPage>=totalPages?'disabled':''}>Próxima</button><button class="cb-btn" id="cbLoadMore" ${pageSize>=displayRows.length?'disabled':''}>Carregar +20</button></div></div>
      </section>
    </div>
    ${renderCallbackBottom(rows)}
  </div>`;
  wireCallbackEvents();
}
function callbackKpi(label,value,detail,accent,cls){
  return `<div class="cb-kpi ${cls||''}" style="--accent:${accent}"><small>${label}</small><b>${value}</b><span>${detail||''}</span></div>`;
}
function callbackQueueRowHtml(row,selected){
  const key=row.__callbackKey,history=callbackHistory(row),latest=history[0]||null,priority=callbackPriority(row),phones=callbackValidPhones(row);
  const phoneHtml=`<div class="cb-phone-list">${phones.map((phone,index)=>`<div class="cb-phone-item"><small>TELEFONE ${index+1}</small><button class="cb-phone" data-cb-wa="${esc(key)}" data-phone="${index}">📱 ${esc(callbackPhoneDisplay(phone))}</button><button class="cb-copy" data-cb-copy-phone="${esc(key)}" data-phone="${index}" title="Copiar telefone">⧉</button></div>`).join('')}</div>`;
  const assignment=S.callbackAssignments[key]||'Não distribuída',status=callbackSituationLabel(row);
  return `<tr data-cb-row="${esc(key)}" class="${selected&&selected.__callbackKey===key?'selected':''}">
    <td><span class="cb-prio ${priority.toLowerCase()}">${priority}</span></td>
    <td class="left"><span class="cb-inc">${esc(row[COLCB.numero]||'—')}</span><span class="cb-client">Cliente ${esc(row.__client||'não vinculado')}${row.__clientName?` · ${esc(row.__clientName)}`:''}</span></td>
    <td>${fmtDateTime(row.__data)}</td><td><b>${callbackDurationLabel(row.__durationMinutes)}</b></td>
    <td><span class="cb-tension ${row.__tension==='MT'?'mt':''}">${esc(row.__tension)}</span></td>
    <td><b>${fmtNum(row.__cliAfAtual||0)}</b></td><td><b>${fmtNum(row.__avisos)}</b></td>
    <td>${phoneHtml}</td><td><b>${history.length}</b></td>
    <td><span class="cb-status ${callbackSituationClass(status)}">${esc(status)}</span></td><td>${esc(assignment)}</td>
    <td><button class="cb-btn primary" data-cb-open="${esc(key)}">Registrar</button></td></tr>`;
}
function callbackDetailHasValue(value){
  return value!=null&&String(value).trim()!=='';
}
function callbackDetailValue(value){
  if(value instanceof Date)return fmtDateTime(value);
  if(Array.isArray(value))return value.map(v=>String(v)).join(' · ');
  if(typeof value==='object'&&value!==null)return JSON.stringify(value);
  return String(value==null?'—':value);
}
function callbackDetailPairs(source){
  const out=[],seen=new Set();
  for(const [header,value] of Object.entries(source||{})){
    if(header.startsWith('__')||!callbackDetailHasValue(value))continue;
    const normalized=normalizeHeaderKey(header);
    if(seen.has(normalized))continue;
    seen.add(normalized);
    out.push([header,callbackDetailValue(value)]);
  }
  return out;
}
function callbackAggregateAvisoPairs(rows){
  const fields=new Map(),labels=new Map();
  for(const row of rows||[]){
    for(const [header,value] of callbackDetailPairs(row)){
      const key=normalizeHeaderKey(header);
      if(!fields.has(key))fields.set(key,new Set());
      labels.set(key,header);
      fields.get(key).add(value);
    }
  }
  return [...fields.entries()].map(([key,values])=>[labels.get(key),[...values].join(' | ')]);
}
function callbackDetailGrid(pairs,emptyText){
  return pairs.length?`<div class="cb-detail-grid">${pairs.map(([key,value])=>`<div class="cb-detail-field"><small>${esc(key)}</small><b>${esc(value)}</b></div>`).join('')}</div>`:`<div class="cb-table-empty">${esc(emptyText||'Nenhuma informação disponível.')}</div>`;
}
function callbackSelectForRegister(key){
  document.getElementById('modalBg').classList.remove('show');
  openCallbackRegisterDrawer(key);
}
function closeCallbackRegisterDrawer(){
  document.getElementById('cbDrawerOverlay')?.remove();
  document.body.classList.remove('cb-drawer-open');
}
function openCallbackRegisterDrawer(key){
  const row=S.callbackBase.find(r=>r.__callbackKey===key);if(!row)return;
  closeCallbackRegisterDrawer();
  S.callbackSelectedKey=key;
  const overlay=document.createElement('div');
  overlay.id='cbDrawerOverlay';
  overlay.className='cb-drawer-overlay';
  overlay.innerHTML=`<div class="cb-drawer" role="dialog" aria-modal="true" aria-label="Registrar contato">${renderCallbackRegister(row)}</div>`;
  document.body.appendChild(overlay);
  document.body.classList.add('cb-drawer-open');
  overlay.addEventListener('click',event=>{if(event.target===overlay)closeCallbackRegisterDrawer()});
  wireCallbackRegisterEvents();
}
function openCallbackDetail(key){
  const row=S.callbackBase.find(r=>r.__callbackKey===key);if(!row)return;
  const history=callbackHistory(row),phones=callbackValidPhones(row),avisosRows=row.__avisosRows||[];
  const assignment=S.callbackAssignments[key]||'Não distribuída',latest=history[0]||null;
  const conh=callbackAvisoValue(row,['ConH','COMH','ComH'])||'—';
  const modalPairs=callbackDetailPairs(row);
  const avisoPairs=callbackAggregateAvisoPairs(avisosRows);
  const phoneHtml=phones.length?phones.map((phone,index)=>`<div class="cb-detail-phone"><div><small>${esc(phone.label)}</small><b>${esc(callbackPhoneDisplay(phone))}</b></div><button class="wa" data-cb-detail-wa="${esc(key)}" data-phone="${index}">WhatsApp</button><button class="copy-phone" data-cb-detail-copy="${esc(key)}" data-phone="${index}">Copiar</button></div>`).join(''):'<span class="muted">Nenhum telefone localizado na extracao_avisos_geonline.</span>';
  const historyHtml=history.length?`<table class="cb-detail-history"><thead><tr><th>Data e hora</th><th>Analista</th><th>Tipo de contato</th><th>Atendeu?</th><th>Resultado</th><th>Observações</th></tr></thead><tbody>${history.map(item=>`<tr><td>${fmtDateTime(parseDateVal(item.date))}</td><td>${esc(item.analyst||'—')}</td><td>${esc(item.contactType||'—')}</td><td>${esc(item.answered||'—')}</td><td>${esc(item.situation||'—')}</td><td>${esc(item.notes||'—')}</td></tr>`).join('')}</tbody></table>`:'<div class="cb-table-empty">Nenhum contato registrado para esta incidência.</div>';
  document.getElementById('modalTitle').textContent=`Incidência ${row[COLCB.numero]||'—'} — visão 360°`;
  document.getElementById('modalBody').innerHTML=`
    <div class="cb-detail-summary">
      <div class="cb-detail-kpi"><small>NÚMERO DO CLIENTE</small><b>${esc(row.__client||'Não vinculado')}</b></div>
      <div class="cb-detail-kpi"><small>NOME DO CLIENTE</small><b>${esc(row.__clientName||'Não informado')}</b></div>
      <div class="cb-detail-kpi"><small>DATA DE ABERTURA</small><b>${fmtDateTime(row.__data)}</b></div>
      <div class="cb-detail-kpi"><small>DURAÇÃO ATIVA</small><b>${callbackDurationLabel(row.__durationMinutes)}</b></div>
      <div class="cb-detail-kpi"><small>STATUS OPERACIONAL</small><b>${esc(row[COLCB.statusExecucao]||row[COLCB.estado]||'—')}</b></div>
      <div class="cb-detail-kpi"><small>CONTATOS REALIZADOS</small><b>${fmtNum(history.length)}</b></div>
    </div>
    <section class="cb-detail-section"><h4>Dados operacionais — Tabela Incidência Modal</h4>
      <div class="cb-detail-summary" style="padding:10px 10px 0;margin:0">
        <div class="cb-detail-kpi"><small>CLI AF ATUAL</small><b>${fmtNum(row.__cliAfAtual)}</b></div>
        <div class="cb-detail-kpi"><small>Nº AVISOS</small><b>${fmtNum(row.__avisos)}</b></div>
        <div class="cb-detail-kpi"><small>NÍVEL DE TENSÃO</small><b>${esc(row.__tension)}</b></div>
        <div class="cb-detail-kpi"><small>PONTO ELÉTRICO</small><b>${esc(row[COLCB.pontoEletrico]||'—')}</b></div>
        <div class="cb-detail-kpi"><small>CONH / COMH</small><b>${esc(conh)}</b></div>
        <div class="cb-detail-kpi"><small>ANALISTA RESPONSÁVEL</small><b>${esc(assignment)}</b></div>
      </div>
      ${callbackDetailGrid(modalPairs,'Nenhum campo operacional disponível.')}
    </section>
    <section class="cb-detail-section"><h4>Cliente e informações cadastrais — extracao_avisos_geonline</h4>
      <div class="cb-detail-contact"><div class="cb-detail-contact-head"><div class="copy"><b>${fmtNum(avisosRows.length)} registro(s) vinculado(s) pela coluna Número</b><span>Telefones consolidados e sem duplicidade</span></div></div><div class="cb-detail-phone-list">${phoneHtml}</div></div>
      ${callbackDetailGrid(avisoPairs,'Nenhum registro correspondente foi encontrado na extracao_avisos_geonline.')}
    </section>
    <section class="cb-detail-section"><h4>Histórico de contatos e registros do analista</h4>${historyHtml}</section>
    <div class="cb-detail-actions"><button class="cb-btn" onclick="document.getElementById('modalBg').classList.remove('show')">Fechar</button><button class="cb-btn primary" id="cbDetailRegister">Registrar contato</button></div>`;
  document.getElementById('modalBox').classList.add('wide');
  document.getElementById('modalBg').classList.add('show');
  document.querySelectorAll('[data-cb-detail-wa]').forEach(button=>button.onclick=()=>openCallbackWhatsApp(button.dataset.cbDetailWa,button.dataset.phone));
  document.querySelectorAll('[data-cb-detail-copy]').forEach(button=>button.onclick=()=>{const current=S.callbackBase.find(r=>r.__callbackKey===button.dataset.cbDetailCopy),phone=current&&callbackValidPhones(current)[Number(button.dataset.phone)||0];if(phone)copyCallbackText(phone.digits)});
  document.getElementById('cbDetailRegister').onclick=()=>callbackSelectForRegister(key);
}
function renderCallbackRegister(row){
  if(!row)return `<aside class="cb-card cb-register"><h3>Registrar contato</h3><div class="cb-table-empty">Selecione uma incidência na fila.</div></aside>`;
  const key=row.__callbackKey,phones=callbackValidPhones(row),latest=callbackLatest(row),assignment=S.callbackAssignments[key]||'',history=callbackHistory(row);
  const phoneCards=phones.length?phones.map((p,i)=>`<div class="cb-phone-card"><div><small>${esc(p.label)}</small><b>${esc(callbackPhoneDisplay(p))}</b></div><button class="cb-wa" data-cb-wa="${esc(key)}" data-phone="${i}">WA</button><button class="cb-phone-copy" data-cb-copy-phone="${esc(key)}" data-phone="${i}">⧉</button></div>`).join(''):`<div class="cb-phone-card" style="grid-column:1/-1"><div><small>Telefones</small><b>Não localizados nas bases vinculadas</b></div></div>`;
  const situation=latest&&latest.situation?latest.situation:'';
  const showSituation=latest&&latest.answered==='Sim';
  const operational=`Inc. ${row[COLCB.numero]||'—'} - Cliente ${row.__client||'não vinculado'} com fornecimento normalizado.`;
  return `<aside class="cb-card cb-register"><button class="close" type="button" title="Fechar">×</button><h3>Registrar contato</h3>
    <div class="cb-selected"><div class="copy"><small>INCIDÊNCIA SELECIONADA</small><b>${esc(row[COLCB.numero]||'—')} <span class="muted" style="font-size:9px">Cliente ${esc(row.__client||'não vinculado')}${row.__clientName?` · ${esc(row.__clientName)}`:''}</span></b></div><span class="cb-active">ATIVA HÁ ${callbackDurationLabel(row.__durationMinutes)}</span></div>
    <div class="cb-context"><div><small>DATA</small><b>${fmtDateTime(row.__data)}</b></div><div><small>TENSÃO</small><b>${esc(row.__tension)}</b></div><div><small>CLI AF ATUAL</small><b>${fmtNum(row.__cliAfAtual)}</b></div><div><small>Nº AVISOS</small><b>${fmtNum(row.__avisos)}</b></div></div>
    <div class="cb-section">TELEFONES DO CLIENTE</div><div class="cb-phone-grid">${phoneCards}</div>
    <div class="cb-form-row" style="margin-top:8px"><div class="cb-field"><label>CLIENTE ATENDEU?</label><div class="cb-choice" id="cbAnswered"><button type="button" data-value="Sim" class="${latest&&latest.answered==='Sim'?'active':''}">Sim</button><button type="button" data-value="Não" class="${latest&&latest.answered==='Não'?'active':''}">Não</button></div></div>
    <div class="cb-field"><label>TIPO DE CONTATO</label><select id="cbContactType"><option>Mensagem WhatsApp</option><option ${latest&&latest.contactType==='Ligação WhatsApp'?'selected':''}>Ligação WhatsApp</option><option ${latest&&latest.contactType==='Ligação Telefônica'?'selected':''}>Ligação Telefônica</option></select></div></div>
    <div class="cb-field cb-situation-field ${showSituation?'':'hidden'}" id="cbSituationField" style="margin-top:7px"><label>SITUAÇÃO DO CLIENTE</label><select id="cbSituation"><option value="">Selecione</option>${['Cliente com fornecimento','Cliente sem fornecimento','Informação inconclusiva','Solicita retorno','Outros'].map(v=>`<option ${situation===v?'selected':''}>${v}</option>`).join('')}</select></div>
    <div class="cb-conditional-note" id="cbConditionalNote">${showSituation?'Como o cliente atendeu, selecione o resultado informado durante o contato.':latest&&latest.answered==='Não'?'Situação definida automaticamente como “Cliente não atendeu”.':'Selecione se o cliente atendeu. A situação será exibida somente quando a resposta for “Sim”.'}</div>
    <div class="cb-field" style="margin-top:7px"><label>ANALISTA RESPONSÁVEL</label><select id="cbResponsible">${callbackFilterOptions(callbackAnalystNames(false).map(a=>a.name),latest&&latest.analyst||assignment,'Selecione')}</select></div>
    <div class="cb-field" style="margin-top:7px"><label>OBSERVAÇÕES</label><textarea id="cbNotes" placeholder="Registre o resultado e o contexto do contato...">${esc(latest&&latest.notes||'')}</textarea></div>
    <div class="cb-operational-message" id="cbOperationalMessage" style="${situation==='Cliente com fornecimento'?'':'display:none'}"><button class="cb-btn primary" id="cbCopyOperational">Copiar</button><small>MENSAGEM OPERACIONAL GERADA</small><span>${esc(operational)}</span></div>
    <div class="cb-register-foot"><button class="cb-btn" id="cbClearContact">Limpar campos</button><button class="cb-btn primary" id="cbSaveContact">Salvar contato</button></div>
    <div class="cb-history">${history.length?history.slice(0,8).map(h=>`<div style="display:flex;align-items:center;gap:6px"><span style="flex:1"><b>${fmtDateTime(parseDateVal(h.date))}</b> · ${esc(h.analyst||'Sem responsável')} · ${esc(h.situation||'Sem situação')} · ${esc(h.contactType||'')}</span>${h.__eventoId?`<button class="cb-btn danger" style="height:24px;padding:0 8px;font-size:7px" data-cb-delete-contact="${esc(h.__eventoId)}" data-cb-delete-key="${esc(row.__callbackKey)}">Excluir</button>`:''}</div>`).join(''):'<div>Nenhum contato registrado.</div>'}</div>
  </aside>`;
}
function renderCallbackBottom(rows){
  // A Carteira por Analista representa sempre a carteira ativa COMPLETA.
  // Os filtros da tabela principal não alteram este consolidado.
  const workload=callbackAnalystWorkload(S.callbackBase);
  const workloadRows=workload.length?workload.map(item=>`<tr><td class="analyst">${esc(item.name)} ${item.active?'':'<span class="cb-status">INATIVO</span>'}</td><td class="cb-work-total">${fmtNum(item.total)}</td><td class="cb-work-done">${fmtNum(item.supply)}</td><td class="cb-work-nosupply">${fmtNum(item.noSupply)}</td><td class="cb-work-open">${fmtNum(item.pendingContact)}</td><td><span class="cb-treated-rate">${fmtPct(item.treatedPct)}</span></td></tr>`).join(''):`<tr><td colspan="6" class="cb-table-empty">Nenhuma carteira distribuída.</td></tr>`;
  return `<div class="cb-rankings single">
    <section class="cb-card cb-ranking-card">
      <div class="cb-ranking-head"><div><h3>Carteira por Analista</h3><p>Gestão da carteira, avanço das tratativas e situação informada pelos clientes</p></div><span class="cb-status">${fmtNum(workload.length)} analista(s)</span></div>
      <table class="cb-ranking-table"><thead><tr><th>Analista</th><th>Total na Carteira</th><th>Com Fornecimento</th><th>Sem Fornecimento</th><th>Pendente de Ligação</th><th>% Carteira Tratada</th></tr></thead><tbody>${workloadRows}</tbody></table>
    </section>
  </div>`;
}
function wireCallbackEvents(){
  wireCallbackSubnav();
  document.querySelectorAll('[data-callback-table-view]').forEach(button=>button.onclick=()=>{
    S.callbackTableView=button.dataset.callbackTableView||'queue';S.callbackPage=1;S.callbackSelectedKey=null;S.callbackVersion++;renderCallbackContingencia();
  });
  const bind=(id,key,event='change')=>{const e=document.getElementById(id);if(e)e.addEventListener(event,()=>{S.callbackFilters[key]=e.value;S.callbackPage=1;S.callbackVersion++;renderCallbackContingencia()})};
  bind('cbFilterAnalyst','analyst');bind('cbFilterSituation','situation');bind('cbFilterDuration','duration');bind('cbFilterAvisos','avisos');
  const search=document.getElementById('cbFilterSearch');if(search)search.addEventListener('input',callbackDebounce(()=>{S.callbackFilters.search=search.value;S.callbackPage=1;S.callbackVersion++;renderCallbackContingencia()},250));
  document.querySelectorAll('[data-cb-row]').forEach(tr=>tr.onclick=()=>openCallbackDetail(tr.dataset.cbRow));
  document.querySelectorAll('[data-cb-open]').forEach(b=>b.onclick=e=>{e.stopPropagation();openCallbackRegisterDrawer(b.dataset.cbOpen)});
  document.querySelectorAll('[data-cb-wa]').forEach(b=>b.onclick=e=>{e.stopPropagation();openCallbackWhatsApp(b.dataset.cbWa,b.dataset.phone)});
  document.querySelectorAll('[data-cb-copy-phone]').forEach(b=>b.onclick=e=>{e.stopPropagation();const row=S.callbackBase.find(r=>r.__callbackKey===b.dataset.cbCopyPhone),p=row&&callbackValidPhones(row)[Number(b.dataset.phone)||0];if(p)copyCallbackText(p.digits)});
  const clear=document.getElementById('cbClearFilters');if(clear)clear.onclick=()=>{S.callbackFilters=makeCallbackFilters();S.callbackPage=1;S.callbackPageSize=20;S.callbackVersion++;renderCallbackContingencia()};
  const reload=document.getElementById('cbReload');if(reload)reload.onclick=()=>carregarBaseLocalhost(true);
  const dist=document.getElementById('cbDistribute');if(dist)dist.onclick=distributeCallbackQueue;
  const redist=document.getElementById('cbRedistribute');if(redist)redist.onclick=redistributeCallbackQueueUntouched;
  ['cbManage','cbManageBottom'].forEach(id=>{const b=document.getElementById(id);if(b)b.onclick=openCallbackAnalystManager});
  const expManual=document.getElementById('cbExportManual');if(expManual)expManual.onclick=exportCallbackManualSnapshot;
  const exp=document.getElementById('cbExport');if(exp)exp.onclick=exportCallbackQueue;
  const pagePrev=document.getElementById('cbPagePrev');if(pagePrev)pagePrev.onclick=()=>{S.callbackPage=Math.max(1,S.callbackPage-1);S.callbackVersion++;renderCallbackContingencia()};
  const pageNext=document.getElementById('cbPageNext');if(pageNext)pageNext.onclick=()=>{S.callbackPage++;S.callbackVersion++;renderCallbackContingencia()};
  const loadMore=document.getElementById('cbLoadMore');if(loadMore)loadMore.onclick=()=>{S.callbackPageSize=(Number(S.callbackPageSize)||20)+20;S.callbackPage=1;S.callbackVersion++;renderCallbackContingencia()};
}
function wireCallbackRegisterEvents(){
  const drawer=document.getElementById('cbDrawerOverlay');if(!drawer)return;
  drawer.querySelectorAll('[data-cb-wa]').forEach(b=>b.onclick=e=>{e.stopPropagation();openCallbackWhatsApp(b.dataset.cbWa,b.dataset.phone)});
  drawer.querySelectorAll('[data-cb-copy-phone]').forEach(b=>b.onclick=e=>{e.stopPropagation();const row=S.callbackBase.find(r=>r.__callbackKey===b.dataset.cbCopyPhone),p=row&&callbackValidPhones(row)[Number(b.dataset.phone)||0];if(p)copyCallbackText(p.digits)});
  const closeRegister=drawer.querySelector('.cb-register .close');if(closeRegister)closeRegister.onclick=closeCallbackRegisterDrawer;
  const situation=document.getElementById('cbSituation');if(situation)situation.onchange=()=>{const box=document.getElementById('cbOperationalMessage');if(box)box.style.display=situation.value==='Cliente com fornecimento'?'block':'none'};
  const answered=document.getElementById('cbAnswered');
  const updateAnsweredUi=value=>{
    const field=document.getElementById('cbSituationField'),note=document.getElementById('cbConditionalNote'),situationInput=document.getElementById('cbSituation'),message=document.getElementById('cbOperationalMessage');
    const attended=value==='Sim';
    if(field)field.classList.toggle('hidden',!attended);
    if(!attended&&situationInput)situationInput.value='';
    if(message&&!attended)message.style.display='none';
    if(note)note.textContent=attended?'Como o cliente atendeu, selecione o resultado informado durante o contato.':value==='Não'?'Situação definida automaticamente como “Cliente não atendeu”.':'Selecione se o cliente atendeu. A situação será exibida somente quando a resposta for “Sim”.';
  };
  if(answered)answered.querySelectorAll('button').forEach(b=>b.onclick=()=>{answered.querySelectorAll('button').forEach(x=>x.classList.remove('active'));b.classList.add('active');updateAnsweredUi(b.dataset.value)});
  const clearContact=document.getElementById('cbClearContact');if(clearContact)clearContact.onclick=()=>{document.querySelectorAll('#cbAnswered button').forEach(x=>x.classList.remove('active'));document.getElementById('cbContactType').value='Mensagem WhatsApp';document.getElementById('cbSituation').value='';document.getElementById('cbNotes').value='';document.getElementById('cbOperationalMessage').style.display='none';updateAnsweredUi('')};
  drawer.querySelectorAll('[data-cb-delete-contact]').forEach(button=>button.onclick=event=>{
    event.stopPropagation();
    excluirCallbackContact(button.dataset.cbDeleteKey,button.dataset.cbDeleteContact);
  });
  const save=document.getElementById('cbSaveContact');if(save)save.onclick=saveCallbackContact;
  const copy=document.getElementById('cbCopyOperational');if(copy)copy.onclick=()=>{const row=S.callbackBase.find(r=>r.__callbackKey===S.callbackSelectedKey);if(row)copyCallbackText(`Inc. ${row[COLCB.numero]||'—'} - Cliente ${row.__client||'não vinculado'} com fornecimento normalizado.`)};
}

async function excluirCallbackContact(key,eventoId){
  if(!key||!eventoId)return;
  const contatos=S.callbackContacts[key]||[];
  const registro=contatos.find(item=>String(item.__eventoId||'')===String(eventoId));
  if(!registro)return;

  const descricao=[
    `Data: ${fmtDateTime(parseDateVal(registro.date))}`,
    `Analista: ${registro.analyst||'—'}`,
    `Situação: ${registro.situation||'—'}`
  ].join('\n');

  if(!confirm(`Excluir este registro de contato?\n\n${descricao}\n\nA incidência continuará na carteira.`))return;

  try{
    const result=await callbackSupabaseRpc(
      'callback_apontamento_excluir',
      {p_evento_id:String(eventoId)}
    );
    if(!result?.ok)throw new Error(result?.error||'Falha ao excluir no Supabase.');

    S.callbackContacts[key]=(S.callbackContacts[key]||[]).filter(
      item=>String(item.__eventoId||'')!==String(eventoId)
    );
    if(!S.callbackContacts[key].length)delete S.callbackContacts[key];

    callbackPendingSeen.delete(String(eventoId));
    S.callbackVersion++;
    await salvarCallbackOperacaoLocal();

    const drawerAberto=document.getElementById('cbDrawerOverlay');
    if(drawerAberto&&S.callbackSelectedKey===key){
      openCallbackRegisterDrawer(key);
    }else if(S.currentTab==='callbackContingencia'){
      renderCallbackContingencia();
    }

    callbackToast('Registro excluído com sucesso.');
  }catch(error){
    console.error(error);
    alert(`Não foi possível excluir o registro.\n\n${error.message}`);
  }
}

async function saveCallbackContact(){
  const row=S.callbackBase.find(r=>r.__callbackKey===S.callbackSelectedKey);if(!row)return;
  const pageScroll=window.scrollY,tableScroll=document.querySelector('.cb-table-wrap')?.scrollTop||0;
  const answered=document.querySelector('#cbAnswered button.active')?.dataset.value||'';
  const contactType=document.getElementById('cbContactType')?.value||'';
  const selectedSituation=document.getElementById('cbSituation')?.value||'';
  const situation=answered==='Não'?'Cliente não atendeu':selectedSituation;
  const analyst=document.getElementById('cbResponsible')?.value||S.callbackAssignments[row.__callbackKey]||'';
  const notes=document.getElementById('cbNotes')?.value.trim()||'';
  if(!answered||!analyst){alert('Informe se o cliente atendeu e o analista responsável.');return}
  if(answered==='Sim'&&!selectedSituation){alert('Selecione a situação informada pelo cliente.');return}
  const saveButton=document.getElementById('cbSaveContact');
  if(saveButton){saveButton.disabled=true;saveButton.textContent='Salvando...'}
  const sentAt=new Date();
  const payload={
    Chave_Incidencia:row.__callbackKey,
    Numero_Incidencia:row[COLCB.numero]||row.__callbackKey,
    Analista:analyst,
    Cliente_Atendeu:answered,
    Tipo_Contato:contactType,
    Situacao_Cliente:situation,
    Comentario:notes,
    Data_Ultimo_Contato:sentAt.toISOString()
  };
  try{
    const result=await callbackSupabaseRpc(
      'callback_apontamento_salvar',
      {
        p_chave_incidencia:String(payload.Chave_Incidencia||''),
        p_numero_incidencia:String(payload.Numero_Incidencia||''),
        p_analista:String(payload.Analista||''),
        p_cliente_atendeu:String(payload.Cliente_Atendeu||''),
        p_tipo_contato:String(payload.Tipo_Contato||''),
        p_situacao_cliente:String(payload.Situacao_Cliente||''),
        p_comentario:String(payload.Comentario||''),
        p_data_ultimo_contato:payload.Data_Ultimo_Contato
      }
    );
    if(!result?.ok)throw new Error(result?.error||'Falha ao salvar no Supabase.');
    if(!S.callbackContacts[row.__callbackKey])S.callbackContacts[row.__callbackKey]=[];
    S.callbackContacts[row.__callbackKey].push({date:sentAt,answered,contactType,situation,analyst,notes,__eventoId:result.evento_id||''});
    S.callbackAssignments[row.__callbackKey]=analyst;
    if(result.evento_id)callbackPendingSeen.add(result.evento_id);
    S.callbackSelectedKey=null;
    S.callbackVersion++;
    await salvarCallbackOperacaoLocal();
    closeCallbackRegisterDrawer();
    renderCallbackContingencia();
    requestAnimationFrame(()=>{window.scrollTo(0,pageScroll);const table=document.querySelector('.cb-table-wrap');if(table)table.scrollTop=tableScroll});
    await sincronizarApontamentosPendentes();
    callbackToast(`Contato salvo e confirmado no Supabase às ${sentAt.toLocaleTimeString('pt-BR')}.`);
  }catch(error){
    console.error(error);alert(`Não foi possível salvar o apontamento no servidor.\n\n${error.message}`);
  }finally{
    if(saveButton){saveButton.disabled=false;saveButton.textContent='Salvar contato'}
  }
}
function openCallbackAnalystManager(){
  const analysts=callbackAnalystNames(false);
  document.getElementById('modalTitle').textContent='Gerenciar analistas do Callback';
  document.getElementById('modalBody').innerHTML=`<div class="tag-note">Cadastre os analistas que participarão da distribuição automática da carteira.</div><div class="cb-manager-list" id="cbManagerList">${analysts.map((a,i)=>`<div class="cb-manager-row"><input value="${esc(a.name)}" data-cb-manager-name="${i}"><select data-cb-manager-status="${i}"><option value="1" ${a.active===false?'':'selected'}>Ativo</option><option value="0" ${a.active===false?'selected':''}>Inativo</option></select><button class="cb-btn danger" data-cb-manager-remove="${i}">Remover</button></div>`).join('')}</div><div class="cb-manager-row"><input id="cbNewAnalyst" placeholder="Nome do novo analista"><select id="cbNewAnalystStatus"><option value="1">Ativo</option><option value="0">Inativo</option></select><button class="cb-btn" id="cbAddAnalyst">Adicionar</button></div><div style="display:flex;justify-content:flex-end;gap:7px;margin-top:12px"><button class="cb-btn" onclick="document.getElementById('modalBg').classList.remove('show')">Cancelar</button><button class="cb-btn primary" id="cbSaveAnalysts">Salvar analistas</button></div>`;
  document.getElementById('modalBox').classList.remove('wide');document.getElementById('modalBg').classList.add('show');
  document.querySelectorAll('[data-cb-manager-remove]').forEach(b=>b.onclick=()=>{const idx=Number(b.dataset.cbManagerRemove);S.callbackAnalysts.splice(idx,1);openCallbackAnalystManager()});
  document.getElementById('cbAddAnalyst').onclick=()=>{
    const atuais=[];
    document.querySelectorAll('[data-cb-manager-name]').forEach(input=>{
      const i=Number(input.dataset.cbManagerName);
      const name=input.value.trim();
      const status=document.querySelector(`[data-cb-manager-status="${i}"]`);
      if(name)atuais.push({name,active:status?.value!=='0'});
    });
    const input=document.getElementById('cbNewAnalyst');
    const name=input.value.trim();
    if(!name)return;
    atuais.push({
      name,
      active:document.getElementById('cbNewAnalystStatus').value==='1'
    });
    S.callbackAnalysts=atuais;
    openCallbackAnalystManager();
  };
  document.getElementById('cbSaveAnalysts').onclick=async()=>{
    const btn=document.getElementById('cbSaveAnalysts');
    const next=[];document.querySelectorAll('[data-cb-manager-name]').forEach(input=>{const i=Number(input.dataset.cbManagerName),name=input.value.trim(),status=document.querySelector(`[data-cb-manager-status="${i}"]`);if(name)next.push({name,active:status.value==='1'})});
    S.callbackAnalysts=next;
    const redistributed=redistributeInactiveCallbackAssignments();
    S.callbackVersion++;

    if(btn){btn.disabled=true;btn.textContent='Salvando...';}
    try{
      // Salva primeiro no navegador deste usuário.
      await idbSave('callbackContatos',{
        flowSchemaVersion:CALLBACK_FLOW_SCHEMA_VERSION,
        contacts:S.callbackContacts,analysts:S.callbackAnalysts,
        assignments:S.callbackAssignments,lastDistribution:S.callbackLastDistribution,
        historyBase:S.callbackHistoryBase,transitions:S.callbackTransitions,
        updatedAt:new Date()
      });

      // SOMENTE esta ação explícita pode alterar a lista global de analistas.
      await salvarCadastroAnalistasCallbackServidor();

      document.getElementById('modalBg').classList.remove('show');
      renderCallbackContingencia();
      callbackToast(redistributed?`Cadastro compartilhado atualizado e ${fmtNum(redistributed)} incidência(s) aberta(s) redistribuída(s).`:'Cadastro compartilhado de analistas atualizado.');
    }catch(error){
      console.error(error);
      callbackToast(`Falha ao salvar cadastro compartilhado de analistas: ${error.message}`,'error');
      if(btn){btn.disabled=false;btn.textContent='Salvar analistas';}
    }
  };
}
function exportCallbackQueue(){
  try{
    // Exporta toda a fila atualmente filtrada, independentemente da paginação visível.
    const sourceRows=getFilteredCallback();
    if(!sourceRows.length){
      alert('Não há registros na fila de Callback para exportar com os filtros atuais.');
      return;
    }

    const rows=sourceRows.map(row=>{
      const latest=callbackLatest(row),phones=callbackValidPhones(row);
      return {
        'Número da Incidência':row[COLCB.numero]||'',
        'Analista':S.callbackAssignments[row.__callbackKey]||'Não distribuída',
        'Número do Cliente':row.__client||'',
        'Nome do Cliente':row.__clientName||'',
        'Data da Incidência':fmtDateTime(row.__data),
        'Duração':callbackDurationLabel(row.__durationMinutes),
        'Nível de Tensão':row.__tension||'',
        'Cli Af Atual':row.__cliAfAtual??'',
        'Nº Avisos':row.__avisos??'',
        'Ponto Elétrico':row[COLCB.pontoEletrico]||'',
        'ConH / COMH':callbackAvisoValue(row,['ConH','COMH','ComH'])||'',
        'Equipe':row[COLCB.equipe]||'',
        'Status Operacional':row[COLCB.statusExecucao]||'',
        'Telefone 1':phones[0]?callbackPhoneDisplay(phones[0]):'',
        'Telefone 2':phones[1]?callbackPhoneDisplay(phones[1]):'',
        'Demais Telefones':phones.slice(2).map(callbackPhoneDisplay).join(' | '),
        'Quantidade de Tentativas':callbackHistory(row).length,
        'Data do Último Contato':latest?fmtDateTime(parseDateVal(latest.date)):'',
        'Cliente Atendeu':latest?.answered||'',
        'Tipo de Contato':latest?.contactType||'',
        'Último Status':latest?.situation||'Pendente',
        'Observações':latest?.notes||''
      };
    });

    const ws=XLSX.utils.json_to_sheet(rows);

    // Melhora a leitura no Excel.
    ws['!autofilter']={ref:ws['!ref']};
    ws['!cols']=[
      {wch:20},{wch:18},{wch:18},{wch:28},{wch:20},{wch:14},
      {wch:16},{wch:14},{wch:12},{wch:24},{wch:16},{wch:18},
      {wch:20},{wch:18},{wch:18},{wch:28},{wch:22},{wch:22},
      {wch:18},{wch:18},{wch:22},{wch:45}
    ];

    const wb=XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb,ws,'Fila Callback');

    // Gera o arquivo como Blob em vez de depender diretamente de XLSX.writeFile.
    const data=XLSX.write(wb,{bookType:'xlsx',type:'array'});
    const blob=new Blob(
      [data],
      {type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}
    );
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    a.href=url;
    a.download=`fila_callback_contingencia_${stamp()}.xlsx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(()=>URL.revokeObjectURL(url),2000);

    callbackToast(`${fmtNum(rows.length)} registro(s) exportado(s) da fila de Callback.`);
  }catch(error){
    console.error('Falha ao exportar fila do Callback:',error);

    // Contingência: se o XLSX falhar no navegador, exporta CSV para não perder a operação.
    try{
      const fallback=getFilteredCallback().map(row=>{
        const latest=callbackLatest(row),phones=callbackValidPhones(row);
        return {
          'Número da Incidência':row[COLCB.numero]||'',
          'Analista':S.callbackAssignments[row.__callbackKey]||'Não distribuída',
          'Número do Cliente':row.__client||'',
          'Nome do Cliente':row.__clientName||'',
          'Data da Incidência':fmtDateTime(row.__data),
          'Duração':callbackDurationLabel(row.__durationMinutes),
          'Nível de Tensão':row.__tension||'',
          'Cli Af Atual':row.__cliAfAtual??'',
          'Nº Avisos':row.__avisos??'',
          'Ponto Elétrico':row[COLCB.pontoEletrico]||'',
          'Equipe':row[COLCB.equipe]||'',
          'Status Operacional':row[COLCB.statusExecucao]||'',
          'Telefone 1':phones[0]?callbackPhoneDisplay(phones[0]):'',
          'Telefone 2':phones[1]?callbackPhoneDisplay(phones[1]):'',
          'Quantidade de Tentativas':callbackHistory(row).length,
          'Data do Último Contato':latest?fmtDateTime(parseDateVal(latest.date)):'',
          'Último Status':latest?.situation||'Pendente',
          'Observações':latest?.notes||''
        };
      });
      exportRowsCsv(fallback,`fila_callback_contingencia_${stamp()}.csv`);
      callbackToast('Excel indisponível neste navegador. A fila foi exportada em CSV.');
    }catch(csvError){
      console.error(csvError);
      alert(`Não foi possível exportar a fila do Callback.\n\n${error.message||error}`);
    }
  }
}
function callbackHistoricalEntries(){
  return Object.values(S.callbackHistoryBase||{}).map(entry=>{
    const row={...(entry.row||{})};
    row.__callbackKey=entry.key||normalizeCallbackKey(row[COLCB.numero]);
    row.__data=parseDateVal(row.__data)||parseDateVal(row[COLCB.data]);
    row.__durationMinutes=callbackDurationMinutes(row.__durationMinutes!=null?row.__durationMinutes:row[COLCB.duracao]);
    row.__tension=callbackTension(row.__tension||row[COLCB.nivelTensao]);
    row.__avisos=callbackNumber(row.__avisos!=null?row.__avisos:row[COLCB.avisos]);
    row.__cliAfAtual=callbackNumber(row.__cliAfAtual!=null?row.__cliAfAtual:row[COLCB.cliAfAtual])||0;
    return {...entry,key:row.__callbackKey,row,firstSeen:parseDateVal(entry.firstSeen),lastSeen:parseDateVal(entry.lastSeen),closedAt:parseDateVal(entry.closedAt)};
  }).filter(entry=>entry.key);
}
function callbackDiagnosticComh(row){
  const value=callbackAvisoValue(row,['ConH','CONH','COMH','ComH','Comh']);
  return hasValidValue(value)?String(value).trim():'Não identificado';
}
function callbackDiagnosticDateOk(value,filters){
  const key=callbackLocalDateKey(value);if(!key)return false;
  if(filters.dateFrom&&key<filters.dateFrom)return false;
  if(filters.dateTo&&key>filters.dateTo)return false;
  return true;
}
function callbackDiagnosticEntryMatches(entry,filters){
  const row=entry.row,key=entry.key,latest=(S.callbackContacts[key]||[]).slice().sort((a,b)=>new Date(b.date)-new Date(a.date))[0]||null;
  if(filters.analyst){
    const assigned=S.callbackAssignments[key]||'';
    const participated=(S.callbackContacts[key]||[]).some(item=>item.analyst===filters.analyst);
    if(assigned!==filters.analyst&&!participated)return false;
  }
  if(filters.tension&&row.__tension!==filters.tension)return false;
  if(filters.comh&&callbackDiagnosticComh(row)!==filters.comh)return false;
  if(filters.situation&&(latest?.situation||'Pendente')!==filters.situation)return false;
  return true;
}
function callbackDiagnosticData(){
  const f=S.callbackDiagnosticFilters||makeCallbackDiagnosticFilters();
  const entries=callbackHistoricalEntries().filter(entry=>callbackDiagnosticEntryMatches(entry,f));
  const entryMap=new Map(entries.map(entry=>[entry.key,entry]));
  const dayMap=new Map();
  const ensureDay=key=>{
    if(!dayMap.has(key))dayMap.set(key,{key,entered:new Set(),exited:new Set(),stock:0,hasStock:false,contacts:0,supply:0,noSupply:0,noAnswer:0,analysts:new Set()});
    return dayMap.get(key);
  };
  const transitions=(S.callbackTransitions||[]).slice().sort((a,b)=>new Date(a.date)-new Date(b.date));
  for(const transition of transitions){
    if(!callbackDiagnosticDateOk(transition.date,f))continue;
    const key=transition.dateKey||callbackLocalDateKey(transition.date),day=ensureDay(key);
    (transition.entered||[]).filter(id=>entryMap.has(id)).forEach(id=>day.entered.add(id));
    (transition.exited||[]).filter(id=>entryMap.has(id)).forEach(id=>day.exited.add(id));
    day.stock=Array.isArray(transition.activeKeys)?transition.activeKeys.filter(id=>entryMap.has(id)).length:Number(transition.activeCount)||0;day.hasStock=true;
  }
  const contactEvents=[];
  for(const [key,items] of Object.entries(S.callbackContacts||{})){
    if(!entryMap.has(key))continue;
    for(const item of items||[]){
      if(!callbackDiagnosticDateOk(item.date,f))continue;
      if(f.analyst&&item.analyst!==f.analyst)continue;
      const dateKey=callbackLocalDateKey(item.date),day=ensureDay(dateKey);
      day.contacts++;
      if(item.situation==='Cliente com fornecimento')day.supply++;
      if(item.situation==='Cliente sem fornecimento')day.noSupply++;
      if(item.situation==='Cliente não atendeu')day.noAnswer++;
      if(item.analyst)day.analysts.add(item.analyst);
      contactEvents.push({key,item,entry:entryMap.get(key)});
    }
  }
  let carriedStock=0;
  const days=[...dayMap.values()].sort((a,b)=>a.key.localeCompare(b.key)).map(day=>{if(day.hasStock)carriedStock=day.stock;else day.stock=carriedStock;return {...day,entered:day.entered.size,exited:day.exited.size,analysts:[...day.analysts]}});
  const currentEntries=entries.filter(entry=>entry.active);
  const latestDay=days[days.length-1]||{key:callbackLocalDateKey(new Date()),entered:0,exited:0,stock:currentEntries.length,contacts:0,supply:0,noSupply:0,noAnswer:0,analysts:[]};
  const answered=contactEvents.filter(event=>event.item.answered==='Sim').length;
  const supply=contactEvents.filter(event=>event.item.situation==='Cliente com fornecimento').length;
  const noSupply=contactEvents.filter(event=>event.item.situation==='Cliente sem fornecimento').length;
  const noAnswer=contactEvents.filter(event=>event.item.situation==='Cliente não atendeu').length;
  const analysts=[...new Set(contactEvents.map(event=>event.item.analyst).filter(Boolean))];
  const durationTotal=currentEntries.reduce((sum,entry)=>sum+(entry.row.__durationMinutes||0),0);
  return {filters:f,entries,entryMap,contactEvents,days,currentEntries,latestDay,answered,supply,noSupply,noAnswer,analysts,
    contacts:contactEvents.length,success:contactEvents.length?answered/contactEvents.length*100:0,
    avgDuration:currentEntries.length?durationTotal/currentEntries.length:0};
}
function callbackDiagnosticKpi(label,value,detail,accent,valueColor){
  return `<div class="cbd-kpi" style="--accent:${accent};--value:${valueColor||'var(--ink)'}"><small>${label}</small><b>${value}</b><span>${detail||''}</span></div>`;
}
function callbackShortDay(key){
  const parts=String(key||'').split('-');return parts.length===3?`${parts[2]}/${parts[1]}`:key;
}
function callbackTrendSvg(days){
  const data=days.slice(-14);if(!data.length)return '<div class="cbd-empty">Importe ao menos duas fotografias da Tabela Incidência Modal para formar a evolução.</div>';
  const w=720,h=220,p={l:28,r:12,t:22,b:32},innerW=w-p.l-p.r,innerH=h-p.t-p.b;
  const max=Math.max(1,...data.flatMap(d=>[d.entered,d.exited,d.stock]));
  const step=innerW/Math.max(1,data.length),bar=Math.min(12,step*.24),y=v=>p.t+innerH-(v/max)*innerH;
  const lines=[0,.5,1].map(v=>`<line class="axis" x1="${p.l}" y1="${p.t+innerH*v}" x2="${w-p.r}" y2="${p.t+innerH*v}"/>`).join('');
  const bars=data.map((d,i)=>{const x=p.l+i*step+step/2;return `<rect class="entry" x="${x-bar-1}" y="${y(d.entered)}" width="${bar}" height="${p.t+innerH-y(d.entered)}" rx="2"/><rect class="exit" x="${x+1}" y="${y(d.exited)}" width="${bar}" height="${p.t+innerH-y(d.exited)}" rx="2"/><text x="${x}" y="${h-10}" text-anchor="middle">${callbackShortDay(d.key)}</text>`}).join('');
  const points=data.map((d,i)=>`${p.l+i*step+step/2},${y(d.stock)}`).join(' ');
  const dots=data.map((d,i)=>{const x=p.l+i*step+step/2,cy=y(d.stock);return `<circle class="point" cx="${x}" cy="${cy}" r="3.5"/><text x="${x}" y="${Math.max(10,cy-7)}" text-anchor="middle">${d.stock}</text>`}).join('');
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Evolução diária de entradas, saídas e estoque">${lines}${bars}<polyline class="stock" points="${points}"/>${dots}</svg>`;
}
function callbackEffectivenessSvg(days){
  const data=days.slice(-14);if(!data.length)return '<div class="cbd-empty">Nenhum contato registrado no período selecionado.</div>';
  const w=720,h=220,p={l:28,r:12,t:22,b:32},innerW=w-p.l-p.r,innerH=h-p.t-p.b;
  const max=Math.max(1,...data.flatMap(d=>[d.contacts,d.supply,d.noSupply,d.noAnswer]));
  const step=innerW/Math.max(1,data.length),bar=Math.min(10,step*.18),y=v=>p.t+innerH-(v/max)*innerH;
  const grid=[0,.5,1].map(v=>`<line class="axis" x1="${p.l}" y1="${p.t+innerH*v}" x2="${w-p.r}" y2="${p.t+innerH*v}"/>`).join('');
  const bars=data.map((d,i)=>{const x=p.l+i*step+step/2;return `<rect class="contacts" x="${x-bar*2-2}" y="${y(d.contacts)}" width="${bar}" height="${p.t+innerH-y(d.contacts)}" rx="2"/><rect class="supply" x="${x-bar-1}" y="${y(d.supply)}" width="${bar}" height="${p.t+innerH-y(d.supply)}" rx="2"/><rect class="nosupply" x="${x+1}" y="${y(d.noSupply)}" width="${bar}" height="${p.t+innerH-y(d.noSupply)}" rx="2"/><rect class="noanswer" x="${x+bar+2}" y="${y(d.noAnswer)}" width="${bar}" height="${p.t+innerH-y(d.noAnswer)}" rx="2"/><text x="${x}" y="${h-10}" text-anchor="middle">${callbackShortDay(d.key)}</text>`}).join('');
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Efetividade diária dos contatos">${grid}${bars}</svg>`;
}
function callbackDiagnosticInsights(data){
  const latest=data.latestDay,balance=latest.entered-latest.exited;
  const analystMap=new Map();
  for(const event of data.contactEvents){const name=event.item.analyst||'Não informado';if(!analystMap.has(name))analystMap.set(name,{name,total:0,answered:0,supply:0});const item=analystMap.get(name);item.total++;if(event.item.answered==='Sim')item.answered++;if(event.item.situation==='Cliente com fornecimento')item.supply++}
  const best=[...analystMap.values()].filter(item=>item.total).sort((a,b)=>(b.answered/b.total)-(a.answered/a.total)||b.total-a.total)[0];
  const comhMap=new Map();for(const entry of data.currentEntries){const name=callbackDiagnosticComh(entry.row);comhMap.set(name,(comhMap.get(name)||0)+1)}
  const topComh=[...comhMap.entries()].sort((a,b)=>b[1]-a[1])[0];
  const supplyPct=data.contacts?data.supply/data.contacts*100:0;
  return [
    {tone:balance>0?'#d33b3b':'#008556',icon:balance>0?'!':'✓',title:'Movimento da carteira',text:`Em ${callbackShortDay(latest.key)}, entraram ${fmtNum(latest.entered)} e saíram ${fmtNum(latest.exited)} incidências. O saldo foi ${balance>0?'+':''}${fmtNum(balance)}.`},
    {tone:'#008556',icon:'%',title:'Fornecimento normalizado',text:`${fmtPct(supplyPct)} dos contatos do período registraram cliente com fornecimento.`},
    {tone:'#0b91d1',icon:'A',title:'Efetividade dos analistas',text:best?`${best.name} apresentou a maior taxa de clientes atendidos: ${fmtPct(best.answered/best.total*100)} em ${fmtNum(best.total)} contato(s).`:'Ainda não há contatos suficientes para comparar os analistas.'},
    {tone:'#e17a20',icon:'C',title:'Concentração operacional',text:topComh?`${topComh[0]} concentra ${fmtPct(data.currentEntries.length?topComh[1]/data.currentEntries.length*100:0)} do backlog filtrado (${fmtNum(topComh[1])} incidência(s)).`:'Nenhum COMH identificado no backlog atual.'},
    {tone:'#6d7c75',icon:'⏱',title:'Tempo médio das ativas',text:`As incidências ativas filtradas apresentam duração média de ${callbackDurationLabel(data.avgDuration)}.`}
  ];
}
function callbackDiagnosticTables(data){
  const daily=data.days.slice(-8).reverse();
  const dailyRows=daily.length?daily.map(day=>`<tr><td>${callbackShortDay(day.key)}</td><td>${fmtNum(day.analysts.length)}</td><td>${fmtNum(day.contacts)}</td><td>${fmtNum(day.entered)}</td><td>${fmtNum(day.exited)}</td><td>${fmtNum(day.stock)}</td></tr>`).join(''):`<tr><td colspan="6" class="cbd-empty">Sem histórico no período.</td></tr>`;
  const analystMap=new Map(callbackAnalystNames(false).map(a=>[a.name,{name:a.name,total:0,supply:0,noSupply:0,pending:0}]));
  for(const entry of data.entries){
    const name=S.callbackAssignments[entry.key]||'';if(!name)continue;
    if(!analystMap.has(name))analystMap.set(name,{name,total:0,supply:0,noSupply:0,pending:0});
    const item=analystMap.get(name),latest=(S.callbackContacts[entry.key]||[]).slice().sort((a,b)=>new Date(b.date)-new Date(a.date))[0]||null;item.total++;
    if(latest?.situation==='Cliente com fornecimento')item.supply++;else if(latest?.situation==='Cliente sem fornecimento')item.noSupply++;else item.pending++;
  }
  const analystRows=[...analystMap.values()].filter(item=>item.total).sort((a,b)=>b.total-a.total).map(item=>`<tr><td><b>${esc(item.name)}</b></td><td>${fmtNum(item.total)}</td><td style="color:#008556;font-weight:800">${fmtNum(item.supply)}</td><td style="color:#c93636;font-weight:800">${fmtNum(item.noSupply)}</td><td>${fmtNum(item.pending)}</td><td>${fmtPct(item.total?(item.supply+item.noSupply)/item.total*100:0)}</td></tr>`).join('')||`<tr><td colspan="6" class="cbd-empty">Nenhuma carteira histórica distribuída.</td></tr>`;
  return `<div class="cbd-tables"><section class="cbd-card"><div class="cbd-card-head"><div class="copy"><h3>Estrutura Acionada</h3><p>Analistas e movimento diário da contingência</p></div></div><table class="cbd-table"><thead><tr><th>Data</th><th>Analistas</th><th>Contatos</th><th>Entraram</th><th>Saíram</th><th>Estoque</th></tr></thead><tbody>${dailyRows}</tbody></table></section><section class="cbd-card"><div class="cbd-card-head"><div class="copy"><h3>Carteira por Analista — Histórico do Período</h3><p>Registros preservados mesmo após a saída da incidência da carteira ativa</p></div></div><table class="cbd-table"><thead><tr><th>Analista</th><th>Total Carteira</th><th>Com Fornecimento</th><th>Sem Fornecimento</th><th>Pendente</th><th>% Tratada</th></tr></thead><tbody>${analystRows}</tbody></table></section></div>`;
}
function renderCallbackDiagnostic(el){
  const data=callbackDiagnosticData(),f=data.filters,latest=data.latestDay;
  const analysts=callbackAnalystNames(false).map(a=>a.name);
  const comhOptions=[...new Set(callbackHistoricalEntries().map(entry=>callbackDiagnosticComh(entry.row)).filter(Boolean))]
    .sort((a,b)=>String(a).localeCompare(String(b),'pt-BR',{numeric:true}));
  const situations=['Pendente','Cliente com fornecimento','Cliente sem fornecimento','Informação inconclusiva','Solicita retorno','Outros','Cliente não atendeu'];
  const insights=callbackDiagnosticInsights(data).map(item=>`<div class="cbd-insight" style="--tone:${item.tone}"><i>${item.icon}</i><div><b>${item.title}</b><span>${item.text}</span></div></div>`).join('');
  el.innerHTML=`<div class="cb cbd">${callbackSubnav('diagnostic')}
    <div class="cb-head"><div class="copy"><h2>Diagnóstico da Contingência</h2><p>Histórico permanente, performance operacional e evolução da contingência</p></div><div class="cb-actions"><button class="cb-btn" id="cbdExport">Exportar histórico</button></div></div>
    <div class="cbd-filterbar">
      <div class="cb-filter"><label>DATA INICIAL</label><input type="date" id="cbdDateFrom" value="${esc(f.dateFrom)}"></div>
      <div class="cb-filter"><label>DATA FINAL</label><input type="date" id="cbdDateTo" value="${esc(f.dateTo)}"></div>
      <div class="cb-filter"><label>ANALISTA</label><select id="cbdAnalyst">${callbackFilterOptions(analysts,f.analyst,'Todos os analistas')}</select></div>
      <div class="cb-filter"><label>TENSÃO</label><select id="cbdTension"><option value="">MT e BT</option><option ${f.tension==='MT'?'selected':''}>MT</option><option ${f.tension==='BT'?'selected':''}>BT</option></select></div>
      <div class="cb-filter"><label>COMH</label><select id="cbdComh">${callbackFilterOptions(comhOptions,f.comh,'Todos os COMH')}</select></div>
      <div class="cb-filter"><label>SITUAÇÃO</label><select id="cbdSituation">${callbackFilterOptions(situations,f.situation,'Todas as situações')}</select></div>
      <button class="cb-btn danger" id="cbdClear">Limpar filtros</button>
    </div>
    <div class="cbd-kpis">
      ${callbackDiagnosticKpi('INCIDÊNCIAS RECEBIDAS NO DIA',fmtNum(latest.entered),`referência ${callbackShortDay(latest.key)}`,'#00a86b','#007e5b')}
      ${callbackDiagnosticKpi('INCIDÊNCIAS ENCERRADAS NO DIA',fmtNum(latest.exited),'saíram da Carteira Ativa','#e17a20','#d66f17')}
      ${callbackDiagnosticKpi('SALDO DIÁRIO',`${latest.entered-latest.exited>0?'+':''}${fmtNum(latest.entered-latest.exited)}`,'entradas menos saídas',latest.entered-latest.exited>0?'#d33b3b':'#008556',latest.entered-latest.exited>0?'#c93636':'#007e5b')}
      ${callbackDiagnosticKpi('BACKLOG ATUAL',fmtNum(data.currentEntries.length),'incidências ainda ativas','#0b91d1','#087ba8')}
      ${callbackDiagnosticKpi('LIGAÇÕES / CONTATOS',fmtNum(data.contacts),'registros no período','#365a7a','#365a7a')}
      ${callbackDiagnosticKpi('TAXA DE SUCESSO',fmtPct(data.success),'clientes atendidos ÷ contatos','#00a86b','#007e5b')}
      ${callbackDiagnosticKpi('COM FORNECIMENTO',fmtNum(data.supply),data.contacts?fmtPct(data.supply/data.contacts*100):'0,0%','#00a86b','#007e5b')}
      ${callbackDiagnosticKpi('SEM FORNECIMENTO',fmtNum(data.noSupply),data.contacts?fmtPct(data.noSupply/data.contacts*100):'0,0%','#d33b3b','#c93636')}
      ${callbackDiagnosticKpi('NÃO ATENDERAM',fmtNum(data.noAnswer),data.contacts?fmtPct(data.noAnswer/data.contacts*100):'0,0%','#e6a442','#c26b14')}
      ${callbackDiagnosticKpi('ANALISTAS TRABALHANDO',fmtNum(data.analysts.length),'com contato registrado','#0b91d1','#087ba8')}
      ${callbackDiagnosticKpi('TEMPO MÉDIO DAS ATIVAS',callbackDurationLabel(data.avgDuration),'backlog filtrado','#6d7c75')}
    </div>
    <div class="cbd-grid"><div class="cbd-charts">
      <section class="cbd-card"><div class="cbd-card-head"><div class="copy"><h3>Evolução da Contingência</h3><p>Entradas, saídas e estoque ativo por dia</p></div></div><div class="cbd-legend"><span><i style="background:#9bd9bd"></i>Entraram</span><span><i style="background:#e98025"></i>Saíram</span><span><i style="background:#007e5b"></i>Estoque</span></div><div class="cbd-chart">${callbackTrendSvg(data.days)}</div></section>
      <section class="cbd-card"><div class="cbd-card-head"><div class="copy"><h3>Efetividade Diária</h3><p>Contatos e situação informada pelos clientes</p></div></div><div class="cbd-legend"><span><i style="background:#62b8e7"></i>Contatos</span><span><i style="background:#00a86b"></i>Com fornecimento</span><span><i style="background:#d43b3b"></i>Sem fornecimento</span><span><i style="background:#e6a442"></i>Não atendeu</span></div><div class="cbd-chart">${callbackEffectivenessSvg(data.days)}</div></section>
    </div><section class="cbd-card"><div class="cbd-card-head"><div class="copy"><h3>Insights Automáticos</h3><p>Diagnósticos gerados a partir do histórico permanente</p></div></div><div class="cbd-insights">${insights}</div></section></div>
    ${callbackDiagnosticTables(data)}
  </div>`;
  wireCallbackDiagnostic();
}
function wireCallbackDiagnostic(){
  wireCallbackSubnav();
  const bind=(id,key)=>{const input=document.getElementById(id);if(input)input.onchange=()=>{S.callbackDiagnosticFilters[key]=input.value;S.callbackVersion++;renderCallbackContingencia()}};
  bind('cbdDateFrom','dateFrom');bind('cbdDateTo','dateTo');bind('cbdAnalyst','analyst');bind('cbdTension','tension');bind('cbdComh','comh');bind('cbdSituation','situation');
  const clear=document.getElementById('cbdClear');if(clear)clear.onclick=()=>{S.callbackDiagnosticFilters=makeCallbackDiagnosticFilters();S.callbackVersion++;renderCallbackContingencia()};
  const exp=document.getElementById('cbdExport');if(exp)exp.onclick=exportCallbackHistory;
}
function exportCallbackHistory(){
  const data=callbackDiagnosticData(),rows=[];
  for(const entry of data.entries){
    const row=entry.row,items=(S.callbackContacts[entry.key]||[]).filter(item=>callbackDiagnosticDateOk(item.date,data.filters));
    if(!items.length)items.push(null);
    for(const item of items)rows.push({'Número da Incidência':row[COLCB.numero]||entry.key,'Data da Incidência':fmtDateTime(row.__data),'Situação na Carteira':entry.active?'Ativa':'Encerrada','Primeira Entrada':fmtDateTime(entry.firstSeen),'Última Presença':fmtDateTime(entry.lastSeen),'Saída da Carteira':fmtDateTime(entry.closedAt),'Nível de Tensão':row.__tension,'Cli Af Atual':row.__cliAfAtual,'Nº Avisos':row.__avisos,'COMH':callbackDiagnosticComh(row),'Analista da Carteira':S.callbackAssignments[entry.key]||'','Data do Contato':item?fmtDateTime(parseDateVal(item.date)):'','Analista do Contato':item?.analyst||'','Tipo de Contato':item?.contactType||'','Cliente Atendeu':item?.answered||'','Resultado':item?.situation||'','Observações':item?.notes||''});
  }
  exportRowsXlsx(rows,`historico_callback_contingencia_${stamp()}.xlsx`,'Histórico Callback');
}
let callbackCountdownTimer=null,callbackNextRefresh=Date.now()+300000;
function startCallbackCountdown(){
  clearInterval(callbackCountdownTimer);
  const tick=()=>{const el=document.getElementById('cbCountdown');if(!el)return;let remaining=Math.max(0,callbackNextRefresh-Date.now());const m=Math.floor(remaining/60000),s=Math.floor((remaining%60000)/1000);el.textContent=`${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;if(!remaining){el.textContent='Carga pendente';el.style.color='#c93636'}};
  tick();callbackCountdownTimer=setInterval(tick,1000);
}



async function carregarEstadoCallbackServidor(){
  try{
    const estado=await callbackSupabaseRpc('callback_estado_ler',{});
    if(!estado||typeof estado!=='object')return false;

    if(Array.isArray(estado.analysts)){
      S.callbackAnalysts=estado.analysts;
    }
    if(estado.assignments&&typeof estado.assignments==='object'){
      S.callbackAssignments={
        ...S.callbackAssignments,
        ...estado.assignments
      };
    }
    if(estado.lastDistribution){
      S.callbackLastDistribution=
        parseDateVal(estado.lastDistribution)||estado.lastDistribution;
    }
    return true;
  }catch(error){
    console.warn('Estado compartilhado do Callback indisponível:',error);
    return false;
  }
}

let callbackSharedStateSyncBusy=false;
let callbackSharedStateSignature='';

async function sincronizarEstadoCallbackCompartilhado(){
  const modalBg=document.getElementById('modalBg');
  const modalTitle=document.getElementById('modalTitle');
  const gerenciandoAnalistas=
    modalBg?.classList.contains('show') &&
    String(modalTitle?.textContent||'').includes('Gerenciar analistas do Callback');

  // Não sobrescreve a lista enquanto o usuário estiver editando/cadastrando nomes.
  if(gerenciandoAnalistas)return false;
  if(callbackSharedStateSyncBusy)return false;
  callbackSharedStateSyncBusy=true;
  try{
    const antes=JSON.stringify({
      analysts:S.callbackAnalysts||[],
      assignments:S.callbackAssignments||{},
      lastDistribution:S.callbackLastDistribution
        ? String(S.callbackLastDistribution)
        : ''
    });

    const ok=await carregarEstadoCallbackServidor();
    if(!ok)return false;

    const depois=JSON.stringify({
      analysts:S.callbackAnalysts||[],
      assignments:S.callbackAssignments||{},
      lastDistribution:S.callbackLastDistribution
        ? String(S.callbackLastDistribution)
        : ''
    });

    callbackSharedStateSignature=depois;
    if(antes!==depois){
      S.callbackVersion++;
      if(S.currentTab==='callbackContingencia'){
        renderCallbackContingencia();
      }
    }
    return true;
  }finally{
    callbackSharedStateSyncBusy=false;
  }
}



let reincidenciaAutoLoading=false;
let reincidenciaAutoSignature='';

function workbookSheetRows(workbook, aliases){
  const normalizedAliases=(aliases||[]).map(normalizeHeaderKey);
  const name=workbook.SheetNames.find(sheetName=>{
    const key=normalizeHeaderKey(sheetName);
    return normalizedAliases.some(alias=>key.includes(alias));
  })||workbook.SheetNames[0];
  return {
    name,
    rows:XLSX.utils.sheet_to_json(
      workbook.Sheets[name],
      {defval:'',raw:false}
    )
  };
}

function mapaObservacoesExecucao(workbook){
  const name=workbook.SheetNames.find(sheetName=>{
    const key=normalizeHeaderKey(sheetName);
    return key.includes('BUSCA EXECUCAO');
  });
  const mapa=new Map();
  if(!name)return mapa;

  const rows=XLSX.utils.sheet_to_json(
    workbook.Sheets[name],
    {defval:'',raw:false}
  );

  for(const row of rows){
    const concat=callbackReadyValue(row,['CONCAT','Concat']);
    const observacao=callbackReadyValue(
      row,
      [
        'Observações Eorder',
        'Observacoes Eorder',
        'Observação Eorder',
        'Observacao Eorder'
      ]
    );
    const chave=String(concat==null?'':concat).trim();
    if(chave && !mapa.has(chave))mapa.set(chave,observacao);
  }
  return mapa;
}

async function carregarReincidenciaLocalhost(mostrarMensagem=false){
  if(reincidenciaAutoLoading)return false;
  reincidenciaAutoLoading=true;

  try{
    let principalRows=[];
    let reincidenciaRows=[];
    let principalGeneratedAt=null;
    let reincGeneratedAt=null;
    let assinatura='';
    let origemPrincipal='';
    let origemReincidencia='';
    let observacoes=new Map();

    // Fonte principal: JSONs compactados publicados pela automação integrada.
    try{
      const [principalResponse,reincResponse]=await Promise.all([
        fetch(
          `./dados_clientes/reincidencia_principal.json.gz`,
          {cache:'no-cache'}
        ),
        fetch(
          `./dados_clientes/reincidencia_oficial.json.gz`,
          {cache:'no-cache'}
        )
      ]);

      if(!principalResponse.ok){
        throw new Error(
          `JSON principal: HTTP ${principalResponse.status}`
        );
      }

      if(!reincResponse.ok){
        throw new Error(
          `JSON oficial: HTTP ${reincResponse.status}`
        );
      }

      const [principalPayload,reincPayload]=await Promise.all([
        lerJsonGzip(principalResponse),
        lerJsonGzip(reincResponse)
      ]);

      if(
        !principalPayload||
        !Array.isArray(principalPayload.rows)||
        !reincPayload||
        !Array.isArray(reincPayload.rows)
      ){
        throw new Error('Estrutura JSON inválida.');
      }

      principalRows=principalPayload.rows;
      reincidenciaRows=reincPayload.rows;
      principalGeneratedAt=principalPayload.generated_at||null;
      reincGeneratedAt=reincPayload.generated_at||null;
      origemPrincipal='dados_clientes/reincidencia_principal.json.gz';
      origemReincidencia='dados_clientes/reincidencia_oficial.json.gz';

      assinatura=[
        principalGeneratedAt||'',
        reincGeneratedAt||'',
        principalRows.length,
        reincidenciaRows.length
      ].join(':');

    }catch(jsonError){
      console.warn(
        'JSONs da Reincidência indisponíveis; usando Excel como contingência.',
        jsonError
      );

      throw new Error(
        'Arquivos públicos da Reincidência não encontrados no GitHub.'
      );

      if(!principalResponse.ok){
        throw new Error(
          `Base principal indisponível: HTTP ${principalResponse.status}`
        );
      }

      if(!reincResponse.ok){
        throw new Error(
          `Base oficial indisponível: HTTP ${reincResponse.status}`
        );
      }

      if(typeof XLSX==='undefined'){
        throw new Error('Biblioteca XLSX não carregada.');
      }

      const [principalBuffer,reincBuffer]=await Promise.all([
        principalResponse.arrayBuffer(),
        reincResponse.arrayBuffer()
      ]);

      assinatura=`xlsx:${principalBuffer.byteLength}:${reincBuffer.byteLength}`;

      const principalWorkbook=XLSX.read(
        principalBuffer,
        {type:'array',cellDates:true}
      );

      const reincWorkbook=XLSX.read(
        reincBuffer,
        {type:'array',cellDates:true}
      );

      principalRows=workbookSheetRows(
        principalWorkbook,
        ['CONSULTA INCIDENCIA','BASE PRINCIPAL']
      ).rows;

      reincidenciaRows=workbookSheetRows(
        reincWorkbook,
        ['REINCIDENCIA']
      ).rows;

      observacoes=mapaObservacoesExecucao(
        principalWorkbook
      );

      origemPrincipal='Base_Principal_Plataforma.xlsx';
      origemReincidencia='Base_Reincidencia_Plataforma.xlsx';
    }

    if(
      assinatura===reincidenciaAutoSignature&&
      S.baseCompleta.length&&
      S.baseReincidencia.length
    ){
      return true;
    }

    const abaAntes=S.currentTab;
    const filtrosAntes={
      ...S.filters,
      anos:new Set(S.filters.anos||[]),
      meses:new Set(S.filters.meses||[]),
      polos:new Set(S.filters.polos||[]),
      equipes:new Set(S.filters.equipes||[]),
      causas:new Set(S.filters.causas||[]),
      processos:new Set(S.filters.processos||[])
    };

    processRawRows(
      principalRows,
      origemPrincipal,
      observacoes,
      {
        isRestore:true,
        processedAt:principalGeneratedAt
      }
    );

    processReincidenciaRows(
      reincidenciaRows,
      origemReincidencia,
      {skipPersist:true}
    );

    if(principalGeneratedAt){
      const dataPrincipal=new Date(principalGeneratedAt);
      if(!Number.isNaN(dataPrincipal.getTime())){
        S.processedAt=dataPrincipal;
      }
    }

    if(reincGeneratedAt){
      const dataReinc=new Date(reincGeneratedAt);
      if(!Number.isNaN(dataReinc.getTime())){
        S.reincidenciaProcessedAt=dataReinc;
      }
    }

    reincidenciaAutoSignature=assinatura;

    // Reaplica os filtros sem quebrar a referência entre S.filters e
    // filtersByTab[aba]. Antes este trecho criava um objeto novo e deixava
    // a barra de filtros e a página trabalhando com estados diferentes.
    const filtroDestino =
      (abaAntes && S.filtersByTab?.[abaAntes])
        ? S.filtersByTab[abaAntes]
        : S.filters;

    Object.assign(filtroDestino,filtrosAntes);

    if(abaAntes && S.filtersByTab?.[abaAntes]){
      S.filtersByTab[abaAntes]=filtroDestino;
    }
    S.filters=filtroDestino;

    enrichValidationBase();
    enrichCallbackBase();
    refreshNavAvailability();
    renderUploadSummary();

    if(abaAntes&&abaAntes!=='upload'&&!abaInicialAplicada&&!usuarioNavegouDuranteCarga){
      switchTab(abaAntes);
    }

    tentarAbrirAbaInicial();

    if(mostrarMensagem){
      callbackToast(
        `Reincidência atualizada: ${fmtNum(principalRows.length)} incidências e ${fmtNum(reincidenciaRows.length)} registros oficiais.`
      );
    }

    return true;

  }catch(error){
    console.error(
      'Falha ao carregar bases automáticas da Reincidência:',
      error
    );

    if(mostrarMensagem){
      callbackToast(
        `Falha na atualização da Reincidência: ${error.message}`
      );
    }

    return false;

  }finally{
    reincidenciaAutoLoading=false;
  }
}

let validationBaseLoading=false;

async function lerJsonGzip(response){
  const buffer=await response.arrayBuffer();

  if(typeof DecompressionStream==='undefined'){
    throw new Error(
      'Este navegador não possui suporte a DecompressionStream.'
    );
  }

  const stream=new Blob([buffer])
    .stream()
    .pipeThrough(new DecompressionStream('gzip'));

  return JSON.parse(
    await new Response(stream).text()
  );
}

let reincidenciaOficialLeveLoading=false;
let reincidenciaOficialLeveSignature='';

async function carregarReincidenciaOficialLeve(){
  if(reincidenciaOficialLeveLoading)return false;
  reincidenciaOficialLeveLoading=true;
  try{
    const response=await fetch('./dados_clientes/reincidencia_oficial.json.gz',{cache:'no-cache'});
    if(!response.ok)throw new Error(`HTTP ${response.status}`);
    const payload=await lerJsonGzip(response);
    if(!payload||!Array.isArray(payload.rows))throw new Error('reincidencia_oficial.json.gz inválido.');

    const assinatura=[payload.generated_at||'',payload.rows.length].join('|');
    if(assinatura===reincidenciaOficialLeveSignature && S.baseReincidencia.length)return true;

    const rows=normalizeReincidenciaRows(payload.rows).rows;
    const out=[];
    for(const r of rows){
      const cli=r[COL2.nCliente];
      const d=parseDateVal(r[COL2.dataFim]);
      if(!isValidClientId(cli)||!d)continue;

      r.__dataInicio=parseDateVal(r[COL2.dataInicio]);
      r.__dataFim=d;
      r.__ano=d.getFullYear();
      r.__mes=d.getMonth()+1;

      r.__nextNumero=r.__nextNumero_json||r[COL2.numeroRein]||r[COL2.numeroRein2]||null;
      r.__nextDataInicio=parseDateVal(r.__nextDataInicio_json);
      r.__nextDataFim=parseDateVal(r.__nextDataFim_json);
      r.__nextCausa=r.__nextCausa_json||null;
      r.__nextEquipeDesl=r.__nextEquipeDesl_json||null;
      r.__nextEstado=r.__nextEstado_json||null;
      out.push(r);
    }

    S.baseReincidencia=out;
    S.reincidenciaFileName='reincidencia_oficial.json.gz';
    S.reincidenciaProcessedAt=payload.generated_at?new Date(payload.generated_at):new Date();
    S.reincidenciaStats={totalLido:rows.length,semCliente:rows.length-out.length,semData:0};
    reincidenciaOficialLeveSignature=assinatura;
    return true;
  }catch(error){
    console.error('Falha ao carregar reincidência oficial para a Validação:',error);
    return false;
  }finally{
    reincidenciaOficialLeveLoading=false;
  }
}

async function atualizarValidacaoComReincidencia(mostrarMensagem=false){
  await Promise.all([
    carregarReincidenciaOficialLeve(),
    carregarValidacaoLocalhost(mostrarMensagem)
  ]);
  enrichValidationBase();
  if(S.currentTab==='validacaoPos')renderValidacaoPos();
  return true;
}

async function carregarValidacaoLocalhost(mostrarMensagem=false){
  if(validationBaseLoading)return false;
  validationBaseLoading=true;

  try{
    let rows=[];
    let generatedAt=null;
    let origem='';

    // Fonte principal: JSON compactado gerado pela automação integrada.
    try{
      const response=await fetch(
        `./dados_clientes/validacao.json.gz`,
        {cache:'no-cache'}
      );

      if(!response.ok){
        throw new Error(`HTTP ${response.status}`);
      }

      const payload=await lerJsonGzip(response);

      if(!payload||!Array.isArray(payload.rows)){
        throw new Error('Estrutura JSON inválida.');
      }

      rows=payload.rows;
      generatedAt=payload.generated_at||null;
      origem='dados_clientes/validacao.json.gz';

    }catch(jsonError){
      console.warn(
        'JSON da Validação indisponível; usando Excel como contingência.',
        jsonError
      );

      throw new Error('Arquivo público validacao.json.gz não encontrado no GitHub.');

      if(!response.ok){
        throw new Error(
          `JSON e Excel indisponíveis: HTTP ${response.status}`
        );
      }

      const buffer=await response.arrayBuffer();

      if(typeof XLSX==='undefined'){
        throw new Error('Biblioteca XLSX não carregada.');
      }

      const workbook=XLSX.read(
        buffer,
        {type:'array',cellDates:true}
      );

      const preferred=workbook.SheetNames.find(
        name=>normalizeHeaderKey(name).includes('VALIDACAO')
      )||workbook.SheetNames[0];

      rows=XLSX.utils.sheet_to_json(
        workbook.Sheets[preferred],
        {defval:''}
      );

      origem='base_validacao_pos_atendimento.xlsx';
    }

    // Se a base publicada não mudou desde a última carga, não reprocessa
    // os ~56 mil avisos (o reprocessamento trava a página por vários segundos).
    const assinaturaValidacao=`${generatedAt||''}|${rows.length}`;
    if(!mostrarMensagem&&generatedAt&&assinaturaValidacao===carregarValidacaoLocalhost.__ultima){
      return true;
    }

    processValidationRows(
      rows,
      origem,
      {silent:true,openTab:false}
    );
    carregarValidacaoLocalhost.__ultima=assinaturaValidacao;

    if(generatedAt){
      const dataGeracao=new Date(generatedAt);
      if(!Number.isNaN(dataGeracao.getTime())){
        S.validationProcessedAt=dataGeracao;
      }
    }

    S.validationVersion++;

    if(S.currentTab==='validacaoPos'){
      renderValidacaoPos();
    }

    tentarAbrirAbaInicial();

    if(mostrarMensagem){
      callbackToast(
        `Validação automática carregada: ${fmtNum(rows.length)} incidência(s).`
      );
    }

    return true;

  }catch(error){
    console.error(
      'Falha ao carregar Validação Pós-Atendimento:',
      error
    );

    if(mostrarMensagem){
      callbackToast(
        `Falha na carga da Validação: ${error.message}`
      );
    }

    return false;

  }finally{
    validationBaseLoading=false;
  }
}

let callbackBaseLoading=false;

async function carregarBaseLocalhost(mostrarMensagem=false){
  if(callbackBaseLoading)return false;
  callbackBaseLoading=true;

  try{
    let rows=[];
    let generatedAt=null;
    let origem='';

    // Fonte principal: JSON compactado publicado pela automação integrada.
    try{
      const response=await fetch(
        `./dados_clientes/callback.json.gz`,
        {cache:'no-cache'}
      );

      if(!response.ok){
        throw new Error(`HTTP ${response.status}`);
      }

      const payload=await lerJsonGzip(response);

      if(!payload||!Array.isArray(payload.rows)){
        throw new Error('Estrutura JSON inválida.');
      }

      rows=payload.rows;
      generatedAt=payload.generated_at||null;
      origem='dados_clientes/callback.json.gz';

    }catch(jsonError){
      console.warn(
        'JSON do Callback indisponível; usando Excel como contingência.',
        jsonError
      );

      throw new Error('Arquivo público callback.json.gz não encontrado no GitHub.');

      if(!response.ok){
        throw new Error(
          `JSON e Excel indisponíveis: HTTP ${response.status}`
        );
      }

      const buffer=await response.arrayBuffer();

      if(typeof XLSX==='undefined'){
        throw new Error('Biblioteca XLSX não carregada.');
      }

      const workbook=XLSX.read(
        buffer,
        {type:'array',cellDates:true}
      );

      const preferred=
        workbook.SheetNames.find(
          name=>normalizeHeaderKey(name).includes('BASE HTML')
        )||
        workbook.SheetNames.find(
          name=>normalizeHeaderKey(name).includes('BASE PRONTA')
        )||
        workbook.SheetNames[0];

      rows=XLSX.utils.sheet_to_json(
        workbook.Sheets[preferred],
        {defval:''}
      );

      origem='base_pronta_html.xlsx';
    }

    // Se a base publicada não mudou desde a última carga, mantém a carteira
    // atual e só renova o cronômetro (evita reprocessar e travar a página).
    const assinaturaCallback=`${generatedAt||''}|${rows.length}`;
    if(!mostrarMensagem&&generatedAt&&assinaturaCallback===carregarBaseLocalhost.__ultima&&S.callbackBase.length){
      callbackNextRefresh=Date.now()+300000;
      startCallbackCountdown();
      return true;
    }

    // A carteira é reconstruída pela fotografia atual, enquanto contatos,
    // analistas, atribuições e histórico permanecem carregados do servidor.
    processCallbackReadyRows(
      rows,
      origem,
      {silent:true,openTab:false}
    );
    carregarBaseLocalhost.__ultima=assinaturaCallback;

    if(generatedAt){
      const dataGeracao=new Date(generatedAt);
      if(!Number.isNaN(dataGeracao.getTime())){
        S.callbackProcessedAt=dataGeracao;
      }
    }

    await carregarEstadoCallbackServidor();

    callbackPendingSeen.clear();
    await sincronizarApontamentosPendentes();

    callbackNextRefresh=Date.now()+300000;
    startCallbackCountdown();

    if(S.currentTab==='callbackContingencia'){
      renderCallbackContingencia();
    }

    tentarAbrirAbaInicial();

    if(mostrarMensagem){
      callbackToast(
        `Callback atualizado: ${fmtNum(rows.length)} registro(s).`
      );
    }

    return true;

  }catch(error){
    console.error(
      'Falha ao carregar base automática do Callback:',
      error
    );

    if(mostrarMensagem){
      callbackToast(
        `Falha na atualização do Callback: ${error.message}`
      );
    }

    return false;

  }finally{
    callbackBaseLoading=false;
  }
}

const CALLBACK_SYNC_INTERVAL_MS=20000;
const callbackPendingSeen=new Set();
function callbackPendingDate(value){const d=parseDateVal(value);return d||new Date()}
function applyPendingCallbackRecord(item){
  const eventId=String(item.Evento_Id||'').trim();
  const key=normalizeCallbackKey(item.Chave_Incidencia||item['Número']||item.Numero_Incidencia||'');
  if(!key)return false;
  const answered=String(item['Cliente Atendeu']||item.Cliente_Atendeu||'').trim();
  const contactType=String(item['Tipo de Contato']||item.Tipo_Contato||'').trim();
  const situation=String(item['Situação do Cliente']||item.Situacao_Cliente||'').trim();
  const analyst=String(item.Analista||'').trim();
  const notes=String(item['Comentário']||item.Comentario||'').trim();
  const date=callbackPendingDate(item['Data do Último Contato']||item.Data_Ultimo_Contato);
  if(!S.callbackContacts[key])S.callbackContacts[key]=[];
  const duplicate=S.callbackContacts[key].some(c=>(eventId&&c.__eventoId===eventId)||(String(c.analyst||'')===analyst&&String(c.situation||'')===situation&&String(c.notes||'')===notes&&Math.abs((parseDateVal(c.date)||new Date(0)).getTime()-date.getTime())<2000));
  if(!duplicate)S.callbackContacts[key].push({date,answered,contactType,situation,analyst,notes,__eventoId:eventId});
  if(analyst)S.callbackAssignments[key]=analyst;
  if(eventId)callbackPendingSeen.add(eventId);
  return !duplicate;
}
async function sincronizarApontamentosPendentes(){
  try{
    const result=await callbackSupabaseRpc('callback_apontamentos_dia',{});
    if(!result?.ok||!Array.isArray(result.registros))return;
    let changed=false;

    const deletedIds=new Set((result.excluidos||[]).map(String));
    if(deletedIds.size){
      for(const [key,contacts] of Object.entries(S.callbackContacts||{})){
        const novos=(contacts||[]).filter(item=>!deletedIds.has(String(item.__eventoId||'')));
        if(novos.length!==(contacts||[]).length){
          changed=true;
          if(novos.length)S.callbackContacts[key]=novos;
          else delete S.callbackContacts[key];
        }
      }
      deletedIds.forEach(id=>callbackPendingSeen.delete(id));
    }

    result.registros.forEach(item=>{if(applyPendingCallbackRecord(item))changed=true});
    if(changed){
      S.callbackVersion++;
      salvarCallbackOperacaoLocal();
      if(S.currentTab==='callbackContingencia')renderCallbackContingencia();
    }
  }catch(error){
    console.warn('Sincronização de apontamentos no Supabase indisponível:',error)
  }
}

function tabInicialDaUrl(){
  const params=new URLSearchParams(window.location.search);
  const requested=String(params.get('tab')||'dashboard').trim();

  const aliases={
    reincidencia:'dashboard',
    dashboard:'dashboard',
    visaocliente:'visaoCliente',
    visaoequipe:'visaoEquipe',
    diagnostico:'diagnostico',
    analisecausa:'analiseCausa',
    acao:'acao',
    ordem2:'ordem2',
    ordem2diagnostico:'ordem2Diagnostico',
    validacao:'validacaoPos',
    validacaopos:'validacaoPos',
    callback:'callbackContingencia',
    callbackcontingencia:'callbackContingencia'
  };

  return aliases[normalizeHeaderKey(requested).toLowerCase()]||requested;
}

function aplicarModoIntegrado(){
  const params=new URLSearchParams(window.location.search);
  if(params.get('embedded')==='1'){
    document.body.classList.add('embedded-shell');
  }
}

const ABA_INICIAL_URL=tabInicialDaUrl();
let abaInicialAplicada=false;
let usuarioNavegouDuranteCarga=false;

function abaEstaDisponivel(tab){
  return tab==='validacaoPos'
    ? S.validationBase.length>0
    : tab==='callbackContingencia'
      ? (S.callbackBase.length>0||S.callbackSourceBase.length>0)
      : (S.baseCompleta.length>0||S.baseReincidencia.length>0);
}

function tentarAbrirAbaInicial(){
  if(usuarioNavegouDuranteCarga)return false;

  if(abaInicialAplicada){
    if(abaEstaDisponivel(ABA_INICIAL_URL)){
      const alvo=ABA_INICIAL_URL==='dashboard'?'visaoCliente':ABA_INICIAL_URL;
      switchTab(alvo);
      return true;
    }
    return false;
  }

  const permitidas=[
    'dashboard',
    'visaoCliente',
    'visaoEquipe',
    'diagnostico',
    'analiseCausa',
    'acao',
    'ordem2',
    'ordem2Diagnostico',
    'validacaoPos',
    'callbackContingencia'
  ];

  if(!permitidas.includes(ABA_INICIAL_URL)){
    abaInicialAplicada=true;
    return false;
  }

  if(!abaEstaDisponivel(ABA_INICIAL_URL))return false;

  abaInicialAplicada=true;
  switchTab(ABA_INICIAL_URL);
  return true;
}

function registrarNavegacaoManual(){
  usuarioNavegouDuranteCarga=true;
  abaInicialAplicada=true;
}


function mostrarAbaVisualImediata(tab){
  const permitidas=[
    'dashboard','visaoCliente','visaoEquipe','diagnostico','analiseCausa',
    'acao','ordem2','ordem2Diagnostico','validacaoPos','callbackContingencia'
  ];
  if(!permitidas.includes(tab))return;

  const visual=tab==='dashboard'?'visaoCliente':tab;

  S.currentTab=visual;

  const reincTabs=[
    'dashboard','visaoCliente','visaoEquipe','diagnostico','analiseCausa','acao'
  ];
  const order2Tabs=['ordem2','ordem2Diagnostico'];
  const inReincidente=reincTabs.includes(visual);
  const inOrder2=order2Tabs.includes(visual);

  document.body.classList.toggle('diag-mode',visual==='diagnostico');
  document.body.classList.toggle('cause-mode',visual==='analiseCausa');
  document.body.classList.toggle('vpa-mode',visual==='validacaoPos');
  document.body.classList.toggle('action-mode',visual==='acao');
  document.body.classList.toggle('callback-mode',visual==='callbackContingencia');
  document.body.classList.toggle('order2-mode',inOrder2);
  document.body.classList.toggle('order2-diagnostic-mode',visual==='ordem2Diagnostico');

  document.querySelectorAll('.panel').forEach(p=>p.classList.remove('active'));
  const panel=document.getElementById('panel-'+visual);
  if(panel)panel.classList.add('active');

  const internalNav=document.getElementById('reincidenteTabs');
  if(internalNav)internalNav.classList.toggle('hidden',!inReincidente);

  const order2Nav=document.getElementById('ordem2Tabs');
  if(order2Nav)order2Nav.classList.toggle('hidden',!inOrder2);

  document.querySelectorAll('.nav-item[data-tab]').forEach(b=>{
    const active=
      b.dataset.tab==='dashboard'
        ? inReincidente
        : b.dataset.tab==='ordem2'
          ? inOrder2
          : b.dataset.tab===visual;
    b.classList.toggle('active',active);
  });

  if(TAB_META[visual]){
    const title=document.getElementById('pageTitle');
    const subtitle=document.getElementById('pageSubtitle');
    if(title)title.textContent=TAB_META[visual].title;
    if(subtitle)subtitle.textContent=TAB_META[visual].sub;
  }

  // Marca a aba pedida como aplicada para nenhum carregamento posterior
  // sobrescrever a navegação.
  abaInicialAplicada=true;
}

async function carregarPaginaInicialPrioritaria(){
  const tab=ABA_INICIAL_URL;

  // Cada item da Plataforma Operacional usa este mesmo HTML com ?tab=...
  // Carrega primeiro — e somente — o conjunto necessário para a página aberta.
  if(tab==='validacaoPos'){
    await atualizarValidacaoComReincidencia(false);
    await carregarRegistrosValidacaoServidor();
    tentarAbrirAbaInicial();
    return;
  }

  if(tab==='callbackContingencia'){
    // A fonte central de avisos fornece os telefones e dados complementares.
    await Promise.all([
      carregarEstadoCallbackServidor(),
      carregarValidacaoLocalhost(false)
    ]);
    await carregarBaseLocalhost(false);
    await carregarRegistrosValidacaoServidor();
    tentarAbrirAbaInicial();
    return;
  }

  // Reincidência e Ordem 2 usam a mesma base principal/oficial.
  await carregarReincidenciaLocalhost(false);
  tentarAbrirAbaInicial();
}

document.addEventListener('DOMContentLoaded',()=>{
  aplicarModoIntegrado();

  // A página correta aparece imediatamente, sem mostrar outra aba enquanto carrega.
  mostrarAbaVisualImediata(ABA_INICIAL_URL);

  document.addEventListener('click',(event)=>{
    const alvo=event.target.closest(
      '.nav-item[data-tab], .reincidente-tab[data-inner-tab], .ordem2-tab[data-order2-tab]'
    );
    if(alvo)registrarNavegacaoManual();
  },true);

  // Inicia a página solicitada imediatamente, sem três cargas concorrentes.
  setTimeout(carregarPaginaInicialPrioritaria,50);

  // Atualizações periódicas somente da página que está aberta.
  if(ABA_INICIAL_URL==='validacaoPos'){
    setInterval(()=>atualizarValidacaoComReincidencia(false),5*60*1000);
    setInterval(()=>carregarRegistrosValidacaoServidor(),60*1000);
  }else if(ABA_INICIAL_URL==='callbackContingencia'){
    setInterval(()=>carregarBaseLocalhost(false),5*60*1000);
    setInterval(()=>carregarValidacaoLocalhost(false),5*60*1000);
    setInterval(()=>carregarRegistrosValidacaoServidor(),60*1000);
    setInterval(sincronizarEstadoCallbackCompartilhado,15*1000);
    setTimeout(sincronizarApontamentosPendentes,1500);
    setInterval(sincronizarApontamentosPendentes,CALLBACK_SYNC_INTERVAL_MS);
  }else{
    setInterval(()=>carregarReincidenciaLocalhost(false),30*60*1000);
  }
});


/* ============================================================
   14B2. ANÁLISE CAUSA V3
   - mesmo motor validado da Reincidência por Grupo
   - ciclos visuais de 30 dias
   - oportunidades + Correção persistente no Supabase
   - E-Order complementar
   ============================================================ */
const GC_CORRECTION_STORAGE_KEY='analise_causa_correcoes_v1';


const GC_INC_STATE_STORAGE_KEY='analise_causa_incidencias_v1';
let GC_INC_STATE={};
let GC_INC_STATE_SERVER_LOADED=false;
let GC_INC_STATE_SERVER_LOADING=false;

// Cache de desempenho da aba Correção.
// Evita reconstruir toda a rede de reincidências ao abrir cliente,
// ordenar tabela, pesquisar, alterar feedback ou redesenhar a tela.
let GC_CORRECTION_MODEL_VERSION=0;
let GC_CORRECTION_MODEL_CACHE={key:'',model:null};

function gcInvalidateCorrectionModel(){
  GC_CORRECTION_MODEL_VERSION++;
  GC_CORRECTION_MODEL_CACHE={key:'',model:null};
}

function gcIncKey(row){return normalizeNumero(row?.[COL.numero])}
function gcIncState(row){
  const key=gcIncKey(row);
  return GC_INC_STATE[key]||{correcao:'Sem Ação',feedback:'Sem Feedback',posteriorGroup:'',posteriorCause:'',savedAt:''};
}
function gcLoadIncStateLocal(){
  try{
    const saved=JSON.parse(localStorage.getItem(GC_INC_STATE_STORAGE_KEY)||'{}');
    GC_INC_STATE=saved&&typeof saved==='object'?saved:{};
  }catch(_){GC_INC_STATE={}}
  gcInvalidateCorrectionModel();
}
function gcSaveIncStateLocal(){
  try{localStorage.setItem(GC_INC_STATE_STORAGE_KEY,JSON.stringify(GC_INC_STATE||{}))}catch(_){}
}
async function gcLoadIncStateServer(){
  if(GC_INC_STATE_SERVER_LOADED||GC_INC_STATE_SERVER_LOADING)return;
  GC_INC_STATE_SERVER_LOADING=true;

  // Local é apenas contingência enquanto o servidor não responde.
  gcLoadIncStateLocal();

  try{
    const result=await callbackSupabaseRpc('analise_causa_incidencias_listar',{});
    const rows=Array.isArray(result)?result:(Array.isArray(result?.registros)?result.registros:[]);

    const latestByInc=new Map();

    for(const item of rows){
      const key=normalizeNumero(item?.incidencia||'');
      if(!key)continue;

      const stamp=Date.parse(item?.updated_at||item?.created_at||'')||0;
      const prev=latestByInc.get(key);
      if(!prev || stamp>=prev.stamp){
        latestByInc.set(key,{item,stamp});
      }
    }

    const serverState={};

    for(const [key,entry] of latestByInc){
      const item=entry.item;
      const posteriorGroup=String(item?.grupo_posterior||'').trim();
      const posteriorCause=String(item?.causa_posterior||'').trim();

      serverState[key]={
        correcao:(posteriorGroup&&posteriorCause)
          ? 'Sim'
          : String(item?.correcao||'Sem Ação'),
        feedback:String(item?.feedback_operador||'Sem Feedback'),
        posteriorGroup,
        posteriorCause,
        savedAt:item?.updated_at||item?.created_at||''
      };
    }

    // Se o Supabase respondeu, ele vira a fonte de verdade.
    // Registros antigos existentes apenas no localStorage deixam de gerar
    // ALTERADO / Com Correção indevidamente.
    GC_INC_STATE=serverState;
    gcSaveIncStateLocal();
    gcInvalidateCorrectionModel();

  }catch(error){
    console.warn('Registros de Correção: Supabase indisponível; mantendo armazenamento local como contingência.',error);
  }finally{
    GC_INC_STATE_SERVER_LOADED=true;
    GC_INC_STATE_SERVER_LOADING=false;

    if(S.currentTab==='analiseGrupoCausa'){
      S.renderKeys.analiseGrupoCausa='';
      renderAnaliseGrupoCausa(true);
    }
  }
}

async function gcSaveIncState(row,patch={}){
  const key=gcIncKey(row);
  if(!key)return;
  const current=gcIncState(row);
  const next={...current,...patch,savedAt:new Date().toISOString()};
  GC_INC_STATE[key]=next;
  gcSaveIncStateLocal();

  // Feedback não altera a lógica de reincidência; não há motivo para
  // recalcular dezenas de milhares de registros nesse caso.
  if(
    Object.prototype.hasOwnProperty.call(patch,'correcao') ||
    Object.prototype.hasOwnProperty.call(patch,'posteriorGroup') ||
    Object.prototype.hasOwnProperty.call(patch,'posteriorCause')
  ){
    gcInvalidateCorrectionModel();
  }

  try{
    await callbackSupabaseRpc('analise_causa_incidencia_salvar',{
      p_incidencia:key,
      p_cliente:String(row?.[COL.nCliente]||''),
      p_correcao:String(next.correcao||'Sem Ação'),
      p_feedback_operador:String(next.feedback||'Sem Feedback'),
      p_grupo_posterior:String(next.posteriorGroup||''),
      p_causa_posterior:String(next.posteriorCause||'')
    });
  }catch(error){
    console.warn('Correção/Feedback salvo somente neste navegador:',error);
  }
}
function gcRowGroups(row){
  const st=gcIncState(row);
  if(st.correcao==='Sim'&&st.posteriorGroup)return new Set([st.posteriorGroup]);
  return causeGroups(row?.[COL.causa]);
}
function gcRowCause(row){
  const st=gcIncState(row);
  return st.correcao==='Sim'&&st.posteriorCause?st.posteriorCause:row?.[COL.causa];
}
gcLoadIncStateLocal();

const GC_CAUSE_CHANGE_STORAGE_KEY='analise_causa_trocas_v1';
let GC_CAUSE_CHANGES={};
function gcLoadCauseChanges(){
  try{
    const saved=JSON.parse(localStorage.getItem(GC_CAUSE_CHANGE_STORAGE_KEY)||'{}');
    GC_CAUSE_CHANGES=saved&&typeof saved==='object'?saved:{};
  }catch(_){GC_CAUSE_CHANGES={}}
}
function gcSaveCauseChanges(){
  try{localStorage.setItem(GC_CAUSE_CHANGE_STORAGE_KEY,JSON.stringify(GC_CAUSE_CHANGES||{}))}catch(_){}
}
function gcCauseChangeValue(event){return GC_CAUSE_CHANGES[gcPairKey(event)]||{}}
let GC_CAUSE_CHANGES_SERVER_LOADED=false;
let GC_CAUSE_CHANGES_SERVER_LOADING=false;
async function gcLoadCauseChangesServer(){
  if(GC_CAUSE_CHANGES_SERVER_LOADED||GC_CAUSE_CHANGES_SERVER_LOADING)return;
  GC_CAUSE_CHANGES_SERVER_LOADING=true;
  try{
    const result=await callbackSupabaseRpc('analise_causa_trocas_listar',{});
    const rows=Array.isArray(result)?result:(Array.isArray(result?.registros)?result.registros:[]);
    for(const item of rows){
      const key=String(item.pair_key||'').trim();
      if(!key)continue;
      GC_CAUSE_CHANGES[key]={
        posteriorGroup:String(item.grupo_posterior||'').trim(),
        posteriorCause:String(item.causa_posterior||'').trim(),
        savedAt:item.updated_at||item.created_at||''
      };
    }
    gcSaveCauseChanges();
  }catch(error){
    console.warn('Trocas de causa: Supabase ainda não configurado; usando armazenamento local.',error);
  }finally{
    GC_CAUSE_CHANGES_SERVER_LOADED=true;
    GC_CAUSE_CHANGES_SERVER_LOADING=false;
    if(S.currentTab==='analiseGrupoCausa'){
      S.renderKeys.analiseGrupoCausa='';
      renderAnaliseGrupoCausa(true);
    }
  }
}
async function gcSaveCauseChange(event,posteriorGroup,posteriorCause){
  const key=gcPairKey(event);
  const payload={
    posteriorGroup:String(posteriorGroup||'').trim(),
    posteriorCause:String(posteriorCause||'').trim(),
    savedAt:new Date().toISOString()
  };
  GC_CAUSE_CHANGES[key]=payload;
  gcSaveCauseChanges();
  try{
    await callbackSupabaseRpc('analise_causa_troca_salvar',{
      p_pair_key:key,
      p_cliente:String(event.client||''),
      p_incidencia_anterior:String(event.previous?.[COL.numero]||''),
      p_incidencia_atual:String(event.current?.[COL.numero]||''),
      p_grupo_atual:(event.currentEffectiveGroups?.length?event.currentEffectiveGroups:(event.groups||event.currentGroups||[])).join(' | '),
      p_causa_atual:String(event.current?.[COL.causa]||''),
      p_grupo_posterior:payload.posteriorGroup,
      p_causa_posterior:payload.posteriorCause
    });
  }catch(error){
    console.warn('Troca de causa salva somente neste navegador:',error);
  }
}
gcLoadCauseChanges();

function gcGroupCauseCatalog(){
  const map=new Map();
  for(const rel of CAUSE_GROUP_RELATIONS||[]){
    const cause=String(rel?.[0]||'').trim(),group=String(rel?.[1]||'').trim();
    if(!cause||!group)continue;
    if(!map.has(group))map.set(group,new Set());
    map.get(group).add(cause);
  }
  return map;
}
const GC_GROUP_CAUSE_CATALOG=gcGroupCauseCatalog();
function gcOtherGroupOptions(event,selected=''){
  const ev=event;
  const currentGroups=new Set(
    (ev?.currentEffectiveGroups?.length
      ?ev.currentEffectiveGroups
      :ev?.groups?.length
        ?ev.groups
        :ev?.currentGroups?.length
          ?ev.currentGroups
          :[...causeGroups(ev?.current?.[COL.causa])])
      .map(x=>String(x||'').trim()).filter(Boolean)
  );
  const groups=[...GC_GROUP_CAUSE_CATALOG.keys()]
    .filter(g=>!currentGroups.has(g))
    .sort((a,b)=>a.localeCompare(b,'pt-BR'));
  return '<option value="">Selecionar outro grupo</option>'+
    groups.map(g=>`<option value="${esc(g)}" ${g===selected?'selected':''}>${esc(g)}</option>`).join('');
}
function gcCauseOptionsForGroup(group,selected=''){
  const causes=[...(GC_GROUP_CAUSE_CATALOG.get(group)||[])]
    .sort((a,b)=>a.localeCompare(b,'pt-BR'));
  return '<option value="">Selecionar causa</option>'+
    causes.map(c=>`<option value="${esc(c)}" ${c===selected?'selected':''}>${esc(c)}</option>`).join('');
}


function gcGeneralEligible(row){
  return !!row &&
    isIndicatorRow(row) &&
    !isAtendimentoRemoto(row) &&
    isValidClientId(row[COL.nCliente]) &&
    CAUSAS_PERMITIDAS_GERAL.has(normCausa(row[COL.causa])) &&
    hasValidValue(row[COL.equipeDesl]) &&
    !!row.__dataFimValida;
}
function gcBuildGeneralEvents(){
  const byClient=new Map(),events=[];
  for(const row of S.baseCompleta||[]){
    if(!gcGeneralEligible(row))continue;
    if(S.filters?.nts?.size && !S.filters.nts.has(String(row?.[COL.nt]||'').trim()))continue;
    const client=String(row[COL.nCliente]||'').trim();
    if(!client)continue;
    if(!byClient.has(client))byClient.set(client,[]);
    byClient.get(client).push(row);
  }
  for(const [client,rows] of byClient){
    rows.sort((a,b)=>(a.__dataFim-b.__dataFim)||String(a[COL.numero]||'').localeCompare(String(b[COL.numero]||'')));
    for(let i=1;i<rows.length;i++){
      const current=rows[i],previous=rows[i-1],diffMs=current.__dataFim-previous.__dataFim;
      if(diffMs<0||diffMs>30*86400000)continue;
      events.push({client,current,previous,row:current,diffMs,diasDesdeAnterior:Math.floor(diffMs/86400000),incGeradora:previous[COL.numero],equipeGeradora:previous[COL.equipeDesl]});
    }
  }
  return events;
}
function gcPairKey(event){
  return normalizeNumero(event&&event.previous&&event.previous[COL.numero])+'>'+normalizeNumero(event&&event.current&&event.current[COL.numero]);
}
function gcClientKey(v){return normalizeNumero(v)||String(v||'').trim()}
function gcDate(v){const d=v instanceof Date?v:parseDateVal(v);return validDate(d)?fmtDateTime(d):'—'}
function gcDateShort(v){const d=v instanceof Date?v:parseDateVal(v);return validDate(d)?fmtDate(d):'—'}
function gcText(v){return v==null||String(v).trim()===''?'—':String(v)}

function gcPontoEletricoShort(v){
  const text=gcText(v);
  if(text==='—')return text;
  return text.replace(/\s*-\s*Centro de Distribui[cç][aã]o\s*$/i,'').trim()||'—';
}

function gcDateInputToDate(value,endOfDay){
  if(!value)return null;
  const d=new Date(value+'T00:00:00');
  if(Number.isNaN(d.getTime()))return null;
  if(endOfDay)d.setHours(23,59,59,999);
  return d;
}
function gcRowInPagePeriod(row){
  const from=gcDateInputToDate(S.analiseGrupoCausaDateFrom,false);
  const to=gcDateInputToDate(S.analiseGrupoCausaDateTo,true);
  const d=row?.__dataFim instanceof Date
    ? row.__dataFim
    : parseDateVal(row?.__dataFim)||parseDateVal(row?.[COL.dataFim]);

  if(!d)return false;
  if(from&&d<from)return false;
  if(to&&d>to)return false;
  return true;
}

function gcInPagePeriod(event){
  const from=gcDateInputToDate(S.analiseGrupoCausaDateFrom,false);
  const to=gcDateInputToDate(S.analiseGrupoCausaDateTo,true);
  const d=event&&event.current&&event.current.__dataFim;
  if(!d)return false;
  if(from&&d<from)return false;
  if(to&&d>to)return false;
  return true;
}
function gcGroupHue(group){
  const g=String(group||'SEM GRUPO').toUpperCase();
  const fixed={RAMAL:160,MEDIDOR:31,'VEGETAÇÃO':105,ANIMAIS:266,'TERCEIROS ACIDENTAL':212,PIPA:24,'CORPO ESTRANHO':196,'CS QUEIMADO':2,'DESCARGAS ATMOSFÉRICAS':225,SOBRECARGA:15};
  if(fixed[g]!=null)return fixed[g];
  let h=0;for(let i=0;i<g.length;i++)h=(h*31+g.charCodeAt(i))%360;
  return h;
}
function gcGroupColor(group){return `hsl(${gcGroupHue(group)} 47% 40%)`}
function gcGroupSoftColor(group){return `hsl(${gcGroupHue(group)} 42% 94%)`}
function gcGroupBadge(group){
  if(!group)return '<span class="gc-muted">—</span>';
  return `<span class="gc-group-badge" style="background:${gcGroupColor(group)}">${esc(group)}</span>`;
}
function gcGroupBadges(groups){
  const arr=[...(groups||[])];
  return arr.length?arr.map(gcGroupBadge).join(''):'<span class="gc-muted">—</span>';
}

function gcGroupBadgeInactive(group){
  if(!group)return '<span class="gc-muted">—</span>';
  return `<span class="gc-group-badge gc-group-badge-inactive">${esc(group)}</span>`;
}
function gcGroupBadgesContext(allGroups,activeGroups){
  const all=[...new Set([...(allGroups||[])])];
  const active=new Set([...(activeGroups||[])]);
  if(!all.length)return '<span class="gc-muted">—</span>';
  return all.map(group=>active.has(group)?gcGroupBadge(group):gcGroupBadgeInactive(group)).join('');
}

const GC_GROUP_CATEGORY={
  RAMAL:'G1',
  MEDIDOR:'G2',
  'VEGETAÇÃO':'G3',
  ANIMAIS:'G4'
};

function gcBuildIndividualCauseGroupCatalog(){
  const core=new Set(['RAMAL','MEDIDOR','VEGETAÇÃO','ANIMAIS']);
  const uniqueCauses=[];
  const seen=new Set();

  // Causas já classificadas explicitamente.
  for(const [cause,group] of CAUSE_GROUP_RELATIONS||[]){
    if(core.has(String(group||'').toUpperCase()))continue;
    const key=normalizeHeaderKey(cause);
    if(!key||seen.has(key))continue;
    seen.add(key);
    uniqueCauses.push({cause:String(cause||'').trim(),key});
  }

  // Causas válidas que não possuem relação explícita também precisam
  // ser grupos individuais. Isso inclui, por exemplo, CALAMIDADE PUBLICA.
  for(const cause of CAUSAS_PERMITIDAS_GERAL||[]){
    const key=normalizeHeaderKey(cause);
    if(!key||seen.has(key))continue;

    const groups=CAUSE_GROUP_MAP.get(key);
    const hasCore=groups&&[...groups].some(g=>core.has(String(g||'').toUpperCase()));
    if(hasCore)continue;

    seen.add(key);
    uniqueCauses.push({cause:String(cause||'').trim(),key});
  }

  uniqueCauses.sort((a,b)=>a.cause.localeCompare(b.cause,'pt-BR'));

  const causeToCode=new Map();
  const codeToCause=new Map();

  const fixed=[
    ['DEF INT COM CORREÇÃO COELCE','G5'],
    ['PADRAO QUEBRADO','G7']
  ];

  for(const [cause,code] of fixed){
    const key=normalizeHeaderKey(cause);
    causeToCode.set(key,code);
    codeToCause.set(code,cause);
  }

  let next=6;
  for(const item of uniqueCauses){
    if(causeToCode.has(item.key))continue;
    while(next===7 || codeToCause.has('G'+next))next++;
    const code='G'+next++;
    causeToCode.set(item.key,code);
    codeToCause.set(code,item.cause);
  }

  return {causeToCode,codeToCause};
}
const GC_INDIVIDUAL_GROUP_CATALOG=gcBuildIndividualCauseGroupCatalog();

function gcGroupCode(group,cause=''){
  if(String(group||'').toUpperCase()==='NÃO REINCIDENTE')return 'G0';
  const g=String(group||'').toUpperCase();
  if(GC_GROUP_CATEGORY[g])return GC_GROUP_CATEGORY[g];

  const causeKey=normalizeHeaderKey(cause||group);
  return GC_INDIVIDUAL_GROUP_CATALOG.causeToCode.get(causeKey)||'';
}
function gcGroupNumber(code){
  const m=String(code||'').match(/^G(\d+)$/i);
  return m?Number(m[1]):9999;
}
function gcGroupLabel(code){
  if(String(code)==='G0')return 'NÃO REINCIDENTE';
  if(code==='G1')return 'RAMAL';
  if(code==='G2')return 'MEDIDOR';
  if(code==='G3')return 'VEGETAÇÃO';
  if(code==='G4')return 'ANIMAIS';
  return GC_INDIVIDUAL_GROUP_CATALOG.codeToCause.get(code)||code;
}
function gcGroupCodeColor(groupOrCode,cause=''){
  const code=/^G\d+$/i.test(String(groupOrCode||''))?String(groupOrCode).toUpperCase():gcGroupCode(groupOrCode,cause);
  if(code==='G0')return '#59636E';
  const n=gcGroupNumber(code);
  const distinct={1:'#0F8A5F',2:'#C88700',3:'#3B9A42',4:'#3558B8',5:'#A63A76',6:'#7B43B6'};
  if(distinct[n])return distinct[n];
  const neutral=['#374151','#46505D','#56616E','#66727F','#75818E','#84909C','#929DA8','#7D8792','#68737F','#515C68','#414B56','#59636E','#6E7884','#828C97'];
  if(n>=7)return neutral[(n-7)%neutral.length];
  return '#59636E';
}
function gcGroupLogo(group,active=true,cause=''){
  const code=/^G\d+$/i.test(String(group||''))?String(group).toUpperCase():gcGroupCode(group,cause);
  if(!code)return '';
  return `<span class="gc-group-logo ${active?'':'inactive'}" style="${active?`background:${gcGroupCodeColor(code)}`:''}" title="${esc(gcGroupLabel(code))}">${code}</span>`;
}
function gcGroupLogosContext(allGroups,activeGroups,cause=''){
  const allCodes=[...new Set([...(allGroups||[])].map(g=>gcGroupCode(g,cause)).filter(Boolean))];
  const activeCodes=new Set([...(activeGroups||[])].map(g=>gcGroupCode(g,cause)).filter(Boolean));
  if(!allCodes.length)return '<span class="gc-muted">—</span>';
  return allCodes.map(code=>gcGroupLogo(code,activeCodes.has(code),cause)).join('');
}
function gcAllCorrectionCodes(){
  const codes=['G1','G2','G3','G4',...GC_INDIVIDUAL_GROUP_CATALOG.codeToCause.keys()]
    .filter(code=>code!=='G0');
  const ordered=[...new Set(codes)].sort((a,b)=>gcGroupNumber(a)-gcGroupNumber(b));
  if((S.historicalUnmappedCauses||[]).length)ordered.push('G0');
  return ordered;
}
function gcCorrectionGroupOptions(selected='',excludedCodes=[]){
  const excluded=new Set([...(excludedCodes||[])].filter(Boolean));
  const opts=[['TODOS','Todos',''],...gcAllCorrectionCodes().map(code=>[
    code,
    `${code} · ${gcGroupLabel(code)}`,
    gcGroupCodeColor(code)
  ])];

  return '<option value="" style="background:#fff;color:#172b23">Selecionar grupo</option>'+
    opts
      .filter(([v])=>v==='TODOS'||!excluded.has(v)||v===selected)
      .map(([v,l,bg])=>{
        const textColor=bg&&['#84909C','#929DA8','#7D8792','#828C97'].includes(String(bg).toUpperCase())?'#172b23':'#fff';
        const style=bg?`background:${bg};color:${textColor};font-weight:700`:'background:#f3f5f4;color:#172b23;font-weight:700';
        return `<option value="${v}" ${v===selected?'selected':''} style="${style}">${esc(l)}</option>`;
      }).join('');
}
function gcActualGroupFromCategory(code,cause){
  if(code==='G0')return 'NÃO REINCIDENTE';
  if(code==='G1')return 'RAMAL';
  if(code==='G2')return 'MEDIDOR';
  if(code==='G3')return 'VEGETAÇÃO';
  if(code==='G4')return 'ANIMAIS';
  // G5+ são grupos individuais; o próprio nome da causa é a identidade.
  return String(cause||'').trim()||gcGroupLabel(code);
}
function gcCauseOptionsForCategory(code,selectedCause='',excludedCodes=[]){
  if(code==='G0'){
    const selected=String(selectedCause||'');
    return '<option value="">Selecionar causa</option>'+
      [...(S.historicalUnmappedCauses||[])].map(c=>{
        const value=encodeURIComponent('NÃO REINCIDENTE')+'|||'+encodeURIComponent(c);
        return `<option value="${value}" ${normalizeHeaderKey(c)===normalizeHeaderKey(selected)?'selected':''}>${esc(c)}</option>`;
      }).join('');
  }

  const excluded=new Set([...(excludedCodes||[])].filter(Boolean));
  const rows=[];
  const seen=new Set();

  for(const [cause,group] of CAUSE_GROUP_RELATIONS||[]){
    const cat=gcGroupCode(group,cause);
    if(!cat)continue;
    if(code!=='TODOS' && cat!==code)continue;

    // Uma causa já salva deve permanecer visível no seletor para auditoria.
    // O bloqueio vale apenas para NOVAS escolhas.
    const isSavedSelected=
      !!selectedCause &&
      normalizeHeaderKey(cause)===normalizeHeaderKey(selectedCause);

    if(excluded.has(cat)&&!isSavedSelected)continue;

    const k=normalizeHeaderKey(cause)+'|'+cat;
    if(seen.has(k))continue;
    seen.add(k);
    rows.push({cause,group,cat});
  }

  rows.sort((a,b)=>gcGroupNumber(a.cat)-gcGroupNumber(b.cat)||a.cause.localeCompare(b.cause,'pt-BR'));

  return '<option value="">Selecionar causa</option>'+rows.map(x=>{
    const actualGroup=gcActualGroupFromCategory(x.cat,x.cause);
    const value=encodeURIComponent(actualGroup)+'|||'+encodeURIComponent(x.cause);
    const sel=normalizeHeaderKey(x.cause)===normalizeHeaderKey(selectedCause)?'selected':'';
    const bg=gcGroupCodeColor(x.cat);
    return `<option value="${value}" ${sel} style="background:${bg};color:#fff">${x.cat} · ${esc(x.cause)}</option>`;
  }).join('');
}

function gcCauseReferenceTable(){
  const byCause=new Map();

  for(const [cause,group] of GC_CANONICAL_CAUSE_GROUP_RELATIONS){
    const key=normalizeHeaderKey(cause);
    if(!byCause.has(key))byCause.set(key,{cause,groups:[]});
    if(!byCause.get(key).groups.includes(group))byCause.get(key).groups.push(group);
  }

  const rows=[...byCause.values()].map(r=>{
    const codes=[...new Set(r.groups.map(g=>gcGroupCode(g,r.cause)).filter(Boolean))];
    return {...r,codes};
  }).sort((a,b)=>{
    const ac=Math.min(...a.codes.map(gcGroupNumber));
    const bc=Math.min(...b.codes.map(gcGroupNumber));
    return ac-bc||a.cause.localeCompare(b.cause,'pt-BR');
  });

  const historical=(S.historicalUnmappedCauses||[]).map(cause=>({
    cause,
    groups:['NÃO REINCIDENTE'],
    codes:['G0']
  }));

  return `<section class="gc-card gc-cause-ref">
    <div class="gc-head"><div>
      <div class="gc-title">Tabela de referência das causas</div>
      <div class="gc-sub">
        G1 a G4 são grupos compartilhados. Os demais grupos mapeados seguem as regras informadas.
        G0 reúne causas históricas reais que não estão na tabela de grupos e <b>não contam como reincidência</b>, mesmo quando repetidas.
      </div>
    </div></div>
    <div class="gc-table-wrap"><table><thead><tr><th>Código da causa</th><th>Grupo</th><th>Causa</th></tr></thead><tbody>
      ${[...rows,...historical].map(r=>`<tr>
        <td>—</td>
        <td>${r.codes.map(code=>gcGroupLogo(code,true,r.cause)).join('')}</td>
        <td class="cause">${esc(r.cause)}</td>
      </tr>`).join('')}
    </tbody></table></div>
  </section>`;
}


function gcEorderObs(row){
  const value =
    row?.__obsEorder ??
    row?.['Observação Busca Execução'] ??
    row?.['Observacao Busca Execucao'] ??
    row?.['Observação Execução'] ??
    row?.['Observacao Execucao'] ??
    '';
  return value==null||String(value).trim()==='' ? '—' : String(value).trim();
}
function gcEorderDate(row){
  const d=row?.__dataFimExecucao;
  if(!d)return '—';
  try{
    return gcDate(d);
  }catch(_){
    return String(d||'—');
  }
}

function gcExpandableText(value,empty='—'){
  const text=value==null||String(value).trim()===''?empty:String(value).trim();
  if(text===empty)return `<span class="gc-muted">${esc(empty)}</span>`;
  if(text.length<=48)return `<span>${esc(text)}</span>`;
  return `<details class="gc-text-expand">
    <summary><span class="gc-text-preview">${esc(text)}</span></summary>
    <div class="gc-text-full">${esc(text)}</div>
  </details>`;
}

function gcOriginalRowCause(row){
  return row?.[COL.causa];
}
function gcOriginalRowGroups(row){
  return causeGroups(row?.[COL.causa]);
}

function gcBuildParallelGroupEvaluations(sourceRows,options={}){
  const rowCause=options.rowCause||gcRowCause;
  const rowGroups=options.rowGroups||gcRowGroups;
  const byClient=new Map();
  const evaluations=[];
  const rowMeta=new Map();
  const rowsByClient=new Map();

  const rowKey=row=>normalizeNumero(row?.[COL.numero]);

  for(const row of sourceRows||[]){
    if(!gcGeneralEligible(row))continue;
    const client=String(row[COL.nCliente]||'').trim();
    if(!client)continue;
    if(!byClient.has(client))byClient.set(client,[]);
    byClient.get(client).push(row);
  }

  for(const [client,rows] of byClient){
    rows.sort((a,b)=>(a.__dataFim-b.__dataFim)||String(a[COL.numero]||'').localeCompare(String(b[COL.numero]||'')));
    rowsByClient.set(gcClientKey(client),rows);

    // Cada grupo mantém sua própria "memória".
    // Assim RAMALs no meio não apagam a última referência de MEDIDOR, e vice-versa.
    const anchors=new Map(); // grupo -> {row, time, pending}

    const ensureMeta=row=>{
      const key=rowKey(row);
      if(!rowMeta.has(key)){
        rowMeta.set(key,{
          client:gcClientKey(client),
          row,
          possibleGroups:[...rowGroups(row)],
          activeGroups:[],
          status:'ORIGEM',
          recurrent:false,
          event:null
        });
      }
      return rowMeta.get(key);
    };

    for(let i=0;i<rows.length;i++){
      const current=rows[i];
      const currentKey=rowKey(current);
      const possible=[...rowGroups(current)];
      const currentMeta=ensureMeta(current);

      // Descarta referências vencidas apenas para a incidência atual.
      const candidates=[];
      for(const group of possible){
        const groupCode=gcGroupCode(group,rowCause(current));
        const anchorKey=groupCode||group;
        if(anchorKey==='G0')continue;
        const anchor=anchors.get(anchorKey);
        if(!anchor)continue;
        const diffMs=current.__dataFim-anchor.time;
        if(diffMs>=0&&diffMs<=GROUP_REINCIDENCE_MAX_MS){
          candidates.push({group,groupCode,anchor,diffMs,anchorKey});
        }
      }

      if(candidates.length){
        // Se mais de um grupo possível possui memória, usa o mais recente.
        // Isso resolve causas RAMAL/MEDIDOR pelo contexto mais próximo,
        // sem apagar as memórias paralelas dos demais grupos.
        candidates.sort((a,b)=>b.anchor.time-a.anchor.time||String(a.group).localeCompare(String(b.group),'pt-BR'));
        const chosen=candidates[0];
        const group=chosen.group;
        const previous=chosen.anchor.row;
        const previousKey=rowKey(previous);

        // Se a origem anterior era uma causa ambígua ainda não resolvida,
        // o primeiro vínculo posterior define qual grupo ela estava usando.
        if(chosen.anchor.pending){
          const prevMeta=ensureMeta(previous);
          prevMeta.activeGroups=[group];
          prevMeta.status='ORIGEM';

          // A causa ambígua passa a pertencer à sequência escolhida;
          // os outros grupos continuam visíveis no cartão, porém em cinza.
          for(const [g,a] of [...anchors.entries()]){
            if(g!==(chosen.anchorKey||group) && a.row===previous && a.pending)anchors.delete(g);
          }
        }

        const previousPossible=[...rowGroups(previous)];
        const diffMs=chosen.diffMs;
        const diasDesdeAnterior=Math.floor(diffMs/86400000);

        const ev={
          client:gcClientKey(client),
          row:current,
          current,
          previous,
          previousRow:previous,
          previousGroups:previousPossible,
          currentGroups:possible,
          previousEffectiveGroups:[group],
          currentEffectiveGroups:[group],
          groups:[group],
          group,
          groupLinks:[{group,previous,current,diffMs,diasDesdeAnterior}],
          diffMs,
          diasDesdeAnterior,
          dentroJanela:true,
          mesmoGrupo:true,
          confirmada:true,
          status:'MESMO GRUPO',
          motivo:`Reincidente de ${group}; última incidência do grupo em ${gcDate(previous.__dataFim)}`,
          incGeradora:previous[COL.numero],
          equipeGeradora:previous[COL.equipeDesl],
          classificacao:'REINCIDENTE'
        };

        evaluations.push(ev);
        currentMeta.activeGroups=[group];
        currentMeta.status='REINCIDENTE';
        currentMeta.recurrent=true;
        currentMeta.event=ev;

        // Atualiza apenas a memória do grupo efetivamente usado.
        // As memórias dos outros grupos seguem vivas em paralelo.
        anchors.set(gcGroupCode(group,rowCause(current))||group,{row:current,time:current.__dataFim,pending:false});
      }else{
        // Não existe incidência anterior compatível em até 30 dias:
        // esta incidência passa a ser origem de uma nova cadeia de grupo.
        currentMeta.status='ORIGEM';
        currentMeta.recurrent=false;

        if(possible.length===1){
          const group=possible[0];
          currentMeta.activeGroups=[group];
          anchors.set(gcGroupCode(group,rowCause(current))||group,{row:current,time:current.__dataFim,pending:false});
        }else{
          // Uma causa multigrupo sem contexto anterior fica "em aberto".
          // Ela pode ser resolvida pelo primeiro atendimento posterior compatível.
          currentMeta.activeGroups=[];
          for(const group of possible){
            anchors.set(gcGroupCode(group,rowCause(current))||group,{row:current,time:current.__dataFim,pending:true});
          }
        }
      }
    }
  }

  return {evaluations,rowMeta,rowsByClient};
}

function gcBuildTimelineCycles(rows,confirmedEvents){
  const sorted=(rows||[]).slice().sort((a,b)=>a.__dataFim-b.__dataFim);
  if(!sorted.length)return [];

  // Ciclos visuais: nova faixa quando há mais de 30 dias sem qualquer atendimento.
  const cycles=[];
  let current=[];
  for(const row of sorted){
    if(current.length){
      const gap=row.__dataFim-current[current.length-1].__dataFim;
      if(gap>GROUP_REINCIDENCE_MAX_MS){
        cycles.push(current);
        current=[];
      }
    }
    current.push(row);
  }
  if(current.length)cycles.push(current);

  const eventCurrentKeys=new Set((confirmedEvents||[]).map(e=>normalizeNumero(e.current?.[COL.numero])));
  return cycles.filter(cycle=>cycle.some(row=>eventCurrentKeys.has(normalizeNumero(row?.[COL.numero]))));
}

function gcOfficialConnectionGroupCurrentKeys(){
  const keys=new Set();

  for(const row of buildConexaoGrupoUniverse()||[]){
    const current=row?.__nextMain||row?.__grupoEvento?.current||null;
    const inc=normalizeNumero(
      current?.[COL.numero] ??
      row?.__nextNumero ??
      row?.[COL2.numeroRein]
    );
    if(inc)keys.add(inc);
  }

  return keys;
}

function gcBuildModel(){
  const modelKey=[
    S.processedAt||'',
    S.baseCompleta.length,
    S.baseReincidencia.length,
    S.reincidenciaProcessedAt||'',
    S.analiseGrupoCausaDateFrom||'',
    S.analiseGrupoCausaDateTo||'',
    JSON.stringify([...(S.filters?.nts||[])]),
    GC_CORRECTION_MODEL_VERSION
  ].join('|');

  if(GC_CORRECTION_MODEL_CACHE.key===modelKey && GC_CORRECTION_MODEL_CACHE.model){
    return GC_CORRECTION_MODEL_CACHE.model;
  }

  // Uma única fonte de cálculo pesado:
  // o mesmo motor ORIGINAL já cacheado pelo indicador Conexão por Grupo.
  const connectionParallel=conexaoGrupoParallelModel();
  const parallel=connectionParallel.model;
  const officialUniverse=buildConexaoGrupoUniverse()||[];

  const confirmed=[];
  const confirmedSeen=new Set();

  for(const official of officialUniverse){
    const ev=official?.__grupoEvento;
    const current=official?.__nextMain||ev?.current||null;
    if(!ev||!current)continue;

    // Mesma exclusão estrutural do indicador da Visão Geral/Cliente.
    // A linha analítica já representa a incidência reincidente atual.
    if(isAtendimentoRemoto(official,COL2.causa))continue;

    if(!gcInPagePeriod({current}))continue;
    if(S.filters?.nts?.size && !S.filters.nts.has(String(current?.[COL.nt]||'').trim()))continue;

    const inc=normalizeNumero(current?.[COL.numero]);
    if(!inc||confirmedSeen.has(inc))continue;
    confirmedSeen.add(inc);

    confirmed.push({...ev,row:current,current,confirmada:true});
  }

  // Não reconstruir gcBuildParallelGroupEvaluations nem gcBuildGeneralEvents.
  // Esses dois cálculos eram a maior fonte de travamento na abertura.
  const evaluationsAll=parallel.evaluations||[];
  const evaluations=evaluationsAll.filter(gcInPagePeriod);

  const byClient=new Map();
  const ensure=client=>{
    const key=gcClientKey(client);
    if(!byClient.has(key)){
      byClient.set(key,{
        cliente:key,
        general:[],
        group:[],
        ramal:0,
        medidor:0,
        vegetacao:0,
        animais:0,
        outros:0,
        timeline:parallel.rowsByClient.get(key)||[]
      });
    }
    return byClient.get(key);
  };

  for(const e of confirmed){
    const c=ensure(e.client);
    c.group.push(e);

    const gs=e.groups||e.currentEffectiveGroups||[];
    if(gs.includes('RAMAL'))c.ramal++;
    if(gs.includes('MEDIDOR'))c.medidor++;
    if(gs.includes('VEGETAÇÃO'))c.vegetacao++;
    if(gs.includes('ANIMAIS'))c.animais++;
    if(!gs.some(g=>['RAMAL','MEDIDOR','VEGETAÇÃO','ANIMAIS'].includes(g)))c.outros++;
  }

  const clients=[...byClient.values()].sort((a,b)=>
    b.group.length-a.group.length ||
    String(a.cliente).localeCompare(String(b.cliente),'pt-BR',{numeric:true})
  );

  const rowByInc=new Map();
  for(const row of S.baseCompleta||[]){
    const inc=normalizeNumero(row?.[COL.numero]);
    if(inc&&!rowByInc.has(inc))rowByInc.set(inc,row);
  }

  const officialClientKeys=new Set(
    clients.map(c=>gcClientKey(c.cliente))
  );

  const visibleRowKeys=new Set();
  const visibleRows=[];
  const visibleRowsByClient=new Map();

  for(const clientKey of officialClientKeys){
    const rows=parallel.rowsByClient.get(clientKey)||[];
    const clientVisible=[];

    for(const row of rows){
      if(!gcRowInPagePeriod(row))continue;
      if(S.filters?.nts?.size && !S.filters.nts.has(String(row?.[COL.nt]||'').trim()))continue;

      const inc=normalizeNumero(row?.[COL.numero]);
      if(!inc||visibleRowKeys.has(inc))continue;

      visibleRowKeys.add(inc);
      visibleRows.push(row);
      clientVisible.push(row);
    }

    visibleRowsByClient.set(clientKey,clientVisible);
  }

  const correctionCountByClient=new Map();
  const correctionRowsByClient=new Map();

  for(const row of visibleRows){
    const st=gcIncState(row);
    if(String(st?.correcao||'')!=='Sim')continue;

    const cli=gcClientKey(row?.[COL.nCliente]);
    correctionCountByClient.set(cli,(correctionCountByClient.get(cli)||0)+1);

    if(!correctionRowsByClient.has(cli))correctionRowsByClient.set(cli,[]);
    correctionRowsByClient.get(cli).push({row,state:st});
  }

  const hasLaterRecurrentSet=new Set();
  for(const ev of confirmed){
    const inc=normalizeNumero(ev?.previous?.[COL.numero]);
    if(inc)hasLaterRecurrentSet.add(inc);
  }

  const model={
    general:[],
    evaluations,
    confirmed,
    evalByPair:new Map(),
    clients,
    rowMeta:parallel.rowMeta,
    rowsByClient:parallel.rowsByClient,
    visibleRowsByClient,
    rowByInc,
    officialClientKeys,
    visibleRows,
    visibleRowKeys,
    correctionCountByClient,
    correctionRowsByClient,
    hasLaterRecurrentSet,
    dangerousCodesCache:new Map()
  };

  GC_CORRECTION_MODEL_CACHE={key:modelKey,model};
  return model;
}

/* ---------- Correções: local + Supabase ---------- */
function gcLoadCorrectionsLocal(){
  try{
    const saved=JSON.parse(localStorage.getItem(GC_CORRECTION_STORAGE_KEY)||'{}');
    if(saved&&typeof saved==='object')S.analiseGrupoCausaCorrections={...saved,...(S.analiseGrupoCausaCorrections||{})};
  }catch(_){}
}
function gcSaveCorrectionsLocal(){
  try{localStorage.setItem(GC_CORRECTION_STORAGE_KEY,JSON.stringify(S.analiseGrupoCausaCorrections||{}))}catch(_){}
}
async function gcLoadCorrectionsServer(){
  if(S.analiseGrupoCausaCorrectionsLoaded||S.analiseGrupoCausaCorrectionsLoading)return;
  S.analiseGrupoCausaCorrectionsLoading=true;
  gcLoadCorrectionsLocal();
  try{
    const result=await callbackSupabaseRpc('analise_causa_correcoes_listar',{});
    const rows=Array.isArray(result)?result:(Array.isArray(result?.registros)?result.registros:[]);
    for(const item of rows){
      const key=String(item.pair_key||item.Pair_Key||'').trim();
      if(!key)continue;
      const value=String(item.correcao||item.Correcao||'Sem Ação');
      S.analiseGrupoCausaCorrections[key]=['Sim','Não','Sem Ação'].includes(value)?value:'Sem Ação';
    }
    S.analiseGrupoCausaCorrectionsMode='cloud';
  }catch(error){
    console.warn('Correções da Análise Causa: Supabase ainda não configurado; usando armazenamento local.',error);
    S.analiseGrupoCausaCorrectionsMode='local';
  }finally{
    S.analiseGrupoCausaCorrectionsLoaded=true;
    S.analiseGrupoCausaCorrectionsLoading=false;
    gcSaveCorrectionsLocal();
    if(S.currentTab==='analiseGrupoCausa'){
      S.renderKeys.analiseGrupoCausa='';
      renderAnaliseGrupoCausa(true);
    }
  }
}
function gcCorrectionValue(event){return S.analiseGrupoCausaCorrections[gcPairKey(event)]||'Sem Ação'}
async function gcSetCorrection(event,value){
  const allowed=['Sem Ação','Sim','Não'];
  const correcao=allowed.includes(value)?value:'Sem Ação';
  const key=gcPairKey(event);
  S.analiseGrupoCausaCorrections[key]=correcao;
  gcSaveCorrectionsLocal();
  const pageY=window.scrollY;
  S.renderKeys.analiseGrupoCausa='';
  renderAnaliseGrupoCausa(true);
  requestAnimationFrame(()=>window.scrollTo(0,pageY));
  try{
    await callbackSupabaseRpc('analise_causa_correcao_salvar',{
      p_pair_key:key,
      p_cliente:String(event.client||''),
      p_incidencia_anterior:String(event.previous?.[COL.numero]||''),
      p_incidencia_atual:String(event.current?.[COL.numero]||''),
      p_correcao:correcao
    });
    S.analiseGrupoCausaCorrectionsMode='cloud';
  }catch(error){
    S.analiseGrupoCausaCorrectionsMode='local';
    console.warn('Correção salva somente neste navegador:',error);
  }
}

/* ---------- tabela detalhada ---------- */



function gcIsValidated(row){
  return normalizeHeaderKey(row?.[COL.estado])==='VALIDADO';
}
function gcCorrectionCountForClient(client,model=null){
  const key=gcClientKey(client);
  const activeModel=model||GC_CORRECTION_MODEL_CACHE.model;
  if(activeModel?.correctionCountByClient){
    return activeModel.correctionCountByClient.get(key)||0;
  }

  // Fallback apenas se a função for chamada antes da construção do modelo.
  let n=0;
  for(const [inc,st] of Object.entries(GC_INC_STATE||{})){
    if(st?.correcao!=='Sim'||!st.posteriorCause)continue;
    const row=activeModel?.rowByInc?.get(normalizeNumero(inc));
    if(row&&gcClientKey(row?.[COL.nCliente])===key)n++;
  }
  return n;
}
function gcRowPossibleCodes(row){
  const cause=gcRowCause(row);
  return [...new Set([...gcRowGroups(row)].map(g=>gcGroupCode(g,cause)).filter(Boolean))];
}
function gcCorrectionRowTime(row){
  const candidates=[
    row?.__dataFim,
    row?.__dataInicio,
    row?.[COL.dataFim],
    row?.[COL.dataInicio]
  ];
  for(const value of candidates){
    if(value instanceof Date && !Number.isNaN(value.getTime()))return value.getTime();
    const parsed=parseDateVal(value);
    if(parsed instanceof Date && !Number.isNaN(parsed.getTime()))return parsed.getTime();
  }
  return NaN;
}

function gcRowEffectiveCodes(row,model){
  const inc=normalizeNumero(row?.[COL.numero]);
  const meta=model?.rowMeta?.get(inc);
  const active=[...(meta?.activeGroups||[])];
  const cause=gcRowCause(row);

  // Para causas multigrupo, considerar o grupo efetivamente assumido
  // pela sequência. Ex.: RAMAL/MEDIDOR dentro de uma cadeia de MEDIDOR
  // deve bloquear apenas G2; G1 continua sendo uma correção possível.
  if(active.length){
    return [...new Set(
      active.map(group=>gcGroupCode(group,cause)).filter(Boolean)
    )];
  }

  // Se a incidência ainda não teve seu contexto resolvido, mantém as
  // possibilidades originais por segurança.
  return gcRowPossibleCodes(row);
}

function gcDangerousCorrectionCodes(row,model){
  const currentInc=normalizeNumero(row?.[COL.numero]);
  const cacheKey=currentInc||gcIncKey(row);

  if(model?.dangerousCodesCache?.has(cacheKey)){
    return model.dangerousCodesCache.get(cacheKey);
  }

  const client=gcClientKey(row?.[COL.nCliente]);
  const t=gcCorrectionRowTime(row);

  // Bloqueia somente o grupo ATIVO da incidência atual.
  // Uma causa RAMAL/MEDIDOR que está atuando como MEDIDOR não pode
  // bloquear RAMAL apenas porque RAMAL também é uma possibilidade textual.
  const out=new Set(gcRowEffectiveCodes(row,model));

  for(const other of (model?.rowsByClient?.get(client)||[])){
    if(normalizeNumero(other?.[COL.numero])===currentInc)continue;

    const ot=gcCorrectionRowTime(other);
    if(!Number.isFinite(t)||!Number.isFinite(ot))continue;
    if(Math.abs(ot-t)>GROUP_REINCIDENCE_MAX_MS)continue;

    for(const code of gcRowEffectiveCodes(other,model))out.add(code);

    const st=gcIncState(other);
    if(st?.correcao==='Sim' && st?.posteriorGroup){
      const correctedCode=/^G\d+$/i.test(String(st.posteriorGroup))
        ? String(st.posteriorGroup).toUpperCase()
        : gcGroupCode(st.posteriorGroup,st.posteriorCause||'');
      if(correctedCode)out.add(correctedCode);
    }
  }

  if(model?.dangerousCodesCache){
    model.dangerousCodesCache.set(cacheKey,out);
  }
  return out;
}

function gcSafeCorrectionCodes(row,model){
  const dangerous=gcDangerousCorrectionCodes(row,model);
  return gcAllCorrectionCodes()
    .filter(code=>!dangerous.has(code))
    .sort((a,b)=>gcGroupNumber(a)-gcGroupNumber(b));
}

function gcCausesForGroupCode(code){
  if(code==='G0')return [...(S.historicalUnmappedCauses||[])];
  const result=[],seen=new Set();
  for(const [cause,group] of GC_CANONICAL_CAUSE_GROUP_RELATIONS){
    if(gcGroupCode(group,cause)!==code)continue;
    const key=normalizeHeaderKey(cause);
    if(!key||seen.has(key))continue;
    seen.add(key);result.push(String(cause).trim());
  }
  for(const [cause,group] of CAUSE_GROUP_RELATIONS||[]){
    if(gcGroupCode(group,cause)!==code)continue;
    const key=normalizeHeaderKey(cause);
    if(!key||seen.has(key))continue;
    seen.add(key);result.push(String(cause).trim());
  }
  const unique=GC_INDIVIDUAL_GROUP_CATALOG.codeToCause.get(code);
  if(unique&&!seen.has(normalizeHeaderKey(unique)))result.push(unique);
  return result.sort((a,b)=>a.localeCompare(b,'pt-BR'));
}

function openGcSuggestionGroup(code){
  const causes=gcCausesForGroupCode(code);
  document.getElementById('modalBox').classList.remove('wide');
  document.getElementById('modalTitle').textContent=code==='G0'
    ? 'G0 · Causas históricas sem reincidência'
    : `${code} · ${gcGroupLabel(code)}`;
  document.getElementById('modalBody').innerHTML=`
    <div class="gc-suggestion-modal-head">${gcGroupLogo(code,true,gcGroupLabel(code))}<b>${esc(gcGroupLabel(code))}</b></div>
    <div class="table-scroll compact"><table>
      <thead><tr><th>Grupo</th><th>Causas pertencentes ao grupo</th></tr></thead>
      <tbody>${causes.length?causes.map(c=>`<tr><td>${gcGroupLogo(code,true,c)}</td><td>${esc(c)}</td></tr>`).join(''):`<tr><td>${gcGroupLogo(code,true)}</td><td>${esc(gcGroupLabel(code))}</td></tr>`}</tbody>
    </table></div>`;
  document.getElementById('modalBg').classList.add('show');
}

function gcDirectlyInvolvedInRecurrence(row,meta,model){
  return !!(
    meta?.recurrent ||
    gcHasLaterRecurrent(row,model)
  );
}

function gcAllSuggestionCodesAscending(){
  return gcAllCorrectionCodes()
    .filter(Boolean)
    .sort((a,b)=>gcGroupNumber(a)-gcGroupNumber(b));
}

function gcSuggestionHtml(row,model,meta=null){
  const direct=gcDirectlyInvolvedInRecurrence(row,meta,model);

  // Casos que não são origem nem reincidente direto não precisam de
  // restrição preventiva: exibir todas as possibilidades de grupos.
  const options=direct
    ? gcSafeCorrectionCodes(row,model)
    : gcAllSuggestionCodesAscending();

  if(!options.length){
    return '<div class="gc-suggestion"><b>Sugestão de Correção:</b> nenhuma opção disponível.</div>';
  }

  const label=direct?'Sugestão de Correção:':'Grupos disponíveis:';

  return `<div class="gc-suggestion" title="${direct?'Só são exibidos grupos que não criariam outra reincidência. Em causas multigrupo, vale o grupo efetivamente assumido pela sequência.':'Esta incidência não participa diretamente da reincidência do ciclo; todos os grupos ficam disponíveis para correção.'}">
    <b>${label}</b>
    ${options.map(code=>`<button type="button" class="gc-suggestion-group-btn" onclick="event.stopPropagation();openGcSuggestionGroup('${code}')" title="Ver causas de ${code}">${gcGroupLogo(code,true,gcGroupLabel(code))}</button>`).join(' ')}
  </div>`;
}
function gcPreserveCorrectionViewport(callback){
  const y=window.scrollY;
  const panel=document.getElementById('panel-analiseGrupoCausa');
  const wrap=panel?.querySelector('.gc-correction-table-wrap');
  const state=wrap?{top:wrap.scrollTop,left:wrap.scrollLeft}:null;
  callback();
  requestAnimationFrame(()=>{
    window.scrollTo(window.scrollX,y);
    const next=document.querySelector('#panel-analiseGrupoCausa .gc-correction-table-wrap');
    if(next&&state){next.scrollTop=state.top;next.scrollLeft=state.left}
  });
}

function gcHasLaterRecurrent(row,model){
  const inc=normalizeNumero(row?.[COL.numero]);
  if(model?.hasLaterRecurrentSet)return model.hasLaterRecurrentSet.has(inc);
  return (model?.confirmed||[]).some(ev=>normalizeNumero(ev?.previous?.[COL.numero])===inc);
}

function gcAttendanceCard(row,meta,model,cycleNo,isFirst=false){
  const recurrent=!!meta?.recurrent;
  const ev=meta?.event||null;
  const allGroups=[...gcRowGroups(row)];
  const validated=gcIsValidated(row);
  const activeGroups=meta?.activeGroups||[];
  const st=gcIncState(row);
  const hasStoredCorrection=
    !!String(st.posteriorGroup||'').trim() &&
    !!String(st.posteriorCause||'').trim();

  // Se grupo e causa posterior existem no Supabase, a incidência é
  // necessariamente "Com Ação", mesmo que algum registro antigo tenha
  // deixado o campo correcao inconsistente.
  const correction=hasStoredCorrection?'Sim':(st.correcao||'Sem Ação');
  const feedback=st.feedback||'Sem Feedback';
  const currentCategory=st.posteriorGroup?gcGroupCode(st.posteriorGroup):'';
  const activeCategoryCodes=[...new Set((activeGroups||[]).map(g=>gcGroupCode(g,gcRowCause(row))).filter(Boolean))];
  const excludedCategoryCodes=[...gcDangerousCorrectionCodes(row,model)];
  const hasSavedCorrection=!!(st.posteriorGroup||st.posteriorCause||correction==='Sim');
  const changedBadge=hasStoredCorrection
    ? '<span class="gc-changed-badge">ALTERADO</span>'
    : '';
  // Todas as incidências exibidas podem receber Feedback.
  // VALIDADO mantém a regra anterior: não permite nova Correção.
  const canShowCorrection=!validated;
  const canShowFeedback=true;
  const process=row?.[COL.processo];
  const originalCause=row?.[COL.causa];
  const originalGroups=[...causeGroups(originalCause)];
  const posteriorCause=hasStoredCorrection?String(st.posteriorCause||'').trim():'';
  const posteriorGroup=hasStoredCorrection?String(st.posteriorGroup||'').trim():'';
  const improdutivo=!!row?.__improdutivo;
  const improdutivoBadge=improdutivo?'<span class="gc-improdutivo-badge">IMPRODUTIVO</span>':'';

  let cardClass='',badge='';
  if(recurrent){
    cardClass='recurrent';
    badge='<span class="gc-recurrent-badge">REINCIDENTE</span>';
  }else if(isFirst){
    badge='<span class="gc-initial-badge">ATENDIMENTO INICIAL</span>';
  }else{
    cardClass='origin';
    badge='<span class="gc-origin-badge">ORIGEM DE GRUPO</span>';
  }

  const inc=formatNumero(row?.[COL.numero]);
  return `<article class="gc-att-card ${cardClass} ${validated?'validated':''} ${hasStoredCorrection?'changed':''}" data-gc-inc="${esc(gcIncKey(row))}">
    <div class="gc-att-top">
      <div>
        <div class="gc-att-order">${esc(inc)} <button class="gc-inc-copy" type="button" data-copy-inc="${esc(inc)}" title="Copiar incidência">⧉</button></div>
        <div class="gc-client-inside">Cliente ${esc(gcClientKey(row?.[COL.nCliente]))}</div>
        <div class="gc-att-date">${esc(gcDate(row?.__dataFim))}</div>
      </div>
      ${badge}${changedBadge}${improdutivoBadge}${validated?'<span class="gc-validated-badge">VALIDADO</span>':''}
    </div>

    <div class="gc-att-grid">
      <div class="gc-att-field"><label>Equipe</label><div class="value">${esc(gcText(row?.[COL.equipeDesl]))}</div></div>
      <div class="gc-att-field"><label>Processo</label><div class="value">${esc(gcText(process))}</div></div>

      <div class="gc-att-field full ${(recurrent||!isFirst)?'gc-cause-highlight':''}">
        <label>${hasStoredCorrection?'Causa original':'Causa'}</label>
        <div class="value">${gcGroupLogosContext(originalGroups,hasStoredCorrection?[]:activeGroups,originalCause)} ${gcExpandableText(originalCause)}</div>
      </div>

      <div class="gc-att-field full">
        <label>${hasStoredCorrection?'Grupo original':'Grupo causa'}</label>
        <div class="value">${gcGroupBadgesContext(originalGroups,hasStoredCorrection?[]:activeGroups)}</div>
      </div>

      ${hasStoredCorrection?`
        <div class="gc-att-field full gc-posterior-cause">
          <label>Causa posterior</label>
          <div class="value">${gcGroupLogo(gcGroupCode(posteriorGroup,posteriorCause),true,posteriorCause)} ${gcExpandableText(posteriorCause)}</div>
        </div>
        <div class="gc-att-field full gc-posterior-group">
          <label>Grupo posterior</label>
          <div class="value">${gcGroupBadge(posteriorGroup,posteriorCause)}</div>
        </div>
      `:''}
    </div>

    <div class="gc-geo-box">
      <label>Observação Geonline</label>
      <div class="value">${gcExpandableText(row?.[COL.observacao])}</div>
    </div>

    <div class="gc-exec-box">
      <label>Busca Execução</label>
      <div class="value">${gcExpandableText(gcEorderObs(row))}</div>
      <div class="gc-exec-date">${esc(gcEorderDate(row))}</div>
    </div>

    ${canShowFeedback?`<div class="gc-action-box">
      ${canShowCorrection?gcSuggestionHtml(row,model,meta):''}
      <div class="gc-action-row">
        ${canShowCorrection?`<div class="gc-action-control">
          <label>Correção</label>
          <select data-gc-inc-correction="${esc(gcIncKey(row))}">
            <option ${correction==='Sem Ação'?'selected':''}>Sem Ação</option>
            <option ${correction==='Sim'?'selected':''}>Sim</option>
            <option ${correction==='Não'?'selected':''}>Não</option>
          </select>
        </div>`:''}
        <div class="gc-action-control">
          <label>Feedback Operador</label>
          <select data-gc-feedback="${esc(gcIncKey(row))}">
            <option ${feedback==='Sem Feedback'?'selected':''}>Sem Feedback</option>
            <option ${feedback==='Sim'?'selected':''}>Sim</option>
            <option ${feedback==='Não'?'selected':''}>Não</option>
          </select>
        </div>
        ${validated?'<span class="gc-validated-lock">Causa validada — correção bloqueada</span>':''}
        ${recurrent&&ev?`<span class="gc-muted">${fmtNum(ev.diasDesdeAnterior)} dia(s) desde o último atendimento de ${esc(ev.group)}</span>`:''}
      </div>

      ${canShowCorrection&&correction==='Sim'?`<div class="gc-change-editor">
        <div class="gc-change-grid">
          <div class="gc-change-field">
            <label>Grupo posterior</label>
            <select data-gc-inc-group="${esc(gcIncKey(row))}">${gcCorrectionGroupOptions(currentCategory,excludedCategoryCodes)}</select>
          </div>
          <div class="gc-change-field">
            <label>Causa posterior</label>
            <select data-gc-inc-cause="${esc(gcIncKey(row))}">${gcCauseOptionsForCategory(currentCategory,st.posteriorCause||'',excludedCategoryCodes)}</select>
          </div>
          <button type="button" class="gc-save-change" data-gc-inc-save="${esc(gcIncKey(row))}">Salvar correção</button>
        </div>
        ${hasStoredCorrection?`<div class="gc-saved-change gc-saved-change-strong">
          <b>Ação registrada na incidência ${esc(inc)}:</b>
          ${gcGroupLogo(gcGroupCode(st.posteriorGroup,st.posteriorCause),true,st.posteriorCause)}
          <span>${esc(st.posteriorCause)}</span>
          ${st.savedAt?`<small>Salva em ${esc(gcDate(st.savedAt))}</small>`:''}
        </div>`:''}
        ${hasSavedCorrection?`<button type="button" class="gc-undo-change" data-gc-inc-undo="${esc(gcIncKey(row))}">Desfazer correção</button>`:''}
      </div>`:''}
      ${canShowCorrection&&correction!=='Sim'&&hasSavedCorrection?`<button type="button" class="gc-undo-change" data-gc-inc-undo="${esc(gcIncKey(row))}">Desfazer correção</button>`:''}
    </div>`:''}
  </article>`;
}

function gcDetailTable(client,model){
  const clientRows=(client.timeline||model.rowsByClient.get(gcClientKey(client.cliente))||[])
    .slice()
    .sort((a,b)=>a.__dataFim-b.__dataFim);

  const clientConfirmed=model.confirmed
    .filter(e=>gcClientKey(e.client)===gcClientKey(client.cliente))
    .sort((a,b)=>a.current.__dataFim-b.current.__dataFim);

  const cycles=gcBuildTimelineCycles(clientRows,clientConfirmed);
  if(!cycles.length)return '<div class="gc-empty">Nenhum vínculo encontrado para este filtro.</div>';

  const confirmedCurrentKeys=new Set(clientConfirmed.map(e=>normalizeNumero(e.current?.[COL.numero])));

  const clientActionRows=model?.correctionRowsByClient?.get(gcClientKey(client.cliente))||[];

  let html='';
  if(clientActionRows.length){
    html+=`<div class="gc-client-actions-summary">
      <div class="gc-client-actions-title">Ações registradas neste filtro</div>
      <div class="gc-client-actions-list">
        ${clientActionRows.map(item=>{
          const r=item.row,st=item.state;
          const code=gcGroupCode(st.posteriorGroup,st.posteriorCause);
          return `<div class="gc-client-action-item">
            <span class="gc-client-action-inc">${esc(formatNumero(r?.[COL.numero]))}</span>
            <span>→</span>
            ${gcGroupLogo(code,true,st.posteriorCause)}
            <span>${esc(st.posteriorCause||'—')}</span>
          </div>`;
        }).join('')}
      </div>
    </div>`;
  }

  html+='<div class="gc-cycle-cards">';

  cycles.forEach((cycleRows,index)=>{
    const cycleNo=index+1;
    const cycleKeys=new Set(cycleRows.map(r=>normalizeNumero(r?.[COL.numero])));
    const cycleEvents=clientConfirmed.filter(e=>cycleKeys.has(normalizeNumero(e.current?.[COL.numero])));
    const recurrentCount=cycleEvents.length;
    const first=cycleRows[0],last=cycleRows[cycleRows.length-1];

    html+=`<section class="gc-cycle-card">
      <div class="gc-cycle-card-head">
        <strong>Ciclo ${cycleNo} · ${fmtNum(recurrentCount)} reincidência(s)</strong>
        <span>${esc(gcDateShort(first.__dataFim))} → ${esc(gcDateShort(last.__dataFim))} · memórias paralelas por grupo em janela de até 30 dias</span>
      </div>

      <div class="gc-cycle-flow">
        ${cycleRows.map((row,rowIndex)=>{
          const key=normalizeNumero(row?.[COL.numero]);
          const meta=model.rowMeta.get(key)||{
            row,
            possibleGroups:[...causeGroups(row?.[COL.causa])],
            activeGroups:[],
            status:'ORIGEM',
            recurrent:false,
            event:null
          };
          return gcAttendanceCard(row,meta,model,cycleNo,rowIndex===0);
        }).join('')}
      </div>

      <div class="gc-cycle-foot">
        <span>Cliente ${esc(client.cliente)} · todas as incidências do período são exibidas na ordem cronológica</span>
        <span>RAMAL, MEDIDOR e demais grupos mantêm referências independentes dentro de 30 dias</span>
      </div>
    </section>`;
  });

  return html+'</div>';
}

function gcExportCauseChanges(model){
  try{
    const exported=[];

    for(const row of gcCorrectionReportRows(model)){
      const status=gcCorrectionReportStatus(row);
      const st=status.state||{};
      const posteriorGroup=String(st.posteriorGroup||'').trim();
      const posteriorCause=String(st.posteriorCause||'').trim();

      exported.push({
        'Cliente':gcClientKey(row?.[COL.nCliente]),
        'Incidência':formatNumero(row?.[COL.numero]),
        'Data':gcDate(row?.__dataFim),
        'Equipe':gcText(row?.[COL.equipeDesl]),
        'Processo':gcText(row?.[COL.processo]),
        'Causa original':gcText(row?.[COL.causa]),
        'Observação Geonline':gcText(row?.[COL.observacao]),
        'Busca Execução':gcEorderObs(row),
        'Data Busca Execução':gcEorderDate(row),

        // "Houve Correção" acompanha a decisão operacional:
        // clicou Sim = Com Correção, mesmo sem conclusão.
        'Houve Correção':status.bucket==='com'?'Sim':'Não',
        'Status da análise':status.label,
        'Correção concluída':status.bucket==='com'&&status.complete?'Sim':'Não',

        'Grupo posterior':posteriorGroup,
        'Causa posterior':posteriorCause,
        'Feedback Operador':st.feedback||'Sem Feedback',
        'Registrado em':st.savedAt||''
      });
    }

    if(!exported.length){
      alert('Não há casos da Correção para exportar neste filtro.');
      return;
    }

    exported.sort((a,b)=>
      String(a['Cliente']).localeCompare(String(b['Cliente']),'pt-BR',{numeric:true}) ||
      String(a['Data']).localeCompare(String(b['Data']),'pt-BR')
    );

    if(typeof XLSX!=='undefined' && typeof exportRowsXlsx==='function'){
      exportRowsXlsx(exported,`base_correcao_reincidencias_${stamp()}.xlsx`,'Correção');
    }else{
      const headers=Object.keys(exported[0]||{});
      const escCsv=v=>{
        const s=String(v??'');
        return /[;"\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;
      };
      const csv='\ufeff'+[
        headers.map(escCsv).join(';'),
        ...exported.map(row=>headers.map(h=>escCsv(row[h])).join(';'))
      ].join('\r\n');

      const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'});
      const a=document.createElement('a');
      a.href=URL.createObjectURL(blob);
      a.download=`base_correcao_reincidencias_${stamp()}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    }
  }catch(error){
    console.error('Erro ao exportar base da Correção:',error);
    alert('Não foi possível exportar a base da Correção. '+(error?.message||String(error)));
  }
}

function gcClientSortState(){
  if(!S.analiseGrupoCausaSort)S.analiseGrupoCausaSort={key:'group',dir:1};
  return S.analiseGrupoCausaSort;
}
function gcClientMetric(c,key){
  if(key==='cliente')return String(c.cliente||'');
  if(key==='group')return c.group.length;
  if(key==='ramal')return c.ramal;
  if(key==='medidor')return c.medidor;
  if(key==='vegetacao')return c.vegetacao;
  if(key==='animais')return c.animais;
  if(key==='outros')return c.outros;
  if(key==='correcoes')return gcCorrectionCountForClient(c.cliente);
  return 0;
}
function gcSortedClients(clients){
  const s=gcClientSortState();
  return [...clients].sort((a,b)=>{
    const av=gcClientMetric(a,s.key),bv=gcClientMetric(b,s.key);
    const cmp=typeof av==='string'?av.localeCompare(bv,'pt-BR',{numeric:true}):av-bv;
    return cmp*s.dir || String(a.cliente).localeCompare(String(b.cliente),'pt-BR',{numeric:true});
  });
}
function gcSortHeader(label,key){
  const s=gcClientSortState();
  const arrow=s.key===key?(s.dir>0?' ▲':' ▼'):'';
  return `<button type="button" class="gc-sort-head" data-gc-sort="${key}">${label}${arrow}</button>`;
}
function gcClientTable(clients,kind,model){
  if(!clients.length)return '<div class="gc-empty">Nenhum cliente encontrado.</div>';

  const sorted=gcSortedClients(clients);

  // Na aba Todos, manter um ponteiro visual para o caso em análise e o próximo.
  if(kind==='todos'){
    const visibleIds=sorted.map(c=>String(c.cliente));

    // Se o cliente atual acabou de sair de Todos (foi classificado),
    // promover automaticamente o que estava marcado como Próxima.
    if(
      S.analiseGrupoCausaCurrentClient &&
      !visibleIds.includes(String(S.analiseGrupoCausaCurrentClient))
    ){
      const promoted=visibleIds.includes(String(S.analiseGrupoCausaNextClient))
        ? String(S.analiseGrupoCausaNextClient)
        : '';

      S.analiseGrupoCausaCurrentClient=promoted;

      if(promoted){
        const idx=visibleIds.indexOf(promoted);
        S.analiseGrupoCausaNextClient=idx>=0&&idx+1<visibleIds.length
          ? visibleIds[idx+1]
          : '';
      }else{
        S.analiseGrupoCausaNextClient='';
      }
    }

    // Se o "próximo" também saiu por outra atualização, recalcular pelo atual.
    if(
      S.analiseGrupoCausaCurrentClient &&
      !visibleIds.includes(String(S.analiseGrupoCausaNextClient))
    ){
      const idx=visibleIds.indexOf(String(S.analiseGrupoCausaCurrentClient));
      S.analiseGrupoCausaNextClient=idx>=0&&idx+1<visibleIds.length
        ? visibleIds[idx+1]
        : '';
    }
  }

  return `<div class="gc-table-wrap gc-correction-table-wrap"><table class="gc-table gc-correction-summary"><thead><tr>
    <th>${gcSortHeader('Cliente','cliente')}</th>
    <th>${gcSortHeader('Reinc. Grupo','group')}</th>
    <th>${gcSortHeader('Ramal','ramal')}</th>
    <th>${gcSortHeader('Medidor','medidor')}</th>
    <th>${gcSortHeader('Vegetação','vegetacao')}</th>
    <th>${gcSortHeader('Animais','animais')}</th>
    <th>${gcSortHeader('Outros','outros')}</th>
    ${kind==='sem'||kind==='com'?'<th>Reporte</th>':''}
  </tr></thead><tbody>${sorted.map(c=>{
    const key=`${kind}:${c.cliente}`,open=S.analiseGrupoCausaExpanded.has(key);
    const isCurrent=kind==='todos'&&String(c.cliente)===String(S.analiseGrupoCausaCurrentClient||'');
    const isNext=kind==='todos'&&String(c.cliente)===String(S.analiseGrupoCausaNextClient||'');
    const marker=isCurrent
      ? '<span class="gc-analysis-marker current">ANÁLISE ATUAL</span>'
      : isNext
        ? '<span class="gc-analysis-marker next">PRÓXIMA</span>'
        : '';
    const detailColspan=(kind==='sem'||kind==='com')?8:7;
    const detail=open?`<tr class="gc-detail ${isCurrent?'gc-detail-current':isNext?'gc-detail-next':''}"><td colspan="${detailColspan}">${gcDetailTable(c,model)}</td></tr>`:'';

    return `<tr class="gc-row ${isCurrent?'gc-row-current':isNext?'gc-row-next':''}" data-gc-client="${encodeURIComponent(c.cliente)}" data-gc-kind="${kind}">
      <td><b>${open?'▾':'▸'} ${esc(c.cliente)}</b> ${marker}</td>
      <td>${fmtNum(c.group.length)}</td>
      <td>${fmtNum(c.ramal)}</td>
      <td>${fmtNum(c.medidor)}</td>
      <td>${fmtNum(c.vegetacao)}</td>
      <td>${fmtNum(c.animais)}</td>
      <td>${fmtNum(c.outros)}</td>
      ${kind==='sem'||kind==='com'?`<td class="gc-cancel-cell"><button type="button" class="gc-cancel-report" data-gc-cancel-client="${encodeURIComponent(c.cliente)}" data-gc-cancel-kind="${kind}" title="Cancelar reporte e voltar para Todos">Cancelar reporte</button></td>`:''}
    </tr>${detail}`;
  }).join('')}</tbody></table></div>`;
}





function diagnosticoAgostoCorrecaoVsIndicador(ano=2026,mes=8){
  const universe=buildConexaoGrupoUniverse()||[];

  const indicador=universe.filter(row=>{
    if(isAtendimentoRemoto(row,COL2.causa))return false;
    return Number(row.__ano)===Number(ano)&&Number(row.__mes)===Number(mes);
  });

  const model=gcBuildModel();
  const correcao=model.confirmed.filter(ev=>{
    const d=ev?.current?.__dataFim;
    return d instanceof Date &&
      d.getFullYear()===Number(ano) &&
      d.getMonth()+1===Number(mes);
  });

  return {
    ano,mes,
    indicador:indicador.length,
    correcao:correcao.length,
    diferenca:correcao.length-indicador.length
  };
}

function diagnosticoCorrecaoVsDashboard(){
  const model=gcBuildModel();
  const reports=gcCorrectionReportRows(model);
  const status=gcCorrectionStatusStats(model);

  return {
    periodoCorrecao:{
      inicio:S.analiseGrupoCausaDateFrom||'Todos',
      fim:S.analiseGrupoCausaDateTo||'Todos'
    },
    reincidenciasCorrecao:model.confirmed.length,
    clientesReincidentes:new Set(model.confirmed.map(e=>gcClientKey(e.client))).size,
    reportesVisiveis:reports.length,
    semCorrecao:status.semCorrecao,
    comCorrecao:status.comCorrecao,
    comCorrecaoSemConclusao:status.comSemConclusao,
    comCorrecaoConcluida:status.comConcluida
  };
}

function diagnosticoCompatibilidadeCorrecao(){
  const model=gcBuildModel();
  const officialKeys=gcOfficialConnectionGroupCurrentKeys();
  return {
    periodo:{
      inicio:S.analiseGrupoCausaDateFrom||'Todos',
      fim:S.analiseGrupoCausaDateTo||'Todos'
    },
    reincidenciasOficiaisNoUniverso:officialKeys.size,
    reincidenciasNaCorrecaoPeriodo:model.confirmed.length,
    clientesNaCorrecao:model.clients.filter(c=>c.group.length>0).length
  };
}

function diagnosticoAbasCorrecao(){
  const model=gcBuildModel();
  const out={todos:0,semCorrecao:0,comCorrecao:0,acoesSalvas:0,clientesComAcao:[]};

  for(const client of model.clients.filter(c=>c.group.length>0)){
    const rows=model.rowsByClient?.get(gcClientKey(client.cliente))||[];
    let hasNo=false,hasYes=false,acoes=[];

    for(const row of rows){
      if(!gcRowInPagePeriod(row))continue;
      const st=gcIncState(row);
      const pg=String(st?.posteriorGroup||'').trim();
      const pc=String(st?.posteriorCause||'').trim();
      const saved=(!!pg&&!!pc)||(String(st?.correcao||'')==='Sim'&&!!pc);

      if(saved){
        hasYes=true;
        out.acoesSalvas++;
        acoes.push({
          incidencia:row?.[COL.numero],
          grupo:pg,
          causa:pc,
          correcao:st?.correcao
        });
      }else if(String(st?.correcao||'Sem Ação')==='Não'){
        hasNo=true;
      }
    }

    if(hasYes){
      out.comCorrecao++;
      out.clientesComAcao.push({cliente:client.cliente,acoes});
    }else if(hasNo)out.semCorrecao++;
    else out.todos++;
  }
  return out;
}



async function gcCancelClientReport(client,kind,model){
  const clientKey=gcClientKey(client);
  const rows=model?.visibleRowsByClient?.get(clientKey)||[];
  const targets=[];

  for(const row of rows){
    if(!gcRowInPagePeriod(row))continue;
    if(S.filters?.nts?.size && !S.filters.nts.has(String(row?.[COL.nt]||'').trim()))continue;

    const st=gcIncState(row);
    const posteriorGroup=String(st?.posteriorGroup||'').trim();
    const posteriorCause=String(st?.posteriorCause||'').trim();
    const hasCorrection=!!posteriorGroup&&!!posteriorCause;
    const isSemCorrecao=String(st?.correcao||'Sem Ação')==='Não';

    if(kind==='com' && hasCorrection)targets.push(row);
    if(kind==='sem' && !hasCorrection && isSemCorrecao)targets.push(row);
  }

  if(!targets.length)return false;

  for(const row of targets){
    await gcSaveIncState(row,{
      correcao:'Sem Ação',
      posteriorGroup:'',
      posteriorCause:''
    });
  }

  return true;
}

function gcCorrectionReportRows(model){
  return model?.visibleRows||[];
}

function gcCorrectionReportStatus(row){
  const st=gcIncState(row);
  const decision=String(st?.correcao||'Sem Ação');
  const pg=String(st?.posteriorGroup||'').trim();
  const pc=String(st?.posteriorCause||'').trim();

  if(decision==='Sim'){
    return {
      bucket:'com',
      complete:!!pg&&!!pc,
      label:(pg&&pc)?'Com Correção - Concluída':'Com Correção - Sem Conclusão',
      state:st
    };
  }

  if(decision==='Não'){
    return {
      bucket:'sem',
      complete:false,
      label:'Sem Correção',
      state:st
    };
  }

  return {
    bucket:'todos',
    complete:false,
    label:'Sem Ação',
    state:st
  };
}

function gcCorrectionStatusStats(model){
  let semCorrecao=0;
  let comCorrecao=0;
  let comSemConclusao=0;
  let comConcluida=0;

  for(const row of gcCorrectionReportRows(model)){
    const status=gcCorrectionReportStatus(row);

    if(status.bucket==='sem'){
      semCorrecao++;
    }else if(status.bucket==='com'){
      comCorrecao++;
      if(status.complete)comConcluida++;
      else comSemConclusao++;
    }
  }

  const total=semCorrecao+comCorrecao;

  return {
    semCorrecao,
    comCorrecao,
    comSemConclusao,
    comConcluida,
    total,
    pctSem:total?semCorrecao/total*100:0,
    pctCom:total?comCorrecao/total*100:0
  };
}

function renderAnaliseGrupoCausa(fromAsync=false){
  const el=document.getElementById('panel-analiseGrupoCausa');if(!el)return;
  try{
  if(!S.analiseGrupoCausaCorrectionsLoaded&&!S.analiseGrupoCausaCorrectionsLoading)gcLoadCorrectionsServer();
  if(!GC_CAUSE_CHANGES_SERVER_LOADED&&!GC_CAUSE_CHANGES_SERVER_LOADING)gcLoadCauseChangesServer();
  if(!GC_INC_STATE_SERVER_LOADED&&!GC_INC_STATE_SERVER_LOADING)gcLoadIncStateServer();
  if(!S.baseCompleta.length){
    el.innerHTML='<div class="gc-page"><div class="gc-card"><div class="gc-empty">Aguardando a Base de Incidências.</div></div></div>';
    return;
  }
  const model=gcBuildModel();
  const q=String(S.analiseGrupoCausaSearch||'').trim().toLowerCase();
  let clients=model.clients;
  if(q)clients=clients.filter(c=>String(c.cliente).toLowerCase().includes(q));
  let ativos=clients.filter(c=>c.group.length>0);
  const actionFilter=S.analiseGrupoCausaActionFilter||'todos';
  const statusStats=gcCorrectionStatusStats(model);

  // Status das abas:
  // - Todos: somente pendentes / Sem Ação (inclui 'Sim' ainda não concluído, para permitir terminar a edição)
  // - Sem Correção: ação registrada como 'Não'
  // - Com Correção: correção concluída com grupo + causa posterior salvos
  const gcClientActionBucket=(client)=>{
    const clientKey=gcClientKey(client);
    const rows=model?.visibleRowsByClient?.get(clientKey)||[];

    let hasNo=false;
    let hasIncomplete=false;
    let hasComplete=false;

    for(const row of rows){
      const status=gcCorrectionReportStatus(row);
      if(status.bucket==='com'){
        if(status.complete)hasComplete=true;
        else hasIncomplete=true;
      }else if(status.bucket==='sem'){
        hasNo=true;
      }
    }

    if(hasComplete)return 'com';

    if(hasIncomplete){
      const currentOpen=
        String(S.analiseGrupoCausaCurrentClient||'')===String(client) &&
        [...S.analiseGrupoCausaExpanded].some(k=>k===`todos:${client}`);

      return currentOpen?'todos':'com';
    }

    if(hasNo)return 'sem';
    return 'todos';
  };

  ativos=ativos.filter(c=>gcClientActionBucket(c.cliente)===actionFilter);
  el.innerHTML=`<div class="gc-page">
    <div class="gc-filters">
      <div class="gc-filter-field"><label>Data inicial</label><input type="date" id="gcDateFrom" value="${esc(S.analiseGrupoCausaDateFrom||'')}"></div>
      <div class="gc-filter-field"><label>Data final</label><input type="date" id="gcDateTo" value="${esc(S.analiseGrupoCausaDateTo||'')}"></div>
      <div class="gc-filter-field"><label>NT</label><select id="gcNtFilter">
        <option value="">Todos</option>
        ${(S.distinct.nts||[]).map(nt=>`<option value="${esc(nt)}" ${S.filters?.nts?.has(nt)?'selected':''}>${esc(nt)}</option>`).join('')}
      </select></div>
      <label class="gc-filter-check" title="A Reincidência por Grupo considera somente continuidades confirmadas">
        <input type="checkbox" checked disabled> Continuidade
      </label>
      <button class="gc-filter-clear" id="gcDateClear">Limpar período</button>
      <span class="gc-save-mode ${S.analiseGrupoCausaCorrectionsMode==='cloud'?'cloud':''}">${S.analiseGrupoCausaCorrectionsMode==='cloud'?'● Correções sincronizadas no Supabase':'● Correções salvas neste navegador'}</span>
    </div>

    <div class="gc-note">
      <b>Reincidência por Grupo usa memória independente para cada grupo:</b> RAMAL, MEDIDOR e os demais grupos mantêm sua própria última incidência válida por até 30 dias.
      Por isso, atendimentos de outro grupo no meio da linha do tempo <b>não apagam</b> a referência anterior.
      Causas que pertencem a mais de um grupo mostram todas as possibilidades; o grupo usado fica colorido e os demais ficam em cinza. As correções podem ser feitas tanto no reincidente quanto na incidência de origem.
      Ao expandir um cliente, todas as incidências do ciclo são exibidas em ordem cronológica.
    </div>

    <div class="gc-status-cards">
      <div class="gc-status-card">
        <div class="label">SEM CORREÇÃO</div>
        <div class="value">${fmtNum(statusStats.semCorrecao)}</div>
        <div class="sub">${fmtPct(statusStats.pctSem)} de Sem Correção + Com Correção</div>
      </div>
      <div class="gc-status-card">
        <div class="label">COM CORREÇÃO</div>
        <div class="value">${fmtNum(statusStats.comCorrecao)}</div>
        <div class="sub">${fmtPct(statusStats.pctCom)} de Sem Correção + Com Correção</div>
      </div>
      <div class="gc-status-card warning">
        <div class="label">COM CORREÇÃO · SEM CONCLUSÃO</div>
        <div class="value">${fmtNum(statusStats.comSemConclusao)}</div>
        <div class="sub">Sim marcado, sem grupo/causa finalizados</div>
      </div>
      <div class="gc-status-card success">
        <div class="label">COM CORREÇÃO · CONCLUÍDA</div>
        <div class="value">${fmtNum(statusStats.comConcluida)}</div>
        <div class="sub">Grupo e causa posterior salvos</div>
      </div>
    </div>

    <section class="gc-card">
      <div class="gc-head"><div>
        <div class="gc-title">Correção de reincidências por Grupo</div>
        <div class="gc-sub">${fmtNum(ativos.length)} cliente(s) · ${fmtNum(model.confirmed.length)} reincidência(s) · mesmo universo do indicador Reincidência Conexão por Grupo · ao abrir um cliente, o anterior é fechado</div>
      </div><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <div class="gc-action-tabs" role="group" aria-label="Filtrar correções">
          <button type="button" data-gc-action-filter="todos" class="${actionFilter==='todos'?'active':''}">Todos</button>
          <button type="button" data-gc-action-filter="sem" class="${actionFilter==='sem'?'active':''}">Sem Correção</button>
          <button type="button" data-gc-action-filter="com" class="${actionFilter==='com'?'active':''}">Com Correção</button>
        </div>
        <button type="button" class="gc-export-changes" id="gcExportCauseChanges">Exportar base</button>
        <input class="gc-search" id="gcSearch" value="${esc(S.analiseGrupoCausaSearch||'')}" placeholder="Buscar número do cliente">
      </div></div>
      ${gcClientTable(ativos,actionFilter,model)}
    </section>

    ${gcCauseReferenceTable()}
  </div>`;

  const search=document.getElementById('gcSearch');
  if(search){
    let timer;
    search.oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>{S.analiseGrupoCausaSearch=search.value;S.renderKeys.analiseGrupoCausa='';renderAnaliseGrupoCausa()},160)};
  }
  const df=document.getElementById('gcDateFrom'),dt=document.getElementById('gcDateTo'),clear=document.getElementById('gcDateClear'),ntFilter=document.getElementById('gcNtFilter');
  if(ntFilter)ntFilter.onchange=()=>{
    S.filters.nts=new Set(ntFilter.value?[ntFilter.value]:[]);
    gcInvalidateCorrectionModel();
    S.renderKeys.analiseGrupoCausa='';
    renderAnaliseGrupoCausa();
  };
  if(df)df.onchange=()=>{S.analiseGrupoCausaDateFrom=df.value||'';S.renderKeys.analiseGrupoCausa='';renderAnaliseGrupoCausa()};
  if(dt)dt.onchange=()=>{S.analiseGrupoCausaDateTo=dt.value||'';S.renderKeys.analiseGrupoCausa='';renderAnaliseGrupoCausa()};
  if(clear)clear.onclick=()=>{S.analiseGrupoCausaDateFrom='';S.analiseGrupoCausaDateTo='';S.renderKeys.analiseGrupoCausa='';renderAnaliseGrupoCausa()};

  el.querySelectorAll('[data-gc-action-filter]').forEach(btn=>btn.onclick=(event)=>{
    event.stopPropagation();
    S.analiseGrupoCausaActionFilter=btn.dataset.gcActionFilter||'todos';
    S.analiseGrupoCausaExpanded.clear();
    S.renderKeys.analiseGrupoCausa='';
    renderAnaliseGrupoCausa();
  });

  el.querySelectorAll('[data-gc-cancel-client]').forEach(button=>button.onclick=async(event)=>{
    event.stopPropagation();

    const client=decodeURIComponent(button.dataset.gcCancelClient||'');
    const kind=button.dataset.gcCancelKind||'';

    if(!client || !['sem','com'].includes(kind))return;

    const ok=window.confirm(
      kind==='com'
        ? 'Cancelar esta correção e devolver o cliente para a aba Todos como Sem Ação?'
        : 'Cancelar este reporte de Sem Correção e devolver o cliente para a aba Todos como Sem Ação?'
    );
    if(!ok)return;

    button.disabled=true;
    button.textContent='Cancelando…';

    try{
      const changed=await gcCancelClientReport(client,kind,model);
      if(!changed)return;

      // Remove qualquer expansão antiga e volta imediatamente para Todos.
      S.analiseGrupoCausaExpanded.clear();
      S.analiseGrupoCausaActionFilter='todos';
      S.analiseGrupoCausaCurrentClient=String(client);
      S.analiseGrupoCausaNextClient='';
      S.renderKeys.analiseGrupoCausa='';
      renderAnaliseGrupoCausa(true);
    }catch(error){
      console.error('Erro ao cancelar reporte:',error);
      alert('Não foi possível cancelar o reporte. '+(error?.message||String(error)));
      button.disabled=false;
      button.textContent='Cancelar reporte';
    }
  });

  el.querySelectorAll('[data-gc-client]').forEach(tr=>tr.onclick=(event)=>{
    if(event.target.closest('select,button,details,summary,input,a'))return;
    event.preventDefault();
    const cli=decodeURIComponent(tr.dataset.gcClient||''),kind=tr.dataset.gcKind||'',key=`${kind}:${cli}`;

    if(kind==='todos'){
      const rows=[...el.querySelectorAll('.gc-correction-summary > tbody > tr.gc-row[data-gc-kind="todos"]')];
      const idx=rows.indexOf(tr);
      const nextRow=idx>=0?rows[idx+1]:null;

      S.analiseGrupoCausaCurrentClient=cli;
      S.analiseGrupoCausaNextClient=nextRow
        ? decodeURIComponent(nextRow.dataset.gcClient||'')
        : '';
    }

    const wasOpen=S.analiseGrupoCausaExpanded.has(key);
    const y=window.scrollY;
    const wrap=el.querySelector('.gc-correction-table-wrap');
    const scrollTop=wrap?.scrollTop||0,scrollLeft=wrap?.scrollLeft||0;

    S.analiseGrupoCausaExpanded.clear();
    if(!wasOpen)S.analiseGrupoCausaExpanded.add(key);
    S.renderKeys.analiseGrupoCausa='';
    renderAnaliseGrupoCausa();

    requestAnimationFrame(()=>{
      window.scrollTo(window.scrollX,y);
      const next=document.querySelector('#panel-analiseGrupoCausa .gc-correction-table-wrap');
      if(next){next.scrollTop=scrollTop;next.scrollLeft=scrollLeft}
    });
  });

  el.querySelectorAll('[data-gc-sort]').forEach(button=>button.onclick=(event)=>{
    event.stopPropagation();
    const key=button.dataset.gcSort;
    const s=gcClientSortState();
    if(s.key===key)s.dir*=-1;else S.analiseGrupoCausaSort={key,dir:1};
    const y=window.scrollY;
    const wrap=el.querySelector('.gc-correction-table-wrap');
    const top=wrap?.scrollTop||0,left=wrap?.scrollLeft||0;
    S.renderKeys.analiseGrupoCausa='';
    renderAnaliseGrupoCausa();
    requestAnimationFrame(()=>{
      window.scrollTo(window.scrollX,y);
      const next=document.querySelector('#panel-analiseGrupoCausa .gc-correction-table-wrap');
      if(next){next.scrollTop=top;next.scrollLeft=left}
    });
  });

  el.querySelectorAll('[data-copy-inc]').forEach(button=>button.onclick=async(event)=>{
    event.stopPropagation();
    const value=button.dataset.copyInc||'';
    try{
      await navigator.clipboard.writeText(value);
      const old=button.textContent;button.textContent='✓';
      setTimeout(()=>button.textContent=old,900);
    }catch(_){
      const ta=document.createElement('textarea');ta.value=value;document.body.appendChild(ta);ta.select();document.execCommand('copy');ta.remove();
    }
  });

  function gcRerenderKeepIncidencePosition(inc){
    const incKey=normalizeNumero(inc);
    const currentCard=el.querySelector(`[data-gc-inc="${CSS.escape(String(incKey))}"]`) || el.querySelector(`[data-gc-inc="${CSS.escape(String(inc))}"]`);
    const oldTop=currentCard?.getBoundingClientRect().top ?? null;
    const wrap=el.querySelector('.gc-correction-table-wrap');
    const oldWrapTop=wrap?.getBoundingClientRect().top ?? null;
    const tableTop=wrap?.scrollTop||0;
    const tableLeft=wrap?.scrollLeft||0;
    const oldWindowX=window.scrollX;
    const oldWindowY=window.scrollY;

    S.renderKeys.analiseGrupoCausa='';
    renderAnaliseGrupoCausa(true);

    requestAnimationFrame(()=>{
      const nextWrap=document.querySelector('#panel-analiseGrupoCausa .gc-correction-table-wrap');
      if(nextWrap){nextWrap.scrollTop=tableTop;nextWrap.scrollLeft=tableLeft}

      const nextCard=document.querySelector(`#panel-analiseGrupoCausa [data-gc-inc="${CSS.escape(String(incKey))}"]`) || document.querySelector(`#panel-analiseGrupoCausa [data-gc-inc="${CSS.escape(String(inc))}"]`);
      if(nextCard && oldTop!=null){
        const newTop=nextCard.getBoundingClientRect().top;
        window.scrollBy(0,newTop-oldTop);
        return;
      }

      // Se o registro mudou de aba e deixou de existir na tela, mantém o viewport da tabela.
      if(nextWrap && oldWrapTop!=null){
        const delta=nextWrap.getBoundingClientRect().top-oldWrapTop;
        window.scrollTo(oldWindowX,Math.max(0,oldWindowY+delta));
      }else{
        window.scrollTo(oldWindowX,oldWindowY);
      }
    });
  }

  el.querySelectorAll('[data-gc-inc-correction]').forEach(select=>select.onchange=async(event)=>{
    event.stopPropagation();
    const inc=select.dataset.gcIncCorrection;
    const row=model?.rowByInc?.get(normalizeNumero(inc)) || (S.baseCompleta||[]).find(r=>normalizeNumero(r?.[COL.numero])===normalizeNumero(inc));
    if(!row||gcIsValidated(row))return;
    await gcSaveIncState(row,{correcao:select.value});
    gcRerenderKeepIncidencePosition(inc);
  });

  el.querySelectorAll('[data-gc-feedback]').forEach(select=>select.onchange=(event)=>{
    event.stopPropagation();
    const inc=select.dataset.gcFeedback;
    const row=model?.rowByInc?.get(normalizeNumero(inc)) || null;
    if(!row)return;

    // Feedback não altera grupos/reincidências: salva sem reconstruir a tela.
    gcSaveIncState(row,{feedback:select.value});
  });

  el.querySelectorAll('[data-gc-inc-group]').forEach(select=>select.onchange=(event)=>{
    event.stopPropagation();
    const inc=select.dataset.gcIncGroup;
    const causeSelect=el.querySelector(`[data-gc-inc-cause="${CSS.escape(inc)}"]`);
    const row=model?.rowByInc?.get(normalizeNumero(inc)) || (S.baseCompleta||[]).find(r=>normalizeNumero(r?.[COL.numero])===normalizeNumero(inc));
    const excludedCodes=row?[...gcDangerousCorrectionCodes(row,model)]:[];
    if(causeSelect)causeSelect.innerHTML=gcCauseOptionsForCategory(select.value,'',excludedCodes);
  });

  el.querySelectorAll('[data-gc-inc-save]').forEach(button=>button.onclick=async(event)=>{
    event.stopPropagation();
    const inc=button.dataset.gcIncSave;
    const row=model?.rowByInc?.get(normalizeNumero(inc)) || (S.baseCompleta||[]).find(r=>normalizeNumero(r?.[COL.numero])===normalizeNumero(inc));
    const groupSelect=el.querySelector(`[data-gc-inc-group="${CSS.escape(inc)}"]`);
    const causeSelect=el.querySelector(`[data-gc-inc-cause="${CSS.escape(inc)}"]`);
    if(!row||!groupSelect||!causeSelect||gcIsValidated(row))return;
    if(!groupSelect.value||!causeSelect.value){alert('Selecione o grupo e a causa posterior.');return}
    const [encodedGroup,encodedCause]=String(causeSelect.value).split('|||');
    const actualGroup=decodeURIComponent(encodedGroup||'');
    const actualCause=decodeURIComponent(encodedCause||'');
    await gcSaveIncState(row,{
      correcao:'Sim',
      posteriorGroup:actualGroup||gcActualGroupFromCategory(groupSelect.value,actualCause),
      posteriorCause:actualCause
    });
    gcRerenderKeepIncidencePosition(inc);
  });

  el.querySelectorAll('[data-gc-inc-undo]').forEach(button=>button.onclick=async(event)=>{
    event.stopPropagation();
    const inc=button.dataset.gcIncUndo;
    const row=model?.rowByInc?.get(normalizeNumero(inc)) || (S.baseCompleta||[]).find(r=>normalizeNumero(r?.[COL.numero])===normalizeNumero(inc));
    if(!row||gcIsValidated(row))return;
    await gcSaveIncState(row,{
      correcao:'Sem Ação',
      posteriorGroup:'',
      posteriorCause:''
    });
    gcRerenderKeepIncidencePosition(inc);
  });

  const exportChanges=document.getElementById('gcExportCauseChanges');
  if(exportChanges)exportChanges.onclick=()=>{
    const exportModel=gcBuildModel();
    gcExportCauseChanges(exportModel);
  };
  }catch(error){
    console.error('Erro ao renderizar Correção:',error);
    el.innerHTML=`<div class="gc-page"><div class="gc-card"><div class="gc-empty">
      <b>Não foi possível montar a página Correção.</b><br>
      <span style="font-size:11px">${esc(error?.message||String(error))}</span>
    </div></div></div>`;
  }
}


/* ============================================================
   14C. ORDEM 2 — VISÃO GERAL E DIAGNÓSTICO
   ============================================================ */
const ORDER2_COLORS={inc:'#c9ddd5',order:'#df741d',rate:'#00764f',prior:'#103b82',a:'#08a9e2',b:'#0b4781',c:'#00a34b',bad:'#c93632',warn:'#e67a19'};
/* Regra e referência temporal exclusivas da aba Ordem 2. Centralizar estes
   critérios evita divergências entre cards, gráficos, filtros e exportações. */
const ORDER2_MONTH_KEYS={JAN:1,JANEIRO:1,FEV:2,FEVEREIRO:2,MAR:3,MARCO:3,ABR:4,ABRIL:4,MAI:5,MAIO:5,JUN:6,JUNHO:6,JUL:7,JULHO:7,AGO:8,AGOSTO:8,SET:9,SETEMBRO:9,OUT:10,OUTUBRO:10,NOV:11,NOVEMBRO:11,DEZ:12,DEZEMBRO:12};
function order2ReferenceYear(row){const raw=row&&row[COL.ano],number=Number(raw);if(Number.isInteger(number)&&number>=2000&&number<=2100)return number;const match=String(raw??'').match(/(?:19|20)\d{2}/);return match?Number(match[0]):null}
function order2ReferenceMonth(row){const raw=row&&row[COL.mes],number=Number(raw);if(Number.isInteger(number)&&number>=1&&number<=12)return number;return ORDER2_MONTH_KEYS[normalizeHeaderKey(raw)]||null}
function isOrder2Incident(row){return !!row&&normalizeHeaderKey(row[COL.comEquipe])==='COMEQUIPE'&&!!order2ReferenceYear(row)&&!!order2ReferenceMonth(row)}
function isOrder2Flagged(row){return !!row&&normalizeHeaderKey(row[COL.comEquipe])==='COMEQUIPE'&&normalizeHeaderKey(row[COL.ordem2Obs])==='SIM'&&normalizeHeaderKey(row[COL.dt])==='NAO'&&normalizeHeaderKey(row[COL.causasOrdem2])==='CONSIDERAR'}
function isOrder2ExcludedCause(row){return normalizeHeaderKey(row&&row[COL.causasOrdem2])==='DESCONSIDERAR'}
function isOrder2ExcludedCandidate(row){return isOrder2Incident(row)&&isOrder2ExcludedCause(row)}
function isOrder2Row(row){
  if(!isOrder2Incident(row)||!isOrder2Flagged(row))return false;
  /* A classificação Viatura Ordem2 não é retroativa. Em 2025, aplicar o
     recorte das quatro viaturas transforma 1.625 casos em apenas 485. Por
     isso o histórico de 2025 respeita exclusivamente os quatro critérios
     oficiais; a partir de 2026 permanece o universo analítico por viatura. */
  if(order2ReferenceYear(row)===2025)return true;
  return['4x4','Leve','Metrop','Pesado'].includes(order2Vehicle(row));
}
function order2Turno(row){const turno=normalizeTurno(row&&row[COL.turnoHoraFim]);return ['Turno A','Turno B','Turno C'].includes(turno)?turno:''}
function order2Vehicle(row){const raw=String(row&&row[COL.viaturaOrdem2]||'').trim(),n=normalizeHeaderKey(raw);if(!n||n.includes('FORADOPADRAO'))return'';if(n.includes('TRACION')||n==='4X4')return'4x4';if(n.includes('PESAD'))return'Pesado';if(n.includes('METROP'))return'Metrop';if(n.includes('LEVE'))return'Leve';return raw}
function order2VehiclePanelRows(rows){const f=S.order2UI;return(rows||[]).filter(row=>{const className=String(row[COL.viaturaOrdem2]||'').trim();if(!order2Vehicle(row))return false;if(f.vehicleOrder2Filter&&className!==f.vehicleOrder2Filter)return false;return true})}
function order2VehicleSourceRows(ignorePeriod=false){return order2FilteredRows(ignorePeriod).filter(order2Vehicle)}
function order2VehicleMetric(rows){const map=new Map();for(const row of rows||[]){const key=order2Vehicle(row);if(!key)continue;if(!map.has(key))map.set(key,{name:key,incidents:0,orders:0,rows:[],orderRows:[]});const item=map.get(key);item.incidents++;item.rows.push(row);if(isOrder2Row(row)){item.orders++;item.orderRows.push(row)}}return[...map.values()].map(item=>({...item,rate:item.incidents?item.orders/item.incidents*100:0}))}
function order2SelectedMonths(){const f=S.order2UI||{},raw=Array.isArray(f.months)?f.months:(f.month?[f.month]:[]);return[...new Set(raw.map(Number).filter(v=>v>=1&&v<=12))].sort((a,b)=>a-b)}
function order2MonthSelectionLabel(){const months=order2SelectedMonths();if(!months.length)return'Meses';if(months.length===12)return'Todos os meses';if(months.length===1)return MESES_NOMES[months[0]];if(months.length===2)return months.map(m=>MESES_NOMES[m].slice(0,3)).join(' + ');const contiguous=months.every((m,i)=>i===0||m===months[i-1]+1);return contiguous?`${MESES_NOMES[months[0]].slice(0,3)}–${MESES_NOMES[months.at(-1)].slice(0,3)}`:`${months.length} meses selecionados`}
function order2MonthFilterHtml(){const selected=new Set(order2SelectedMonths());return`<details class="o2-months"><summary>${esc(order2MonthSelectionLabel())}</summary><div class="o2-month-box" onclick="event.stopPropagation()"><div class="o2-month-grid">${Array.from({length:12},(_,i)=>i+1).map(m=>`<label class="o2-month-option"><input type="checkbox" data-o2-month value="${m}" ${selected.has(m)?'checked':''}>${MESES_NOMES[m]}</label>`).join('')}</div><div class="o2-month-actions"><button type="button" id="o2MonthClear">Todos</button><button type="button" class="primary" id="o2MonthApply">Aplicar</button></div></div></details>`}
function order2UiMatch(row,ignorePeriod=false){
  const f=S.order2UI,d=row.__dataFim;
  if(!ignorePeriod){const months=order2SelectedMonths(),year=order2ReferenceYear(row),month=order2ReferenceMonth(row);if(f.year&&year!==Number(f.year))return false;if(months.length&&!months.includes(month))return false;if(f.dateFrom&&(!d||d<new Date(f.dateFrom+'T00:00:00')))return false;if(f.dateTo&&(!d||d>new Date(f.dateTo+'T23:59:59')))return false}
  if(f.team&&String(row[COL.equipeOrdem2]||'')!==f.team)return false;
  if(f.cause&&String(row[COL.causa]||'')!==f.cause)return false;
  if(f.process&&String(row[COL.processoOrdem2]||'')!==f.process)return false;
  if(f.turno&&order2Turno(row)!==f.turno)return false;
  if(f.client&&!String(row[COL.nCliente]||'').toLowerCase().includes(String(f.client).toLowerCase()))return false;
  return true;
}
function order2FilteredRows(ignorePeriod=false){return S.baseCompleta.filter(row=>isOrder2Incident(row)&&order2UiMatch(row,ignorePeriod))}
/* O comparativo histórico ignora Ano, Mês e período personalizado da barra
   global, mas preserva os filtros dimensionais (equipe, causa, processo,
   turno e cliente). Assim Ano=2026 nunca elimina a série de 2025. */
function order2ComparisonSourceRows(){return order2FilteredRows(true)}
function order2Rows(){const incidence=order2FilteredRows(false);return{incidence,orders:incidence.filter(isOrder2Row),excluded:incidence.filter(isOrder2ExcludedCandidate)}}
function order2UniqueValues(col){return[...new Set(S.baseCompleta.filter(isOrder2Incident).map(r=>String(r[col]??'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR'))}
function o2Options(values,current,allLabel='Todos'){return`<option value="">${esc(allLabel)}</option>${values.map(v=>`<option value="${esc(v)}" ${String(current)===String(v)?'selected':''}>${esc(v)}</option>`).join('')}`}
function order2Metric(rows,keyFn){
  const map=new Map();for(const row of rows){const key=keyFn(row);if(!key)continue;if(!map.has(key))map.set(key,{name:key,incidents:0,orders:0,rows:[],orderRows:[]});const item=map.get(key);item.incidents++;item.rows.push(row);if(isOrder2Row(row)){item.orders++;item.orderRows.push(row)}}
  return[...map.values()].map(x=>({...x,rate:x.incidents?x.orders/x.incidents*100:0}));
}
function order2MonthlyRows(source,year){
  const rows=source.filter(r=>order2ReferenceYear(r)===Number(year)),months=[];
  for(let m=1;m<=12;m++){const inc=rows.filter(r=>order2ReferenceMonth(r)===m),orders=inc.filter(isOrder2Row);months.push({year:Number(year),month:m,incidents:inc.length,orders:orders.length,rate:inc.length?orders.length/inc.length*100:0,rows:inc,orderRows:orders})}
  return months;
}
function order2CurrentPeriodLabel(){const f=S.order2UI,months=order2SelectedMonths();return months.length?`${order2MonthSelectionLabel()}/${f.year}`:`Ano ${f.year}`}
function order2PreviousMonth(rows){
  const f=S.order2UI,selected=order2SelectedMonths();let year=Number(f.year)||2026,month=(selected.length?selected.at(-1):0)||Math.max(1,...rows.map(r=>order2ReferenceMonth(r)||0));let py=year,pm=month-1;if(pm<1){pm=12;py--}
  const base=order2ComparisonSourceRows().filter(r=>order2ReferenceYear(r)===py&&order2ReferenceMonth(r)===pm),orders=base.filter(isOrder2Row);return{year:py,month:pm,incidents:base.length,orders:orders.length,rate:base.length?orders.length/base.length*100:0};
}
function o2FilterHtml(){
  const f=S.order2UI,years=[...new Set(S.baseCompleta.filter(isOrder2Incident).map(order2ReferenceYear).filter(Boolean))].sort((a,b)=>b-a);
  return`<div class="o2-filterbar">
    <div class="o2-filter"><label>Ano</label><select id="o2Year">${years.map(v=>`<option value="${v}" ${Number(f.year)===v?'selected':''}>Ano: ${v}</option>`).join('')}</select></div>
    ${order2MonthFilterHtml()}
    <details class="o2-period"><summary>Período personalizado</summary><div class="o2-period-box"><small>Data inicial e final</small><input id="o2DateFrom" type="date" value="${esc(f.dateFrom)}"><input id="o2DateTo" type="date" value="${esc(f.dateTo)}"></div></details>
    <div class="o2-filter"><label>Equipe Ordem2</label><select id="o2Team">${o2Options(order2UniqueValues(COL.equipeOrdem2),f.team,'Equipe Ordem2')}</select></div>
    <div class="o2-filter"><label>Causa</label><select id="o2Cause">${o2Options(order2UniqueValues(COL.causa),f.cause,'Causa')}</select></div>
    <div class="o2-filter"><label>Processo Ordem2</label><select id="o2Process">${o2Options(order2UniqueValues(COL.processoOrdem2),f.process,'Processo Ordem2')}</select></div>
    <div class="o2-filter"><label>Turno Hora Fim</label><select id="o2Turno">${o2Options(['Turno A','Turno B','Turno C'],f.turno,'Turno')}</select></div>
    <div class="o2-filter"><label>Nº Cliente</label><input id="o2Client" value="${esc(f.client)}" placeholder="Buscar cliente"></div>
    <button class="o2-clear-link" id="o2Clear">Limpar filtros</button>
  </div>`;
}
function wireOrder2Filters(){
  const bind=(id,key,event='change')=>{const el=document.getElementById(id);if(el)el.addEventListener(event,()=>{S.order2UI[key]=el.value;S.order2Version++;S.renderKeys.ordem2='';S.renderKeys.ordem2Diagnostico='';rerenderActiveTab(true)})};
  bind('o2Year','year');bind('o2DateFrom','dateFrom');bind('o2DateTo','dateTo');bind('o2Team','team');bind('o2Cause','cause');bind('o2Process','process');bind('o2Turno','turno');bind('o2Client','client','change');
  const applyMonths=document.getElementById('o2MonthApply');if(applyMonths)applyMonths.onclick=()=>{S.order2UI.month='';S.order2UI.months=[...document.querySelectorAll('[data-o2-month]:checked')].map(el=>Number(el.value)).sort((a,b)=>a-b);S.order2Version++;rerenderActiveTab(true)};
  const clearMonths=document.getElementById('o2MonthClear');if(clearMonths)clearMonths.onclick=()=>{document.querySelectorAll('[data-o2-month]').forEach(el=>el.checked=false);S.order2UI.month='';S.order2UI.months=[];S.order2Version++;rerenderActiveTab(true)};
  const clear=document.getElementById('o2Clear');if(clear)clear.onclick=()=>{const y=S.order2UI.year;S.order2UI={...S.order2UI,year:y,month:'',months:[],dateFrom:'',dateTo:'',team:'',cause:'',process:'',turno:'',client:'',vehicleOrder2Filter:''};S.order2Version++;rerenderActiveTab(true)};
}
function order2KpiHtml(label,value,sub,accent,kind,valueArg=''){const click=kind?`onclick="openOrder2Drill('${kind}','${encodeURIComponent(String(valueArg))}')"`:'';return`<div class="o2-kpi ${kind?'clickable':''}" style="--o2-accent:${accent}" ${click}><small>${esc(label)}</small><strong>${value}</strong><span>${sub}</span></div>`}
function order2TrendKpi(months,trend){const vals=months.map(x=>x.rate),svg=order2TinyTrend(vals,'#006f4b'),label=trend<0?'Em redução':trend>0?'Em alta':'Estável';return`<div class="o2-kpi clickable" style="--o2-accent:#008d5d" onclick="openOrder2Drill('orders','')"><small>Tendência</small><strong style="font-size:18px">${label}</strong><span style="display:flex;justify-content:flex-end">${svg}</span></div>`}
function order2MonthlySvg(months){
  const W=1500,H=370,p={l:36,r:32,t:48,b:50},innerW=W-p.l-p.r,base=H-p.b,max=Math.max(1,...months.map(x=>x.incidents)),maxRate=Math.max(1,...months.map(x=>x.rate)),step=innerW/Math.max(1,months.length),bw=Math.max(36,Math.min(54,step*.3));let bars='',linePts=[];
  months.forEach((x,i)=>{const cx=p.l+step*(i+.5),hInc=(x.incidents/max)*(base-p.t-26),hOrd=(x.orders/max)*(base-p.t-26),yRate=p.t+(1-x.rate/maxRate)*(base-p.t-52);linePts.push([cx,yRate]);bars+=`<g data-o2-drill onclick="openOrder2Drill('month','${x.year}-${x.month}')"><rect x="${cx-bw-4}" y="${base-hInc}" width="${bw}" height="${Math.max(1,hInc)}" rx="4" fill="${ORDER2_COLORS.inc}"/><rect x="${cx+4}" y="${base-hOrd}" width="${bw}" height="${Math.max(1,hOrd)}" rx="4" fill="${ORDER2_COLORS.order}"/><text x="${cx-bw/2-4}" y="${Math.max(24,base-hInc-11)}" text-anchor="middle" font-size="16" font-weight="850">${fmtNum(x.incidents)}</text><text x="${cx+bw/2+4}" y="${Math.max(24,base-hOrd-11)}" text-anchor="middle" font-size="16" font-weight="850" fill="#c65e11">${fmtNum(x.orders)}</text><text x="${cx}" y="${H-15}" text-anchor="middle" font-size="15" font-weight="850">${MESES_NOMES[x.month].slice(0,3)}</text></g>`});
  const path=linePts.map((pt,i)=>(i?'L':'M')+pt[0]+' '+pt[1]).join(' '),line=`<path d="${path}" fill="none" stroke="${ORDER2_COLORS.rate}" stroke-width="4" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>${linePts.map((pt,i)=>`<g data-o2-drill onclick="openOrder2Drill('month-order','${months[i].year}-${months[i].month}')"><circle cx="${pt[0]}" cy="${pt[1]}" r="7" fill="${ORDER2_COLORS.rate}"/><text x="${pt[0]}" y="${Math.max(23,pt[1]-14)}" text-anchor="middle" font-size="16" fill="${ORDER2_COLORS.rate}" font-weight="900" style="paint-order:stroke;stroke:#fff;stroke-width:5px;stroke-linejoin:round">${fmtPct(months[i].rate)}</text></g>`).join('')}`;
  return`<svg class="o2-chart o2-main-chart" width="100%" height="100%" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Evolução mensal de incidências, Ordens 2 e percentual" shape-rendering="geometricPrecision" text-rendering="geometricPrecision">${bars}${line}</svg>`;
}
/* Mesma composição visual do gráfico aprovado “Comparativo mensal de
   reincidências — 2025 x 2026”: pares de colunas, seta, variação oval,
   separador e acumulado com escala própria. */
function order2ComparisonSvg(a,b,metric=S.order2UI.compareMetric||'count'){
  const priorYear=a[0]?.year||S.order2UI.compareYearA,currentYear=b[0]?.year||S.order2UI.compareYearB,last=Math.max(1,...b.map(x=>(x.incidents||x.orders)?x.month:0)),selected=order2SelectedMonths(),monthNumbers=selected.length?selected:Array.from({length:last},(_,i)=>i+1),isRate=metric==='rate',monthly=[];
  for(const month of monthNumbers){const pa=a.find(x=>x.month===month)||{orders:0,incidents:0},pb=b.find(x=>x.month===month)||{orders:0,incidents:0};monthly.push({month,prior:isRate?(pa.incidents?pa.orders/pa.incidents*100:0):pa.orders,current:isRate?(pb.incidents?pb.orders/pb.incidents*100:0):pb.orders,priorOrders:pa.orders,currentOrders:pb.orders,priorIncidents:pa.incidents,currentIncidents:pb.incidents})}
  const accumulation=selected.length?monthly:Array.from({length:12},(_,i)=>{const pa=a[i]||{orders:0,incidents:0},pb=b[i]||{orders:0,incidents:0};return{priorOrders:pa.orders,currentOrders:pb.orders,priorIncidents:pa.incidents,currentIncidents:pb.incidents}}),priorOrders=accumulation.reduce((n,x)=>n+x.priorOrders,0),currentOrders=accumulation.reduce((n,x)=>n+x.currentOrders,0),priorIncidents=accumulation.reduce((n,x)=>n+x.priorIncidents,0),currentIncidents=accumulation.reduce((n,x)=>n+x.currentIncidents,0),priorTotal=isRate?(priorIncidents?priorOrders/priorIncidents*100:0):priorOrders,currentTotal=isRate?(currentIncidents?currentOrders/currentIncidents*100:0):currentOrders,W=1500,H=350,L=28,R=18,T=88,B=48,ph=H-T-B,n=Math.max(1,monthly.length),usable=W-230,step=usable/n,bar=Math.max(24,Math.min(36,step*.25)),monthMax=Math.max(1,...monthly.flatMap(x=>[x.prior,x.current])),accMax=Math.max(1,priorTotal,currentTotal),arrowId='o2CompareArrow',formatValue=value=>isRate?fmtPct(value):fmtNum(value);
  let html=`<svg class="o2-chart o2-compare-chart" width="100%" height="100%" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Comparativo mensal ${priorYear} e ${currentYear}" shape-rendering="geometricPrecision" text-rendering="geometricPrecision"><defs><marker id="${arrowId}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#17231e"/></marker></defs><line x1="${L}" y1="${H-B}" x2="${W-R}" y2="${H-B}" stroke="#26332e" stroke-width="1.4" vector-effect="non-scaling-stroke"/>`;
  const pair=(s,cx,max,isAccum=false)=>{const hp=s.prior/max*ph,hc=s.current/max*ph,yp=H-B-hp,yc=H-B-hc,deltaValue=s.current-s.prior,variation=isRate?deltaValue:causePctDelta(s.current,s.prior),variationText=isRate?`${variation>=0?'+':''}${Number(variation).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})} pp`:`${variation>0?'+':''}${Math.round(variation)}%`,deltaText=isRate?'':`Δ ${deltaValue>0?'+':''}${fmtNum(deltaValue)}`,ovalWidth=isRate?50:Math.max(48,Math.min(70,Math.max(variationText.length,deltaText.length)*5.2)),ovalY=Math.max(26,Math.min(57,Math.min(yp,yc)-58)),priorX=cx-bar/2-5,currentX=cx+bar/2+5,priorLabelY=Math.max(T-8,yp-10),currentLabelY=Math.max(T-8,yc-10),priorStem=Math.max(ovalY+21,priorLabelY-17),currentStem=Math.max(ovalY+21,currentLabelY-17),kind=isAccum?'compare-accum':'compare-month',value=isAccum?'':s.month;return `<g data-o2-drill onclick="openOrder2Drill('${kind}','${value}')"><rect x="${cx-bar-5}" y="${yp}" width="${bar}" height="${Math.max(1,hp)}" fill="#0b347d"/><text x="${priorX}" y="${priorLabelY}" text-anchor="middle" font-size="15" font-weight="800" fill="#0b347d">${formatValue(s.prior)}</text><rect x="${cx+5}" y="${yc}" width="${bar}" height="${Math.max(1,hc)}" fill="#008556"/><text x="${currentX}" y="${currentLabelY}" text-anchor="middle" font-size="15" font-weight="900" fill="#008556">${formatValue(s.current)}</text><path d="M${priorX} ${priorStem}V${ovalY}H${currentX}V${currentStem}" fill="none" stroke="#17231e" stroke-width="1.35" marker-end="url(#${arrowId})" vector-effect="non-scaling-stroke"/><ellipse cx="${cx}" cy="${ovalY}" rx="${ovalWidth}" ry="${isRate?17:22}" fill="#fff" stroke="#17231e" stroke-width="1.1" vector-effect="non-scaling-stroke"/><text x="${cx}" y="${ovalY+(isRate?5:-2)}" text-anchor="middle" font-size="${isRate?14:13}" font-weight="900">${variationText}</text>${isRate?'':`<text x="${cx}" y="${ovalY+13}" text-anchor="middle" font-size="11" font-weight="800">${deltaText}</text>`}<text x="${cx}" y="${H-15}" text-anchor="middle" font-size="14" font-weight="700">${isAccum?'Acumulado':CA_MONTHS[s.month-1]}</text></g>`};
  monthly.forEach((s,i)=>{html+=pair(s,L+step*i+step/2,monthMax,false)});const separator=W-195;html+=`<line x1="${separator}" y1="${T-10}" x2="${separator}" y2="${H-B+4}" stroke="#aab7b1" stroke-width="1.2" stroke-dasharray="5 5" vector-effect="non-scaling-stroke"/>${pair({prior:priorTotal,current:currentTotal,month:0},W-92,accMax,true)}<g transform="translate(${W/2-78},17)"><rect width="18" height="13" fill="#0b347d"/><text x="26" y="12" font-size="14" font-weight="750">${priorYear}</text><rect x="104" width="18" height="13" fill="#008556"/><text x="130" y="12" font-size="14" font-weight="750">${currentYear}</text></g></svg>`;return html;
}
function o2RankBars(items,kind,color='#008d5d',metric='rate',limit=5){const data=[...items].sort((a,b)=>metric==='orders'?b.orders-a.orders:b.rate-a.rate).slice(0,limit),max=Math.max(1,...data.map(x=>metric==='orders'?x.orders:x.rate));return`<div class="o2-bars">${data.map((x,i)=>`<div class="o2-bar-row" onclick="openOrder2Drill('${kind}','${encodeURIComponent(x.name)}')"><div class="name">${i+1}º ${esc(x.name)}</div><div class="track"><div class="fill" style="--bar:${color};width:${Math.max(3,(metric==='orders'?x.orders:x.rate)/max*100)}%"></div></div><div class="metric">${fmtNum(x.orders)} O2 · ${fmtNum(x.incidents)} inc. · ${fmtPct(x.rate)}</div></div>`).join('')||'<div class="ca-empty">Sem dados no filtro atual.</div>'}</div>`}
function order2TinyTrend(values,color='#df741d'){const max=Math.max(1,...values),pts=values.map((v,i)=>`${i*7.1},${18-v/max*15}`).join(' ');return`<svg viewBox="0 0 78 21" width="78" height="21" aria-label="Evolução mensal"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2"/><circle cx="71" cy="${18-(values.at(-1)||0)/max*15}" r="2" fill="${color}"/></svg>`}
function order2ExcludedTable(rows){const grouped=order2Metric(rows,r=>String(r[COL.causa]||'Não identificado').trim()).sort((a,b)=>b.incidents-a.incidents).slice(0,7),total=rows.length;return`<table class="o2-mini-table"><thead><tr><th># / Causa</th><th>Qtd.</th><th>%</th><th>Evolução mensal</th></tr></thead><tbody>${grouped.map((x,i)=>{const vals=Array.from({length:12},(_,m)=>x.rows.filter(r=>order2ReferenceMonth(r)===m+1).length);return`<tr onclick="openOrder2Drill('excluded-cause','${encodeURIComponent(x.name)}')"><td>${i+1}º ${esc(x.name)}</td><td>${fmtNum(x.incidents)}</td><td>${fmtPct(total?x.incidents/total*100:0)}</td><td>${order2TinyTrend(vals)}</td></tr>`}).join('')||'<tr><td colspan="4">Sem causas excluídas no filtro.</td></tr>'}</tbody></table>`}
function order2CategoryEvolutionSvg(source,categories,keyFn,colors,kind){const W=720,H=225,p={l:25,r:25,t:25,b:30},base=H-p.b,maxRate=Math.max(1,...categories.flatMap(cat=>order2MonthlyRows(source.filter(r=>keyFn(r)===cat),S.order2UI.year).map(x=>x.rate))),step=(W-p.l-p.r)/11;let out='';categories.forEach((cat,ci)=>{const months=order2MonthlyRows(source.filter(r=>keyFn(r)===cat),S.order2UI.year),pts=months.map((x,i)=>[p.l+i*step,p.t+(1-x.rate/maxRate)*(base-p.t-20)]),path=pts.map((pt,i)=>(i?'L':'M')+pt[0]+' '+pt[1]).join(' ');out+=`<g data-o2-drill onclick="openOrder2Drill('${kind}','${encodeURIComponent(cat)}')"><path d="${path}" fill="none" stroke="${colors[ci]}" stroke-width="3" stroke-linejoin="round"/>${pts.map((pt,i)=>`<circle cx="${pt[0]}" cy="${pt[1]}" r="4" fill="${colors[ci]}"/><text x="${pt[0]}" y="${Math.max(12,pt[1]-8)}" text-anchor="middle">${months[i].rate?fmtPct(months[i].rate):''}</text>`).join('')}</g>`});out+=Array.from({length:12},(_,i)=>`<text x="${p.l+i*step}" y="${H-9}" text-anchor="middle" font-weight="800">${MESES_NOMES[i+1].slice(0,3)}</text>`).join('');return`<div class="o2-legend">${categories.map((c,i)=>`<span><i style="background:${colors[i]}"></i>${esc(c)}</span>`).join('')}</div><svg class="o2-chart" style="height:225px" viewBox="0 0 ${W} ${H}">${out}</svg>`}
function setOrder2Local(key,value){S.order2UI[key]=value;S.order2Version++;rerenderActiveTab(true)}
function order2ComparisonSelectHtml(inExpanded=false){const value=S.order2UI.compareMetric||'count';return`<select class="o2-chart-select" aria-label="Forma de comparação" onchange="setOrder2ComparisonMetric(this.value,${inExpanded?'true':'false'})"><option value="count" ${value==='count'?'selected':''}>Quantidade de Ordens 2</option><option value="rate" ${value==='rate'?'selected':''}>% Ordem 2</option></select>`}
function setOrder2ComparisonMetric(value,reopen=false){S.order2UI.compareMetric=value==='rate'?'rate':'count';S.order2Version++;S.renderKeys.ordem2='';rerenderActiveTab(true);if(reopen)setTimeout(()=>openOrder2Expanded('comparison'),0)}

/* Expansão de gráficos, rankings e tabelas do módulo Reincidente. */
function enableReincidenteExpanders(panel){
  if(!panel)return;
  const selectors={
    'panel-dashboard':'.ppt-main-chart,.ppt-causes,.ppt-rank,.ppt-turn-chart,.ppt-installation,.ppt-process-ranking',
    'panel-visaoCliente':'.behavior-card,.table-scroll',
    'panel-visaoEquipe':'.behavior-card,.team-process-card,.table-scroll',
    'panel-diagnostico':'.dv-panel,.dv-drill',
    'panel-acao':'.action-panel,.fis-card,.fis-table-card'
  };
  const selector=selectors[panel.id];
  if(!selector)return;
  const candidates=[...panel.querySelectorAll(selector)];
  const nodes=candidates.filter(node=>!candidates.some(parent=>parent!==node&&parent.contains(node)));
  nodes.forEach((node,index)=>{
    if(node.querySelector(':scope > .reinc-maximize'))return;
    if(!node.id)node.id=`${panel.id}-reinc-expand-${index}`;
    node.classList.add('reinc-expandable');
    const heading=node.querySelector('.ppt-card-title,.behavior-head h3,.team-rec-head h3,.team-process-card-head h4,.dv-panel>h3,.dv-drill-title h3,.action-panel-head h3,.fis-card-head h3,.fis-table-head h3,h3,h4');
    const previousTitle=node.previousElementSibling?.classList?.contains('section-title')?node.previousElementSibling.textContent:'';
    const title=(heading?.textContent||previousTitle||'Análise detalhada').replace(/\s+/g,' ').trim();
    const button=document.createElement('button');
    button.type='button';
    button.className='reinc-maximize';
    button.innerHTML='Ampliar ↗';
    button.title=`Ampliar ${title}`;
    button.setAttribute('aria-label',`Ampliar ${title}`);
    button.onclick=event=>{event.preventDefault();event.stopPropagation();openReincidenteExpanded(node.id,title)};
    node.appendChild(button);
  });
}
function openReincidenteExpanded(sourceId,title){
  const source=document.getElementById(sourceId);if(!source)return;
  const box=document.getElementById('modalBox'),body=document.getElementById('modalBody'),clone=source.cloneNode(true);
  const sourceCanvases=[...source.querySelectorAll('canvas')],cloneCanvases=[...clone.querySelectorAll('canvas')];
  clone.removeAttribute('id');clone.removeAttribute('onclick');clone.classList.remove('reinc-expandable');
  clone.querySelectorAll('.reinc-maximize').forEach(el=>el.remove());
  clone.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
  cloneCanvases.forEach((canvas,index)=>{
    const original=sourceCanvases[index];if(!original)return;
    try{const image=document.createElement('img');image.className='reinc-expanded-chart-image';image.alt=title||'Gráfico ampliado';image.src=original.toDataURL('image/png',1);canvas.replaceWith(image)}catch(err){console.warn('Não foi possível ampliar o canvas',err)}
  });
  box.classList.remove('o2-expanded-modal');box.classList.add('wide','reinc-expanded-modal');
  document.getElementById('modalTitle').textContent=title||'Análise ampliada';body.innerHTML='';
  const shell=document.createElement('div');shell.className='reinc-expanded-content'+(sourceCanvases.length?' has-chart':'');shell.appendChild(clone);body.appendChild(shell);
  document.getElementById('modalBg').classList.add('show');
}
function enableOrder2Expanders(panel){if(!panel)return;panel.querySelectorAll('.o2-card').forEach((card,index)=>{if(card.querySelector(':scope > .o2-maximize'))return;const id=`${panel.id}-expand-${index}`;card.id=id;card.classList.add('o2-expandable-card');const title=(card.querySelector('.o2-title')?.textContent||'Análise').trim(),button=document.createElement('button');button.type='button';button.className='o2-maximize';button.innerHTML='Ampliar ↗';button.title=`Ampliar ${title}`;button.onclick=event=>{event.stopPropagation();if(title.startsWith('Evolução mensal — Incidências'))openOrder2Expanded('monthly');else if(title.startsWith('Comparativo mensal — Ordem 2'))openOrder2Expanded('comparison');else openOrder2CardExpanded(id,title)};card.appendChild(button)})}
function openOrder2CardExpanded(cardId,title){const source=document.getElementById(cardId);if(!source)return;const box=document.getElementById('modalBox'),body=document.getElementById('modalBody'),clone=source.cloneNode(true);clone.removeAttribute('id');clone.classList.remove('o2-expandable-card');clone.querySelectorAll('.o2-maximize').forEach(el=>el.remove());box.classList.add('wide','o2-expanded-modal');document.getElementById('modalTitle').textContent=title||'Análise ampliada';body.innerHTML='';const shell=document.createElement('div');shell.className='o2-expanded-content';while(clone.firstChild)shell.appendChild(clone.firstChild);body.appendChild(shell);document.getElementById('modalBg').classList.add('show')}
function order2ProcessPanel(items){
  const sort=S.order2UI.processSort||'orders',rows=[...items].sort((a,b)=>sort==='rate'?(b.rate-a.rate||b.orders-a.orders):(b.orders-a.orders||b.rate-a.rate)),totalOrders=rows.reduce((n,x)=>n+x.orders,0),maxOrders=Math.max(1,...rows.map(x=>x.orders));
  return`<div class="o2-card-head"><div><div class="o2-title">Ordem 2 por Processo</div><div class="o2-subtitle">Coluna Processo Ordem2 · clique em qualquer linha para abrir e exportar a base</div></div><div class="o2-toggle"><button class="${sort==='orders'?'active':''}" onclick="setOrder2Local('processSort','orders')">Maior volume</button><button class="${sort==='rate'?'active':''}" onclick="setOrder2Local('processSort','rate')">Maior % Ordem 2</button></div></div><div class="o2-process-wrap"><table class="o2-process-table"><thead><tr><th>Posição</th><th>Processo Ordem2</th><th>Total de Incidências</th><th>Total de Ordens 2</th><th>% Ordem 2</th><th>Participação nas O2</th><th>Abrir</th></tr></thead><tbody>${rows.map((x,i)=>{const share=totalOrders?x.orders/totalOrders*100:0;return`<tr onclick="openOrder2Drill('process','${encodeURIComponent(x.name)}')"><td><b>${i+1}º</b></td><td><b>${esc(x.name)}</b><span class="o2-process-bar"><i style="width:${Math.max(2,x.orders/maxOrders*100)}%"></i></span></td><td>${fmtNum(x.incidents)}</td><td class="orders">${fmtNum(x.orders)}</td><td class="rate">${fmtPct(x.rate)}</td><td>${fmtPct(share)}</td><td><span class="table-link">Ver base →</span></td></tr>`}).join('')||'<tr><td colspan="7">Nenhum processo encontrado no filtro atual.</td></tr>'}</tbody><tfoot><tr><td colspan="2"><b>Total</b></td><td>${fmtNum(rows.reduce((n,x)=>n+x.incidents,0))}</td><td>${fmtNum(totalOrders)}</td><td>${fmtPct(rows.reduce((n,x)=>n+x.incidents,0)?totalOrders/rows.reduce((n,x)=>n+x.incidents,0)*100:0)}</td><td>100,0%</td><td></td></tr></tfoot></table></div>`
}
function setOrder2VehicleFilter(key,value){if(key!=='vehicleOrder2Filter')return;const reopen=document.getElementById('modalBg')?.classList.contains('show')&&document.getElementById('modalTitle')?.textContent==='Análise por Viatura';S.order2UI.vehicleOrder2Filter=value;S.order2Version++;S.renderKeys.ordem2='';rerenderActiveTab(true);if(reopen)setTimeout(()=>{const card=[...document.querySelectorAll('#panel-ordem2 .o2-card')].find(el=>el.querySelector('.o2-title')?.textContent.trim()==='Análise por Viatura');if(card)openOrder2CardExpanded(card.id,'Análise por Viatura')},0)}
function order2VehiclePanel(source){const filtered=order2VehiclePanelRows(source),items=order2VehicleMetric(filtered),sorted=[...items].sort((a,b)=>S.order2UI.vehicleSort==='volume'?b.orders-a.orders:b.rate-a.rate),maxInc=Math.max(1,...sorted.map(x=>x.incidents)),maxOrd=Math.max(1,...sorted.map(x=>x.orders)),maxRate=Math.max(1,...sorted.map(x=>x.rate)),eligibleSource=source.filter(order2Vehicle),vehicleOrder2Values=[...new Set(eligibleSource.map(r=>String(r[COL.viaturaOrdem2]||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR'));return`<div class="o2-card-head"><div><div class="o2-title">Análise por Viatura</div><div class="o2-subtitle">Classificação e filtro: Viatura Ordem2</div></div><div class="o2-toggle"><button class="${S.order2UI.vehicleSort==='rate'?'active':''}" onclick="setOrder2Local('vehicleSort','rate')">Maior % Ordem 2</button><button class="${S.order2UI.vehicleSort==='volume'?'active':''}" onclick="setOrder2Local('vehicleSort','volume')">Maior volume</button></div></div><div class="o2-vehicle-filters"><div class="o2-filter"><label>Viatura Ordem2</label><select onchange="setOrder2VehicleFilter('vehicleOrder2Filter',this.value)">${o2Options(vehicleOrder2Values,S.order2UI.vehicleOrder2Filter,'Todas')}</select></div></div><table class="o2-turn-table"><thead><tr><th></th><th>Incidências</th><th>Ordens 2</th><th>% Ordem 2</th></tr></thead><tbody>${sorted.map(x=>`<tr onclick="openOrder2Drill('vehicle-panel','${encodeURIComponent(x.name)}')"><td><b>${esc(x.name)}</b></td><td><span style="display:inline-block;width:${Math.max(8,x.incidents/maxInc*54)}px;height:7px;background:#acd8c4;margin-right:4px"></span>${fmtNum(x.incidents)}</td><td style="color:#f06b00"><span style="display:inline-block;width:${Math.max(8,x.orders/maxOrd*38)}px;height:7px;background:#ff6c00;margin-right:4px"></span>${fmtNum(x.orders)}</td><td><span style="display:inline-block;width:${Math.max(8,x.rate/maxRate*38)}px;height:7px;background:#005f3e;margin-right:4px"></span>${fmtPct(x.rate)}</td></tr>`).join('')||'<tr><td colspan="4">Nenhuma viatura encontrada no filtro local.</td></tr>'}</tbody></table>`}
function order2TeamPanel(items){const rows=[...items].sort((a,b)=>b.orders-a.orders).slice(0,5),max=Math.max(1,...rows.map(x=>x.orders)),total=rows.reduce((n,x)=>n+x.orders,0),all=items.reduce((n,x)=>n+x.orders,0);return`<div class="o2-card-head"><div class="o2-title">Top 5 Equipes Geradoras</div><button class="o2-expand" onclick="openOrder2Drill('orders','')">Ver casos →</button></div><div style="display:grid;grid-template-columns:1fr 58px 76px;font-size:10.5px;font-weight:800;color:#667970;margin:7px 0"><span>Equipe Ordem2</span><span style="color:#f06b00">Ordens 2</span><span>% Ordem 2</span></div><div class="o2-bars">${rows.map((x,i)=>`<div class="o2-bar-row" style="grid-template-columns:20px 110px 1fr auto" onclick="openOrder2Drill('team','${encodeURIComponent(x.name)}')"><b style="display:grid;place-items:center;background:#008556;color:#fff;border-radius:50%;width:19px;height:19px">${i+1}</b><span class="name">${esc(x.name)}</span><span class="track"><i class="fill" style="display:block;--bar:#49aa78;width:${Math.max(5,x.orders/max*100)}%"></i></span><span class="metric">${fmtNum(x.orders)} (${fmtPct(x.rate)})</span></div>`).join('')}</div><div style="border-top:1px solid #dfe8e4;margin-top:8px;padding-top:7px;display:flex;justify-content:space-between;font-weight:800"><span>Total</span><span>${fmtNum(total)} (${fmtPct(all?total/all*100:0)})</span></div>`}
function order2TurnPanel(items,source){const rows=['Turno A','Turno B','Turno C'].map(name=>items.find(x=>x.name===name)||{name,incidents:0,orders:0,rate:0});return`<div class="o2-card-head"><div class="o2-title">Ordem 2 por Turno</div><button class="o2-expand" onclick="openOrder2Drill('orders','')">Ver casos →</button></div><table class="o2-turn-table"><thead><tr><th>Turno</th><th>Incidências</th><th>Ordens 2</th><th>% Ordem 2</th><th>Evolução mensal</th></tr></thead><tbody>${rows.map(x=>{const vals=order2MonthlyRows(source.filter(r=>order2Turno(r)===x.name),S.order2UI.year).map(m=>m.rate);return`<tr onclick="openOrder2Drill('turno','${encodeURIComponent(x.name)}')"><td><b>${x.name}</b></td><td style="color:#006f4b">${fmtNum(x.incidents)}</td><td style="color:#f06b00">${fmtNum(x.orders)}</td><td style="color:#006f4b;font-weight:800">${fmtPct(x.rate)}</td><td>${order2TinyTrend(vals,'#006f4b')}</td></tr>`}).join('')}</tbody></table>`}
function order2ExcludedPanel(rows){const view=S.order2UI.excludedView||'month',latest=Math.max(1,...rows.map(r=>order2ReferenceMonth(r)||0)),current=rows.filter(r=>order2ReferenceMonth(r)===latest),items=order2Metric(current,r=>String(r[COL.causa]||'Não identificado').trim()).sort((a,b)=>b.incidents-a.incidents).slice(0,5),monthTable=`<table class="o2-mini-table"><thead><tr><th>#</th><th>Causa excluída</th><th>Qtd.</th><th>%</th></tr></thead><tbody>${items.map((x,i)=>`<tr onclick="openOrder2Drill('excluded-cause-month','${encodeURIComponent(x.name+'|'+latest)}')"><td>${i+1}</td><td>${esc(x.name)}</td><td>${fmtNum(x.incidents)}</td><td>${fmtPct(current.length?x.incidents/current.length*100:0)}</td></tr>`).join('')||'<tr><td colspan="4">Sem registros no mês atual.</td></tr>'}</tbody></table>`;return`<div class="o2-card-head"><div><div class="o2-title">Principais Causas Excluídas da Ordem 2</div><div class="o2-subtitle">Somente acompanhamento — fora dos demais cálculos</div></div><button class="o2-expand" onclick="openOrder2Drill('excluded','')">Ver casos →</button></div><div class="o2-toggle" style="margin:5px 0 7px"><button class="${view==='month'?'active':''}" onclick="setOrder2Local('excludedView','month')">Mês atual</button><button class="${view==='evolution'?'active':''}" onclick="setOrder2Local('excludedView','evolution')">Evolução mensal</button></div>${view==='month'?monthTable:order2ExcludedTable(rows)}`}
function order2SourceAuditHtml(){const source=S.baseCompleta.filter(isOrder2Incident),years=[S.order2UI.compareYearA,S.order2UI.compareYearB].map(Number),parts=years.map(year=>{const rows=source.filter(r=>order2ReferenceYear(r)===year),orders=rows.filter(isOrder2Row).length;return{year,incidents:rows.length,orders}}),missing=parts.filter(x=>!x.incidents),warning=missing.length>0;return`<div class="o2-source-audit ${warning?'warning':''}"><span><b>Fonte carregada:</b> ${esc(S.fileName||'não identificada')} · ${fmtDateTime(S.processedAt)}</span>${parts.map(x=>`<span><b>${x.year}:</b> ${fmtNum(x.incidents)} incidências · ${fmtNum(x.orders)} Ordens 2</span>`).join('')}${warning?`<span>A coluna Ano da base atual não contém ${missing.map(x=>x.year).join(' e ')}; o comparativo não pode ser calculado corretamente.</span><button onclick="switchTab('upload')">Importar base atual →</button>`:''}</div>`}
function renderOrder2(){
  const panel=document.getElementById('panel-ordem2'),data=order2Rows(),rate=data.incidence.length?data.orders.length/data.incidence.length*100:0,months=order2MonthlyRows(data.incidence,S.order2UI.year),visibleMonths=months.filter(x=>x.incidents||x.orders),latest=visibleMonths.at(-1),prior=latest?order2PreviousMonth(data.incidence):null,trend=latest&&prior?(latest.rate-prior.rate):0,delta=trend;
  const processes=order2Metric(data.incidence,r=>String(r[COL.processoOrdem2]||'').trim()||'Não identificado'),teams=order2Metric(data.incidence,r=>String(r[COL.equipeOrdem2]||'').trim()),turnos=order2Metric(data.incidence,order2Turno),excluded=order2Metric(data.excluded,r=>String(r[COL.causa]||'Não identificado').trim()).map(x=>({...x,orders:x.incidents,rate:data.excluded.length?x.incidents/data.excluded.length*100:0}));
  const comparisonSource=order2ComparisonSourceRows(),cmpA=order2MonthlyRows(comparisonSource,S.order2UI.compareYearA),cmpB=order2MonthlyRows(comparisonSource,S.order2UI.compareYearB);
  panel.innerHTML=`<div class="o2-page"><div class="o2-head"><div><h2>Ordem 2</h2><p>Análise mensal da base central BASE INCIDÊNCIA - REINCIDÊNCIA</p></div><div class="o2-actions"><button class="btn sm" onclick="exportOrder2Workbook()">Exportar Excel</button><button class="btn sm primary" onclick="exportOrder2Pptx()">Baixar apresentação</button></div></div>${o2FilterHtml()}
    <div class="o2-rule"><i class="dot"></i><span><b>Regra oficial de Ordem 2:</b> COM EQUIPE/SEM EQUIPE = COM EQUIPE + Ordem 2 OBS = SIM + DT = NÃO + CAUSAS ORDEM 2 = CONSIDERAR. <b>Referência temporal:</b> colunas Ano e Mês. <b>Histórico:</b> em 2025 não há corte por Viatura Ordem2; em 2026 o universo analítico considera 4x4, Leve, Metrop. e Pesado.</span></div>${order2SourceAuditHtml()}<div class="o2-click-hint">Clique em qualquer indicador, barra, ponto ou linha para abrir a base detalhada e exportar os registros.</div>
    <div class="o2-kpis o2-general-kpis">${order2KpiHtml('Total de Incidências',fmtNum(data.incidence.length),'','none','incidents')}${order2KpiHtml('Total de Ordens 2',fmtNum(data.orders.length),'','#008d5d','orders')}${order2KpiHtml('% Ordem 2',fmtPct(rate),'','#008d5d','orders')}${order2KpiHtml('Comparativo mês anterior',`${delta<=0?'▼':'▲'} ${fmtPct(Math.abs(delta)).replace('%',' pp')}`,latest&&prior?`${delta<=0?'melhora':'aumento'} em relação a ${MESES_NOMES[prior.month].slice(0,3)}/${prior.year}`:'sem período anterior','#008d5d','previous-month')}${order2TrendKpi(visibleMonths,trend)}</div>
    <div class="o2-grid-main"><section class="o2-card"><div class="o2-card-head"><div><div class="o2-title">Evolução mensal — Incidências x Ordem 2</div></div></div><div class="o2-legend"><span><i style="background:${ORDER2_COLORS.inc}"></i>Incidências</span><span><i style="background:${ORDER2_COLORS.order}"></i>Ordens 2</span><span><i style="background:${ORDER2_COLORS.rate}"></i>% Ordem 2</span></div>${order2MonthlySvg(visibleMonths)}</section>
    <section class="o2-card"><div class="o2-card-head"><div><div class="o2-title">Top 5 Equipes Geradoras</div><div class="o2-subtitle">Equipe Ordem2 · taxa e volume</div></div></div>${o2RankBars(teams,'team',ORDER2_COLORS.rate,'orders',5)}</section></div>
    <section class="o2-card" style="margin-bottom:7px"><div class="o2-card-head"><div><div class="o2-title">Comparativo mensal — Ordem 2 ${S.order2UI.compareYearA} x ${S.order2UI.compareYearB}</div><div class="o2-subtitle">2025 pelos quatro critérios oficiais, sem corte de Viatura Ordem2 · meses em períodos equivalentes · acumulado anual</div></div><div class="o2-head-tools">${order2ComparisonSelectHtml(false)}</div></div>${order2ComparisonSvg(cmpA,cmpB)}</section><div class="o2-category-note">As colunas mensais mostram períodos equivalentes. Sem seleção de meses, o bloco Acumulado apresenta o total anual completo: 2025 inclui os 12 meses. Ao selecionar meses, o acumulado passa a considerar somente a seleção.</div>
    <section class="o2-card" style="margin-bottom:10px">${order2ProcessPanel(processes)}</section>
    <div class="o2-grid-4"><section class="o2-card">${order2VehiclePanel(order2VehicleSourceRows(false))}</section><section class="o2-card">${order2TeamPanel(teams)}</section><section class="o2-card">${order2TurnPanel(turnos,data.incidence)}</section><section class="o2-card">${order2ExcludedPanel(data.excluded)}</section></div>
  </div>`;wireOrder2Filters();enableOrder2Expanders(panel);
}
function order2ObservationText(row){return String(row&&row[COL.observacao]||'').trim()}
const O2_OBS_STOP=new Set(['DEFEITO','CAUSA','ATENDIMENTO','CLIENTE','RECLAMACAO','COM','SEM','EM','DE','DO','DA','DOS','DAS','NO','NA','PARA','POR']);
function order2ExpectedObservationWords(cause){
  const n=normalizeHeaderKey(cause),words=[];if(/CONEXAO|RAMAL|JUMP|CS/.test(n))words.push('CONEX','RAMAL','CABO','EMENDA','CONDUTOR','FIO','CONECTOR','JUMP');if(/MEDIDOR|MEDICAO|BORNE/.test(n))words.push('MEDIDOR','RELOGIO','BORNE','CAIXA','MEDICAO');if(/ARVORE|GALHO|VEGET|PODA/.test(n))words.push('ARVORE','GALHO','VEGET','PODA');if(/TRAFO|TRANSFORMADOR|FUSIVEL|CHAVE/.test(n))words.push('TRAFO','TRANSFORMADOR','FUSIVEL','CHAVE');if(/INTERNO|DISJUNTOR/.test(n))words.push('INTERNO','INSTALACAO','DISJUNTOR');if(/CHUVA|DESCARGA/.test(n))words.push('CHUVA','VENTO','RAIO','DESCARGA','TEMPORAL');if(/POSTE/.test(n))words.push('POSTE','ABALROADO','COLISAO');if(/ANIMA|PASSARO/.test(n))words.push('ANIMAL','PASSARO');if(/PIPA/.test(n))words.push('PIPA');
  String(cause||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().split(/[^A-Z0-9]+/).filter(w=>w.length>=4&&!O2_OBS_STOP.has(w)).forEach(w=>words.push(w));return[...new Set(words)];
}
function order2ObservationStatus(row){const raw=order2ObservationText(row);if(!raw)return'sem_observacao';const obs=normalizeHeaderKey(raw),expected=order2ExpectedObservationWords(row[COL.causa]);if(expected.some(word=>obs.includes(normalizeHeaderKey(word))))return'assertiva';if(raw.length<16||/^(OK|SIM|NAO|CONCLUIDO|REALIZADO)[.! ]*$/i.test(raw))return'inconclusiva';return'divergente'}
function order2DiagnosisData(){
  const base=order2Rows(),cause=order2Metric(base.incidence,r=>String(r[COL.causa]||'Não identificado').trim()),process=order2Metric(base.incidence,r=>String(r[COL.processoOrdem2]||'Não identificado').trim()),team=order2Metric(base.incidence,r=>String(r[COL.equipeOrdem2]||'Não identificado').trim()),vehicle=order2Metric(base.incidence,order2Vehicle),turno=order2Metric(base.incidence,order2Turno);
  const obsGroups={assertiva:[],divergente:[],inconclusiva:[],sem_observacao:[]};base.orders.forEach(r=>obsGroups[order2ObservationStatus(r)].push(r));const clients=new Map();base.orders.forEach(r=>{const k=String(r[COL.nCliente]||'').trim();if(!k)return;if(!clients.has(k))clients.set(k,[]);clients.get(k).push(r)});const repeated=[...clients].filter(([,rows])=>rows.length>=2).map(([name,rows])=>({name,rows,count:rows.length})).sort((a,b)=>b.count-a.count);
  return{...base,cause,process,team,vehicle,turno,obsGroups,repeated};
}
function renderOrder2Diagnostico(){
  const panel=document.getElementById('panel-ordem2Diagnostico'),d=order2DiagnosisData(),rate=d.incidence.length?d.orders.length/d.incidence.length*100:0,topCause=[...d.cause].sort((a,b)=>b.orders-a.orders)[0],topProcess=[...d.process].filter(x=>x.incidents>=20).sort((a,b)=>b.rate-a.rate)[0],topTeam=[...d.team].filter(x=>x.incidents>=20).sort((a,b)=>b.rate-a.rate)[0],topVehicle=[...d.vehicle].sort((a,b)=>b.rate-a.rate)[0],topTurno=[...d.turno].sort((a,b)=>b.rate-a.rate)[0],obsBad=d.obsGroups.divergente.length+d.obsGroups.inconclusiva.length+d.obsGroups.sem_observacao.length;
  const findings=[
    {p:'P1',title:'Causa de maior impacto',desc:topCause?`${fmtNum(topCause.orders)} Ordens 2 · ${fmtPct(topCause.rate)} nas incidências da causa`:'Sem dados',metric:topCause?.name||'—',kind:'cause',value:topCause?.name,sev:'#c93632',soft:'#fde9e8'},
    {p:'P2',title:'Equipe com maior taxa representativa',desc:topTeam?`${fmtNum(topTeam.orders)} O2 em ${fmtNum(topTeam.incidents)} incidências`:'Mínimo de 20 incidências',metric:topTeam?fmtPct(topTeam.rate):'—',kind:'team',value:topTeam?.name,sev:'#d96f19',soft:'#fff0df'},
    {p:'P3',title:'Processo crítico',desc:topProcess?`${fmtNum(topProcess.orders)} O2 em ${fmtNum(topProcess.incidents)} incidências`:'Mínimo de 20 incidências',metric:topProcess?.name||'—',kind:'process',value:topProcess?.name,sev:'#d96f19',soft:'#fff0df'},
    {p:'P4',title:'Observações que exigem validação',desc:'Possível divergência, texto inconclusivo ou ausência de observação',metric:fmtNum(obsBad),kind:'obs-attention',value:'',sev:'#c93632',soft:'#fde9e8'},
    {p:'P5',title:'Clientes com recorrência de Ordem 2',desc:'Clientes com duas ou mais Ordens 2 no período filtrado',metric:fmtNum(d.repeated.length),kind:'repeat-client',value:'',sev:'#103b82',soft:'#e7eefb'},
    {p:'P6',title:'Causas desconsideradas',desc:'CAUSAS ORDEM 2 = DESCONSIDERAR; não entram nos KPIs de Ordem 2',metric:fmtNum(d.excluded.length),kind:'excluded',value:'',sev:'#7b5b12',soft:'#fff5d8'}
  ];
  const causeObs=[...new Set(d.orders.map(r=>String(r[COL.causa]||'Não identificado')))].map(name=>{const rows=d.orders.filter(r=>String(r[COL.causa]||'Não identificado')===name),a=rows.filter(r=>order2ObservationStatus(r)==='assertiva').length,b=rows.filter(r=>['divergente','inconclusiva','sem_observacao'].includes(order2ObservationStatus(r))).length;return{name,rows,assertive:a,attention:b,pct:rows.length?a/rows.length*100:0}}).sort((a,b)=>b.attention-a.attention).slice(0,10);
  panel.innerHTML=`<div class="o2-page"><div class="o2-head"><div><h2>Diagnóstico de Ordem 2</h2><p>Leitura automática aprofundada dos gargalos operacionais e da consistência causa × observação</p></div><div class="o2-actions"><button class="btn sm" onclick="exportOrder2Workbook()">Exportar diagnóstico</button><button class="btn sm primary" onclick="exportOrder2Pptx()">Baixar apresentação</button></div></div>${o2FilterHtml()}
  <div class="o2-rule"><i class="dot"></i><span>Todos os alertas respeitam os filtros aplicados. A checagem de <b>causa × observação</b> é uma triagem semântica automática para priorização e deve ser validada por especialista antes de qualquer conclusão disciplinar ou operacional.</span></div>
  <div class="o2-kpis">${order2KpiHtml('Ordens 2 analisadas',fmtNum(d.orders.length),order2CurrentPeriodLabel(),ORDER2_COLORS.order,'orders')}${order2KpiHtml('Taxa de Ordem 2',fmtPct(rate),'Ordens 2 ÷ Incidências','#103b82','orders')}${order2KpiHtml('Causa líder',topCause?fmtNum(topCause.orders):'—',topCause?.name||'sem dados','#c93632','cause',topCause?.name||'')}${order2KpiHtml('Processo crítico',topProcess?fmtPct(topProcess.rate):'—',topProcess?.name||'mín. 20 incidências','#d96f19','process',topProcess?.name||'')}${order2KpiHtml('Observações em atenção',fmtNum(obsBad),'triagem automática','#c93632','obs-attention')}${order2KpiHtml('Clientes 2+ Ordens 2',fmtNum(d.repeated.length),'concentração e repetição','#103b82','repeat-client')}</div>
  <div class="o2-diagnostic-hero"><section class="o2-card"><div class="o2-title">Descobertas automáticas prioritárias</div><div class="o2-subtitle" style="margin-bottom:8px">Ordenadas por criticidade · clique para abrir todos os casos</div><div class="o2-findings">${findings.map(x=>`<div class="o2-finding" style="--sev:${x.sev};--soft:${x.soft}" onclick="openOrder2Drill('${x.kind}','${encodeURIComponent(String(x.value||''))}')"><div class="prio">${x.p}</div><div><b>${esc(x.title)}</b><span>${esc(x.desc)}</span></div><strong>${esc(x.metric)}</strong></div>`).join('')}</div></section>
  <section class="o2-card"><div class="o2-title">Assertividade entre causa e observação</div><div class="o2-subtitle" style="margin-bottom:9px">Compatibilidade semântica automática do texto registrado</div><div class="o2-quality"><div onclick="openOrder2Drill('obs-status','assertiva')"><small>Compatível</small><b style="color:#008556">${fmtNum(d.obsGroups.assertiva.length)}</b></div><div onclick="openOrder2Drill('obs-status','divergente')"><small>Possível divergência</small><b style="color:#c93632">${fmtNum(d.obsGroups.divergente.length)}</b></div><div onclick="openOrder2Drill('obs-status','inconclusiva')"><small>Inconclusiva</small><b style="color:#d96f19">${fmtNum(d.obsGroups.inconclusiva.length)}</b></div><div onclick="openOrder2Drill('obs-status','sem_observacao')"><small>Sem observação</small><b>${fmtNum(d.obsGroups.sem_observacao.length)}</b></div></div><table class="o2-mini-table"><thead><tr><th>Causa</th><th>Ordens 2</th><th>Compatíveis</th><th>Em atenção</th><th>% compatível</th></tr></thead><tbody>${causeObs.map(x=>`<tr onclick="openOrder2Drill('cause','${encodeURIComponent(x.name)}')"><td>${esc(x.name)}</td><td>${fmtNum(x.rows.length)}</td><td>${fmtNum(x.assertive)}</td><td>${fmtNum(x.attention)}</td><td>${fmtPct(x.pct)}</td></tr>`).join('')}</tbody></table><div class="o2-disclaimer">“Possível divergência” significa apenas que os termos encontrados na observação não confirmaram automaticamente o contexto da causa. O registro completo permanece disponível para validação humana.</div></section></div>
  <div class="o2-grid-2"><section class="o2-card"><div class="o2-title">Gargalos por Processo Ordem2</div><div class="o2-subtitle">Ordenação pela taxa, com volume operacional visível</div>${o2RankBars(d.process,'process','#c93632','rate',10)}</section><section class="o2-card"><div class="o2-title">Gargalos por Equipe Ordem2</div><div class="o2-subtitle">Taxa proporcional: Ordem 2 ÷ incidências da própria Equipe Ordem2</div>${o2RankBars(d.team.filter(x=>x.incidents>=10),'team','#d96f19','rate',10)}</section></div>
  <div class="o2-grid-4"><section class="o2-card"><div class="o2-title">Causas geradoras</div>${o2RankBars(d.cause,'cause','#c93632','orders',7)}</section><section class="o2-card"><div class="o2-title">Viatura Ordem2</div><div class="o2-subtitle">Fora do Padrão não incluído</div>${o2RankBars(d.vehicle,'vehicle','#08a9e2','rate',4)}</section><section class="o2-card"><div class="o2-title">Turnos</div>${o2RankBars(d.turno,'turno','#00a34b','rate',3)}</section><section class="o2-card"><div class="o2-title">Pontos operacionais</div><div class="o2-subtitle">Maior taxa representativa por dimensão</div><table class="o2-mini-table"><tbody><tr onclick="openOrder2Drill('vehicle','${encodeURIComponent(topVehicle?.name||'')}')"><td>Viatura Ordem2</td><td><b>${esc(topVehicle?.name||'—')}</b></td><td>${topVehicle?fmtPct(topVehicle.rate):'—'}</td></tr><tr onclick="openOrder2Drill('turno','${encodeURIComponent(topTurno?.name||'')}')"><td>Turno</td><td><b>${esc(topTurno?.name||'—')}</b></td><td>${topTurno?fmtPct(topTurno.rate):'—'}</td></tr><tr onclick="openOrder2Drill('process','${encodeURIComponent(topProcess?.name||'')}')"><td>Processo Ordem2</td><td><b>${esc(topProcess?.name||'—')}</b></td><td>${topProcess?fmtPct(topProcess.rate):'—'}</td></tr><tr onclick="openOrder2Drill('team','${encodeURIComponent(topTeam?.name||'')}')"><td>Equipe Ordem2</td><td><b>${esc(topTeam?.name||'—')}</b></td><td>${topTeam?fmtPct(topTeam.rate):'—'}</td></tr></tbody></table></section></div>
  </div>`;wireOrder2Filters();enableOrder2Expanders(panel);
}
function order2DrillSelection(kind,encodedValue=''){
  const value=decodeURIComponent(String(encodedValue||'')),d=order2DiagnosisData(),allNoPeriod=order2ComparisonSourceRows(),parts=value.split('-').map(Number);let rows=[],title='Casos de Ordem 2';
  if(kind==='incidents'){rows=d.incidence;title='Total de Incidências'}else if(kind==='orders'){rows=d.orders;title='Total de Ordens 2'}else if(kind==='excluded'){rows=d.excluded;title='Marcações excluídas da Ordem 2'}else if(kind==='excluded-cause'){rows=d.excluded.filter(r=>String(r[COL.causa]||'')===value);title=`Causa excluída: ${value}`}
  else if(kind==='excluded-cause-month'){const [cause,month]=value.split('|');rows=d.excluded.filter(r=>String(r[COL.causa]||'')===cause&&order2ReferenceMonth(r)===Number(month));title=`Causa excluída: ${cause} — ${MESES_NOMES[Number(month)]}`}
  else if(kind==='month'||kind==='month-order'){rows=allNoPeriod.filter(r=>order2ReferenceYear(r)===parts[0]&&order2ReferenceMonth(r)===parts[1]&&(kind==='month'||isOrder2Row(r)));title=`${kind==='month'?'Incidências':'Ordens 2'} — ${MESES_NOMES[parts[1]]}/${parts[0]}`}
  else if(kind==='compare-month'){const m=Number(value),years=[S.order2UI.compareYearA,S.order2UI.compareYearB].map(Number);rows=allNoPeriod.filter(r=>years.includes(order2ReferenceYear(r))&&order2ReferenceMonth(r)===m&&isOrder2Row(r));title=`Comparativo ${MESES_NOMES[m]} — ${years.join(' x ')}`}
  else if(kind==='compare-accum'){const years=[S.order2UI.compareYearA,S.order2UI.compareYearB].map(Number),months=order2SelectedMonths();rows=allNoPeriod.filter(r=>years.includes(order2ReferenceYear(r))&&(!months.length||months.includes(order2ReferenceMonth(r)))&&isOrder2Row(r));title=`Comparativo acumulado — ${years.join(' x ')}`}
  else if(kind==='previous-month'){const p=order2PreviousMonth(d.incidence);rows=allNoPeriod.filter(r=>order2ReferenceYear(r)===p.year&&order2ReferenceMonth(r)===p.month&&isOrder2Row(r));title=`Ordens 2 — ${MESES_NOMES[p.month]}/${p.year}`}
  else if(kind==='year-orders'){rows=allNoPeriod.filter(r=>order2ReferenceYear(r)===Number(value)&&isOrder2Row(r));title=`Ordens 2 — ${value}`}
  else if(kind==='team'){rows=d.orders.filter(r=>String(r[COL.equipeOrdem2]||'').trim()===value);title=`Equipe Ordem2 ${value}`}
  else if(kind==='cause'){rows=d.orders.filter(r=>String(r[COL.causa]||'').trim()===value);title=`Causa ${value}`}
  else if(kind==='process'){rows=d.orders.filter(r=>(String(r[COL.processoOrdem2]||'').trim()||'Não identificado')===value);title=`Processo Ordem2 ${value}`}
  else if(kind==='vehicle'){rows=d.orders.filter(r=>order2Vehicle(r)===value);title=`Viatura Ordem2 ${value}`}
  else if(kind==='vehicle-panel'){rows=order2VehiclePanelRows(order2VehicleSourceRows(false)).filter(r=>isOrder2Row(r)&&order2Vehicle(r)===value);title=`Viatura Ordem2 ${value}`}
  else if(kind==='turno'){rows=d.orders.filter(r=>order2Turno(r)===value);title=value}
  else if(kind==='obs-status'){rows=d.obsGroups[value]||[];title=`Observação — ${value.replaceAll('_',' ')}`}
  else if(kind==='obs-attention'){rows=[...d.obsGroups.divergente,...d.obsGroups.inconclusiva,...d.obsGroups.sem_observacao];title='Observações que exigem validação'}
  else if(kind==='repeat-client'){rows=d.repeated.flatMap(x=>x.rows);title='Clientes com duas ou mais Ordens 2'}
  return{rows,title};
}
function openOrder2Drill(kind,value=''){
  const selected=order2DrillSelection(kind,value);S.order2DrillRows=selected.rows;S.order2DrillTitle=selected.title;const columns=[COL.numero,COL.nCliente,COL.dataInicio,COL.dataFim,COL.comEquipe,COL.ordem2Obs,COL.dt,COL.causasOrdem2,COL.equipeOrdem2,COL.processoOrdem2,COL.viaturaOrdem2,COL.causa,COL.observacao,COL.turnoHoraFim,...new Set(selected.rows.flatMap(r=>Object.keys(r).filter(k=>!k.startsWith('__'))))].filter((v,i,a)=>a.indexOf(v)===i),display=selected.rows.slice(0,300);
  document.getElementById('modalBox').classList.remove('o2-expanded-modal');document.getElementById('modalBox').classList.add('wide');document.getElementById('modalTitle').textContent=`${selected.title} — ${fmtNum(selected.rows.length)} registro(s)`;document.getElementById('modalBody').innerHTML=`<div class="o2-modal-actions"><button class="btn sm primary" onclick="exportOrder2Drill()">Exportar seleção completa</button></div><div class="o2-rule"><i class="dot"></i><span>A tabela exibe até 300 registros para preservar a navegação. A exportação contém <b>todos os ${fmtNum(selected.rows.length)} registros e todas as colunas da base central</b>.</span></div><div class="o2-drill-wrap"><table class="o2-drill"><thead><tr>${columns.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${display.map(r=>`<tr>${columns.map(c=>`<td>${esc(r[c] instanceof Date?fmtDateTime(r[c]):r[c]??'—')}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${columns.length}">Nenhum registro encontrado.</td></tr>`}</tbody></table></div>`;document.getElementById('modalBg').classList.add('show');
}
function exportOrder2Drill(){if(!S.order2DrillRows.length){alert('Não há registros para exportar.');return}exportRowsXlsx(S.order2DrillRows.map(r=>{const out={};Object.keys(r).filter(k=>!k.startsWith('__')).forEach(k=>out[k]=r[k]);out['Classificação Ordem 2']=isOrder2Row(r)?'ORDEM 2':isOrder2ExcludedCandidate(r)?'DESCONSIDERAR':'INCIDÊNCIA';out['Consistência Causa x Observação']=isOrder2Row(r)?order2ObservationStatus(r):'';return out}),`ordem_2_${stamp()}.xlsx`,'Base completa')}
function openOrder2Expanded(type){
  const current=order2Rows().incidence,historical=order2ComparisonSourceRows(),months=order2MonthlyRows(current,S.order2UI.year).filter(x=>x.incidents||x.orders),a=order2MonthlyRows(historical,S.order2UI.compareYearA),b=order2MonthlyRows(historical,S.order2UI.compareYearB),comparison=type==='comparison',box=document.getElementById('modalBox');box.classList.add('wide','o2-expanded-modal');document.getElementById('modalTitle').textContent=comparison?`Comparativo mensal — Ordem 2 ${S.order2UI.compareYearA} x ${S.order2UI.compareYearB}`:'Evolução mensal — Incidências x Ordem 2';document.getElementById('modalBody').innerHTML=`<div class="o2-expanded-content">${comparison?`<div class="o2-card-head"><div><div class="o2-title">Comparativo mensal — Ordem 2 ${S.order2UI.compareYearA} x ${S.order2UI.compareYearB}</div><div class="o2-subtitle">Períodos equivalentes</div></div>${order2ComparisonSelectHtml(true)}</div>${order2ComparisonSvg(a,b)}`:`<div class="o2-legend"><span><i style="background:${ORDER2_COLORS.inc}"></i>Incidências</span><span><i style="background:${ORDER2_COLORS.order}"></i>Ordens 2</span><span><i style="background:${ORDER2_COLORS.rate}"></i>% Ordem 2</span></div>${order2MonthlySvg(months)}`}</div>`;document.getElementById('modalBg').classList.add('show');
}
function exportOrder2Workbook(){
  const d=order2DiagnosisData();if(!d.incidence.length){alert('Não há dados no filtro atual.');return}if(typeof XLSX==='undefined'){exportRowsXlsx(d.orders,`ordem_2_${stamp()}.xlsx`,'Ordens 2');return}const wb=XLSX.utils.book_new(),clean=rows=>rows.map(r=>{const o={};Object.keys(r).filter(k=>!k.startsWith('__')).forEach(k=>o[k]=r[k]);return o}),append=(name,rows)=>XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rows.length?rows:[{'Sem dados':''}]),name.slice(0,31));append('Incidências',clean(d.incidence));append('Ordens 2',clean(d.orders));append('Causas Excluídas',clean(d.excluded));append('Diagnóstico Observações',d.orders.map(r=>({'Número':r[COL.numero],'Cliente':r[COL.nCliente],'Causa':r[COL.causa],'Observação':r[COL.observacao],'Classificação automática':order2ObservationStatus(r),'Equipe Ordem2':r[COL.equipeOrdem2],'Processo Ordem2':r[COL.processoOrdem2]})));append('Viaturas',d.vehicle.map(x=>({'Viatura Ordem2':x.name,'Incidências':x.incidents,'Ordens 2':x.orders,'% Ordem 2':x.rate})));append('Turnos',d.turno.map(x=>({'Turno':x.name,'Incidências':x.incidents,'Ordens 2':x.orders,'% Ordem 2':x.rate})));append('Equipes',d.team.map(x=>({'Equipe Ordem2':x.name,'Incidências':x.incidents,'Ordens 2':x.orders,'% Ordem 2':x.rate})));XLSX.writeFile(wb,`analise_ordem_2_${stamp()}.xlsx`);
}
async function exportOrder2Pptx(){
  if(!ensurePptxRuntime()){alert('O gerador de PowerPoint não foi carregado. Feche e abra novamente o HTML.');return}const d=order2DiagnosisData(),rate=d.incidence.length?d.orders.length/d.incidence.length*100:0,causes=[...d.cause].sort((a,b)=>b.orders-a.orders).slice(0,5),teams=[...d.team].sort((a,b)=>b.rate-a.rate).slice(0,5);try{setLoading(true,'Gerando apresentação…','Montando a análise de Ordem 2 em formato 16:9',20);await yieldUI();const pptx=new PptxGenJS();pptx.layout='LAYOUT_WIDE';pptx.author='Equipe Operacional';pptx.company='Equipe Operacional';pptx.subject='Análise de Ordem 2';pptx.title='Ordem 2 — Visão Geral e Diagnóstico';pptx.lang='pt-BR';const title=(slide,text,sub)=>{slide.addShape(pptx.ShapeType.rect,{x:0,y:0,w:13.333,h:.09,fill:{color:'008D5D'},line:{color:'008D5D'}});slide.addText(text,{x:.45,y:.23,w:8.7,h:.35,fontFace:'Arial',fontSize:20,bold:true,color:'14231D'});slide.addText(sub,{x:.45,y:.62,w:11.5,h:.22,fontFace:'Arial',fontSize:8,color:'71837B'})};let s=pptx.addSlide();s.background={color:'F0F5F2'};title(s,'Ordem 2 — Visão Geral',`Base central · ${order2CurrentPeriodLabel()} · colunas Ano e Mês`);const cards=[['INCIDÊNCIAS',fmtNum(d.incidence.length),'008D5D'],['ORDENS 2',fmtNum(d.orders.length),'DF741D'],['% ORDEM 2',fmtPct(rate),'103B82'],['CAUSAS EXCLUÍDAS',fmtNum(d.excluded.length),'D96F19']];cards.forEach((c,i)=>{const x=.45+i*3.15;s.addShape(pptx.ShapeType.roundRect,{x,y:1,w:2.9,h:.85,rectRadius:.08,fill:{color:'FFFFFF'},line:{color:'D5E1DC',width:1}});s.addShape(pptx.ShapeType.rect,{x,y:1,w:.06,h:.85,fill:{color:c[2]},line:{color:c[2]}});s.addText(c[0],{x:x+.16,y:1.12,w:2.5,h:.16,fontSize:7,bold:true,color:'74867E'});s.addText(c[1],{x:x+.16,y:1.35,w:2.5,h:.3,fontSize:20,bold:true,color:'14231D'})});s.addText('Principais causas geradoras',{x:.45,y:2.15,w:5.8,h:.3,fontSize:14,bold:true,color:'14231D'});causes.forEach((x,i)=>{const y=2.6+i*.56;s.addText(`${i+1}º  ${x.name}`,{x:.55,y,w:4.4,h:.2,fontSize:9,bold:true,color:'24342E'});s.addText(`${fmtNum(x.orders)} O2 · ${fmtNum(x.incidents)} inc. · ${fmtPct(x.rate)}`,{x:5.0,y,w:1.8,h:.2,fontSize:8,bold:true,align:'right',color:'C93632'});s.addShape(pptx.ShapeType.rect,{x:.55,y:y+.27,w:5.9*(x.orders/(causes[0]?.orders||1)),h:.07,fill:{color:'DF741D'},line:{color:'DF741D'}})});s.addText('Equipes com maior taxa',{x:7.0,y:2.15,w:5.7,h:.3,fontSize:14,bold:true,color:'14231D'});teams.forEach((x,i)=>{const y=2.6+i*.56;s.addText(`${i+1}º  ${x.name}`,{x:7.1,y,w:3.3,h:.2,fontSize:9,bold:true,color:'24342E'});s.addText(`${fmtPct(x.rate)} · ${fmtNum(x.orders)} O2`,{x:10.5,y,w:1.8,h:.2,fontSize:8,bold:true,align:'right',color:'C93632'});s.addShape(pptx.ShapeType.rect,{x:7.1,y:y+.27,w:5.2*(x.rate/(teams[0]?.rate||1)),h:.07,fill:{color:'008D5D'},line:{color:'008D5D'}})});s=pptx.addSlide();s.background={color:'F0F5F2'};title(s,'Diagnóstico de Ordem 2','Causa × observação, gargalos e pontos de atenção · todos os indicadores possuem drill-down no HTML');const obs=d.obsGroups;s.addText('Consistência automática entre causa e observação',{x:.45,y:1,w:6.1,h:.3,fontSize:14,bold:true});[['Compatível',obs.assertiva.length,'008D5D'],['Possível divergência',obs.divergente.length,'C93632'],['Inconclusiva',obs.inconclusiva.length,'D96F19'],['Sem observação',obs.sem_observacao.length,'74867E']].forEach((c,i)=>{const y=1.55+i*.75;s.addShape(pptx.ShapeType.roundRect,{x:.55,y,w:5.7,h:.55,fill:{color:'FFFFFF'},line:{color:c[2]}});s.addText(c[0],{x:.75,y:y+.16,w:3.8,h:.18,fontSize:10,bold:true});s.addText(fmtNum(c[1]),{x:4.9,y:y+.12,w:1,h:.25,fontSize:16,bold:true,align:'right',color:c[2]})});s.addText('Pontos de atenção',{x:6.8,y:1,w:5.8,h:.3,fontSize:14,bold:true});const points=[`Causa líder: ${causes[0]?.name||'—'} (${fmtNum(causes[0]?.orders||0)} O2)`,`Clientes com 2+ Ordens 2: ${fmtNum(d.repeated.length)}`,`Marcações com causa excluída: ${fmtNum(d.excluded.length)}`,`Observações para validação: ${fmtNum(obs.divergente.length+obs.inconclusiva.length+obs.sem_observacao.length)}`];points.forEach((t,i)=>s.addText(`• ${t}`,{x:6.95,y:1.55+i*.66,w:5.7,h:.35,fontSize:11,bold:i===0,color:i===0?'C93632':'24342E',breakLine:false}));s.addText('Nota metodológica: a compatibilidade semântica é uma triagem automática para priorização. A conclusão deve considerar o registro completo e validação de especialista.',{x:.55,y:6.55,w:12.1,h:.35,fontSize:8,color:'71837B',italic:true});await pptx.writeFile({fileName:`Ordem_2_${stamp()}.pptx`});}catch(err){console.error(err);alert('Não foi possível gerar a apresentação: '+(err.message||err))}finally{setLoading(false)}
}

/* ============================================================
   15. INIT
   ============================================================ */
document.addEventListener('click', ()=>document.querySelectorAll('.fpanel.open').forEach(p=>p.classList.remove('open')));

