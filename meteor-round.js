"use strict";
// Persistent, deck-local mastery. Missed dates do not erase mastery automatically:
// due words remain in the queue until reviewed, as in modern spaced-repetition schedulers.
(() => {
  const DAY = 86400000, intervals = [1,1,1,3,7,14,30];
  const dayOf = today => Math.floor(Date.parse(today + 'T00:00:00Z') / DAY);
  const dateOf = day => new Date(day * DAY).toISOString().slice(0,10);
  function shuffle(ids, random = Math.random) {
    const out = ids.slice();
    for (let i=out.length-1;i>0;i--) {const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}
    return out;
  }
  const due = (item,day) => item.hits===3 && Number.isInteger(item.nextReview) && day>=item.nextReview;
  const eligible = (item,day) => item.hits<3 || due(item,day);
  const fresh = (record,today) => record?.meteorFresh === true || (record?.meteorFresh === undefined && record?.introducedOn === today && !record?.arcade);

  function valid(state,size) {
    const idOK = id => Number.isInteger(id)&&id>=0&&id<size;
    if(!state || ![1,2,3].includes(state.version) || !Number.isSafeInteger(state.number)||state.number<1 || !Number.isSafeInteger(state.pass)||state.pass<1 || !state.items || typeof state.items!=='object' || Array.isArray(state.items)) return false;
    const itemsOK=Object.entries(state.items).every(([id,item])=>{
      if(String(Number(id))!==id || !idOK(Number(id)) || !item || !Number.isInteger(item.hits) || item.hits<0) return false;
      if(state.version===1) return [3,4,5].includes(item.target) && item.hits<=item.target;
      if(item.target!==3 || item.hits>3 || !Number.isInteger(item.phase) || item.phase<0 || item.phase>=intervals.length) return false;
      if(state.version===2) return typeof item.advance==='boolean' && (item.hits===0 ? item.nextLoss===null : Number.isInteger(item.nextLoss)&&Math.abs(item.nextLoss)<100000000);
      return item.hits===3 ? Number.isInteger(item.nextReview)&&Math.abs(item.nextReview)<100000000 : item.nextReview===null;
    });
    if(!itemsOK || !Array.isArray(state.pending) || new Set(state.pending).size!==state.pending.length || (state.last!==null&&!idOK(state.last))) return false;
    return state.pending.every(id=>idOK(id)&&Object.hasOwn(state.items,id) && (state.version===3 || (state.version===1 ? state.items[id].hits<state.items[id].target : state.items[id].hits<3)));
  }

  function refresh(state,ids,words,today) {
    const day=dayOf(today), pool=[...new Set(ids)];
    if(!valid(state,words.length)) state={version:3,number:1,pass:1,items:{},pending:[],last:null};
    if(state.version===1){
      for(const [id,old] of Object.entries(state.items)){
        const hits=Math.min(3,old.hits);
        state.items[id]={hits,target:3,phase:0,nextReview:hits===3?day+1:null};
      }
      state.version=3;
    } else if(state.version===2){
      for(const item of Object.values(state.items)){
        item.nextReview=item.hits===3?item.nextLoss:null;
        delete item.nextLoss;
        delete item.advance;
      }
      state.version=3;
    }
    const allowed=new Set(pool);
    for(const id of pool){
      if(!Object.hasOwn(state.items,id)) state.items[id]={hits:0,target:3,phase:0,nextReview:null};
    }
    // Important: inactivity never cascades 3/3 -> 2/3 -> 1/3 -> 0/3.
    // A mastered word simply remains due until the learner actually reviews it.
    state.pending=state.pending.filter(id=>allowed.has(id)&&eligible(state.items[id],day));
    return state;
  }

  function prepare(state,ids,words,records,today,random=Math.random){
    const hadPending=state?.pending?.length>0;
    state=refresh(state,ids,words,today);
    const day=dayOf(today), pool=[...new Set(ids)], pending=new Set(state.pending);
    if(!state.pending.length){
      const available=pool.filter(id=>eligible(state.items[id],day));
      if(available.length&&state.last!==null&&!hadPending) state.pass=Math.min(Number.MAX_SAFE_INTEGER,state.pass+1);
      state.pending=shuffle(available,random);
    } else {
      // Newly introduced items may join the current pass. Previously answered items wait for the next pass.
      const recent=pool.filter(id=>!pending.has(id)&&eligible(state.items[id],day)&&fresh(records[words[id].word],today));
      state.pending.unshift(...shuffle(recent,random));
    }
    const recent=state.pending.filter(id=>fresh(records[words[id].word],today));
    state.pending=[...recent.sort((a,b)=>(records[words[b].word]?.introducedAt||0)-(records[words[a].word]?.introducedAt||0)),...state.pending.filter(id=>!fresh(records[words[id].word],today))];
    if(state.pending.length>1&&state.pending[0]===state.last){const i=state.pending.findIndex(id=>id!==state.last);[state.pending[0],state.pending[i]]=[state.pending[i],state.pending[0]];}
    return state;
  }

  function answer(state,id,correct,today){
    const item=state.items[id], day=dayOf(today);
    if(state.pending[0]!==id || !item || !eligible(item,day)) return false;
    const wasDue=due(item,day);
    if(correct){
      if(wasDue){
        // Successful recall advances the interval. Being late does not erase mastery.
        // If more than two days overdue, hold the current interval instead of extending it.
        if(day-item.nextReview<=2) item.phase=Math.min(intervals.length-1,item.phase+1);
        item.nextReview=day+intervals[item.phase];
      } else {
        item.hits++;
        if(item.hits===3){item.phase=0;item.nextReview=day+intervals[item.phase];}
      }
    } else if(wasDue){
      // A demonstrated lapse costs one mastery point; simply being absent does not.
      item.hits=2;
      item.phase=0;
      item.nextReview=null;
    }
    state.pending.shift();
    state.last=id;
    return true;
  }

  function stats(state,ids=Object.keys(state.items).map(Number),today=new Date().toLocaleDateString('sv-SE')){
    const day=dayOf(today), items=ids.map(id=>state.items[id]).filter(Boolean);
    const mastered=items.filter(i=>i.hits===3).length;
    const dueCount=items.filter(i=>due(i,day)).length;
    const learning=items.length-mastered;
    const done=mastered-dueCount;
    const next=items.filter(i=>i.hits===3&&i.nextReview>day).reduce((min,i)=>Math.min(min,i.nextReview),Infinity);
    return {round:state.number,pass:state.pass,total:items.length,done,mastered,due:dueCount,learning,remaining:dueCount+learning,nextDate:Number.isFinite(next)?dateOf(next):null};
  }

  globalThis.MeteorRound={prepare,refresh,answer,stats,valid,fresh,shuffle,dateOf,dayOf,due,eligible,intervals};
})();

// Word Lab 3.68 UI-only compatibility patch: show one remaining review for a
// mastered word that is due. Do not alter hits, intervals, dates or storage.
(() => {
  if (typeof document === "undefined" || typeof MutationObserver === "undefined") return;
  const round = globalThis.MeteorRound;
  const originalPrepare = round.prepare;
  let currentItem = null;
  round.prepare = function (...args) {
    const state = originalPrepare.apply(this, args);
    currentItem = state.items[state.pending[0]] || null;
    return state;
  };
  function install() {
    const target = document.getElementById("meteor-word-target");
    const progress = document.getElementById("meteor-round-progress");
    if (!target || !progress) return;
    const prefix = "Từ này: 3/3 · ";
    const update = () => {
      if (progress.hidden || !currentItem || !round.due(currentItem, round.dayOf(new Date().toLocaleDateString("sv-SE")))) return;
      const value = target.textContent;
      if (value.startsWith(prefix)) target.textContent = "Từ này: 2/3 (đến hạn) · " + value.slice(prefix.length);
    };
    // The existing renderer writes the label on every game update. A microtask
    // adjusts only this text before paint; answer() still sees the actual 3/3.
    new MutationObserver(update).observe(target, {childList: true, characterData: true, subtree: true});
    update();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", install, {once:true});
  else install();
})();
