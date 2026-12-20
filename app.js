const SECOES=[
  {id:'disciplina',nome:'Disciplina',sub:'Hábitos e constância',ic:'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z'},
  {id:'vocabulario',nome:'Vocabulário',sub:'Palavras para o Anki',ic:'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5'},
  {id:'compras',nome:'Compras',sub:'O que preciso comprar',ic:'M3 4h2l2 11h11l2-8H6M9 20h.01M17 20h.01'},
  {id:'empregos',nome:'Empregos',sub:'Candidaturas enviadas',ic:'M3 8h18v12H3zM9 8V5h6v3'},
  {id:'cursos',nome:'Cursos',sub:'O que estudei',ic:'M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5'},
  {id:'concursos',nome:'Concursos',sub:'Concursos de interesse',ic:'M8 4h8v3H8zM6 5H5v16h14V5h-1M9 12h6M9 16h6'},
  {id:'ia',nome:'IA',futuro:true,ic:''} // espaço reservado: não aparece nem é construído
];
const estado={editCurso:null,ordem:[],secao:null,habito:null,idioma:'Inglês',ano:new Date().getFullYear()};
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

/* ---------- reordenar itens das listas (arrastar no PC, setas no celular) ---------- */
// Cada item ganha o campo "ordem" (0,1,2...) quando você o move. Itens novos, sem "ordem", vão para o fim.
const ordenar=(itens,padrao)=>itens.slice().sort((a,b)=>{
  const x=a.ordem,y=b.ordem;
  if(x!=null&&y!=null)return x-y;
  if(x!=null)return -1;
  if(y!=null)return 1;
  return padrao?padrao(a,b):0;
});
async function moverItem(itens,col,de,para){
  if(para<0||para>=itens.length||de===para)return;
  const [x]=itens.splice(de,1);itens.splice(para,0,x);
  for(let k=0;k<itens.length;k++)if(itens[k].ordem!==k){itens[k].ordem=k;await Store.put(col,itens[k])}
  render();
}
// "ul" tem um cartão por item, na mesma ordem de "itens"
function ordenavel(ul,itens,col){
  let de=null;
  [...ul.children].forEach((card,i)=>{
    if(!itens[i]||card.classList.contains('campos'))return;
    card.draggable=true;card.classList.add('ordenavel');
    card.addEventListener('mousedown',e=>{card.draggable=!e.target.closest('textarea,input')}); // deixa selecionar texto nos campos
    card.addEventListener('dragstart',e=>{de=i;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain','');card.classList.add('arrastando')});
    card.addEventListener('dragend',()=>{de=null;card.classList.remove('arrastando')});
    card.addEventListener('dragover',e=>{if(de===null)return;e.preventDefault();card.classList.add('alvo')});
    card.addEventListener('dragleave',()=>card.classList.remove('alvo'));
    card.addEventListener('drop',e=>{e.preventDefault();card.classList.remove('alvo');if(de!==null)moverItem(itens,col,de,i)});
    card.append(el('span',{class:'setas'},
      el('button',{'aria-label':'Subir',onclick:()=>moverItem(itens,col,i,i-1)},'▲'),
      el('button',{'aria-label':'Descer',onclick:()=>moverItem(itens,col,i,i+1)},'▼')));
  });
}

/* ---------- telas ---------- */
const titulo=(t,s)=>main.append(el('h1',{},t),el('p',{class:'sub'},s));
async function render(){
  montarNav();
  main.replaceChildren();
  const s=SECOES.find(x=>x.id===estado.secao);
  if(s.id==='disciplina')return viewDisciplina();
  if(s.id==='vocabulario')return viewVocabulario();
  const v={compras:viewCompras,empregos:viewEmpregos,cursos:viewCursos,concursos:viewConcursos}[s.id];
  if(v)return v();
  titulo(s.nome,'Esta seção entra nas próximas versões.');
}

async function viewDisciplina(){
  const hs=await Store.list('habitos');
  const h=hs.find(x=>x.id===estado.habito);
  if(!h){estado.habito=null;return listaHabitos(hs)}
  detalhe(h);
}
function listaHabitos(hs){
  hs=ordenar(hs);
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
    lista.append(el('div',{class:'linha-hab'},el('button',{class:'cartao habito',onclick:()=>{estado.habito=h.id;estado.ano=ano;render()}},
      el('span',{},h.nome),
      el('span',{class:'mini'},`${f} dias em ${ano}, sequência de ${sequencias(h.datas).atual}`))));
  });
  ordenavel(lista,hs,'habitos');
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
  const lista=ordenar(todas.filter(p=>p.idioma===estado.idioma));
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
    await Store.put('palavras',{palavra:p,traducao:tra.value.trim(),idioma:estado.idioma,noAnki:false});await render();focarForm();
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
  ordenavel(ul,lista,'palavras');
  main.append(ul);
}

/* ---------- helpers das listas ---------- */
const dataBR=s=>s?s.split('-').reverse().join('/'):'';
const focarForm=()=>{const i=main.querySelector('.linha-form input');if(i)i.focus()}; // devolve o cursor ao 1º campo
const vazio=t=>el('p',{class:'mini'},t);
function formAdd(campos,rotulo,salvar){
  const ins=campos.map(c=>el('input',{placeholder:c.ph,type:c.type||'text',value:c.val,maxlength:200,'aria-label':c.ph}));
  const go=async()=>{if(!ins[0].value.trim())return;await salvar(ins.map(i=>i.value.trim()));await render();focarForm()};
  ins.forEach(i=>i.addEventListener('keydown',e=>{if(e.key==='Enter')go()}));
  main.append(el('div',{class:'linha-form'},...ins,el('button',{class:'btn primario',onclick:go},rotulo)));
}
function lixeira(msg,col,id){
  const b=el('button',{class:'lixeira','aria-label':'Excluir',title:'Excluir',onclick:async()=>{
    if(confirm(msg)){await Store.remove(col,id);render()}}});
  b.append(icone('M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6'));return b;
}
const caixaQ=(on,rotulo,alterna)=>el('button',{class:'caixa'+(on?' on':''),role:'checkbox','aria-checked':String(on),'aria-label':rotulo,onclick:alterna},on?'✓':'');

/* ---------- Compras ---------- */
async function viewCompras(){
  titulo('Compras','O que preciso comprar');
  formAdd([{ph:'O que comprar'},{ph:'Link (opcional)'}],'Adicionar',v=>Store.put('compras',{texto:v[0],link:v[1],comprado:false}));
  const itens=ordenar(await Store.list('compras')).sort((a,b)=>a.comprado-b.comprado); // comprados descem
  if(!itens.length)main.append(vazio('Nada na lista. Anote o primeiro item acima.'));
  const ul=el('div',{class:'lista'});
  itens.forEach(c=>{
    const corpo=el('div',{class:'cresce'},el('span',{class:'palavra'+(c.comprado?' feita':'')},c.texto));
    if(c.link)corpo.append(el('div',{},el('a',{class:'mini',href:/^https?:\/\//i.test(c.link)?c.link:'https://'+c.link,target:'_blank',rel:'noopener noreferrer'},'Abrir link')));
    ul.append(el('div',{class:'cartao item-lista'},
      caixaQ(c.comprado,'Comprado: '+c.texto,async()=>{c.comprado=!c.comprado;await Store.put('compras',c);render()}),
      corpo,lixeira(`Excluir "${c.texto}"?`,'compras',c.id)));
  });
  ordenavel(ul,itens,'compras');
  main.append(ul);
}

/* ---------- Empregos ---------- */
async function viewEmpregos(){
  titulo('Empregos','Candidaturas enviadas');
  formAdd([{ph:'Nome da vaga'},{ph:'Data da candidatura',type:'date',val:hoje()}],'Adicionar',v=>Store.put('empregos',{vaga:v[0],data:v[1]||hoje()}));
  const itens=ordenar(await Store.list('empregos'),(a,b)=>b.data.localeCompare(a.data));
  if(!itens.length)main.append(vazio('Nenhuma candidatura registrada ainda.'));
  const ul=el('div',{class:'lista'});
  itens.forEach(j=>ul.append(el('div',{class:'cartao item-lista'},
    el('div',{class:'cresce'},el('div',{},j.vaga),el('div',{class:'mini'},'Candidatura em '+dataBR(j.data))),
    lixeira(`Excluir a vaga "${j.vaga}"?`,'empregos',j.id))));
  ordenavel(ul,itens,'empregos');
  main.append(ul);
}

/* ---------- Cursos ---------- */
function formCurso(c){
  const novo=!c.id,campo=(ph,k,t='text')=>el('input',{placeholder:ph,type:t,value:c[k]||'',maxlength:120,'aria-label':ph});
  const nome=campo('Nome do curso','nome'),lugar=campo('Onde é feito','lugar'),cat=campo('Categoria','categoria');
  const desc=el('textarea',{placeholder:'Breve descrição do que aprendi',rows:3,'aria-label':'Descrição'},c.descricao||'');
  const prog=campo('Progresso (%)','progresso','number');prog.min=0;prog.max=100;
  const fim=campo('Data de conclusão (opcional)','conclusao','date');
  return el('div',{class:'cartao campos'},nome,lugar,cat,desc,
    el('label',{class:'mini'},'Progresso (%)',prog),el('label',{class:'mini'},'Data de conclusão (opcional)',fim),
    el('div',{class:'acoes'},
      el('button',{class:'btn primario',onclick:async()=>{
        if(!nome.value.trim())return;
        await Store.put('cursos',{...c,nome:nome.value.trim(),lugar:lugar.value.trim(),categoria:cat.value.trim(),
          descricao:desc.value.trim(),progresso:Math.min(100,Math.max(0,Number(prog.value)||0)),conclusao:fim.value});
        estado.editCurso=null;render()}},novo?'Adicionar curso':'Salvar'),
      el('button',{class:'btn',onclick:()=>{estado.editCurso=null;render()}},'Cancelar')));
}
async function viewCursos(){
  titulo('Cursos','O que estudei');
  if(estado.editCurso==='novo')main.append(formCurso({}));
  else main.append(el('div',{class:'acoes'},el('button',{class:'btn primario',onclick:()=>{estado.editCurso='novo';render()}},'Novo curso')));
  const itens=ordenar(await Store.list('cursos'));
  if(!itens.length&&estado.editCurso!=='novo')main.append(vazio('Nenhum curso registrado ainda.'));
  const ul=el('div',{class:'lista'});
  itens.forEach(c=>{
    if(estado.editCurso===c.id)return ul.append(formCurso(c));
    const ok=c.progresso>=100||!!c.conclusao;
    const sub=[c.lugar,c.categoria].filter(Boolean).join(', ');
    const corpo=el('div',{class:'cresce'},
      el('div',{},c.nome,ok?el('span',{class:'tag'},'Concluído'):null),
      sub?el('div',{class:'mini'},sub):null,
      c.descricao?el('div',{class:'trad'},c.descricao):null);
    const ed=el('button',{class:'link-pq','aria-label':'Editar '+c.nome,onclick:()=>{estado.editCurso=c.id;render()}},'Editar');
    ul.append(el('div',{class:'cartao item-lista'},corpo,ed,lixeira(`Excluir o curso "${c.nome}"?`,'cursos',c.id)));
  });
  ordenavel(ul,itens,'cursos');
  main.append(ul);
}

/* ---------- Concursos ---------- */
async function viewConcursos(){
  titulo('Concursos','Concursos de interesse');
  formAdd([{ph:'Nome do concurso'}],'Adicionar',v=>Store.put('concursos',{nome:v[0],observacao:''}));
  const itens=ordenar(await Store.list('concursos'));
  if(!itens.length)main.append(vazio('Nenhum concurso na lista ainda.'));
  const ul=el('div',{class:'lista'});
  itens.forEach(c=>{
    const aberto=abertas.has(c.id);
    const corpo=el('div',{class:'cresce'},el('button',{class:'palavra','aria-expanded':String(aberto),
      onclick:()=>{aberto?abertas.delete(c.id):abertas.add(c.id);render()}},c.nome));
    if(aberto)corpo.append(el('textarea',{class:'obs',rows:4,placeholder:'Observações',value:null,'aria-label':'Observações de '+c.nome,
      onchange:async e=>{c.observacao=e.target.value;await Store.put('concursos',c)}},c.observacao||''));
    ul.append(el('div',{class:'cartao item-lista'},corpo,lixeira(`Excluir "${c.nome}"?`,'concursos',c.id)));
  });
  ordenavel(ul,itens,'concursos');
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
