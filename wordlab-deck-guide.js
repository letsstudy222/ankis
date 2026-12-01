/* Pure read-only deck guidance. Does not modify or combine study records. */
(function(root, factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.WordLabDeckGuide=api;})(typeof globalThis==='object'?globalThis:this,()=>{
  const introduced=r=>!!r&&(r.learned===true||(r.learned===undefined&&r.stage>0));
  const fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase().trim();
  function summarize(decks,db,now=Date.now()){
    return decks.map(d=>{
      const scope=d.id==='legacy'?db:db.cambridge?.[d.id],records=scope?.records||{};
      let seen=0,due=0,stable=0,partial=0,oldest=Infinity;
      const pending=new Set(scope?.lessonIds||[]);
      d.words.forEach((w,i)=>{const r=records[w.word];if(introduced(r)){seen++;if(r.stage>=3)stable++;if(r.due<=now){due++;oldest=Math.min(oldest,r.due);}}else if(r?.learningStep>0||pending.has(i))partial++;});
      return {id:d.id,unit:d.unit,title:d.title,total:d.words.length,seen,due,stable,partial,fresh:d.words.length-seen,oldest};
    });
  }
  function recommend(rows,current){
    const active=rows.find(r=>r.id===current);
    const due=rows.filter(r=>r.due>0).sort((a,b)=>a.oldest-b.oldest||b.due-a.due||Number(b.id===current)-Number(a.id===current));
    if(due.length)return {row:due[0],reason:'due'};
    const partial=rows.filter(r=>r.partial>0).sort((a,b)=>Number(b.id===current)-Number(a.id===current)||b.partial-a.partial);
    if(partial.length)return {row:partial[0],reason:'partial'};
    if(active?.fresh&&(active.id!=='legacy'||active.seen>0))return {row:active,reason:'continue'};
    const started=rows.find(r=>r.id!=='legacy'&&r.seen>0&&r.fresh>0);
    if(started)return {row:started,reason:'continue'};
    const next=rows.find(r=>r.id!=='legacy'&&r.fresh>0)||rows.find(r=>r.fresh>0);
    return next?{row:next,reason:'new'}:active?.seen?{row:active,reason:'review'}:null;
  }
  function filter(rows,query='',status='all'){
    const q=fold(query);return rows.filter(r=>{
      const name=fold(`${r.title} ${r.id==='legacy'?'cá nhân personal':`unit ${r.unit} unit ${String(r.unit).padStart(2,'0')}`}`);
      const match=!q||(/^\d+$/.test(q)?Number(q)===r.unit:name.includes(q));
      return match&&(status==='all'||status==='due'&&r.due>0||status==='progress'&&(r.partial>0||r.seen>0&&r.fresh>0)||status==='new'&&r.seen===0&&r.partial===0||status==='complete'&&r.fresh===0);
    });
  }
  return {summarize,recommend,filter};
});
