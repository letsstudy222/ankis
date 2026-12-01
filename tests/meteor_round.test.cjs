const assert = require('node:assert/strict');
require('../meteor-round.js');
const M = globalThis.MeteorRound;
const words = Array.from({length:8},(_,i)=>({word:`word${i}`}));
const records = Object.fromEntries(words.map(w=>[w.word,{learned:true}]));
records.word2.arcade={difficulty:.45};records.word3.arcade={difficulty:.8};
records.word5.meteorFresh=true;records.word5.introducedAt=100;
records.word6.meteorFresh=true;records.word6.introducedAt=200;
let pool=[0,1,2,3,4,5,6], state;const today='2026-12-01';
let seed=31;const random=()=>((seed=(seed*1664525+1013904223)>>>0)/2**32);
const prep=()=>state=M.prepare(state,pool,words,records,today,random);
const answer=(ok)=>{const id=state.pending[0];assert(M.answer(state,id,ok));records[words[id].word].meteorFresh=false;return id;};
prep();assert.deepEqual(state.pending.slice(0,2),[6,5]);assert.equal(state.items[2].target,4);assert.equal(state.items[3].target,5);
const visited=[];while(state.pending.length){prep();visited.push(answer(state.pending[0]!==3));}
assert.equal(new Set(visited).size,pool.length);assert.equal(state.items[3].hits,0);assert.equal(state.items[5].hits,1);
prep();assert.equal(state.pass,2);assert.notEqual(state.pending[0],visited.at(-1));
// Persist in a deck save, restore in a new session, and introduce a new card mid-round.
const saved=JSON.stringify(state);state=JSON.parse(saved);assert(M.valid(state,words.length));
const oldPending=state.pending.slice();pool.push(7);records.word7.meteorFresh=true;records.word7.introducedAt=300;prep();assert.equal(state.pending[0],7);assert.deepEqual(state.pending.slice(1),oldPending);
assert.equal(answer(true),7);assert.equal(state.items[7].hits,1);
let count=0;while(M.stats(state).done<pool.length && count++<100){prep();const id=state.pending[0];assert(state.items[id].hits<state.items[id].target);answer(true);}
assert.equal(M.stats(state).done,pool.length);assert.equal(state.number,1);assert.equal(state.items[3].hits,5);
prep();assert.equal(state.number,2);assert.equal(state.pass,1);assert.equal(M.stats(state).done,0);assert.equal(state.pending.length,pool.length);assert.notEqual(state.pending[0],state.last);
// Small pools, wrong answers, duplicate answer guard, bad saved state.
let single=M.prepare(null,[0],words,records,today,random);assert(M.answer(single,0,false));assert.equal(single.items[0].hits,0);assert(!M.answer(single,0,true));single=M.prepare(single,[0],words,records,today,random);assert.equal(single.pending[0],0);assert.equal(single.pass,2);
assert(!M.valid({...single,pending:[0,0]},words.length));assert(!M.valid({...single,items:{0:{hits:4,target:3}}},words.length));
// Newly learned word priority even after all old words have completed a round.
const done={version:1,number:3,pass:4,items:{0:{hits:3,target:3}},pending:[],last:0};records.word1.meteorFresh=true;let next=M.prepare(done,[0,1],words,records,today,random);assert.equal(next.number,4);assert.equal(next.pending[0],1);
console.log('PASS: fresh-first, shuffled passes, 3/4/5 mastery, failure, resume, new entries, next round, tiny pool and invalid saves');
