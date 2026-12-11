"use strict";
(() => {
  const N = globalThis.GuardianNursery,
    M = globalThis.GuardianModel,
    $ = (id) => document.getElementById(id);
  let options,
    run = null,
    tab = "pet",
    filter = "ship",
    previewGear = "",
    previewPlay = false,
    toastTimer,
    collectionFilter = "all",
    collectionQuery = "",
    renderedTab = null,
    lastSummonResults = null,
    summonBusy = false;
  const localDate = () => new Date().toLocaleDateString("sv-SE");
  const state = () => {
    const root = options.getStore();
    if (!root.guardian) root.guardian = M.create();
    N.ensure(root.guardian);
    globalThis.GuardianEquipment?.ensure(root.guardian);
    return root.guardian;
  };
  const node = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  };
  const number = (n) => n.toLocaleString("vi-VN");
  function petArt(id, index) {
    const p = M.pets.find((p) => p.id === id) || M.pets[0];
    return GuardianArt.draw(p, index, index === 0);
  }
  function rarityTag(p) {
    const t = N.tiers[p.rarity];
    return node("span", "g-rarity rarity-" + p.rarity, t.name);
  }
  function activeXP(s) {
    return N.ensure(s).pets[s.pet].xp;
  }
  // Transactional station actions: roll back the in-memory guardian if storage rejects the write.
  function transact(action) {
    const root=options.getStore(),before=JSON.parse(JSON.stringify(state()));
    let result;
    try { result=action(); if(!result.ok){root.guardian=before;return result;} if(!options.save())throw Error('save');return result; }
    catch {root.guardian=before;return {ok:false,message:"Không lưu được giao dịch. Đã hủy thay đổi trong Trạm Sao; hãy kiểm tra Cài đặt và sao lưu."};}
  }
  function mutate(action) {
    const result=transact(action);
    renderHome();renderDialog();notify(result.message);return result;
  }
  const equipment = (s) =>
    Object.fromEntries(
      Object.entries(s.equipment).map(([k, id]) => [
        k,
        M.catalog.find((x) => x.id === id),
      ]),
    );
  function itemArt(item) {
    return GuardianGearArt.preview(item);
  }
  function meter(value, max, label) {
    const wrap = node("div", "g-meter"),
      bar = node("progress");
    bar.max = max;
    bar.value = Math.min(max, value);
    bar.setAttribute("aria-label", label);
    wrap.append(bar, node("small", "", label));
    return wrap;
  }
  function notify(message) {
    $("g-message").textContent = message;
  }
  function applyArena() {
    const s = state(),
      items = equipment(s);
    const arena=$("arena"), stage=M.stage(s).index;
    if(arena.dataset.sky!==items.sky.art) arena.dataset.sky=items.sky.art;
    if(arena.dataset.trail!==items.trail.id) {
      arena.style.setProperty("--beam",items.trail.color);
      arena.dataset.trail=items.trail.id;
    }
    const setArt=(id,key,draw)=>{
      const el=$(id);
      if(el.dataset.renderedArt===key && el.firstElementChild) return;
      el.innerHTML=draw(); el.dataset.renderedArt=key;
    };
    // Equipment and pet art are stable during a word. Do not replace them on every reward.
    setArt("guardian-ship",items.ship.id,()=>GuardianGearArt.draw(items.ship));
    setArt("enemy-art",items.target.id,()=>GuardianGearArt.draw(items.target));
    setArt("laser",items.trail.id,()=>GuardianGearArt.beam(items.trail));
    setArt("arena-companion",`${s.pet}:${stage}`,()=>petArt(s.pet,stage));
    arena.querySelector(".arena-coordinate").textContent=items.sky.name.toUpperCase();
  }
  function renderHome() {
    if (!options) return;
    const s = state();
    M.today(s, localDate());
    const l = M.petLevel(s),
      p = M.pets.find((p) => p.id === s.pet),
      stage = M.stage(s);
    $("g-home-art").innerHTML = petArt(s.pet, stage.index);
    $("g-home-name").textContent = s.petName || p.name;
    $("g-home-status").textContent =
      `${stage.name} · cấp ${l} · ${N.ensure(s).tickets} vé triệu hồi`;
    $("g-home-coins").textContent = number(s.coins);
    $("g-home-xp").value = activeXP(s) - M.threshold(l);
    $("g-home-xp").max = M.threshold(l + 1) - M.threshold(l);
    $("g-home-xp").setAttribute(
      "aria-label",
      `${activeXP(s) - M.threshold(l)} / ${M.threshold(l + 1) - M.threshold(l)} XP đến cấp tiếp theo`,
    );
    const mission = M.missions(s).find((m) => !s.day.missions.includes(m.id));
    $("g-home-mission").textContent = mission
      ? `${mission.title}: ${Math.min(mission.value, mission.target)}/${mission.target} · +${mission.coins} xu`
      : "Đã xong nhiệm vụ hôm nay. Linh thú chờ chuyến bay tiếp theo.";
    applyArena();
    globalThis.PetRoaming?.render(s);
  }
  function petPage(body) {
    const s = state(),
      n = N.ensure(s),
      stage = M.stage(s),
      l = M.petLevel(s),
      p = M.pets.find((p) => p.id === s.pet);
    const hero = node("div", "g-pet-hero rarity-" + p.rarity);
    hero.innerHTML = petArt(p.id, stage.index);
    const info = node("div");
    info.append(
      rarityTag(p),
      node("h3", "", s.petName || p.name),
      node(
        "p",
        "g-muted",
        `${p.name} · ${stage.index ? "Bậc " + stage.index + "/" + stage.total : stage.name} · cấp ${l}`,
      ),
      meter(
        activeXP(s) - M.threshold(l),
        M.threshold(l + 1) - M.threshold(l),
        `${activeXP(s) - M.threshold(l)} / ${M.threshold(l + 1) - M.threshold(l)} XP đến cấp ${l + 1}`,
      ),
    );
    hero.append(info);
    body.append(hero);
    const naming = node("form", "g-naming"),
      label = node("label", "", "Tên bạn đồng hành"),
      input = node("input"),
      save = node("button", "", "Lưu tên");
    input.id = "g-pet-name";
    input.maxLength = 24;
    input.value = s.petName;
    label.htmlFor = input.id;
    save.type = "submit";
    naming.append(label, input, save);
    naming.onsubmit = (e) => {
      e.preventDefault();
      mutate(()=>{s.petName=input.value.trim();return {ok:true,message:"Đã lưu tên bạn đồng hành."};});
    };
    body.append(naming);
    const callout = node("div", "g-callout");
    callout.append(
      node(
        "strong",
        "",
        stage.index === 0
          ? "Trứng đang chờ nở"
          : stage.next
            ? "Tiến hóa tiếp theo: " + stage.next.name
            : "Đã đạt hình thái cuối",
      ),
    );
    callout.append(
      node(
        "p",
        "g-muted",
        stage.index === 0
          ? "Gõ đúng từ trong Vệ binh để tăng tiến độ ấp. Không cần đợi đủ ngày."
          : stage.next
            ? `Đạt cấp ${stage.next.level} bằng XP học và XP trùng loài; không có yêu cầu ngày học.`
            : stage.total === 1
              ? "Normal có một hình thái hoàn chỉnh khi nở; XP và cấp vẫn tăng, không tiến hóa thêm."
              : "Đã hoàn tất các bậc tiến hóa của loài. XP và cấp vẫn được giữ và tiếp tục tăng.",
      ),
    );
    body.append(callout);
    const coverage = GuardianArt.progress();
    const artStatus = node("div", "g-art-progress");
    artStatus.append(
      node(
        "strong",
        "",
        `Mẫu A: ${coverage.species}/${coverage.totalSpecies} loài · ${coverage.forms}/${coverage.totalForms} hình thái`,
      ),
      node(
        "p",
        "g-muted",
        `Đã hoàn tất ${coverage.completedTiers.map((key) => N.tiers[key].name).join(", ")} · ${coverage.completedTiers.length}/5 nhóm. ${coverage.forms === coverage.totalForms ? "Toàn bộ linh thú đã có ảnh mẫu A cho từng bậc tiến hóa. Trứng dùng hình riêng." : "Các loài còn lại đang dùng hình minh họa cũ trong lúc chờ bộ ảnh mới."}`,
      ),
    );
    const artLink = node(
      "a",
      "",
      "Xem các loài đã đổi và từng bậc tiến hóa ↗",
    );
    artLink.href = "./pet-art-preview.html";
    artStatus.append(artLink);
    const album = node("section", "wl-station-album");
    const albumCopy = node("div");
    albumCopy.append(node("h3", "", "Bộ sưu tập linh thú"), meter(Object.keys(n.pets).length, M.pets.length, `${Object.keys(n.pets).length} / ${M.pets.length} loài đã sở hữu`));
    const albumButton = node("button", "", "Mở bộ sưu tập →");
    albumButton.onclick = () => { tab = "collection"; renderDialog(); $("g-tabs").querySelector('[data-tab="collection"]').focus(); };
    album.append(albumCopy, albumButton);
    body.append(album);
    const artDetails = node("details", "wl-art-details");
    artDetails.append(node("summary", "", "Thông tin bộ ảnh linh thú"), artStatus);
    body.append(artDetails);
  }
  function collectionPage(body) {
    const s = state(), n = N.ensure(s);
    const filters = node("div", "g-filters");
    for (const [key, label] of [
      ["owned", "Đã nhận"],
      ["all", "Tất cả"],
      ...Object.entries(N.tiers).map(([k, v]) => [k, v.name]),
    ]) {
      const b = node("button", "", label);
      b.dataset.collectionFilter = key;
      b.setAttribute("aria-pressed", String(collectionFilter === key));
      b.onclick = () => {
        collectionFilter = key;
        renderDialog();
      };
      filters.append(b);
    }
    body.append(
      node(
        "h3",
        "",
        `Bách khoa linh thú · ${Object.keys(n.pets).length} / ${M.pets.length} loài`,
      ),
      filters,
    );
    const searchWrap = node("div", "wl-pet-search");
    const label = node("label", "", "Tìm linh thú");
    const search = node("input");
    search.id = "g-pet-search"; search.type = "search"; search.placeholder = "Tên hoặc độ hiếm…"; search.value = collectionQuery; label.htmlFor = search.id;
    const count = node("p", "g-muted"); count.setAttribute("role", "status");
    searchWrap.append(label, search, count); body.append(searchWrap);
    const grid = node("div", "g-pet-grid");
    const list = M.pets.filter(
      (p) =>
        collectionFilter === "all" ||
        (collectionFilter === "owned" && n.pets[p.id]) ||
        p.rarity === collectionFilter,
    );
    for (const p of list) {
      const own = n.pets[p.id],
        card = node("article", "g-small-card rarity-" + p.rarity);
      card.dataset.species = p.id;
      card.classList.toggle("g-unowned", !own);
      card.innerHTML = GuardianArt.draw(p, own?.hatched ? M.stage(s, p.id).index : 1);
      card.append(node("small", "g-collection-state", own ? "Đã sở hữu" : "Chưa sở hữu"));
      card.append(
        rarityTag(p),
        node("h4", "", p.name),
        node("p", "g-muted", p.description),
        node(
          "small",
          "g-requirement",
          own
            ? `${own.hatched ? "Bậc " + M.stage(s, p.id).index + "/" + M.formCount(p.id) : "Trứng chưa nở"} · cấp ${M.level(own.xp)} · ${own.xp} XP · nhận ${own.copies} lần`
            : p.price !== null
              ? "Mua trứng bằng xu hoặc triệu hồi"
              : "Chỉ nhận qua triệu hồi",
        ),
      );
      card.append(
        node(
          "small",
          "g-art-status",
          GuardianArt.assets[p.id]
            ? `Ảnh mẫu A · ${M.formCount(p.id)} hình thái`
            : `Hình minh họa cũ · chờ ảnh mới · ${M.formCount(p.id)} hình thái`,
        ),
      );
      const b = node(
        "button",
        "",
        s.pet === p.id
          ? "Đang đồng hành"
          : own?.hatched
            ? "Chọn đồng hành"
            : own
              ? "Đến lồng ấp"
              : "Chưa sở hữu",
      );
      b.disabled = s.pet === p.id || !own;
      b.dataset.pet = p.id;
      b.onclick = () => {
        if (!own?.hatched) {
          tab = "eggs";
          renderDialog();
          return;
        }
        mutate(()=>{s.pet=p.id;return {ok:true,message:"Đã chọn linh thú đồng hành."};});
      };
      card.append(b);
      if (GuardianArt.assets[p.id] && M.formCount(p.id) > 1) {
        const compare = node(
          "a",
          "g-form-link",
          `Xem ${M.formCount(p.id)} hình thái ↗`,
        );
        compare.href = `./pet-art-preview.html#${p.id}`;
        compare.target = "_blank";
        compare.rel = "noopener";
        card.append(compare);
      }
      grid.append(card);
    }
    const empty = node("p", "wl-empty", "Không tìm thấy linh thú phù hợp. Thử đổi từ khóa hoặc bộ lọc.");
    const normalize = text => text.toLocaleLowerCase("vi").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
    const applySearch = () => {
      collectionQuery = search.value;
      const query = normalize(collectionQuery.trim());
      let visible = 0;
      for (const card of grid.children) {
        const pet = M.pets.find(p => p.id === card.dataset.species);
        card.hidden = !normalize(`${pet.name} ${N.tiers[pet.rarity].name}`).includes(query);
        if (!card.hidden) visible++;
      }
      count.textContent = `${visible} / ${list.length} loài trong bộ lọc`;
      empty.hidden = visible !== 0;
    };
    search.addEventListener("input", applySearch);
    body.append(grid, empty); applySearch();
  }
  function eggsPage(body) {
    const s = state(),
      n = N.ensure(s);
    body.append(
      node("h3", "", "Lồng ấp ánh sao"),
      node(
        "p",
        "g-muted",
        "Ấp bằng những từ gõ đúng trong Vệ binh, không chờ đồng hồ hoặc ngày học. Chỉ một trứng được ấp mỗi lúc; cất trứng vẫn giữ tiến độ.",
      ),
    );
    const nest = node("div", "g-incubator");
    if (n.incubator) {
      const i = n.incubator,
        p = M.pets.find((p) => p.id === i.species);
      nest.innerHTML = GuardianArt.draw(p, 0, true);
      const text = node("div");
      text.append(
        rarityTag(p),
        node("h3", "", p.name),
        meter(
          i.progress,
          i.target,
          `${i.progress} / ${i.target} từ đúng để nở`,
        ),
      );
      const b = node("button", "", "Cất trứng / đổi trứng");
      b.onclick = () => mutate(() => N.pauseIncubation(s));
      text.append(b);
      nest.append(text);
    } else {
      nest.append(
        node(
          "p",
          "",
          "Lồng ấp đang trống. Chọn một trứng bên dưới hoặc mua trứng mới.",
        ),
      );
    }
    body.append(nest, node("h3", "", `Túi trứng · ${n.eggs.length}`));
    const grid = node("div", "g-pet-grid");
    for (const id of n.eggs) {
      const p = M.pets.find((p) => p.id === id),
        entry = n.pets[id],
        card = node("article", "g-small-card rarity-" + p.rarity);
      card.innerHTML = GuardianArt.draw(p, 0, true);
      card.append(
        rarityTag(p),
        node("h4", "", p.name),
        node(
          "p",
          "g-muted",
          `${N.tiers[p.rarity].hatch} từ đúng để nở · ${entry.xp} XP tích lũy`,
        ),
      );
      const active = n.incubator?.species === id,
        b = node(
          "button",
          "",
          active
            ? "Đang ấp"
            : n.incubator
              ? "Cất trứng hiện tại trước"
              : "Bắt đầu ấp",
        );
      b.disabled = !!n.incubator;
      b.dataset.egg = id;
      b.onclick = () => mutate(() => N.incubate(s, id));
      card.append(b);
      grid.append(card);
    }
    body.append(grid);
    if (!n.eggs.length)
      body.append(
        node(
          "p",
          "g-muted",
          "Bạn chưa có trứng chưa nở. Cửa hàng có trứng mua bằng xu, cổng triệu hồi có các loài độc quyền.",
        ),
      );
    body.append(
      node("h3", "", "Chợ trứng · mua đúng loài"),
      node(
        "p",
        "g-muted",
        "Chỉ cần đủ xu, không yêu cầu cấp hoặc ngày. Trứng trùng loài (kể cả còn đang ấp) chuyển thành XP cho đúng loài đó.",
      ),
    );
    const shop = node("div", "g-pet-grid");
    for (const p of M.pets.filter((p) => p.price !== null)) {
      const card = node("article", "g-small-card rarity-" + p.rarity);
      card.innerHTML = GuardianArt.draw(p, 0, true);
      card.append(
        rarityTag(p),
        node("h4", "", p.name),
        node(
          "p",
          "g-muted",
          n.pets[p.id]
            ? `Trùng loài: +${N.tiers[p.rarity].duplicateXP} XP`
            : `Trứng ${N.tiers[p.rarity].name} · ${N.tiers[p.rarity].hatch} từ để nở`,
        ),
      );
      if (p.id === "fox") {
        card.append(
          node("small", "g-muted", "Trứng khởi đầu được tặng miễn phí."),
        );
      } else {
        const b = node("button", "", `Mua · ${number(p.price)} xu`);
        b.disabled = s.coins < p.price;
        b.dataset.buyegg = p.id;
        b.onclick = () => {if(confirm(`Mua trứng ${p.name}? Giá được ghi trên thẻ.`))mutate(() => N.buyEgg(s, p.id));};
        card.append(b);
      }
      shop.append(card);
    }
    body.append(shop);
  }
  function gachaPage(body) {
    const s = state(),
      n = N.ensure(s),
      rates = N.rates(s);
    body.append(
      node(
        "p",
        "eyebrow",
        `CỔNG TRIỆU HỒI / ${M.pets.length} LOÀI · ${M.pets.filter((p) => p.rarity === "rainbow").length} RAINBOW`,
      ),
      node("h3", "", `${n.tickets} vé · 10 vé / lần`),
      node(
        "p",
        "g-muted",
        "Tặng 10 vé khi mở hệ trứng lần đầu. Mỗi lần gõ đúng chưa ra vé tăng thêm 5 điểm %: 5%, 10%, …, đến lần 20 chắc chắn có vé. Nhận vé thì đếm lại từ đầu. Vé cũng đến từ nhiệm vụ học; không bán bằng tiền thật. Lịch sử và bảo hiểm được giữ khi tải lại.",
      ),
    );
    const portal = node("div", "g-portal");
    portal.append(
      node("span", "g-portal-symbol", "✧"),
      node(
        "strong",
        "",
        n.pity === 49
          ? "Lượt tiếp theo chắc chắn Rainbow"
          : `Còn tối đa ${50 - n.pity} lượt tới Rainbow`,
      ),
      meter(
        n.pity,
        50,
        `${n.pity} / 50 lượt chưa ra Rainbow · đã triệu hồi ${n.pulls} lần`,
      ),
    );
    for (const count of [1, 10]) {
      const summon = node("button", "", count === 1 ? "Triệu hồi · 10 vé" : "Triệu hồi x10 · 100 vé");
      summon.id = count === 1 ? "g-summon" : "g-summon-ten";
      summon.disabled = n.tickets < count * 10 || summonBusy;
      summon.onclick = () => {
        if (summonBusy) return;
        if(!confirm(`Dùng ${count*10} vé để triệu hồi ${count} lần?`))return;
        const result = transact(()=>N.summonMany(s, count));
        if (!result.ok) { renderHome();renderDialog();notify(result.message); return; }
        summonBusy = true;
        lastSummonResults = n.history.slice(0, count).reverse();
        renderHome();
        renderDialog();
        notify(result.message);
        $("g-results-title")?.focus({ preventScroll: true });
        $("g-results-title")?.scrollIntoView({ block: "start" });
      };
      portal.append(summon);
    }
    body.append(portal);
    const results = lastSummonResults || n.history.slice(0, 1);
    const resultPanel = node("section", "g-summon-results");
    resultPanel.setAttribute("aria-label", "Kết quả triệu hồi");
    if (results.length) {
      const title = node("h3", "", `Đã nhận ${results.length} kết quả triệu hồi`);
      title.id = "g-results-title";
      title.tabIndex = -1;
      resultPanel.append(title);
    }
    const resultGrid = node("div", results.length > 1 ? "g-draw-grid" : "");
    for (const last of results) {
      const p = M.pets.find((p) => p.id === last.species),
        result = node(
          "div",
          "g-summon-result rarity-" +
            p.rarity +
            (summonBusy ? " g-new-draw" : ""),
        );
      result.dataset.species = p.id;
      result.innerHTML = GuardianArt.draw(p, 0, true);
      const info = node("div");
      info.append(
        rarityTag(p),
        node(
          "p",
          "eyebrow",
          `KẾT QUẢ LƯỢT #${last.pull}${last.guaranteed ? " · BẢO HIỂM 50" : ""}`,
        ),
        node("h3", "", `Nhận được trứng ${p.name}`),
        node(
          "p",
          "",
          last.duplicate
            ? `Trùng loài → +${last.xp} XP cho ${p.name}`
            : "Trứng mới đã vào túi! Chuyển sang Lồng ấp để bắt đầu.",
        ),
        node("p", "g-muted", p.description),
      );
      result.append(info);
      resultGrid.append(result);
    }
    resultPanel.append(resultGrid);
    if (summonBusy) {
      const ack = node("button", "", "Đã nhận kết quả");
      ack.id = "g-ack";
      ack.onclick = () => { summonBusy = false; renderDialog(); $("g-summon")?.focus(); };
      resultPanel.append(ack);
    }
    if (results.length) body.insertBefore(resultPanel, portal);
    const table = node("table", "g-odds");
    const caption = node("caption", "", "Tỷ lệ của lượt tiếp theo");
    table.append(caption);
    const header = node("tr");
    for (const t of ["Độ hiếm", "Cơ bản", "Lượt tới"])
      header.append(node("th", "", t));
    const head = node("thead");
    head.append(header);
    table.append(head);
    const tbody = node("tbody");
    for (const [key, t] of Object.entries(N.tiers)) {
      const row = node("tr");
      const cell = node("td");
      cell.append(node("span", "g-rarity rarity-" + key, t.name));
      row.append(
        cell,
        node("td", "", t.rate + "%"),
        node("td", "", rates[key] + "%"),
      );
      tbody.append(row);
    }
    table.append(tbody);
    body.append(
      table,
      node(
        "p",
        "g-muted",
        `Từ lượt 41 chưa ra Rainbow: tăng thêm 0,5 điểm % mỗi lượt; phần tăng lấy từ Normal. Lượt 50 bảo đảm Rainbow. Ra Rainbow thì bộ đếm về 0. Trong Rainbow ưu tiên loài chưa sở hữu cho đến khi đủ ${M.pets.filter((p) => p.rarity === "rainbow").length} loài; các loài còn lại cùng hạng có cơ hội bằng nhau.`,
      ),
    );
    const details = node("details"),
      summary = node("summary", "", "Tỷ lệ từng loài ở lượt tiếp theo");
    details.append(summary);
    const odds = node("ul", "g-probability-list");
    for (const p of M.pets) {
      const unseen = M.pets.filter(
          (x) => x.rarity === "rainbow" && !n.pets[x.id],
        ),
        eligible = p.rarity !== "rainbow" || !unseen.length || !n.pets[p.id],
        size =
          p.rarity === "rainbow" && unseen.length
            ? unseen.length
            : M.pets.filter((candidate) => candidate.rarity === p.rarity)
                .length;
      odds.append(
        node(
          "li",
          "",
          `${p.name}: ${eligible ? (rates[p.rarity] / size).toFixed(3) : "0.000"}%`,
        ),
      );
    }
    details.append(odds);
    body.append(details);
    const log = node("details");
    log.append(node("summary", "", `Lịch sử · ${n.pulls} lượt`));
    for (const h of n.history) {
      const p = M.pets.find((p) => p.id === h.species);
      log.append(
        node(
          "p",
          "g-history-row rarity-" + p.rarity,
          `#${h.pull} · ${N.tiers[p.rarity].name} · ${p.name} · ${h.duplicate ? "trùng +" + h.xp + " XP" : "trứng mới"}${h.guaranteed ? " · bảo hiểm" : ""}`,
        ),
      );
    }
    body.append(log);
  }
  function shopPage(body) {
    const s = state(),
      equipped = equipment(s),
      labels = {
        ship: "Phi thuyền",
        sky: "Bản đồ",
        target: "Mục tiêu",
        trail: "Đường đạn",
      },
      filters = node("div", "g-filters");
    for (const [slot, label] of Object.entries(labels)) {
      const b = node("button", "", label);
      b.dataset.filter = slot;
      b.setAttribute("aria-pressed", String(slot === filter));
      b.onclick = () => {
        filter = slot;
        renderDialog();
      };
      filters.append(b);
    }
    body.append(
      filters,
      node(
        "p",
        "g-muted",
        "Xem thử trước khi mua. Mỗi loại dùng một món đang trang bị; mua một lần, dùng mãi mãi. Chỉ cần đủ xu.",
      ),
    );
    const selected =
      M.catalog.find((i) => i.id === previewGear && i.slot === filter) ||
      M.catalog.find((i) => i.id === s.equipment[filter]);
    const showcase = node("section", "g-gear-showcase");
    showcase.setAttribute("aria-label", "Xem trước trang bị");
    const stage = node("div", "g-gear-showcase-stage");
    stage.innerHTML = GuardianGearArt.preview(selected, equipped, true);
    const demo = stage.firstElementChild;
    const playDemo = () => { demo.classList.remove("wl-demo-running"); void demo.offsetWidth; demo.classList.add("wl-demo-running"); };
    if (previewPlay) { previewPlay=false; requestAnimationFrame(()=>{if(demo.isConnected)playDemo();}); }
    const details = node("div", "g-gear-showcase-info");
    details.append(
      node("p", "eyebrow", "XEM TRƯỚC / " + labels[filter].toUpperCase()),
      Object.assign(node("h3", "", selected.name), {
        id: "g-gear-preview-title",
        tabIndex: -1,
      }),
      node("strong", "g-gear-effect", GuardianGearArt.effect(selected)),
      node("p", "wl-gear-visual", GuardianGearArt.visual(selected)),
      node("p", "g-muted", selected.description),
      node(
        "small",
        "g-gear-ownership",
        s.equipment[filter] === selected.id
          ? "Đang trang bị trong chuyến bay"
          : s.owned.includes(selected.id)
            ? "Đã sở hữu · có thể trang bị bên dưới"
            : `${number(selected.price)} xu · xem thử miễn phí`,
      ),
    );
    const replay=node("button","wl-demo-replay","▶ Bắn thử");
    replay.type="button"; replay.onclick=playDemo;
    details.append(replay,node("small","g-muted","Chỉ xem hiệu ứng, không tiêu xu hoặc thay đổi trang bị."));
    showcase.append(stage, details);
    body.append(showcase);
    const grid = node("div", "g-shop-grid");
    for (const item of M.catalog.filter((i) => i.slot === filter)) {
      const card = node("article", "g-shop-card"),
        art = node("div", "g-item-preview");
      art.innerHTML = GuardianGearArt.preview(item, equipped);
      card.dataset.gear = item.id;
      card.dataset.tier = GuardianGearArt.tier(item);
      card.style.setProperty("--gear-accent", item.color || "#9dd8d9");
      const owned = s.owned.includes(item.id),
        active = s.equipment[item.slot] === item.id,
        unlocked = M.unlocked(s, item);
      card.classList.toggle("is-equipped", active);
      card.classList.toggle("is-previewed",selected.id===item.id);
      const badge = node(
        "span",
        "g-gear-badge",
        active
          ? "ĐANG DÙNG"
          : `BẬC ${["I", "II", "III", "IV"][GuardianGearArt.tier(item) - 1]}`,
      );
      art.append(badge);
      card.append(
        art,
        node("p", "eyebrow", owned ? "ĐÃ SỞ HỮU" : `${number(item.price)} XU`),
        node("h3", "", item.name),
        node("strong", "g-gear-effect", GuardianGearArt.effect(item)),
        node("small", "wl-gear-visual", GuardianGearArt.visual(item)),
        node("p", "g-muted", item.description),
        node(
          "small",
          "g-requirement",
          "Chỉ cần đủ xu · không giới hạn ngày / cấp",
        ),
      );
      const b = node(
        "button",
        "",
        active
          ? "Đang trang bị"
          : owned
            ? "Trang bị"
            : !unlocked
              ? "Chưa mở khóa"
              : s.coins < item.price
                ? `Còn thiếu ${number(item.price - s.coins)} xu`
                : `Mua · ${number(item.price)} xu`,
      );
      b.disabled = active || (!owned && (!unlocked || s.coins < item.price));
      b.dataset.item = item.id;
      b.onclick = () => {
        if(!owned&&!confirm(`Mua ${item.name} với ${number(item.price)} xu?`))return;
        const result = transact(()=>M.buy(state(), item.id));
        if (result.ok) {
          previewGear = item.id; previewPlay=true;
        }
        renderHome();renderDialog();notify(result.message);
      };
      const preview = node("button", "g-gear-preview-button", "Xem thử");
      preview.dataset.preview = item.id;
      preview.setAttribute("aria-label", `Xem thử ${item.name}`);
      preview.setAttribute("aria-pressed", String(selected.id === item.id));
      preview.onclick = () => {
        previewGear = item.id; previewPlay=true;
        renderDialog();
        $("g-gear-preview-title").focus({ preventScroll: true });
        $("g-gear-preview-title")
          .closest(".g-gear-showcase")
          .scrollIntoView({ block: "nearest" });
      };
      const actions = node("div", "g-gear-card-actions");
      actions.append(preview, b);
      card.append(actions);
      grid.append(card);
    }
    body.append(grid);
  }
  function journeyPage(body) {
    const s = state();
    M.today(s,localDate());
    const missions=M.missions(s),claimed=missions.filter(m=>s.day.missions.includes(m.id));
    const overview=node("div","g-mission-overview");overview.append(node("strong","",`${claimed.length}/${missions.length} nhiệm vụ đã nhận thưởng`),node("p","g-muted",`${claimed.reduce((a,m)=>a+m.coins,0)} xu từ nhiệm vụ hôm nay · thưởng tự động, không cần bấm nhận.`));body.append(overview);
    body.append(
      node("h3", "", "Nhiệm vụ hôm nay"),
      node(
        "p",
        "g-muted",
        "Tự nhận thưởng ngay trong trận. Ngày mới tính theo giờ trên thiết bị.",
      ),
    );
    const tasks = node("div", "g-missions");
    for (const m of M.missions(s)) {
      const card = node("div", "g-mission"+(s.day.missions.includes(m.id)?" is-claimed":""));
      card.append(
        node("strong", "", m.title),
        node("p", "", m.description),
        meter(
          m.value,
          m.target,
          `${Math.min(m.value, m.target)} / ${m.target} · +${m.coins} xu${s.day.missions.includes(m.id) ? " · đã nhận" : ""}`,
        ),
      );
      tasks.append(card);
    }
    body.append(
      tasks,
      node("h3", "", "Bản đồ thám hiểm"),
      node(
        "p",
        "g-muted",
        `${number(s.cleanClears)} lượt đúng · ${M.distinct(s)} từ khác nhau · ${s.activeDays.length} ngày đồng hành. Ba điều kiện cùng mở một chặng mới.`,
      ),
    );
    const map = node("ol", "g-expeditions");
    for (const [index, sector] of M.sectors.entries()) {
      const unlocked = s.sectors.includes(sector.id),
        li = node("li", unlocked ? "is-unlocked" : "");
      li.append(
        node("span", "g-map-dot", unlocked ? "✦" : String(index + 1)),
        node("h4", "", sector.name),
        node(
          "p",
          "g-muted",
          `${sector.clears} lượt đúng · ${sector.days} ngày · ${sector.words} từ khác nhau`,
        ),
        node(
          "small",
          "",
          unlocked ? "Đã khám phá" : `Thưởng ${sector.coins} xu khi mở`,
        ),
      );
      map.append(li);
    }
    body.append(map, node("h3", "", "Huy hiệu của bạn"));
    const badges = node("div", "g-badges");
    for (const badge of M.badges(s)) {
      const card = node(
        "div",
        "g-badge" + (badge.value >= badge.target ? " earned" : ""),
      );
      card.append(
        node("span", "", badge.value >= badge.target ? "✧" : "◇"),
        node("strong", "", badge.name),
        node(
          "small",
          "",
          `${Math.min(badge.value, badge.target)} / ${badge.target}`,
        ),
      );
      badges.append(card);
    }
    body.append(badges);
  }
  function rulesPage(body) {
    const paragraphs = [
      [
        "Điểm trận & combo",
        "Mỗi từ hoàn thành: 10 điểm + 2 điểm mỗi nhóm 5 chữ cái. Mỗi 10 từ gõ đúng liền nhau tăng hệ số; tối đa x5 (mỗi 10 từ đúng tăng một bậc). Gõ nhầm rồi sửa đúng trước khi hết giờ vẫn tính thưởng và giữ combo. Hết giờ hoặc dùng gợi ý/học lại mới ngắt combo. Mỗi từ thứ 10 có khách thủ lĩnh ghé thăm, không ngắt nhịp gõ.",
      ],
      [
        "XP & xu để nuôi linh thú",
        "Với từng từ trong một ngày, ba lần gõ đúng đầu cho 8 / 3 / 1 XP và 3 / 1 / 0 xu. Từ lần thứ tư vẫn cộng điểm trận, nhưng không thêm XP/xu. Lần đầu gõ đúng từ đang đến hạn: thêm 4 XP và 2 xu. Một lần cố gắng có lỗi được 1 XP nếu hôm đó chưa gõ đúng từ này; không tính là đã nhớ.",
      ],
      [
        "Đi xa nhờ học đều",
        "Linh thú nở sau 30 / 60 / 100 / 160 / 240 từ gõ đúng tùy độ hiếm. Normal có 1 hình thái sau nở; Rare/Epic có 2 hình thái (tiến hóa cấp 8); Legend/Rainbow có 3 hình thái (cấp 8 và 16). Mỗi loài có XP riêng, không yêu cầu ngày. Trùng loài cho 40 / 100 / 240 / 600 / 1600 XP theo hạng. Linh thú chỉ đồng hành sau khi trứng nở.",
      ],
      [
        "Chơi vừa sức, lưu bền lâu",
        "Gõ đúng là có từ mới ngay. Cửa hàng nằm ngoài trận để không gián đoạn. Tạm dừng hoặc tiếp tục bằng phím 3; ẩn tab cũng tự dừng. Không có chuỗi ngày bị mất, thú bị đói hay đồ hết hạn. Mỗi từ gõ đúng có tỷ lệ vé tăng dần 5%, 10%, …, 100% ở lần 20 nếu chưa nhận vé; áp dụng cả từ lặp, không giới hạn ba lần/ngày. Nhận vé từ gõ từ thì bộ đếm về đầu. Gõ nhầm rồi sửa đúng vẫn tính một lượt rơi vé. Từ hết giờ hoặc có gợi ý/học lại không tăng và không xóa bộ đếm; vé nhiệm vụ không đặt lại bộ đếm. Triệu hồi có bảo hiểm tối đa 50 lượt. Có thể nghỉ bất cứ lúc nào.",
      ],
      [
        "Tiến độ của bạn",
        "Linh thú, xu, vật phẩm và nhiệm vụ đi cùng bản sao JSON của khu từ vựng. Dữ liệu vẫn nằm trên trình duyệt này; chưa đồng bộ thiết bị. Hãy xuất bản sao sau những cột mốc quan trọng.",
      ],
    ];
    for (const [title, copy] of paragraphs) {
      const section = node("section", "g-rule");
      section.append(node("h3", "", title), node("p", "g-muted", copy));
      body.append(section);
    }
    const link = node(
      "a",
      "",
      "Xem nghiên cứu và cách cân bằng phần thưởng ↗",
    );
    link.href =
      "https://github.com/letsstudy222/ankis/blob/main/docs/guardian-gacha.md";
    link.target = "_blank";
    link.rel = "noopener";
    body.append(link);
  }
  function renderDialog() {
    const focused = document.activeElement;
    const focusId = focused?.id;
    const focusItem = focused?.dataset?.item;
    const focusFilter = focused?.dataset?.filter;
    const focusCollection = focused?.dataset?.collectionFilter;
    const focusPet = focused?.dataset?.pet;
    const focusEgg = focused?.dataset?.egg;
    const focusBuyEgg = focused?.dataset?.buyegg;
    const changedTab = renderedTab !== tab;
    renderedTab = tab;
    const s = state();
    const summary = $("wl-station-summary");
    summary.replaceChildren(...[[number(s.coins),"Xu"],[number(N.ensure(s).tickets),"Vé triệu hồi"],[M.petLevel(s),"Cấp linh thú"],[Object.keys(N.ensure(s).pets).length,"Loài sở hữu"]].map(([v,label])=>{const e=node("div");e.append(node("strong","",String(v)),node("small","",label));return e;}));
    $("g-wallet").textContent =
      `${number(s.coins)} xu · ${N.ensure(s).tickets} vé`;
    for (const b of $("g-tabs").children)
      b.setAttribute("aria-pressed", String(b.dataset.tab === tab));
    const body = $("g-dialog-body");
    const oldScroll = body.scrollTop;
    body.dataset.tab = tab;
    body.replaceChildren();
    (
      ({
        pet: petPage,
        collection: collectionPage,
        eggs: eggsPage,
        gacha: gachaPage,
        shop: shopPage,
        journey: journeyPage,
        rules: rulesPage,
      })[tab] || petPage
    )(body);
    body.scrollTop = changedTab ? 0 : oldScroll;
    if (!$("guardian-dialog").hidden && !$("home").hidden) {
      let next = focusId
        ? $(focusId)
        : focusItem
          ? body.querySelector(`[data-item="${focusItem}"]`)
          : focusFilter
            ? body.querySelector(`[data-filter="${focusFilter}"]`)
            : focusCollection ? body.querySelector(`[data-collection-filter="${focusCollection}"]`)
            : focusPet ? body.querySelector(`[data-pet="${focusPet}"]`)
            : focusEgg ? body.querySelector(`[data-egg="${focusEgg}"]`)
            : focusBuyEgg ? body.querySelector(`[data-buyegg="${focusBuyEgg}"]`) : null;
      if (next?.disabled || (!next && (focusPet || focusEgg || focusBuyEgg)))
        next = $("g-tabs").querySelector(`[data-tab="${tab}"]`);
      next?.focus({ preventScroll: true });
    }
  }
  function open() {
    M.today(state(), localDate());
    renderDialog();
    $("g-dialog-body").scrollTop = 0;
  }
  function start() {
    document.body.classList.add("g-playing");
    run = { score: 0, combo: 0, bestCombo: 0, xp: 0, coins: 0, tickets: 0, unsavedRewards: 0, clears: 0 };
    $("guardian-hud").hidden = false;
    $("guardian-reward").textContent = "Gõ đúng để thắp sáng quỹ đạo.";
    applyArena();
    renderHUD();
  }
  function renderHUD() {
    if (!run) return;
    const s = state();
    $("g-score").textContent = number(run.score);
    const combo=$("g-combo"), multiplier=M.comboMultiplier(run.combo), previous=Number(combo.dataset.streak||0);
    combo.textContent = run.combo ? `×${multiplier} · ${run.combo} đúng` : "×1";
    combo.dataset.streak=String(run.combo);combo.dataset.multiplier=String(multiplier);
    // Celebrate the existing multiplier thresholds, not individual keystrokes.
    if(run.combo>previous && run.combo<=40 && run.combo%10===0) {
      combo.classList.remove("wl-combo-milestone");void combo.offsetWidth;combo.classList.add("wl-combo-milestone");
    } else if(run.combo===0) combo.classList.remove("wl-combo-milestone");
    $("g-ticket-chance").value = Math.round(M.ticketChance(s) * 100);
    $("g-ticket-rate").textContent =
      `Vé lượt tới ${Math.round(M.ticketChance(s) * 100)}% · lần ${N.ensure(s).ticketMisses + 1}/20 · bảo đảm sau ${20 - N.ensure(s).ticketMisses} từ đúng nữa`;
    $("g-run-wallet").textContent =
      `${number(s.coins)} xu · ${N.ensure(s).tickets} vé`;
    $("g-run-level").textContent = `Cấp ${M.petLevel(s)}`;
    const gear = GuardianEquipment.ensure(s),
      power = GuardianEquipment.effects(s);
    $("g-ship-hint").hidden = false;
    $("g-ship-hint").disabled = !gear.hintCharge;
    $("g-ship-hint").textContent = gear.hintCharge
      ? "Mở 1 chữ · 1/1 lượt · 1"
      : "Nạp gợi ý tàu · " +
        gear.hintProgress +
        "/" +
        power.hintEvery +
        " từ đúng";
  }
  function mistake() {
    if (!run) return;
    run.combo = 0;
    renderHUD();
  }
  function onWord(word, clean, due) {
    if (!run) return;
    if (clean) run.combo++;
    else run.combo = 0;
    run.clears++;
    run.bestCombo = Math.max(run.bestCombo, run.combo);
    const base = 10 + 2 * Math.floor(word.replace(/[^a-z]/gi, "").length / 5),
      multiplier = clean ? M.comboMultiplier(run.combo) : 1;
    const points = Math.round(base * multiplier);
    run.score += points;
    const result = transact(() => ({ok:true,gain:M.reward(state(), {
      word, clean, due, score: run.score, combo: run.combo, date: localDate(),
    })}));
    if (!result.ok) {
      run.unsavedRewards++;
      renderHUD();
      $("guardian-reward").textContent = `+${points} điểm trận · Không lưu được phần thưởng; xu, XP, vé và nhiệm vụ chưa thay đổi.`;
      return;
    }
    const gain = result.gain;
    run.xp += gain.xp;
    run.coins += gain.coins;
    run.tickets += gain.tickets || 0;
    renderHUD();
    const message = `+${points} điểm${gain.xp ? ` · +${gain.xp} XP` : ""}${gain.coins ? ` · +${gain.coins} xu` : ""}${gain.tickets ? ` · +${gain.tickets} vé` : ""}${gain.notices.length ? " · " + gain.notices.join(" · ") : ""}`;
    $("guardian-reward").textContent = message;
    $("guardian-reward").classList.remove("g-pop");
    void $("guardian-reward").offsetWidth;
    $("guardian-reward").classList.add("g-pop");
    applyArena();
    globalThis.PetRoaming?.render(state());
    if (clean) globalThis.PetRoaming?.celebrate();
    if (gain.notices.some((t) => t.startsWith("Trứng đã nở")))
      toast(gain.notices.find((t) => t.startsWith("Trứng đã nở")));
    else if (gain.notices.some((t) => t.startsWith("Tiến hóa")))
      toast("Linh thú đã tiến hóa!");
  }
  function toast(message) {
    $("g-toast").textContent = message;
    $("g-toast").hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => ($("g-toast").hidden = true), 5000);
  }
  function question() {
    if (!run) return;
    const boss = (run.clears + 1) % 10 === 0;
    $("arena").classList.toggle("g-boss", boss);
    $("g-boss-label").hidden = !boss;
    if (boss)
      $("g-boss-label").textContent = `KHÁCH THỦ LĨNH · TỪ ${run.clears + 1}`;
  }
  function finish() {
    document.body.classList.remove("g-playing");
    if (!run) return;
    const summary = node("div", "g-run-summary");
    const stats = node("div", "wl-flight-results");
    for (const [value, label] of [[number(run.score), "Điểm trận"], [run.bestCombo, "Combo tốt nhất"], [`+${run.xp}`, "XP đã lưu"], [`+${run.coins}`, "Xu đã lưu"], [`+${run.tickets}`, "Vé đã lưu"]]) {
      const cell = node("div"); cell.append(node("strong", "", String(value)), node("small", "", label)); stats.append(cell);
    }
    summary.append(
      node("h3", "", "Nhật ký chuyến bay"), stats,
      node(
        "p",
        "g-muted",
        `Kỷ lục ${number(state().bestScore)} điểm. ${globalThis.WordLabStorageOK?.() === false ? "Chưa lưu được toàn bộ tiến độ. Xuất bản sao trong Cài đặt trước khi đóng trang." : "Các phần thưởng đã xác nhận được lưu, kể cả khi chuyến bay kết thúc."}`,
      ),
    );
    if(run.unsavedRewards)summary.append(node("p","g-muted",`${run.unsavedRewards} lượt không lưu được phần thưởng. Các phần thưởng đó đã được hoàn tác; không tự cấp lại để tránh trùng.`));
    $("result-copy").after(summary);
    run = null;
    $("guardian-hud").hidden = true;
    $("g-ship-hint").hidden = true;
  }
  function clear() {
    document.body.classList.remove("g-playing");
    clearTimeout(toastTimer);
    $("g-toast").hidden = true;
    run = null;
    $("guardian-hud").hidden = true;
    $("g-ship-hint").hidden = true;
    document.querySelectorAll(".g-run-summary").forEach((el) => el.remove());
  }
  function mount(config) {
    options = config;
    state();
    $("g-open").onclick = open;
    $("g-close").onclick = () => { tab = "pet"; notify(""); renderDialog(); $("g-tabs").querySelector('[data-tab="pet"]').focus({preventScroll:true}); };
    for (const b of $("g-tabs").children)
      b.onclick = () => {
        tab = b.dataset.tab;
        notify("");
        renderDialog();
      };
    renderHome();
  }
  function useHint() {
    if (!run) return false;
    const result=transact(()=>({ok:GuardianEquipment.useHint(state())}));
    renderHUD();
    if(!result.ok && result.message) $("guardian-reward").textContent="Không lưu được lượt gợi ý. Chưa tiêu hao lượt, chưa mở chữ.";
    return !!result.ok;
  }
  globalThis.Guardian = {
    useHint,
    timeBonus: () => GuardianEquipment.effects(state()).timeBonus || 0,
    mount,
    renderHome,
    open,
    start,
    mistake,
    onWord,
    question,
    finish,
    clear,
  };
})();
