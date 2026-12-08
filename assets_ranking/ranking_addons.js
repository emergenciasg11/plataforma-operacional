
/* V133 — Local + Intervalo Correto + visibilidade dinâmica
 * O bloco roda em DOMContentLoaded (depois do init das páginas). Cria filtros
 * em cada página, instala hooks de mudança e expõe duas funções globais que
 * são chamadas pelos RAW.filter / TL_DATA.filter de cada pageR(). */
window._v133ShowLocal = false;     /* true quando São Gonçalo é a base ativa  */
window._v133LocalSel  = {};        /* { p1:['SG','MN','RBN'], p2:[...], ... }*/
window._v133IntCorrSel= {p1:'Todos', tl:'Todos'};
window._V133_BASE_SG  = 'São Gonçalo';
window._V133_LOCAIS   = ['SG','MN','RBN'];

/* Filtra um registro de RAW pela seleção Local da página ATIVA + IntCorr da p1.
 * Se São Gonçalo não está na seleção de Base, o filtro Local é ignorado.   */
window._v133RawFilter = function(r){
    var pg = (function(){var on=document.querySelector('.pg.on');return on?on.id:'p1';})();
    if(window._v133ShowLocal){
        var sel = window._v133LocalSel[pg];
        if(sel && sel.length>0 && sel.length<window._V133_LOCAIS.length){
            if(!r.local || sel.indexOf(r.local)<0) return false;
        }
    }
    if(pg==='p1'){
        var ic=window._v133IntCorrSel.p1||'Todos';
        if(ic!=='Todos'){
            if(r.intCorr!==ic) return false;
        }
    }
    return true;
};

/* Filtra um registro da Timeline pela seleção Local (na p7) e IntCorr (na p7). */
window._v133TlFilter = function(r){
    if(window._v133ShowLocal){
        var sel = window._v133LocalSel.p7;
        if(sel && sel.length>0 && sel.length<window._V133_LOCAIS.length){
            if(!r.local || sel.indexOf(r.local)<0) return false;
        }
    }
    var ic=window._v133IntCorrSel.tl||'Todos';
    if(ic!=='Todos'){
        if(r.intCorr!==ic) return false;
    }
    return true;
};

/* Helper: verifica se "São Gonçalo" está na seleção do filtro Base de uma pg. */
function _v133_isSgActive(baseMsId){
    if(!baseMsId) return false;
    if(typeof window.getMultiValues!=='function') return false;
    var vals=window.getMultiValues(baseMsId)||[];
    return vals.indexOf(window._V133_BASE_SG) >= 0;
}

/* Cria um <div class="fg"> com um multi-select Local e devolve o id do .ms. */
function _v133_addLocalFilter(flEl, pageKey, onChange){
    if(!flEl || flEl.querySelector('[data-v133-local="'+pageKey+'"]')) return null;
    var fg = document.createElement('div');
    fg.className='fg';
    fg.dataset.v133LocalFg = pageKey;
    fg.style.display='none';
    var msId = 'v133loc_'+pageKey;
    fg.innerHTML = '<label>Local</label><div id="'+msId+'" class="ms" data-title="Local" data-v133-local="'+pageKey+'"></div>';
    flEl.appendChild(fg);
    if(typeof window.setMultiOptions==='function'){
        window.setMultiOptions(msId, window._V133_LOCAIS, window._V133_LOCAIS, function(){
            window._v133LocalSel[pageKey] = window.getMultiValues(msId);
            if(onChange) onChange();
        });
        window._v133LocalSel[pageKey] = window._V133_LOCAIS.slice();
    }
    return msId;
}

/* Cria um <div class="fg"> com select Todos/Sim/Não para Intervalo Correto. */
function _v133_addIntCorrFilter(flEl, pageKey, onChange){
    if(!flEl || flEl.querySelector('[data-v133-intcorr="'+pageKey+'"]')) return null;
    var fg = document.createElement('div');
    fg.className='fg';
    fg.dataset.v133IntcorrFg = pageKey;
    var selId = 'v133intc_'+pageKey;
    fg.innerHTML = '<label>Intervalo Correto</label><select id="'+selId+'" data-v133-intcorr="'+pageKey+'">'
                 + '<option value="Todos">Todos</option><option value="Sim">Sim</option><option value="Não">Não</option></select>';
    flEl.appendChild(fg);
    var sel = fg.querySelector('select');
    sel.addEventListener('change', function(){
        window._v133IntCorrSel[pageKey==='p7'?'tl':'p1'] = sel.value;
        if(onChange) onChange();
    });
    return selId;
}

/* Atualiza window._v133ShowLocal com base na p1 (que é a página de referência)
 * e refresca a visibilidade dos fg.v133-local em todas as páginas.  */
function _v133_syncLocalVisibility(refreshFns){
    var sgActive = _v133_isSgActive('fbasems'); // Base da Página 1
    window._v133ShowLocal = sgActive;
    document.querySelectorAll('[data-v133-local-fg]').forEach(function(fg){
        fg.style.display = sgActive ? '' : 'none';
    });
    if(refreshFns){ refreshFns.forEach(function(fn){ try{ fn(); }catch(e){} }); }
}

/* Setup principal: roda após o DOMContentLoaded original ter populado tudo. */
function _v133_setup(){
    /* PÁGINA 1 (Ranking) — Local + Intervalo Correto */
    var fl1 = document.querySelector('#p1 .fl');
    if(fl1){
        _v133_addLocalFilter(fl1, 'p1', function(){ if(typeof p1R==='function') p1R(); });
        _v133_addIntCorrFilter(fl1, 'p1', function(){ if(typeof p1R==='function') p1R(); });
    }
    /* Páginas 2-6, 8 (filtro Local também — fica visível apenas com SG ativa)  */
    [['p2','p2basems',function(){ if(typeof p2R==='function') p2R(true); }],
     ['p3','p3basems',function(){ if(typeof p3R==='function') p3R(); }],
     ['p4','p4basems',function(){ if(typeof p4R==='function') p4R(); }],
     ['p5','p5basems',function(){ if(typeof p5R==='function') p5R(); }],
     ['p6','p6basems',function(){ if(typeof p6R==='function') p6R(); }],
     ['p8','p8basems',function(){ if(typeof p8R==='function') p8R(true); }]
    ].forEach(function(spec){
        var fl = document.querySelector('#'+spec[0]+' .fl');
        if(fl) _v133_addLocalFilter(fl, spec[0], spec[2]);
    });
    /* PÁGINA 7 (Timeline) — Local + Intervalo Correto */
    var fl7 = document.querySelector('#p7 .fl');
    if(fl7){
        _v133_addLocalFilter(fl7, 'p7', function(){ if(typeof tlApply==='function') tlApply(); });
        _v133_addIntCorrFilter(fl7, 'p7', function(){ if(typeof tlApply==='function') tlApply(); });
    }

    /* Hook: sempre que a seleção do filtro Base mudar, recalcula a flag de SG.
     * Usa MutationObserver no botão de cada multi-select Base, pois o handler
     * setMultiOptions já dispara onChange — mas o nosso show/hide precisa rodar
     * mesmo quando a mudança vem do reset.                                  */
    var refreshAll = [
        function(){ if(typeof p1R==='function') p1R(); },
        function(){ if(typeof p2R==='function') p2R(true); },
        function(){ if(typeof p3R==='function') p3R(); },
        function(){ if(typeof p4R==='function') p4R(); },
        function(){ if(typeof p5R==='function') p5R(); },
        function(){ if(typeof p6R==='function') p6R(); },
        function(){ if(typeof p8R==='function') p8R(true); },
        function(){ if(typeof tlApply==='function' && document.getElementById('p7').classList.contains('on')) tlApply(); }
    ];
    ['fbasems','p2basems','p3basems','p4basems','p5basems','p6basems','p8basems']
    .forEach(function(id){
        var root = document.getElementById(id);
        if(!root) return;
        var btn = root.querySelector('.ms-btn');
        if(!btn) return;
        /* Pequeno truque: monitora cliques na lista e o próprio botão. */
        root.addEventListener('click', function(){
            setTimeout(function(){ _v133_syncLocalVisibility(refreshAll); }, 0);
        }, true);
    });

    /* Sincroniza estado inicial logo após o setup. */
    setTimeout(function(){ _v133_syncLocalVisibility(refreshAll); }, 50);
    console.log('[V133] Filtros Local + Intervalo Correto + Cartão Despacho prontos.');
}

if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded', function(){ setTimeout(_v133_setup, 80); });
}else{
    setTimeout(_v133_setup, 80);
}



/* V135 — Local por página + Intervalo Correto no Ranking */
(function(){
  window._V135_PAGE_BASE = {
    p1:'fbasems', p2:'p2basems', p3:'p3basems', p4:'p4basems',
    p6:'p6basems', p8:'p8basems', p9:'p9basems', p10:'p10basems',
    p11:'p11basems', p12:'p12basems', p13:'p13basems'
  };
  window._V135_REFRESH = {
    p1:function(){ if(typeof p1R==='function') p1R(); },
    p2:function(){ if(typeof p2R==='function') p2R(true); },
    p3:function(){ if(typeof p3R==='function') p3R(); },
    p4:function(){ if(typeof p4R==='function') p4R(); },
    p5:function(){ if(typeof p5R==='function') p5R(); },
    p6:function(){ if(typeof p6R==='function') p6R(); },
    p7:function(){ if(typeof tlApply==='function') tlApply(); },
    p8:function(){ if(typeof p8R==='function') p8R(true); },
    p9:function(){ if(typeof p9R==='function') p9R(); },
    p10:function(){ if(typeof p10R==='function') p10R(); },
    p11:function(){ if(typeof p11R==='function') p11R(); },
    p12:function(){ if(typeof p12R==='function') p12R(true); },
    p13:function(){ if(typeof p13R==='function') p13R(false); }
  };
  function pageOn(){ var on=document.querySelector('.pg.on'); return on?on.id:'p1'; }
  window._v135SgActiveForPage = function(pg){
    pg = pg || pageOn();
    var id = window._V135_PAGE_BASE[pg];
    if(id && typeof getMultiValues==='function'){
      var vals = getMultiValues(id) || [];
      return vals.indexOf('São Gonçalo') >= 0;
    }
    // Páginas sem filtro Base próprio (ex.: Timeline e Por Bases) usam a Página Ranking como referência.
    if(typeof getMultiValues==='function'){
      var p1 = getMultiValues('fbasems') || [];
      return p1.indexOf('São Gonçalo') >= 0;
    }
    return !!window._v133ShowLocal;
  };
  function localPass(r,pg){
    if(!window._v135SgActiveForPage(pg)) return true;
    var sel=(window._v133LocalSel||{})[pg] || [];
    var opts=window._V133_LOCAIS || ['SG','MN','RBN'];
    if(sel.length>0 && sel.length<opts.length){
      return !!(r && r.local && sel.indexOf(r.local)>=0);
    }
    return true;
  }
  function intPass(r,pg){
    var sel='Todos';
    if(pg==='p1') sel=(window._v133IntCorrSel&&window._v133IntCorrSel.p1)||'Todos';
    else if(pg==='p7') sel=(window._v133IntCorrSel&&window._v133IntCorrSel.tl)||'Todos';
    if(sel==='Todos') return true;
    return r && r.intCorr===sel;
  }
  window._v133RawFilter = function(r){ var pg=pageOn(); return localPass(r,pg) && intPass(r,pg); };
  window._v133TlFilter  = function(r){ return localPass(r,'p7') && intPass(r,'p7'); };
  function syncVisibility(){
    document.querySelectorAll('[data-v133-local-fg]').forEach(function(fg){
      var pg=fg.getAttribute('data-v133-local-fg');
      fg.style.display = window._v135SgActiveForPage(pg) ? '' : 'none';
    });
  }
  function addLocal(pg){
    var fl=document.querySelector('#'+pg+' .fl');
    if(!fl || fl.querySelector('[data-v133-local="'+pg+'"]')) return;
    var fn=window._V135_REFRESH[pg] || function(){};
    if(typeof _v133_addLocalFilter==='function') _v133_addLocalFilter(fl,pg,function(){fn();});
  }
  function addMissing(){
    ['p1','p2','p3','p4','p5','p6','p7','p8','p9','p10','p11','p12','p13','p14'].forEach(addLocal);
    if(document.querySelector('#p1 .fl') && !document.querySelector('[data-v133-intcorr="p1"]') && typeof _v133_addIntCorrFilter==='function'){
      _v133_addIntCorrFilter(document.querySelector('#p1 .fl'),'p1',function(){ if(typeof p1R==='function') p1R(); });
    }
    if(document.querySelector('#p7 .fl') && !document.querySelector('[data-v133-intcorr="p7"]') && typeof _v133_addIntCorrFilter==='function'){
      _v133_addIntCorrFilter(document.querySelector('#p7 .fl'),'p7',function(){ if(typeof tlApply==='function') tlApply(); });
    }
    syncVisibility();
  }
  function bindBase(id){
    var el=document.getElementById(id); if(!el || el.dataset.v135Bound==='1') return;
    el.dataset.v135Bound='1';
    el.addEventListener('click',function(){ setTimeout(function(){syncVisibility(); var pg=pageOn(); var fn=window._V135_REFRESH[pg]; if(fn)fn();},0); },true);
  }
  function boot(){
    addMissing();
    Object.keys(window._V135_PAGE_BASE).forEach(function(pg){ bindBase(window._V135_PAGE_BASE[pg]); });
    bindBase('fbasems');
    setTimeout(addMissing,250);
    setTimeout(syncVisibility,500);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',function(){setTimeout(boot,180);});
  else setTimeout(boot,180);
})();



/* V136 — normalização da Base para ativar Local em SÃO GONÇALO/São Gonçalo */
(function(){
  function normTxt(v){
    return String(v||'')
      .normalize('NFD').replace(/[\u0300-\u036f]/g,'')
      .trim().toUpperCase();
  }
  function isSg(v){ return normTxt(v)==='SAO GONCALO'; }

  window._v136IsSgBase = isSg;

  /* Sobrescreve a verificação usada pelo V133/V135 */
  window._v135SgActiveForPage = function(pg){
    pg = pg || (document.querySelector('.pg.on')?.id || 'p1');
    const map = window._V135_PAGE_BASE || {
      p1:'fbasems', p2:'p2basems', p3:'p3basems', p4:'p4basems',
      p6:'p6basems', p8:'p8basems', p9:'p9basems', p10:'p10basems',
      p11:'p11basems', p12:'p12basems', p13:'p13basems'
    };
    const id = map[pg];
    if(id && typeof getMultiValues==='function'){
      const vals = getMultiValues(id) || [];
      return vals.some(isSg);
    }
    if(typeof getMultiValues==='function'){
      const p1 = getMultiValues('fbasems') || [];
      return p1.some(isSg);
    }
    return !!window._v133ShowLocal;
  };

  /* Mantém compatibilidade com o filtro global V133 */
  window._v133_isSgActive = window._v135SgActiveForPage;

  /* Recria o filtro global RAW com Local e Intervalo usando a Base normalizada */
  window._v133RawFilter = function(r){
    const pg = document.querySelector('.pg.on')?.id || 'p1';

    if(window._v135SgActiveForPage(pg)){
      const sel = (window._v133LocalSel||{})[pg] || [];
      const opts = window._V133_LOCAIS || ['SG','MN','RBN'];
      if(sel.length>0 && sel.length<opts.length){
        if(!r || !r.local || sel.indexOf(r.local)<0) return false;
      }
    }

    const ic = pg==='p1'
      ? ((window._v133IntCorrSel||{}).p1 || 'Todos')
      : ((window._v133IntCorrSel||{})[pg] || 'Todos');
    if(ic && ic!=='Todos'){
      if(!r || r.intCorr!==ic) return false;
    }
    return true;
  };

  window._v133TlFilter = function(r){
    const pg = 'p7';
    if(window._v135SgActiveForPage(pg)){
      const sel = (window._v133LocalSel||{})[pg] || [];
      const opts = window._V133_LOCAIS || ['SG','MN','RBN'];
      if(sel.length>0 && sel.length<opts.length){
        if(!r || !r.local || sel.indexOf(r.local)<0) return false;
      }
    }
    const ic = ((window._v133IntCorrSel||{}).tl || 'Todos');
    if(ic && ic!=='Todos'){
      if(!r || r.intCorr!==ic) return false;
    }
    return true;
  };

  /* Reavalia a visibilidade dos filtros Local após a carga dos multiselects */
  function refreshLocalVisibility(){
    document.querySelectorAll('[id$="localfg"]').forEach(fg=>{
      const pg = fg.id.replace('localfg','') || 'p1';
      fg.style.display = window._v135SgActiveForPage(pg) ? '' : 'none';
    });
  }
  document.addEventListener('DOMContentLoaded', function(){
    setTimeout(refreshLocalVisibility, 0);
    setTimeout(refreshLocalVisibility, 300);
    setTimeout(refreshLocalVisibility, 1000);
    document.addEventListener('click', function(){ setTimeout(refreshLocalVisibility, 50); }, true);
    document.addEventListener('change', function(){ setTimeout(refreshLocalVisibility, 50); }, true);
  });
})();



/* V137 — Local aplicado pelo estado atual do DOM + sem Intervalo Correto no Ranking */
(function(){
  const LOCAIS = ['SG','MN','RBN'];

  function normTxt(v){
    return String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase();
  }
  function isSg(v){ return normTxt(v)==='SAO GONCALO'; }

  function pageBaseMsId(pg){
    const map = window._V135_PAGE_BASE || {
      p1:'fbasems', p2:'p2basems', p3:'p3basems', p4:'p4basems', p5:'p5basems',
      p6:'p6basems', p8:'p8basems', p9:'p9basems', p10:'p10basems',
      p11:'p11basems', p12:'p12basems', p13:'p13basems'
    };
    return map[pg] || null;
  }

  function sgActiveForPage(pg){
    pg = pg || (document.querySelector('.pg.on')?.id || 'p1');
    const id = pageBaseMsId(pg) || 'fbasems';
    if(typeof window.getMultiValues==='function'){
      const vals = window.getMultiValues(id) || [];
      return vals.some(isSg);
    }
    return false;
  }

  function localSelection(pg){
    const id = 'v133loc_' + pg;
    if(typeof window.getMultiValues==='function' && document.getElementById(id)){
      return window.getMultiValues(id) || [];
    }
    const cached = (window._v133LocalSel||{})[pg];
    return Array.isArray(cached) ? cached : LOCAIS.slice();
  }

  function localPassesRecord(r, pg){
    if(!sgActiveForPage(pg)) return true;
    const sel = localSelection(pg);
    if(sel.length===0) return false;
    if(sel.length>=LOCAIS.length) return true;
    return !!(r && r.local && sel.indexOf(r.local)>=0);
  }

  window._v137SgActiveForPage = sgActiveForPage;
  window._v135SgActiveForPage = sgActiveForPage;
  window._v133_isSgActive = function(baseMsId){
    if(typeof window.getMultiValues!=='function') return false;
    return (window.getMultiValues(baseMsId)||[]).some(isSg);
  };

  // Ranking e demais páginas RAW: somente Local. Intervalo Correto removido da p1.
  window._v133RawFilter = function(r){
    const pg = document.querySelector('.pg.on')?.id || 'p1';
    return localPassesRecord(r, pg);
  };

  // Timeline: mantém Local + Intervalo Correto.
  window._v133TlFilter = function(r){
    const pg = 'p7';
    if(!localPassesRecord(r, pg)) return false;
    const ic = ((window._v133IntCorrSel||{}).tl || 'Todos');
    if(ic && ic!=='Todos'){
      if(!r || r.intCorr!==ic) return false;
    }
    return true;
  };

  function refreshLocalVisibility(){
    document.querySelectorAll('[data-v133-local-fg], [id$="localfg"]').forEach(fg=>{
      let pg = fg.dataset.v133LocalFg || fg.id.replace('localfg','') || 'p1';
      fg.style.display = sgActiveForPage(pg) ? '' : 'none';
    });
    // Compatibilidade com badge antigo que ainda usa _v133ShowLocal.
    window._v133ShowLocal = sgActiveForPage('p1');
  }

  function removeRankingIntervalFilter(){
    const el = document.querySelector('[data-v133-intcorr="p1"]');
    if(el){
      const fg = el.closest('.fg') || el.parentElement;
      if(fg) fg.remove();
    }
    if(window._v133IntCorrSel) window._v133IntCorrSel.p1 = 'Todos';
  }

  function bindLocalFilters(){
    document.querySelectorAll('[id^="v133loc_"]').forEach(root=>{
      if(root.dataset.v137Bound==='1') return;
      root.dataset.v137Bound='1';
      root.addEventListener('change', function(){
        const pg = root.id.replace('v133loc_','');
        if(window._v133LocalSel && typeof window.getMultiValues==='function'){
          window._v133LocalSel[pg] = window.getMultiValues(root.id) || [];
        }
        if(pg==='p1' && typeof window.p1R==='function') window.p1R();
        else if(pg==='p7' && typeof window.tlApply==='function') window.tlApply();
        else {
          const fn = window[pg+'R'];
          if(typeof fn==='function') fn(pg==='p2' || pg==='p8');
        }
      }, true);
    });
  }

  function boot(){
    removeRankingIntervalFilter();
    refreshLocalVisibility();
    bindLocalFilters();
    document.addEventListener('click', function(){
      setTimeout(function(){ removeRankingIntervalFilter(); refreshLocalVisibility(); bindLocalFilters(); }, 30);
    }, true);
    document.addEventListener('change', function(){
      setTimeout(function(){ removeRankingIntervalFilter(); refreshLocalVisibility(); bindLocalFilters(); }, 30);
    }, true);
  }

  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', function(){ setTimeout(boot, 120); });
  else setTimeout(boot, 120);
})();



/* V138 — corrige re-render do Local nas páginas p1..p6, p8 */
(function(){
  var TRIGGER = {
    p1:'fi', p2:'p2i', p3:'p3i', p4:'p4i',
    p5:'p5i', p6:'p6i', p8:'p8i'
  };

  function fireRefresh(pg){
    if(pg==='p7'){
      if(typeof window.tlApply==='function') window.tlApply();
      return;
    }
    var inputId = TRIGGER[pg];
    if(!inputId) return;
    var el = document.getElementById(inputId);
    if(!el) return;
    /* Algumas páginas escutam 'change'; o p2period também escuta 'input'.
       Disparamos os dois para cobrir todos os casos. */
    try{ el.dispatchEvent(new Event('change', {bubbles:true})); }catch(e){}
    try{ el.dispatchEvent(new Event('input',  {bubbles:true})); }catch(e){}
  }

  /* Mantém a seleção em sincronia (V137 já faz isso), mas garante que o
     dispatch aconteça mesmo se o listener do V137 perder o evento. */
  function bindAll(){
    document.querySelectorAll('[id^="v133loc_"]').forEach(function(root){
      if(root.dataset.v138Bound==='1') return;
      root.dataset.v138Bound='1';
      var pg = root.id.replace('v133loc_','');
      root.addEventListener('change', function(){
        if(window._v133LocalSel && typeof window.getMultiValues==='function'){
          window._v133LocalSel[pg] = window.getMultiValues(root.id) || [];
        }
        fireRefresh(pg);
      }, false);
    });
  }

  function boot(){
    bindAll();
    /* Observador leve: novos multiselects criados em runtime também são ligados. */
    var obs = new MutationObserver(function(){ bindAll(); });
    obs.observe(document.body, {childList:true, subtree:true});
    console.log('[V138] Re-render do filtro Local plugado nos inputs-gatilho.');
  }

  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded', function(){ setTimeout(boot, 200); });
  }else{
    setTimeout(boot, 200);
  }
})();



(function(){
  const fmtBR=d=>{
    if(!d)return '';
    const x=new Date(d+'T00:00:00');
    return isNaN(x)?d:x.toLocaleDateString('pt-BR');
  };

  function addFilterToggles(){
    document.querySelectorAll('.fl').forEach((fl,idx)=>{
      if(fl.querySelector('.v171-filter-toggle'))return;
      const bt=document.createElement('button');
      bt.type='button';
      bt.className='v171-filter-toggle';
      bt.innerHTML='<span>FILTROS</span><span class="v171-filter-summary"></span>';
      bt.addEventListener('click',()=>{
        fl.classList.toggle('v171-collapsed');
        localStorage.setItem('v171_filters_collapsed',fl.classList.contains('v171-collapsed')?'1':'0');
        updateFilterSummaries();
      });
      fl.prepend(bt);
      if(localStorage.getItem('v171_filters_collapsed')!=='0'){
        fl.classList.add('v171-collapsed');
      }
    });
    updateFilterSummaries();
  }

  function updateFilterSummaries(){
    document.querySelectorAll('.fl').forEach(fl=>{
      const sum=fl.querySelector('.v171-filter-summary');
      if(!sum)return;
      const vals=[];
      fl.querySelectorAll('select,input[type=date],input[type=number]').forEach(el=>{
        if(el.offsetParent===null && !fl.classList.contains('v171-collapsed'))return;
        const label=el.closest('.fg')?.querySelector('label')?.textContent?.trim()||'';
        const value=el.tagName==='SELECT'
          ?el.options[el.selectedIndex]?.textContent?.trim()
          :el.value;
        if(value && !/^todas?$/i.test(value) && !/^todos?$/i.test(value)){
          vals.push(label?`${label}: ${value}`:value);
        }
      });
      sum.textContent=vals.slice(0,4).join(' · ')+(vals.length>4?` · +${vals.length-4}`:'');
    });
  }

  function setSelectByText(el,targets){
    if(!el)return false;
    const list=Array.isArray(targets)?targets:[targets];
    const opt=[...el.options].find(o=>list.some(t=>
      o.textContent.trim().toLowerCase()===String(t).toLowerCase() ||
      String(o.value).toLowerCase()===String(t).toLowerCase()
    ));
    if(!opt)return false;
    el.value=opt.value;
    el.dispatchEvent(new Event('change',{bubbles:true}));
    return true;
  }

  function applyDefaults(){
    const dates=(window.ROWS||window.rows||window.DATA||[])
      .map(r=>r.dt||r.data||r.data_ref||r.dataReferencia||r['Data Referência'])
      .filter(Boolean)
      .map(String)
      .sort();
    const maxDate=dates.length?dates[dates.length-1]:null;

    document.querySelectorAll('input[type=date]').forEach(el=>{
      const txt=(el.closest('.fg')?.querySelector('label')?.textContent||'').toLowerCase();
      if(!maxDate)return;
      if(txt.includes('fim')){
        el.value=maxDate.slice(0,10);
        el.dispatchEvent(new Event('change',{bubbles:true}));
      }else if(txt.includes('início')||txt.includes('inicio')){
        const d=new Date(maxDate.slice(0,10)+'T00:00:00');
        const first=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-01`;
        el.value=first;
        el.dispatchEvent(new Event('change',{bubbles:true}));
      }
    });

    document.querySelectorAll('select').forEach(el=>{
      const txt=(el.closest('.fg')?.querySelector('label')?.textContent||'').toLowerCase();
      if(txt.includes('empresa'))setSelectByText(el,['Enel']);
      if(txt.includes('tipo equipe')||txt.includes('tipo de equipe')){
        setSelectByText(el,['Operação','Operacao']);
      }
    });

    updateFilterSummaries();
  }

  function professionalizePlotly(){
    if(!window.Plotly)return;
    document.querySelectorAll('.js-plotly-plot').forEach(gd=>{
      if(gd.dataset.v172Styled==='1')return;
      try{
        gd.dataset.v172Styled='1';
        const update={
          paper_bgcolor:'#ffffff',
          plot_bgcolor:'#ffffff',
          font:{family:'Segoe UI, Arial, sans-serif',color:'#4f5866',size:11},
          margin:{l:48,r:24,t:48,b:42},
          hoverlabel:{bgcolor:'#171a20',bordercolor:'#171a20',font:{color:'#fff'}},
          xaxis:{
            showgrid:false,
            zeroline:false,
            linecolor:'#dfe3e8',
            tickfont:{color:'#778091',size:10},
            titlefont:{color:'#596273',size:11}
          },
          yaxis:{
            showgrid:true,
            gridcolor:'#e8ebef',
            gridwidth:1,
            zeroline:false,
            linecolor:'#dfe3e8',
            nticks:5,
            tickfont:{color:'#778091',size:10},
            titlefont:{color:'#596273',size:11}
          },
          legend:{
            orientation:'h',
            yanchor:'bottom',
            y:1.02,
            xanchor:'left',
            x:0,
            font:{size:10,color:'#596273'}
          }
        };
        Plotly.relayout(gd,update);

        const traces=gd.data||[];
        traces.forEach((tr,i)=>{
          const common={};
          if(tr.type==='bar'){
            common.marker={
              ...(tr.marker||{}),
              color:(tr.marker&&tr.marker.color)||'#315b73',
              line:{width:0}
            };
            common.textposition=tr.text?'outside':'none';
            common.cliponaxis=false;
          }else if(tr.type==='scatter'){
            common.line={...(tr.line||{}),width:2,color:(tr.line&&tr.line.color)||'#315b73'};
            common.marker={...(tr.marker||{}),size:6,color:(tr.marker&&tr.marker.color)||'#315b73'};
          }else if(tr.type==='box'){
            common.marker={...(tr.marker||{}),color:'#315b73',opacity:.55};
            common.line={...(tr.line||{}),color:'#315b73',width:1.5};
            common.fillcolor='rgba(49,91,115,.12)';
          }else if(tr.type==='histogram'){
            common.marker={...(tr.marker||{}),color:'#315b73',line:{width:0}};
            common.opacity=.9;
          }
          if(Object.keys(common).length){
            Plotly.restyle(gd,common,[i]);
          }
        });
      }catch(e){}
    });
  }

  function init(){
    addFilterToggles();
    applyDefaults();
    professionalizePlotly();
    document.addEventListener('change',updateFilterSummaries,true);

    // Sem MutationObserver global: evita ciclos de renderização do Plotly.
    // Os gráficos são estilizados na inicialização e após a troca de página.
    document.addEventListener('click',e=>{
      if(e.target.closest('.nb')){
        setTimeout(()=>{
          addFilterToggles();
          professionalizePlotly();
          updateFilterSummaries();
        },180);
      }
    },true);
  }

  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded',init);
  }else{
    init();
  }
})();



(function(){
  function enhanceRankingTable(){
    const page=document.getElementById('p1');
    const tb=document.getElementById('tb');
    if(!page||!tb)return;

    const tw=tb.closest('.tw');
    if(!tw||tw.closest('.v174-ranking-section'))return;

    const section=document.createElement('section');
    section.className='v174-ranking-section';

    const toolbar=document.createElement('div');
    toolbar.className='v174-table-toolbar';
    toolbar.innerHTML=`
      <div class="v174-table-icon">#</div>
      <div>
        <div class="v174-table-title">Ranking detalhado das equipes</div>
        <div class="v174-table-subtitle">
          Indicadores consolidados no período selecionado · clique no cabeçalho para ordenar
        </div>
      </div>
      <div class="v174-table-note">Cabeçalho e equipes fixos</div>
    `;

    tw.parentNode.insertBefore(section,tw);
    section.appendChild(toolbar);
    section.appendChild(tw);

    const labels={
      pos:'Pos.',
      eq:'Equipe',
      sc:'Score',
      dias:'Dias',
      efic:'Eficiência',
      pe:'Pts.',
      util:'Utilização',
      pu:'Pts.',
      prod:'Produtividade',
      ativ:'Ativ./dia',
      pa:'Pts.',
      tt:'Task Time',
      pt:'Pts.',
      ts:'TMR Sec.',
      pts:'Pts.',
      ti:'TMR Imp.',
      pti:'Pts.',
      login:'1º Login',
      pl:'Pts.',
      desloc:'1º Desloc.',
      pd:'Pts.',
      retorno:'Retorno',
      pr:'Pts.',
      tml:'TML'
    };
    tw.querySelectorAll('th[data-col]').forEach(th=>{
      const key=th.dataset.col;
      if(labels[key])th.textContent=labels[key];
    });
  }

  function initV174(){
    enhanceRankingTable();

    document.addEventListener('click',e=>{
      if(e.target.closest('.nb')){
        setTimeout(enhanceRankingTable,120);
      }
    },true);
  }

  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded',initV174);
  }else{
    initV174();
  }
})();



(function(){
  const p9Info={
    'p9c-classif':['Classificação / Score','Evolução semanal · indicador síntese'],
    'p9c-efic':['Eficiência','Média semanal · maior é melhor · meta 100%'],
    'p9c-util':['Utilização','Média semanal · maior é melhor · meta 85%'],
    'p9c-tt':['Task Time','Média semanal · maior é melhor · meta 50%'],
    'p9c-ativ':['Ativ./Equipe/Dia','Produtividade semanal · maior é melhor · meta 4,5'],
    'p9c-ts':['TMR Secundário','Minutos por semana · menor é melhor · meta 40 min'],
    'p9c-ti':['TMR Improdutivo','Minutos por semana · menor é melhor · meta 20 min'],
    'p9c-login':['1º Login','Minutos por semana · menor é melhor · meta 8 min'],
    'p9c-despacho':['1º Despacho','Minutos por semana · menor é melhor · meta 10 min'],
    'p9c-desloc':['1º Deslocamento','Minutos por semana · menor é melhor · meta 25 min'],
    'p9c-retorno':['Retorno à Base','Minutos por semana · menor é melhor · meta 40 min'],
    'p9c-tml':['TML','Tempo médio de deslocamento · menor é melhor · meta 25 min']
  };

  function enhanceP9Titles(){
    Object.entries(p9Info).forEach(([id,info])=>{
      const canvas=document.getElementById(id);
      const h3=canvas?.closest('.cc')?.querySelector('h3');
      if(!h3||h3.dataset.v175==='1')return;
      h3.dataset.v175='1';
      h3.innerHTML=`${info[0]}<span class="v175-chart-sub">${info[1]}</span>`;
    });
  }

  function enhanceMonthlyTable(){
    document.querySelectorAll('.p2-monthly-table tbody').forEach(tbody=>{
      if(tbody.dataset.v175==='1')return;
      tbody.dataset.v175='1';

      const rows=[...tbody.querySelectorAll('tr')];
      const groups=[
        {name:'Score',match:s=>/classifica|score/i.test(s)},
        {name:'Percentuais',match:s=>/efici|utiliza|task time/i.test(s)},
        {name:'Produtividade',match:s=>/ativ/i.test(s)},
        {name:'Tempos',match:s=>/login|despacho|deslocamento|retorno|tmr|tml/i.test(s)},
        {name:'Contagens',match:s=>/improdutivos|reincidentes|ordem 2/i.test(s)}
      ];
      let lastGroup='';
      rows.forEach(row=>{
        const label=row.cells[0]?.textContent?.trim()||'';
        const group=groups.find(g=>g.match(label))?.name||'Outros';
        if(group!==lastGroup){
          const tr=document.createElement('tr');
          tr.className='v175-group-row';
          const td=document.createElement('td');
          td.colSpan=Math.max(1,row.cells.length);
          td.textContent=group;
          tr.appendChild(td);
          tbody.insertBefore(tr,row);
          lastGroup=group;
        }
      });
    });
  }

  function initV175(){
    enhanceP9Titles();
    enhanceMonthlyTable();
    document.addEventListener('click',e=>{
      if(e.target.closest('.nb')){
        setTimeout(()=>{
          enhanceP9Titles();
          enhanceMonthlyTable();
        },140);
      }
    },true);
  }

  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded',initV175);
  }else{
    initV175();
  }
})();



(function(){
  const info={
    'p2c-classif':['Classificação / Score','Tendência no período · indicador síntese'],
    'p2c-efic':['Eficiência','Maior é melhor · meta 100%'],
    'p2c-util':['Utilização','Maior é melhor · meta 85%'],
    'p2c-tt':['Task Time','Maior é melhor · meta 50%'],
    'p2c-ativ':['Ativ./Equipe/Dia','Maior é melhor · meta 4,5'],
    'p2c-ts':['TMR Secundário','Menor é melhor · meta 40 min'],
    'p2c-ti':['TMR Improdutivo','Menor é melhor · meta 20 min'],
    'p2c-login':['1º Login','Menor é melhor · meta 8 min'],
    'p2c-despacho':['1º Despacho','Menor é melhor · meta 10 min'],
    'p2c-desloc':['1º Deslocamento','Menor é melhor · meta 25 min'],
    'p2c-retorno':['Retorno à Base','Menor é melhor · meta 40 min'],
    'p2c-tml':['TML','Menor é melhor · meta 25 min'],
    'p2c-imp':['Improdutivos','Quantidade no período'],
    'p2c-rei':['Reincidentes','Quantidade no período'],
    'p2c-ord2':['Ordem 2','Quantidade no período']
  };

  function enhanceP2Titles(){
    Object.entries(info).forEach(([id,texts])=>{
      const canvas=document.getElementById(id);
      const h3=canvas?.closest('.cc')?.querySelector('h3');
      if(!h3||h3.dataset.v177==='1')return;
      h3.dataset.v177='1';
      h3.innerHTML=`${texts[0]}<span class="v177-chart-sub">${texts[1]}</span>`;
    });
  }

  function initV177(){
    enhanceP2Titles();
    document.addEventListener('click',e=>{
      if(e.target.closest('.nb')){
        setTimeout(enhanceP2Titles,140);
      }
    },true);
  }

  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded',initV177);
  }else{
    initV177();
  }
})();



function tlSafeV178(v){
  return String(v==null?'':v)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#039;');
}
