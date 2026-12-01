const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
// Execute the actual storage initialization and save functions from vocabulary.js.
const prefix=read('vocabulary.js').split('  // Detect stale tabs')[0];
const key='letsstudy-vocabulary-v1';
let raw=null;
const nodes={};
function load(deck='legacy') {
  const context=vm.createContext({URLSearchParams,location:{search:'?deck='+deck},localStorage:{getItem:k=>raw,setItem:(k,v)=>{assert.equal(k,key);raw=v;}},document:{getElementById:id=>nodes[id]??={}},console});
  context.window=context;
  for(const f of ['vocabulary-data.js','cambridge-vocabulary-data.js','vocabulary-practice.js','vocabulary-library-model.js','guardian-model.js'])vm.runInContext(read(f),context);
  vm.runInContext(prefix+'globalThis.test={database,store,words,legacyWords,units,save,validDatabase,storageBlocked};})();',context);
  return context;
}
const record={stage:1,due:0,attempts:1,learned:true};
let c=load(); const legacyCount=c.test.words.length;
assert.equal(c.test.units.length,25);assert.equal(c.test.units.reduce((n,u)=>n+u.words.length,0),3544);
const coverage=JSON.parse(read("docs/cambridge-coverage.json"));
for(const [i,u] of c.test.units.entries()){
 assert.equal(u.unit,i+1);assert.equal(u.id,`cambridge-${String(i+1).padStart(2,'0')}`);assert.equal(new Set(u.words.map(w=>w.word)).size,u.words.length);
 for(const w of u.words){assert.match(w.word,/^[a-z' -]+$/);assert(w.meaning&&w.context&&w.studyNote&&w.source);}
 assert.equal(u.words.length,coverage[i].total_cards);
 assert.equal(u.words.reduce((n,w)=>n+(w.source.entries?.length||0),0),coverage[i].source_rows);
}
assert.equal(c.test.units.flatMap(u=>u.words).filter(w=>w.ipa).length,3544);
assert.equal(c.test.units.flatMap(u=>u.words).filter(w=>w.ipaSourceKind==='cross-unit-printed-reference').length,89);
assert.equal(c.test.units.flatMap(u=>u.words).filter(w=>!w.ipa).length,0);
assert.equal(c.test.units.flatMap(u=>u.words).filter(w=>w.ipaDraft===true).length,1323);
assert(c.test.units.flatMap(u=>u.words).filter(w=>w.ipaDraft).every(w=>w.word.includes(' ')&&w.ipaNote&&w.ipaFor===w.word&&!w.ipaSourcePage));
assert.equal(c.test.units.flatMap(u=>u.words).filter(w=>w.ipaSourceKind==='editor-reviewed-uk-phrase-draft').length,1197);
assert(c.test.units.slice(0,25).flatMap(u=>u.words).filter(w=>w.ipaDraft).every(w=>!['espeak-assisted-uk-phrase-draft','assembled-uk-phrase-draft'].includes(w.ipaSourceKind)));
const wl=c.test.units.flatMap(u=>u.words).filter(w=>w.source.kind==='wordlist');
assert.equal(wl.length,1260);
assert(wl.every(w=>w.ipa && w.ipaSourceKind));
assert.equal(wl.filter(w=>w.ipaSourceKind==='authored-uk-reference').length,102);
assert(wl.filter(w=>w.ipaSourceKind==='authored-uk-reference').every(w=>!w.ipaSourcePage));
assert.equal(wl.filter(w=>w.ipaFull && w.ipaSourcePage).length,9);
c.test.store.records.mitigate=record;c.test.store.guardian=c.GuardianModel.create();c.test.store.guardian.coins=87;assert(c.test.save());
c=load('cambridge-01');assert.equal(c.test.words[0].word,'upbringing');assert.equal(Object.keys(c.test.store.records).length,0);assert.equal(c.test.store.guardian.coins,87);
c.test.store.records.upbringing=record;c.test.store.lessonIds=[0,1];c.test.store.guardian.coins=93;assert(c.test.save());
let data=JSON.parse(raw);assert.equal(data.records.mitigate.stage,1);assert.equal(data.cambridge['cambridge-01'].records.upbringing.stage,1);assert.equal(data.guardian.coins,93);assert(!('guardian' in data.cambridge['cambridge-01']));assert(c.test.validDatabase(data));
c=load('cambridge-15');assert.equal(Object.keys(c.test.store.records).length,0);assert(c.test.words.some(w=>w.word==='mitigate'));c.test.store.records.mitigate={...record,stage:2};assert(c.test.save());
c=load('legacy');assert.equal(c.test.words.length,legacyCount);assert.equal(c.test.store.records.mitigate.stage,1);assert.equal(c.test.store.guardian.coins,93);
c=load('cambridge-01');assert.equal(c.test.store.records.upbringing.stage,1);assert.equal(c.test.store.lessonIds.length,2);
data=JSON.parse(raw);data.cambridge['cambridge-01'].records.gravity=record;assert(!c.test.validDatabase(data));
data=JSON.parse(raw);data.cambridge['cambridge-01'].lessonIds=[999];assert(!c.test.validDatabase(data));
assert(c.test.validDatabase({version:1,records:{mitigate:record},daily:null}));
// The full root remains intact if another tab changes the save.
const before=raw;raw=JSON.stringify({...JSON.parse(raw),weekGoal:35});assert(!c.test.save());assert.notEqual(raw,before);
console.log(`PASS: 25 units/3544 entries; ${legacyCount} old entries unchanged; scoped records, overlap, lesson resume, shared guardian, backup validation, stale-tab guard.`);

// v3.25: missing grammatical labels repaired in Unit 1–5.
assert(c.test.units.slice(0,5).flatMap(u=>u.words).every(w=>Array.isArray(w.partsOfSpeech)&&w.partsOfSpeech.length));

// v3.26: missing grammatical labels repaired in Unit 6–10.
assert(c.test.units.slice(5,10).flatMap(u=>u.words).every(w=>Array.isArray(w.partsOfSpeech)&&w.partsOfSpeech.length));

// v3.27: missing grammatical labels repaired in Unit 11–15.
assert(c.test.units.slice(10,15).flatMap(u=>u.words).every(w=>Array.isArray(w.partsOfSpeech)&&w.partsOfSpeech.length));

// v3.28: missing grammatical labels repaired in Unit 16–20.
assert(c.test.units.slice(15,20).flatMap(u=>u.words).every(w=>Array.isArray(w.partsOfSpeech)&&w.partsOfSpeech.length));
