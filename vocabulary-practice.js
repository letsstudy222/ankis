"use strict";
(() => {
  function shuffle(list, random = Math.random) {
    const result = list.slice();
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  function validMemory(m) {
    return m === undefined || (m && typeof m === "object" &&
      Number.isInteger(m.samples) && m.samples >= 1 && m.samples <= 1e9 &&
      Number.isFinite(m.difficulty) && m.difficulty >= 0 && m.difficulty <= 1 &&
      Number.isFinite(m.meanMs) && m.meanMs >= 0 && m.meanMs <= 3600000);
  }
  // Normalize by phrase length, not equipment or selected countdown speed.
  function observe(record, word, elapsed, errors = 0, failed = false) {
    const ms = clamp(elapsed, 0, 3600000);
    const expected = 1600 + word.length * 180;
    const difficulty = failed ? 1 : clamp((ms / expected - 1) / 3 + Math.min(.65, errors * .22), 0, 1);
    const old = record.arcade;
    record.arcade = {
      samples: Math.min(1e9, (old?.samples || 0) + 1),
      difficulty: old ? old.difficulty * .65 + difficulty * .35 : difficulty,
      meanMs: old ? old.meanMs * .65 + ms * .35 : ms,
    };
    return difficulty;
  }
  // Every familiar word remains eligible; difficult words receive spaced extras.

  function queue(ids, words, records, now = Date.now(), random = Math.random) {
    const buckets = [[], [], []];
    for (const id of ids) {
      const r = records[words[id].word];
      buckets[r.due <= now ? 0 : r.stage === 0 ? 1 : 2].push(id);
    }
    const result = buckets.flatMap((bucket) => shuffle(bucket, random).sort(
      (a, b) => (records[words[b].word].arcade?.difficulty || 0) -
                (records[words[a].word].arcade?.difficulty || 0),
    ));
    if (ids.length < 4) return result;
    for (const id of ids) {
      const difficulty = records[words[id].word].arcade?.difficulty || 0;
      const extra = difficulty >= .7 ? 2 : difficulty >= .35 ? 1 : 0;
      for (let copy = 0; copy < extra; copy++) {
        // Keep at least three distinct other words on both sides of a repeat.
        const rightReady = [];
        const after = new Set();
        let hasNext = false;
        for (let at = result.length; at >= 0; at--) {
          if (at < result.length) {
            if (result[at] === id) { after.clear(); hasNext = true; }
            else after.add(result[at]);
          }
          rightReady[at] = !hasNext || after.size >= 3;
        }
        const before = new Set();
        for (let at = 1; at <= result.length; at++) {
          if (result[at - 1] === id) before.clear();
          else before.add(result[at - 1]);
          if (before.size >= 3 && rightReady[at]) {
            result.splice(at, 0, id);
            break;
          }
        }
      }
    }
    return result;
  }
  function duration(speed, word, record, streak, bonus = 0) {
    const base = { slow: 45000, normal: 35000, fast: 25000 }[speed] || 35000;
    const familiarity = record?.stage > 0 ? 0.96 : 1;
    const pace = Math.max(0.92, 1 - Math.floor(streak / 5) * 0.02);
    return Math.round(
      base * familiarity * pace +
        Math.min(6000, Math.max(0, word.length - 12) * 500) +
        bonus * 1000,
    );
  }
  // Retrieve a missed word after three other distinct words, at most twice per flight.
  function retry(queue, cursor, counts) {
    const id = queue[cursor];
    if ((counts[id] || 0) >= 2) return false;
    const following = queue.slice(cursor + 1).filter((other) => other !== id);
    if (new Set(following).size < 3) return false;
    const existing = queue.indexOf(id, cursor + 1);
    if (existing !== -1 && existing <= cursor + 4) return false;
    if (existing !== -1) queue.splice(existing, 1);
    let at = cursor + 1;
    const distinct = new Set();
    while (at < queue.length && distinct.size < 3) distinct.add(queue[at++]);
    queue.splice(at, 0, id);
    counts[id] = (counts[id] || 0) + 1;
    return true;
  }
  // v3.33: scheduling and practice priority are separate signals. The record keys and
  // existing intervals are unchanged; recall is an optional, backward-compatible field.
  const intervals = [1, 1, 3, 7, 14, 30, 60];
  const isIntroduced = r => !!r && (r.learned === true || (r.learned === undefined && r.stage > 0));
  function validRecall(r) {
    return r === undefined || (!!r && ["correct", "helped"].includes(r.last) && Number.isFinite(r.difficulty) && r.difficulty >= 0 && r.difficulty <= 1);
  }
  function schedule(old, {success, mode, now, today}) {
    const next = {...old, learned:true, attempts:Math.min(Number.MAX_SAFE_INTEGER, (old.attempts || 0) + 1)};
    const early = old.due > now;
    // Fast typing, timing out or viewing a hint in the arcade is not proof of
    // forgetting. Only an unassisted, typo-free recall of a due word may advance it.
    if (mode === "game" && (!success || early)) return next;
    if (mode !== "game") {
      const previous = validRecall(old.recall) ? old.recall?.difficulty : undefined;
      next.recall = {last:success ? "correct" : "helped", difficulty: success ? (previous || 0) * .6 : Math.max(.8, previous || 0)};
    }
    if (success && early) return next;
    if (!success) {
      next.stage = 0;
      // Repeated practice must not keep moving an already scheduled short review away.
      next.due = early ? Math.min(old.due, now + 600000) : now + 600000;
      return next;
    }
    next.stage = old.lastSuccessDay === today ? Math.max(1,old.stage) : Math.min(6,old.stage+1);
    next.lastSuccessDay = today;
    next.due = now + intervals[next.stage] * 86400000;
    return next;
  }
  function weakness(record, libraryEntry) {
    const r=record || {}, l=libraryEntry || {};
    // Library self-rating/quiz and game speed are auxiliary signals, not SRS promotions.
    const lib = l.lastResult === "helped" ? .45 : [1,2].includes(l.rating) ? .3 : 0;
    return Math.max(r.recall?.difficulty || 0, (r.arcade?.difficulty || 0)*.65, r.stage===0 ? .5 : 0, lib);
  }
  function dueBatch(words, records, old, now, today, limit=20) {
    const due = words.map((w,i)=>({i,r:records[w.word]})).filter(x=>isIntroduced(x.r)&&x.r.due<=now).sort((a,b)=>a.r.due-b.r.due||weakness(b.r)-weakness(a.r)||a.i-b.i).map(x=>x.i);
    const allowed = new Set(due), done = new Set(old?.done || []);
    const unfinished = old?.date === today ? (old.ids || []).filter(i=>allowed.has(i)&&!done.has(i)) : [];
    return [...new Set([...unfinished,...due])].slice(0,limit);
  }
  function infiniteQueue(ids, words, records, library={}, now=Date.now(), last=null, random=Math.random) {
    const base=shuffle([...new Set(ids)],random);
    const rec=id=>records[words[id].word] || {};
    const strength=id=>weakness(rec(id),library[words[id].word]);
    const rank=id=>rec(id).due<=now ? 0 : strength(id)>=.45 ? 1 : 2;
    base.sort((a,b)=>rank(a)-rank(b)||strength(b)-strength(a));
    if(base.length>1&&base[0]===last) [base[0],base[1]]=[base[1],base[0]];
    // Every eligible word appears once. Give weak words at most one extra turn
    // per round, after at least three distinct other words, with a global cap.
    const result=base.slice();
    if(base.length>=4){
      let extras=0;
      for(const id of base.filter(id=>strength(id)>=.6)){
        if(extras>=Math.ceil(base.length/2))break;
        const lastAt=result.lastIndexOf(id);
        if(new Set(result.slice(lastAt+1)).size>=3){result.push(id);extras++;}
      }
    }
    return result;
  }
  globalThis.VocabularyPractice = { queue, duration, retry, observe, validMemory, validRecall, schedule, weakness, dueBatch, infiniteQueue };
})();
