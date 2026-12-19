const SECOES=[
  {id:'disciplina',nome:'Disciplina',sub:'Hábitos e constância',ic:'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z'},
  {id:'vocabulario',nome:'Vocabulário',sub:'Palavras para o Anki',ic:'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5'},
  {id:'compras',nome:'Compras',sub:'O que preciso comprar',ic:'M3 4h2l2 11h11l2-8H6M9 20h.01M17 20h.01'},
  {id:'empregos',nome:'Empregos',sub:'Candidaturas enviadas',ic:'M3 8h18v12H3zM9 8V5h6v3'},
  {id:'cursos',nome:'Cursos',sub:'O que estudei',ic:'M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5'},
  {id:'concursos',nome:'Concursos',sub:'Concursos de interesse',ic:'M8 4h8v3H8zM6 5H5v16h14V5h-1M9 12h6M9 16h6'},
  {id:'ia',nome:'IA',futuro:true,ic:''} // espaço reservado: não aparece nem é construído
];
const estado={ordem:[],secao:null,habito:null,idioma:'Inglês',ano:new Date().getFullYear()};
const $=s=>document.querySelector(s);
const main=$('#main'),nav=$('#nav');
const el=(t,a={},...k)=>{
  const e=document.createElement(t);
  for(const[n,v]of Object.entries(a)){
    if(n.startsWith('on'))e.addEventListener(n.slice(2),v);
    else if(n==='class')e.className=v;
    else if(v!==false&&v!=null)e.setAttribute(n,v);
  }
  e.append(...k.filter(x=>x!=null&&x!==false));
  return e;
};
const icone=d=>{const w=el('span');w.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;return w.firstChild};

/* ---------- datas e sequências ---------- */
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const hoje=()=>ymd(new Date());
const diaNum=s=>{const[a,b,c]=s.split('-').map(Number);return Date.UTC(a,b-1,c)/864e5};
function sequencias(datas){
  const nums=[...new Set(datas.map(diaNum))].sort((a,b)=>a-b);
  let maior=0,run=0,prev=null;
  for(const n of nums){run=(prev!==null&&n===prev+1)?run+1:1;maior=Math.max(maior,run);prev=n}
  const set=new Set(nums);let t=diaNum(hoje());
  if(!set.has(t))t--; // se hoje ainda não foi marcado, a sequência conta até ontem
  let atual=0;while(set.has(t)){atual++;t--}
  return{atual,maior};
}

/* ---------- barra lateral ---------- */
function mover(de,para){
  if(para<0||para>=estado.ordem.length||de===para)return;
  const [x]=estado.ordem.splice(de,1);estado.ordem.splice(para,0,x);
  Store.setConfig({ordem:estado.ordem});montarNav();
}
function montarNav(){
  let arrasto=null;
  nav.replaceChildren(...estado.ordem.map((id,i)=>{
    const s=SECOES.find(x=>x.id===id);
    const linha=el('div',{class:'linha',draggable:'true',
      ondragstart:e=>{arrasto=i;e.dataTransfer.effectAllowed='move';linha.classList.add('arrastando')},
      ondragend:()=>linha.classList.remove('arrastando'),
      ondragover:e=>{e.preventDefault();linha.classList.add('alvo')},
      ondragleave:()=>linha.classList.remove('alvo'),
      ondrop:e=>{e.preventDefault();linha.classList.remove('alvo');if(arrasto!==null)mover(arrasto,i)}},
      el('button',{class:'item'+(id===estado.secao?' ativo':''),
        onclick:()=>{estado.secao=id;estado.habito=null;fecharMenu();render()}},
        icone(s.ic),el('span',{},s.nome)),
      el('span',{class:'setas'},
        el('button',{'aria-label':'Subir '+s.nome,onclick:()=>mover(i,i-1)},'▲'),
        el('button',{'aria-label':'Descer '+s.nome,onclick:()=>mover(i,i+1)},'▼')));
    return linha;
  }));
}
const fecharMenu=()=>{$('#sidebar').classList.remove('aberta');$('#overlay').classList.remove('aberta')};
$('#menuBtn').onclick=()=>{$('#sidebar').classList.add('aberta');$('#overlay').classList.add('aberta')};
$('#overlay').onclick=fecharMenu;

/* ---------- telas ---------- */
const titulo=(t,s)=>main.append(el('h1',{},t),el('p',{class:'sub'},s));
async function render(){
  montarNav();
  main.replaceChildren();
  const s=SECOES.find(x=>x.id===estado.secao);
  if(s.id==='disciplina')return viewDisciplina();
  if(s.id==='vocabulario')return viewVocabulario();
  titulo(s.nome,'Esta seção entra nas próximas versões.');
}

async function viewDisciplina(){
  const hs=await Store.list('habitos');
  const h=hs.find(x=>x.id===estado.habito);
  if(!h){estado.habito=null;return listaHabitos(hs)}
  detalhe(h);
}
function listaHabitos(hs){
  titulo('Disciplina','Escolha um hábito para ver o seu ano.');
  const inp=el('input',{placeholder:'Novo hábito, ex.: escrita matinal',maxlength:60,'aria-label':'Nome do novo hábito'});
  const add=async()=>{
    const n=inp.value.trim();if(!n)return;
    const h=await Store.put('habitos',{nome:n,datas:[]});
    estado.habito=h.id;estado.ano=new Date().getFullYear();render();
  };
  inp.addEventListener('keydown',e=>{if(e.key==='Enter')add()});
  main.append(el('div',{class:'linha-form'},inp,el('button',{class:'btn primario',onclick:add},'Criar hábito')));
  if(!hs.length)main.append(el('p',{class:'mini'},'Nenhum hábito ainda. Crie o primeiro no campo acima.'));
  const ano=new Date().getFullYear(),lista=el('div',{class:'lista'});
  hs.forEach(h=>{
    const f=h.datas.filter(d=>d.startsWith(ano+'-')).length;
    lista.append(el('button',{class:'cartao habito',onclick:()=>{estado.habito=h.id;estado.ano=ano;render()}},
      el('span',{},h.nome),
      el('span',{class:'mini'},`${f} dias em ${ano}, sequência de ${sequencias(h.datas).atual}`)));
  });
  main.append(lista);
}
async function alternar(h,s){
  const i=h.datas.indexOf(s);
  if(i<0)h.datas.push(s);else h.datas.splice(i,1);
  h.datas.sort();
  await Store.put('habitos',h);render();
}
function heatmap(h,ano){
  const feitos=new Set(h.datas),hj=hoje(),g=el('div',{class:'heat'});
  const d=new Date(ano,0,1);let primeiro=true;
  while(d.getFullYear()===ano){
    const s=ymd(d),on=feitos.has(s);
    const c=el('button',{class:'dia'+(on?' on':''),title:s.split('-').reverse().join('/'),
      'aria-pressed':String(on),'aria-label':s.split('-').reverse().join('/'),disabled:s>hj,onclick:()=>alternar(h,s)});
    if(primeiro){c.style.gridRowStart=d.getDay()+1;primeiro=false} // alinha o 1º de janeiro ao dia da semana
    g.append(c);d.setDate(d.getDate()+1);
  }
  return g;
}
function detalhe(h){
  const anoAtual=new Date().getFullYear(),hj=hoje(),feito=h.datas.includes(hj);
  main.append(el('button',{class:'btn ghost voltar',onclick:()=>{estado.habito=null;render()}},'◀ Hábitos'));
  titulo(h.nome,'Clique em um dia para marcar ou desmarcar.');
  main.append(el('div',{class:'acoes'},
    el('button',{class:'btn primario',onclick:()=>alternar(h,hj)},feito?'Desmarcar hoje':'Marcar hoje'),
    el('button',{class:'btn',onclick:async()=>{
      const n=prompt('Novo nome do hábito:',h.nome);
      if(n&&n.trim()){h.nome=n.trim();await Store.put('habitos',h);render()}}},'Renomear'),
    el('button',{class:'btn',onclick:async()=>{
      if(confirm(`Excluir "${h.nome}" e todo o histórico? Não dá para desfazer.`)){
        await Store.remove('habitos',h.id);estado.habito=null;render()}}},'Excluir')));
  const {atual,maior}=sequencias(h.datas);
  const noAno=h.datas.filter(d=>d.startsWith(estado.ano+'-')).length;
  const stat=(n,t)=>el('div',{},el('b',{},String(n)),el('span',{},t));
  main.append(el('div',{class:'cartao'},
    el('div',{class:'topo-heat'},
      el('div',{class:'ano'},
        el('button',{class:'btn','aria-label':'Ano anterior',onclick:()=>{estado.ano--;render()}},'◀'),
        el('span',{},String(estado.ano)),
        el('button',{class:'btn','aria-label':'Próximo ano',disabled:estado.ano>=anoAtual?'':false,onclick:()=>{estado.ano++;render()}},'▶'))),
    el('div',{class:'heat-wrap'},heatmap(h,estado.ano)),
    el('div',{class:'resumo'},stat(noAno,`dias feitos em ${estado.ano}`),stat(atual,'sequência atual'),stat(maior,'maior sequência'))));
}


/* ---------- Vocabulário ---------- */
const abertas=new Set(); // palavras com a tradução visível
async function viewVocabulario(){
  const todas=await Store.list('palavras');
  const lista=todas.filter(p=>p.idioma===estado.idioma);
  const noAnki=lista.filter(p=>p.noAnki).length;
  const sel=el('select',{class:'titulo-sel','aria-label':'Idioma do vocabulário',onchange:e=>{
    estado.idioma=e.target.value;Store.setConfig({idioma:estado.idioma});render()}},
    ...['Inglês','Português'].map(i=>el('option',{value:i,selected:i===estado.idioma?'':false},i)));
  main.append(el('h1',{},sel),el('p',{class:'sub'},'Palavras para o Anki'));
  main.append(el('div',{class:'resumo sem-borda'},
    el('div',{},el('b',{},String(noAnki)),el('span',{},'Já no Anki')),
    el('div',{},el('b',{},String(lista.length-noAnki)),el('span',{},'Para colocar'))));
  const pal=el('input',{placeholder:'Palavra',maxlength:80,'aria-label':'Palavra'});
  const tra=el('input',{placeholder:'Tradução',maxlength:120,'aria-label':'Tradução'});
  const add=async()=>{
    const p=pal.value.trim();if(!p)return;
    await Store.put('palavras',{palavra:p,traducao:tra.value.trim(),idioma:estado.idioma,noAnki:false});render();
  };
  [pal,tra].forEach(i=>i.addEventListener('keydown',e=>{if(e.key==='Enter')add()}));
  main.append(el('div',{class:'linha-form'},pal,tra,el('button',{class:'btn primario',onclick:add},'Adicionar')));
  if(!lista.length)main.append(el('p',{class:'mini'},'Nenhuma palavra em '+estado.idioma+' ainda.'));
  const ul=el('div',{class:'lista'});
  lista.forEach(p=>{
    const aberta=abertas.has(p.id);
    const caixa=el('button',{class:'caixa'+(p.noAnki?' on':''),role:'checkbox','aria-checked':String(p.noAnki),
      'aria-label':'Já está no Anki: '+p.palavra,onclick:async()=>{p.noAnki=!p.noAnki;await Store.put('palavras',p);render()}},p.noAnki?'✓':'');
    const texto=el('button',{class:'palavra'+(p.noAnki?' feita':''),'aria-expanded':String(aberta),
      onclick:()=>{aberta?abertas.delete(p.id):abertas.add(p.id);render()}},p.palavra);
    const corpo=el('div',{},texto);
    if(aberta)corpo.append(el('div',{class:'mini trad'},p.traducao||'(sem tradução)',' ',
      el('button',{class:'link-pq',onclick:async()=>{if(confirm(`Excluir "${p.palavra}"?`)){await Store.remove('palavras',p.id);render()}}},'Excluir')));
    ul.append(el('div',{class:'cartao item-lista'},caixa,corpo));
  });
  main.append(ul);
}

/* ---------- backup ---------- */
function mostrarUltimo(cfg){
  $('#ultimo').textContent=cfg.ultimoBackup?'Último backup: '+new Date(cfg.ultimoBackup).toLocaleDateString('pt-BR'):'Nenhum backup feito ainda';
}
$('#exp').onclick=async()=>{
  const dados=await Store.exportAll();
  const a=el('a',{href:URL.createObjectURL(new Blob([JSON.stringify(dados,null,2)],{type:'application/json'})),download:`organizador-backup-${hoje()}.json`});
  document.body.append(a);a.click();a.remove();
  await Store.setConfig({ultimoBackup:new Date().toISOString()});
  mostrarUltimo(await Store.getConfig());
};
$('#imp').onclick=()=>$('#file').click();
$('#file').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  try{
    const d=JSON.parse(await f.text());
    if(!confirm('Importar substitui TODOS os dados atuais deste navegador. Continuar?'))return;
    await Store.importAll(d);estado.habito=null;await iniciar();alert('Backup importado.');
  }catch(err){alert('Não foi possível importar: '+err.message)}
  e.target.value='';
};

/* ---------- início ---------- */
async function iniciar(){
  const cfg=await Store.getConfig(),ids=SECOES.filter(s=>!s.futuro).map(s=>s.id),salva=cfg.ordem||[];
  estado.ordem=[...salva.filter(i=>ids.includes(i)),...ids.filter(i=>!salva.includes(i))];
  estado.secao=estado.ordem[0];estado.idioma=cfg.idioma||'Inglês';
  mostrarUltimo(cfg);render();
}
iniciar();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
