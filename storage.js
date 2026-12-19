/* CAMADA DE SALVAMENTO. O resto do app só chama Store.*.
   Para usar Supabase/Firebase depois, troque apenas este arquivo
   (mantendo os mesmos nomes de função, todas assíncronas). */
const Store=(()=>{
  const KEY='organizador:v1';
  const COLS=['habitos','palavras','compras','empregos','cursos','concursos'];
  const uid=()=>crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2,10);
  function read(){
    let d={};
    try{d=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}
    COLS.forEach(c=>{if(!Array.isArray(d[c]))d[c]=[]});
    d.config=d.config||{};
    return d;
  }
  const write=d=>localStorage.setItem(KEY,JSON.stringify(d));
  return{
    async list(c){return read()[c]},
    async put(c,item){
      const d=read();
      item.id=item.id||uid();
      item.atualizadoEm=new Date().toISOString();
      const i=d[c].findIndex(x=>x.id===item.id);
      if(i<0)d[c].push(item);else d[c][i]=item;
      write(d);return item;
    },
    async remove(c,id){const d=read();d[c]=d[c].filter(x=>x.id!==id);write(d)},
    async getConfig(){return read().config},
    async setConfig(parte){const d=read();d.config={...d.config,...parte};write(d)},
    async exportAll(){return read()},
    async importAll(data){
      if(!data||typeof data!=='object'||!COLS.some(c=>Array.isArray(data[c])))
        throw new Error('não parece um backup do Organizador');
      write(data);
      read(); // normaliza campos que faltarem
    }
  };
})();
