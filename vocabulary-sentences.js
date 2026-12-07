"use strict";
const VocabularySentences = (() => {
  const exercises = [
    {
      id: "family-education-essential-needs",
      topic: "IELTS Writing Task 2 — Family & Education",
      title: "Giải thích luận điểm",
      style: "Mở rộng luận điểm bằng mệnh đề quan hệ",
      source: "Trẻ em lớn lên trong những gia đình có thu nhập hạn chế thường phải cân nhắc kỹ hơn khi sử dụng tiền, điều này giúp các em học cách phân biệt nhu cầu thiết yếu và những khoản chi không cần thiết.",
      reference: "Children growing up in low-income families often have to think carefully about how they spend money, which helps them distinguish between essential needs and unnecessary expenses.",
      structures: [
        ["grow up in + N", "lớn lên trong một môi trường/gia đình."],
        ["think carefully about + N/V-ing", "cân nhắc kỹ về điều gì."],
        ["which helps + O + V", "điều này giúp ai làm gì."],
        ["distinguish between A and B", "phân biệt A và B."],
      ],
      vocabulary: [
        ["low-income families", "gia đình thu nhập thấp."],
        ["essential needs", "nhu cầu thiết yếu."],
        ["unnecessary expenses", "khoản chi không cần thiết."],
      ],
    },
    {
      id: "family-education-textbooks",
      topic: "IELTS Writing Task 2 — Family & Education",
      title: "Đưa ra ví dụ",
      source: "Chẳng hạn, những đứa trẻ này có thể lựa chọn mua sách giáo khoa cũ hoặc mượn sách từ thư viện thay vì mua sách mới để giảm chi phí học tập.",
      reference: "For instance, these children may choose to buy second-hand textbooks or borrow them from a library rather than purchase new ones to reduce their educational expenses.",
      structures: [
        ["For instance, + clause", "chẳng hạn, ví dụ."],
        ["choose + to V", "lựa chọn làm gì."],
        ["borrow something from somewhere", "mượn thứ gì từ đâu."],
        ["rather than + V", "thay vì làm gì (trong cấu trúc song song này)."],
        ["to + V", "diễn đạt mục đích."],
      ],
      vocabulary: [
        ["second-hand textbooks", "sách giáo khoa cũ."],
        ["educational expenses", "chi phí học tập."],
        ["purchase new ones", "mua những cuốn mới."],
        ["reduce expenses", "giảm chi phí."],
      ],
    },
    {
      id: "family-education-budgeting",
      topic: "IELTS Writing Task 2 — Family & Education",
      title: "Kết quả và liên hệ đề bài",
      source: "Kết quả là, các em có thể phát triển kỹ năng quản lý ngân sách hiệu quả, giúp chuẩn bị tốt hơn để đối phó với những khó khăn tài chính khi trưởng thành.",
      reference: "As a result, they may develop effective budgeting skills, which can better prepare them to cope with financial difficulties in adulthood.",
      structures: [
        ["As a result, + clause", "kết quả là."],
        ["develop + skills", "phát triển kỹ năng."],
        ["which can + V", "điều này có thể..."],
        ["prepare somebody to + V", "chuẩn bị cho ai làm gì."],
      ],
      vocabulary: [],
    },
    {id:"environment-heat",topic:"Môi trường & đô thị",title:"Nêu giải pháp",style:"Mục đích · can help + V",source:"Việc trồng thêm cây ở những khu phố đông đúc có thể giúp giảm nhẹ tác động của nắng nóng cực đoan.",reference:"Planting more trees in densely populated neighbourhoods can help mitigate the effects of extreme heat.",structures:[["V-ing as subject","Dùng danh động từ làm chủ ngữ."],["can help + V","Có thể giúp thực hiện một hành động."]],vocabulary:[["mitigate the effects","giảm nhẹ tác động"],["densely populated neighbourhoods","khu phố đông dân"]]},
    {id:"environment-water",topic:"Môi trường & đô thị",title:"Giải thích nguyên nhân",style:"Nguyên nhân · because",source:"Cây non dễ bị tổn thương trong thời tiết khô hạn vì rễ của chúng chưa thể hấp thụ đủ nước.",reference:"Young trees are susceptible to damage during dry weather because their roots cannot yet absorb enough water.",structures:[["be susceptible to + N","dễ bị ảnh hưởng bởi"],["because + clause","giải thích nguyên nhân"]],vocabulary:[["absorb enough water","hấp thụ đủ nước"],["dry weather","thời tiết khô hạn"]]},
    {id:"environment-choice",topic:"Môi trường & đô thị",title:"So sánh ưu tiên",style:"So sánh · rather than",source:"Các thành phố nên ưu tiên những loài cây có khả năng chống chịu tốt thay vì chỉ lựa chọn dựa vào vẻ ngoài.",reference:"Cities should prioritise resilient tree species rather than choose them solely for their appearance.",structures:[["should + V","đưa ra đề xuất"],["rather than + V","đối chiếu hai lựa chọn song song"]],vocabulary:[["resilient tree species","loài cây có khả năng chống chịu"],["solely","chỉ, duy nhất"]]},
    {id:"work-learning",topic:"Công việc & học tập",title:"Mô tả thói quen",style:"Thói quen · by + V-ing",source:"Người học có thể củng cố trí nhớ bằng cách tự nhớ lại từ vựng trước khi xem đáp án.",reference:"Learners can strengthen their memory by recalling vocabulary before looking at the answers.",structures:[["by + V-ing","chỉ cách thực hiện"],["before + V-ing","trước khi làm gì"]],vocabulary:[["recall vocabulary","tự nhớ lại từ vựng"],["strengthen memory","củng cố trí nhớ"]]},
    {id:"work-feedback",topic:"Công việc & học tập",title:"Nêu lợi ích",style:"Kết quả · allow + O + to V",source:"Phản hồi cụ thể cho phép nhân viên xác định những kỹ năng mà họ cần cải thiện.",reference:"Specific feedback allows employees to identify the skills they need to improve.",structures:[["allow + O + to V","cho phép ai làm gì"],["the skills (that) they need to improve","mệnh đề quan hệ xác định"]],vocabulary:[["specific feedback","phản hồi cụ thể"],["identify skills","xác định kỹ năng"]]},
    {id:"work-balance",topic:"Công việc & học tập",title:"Trình bày đánh đổi",style:"Đối lập · although",source:"Mặc dù các công cụ số có thể tiết kiệm thời gian, người dùng vẫn cần kiểm tra độ chính xác của thông tin mà họ nhận được.",reference:"Although digital tools can save time, users still need to check the accuracy of the information they receive.",structures:[["Although + clause, clause","nêu sự nhượng bộ"],["need to + V","cần làm gì"]],vocabulary:[["digital tools","công cụ số"],["accuracy of information","độ chính xác của thông tin"]]},
  ];
  exercises.push(...WordLabUnitSentences);
  const $ = (id) => document.getElementById(id);
  const activeUnit=()=>window.CAMBRIDGE_UNITS.find(u=>u.id===new URLSearchParams(location.search).get("deck"));

  function tokenize(text) {
    return Array.from(text.matchAll(/[\p{L}\p{N}]+(?:[-‐‑’'][\p{L}\p{N}]+)*/gu), (match) => ({
      text: match[0],
      value: match[0].toLowerCase().replace(/’/g, "'").replace(/[‐‑]/g, "-"),
      start: match.index,
    }));
  }

  function feedbackWord(text, className) {
    const word = document.createElement("span");
    word.lang = "en";
    word.className = className;
    word.textContent = text;
    return word;
  }

  const letterCount = (text) => text.match(/[\p{L}\p{N}]/gu).length;

  function fillNotes(id, entries) {
    $(id).replaceChildren(...entries.flatMap(([term, meaning]) => {
      const label = document.createElement("dt");
      label.lang = "en";
      label.textContent = term;
      const definition = document.createElement("dd");
      definition.textContent = meaning;
      return [label, definition];
    }));
  }

  let handlers, draftObserver;
  function close() {
    WordLabAudio.stop("sentences");
    handlers?.abort();
    draftObserver?.disconnect();
    $("sentences").hidden = true;
  }
  function open(id) {
    close();
    handlers = new AbortController();
    const options = {signal: handlers.signal};
    const unit=activeUnit();
    const exercise = exercises.find((item) => item.id === id) ?? exercises.find(e=>e.unit===unit?.unit&&unit) ?? exercises[0];
    $("wl335-sentence-scope").textContent=exercise.unit?"Bài bổ trợ tự biên soạn theo Unit Cambridge; không phải bài tập nguyên gốc của giáo trình.":"Bài luyện chung. Có thể chọn bài vận dụng từ vựng của một Unit ở danh sách trên.";
    const jump=$("wl335-sentence-current");jump.hidden=!unit||exercise.unit===unit.unit;jump.onclick=()=>open(exercises.find(e=>e.unit===unit.unit).id);
    const target=$("wl335-sentence-words");target.hidden=!exercise.unit;target.replaceChildren();
    if(exercise.unit){const heading=document.createElement("strong");heading.textContent="Từ mục tiêu (tùy chọn)";const details=document.createElement("details"),summary=document.createElement("summary");summary.textContent="Xem từ gợi ý";details.append(summary);for(const [word,meaning] of exercise.vocabulary){const line=document.createElement("p");line.textContent=`${word} — ${meaning}`;details.append(line);}target.append(heading,details);}
    $("wl335-sentence-speak").onclick=()=>WordLabAudio.speak(exercise.reference,{owner:"sentences",done:status=>{if(status!=="ok"&&status!=="cancelled")$("sentence-save").textContent="Không phát được câu mẫu.";}});
    const topicFilter=$("wl-sentence-topic-filter");
    topicFilter.replaceChildren(...[...new Set(exercises.map(e=>e.topic))].map(topic=>{const opt=document.createElement("option");opt.value=opt.textContent=topic;return opt;}));
    topicFilter.value=exercise.topic;
    topicFilter.addEventListener("change",()=>open(exercises.find(e=>e.topic===topicFilter.value).id),options);
    const storageKey = `letsstudy-sentence-draft-v1:${exercise.id}`;
    const draft = $("sentence-draft");
    const annotation = $("sentence-annotation");
    const status = $("sentence-save");
    const check = $("sentence-check");
    const feedback = $("sentence-feedback");
    const compare = $("sentence-compare");
    const reveal = $("sentence-reveal");
    const reference = $("sentence-reference");
    const referenceCopy = $("sentence-reference-copy");
    const comparison = $("sentence-comparison");
    const comparisonCopy = $("sentence-comparison-copy");
    const levels = document.querySelectorAll('input[name="sentence-level"]');
    let level = "easy";
    draft.value = "";
    status.textContent = "";
    feedback.replaceChildren();
    annotation.hidden = true;
    reference.hidden = true;
    comparison.hidden = true;
    reveal.setAttribute("aria-expanded", "false");

    $("sentence-picker").replaceChildren(...exercises.filter(item=>item.topic===exercise.topic).map((item, index) => {
      const link = document.createElement("a");
      const query = new URLSearchParams(location.search);query.set("view","sentences");query.set("exercise",item.id);query.delete("libQuery");query.delete("libStatus");
      link.href = `?${query}`;
      link.addEventListener("click", (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        open(item.id);
      }, options);
      link.textContent = `Câu ${String(index + 1).padStart(2, "0")} · ${item.title}`;
      try {
        const saved = JSON.parse(localStorage.getItem(`letsstudy-sentence-draft-v1:${item.id}`));
        if (saved?.draft?.trim()) link.dataset.hasDraft = "true";
      } catch {}
      if (item === exercise) link.setAttribute("aria-current", "page");
      return link;
    }));
    const refreshDraftCount=()=>{const count=exercises.filter(e=>{try{return !!JSON.parse(localStorage.getItem(`letsstudy-sentence-draft-v1:${e.id}`))?.draft?.trim()}catch{return false}}).length;$("wl-sentence-draft-count").textContent=`${count}/${exercises.length} bài có bản nháp`;};
    refreshDraftCount();
    $("sentence-topic").textContent = exercise.topic;
    $("sentence-style").textContent = exercise.style ?? "";
    $("sentence-style").hidden = !exercise.style;
    $("sentence-purpose").textContent = exercise.title;
    $("wl-sentence-objective").textContent=exercise.style||exercise.structures[0]?.[1]||"Diễn đạt đầy đủ ý tiếng Việt bằng câu tiếng Anh tự nhiên.";
    $("sentence-source").textContent = exercise.source;
    fillNotes("sentence-structures", exercise.structures);
    fillNotes("sentence-vocabulary", exercise.vocabulary);
    $("sentence-vocabulary").closest("details").hidden = !exercise.vocabulary.length;

    // Count hyphenated compounds as one word and show only their letter count.
    const words = tokenize(exercise.reference);
    const masks = words.map(({ text }) => "*".repeat(letterCount(text)));
    $("sentence-count").textContent = `Số từ trong câu mẫu: ${words.length}`;
    $("sentence-blanks").textContent = words
      .map(({ text }) => "_".repeat(letterCount(text)))
      .join(" ");

    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (typeof saved?.draft === "string") draft.value = saved.draft;
      if (saved?.level === "hard") level = "hard";
      if (draft.value) status.textContent = "Đã khôi phục bản nháp trên thiết bị này.";
    } catch {
      status.textContent = "Không thể đọc bản nháp đã lưu trên thiết bị này.";
    }

    function save() {
      try {
        localStorage.setItem(storageKey, JSON.stringify({ draft: draft.value, level }));
        status.textContent = draft.value ? "Đã lưu bản nháp trên thiết bị này." : "";
        const active = $("sentence-picker").querySelector('[aria-current="page"]');
        if (draft.value.trim()) active.dataset.hasDraft = "true";
        else delete active.dataset.hasDraft;
        refreshDraftCount();
      } catch {
        status.textContent = "Không thể lưu bản nháp trên thiết bị này.";
      }
    }

    function updateDraft() {
      compare.disabled = !draft.value.trim();
      check.disabled = !tokenize(draft.value).length;
      comparisonCopy.textContent = draft.value;
      if (compare.disabled) comparison.hidden = true;
      if (check.disabled) feedback.replaceChildren();
    }

    function showReference(show, comparing = false) {
      if(!show)WordLabAudio.stop("sentences");
      reference.hidden = !show;
      referenceCopy.textContent = show ? exercise.reference : "";
      comparison.hidden = !comparing;
      reveal.textContent = show ? "Ẩn câu mẫu" : "Xem câu mẫu";
      reveal.setAttribute("aria-expanded", String(show));
    }

    function syncAnnotation() {
      if (annotation.hidden) return;
      annotation.style.width = `${draft.clientWidth}px`;
      annotation.scrollTop = draft.scrollTop;
    }

    function underline(word) {
      annotation.hidden = !word;
      annotation.replaceChildren();
      if (!word) return;
      annotation.append(
        draft.value.slice(0, word.start),
        feedbackWord(word.text, "sentence-underline"),
        draft.value.slice(word.start + word.text.length),
        "\u200b",
      );
      syncAnnotation();
    }

    function checkDraft() {
      const typed = tokenize(draft.value);
      if (!typed.length) return;
      globalThis.WordLabSentenceActivity?.(exercise.unit);
      showReference(false);

      let index = 0;
      while (words[index] && typed[index]?.value === words[index].value) index++;
      const expected = words[index];
      const current = typed[index];
      const line = document.createElement("p");
      line.className = "sentence-feedback-line";
      if (index) {
        line.append(feedbackWord(
          typed.slice(0, index).map((word) => word.text).join(" "),
          "sentence-match",
        ));
      }

      const heading = document.createElement("p");
      heading.className = "sentence-feedback-status";
      let start = current?.start ?? draft.value.length;
      let end = start + (current?.text.length ?? 0);
      let markedWord = current;
      if (!expected && !current) {
        heading.textContent = "Tất cả các từ đều khớp với câu mẫu.";
      } else {
        const partial = current && expected?.value.startsWith(current.value);
        const missing = !current || (!partial && current.value === words[index + 1]?.value);
        const extra = !missing && (!expected || (!partial && typed[index + 1]?.value === expected.value));
        heading.textContent = "Khác câu mẫu";
        if (missing) {
          markedWord = undefined;
          end = start;
        } else if (extra) {
          heading.textContent = `Từ thêm so với câu mẫu: ${current.text}`;
        }
        if (expected && !extra) {
          line.append(index ? " " : "", feedbackWord(expected.text, "sentence-expected"));
        }
        const remaining = masks.slice(index + Number(!extra));
        if (remaining.length) {
          const suffix = feedbackWord(remaining.join(" "), "sentence-masked-tail");
          suffix.setAttribute("aria-label", "Phần còn lại của câu mẫu được ẩn");
          suffix.hidden = level === "hard";
          line.append(line.hasChildNodes() ? " " : "", suffix);
        }
        if (partial) start = end;
      }

      underline(markedWord);
      const note = document.createElement("p");
      note.className = "sentence-note";
      note.textContent = "Các cách diễn đạt khác vẫn có thể đúng.";
      feedback.replaceChildren(heading, line, note);
      draft.focus({ preventScroll: true });
      draft.setSelectionRange(start, end);
      const visibleTop = window.visualViewport?.offsetTop ?? 0;
      const visibleBottom = visibleTop + (window.visualViewport?.height ?? innerHeight);
      const roomAboveDraft = draft.getBoundingClientRect().top - visibleTop;
      const overflow = line.getBoundingClientRect().bottom - visibleBottom;
      if (roomAboveDraft < 0) window.scrollBy(0, roomAboveDraft - 8);
      else if (overflow > 0) window.scrollBy(0, Math.min(overflow + 8, roomAboveDraft));
    }

    for (const radio of levels) {
      radio.checked = radio.value === level;
      radio.addEventListener("change", () => {
        level = radio.value;
        $("sentence-hint").hidden = level === "hard";
        const suffix = feedback.querySelector(".sentence-masked-tail");
        if (suffix) suffix.hidden = level === "hard";
        save();
      }, options);
    }
    $("sentence-hint").hidden = level === "hard";
    draft.addEventListener("input", () => {
      underline();
      updateDraft();
      save();
    }, options);
    draft.addEventListener("scroll", syncAnnotation, options);
    draftObserver = new ResizeObserver(syncAnnotation);
    draftObserver.observe(draft);
    draft.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" || event.shiftKey || event.altKey || event.ctrlKey ||
          event.metaKey || event.isComposing || event.keyCode === 229) return;
      event.preventDefault();
      if (!event.repeat) checkDraft();
    }, options);
    check.addEventListener("click", checkDraft, options);
    const viewport = window.visualViewport;
    viewport?.addEventListener("resize", () => {
      if (document.activeElement !== draft || viewport.scale !== 1) return;
      const bottom = viewport.offsetTop + viewport.height;
      const overlap = draft.getBoundingClientRect().bottom - bottom;
      if (overlap > 0) window.scrollBy(0, overlap + 12);
    }, options);
    reveal.addEventListener("click", () => showReference(reference.hidden), options);
    compare.addEventListener("click", () => {
      showReference(true, true);
      $("sentence-reference-title").focus();
    }, options);
    updateDraft();
    $("home").hidden = true;
    $("sentences").hidden = false;
    $("sentence-title").focus({ preventScroll: true });
  }

  function exportDrafts() {
    const result = {};
    for (const {id} of exercises) {
      const raw = localStorage.getItem(`letsstudy-sentence-draft-v1:${id}`);
      if (raw !== null) result[id] = JSON.parse(raw);
    }
    return result;
  }
  function validDrafts(data) {
    return data && typeof data === "object" && !Array.isArray(data) &&
      Object.entries(data).every(([id, value]) => exercises.some(item => item.id === id) &&
        value && typeof value.draft === "string" && value.draft.length <= 200000 &&
        ["easy", "hard"].includes(value.level));
  }
  function importDrafts(data) {
    if (!validDrafts(data)) throw Error("Bản nháp không hợp lệ");
    for (const [id, value] of Object.entries(data))
      localStorage.setItem(`letsstudy-sentence-draft-v1:${id}`, JSON.stringify(value));
  }
  return { open, close, exportDrafts, validDrafts, importDrafts };
})();
