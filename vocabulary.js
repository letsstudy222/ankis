"use strict";
(() => {
  const legacyWords = window.VOCABULARY;
  const units = window.CAMBRIDGE_UNITS || [];
  const collections = [{id:"legacy",title:"Bộ từ cá nhân (cũ)",words:legacyWords}, ...units];
  const requested = new URLSearchParams(location.search).get("deck");
  const collection = collections.find(d=>d.id===requested) || collections[0];
  const allWords = collections.flatMap(d=>d.words);
  const words = collection.words,

    $ = (id) => document.getElementById(id),
    KEY = "letsstudy-vocabulary-v1",
    DAY = 86400000;
  const METEOR_TYPO_LIMIT = 2; // Count a completed, unassisted word despite up to two typos.
  const fmt = (n) => Number(n || 0).toLocaleString("vi-VN");
  const date = () => new Date().toLocaleDateString("sv-SE");
  const activityKinds = {newWord:"Từ mới",review:"Lượt ôn từ",meteor:"Lượt Vệ binh",flash:"Lượt đánh giá thẻ",quiz:"Lượt kiểm tra gõ",sentence:"Lượt kiểm tra câu",match:"Ván ghép cặp",scramble:"Ván giải mã",listen:"Ván nghe – điền từ"};
  const goalOptions=[15,25,35,50];
  const empty = () => ({ version: 1, records: {}, daily: null });
  let database, store, recoveryRaw = null, storageBlocked = false, storageError = "", savedRaw, storageConflict=false;
  try {
    const raw = localStorage.getItem(KEY);
    savedRaw=raw;
    if (raw !== null) {
      try { database = JSON.parse(raw); } catch {}
      if (!validDatabase(database)) {
        recoveryRaw = raw;
        storageBlocked = true;
        storageError = "Không đọc được dữ liệu cũ. Bản gốc được giữ nguyên; phiên này chỉ lưu tạm trong bộ nhớ. Hãy vào Cài đặt để tải dữ liệu gốc hoặc nhập bản sao hợp lệ.";
      }
    }
  } catch {
    storageError = "Không truy cập được bộ nhớ trình duyệt. Hãy xuất bản sao trước khi đóng trang.";
  }
  if (!validDatabase(database)) database = empty();
  function selectStore() {
    if(collection.id === "legacy") return database;
    const scoped = (database.cambridge ||= {})[collection.id] ||= empty();
    Object.defineProperty(scoped,"guardian",{configurable:true,enumerable:false,get:()=>database.guardian,set:v=>{database.guardian=v;}});
    return scoped;
  }
  store = selectStore();
  window.VOCABULARY = words;
  function validDatabase(data) {
    if(!valid(data, legacyWords)) return false;
    if(data.guardian && !GuardianModel.valid(data.guardian,allWords.map(w=>w.word))) return false;
    if(data.cambridge === undefined) return true;
    return !!data.cambridge && typeof data.cambridge === "object" && !Array.isArray(data.cambridge) && Object.entries(data.cambridge).every(([id,scope])=>{
      const unit=units.find(u=>u.id===id);
      return unit && valid(scope,unit.words) && !Object.prototype.propertyIsEnumerable.call(scope,"guardian") && scope.cambridge===undefined;
    });
  }
  let session = null,
    frame = 0,
    audio,
    reviewIds = [];
  let impactBuffers=null, activeImpact=null, lastImpactAt=-Infinity, impactPreviewToken=0;
  function valid(x, words) {
    return (
      x &&
      (!x.library || VocabularyLibraryModel.valid(x.library, words)) &&
      x.version === 1 &&
      (x.lessonIds===undefined || (Array.isArray(x.lessonIds) && x.lessonIds.length<=5 && new Set(x.lessonIds).size===x.lessonIds.length && x.lessonIds.every(i=>Number.isInteger(i)&&i>=0&&i<words.length))) &&
      (x.weekGoal===undefined || goalOptions.includes(x.weekGoal)) &&
      (x.activity===undefined || (x.activity && typeof x.activity==="object" && !Array.isArray(x.activity) && Object.keys(x.activity).length<=90 && Object.entries(x.activity).every(([day,v])=>/^\d{4}-\d{2}-\d{2}$/.test(day)&&v&&typeof v==="object"&&!Array.isArray(v)&&Object.entries(v).every(([k,n])=>Object.hasOwn(activityKinds,k)&&Number.isSafeInteger(n)&&n>=0)))) &&
      x.records &&
      typeof x.records === "object" &&
      !Array.isArray(x.records) &&
      Object.keys(x.records).every((k) => words.some((w) => w.word === k)) &&
      Object.values(x.records).every(
        (r) =>
          r &&
          Number.isInteger(r.stage) &&
          r.stage >= 0 &&
          r.stage <= 6 &&
          Number.isFinite(r.due) && Math.abs(r.due) <= 8640000000000000 &&
          Number.isInteger(r.attempts) &&
          r.attempts >= 0 &&
          VocabularyPractice.validMemory(r.arcade) &&
          VocabularyPractice.validRecall(r.recall) &&
          (r.learned === undefined || typeof r.learned === "boolean") &&
          (r.learningStep === undefined ||
            (Number.isInteger(r.learningStep) &&
              r.learningStep >= 0 &&
              r.learningStep <= 3)),
      ) &&
      (!x.daily ||
        (typeof x.daily.date === "string" &&
          Array.isArray(x.daily.ids) &&
          Array.isArray(x.daily.done) &&
          x.daily.ids.every(
            (i) => Number.isInteger(i) && i >= 0 && i < words.length,
          ) &&
          x.daily.done.every((i) => x.daily.ids.includes(i))))
    );
  }
  function renderStorageWarning() {
    const warning = $("wl-storage-warning");
    warning.hidden = !storageError;
    if (warning.textContent !== storageError) warning.textContent = storageError;
    $("wl-recovery-export").hidden = recoveryRaw === null;
  }
  function save() {
    if (!storageBlocked) {
      try {
        if(storageConflict || (savedRaw!==undefined && localStorage.getItem(KEY)!==savedRaw)){storageConflict=true;throw Error('conflict')}
        const raw=JSON.stringify(database);localStorage.setItem(KEY,raw);savedRaw=raw;
        storageError = "";
      } catch {
        storageError = storageConflict ? "Word Lab đã thay đổi ở tab khác. Phiên này chỉ lưu tạm; hãy xuất bản sao rồi tải lại trang." : "Không lưu được tiến độ vào trình duyệt. Hãy xuất bản sao trước khi đóng trang.";
      }
    }
    renderStorageWarning();
    return !storageError;
  }
  // Detect stale tabs even before the next write. Do not auto-merge competing sessions.
  window.addEventListener("storage", e => {
    if ((e.key === KEY || e.key === null) && savedRaw !== undefined) {
      try {
        if (localStorage.getItem(KEY) === savedRaw) return;
        storageConflict = true;
        storageError = "Word Lab đã thay đổi ở tab khác. Phiên này chỉ lưu tạm; hãy xuất bản sao rồi tải lại trang.";
        renderStorageWarning();
      } catch { /* the next save reports the storage error */ }
    }
  });
  function logActivity(kind, persist=true, scope=store) {
    if (!Object.hasOwn(activityKinds,kind)) return;
    const today=date(), days=scope.activity ||= {};
    const row=days[today] ||= {};
    row[kind]=Math.min(Number.MAX_SAFE_INTEGER,(row[kind]||0)+1);
    const cutoff=new Date();cutoff.setDate(cutoff.getDate()-89);
    const key=cutoff.toLocaleDateString("sv-SE");
    Object.keys(days).sort().forEach(d=>{if(d<key || d>today)delete days[d]});
    while(Object.keys(days).length>90)delete days[Object.keys(days).sort()[0]];
    if(persist){save();renderActivity();}
  }
  globalThis.WordLabActivity = logActivity;
  globalThis.WordLabSentenceActivity = unit=>{
    const d=units.find(u=>u.unit===unit);
    const scope=d ? ((database.cambridge ||= {})[d.id] ||= empty()) : store;
    logActivity("sentence",true,scope);
  };
  function renderActivity() {
    const days=store.activity||{}, today=date();
    const total=row=>Object.values(row||{}).reduce((a,b)=>a+b,0);
    const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
    const recent=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);const key=d.toLocaleDateString("sv-SE");return {key,label:`${d.getDate()}/${d.getMonth()+1}`,n:total(days[key])}});
    const root=$("wl-activity-home"), chart=make("div","wl-activity-week"), max=Math.max(1,...recent.map(d=>d.n));
    for(const d of recent){const item=make("div","wl-activity-day");item.append(make("strong","",fmt(d.n)));const track=make("div","wl-activity-track"),bar=make("span");bar.style.height=`${100*d.n/max}%`;track.append(bar);item.append(track,make("small","",d.label));chart.append(item);}
    root.replaceChildren(make("p","wl-stat-note",Object.keys(days).length?`${recent.filter(d=>d.n>0).length}/7 ngày có hoạt động Word Lab · ${fmt(total(days[today]))} thao tác được ghi nhận hôm nay.`:"Nhật ký bắt đầu từ phiên bản 2.7. Hoàn thành một lượt học để thấy hoạt động tại đây."),chart);
    const range=Number($("wl-activity-range").value)||7, since=new Date();since.setDate(since.getDate()-range+1);const first=since.toLocaleDateString("sv-SE");
    const entries=Object.entries(days).filter(([k])=>k>=first&&k<=today).sort(([a],[b])=>b.localeCompare(a));
    const detail=$("wl-activity-detail"); detail.replaceChildren(make("p","wl-stat-note","Chỉ ghi nhận thao tác từ bản 2.7; số lượt ở các chế độ không tương đương số từ thuộc. Ankis có nhật ký riêng trong mục Thống kê."));
    if(!entries.length)detail.append(make("p","wl-empty","Chưa có hoạt động trong khoảng thời gian này."));
    for(const [day,row] of entries){const line=make("div","wl-activity-row"),body=make("div","wl-activity-tags");for(const [k,n] of Object.entries(row))if(n)body.append(make("span","",`${activityKinds[k]}: ${fmt(n)}`));line.append(make("strong","",day.split("-").reverse().join("/")),body);detail.append(line);}
  }
  $("wl-activity-range").onchange=renderActivity;
  $("wl-week-target").onchange=()=>{store.weekGoal=Number($("wl-week-target").value);save();home();};
  function renderUpcoming() {
    const now=Date.now(), start=new Date();start.setHours(0,0,0,0);const edges=Array.from({length:8},(_,i)=>{const d=new Date(start);d.setDate(d.getDate()+i+1);return +d});
    const counts=[0,0,0,0,0];for(const w of words){if(!introduced(w))continue;const d=store.records[w.word].due;const i=d<=now?0:d<edges[0]?1:d<edges[1]?2:d<edges[7]?3:4;counts[i]++;}
    const next=words.filter(introduced).map(w=>store.records[w.word].due).filter(t=>t>now).sort((a,b)=>a-b)[0];
    $("wl-next-due").textContent=next?`Lượt ôn gần nhất tiếp theo: ${new Date(next).toLocaleString("vi-VN",{dateStyle:"short",timeStyle:"short"})}.`:"Chưa có lịch ôn trong tương lai.";
    $("wl-upcoming").innerHTML=["Đã đến hạn","Còn lại hôm nay","Ngày mai","6 ngày tiếp theo","Sau đó"].map((label,i)=>`<div><strong>${counts[i]||0}</strong><small>${label}</small></div>`).join("");
  }
  function shuffle(a) {
    const b = a.slice();
    for (let i = b.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [b[i], b[j]] = [b[j], b[i]];
    }
    return b;
  }
  const introduced = (w) => {
    const r = store.records[w.word];
    return (
      !!r && (r.learned === true || (r.learned === undefined && r.stage > 0))
    );
  };
  function plan() {
    const today=date(), old=store.daily;
    const ids=VocabularyPractice.dueBatch(words,store.records,old,Date.now(),today);
    if(old?.date===today && !old.done.length && old.ids.length===ids.length && old.ids.every((id,i)=>id===ids[i])) return;
    store.daily = { date: today, ids, done: [] };
    save();
  }
  let lesson = null;
  function startLearning() {
    const candidates = words.map((_,i)=>i).filter(i=>!introduced(words[i]));
    const saved = (store.lessonIds || []).filter(i=>candidates.includes(i));
    const partial = candidates.filter(i=>!saved.includes(i) && store.records[words[i].word]?.learningStep>0);
    const ids = saved.length ? store.lessonIds.slice() : [...partial,...candidates.filter(i=>!partial.includes(i))].slice(0,5);
    if (!ids.some(i=>!introduced(words[i]))) return;
    store.lessonIds=ids.slice();save();
    if (!ids.length) return;
    lesson = { ids, queue: [], cursor: 0 };
    for (let step = 0; step < 3; step++)
      for (const id of shuffle(ids))
        if (!introduced(words[id]) && (store.records[words[id].word]?.learningStep || 0) <= step)
          lesson.queue.push({ id, step });
    $("home").hidden = true;
    $("learning").hidden = false;
    window.scrollTo(0, 0);
    showLearning();
  }
  // Keep the same audio settings in all three learning stages. Each callback
  // belongs to its current task and cannot change feedback on a later task.
  function playLessonWord(auto = false, done) {
    const owner = lesson, task = owner?.queue[owner.cursor];
    if (!task) return false;
    const notice = $("learning-audio-status");
    notice.hidden = true;
    notice.textContent = "";
    return WordLabAudio.speak(words[task.id].word, {auto, owner:"lesson", done: status => {
      if (lesson !== owner || owner.queue[owner.cursor] !== task) return;
      if (status !== "ok" && status !== "disabled") {
        notice.textContent = "Không phát được giọng đọc. Bấm 5 hoặc Nghe từ để thử lại; kiểm tra âm lượng và cài đặt phát âm.";
        notice.hidden = false;
      }
      if (done) done(status);
    }});
  }
  function showLearning() {
    WordLabAudio.stop("lesson");
    $("learning-audio-status").hidden = true;
    $("learning-audio-status").textContent = "";
    $("pronounce").disabled=false;
    if (lesson.cursor >= lesson.queue.length) {
      lesson = null;
      delete store.lessonIds;save();
      $("learning").hidden = true;
      home();
      $("notice").textContent =
        "Đã làm quen xong nhóm từ! Nghỉ khoảng 10 phút rồi quay lại Ôn hôm nay để thử tự nhớ. Bạn cũng có thể chủ động luyện ngay với từ đã học.";
      return;
    }
    const task = lesson.queue[lesson.cursor],
      w = words[task.id];
    const completedSteps=lesson.ids.reduce((sum,id)=>sum+(introduced(words[id])?3:(store.records[words[id].word]?.learningStep||0)),0);
    const totalSteps=lesson.ids.length*3;
    $("learning-progress").textContent = `Nhóm ${lesson.ids.length} từ · ${completedSteps}/${totalSteps} bước đã xong`;
    $("wl-learning-progress").max = totalSteps;
    $("wl-learning-progress").value = completedSteps;
    document.querySelectorAll(".wl-lesson-stages span").forEach((node, i) => {
      node.classList.toggle("is-done", i < task.step);
      if (i === task.step) node.setAttribute("aria-current", "step");
      else node.removeAttribute("aria-current");
    });
    $("learning-label").textContent = [
      "1 / KHÁM PHÁ: ĐỌC TỪ, NGHĨA VÀ CÂU",
      "2 / NHẬN DIỆN: CHỌN NGHĨA CỦA TỪ",
      "3 / LÀM QUEN CHÍNH TẢ: GÕ THEO MẪU",
    ][task.step];
    $("learning-word").textContent = w.word;
    $("learning-meaning").textContent = task.step === 1 ? "" : w.meaning;
    $("learning-context").textContent = task.step === 1 ? "" : w.context;
    $("learning-source").textContent = task.step === 1 ? "" : (w.studyNote || "");
    $("learning-feedback").textContent = "";
    $("learning-next").hidden = task.step !== 0;
    $("copy-form").hidden = task.step !== 2;
    $("copy-answer").value = "";
    $("learning-choices").replaceChildren();
    if (task.step === 1) {
      // Exclude repeated visible meanings from the recognition choices.
      const meaningKey = text => text.trim().replace(/\s+/g, " ").toLowerCase();
      const usedMeanings = new Set([meaningKey(w.meaning)]);
      const distractors = shuffle(words.map((_, i) => i)).filter(i => {
        const key = meaningKey(words[i].meaning);
        if (i === task.id || usedMeanings.has(key)) return false;
        usedMeanings.add(key);
        return true;
      }).slice(0, 3);
      const choices = shuffle([task.id, ...distractors]);
      for (const id of choices) {
        const button = document.createElement("button");
        const number = $("learning-choices").children.length + 1;
        button.setAttribute("aria-keyshortcuts", String(number));
        const badge = document.createElement("kbd");
        badge.textContent = number;
        button.append(badge, document.createTextNode(" " + words[id].meaning));
        button.onclick = () => {
          if (id !== task.id) {
            $("learning-feedback").textContent =
              "Chưa khớp — không sao, thử chọn lại nhé.";
            button.classList.add("wl-choice-wrong");
            button.disabled = true;
            return;
          }
          if(lesson.recognitionCommitted)return;
          const old=store.records[w.word] || {stage:0,attempts:0,due:0};
          store.records[w.word]={...old,learningStep:2,learned:false};
          lesson.recognitionCommitted=true;save();
          const completed=lesson.ids.reduce((n,i)=>n+(introduced(words[i])?3:(store.records[words[i].word]?.learningStep||0)),0);
          $("wl-learning-progress").value=completed;
          $("learning-progress").textContent=`Nhóm ${lesson.ids.length} từ · ${completed}/${lesson.ids.length*3} bước đã xong`;
          button.classList.add("wl-choice-correct");
          $("learning-feedback").textContent =
            "Đúng rồi! " + w.word + " = " + w.meaning;
          $("learning-context").textContent = w.context;
          $("learning-source").textContent = w.studyNote || "";
          for (const b of $("learning-choices").children) b.disabled = true;
          $("learning-next").hidden = false;
          playLessonWord(true);
          $("learning-next").focus({ preventScroll: true });
        };
        $("learning-choices").append(button);
      }
    }
    if (task.step === 2) $("copy-answer").focus();
    else if (task.step === 0) {
      $("learning-next").focus({ preventScroll: true });
      // Discovery is the first presentation of a word, not a graded answer.
      // Read immediately on entry, including the first word and resumed lessons.
      playLessonWord(true);
    }
    else
      $("learning-choices").firstElementChild?.focus({ preventScroll: true });
  }
  function advanceLearning() {
    if(!lesson)return;
    if(lesson.recognitionCommitted){lesson.recognitionCommitted=false;lesson.cursor++;showLearning();return;}
    if(lesson.copyCommitted){clearTimeout(lesson.copyTimer);lesson.copyCommitted=false;lesson.cursor++;showLearning();return;}
    const { id, step } = lesson.queue[lesson.cursor],
      w = words[id],
      old = store.records[w.word] || { stage: 0, attempts: 0, due: 0 };
    store.records[w.word] = {
      ...old,
      learningStep: step + 1,
      learned: step === 2,
      introducedOn: step === 2 ? date() : old.introducedOn,
      ...(step === 2 ? {introducedAt: Date.now(), meteorFresh: true} : {}),
      due: step === 2 ? Date.now() + 10 * 60000 : old.due,
    };
    if(step===2)logActivity("newWord",false);
    save();
    if(step===2){
      const finished=lesson, started=Date.now();
      lesson.copyCommitted=true;
      $("copy-form").hidden=true;$("learning-feedback").textContent="Đã hoàn thành. Nghe và nhẩm lại; Enter để chuyển ngay.";
      $("learning-next").hidden=false;$("learning-next").focus({preventScroll:true});
      $("pronounce").disabled=true;
      const completed=lesson.ids.reduce((n,i)=>n+(introduced(words[i])?3:(store.records[words[i].word]?.learningStep||0)),0);
      $("wl-learning-progress").value=completed;$("learning-progress").textContent=`Nhóm ${lesson.ids.length} từ · ${completed}/${lesson.ids.length*3} bước đã xong`;
      const go=()=>{if(lesson===finished&&lesson.copyCommitted)advanceLearning();};
      playLessonWord(true, status=>{
        if(lesson!==finished||!lesson.copyCommitted)return;
        lesson.copyTimer=setTimeout(go,status==="disabled"?0:Math.max(status==="ok"?120:0,1000-(Date.now()-started)));
      });
      return;
    }
    lesson.cursor++;
    showLearning();
  }
  $("learn").onclick = startLearning;
  $("learning-next").onclick = advanceLearning;
  $("leave-learning").onclick = () => {
    lesson = null;
    home();
  };
  $("copy-form").onsubmit = (e) => {
    e.preventDefault();
    if(!lesson||lesson.copyCommitted)return;
    const w = words[lesson.queue[lesson.cursor].id];
    if (normalized($("copy-answer").value) === w.word.toLowerCase()) {
      if(!lesson.copyCommitted)advanceLearning();
    }
    else
      $("learning-feedback").textContent =
        "Cứ nhìn mẫu và sửa lại từng chữ. Bước này không tính đúng sai.";
  };
  $("pronounce").onclick = () => {
    if(!lesson)return;
    playLessonWord();
  };
  function progressStats() {
    const now = Date.now(), counts = Array(7).fill(0);
    let due = 0, partial = 0, attempts = 0, undated = 0;
    const familiar = words.filter(introduced);
    const recent = Array.from({length:7}, (_, i) => {
      const d = new Date(now); d.setDate(d.getDate() - (6 - i));
      return {key:d.toLocaleDateString("sv-SE"), label:`${d.getDate()}/${d.getMonth()+1}`, count:0};
    });
    for (const w of words) {
      const r = store.records[w.word];
      if (!r) continue;
      attempts += r.attempts;
      if (!introduced(w)) { if (r.learningStep > 0) partial++; continue; }
      counts[r.stage]++;
      if (r.due <= now) due++;
      if (typeof r.introducedOn !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(r.introducedOn)) undated++;
      const day = recent.find(d => d.key === r.introducedOn);
      if (day) day.count++;
    }
    const n = words.length, seen = familiar.length, stable = counts.slice(3).reduce((a,b)=>a+b,0);
    const fmt = n => n.toLocaleString("vi-VN");
    const metric = (value,label) => `<div><strong>${value}</strong><small>${label}</small></div>`;
    $("wl-stage-bar").innerHTML = [n-seen, seen-stable, stable].map((v,i)=>`<span class="wl-segment-${i}" style="width:${100*v/n}%"></span>`).join("");
    $("wl-progress-metrics").innerHTML = metric(due,"Từ đến hạn (tất cả)") + metric(partial,"Đang làm quen dở") + metric(fmt(attempts),"Lượt thử nhớ đã ghi nhận");
    const labels = ["Cần củng cố · 10 phút", "1 ngày", "3 ngày", "7 ngày", "14 ngày", "30 ngày", "60 ngày"];
    $("wl-stage-detail").innerHTML = counts.map((v,i)=>`<div class="wl-stage-row"><span>${labels[i]}</span><progress aria-label="${labels[i]}" max="${Math.max(1,seen)}" value="${v}"></progress><strong>${v}</strong></div>`).join("");
    const max = Math.max(1,...recent.map(d=>d.count));
    $("wl-week-chart").innerHTML = recent.map(d=>`<div class="wl-day"><strong>${d.count}</strong><div class="wl-day-track"><span style="height:${100*d.count/max}%"></span></div><small>${d.label}</small></div>`).join("");
    $("wl-week-note").textContent = `${recent.reduce((a,d)=>a+d.count,0)} từ có ngày làm quen trong 7 ngày. ${undated ? `${undated} từ cũ thiếu ngày, không đưa vào biểu đồ.` : "Không suy ra lịch sử ôn tập từ biểu đồ này."}`;
    const lib = Object.values(store.library?.words || {});
    const tests = lib.reduce((a,w)=>a+w.tests,0), correct = lib.reduce((a,w)=>a+w.correct,0);
    $("wl-library-metrics").innerHTML = metric(lib.filter(w=>w.reviews>0).length,"Từ đã tự đánh giá") + metric(fmt(tests),"Lượt kiểm tra gõ từ") + metric(tests ? `${Math.round(100*correct/tests)}%` : "—","Tỷ lệ đúng đã ghi nhận");
    return due;
  }
  function learningRecommendation({remaining,fresh,newToday}) {
    const partial=words.filter(w=>!introduced(w)&&store.records[w.word]?.learningStep>0).length;
    const pending=(store.lessonIds||[]).some(i=>!introduced(words[i]));
    if(remaining.length)return {id:"daily",title:`Ôn ${remaining.length} từ đến hạn`,copy:"Ưu tiên tự nhớ trước khi học thêm. Tối đa 20 từ mỗi lượt.",button:"Bắt đầu ôn →"};
    if(pending||partial)return {id:"learn",title:"Tiếp tục nhóm từ đang học",copy:"Các bước đã hoàn thành được lưu; bạn không cần bắt đầu lại.",button:"Tiếp tục học →"};
    if(fresh&&newToday<5)return {id:"learn",title:`Làm quen ${Math.min(fresh,5)} từ mới`,copy:"Đọc từ và ví dụ, nhận diện nghĩa, rồi gõ theo mẫu. Chưa tính là thuộc.",button:"Học từ mới →"};
    return {id:"infinite",title:"Đã xử lý hàng ôn hiện tại",copy:"Bạn có thể nghỉ hoặc tự luyện thêm. Không cần học dồn để đạt mục tiêu.",button:"Luyện thêm →"};
  }
  function renderHomeDashboard({seen,stable,remaining,due,fresh,newToday}) {
    const weekStart=new Date();weekStart.setDate(weekStart.getDate()-6);const weekKey=weekStart.toLocaleDateString("sv-SE");
    const weekly=words.filter(w=>introduced(w)&&store.records[w.word].introducedOn>=weekKey&&store.records[w.word].introducedOn<=date()).length;
    const r=learningRecommendation({remaining,fresh,newToday});
    $("wl-focus-title").textContent=r.title;$("wl-focus-copy").textContent=`Bộ đang học: ${collection.title}. ${r.copy}`;$("wl-focus-primary").textContent=r.button;
    $("wl-focus-primary").onclick=()=>{document.querySelector('[data-wl-nav="learn"]').click();$("route-start").click();};
    $("wl-focus-secondary").onclick=()=>document.querySelector('[data-wl-nav="learn"]').click();
    const goal=store.weekGoal||25;$("wl-week-target").value=String(goal);$("wl-week-goal").textContent=`${weekly}/${goal} từ mới trong 7 ngày · mục tiêu của bộ đang học`;
    $("wl-week-goal-bar").max=goal;$("wl-week-goal-bar").value=Math.min(weekly,goal);$("wl-week-goal-bar").setAttribute("aria-label",`Mục tiêu ${goal} từ mới trong 7 ngày`);
    const tasks=[[due===0,"Ôn đến hạn",due?`${due} từ cần ôn` : "Hiện không có từ đến hạn"],[newToday>=5||fresh===0,"Làm quen từ mới",fresh?`${newToday}/5 từ hôm nay`:"Đã làm quen toàn bộ bộ từ"]];
    $("wl-checklist-badge").textContent=`${tasks.filter(t=>t[0]).length}/2 mục`;
    $("wl-checklist").innerHTML=tasks.map(([done,t,c])=>`<div class="wl-check-item ${done?"is-done":"is-open"}"><span>${done?"✓":"•"}</span><div><strong>${t}</strong><small>${c}</small></div></div>`).join("");
    const limits=collection.id==="legacy"?[24,80,160,words.length]:[5,10,15,words.length], labels=["Khởi động","Xây nền","Mở rộng","Hoàn tất bộ từ"];
    $("wl-roadmap-status").textContent=`${seen}/${words.length} từ đã làm quen`;
    $("wl-roadmap").innerHTML=limits.map((limit,i)=>{const start=limits[i-1]||0,n=Math.min(limit-start,Math.max(0,seen-start)),done=seen>=limit,active=!done&&seen>=start;return `<article class="wl-roadmap-card ${done?"is-complete":active?"is-current":""}"><span>${done?"✓":i+1}</span><div><h3>${labels[i]}</h3><small>${done?"Hoàn tất":active?"Đang thực hiện":"Mốc tiếp theo"} · ${n}/${limit-start}</small><progress max="${limit-start}" value="${n}" aria-label="${labels[i]}"></progress></div></article>`}).join("");
    const ankis=window.WordLabAnkis?.peek();
    $("wl-module-grid").innerHTML=[["library","Thư viện","Tìm và luyện nhóm từ cần củng cố"],["sentence","Luyện câu","Vận dụng từ và cấu trúc trong ngữ cảnh"],["game","Trò chơi","Luyện phản xạ không thay thế lượt ôn"],["ankis","Ankis",ankis?`${fmt(ankis.due)} thẻ đang học / đến hạn`:"Lịch ôn riêng theo bộ thẻ"]].map(([k,t,c])=>`<button type="button" class="wl-module-item" data-module-nav="${k}"><strong>${t}</strong><small>${c}</small></button>`).join("");
  }
  function renderPanelSnapshots({ seen, stable, remaining, due, fresh }) {
    if ($("wl-learn-snapshot")) {
      $("wl-learn-snapshot").innerHTML = [
        [fmt(fresh), "từ chờ làm quen"],
        [fmt(due), "từ đến hạn"],
        [fmt(words.filter(w=>!introduced(w)&&store.records[w.word]?.learningStep>0).length), "từ học dở"],
      ]
        .map(
          ([v, l]) => `<div><strong>${v}</strong><small>${l}</small></div>`,
        )
        .join("");
    }
    if ($("wl-game-snapshot")) {
      $("wl-game-snapshot").innerHTML = [
        [fmt(seen), "từ đủ điều kiện vào game"],
        [due ? fmt(due) : "0", "từ đang đến hạn"],
        [stable ? fmt(stable) : "0", "từ đã qua mốc 7 ngày"],
      ]
        .map(
          ([v, l]) => `<div><strong>${v}</strong><small>${l}</small></div>`,
        )
        .join("");
    }
    if ($("wl-ankis-summary")) {
      $("wl-ankis-summary").innerHTML = [
        [
          "Dùng khi nào?",
          "Khi bạn muốn tự tạo deck, học theo chủ đề dài hơn hoặc tách hẳn khỏi luồng Word Lab.",
        ],
        [
          "Điểm khác",
          "Tiến độ Ankis lưu riêng, không trộn với lịch ôn Word Lab — phù hợp cho ôn độc lập.",
        ],
        [
          "Cách dùng hợp lý",
          "Dùng Word Lab để xây nền và phản xạ; dùng Ankis để tự quản lý các bộ thẻ chuyên sâu.",
        ],
      ]
        .map(
          ([t, c]) => `<article><strong>${t}</strong><small>${c}</small></article>`,
        )
        .join("");
    }
  }

  function home() {
    resetFlightFx();
    miniGames.close();
    WordLabAudio.stop();
    stopReviewPronunciation();
    stopFlightPronunciation();
    cancelAnimationFrame(frame);
    Guardian.clear();
    session = null;
    lesson=null;
    $("learning").hidden = true;
    $("library").hidden = true;
    Guardian.renderHome();
    $("home").hidden = false;
    $("session").hidden = true;
    $("result").hidden = true;
    refreshHome();
  }
  let deckRows=[];
  function switchDeck(id, target=null) {
    if(!collections.some(d=>d.id===id))return;
    const section=target||document.documentElement.dataset.wlSection;
    if(id===collection.id){if(target==='learn')document.querySelector('[data-wl-nav="learn"]').click();return;}
    if(storageError && !window.confirm("Tiến độ phiên này có thể chưa được lưu. Bạn có muốn đổi bộ từ không?")){$("wl-deck-select").value=collection.id;return;}
    const url=new URL(location.href);for(const key of ["view","exercise","libQuery","libStatus"])url.searchParams.delete(key);
    if(id==="legacy")url.searchParams.delete("deck");else url.searchParams.set("deck",id);
    url.hash=["game","learn","progress"].includes(section)?section:"home";
    location.assign(url.href);
  }
  function renderDeckList(){
    const root=$("wl330-deck-list"), query=$("wl330-deck-search").value, status=$("wl330-deck-filter").value;
    const rows=WordLabDeckGuide.filter(deckRows,query,status);
    $("wl330-filter-count").textContent=`${rows.length}/${deckRows.length} bộ từ`;
    const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
    root.replaceChildren(...rows.map(r=>{
      const button=make("button","wl330-unit",undefined);button.type="button";button.dataset.deck=r.id;
      if(r.id===collection.id)button.setAttribute("aria-current","true");
      const top=make("span","wl330-unit-top");top.append(make("span","wl330-unit-number",r.unit?`UNIT ${String(r.unit).padStart(2,"0")}`:"CÁ NHÂN"),make("span","wl330-unit-due",r.due?`${r.due} đến hạn`:r.partial?`${r.partial} đang dở`:r.fresh===0?"Đã làm quen hết":r.seen?"Đang học":"Chưa học"));
      const meter=make("progress");meter.max=r.total;meter.value=r.seen;meter.setAttribute("aria-label",`${r.seen}/${r.total} từ đã làm quen`);
      button.append(top,make("strong","",r.title),meter,make("small","",`${r.seen}/${r.total} đã làm quen · ${r.fresh} từ mới${r.id===collection.id?" · Đang chọn":""}`));
      button.onclick=()=>switchDeck(r.id);return button;
    }));
    if(!rows.length)root.append(make("p","wl-empty","Không có Unit phù hợp. Hãy đổi bộ lọc hoặc từ khóa."));
  }
  function renderCollections() {
    const select=$("wl-deck-select"), group=$("wl-deck-group"), progress=$("wl-cambridge-progress");
    deckRows=WordLabDeckGuide.summarize(collections,database);
    const current=deckRows.find(r=>r.id===collection.id), cam=deckRows.filter(r=>r.id!=="legacy");
    select.options[0].textContent=`Bộ từ cá nhân (cũ) · ${deckRows[0].seen}/${legacyWords.length}`;
    for(const r of cam){const o=group.querySelector(`option[value="${r.id}"]`);if(o)o.textContent=`Unit ${r.unit} · ${r.title} (${r.seen}/${r.total})${r.due?` · ${r.due} đến hạn`:""}`;}
    select.value=collection.id;
    $("wl-deck-status").textContent=`${current.unit?`Unit ${current.unit} · `:""}${current.title} · ${current.due} đến hạn ôn · ${current.fresh} từ mới`;
    $("wl330-current-count").textContent=`${current.seen}/${current.total}`;$("wl330-current-progress").max=current.total;$("wl330-current-progress").value=current.seen;
    const total=cam.reduce((n,r)=>n+r.total,0),seen=cam.reduce((n,r)=>n+r.seen,0),due=deckRows.reduce((n,r)=>n+r.due,0);
    progress.textContent=`Toàn kho: ${fmt(due)} mục từ đến hạn · tiến độ riêng từng Unit. Từ trùng giữa các Unit được tính riêng.`;
    const personal=deckRows[0],camDue=cam.reduce((n,r)=>n+r.due,0),camStable=cam.reduce((n,r)=>n+r.stable,0),ankis=window.WordLabAnkis?.peek();
    const metrics=[{title:"Cambridge · 25 Unit",value:`${fmt(seen)}/${fmt(total)}`,detail:`${camDue} đến hạn · ${camStable} ở mốc ≥ 7 ngày · ${cam.filter(r=>r.fresh===0).length}/${cam.length} Unit đã làm quen hết`,max:total,seen},{title:"Bộ từ cá nhân",value:`${personal.seen}/${personal.total}`,detail:`${personal.due} đến hạn · ${personal.stable} ở mốc ≥ 7 ngày`,max:personal.total,seen:personal.seen},{title:"Ankis · lịch riêng",value:ankis?fmt(ankis.cards)+" thẻ":"Chưa có dữ liệu",detail:ankis?`${fmt(ankis.due)} đang học / đến hạn · ${fmt(ankis.today)} lượt hôm nay`:"Mở Ankis để xem bộ thẻ"}];
    $("wl335-scopes").replaceChildren(...metrics.map(m=>{const card=document.createElement("article"),title=document.createElement("h3"),v=document.createElement("strong"),detail=document.createElement("p");title.textContent=m.title;v.textContent=m.value;detail.textContent=m.detail;card.append(title,v,detail);if(m.max){const bar=document.createElement("progress");bar.max=m.max;bar.value=m.seen;bar.setAttribute("aria-label",m.title+" đã làm quen");card.append(bar);}return card;}));
    $("wl330-total-label").textContent=`${deckRows.length} bộ`;
    const rec=WordLabDeckGuide.recommend(deckRows,collection.id),button=$("wl330-recommend-start");
    if(rec){const r=rec.row;$("wl330-recommend-title").textContent=`${r.unit?`Unit ${r.unit} · `:""}${r.title}`;$("wl330-recommend-copy").textContent={due:`${r.due} từ đến hạn. Ưu tiên Unit có lịch ôn cũ nhất.`,partial:`${r.partial} từ trong nhóm đang học dở.`,continue:`Còn ${r.fresh} từ mới; tiếp tục theo tiến độ hiện có.`,new:`Bắt đầu Unit với ${r.total} từ và cụm từ.`,review:"Đã làm quen toàn bộ kho. Có thể chủ động luyện lại."}[rec.reason];button.disabled=false;button.textContent=r.id===collection.id?"Vào học →":"Mở bộ và học →";button.onclick=()=>switchDeck(r.id,"learn");}
    else {$("wl330-recommend-title").textContent="Chưa có gợi ý";$("wl330-recommend-copy").textContent="Chọn bộ từ để học.";button.disabled=true;}
    if($("wl330-deck-browser").open&&!$("wl330-deck-list").contains(document.activeElement))renderDeckList();
  }
  function mountCollections(){
    const select=$("wl-deck-select"), group=$("wl-deck-group");
    for(const u of units){const o=document.createElement("option");o.value=u.id;o.textContent=u.title;group.append(o);}
    select.onchange=()=>switchDeck(select.value);
    $("wl330-deck-browser").addEventListener("toggle",()=>{if($("wl330-deck-browser").open)renderDeckList();});
    $("wl330-deck-search").addEventListener("input",renderDeckList);$("wl330-deck-filter").addEventListener("change",renderDeckList);
    renderCollections();
  }
  const familiarIds=()=>words.map((_,i)=>i).filter(i=>introduced(words[i]));
  function syncMeteor() {
    const ids=familiarIds(),before=JSON.stringify(store.meteorRound);
    store.meteorRound=MeteorRound.refresh(store.meteorRound,ids,words,date());
    if(JSON.stringify(store.meteorRound)!==before)save();
    return MeteorRound.stats(store.meteorRound,ids,date());
  }
  function meteorDate(value){return value?value.split('-').reverse().join('/'):'';}
  function refreshHome() {
    plan();
    renderCollections();
    const today = new Date();
    $("wl-date").dateTime = date();
    $("wl-date").textContent = new Intl.DateTimeFormat("vi-VN",{weekday:"short",day:"numeric",month:"numeric"}).format(today);
    const remaining = store.daily.ids.filter(
      (i) => !store.daily.done.includes(i),
    );
    const seen = words.filter(introduced).length;
    const learned = words.filter(w => introduced(w) && store.records[w.word].stage >= 3).length;
    const attempts = Object.values(store.records).reduce((sum, record) => sum + (record?.attempts || 0), 0);
    $("stats").innerHTML =
      `<div><strong>${seen}/${words.length}</strong><small>Đã làm quen</small></div><div><strong>${learned}</strong><small>Mốc ôn ≥ 7 ngày</small></div><div><strong>${fmt(attempts)}</strong><small>Lượt thử nhớ</small></div>`;
    $("wl-vocab-progress").max = words.length;
    $("wl-vocab-progress").value = seen;
    $("wl-progress-percent").textContent = `${Math.round(100 * seen / words.length)}%`;
    $("wl-progress-copy").textContent = `${seen}/${words.length} từ đã làm quen. ${learned} từ ở mốc ôn ≥ 7 ngày.`;
    $("wl-progress-breakdown").textContent = `${words.length - seen} từ chưa làm quen · ${seen - learned} từ đang củng cố · ${learned} từ ở mốc ôn ≥ 7 ngày`;
    const due = progressStats();
    const fresh = words.filter((w) => !introduced(w)).length;
    const newToday = Object.values(store.records).filter(
      (record) => record.learned && record.introducedOn === date(),
    ).length;
    renderHomeDashboard({ seen, stable: learned, remaining, due, fresh, newToday, attempts });
    renderPanelSnapshots({ seen, stable: learned, remaining, due, fresh });
    renderUpcoming();renderActivity();
    $("daily-description").textContent =
      `${due} từ đến hạn; ${remaining.length} từ trong lượt này (tối đa 20). Chỉ ôn tự nhớ sau khi làm quen.`;
    $("daily").disabled = !remaining.length;
    $("daily").textContent = remaining.length
      ? "Bắt đầu hôm nay →"
      : "Chưa có từ đến hạn";
    $("learn-description").textContent =
      `${fresh} từ chờ làm quen. Mỗi lượt tối đa 5 từ theo thứ tự kho từ: xem → chọn nghĩa → gõ theo mẫu. Không chấm điểm.`;
    $("learn").disabled = !fresh;
    $("learn").textContent=(store.lessonIds||[]).some(i=>!introduced(words[i]))||words.some(w=>!introduced(w)&&store.records[w.word]?.learningStep>0)?"Tiếp tục nhóm đang học →":"Học từ mới →";
    $("infinite").disabled = !seen;
    const weakCount=words.filter(w=>introduced(w)&&VocabularyPractice.weakness(store.records[w.word],store.library?.words?.[w.word])>=.45).length;
    $("wl-infinite-description").textContent=`${weakCount} từ có tín hiệu cần củng cố trong ${seen} từ đã học. Ưu tiên từ đến hạn và từ yếu; vẫn ôn đủ toàn bộ từ mỗi vòng.`;
    const meteor=syncMeteor();
    $("game").disabled = !seen;
    $("game").textContent=!seen?"Học từ mới để mở Vệ binh":!meteor.remaining?"Đã luyện đủ · xem kết quả":meteor.due&&meteor.learning?`Ôn ${meteor.due} từ đến hạn · ${meteor.learning} từ cần củng cố →`:meteor.due?`Ôn ${meteor.due} từ đến hạn →`:`Luyện ${meteor.learning} từ đang củng cố →`;
    $("game-free").disabled=!seen;
    $("meteor-home-status").textContent=!seen?"Học từ mới để mở Vệ binh.":`${meteor.mastered}/${meteor.total} từ đã đạt 3/3 · ${meteor.due} từ đến hạn · ${meteor.learning} từ đang củng cố${!meteor.remaining&&meteor.nextDate?` · Lượt ôn tiếp theo ${meteorDate(meteor.nextDate)}`:""}. Bỏ lỡ ngày ôn không làm mất lượt tự động; từ đến hạn sẽ chờ bạn.`;
    miniGames.refresh();
    if ($("game-training")) $("game-training").disabled = !seen || !meteor.remaining;
    if ($("game-rush")) $("game-rush").disabled = !seen || !meteor.remaining;
    const recommendation=learningRecommendation({remaining,fresh,newToday});
    $("route-title").textContent=recommendation.title;$("route-copy").textContent=recommendation.copy;
    $("route-start").textContent=recommendation.button;$("route-start").onclick=()=>$(recommendation.id).click();
  }
  function start(mode, selectedIds, freeFlight=false) {
    resetFlightFx();
    miniGames.close();
    WordLabAudio.stop();
    stopReviewPronunciation();
    stopFlightPronunciation();
    Guardian.clear();
    plan();
    const familiar = words.map((_, i) => i).filter((i) => introduced(words[i]));
    const practiceQueue = ids => VocabularyPractice.infiniteQueue(ids,words,store.records,store.library?.words||{});
    const queue = selectedIds?.length
      ? (mode === "infinite" ? practiceQueue(selectedIds) : selectedIds.slice())
      : mode === "daily"
        ? store.daily.ids.filter((i) => !store.daily.done.includes(i))
        : mode === "game"
          ? familiar.slice()
          : practiceQueue(familiar);
    if (!queue.length) return;
    session = {
      mode,
      freeFlight:mode==="game"&&freeFlight, freePending:[], freeLast:null,
      queue,
      cursor: 0,
      correct: 0,
      completed: 0,
      helped: false,
      mistake: false,
      resolved: false,
      paused: false,
      elapsed: 0,
      last: 0,
      shields: 3,
      streak: 0,
      weak: new Set(),
      fixedPool: selectedIds?.slice() || null,
      rememberedHits:0, typoEpisodes:0, timeouts:0, combatMs:0, combatCount:0, checkpoint:false, checkpointAt:0,
      checkpointEnabled: mode==="game" && $("wl-flight-breaks").checked,
    };
    $("home").hidden = true;
    $("result").hidden = true;
    $("session").hidden = false;
    window.scrollTo(0, 0);
    $("arena").hidden = mode !== "game";
    $("wl-flight-quick").hidden=mode!=="game";
    if(mode==="game")prepareImpactAudio();
    $("wl-review-panel").hidden = mode === "game";
    $("flight-status").hidden = mode !== "game";
    $("meteor-round-progress").hidden = mode !== "game";
    $("game-study").hidden = mode !== "game";
    $("flight-coach").hidden = true;
    $("pause").hidden = mode !== "game";
    $("hint").hidden = mode === "game";
    $("reveal").hidden = mode === "game";
    $("check").hidden = mode === "game";
    $("meaning").hidden = mode === "game";
    $("letters").hidden = mode === "game";
    $("question-label").textContent =
      mode === "game" ? "GÕ CHÍNH XÁC ĐỂ BẮN" : "NGHĨA TIẾNG VIỆT";
    if (mode === "game") Guardian.start();
    nextQuestion();
  }
  const current = () => words[session.queue[session.cursor]];
  const normalized = (s) => s.toLowerCase().trim().replace(/\s+/g, " ");
  function slots(target, value) {
    return [...target].map((c, i) => {
      const el = document.createElement("span");
      el.className =
        "letter" +
        (!/[a-z]/i.test(c)
          ? " separator"
          : value[i]
            ? value[i] === c
              ? " correct"
              : " wrong"
            : "");
      el.textContent = !/[a-z]/i.test(c)
        ? c === " "
          ? "·"
          : c
        : value[i] || "_";
      return el;
    });
  }
  function draw() {
    const word = current().word.toLowerCase();
    const value = $("answer").value.toLowerCase();
    $("letters").replaceChildren(...slots(word, value));
    $("enemy-letters").replaceChildren(...slots(word, value));
    let matched = 0;
    while (matched < word.length && value[matched] === word[matched]) matched++;
    const hp=$("meteor-hp");
    const lettersCount=word.replace(/[^a-z]/gi, "").length;
    const matchedCount=word.slice(0,matched).replace(/[^a-z]/gi, "").length;
    if(hp){hp.max=Math.max(1,lettersCount);hp.value=lettersCount-matchedCount;}
    const damage = lettersCount ? matchedCount / lettersCount : 0;
    const targetArt = $("enemy-art");
    targetArt.style.setProperty("--target-progress", `${damage * 100}%`);
    // Pure visual health state: no change to answer acceptance, timing, or mastery.
    targetArt.dataset.damage = String(damage >= .8 ? 3 : damage >= .55 ? 2 : damage >= .25 ? 1 : 0);
  }
  function renderReview() {
    $("progress").textContent=`${session.mode === "daily" ? "Ôn hôm nay" : session.mode === "game" ? "Vệ binh" : "Vô hạn"} · ${session.completed} lượt · ${session.correct} đúng`;
    if (session.mode === "game") return;
    $("wl-review-count").textContent = session.completed;
    $("wl-review-correct").textContent = session.correct;
    $("wl-review-helped").textContent = session.completed - session.correct;
    $("wl-review-progress").hidden = session.mode !== "daily";
    if (session.mode === "daily") {
      $("wl-review-progress").max = session.queue.length;
      $("wl-review-progress").value = session.completed;
    }
  }
  function nextQuestion() {
    resetFlightFx();
    $("wl-flight-checkpoint").hidden=true;
    $("pause-overlay").textContent="ĐÃ TẠM DỪNG";
    stopReviewPronunciation();
    WordLabAudio.stop("coach");
    cancelAnimationFrame(frame);
    if (session.mode === "game") {
      const ids = session.fixedPool || words.map((_,i)=>i).filter(i=>introduced(words[i]));
      let id;
      if(session.freeFlight){
        if(!session.freePending.length){session.freePending=MeteorRound.shuffle(ids);if(session.freePending.length>1&&session.freePending[0]===session.freeLast)[session.freePending[0],session.freePending[1]]=[session.freePending[1],session.freePending[0]];}
        id=session.freePending[0];
      }else{
        store.meteorRound = MeteorRound.prepare(store.meteorRound, ids, words, store.records, date());
        id = store.meteorRound.pending[0];
        save();
      }
      if (id === undefined) return finish(false,!session.freeFlight);
      session.queue = [id]; session.cursor = 0;
    } else if (session.cursor >= session.queue.length) {
      if (session.mode === "daily") return finish(false);
      const ids =
        session.fixedPool ||
        words.map((_, i) => i).filter((i) => introduced(words[i]));
      const q = VocabularyPractice.infiniteQueue(ids,words,store.records,store.library?.words||{},Date.now(),session.queue.at(-1));
      if(!q.length)return finish(false);
      // Discard consumed rounds; preserve last-word avoidance and lifetime counters.
      session.queue = q;
      session.cursor = 0;
    }
    Object.assign(session, {
      helped: false,
      mistake: false,
      resolved: false,
      paused: false,
      elapsed: 0,
      last: 0,
      coaching: false,
      failureRecorded: false,
      clockSecond: -1,
      errorEpisodes: 0,
      invalidPrefix: false,
      memoryRecorded: false,
      firedLetters: 0,
      accepted: "",
    });
    const w = current();
    $("flight-coach").hidden = true;
    $("arena").classList.remove("is-coaching", "is-danger", "wl-reading-word");
    $("game-study").disabled = false;
    $("answer").removeAttribute("aria-invalid");
    $("answer").value = "";
    $("answer").disabled = false;
    $("check").disabled = false;
    $("feedback").textContent = "";
    $("context").textContent = "";
    $("next").hidden = true;
    $("wl-review-listen").hidden=true;
    $("hint").disabled = false;
    $("reveal").disabled = false;
    $("pause").textContent = "Tạm dừng · 3";
    $("pause-overlay").hidden = true;
    $("meaning").textContent = w.meaning;
    $("enemy-meaning").textContent = w.meaning;
    $("length").textContent =
      `${w.word.replace(/[^a-z]/gi, "").length} chữ cái${w.word.includes(" ") ? " · khoảng trắng được hiển thị bằng dấu chấm" : ""}${w.word.includes("-") ? " · có dấu gạch nối" : ""}${w.quizHint ? " · " + w.quizHint : ""}`;
    renderReview();
    $("enemy").classList.remove("meteor-destroyed","meteor-hit","meteor-hit-soft","meteor-clear");
    $("enemy-art").classList.remove("meteor-hit","meteor-hit-soft","meteor-clear");
    $("guardian-ship").classList.remove("ship-firing");
    $("enemy").style.removeProperty("--label-shift");
    $("enemy").hidden = false;
    $("enemy").style.transform = "translateY(0px)";
    draw();
    $("answer").focus({preventScroll:true});
    if (session.mode === "game") {
      Guardian.question();
      $("enemy").classList.add("meteor-arriving");
      if(!$("g-boss-label").hidden) $("g-boss-label").textContent="THỦ LĨNH";
      $("g-ship-hint").disabled = !GuardianEquipment.ensure(store.guardian)
        .hintCharge;
      session.duration = VocabularyPractice.duration(
        $("speed").value,
        w.word,
        store.records[w.word],
        session.streak,
        Guardian.timeBonus(),
      );
      // The previous target may have been destroyed just before the tab was hidden.
      // Start the next target paused in that case rather than consuming invisible time.
      if (document.hidden) pause();
      else updateFlight();
      frame = requestAnimationFrame(tick);
    }
  }
  function rememberArcade(failed) {
    if (session.mode !== "game" || session.freeFlight || session.memoryRecorded) return 0;
    session.memoryRecorded = true;
    return VocabularyPractice.observe(
      store.records[current().word],
      current().word,
      session.elapsed,
      session.errorEpisodes,
      failed,
    );
  }
  function record(success) {
    const w=current(), old=store.records[w.word] || {stage:0,attempts:0,due:0};
    const now=Date.now();
    if(!session.freeFlight)store.records[w.word]=VocabularyPractice.schedule(old,{success,mode:session.mode,now,today:date()});
    logActivity(session.mode==="game"?"meteor":"review",false);
    save();
  }
  // Word Lab: review pronunciation between meteor targets; not part of the combat timer.
  let flightPronunciationJob = null;
  function stopFlightPronunciation() {
    const job=flightPronunciationJob;if(!job)return;
    flightPronunciationJob=null;clearTimeout(job.timer);WordLabAudio.stop("flight");
  }
  function pronounceFlightWordAndAdvance(finished,word) {
    stopFlightPronunciation();
    const job={started:Date.now(),settled:false};flightPronunciationJob=job;
    const feedback=$("feedback"),base=feedback.textContent.replace(/ · (?:Không phát được giọng đọc\.|Nhẩm lại từ vừa đọc\.)$/u,"");
    const advance=()=>{if(flightPronunciationJob!==job)return;stopFlightPronunciation();if(session===finished&&session.resolved){
      if(!session.freeFlight&&syncMeteor().remaining===0){finish(false,true);return;}
      if(session.checkpointEnabled && session.completed>0 && session.completed%12===0 && session.checkpointAt!==session.completed){
        session.checkpointAt=session.completed;session.checkpoint=true;session.paused=true;
        $("answer").disabled=true;$("pause-overlay").textContent="MỐC NGHỈ";$("pause-overlay").hidden=false;$("pause").textContent="Tiếp tục · 3";
        $("wl-flight-checkpoint").hidden=false;$("wl-flight-checkpoint-copy").textContent=`${session.completed} mục tiêu · ${session.rememberedHits} tự nhớ đạt yêu cầu · ${session.weak.size} từ cần củng cố. ${session.freeFlight?"Luyện tự do, không đổi lịch.":"Tiến độ đã được ghi nhận."}`;
        $("wl-flight-continue").focus({preventScroll:true});return;
      }session.cursor++;nextQuestion();}};
    job.advance=advance;
    if(document.hidden){advance();return;}
    WordLabAudio.speak(word,{auto:true,owner:"flight",done:status=>{
      if(flightPronunciationJob!==job||job.settled)return;job.settled=true;
      feedback.textContent=base+(status==="ok"?" · Nhẩm lại từ vừa đọc.":status==="disabled"?"":" · Không phát được giọng đọc.");
      job.timer=setTimeout(advance,Math.max(status==="ok"?120:0,1000-(Date.now()-job.started)));
    }});
  }
  function stopReviewPronunciation(){WordLabAudio.stop("review");}
  function pronounceReviewWord(word,manual=false){return WordLabAudio.speak(word,{auto:!manual,owner:"review"});}
  $("wl-review-listen").onclick=()=>{if(session?.resolved&&session.mode!=="game"){pronounceReviewWord(current().word,true);$("next").focus({preventScroll:true});}};
  function resolve() {
    if (session.resolved) return;
    // In the arcade the final answer matters; corrected keystrokes are normal.
    const clean =
      !session.helped && (session.mode === "game" || !session.mistake);
    session.resolved = true;
    session.completed++;
    const roundClean = session.mode === "game" && clean && session.errorEpisodes <= METEOR_TYPO_LIMIT;
    if (session.mode === "game" ? roundClean : clean) session.correct++;
    renderReview();
    const wasDue = store.records[current().word]?.due <= Date.now();
    rememberArcade(!roundClean);
    if (session.mode === "game") {
      if(roundClean)session.rememberedHits++;
      session.typoEpisodes+=session.errorEpisodes;
      if(!session.coaching){session.combatMs+=session.elapsed;session.combatCount++;}
      finishRoundWord(roundClean);
    }
    // Keep the main SRS stricter than the game mastery counter; rewards remain unchanged.
    if (!session.failureRecorded) record(session.mode === "game" ? clean && session.errorEpisodes === 0 : clean);
    else if (session.mode === "game") save();
    if (session.mode === "game" ? !roundClean : !clean) session.weak.add(session.queue[session.cursor]);
    if (session.mode === "game") {
      session.streak = clean ? session.streak + 1 : 0;
      renderRound();
      $("arena").classList.add("wl-reading-word");
      flightEffect(clean ? "clear" : "learn");
    }
    if (session.mode === "game") Guardian.onWord(current().word, clean, !session.freeFlight && wasDue);
    if (session.mode === "daily") {
      const id = session.queue[session.cursor];
      if (!store.daily.done.includes(id)) store.daily.done.push(id);
      save();
    }
    // Keep the focused input during a flight transition; the resolved guard blocks extra input.
    $("answer").disabled = session.mode !== "game";
    $("check").disabled = true;
    $("hint").disabled = true;
    $("reveal").disabled = true;
    $("feedback").textContent = clean
      ? "Chính xác! Bạn đã tự nhớ được từ này."
      : "Đã xem lại. Từ này được hẹn ôn trong tối đa 10 phút.";
    if(session.mode!=="game" && clean) $("feedback").textContent += wasDue ? " Đã cập nhật lịch ôn." : " Luyện trước hạn, giữ nguyên lịch ôn.";
    if (session.mode === "game") {
      const item = store.meteorRound?.items[session.queue[session.cursor]];
      $("feedback").textContent = session.freeFlight ? (roundClean?"Tự nhớ đúng · luyện tự do, không đổi lịch.":"Đã củng cố · luyện tự do.") : roundClean
        ? (item.hits === 3 ? `Đạt 3/3! Nghỉ đến ${meteorDate(MeteorRound.dateOf(item.nextReview))}.` : `Tự nhớ đúng · ${item.hits}/3 lần.`)
        : "Chưa cộng lượt đúng; từ này sẽ xuất hiện lại.";
      if (!session.helped && session.errorEpisodes > METEOR_TYPO_LIMIT) {
        $("feedback").textContent = `${session.errorEpisodes} lần gõ nhầm · ${session.freeFlight ? "Chưa đạt yêu cầu tự nhớ." : "Không cộng lượt; từ này sẽ xuất hiện lại."}`;
      } else if (roundClean && session.errorEpisodes > 0) {
        $("feedback").textContent += ` (${session.errorEpisodes} lần gõ nhầm vẫn được chấp nhận.)`;
      }
    }
    $("context").textContent = current().context;
    $("next").hidden = session.mode === "game";
    $("wl-review-listen").hidden=session.mode==="game";
    cancelAnimationFrame(frame);
    if (session.mode === "game") {
      const finished=session;
      $("answer").value = current().word;
      pronounceFlightWordAndAdvance(finished, current().word);
      return;
    }
    if (!pronounceReviewWord(current().word)) tone(720);
    $("next").focus();
  }
  function finishRoundWord(correct) {
    const id = session.queue[session.cursor];
    if(session.freeFlight){session.freePending.shift();session.freeLast=id;return;}
    MeteorRound.answer(store.meteorRound,id,correct,date());
    store.records[current().word].meteorFresh = false;
  }
  function renderRound() {
    if(session.freeFlight){
      $("flight-leg").textContent="LUYỆN TỰ DO";
      $("flight-goal").textContent=`${session.completed} mục tiêu`;
      $("meteor-round-progress").hidden=true;return;
    }
    const state = store.meteorRound, stat = MeteorRound.stats(state,familiarIds(),date());
    const item = state.items[session.queue[session.cursor]];
    $("flight-leg").textContent = `LUYỆN THEO LỊCH · lượt ${stat.pass}`;
    $("flight-goal").textContent = `${stat.done}/${stat.total} ổn định · ${stat.due} đến hạn`;
    $("meteor-round-meter").max = Math.max(1,stat.total);
    $("meteor-round-meter").value = stat.done;
    $("meteor-word-target").textContent = `Từ này: ${item.hits}/3 · Sai ${session.errorEpisodes}/${METEOR_TYPO_LIMIT}${session.errorEpisodes > METEOR_TYPO_LIMIT ? " · Không tính lượt" : ""}`;
  }
  function updateFlight() {
    if (!session || session.mode !== "game") return;
    const second = Math.max(
      0,
      Math.ceil((session.duration - session.elapsed) / 1000),
    );
    session.clockSecond = second;
    renderRound();
    const shields =
      "◆ ".repeat(session.shields) + "◇ ".repeat(3 - session.shields);
    $("flight-shields").dataset.remaining=String(session.shields);
    if ($("flight-shields").textContent !== shields) {
      $("flight-shields").textContent = shields;
      $("flight-shields").setAttribute(
        "aria-label",
        `${session.shields} lá chắn còn lại`,
      );
    }
    FlightClock.paint(
      second,
      session.coaching ? "coaching" : session.paused ? "paused" : "running",
    );
    $("flight-timebar").value = Math.max(
      0,
      100 * (1 - session.elapsed / session.duration),
    );
    $("flight-pace").textContent = session.coaching
      ? "Không giới hạn thời gian"
      : store.records[current().word]?.stage === 0
        ? "Nhịp làm quen"
        : "Nhịp theo độ quen từ";
  }
  function studyWord(timedOut = false) {
    if (
      !session ||
      session.mode !== "game" ||
      session.resolved ||
      session.paused ||
      session.coaching
    )
      return;
    cancelAnimationFrame(frame);
    resetFlightFx(true);
    session.coaching = session.helped = true;
    session.streak = 0;
    session.weak.add(session.queue[session.cursor]);
    if (!session.failureRecorded) {
      rememberArcade(true);
      record(false);
      session.failureRecorded = true;
    }
    Guardian.mistake();
    $("flight-coach").hidden = false;
    $("coach-word").textContent = `${current().word} — ${current().meaning}`;
    $("coach-context").textContent = current().context;
    $("arena").classList.remove("is-danger");
    $("arena").classList.add("is-coaching");
    $("enemy").style.removeProperty("--label-shift");
    $("game-study").disabled = true;
    $("g-ship-hint").disabled = true;
    $("feedback").textContent = timedOut
      ? `Mất 1 lá chắn · còn ${session.shields}/3. Học lại từ này rồi bay tiếp nhé.`
      : "Xem từ cũng là học. Lượt này không tăng combo, xu hay vé từ đúng.";
    updateFlight();
    $("answer").focus({ preventScroll: true });
  }
  // Visual effects only. One RAF for all flying tracers; no delayed callback can hit the next word.
  const flightMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const flightMobile = matchMedia("(max-width:720px)");
  const flightQualityKey="wl-flight-quality-v2";
  const qualitySelect=$("wl-flight-quality"), qualityStatus=$("wl-flight-quality-status");
  const impactToggle=$("wl-flight-impact-audio");
  const impactQuick=$("wl-impact-quick"), audioState=$("wl-impact-state");
  let flightQuality="auto", impactEnabled=true, impactVolume=50;
  const impactVolumeInput=$("wl-flight-impact-volume"), impactVolumeValue=$("wl-flight-impact-volume-value");
  const impactPreview=$("wl-impact-preview"), impactFinalPreview=$("wl-impact-preview-final"), impactPreviewStatus=$("wl-impact-preview-status");
  const qualityOptions=["auto","full","lite"];
  try {
    const q=localStorage.getItem(flightQualityKey), old=localStorage.getItem("wl-flight-quality-v1");
    if(qualityOptions.includes(q)) flightQuality=q;
    else if(q==="static" || ["lite","static"].includes(old)) flightQuality="lite";
    // Retire the old travel-off preference; travel is now part of the flight scene.
    localStorage.removeItem("wl-flight-travel-v1");
    impactEnabled=localStorage.getItem("wl-flight-impact-v1")!=="off";
    const savedVolume=localStorage.getItem("wl-flight-impact-volume-v1");
    if(savedVolume!==null && /^\d{1,3}$/.test(savedVolume)) impactVolume=Math.min(100,Number(savedVolume));
    if(q==="static")localStorage.setItem(flightQualityKey,"lite");
  } catch {}
  // The straight bolt is essential feedback, even in the light mode or OS reduced motion.
  function effectiveFlightQuality(){return flightMotion.matches || flightQuality==="lite" ? "lite":"full";}
  function flightIsLite(){return effectiveFlightQuality()==="lite";}
  function refreshFlightQuality(){
    const mode=effectiveFlightQuality();
    $("arena").dataset.fxQuality=mode;
    $("arena").dataset.travel="on";
    refreshImpactState();
    qualitySelect.value=flightQuality;
    impactToggle.checked=impactEnabled;
    impactVolumeInput.value=String(impactVolume);impactVolumeInput.disabled=!impactEnabled;impactVolumeValue.textContent=`${impactVolume}%`;
    refreshImpactPreview();
    qualityStatus.textContent=(mode==="lite"?"Nhẹ: luôn có đạn bay, giảm hạt và rung.":"Đầy đủ: luôn có đạn bay, phản lực và mảnh vỡ.")+(flightMotion.matches?" Hệ thống giảm chuyển động: vệt bay chậm và ít hơn; vẫn giữ du hành và đạn bay.":"");
  }
  function saveFlightOption(key,value){try{localStorage.setItem(key,value);}catch{qualityStatus.textContent+=" Không lưu được lựa chọn cho lần mở sau.";}}
  qualitySelect.onchange=()=>{if(qualityOptions.includes(qualitySelect.value)){flightQuality=qualitySelect.value;refreshFlightQuality();saveFlightOption(flightQualityKey,flightQuality);}};
  impactQuick.onclick=()=>{if(!impactVolume){impactVolume=50;saveFlightOption("wl-flight-impact-volume-v1","50");impactToggle.checked=true;}else impactToggle.checked=!impactEnabled;impactToggle.onchange();if(session?.mode==="game"&&!session.paused)$("answer").focus({preventScroll:true});};
  impactToggle.onchange=()=>{impactEnabled=impactToggle.checked;refreshFlightQuality();saveFlightOption("wl-flight-impact-v1",impactEnabled?"on":"off");if(!impactEnabled)stopImpactAudio();else prepareImpactAudio();};
  impactVolumeInput.oninput=()=>{impactVolume=Math.max(0,Math.min(100,Number(impactVolumeInput.value)||0));impactVolumeValue.textContent=`${impactVolume}%`;refreshImpactPreview();refreshImpactState();if(!impactVolume)stopImpactAudio();};
  impactVolumeInput.onchange=()=>saveFlightOption("wl-flight-impact-volume-v1",String(impactVolume));
  impactPreview.onclick=()=>previewImpact(false);
  impactFinalPreview.onclick=()=>previewImpact(true);
  flightMotion.addEventListener?.("change",()=>{refreshFlightQuality();if(flightMotion.matches){stopLaunchMotion();stopImpactMotion();}});
  refreshFlightQuality();
  let flightShots = [], flightFxFrame = 0, flightBurst = null;
  let flightLaunchAnimations = [], flightImpactAnimation = null;
  // One expiration scheduler for temporary effects; no per-particle timers survive a reset.
  const flightExpiry=new Map();let flightExpiryTimer=0;
  function scheduleFxExpiry(){
    clearTimeout(flightExpiryTimer);flightExpiryTimer=0;
    let soon=Infinity;
    for(const [node,deadline] of flightExpiry){
      if(!node.isConnected){flightExpiry.delete(node);continue;}
      soon=Math.min(soon,deadline);
    }
    if(soon!==Infinity)flightExpiryTimer=setTimeout(()=>{
      const now=performance.now();
      for(const [node,deadline] of flightExpiry)if(deadline<=now||!node.isConnected){node.remove();flightExpiry.delete(node);}
      scheduleFxExpiry();
    },Math.max(1,Math.ceil(soon-performance.now())));
  }
  function clearFxExpiry(){clearTimeout(flightExpiryTimer);flightExpiryTimer=0;flightExpiry.clear();}
  let flightTravelLimit=null;
  const invalidateFlightTravel=()=>{flightTravelLimit=null;};
  if(typeof ResizeObserver==="function") {
    const flightResize=new ResizeObserver(invalidateFlightTravel);
    for(const id of ["arena","enemy","enemy-art","guardian-ship"]) flightResize.observe($(id));
  }
  window.addEventListener("resize",invalidateFlightTravel,{passive:true});
  window.visualViewport?.addEventListener("resize",invalidateFlightTravel,{passive:true});
  function resetFlightFx(preserveMarks=false) {
    if(!preserveMarks) clearImpactMarks();
    stopLaunchMotion();
    stopImpactMotion();
    stopImpactAudio();lastImpactAt=-Infinity;
    cancelAnimationFrame(flightFxFrame); flightFxFrame = 0;
    flightShots = []; flightBurst = null;
    invalidateFlightTravel();
    $("enemy").classList.remove("meteor-arriving");
    clearFxExpiry();
    $("flight-effects").replaceChildren();
    $("enemy").classList.remove("meteor-destroyed","wl-final-break","wl-pause-settled");
    for(const prop of ["--final-x","--final-y","--final-rot"]) $("enemy-art").style.removeProperty(prop);
    $("enemy-art").classList.remove("meteor-hit","meteor-hit-soft","meteor-clear");
    $("guardian-ship").classList.remove("ship-firing","shield-hit");
    $("flight-shields").classList.remove("shield-lost");
    $("arena").classList.remove("shield-breach");
    $("enemy-art").style.removeProperty("--wl-impact-x");
    $("enemy-art").style.removeProperty("--wl-impact-r");
  }
  // Pause/hidden tabs settle accepted visual contacts without touching learning or rewards.
  function settleFlightFxForPause() {
    if(session?.mode!=="game")return;
    const enemy=$("enemy"), wasDestroyed=enemy.classList.contains("meteor-destroyed"), burst=flightBurst;
    if(flightShots.length){const g=flightGeometry();for(const shot of flightShots)addImpactMark(flightContact(g));}
    resetFlightFx(true);
    if(wasDestroyed || (burst && session.resolved))enemy.classList.add("meteor-destroyed","wl-pause-settled");
  }
  function pulseClass(node, className) {
    node.classList.remove(className);
    void node.offsetWidth;
    node.classList.add(className);
  }
  function flightGeometry() {
    const layer = $("flight-effects").getBoundingClientRect();
    const t = $("enemy-art").getBoundingClientRect();
    const ship = $("guardian-ship").getBoundingClientRect();
    const art=$("enemy-art"),svg=art.querySelector("svg");
    return {x:t.left+t.width/2-layer.left,y:t.top+t.height/2-layer.top,contactY:t.top+t.height*.76-layer.top,
      sx:ship.left+ship.width/2-layer.left,sy:ship.top+ship.height*.26-layer.top,
      layer, targetMatrix:svg?.getScreenCTM(),targetId:art.querySelector("[data-gear-art]")?.dataset.gearArt};
  }
  function flightContact(g) {
    const matrix=g.targetMatrix;
    if(!matrix)return {x:g.x,y:g.contactY};
    const id=g.targetId;
    // Fixed centerline contact on the lower silhouette; no per-letter aim spread.
    const lx=80;
    const ly=id==="target-meteor"?106.4:id==="target-jelly"?74:88;
    const pt=new DOMPoint(lx,ly).matrixTransform(matrix),layer=g.layer;
    return {x:g.x,y:pt.y-layer.top,lx,ly};
  }
  // Decals live inside the moving SVG, never in the arena overlay or saved learning data.
  const MAX_IMPACT_MARKS=10;
  function clearImpactMarks(){
    $("enemy-art").querySelectorAll(".wl-impact-marks").forEach(el=>el.remove());
  }
  function svgPart(tag,attrs){
    const el=document.createElementNS("http://www.w3.org/2000/svg",tag);
    for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));
    return el;
  }
  function addImpactMark(contact){
    const svg=$("enemy-art").querySelector("svg");
    if(!svg || !Number.isFinite(contact.lx) || !Number.isFinite(contact.ly))return;
    const rock=!!svg.querySelector(".wl-rock-body"), jelly=$("enemy-art").querySelector('[data-gear-art="target-jelly"]');
    let layer=svg.querySelector(".wl-impact-marks");
    if(!layer){
      layer=svgPart("g",{class:"wl-impact-marks","aria-hidden":"true","pointer-events":"none"});
      // Reuse the rock's existing silhouette clip so scars can never float beyond the edge.
      const clip=svg.querySelector('clipPath[id$="-rockclip"]');
      if(clip)layer.setAttribute("clip-path",`url(#${clip.id})`);
      svg.append(layer);
    }
    // A small inset leaves the crater on the surface rather than outside the outline.
    const x=contact.lx+(80-contact.lx)*.12,y=contact.ly-5.5;
    const sequence=Number(layer.dataset.sequence||0);layer.dataset.sequence=String(sequence+1);
    while(layer.childElementCount>=MAX_IMPACT_MARKS)layer.firstElementChild.remove();
    const scale=[.88,1.08,.78,1,.92][sequence%5],rotation=[-14,21,-35,7,36][sequence%5];
    const mark=svgPart("g",{class:`wl-impact-mark ${rock?"wl-mark-rock":jelly?"wl-mark-energy":"wl-mark-metal"}`,transform:`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rotation}) scale(${scale})`,"data-hit":sequence+1});
    mark.style.setProperty("--mark-beam",flightBeamColor());
    if(rock){
      mark.append(svgPart("path",{class:"wl-mark-rim",d:"M-5 -1 -3 -4 1 -5 5 -2 4 2 0 4 -4 2Z"}),svgPart("path",{class:"wl-mark-pit",d:"M-3.5 -1 -1.5 -3 2 -2.6 3.2 0 1 2.5 -2 1.8Z"}),svgPart("path",{class:"wl-mark-edge",d:"M-4 1 -1 3 3 2 M3 -2 5 -4"}));
    }else if(jelly){
      mark.append(svgPart("path",{class:"wl-mark-glow",d:"M-4 1 -1 -3 1 -1 4 -2 2 1 0 3Z"}),svgPart("path",{class:"wl-mark-energy-line",d:"M-2 1 0 -2 1 0 3 -1"}));
    }else{
      mark.append(svgPart("path",{class:"wl-mark-scorch",d:"M-5 0 -2 -3 2 -2 5 0 1 3 -2 2Z"}),svgPart("path",{class:"wl-mark-metal-edge",d:"M-3 -1 1 -2.3 3 0"}));
    }
    layer.append(mark);
  }
  // Fixed centerline muzzle for every ship; recoil remains visual only.
  function flightMuzzle(g) {
    const ship=$("guardian-ship"), svg=ship.querySelector("svg"), art=ship.querySelector("[data-gear-art]");
    const noseY={"ship-scout":8,"ship-kite":10,"ship-manta":18,"ship-phoenix":17}[art?.dataset.gearArt] ?? 8;
    const matrix=svg?.getScreenCTM();
    if(!matrix) return {x:g.sx,y:g.sy};
    const p=new DOMPoint(80,noseY).matrixTransform(matrix);
    return {x:g.sx,y:p.y-g.layer.top};
  }
  function placeFx(node, x, y) {
    node.style.left = `${x}px`; node.style.top = `${y}px`;
  }
  function flightBeamColor() {
    return {
      "trail-mint":"#9ce6c0",
      "trail-rose":"#ffa5d2",
      "trail-gold":"#ffbd68",
      "trail-sapphire":"#86bbdd"
    }[$("arena").dataset.trail || "trail-mint"] || "#9ce6c0";
  }
  function addFlightFx(node, ttl) {
    const layer = $("flight-effects");
    // Keep the DOM bounded even when letters are entered unusually fast.
    if (layer.childElementCount >= 44) return;
    layer.append(node);
    flightExpiry.set(node,performance.now()+ttl);
    scheduleFxExpiry();
  }
  // Launch feedback is local to the hull. Never move the ship's layout box or the HUD.
  function stopLaunchMotion() {
    for (const animation of flightLaunchAnimations) animation.cancel();
    flightLaunchAnimations = [];
  }
  function launchFeedback(muzzle,angle) {
    const ship=$("guardian-ship"), hull=ship.querySelector(".gear-art");
    const flash=document.createElement("span");flash.className="wl-muzzle-flash";
    flash.style.setProperty("--beam",flightBeamColor());
    flash.style.setProperty("--launch-angle",`${angle}rad`);
    // Tiny spent energy flecks, not physical shell casings. Full quality only.
    if(!flightIsLite())for(let i=0;i<2;i++){
      const fleck=document.createElement("i");fleck.className="wl-launch-fleck";
      fleck.style.setProperty("--fleck-y",`${i===0?-8:9}px`);
      fleck.style.setProperty("--fleck-x",`${i===0?-13:-18}px`);flash.append(fleck);
    }
    placeFx(flash,muzzle.x,muzzle.y);addFlightFx(flash,flightIsLite()?110:175);
    if(!hull || typeof hull.animate!=="function" || flightMotion.matches) return;
    // Continue from the previous kick, bounded to one kick even on bulk input.
    const previous=getComputedStyle(hull).translate;
    const [px,py]=previous==="none"?[0,0]:previous.split(/\s+/).map(parseFloat);
    const magnitude=(flightMobile.matches?4.2:6)*(flightIsLite()?.55:1);
    const clamp=n=>Math.max(-magnitude,Math.min(magnitude,Number.isFinite(n)?n:0));
    const dx=-Math.cos(angle)*magnitude,dy=-Math.sin(angle)*magnitude;
    const shift=(x,y)=>`${x.toFixed(2)}px ${y.toFixed(2)}px`;
    stopLaunchMotion();
    flightLaunchAnimations.push(hull.animate([
      {translate:shift(clamp(px),clamp(py)),offset:0,easing:"cubic-bezier(.08,.78,.23,1)"},
      {translate:shift(dx,dy),offset:.13,easing:"ease-out"},
      {translate:shift(dx*.20,dy*.20),offset:.62,easing:"ease-out"},
      {translate:"0px 0px",offset:1}
    ],{duration:150,fill:"none"}));
    for(const plume of flightIsLite()?[]:hull.querySelectorAll(".wl-engine-plume")){
      // Individual CSS scale combines with the existing idle transform.
      flightLaunchAnimations.push(plume.animate([
        {scale:"1 1",offset:0},{scale:".90 1.32",offset:.16},
        {scale:".98 1.06",offset:.65},{scale:"1 1",offset:1}
      ],{duration:145,fill:"none",easing:"ease-out"}));
    }
  }
  function cancelLaunchFeedback() {
    stopLaunchMotion();
    $("flight-effects").querySelectorAll(".wl-muzzle-flash,.wl-static-muzzle").forEach(el=>el.remove());
  }
  // Reduced motion: local, stationary feedback. Never draw a ship-to-target line.
  function staticFlightFeedback(g,muzzle,kind) {
    const layer=$("flight-effects");
    layer.querySelectorAll(muzzle?".wl-static-muzzle,.wl-static-impact":".wl-static-impact").forEach(el=>el.remove());
    if(muzzle) {
      const mark=document.createElement("span");mark.className="wl-static-muzzle";
      mark.style.setProperty("--beam",flightBeamColor());placeFx(mark,muzzle.x,muzzle.y);addFlightFx(mark,150);
    }
    const hit=document.createElement("span");
    hit.className=`wl-static-impact${kind==="clear"?" is-clear":""}`;
    hit.style.setProperty("--beam",flightBeamColor());
    const contact=kind==="hit"?flightContact(g):g;placeFx(hit,contact.x,contact.y);
    if(kind==="hit" && muzzle)addImpactMark(contact);
    addFlightFx(hit,kind==="hit"?320:650);
  }
  function stopImpactMotion() {
    if(flightImpactAnimation) flightImpactAnimation.cancel();
    flightImpactAnimation=null;
    $("enemy-art").classList.remove("meteor-hit");
  }
  function impactRecoil(contact,g,count) {
    const art=$("enemy-art"), hull=art.querySelector(".gear-art");
    if(!hull || typeof hull.animate!=="function" || flightMotion.matches || session?.paused)return;
    const boss=$("arena").classList.contains("g-boss"), mobile=flightMobile.matches;
    const magnitude=(mobile?8:12)*(flightIsLite()?.55:1)*(boss?.57:1)*Math.min(1.08,1+(count-1)*.025);
    const dx=Math.cos(contact.angle)*magnitude,dy=Math.sin(contact.angle)*magnitude;
    const torque=Math.max(-1,Math.min(1,((contact.x-g.x)*Math.sin(contact.angle)-(contact.y-g.y)*Math.cos(contact.angle))/18));
    const rot=torque*(boss?2.4:4.5);
    const computed=getComputedStyle(hull), prev=computed.translate.split(/\s+/).map(parseFloat), prevRot=parseFloat(computed.rotate)||0;
    const cap=(n,m)=>Math.max(-m,Math.min(m,Number.isFinite(n)?n:0));
    const shift=(x,y)=>`${x.toFixed(2)}px ${y.toFixed(2)}px`;
    const pose=(k,offset,easing)=>({translate:shift(dx*k,dy*k),rotate:`${(rot*k).toFixed(2)}deg`,offset,easing});
    stopImpactMotion(); art.classList.add("meteor-hit");
    const anim=hull.animate([
      {translate:shift(cap(prev[0],13),cap(prev[1],13)),rotate:`${cap(prevRot,5)}deg`,offset:0,easing:"cubic-bezier(.12,.78,.22,1)"},
      pose(1,.10,"ease-out"),pose(-.18,.46,"ease-in-out"),pose(.065,.72,"ease-out"),pose(0,1,"linear")
    ],{duration:boss?230:205,fill:"none"});
    flightImpactAnimation=anim;
    anim.onfinish=()=>{if(flightImpactAnimation===anim){flightImpactAnimation=null;art.classList.remove("meteor-hit");}};
  }
  function spawnFlightImpact(x,y,kind,angle=-Math.PI/2) {
    const impact = document.createElement("span");
    impact.className = `wl-contact-flash wl-contact-${kind}`;
    impact.style.setProperty("--beam", flightBeamColor());
    impact.style.setProperty("--contact-angle",`${angle}rad`);
    placeFx(impact,x,y); addFlightFx(impact,kind==="hit"?175:300);
    if(kind==="hit") {
      const rock=!!$("enemy-art").querySelector(".wl-rock-body");
      const sparks=document.createElement("span");sparks.className="wl-hit-sparks";
      sparks.style.setProperty("--beam",flightBeamColor());placeFx(sparks,x,y);
      const existing=$("flight-effects").querySelectorAll(".wl-hit-sparks i").length;
      const particleLimit=flightIsLite()?(flightMobile.matches?8:12):(flightMobile.matches?21:32);
      const count=Math.min(flightIsLite()?3:(rock?7:5),Math.max(0,particleLimit-existing));
      for(let i=0;i<count;i++) {
        const bit=document.createElement("i"),dust=rock&&i>=4;
        const spread=[-1.16,-.42,.52,1.20,-.83,.24,1.40][i];
        const a=angle+Math.PI+spread, radius=dust?17+(i%3)*7:23+(i%3)*10;
        if(dust)bit.className="wl-rock-chip";
        bit.style.setProperty("--dx",`${Math.cos(a)*radius}px`);
        bit.style.setProperty("--dy",`${Math.sin(a)*radius}px`);
        bit.style.setProperty("--spin",`${a}rad`);
        bit.style.setProperty("--spark-len",`${(flightMobile.matches?.8:1)*[13,9,16,11,5,4,6][i]}px`);
        bit.style.setProperty("--spark-ms",`${dust?290+(i%3)*20:190+(i%3)*35}ms`);
        sparks.append(bit);
      }
      if(count)addFlightFx(sparks,360);
    }
  }
  // Final contact is resolved visually, never used to delay pronunciation or learning.
  function spawnFinalBurst(g,contact) {
    const art=$("enemy-art"), rock=!!art.querySelector(".wl-rock-body"), jelly=!!art.querySelector('[data-gear-art="target-jelly"]');
    const material=rock?"rock":jelly?"energy":"metal";
    const mobile=flightMobile.matches;
    const angle=contact?.angle??-Math.PI/2, ux=Math.cos(angle),uy=Math.sin(angle);
    const hit=document.createElement("span");hit.className="wl-contact-flash wl-contact-final";
    hit.style.setProperty("--beam",flightBeamColor());
    hit.style.setProperty("--contact-angle",`${angle}rad`);
    placeFx(hit,contact?.x??g.x,contact?.y??g.y);addFlightFx(hit,265);
    const debris=document.createElement("span");debris.className="meteor-debris wl-final-debris";debris.dataset.material=material;
    debris.style.setProperty("--beam",flightBeamColor());placeFx(debris,g.x,g.y);
    const count=flightIsLite()?(mobile?4:5):(mobile?7:9), sizeScale=mobile?.82:1;
    for(let i=0;i<count;i++){
      const bit=document.createElement("i"),a=angle+i*Math.PI*2/count+(i%2?.12:-.12),r=(40+(i%3)*11)*sizeScale;
      const dx=Math.cos(a)*r+ux*15*sizeScale,dy=Math.sin(a)*r+uy*15*sizeScale;
      bit.style.setProperty("--dx",`${dx.toFixed(2)}px`);bit.style.setProperty("--dy",`${dy.toFixed(2)}px`);
      const startRadius=(13+(i%3)*3)*sizeScale;
      bit.style.setProperty("--start-x",`${(Math.cos(a)*startRadius).toFixed(2)}px`);bit.style.setProperty("--start-y",`${(Math.sin(a)*startRadius).toFixed(2)}px`);
      bit.style.setProperty("--start-rot",`${i*37-80}deg`);
      bit.style.setProperty("--spin",`${(i%2?1:-1)*(55+i*19)}deg`);bit.style.setProperty("--size",`${(12+i%3*3)*sizeScale}px`);
      bit.style.setProperty("--fragment-ms",`${395+(i%3)*55}ms`);debris.append(bit);
    }
    addFlightFx(debris,545);
    art.style.setProperty("--final-x",`${ux*7}px`);art.style.setProperty("--final-y",`${uy*7}px`);
    art.style.setProperty("--final-rot",`${ux*5}deg`);
  }
  function completeFlightFx(kind, geometry, contact=null) {
    const layer=$("flight-effects"),enemy=$("enemy"),art=$("enemy-art");
    // Reserve room for the contact and fragments, including after rapid bulk input.
    while(layer.childElementCount>41)layer.firstElementChild.remove();
    if(!document.hidden) {
      if(session?.paused) staticFlightFeedback(geometry,null,kind);
      else if(kind==="clear") {
        // Replace ordinary hit flashes with one readable final burst.
        layer.querySelectorAll(".impact-hit,.wl-contact-hit,.wl-hit-sparks").forEach(el=>el.remove());
        spawnFinalBurst(geometry,contact);enemy.classList.add("wl-final-break");
      }
      else spawnFlightImpact(geometry.x,geometry.y,kind);
    }
    enemy.classList.add("meteor-destroyed");
  }
  function flightFxTick(now) {
    flightFxFrame=0;
    if(!session || session.mode!=="game" || document.hidden) {
      const burst=flightBurst; resetFlightFx(true);
      if(burst && session?.resolved) completeFlightFx(burst,flightGeometry());
      return;
    }
    const g=flightGeometry(); const contacts=[];
    flightShots=flightShots.filter(shot=>{
      const target=flightContact(g);
      const t=Math.min(1,Math.max(0,(now-shot.start)/shot.duration));
      shot.node.style.visibility=now<shot.start?"hidden":"visible";
      if(t>=1){shot.node.remove();contacts.push({...target,angle:Math.atan2(target.y-shot.y,target.x-shot.x),final:!!shot.final});return false;}
      // Straight centerline flight; only vertical target movement is tracked. Short tail stays detached.
      const dx=target.x-shot.x,dy=target.y-shot.y;
      const x=shot.x+dx*t,y=shot.y+dy*t,angle=Math.atan2(dy,dx);
      const emergence=Math.max(.035,Math.min(1,Math.hypot(x-shot.x,y-shot.y)/shot.length));
      shot.node.style.transform=`translate(${x}px,${y}px) rotate(${angle}rad) scaleX(${emergence}) translate(-100%,-50%)`;
      return true;
    });
    // Persistent marks follow every landing, even when transient sparks are suppressed.
    for(const hit of contacts)addImpactMark(hit);
    // Each landing has a surface contact; bound the visual cost for bulk input.
    if(contacts.length && !session.paused){
      playImpactAudio(contacts.some(hit=>hit.final));
      for(const hit of contacts.filter(hit=>!hit.final).slice(-5))spawnFlightImpact(hit.x,hit.y,"hit",hit.angle);
      if(!flightBurst || flightShots.length)impactRecoil(contacts.at(-1),g,contacts.length);
    }
    if(flightBurst && !flightShots.length) {
      stopImpactMotion(); completeFlightFx(flightBurst,g,contacts.find(hit=>hit.final)||contacts.at(-1)); flightBurst=null;
    }
    if(flightShots.length || flightBurst) flightFxFrame=requestAnimationFrame(flightFxTick);
  }
  function flightEffect(kind, count=1) {
    const reduced=document.hidden;
    const g=flightGeometry();
    if(kind!=="shot") {
      if(reduced || !flightShots.length) completeFlightFx(kind,g);
      else {
        flightBurst=kind;
        if(kind==="clear"){
          // Keep the last accepted letter the last landing even when a whole word is entered at once.
          const shot=flightShots.at(-1),deadline=Math.max(...flightShots.map(s=>s.start+s.duration));
          shot.final=true;shot.duration=Math.max(shot.duration,deadline-shot.start);
          shot.node.classList.add("wl-finisher-shot");
        }
      }
    } else if(!reduced) {
      const batch=document.createDocumentFragment(),fresh=[];
      let lastMuzzle=null,lastAngle=0;
      // Resolve the same target and layer geometry once for the whole accepted input batch.
      for(let i=0;i<count;i++){
        const muzzle=flightMuzzle(g),target=flightContact(g);
        const angle=Math.atan2(target.y-muzzle.y,target.x-muzzle.x), distance=Math.hypot(target.x-muzzle.x,target.y-muzzle.y);
        if(flightShots.length+fresh.length>=48){addImpactMark(target);continue;}
        const shot=document.createElement("span");shot.className="wl-flight-bolt";
        const length=Math.min(flightMobile.matches?44:56,Math.max(14,distance*.30));
        shot.style.width=`${length}px`;
        const tail=document.createElement("i"),head=document.createElement("b");
        tail.className="wl-bolt-tail";head.className="wl-bolt-head";shot.append(tail,head);
        shot.dataset.trail=$("arena").dataset.trail || "trail-mint";
        shot.style.setProperty("--beam",flightBeamColor());
        shot.style.transform=`translate(${muzzle.x}px,${muzzle.y}px) rotate(${angle}rad) scaleX(.035) translate(-100%,-50%)`;
        batch.append(shot);
        fresh.push({node:shot,x:muzzle.x,y:muzzle.y,length,start:0,duration:Math.max(flightMobile.matches?210:250,Math.min(flightMobile.matches?350:430,distance/1.08))});
        lastMuzzle=muzzle;lastAngle=angle;
      }
      if(fresh.length){
        $("flight-effects").append(batch);
        const start=performance.now();
        fresh.forEach((shot,i)=>{shot.start=start+Math.min(i*13,78);flightShots.push(shot);});
        // One recoil per input event. Individual letter input still gives one launch per letter.
        launchFeedback(lastMuzzle,lastAngle);
      }
    }
    if(!flightFxFrame && (flightShots.length || flightBurst)) flightFxFrame=requestAnimationFrame(flightFxTick);
  }
  function shieldImpact() {
    cancelLaunchFeedback();
    const hud=$("flight-shields"), ship=$("guardian-ship");
    pulseClass(hud,"shield-lost");
    pulseClass($("arena"),"shield-breach");
    if(flightMotion.matches || document.hidden) return;
    pulseClass(ship,"shield-hit");
    const a=$("flight-effects").getBoundingClientRect(), b=ship.getBoundingClientRect();
    const ring=document.createElement("span");ring.className="wl-shield-wave";
    placeFx(ring,b.left+b.width/2-a.left,b.top+b.height*.42-a.top);
    addFlightFx(ring,480);
  }
  $("game-study").onclick = () => studyWord();
  $("coach-listen").onclick = () => {
    if(!session?.coaching||session.paused||session.resolved)return;
    WordLabAudio.speak(current().word,{owner:"coach",done:status=>{if(status!=="ok")$("feedback").textContent="Không phát được giọng đọc.";}});
  };
  function tick(now) {
    if (
      !session ||
      session.mode !== "game" ||
      session.resolved ||
      session.coaching
    )
      return;
    if (!session.paused) {
      if (session.last) session.elapsed += Math.max(0, now - session.last);
      const ratio = session.elapsed / session.duration;
      // Layout distance is invariant during a flight, unless the arena/word/viewport resizes.
      // Older browsers without ResizeObserver retain the original measurement path.
      if(flightTravelLimit===null || typeof ResizeObserver!=="function") flightTravelLimit =
        $("guardian-ship").offsetTop -
        $("enemy").offsetTop -
        $("enemy-art").offsetTop - $("enemy-art").offsetHeight;
      const max=flightTravelLimit;
      $("enemy").style.transform =
        `translateY(${Math.max(0, max) * Math.min(1, ratio) * (0.9 + 0.1 * Math.min(1, ratio))}px)`;
      const second = Math.ceil((session.duration - session.elapsed) / 1000);
      if (second !== session.clockSecond) updateFlight();
      $("arena").classList.toggle("is-danger", ratio >= 0.78);

      if (ratio >= 1) {
        session.shields--;
        session.timeouts++;
        updateFlight();
        if (!session.shields) {
          Guardian.mistake();
          session.weak.add(session.queue[session.cursor]);
          rememberArcade(true);
          session.typoEpisodes+=session.errorEpisodes;
          session.combatMs+=session.elapsed;session.combatCount++;
          finishRoundWord(false);
          record(false);
          // Commit the failed target first; the final visual beat must not allow more input.
          session.impactEnding=true;session.resolved=true;
          $("answer").disabled=true;$("game-study").disabled=true;$("g-ship-hint").disabled=true;
          $("feedback").textContent="Hết lá chắn · trở về trạm.";
          resetFlightFx();shieldImpact();
          const ending=session;
          if(flightMotion.matches || document.hidden)return finish(true);
          setTimeout(()=>{if(session===ending)finish(true);},300);
          return;
        }
        studyWord(true);shieldImpact();return;
      }
    }
    session.last = now;
    frame = requestAnimationFrame(tick);
  }
  function pause() {
    if (!session) return;
    if(session.checkpoint){session.checkpoint=false;session.paused=false;session.cursor++;nextQuestion();return;}
    // A pronunciation break is a real pauseable state, not combat time.
    if (session.resolved) {
      if (session.mode !== "game" || (!flightPronunciationJob && !session.paused)) return;
      if (session.paused) {
        session.paused = false;
        $("pause-overlay").hidden = true;
        $("pause").textContent = "Tạm dừng · 3";
        $("answer").disabled = false;
        $("answer").focus({preventScroll:true});
        pronounceFlightWordAndAdvance(session, current().word);
      } else {
        stopFlightPronunciation();
        session.paused = true;
        settleFlightFxForPause();
        $("pause-overlay").hidden = false;
        $("pause").textContent = "Tiếp tục · 3";
        $("answer").disabled = true;
      }
      return;
    }
    session.paused = !session.paused;
    if(session.paused){WordLabAudio.stop("coach");settleFlightFxForPause();}
    session.last = 0;
    $("pause-overlay").hidden = !session.paused;
    $("pause").textContent = session.paused
      ? "Tiếp tục · 3"
      : "Tạm dừng · 3";
    $("answer").disabled = session.paused;
    updateFlight();
    if (!session.paused) $("answer").focus();
  }
  function finish(lost, masteryComplete=false) {
    resetFlightFx();
    WordLabAudio.stop();
    stopReviewPronunciation();
    stopFlightPronunciation();
    if (!session) return;
    cancelAnimationFrame(frame);
    const s = session;
    lost=lost||!!s.impactEnding;
    const answer = s && current();
    $("session").hidden = true;
    $("home").hidden = true;
    $("result").hidden = false;
    $("meteor-complete-actions").hidden=!masteryComplete;
    $("result-title").textContent = masteryComplete ? "Đã luyện xong!" : lost
      ? "Về trạm nạp lại nào."
      : s.mode === "daily"
        ? (s.completed === s.queue.length ? "Hoàn thành lượt ôn." : "Đã lưu phần ôn vừa học.")
        : "Hẹn gặp lại.";
    $("wl-flight-checkpoint").hidden=true;
    $("wl-result-stats").hidden = false;
    $("wl-result-stats").innerHTML = `<div><strong>${s.completed}</strong><span>Lượt luyện</span></div><div><strong>${s.correct}</strong><span>Tự nhớ đúng</span></div><div><strong>${s.completed - s.correct}</strong><span>Cần hỗ trợ</span></div>`;
    $("result-copy").textContent =
      `${s.completed} lượt luyện · ${s.correct} lượt ${s.mode==="game"?"tự nhớ đạt yêu cầu":"đúng không gợi ý"}.\n${lost ? `Từ vừa rơi: ${answer.word} — ${answer.meaning}\n${answer.context}` : `${storageError ? "Tiến độ đang ở bộ nhớ phiên. Hãy xuất bản sao trước khi đóng trang." : "Tiến độ đã lưu."} ${s.mode==="game"?"Lỗi trong game không hạ bậc ôn; từ yếu được ưu tiên luyện lại. Chỉ từ đến hạn gõ đúng không lỗi mới cập nhật lịch ôn.":"Từ cần hỗ trợ được hẹn ôn trong tối đa 10 phút; từ ôn đúng hạn được hẹn theo bậc; luyện đúng trước hạn không dời lịch."}` }`;
    if(masteryComplete){const stat=syncMeteor();$("result-copy").textContent=`${stat.mastered}/${stat.total} từ đã đạt 3/3. Không còn từ đến hạn hoặc cần củng cố trong lượt này. ${stat.nextDate?`Lượt ôn tiếp theo: ${meteorDate(stat.nextDate)}. `:""}${storageError?"Chưa lưu được tiến độ; hãy xuất bản sao.":"Tiến độ đã lưu."} Tiến độ 3/3 được giữ nguyên khi bạn rời game. Nếu muốn chơi thêm ngay, hãy chọn Luyện tự do.`;}
    else if(s.freeFlight&&!lost)$("result-copy").textContent=`${s.completed} lượt luyện tự do. Không thay đổi số lượt 3/3 hoặc lịch ôn chính. ${storageError?"Kiểm tra lỗi lưu trong Cài đặt.":"Nhật ký và phần thưởng đã lưu theo cơ chế hiện có."}`;
    if (s.mode === "game") {
      $("wl-result-stats").innerHTML = [[s.completed,"Mục tiêu hoàn thành"],[s.rememberedHits,"Tự nhớ đạt yêu cầu"],[s.typoEpisodes,"Lượt gõ sai ký tự"],[s.timeouts,"Lần hết giờ"],[s.weak.size,"Từ cần củng cố"],[s.combatCount?`${(s.combatMs/s.combatCount/1000).toFixed(1)} s`:"—","Thời gian chiến đấu TB"]].map(([n,label])=>`<div><strong>${n}</strong><span>${label}</span></div>`).join("");
      Guardian.finish();
    }
    reviewIds = [...s.weak];
    $("weak-review").hidden = !reviewIds.length;
    $("weak-words").replaceChildren(
      ...reviewIds.map((id) => {
        const row = document.createElement("div"),
          word = document.createElement("strong"),
          meaning = document.createElement("span");
        word.textContent = words[id].word;
        meaning.textContent = words[id].meaning;
        row.append(word, meaning);
        return row;
      }),
    );
    session = null;
  }
  // Six short original PCM samples: normal and final contacts for each target material.
  function refreshImpactPreview(){
    const muted=!impactEnabled || !impactVolume;
    impactPreview.disabled=impactFinalPreview.disabled=muted;
    if(muted)impactPreviewStatus.textContent="Âm va chạm đang tắt hoặc ở 0%.";
    else if(impactPreviewStatus.textContent==="Âm va chạm đang tắt hoặc ở 0%.")impactPreviewStatus.textContent="";
  }
  function refreshImpactState(){
    const enabled=impactEnabled && impactVolume>0;
    impactQuick.textContent=enabled?`Âm trúng: ${impactVolume}%`:"Âm trúng: Tắt";
    impactQuick.setAttribute("aria-pressed",String(!!enabled));
    audioState.textContent=!enabled?"Âm tắt":!impactBuffers?"Âm mẫu: chưa khởi tạo":audio?.state==="running"?"Âm 3.68: sẵn sàng":"Âm mẫu: chờ tương tác";
  }
  function prepareImpactAudio(){
    if(!impactEnabled || !impactVolume || document.hidden)return;
    try {
      audio=audio||new (window.AudioContext||window.webkitAudioContext)();
      if(!impactBuffers)impactBuffers=WordLabAudio.createImpactBuffers(audio);
      refreshImpactState();
      if(audio.state!=="running")return audio.resume()?.then(refreshImpactState).catch(()=>{audioState.textContent="Âm bị chặn — thử bật lại";});
    }catch{audioState.textContent="Không khởi tạo được âm mẫu";}
  }
  function stopImpactAudio(){
    impactPreviewToken++;
    if(!activeImpact)return;
    const {source,gain}=activeImpact;activeImpact=null;
    try{
      const t=audio.currentTime;
      gain.gain.cancelScheduledValues(t);gain.gain.setTargetAtTime(0,t,.0015);source.stop(t+.008);
    }catch{try{source.stop();}catch{}}
  }
  function playImpactAudio(final=false, previewMaterial=null){
    if(!impactEnabled || !impactVolume || document.hidden || session?.paused || audio?.state!=="running" || !impactBuffers)return false;
    const now=performance.now();
    // Never queue combat sounds. A final contact always has priority.
    if(!previewMaterial && !final && now-lastImpactAt<52)return false;
    if(!previewMaterial)lastImpactAt=now;
    try {
      stopImpactAudio();
      const art=$("enemy-art"), material=previewMaterial||(art.querySelector(".wl-rock-body")?"rock":art.querySelector('[data-gear-art="target-jelly"]')?"energy":"metal");
      const src=audio.createBufferSource(),gain=audio.createGain();
      src.buffer=impactBuffers[material+(final?"Final":"")];
      const speaking=WordLabAudio.isSpeaking() || (WordLabAudio.settings().auto && !!flightPronunciationJob && !flightPronunciationJob.settled);
      const level=(final?.145:.12)*(speaking?.40:1)*impactVolume/50;
      gain.gain.setValueAtTime(level,audio.currentTime);
      src.connect(gain);gain.connect(audio.destination);activeImpact={source:src,gain};
      src.onended=()=>{if(activeImpact?.source===src)activeImpact=null;src.disconnect();gain.disconnect();};
      src.start();audioState.textContent=previewMaterial?"Đã phát mẫu 3.68":"Âm 3.68: đang hoạt động";return true;
    }catch{return false;}
  }
  async function previewImpact(final){
    if(!impactEnabled || !impactVolume)return;
    const token=++impactPreviewToken, material=$("wl-impact-preview-material").value;
    const pending=prepareImpactAudio();if(pending)await pending;
    if(token!==impactPreviewToken || document.hidden || document.documentElement.dataset.wlSection!=="settings")return;
    const ok=playImpactAudio(final,material);
    const label={rock:"Đá — cộc trầm",metal:"Kim loại — keng sáng",energy:"Năng lượng — vút cao"}[material];
    impactPreviewStatus.textContent=ok?`Đã phát: ${label} · ${final?"kết liễu":"trúng thường"} · ${impactVolume}%.`:"Không phát được âm thanh. Kiểm tra quyền phát âm thanh của trình duyệt.";
  }
  function tone(freq, volume=0.04, duration=0.12) {
    if (!WordLabAudio.settings().effects) return;
    try {
      audio = audio || new AudioContext();
      audio.resume();
      const o = audio.createOscillator(),
        g = audio.createGain();
      o.connect(g);
      g.connect(audio.destination);
      o.frequency.value = freq;
      g.gain.setValueAtTime(volume, audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0005, audio.currentTime + duration);
      o.start();
      o.stop(audio.currentTime + duration);
    } catch {}
  }
  $("answer-form").onsubmit = (e) => {
    e.preventDefault();
    if (!session || session.resolved || session.paused) return;
    if (normalized($("answer").value) === current().word.toLowerCase())
      resolve();
    else {
      session.mistake = true;
      $("feedback").textContent = session.mode==="game" ? "Gõ tiếp các chữ còn thiếu để phá thiên thạch." :
        "Chưa đúng. Kiểm tra các chữ màu đỏ và thử lại.";
      if(session.mode==="game") tone(180,0.006,0.05); else tone(180);
    }
  };
  $("answer").oninput = () => {
    if (!session || session.paused) return;
    if(session.resolved){if(session.mode==="game") $("answer").value=current().word.toLowerCase();return;}
    if (session.mode !== "game" || session.coaching) {
      draw();
      if(session.mode === "game" && normalized($("answer").value) === current().word.toLowerCase()) resolve();
      return;
    }
    const field=$("answer"), target=current().word.toLowerCase();
    const value=field.value.toLowerCase(), previous=session.accepted;
    let next=previous, wrong=false, hits=0;
    if(value.startsWith(previous)) {
      for(const c of value.slice(previous.length)) {
        if(c!==target[next.length]) { wrong=true; break; }
        next+=c;
        if(/[a-z]/.test(c)) hits++;
      }
    } else { wrong=value.length>=previous.length; }
    session.accepted=next; field.value=next;
    field.setSelectionRange(next.length,next.length);
    if(wrong) {
      session.errorEpisodes++; session.mistake=true;
      field.setAttribute("aria-invalid","true");
      $("feedback").textContent = session.errorEpisodes <= METEOR_TYPO_LIMIT
        ? `Gõ nhầm ${session.errorEpisodes}/${METEOR_TYPO_LIMIT} · vẫn được tính nếu hoàn thành không cần gợi ý.`
        : `Gõ nhầm ${session.errorEpisodes} lần · không tính lượt nhớ. Gõ hết để nghe lại từ.`;
      renderRound();
      if(session.mode==="game") tone(180,0.006,0.05); else tone(180);
    } else {
      field.removeAttribute("aria-invalid");
      if(hits || next!==previous) $("feedback").textContent=session.errorEpisodes>METEOR_TYPO_LIMIT?"Không tính lượt nhớ; hoàn thành để củng cố từ.":"";
    }
    draw();
    if(hits) {
      session.firedLetters+=hits;
      // One shot per newly accepted letter; no extra shot on deletion or hint.
      prepareImpactAudio(); // unlock in the actual keyboard/input gesture
      flightEffect("shot",hits); // sound follows contact, not the keypress
    }
    if(next===target) resolve();
  };
  function useShipHint() {
    if (
      !session ||
      session.mode !== "game" ||
      session.coaching ||
      session.paused ||
      session.resolved ||
      !Guardian.useHint()
    )
      return;
    $("hint").onclick();
    if (normalized($("answer").value) === current().word.toLowerCase())
      resolve();
  }
  $("g-ship-hint").onclick = useShipHint;
  $("hint").onclick = () => {
    session.helped = true;
    const w = current().word;
    let i = 0;
    while (i < w.length && $("answer").value.toLowerCase()[i] === w[i]) i++;
    $("answer").value = w.slice(0, i + 1);
    if(session.mode==="game") session.accepted=$("answer").value.toLowerCase();
    draw();
    $("answer").focus();
    $("feedback").textContent =
      "Đã mở một chữ. Hãy tự hoàn thành phần còn lại.";
  };
  $("reveal").onclick = () => {
    session.helped = true;
    $("answer").value = current().word;
    draw();
    resolve();
  };
  $("next").onclick = () => {
    if(!session||!session.resolved||session.mode==="game")return;
    session.cursor++;
    $("pause").disabled = false;
    nextQuestion();
  };
  $("wl-module-grid").addEventListener("click",e=>{const btn=e.target.closest("[data-module-nav]");if(btn)document.querySelector(`[data-wl-nav="${btn.dataset.moduleNav}"]`)?.click()});
  const miniGames=WordLabMiniGames.mount({words:()=>words,introduced,weakness:w=>VocabularyPractice.weakness(store.records[w.word],store.library?.words?.[w.word]),log:logActivity,englishKeys:()=>$("wl-english-keys").checked});
  globalThis.WordLabCloseMini=()=>miniGames.close();
  $("daily").onclick = () => start("daily");
  $("infinite").onclick = () => start("infinite");
  function showMeteorComplete(){
    const stat=syncMeteor();
    if(stat.remaining) return false;
    miniGames.close();WordLabAudio.stop();stopReviewPronunciation();stopFlightPronunciation();Guardian.clear();
    session=null;
    $("home").hidden=true;$("session").hidden=true;$("result").hidden=false;
    $("meteor-complete-actions").hidden=false;$("result-title").textContent="Đã luyện đủ!";
    $("wl-result-stats").hidden=false;
    $("wl-result-stats").innerHTML=[[stat.mastered,`Từ đã đạt 3/3`],[stat.due,"Từ đến hạn"],[stat.learning,"Từ đang củng cố"]].map(([n,label])=>`<div><strong>${n}</strong><span>${label}</span></div>`).join("");
    $("result-copy").textContent=`Bạn đã hoàn thành ${stat.mastered}/${stat.total} từ của bộ hiện tại. Không có từ nào cần luyện theo lịch hôm nay. Tiến độ được giữ nguyên, kể cả khi đóng trang. ${stat.nextDate?`Lượt ôn tiếp theo: ${meteorDate(stat.nextDate)}. `:""}Nếu muốn chơi thêm, chọn Luyện tự do; chế độ này không thay đổi tiến độ 3/3.`;
    $("weak-review").hidden=true;
    window.scrollTo(0,0);
    return true;
  }
  const launchGame = (speed,free=false) => {
    if (speed) $("speed").value = speed;
    if(!free&&showMeteorComplete()) return;
    $("pause").disabled = false;
    start("game",null,free);
  };
  $("game").onclick = () => launchGame();
  $("game-free").onclick = () => launchGame(null,true);
  $("meteor-free-result").onclick=()=>launchGame(null,true);
  $("meteor-learn-result").onclick=()=>{home();document.querySelector('[data-wl-nav="learn"]').click();};
  $("game-training")?.addEventListener("click", () => launchGame("slow"));
  $("game-rush")?.addEventListener("click", () => launchGame("fast"));
  $("pause").onclick = pause;
  $("wl-flight-continue").onclick=pause;
  $("quit").onclick = () => finish(false);
  $("back").onclick = home;
  $("review-weak").onclick = () => start("infinite", reviewIds);
  document.addEventListener("visibilitychange", () => {
    if(document.hidden) {stopImpactAudio();settleFlightFxForPause();}
    if (document.hidden && !flightPronunciationJob) {WordLabAudio.stop();if(lesson?.copyCommitted)advanceLearning();}
    if (document.hidden && flightPronunciationJob) {
      flightPronunciationJob.advance(); // Existing nextQuestion() pauses the next target while hidden.
      return;
    }
    if (
      document.hidden &&
      session?.mode === "game" &&
      !session.paused &&
      !session.resolved
    )
      pause();
  });
  $("sound").onclick = () => {WordLabAudio.toggleEffects();tone(600);};
  function downloadBackup(payload, filename, raw = false) {
    const url = URL.createObjectURL(new Blob([raw ? payload : JSON.stringify(payload, null, 2)], {type:"application/json"}));
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const backupStatus = message => { $("wl-backup-status").textContent = message; };
  $("wl-recovery-export").onclick = () => {
    if (recoveryRaw !== null) downloadBackup(recoveryRaw, `letsstudy-recovery-${date()}.json`, true);
  };
  $("export").onclick = () => {
    try {
      const drafts = VocabularySentences.exportDrafts();
      if (!VocabularySentences.validDrafts(drafts)) throw Error("Bản nháp không hợp lệ");
      downloadBackup({...database, sentenceDrafts: drafts}, `letsstudy-vocabulary-${date()}.json`);
      backupStatus("Đã tạo bản sao gồm tiến độ, Trạm Sao, thư viện, nhật ký, mục tiêu và bản nháp. Kiểm tra file tải xuống.");
    } catch {
      if (!confirm("Không đọc được toàn bộ bản nháp. Vẫn xuất bản sao tiến độ chính, không kèm bản nháp?")) return;
      try {
        downloadBackup(database, `letsstudy-vocabulary-${date()}-no-drafts.json`);
        backupStatus("Đã tạo bản sao chỉ gồm tiến độ chính; không có bản nháp.");
      } catch { backupStatus("Không tạo được bản sao. Hãy thử lại."); }
    }
  };
  $("import").onchange = async (e) => {
    const input = e.target, file = input.files[0];
    if (!file) return;
    input.disabled = true;
    try {
      let data;
      try {
        if (file.size > 8 * 1024 * 1024) throw Error();
        data = JSON.parse(await file.text());
        if (!validDatabase(data) || (data.sentenceDrafts !== undefined && !VocabularySentences.validDrafts(data.sentenceDrafts))) throw Error();
      } catch {
        backupStatus("Bản sao không hợp lệ hoặc vượt 8 MiB. Chưa thay đổi dữ liệu.");
        return;
      }
      const seen = collections.reduce((total,d)=>total+d.words.filter(w=>VocabularyLibraryModel.introduced((d.id==="legacy"?data:data.cambridge?.[d.id])?.records[w.word])).length,0);
      const drafts = data.sentenceDrafts;
      const draftCount = Object.keys(drafts || {}).length;
      if (!confirm(`Khôi phục bản sao: ${seen}/${allWords.length} từ đã làm quen (tất cả bộ), ${data.guardian?.coins ?? 0} xu, ${draftCount} bản nháp. Tiến độ của tất cả bộ hiện tại sẽ bị thay thế (bản sao cũ không có Cambridge sẽ xóa tiến độ Cambridge); chỉ bản nháp có trong file bị ghi đè. Bạn đã xuất bản sao hiện tại chưa?`)) {
        backupStatus("Đã hủy. Chưa thay đổi dữ liệu."); return;
      }
      delete data.sentenceDrafts;
      // Capture all affected keys before any write. Main progress is written last.
      const changes = Object.entries(drafts || {}).map(([id,value])=>[`letsstudy-sentence-draft-v1:${id}`, JSON.stringify(value)]);
      changes.push([KEY, JSON.stringify(data)]);
      const written = [], previous = new Map();
      try {
        if(storageConflict || (savedRaw!==undefined && localStorage.getItem(KEY)!==savedRaw)){backupStatus("Dữ liệu đã thay đổi ở tab khác. Hãy tải lại trước khi nhập.");return;}
        for (const [key] of changes) previous.set(key, localStorage.getItem(key));
        for (const [key,value] of changes) { localStorage.setItem(key,value); written.push(key); }
      } catch {
        let restored = true;
        for (const key of written.reverse()) {
          try { const old = previous.get(key); if (old === null) localStorage.removeItem(key); else localStorage.setItem(key,old); }
          catch { restored = false; }
        }
        backupStatus(restored ? "Không thể ghi bản sao vào bộ nhớ. Các thay đổi đã được hoàn tác; tiến độ chính hiện tại được giữ." : "Không thể hoàn tác toàn bộ dữ liệu. Hãy giữ nguyên trang và xuất bản sao tiến độ hiện tại; kiểm tra lại các bản nháp.");
        return;
      }
      database = data; store = selectStore();
      savedRaw=JSON.stringify(data); storageConflict=false;
      recoveryRaw = null; storageBlocked = false; storageError = "";
      renderStorageWarning();
      home();
      backupStatus("Đã khôi phục tiến độ chính và các bản nháp có trong file." + (drafts === undefined ? " Bản sao cũ không chứa bản nháp; giữ các bản nháp hiện tại." : ""));
    } finally {
      input.disabled = false;
      input.value = "";
    }
  };
  function activate(id) {
    const el = $(id);
    if (!el || el.disabled || !el.getClientRects().length) return false;
    el.click();
    return true;
  }
  document.addEventListener("keydown", (e) => {
    if (!$("guardian-dialog").hidden && !$("home").hidden) return;
    if(e.repeat && (lesson||session||VocabularyLibrary.isOpen()) && (e.key==="Enter"||e.key===" "&&e.target.closest("button")||/^[1-4]$/.test(e.key)||lesson&&e.key==="5")) {e.preventDefault();return;}
    if (
      e.defaultPrevented ||
      e.isComposing ||
      e.repeat ||
      e.ctrlKey ||
      e.metaKey
    )
      return;
    if (VocabularyLibrary.isOpen()) {
      VocabularyLibrary.handleKey(e);
      return;
    }
    // Let native Enter activate the button reached with Tab.
    if (e.key === "Enter" && e.target.closest("button")) return;
    const shortcut = e.altKey ? "Alt+" + e.key : e.key;
    if (e.altKey && !["Alt+1", "Alt+2", "Alt+3", "Alt+4"].includes(shortcut))
      return;
    let action = null;
    if (lesson) {
      if (shortcut === "Alt+3" || (shortcut === "5" && !e.shiftKey)) action = () => activate("pronounce");
      else if (e.key === "Escape") action = () => activate("leave-learning");
      else if (
        !e.altKey && !e.shiftKey &&
        /^[1-4]$/.test(e.key) &&
        !e.target.matches("input,textarea,select")
      )
        action = () => {
          const b = $("learning-choices").children[Number(e.key) - 1];
          if (b && !b.disabled) b.click();
        };
      else if (e.key === "Enter" && !$("learning-next").hidden)
        action = () => activate("learning-next");
    } else if (session) {
      // WORDLAB_SINGLE_GAME_KEYS_V1: one unmodified key per game action.
      if (session.mode === "game" && !e.altKey && !e.shiftKey && /^[1-4]$/.test(e.key)) {
        action = () => {
          if (e.key === "3") return activate("pause");
          if (session.paused || session.resolved) return;
          if (e.key === "1" && !session.coaching) return useShipHint();
          if (e.key === "2" && !session.coaching) return studyWord();
          if (e.key === "4" && session.coaching) return activate("coach-listen");
        };
      }
      else if (e.key === "Escape") action = () => activate("quit");
      else if ((shortcut === "Alt+1" || shortcut === "1" && !e.shiftKey) && session.mode !== "game")
        action = () => activate("hint");
      else if ((shortcut === "Alt+2" || shortcut === "2" && !e.shiftKey) && session.mode !== "game")
        action = () => activate("reveal");
      else if ((shortcut === "Alt+3" || shortcut === "3" && !e.shiftKey) && session.mode !== "game" && session.resolved) action=()=>activate("wl-review-listen");
      else if (e.key === "Enter" && session.resolved && session.mode !== "game")
        action = () => activate("next");
      else if (e.key === "Enter" && !session.paused)
        action = () => $("answer-form").requestSubmit();
    } else if (!$("result").hidden && e.key === "Enter")
      action = () => activate("back");
    if (action) {
      e.preventDefault();
      action();
    }
  });
  const englishToggle=$("wl-english-keys");
  try{englishToggle.checked=localStorage.getItem("wl-english-keys")!=="off";}catch{}
  const wordFields=["answer","copy-answer","lib-quiz-answer"].map($);
  const physical=matchMedia("(hover: hover) and (pointer: fine)");
  const englishText=s=>String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[đĐ]/g,c=>c==="đ"?"d":"D").replace(/[’‘]/g,"'").replace(/[–—]/g,"-").replace(/[^a-zA-Z '\-]/g,"").toLowerCase();
  function configureEnglish(){
    for(const field of wordFields){
      // readonly is intentional in physical-key mode: native IME must not rewrite the buffer.
      field.readOnly=englishToggle.checked&&physical.matches;
      field.inputMode=field.readOnly?"none":"text";
      field.setAttribute("aria-description",field.readOnly?"Nhập bằng phím tiếng Anh QWERTY trực tiếp. Có thể đổi chế độ trong Cài đặt.":"Chỉ nhận ký tự tiếng Anh; không dấu.");
    }
  }
  englishToggle.onchange=()=>{try{localStorage.setItem("wl-english-keys",englishToggle.checked?"on":"off")}catch{}configureEnglish();};
  physical.addEventListener?.("change",configureEnglish);
  configureEnglish();
  function englishInsert(field,char){
    if(field.disabled || (field.id==="answer"&&session?.resolved))return;
    const activeGame=field.id==="answer"&&session?.mode==="game"&&!session.coaching;
    let from=field.selectionStart??field.value.length,to=field.selectionEnd??from;
    if(activeGame){from=to=field.value.length;if(char==="Backspace"||char==="Delete")return;}
    if(char==="Backspace")field.setRangeText("",from===to?Math.max(0,from-1):from,to,"end");
    else if(char==="Delete")field.setRangeText("",from,from===to?Math.min(field.value.length,to+1):to,"end");
    else field.setRangeText(char,from,to,"end");
    field.dispatchEvent(new Event("input",{bubbles:true}));
  }
  document.addEventListener("keydown",e=>{
    const field=e.target;if(!wordFields.includes(field)||field.disabled||e.ctrlKey||e.altKey||e.metaKey)return;
    // Holding a letter must not create multiple typo attempts (or auto-fire correct letters).
    if(e.repeat && field.id==="answer" && session?.mode==="game" && !session.coaching && (e.key.length===1 || /^Key[A-Z]$/.test(e.code))){e.preventDefault();return;}
    if(!englishToggle.checked)return;
    const char=/^Key[A-Z]$/.test(e.code)?e.code.slice(3).toLowerCase():e.code==="Space"?" ":e.code==="Minus"?"-":e.code==="Quote"?"'":field.readOnly&&["Backspace","Delete"].includes(e.key)?e.key:null;
    if(char===null)return;e.preventDefault();englishInsert(field,char);
  },true);
  // Capture before existing input handlers so accented or composing text never reaches game/check logic.
  for(const field of wordFields){
    const sanitize=()=>{const value=field.value,clean=englishText(value);if(clean!==value){const caret=englishText(value.slice(0,field.selectionStart??value.length)).length;field.value=clean;field.setSelectionRange(caret,caret);}};
    field.addEventListener("input",e=>{if(e.isComposing&&!field.readOnly){e.stopImmediatePropagation();return;}sanitize();},true);
    field.addEventListener("compositionend",()=>{sanitize();field.dispatchEvent(new Event("input",{bubbles:true}));});
    field.addEventListener("paste",e=>{if(field.id==="answer"&&session?.mode==="game"&&!session.coaching){e.preventDefault();return;}if(field.readOnly&&e.clipboardData){e.preventDefault();englishInsert(field,englishText(e.clipboardData.getData("text")));}});
    field.addEventListener("drop",e=>{if(field.id==="answer"&&session?.mode==="game"&&!session.coaching)e.preventDefault();});
  }
  WordLabAudio.init();
  mountCollections();
  Guardian.mount({ getStore: () => database, save });
  VocabularyLibrary.mount({
    words, collections, currentId:collection.id, getScope:id=>id==="legacy"?database:database.cambridge?.[id],
    getStore: () => store,
    save,
    onClose: home,
  });
  setInterval(() => {
    if (!$("home").hidden && ["home","learn","progress"].includes(document.documentElement.dataset.wlSection) && !document.activeElement?.closest(".wl-dashboard button,.wl-dashboard input,.wl-dashboard select,.wl-dashboard textarea")) refreshHome();
  }, 30000);
  const params = new URLSearchParams(location.search);
  home();
  globalThis.WordLabHome = home;
  globalThis.WordLabRefreshHome = refreshHome;
  globalThis.WordLabStorageOK = () => !storageError;
  function refreshLocalStatus(){
    const status=$("wl-local-status"),size=$("wl-local-size");
    try {
      const main=localStorage.getItem(KEY),ankis=localStorage.getItem("the-nho-data-v1");
      let drafts=0;for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(key?.startsWith("letsstudy-sentence-draft-v1:"))drafts+=new Blob([localStorage.getItem(key)||""]).size;}
      const kb=n=>(n/1024).toLocaleString("vi-VN",{maximumFractionDigits:1})+" KiB";
      status.textContent=(storageError|| (main===null?"Chưa có bản lưu Word Lab.":"Word Lab: không có lỗi lưu được ghi nhận."))+" · Ankis: "+(globalThis.WordLabAnkis?.status?.()||"chưa kiểm tra")+(ankis===null?" (chưa có bản lưu)":"");
      size.textContent=`Word Lab ${kb(new Blob([main||""]).size)} · Ankis ${kb(new Blob([ankis||""]).size)} · Bản nháp ${kb(drafts)}`;
    } catch {status.textContent="Không đọc được bộ nhớ trình duyệt. Hãy giữ trang đang học và xuất bản sao nếu có thể.";size.textContent="";}
  }
  $("wl-local-refresh").onclick=refreshLocalStatus;
  globalThis.WordLabLocalStatus=refreshLocalStatus;
  if (params.get("view") === "sentences") {
    VocabularySentences.open(params.get("exercise"));
  } else {
    if (params.get("view") === "library") VocabularyLibrary.open();
  }
})();
