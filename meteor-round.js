"use strict";
// Deck-local, persistent practice rounds. A pass visits each unfinished word once.
(() => {
  function shuffle(ids, random) {
    const out = ids.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
  const unfinished = item => item.hits < item.target;
  const target = record => (record?.arcade?.difficulty || 0) >= .7 ? 5 : (record?.arcade?.difficulty || 0) >= .35 ? 4 : 3;
  function fresh(record, today) {
    return record?.meteorFresh === true || (record?.meteorFresh === undefined && record?.introducedOn === today && !record?.arcade);
  }
  function valid(state, size) {
    const idOK = id => Number.isInteger(id) && id >= 0 && id < size;
    return !!state && state.version === 1 && Number.isSafeInteger(state.number) && state.number >= 1 &&
      Number.isSafeInteger(state.pass) && state.pass >= 1 && state.items && typeof state.items === 'object' && !Array.isArray(state.items) &&
      Object.entries(state.items).every(([id, item]) => String(Number(id)) === id && idOK(Number(id)) && item &&
        [3,4,5].includes(item.target) && Number.isInteger(item.hits) && item.hits >= 0 && item.hits <= item.target) &&
      Array.isArray(state.pending) && new Set(state.pending).size === state.pending.length && state.pending.every(id => idOK(id) && Object.hasOwn(state.items,id) && unfinished(state.items[id])) &&
      (state.last === null || idOK(state.last));
  }
  function prepare(state, ids, words, records, today, random = Math.random) {
    const pool = [...new Set(ids)];
    const get = id => records[words[id].word];
    if (!valid(state, words.length)) state = {version:1,number:1,pass:1,items:{},pending:[],last:null};
    const allowed = new Set(pool);
    for (const key of Object.keys(state.items)) if (!allowed.has(Number(key))) delete state.items[key];
    state.pending = state.pending.filter(id => allowed.has(id));
    // A completed round starts again only at the next question. New cards join that next round.
    const existing = Object.values(state.items);
    if (existing.length && existing.every(item => !unfinished(item))) {
      state.number = Math.min(Number.MAX_SAFE_INTEGER,state.number + 1);
      state.pass = 1; state.items = {}; state.pending = [];
    }
    const added = pool.filter(id => !Object.hasOwn(state.items,id));
    for (const id of added) state.items[id] = {hits:0,target:target(get(id))};
    // Newly learned cards are moved to the front once, without creating duplicates.
    const freshFirst = list => {
      const recent = list.filter(id => fresh(get(id),today));
      const rest = list.filter(id => !fresh(get(id),today));
      return [...shuffle(recent,random).sort((a,b)=>(get(b)?.introducedAt || 0)-(get(a)?.introducedAt || 0)),...rest];
    };
    if (state.pending.length) {
      state.pending = freshFirst([...state.pending, ...shuffle(added,random)]);
    } else if (pool.length) {
      if (existing.length && existing.some(unfinished)) state.pass = Math.min(Number.MAX_SAFE_INTEGER,state.pass + 1);
      state.pending = freshFirst(shuffle(pool.filter(id => unfinished(state.items[id])),random));
    }
    // Avoid a consecutive duplicate whenever another eligible word is available.
    if (state.pending.length > 1 && state.pending[0] === state.last) {
      const i = state.pending.findIndex(id=>id!==state.last);
      [state.pending[0],state.pending[i]] = [state.pending[i],state.pending[0]];
    }
    return state;
  }
  function answer(state, id, correct) {
    if (state.pending[0] !== id || !state.items[id] || !unfinished(state.items[id])) return false;
    if (correct) state.items[id].hits++;
    state.pending.shift(); state.last = id;
    return true;
  }
  function stats(state) {
    const items = Object.values(state.items);
    return {round:state.number,pass:state.pass,total:items.length,done:items.filter(i=>!unfinished(i)).length};
  }
  globalThis.MeteorRound = {prepare,answer,stats,valid,fresh};
})();
