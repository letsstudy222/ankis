"use strict";
(() => {
  const M = VocabularyLibraryModel,
    $ = (id) => document.getElementById(id);
  let options,
    mode = "browse",
    selected = 0,
    practice = null,
    allView = false,
    filteredPool = [],
    lastFocus = null, page = 0, pageCount = 1, initialFilterUsed = false;
  const root = () => options.getStore();
  const state = () => (root().library ||= M.create());
  const deck = () => M.decks(options.words, state().size)[selected];
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const shuffle = (a) => {
    const r = a.slice();
    for (let i = r.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [r[i], r[j]] = [r[j], r[i]];
    }
    return r;
  };
  function screen(next) {
    WordLabAudio.stop("library");
    mode = next;
    for (const name of ["browse", "detail", "practice", "result"])
      $("lib-" + name).hidden = next !== name;
    $("lib-message").textContent = "";
  }
  function save() {
    options.save();
  }
  function speak(word,auto=false) {
    WordLabAudio.speak(word,{owner:"library",auto,done:status=>{if(!auto&&status!=="ok")$("lib-message").textContent="Không phát được giọng đọc.";}});
  }
  function open() {
    lastFocus = document.activeElement;
    $("home").hidden = true;
    $("library").hidden = false;
    $("lib-size").value = String(state().size);
    $("lib-direction").value = state().direction;
    screen("browse");
    if(!initialFilterUsed){initialFilterUsed=true;const p=new URLSearchParams(location.search);if(p.has("libQuery")){$("lib-search").value=p.get("libQuery").slice(0,250);allView=true;}if([...$("lib-filter").options].some(o=>o.value===p.get("libStatus"))){$("lib-filter").value=p.get("libStatus");allView=true;}}
    page=0;browse();
    window.scrollTo(0, 0);
    $("lib-title").focus({ preventScroll: true });
  }
  function close() {
    if (mode === "practice" && practice?.type === "quiz") storeQuiz();
    practice = null;
    $("library").hidden = true;
    WordLabAudio.stop("library");
    options.onClose();
    lastFocus?.focus({ preventScroll: true });
  }
  function wordRows(words, target, entries=null) {
    target.replaceChildren(
      ...words.map((w,index) => {
        const entry=entries?.[index],scope=entry?.scope||root(),lib=scope.library||M.create();
        const row = el("details", "lib-word"),
          summary = el("summary"),
          copy = el("span", "lib-word-copy"),
          record = lib.words[w.word];
        copy.append(el("strong", "", w.word), el("span", "", w.meaning));
        if(entry)copy.append(el("small","wl335-unit-label",entry.deck.unit?`Unit ${entry.deck.unit} · ${entry.deck.title}`:entry.deck.title));
        const label = record?.lastResult
          ? record.lastResult === "correct"
            ? "Kiểm tra: đúng"
            : "Cần ôn lại"
          : record?.rating
            ? [
                "",
                "Tự đánh giá: chưa nhớ",
                "Tự đánh giá: phân vân",
                "Tự đánh giá: đã nhớ",
              ][record.rating]
            : M.introduced(scope.records[w.word])
              ? "Đã làm quen"
              : "Chưa học";
        const main=scope.records[w.word];
        const needs=M.weak(lib,w.word)||(M.introduced(main)&&VocabularyPractice.weakness(main,record)>=.45);
        summary.append(copy, el("small", "lib-word-state", needs ? "Cần củng cố · "+label : label));
        const context = el("p", "lib-example", w.context),
          listen = el("button", "lib-listen", "Nghe phát âm");
        listen.type = "button";
        listen.setAttribute("aria-label", `Nghe ${w.word}`);
        listen.onclick = () => speak(w.word);
        row.append(summary, context);
        if(w.ipa)row.append(el("p","wl335-ipa",w.ipa+(w.ipaDraft?" · IPA tham khảo":"")));
        if(w.studyNote) row.append(el("small", "lib-example", w.studyNote));
        row.append(listen);
        if(entry){const go=el("button","lib-listen","Mở bộ và luyện nhóm này →");go.type="button";go.onclick=()=>openUnit(entry.deck.id);row.append(go);}
        return row;
      }),
    );
  }
  function openUnit(id){
    if(id===options.currentId){$("wl-lib-scope").value="current";allView=true;page=0;browse();return;}
    if(globalThis.WordLabStorageOK?.()===false&&!confirm("Có tiến độ chưa lưu. Đổi Unit có thể làm mất thay đổi. Tiếp tục?"))return;
    const href=M.unitHref(location.href,id,$("lib-search").value,$("lib-filter").value);WordLabAudio.stop();location.assign(href);
  }
  const isWeak=w=>M.weak(state(),w.word)||(M.introduced(root().records[w.word])&&VocabularyPractice.weakness(root().records[w.word],state().words[w.word])>=.45);
  function browse() {
    const s = state(),
      decks = M.decks(options.words, s.size);
    const globalView=$("wl-lib-scope").value==="all";
    const scopes=globalView?options.collections.map(d=>({deck:d,scope:options.getScope(d.id)||{records:{}}})):[{deck:options.collections.find(d=>d.id===options.currentId),scope:root()}];
    const total=scopes.reduce((n,x)=>n+x.deck.words.length,0);
    const rated=scopes.reduce((n,x)=>n+Object.values(x.scope.library?.words||{}).filter(w=>w.rating).length,0);
    const checked=scopes.reduce((n,x)=>n+Object.values(x.scope.library?.words||{}).filter(w=>w.tests).length,0);
    const count=status=>scopes.reduce((n,x)=>n+M.filter(x.deck.words,x.scope.library||M.create(),x.scope.records,"",status).length,0);
    $("wl-library-recommendation").textContent=`${count("weak")} từ cần củng cố · ${count("due")} từ đến hạn. Chọn bộ nhỏ hoặc lọc danh sách.`;
    for(const [id,value] of [["wl-lib-weak","weak"],["wl-lib-due","due"],["wl-lib-all","all"]]){$(id).onclick=()=>{$("lib-search").value="";$("lib-filter").value=value;allView=value!=="all";page=0;browse();};}
    $("lib-summary").textContent=`${globalView?"Toàn bộ kho (tính theo mục từ từng Unit)":scopes[0].deck.title} · ${total} mục từ · ${rated} đã tự đánh giá · ${checked} đã kiểm tra`;
    $("wl-library-stats").innerHTML=`<div><strong>${globalView?scopes.length:decks.length}</strong><span>${globalView?"Unit / bộ cá nhân":"Bộ nhỏ"}</span></div><div><strong>${rated}</strong><span>Đã tự đánh giá</span></div><div><strong>${checked}</strong><span>Đã kiểm tra gõ từ</span></div>`;
    $("lib-view-decks").setAttribute("aria-pressed",String(!allView&&!globalView));$("lib-view-all").setAttribute("aria-pressed",String(allView||globalView));
    const query=$("lib-search").value,status=$("lib-filter").value;
    const entries=scopes.flatMap(({deck,scope})=>M.filter(deck.words,scope.library||M.create(),scope.records,query,status).map(word=>({deck,scope,word})));
    // Preserve original order for unfiltered browsing; prioritize due and weak words for focused practice.
    if(status==="weak"||status==="due")entries.sort((a,b)=>{const ar=a.scope.records[a.word.word],br=b.scope.records[b.word.word];return ((ar?.due??Infinity)-(br?.due??Infinity))||VocabularyPractice.weakness(br,b.scope.library?.words?.[b.word.word])-VocabularyPractice.weakness(ar,a.scope.library?.words?.[a.word.word]);});
    const listing=globalView||allView||query.trim()||status!=="all";
    $("lib-decks").hidden=!!listing;$("lib-list-wrap").hidden=!listing;
    $("lib-list-count").textContent=`${entries.length} / ${total} mục từ phù hợp`;$("lib-empty").hidden=entries.length>0;
    const size=globalView?24:s.size;pageCount=Math.max(1,Math.ceil(entries.length/size));page=Math.max(0,Math.min(page,pageCount-1));
    const batch=entries.slice(page*size,(page+1)*size);filteredPool=globalView?[]:batch.map(e=>e.word);
    $("wl-lib-filter-cards").disabled=$("wl-lib-filter-quiz").disabled=!filteredPool.length;
    $("wl-lib-filter-cards").hidden=$("wl-lib-filter-quiz").hidden=globalView;$("wl-lib-global-note").hidden=!globalView;
    $("lib-size").disabled=globalView;$("lib-view-decks").disabled=globalView;
    $("wl-lib-filter-note").textContent=globalView?"Tra cứu toàn kho; mở một kết quả để chuyển đúng bộ và giữ bộ lọc.":entries.length?`Luyện ${filteredPool.length} mục trên trang này (${page*size+1}–${page*size+filteredPool.length}/${entries.length}). Kết quả thư viện không đổi lịch Word Lab.`:"Không có từ phù hợp để luyện.";
    $("wl-lib-pager").hidden=!listing||pageCount<=1;$("wl-lib-page").textContent=`Trang ${page+1}/${pageCount}`;$("wl-lib-prev").disabled=page===0;$("wl-lib-next").disabled=page>=pageCount-1;
    if(listing)wordRows(batch.map(e=>e.word),$("lib-word-list"),globalView?batch:null);
    else
      $("lib-decks").replaceChildren(
        ...decks.map((d) => {
          const card = el("article", "lib-deck"),
            known = d.words.filter((w) => s.words[w.word]?.rating === 3).length,
            weak = d.words.filter((w) => isWeak(w)).length,
            last = M.latest(s, d.words);
          card.append(
            el(
              "span",
              "eyebrow",
              `BỘ ${String(d.index + 1).padStart(2, "0")} / TỪ ${d.start + 1}–${d.start + d.words.length}`,
            ),
            el(
              "h3",
              "",
              d.words
                .slice(0, 3)
                .map((w) => w.word)
                .join(" · "),
            ),
          );
          const meter = el("progress");
          meter.max = d.words.length;
          meter.value = known;
          meter.setAttribute(
            "aria-label",
            `${known} / ${d.words.length} từ tự đánh giá đã nhớ`,
          );
          card.append(
            meter,
            el(
              "p",
              "lib-deck-count",
              `Tự đánh giá đã nhớ: ${known}/${d.words.length} · Cần ôn: ${weak}`,
            ),
            el(
              "p",
              "lib-last-test",
              last
                ? `Kiểm tra gần nhất: ${last.answers.filter((a) => a.correct).length}/${last.answers.length} đúng · đã làm ${last.answers.length}/${last.words.length} từ`
                : "Chưa kiểm tra bộ này",
            ),
          );
          const button = el(
            "button",
            "",
            `Mở bộ ${String(d.index + 1).padStart(2, "0")} →`,
          );
          button.dataset.deck = String(d.index);
          button.onclick = () => showDeck(d.index);
          card.append(button);
          return card;
        }),
      );
  }
  function showDeck(index = selected) {
    selected = index;
    screen("detail");
    const d = deck(),
      s = state(),
      last = M.latest(s, d.words);
    $("lib-deck-title").textContent =
      `Bộ ${String(index + 1).padStart(2, "0")} · ${d.words.length} từ`;
    $("lib-deck-description").textContent =
      `Từ ${d.start + 1}–${d.start + d.words.length} trong toàn bộ từ vựng. Lật thẻ để làm quen, rồi gõ từ để thử trí nhớ.`;
    const remembered = d.words.filter(w => s.words[w.word]?.rating === 3).length;
    $("wl-deck-progress").max = d.words.length;
    $("wl-deck-progress").value = remembered;
    $("wl-deck-progress-label").textContent = `${remembered}/${d.words.length} từ tự đánh giá đã nhớ`;
    $("lib-deck-last").textContent = last
      ? `Lần kiểm tra gần nhất: ${last.answers.filter((a) => a.correct).length}/${last.answers.length} đúng · ${last.answers.length === last.words.length ? "hoàn tất bộ" : "dừng sớm"} · ${new Date(last.at).toLocaleDateString("vi-VN")}`
      : "Chưa có kết quả kiểm tra cho bộ này.";
    $("lib-weak-start").disabled = !d.words.some((w) => isWeak(w));
    wordRows(d.words, $("lib-deck-words"));
    window.scrollTo(0, 0);
    $("lib-deck-title").focus({ preventScroll: true });
  }
  function start(type, weakOnly = false, explicitPool=null, fromList=false) {
    const pool = explicitPool ? explicitPool.slice() : deck().words.filter(w=>!weakOnly||isWeak(w));
    if (!pool.length) return;
    practice = {
      type,
      fromList,
      pool,
      queue: $("lib-shuffle").checked ? shuffle(pool) : pool.slice(),
      cursor: 0,
      answers: [],
      ratings: {},
      resolved: false,
      revealed: false,
      stored: false,
    };
    screen("practice");
    $("lib-card-controls").hidden = type !== "cards";
    $("lib-quiz-form").hidden = type !== "quiz";
    $("lib-flash-help").hidden = type !== "cards";
    $("lib-practice-type").textContent =
      type === "cards" ? "FLASHCARD / TỰ ĐÁNH GIÁ" : "KIỂM TRA / TỰ GÕ TỪ";
    window.scrollTo(0, 0);
    question();
  }
  function question() {
    WordLabAudio.stop("library");
    if (practice.cursor >= practice.queue.length) return finish();
    const p = practice,
      w = p.queue[p.cursor];
    p.resolved = false;
    p.revealed = false;
    p.mistake = false;
    $("lib-practice-progress").textContent =
      `${p.cursor + 1} / ${p.queue.length} từ`;
    $("wl-lib-progress").max = p.queue.length;
    $("wl-lib-progress").value = p.cursor;
    $("lib-card-front").textContent =
      p.type === "cards" && state().direction === "en" ? w.word : w.meaning + (w.quizHint ? " · " + w.quizHint : "");
    $("lib-card-label").textContent =
      p.type === "cards" && state().direction === "en"
        ? "TỪ TIẾNG ANH"
        : "NGHĨA TIẾNG VIỆT";
    $("lib-card-back").hidden = true;
    $("lib-rating").hidden = true;
    $("lib-quiz-feedback").textContent = "";
    $("lib-quiz-next").hidden = true;
    $("lib-quiz-answer").value = "";
    $("lib-quiz-answer").disabled = false;
    $("lib-quiz-check").disabled = false;
    $("lib-quiz-reveal").disabled = false;
    $("lib-flip").hidden = p.type !== "cards";
    $("lib-card-answer").textContent =
      p.type === "cards" && state().direction === "en" ? w.meaning : w.word;
    $("lib-card-context").textContent = w.context;
    $("lib-card-source").textContent = w.studyNote || "";
    $("lib-card").classList.remove("is-revealed");
    if (p.type === "quiz") $("lib-quiz-answer").focus({ preventScroll: true });
    else $("lib-flip").focus({ preventScroll: true });
  }
  function flip() {
    if (!practice || practice.type !== "cards" || practice.revealed) return;
    practice.revealed = true;
    $("lib-card-back").hidden = false;
    $("lib-rating").hidden = false;
    $("lib-flip").hidden = true;
    $("lib-card").classList.add("is-revealed");
    speak(practice.queue[practice.cursor].word,true);
    $("lib-rate-1").focus({ preventScroll: true });
  }
  function rate(value) {
    if (!practice || practice.type !== "cards" || !practice.revealed) return;
    const word = practice.queue[practice.cursor].word;
    M.rate(state(), word, value);
    practice.ratings[word] = value;
    globalThis.WordLabActivity?.("flash",false);
    save();
    practice.cursor++;
    question();
  }
  function resolve(correct) {
    const p = practice;
    if (!p || p.type !== "quiz" || p.resolved) return;
    p.resolved = true;
    const w = p.queue[p.cursor];
    M.answer(state(), w.word, correct);
    p.answers.push({ word: w.word, correct });
    $("wl-lib-progress").value = p.answers.length;
    globalThis.WordLabActivity?.("quiz",false);
    save();
    $("lib-card-answer").textContent = w.word;
    $("lib-card-back").hidden = false;
    $("lib-card").classList.add("is-revealed");
    $("lib-quiz-feedback").textContent = correct
      ? "Đúng ngay lần kiểm tra đầu tiên."
      : "Cần sửa hoặc xem đáp án. Từ này được đưa vào nhóm cần ôn lại.";
    $("lib-quiz-answer").disabled = true;
    $("lib-quiz-check").disabled = true;
    $("lib-quiz-reveal").disabled = true;
    $("lib-quiz-next").hidden = false;
    speak(w.word,true);
    $("lib-quiz-next").focus({ preventScroll: true });
  }
  function storeQuiz() {
    if (practice && !practice.stored) {
      M.finish(state(), practice.pool, practice.answers);
      practice.stored = true;
      save();
    }
  }
  function finish() {
    const p = practice;
    if (!p) return;
    if (p.type === "quiz") storeQuiz();
    screen("result");
    const count =
      p.type === "quiz" ? p.answers.length : Object.keys(p.ratings).length;
    $("lib-result-title").textContent =
      count === p.queue.length
        ? "Một bộ nhỏ, thêm một bước tiến."
        : "Đã lưu phần bạn vừa học.";
    const ratings = Object.values(p.ratings);
    const correct = p.answers.filter(a => a.correct).length;
    const metrics = p.type === "quiz" ? [[count,"Đã kiểm tra"],[correct,"Tự nhớ đúng"],[count-correct,"Cần hỗ trợ"]] : [[ratings.filter(r=>r===3).length,"Đã nhớ"],[ratings.filter(r=>r===2).length,"Phân vân"],[ratings.filter(r=>r===1).length,"Chưa nhớ"]];
    $("wl-lib-result-stats").innerHTML = metrics.map(([value,label]) => `<div><strong>${value}</strong><span>${label}</span></div>`).join("");
    $("lib-result-copy").textContent =
      p.type === "quiz"
        ? `${p.answers.filter((a) => a.correct).length}/${count} từ tự nhớ đúng · đã kiểm tra ${count}/${p.queue.length} từ. Từ chưa làm không bị tính sai.`
        : `Tự đánh giá: ${Object.values(p.ratings).filter((r) => r === 3).length} đã nhớ · ${Object.values(p.ratings).filter((r) => r === 2).length} còn phân vân · ${Object.values(p.ratings).filter((r) => r === 1).length} chưa nhớ. Đã xem ${count}/${p.queue.length} thẻ.`;
    if (!count)
      $("lib-result-copy").textContent =
        "Bạn chưa hoàn tất từ nào. Không có kết quả nào được tính.";
    const weakWords = p.pool.filter(w=>p.type==="quiz"?p.answers.some(a=>a.word===w.word&&!a.correct):[1,2].includes(p.ratings[w.word]));
    p.retryPool=weakWords;
    $("lib-result-back").textContent=p.fromList?"Về danh sách lọc →":"Về bộ từ →";
    $("lib-result-weak").hidden = !weakWords.length;
    wordRows(weakWords, $("lib-result-words"));
    $("lib-result-title").focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  function backFromResult(){if(practice?.fromList){practice=null;screen("browse");browse();$("lib-title").focus();}else showDeck();}
  function handleKey(e) {
    if (e.key === "Escape") {
      e.preventDefault();
      if (mode === "practice") finish();
      else if (mode === "result") backFromResult();
      else if (mode === "detail") {
        screen("browse");
        browse();
        $("lib-title").focus();
      } else close();
      return;
    }
    if (e.altKey || e.target.matches("input,select,textarea")) return;
    if (mode === "practice" && practice.type === "cards") {
      if (/^[1-3]$/.test(e.key) && practice.revealed) {
        e.preventDefault();
        rate(Number(e.key));
      } else if (
        (e.key === " " || e.key === "Enter") &&
        !e.target.closest("button") &&
        !practice.revealed
      ) {
        e.preventDefault();
        flip();
      }
    }
  }
  function mount(config) {
    options = config;
    $("library-open").onclick = open;
    $("lib-home").onclick = close;
    $("lib-size").onchange = () => {
      state().size = Number($("lib-size").value);
      selected = 0;page=0;
      save();
      browse();
    };
    $("lib-search").oninput = $("lib-filter").onchange = $("wl-lib-scope").onchange = ()=>{page=0;browse();};
    const move=delta=>{page+=delta;browse();$("lib-list-count").focus({preventScroll:true});$("lib-list-count").scrollIntoView({block:"start"});};$("wl-lib-prev").onclick=()=>move(-1);$("wl-lib-next").onclick=()=>move(1);
    $("lib-view-decks").onclick = () => {
      allView = false;page=0;
      $("lib-search").value = "";
      $("lib-filter").value = "all";
      browse();
    };
    $("lib-view-all").onclick = () => {
      allView = true;page=0;
      browse();
    };
    $("lib-all-decks").onclick = () => {
      screen("browse");
      browse();
      $("lib-title").focus();
    };
    $("lib-direction").onchange = () => {
      state().direction = $("lib-direction").value;
      save();
    };
    $("wl-lib-filter-cards").onclick=()=>start("cards",false,filteredPool,true);
    $("wl-lib-filter-quiz").onclick=()=>start("quiz",false,filteredPool,true);
    $("lib-cards-start").onclick = () => start("cards");
    $("lib-quiz-start").onclick = () => start("quiz");
    $("lib-weak-start").onclick = () => start("cards", true);
    $("lib-flip").onclick = flip;
    for (let i = 1; i <= 3; i++) $("lib-rate-" + i).onclick = () => rate(i);
    $("lib-speak").onclick = () => speak(practice.queue[practice.cursor].word);
    $("lib-quiz-form").onsubmit = (e) => {
      e.preventDefault();
      if (!practice || practice.resolved) return;
      const value = $("lib-quiz-answer")
        .value.toLowerCase()
        .trim()
        .replace(/\s+/g, " ");
      if (value === practice.queue[practice.cursor].word.toLowerCase())
        resolve(!practice.mistake);
      else if(value){practice.mistake=true;
        $("lib-quiz-feedback").textContent = "Chưa khớp. Hãy thử sửa lại; lượt này sẽ được ghi nhận là cần củng cố.";}
    };
    $("lib-quiz-reveal").onclick = () => resolve(false);
    $("lib-quiz-next").onclick = () => {
      if (practice?.resolved) {
        practice.cursor++;
        question();
      }
    };
    $("lib-stop").onclick = finish;
    $("lib-result-back").onclick = backFromResult;
    $("lib-result-retry").onclick = () => {if(practice?.retryPool?.length)start("quiz",false,practice.retryPool,practice.fromList);};
  }
  globalThis.VocabularyLibrary = {
    open,
    close,
    mount,
    isOpen: () => !$("library").hidden,
    handleKey,
  };
})();
