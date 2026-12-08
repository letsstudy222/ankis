"use strict";
// Persistent, deck-local mastery. Each local day is represented as a UTC calendar ordinal.
(() => {
  const DAY = 86400000, intervals = [1,1,1,3,7,14,30];
  const dayOf = today => Math.floor(Date.parse(today + 'T00:00:00Z') / DAY);
  const dateOf = day => new Date(day * DAY).toISOString().slice(0,10);
  function shuffle(ids, random = Math.random) {
    const out = ids.slice();
    for (let i=out.length-1;i>0;i--) {const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}
    return out;
  }
  const unfinished = item => item.hits < 3;
  const fresh = (record,today) => record?.meteorFresh === true || (record?.meteorFresh === undefined && record?.introducedOn === today && !record?.arcade);
  function valid(state,size) {
    const idOK = id => Number.isInteger(id)&&id>=0&&id<size;
    return !!state && [1,2].includes(state.version) && Number.isSafeInteger(state.number)&&state.number>=1 && Number.isSafeInteger(state.pass)&&state.pass>=1 && state.items && typeof state.items==='object'&&!Array.isArray(state.items) &&
      Object.entries(state.items).every(([id,item])=>String(Number(id))===id&&idOK(Number(id))&&item&&Number.isInteger(item.hits)&&item.hits>=0&&(state.version===1 ? [3,4,5].includes(item.target)&&item.hits<=item.target : item.target===3&&item.hits<=3&&Number.isInteger(item.phase)&&item.phase>=0&&item.phase<intervals.length&&typeof item.advance==='boolean'&&(item.hits===0?item.nextLoss===null:Number.isInteger(item.nextLoss)&&Math.abs(item.nextLoss)<100000000))) &&
      Array.isArray(state.pending)&&new Set(state.pending).size===state.pending.length&&state.pending.every(id=>idOK(id)&&Object.hasOwn(state.items,id)&&(state.version===1?state.items[id].hits<state.items[id].target:unfinished(state.items[id])))&&(state.last===null||idOK(state.last));
  }
  function decay(item,day) {
    if (!item.hits || day<item.nextLoss) return;
    const losses=Math.min(item.hits,day-item.nextLoss+1);
    // Only a single on-time loss from full mastery qualifies for longer spacing.
    item.advance=item.hits===3&&losses===1;
    if(!item.advance)item.phase=0;
    item.hits-=losses;
    item.nextLoss=item.hits ? day+1 : null;
  }
  function refresh(state,ids,words,today) {
    const day=dayOf(today), pool=[...new Set(ids)];
    if(!valid(state,words.length)) state={version:2,number:1,pass:1,items:{},pending:[],last:null};
    if(state.version===1){
      for(const [id,old] of Object.entries(state.items)){
        const hits=Math.min(3,old.hits);
        state.items[id]={hits,target:3,phase:0,advance:false,nextLoss:hits?day+1:null};
      }
      state.version=2;
    }
    const allowed=new Set(pool);
    // No reset on completion. Old rounds without dated history start decay on migration day.
    for(const id of pool){
      if(!Object.hasOwn(state.items,id))state.items[id]={hits:0,target:3,phase:0,advance:false,nextLoss:null};
      decay(state.items[id],day);
    }
    state.pending=state.pending.filter(id=>allowed.has(id)&&unfinished(state.items[id]));
    return state;
  }
  function prepare(state,ids,words,records,today,random=Math.random){
    const hadPending=state?.pending?.length>0;
    state=refresh(state,ids,words,today);
    const pool=[...new Set(ids)], pending=new Set(state.pending);
    if(!state.pending.length){
      const available=pool.filter(id=>unfinished(state.items[id]));
      if(available.length&&state.last!==null&&!hadPending)state.pass=Math.min(Number.MAX_SAFE_INTEGER,state.pass+1);
      state.pending=shuffle(available,random);
    }else{
      // Newly introduced items may join the current pass. Previously answered ones wait for the next pass.
      const recent=pool.filter(id=>!pending.has(id)&&unfinished(state.items[id])&&fresh(records[words[id].word],today));
      state.pending.unshift(...shuffle(recent,random));
    }
    const recent=state.pending.filter(id=>fresh(records[words[id].word],today));
    state.pending=[...recent.sort((a,b)=>(records[words[b].word]?.introducedAt||0)-(records[words[a].word]?.introducedAt||0)),...state.pending.filter(id=>!fresh(records[words[id].word],today))];
    if(state.pending.length>1&&state.pending[0]===state.last){const i=state.pending.findIndex(id=>id!==state.last);[state.pending[0],state.pending[i]]=[state.pending[i],state.pending[0]];}
    return state;
  }
  function answer(state,id,correct,today){
    const item=state.items[id];
    if(state.pending[0]!==id||!item||!unfinished(item))return false;
    const day=dayOf(today);decay(item,day);
    if(correct){
      item.hits++;
      if(item.hits===3){if(item.advance)item.phase=Math.min(intervals.length-1,item.phase+1);item.advance=false;item.nextLoss=day+intervals[item.phase];}
      else item.nextLoss=day+1;
    }
    state.pending.shift();state.last=id;return true;
  }
  function stats(state,ids=Object.keys(state.items).map(Number)){
    const items=ids.map(id=>state.items[id]).filter(Boolean),done=items.filter(i=>!unfinished(i)),next=done.length?Math.min(...done.map(i=>i.nextLoss)):null;
    return {round:state.number,pass:state.pass,total:items.length,done:done.length,remaining:items.length-done.length,nextDate:next===null?null:dateOf(next)};
  }
  globalThis.MeteorRound={prepare,refresh,answer,stats,valid,fresh,shuffle,dateOf,dayOf};
})();
