{
const KEY='minhas-financas-v3';
/* versão dos arquivos (igual à do index.html e do sw.js) e avisos de atraso na lista desligados por enquanto */
const VER='59',MOSTRA_ATR=false;
/* títulos iniciais: vazio, as perguntas do primeiro acesso montam tudo */
const PADRAO=[];
const uid=()=>Math.random().toString(36).slice(2,10);
const hoje=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brl=n=>(+n||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const dataBR=s=>{const[y,m,d]=s.split('-');return d?`${d}/${m}/${y}`:`${m}/${y}`};
const mesBarra=s=>{const[y,m]=s.split('-');return new Date(+y,+m-1,1).toLocaleDateString('pt-BR',{month:'long'})+'/'+y.slice(2)};
const mesNome=s=>{const[y,m]=s.split('-');return new Date(+y,+m-1,1).toLocaleDateString('pt-BR',{month:'long',year:'numeric'})};
const num=s=>{s=String(s).trim().replace(/\s|R\$/g,'');if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');return parseFloat(s)||0};
const nzI=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const icAuto=t=>{const B=window.ICB;if(!B)return '';const w=nzI(t).split(/[^a-z0-9]+/).filter(x=>x.length>1);for(const x of w){const m=B.find(b=>b[0]===x);if(m)return m[1]}for(const x of w){if(x.length<3)continue;const m=B.find(b=>b[0].startsWith(x)||(b[0].length>3&&x.startsWith(b[0])));if(m)return m[1]}return ''};
const novaCat=(n,subs)=>({id:uid(),criado:hoje(),nome:n,ic:icAuto(n),subs:(subs.length?subs:['']).map(x=>({id:uid(),nome:x,gastos:[]}))});
const novoPerfil=(nome,cats)=>({id:uid(),nome,cats:cats||[],devs:[],recs:[],prevs:[],rendas:[]});

let st;
try{st=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!st||!Array.isArray(st.perfis)){
  /* traz os dados de uma versão anterior, se houver */
  let v2=null,v1=null;try{v2=JSON.parse(localStorage.getItem('minhas-financas-v2'))}catch(e){}
  try{v1=JSON.parse(localStorage.getItem('minhas-financas-v1'))}catch(e){}
  const b=v2||{cats:PADRAO.map(([n,s])=>novaCat(n,s)),devs:v1?.devs||[],recs:v1?.recs||[],prevs:v1?.prevs||[]};
  const p=novoPerfil('Eu',b.cats);p.devs=b.devs||[];p.recs=b.recs||[];p.prevs=b.prevs||[];
  st={perfis:[p]};
}
/* rendas: cada perfil cadastra vários jeitos de receber; o que era "a receber" vira entrada avulsa no mês dela */
for(const p of st.perfis){if(!p.rendas)p.rendas=[];p.recs=p.recs||[];
  for(const x of p.prevs||[])p.recs.push({id:x.id,mes:x.data.slice(0,7),valor:x.valor,desc:x.desc||'Salário',data:x.data});p.prevs=[]}
/* um perfil por pessoa; perfis antigos ficam guardados à parte neste navegador */
{const eu=st.perfis[0]||novoPerfil('Eu');
  const outros=st.perfis.filter(p=>p!==eu);
  if(outros.length){try{const ant=JSON.parse(localStorage.getItem('minhas-financas-perfis-guardados')||'[]');localStorage.setItem('minhas-financas-perfis-guardados',JSON.stringify(ant.concat(outros)))}catch(e){}}
  st.perfis=[eu];st.sel=eu.id}
try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}
/* desfazer: guarda as últimas 30 versões */
let pilha=[],ultimo=JSON.stringify(st);
const save=()=>{const t=JSON.stringify(st);if(t===ultimo)return;pilha.push(ultimo);if(pilha.length>30)pilha.shift();ultimo=t;try{localStorage.setItem(KEY,t)}catch(e){toast('Sem espaço para salvar. Tire alguns comprovantes.',false)}if(window.mfNuvem)window.mfNuvem(t)};
window.mfDados=()=>JSON.stringify(st);
window.mfCarregar=d=>{if(!d||!Array.isArray(d.perfis)||!d.perfis.length)return;const eu=d.perfis[0];for(const k of ['cats','devs','recs','rendas','prevs','metas'])eu[k]=eu[k]||[];st={perfis:[eu],sel:eu.id};ultimo='';pilha=[];try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}ultimo=JSON.stringify(st);if(!cfg.onb&&!vazioP(eu)){cfg.onb=true;saveCfg()}try{$('dOnb').open&&$('dOnb').close()}catch(e){}render()};

const $=id=>document.getElementById(id);
const mesHoje=hoje().slice(0,7);const fxIni=c=>{c.fixaDe=(typeof mesAtual!=='undefined'?mesAtual:mesHoje).slice(0,4)+'-01';c.desde=mesHoje};
let mesAtual=mesHoje,ano=+mesHoje.slice(0,4);
/* valor lançado num mês: hoje, se for o mês atual; senão o dia 1 do mês escolhido */
const dataLanc=c=>c&&c.cart?mesAtual+'-'+String(Math.min(c.cart.vence,28)).padStart(2,'0'):mesAtual===mesHoje?hoje():mesAtual+'-01';
const MESES=['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
const P=()=>st.perfis.find(p=>p.id===st.sel);
const todos=()=>!P();
const lista=()=>todos()?st.perfis:[P()];
const tag=p=>todos()?`<span class="tag">${esc(p.nome)}</span>`:'';
const doMes=sb=>sb.gastos.filter(g=>g.data.startsWith(mesAtual));
const addM=(m,k)=>{let[y,mm]=m.split('-').map(Number);mm+=k;y+=Math.floor((mm-1)/12);mm=((mm-1)%12+12)%12+1;return y+'-'+String(mm).padStart(2,'0')};
const difM=(a,b)=>{const[ya,ma]=a.split('-').map(Number),[yb,mb]=b.split('-').map(Number);return(yb-ya)*12+(mb-ma)};
const parcIdx=c=>difM(c.parc.inicio,mesAtual)+1;
const parcPaga=(c,m)=>m in c.parc.pg?c.parc.pg[m]:m<mesHoje;
const parcMes=c=>{const i=parcIdx(c);return i>=1&&i<=c.parc.n?c.parc.valor:0};
const tSub=sb=>doMes(sb).reduce((a,g)=>a+g.valor,0),tCat0=c=>c.parc?parcMes(c):c.subs.reduce((a,sb)=>a+tSubC(c,sb),0);
const adSai=(c,m)=>(c.adia&&c.adia[m])||[],adEntra=(c,m)=>adSai(c,addM(m,-1)),adFora=(c,n)=>adSai(c,mesAtual).some(x=>x.n===n);
const tCat=c=>{const o=adSai(c,mesAtual),en=adEntra(c,mesAtual).reduce((a,x)=>a+(+x.v||0),0);let t=o.some(x=>x.n==='*')?0:tCat0(c)-o.reduce((a,x)=>a+(+x.v||0),0);return Math.round((Math.max(0,t)+en)*100)/100};
/* quantas vezes uma renda cai no mês escolhido */
const vezes=r=>{if(mesAtual<r.desde)return 0;if(r.freq==='mensal')return 1;if(r.freq==='quinzenal')return 2;
  if(r.freq==='semanal'){const[y,m]=mesAtual.split('-').map(Number),n=new Date(y,m,0).getDate();let c=0;for(let d=1;d<=n;d++)if(new Date(y,m-1,d).getDay()===+r.sem)c++;return c}return 0};
/* quantos pagamentos da renda já caíram no mês até hoje */
const ate=r=>{const v=vezes(r);if(!v||mesAtual<mesHoje)return v;if(mesAtual>mesHoje)return 0;const d=+hoje().slice(8);
  if(r.freq==='mensal')return r.dia<=d?1:0;if(r.freq==='quinzenal')return (r.dia<=d)+(r.dia2<=d);
  if(r.freq==='semanal'){const[y,m]=mesAtual.split('-').map(Number);let c=0;for(let i=1;i<=d;i++)if(new Date(y,m-1,i).getDay()===+r.sem)c++;return c}return 0};
const heroi=(k,t,v,f,x)=>{if(!$(k+'T'))return;$(k+'T').textContent=t;$(k+'V').textContent=brl(v);$(k+'B').style.width=Math.round(Math.min(1,Math.max(0,f))*100)+'%';$(k+'X').textContent=x};
const rMes=r=>vezes(r)*(r.valor||0);
const avMes=p=>p.recs.filter(x=>x.mes===mesAtual);
const fixMes=p=>p.rendas.reduce((a,r)=>a+rMes(r),0);
/* salário do mês: rendas fixas que caem no mês + entradas avulsas lançadas nele */
const salMes=p=>fixMes(p)+avMes(p).reduce((a,x)=>a+x.valor,0);
const SEM=['domingo','segunda','terça','quarta','quinta','sexta','sábado'];
const quando=r=>r.freq==='mensal'?`Todo dia ${r.dia}`:r.freq==='quinzenal'?`Dia ${r.dia} e dia ${r.dia2}`:r.freq==='semanal'?`Toda ${SEM[+r.sem]}`+(+r.sem===0||+r.sem===6?'':'-feira'):'Sem data certa';
const acha=(k,id)=>{for(const p of st.perfis){const x=p[k].find(v=>v.id===id);if(x)return [p,x]}return []};

const tot={};

let secAtual='despesas';
function hd(){if(!tot.k)return;$('hdSub').textContent=mesNome(mesAtual)+' · '+(todos()?'Todos':P().nome);
  $('kG').textContent=brl(tot.k.g);$('kS').textContent=brl(tot.k.s);$('kD').textContent=brl(tot.k.d);$('kDb').className=tot.k.d<0?'neg':'pos';anel(tot.k.g,tot.k.s)}
/* anel do topo: quanto do salário do mês já foi registrado em gastos */
function anel(g,s){const a=$('anel');if(!a)return;const sem=!(s>0),p=sem?0:Math.round(g/s*100);
  $('anelP').setAttribute('stroke-dasharray',Math.min(Math.max(p,0),100)+' 100');$('anelN').textContent=sem?'—':p+'%';
  a.classList.toggle('meio',!sem&&p>60&&p<=90);a.classList.toggle('alto',p>90);a.setAttribute('aria-label',sem?'Salário: toque para colocar o seu salário':'Salário: você já registrou '+p+'% do salário em gastos')}

/* linha que arrasta para a esquerda e mostra Mês que vem e Apagar */
const swRow=(tipo,sid,cls,html,nome)=>`<div class="sw" data-sw="${tipo}" data-s="${sid}"><div class="swa"><button type="button" class="nx" data-act="next" tabindex="-1" aria-label="Jogar ${esc(nome)} para o próximo mês">Próximo mês</button><button type="button" class="ap" data-act="del" tabindex="-1" aria-label="Excluir ${esc(nome)}">Excluir</button></div><div class="swc ${cls}">${html}</div></div>`;
const proxMes=m=>{let[y,n]=m.split('-').map(Number);n++;if(n>12){n=1;y++}return y+'-'+String(n).padStart(2,'0')};
function render(){
  document.body.classList.toggle('todos',todos());
  const L=lista();

  // Perfis
  $('perfis').innerHTML='<span class="pl">Perfil:</span>'+
    st.perfis.map(p=>`<button type="button" class="btn chip" data-p="${p.id}" aria-pressed="${p.id===st.sel}">${esc(p.nome)}${p.id===st.sel?' ✎':''}</button>`).join('')+
(todos()?'':'<button type="button" class="btn chip org" id="orgBtn">↕️ Organizar</button>'); 

  // Meses de janeiro a dezembro
  $('meses').innerHTML=`<span class="ano"><button type="button" class="btn" data-ano="-1" aria-label="Ano anterior">‹</button><span class="an${ano===+mesHoje.slice(0,4)?'':' outro'}">${ano}</span><button type="button" class="btn" data-ano="1" aria-label="Próximo ano">›</button></span>`+
    '<div class="mgrid">'+MESES.map((m,i)=>{const k=ano+'-'+String(i+1).padStart(2,'0');return `<button type="button" class="btn m${k===mesHoje?' hj':''}${k<mesHoje?' pass':''}" data-mes="${k}" aria-pressed="${k===mesAtual}">${m}${k===mesHoje?'<i>hoje</i>':''}</button>`}).join('')+'</div>';

  // Despesas
  const geral=L.reduce((a,p)=>a+p.cats.reduce((b,c)=>b+tCat(c),0),0);tot.despesas=brl(geral);
  if(todos()){
    if($('mesTxt'))$('mesTxt').textContent='Soma de todos os perfis em '+mesNome(mesAtual)+'. Escolha um perfil acima para editar.';
    const g=new Map();
    for(const p of st.perfis)for(const c of p.cats.filter(parcVis)){const k=c.nome.trim().toLowerCase();
      if(!g.has(k))g.set(k,{nome:c.nome,linhas:[]});g.get(k).linhas.push({n:p.nome,v:tCat(c)})}
    const arr=[...g.values()];
    $('cats').innerHTML=arr.length?arr.map((x,i)=>`<div class="card k${i%9}"><span class="ct">${esc(x.nome)}</span>${x.linhas.map(l=>`<span class="sub"><span>${esc(l.n)}</span><span>${brl(l.v)}</span></span>`).join('')}<span class="ctot"><span class="n">Total</span><span class="v">${brl(x.linhas.reduce((a,l)=>a+l.v,0))}</span></span></div>`).join(''):'<p class="empty" style="grid-column:1/-1">Nenhum título ainda. Escolha um perfil para começar.</p>';
  }else{
    const p=P();
    if($('mesTxt'))$('mesTxt').textContent='Valores de '+mesNome(mesAtual)+' de '+p.nome+'. Toque num nome ou valor para digitar. Use ✏️ Editar para subtítulos e ajustes.';
    $('cats').innerHTML=ordemV(p.cats).filter(parcVis).map((c,i)=>{const nom=c.subs.filter(sb=>sb.nome);
      if(c.parc){const q=c.parc,k=parcIdx(c),ok=k>=1&&k<=q.n,pg=ok&&parcPaga(c,mesAtual),fim=addM(q.inicio,q.n-1);
        const lp=`<div class="parc">${ok?`<span class="n">Parcela ${k} de ${q.n} · vence dia ${q.dia}</span><span class="pgt${pg?' on':''}">${pg?'✓ Paga':'A pagar'}</span>`:`<span class="n">${k<1?'Começa em '+mesNome(q.inicio):'🎉 Quitado em '+mesNome(fim)}</span>`}</div><div class="info">${q.n}× de ${brl(q.valor)}, de ${mesNome(q.inicio)} a ${mesNome(fim)}</div>`;
        const mt=ok?`Parcela ${k} de ${q.n} · vence dia ${q.dia}`:(k<1?'Começa em '+mesNome(q.inicio):'🎉 Quitado em '+mesNome(fim));
        return `<div class="card cp k${kc(c,i)}${pg?' pago':''}" data-c="${c.id}">${swRow('cat','','ct',`${tck(c)}${c.ic?`<span class="ic" aria-hidden="true">${esc(c.ic)}</span>`:''}${nmC(c)}`,c.nome)}${adH(c)}${dsH(c)}<div class="corpo"><span class="ed val v" data-pva="1" tabindex="0" title="Mudar o valor">${brl(tCat(c))}</span>${ok?`<span class="pgt${pg?' on':''}">${pg?'✓ Paga':'A pagar'}</span>`:''}</div><div class="mt">${ok?mesBarra(mesAtual):mt}</div>${extras(c,1)}</div>`}
      const info=c.cart?`<div class="info">Fatura fecha dia ${c.cart.fecha} e vence dia ${c.cart.vence}</div>`:'';
      const linhas=info+(nom.length?nom.map(sb=>swRow('sub',sb.id,'sub',`<span class="ed" data-e="sn" data-s="${sb.id}" tabindex="0">${esc(sb.nome)}</span><span class="ed val" data-e="sv" data-s="${sb.id}" tabindex="0">${brl(tSubC(c,sb))}</span>`,sb.nome)).join('')
        :swRow('sub',c.subs[0].id,'sub',`<span class="n">Valor</span><span class="ed val" data-e="sv" data-s="${c.subs[0].id}" tabindex="0">${brl(tSubC(c,c.subs[0]))}</span>`,c.nome));
      if(!nom.length){const vd=venceDia(c),pg=pagaC(c,mesAtual)&&tCat(c)>0,mt=[c.cart?`Fecha dia ${c.cart.fecha} · vence dia ${c.cart.vence}`:vd?(c.diaTipo==='paga'?'Paga dia ':'Vence dia ')+vd:'',c.fixa?'Conta fixa':''].filter(Boolean).join(' · ');
        return `<div class="card cp k${kc(c,i)}${pg?' pago':''}" data-c="${c.id}">${swRow('cat','','ct',`${tck(c)}${c.ic?`<span class="ic" aria-hidden="true">${esc(c.ic)}</span>`:''}${nmC(c)}`,c.nome)}${adH(c)}${dsH(c)}<div class="corpo"><span class="ed val v" data-e="sv" data-s="${c.subs[0].id}" tabindex="0">${brl(tCat(c))}</span>${(()=>{const t=tCat(c),f=fPag(c);return f>0&&f<t?`<span class="cfalta">falta pagar ${brl(f)}</span>`:''})()}${vd&&!c.cart&&c.parc?`<button type="button" class="pgb${pg?' on':''}" data-pgc="${c.id}" aria-pressed="${pg}">${pg?'✓ Paga':'A pagar'}</button>`:''}</div>${mt?`<div class="mt">${mt}</div>`:''}${extras(c,1)}</div>`}
      return `<div class="card k${kc(c,i)}${tCat(c)>0&&pagaC(c,mesAtual)?' pago':''}" data-c="${c.id}">${swRow('cat','','ct',`${tck(c)}${c.ic?`<span class="ic" aria-hidden="true">${esc(c.ic)}</span>`:''}${nmC(c)}`,c.nome)}${adH(c)}${linhas}${dsH(c)}${extras(c)}${(()=>{const t=tCat(c),f=fPag(c);return f<t&&t>0?`<span class="ctot"><span class="n">${f>0?'Falta pagar':'Tudo pago ✅'}</span><span class="v">${brl(f)}</span></span><span class="ctde">de ${brl(t)}</span>`:`<span class="ctot"><span class="n">Total</span><span class="v">${brl(t)}</span></span>`})()}</div>`}).join('')
;
  }
  const sal=L.reduce((a,p)=>a+salMes(p),0);const dif=sal-geral;
  
  tot.k={g:geral,s:sal,d:dif};
  heroi('hD','Gastos de '+mesNome(mesAtual),geral,sal?geral/sal:0,sal?`${Math.round(geral/sal*100)}% do salário do mês já foi gasto`:'Cadastre o salário para ver quanto já foi gasto');
  const salL=L.some(p=>p.rendas.length||p.recs.length)?'Salário':'Salário (cadastre na aba Salário)';
  const gr=new Map();for(const p of L)for(const c of p.cats){const k=c.id;if(!gr.has(k))gr.set(k,{n:c.nome,v:0,f:0});gr.get(k).v+=tCat(c);gr.get(k).f+=fPag(c)}
  $('resumo').hidden=!gr.size;$('resumo').innerHTML=`<div><span>Soma de ${mesNome(mesAtual)}</span><span>${todos()?'Todos':esc(P().nome)}</span></div>`+[...gr.values()].map(x=>`<div class="lt"><span>${esc(x.n)}</span><span>${brl(x.v)}</span></div>`).join('')+(()=>{const f=[...gr.values()].reduce((s,x)=>s+x.f,0),j=geral-f;return j>0.004?`<div class="lt"><span>Total do mês</span><span>${brl(geral)}</span></div><div class="lt pgo"><span>Já pago</span><span>− ${brl(j)}</span></div><div class="tg"><span>Falta pagar</span><span>${brl(Math.max(0,f))}</span></div>`:`<div class="tg"><span>Total</span><span>${brl(geral)}</span></div>`})();

  // Devedores
  const devs=L.flatMap(p=>p.devs.map(d=>[p,d]));
  const dAb=devs.reduce((s,[,d])=>s+faltaD(d),0),dTo=devs.reduce((s,[,d])=>s+d.valor,0);
  heroi('hV','A receber de devedores',dAb,dTo?(dTo-dAb)/dTo:0,dTo?`${brl(dTo-dAb)} de ${brl(dTo)} já foi pago`:'Ninguém deve nada');
  tot.devedores=brl(dAb);
  $('devs').innerHTML=devs.length?devs.map(([p,d])=>{const f=faltaD(d),pg=pagoD(d);return `<div class="item ${d.pago||f<=0?'paid':''}"><div class="t">${esc(d.nome)}${tag(p)}<small>${esc(d.desc||'Sem motivo')} · desde ${dataBR(d.data)}</small>${(d.pagos||[]).length?`<div class="hist">${d.pagos.map(x=>`Pagou ${brl(x.v)} em ${dataBR(x.data)}`).join(' · ')}<br>Já pagou ${brl(pg)} de ${brl(d.valor)}${f>0?`, falta ${brl(f)}`:''}</div>`:''}</div><span class="m">${brl(d.pago?d.valor:f)}</span>${!d.pago&&f>0?`<button data-parte="${d.id}">Recebi parte</button><a class="btn" href="${zap(d)}" target="_blank" rel="noopener">Cobrar no WhatsApp</a>`:''}<button data-pago="${d.id}">${d.pago?'Desfazer':'Marcar pago'}</button><button class="del lx" data-deldev="${d.id}" aria-label="Excluir">🗑️ Excluir</button></div>`}).join(''):'<p class="empty">Ninguém deve nada por enquanto.</p>';

  // Salário
  const rs=L.flatMap(p=>p.rendas.map(r=>[p,r])),avs=L.flatMap(p=>avMes(p).map(x=>[p,x]));
  const fix=L.reduce((a,p)=>a+fixMes(p),0),av=avs.reduce((a,[,x])=>a+x.valor,0);
  const rec=L.reduce((a,p)=>a+p.rendas.reduce((b,r)=>b+ate(r)*(r.valor||0),0),0)+av,tt=fix+av;
  heroi('hS','Salário de '+mesNome(mesAtual),tt,tt?rec/tt:0,tt?`${brl(rec)} já caiu, ${brl(Math.max(0,tt-rec))} ainda vai cair`:'Nenhuma renda neste mês');
  $('salTit').textContent='Salário de '+mesNome(mesAtual);$('salTot').textContent=brl(fix+av);$('salFix').textContent=brl(fix);$('salAv').textContent=brl(av);
  $('avTit').textContent='Entradas avulsas de '+mesNome(mesAtual);
  $('rendas').innerHTML=rs.length?rs.map(([p,r])=>{const v=vezes(r);return `<div class="item"><div class="t">${esc(r.nome)}${tag(p)}<small>${quando(r)}${r.freq==='variavel'?' · lance cada vez que entrar':` · ${v} ${v===1?'pagamento':'pagamentos'} de ${brl(r.valor)} neste mês`}</small></div><span class="m">${r.freq==='variavel'?'Varia':brl(rMes(r))}</span>${r.freq==='variavel'&&!todos()?`<button data-lanca="${r.id}">Lançar</button>`:''}<button class="del lx" data-delrenda="${r.id}" aria-label="Excluir">🗑️ Excluir</button></div>`}).join(''):'<p class="empty">Nenhuma renda cadastrada ainda.</p>';
  $('avs').innerHTML=avs.length?avs.map(([p,x])=>`<div class="item"><div class="t">${esc(x.desc||'Salário')}${x.tipo?`<span class="tipoTag">${esc(x.tipo)}</span>`:''}${tag(p)}${x.data?`<small>${dataBR(x.data)}</small>`:''}</div><span class="m">${brl(x.valor)}</span><button class="del lx" data-delav="${x.id}" aria-label="Excluir">🗑️ Excluir</button></div>`).join(''):'<p class="empty">Nada lançado neste mês.</p>';
  hd();renderExtra();
}

// Navegação
function rota(){
  const s=['despesas','devedores','salario','painel'].includes(location.hash.slice(1))?location.hash.slice(1):'despesas';
  for(const a of document.querySelectorAll('nav a'))a.toggleAttribute('aria-current',a.dataset.s===s);
  for(const id of ['despesas','devedores','salario','painel'])$('s-'+id).hidden=id!==s;
  secAtual=s;if(tot.despesas)hd();
}
addEventListener('hashchange',rota);

// Escolha do mês
$('meses').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.ano){ano+=+b.dataset.ano;mesAtual=ano===+mesHoje.slice(0,4)?mesHoje:ano+'-01'}else mesAtual=b.dataset.mes;
  render()});

// Perfis
let perfilEd=null;
$('perfis').addEventListener('click',e=>{if(e.target.closest('#orgBtn')){abrirOrg();return}const b=e.target.closest('[data-p]');if(!b)return;const id=b.dataset.p;
  if(id==='novo'){abrirPerfil(null);return}
  if(id===st.sel&&id!=='todos'){abrirPerfil(id);return}
  st.sel=id;render()});
function abrirPerfil(id){perfilEd=id;const f=$('fPerfil');f.reset();
  $('pTitle').textContent=id?'Editar perfil':'Novo perfil';$('delPerfil').hidden=true;$('delPerfil').textContent='Excluir perfil';
  if(id)f.nome.value=st.perfis.find(p=>p.id===id).nome;$('dPerfil').showModal()}
$('fPerfil').addEventListener('submit',e=>{e.preventDefault();const n=e.target.nome.value.trim();if(!n)return;
  if(perfilEd)st.perfis.find(p=>p.id===perfilEd).nome=n;else{const p=novoPerfil(n);st.perfis.push(p);st.sel=p.id}
  save();render();$('dPerfil').close()});
$('xPerfil').onclick=()=>$('dPerfil').close();
let confP=0;
$('delPerfil').onclick=e=>{
  if(Date.now()-confP>3000){confP=Date.now();e.target.textContent='Toque de novo para excluir';setTimeout(()=>e.target.textContent='Excluir perfil',3000);return}
  st.perfis=st.perfis.filter(p=>p.id!==perfilEd);st.sel='todos';save();render();$('dPerfil').close()};

// Edição com um toque: nome do título, nome do subtítulo e valor do mês
const catDe=el=>P()?.cats.find(c=>c.id===el.closest('[data-c]')?.dataset.c);
const dvl=c=>(Array.isArray(c.descs)?c.descs:(c.desc?[c.desc]:[])).map(x=>typeof x==='string'?{n:x,v:0}:Object.assign({n:x.n,v:+x.v||0},x.p?{p:x.p}:{},x.d?{d:x.d}:{}));
const dl=c=>dvl(c).map(x=>x.n);
const dvR=v=>v>0?'R$ '+v.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}):'';
const dsObj=(ns,vs)=>(ns||[]).map((n,i)=>({n:String(n||'').trim(),v:num((vs||[])[i]||'')})).filter(x=>x.n);
const dsSoma=a=>a.reduce((t,x)=>t+(+x.v||0),0);
const setDl=(c,a)=>{const t0=dsSoma(dvl(c))+(+c.vp||0);a=a.map(x=>typeof x==='string'||x==null?{n:String(x||'').trim(),v:0}:Object.assign({n:String(x.n||'').trim(),v:+x.v||0},x.p?{p:x.p}:{},x.d?{d:x.d}:{})).filter(x=>x.n);delete c.desc;
  if(a.length)c.descs=a.map(x=>x.v>0||x.p||x.d?x:x.n);else delete c.descs;
  const t=dsSoma(a)+(+c.vp||0);if(!c.parc&&!c.cart&&(t>0||t0>0)){if(!c.fixa&&t>0)fxIni(c);c.fixa=Math.round(t*100)/100}};
const fPag=c=>{const t=tCat(c);if(!(t>0)||tPg(c))return 0;if(c.parc)return t;const a=dvlM(c);if(!a.length)return pagaC(c,mesAtual)?0:t;let pg=a.filter(x=>dPg(c,x.n)).reduce((s,x)=>s+(+x.v||0),0);if(c.vp>0&&pagaC(c,mesAtual))pg+=+c.vp;return Math.max(0,t-pg)};
const tPg=c=>c.parc?pagaC(c,mesAtual):dvlM(c).length?tOk(c):pagaC(c,mesAtual);
const tck=c=>{if(c.parc){if(todos())return'';const k=parcIdx(c);if(!(k>=1&&k<=c.parc.n))return'';const pg=parcPaga(c,mesAtual);return`<button type="button" class="dck tck" data-pg="${c.id}" aria-pressed="${pg}" aria-label="${pg?'Desmarcar':'Marcar'} parcela ${k} de ${c.parc.n} de ${esc(c.nome)} como paga">${pg?'✓':''}</button>`}
  if(c.cart||todos()||!(tCat(c)>0))return'';const pg=tPg(c);return`<button type="button" class="dck tck" data-pgc="${c.id}" aria-pressed="${pg}" aria-label="${pg?'Desmarcar':'Marcar'} ${esc(c.nome)} como pago">${pg?'✓':''}</button>`};
const tOk=c=>{const a=dvlM(c);if(a.length)return a.every(x=>dPg(c,x.n))&&(!(c.vp>0)||pagaC(c,mesAtual));return !c.cart&&tCat(c)>0&&pagaC(c,mesAtual)};
const mCurto=m=>m?MESES[+m.slice(5,7)-1].slice(0,3).toLowerCase()+'/'+m.slice(2,4):'',pLinha=(ini,n,k,pg)=>`<small class="pln">${mCurto(ini)} → ${mCurto(addM(ini,n-1))} · ${k>n?'quitado':'faltam '+Math.max(0,n-Math.max(k,1)+(pg&&k>=1?0:1))}</small>`;
const pBadge=(k,n)=>k<1?'<span class="pbadge fut">começa depois</span>':k>n?'<span class="pbadge ok">quitado</span>':`<span class="pbadge" aria-label="Parcela ${k} de ${n}">${k}/${n}</span>`;
const nmC=c=>`<span class="cnw"><span class="cnl"><span class="ed" data-e="cn" tabindex="0">${esc(c.nome)}</span>${c.parc?pBadge(difM(c.parc.inicio,mesAtual)+1,c.parc.n):''}${tOk(c)?'<span class="tok" aria-label="Tudo pago"> ✅</span>':''}</span><span class="cmes">${(m=>m[0].toUpperCase()+m.slice(1))(mesNome(mesAtual).split(' ')[0])}</span></span>`;
const pAtivo=(q,m)=>{const k=difM(q.inicio,m)+1;return k>=1&&k<=q.n};const dvlM=c=>dvl(c).filter(x=>(!x.p||!x.p.inicio||pAtivo(x.p,mesAtual))&&!adFora(c,x.n));
const parcVis=c=>!c.parc||pAtivo(c.parc,mesAtual);
const dPg=(c,n)=>!!(c.dpg&&(c.dpg[mesAtual]||[]).includes(n));
if(!window.__dlEnter){window.__dlEnter=1;document.addEventListener('keydown',e=>{if(e.key!=='Enter'||e.isComposing)return;const t=e.target,l=t&&t.closest&&t.closest('.dlin');if(!l)return;const ord=['.dsub','.dven','.dval'];const i=ord.findIndex(s=>t.matches(s));if(i<0)return;e.preventDefault();const ns=l.nextElementSibling;const nx=i<2?l.querySelector(ord[i+1]):(ns&&ns.classList.contains('dlin')?ns.querySelector('.dsub'):null);if(nx&&!nx.closest('[hidden]')){nx.focus();try{nx.select()}catch(_){}}else t.blur()},true)}
const dsH=c=>{const a=dvl(c);if(!dvlM(c).length)return'';const ro=todos();return`<div class="dsw">${c.vp>0&&!c.parc?`<div class="dsr dvp"><span class="dsn">Valor do título</span><span class="dsvp">${brl(c.vp)}</span></div>`:''}${a.map((x,i)=>{if(x.p&&x.p.inicio&&!pAtivo(x.p,mesAtual)||adFora(c,x.n))return'';const pg=dPg(c,x.n);const inn=`${ro?'':`<button type="button" class="dsab" data-dsab="${i}" aria-expanded="false" aria-label="Abrir edição de ${esc(x.n)}">▸</button>`}${ro?'':`<button type="button" class="dck" data-dspg="${i}" aria-pressed="${pg}" aria-label="${pg?'Desmarcar':'Marcar'} ${esc(x.n)} como pago">${pg?'✓':''}</button>`}<span class="dsn"${ro?'':` data-dsop="1"`}>${esc(x.n)}${x.p?pBadge(difM(x.p.inicio,mesAtual)+1,x.p.n)+`<small class="pln">${(s=>s.charAt(0).toUpperCase()+s.slice(1))(new Date(mesAtual+'-15T12:00').toLocaleDateString('pt-BR',{month:'long'}))}</small>`:(x.d?`<small class="pln dsd">Vence dia ${x.d}</small>`:'')}</span><span class="dsv"${ro?'':` data-dsv="${i}" tabindex="0" role="button" aria-label="Mudar valor de ${esc(x.n)}"`}>${x.v>0?brl(x.v):(ro?'':'<span class="dsv0">+ valor</span>')}</span>${ro?'':`<button type="button" class="lx lxi" data-dsdel="${i}" aria-label="Excluir subtítulo ${esc(x.n)}">🗑️</button>`}`;return ro?`<div class="dsr${pg?' pg':''}">${inn}</div>`:swRow('ds',String(i),'dsr'+(pg?' pg':''),inn,x.n)}).join('')}</div>`};
const adH=c=>{const o=adSai(c,mesAtual),en=adEntra(c,mesAtual);if(!o.length&&!en.length)return'';const pm=mesNome(addM(mesAtual,1)).split(' ')[0],am=mesNome(addM(mesAtual,-1)).split(' ')[0],ro=todos();
  return`<div class="adia">${o.map(x=>`<div class="adl"><span>➡️ ${x.n==='*'?'Passou':esc(x.n)+' passou'} para ${pm} · ${brl(x.v)}</span>${ro?'':`<button type="button" class="adb" data-desf="${esc(x.n)}">Desfazer</button>`}</div>`).join('')}${en.map(x=>`<div class="adl en"><span>↩️ ${x.n==='*'?'Veio':esc(x.n)+' veio'} de ${am} · ${brl(x.v)}</span></div>`).join('')}</div>`};
const PTIPOS=['Financiamento','Consórcio','Empréstimo','Cartão'],pTipo=n=>PTIPOS.find(t=>(n||'').toLowerCase().includes(t.toLowerCase().slice(0,5)))||'Outro';
const dLin=(box,v='',val=0)=>{let pp=null,dd='';if(typeof v==='object'&&v){val=v.v;pp=v.p||null;dd=v.d||'';v=v.n}const d=document.createElement('div');d.className='dlin';const novo=!String(v||'').trim();d.innerHTML=`<button type="button" class="dlt" aria-expanded="${novo}"><span class="sta" aria-hidden="true">▸</span><span class="dltn"></span><span class="dltv"></span></button><div class="dlb"${novo?'':' hidden'}><div class="dlbx"><div class="dlbt">📦 Parcelado</div><input class="dsub" maxlength="40" placeholder="Ex.: Condomínio" value="${esc(v)}"><label class="dlab dlv"><span>Dia que vence</span><input class="dven" type="number" min="1" max="31" step="1" inputmode="numeric" autocomplete="off" placeholder="Ex.: ${new Date().getDate()}" aria-label="Dia do vencimento, de 1 a 31" value="${dd}"></label><label class="dlab dlva"><span>Valor</span><input class="dval" type="text" inputmode="numeric" data-brl="1" autocomplete="off" placeholder="R$ 0,00" value="${esc(dvR(+val||0))}"></label><div class="dlq"><span>É parcelado?</span><span class="qch"><button type="button" data-lp="0">Não</button><button type="button" data-lp="1">Sim</button></span></div><div class="dlpf" hidden><label>Parcelas<input class="dlpn" type="number" min="1" step="1" inputmode="numeric" placeholder="36" value="${pp?pp.n:''}"></label><label>Começou em<input class="dlpi" type="month" value="${pp?pp.inicio:mesHoje}"></label><label>Termina em<input class="dlpf2" type="month" value="${pp?addM(pp.inicio,pp.n-1):''}"></label></div></div><button type="button" class="cdrm" aria-label="Tirar subtítulo">×</button></div>`;
  {const tt=d.querySelector('.dlt'),bd=d.querySelector('.dlb'),sb=d.querySelector('.dsub'),vl=d.querySelector('.dval');const cab=()=>{d.querySelector('.dltn').textContent=sb.value.trim()||'Novo subtítulo';const n=num(vl.value);d.querySelector('.dltv').textContent=n>0?brl(n):'';d.querySelector('.dlq').hidden=d.dataset.nao==='1'||!(n>0||d.dataset.p==='1')};cab();sb.addEventListener('input',cab);vl.addEventListener('input',cab);
   if(novo)tt.hidden=true;tt.onclick=()=>{const ab=bd.hidden;bd.hidden=!ab;tt.setAttribute('aria-expanded',ab);if(ab)sb.focus()}}
  const setP=on=>{d.dataset.p=on?'1':'';d.classList.toggle('lp',!!on);if(on)d.querySelector('.dlq').hidden=false;d.querySelector('.dlpf').hidden=!on;d.querySelectorAll('[data-lp]').forEach(b=>b.classList.toggle('on',b.dataset.lp===(on?'1':'0')));d.querySelector('.dval').placeholder=on?'Parcela R$ 0,00':'R$ 0,00'};
  d.querySelectorAll('[data-lp]').forEach(b=>b.onclick=()=>{setP(b.dataset.lp==='1');if(b.dataset.lp==='1')d.querySelector('.dlpn').focus();else{d.dataset.nao='1';d.querySelector('.dlq').hidden=true}});setP(!!pp);
  {const pn=d.querySelector('.dlpn'),pi=d.querySelector('.dlpi'),pf=d.querySelector('.dlpf2');const aFim=()=>{const n=parseInt(pn.value);if(n>0&&pi.value)pf.value=addM(pi.value,n-1)};pn.addEventListener('input',aFim);pi.addEventListener('change',aFim);pf.addEventListener('change',()=>{if(pi.value&&pf.value&&difM(pi.value,pf.value)>=0)pn.value=difM(pi.value,pf.value)+1})}
  d.querySelector('.cdrm').onclick=()=>d.remove();box.append(d);return d.querySelector('.dsub')};
const vpDe=box=>dLe(box).filter(x=>!x.n.trim()&&!x.p).reduce((t,x)=>t+(+x.v||0),0);const comVp=c=>c.vp>0?[{n:'',v:+c.vp},...dvl(c)]:dvl(c);
const dEd=(box,list)=>{box.innerHTML='';list.forEach(v=>dLin(box,v))};
const dLe=box=>[...box.querySelectorAll('.dlin')].map(l=>{const x={n:l.querySelector('.dsub').value,v:num((l.querySelector('.dval')||{}).value||'')};const ini=(l.querySelector('.dlpi')||{}).value||mesHoje,fi=(l.querySelector('.dlpf2')||{}).value;let pn=parseInt((l.querySelector('.dlpn')||{}).value);if(!(pn>0)&&fi&&difM(ini,fi)>=0)pn=difM(ini,fi)+1;const dv=parseInt((l.querySelector('.dven')||{}).value);if(dv>=1&&dv<=31)x.d=dv;if(l.dataset.p&&pn>0)x.p={n:pn,inicio:ini,tipo:pTipo(x.n)};return x});
function editar(el){
  if(todos()||el.querySelector('input'))return;
  const c=catDe(el);if(!c)return;const tipo=el.dataset.e;const sb=c.subs.find(x=>x.id===el.dataset.s);
  const inp=document.createElement('input');inp.type='text';
  if(tipo==='sv'){inp.inputMode='decimal';const t=tSubC(c,sb);inp.value=t?String(t).replace('.',','):'';inp.placeholder='0,00';inp.setAttribute('aria-label','Valor de '+(sb.nome||c.nome))}
  else{inp.value=tipo==='cn'?c.nome:sb.nome;inp.setAttribute('aria-label',tipo==='cn'?'Nome do título':'Nome do subtítulo')}
  el.textContent='';el.append(inp);inp.focus();inp.select();
  let feito=false;
  const fim=ok=>{if(feito)return;feito=true;
    if(ok){const v=inp.value.trim();
      if(tipo==='cn'&&v)c.nome=v;
      else if(tipo==='sn'&&v)sb.nome=v;
      else if(tipo==='sv'){const n=num(v);sb.gastos=sb.gastos.filter(g=>!g.data.startsWith(mesAtual));if(n>0)sb.gastos.push({id:uid(),valor:n,data:dataLanc(c)})}
      save()}
    render()};
  inp.addEventListener('keydown',k=>{if(k.key==='Enter'){k.preventDefault();fim(true)}else if(k.key==='Escape')fim(false)});
  inp.addEventListener('blur',()=>fim(true));
}

// Toque longo: abre o menu com as duas opções
let lp=null,lpFeito=false,sx=0,sy=0,cardLp=null;
const paraLp=()=>{clearTimeout(lp);lp=null;cardLp?.classList.remove('segura')};
$('cats').addEventListener('pointerdown',e=>{
  if(todos()||e.target.closest('input,.cdadd,.cdrm'))return;const card=e.target.closest('.card[data-c]');if(!card)return;
  lpFeito=false;sx=e.clientX;sy=e.clientY;paraLp();
  });
$('cats').addEventListener('pointermove',e=>{if(lp&&Math.hypot(e.clientX-sx,e.clientY-sy)>10)paraLp()});
for(const ev of ['pointerup','pointercancel','pointerleave'])$('cats').addEventListener(ev,paraLp);
// Arrastar para a esquerda
const SWW=180;let swA=null,swX=0,swY=0,swDx=0,swArr=false,swClique=false;
const fecharSw=(ex)=>{for(const el of document.querySelectorAll('.sw.aberto'))if(el!==ex){el.classList.remove('aberto');el.querySelector('.swc').style.transform='';const d=el.querySelector('[data-act="del"][data-ok]');if(d){delete d.dataset.ok;d.textContent='Excluir'}}};
$('cats').addEventListener('pointerdown',e=>{if(todos()||e.target.closest('input,.swa,.cdadd,.cdrm'))return;const sw=e.target.closest('.sw');if(!sw)return;
  swA=sw;swX=e.clientX;swY=e.clientY;swDx=0;swArr=false});
$('cats').addEventListener('pointermove',e=>{if(!swA)return;const dx=e.clientX-swX,dy=e.clientY-swY;
  if(!swArr){if(Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)){swArr=true;paraLp();fecharSw(swA);try{swA.setPointerCapture(e.pointerId)}catch(_){}}else if(Math.abs(dy)>10){swA=null;return}else return}
  const base=swA.classList.contains('aberto')?-SWW:0;swDx=Math.max(-SWW-20,Math.min(0,base+dx));
  const c=swA.querySelector('.swc');c.style.transition='none';c.style.transform=`translateX(${swDx}px)`});
const fimSw=()=>{if(!swA)return;const sw=swA,c=sw.querySelector('.swc');swA=null;c.style.transition='';
  if(!swArr)return;swClique=true;setTimeout(()=>swClique=false,350);
  const abre=swDx<-SWW/3;sw.classList.toggle('aberto',abre);c.style.transform=abre?`translateX(${-SWW}px)`:''};
$('cats').addEventListener('pointerup',fimSw);$('cats').addEventListener('pointercancel',fimSw);
document.addEventListener('click',e=>{if(!e.target.closest('.sw.aberto'))fecharSw()});
function acaoSw(b){const sw=b.closest('.sw'),c=P().cats.find(x=>x.id===b.closest('[data-c]').dataset.c);if(!c)return;
  if(b.dataset.act==='del'&&!b.dataset.ok){b.dataset.ok='1';b.textContent='Confirmar?';return}
  const tp=sw.dataset.sw,ad=()=>{c.adia=c.adia||{};return c.adia[mesAtual]=c.adia[mesAtual]||[]};
  if(tp==='ds'){const a=dvl(c),x=a[+sw.dataset.s];if(!x)return;
    if(b.dataset.act==='next'){if(!(x.v>0)){toast('Esse subtítulo não tem valor');fecharSw();return}ad().push({n:x.n,v:x.v});toast(x.n+' foi para '+mesNome(addM(mesAtual,1)).split(' ')[0],false,2000)}
    else{a.splice(+sw.dataset.s,1);if(c.dpg)for(const m in c.dpg)c.dpg[m]=c.dpg[m].filter(n=>n!==x.n);setDl(c,a)}}
  else if(tp==='cat'&&b.dataset.act==='next'){const t=tCat(c);if(!(t>0)){toast('Esse título não tem valor neste mês');fecharSw();return}
    const l=ad();l.splice(0,l.length,{n:'*',v:t});toast(c.nome+' foi para '+mesNome(addM(mesAtual,1)).split(' ')[0],false,2000)}
  else{const subs=tp==='cat'?c.subs:c.subs.filter(x=>x.id===sw.dataset.s);
  if(b.dataset.act==='next'){const pm=proxMes(mesAtual)+'-01';for(const sb of subs)for(const g of sb.gastos)if(g.data.startsWith(mesAtual))g.data=pm}
  else if(tp==='cat')P().cats=P().cats.filter(x=>x!==c);
  else{c.subs=c.subs.filter(x=>x.id!==sw.dataset.s);if(!c.subs.length)c.subs.push({id:uid(),nome:'',gastos:[]})}}
  save();render()}

let confTf={};
$('cats').addEventListener('click',e=>{
  const da=e.target.closest('[data-dadd]');if(da){if(todos())return;const c=P().cats.find(x=>x.id===da.dataset.dadd);if(!c)return;const w=da.closest('.cnw');if(w.querySelector('.dnew'))return;
    const bx=document.createElement('span');bx.className='dnewb';bx.innerHTML='<input class="dnew" maxlength="40" placeholder="Subtítulo, ex.: Condomínio"><input class="dnew dnv" type="text" inputmode="numeric" data-brl="1" autocomplete="off" placeholder="R$ 0,00"><button type="button" class="dparc">💳 É parcelado</button>';w.append(bx);const i=bx.querySelector('.dnew'),iv=bx.querySelector('.dnv'),bp=bx.querySelector('.dparc');i.focus();let ok=false;
    bp.addEventListener('pointerdown',()=>{bx.dataset.par='1'});bp.addEventListener('click',()=>{const nm=i.value.trim();ok=true;render();qAbreParc(nm,c.nome)});
    const fim=salva=>{if(ok)return;ok=true;const v=i.value.trim();if(salva&&v){setDl(c,[...dvl(c),{n:v,v:num(iv.value)}]);save()}render()};
    bx.addEventListener('keydown',ev=>{if(ev.key==='Enter'){ev.preventDefault();fim(true)}else if(ev.key==='Escape')fim(false)});bx.addEventListener('focusout',ev=>{if(bx.dataset.par||bx.contains(ev.relatedTarget))return;fim(true)});return}
  const dk=e.target.closest('[data-dspg]');if(dk){if(todos())return;const c=P().cats.find(x=>x.id===dk.closest('.card').dataset.c);if(!c)return;const nm=dvl(c)[+dk.dataset.dspg]?.n;if(nm==null)return;c.dpg=c.dpg||{};const l=c.dpg[mesAtual]=c.dpg[mesAtual]||[];const j=l.indexOf(nm);if(j<0)l.push(nm);else{l.splice(j,1);if(c.pg&&!(c.vp>0))delete c.pg[mesAtual]}if(!l.length)delete c.dpg[mesAtual];save();render();return}
  const ab=e.target.closest('[data-dsab]');if(ab){if(todos())return;const cd=ab.closest('.card'),c=P().cats.find(x=>x.id===cd.dataset.c);if(!c)return;const row=ab.closest('.sw')||ab.closest('.dsr'),nx=row.nextElementSibling;
    if(nx&&nx.classList.contains('dsed')){nx.remove();ab.setAttribute('aria-expanded','false');return}
    const ix=+ab.dataset.dsab,a=dvl(c);if(!a[ix])return;const ed=document.createElement('div');ed.className='dsed';ed.innerHTML='<div class="dbox"></div><div class="dsea"><button type="button" class="dmais" data-dsnovo><span class="dmi">⤵</span> Criar novo subtítulo</button><button type="button" class="pri" data-dssal>Salvar</button></div>';
    const bx=ed.querySelector('.dbox');dLin(bx,a[ix]);const t=bx.querySelector('.dlt'),b=bx.querySelector('.dlb');b.hidden=false;t.setAttribute('aria-expanded','true');row.after(ed);ab.setAttribute('aria-expanded','true');
    ed.querySelector('[data-dsnovo]').onclick=()=>dLin(bx).focus();
    ed.querySelector('[data-dssal]').onclick=()=>{const nv=dLe(bx).filter(x=>x.n.trim());const b2=dvl(c);b2.splice(ix,1,...nv);const old=a[ix].n;if(c.dpg&&!nv.some(x=>x.n===old))for(const m in c.dpg)c.dpg[m]=c.dpg[m].filter(n=>n!==old);setDl(c,b2);save();render();toast('Subtítulo salvo com sucesso!',false,2000)};return}
  const dv=e.target.closest('[data-dsv]');if(dv){if(todos()||dv.querySelector('input'))return;const c=P().cats.find(x=>x.id===dv.closest('.card').dataset.c);if(!c)return;const ix=+dv.dataset.dsv,a=dvl(c);if(!a[ix])return;
    const inp=document.createElement('input');inp.type='text';inp.inputMode='numeric';inp.dataset.brl='1';inp.autocomplete='off';inp.className='dsvi';inp.placeholder='R$ 0,00';inp.value=a[ix].v>0?brl(a[ix].v):'';inp.setAttribute('aria-label','Valor de '+a[ix].n);dv.textContent='';dv.append(inp);inp.focus();inp.select();let ok=false;
    const fim=sv=>{if(ok)return;ok=true;if(sv){a[ix].v=num(inp.value);setDl(c,a);save();toast('Valor salvo!',false,1500)}render()};
    inp.addEventListener('keydown',k=>{if(k.key==='Enter'){k.preventDefault();fim(true)}else if(k.key==='Escape')fim(false)});inp.addEventListener('blur',()=>fim(true));return}
  const dop=e.target.closest('[data-dsop]');if(dop){const rw=dop.closest('.dsr');const ab=!rw.classList.contains('open');rw.closest('.dsw').querySelectorAll('.dsr.open').forEach(x=>x.classList.remove('open'));rw.classList.toggle('open',ab);return}
  const dx=e.target.closest('[data-dsdel]');if(dx){if(todos())return;const c=P().cats.find(x=>x.id===dx.closest('.card').dataset.c);if(!c)return;const a=dvl(c);const rm=a.splice(+dx.dataset.dsdel,1)[0];if(rm&&c.dpg)for(const m in c.dpg){c.dpg[m]=c.dpg[m].filter(x=>x!==rm.n);if(!c.dpg[m].length)delete c.dpg[m]}setDl(c,a);save();render();toast('Subtítulo excluído.',false);return}
  const dr=e.target.closest('[data-drm]');if(dr){if(todos())return;const c=P().cats.find(x=>x.id===dr.closest('.card').dataset.c);if(!c)return;const a=dvl(c);a.splice(+dr.dataset.drm,1);setDl(c,a);save();render();return}
  const pva=e.target.closest('[data-pva]');if(pva){const cd=pva.closest('.card');if(cd&&!todos())abrirAj(cd.dataset.c);return}
  const te=e.target.closest('[data-tfed]');if(te){const cd=te.closest('.card');if(cd&&!todos())abrirAj(cd.dataset.c);return}
  const td=e.target.closest('[data-tfdel]');if(td){const id=td.dataset.tfdel;
    if(!confTf[id]||Date.now()-confTf[id]>3000){confTf[id]=Date.now();td.textContent='Toque de novo para excluir';td.classList.add('conf');setTimeout(()=>{if(td.isConnected){td.textContent='🗑️ Excluir';td.classList.remove('conf')}},3000);return}
    const p=P();p.cats=p.cats.filter(c=>c.id!==id);save();render();toast('Título excluído.',false);return}
  if(lpFeito){lpFeito=false;e.preventDefault();return}
  const df=e.target.closest('[data-desf]');if(df){const c=P().cats.find(x=>x.id===df.closest('[data-c]').dataset.c);if(c&&c.adia&&c.adia[mesAtual]){c.adia[mesAtual]=c.adia[mesAtual].filter(x=>x.n!==df.dataset.desf);if(!c.adia[mesAtual].length)delete c.adia[mesAtual];save();render()}return}
  const act=e.target.closest('[data-act]');if(act){acaoSw(act);return}
  if(swClique){swClique=false;return}
  if(e.target.closest('.sw.aberto')){fecharSw();return}
  const pgb=e.target.closest('[data-pg]');if(pgb){const c=P().cats.find(x=>x.id===pgb.dataset.pg);if(c&&c.parc){c.parc.pg[mesAtual]=!parcPaga(c,mesAtual);save();render();festaSe(c,mesAtual)}return}
  const pgc=e.target.closest('[data-pgc]');if(pgc){e.stopPropagation();const c=P().cats.find(x=>x.id===pgc.dataset.pgc);if(c){const on=!tPg(c);c.pg=c.pg||{};if(on)c.pg[mesAtual]=true;else delete c.pg[mesAtual];if(on&&c.descs)c.dpg=Object.assign(c.dpg||{},{[mesAtual]:dvl(c).map(x=>x.n)});else if(!on&&c.dpg)delete c.dpg[mesAtual];save();render();if(on)toast(c.nome+' marcado como pago',false,1200)}return}
  const cp=e.target.closest('[data-comp]');if(cp){const c=P().cats.find(x=>x.id===cp.dataset.comp);if(c?.comp?.[mesAtual]){$('imgV').src=c.comp[mesAtual];$('dImg').showModal()}return}
  const ed=e.target.closest('.ed');if(ed)editar(ed)});
$('cats').addEventListener('keydown',e=>{const ed=e.target.closest?.('.ed');if(ed&&e.target===ed&&(e.key==='Enter'||e.key===' ')){e.preventDefault();editar(ed)}
  });

let menuCat=null,confC=0;
function menuSubs(){const c=P().cats.find(x=>x.id===menuCat);const nom=c.subs.filter(sb=>sb.nome),ds=dvl(c);
  $('mSubs').innerHTML=nom.length||ds.length?`<div class="msubs"><h3>Subtítulos</h3><div class="list">${ds.map((x,i)=>`<div class="item"><div class="t">${esc(x.n)}<small>${x.v>0?'Por mês: '+brl(x.v):'Sem valor'}</small></div><button type="button" class="del" data-deldesc="${i}">Excluir subtítulo</button></div>`).join('')}${nom.map(sb=>`<div class="item"><div class="t">${esc(sb.nome)}<small>No mês: ${brl(tSub(sb))}</small></div><button type="button" class="del" data-delsub="${sb.id}">Excluir subtítulo</button></div>`).join('')}</div></div>`:''}
function abrirMenu(id){menuCat=id;const c=P().cats.find(x=>x.id===id);$('mTitle').textContent=c.nome;$('mDel').textContent='Excluir título';menuSubs();$('dMenu').showModal()}
let confS={};
$('mSubs').addEventListener('click',e=>{const dd=e.target.dataset.deldesc;if(dd!=null){const k='d'+dd;if(!confS[k]||Date.now()-confS[k]>3000){confS[k]=Date.now();e.target.textContent='Toque de novo para excluir';return}
    delete confS[k];const c=P().cats.find(x=>x.id===menuCat);const a=dvl(c);a.splice(+dd,1);setDl(c,a);save();render();menuSubs();return}
  const id=e.target.dataset.delsub;if(!id)return;
  if(!confS[id]||Date.now()-confS[id]>3000){confS[id]=Date.now();e.target.textContent='Toque de novo para excluir';setTimeout(()=>{if(e.target.isConnected)e.target.textContent='Excluir subtítulo'},3000);return}
  const c=P().cats.find(x=>x.id===menuCat);c.subs=c.subs.filter(sb=>sb.id!==id);
  /* título sem subtítulos volta a ter um valor só */
  if(!c.subs.length)c.subs.push({id:uid(),nome:'',gastos:[]});
  delete confS[id];save();render();menuSubs()});
$('xMenu').onclick=()=>$('dMenu').close();
$('mSub').onclick=()=>{$('dMenu').close();$('fSub').reset();$('sN').value='';myS('sIni','');myS('sFim','');$('sPInfo').textContent='';sSetP(false);document.querySelector('#fSub .qpq').hidden=false;$('sTitle').textContent='Subtítulo em '+P().cats.find(x=>x.id===menuCat).nome;$('dSub').showModal()};
$('mDel').onclick=e=>{
  if(Date.now()-confC>3000){confC=Date.now();e.target.textContent='Toque de novo para excluir';setTimeout(()=>e.target.textContent='Excluir título',3000);return}
  const p=P();p.cats=p.cats.filter(c=>c.id!==menuCat);save();$('dMenu').close();render()};
$('sX').onclick=()=>$('dSub').close();
$('fSub').addEventListener('submit',e=>{e.preventDefault();const n=e.target.nome.value.trim();if(!n)return;
  const c=P().cats.find(x=>x.id===menuCat);
  /* título sem subitens: o item sem nome vira o primeiro subitem com o nome do título */
  const v=num(e.target.elements.sval.value||'');let x={n,v};
  if(sPar){const ini=myG('sIni')||mesHoje,fim=myG('sFim');let pn=parseInt($('sN').value);if(!(pn>0)&&fim&&difM(ini,fim)>=0)pn=difM(ini,fim)+1;
    if(!(pn>0)){toast('Coloque o total de parcelas ou quando termina.',false);$('sN').focus();return}if(!(v>0)){toast('Coloque o valor da parcela.',false);e.target.elements.sval.focus();return}
    const tp=pTipo(n);x.p={n:pn,inicio:ini,tipo:tp}}
  setDl(c,[...dvl(c),x]);save();render();$('dSub').close();toast(sPar?'Subtítulo parcelado salvo! Também aparece em Parcelados.':'Subtítulo salvo com sucesso!',false,2500)});
$('xSub').onclick=()=>$('dSub').close();
// Novo título
const FN=new Proxy({},{get:(_,k)=>$('fNew').querySelector(`[name="${k}"]`)});
const tipoNew=()=>$('fNew').querySelector('input[name="tipo"]:checked').value;
function passoNew(){const t=tipoNew();$('fNew').querySelectorAll('.passo').forEach(d=>d.hidden=d.dataset.t!==t);const f=FN;
  f.pn.required=f.pv.required=t==='parc';$('newDs').classList.toggle('semv',t==='parc');if(t==='parc'&&!myG('nIni'))myS('nIni',mesHoje)}
$('fNew').addEventListener('change',e=>{if(e.target.name==='tipo')passoNew()});
$('fNew').addEventListener('submit',e=>{e.preventDefault();const f=FN,n=f.nome.value.trim();
  const p=todos()?st.perfis.find(x=>x.id===$('selPerfil').value):P();if(!p)return;
  const qs=nSel();if(!n&&!qs.length){toast('Escolha uma despesa ou escreva o nome.',false);return}
  for(const[o,x]of qs){const v=num(x.valor)||dsSoma(dsObj(x.ds,x.dv)),dia=Math.min(31,Math.max(1,parseInt(x.dia)||1)),ds=dsObj(x.ds,x.dv),pn=N_OBP.includes(o)?parseInt(x.n)||0:0;
    if(pn>0&&v>0){const k=novaCat(o,[]);k.parc={n:pn,valor:v,dia,inicio:mesHoje,pg:{}};if(ds.length)setDl(k,ds);p.cats.push(k);continue}
    let k=p.cats.find(c=>!c.parc&&!c.cart&&c.nome.trim().toLowerCase()===o.toLowerCase());if(!k){k=novaCat(o,[]);p.cats.push(k)}
    if(v>0){if(!k.fixa)fxIni(k);k.fixa=v;k.venc=parseInt(x.dia)?dia:k.venc;k.diaTipo=x.tipo||'vence'}if(ds.length)setDl(k,[...dvl(k),...ds])}
  nq={};if(!n){save();render();$('dNew').close();toast(qs.length===1?'Título salvo com sucesso!':qs.length+' títulos salvos com sucesso!',false,2000);return}const t=tipoNew(),dd=v=>Math.min(31,Math.max(1,parseInt(v)||1));
  if(t==='parc'){const ini=myG('nIni')||mesHoje,fim=myG('nFim');let qn=parseInt(f.pn.value);if(!(qn>0)&&fim&&difM(ini,fim)>=0)qn=difM(ini,fim)+1;const qv=num(f.pv.value);if(!(qn>0)||!(qv>0))return;
    const c=novaCat(n,[]);c.parc={n:qn,valor:qv,dia:dd(f.pd.value),inicio:ini,pg:{}};p.cats.push(c)}
  else if(t==='cart'){const c=novaCat(n,['Fatura']);c.cart={fecha:dd(f.cf.value),vence:dd(f.cv.value)};p.cats.push(c)}
  else p.cats.push(novaCat(n,[]));
  setDl(p.cats[p.cats.length-1],dLe($('newDs')).map(x=>t==='parc'?{n:x.n,v:0}:x));$('newDs').innerHTML='';
  save();render();$('dNew').close();toast('Título salvo com sucesso!',false,2000)});
/* títulos prontos para escolher ao criar */
const SUGS=[['Casa',['Aluguel','Apartamento','Água','Luz','Gás','Internet']],['Transporte',['Gasolina','Financiamento','Consórcio']],
 ['Contas e cartões',['Cartão','Plano de celular','Assinatura/streaming']],['Cuidados pessoais',['Dentista','Corte de cabelo','Academia']],
 ['Dia a dia e lazer',['Mercado','Fim de semana','Pet']]];
function sugs(){const p=todos()?st.perfis.find(x=>x.id===$('selPerfil').value):P(),tem=new Set((p?.cats||[]).map(c=>c.nome.trim().toLowerCase())),v=$('fNew').nome.value.trim().toLowerCase();
  $('sugs').innerHTML='<h3>Ou escolha um pronto</h3>'+SUGS.map(([g,l])=>`<h3>${g}</h3><div>${l.map(n=>`<button type="button" data-sug="${esc(n)}" aria-pressed="${n.toLowerCase()===v}"${tem.has(n.toLowerCase())?' disabled title="Já existe"':''}>${esc(n)}</button>`).join('')}</div>`).join('')}
function tipoPorNome(){const v=FN.nome.value.toLowerCase(),t=/financ|empr[eé]st|cons[oó]rc|parcel/.test(v)?'parc':/cart[aã]o/.test(v)?'cart':null;
  if(t){$('fNew').querySelector(`input[name="tipo"][value="${t}"]`).checked=true;passoNew()}}
$('sugs').addEventListener('click',e=>{const b=e.target.closest('[data-sug]');if(!b||b.disabled)return;FN.nome.value=b.dataset.sug;sugs();tipoPorNome()});
FN.nome.addEventListener('change',tipoPorNome);
$('fNew').nome.addEventListener('input',sugs);$('selPerfil').addEventListener('change',sugs);
function novoTitulo(){$('fNew').reset();$('newDs').classList.remove('semv');nq={};nDraw();
  if(todos()&&!st.perfis.length){abrirPerfil(null);return}
  $('selPerfil').innerHTML=st.perfis.map(p=>`<option value="${p.id}">${esc(p.nome)}</option>`).join('');sugs();passoNew();$('dNew').showModal()}

// Botão flutuante
const fecharFab=()=>{$('fabMenu').hidden=true;$('fab').setAttribute('aria-expanded','false')};
$('fab').onclick=e=>{e.stopPropagation();const ab=$('fabMenu').hidden;$('fabMenu').hidden=!ab;$('fab').setAttribute('aria-expanded',String(ab));if(ab)$('fNovo').focus()};
document.addEventListener('click',e=>{if(!e.target.closest('#fabMenu,#fab'))fecharFab()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('fabMenu').hidden){fecharFab();$('fab').focus()}});
$('fOff').onclick=()=>{$('fCfg').click();setTimeout(()=>{const b=$('offBx');if(!b)return;b.scrollIntoView({block:'center',behavior:'smooth'});b.click()},60)};
$('fNovo').onclick=()=>{fecharFab();if(location.hash&&location.hash!=='#despesas'){location.hash='#despesas'}rota();qLimpa();$('qForm').hidden=false;$('qBtn').hidden=true;$('qForm').scrollIntoView({block:'start',behavior:'smooth'});$('qT').focus({preventScroll:true})};
$('fRel').onclick=()=>{fecharFab();relatorio();$('dRel').showModal()};
$('xRel').onclick=()=>$('dRel').close();
function relatorio(){
  const L=lista(),linha=(a,b,c='')=>`<div class="${c}"><span>${a}</span><span>${b}</span></div>`;
  const gr=new Map();for(const p of L)for(const c of p.cats){const k=c.nome.trim().toLowerCase();if(!gr.has(k))gr.set(k,{n:c.nome,v:0});gr.get(k).v+=tCat(c)}
  const desp=L.reduce((a,p)=>a+p.cats.reduce((b,c)=>b+tCat(c),0),0),sal=L.reduce((a,p)=>a+salMes(p),0),dif=sal-desp;
  const abertos=L.flatMap(p=>p.devs.filter(d=>faltaD(d)>0).map(d=>[p,d]));
  const rs=L.flatMap(p=>p.rendas.filter(r=>rMes(r)>0).map(r=>[p,r])),avs=L.flatMap(p=>avMes(p).map(x=>[p,x]));
  let h=`<p class="lbl" style="margin:0 0 10px">${todos()?'Todos os perfis':esc(P().nome)} · ${mesNome(mesAtual)}</p><div class="rel">`;
  h+=`<h3>Resultado do mês</h3><div class="tb">${linha('Despesas',brl(desp))}${linha('Salário',brl(sal))}${linha('Diferença',brl(dif),dif<0?'neg':'pos')}</div>`;
  {const yA=mesAtual.slice(0,4);let dA=0,sA=0;for(let i=1;i<=12;i++)comMes(yA+'-'+String(i).padStart(2,'0'),()=>{dA+=L.reduce((a,p)=>a+p.cats.reduce((b,c)=>b+tCat(c),0),0);sA+=L.reduce((a,p)=>a+salMes(p),0)});const rA=sA-dA,fut=yA+'-12'>mesHoje;
   h+=`<h3>Resultado do ano ${yA}</h3><div class="tb">${linha('Despesas',brl(dA))}${linha('Salário',brl(sA))}${linha('Diferença',brl(rA),rA<0?'neg':'pos')}</div>${fut?'<small>Os meses que ainda vão chegar entram como previsão.</small>':''}`}
  {const pc=v=>(v/desp*100).toLocaleString('pt-BR',{maximumFractionDigits:v/desp<.1?1:0})+'%',gs=[...gr.values()].filter(x=>x.v>0).sort((a,b)=>b.v-a.v);
   h+=`<h3>Para onde meu dinheiro está indo</h3><div class="tb">${linha('Salário do mês',brl(sal),'f')}</div><p class="lbl relsub">O que você gasta (parte de cada um no total)</p><div class="tb">${gs.length&&desp>0?gs.map(x=>linha(esc(x.n),`${brl(x.v)} · <b>${pc(x.v)}</b>`)).join('')+linha('Total gasto',brl(desp),'f'):linha('Nenhuma despesa neste mês','')}</div>`}
  if(todos()&&st.perfis.length>1)h+=`<h3>Por perfil</h3><div class="tb">${st.perfis.map(p=>{const d=p.cats.reduce((b,c)=>b+tCat(c),0),s=salMes(p);return linha(`${esc(p.nome)}<br><small>Gastou ${brl(d)} · salário ${brl(s)}</small>`,brl(s-d),s-d<0?'neg':'pos')}).join('')}</div>`;
  h+='</div>';if(0)h+=`<h3>Devedores em aberto</h3><div class="tb">${abertos.length?abertos.map(([p,d])=>linha(`${esc(d.nome)}${todos()?` <small>(${esc(p.nome)})</small>`:''}`,brl(faltaD(d)))).join('')+linha('Total a receber',brl(abertos.reduce((a,[,d])=>a+faltaD(d),0)),'f'):linha('Ninguém deve nada','')}</div>`;
  if(0)h+=`<h3>Salário</h3><div class="tb">${rs.length||avs.length?rs.map(([p,r])=>linha(`${esc(r.nome)}${todos()?` <small>(${esc(p.nome)})</small>`:''}<br><small>${quando(r)}</small>`,brl(rMes(r)))).join('')+avs.map(([p,x])=>linha(`${esc(x.desc||'Salário')}${todos()?` <small>(${esc(p.nome)})</small>`:''}<br><small>Entrada avulsa</small>`,brl(x.valor))).join('')+linha('Total',brl(sal),'f'):linha('Nenhuma renda neste mês','')}</div></div>`;
  $('rel').innerHTML=h}
$('xNew').onclick=()=>$('dNew').close();

// Devedores
$('fDev').addEventListener('submit',e=>{e.preventDefault();if(todos())return;const f=e.target;P().devs.unshift({id:uid(),nome:f.nome.value.trim(),valor:num(f.valor.value),desc:f.desc.value.trim(),tel:f.tel.value.trim(),data:hoje(),pago:false});save();f.reset();render()});
$('devs').addEventListener('click',e=>{const d=e.target.dataset;
  if(d.pago){const[,x]=acha('devs',d.pago);if(x)x.pago=!x.pago}
  else if(d.deldev){const[p]=acha('devs',d.deldev);if(p)p.devs=p.devs.filter(v=>v.id!==d.deldev)}else return;save();render()});

// Salário
const fR=$('fRenda');
const dias=()=>{for(const l of fR.querySelectorAll('.dias'))l.hidden=!l.dataset.f.split(' ').includes(fR.freq.value)};
fR.freq.addEventListener('change',dias);
fR.addEventListener('submit',e=>{e.preventDefault();if(todos())return;const f=fR,fq=f.freq.value;
  const cl=v=>Math.min(31,Math.max(1,+v||1));
  P().rendas.push({id:uid(),nome:f.nome.value.trim(),valor:num(f.valor.value),freq:fq,dia:cl(f.dia.value),dia2:cl(f.dia2.value),sem:f.sem.value,desde:mesAtual});
  save();f.reset();dias();render()});
$('rendas').addEventListener('click',e=>{const d=e.target.dataset;
  if(d.delrenda){const[p]=acha('rendas',d.delrenda);if(p)p.rendas=p.rendas.filter(r=>r.id!==d.delrenda);save();render()}
  else if(d.lanca){const[,r]=acha('rendas',d.lanca);if(!r)return;$('fAv').desc.value=r.nome;$('fAv').valor.focus()}});
$('fAv').addEventListener('submit',e=>{e.preventDefault();if(todos())return;const f=e.target;
  P().recs.push({id:uid(),mes:mesAtual,valor:num(f.valor.value),desc:f.desc.value.trim(),tipo:f.tipo.value,data:dataLanc()});save();f.reset();render()});
$('avs').addEventListener('click',e=>{const id=e.target.dataset.delav;if(!id)return;const[p]=acha('recs',id);if(p)p.recs=p.recs.filter(r=>r.id!==id);save();render()});
/* abertura: toca uma vez por sessão */
function monta(){if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;const b=document.body;{const h=document.querySelector('.tl h1');if(h&&!h.dataset.sp){h.dataset.sp=1;h.setAttribute('aria-label',h.textContent);h.innerHTML=[...h.textContent].map((c,i)=>`<span class="lt" aria-hidden="true" style="--i:${i}">${c===' '?'&nbsp;':c}</span>`).join('')}}b.classList.remove('monta');void b.offsetWidth;b.classList.add('monta');if(window.contaKpis)setTimeout(contaKpis,0);setTimeout(()=>b.classList.remove('monta'),1700)}
let montaT=0,introOn=false,montaPend=false;
/* a montagem roda toda vez que o site abre e toda vez que a pessoa entra na conta */
window.mfMonta=()=>{if(introOn){montaPend=true;return}if(Date.now()-montaT<3000)return;montaT=Date.now();monta()};
{const it=$('intro');let visto=false;try{visto=sessionStorage.getItem('mf-intro')==='1'}catch(e){}
  if(!visto){it.hidden=false;introOn=true;try{sessionStorage.setItem('mf-intro','1')}catch(e){}
    let t;const fim=()=>{clearTimeout(t);it.classList.add('sai');introOn=false;if(montaPend||$('gate').hidden)mfMonta();setTimeout(()=>it.remove(),450)};
    t=setTimeout(fim,2700)}else{it.remove();if($('gate').hidden)mfMonta()}}

/* ===== painel e ferramentas ===== */
const fv=(f,n)=>f.elements.namedItem(n);
const P0=()=>P()||st.perfis[0];
const COR=['#3d8fd6','#d4a514','#e5862e','#2fa8af','#7f69d6','#1e8e3e','#d95571','#7ea32a','#b86f3d'];
const COR_CL=['#b9e0fb','#fce28a','#fdd3a8','#c6eef0','#dcd3fb','#9ee0b3','#fcccd4','#d9ebab','#e8b896'];
const kc=(c,i)=>c.cor!=null&&c.cor!==''?c.cor:i%9;
const comMes=(m,fn)=>{const g=mesAtual;mesAtual=m;try{return fn()}finally{mesAtual=g}};
const fixaVal=c=>{if(!(c.fixa&&!c.parc&&mesAtual>=(c.fixaDe||'0000-00')&&!doMes(c.subs[0]).length))return 0;const ds=dvl(c);if((+c.vp||0)>0||ds.some(x=>x.v>0))return Math.round(((+c.vp||0)+ds.filter(x=>!x.p||!x.p.inicio||pAtivo(x.p,mesAtual)).reduce((a,x)=>a+x.v,0))*100)/100;return Math.max(0,Math.round(c.fixa*100)/100)};
const tSubC=(c,sb)=>tSub(sb)+(sb===c.subs[0]?fixaVal(c):0);
const gastoMes=p=>p.cats.reduce((a,c)=>a+tCat(c),0);
const venceDia=c=>c.parc?c.parc.dia:c.cart?c.cart.vence:(c.venc||0);
const pagaC=(c,m)=>c.parc?parcPaga(c,m):!!(c.pg&&c.pg[m]);
const temConta=c=>c.parc?parcMes(c)>0:(tCat(c)>0||!!c.venc);
const quitado=c=>!!c.parc&&parcPaga(c,addM(c.parc.inicio,c.parc.n-1));
const pagoD=d=>(d.pagos||[]).reduce((a,x)=>a+x.v,0);
const faltaD=d=>d.pago?0:Math.max(0,d.valor-pagoD(d));
const zap=d=>{const t=(d.tel||'').replace(/\D/g,''),n=t?(t.length<=11?'55'+t:t):'';
  const msg=`Oi, ${d.nome}! Passando para lembrar do valor de ${brl(faltaD(d))}${d.desc?` (${d.desc})`:''}. Quando puder, me avisa. Obrigado!`;
  return `https://wa.me/${n}?text=${encodeURIComponent(msg)}`};

/* desfazer e aviso na parte de baixo */
let toastT;
function toast(msg,undo,ms){$('toastT').textContent=msg;$('toastU').hidden=!undo;$('toast').hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>$('toast').hidden=true,ms||5000)}
function desfazer(){if(!pilha.length){toast('Nada para desfazer',false);return}
  ultimo=pilha.pop();st=JSON.parse(ultimo);try{localStorage.setItem(KEY,ultimo)}catch(e){}render();toast('Desfeito',false)}
$('toastU').onclick=()=>{$('toast').hidden=true;desfazer()};
(()=>{let t0=Date.now();const chk=()=>{const g=$('gate'),m=$('gateMsg'),es=$('espera');if(!es)return;const carregando=g&&!g.hidden&&m&&/^(Carregando|Abrindo suas contas)/.test(m.textContent);if(!carregando)t0=Date.now();
  es.hidden=!(g&&!g.hidden&&(!navigator.onLine||(carregando&&Date.now()-t0>2000)))};setInterval(chk,500);addEventListener('online',chk);addEventListener('offline',chk)})();
window.addEventListener('click',e=>{const b=e.target.closest?.('.lx');if(!b)return;if(b.dataset.lxok&&Date.now()-b.dataset.lxok<3000){delete b.dataset.lxok;return}
  e.stopPropagation();e.preventDefault();b.dataset.lxok=Date.now();const t=b.innerHTML;b.classList.add('conf');b.textContent=b.classList.contains('lxi')?'Toque de novo':'Toque de novo para excluir';setTimeout(()=>{if(b.isConnected){b.innerHTML=t;b.classList.remove('conf');delete b.dataset.lxok}},3000)},true);
document.addEventListener('click',e=>{if(!e.target.closest?.('[data-act="del"],#mDel,[data-delsub],[data-deldev],[data-delav],[data-delrenda],[data-delmeta]'))return;
  const n=pilha.length;setTimeout(()=>{if(pilha.length>n)toast('Apagado',true)},0)},true);

/* extras do cartão de cada título */
function extras(c,cp){let h='';const v=tCat(c),vd=venceDia(c);
  if(!cp&&!c.parc&&vd&&(v>0||c.venc)){const pg=pagaC(c,mesAtual);h+=`<div class="vc"><span class="n">Vence dia ${vd}</span><button type="button" class="pgb${pg?' on':''}" data-pgc="${c.id}" aria-pressed="${pg}">${pg?'✓ Paga':'A pagar'}</button></div>`}
  if(!cp&&c.fixa&&!c.parc)h+=`<div class="info">Conta fixa: ${brl(c.fixa)} todo mês</div>`;
  if(c.orc){const f=v/c.orc,ov=f>1;h+=`<div class="orc${ov?' over':''}"><div class="prog${ov?' over':''}"><i style="width:${Math.min(100,Math.round(f*100))}%"></i></div>${ov?`Passou ${brl(v-c.orc)} do limite de ${brl(c.orc)}`:`${brl(v)} de ${brl(c.orc)} do limite`}</div>`}
  if(c.nota)h+=`<div class="nota">${esc(c.nota)}</div>`;
  if(c.comp&&c.comp[mesAtual])h+=`<div class="clip"><button type="button" data-comp="${c.id}">📎 Ver comprovante</button></div>`;
  return h}
function festaSe(c,m){if(quitado(c)&&addM(c.parc.inicio,c.parc.n-1)===m)toast('🎉 Parabéns! '+c.nome+' quitado',true)}

/* avisos de vencimento: só no mês de hoje */
function avisos(){const p=P0();if(!p)return[];const d=+hoje().slice(8);
  return comMes(mesHoje,()=>p.cats.filter(c=>venceDia(c)&&temConta(c)&&!pagaC(c,mesHoje)&&!antesCriar(c,venceDia(c))).map(c=>({c,fal:venceDia(c)-d,v:tCat(c)})).concat(p.cats.flatMap(c=>dvl(c).filter(x=>x.d&&!pagaC(c,mesHoje)&&!antesCriar(c,x.d)&&!(x.p&&x.p.inicio&&!pAtivo(x.p,mesHoje))&&!adFora(c,x.n)&&!dPg(c,x.n)).map(x=>({c,s:x.n,dd:x.d,fal:x.d-d,v:x.v})))).filter(x=>x.fal<=5).sort((a,b)=>a.fal-b.fal))}
const avMsg=x=>{const d=x.dd||venceDia(x.c),a=-x.fal;return x.fal<0?`Venceu no dia ${d}, já são ${a} ${a===1?'dia':'dias'} de atraso. Pague o quanto antes para evitar multa e juros.`:x.fal===0?`Vence hoje, dia ${d}. Pague hoje para não atrasar.`:x.fal===1?`Vence amanhã, dia ${d}. Deixe o dinheiro separado.`:`Vence daqui a ${x.fal} dias, no dia ${d}.`};
const avHtml=l=>l.map(x=>`<div class="av${x.fal<0?' at':''}"><span class="avt"><b>${x.c.ic?esc(x.c.ic)+' ':''}${esc(x.c.nome)}${x.s?' · '+esc(x.s):''}</b>${x.v?`<strong class="avv">${brl(x.v)}</strong>`:''}<small class="avx">${avMsg(x)}</small></span><button type="button" data-pgav="${x.c.id}"${x.s?` data-pgs="${esc(x.s)}"`:''}>Marcar paga</button></div>`).join('');
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-pgav]');if(!b)return;const c=P0().cats.find(x=>x.id===b.dataset.pgav);if(!c)return;
  if(b.dataset.pgs){const n=b.dataset.pgs;c.dpg=c.dpg||{};const L=c.dpg[mesHoje]=c.dpg[mesHoje]||[];if(!L.includes(n))L.push(n);save();render();toast(n+' marcada como paga',false,1800);return}
  if(c.parc){c.parc.pg[mesHoje]=true;festaSe(c,mesHoje)}else{c.pg=c.pg||{};c.pg[mesHoje]=true}save();render();if(!quitado(c))toast(c.nome+' marcada como paga',true)});

let simSt={};
const contaMes=c=>{const v=tCat(c);return{v,pg:v>0&&pagaC(c,mesAtual)}};
const diasAtr=c=>{const d0=venceDia(c),own=d0&&!antesCriar(c,d0)?d0:0,sa=subAtr(c),d=own&&sa?Math.min(own,sa):(own||sa||1),[y,m]=mesAtual.split('-').map(Number),dt=new Date(y,m-1,Math.min(d,new Date(y,m,0).getDate())),h=new Date();h.setHours(0,0,0,0);return Math.round((h-dt)/864e5)};
/* conta criada neste mês depois do dia de vencimento: a primeira cobrança é no mês que vem, então não conta como atrasada */
const antesCriar=(c,d)=>!!(c.criado&&c.criado.slice(0,7)===mesAtual&&d<+c.criado.slice(8,10));
const subAtr=c=>{if(c.cart||(c.desde&&mesAtual<c.desde)||mesAtual>mesHoje||pagaC(c,mesAtual))return 0;const hd=new Date().getDate();let mn=0;
  for(const x of dvl(c)){if(!x.d||!(x.v>0)||(x.p&&x.p.inicio&&!pAtivo(x.p,mesAtual))||adFora(c,x.n)||dPg(c,x.n)||antesCriar(c,x.d))continue;if(mesAtual<mesHoje||x.d<hd){if(!mn||x.d<mn)mn=x.d}}return mn};
const subsAtr=c=>{if(c.cart||(c.desde&&mesAtual<c.desde)||mesAtual>mesHoje||pagaC(c,mesAtual))return[];const hd=new Date().getDate(),[y,m]=mesAtual.split('-').map(Number),h=new Date();h.setHours(0,0,0,0);
  return dvl(c).map((x,i)=>({x,i})).filter(({x})=>x.d&&x.v>0&&!(x.p&&x.p.inicio&&!pAtivo(x.p,mesAtual))&&!adFora(c,x.n)&&!dPg(c,x.n)&&!antesCriar(c,x.d)&&(mesAtual<mesHoje||x.d<hd)).map(({x,i})=>({i,da:Math.max(1,Math.round((h-new Date(y,m-1,Math.min(x.d,new Date(y,m,0).getDate())))/864e5))}))};
const atrasada=c=>{const d=venceDia(c);if(d&&!c.cart&&!(c.desde&&mesAtual<c.desde)&&!antesCriar(c,d)){const{v,pg}=contaMes(c);if(v>0&&!pg&&(mesAtual<mesHoje||(mesAtual===mesHoje&&d<new Date().getDate())))return true}return !!subAtr(c)};
function ordemV(cs){if(!todos()&&P()&&P().ordem==='manual')return cs;const k=c=>{const{v,pg}=contaMes(c),d=venceDia(c);return pg?3e3+(d||99):(d?(atrasada(c)?0:1e3)+d:2e3)};return cs.map((c,i)=>[c,i]).sort((a,b)=>k(a[0])-k(b[0])||a[1]-b[1]).map(x=>x[0])}
function renderGrade(p){const el=$('grade')||document.createElement('div');if(todos()){el.innerHTML='';return}
  let t=0,pg=0,na=0,qa=0;for(const c of p.cats){const x=contaMes(c);t+=x.v;if(x.pg)pg+=x.v;if(atrasada(c)){na++;qa+=x.v}}
  el.innerHTML=`<table class="xl"><thead><tr><th></th><th>A</th><th>B</th><th>C</th></tr></thead><tbody><tr><th>1</th><td>Total do mês</td><td>Pago</td><td>Falta pagar</td></tr><tr><th>2</th><td>${brl(t)}</td><td class="ok">${brl(pg)}</td><td class="fp">${brl(t-pg)}</td></tr>${na?`<tr><th>3</th><td class="atr" colspan="2">Atrasadas (${na})</td><td class="atr">${brl(qa)}</td></tr>`:''}</tbody></table>`;
  if(MOSTRA_ATR)for(const cd of document.querySelectorAll('#cats .card[data-c]')){const c=p.cats.find(x=>x.id===cd.dataset.c);if(c&&atrasada(c)){const sl=subsAtr(c);if(sl.length){cd.classList.add('atr','muito');const ct=cd.querySelector('.swc.ct')||cd.querySelector('.ct');if(ct&&!ct.querySelector('.tagatr'))ct.insertAdjacentHTML('beforeend','<span class="tagatr mu" title="Atrasada"><span aria-hidden="true">🔔</span> Atrasada</span>');
    for(const s of sl){const dr=cd.querySelector(`[data-dspg="${s.i}"]`)?.closest('.dsr'),dn=dr?.querySelector('.dsn');if(dn&&!dr.querySelector('.tagatr'))dn.insertAdjacentHTML('afterend',s.da>7?`<span class="tagatr mu">Muito atrasada · ${s.da} dias</span>`:`<span class="tagatr">Atrasada · ${s.da} ${s.da===1?'dia':'dias'}</span>`)}continue}
    const da=diasAtr(c),mu=da>7;cd.classList.add('atr');if(mu)cd.classList.add('muito');const ct=cd.querySelector('.swc.ct')||cd.querySelector('.ct');if(ct&&!ct.querySelector('.tagatr'))ct.insertAdjacentHTML('beforeend',mu?`<span class="tagatr mu">Muito atrasada · ${da} dias</span>`:'<span class="tagatr" title="Atrasada"><span aria-hidden="true">🔔</span> Atrasada</span>')}}}
function ferramentas(){if(todos())return;for(const cd of document.querySelectorAll('#cats .card[data-c]')){if(cd.querySelector('.tf'))continue;
  const n=esc((P().cats.find(x=>x.id===cd.dataset.c)||{}).nome||'');
  cd.insertAdjacentHTML('beforeend',`<div class="tf"><button type="button" class="tfb" data-tfed="${cd.dataset.c}" aria-label="Editar ${n}">✏️ Editar</button><button type="button" class="tfb del" data-tfdel="${cd.dataset.c}" aria-label="Excluir ${n}">🗑️ Excluir</button></div>`)}}
function renderExtra(){const p=P0();if(!p)return;renderGrade(P0());ferramentas();
  aplicaTema();
  const avl=avisos();$('avisos').innerHTML='';
  const tp=new Map();for(const x of avMes(p)){const k=x.tipo||'Outro';tp.set(k,(tp.get(k)||0)+x.valor)}
  $('porTipo').innerHTML=tp.size?`<div class="pc"><h3>Rendas extras por tipo</h3>${[...tp].sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<div class="lin"><span>${esc(k)}</span><span>${brl(v)}</span></div>`).join('')}</div>`:'';
  renderPainel(p,avl)}

let calDia=null;
function renderPainel(p,avl){
  const cards=[],card=(t,h,cl='')=>cards.push(`<div class="pc ${cl}"><h3>${t}</h3>${h}</div>`);
  const lin=(a,b,c='')=>`<div class="lin ${c}"><span>${a}</span><span>${b}</span></div>`;
  const pct=f=>Math.min(100,Math.max(0,Math.round(f*100)));
  $('painelTxt').textContent='Resumo de '+mesNome(mesAtual)+'. Troque o mês lá em cima.';
  {const Lp=p&&p.cats?[p]:st.perfis,y=+mesAtual.slice(0,4),mo=+mesAtual.slice(5,7),nd=new Date(y,mo,0).getDate(),d0=new Date(y,mo-1,1).getDay(),hj=mesAtual===mesHoje?new Date().getDate():0;
   const it=[],sem=[];for(const pp of Lp)for(const c of pp.cats){const v=c.parc?parcMes(c):tCat(c);if(!(v>0))continue;const d=Math.min(nd,venceDia(c)||0),pg=tPg(c);(d?it:sem).push({c,v,d,pg})}
   const tot=[...it,...sem].reduce((a,x)=>a+x.v,0),pago=[...it,...sem].filter(x=>x.pg).reduce((a,x)=>a+x.v,0);
   if(calDia>nd)calDia=null;
   let g='<div class="cal">'+['D','S','T','Q','Q','S','S'].map(x=>`<b class="cw">${x}</b>`).join('')+'<i></i>'.repeat(d0);
   for(let d=1;d<=nd;d++){const xs=it.filter(x=>x.d===d),aberto=xs.some(x=>!x.pg),atr=aberto&&(mesAtual<mesHoje||(hj&&d<hj));
     g+=`<button type="button" class="cd${d===hj?' hj':''}${d===calDia?' sel':''}${xs.length?(aberto?(atr?' atr':' ab'):' ok'):''}" data-cald="${d}" aria-label="Dia ${d}${xs.length?', '+xs.length+' conta'+(xs.length>1?'s':''):''}"><span class="cn">${d}</span>${xs.slice(0,2).map(x=>`<small class="${x.pg?'p':''}">${esc(x.c.nome)}</small>`).join('')}${xs.length>2?`<small>+${xs.length-2}</small>`:''}</button>`}
   g+='</div>';
   const lx=x=>`<button type="button" class="cli${x.pg?' p':''}" data-calpg="${x.c.id}"><span>${x.pg?'✅':'⭕'} ${esc(x.c.nome)}</span><b>${brl(x.v)}</b></button>`;
   if(calDia){const xs=it.filter(x=>x.d===calDia);g+=`<div class="cdet"><h4>Dia ${calDia}</h4>${xs.length?xs.map(lx).join('')+'<small class="cdica">Toque na conta para marcar como paga.</small>':'<p>Nada vence neste dia.</p>'}`;
     const op=Lp.flatMap(pp=>pp.cats).filter(c=>!c.parc||parcMes(c)>0);if(op.length)g+=`<label class="cpor">Pôr uma conta neste dia<select data-calpor="${calDia}"><option value="">Escolha a conta</option>${op.map(c=>`<option value="${c.id}">${esc(c.nome)}${venceDia(c)?' (dia '+venceDia(c)+')':''}</option>`).join('')}</select></label>`;g+='</div>'}
   else g+='<small class="cdica">Toque num dia para ver as contas ou pôr uma conta nele.</small>';
   if(sem.length)g+=`<div class="csem"><h4>Sem dia de vencimento</h4>${sem.map(lx).join('')}<small class="cdica">Toque num dia do calendário e escolha a conta para pôr o vencimento.</small></div>`;
   g+=`<div class="ctot"><div><small>Falta pagar</small><b class="${tot-pago>0?'f':''}">${brl(tot-pago)}</b></div><div><small>Já pago</small><b>${brl(pago)}</b></div><div><small>Total do mês</small><b>${brl(tot)}</b></div></div>`;
   card('📅 '+mesNome(mesAtual),g,'pcal')}
  {const Lp=p&&p.cats?[p]:st.perfis,tipoP=n=>{n=(n||'').toLowerCase();return /financ/.test(n)?'Financiamento':/cons[oó]rc/.test(n)?'Consórcio':/empr[eé]st/.test(n)?'Empréstimo':/cart/.test(n)?'Cartão':'Outro'};
   const ps=Lp.flatMap(pp=>pp.cats.flatMap(c=>dvl(c).filter(x=>x.p&&x.v>0).map(x=>{const q=x.p,kh=difM(q.inicio,mesHoje)+1,pg=!!(c.dpg&&(c.dpg[mesHoje]||[]).includes(x.n)),pagas=Math.min(q.n,Math.max(0,kh-1+(kh>=1&&kh<=q.n&&pg?1:0))),rest=q.n-pagas;
     return {c,nome:x.n,tipo:q.tipo||tipoP(x.n),v:x.v,n:q.n,pagas,rest,falta:rest*x.v,fim:addM(q.inicio,q.n-1),ativo:rest>0}}))).concat(Lp.flatMap(pp=>pp.cats.filter(c=>c.parc).map(c=>{const q=c.parc,kh=difM(q.inicio,mesHoje)+1,pagas=Math.min(q.n,Math.max(0,kh-1+(kh>=1&&kh<=q.n&&parcPaga(c,mesHoje)?1:0))),rest=q.n-pagas;
     return {c,nome:c.nome,tipo:q.tipo||tipoP(c.nome),v:q.valor,n:q.n,pagas,rest,falta:rest*q.valor,fim:addM(q.inicio,q.n-1),ativo:rest>0}}))).filter(x=>x.ativo);
   if(ps.length){const mes=ps.reduce((a,x)=>a+x.v,0),falta=ps.reduce((a,x)=>a+x.falta,0),sal=Lp.reduce((a,pp)=>a+salMes(pp),0),f=sal>0?mes/sal:0;
     const prim=[...ps].sort((a,b)=>a.fim<b.fim?-1:1)[0],maior=[...ps].sort((a,b)=>b.falta-a.falta)[0];
     const tp=new Map();for(const x of ps)tp.set(x.tipo,(tp.get(x.tipo)||0)+x.v);
     let h=lin('Por mês','<b>'+brl(mes)+'</b>')+lin('Falta pagar no total',brl(falta))+(sal>0?lin('Do seu salário',pct(f)+'%'):'')+
       (sal>0?`<div class="prog${f>.3?' over':''}"><i style="width:${pct(f)}%"></i></div>`:'')+
       ps.map(x=>`<div class="pcl"><div class="lin"><span><b>${esc(x.nome)}</b> ${pBadge(Math.min(x.n,Math.max(1,difM(addM(x.fim,1-x.n),mesHoje)+1)),x.n)}${x.tipo!==x.nome&&x.tipo!=='Outro'?' <small>'+esc(x.tipo)+'</small>':''}</span><span>${brl(x.v)}/mês</span></div><small>Começou em ${mesNome(addM(x.fim,1-x.n))} · termina em ${mesNome(x.fim)}</small><small>Paga ${x.pagas} de ${x.n} · faltam ${x.rest} (${brl(x.falta)})</small><div class="prog"><i style="width:${pct(x.pagas/x.n)}%"></i></div></div>`).join('')+
       (tp.size>1?'<p><small>'+[...tp].map(([k,v])=>esc(k)+': '+brl(v)).join(' · ')+'</small></p>':'')+
       `<p>💡 ${esc(prim.nome)} é o primeiro a acabar, em ${mesNome(prim.fim)}. Aí sobram ${brl(prim.v)} por mês.</p>`+
       (ps.length>1?`<p>💡 O que mais pesa no total é ${esc(maior.nome)}: faltam ${brl(maior.falta)}.</p>`:'')+
       (f>.3?`<p>⚠️ Os parcelados levam ${pct(f)}% do seu salário. O ideal é ficar abaixo de 30%.</p>`:'');
     card('💳 Parcelados',h)}
   else card('💳 Parcelados','<p>Nenhum parcelado ainda. Toque em ✏️ Editar num título e responda Sim em É parcelado no subtítulo.</p>')}
  card('🔔 Contas para pagar',avl.length?`<div class="avisos">${avHtml(avl)}</div>`:'<p>Nenhuma conta vencendo nos próximos 5 dias.</p><p><small>Para ter aviso, toque em ✏️ Editar no título e coloque o dia do vencimento.</small></p>');
  // saldo previsto
  const g=gastoMes(p),s=salMes(p),jaS=p.rendas.reduce((b,r)=>b+ate(r)*(r.valor||0),0)+avMes(p).reduce((a,x)=>a+x.valor,0);
  const pago=p.cats.filter(c=>venceDia(c)&&pagaC(c,mesAtual)).reduce((a,c)=>a+tCat(c),0);
  card('🔮 Saldo previsto',lin('Vai entrar no mês',brl(s))+lin('Vai sair no mês',brl(g))+lin(s-g<0?'Vai faltar':'Deve sobrar',brl(Math.abs(s-g)),'f '+(s-g<0?'up':'down'))+`<p><small>Já entrou ${brl(jaS)}. Contas marcadas como pagas: ${brl(pago)}.</small></p>`);
  // gráfico por título
  const cs=p.cats.map((c,i)=>({c,i,v:tCat(c)})).filter(x=>x.v>0).sort((a,b)=>b.v-a.v),mx=cs[0]?.v||1;
  card('📊 Para onde vai o dinheiro',cs.length?`<div class="gb">${cs.map(x=>`<span>${x.c.ic?esc(x.c.ic)+' ':''}${esc(x.c.nome)}</span><span class="b"><i style="width:${Math.max(3,pct(x.v/mx))}%;background:${COR[kc(x.c,x.i)]}"></i></span><span>${g?Math.round(x.v/g*100):0}%</span>`).join('')}</div>`:'<p>Nada gasto neste mês.</p>');
  // comparar com o mês passado
  const ant=addM(mesAtual,-1),va=comMes(ant,()=>new Map(p.cats.map(c=>[c.id,tCat(c)]))),ga=comMes(ant,()=>gastoMes(p));
  const seta=d=>Math.abs(d)<0.005?'igual':d>0?`<span class="up">▲ ${brl(d)} a mais</span>`:`<span class="down">▼ ${brl(-d)} a menos</span>`;
  const dl=p.cats.map(c=>({c,a:va.get(c.id)||0,v:tCat(c)})).filter(x=>x.a||x.v);
  card('↕️ Comparado com '+mesNome(ant),lin('Este mês',brl(g))+lin(mesNome(ant),brl(ga))+lin('Diferença',seta(g-ga),'f')+dl.map(x=>lin(esc(x.c.nome),seta(x.v-x.a))).join(''));
  // limites
  const oc=p.cats.filter(c=>c.orc);
  card('🎯 Limites por título',oc.length?oc.map(c=>{const v=tCat(c),f=v/c.orc;return `<p>${esc(c.nome)}: ${brl(v)} de ${brl(c.orc)}${f>1?` <b class="up">passou ${brl(v-c.orc)}</b>`:''}</p><div class="prog${f>1?' over':''}"><i style="width:${pct(f)}%"></i></div>`}).join(''):'<p>Nenhum limite ainda. Toque em ✏️ Editar num título para colocar um limite por mês.</p>');
  // calendário
  const[y,m]=mesAtual.split('-').map(Number),nd=new Date(y,m,0).getDate(),pri=new Date(y,m-1,1).getDay(),dh=mesAtual===mesHoje?+hoje().slice(8):0;
  const ev={},pe=(d,t,ok)=>{d=Math.min(d,nd);(ev[d]=ev[d]||[]).push(`<span${ok?' class="ok"':''}>${esc(t)}</span>`)};
  for(const c of p.cats){const d=venceDia(c);if(d&&temConta(c))pe(d,c.nome,pagaC(c,mesAtual));for(const x of dvl(c))if(x.d&&!(x.p&&x.p.inicio&&!pAtivo(x.p,mesAtual))&&!adFora(c,x.n))pe(x.d,c.nome+' · '+x.n,dPg(c,x.n))}
  for(const r of p.rendas)if(vezes(r)){if(r.freq==='mensal')pe(r.dia,'💰 '+r.nome);else if(r.freq==='quinzenal'){pe(r.dia,'💰 '+r.nome);pe(r.dia2,'💰 '+r.nome)}}
  let cal=['D','S','T','Q','Q','S','S'].map(x=>`<b>${x}</b>`).join('')+'<div class="vz"></div>'.repeat(pri);
  for(let d=1;d<=nd;d++)cal+=`<div class="${d===dh?'hj':''}">${d}${(ev[d]||[]).join('')}</div>`;
  card('📅 Calendário de contas',`<div class="cal">${cal}</div>`);
  // metas
  p.metas=p.metas||[];
  card('🐷 Metas de economia',(p.metas.length?p.metas.map(x=>{const f=x.alvo?x.guardado/x.alvo:0;return `<p><b>${esc(x.nome)}</b>: ${brl(x.guardado)} de ${brl(x.alvo)}${f>=1?' · 🎉 meta batida!':` · faltam ${brl(x.alvo-x.guardado)}`}</p><div class="prog"><i style="width:${pct(f)}%"></i></div><form class="mini" data-meta="${x.id}"><label>Guardar (R$)<input name="v" type="number" step="0.01" required inputmode="decimal"></label><button class="pri">Guardar</button><button type="button" class="del lx" data-delmeta="${x.id}" aria-label="Excluir">🗑️ Excluir</button></form>`}).join(''):'<p>Nenhuma meta ainda.</p>')+`<form class="mini" id="fMeta"><label>Meta<input name="nome" required placeholder="Ex.: Viagem"></label><label>Valor (R$)<input name="alvo" type="number" step="0.01" min="1" required inputmode="decimal"></label><button class="pri">Criar meta</button></form>`);
  // reserva
  const med=[1,2,3].map(k=>comMes(addM(mesAtual,-k),()=>gastoMes(p))).filter(v=>v>0),mg=med.length?med.reduce((a,b)=>a+b,0)/med.length:g;
  const rv=p.reserva||0,mm=mg?rv/mg:0;
  card('🛟 Reserva de emergência',`<p>Você tem guardado <b>${brl(rv)}</b>.</p><p>${mg?`Isso cobre <b>${mm.toFixed(1).replace('.',',')} ${mm>=1&&mm<2?'mês':'meses'}</b> de gastos (média de ${brl(mg)} por mês).`:'Lance seus gastos para saber quantos meses a reserva cobre.'}</p><div class="prog"><i style="width:${pct(mm/6)}%"></i></div><p><small>O ideal costuma ser de 3 a 6 meses de gastos.</small></p><form class="mini" id="fRes"><label>Valor guardado (R$)<input name="v" type="number" step="0.01" min="0" value="${rv||''}" inputmode="decimal"></label><button class="pri">Atualizar</button></form>`);
  // simulador
  const pcs=p.cats.filter(c=>c.parc&&!quitado(c)&&parcIdx(c)<=c.parc.n);
  if(pcs.length){const sel=pcs.find(c=>c.id===simSt.c)||pcs[0],q=sel.parc,atual=Math.max(1,parcIdx(sel)),rest=q.n-atual;
    const k=Math.min(Math.max(1,simSt.k||1),Math.max(1,rest)),tx=(simSt.t??1.99)/100;let eco=0;
    for(let j=0;j<k&&rest>0;j++)eco+=q.valor-q.valor/Math.pow(1+tx,q.n-atual-j);
    card('⏩ Simulador de antecipação',`<form class="mini" id="fSim"><label>Título<select name="c">${pcs.map(c=>`<option value="${c.id}"${c===sel?' selected':''}>${esc(c.nome)}</option>`).join('')}</select></label><label>Parcelas<input name="k" type="number" min="1" max="${Math.max(1,rest)}" value="${k}" inputmode="numeric"></label><label>Juros ao mês (%)<input name="t" type="number" step="0.01" min="0" value="${(tx*100).toFixed(2)}" inputmode="decimal"></label></form>${rest>0?`<p>Pagando hoje as últimas ${k} ${k===1?'parcela':'parcelas'}, você paga cerca de <b>${brl(k*q.valor-eco)}</b> em vez de ${brl(k*q.valor)}.</p><p>Economia estimada: <b class="down">${brl(eco)}</b>.</p>`:'<p>Falta só a parcela deste mês.</p>'}<p><small>É uma conta aproximada. O valor certo para quitar é o banco que informa.</small></p>`)}
  else card('⏩ Simulador de antecipação','<p>Crie um título parcelado (financiamento, empréstimo) para simular quanto economiza pagando antes.</p>');
  // resumo do ano
  let tg=0,ts=0;const ln=MESES.map((nm,i)=>{const k=ano+'-'+String(i+1).padStart(2,'0'),[a,b]=comMes(k,()=>[gastoMes(p),salMes(p)]);tg+=a;ts+=b;return a||b?lin(nm,brl(b-a),b-a<0?'up':''):''}).join('');
  card('🗓️ Resumo de '+ano,lin('Gasto no ano',brl(tg))+lin('Recebido no ano',brl(ts))+lin(ts-tg<0?'Faltou no ano':'Economizado no ano',brl(Math.abs(ts-tg)),'f')+(ln?`<p><small>Sobra de cada mês</small></p>${ln}`:''));
  // parcelas quitadas
  const qt=p.cats.filter(quitado),ab=p.cats.filter(c=>c.parc&&!quitado(c));
  card('🎉 Parcelas quitadas',(qt.length?qt.map(c=>`<p>🏁 <b>${esc(c.nome)}</b>: ${c.parc.n}× de ${brl(c.parc.valor)}, quitado em ${mesNome(addM(c.parc.inicio,c.parc.n-1))}. Parabéns!</p>`).join(''):'')+
    (ab.length?ab.map(c=>{const f=Math.min(c.parc.n,Math.max(0,difM(c.parc.inicio,mesHoje)+(parcPaga(c,mesHoje)?1:0)));return `<p>${esc(c.nome)}: ${f} de ${c.parc.n} pagas</p><div class="prog"><i style="width:${pct(f/c.parc.n)}%"></i></div>`}).join(''):qt.length?'':'<p>Nenhum parcelamento ainda.</p>'),qt.length?'festa':'');
  // conquistas
  const comVenc=p.cats.filter(c=>venceDia(c));
  const semAtraso=comVenc.length&&[1,2,3].every(k=>{const mk=addM(mesHoje,-k);return comMes(mk,()=>comVenc.filter(temConta).every(c=>pagaC(c,mk)))});
  const B=[['📝','Primeiro título',p.cats.length>0],['💚','Mês no azul',s>0&&s>=g],['⏰','3 meses sem atrasar conta',!!semAtraso],['🐷','Meta batida',p.metas.some(x=>x.alvo&&x.guardado>=x.alvo)],
    ['🛟','Reserva de 3 meses',mm>=3],['🏁','Financiamento quitado',qt.length>0],['🤝','Devedor quitou',p.devs.some(d=>faltaD(d)<=0)],['📎','Comprovante guardado',p.cats.some(c=>c.comp&&Object.keys(c.comp).length)]];
  card('🏆 Conquistas',`<div class="badges">${B.map(([i,t,ok])=>`<div class="badge${ok?'':' off'}"><b aria-hidden="true">${i}</b>${t}<br><small>${ok?'Conseguiu':'Ainda não'}</small></div>`).join('')}</div>`);
  const c0=cards[0]&&cards[0].includes('pcal')?cards.shift():'';
  /* logo depois da data e do calendário: Para onde vai o dinheiro, depois Parcelados e o resto */
  {const k=cards.findIndex(x=>x.includes('Para onde vai o dinheiro'));if(k>0)cards.unshift(cards.splice(k,1)[0])}$('painel').innerHTML=(c0?`<div class="pcol1">${c0}</div>`:'')+`<div class="pcol2">${cards.join('')}</div>`}

$('painel').addEventListener('submit',e=>{e.preventDefault();const f=e.target,p=P0();
  if(f.id==='fMeta'){const a=num(fv(f,'alvo').value);if(!(a>0))return;p.metas.push({id:uid(),nome:fv(f,'nome').value.trim(),alvo:a,guardado:0})}
  else if(f.dataset.meta){const x=p.metas.find(m=>m.id===f.dataset.meta);if(!x)return;const antes=x.guardado>=x.alvo;x.guardado=Math.max(0,x.guardado+num(fv(f,'v').value));save();render();if(!antes&&x.guardado>=x.alvo)toast('🎉 Meta batida: '+x.nome,true);return}
  else if(f.id==='fRes')p.reserva=Math.max(0,num(fv(f,'v').value));else return;save();render()});
$('painel').addEventListener('change',e=>{const f=e.target.form;if(!f||f.id!=='fSim')return;simSt={c:fv(f,'c').value,k:parseInt(fv(f,'k').value)||1,t:num(fv(f,'t').value)};render()});
$('painel').addEventListener('change',e=>{const s=e.target.closest('[data-calpor]');if(!s||!s.value)return;const d=+s.dataset.calpor,c=st.perfis.flatMap(pp=>pp.cats).find(x=>x.id===s.value);if(!c)return;
  if(c.parc)c.parc.dia=d;else if(c.cart)c.cart.vence=d;else c.venc=d;save();render();toast(c.nome+' vence dia '+d+'.',false)});
$('painel').addEventListener('click',e=>{const cd=e.target.closest('[data-cald]');if(cd){const d=+cd.dataset.cald;calDia=calDia===d?null:d;render();return}
  const cp=e.target.closest('[data-calpg]');if(cp){const c=st.perfis.flatMap(pp=>pp.cats).find(x=>x.id===cp.dataset.calpg);if(!c)return;
    if(c.parc){c.parc.pg[mesAtual]=!parcPaga(c,mesAtual);save();render();festaSe(c,mesAtual)}else{c.pg=c.pg||{};c.pg[mesAtual]=!c.pg[mesAtual];if(c.pg[mesAtual]&&c.descs)c.dpg=Object.assign(c.dpg||{},{[mesAtual]:dvl(c).map(x=>x.n)});else if(c.dpg)delete c.dpg[mesAtual];save();render()}return}
  const id=e.target.dataset?.delmeta;if(!id)return;const p=P0();p.metas=p.metas.filter(m=>m.id!==id);save();render()});

/* ajustes do título: ícone, cor, vencimento, conta fixa, limite, notas, comprovante */
let ajId=null,ajComp=null;
$('ajCores').innerHTML=COR_CL.map((c,i)=>`<label><input type="radio" name="cor" value="${i}" aria-label="Cor ${i+1}"><span style="--st:${c}"></span></label>`).join('');
const reduzir=fl=>new Promise((ok,er)=>{const u=URL.createObjectURL(fl),im=new Image();
  im.onload=()=>{const s=Math.min(1,900/Math.max(im.width,im.height)),cv=document.createElement('canvas');cv.width=Math.round(im.width*s);cv.height=Math.round(im.height*s);cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);URL.revokeObjectURL(u);ok(cv.toDataURL('image/jpeg',.6))};
  im.onerror=()=>{URL.revokeObjectURL(u);er()};im.src=u});
function mostraComp(){$('ajComp').innerHTML=ajComp?`<img src="${esc(ajComp)}" alt="Comprovante" style="max-width:120px;border-radius:6px;display:block;margin-bottom:6px"><button type="button" class="del" id="ajTira">Tirar comprovante</button>`:'<small>Nenhum comprovante neste mês.</small>'}
let ajMd='',ajV0=0;
/* lápis: deixar mudar o valor do título (para corrigir um valor digitado errado) */
const ajModo=c=>{const ds=dvl(c);if(c.parc)return['parc',+c.parc.valor||0,'Valor da parcela','Muda o valor de cada parcela.'];
  if(c.vp>0)return['vp',+c.vp,'Valor do título','Os subtítulos com valor somam junto.'];
  if(ds.some(x=>x.v>0))return['subs',0,'','O valor deste título é a soma dos subtítulos. Para mudar, toque no subtítulo abaixo.'];
  if(c.fixa>0&&fixaVal(c)>0)return['fixa',+c.fixa,'Valor por mês','Vale para este mês e os próximos.'];
  return['mes',Math.round(tSub(c.subs[0])*100)/100,'Valor em '+mesNome(mesAtual),'']};
function abrirAj(id){const p=P0(),c=p.cats.find(x=>x.id===id);if(!c)return;ajId=id;const f=$('fAj');f.reset();$('ajT').textContent='Ajustes de '+c.nome;
  {const [m,v,l,h]=ajModo(c);ajMd=m;ajV0=Math.round(v*100)/100;$('ajVl').hidden=m==='subs';$('ajVlT').textContent=l;$('ajV').value=v>0?dvR(v):'';$('ajVh').textContent=h;$('ajVh').hidden=!h}
  $('ajDia').value=venceDia(c)||'';
  fv(f,'nm').value=c.nome||'';dEd($('ajDs'),ajMd==='vp'?dvl(c):comVp(c));fv(f,'ic').value=c.ic||'';$('ajVp').value=c.vp>0?brl(c.vp):'';$('icP').hidden=true;const r=f.querySelector(`input[name="cor"][value="${kc(c,p.cats.indexOf(c))}"]`);if(r)r.checked=true;
  $('ajNmT').textContent=c.nome||'Sem nome';$('ajNmL').hidden=true;$('ajNmB').setAttribute('aria-expanded','false');
  ajComp=c.comp?.[mesAtual]??null;$('ajMes').textContent=mesNome(mesAtual);mostraComp();$('dAj').showModal()}
$('ajComp').addEventListener('click',e=>{if(e.target.id==='ajTira'){ajComp=null;mostraComp()}});
fv($('fAj'),'comp').addEventListener('change',async e=>{const fl=e.target.files[0];if(!fl)return;try{ajComp=await reduzir(fl);mostraComp()}catch(_){toast('Não consegui ler essa imagem',false)}});
$('fAj').addEventListener('submit',e=>{e.preventDefault();const f=e.target,c=P0().cats.find(x=>x.id===ajId);if(!c)return;
  const vN=Math.round((num($('ajV').value)||0)*100)/100,vMud=vN!==ajV0;
  {const nn=fv(f,'nm').value.trim();if(nn)c.nome=nn;const ov=+c.vp||0,nv=(ajMd==='vp'?vN:0)+vpDe($('ajDs'));if(nv>0){c.vp=nv;if(!c.fixa)fxIni(c)}else delete c.vp;const la=dLe($('ajDs'));setDl(c,la);if(!(nv>0)&&ov>0&&!dsSoma(la.filter(x=>x.n.trim())))delete c.fixa}
  if(vMud){if(ajMd==='parc'&&vN>0)c.parc.valor=vN;
    else if(ajMd==='fixa'){if(vN>0)c.fixa=vN;else delete c.fixa}
    else if(ajMd==='mes'){const sb=c.subs[0];sb.gastos=sb.gastos.filter(g=>!g.data.startsWith(mesAtual));if(vN>0)sb.gastos.push({id:uid(),valor:vN,data:dataLanc(c)})}}{const dv=parseInt($('ajDia').value),okd=dv>=1&&dv<=31;if(c.parc){if(okd)c.parc.dia=dv}else if(c.cart){if(okd)c.cart.vence=dv}else if(okd)c.venc=dv;else delete c.venc}c.ic=fv(f,'ic').value.trim();const cr=f.querySelector('input[name="cor"]:checked');if(cr)c.cor=+cr.value;
  c.comp=c.comp||{};if(ajComp)c.comp[mesAtual]=ajComp;else delete c.comp[mesAtual];
  save();render();$('dAj').close();toast('Título salvo com sucesso!',false,2000)});
$('xAj').onclick=()=>$('dAj').close();
$('ajNmB').onclick=()=>{const l=$('ajNmL'),ab=l.hidden;l.hidden=!ab;$('ajNmB').setAttribute('aria-expanded',ab);if(ab)fv($('fAj'),'nm').focus()};
fv($('fAj'),'nm').addEventListener('input',e=>{$('ajNmT').textContent=e.target.value||'Sem nome'});$('xImg').onclick=()=>$('dImg').close();
$('mAj').onclick=()=>{$('dMenu').close();abrirAj(menuCat)};

/* lançamento rápido */
function rapido(){const p=P0();$('rapV').value='';$('rapM').textContent=mesNome(mesAtual);
  $('rapC').innerHTML=p.cats.filter(c=>!c.parc).map(c=>`<button type="button" data-rap="${c.id}">${c.ic?esc(c.ic)+' ':''}${esc(c.nome)}</button>`).join('')||'<p>Crie um título primeiro.</p>';
  $('dRap').showModal();$('rapV').focus()}
$('rapC').addEventListener('click',e=>{const b=e.target.closest('[data-rap]');if(!b)return;const v=num($('rapV').value);
  if(!(v>0)){$('rapV').focus();toast('Digite o valor primeiro',false);return}
  const c=P0().cats.find(x=>x.id===b.dataset.rap),sb=c.subs[0],fx=fixaVal(c);
  if(fx)sb.gastos.push({id:uid(),valor:fx,data:dataLanc(c)});sb.gastos.push({id:uid(),valor:v,data:dataLanc(c)});
  save();render();$('dRap').close();toast(`${brl(v)} lançado em ${c.nome}`,true)});
$('xRap').onclick=()=>$('dRap').close();

/* busca */
function buscar(){const q=$('busQ').value.trim().toLowerCase(),p=P0(),r=[];
  if(q){for(const c of p.cats){if(c.nome.toLowerCase().includes(q)||(c.nota||'').toLowerCase().includes(q))r.push(['despesas',c.id,esc(c.nome),'Título · '+brl(tCat(c))+' em '+mesNome(mesAtual)]);
      for(const sb of c.subs)if(sb.nome&&sb.nome.toLowerCase().includes(q)&&sb.nome!==c.nome)r.push(['despesas',c.id,esc(sb.nome),'Subtítulo em '+esc(c.nome)])}
    for(const d of p.devs)if((d.nome+' '+(d.desc||'')).toLowerCase().includes(q))r.push(['devedores','',esc(d.nome),'Devedor · falta '+brl(faltaD(d))]);
    for(const x of p.rendas)if(x.nome.toLowerCase().includes(q))r.push(['salario','',esc(x.nome),'Renda · '+quando(x)]);
    for(const m of p.metas||[])if(m.nome.toLowerCase().includes(q))r.push(['painel','',esc(m.nome),'Meta de economia'])}
  $('busR').innerHTML=q?(r.length?r.slice(0,30).map(x=>`<button type="button" data-ir="${x[0]}" data-cid="${x[1]}">${x[2]}<br><small>${x[3]}</small></button>`).join(''):'<p>Nada encontrado.</p>'):''}
$('busQ').addEventListener('input',buscar);
$('busR').addEventListener('click',e=>{const b=e.target.closest('[data-ir]');if(!b)return;$('dBus').close();location.hash=b.dataset.ir;rota();
  const id=b.dataset.cid;if(id)setTimeout(()=>{const el=document.querySelector(`#cats .card[data-c="${id}"]`);if(el){el.scrollIntoView({behavior:'smooth',block:'center'});el.classList.add('segura');setTimeout(()=>el.classList.remove('segura'),1200)}},80)});
$('xBus').onclick=()=>$('dBus').close();

/* dividir conta */
const divCalc=()=>{const f=$('fDiv'),t=num(fv(f,'tot').value),n=fv(f,'nomes').value.split(',').map(x=>x.trim()).filter(Boolean);return{t,n,parte:n.length?Math.round(t/(n.length+1)*100)/100:0}};
function dividir(){const p=P0();$('fDiv').reset();$('divCat').innerHTML=p.cats.filter(c=>!c.parc).map(c=>`<option value="${c.id}">${esc(c.nome)}</option>`).join('');$('divInfo').textContent='';$('dDiv').showModal()}
$('fDiv').addEventListener('input',()=>{const{t,n,parte}=divCalc();$('divInfo').textContent=t&&n.length?`Cada pessoa paga ${brl(parte)}. A sua parte fica em ${brl(t-parte*n.length)}.`:''});
$('fDiv').addEventListener('submit',e=>{e.preventDefault();const{t,n,parte}=divCalc(),p=P0(),c=p.cats.find(x=>x.id===$('divCat').value);if(!c||!(t>0)||!n.length)return;
  const fx=fixaVal(c);if(fx)c.subs[0].gastos.push({id:uid(),valor:fx,data:dataLanc(c)});
  c.subs[0].gastos.push({id:uid(),valor:t,data:dataLanc(c)});
  for(const nm of n)p.devs.unshift({id:uid(),nome:nm,valor:parte,desc:'Parte de '+c.nome,data:hoje(),pago:false});
  save();render();$('dDiv').close();toast(`Dividido: ${n.length} ${n.length===1?'pessoa deve':'pessoas devem'} ${brl(parte)}`,true)});
$('xDiv').onclick=()=>$('dDiv').close();

/* recebi parte do devedor */
let parteId=null;
$('devs').addEventListener('click',e=>{const id=e.target.dataset?.parte;if(!id)return;const[,d]=acha('devs',id);if(!d)return;parteId=id;$('fParte').reset();$('parteT').textContent='Recebi parte de '+d.nome;$('dParte').showModal()});
$('fParte').addEventListener('submit',e=>{e.preventDefault();const[,d]=acha('devs',parteId),v=num(fv(e.target,'v').value);if(!d||!(v>0))return;
  d.pagos=d.pagos||[];d.pagos.push({v,data:hoje()});if(faltaD(d)<=0)d.pago=true;save();render();$('dParte').close();
  toast(d.pago?d.nome+' quitou tudo 🎉':`Falta ${brl(faltaD(d))} de ${d.nome}`,true)});
$('xParte').onclick=()=>$('dParte').close();

/* planilha do mês e backup */
let dlNs;try{window.claude?.use?.('downloads').then(n=>dlNs=n).catch(()=>{})}catch(e){}
async function baixar(nome,txt,tipo,ok){
  if(dlNs){try{await dlNs.save({filename:nome,data:txt});toast(ok,false)}catch(e){toast(e&&e.code==='declined'?'Download cancelado':'Não deu para baixar aqui. Abra a página no navegador.',false)}return}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:tipo}));a.download=nome;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);toast(ok,false)}
function csv(){const p=P0(),q=v=>`"${String(v??'').replace(/"/g,'""')}"`,n=v=>(+v||0).toFixed(2).replace('.',',');
  const M=mesNome(mesAtual).replace(/^./,x=>x.toUpperCase()),L=[['Mês','Tipo','Título','Subtítulo','Valor (R$)','Vencimento','Situação']];
  for(const c of p.cats){if(c.parc){const v=parcMes(c);if(v)L.push([M,'Despesa',c.nome,`Parcela ${parcIdx(c)} de ${c.parc.n}`,n(v),c.parc.dia,parcPaga(c,mesAtual)?'Paga':'A pagar'])}
    else if(dvlM(c).length&&!c.subs.some(sb=>sb.nome)&&!doMes(c.subs[0]).length){const vd=venceDia(c)||'';if(+c.vp>0&&!adFora(c,'*'))L.push([M,'Despesa',c.nome,'',n(c.vp),vd,pagaC(c,mesAtual)?'Paga':'A pagar']);if(!adFora(c,'*'))for(const x of dvlM(c))if(x.v>0)L.push([M,'Despesa',c.nome,x.n,n(x.v),vd,dPg(c,x.n)?'Paga':'A pagar']);for(const x of adEntra(c,mesAtual))L.push([M,'Despesa',c.nome,(x.n==='*'?'':x.n+' ')+'(veio do mês anterior)',n(x.v),vd,'A pagar'])}
    else for(const sb of c.subs){const v=tSubC(c,sb);if(v)L.push([M,'Despesa',c.nome,sb.nome,n(v),venceDia(c)||'',pagaC(c,mesAtual)?'Paga':'A pagar'])}}
  for(const r of p.rendas){const v=rMes(r);if(v)L.push([M,'Salário',r.nome,quando(r),n(v),'',''])}
  for(const x of avMes(p))L.push([M,'Renda extra',x.desc||'Salário',x.tipo||'',n(x.valor),'','']);
  for(const d of p.devs)if(faltaD(d)>0)L.push([M,'Devedor',d.nome,d.desc||'',n(faltaD(d)),'','Em aberto']);
  const g=gastoMes(p),s=salMes(p);L.push([],[M,'Total de despesas','','',n(g)],[M,'Total de salário','','',n(s)],[M,'Diferença','','',n(s-g)]);
  baixar(`minhas-financas-${mesAtual}.csv`,'\ufeff'+L.map(r=>r.map(q).join(';')).join('\r\n'),'text/csv;charset=utf-8','Planilha de '+mesNome(mesAtual)+' baixada')}

/* configurações: modo escuro, backup, senha, digital, instalar */
const CK='minhas-financas-cfg';let cfg={};try{cfg=JSON.parse(localStorage.getItem(CK))||{}}catch(e){}
const saveCfg=()=>{try{localStorage.setItem(CK,JSON.stringify(cfg))}catch(e){}};
/* modelos do modo escuro: cores e letra diferentes, sempre escuros */
const TZS=['azul','roxo','preto','cafe','vinho'];
function aplicaTema(){const b=document.body;b.classList.toggle('escuro',!!cfg.escuro);TZS.forEach(t=>b.classList.toggle('tz-'+t,!!cfg.escuro&&cfg.tz===t));
  const w=$('tzW');if(w)w.hidden=!cfg.escuro;document.querySelectorAll('[data-tz]').forEach(x=>x.setAttribute('aria-pressed',String((cfg.tz||'')===x.dataset.tz)))}
document.querySelectorAll('[data-tz]').forEach(x=>x.onclick=()=>{cfg.tz=x.dataset.tz||'';saveCfg();aplicaTema()});
aplicaTema();
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))),deB64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function hashPin(pin,salt){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits']);
  return b64(await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:150000,hash:'SHA-256'},k,256))}
let instEv=null;
function pinUI(){const tem=!!cfg.pin;$('cPinTxt').textContent=tem?'A página pede sua senha toda vez que abre.'+(cfg.cred?' A digital ou o rosto também está ligado.':''):'Coloque uma senha de 4 a 8 números para ninguém ver seus valores.';
  $('cPinOff').hidden=!tem;$('cBio').hidden=!tem||!!cfg.cred||!window.PublicKeyCredential}
function abrirCfg(){$('cEsc').checked=!!cfg.escuro;aplicaTema();offSt();$('cPinMsg').textContent='';pinUI();$('cRsOk').hidden=true;$('cIns').hidden=!instEv;$('dCfg').showModal()}
$('cEsc').onchange=e=>{cfg.escuro=e.target.checked;saveCfg();aplicaTema()};
$('fPin').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,a=fv(f,'a').value,b=fv(f,'b').value;
  if(!/^\d{4,8}$/.test(a)){$('cPinMsg').textContent='Use de 4 a 8 números.';return}if(a!==b){$('cPinMsg').textContent='As duas senhas não batem.';return}
  try{const salt=crypto.getRandomValues(new Uint8Array(16));cfg.pin={salt:b64(salt),hash:await hashPin(a,salt)};delete cfg.cred;saveCfg();f.reset();$('cPinMsg').textContent='Senha salva. Ela vai ser pedida na próxima vez que abrir.';pinUI()}
  catch(_){$('cPinMsg').textContent='Este navegador não deixou salvar a senha aqui.'}});
$('cPinOff').onclick=()=>{delete cfg.pin;delete cfg.cred;saveCfg();$('cPinMsg').textContent='Senha tirada.';pinUI()};
$('cBio').onclick=async()=>{try{const c=await navigator.credentials.create({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),rp:{name:'Minhas finanças'},
    user:{id:crypto.getRandomValues(new Uint8Array(16)),name:'minhas-financas',displayName:'Minhas finanças'},pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],
    authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required'},timeout:60000}});
  cfg.cred=b64(c.rawId);saveCfg();$('cPinMsg').textContent='Digital ou rosto ligado.';pinUI()}
  catch(_){$('cPinMsg').textContent='Não deu para ligar a digital aqui. Na página publicada no seu próprio site deve funcionar.'}};
/* usar sem internet: guarda o site no aparelho e mostra se está conectado */
const offSt=()=>{const e=$('offSt');if(!e)return;const ok=localStorage.getItem('mf-off')==='1';e.textContent=(navigator.onLine?'🟢 Com internet: tudo é salvo na nuvem na hora.':'🟠 Sem internet agora: suas mudanças ficam neste aparelho e sobem sozinhas quando a internet voltar.')+(ok?' O site já está guardado para abrir sem internet.':'')};
window.mfOff=offSt;addEventListener('online',offSt);addEventListener('offline',offSt);
$('offBx').onclick=async()=>{const b=$('offBx');b.disabled=true;try{if(!('serviceWorker' in navigator)||!('caches' in window))throw 0;await navigator.serviceWorker.ready;
  const ks=await caches.keys(),c=await caches.open(ks.find(k=>k.startsWith('minhas-financas-'))||'minhas-financas-v'+VER);
  await c.addAll(['./','index.html',`style.css?v=${VER}`,`app.js?v=${VER}`,'icones.js?v=1','emojis.js?v=1','nuvem.js','firebase-config.js','manifest.webmanifest','icon.svg','icon-192.png']);
  localStorage.setItem('mf-off','1');toast('Pronto! O site já abre sem internet.',false,2500)}catch(e){toast(navigator.onLine?'Não deu para guardar agora. Tente de novo.':'Conecte à internet uma vez para guardar o site.',false)}b.disabled=false;offSt()};
$('cBk').onclick=()=>{baixar(`minhas-financas-backup-${hoje()}.json`,JSON.stringify({app:'minhas-financas',v:3,data:st}),'application/json','Cópia salva')};
let rsDados=null;
/* backup vindo de arquivo: troca < > " por sinais parecidos e ignora chaves perigosas, para um arquivo montado não virar código na página */
const limpaBk=v=>Array.isArray(v)?v.map(limpaBk):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).filter(([k])=>!['__proto__','constructor','prototype'].includes(k)).map(([k,x])=>[limpaBk(k),limpaBk(x)])):typeof v==='string'?v.replace(/[<>"]/g,c=>({'<':'‹','>':'›','"':'”'}[c])):v;
$('cRs').onchange=async e=>{const fl=e.target.files[0];e.target.value='';if(!fl)return;
  try{const j=limpaBk(JSON.parse(await fl.text())),d=j&&j.app==='minhas-financas'?j.data:j;if(!d||!Array.isArray(d.perfis)||!d.perfis.length)throw 0;
    rsDados=d;const p=d.perfis[0];$('cRsTxt').textContent=`Cópia com ${(p.cats||[]).length} títulos e ${(p.devs||[]).length} devedores. Isso troca os dados de agora.`;$('cRsOk').hidden=false}
  catch(_){toast('Esse arquivo não é uma cópia da página',false)}};
$('cRsSim').onclick=()=>{if(!rsDados)return;const eu=rsDados.perfis[0];
  for(const k of ['cats','devs','recs','rendas','prevs','metas'])eu[k]=eu[k]||[];st={perfis:[eu],sel:eu.id};rsDados=null;save();$('cRsOk').hidden=true;$('dCfg').close();render();toast('Backup restaurado',true)};
$('cRsNao').onclick=()=>{rsDados=null;$('cRsOk').hidden=true};
$('xCfg').onclick=()=>$('dCfg').close();
addEventListener('beforeinstallprompt',e=>{e.preventDefault();instEv=e;$('cIns').hidden=false;if(!$('instB').hidden)$('instBD').textContent=instDesc()});
$('cIns').onclick=async()=>{if(!instEv)return;instEv.prompt();try{await instEv.userChoice}catch(_){}instEv=null;$('cIns').hidden=true};
const ehApp=()=>!!(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
const ehIOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const ehPC=()=>!ehIOS()&&!/android|mobi/i.test(navigator.userAgent);
const instTit=()=>ehPC()?'Instale no computador':'Coloque na tela do celular';
const instTxt=()=>navInst().P.map((x,k)=>(k+1)+') '+x.t.replace(/^Toque|^Clique/,m=>m.toLowerCase())).join('; ')+'.';
/* botão de baixar o app: aparece para todo mundo que ainda abre pelo navegador; "Agora não" esconde por 3 dias */
const instDesc=()=>instEv?'Abre como um aplicativo, com o ícone da carteira. Depois é só ativar as notificações.':ehIOS()?'No iPhone são 2 toques no Safari. Eu te mostro onde.':'Eu te mostro onde tocar no navegador.';
function ofereceInst(){if(!window.mfContaNova||ehApp()||Date.now()<(cfg.instAte||0))return;const b=$('instB');
  $('instBT').textContent='Baixe o app Minhas finanças';$('instBD').textContent=instDesc();$('instBOk').textContent='📲 Baixar o app';$('instBOk').hidden=false;$('instBNao').textContent='Agora não';b.hidden=false}
window.mfOfereceInst=ofereceInst;window.mfGuiaInst=()=>guiaInst();
/* modo de teste (conta nova) neste aparelho: ?notificacoes=teste liga, ?notificacoes=sair desliga, ou 5 toques no título */
try{const q=new URLSearchParams(location.search),v=q.get('notificacoes');if(v==='teste')localStorage.setItem('mf-notif-teste','1');if(v==='sair')localStorage.removeItem('mf-notif-teste');
  if(v){q.delete('notificacoes');history.replaceState(null,'',location.pathname+(q.toString()?'?'+q:'')+location.hash)}}catch(e){}
{let n=0,t0=0;const h=$('hdTit');if(h)h.addEventListener('click',()=>{const t=Date.now();n=t-t0<2500?n+1:1;t0=t;if(n<5)return;n=0;let on=false;
  try{on=localStorage.getItem('mf-notif-teste')!=='1';on?localStorage.setItem('mf-notif-teste','1'):localStorage.removeItem('mf-notif-teste')}catch(e){}
  toast(on?'Modo conta nova ligado neste aparelho. Recarregando...':'Modo conta nova desligado. Recarregando...',false,2000);setTimeout(()=>location.reload(),1500)})}
$('instBOk').onclick=async()=>{$('instB').hidden=true;if(!instEv){guiaInst();return}instEv.prompt();try{await instEv.userChoice}catch(_){}instEv=null;$('cIns').hidden=true};
$('instBNao').onclick=()=>{$('instB').hidden=true;cfg.instAte=Date.now()+3*864e5;saveCfg()};
addEventListener('appinstalled',()=>{$('instB').hidden=true;instEv=null;$('cIns').hidden=true;toast('Pronto! O Minhas finanças está na tela do celular.')});
try{if('serviceWorker' in navigator&&location.protocol==='https:'){const tinha=!!navigator.serviceWorker.controller;let rec=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(tinha&&!rec){rec=true;location.reload()}});navigator.serviceWorker.register('sw.js').then(r=>r.update()).catch(()=>{})}}catch(e){}

/* tela de senha */
let erros=0,espera=0;
const abreLock=()=>{$('lock').hidden=true;erros=0;$('lockP').value='';$('lockMsg').textContent=''};
if(0&&cfg.pin){$('lock').hidden=false;$('lockBio').hidden=!cfg.cred;setTimeout(()=>$('lockP').focus(),50)}
$('fLock').addEventListener('submit',async e=>{e.preventDefault();if(Date.now()<espera){$('lockMsg').textContent='Espere alguns segundos e tente de novo.';return}
  let ok=false;try{ok=await hashPin($('lockP').value,deB64(cfg.pin.salt))===cfg.pin.hash}catch(_){}
  if(ok)abreLock();else{erros++;$('lockP').value='';if(erros>=5){espera=Date.now()+30000;erros=0;$('lockMsg').textContent='Muitas tentativas. Espere 30 segundos.'}else $('lockMsg').textContent='Senha errada.'}});
$('lockBio').onclick=async()=>{try{await navigator.credentials.get({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),allowCredentials:[{type:'public-key',id:deB64(cfg.cred)}],userVerification:'required',timeout:60000}});abreLock()}
  catch(_){$('lockMsg').textContent='Não deu. Use a senha.'}};

/* botão flutuante: novas opções */
$('fRap').onclick=()=>{fecharFab();rapido()};
$('fDividir').onclick=()=>{fecharFab();dividir()};
$('fBus').onclick=()=>{fecharFab();$('busQ').value='';buscar();$('dBus').showModal();$('busQ').focus()};
$('fUndo').onclick=()=>{fecharFab();desfazer()};
$('fCsv').onclick=()=>{fecharFab();csv()};
$('fCfg').onclick=()=>{fecharFab();abrirCfg()};
$('fIns').onclick=async()=>{fecharFab();if(ehApp()){toast('O app já está na tela inicial.',false);return}
  if(instEv){instEv.prompt();try{await instEv.userChoice}catch(_){}instEv=null;$('cIns').hidden=true;return}
  guiaInst()};
$('fNotif').onclick=()=>{fecharFab();window.mfAtivarNotif&&window.mfAtivarNotif()};
/* guia com setas: primeiro o menu do navegador, depois a opção certa */
/* qual navegador e qual sistema: cada um tem o seu caminho para pôr o app na tela */
function navInst(){const ua=navigator.userAgent,ios=ehIOS(),ipad=/ipad/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),and=/android/i.test(ua);
  const tela='Adicionar à Tela de Início',fim='Depois toque em Adicionar, no canto de cima.';
  const lista=(i,o)=>{const m=['Copiar','Adicionar aos Favoritos',tela,'Imprimir'];return{m:m,i:2,...o}};
  if(/FBAN|FBAV|Instagram|Line\/|WhatsApp|TikTok/i.test(ua))return{n:'este app',P:[{s:'dir',t:'Abra no navegador',d:ios?'Você está dentro de outro app. Toque em Compartilhar ou no ícone do navegador, no canto de cima, e escolha abrir no Safari ou no Chrome. Depois toque de novo em Adicionar app na tela inicial.':'Você está dentro de outro app. Toque nos três pontinhos, no canto de cima, e escolha abrir no Chrome. Depois toque de novo em Adicionar app na tela inicial.'}]};
  if(ios){
    if(/CriOS/i.test(ua))return{n:'Chrome no iPhone',P:[{s:'dir',t:'Toque em Compartilhar',d:'É o quadrado com a seta para cima, dentro da barra de endereço, no lado direito. Se a barra estiver embaixo, ele fica lá.'},lista(0,{t:'Toque em "'+tela+'"',d:'Role a lista para baixo se não aparecer. '+fim})]};
    if(/EdgiOS/i.test(ua))return{n:'Edge no iPhone',P:[{s:'dir',t:'Toque em Compartilhar',d:'É o quadrado com a seta para cima, na barra de endereço, no lado direito.'},lista(0,{t:'Toque em "'+tela+'"',d:'Role a lista para baixo se não aparecer. '+fim})]};
    if(/FxiOS/i.test(ua))return{n:'Firefox no iPhone',P:[{s:'dir',t:'Toque em Compartilhar',d:'É o quadrado com a seta para cima, na barra de endereço, no lado direito.'},lista(0,{t:'Toque em "'+tela+'"',d:'Role a lista para baixo se não aparecer. '+fim})]};
    if(/OPiOS|OPT\/|DuckDuckGo|GSA\//i.test(ua))return{n:'este navegador',P:[{s:'dir',t:'Toque em Compartilhar',d:'É o quadrado com a seta para cima, no menu do navegador.'},lista(0,{t:'Toque em "'+tela+'"',d:'Se não aparecer, abra o site no Safari e faça por lá. '+fim})]};
    return{n:ipad?'Safari no iPad':'Safari no iPhone',P:[{s:ipad?'dir':'baixo',t:'Toque em Compartilhar',d:ipad?'É o quadrado com a seta para cima, no canto de cima, à direita.':'É o quadrado com a seta para cima, na barra de baixo do Safari.'},lista(0,{t:'Toque em "'+tela+'"',d:'Role a lista para baixo se não aparecer. Deixe ligado "Abrir como app Web". '+fim})]}}
  if(and){
    if(/SamsungBrowser/i.test(ua))return{n:'Samsung Internet',P:[{s:'baixodir',t:'Toque no menu ☰',d:'As três linhas no canto de baixo, à direita.'},{t:'Toque em "Adicionar página a"',d:'Fica na lista do menu.',m:['Favoritos','Histórico','Adicionar página a','Configurações'],i:2},{t:'Toque em "Tela inicial"',d:'Depois toque em Adicionar.',m:['Favoritos','Acesso rápido','Tela inicial'],i:2}]};
    if(/EdgA/i.test(ua))return{n:'Edge no Android',P:[{s:'baixo',t:'Toque no menu ☰',d:'As três linhas no meio da barra de baixo do Edge.'},{t:'Toque em "Adicionar ao telefone"',d:'Depois toque em Instalar ou Adicionar.',m:['Favoritos','Histórico','Adicionar ao telefone','Configurações'],i:2}]};
    if(/Firefox/i.test(ua))return{n:'Firefox no Android',P:[{s:'dir',t:'Toque nos três pontinhos ⋮',d:'No canto de cima, à direita. Se a barra estiver embaixo, ele fica lá.'},{t:'Toque em "Adicionar à tela inicial"',d:'Em algumas versões o nome é "Adicionar app à tela inicial". Depois toque em Adicionar.',m:['Favoritos','Histórico','Adicionar à tela inicial','Configurações'],i:2}]};
    if(/OPR\//i.test(ua))return{n:'Opera',P:[{s:'dir',t:'Toque nos três pontinhos ⋮',d:'No canto de cima, à direita.'},{t:'Toque em "Tela inicial"',d:'Depois toque em Adicionar.',m:['Favoritos','Histórico','Tela inicial','Configurações'],i:2}]};
    return{n:'Chrome no Android',P:[{s:'dir',t:'Toque nos três pontinhos ⋮',d:'No canto de cima, à direita do Chrome.'},{t:'Toque em "Adicionar à tela inicial"',d:'Em alguns celulares o nome é "Instalar app". Depois toque em Instalar.',m:['Nova guia','Histórico','Adicionar à tela inicial','Configurações'],i:2}]}}
  if(/Edg\//i.test(ua))return{n:'Edge no computador',P:[{s:'dir',t:'Clique nos três pontinhos ···',d:'No canto de cima, à direita do Edge.'},{t:'Clique em Aplicativos',d:'Fica na lista do menu.',m:['Nova guia','Favoritos','Aplicativos','Configurações'],i:2},{t:'Clique em "Instalar este site como um aplicativo"',d:'Depois clique em Instalar.',m:['Exibir aplicativos','Instalar este site como um aplicativo'],i:1}]};
  if(/Firefox/i.test(ua))return{n:'Firefox no computador',P:[{t:'O Firefox não instala sites como app',d:'Abra minhasfinancas.guga-sites.com.br no Chrome ou no Edge e toque de novo em Adicionar app na tela inicial. Os seus dados entram junto quando você fizer login.'}]};
  if(/safari/i.test(ua)&&!/chrome|chromium/i.test(ua))return{n:'Safari no Mac',P:[{s:'esq',t:'Clique em Arquivo',d:'No menu do Safari, no alto da tela.'},{t:'Clique em "Adicionar ao Dock"',d:'Depois clique em Adicionar. O app aparece no Dock.',m:['Nova Janela','Compartilhar','Adicionar ao Dock','Imprimir'],i:2}]};
  return{n:'Chrome no computador',P:[{s:'dir',t:'Clique nos três pontinhos ⋮',d:'No canto de cima, à direita do Chrome. Se aparecer um ícone de instalar no fim da barra de endereço, pode clicar nele direto.'},{t:'Clique em "Transmitir, salvar e compartilhar"',d:'Fica na lista do menu.',m:['Nova guia','Histórico','Transmitir, salvar e compartilhar','Configurações'],i:2},{t:'Clique em "Instalar página como app"',d:'Depois clique em Instalar.',m:['Criar atalho','Instalar página como app'],i:1}]}}
/* vídeo de como instalar no iPhone: coloque aqui o endereço do arquivo (ex.: 'como-instalar.mp4') e ele aparece no passo a passo do iPhone */
const VIDEO_INST='como-instalar.mp4';
function guiaInst(){const N=navInst(),P=N.P;{const v=$('igVid');if(v){const ok=!!VIDEO_INST&&ehIOS();v.hidden=!ok;if(ok&&v.getAttribute('src')!==VIDEO_INST)v.src=VIDEO_INST}}
  const SETA='<svg class="igs" viewBox="0 0 60 40" aria-hidden="true"><path d="M2 20 L24 4 V14 H58 V26 H24 V36 Z" fill="#1e8e3e"/></svg>';
  let n=0;const g=$('instG'),dz=()=>{const x=P[n];g.className=x.s?'ig-'+x.s:'';$('igN').textContent=`${N.n} · passo ${n+1} de ${P.length}`;$('igT').textContent=x.t;$('igD').textContent=x.d;$('igMenu').hidden=!x.m;$('igMenu').innerHTML=x.m?x.m.map((t,i)=>`<div class="${i===x.i?'on':''}">${esc(t)}${i===x.i?SETA:''}</div>`).join(''):'';$('igVolta').textContent=n?'Voltar':'Fechar';$('igVai').textContent=n<P.length-1?'Próximo':'Entendi'};
  $('igVolta').onclick=()=>{if(n){n--;dz()}else g.hidden=true};$('igVai').onclick=()=>{if(n<P.length-1){n++;dz()}else g.hidden=true};
  g.onkeydown=e=>{if(e.key==='Escape')g.hidden=true};dz();g.hidden=false;$('igVai').focus()}

/* primeiro acesso: 10 perguntas com respostas prontas */
const vazioP=p=>!p.rendas.length&&!p.recs.length&&!p.devs.length&&!p.cats.some(c=>c.parc||c.fixa||c.subs.some(sb=>sb.gastos.length));
let ob=null;
const OB_T=['Como você gostaria de ser chamado?','Qual é o seu principal objetivo financeiro?','Com quem você divide as despesas?','Quais são suas contas fixas?','Você tem financiamento ou empréstimo?','Você usa cartão de crédito?','Alguém lhe deve algum valor?','Você já tem uma reserva de emergência?','Quanto você deseja poupar por mês?','Quais são suas fontes de renda?','Tudo certo?'];
const OB_O={obj:['Controlar os gastos','Quitar dívidas','Montar uma reserva','Realizar um sonho','Outro'],div:['Sozinho','Cônjuge','Família','Amigos','Outro'],
 contas:['Financiamento','Apartamento','Gasolina','Luz','Água','Gás','Internet','Plano de celular','Cartão de crédito','Mercado','Consórcio','Empréstimo','Assinaturas/Streaming','Academia','Esporte','Curso','Dentista','Cabelo','Fim de semana / Saídas','Cachorro','Outra','Nenhuma'],
 fin:['Veículo','Imóvel','Empréstimo pessoal','Consignado','Não tenho','Outro'],cart:['Nubank','Inter','Mercado Pago','PicPay','Banco do Brasil','Não uso','Outro'],
 deve:['Sim','Não'],res:['Sim','Não'],poup:['R$ 50','R$ 100','R$ 200','R$ 500','Outro valor'],rendas:['Salário','Comissão','Hora extra','Bico','Vendas','Dinheiro extra','Outro']};
const OB_NADA={fin:'Não tenho',cart:'Não uso',contas:'Nenhuma'};
const obCl=v=>{const d=parseInt(v);return d>=1&&d<=31?d:0};
function abrirOnb(modo){const p=P0();ob={modo,passo:0,novo:modo==='novo',r:{nome:modo==='teste'?'':p.nome,obj:'',div:'',deve:'',res:'',poup:'',contas:{},fin:{},cart:{},rendas:{},devs:[{nome:'',valor:'',parc:false,n:''}]}};desenhaOnb();$('dOnb').showModal()}
const obG=k=>k.split('.').reduce((o,x)=>o==null?o:o[x],ob.r);
function obS(k,v){const ps=k.split('.'),l=ps.pop();let o=ob.r;for(const x of ps){if(o[x]==null)o[x]={};o=o[x]}o[l]=v}
const oF=(rot,k,t='number',ex='')=>t==='number'?`<label>${rot}<input data-p="${esc(k)}" type="text" inputmode="numeric" data-brl="1" autocomplete="off" placeholder="R$ 0,00" value="${esc(obG(k)!=null&&obG(k)!==''?'R$ '+num(obG(k)).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}):'')}"${ex}></label>`:`<label>${rot}<input data-p="${esc(k)}"${t==='text'?'':` type="number" min="${t==='dia'?1:0}"${t==='dia'?' max="31"':t==='int'?' step="1"':' step="0.01"'} inputmode="${t==='dia'||t==='int'?'numeric':'decimal'}"`} value="${esc(obG(k)??'')}"${ex}></label>`;
const oDia=k=>`<div class="row2">${oF('Dia',k+'.dia','dia')}<label>Esse dia é<select data-p="${esc(k)}.tipo"><option value="vence">quando vence</option><option value="paga"${obG(k+'.tipo')==='paga'?' selected':''}>quando eu pago</option></select></label></div>`;
const oParc=k=>`<div class="row2">${oF('Quantas parcelas',k+'.n','int')}${oF('Valor de cada (R$)',k+'.valor')}</div><div class="row2">${oF('Quantas já pagou',k+'.pp','int')}${oF('Dia que vence',k+'.dia','dia')}</div>`;
function oChips(sec,multi){const O=OB_O[sec];return `<div class="chips obq">${O.map(o=>{const on=multi?!!(ob.r[sec][o]&&ob.r[sec][o].sel):ob.r[sec]===o;return `<button type="button" class="${on?'on':''}" data-obc="${sec}" data-v="${esc(o)}" aria-pressed="${on}">${esc(o)}</button>`}).join('')}</div>`}
function oMulti(sec,det,soDet){const it=Object.entries(ob.r[sec]).filter(([o,x])=>x.sel&&o!==OB_NADA[sec]);
  return (soDet?'':oChips(sec,true))+it.map(([o])=>{const k=sec+'.'+o;return `<div class="obx"><div class="obh"><b>${esc(o)}</b>${sec==='contas'?`<button type="button" class="cdadd" data-oda="${esc(k)}" aria-label="Adicionar subtítulo em ${esc(o)}">+</button>`:''}</div>${sec==='contas'?(obG(k+'.ds')||[]).map((d,i)=>`<div class="dlin"><input class="dsub" data-odi="${esc(k)}|${i}" maxlength="40" placeholder="${o==='Financiamento'?'Ex.: Carro':o==='Apartamento'?'Ex.: Condomínio':'Subtítulo'}" value="${esc(d)}"><button type="button" class="cdrm" data-odr="${esc(k)}|${i}" aria-label="Tirar subtítulo">×</button></div>`).join(''):''}${o==='Outro'||o==='Outra'||o==='Outro valor'?oF('Qual?',k+'.nome','text',' placeholder="Escreva o nome"'):''}${det(k,o)}</div>`}).join('')}
const OB_EX={'Empréstimo':'Banco ou pessoa','Financiamento':'Carro','Apartamento':'Condomínio','Gasolina':'Manutenção do carro','Luz':'Conta da casa','Água':'Conta da casa','Gás':'Botijão','Internet':'Internet de casa','Plano de celular':'Linha do celular','Cartão de crédito':'Nubank','Mercado':'Compras do mês','Consórcio':'Moto','Assinaturas/Streaming':'Netflix','Academia':'Mensalidade','Esporte':'Futevôlei','Curso':'Inglês','Dentista':'Aparelho','Cabelo':'Corte','Fim de semana / Saídas':'Lanche','Cachorro':'Ração','Outra':'o que é'};
function oContas(){const sec='contas',O=OB_O[sec];return `<div class="chips obq">${O.map(o=>{const x=ob.r[sec][o],on=!!(x&&x.sel),k=sec+'.'+o;let h=`<button type="button" class="${on?'on':''}" data-obc="${sec}" data-v="${esc(o)}" aria-pressed="${on}"${on?` aria-label="${esc(o)}, toque para desmarcar"`:''}>${esc(o)}${on&&o!==OB_NADA[sec]?'<span class="chx" aria-hidden="true">×</span>':''}</button>`;
  if(on&&o!==OB_NADA[sec]){const ds=obG(k+'.ds')||[],lin=ds.length?ds:[''];
    h+=`<div class="obx obin"><button type="button" class="cdrm obfx" data-ocx="${esc(o)}" aria-label="Desmarcar ${esc(o)}">×</button>${o==='Outra'?oF('Qual conta?',k+'.nome','text',' placeholder="Escreva o nome"'):''}<div class="obh"><span>Subtítulo (opcional)</span><button type="button" class="cdadd" data-oda="${esc(k)}" aria-label="Adicionar outro subtítulo em ${esc(o)}">+</button></div>${lin.map((d,i)=>`<div class="dlin"><input class="dsub" data-odi="${esc(k)}|${i}" maxlength="40" placeholder="Ex.: ${esc(OB_EX[o]||'o que é')}" value="${esc(d)}"><input class="dval" data-odv="${esc(k)}|${i}" type="text" inputmode="numeric" data-brl="1" autocomplete="off" placeholder="R$ 0,00" value="${esc((obG(k+'.dv')||[])[i]||'')}"><button type="button" class="cdrm" data-odr="${esc(k)}|${i}" aria-label="Tirar subtítulo">×</button></div>`).join('')}${oF('Valor por mês (R$)',k+'.valor')}${oDia(k)}${['Financiamento','Consórcio','Empréstimo','Cartão de crédito'].includes(o)?oF('Parcelas que faltam (se tiver)',k+'.n','int'):''}</div>`}
  return h}).join('')}</div>`}
function oSingle(sec,outro){const v=ob.r[sec];return oChips(sec,false)+(v===outro?`<div class="obx">${oF(sec==='poup'?'Quanto por mês (R$)':'Qual?',sec+'Outro',sec==='poup'?'num':'text')}</div>`:'')}
function obCalc(){const r=ob.r,sel=s=>Object.entries(r[s]).filter(([o,x])=>x.sel&&o!==OB_NADA[s]);
  const rendas=sel('rendas').map(([o,x])=>({id:uid(),nome:(o==='Outro'?(x.nome||'').trim():o)||'Renda',valor:num(x.valor),freq:x.freq||'mensal',dia:obCl(x.dia)||1,dia2:obCl(x.dia2)||15,sem:String(x.sem??5),desde:mesHoje})).filter(x=>x.valor>0||x.freq==='variavel');
  const OBP=['Financiamento','Consórcio','Empréstimo','Cartão de crédito'],cx=sel('contas').map(([o,x])=>({ds:dsObj(x.ds,x.dv),nome:(o==='Outra'?(x.nome||'').trim():o),v:num(x.valor)||dsSoma(dsObj(x.ds,x.dv)),dia:obCl(x.dia),tipo:x.tipo||'vence',n:OBP.includes(o)?parseInt(x.n)||0:0})).filter(c=>c.nome&&c.v>0);
  const contas=cx.filter(c=>!c.n);
  const parcs=sel('fin').map(([o,x])=>({nome:(o==='Outro'?(x.nome||'').trim()||'Financiamento':o==='Empréstimo pessoal'||o==='Consignado'?o:'Financiamento '+o.toLowerCase()),v:num(x.valor),n:parseInt(x.n)||0,pp:parseInt(x.pp)||0,dia:obCl(x.dia)})).filter(c=>c.v>0&&c.n>0);
  const carts=sel('cart').map(([o,x])=>({nome:'Cartão '+((o==='Outro'?(x.nome||'').trim():o)||'de crédito'),fecha:obCl(x.fecha),vence:obCl(x.vence),parc:x.temp?{v:num(x.pv),n:parseInt(x.pn)||0,pp:parseInt(x.pp)||0}:null}));
  for(const c of cx.filter(c=>c.n>0))parcs.push({nome:c.nome,ds:c.ds,v:c.v,n:c.n,pp:0,dia:c.dia});
  for(const c of carts)if(c.parc&&c.parc.v>0&&c.parc.n>0)parcs.push({nome:c.nome+' · parcelado',v:c.parc.v,n:c.parc.n,pp:c.parc.pp,dia:c.vence});
  const devs=r.deve==='Sim'?r.devs.filter(d=>d.nome.trim()&&num(d.valor)>0):[];
  const poup=r.poup==='Outro valor'?num(r.poupOutro):num(r.poup);
  return{rendas,contas,parcs,carts,devs,poup}}
function obResumo(){const c=obCalc(),renda=comMes(mesHoje,()=>c.rendas.reduce((a,r)=>a+rMes(r),0)),ativa=x=>x.pp<x.n,cont=c.contas.reduce((a,x)=>a+x.v,0)+c.parcs.filter(ativa).reduce((a,x)=>a+x.v,0);
  return{renda,contas:cont,n:c.contas.length+c.parcs.filter(ativa).length,poup:c.poup,vr:c.rendas.some(r=>r.freq==='variavel'),carts:c.carts.length,devs:c.devs.reduce((a,d)=>a+num(d.valor),0)}}
function obFreq(){for(const b of $('onbC').querySelectorAll('[data-fq]')){const f=b.querySelector('select[data-p$=".freq"]').value;for(const l of b.querySelectorAll('.obf'))l.hidden=!l.dataset.f.split(' ').includes(f)}}
function desenhaOnb(){$('onbPular').hidden=ob.modo==='novo';$('onbPular').textContent=ob.modo==='teste'?'Fechar':'Pular';const s=ob.passo,C=$('onbC'),r=ob.r,FQ=[['mensal','Todo mês'],['quinzenal','Duas vezes no mês'],['semanal','Toda semana'],['variavel','Sem data certa']];
  const temC=Object.entries(r.contas).some(([o,x])=>x.sel&&o!=='Nenhuma');
  $('onbT').textContent=s===4?'Quanto e quando você paga?':OB_T[s];$('onbDots').innerHTML=OB_T.slice(0,4).map((_,i)=>`<i class="${i===Math.min(s,3)?'on':''}"></i>`).join('');
  $('onbVolta').hidden=s===0;$('onbVai').textContent=s>=3?(ob.modo==='teste'?'Fechar o teste':'Concluir'):'Próximo';
  let h=`<p class="obn">${s<4?`Pergunta ${s+1} de 4`:'Agora os valores'}</p>`;
  if(s===0)h+=`<p>Vamos montar sua página em poucos passos. Dá para mudar tudo depois.</p>${ob.modo==='teste'?'<p><b>Modo teste: nada do que você responder vai ser salvo.</b></p>':''}${oF('Seu nome','nome','text',' placeholder="Ex.: Maria" autocomplete="given-name"')}`;
  if(s===1)h+=oSingle('obj','Outro');
  if(s===2)h+=oSingle('div','Outro');
  if(s===3)h+=`<p>Toque nas contas que você paga todo mês e já coloque o valor de cada uma. Se não tiver, toque em Nenhuma.</p>`+oContas();
  if(s===4)h+=`<p>Coloque o valor e o dia de cada conta.</p>`+oMulti('contas',(k,o)=>oF('Valor por mês (R$)',k+'.valor')+oDia(k)+(['Financiamento','Consórcio','Empréstimo','Cartão de crédito'].includes(o)?oF('Parcelas que faltam (se tiver)',k+'.n','int'):''),true);
  if(s===40)h+=oMulti('fin',k=>oParc(k));
  if(s===5)h+=oMulti('cart',k=>`<div class="row2">${oF('Dia que fecha',k+'.fecha','dia')}${oF('Dia que vence',k+'.vence','dia')}</div><label class="ckb"><input type="checkbox" data-p="${esc(k)}.temp"${obG(k+'.temp')?' checked':''}> Tem algo parcelado nele?</label>${obG(k+'.temp')?`<div class="row2">${oF('Quantas parcelas',k+'.pn','int')}${oF('Valor de cada (R$)',k+'.pv')}</div>${oF('Quantas já pagou',k+'.pp','int')}`:''}`);
  if(s===6)h+=oSingle('deve','')+(r.deve==='Sim'?r.devs.map((d,i)=>`<div class="obx"><b>Pessoa ${i+1}</b>${oF('Nome',`devs.${i}.nome`,'text')}${oF('Valor total (R$)',`devs.${i}.valor`)}<label class="ckb"><input type="checkbox" data-p="devs.${i}.parc"${d.parc?' checked':''}> Foi parcelado?</label>${d.parc?oF('Em quantas parcelas',`devs.${i}.n`,'int'):''}${r.devs.length>1?`<button type="button" class="del" data-obdeld="${i}">Tirar esta pessoa</button>`:''}</div>`).join('')+'<button type="button" id="obMaisD">＋ Outra pessoa</button>':'');
  if(s===7)h+=oSingle('res','');
  if(s===8)h+=oSingle('poup','Outro valor');
  if(s===9)h+=`<p>Toque em cada coisa que entra para você.</p>`+oMulti('rendas',k=>`<div data-fq>${oF('Valor (R$)',k+'.valor')}<label>Como recebe<select data-p="${esc(k)}.freq">${FQ.map(([v,t])=>`<option value="${v}"${v===(obG(k+'.freq')||'mensal')?' selected':''}>${t}</option>`).join('')}</select></label><label class="obf" data-f="mensal quinzenal">Dia que entra<input data-p="${esc(k)}.dia" type="number" min="1" max="31" inputmode="numeric" value="${esc(obG(k+'.dia')??'')}"></label><label class="obf" data-f="quinzenal">Segundo dia<input data-p="${esc(k)}.dia2" type="number" min="1" max="31" inputmode="numeric" value="${esc(obG(k+'.dia2')??'')}"></label><label class="obf" data-f="semanal">Dia da semana<select data-p="${esc(k)}.sem">${[1,2,3,4,5,6,0].map(d=>`<option value="${d}"${String(d)===String(obG(k+'.sem')??5)?' selected':''}>${SEM[d][0].toUpperCase()+SEM[d].slice(1)}</option>`).join('')}</select></label></div>`);
  if(s===10){const x=obResumo(),sob=x.renda-x.contas,dep=sob-x.poup;h=`<p>${r.nome?esc(r.nome)+', é':'É'} assim que o seu mês fica:</p><div class="pc"><div class="lin"><span>Renda</span><span>${brl(x.renda)}</span></div><div class="lin"><span>Contas fixas e parcelas (${x.n})</span><span>${brl(x.contas)}</span></div><div class="lin f ${sob<0?'up':'down'}"><span>${sob<0?'Vai faltar':'Sobra'}</span><span>${brl(Math.abs(sob))}</span></div>${x.poup?`<div class="lin"><span>Para poupar</span><span>${brl(x.poup)}</span></div><div class="lin f ${dep<0?'up':'down'}"><span>${dep<0?'Depois de poupar, falta':'Depois de poupar, sobra'}</span><span>${brl(Math.abs(dep))}</span></div>`:''}</div>${x.carts?`<p><small>A fatura do cartão entra quando você lançar as compras.</small></p>`:''}${x.devs?`<p><small>Te devem ${brl(x.devs)}. Isso fica em Devedores.</small></p>`:''}${x.vr?'<p><small>Rendas sem data certa ficam fora dessa conta. Lance cada vez que entrar.</small></p>':''}${ob.modo==='teste'?'<p><b>É só um teste: nada vai ser salvo.</b></p>':ob.modo==='refazer'?'<p><small>Seus dados de agora continuam. As respostas só somam ou atualizam o que tem o mesmo nome.</small></p>':''}`}
  C.innerHTML=h;obFreq()}
function fimOnb(){if(ob.modo==='teste'){$('dOnb').close();toast('Teste terminado. Nada foi salvo.',false);return}
  const p=P0(),c=obCalc(),r=ob.r;if(r.nome.trim())p.nome=r.nome.trim();
  if(r.obj)p.objetivo=r.obj==='Outro'?(r.objOutro||'').trim():r.obj;if(r.div)p.divide=r.div==='Outro'?(r.divOutro||'').trim():r.div;
  if(r.res)p.temReserva=r.res==='Sim';if(c.poup)p.poupar=c.poup;
  if(ob.novo)p.cats=p.cats.filter(x=>x.parc||x.fixa||x.cart||x.subs.some(sb=>sb.gastos.length));
  for(const x of c.rendas){const y=p.rendas.find(z=>z.nome.trim().toLowerCase()===x.nome.toLowerCase());if(y)Object.assign(y,{...x,id:y.id,desde:y.desde});else p.rendas.push(x)}
  const acha=n=>p.cats.find(x=>!x.parc&&!x.cart&&x.nome.trim().toLowerCase()===n.toLowerCase());
  for(const x of c.contas){let k=acha(x.nome);if(!k){k=novaCat(x.nome,[]);p.cats.push(k)}if(!k.fixa)fxIni(k);k.fixa=x.v;k.venc=x.dia;k.diaTipo=x.tipo;if(x.ds&&x.ds.length)setDl(k,[...dvl(k),...x.ds])}
  for(const x of c.parcs){const k=novaCat(x.nome,[]);k.parc={n:x.n,valor:x.v,dia:x.dia||1,inicio:addM(mesHoje,-Math.min(x.pp,x.n)),pg:{}};if(x.ds&&x.ds.length)setDl(k,x.ds);p.cats.push(k)}
  for(const x of c.carts){if(p.cats.some(y=>y.cart&&y.nome.toLowerCase()===x.nome.toLowerCase()))continue;const k=novaCat(x.nome,['Fatura']);k.cart={fecha:x.fecha||1,vence:x.vence||10};p.cats.push(k)}
  for(const d of c.devs){const n=parseInt(d.n)||0,v=num(d.valor);p.devs.unshift({id:uid(),nome:d.nome.trim(),valor:v,desc:d.parc&&n>1?`Parcelado em ${n}x de ${brl(v/n)}`:'',tel:'',data:hoje(),pago:false})}
  cfg.onb=true;saveCfg();save();mesAtual=mesHoje;ano=+mesHoje.slice(0,4);$('dOnb').close();location.hash='#despesas';rota();render();setTimeout(abrirTut,400);
  toast(`Pronto${p.nome&&p.nome!=='Eu'?', '+p.nome:''}! Agora é só lançar suas contas.`,false)}
$('onbVai').onclick=()=>{if(ob.passo>=3){fimOnb();return}ob.passo++;desenhaOnb();$('onbC').scrollTop=0;focaPrim($('onbC'))};
$('onbVolta').onclick=()=>{ob.passo=Math.max(0,ob.passo-1);desenhaOnb()};
$('onbPular').onclick=()=>{if(ob&&ob.modo!=='novo')$('dOnb').close()};
$('dOnb').addEventListener('cancel',e=>{if(ob&&ob.modo==='novo')e.preventDefault()});
$('dOnb').addEventListener('close',()=>{if(ob&&ob.modo==='novo'&&!cfg.onb){cfg.onb=true;saveCfg()}});
const obIn=e=>{const ov=e.target.dataset&&e.target.dataset.odv;if(ov){const[k,i]=ov.split('|');const a=[...(obG(k+'.dv')||[])];a[+i]=e.target.value;obS(k+'.dv',a);return}const od=e.target.dataset&&e.target.dataset.odi;if(od){const[k,i]=od.split('|');const a=[...(obG(k+'.ds')||[])];a[+i]=e.target.value;obS(k+'.ds',a);return}const k=e.target.dataset.p;if(!k)return;obS(k,e.target.type==='checkbox'?e.target.checked:e.target.value);
  if(e.type==='change'&&(e.target.type==='checkbox'))desenhaOnb();else if(/\.freq$/.test(k))obFreq()};
$('onbC').addEventListener('input',obIn);$('onbC').addEventListener('change',obIn);
$('onbC').addEventListener('click',e=>{
  const oa=e.target.closest('[data-oda]');if(oa){const k=oa.dataset.oda,a0=obG(k+'.ds')||[],a=[...(a0.length?a0:['']),''];obS(k+'.ds',a);desenhaOnb();const ins=$('onbC').querySelectorAll(`[data-odi^="${k}|"]`);if(ins.length)ins[ins.length-1].focus();return}
  const ocx=e.target.closest('[data-ocx]');if(ocx){const x=ob.r.contas[ocx.dataset.ocx];if(x)x.sel=false;desenhaOnb();return}
  const orr=e.target.closest('[data-odr]');if(orr){const[k,i]=orr.dataset.odr.split('|');const a=[...(obG(k+'.ds')||[])];a.splice(+i,1);obS(k+'.ds',a);const b2=[...(obG(k+'.dv')||[])];b2.splice(+i,1);obS(k+'.dv',b2);desenhaOnb();return}const b=e.target.closest('[data-obc]');
  if(b){const sec=b.dataset.obc,v=b.dataset.v;
    if(typeof ob.r[sec]==='object'){const it=ob.r[sec][v]||(ob.r[sec][v]={});it.sel=!it.sel;
      if(OB_NADA[sec]){if(v===OB_NADA[sec]&&it.sel){for(const o in ob.r[sec])if(o!==v)ob.r[sec][o].sel=false}else if(it.sel&&ob.r[sec][OB_NADA[sec]])ob.r[sec][OB_NADA[sec]].sel=false}}
    else ob.r[sec]=ob.r[sec]===v?'':v;
    desenhaOnb();const f=[...$('onbC').querySelectorAll('.obx')].pop();if(f&&(typeof ob.r[sec]!=='object'||ob.r[sec][v]?.sel)){const i=f.querySelector('input');if(i)setTimeout(()=>i.focus(),30)}return}
  if(e.target.id==='obMaisD'){ob.r.devs.push({nome:'',valor:'',parc:false,n:''});desenhaOnb();return}
  const dd=e.target.dataset.obdeld;if(dd!=null){ob.r.devs.splice(+dd,1);desenhaOnb()}});
$('cRefaz').onclick=()=>{$('dCfg').close();abrirTut(true)};
$('cTeste').onclick=()=>{$('dCfg').close();abrirOnb('teste')};
const TD_CARD='<div class="tacts"><span class="nx">Próximo mês</span><span class="ap">Excluir</span></div><div class="tcard"><span class="tnm">Aluguel</span><span class="tv">R$ 1.200,00</span></div><div class="tdedo" aria-hidden="true">👆</div>';
const TUT=[
 ['Crie uma despesa','Toque em + Nova despesa, escolha a conta, como Luz ou Aluguel, e coloque o valor. Ela já aparece em todos os meses.','g3','<div class="tmais">+</div><div class="tdedo" aria-hidden="true">👆</div>'],
 ['Marque como pago','Toque na bolinha do lado do nome quando pagar. Fica verde e sai do que falta pagar.','g4','<div class="tcard"><span class="tbol">✓</span><span class="tnm">Aluguel</span><span class="tv">R$ 1.200,00</span></div><div class="tdedo" aria-hidden="true">👆</div>'],
 ['Arraste pra esquerda','Arraste um título ou subtítulo pra esquerda. Aparece Próximo mês, para jogar o valor pro mês seguinte, e Excluir.','g2',TD_CARD],
 ['Troque de mês','Toque no mês lá em cima para ver as contas dele. As setas mudam o ano.','g6','<div class="tchips"><span>Nov</span><span class="on">Dez</span><span>Jan</span></div><div class="tdedo" aria-hidden="true">👆</div>'],
 ['Editar e parcelados','Toque em ✏️ Editar no título para mudar nome, valor e subtítulos. Lá você também marca se é parcelado.','g5','<div class="tcard tcol"><span class="tnm">Aluguel</span><span class="tbts"><span>✏️ Editar</span><span class="tx">🗑️ Excluir</span></span></div><div class="tdedo" aria-hidden="true">👆</div>'],
 ['Navegue pelas abas','Despesas são suas contas, Devedores quem te deve, Salário o que você recebe e Painel o resumo.','g6','<div class="tabs"><span>💸<i>Despesas</i></span><span>🤝<i>Devedores</i></span><span>💰<i>Salário</i></span><span>📈<i>Painel</i></span></div><div class="tdedo" aria-hidden="true">👆</div>']];
/* tour de boas-vindas: cada parte da primeira tela aparece de uma vez, devagar, com Pular e Prosseguir */
const TOUR=[
 ['.topo','Minhas finanças','O resumo do mês: o que você gasta, o que recebe e o que sobra.'],
 ['nav.abas','As abas','Troque de tela: Despesas, Devedores, Salário e Painel.'],
 ['#perfis','Perfil','Separe contas, como as suas e as da família.'],
 ['#meses','As datas','Toque num mês para ver as contas dele.'],
 ['#qAdd','Nova despesa','Toque aqui para cadastrar uma conta, como luz ou aluguel.'],
 ['.tourex','Exemplo','Assim fica uma conta. Toque na bolinha quando pagar.']];
function abrirTut(forca){const p=P0();if(!p||(p.tutVisto&&!forca)){setTimeout(ofereceInst,600);return}
  if(location.hash&&location.hash!=='#despesas'){location.hash='#despesas'}rota();
  const ex=document.createElement('div');ex.className='card k1 tourex';ex.setAttribute('aria-hidden','true');
  ex.innerHTML='<span class="ct"><span class="ic">🏠</span> Aluguel <span class="tag">exemplo</span></span><span class="sub"><span>Aluguel</span><span>R$ 1.200,00</span></span><span class="sub"><span>Condomínio</span><span>R$ 350,00</span></span><span class="ctot"><span class="n">Total</span><span class="v">R$ 1.550,00</span></span><div class="tf"><span class="tfb">✏️ Editar</span><span class="tfb">🗑️ Excluir</span></div>';
  const cats=$('cats');cats.prepend(ex);
  let i=0,tm=null;const ov=document.createElement('div');ov.id='tour';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');
  ov.innerHTML='<div class="tz" aria-hidden="true"></div><div class="tb" role="document"><p class="tn"></p><h2></h2><p class="td"></p><div class="tbt"><button type="button" class="tpu">Pular</button><button type="button" class="pri tpr">Prosseguir</button></div></div>';
  document.body.append(ov);const hz=ov.querySelector('.tz'),bx=ov.querySelector('.tb');
  const alvo=()=>document.querySelector(TOUR[i][0]);
  const poe=()=>{const el=alvo();if(!el)return;const r=el.getBoundingClientRect(),m=6,vh=innerHeight,vw=innerWidth;
    Object.assign(hz.style,{top:(r.top-m)+'px',left:Math.max(4,r.left-m)+'px',width:Math.min(vw-8,r.width+2*m)+'px',height:(r.height+2*m)+'px'});
    const bh=bx.offsetHeight,cabeBaixo=r.bottom+m+12+bh<vh;bx.style.top=(cabeBaixo?r.bottom+m+12:Math.max(8,r.top-m-12-bh))+'px'};
  const mostra=()=>{while(i<TOUR.length&&!(alvo()&&alvo().offsetParent))i++;if(i>=TOUR.length){fim();return}
    const t=TOUR[i];ov.querySelector('.tn').textContent=(i+1)+' de '+TOUR.length;ov.querySelector('h2').textContent=t[1];ov.querySelector('.td').textContent=t[2];
    ov.querySelector('.tpr').textContent=i<TOUR.length-1?'Prosseguir':'Começar';
    ov.classList.remove('vis');document.querySelectorAll('.tour-on').forEach(x=>x.classList.remove('tour-on'));document.body.classList.add('tour-build');TOUR.forEach((t,j)=>document.querySelectorAll(t[0]).forEach(x=>x.classList.toggle('tour-vis',j<=i)));
    const el=alvo();el.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
    clearTimeout(tm);tm=setTimeout(()=>{poe();el.classList.add('tour-on');ov.classList.add('vis');ov.querySelector('.tpr').focus()},420)};
  const fim=()=>{clearTimeout(tm);document.body.classList.remove('tour-build');document.querySelectorAll('.tour-vis').forEach(x=>x.classList.remove('tour-vis'));removeEventListener('resize',poe);removeEventListener('scroll',poe,true);document.querySelectorAll('.tour-on').forEach(x=>x.classList.remove('tour-on'));ov.remove();ex.remove();p.tutVisto=true;save();scrollTo({top:0});setTimeout(ofereceInst,500)};
  ov.querySelector('.tpr').onclick=()=>{i++;if(i>=TOUR.length)fim();else mostra()};ov.querySelector('.tpu').onclick=fim;
  addEventListener('resize',poe);addEventListener('scroll',poe,true);mostra()}
window.mfToast=(m,ms)=>toast(m,false,ms||3500);
window.mfOnbAuto=nm=>{window.mfMonta&&mfMonta();const p=P0();if(p&&nm&&(!p.nome||p.nome==='Eu')){p.nome=String(nm).trim().split(/\s+/).slice(0,2).join(' ');save();render()}
  if(!cfg.onb){cfg.onb=true;saveCfg();setTimeout(abrirTut,$('intro')?2900:300)}else setTimeout(ofereceInst,$('intro')?3200:1200)};
window.mfLimpar=()=>{try{localStorage.removeItem(KEY);localStorage.removeItem('minhas-financas-cfg');localStorage.removeItem('minhas-financas-perfis-guardados')}catch(e){}};

$('newX').onclick=()=>{$('fNew').reset();$('dNew').close()};
$('ajX').onclick=()=>$('dAj').close();
document.querySelectorAll('[data-my]').forEach(sp=>{const id=sp.dataset.my,y0=+mesHoje.slice(0,4);let ys='<option value="">Ano</option>';for(let y=y0-30;y<=y0+40;y++)ys+=`<option>${y}</option>`;
  sp.innerHTML=`<select id="${id}M" aria-label="Mês"><option value="">Mês</option>${MESES.map((m,i)=>`<option value="${String(i+1).padStart(2,'0')}">${m}</option>`).join('')}</select><select id="${id}Y" aria-label="Ano">${ys}</select>`});
const myG=id=>{const m=$(id+'M').value,y=$(id+'Y').value;return m&&y?y+'-'+m:''},myS=(id,v)=>{$(id+'M').value=v?v.slice(5,7):'';$(id+'Y').value=v?v.slice(0,4):''};
const pInfo=(ini,n)=>{if(!ini||!(n>0))return'';const pg=Math.min(n,Math.max(0,difM(ini,mesHoje)));return`Já pagas: ${pg} de ${n} · faltam ${n-pg}`};
function mySync(a,b,nEl,info,quem){const ini=myG(a),fim=myG(b),n=parseInt(nEl.value);
  if(quem==='fim'){if(ini&&fim&&difM(ini,fim)>=0)nEl.value=difM(ini,fim)+1}else if(ini&&n>0)myS(b,addM(ini,n-1));else if(quem==='ini'&&ini&&fim&&difM(ini,fim)>=0)nEl.value=difM(ini,fim)+1;
  if(info)info.textContent=pInfo(myG(a),parseInt(nEl.value))}
const myLiga=(a,b,nEl,info)=>{[a+'M',a+'Y'].forEach(i=>$(i).addEventListener('change',()=>mySync(a,b,nEl,info,'ini')));[b+'M',b+'Y'].forEach(i=>$(i).addEventListener('change',()=>mySync(a,b,nEl,info,'fim')));nEl.addEventListener('input',()=>mySync(a,b,nEl,info,'n'))};
myLiga('qIni','qFim',$('qN'),$('qPInfo'));myLiga('nIni','nFim',$('fNew').querySelector('[name="pn"]'),null);
let sPar=false;const sSetP=v=>{sPar=v;$('sPar').hidden=!v;$('sVl').textContent=v?'Valor da parcela':'Valor por mês (opcional)';if(v&&!myG('sIni'))myS('sIni',mesHoje);document.querySelectorAll('[data-sp]').forEach(b=>b.classList.toggle('on',b.dataset.sp===(v?'1':'0')))};
document.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>{sSetP(b.dataset.sp==='1');if(b.dataset.sp==='0')b.closest('.qpq').hidden=true});
document.querySelectorAll('[data-snm]').forEach(b=>b.onclick=()=>{$('fSub').nome.value=b.dataset.snm;$('sN').focus()});
myLiga('sIni','sFim',$('sN'),$('sPInfo'));
let qPar=false;const qSetP=v=>{qPar=v;$('qParc').hidden=!v;$('qDs').classList.toggle('semv',v);if(v&&!myG('qIni'))myS('qIni',mesHoje);document.querySelectorAll('[data-qp]').forEach(b=>b.classList.toggle('on',b.dataset.qp===(v?'1':'0')));$('qVl').firstChild.textContent=v?'Valor da parcela':'Valor por mês';document.querySelectorAll('[data-qp]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.qp===(v?'1':'0')));{const vr=$('qVr'),pc=$('qParc');if(v){if(vr.parentNode!==pc)pc.insertBefore(vr,pc.querySelector('.qptit').nextSibling)}else if(vr.parentNode===pc)$('qPq').before(vr)}if(v){$('qVr').hidden=false;$('qPq').hidden=false;$('qEsc').hidden=true;$('qSubA').hidden=true}else qModo(qMd)};
let qNao=false;document.querySelectorAll('[data-qp]').forEach(b=>b.onclick=()=>{qNao=b.dataset.qp==='0';qSetP(b.dataset.qp==='1');if(qPar)$('qTp').focus();else $('qPq').hidden=true});
let qEd=null,qMd='';
/* Nova despesa: depois do nome, escolher entre Criar subtítulo ou Valor */
const qModo=m=>{qMd=m;const tem=!!$('qT').value.trim();$('qEsc').hidden=qPar||!(tem||m);$('qSubA').hidden=qPar||m!=='sub';$('qVr').hidden=!qPar&&m!=='val';$('qPq').hidden=$('qVr').hidden||(!qPar&&(qNao||!$('qD').value.trim()));
  document.querySelectorAll('[data-qe]').forEach(b=>{b.classList.toggle('on',b.dataset.qe===m);b.setAttribute('aria-pressed',b.dataset.qe===m)})};
const qLimpa=()=>{qEd=null;qNao=false;['qT','qTv','qV','qD','qN'].forEach(i=>$(i).value='');myS('qIni','');myS('qFim','');$('qPInfo').textContent='';dEd($('qDs'),[]);qSetP(false);qModo('')};$('qDa').onclick=()=>dLin($('qDs')).focus();$('qD').addEventListener('input',()=>{if(!qPar)$('qPq').hidden=qNao||$('qVr').hidden||!$('qD').value.trim()});
$('qT').addEventListener('input',()=>{if(!qMd)qModo('')});
$('qT').addEventListener('keydown',e=>{if(e.key!=='Enter'||e.isComposing)return;e.preventDefault();if(!$('qT').value.trim())return;
  if(qPar){$('qV').focus();return}if(qMd==='sub'){const s=$('qDs').querySelector('.dsub');if(s)s.focus();return}
  if(qMd==='val'){$('qV').focus();return}const b=document.querySelector('[data-qe="val"]');if(b)b.click()});
$('qD').addEventListener('keydown',e=>{if(e.key!=='Enter'||e.isComposing)return;e.preventDefault();$('qD').dispatchEvent(new Event('input',{bubbles:true}));
  if(qPar){$('qN').focus();return}const b=$('qPq').querySelector('[data-qp="1"]');if(b&&!$('qPq').hidden)b.focus();else $('qOk').focus()});
$('qN').addEventListener('keydown',e=>{if(e.key!=='Enter'||e.isComposing)return;e.preventDefault();$('qN').dispatchEvent(new Event('input',{bubbles:true}));$('qOk').focus()});
$('qV').addEventListener('keydown',e=>{if(e.key!=='Enter'||e.isComposing)return;e.preventDefault();const d=$('qD');if(d&&!d.closest('[hidden]')){d.focus();try{d.select()}catch(_){}}});
document.querySelectorAll('[data-qe]').forEach(b=>b.onclick=()=>{const m=b.dataset.qe;if(m===qMd)return;
  if(m==='sub'){$('qV').value='';dEd($('qDs'),[]);qModo('sub');dLin($('qDs')).focus()}
  else{dEd($('qDs'),[]);qModo('val');$('qV').focus()}});
$('qBtn').onclick=()=>{qLimpa();$('qForm').hidden=false;$('qBtn').hidden=true;$('qT').focus()};
const qAbreParc=(nm,pai)=>{qLimpa();$('qForm').hidden=false;$('qBtn').hidden=true;qSetP(true);$('qT').value=nm||'';const tp=[...$('qTp').options].map(o=>o.value).find(t=>(pai||'').toLowerCase().includes(t.toLowerCase()));if(tp)$('qTp').value=tp;$('qForm').scrollIntoView({block:'start',behavior:'smooth'});(nm?$('qN'):$('qT')).focus();toast('Agora coloque as parcelas desse parcelado.',false,2500)};
$('qX').onclick=()=>{$('qForm').hidden=true;$('qBtn').hidden=false;qLimpa()};
/* depois de Adicionar, leva a tela até o título ou subtítulo novo e pisca ele */
const vaiNovo=(id,sn)=>setTimeout(()=>{const c=document.querySelector(`#cats .card[data-c="${id}"]`);if(!c)return;let el=c;if(sn){const k=P()&&P().cats.find(x=>x.id===id),i=k?dvl(k).findIndex(x=>x.n.toLowerCase()===sn.toLowerCase()):-1,r=i>=0&&c.querySelector(`.sw[data-sw="ds"][data-s="${i}"]`);if(r)el=r}
  el.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});el.classList.remove('nvo');void el.offsetWidth;el.classList.add('nvo');setTimeout(()=>el.classList.remove('nvo'),2200)},80);
let qDupOk=false;
$('dupSim').onclick=()=>{qDupOk=true;$('dDup').close();$('qOk').click()};
$('dupNao').onclick=()=>{$('dDup').close();const t=$('qT');t.focus();try{t.select()}catch(_){}};
$('qOk').onclick=()=>{let n=$('qT').value.trim();if(!n&&qPar&&$('qTp').value!=='Outro')n=$('qTp').value;if(!n){toast('Escreva o título.',false);$('qT').focus();return}
  {const p0=P(),ig=c=>c.nome.trim().toLowerCase()===n.toLowerCase();if(!qDupOk&&p0&&p0.cats.some(ig)&&!(qEd&&p0.cats.some(c=>c.id===qEd&&ig(c)))){$('dupD').textContent='Já existe um título chamado "'+n+'". Deseja continuar e criar outro com o mesmo nome?';$('dDup').showModal();$('dupSim').focus();return}qDupOk=false}
  if(qPar){if(todos()){toast('Escolha um perfil primeiro.',false);return}const p=P();if(!p)return;const ini=myG('qIni')||mesHoje,fim=myG('qFim');let qn=parseInt($('qN').value);if(!(qn>0)&&fim&&difM(ini,fim)>=0)qn=difM(ini,fim)+1;const qv=num($('qV').value),dr=parseInt($('qD').value);
    if(!(qn>0)){toast('Coloque o total de parcelas ou o mês e ano em que termina.',false);$('qN').focus();return}if(!(qv>0)){toast('Coloque o valor da parcela.',false);$('qV').focus();return}
    const k=novaCat(n,[]);k.parc={n:qn,valor:qv,dia:dr?Math.min(31,Math.max(1,dr)):1,inicio:ini,pg:{},tipo:$('qTp').value};const sb=dLe($('qDs')).map(x=>({n:x.n.trim(),v:0})).filter(x=>x.n);if(sb.length)setDl(k,sb);
    p.cats.push(k);save();render();qLimpa();$('qForm').hidden=true;$('qBtn').hidden=false;vaiNovo(k.id);toast('Título salvo com sucesso! Está em Parcelados, no Painel.',false,2500);return}
  if(!qMd){toast('Escolha Criar subtítulo ou Valor.',false);const e=$('qEsc');e.classList.remove('shk');void e.offsetWidth;e.classList.add('shk');return}
  if(todos()){toast('Escolha um perfil primeiro.',false);return}const p=P();if(!p)return;
  const own=vpDe($('qDs')),dr=parseInt($('qD').value),sb=dLe($('qDs')).map(x=>Object.assign(x,{n:x.n.trim()})).filter(x=>x.n),v=num($('qV').value)||dsSoma(sb);
  let k=qEd?p.cats.find(c=>c.id===qEd&&!c.parc&&!c.cart&&c.nome.trim().toLowerCase()===n.toLowerCase()):null;if(!k){k=novaCat(n,[]);p.cats.push(k)}if(!k.ic)k.ic=icAuto(n);
  if(v>0){if(!k.fixa)fxIni(k);k.fixa=v;if(dr)k.venc=Math.min(31,Math.max(1,dr));k.diaTipo=k.diaTipo||'vence'}
  if(qEd===k.id){setDl(k,sb)}else if(sb.length){const a=dvl(k);for(const x of sb){const o=a.find(y=>y.n.toLowerCase()===x.n.toLowerCase());if(o){if(x.v>0)o.v=x.v;if(x.p)o.p=x.p}else a.push(x)}setDl(k,a)}if(own>0){k.vp=own;if(!k.fixa)fxIni(k);setDl(k,dvl(k))}else if(qEd===k.id&&k.vp){const ov=k.vp;delete k.vp;if(!dvl(k).length&&k.fixa===ov)delete k.fixa;else setDl(k,dvl(k))}save();render();qLimpa();$('qForm').hidden=true;$('qBtn').hidden=false;vaiNovo(k.id,sb.length?sb[sb.length-1].n:'');toast('Título salvo com sucesso!',false,2000)};
/* perguntas do salário, toda vez que abre a aba */
const SX=['Comissão','Hora extra','Vendas','Bico'];let sq=null;
const PS=()=>P()||P0();const achaR=n=>PS().rendas.find(z=>(z.nome||'').trim().toLowerCase()===n.toLowerCase());
function abrirSal(){const s0=achaR('Salário'),ex={};for(const n of SX){const y=achaR(n);if(y)ex[n]={sel:true,v:y.ni?'':(y.valor||''),ni:!!y.ni}}
  sq={p:0,sal:s0?s0.valor||'':'',nao:false,ex};desSal();$('dSal').showModal();focaPrim($('salC'))}
const rs=v=>v===''||v==null?'':'R$ '+num(v).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const sqSel=()=>SX.filter(n=>sq.ex[n]&&sq.ex[n].sel);
function desSal(){const C=$('salC'),p=sq.p;$('salVolta').hidden=p===0;const ult=p===2||(p===1&&!sqSel().length);$('salVai').textContent=ult?'Pronto':'Próximo';
  $('salN').textContent=`Pergunta ${p+1} de ${p===2||sqSel().length?3:2}`;
  if(p===0){$('salT').textContent='Quanto você recebe de salário por mês?';C.innerHTML=`<p>Coloque o valor que cai na sua conta, já com os descontos. Se não tem salário fixo, deixe vazio e toque em Próximo.</p><label class="lbl salf">Salário (R$)<input id="salV" type="text" inputmode="numeric" data-brl="1" autocomplete="off" value="${esc(rs(sq.sal))}" placeholder="R$ 0,00"></label>`}
  if(p===1){$('salT').textContent='Entra mais algum dinheiro além do salário?';C.innerHTML='<p>Toque em tudo que vale para você. Pode escolher mais de um.</p><div class="salch">'+SX.map(n=>`<button type="button" class="${sq.ex[n]&&sq.ex[n].sel?'on':''}" data-sx="${esc(n)}" aria-pressed="${!!(sq.ex[n]&&sq.ex[n].sel)}">${esc(n)}</button>`).join('')+`<button type="button" class="${sq.nao?'on':''}" data-sx="" aria-pressed="${sq.nao}">Não, só o salário</button></div>`}
  if(p===2){$('salT').textContent='Quanto entra de cada um por mês?';C.innerHTML='<p>Uma média já serve. Se muda muito, toque em Não sei o valor.</p>'+sqSel().map(n=>{const x=sq.ex[n];return `<div class="salni"><label class="lbl salf">${esc(n)} (R$)<input data-sv="${esc(n)}" type="text" inputmode="numeric" data-brl="1" autocomplete="off" placeholder="${x.ni?'Sem valor certo':'R$ 0,00'}" value="${x.ni?'':esc(rs(x.v))}"${x.ni?' disabled':''}></label><button type="button" class="chip${x.ni?' on':''}" data-ni="${esc(n)}">Não sei o valor</button></div>`}).join('')}}
$('salC').addEventListener('input',e=>{if(e.target.id==='salV')sq.sal=e.target.value;const n=e.target.dataset.sv;if(n)sq.ex[n].v=e.target.value});
$('salC').addEventListener('click',e=>{const q=e.target.closest('[data-ni]');if(q){const x=sq.ex[q.dataset.ni];x.ni=!x.ni;if(x.ni)x.v='';desSal();if(!x.ni)focaPrim(q.parentNode);else{const o=[...$('salC').querySelectorAll('input[data-sv]:not([disabled])')].find(i=>!i.value);if(o)o.focus()}return}const b=e.target.closest('[data-sx]');if(!b)return;const n=b.dataset.sx;
  if(!n){sq.nao=!sq.nao;if(sq.nao)for(const k in sq.ex)sq.ex[k].sel=false}else{const x=sq.ex[n]||(sq.ex[n]={v:''});x.sel=!x.sel;if(x.sel)sq.nao=false}desSal()});
$('salVolta').onclick=()=>{sq.p=Math.max(0,sq.p-1);desSal()};
$('salX').onclick=()=>$('dSal').close();
$('salVai').onclick=()=>{if(sq.p===0){sq.p=1;desSal();return}if(sq.p===1&&sqSel().length){sq.p=2;desSal();focaPrim($('salC'));return}
  const pf=PS(),up=(nome,v)=>{const y=achaR(nome);if(y)y.valor=v;else pf.rendas.push({id:uid(),nome,valor:v,freq:'mensal',dia:5,dia2:20,sem:'5',desde:mesAtual})};
  const sv=num(sq.sal);if(sv>0||achaR('Salário'))up('Salário',sv);
  for(const n of SX){const x=sq.ex[n];if(x&&x.sel&&x.ni){up(n,0);const y=achaR(n);if(y)y.ni=true}else if(x&&x.sel&&num(x.v)>0){up(n,num(x.v));const y=achaR(n);if(y)delete y.ni}else if(!(x&&x.sel))pf.rendas=pf.rendas.filter(z=>(z.nome||'').trim().toLowerCase()!==n.toLowerCase())}
  save();render();$('dSal').close();toast('Salário atualizado.',false)};
document.querySelector('nav a[data-s="salario"]').addEventListener('click',()=>setTimeout(()=>{const p=PS();if(!(p&&p.rendas.length))abrirSal()},60));
/* dinheiro sempre em reais enquanto digita */
const fmtBRL=n=>'R$ '+n.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const SEL_BRL='input[type="number"][step="0.01"]:not([name="t"]),#rapV';
function brlEl(i){if(i.dataset.brl)return;i.dataset.brl='1';i.type='text';i.inputMode='numeric';i.removeAttribute('step');i.removeAttribute('min');i.autocomplete='off';if(i.placeholder&&/\d/.test(i.placeholder))i.placeholder='R$ 0,00';if(i.value)i.value=fmtBRL(num(i.value))}
const scanBRL=r=>{for(const i of (r||document).querySelectorAll(SEL_BRL))brlEl(i)};
document.addEventListener('input',e=>{const i=e.target;if(!i.dataset||!i.dataset.brl)return;const d=i.value.replace(/\D/g,'').replace(/^0+/,'');i.value=d?fmtBRL(parseInt(d,10)/100):''},true);
document.addEventListener('focusin',e=>{const i=e.target;if(i.dataset&&i.dataset.brl&&i.value&&!/R\$/.test(i.value))i.value=fmtBRL(num(i.value))});
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1){if(n.matches(SEL_BRL))brlEl(n);else if(n.firstElementChild)scanBRL(n)}}).observe(document.body,{childList:true,subtree:true});scanBRL();
const focaPrim=el=>setTimeout(()=>{const i=el.querySelector('input:not([type=hidden]):not([type=checkbox]),select');if(i)i.focus({preventScroll:true})},40);
$('newDa').onclick=()=>dLin($('newDs')).focus();$('ajDa').onclick=()=>dLin($('ajDs')).focus();
/* Nova despesa: escolher várias de uma vez */
let nq={};const N_OBP=['Financiamento','Consórcio','Empréstimo','Cartão de crédito'],N_O=()=>OB_O.contas.filter(o=>o!=='Nenhuma'&&o!=='Outra');
const nSel=()=>Object.entries(nq).filter(([,x])=>x.sel);
const nR=v=>v===''||v==null?'':'R$ '+num(v).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
function nDraw(){const box=$('nMulti');if(!box)return;box.innerHTML=`<div class="chips obq">${N_O().map(o=>{const x=nq[o],on=!!(x&&x.sel),e=esc(o);let h=`<button type="button" class="${on?'on':''}" data-nc="${e}" aria-pressed="${on}"${on?` aria-label="${e}, toque para desmarcar"`:''}>${e}${on?'<span class="chx" aria-hidden="true">×</span>':''}</button>`;
  if(on){const ds=x.ds&&x.ds.length?x.ds:[''];h+=`<div class="obx obin"><button type="button" class="cdrm obfx" data-nc="${e}" aria-label="Desmarcar ${e}">×</button><b>${e}</b>
    <div class="obh"><span>Subtítulo (opcional)</span><button type="button" class="cdadd" data-nda="${e}" aria-label="Adicionar outro subtítulo em ${e}">+</button></div>${ds.map((d,i)=>`<div class="dlin"><input class="dsub" data-nd="${e}|${i}" maxlength="40" placeholder="Ex.: ${esc(OB_EX[o]||'o que é')}" value="${esc(d)}"><input class="dval" data-ndv="${e}|${i}" type="text" inputmode="numeric" data-brl="1" autocomplete="off" placeholder="R$ 0,00" value="${esc((x.dv||[])[i]||'')}"><button type="button" class="cdrm" data-ndr="${e}|${i}" aria-label="Tirar subtítulo">×</button></div>`).join('')}
    <label>Valor por mês (R$)<input data-nk="${e}|valor" type="text" inputmode="numeric" data-brl="1" autocomplete="off" placeholder="R$ 0,00" value="${esc(nR(x.valor))}"></label>
    <div class="row2"><label>Dia<input data-nk="${e}|dia" type="number" min="1" max="31" inputmode="numeric" value="${esc(x.dia||'')}"></label><label>Esse dia é<select data-nk="${e}|tipo"><option value="vence">quando vence</option><option value="paga"${x.tipo==='paga'?' selected':''}>quando eu pago</option></select></label></div>
    ${N_OBP.includes(o)?`<label>Parcelas que faltam (se tiver)<input data-nk="${e}|n" type="number" min="0" step="1" inputmode="numeric" value="${esc(x.n||'')}"></label>`:''}</div>`}
  return h}).join('')}</div>`}
$('nMulti').addEventListener('click',e=>{const c=e.target.closest('[data-nc]');if(c){const o=c.dataset.nc,x=nq[o]||(nq[o]={});x.sel=!x.sel;nDraw();if(x.sel){const i=$('nMulti').querySelector(`[data-nk="${o}|valor"]`);if(i)i.focus({preventScroll:true})}return}
  const a=e.target.closest('[data-nda]');if(a){const x=nq[a.dataset.nda];x.ds=[...(x.ds&&x.ds.length?x.ds:['']),''];nDraw();const l=$('nMulti').querySelectorAll(`[data-nd^="${a.dataset.nda}|"]`);if(l.length)l[l.length-1].focus();return}
  const d=e.target.closest('[data-ndr]');if(d){const[o,i]=d.dataset.ndr.split('|');const x=nq[o];x.ds=[...(x.ds||[])];x.ds.splice(+i,1);x.dv=[...(x.dv||[])];x.dv.splice(+i,1);nDraw()}});
const nIn=e=>{const t=e.target;if(t.dataset.nd){const[o,i]=t.dataset.nd.split('|');const x=nq[o];x.ds=[...(x.ds&&x.ds.length?x.ds:[''])];x.ds[+i]=t.value;return}if(t.dataset.ndv){const[o,i]=t.dataset.ndv.split('|');const x=nq[o];x.dv=[...(x.dv||[])];x.dv[+i]=t.value;return}if(t.dataset.nk){const[o,k]=t.dataset.nk.split('|');nq[o][k]=t.value}};
$('nMulti').addEventListener('input',nIn);$('nMulti').addEventListener('change',nIn);
nDraw();

/* sugestão de ícone enquanto digita título ou subtítulo: Enter ou toque aceita */
{let pr=null,alvo=null,em='';const ALV='#qT,#fNew [name="nome"],#fAj [name="nm"],.dsub';
 const ch=document.createElement('button');ch.type='button';ch.className='icsug';ch.hidden=true;document.body.appendChild(ch);
 const carrega=()=>pr||(pr=new Promise(ok=>{if(window.ICB)return ok();const sc=document.createElement('script');sc.src='icones.js?v=1';sc.onload=()=>ok();sc.onerror=()=>{pr=null;ok()};document.head.appendChild(sc)}));
 const temEm=v=>/^\p{Extended_Pictographic}/u.test(v.trim());
 const pos=()=>{if(!alvo||ch.hidden)return;const b=alvo.getBoundingClientRect();ch.style.top=(b.top+b.height/2)+'px';ch.style.left=(b.right-6)+'px'};
 const esconde=()=>{ch.hidden=true;alvo=null};
 const mostra=el=>{const v=el.value;em=v.trim().length>=2&&!temEm(v)&&!(el.dataset.icok===v)?icAuto(v):'';if(!em){if(alvo===el)esconde();return}alvo=el;ch.innerHTML=`<span>${em}</span><small>Enter</small>`;ch.hidden=false;pos()};
 const aceita=()=>{const el=alvo;if(!el||!em)return;if(el.classList.contains('dsub')){el.value=em+' '+el.value.trim();el.dispatchEvent(new Event('input',{bubbles:true}))}
   else{el.dataset.icok=el.value;const f=el.closest('#fAj');if(f){const ic=f.elements.namedItem('ic');if(ic&&!ic.value.trim())ic.value=em}}
   toast('Ícone '+em+' escolhido',false,1200);esconde()};
 document.addEventListener('focusin',e=>{if(e.target.matches&&e.target.matches(ALV))carrega().then(()=>{if(document.activeElement===e.target)mostra(e.target)})});
 document.addEventListener('input',e=>{if(e.target.matches&&e.target.matches(ALV)){if(window.ICB)mostra(e.target);else carrega().then(()=>mostra(e.target))}});
 document.addEventListener('focusout',e=>{if(e.target===alvo)setTimeout(()=>{if(document.activeElement!==alvo)esconde()},150)});
 document.addEventListener('keydown',e=>{if(e.key==='Enter'&&alvo&&e.target===alvo&&!ch.hidden){e.preventDefault();e.stopPropagation();aceita()}},true);
 ch.addEventListener('pointerdown',e=>e.preventDefault());ch.addEventListener('click',aceita);
 addEventListener('scroll',pos,true);addEventListener('resize',pos)}
/* abertura: valores de gastos, salário e sobra contam de 0 até o valor */
window.contaKpis=()=>{['kG','kS','kD'].forEach((id,j)=>{const el=$(id);if(!el)return;const fim=el.textContent,alvoN=num(fim);if(!(Math.abs(alvoN)>0))return;let ult=brl(0);el.textContent=ult;const t0=performance.now()+250+j*90,D=800;
  const f=t=>{if(el.textContent!==ult)return;const k=Math.min(1,Math.max(0,(t-t0)/D)),e=1-Math.pow(1-k,3);ult=k>=1?fim:brl(alvoN*e);el.textContent=ult;if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)})};
/* sai da conta depois de 30 minutos sem mexer; qualquer toque, tecla ou rolagem renova o tempo */
{const LIM=30*60e3,AV=60e3,le=()=>{try{return +localStorage.getItem('mf-ult')||0}catch(e){return 0}};
 let ult=le()||Date.now(),avisou=false;
 const grava=n=>{ult=n;try{localStorage.setItem('mf-ult',n)}catch(e){}};
 const marca=()=>{const n=Date.now();if(n-ult<5000&&!avisou)return;grava(n);if(avisou){avisou=false;toast('Tudo certo, você continua conectado.',false,1800)}};
 ['pointerdown','keydown','touchstart','wheel','scroll','input'].forEach(t=>addEventListener(t,marca,{passive:true,capture:true}));
 window.mfExpirou=()=>{const u=le();return u>0&&Date.now()-u>=LIM};
 window.mfAtivo=()=>{avisou=false;grava(Date.now())};
 const checa=()=>{if(!window.mfSairInativo||!navigator.onLine)return;const p=Date.now()-Math.max(ult,le());
   if(p>=LIM){window.mfSairInativo();return}
   if(p>=LIM-AV&&!avisou){avisou=true;toast('Você vai sair da conta em 1 minuto por falta de uso. Toque na tela para continuar.',false,AV)}};
 setInterval(checa,10000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)checa()})}
/* resumo do topo: Gastos desce até as despesas, Salário abre a aba Salário, Sobra só mostra */
{const ks=document.querySelectorAll('.kpis>div'),vai=i=>{if(i===0){if(location.hash&&location.hash!=='#despesas')location.hash='#despesas';rota();setTimeout(()=>{const el=$('cats');if(el)el.scrollIntoView({block:'start',behavior:'smooth'})},60)}else if(i===1){location.hash='#salario';rota();scrollTo({top:0,behavior:'smooth'})}};
 [0,1].forEach(i=>{const k=ks[i];if(!k)return;k.classList.add('kgo');k.setAttribute('role','button');k.tabIndex=0;k.setAttribute('aria-label',i?'Abrir a aba Salário':'Ver a lista de despesas');k.addEventListener('click',()=>vai(i));k.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();vai(i)}})})}
rota();render();
/* seletor de ícones: todos os emojis do sistema, carregados só quando abre */
{const TOP=['🏠','🏢','🚗','⛽','💡','💧','🔥','📶','📱','🛒','🍔','🍕','☕','💊','🏥','🎓','📚','👕','💇','🐶','🐱','🎮','🎬','✈️','🚌','🏋️','⚽','🎁','💳','💰','💵','🏦','📈','🧾','🔧','🧹','👶','❤️','⛪','🎉'];
let pr=null,ab=0;const P=$('icP');
const carrega=()=>pr||(pr=new Promise((ok,er)=>{const sc=document.createElement('script');sc.src='emojis.js?v=1';sc.onload=()=>ok(window.EMOJIS);sc.onerror=()=>{pr=null;er()};document.head.appendChild(sc)}));
const grade=l=>l.map(e=>`<button type="button" data-ice="${e}">${e}</button>`).join('');
const mostra=()=>{const t=P.querySelector('.icb').value.trim().toLowerCase(),g=P.querySelector('.icg');
  if(t){const r=[];for(const [,l] of window.EMOJIS)for(const [e,n] of l){if(!n.includes(t))continue;const w=n.split(' ');r.push([w.includes(t)?0:w.some(x=>x.startsWith(t))?1:2,r.length,e])}r.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);r.forEach((x,i)=>r[i]=x[2]);g.innerHTML=r.length?grade(r.slice(0,400)):'<p class="icn">Nada encontrado</p>'}
  else g.innerHTML=ab<0?grade(TOP):grade(window.EMOJIS[ab][1].map(x=>x[0]));
  P.querySelectorAll('[data-ict]').forEach(b=>b.classList.toggle('on',+b.dataset.ict===ab))};
$('icAb').onclick=()=>{if(!P.hidden){P.hidden=true;return}P.hidden=false;P.innerHTML='<p class="icn">Carregando ícones...</p>';ab=-1;
  carrega().then(E=>{const ic=['⭐','😀','🧑','🐶','🍔','🚗','⚽','💡','❤️','🏳️'];
    P.innerHTML=`<input class="icb" type="search" placeholder="Buscar ícone (ex.: carro, casa, dinheiro)"><div class="ict"><button type="button" data-ict="-1" title="Mais usados">⭐</button>${E.map((g,i)=>`<button type="button" data-ict="${i}" title="${g[0]}">${ic[i+1]||'•'}</button>`).join('')}</div><div class="icg"></div>`;
    P.querySelector('.icb').oninput=mostra;mostra()}).catch(()=>{P.innerHTML='<p class="icn">Não deu pra carregar os ícones. Confira a internet.</p>'})};
P.addEventListener('click',e=>{const t=e.target.closest('[data-ict]');if(t){ab=+t.dataset.ict;P.querySelector('.icb').value='';mostra();return}
  const b=e.target.closest('[data-ice]');if(b){fv($('fAj'),'ic').value=b.dataset.ice;P.hidden=true}})}

// Campos: só letras ou só números
const SO_L='#qT,input[name=nome],input[name=nm],input[name=desc],input[name=nomes],input.dsub,input.dnew:not(.dnv)',SO_N='input[data-brl],input[inputmode=decimal],#rapV,input[type=number]';
let vTipT;const vMal=(t,msg)=>{t.classList.remove('shk');void t.offsetWidth;t.classList.add('shk');setTimeout(()=>t.classList.remove('shk'),450);
  let d=document.getElementById('vtip');if(!d){d=document.createElement('div');d.id='vtip';d.setAttribute('role','status');document.body.appendChild(d)}
  const r=t.getBoundingClientRect();d.textContent=msg;d.style.left=Math.max(8,Math.min(innerWidth-170,r.left))+'px';d.style.top=(r.bottom+6)+'px';d.hidden=false;clearTimeout(vTipT);vTipT=setTimeout(()=>{d.hidden=true},1600)};
const vErr=(t,d)=>t.matches(SO_N)?(/[A-Za-zÀ-ÿ]/.test(String(d).replace(/R\$/g,''))?'Somente números':''):t.matches(SO_L)?(/\d/.test(d)?'Somente letras':''):'';
document.addEventListener('beforeinput',e=>{const t=e.target;if(!(t instanceof HTMLInputElement))return;const d=e.data??(e.dataTransfer?e.dataTransfer.getData('text'):'');if(!d)return;const m=vErr(t,d);if(m&&e.cancelable){e.preventDefault();vMal(t,m)}},true);
document.addEventListener('input',e=>{const t=e.target;if(!(t instanceof HTMLInputElement)||t.type==='number'||!t.matches(SO_L))return;if(/\d/.test(t.value)){const p=t.selectionStart;t.value=t.value.replace(/\d/g,'');try{t.setSelectionRange(p-1,p-1)}catch(_){}vMal(t,'Somente letras')}},true);

// Organizar a ordem das contas
let orgL=[];const orgDes=()=>{const L=$('orgL');L.innerHTML=orgL.map((c,i)=>`<li class="orgi"><span class="orgn">${i+1}º</span><span class="orgt">${c.ic?esc(c.ic)+' ':''}${esc(c.nome)}</span><button type="button" class="orgb" data-ou="${i}" aria-label="Subir ${esc(c.nome)}"${i===0?' disabled':''}>▲</button><button type="button" class="orgb" data-od="${i}" aria-label="Descer ${esc(c.nome)}"${i===orgL.length-1?' disabled':''}>▼</button></li>`).join('')};
function abrirOrg(){const p=P();if(!p)return;orgL=p.ordem==='manual'?[...p.cats]:ordemV(p.cats);orgDes();$('dOrg').showModal()}
$('orgL').addEventListener('click',e=>{const u=e.target.closest('[data-ou]'),d=e.target.closest('[data-od]');const i=u?+u.dataset.ou:d?+d.dataset.od:-1;if(i<0)return;const j=u?i-1:i+1;if(j<0||j>=orgL.length)return;[orgL[i],orgL[j]]=[orgL[j],orgL[i]];orgDes();const b=$('orgL').querySelector(`[data-${u?'ou':'od'}="${j}"]`);if(b&&!b.disabled)b.focus()});
$('orgOk').onclick=()=>{const p=P();if(!p)return;p.cats=orgL.filter(c=>p.cats.includes(c)).concat(p.cats.filter(c=>!orgL.includes(c)));p.ordem='manual';save();render();$('dOrg').close();toast('Ordem salva.',false,1800)};
$('orgAuto').onclick=()=>{const p=P();if(!p)return;delete p.ordem;save();render();$('dOrg').close();toast('Voltou para a ordem automática.',false,2000)};
$('orgX').onclick=()=>$('dOrg').close();
}
