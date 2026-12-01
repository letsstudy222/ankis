# LetsStudy

Static flashcards and Vietnamese-to-English vocabulary practice, published with GitHub Pages.

- `index.html`: existing bundled flashcards (existing browser storage preserved).
- `vocabulary.html`, `vocabulary.css`, `vocabulary.js`: dedicated typing and falling-word arcade modes.
- `vocabulary-data.js`: 192 entries supplied by the owner, with Vietnamese meanings and context sentences.

## Development

No build or package installation required. Serve the checkout:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open the served pages in a browser. For automated smoke coverage, with Python Playwright and Chromium installed:

```sh
BASE_URL=http://127.0.0.1:8000 python3 tests/vocabulary_smoke.py
```

The test uses isolated browser storage. It covers entry navigation, narrow viewport, five-word learning and resume, recognition and guided typing, review scheduling and persistence, hinted review, learned-only infinite/game pools, mobile layout and legacy migration. Existing flashcard functionality is separate from vocabulary progress.

## Learning and data

New learners start with groups of five: word/meaning/context exposure, shuffled multiple-choice recognition, then guided typing with the model visible. Each completed step persists, so interrupted groups can resume. This familiarization is not counted as successful unaided recall. Only familiarized entries enter review, infinite practice and arcade. First recall is due after ten minutes. Review selects up to twenty oldest due entries per session; missed or hinted answers are scheduled ten minutes later without an endless same-session loop. Clean retrieval advances intervals through 1, 3, 7, 14, 30 and 60 days, at most one stage per local calendar day. Home refreshes availability every thirty seconds. Learners can explicitly start another five-word group.

Existing records are preserved: legacy positive-stage entries count as familiarized; legacy stage-zero entries can enter the learning flow. Infinite and arcade shuffle familiarized entries per cycle and update the same records. Browser speech synthesis provides optional English pronunciation where supported.

Progress is browser-local under `letsstudy-vocabulary-v1`. Export/import JSON on the vocabulary home page for backups or manual transfer. There is no account, server-side storage or automatic device sync. Game sound is opt-in. Hiding the browser tab automatically pauses the game.

## Publication

GitHub Pages should publish `main` at `/ (root)`. Push changes to `main` and wait for the Pages deployment. The vocabulary route is `/ankis/vocabulary.html`. No external CDN, API key or backend is required by the vocabulary area.

## Keyboard controls

Tab / Shift+Tab navigates controls, and Enter / Space activates the focused button. Enter continues learning, submits guided typing/review, or advances after feedback. Keys 1–4 select a meaning during recognition. Alt+1 opens a hint and Alt+2 reveals the answer, including while the answer input is focused. Alt+3 speaks the learning word; Alt+4 pauses/resumes arcade. Escape leaves the current activity. Typing letters is never intercepted; composition and modified shortcuts are preserved. Buttons show shortcuts and recognition answers are numbered. Versioned static asset URLs avoid mixing new HTML with previously cached scripts.

Arcade automatically advances on a completed word, clears and refocuses the typing input, and starts the next falling word immediately. Review modes retain explicit feedback and Enter to continue.

## Trạm Sao: collection, incubation and gacha

Open **Linh thú & cửa hàng** from the vocabulary home. Each arcade completion awards score; every ten clean words raises the combo multiplier, up to x5. Existing per-word XP/coin diminishing returns and due-word bonuses remain. All equipment/egg purchases require **only enough coins**, never levels or study days.

The nursery has 60 original illustrated species: fifteen each in Normal (green) and Rare (blue), ten each in Epic (purple), Legend (red-orange) and Rainbow (multicolor). Some eggs can be bought directly with coins; others are summon-only. A single incubator advances on clean arcade words, with 30/60/100/160/240 words per rarity. Switching/caching eggs preserves incubation. Hatched species can accompany the ship. Each species has its own XP; duplicate acquisition converts directly to that species' XP (40/100/240/600/1600). Normal has one form after hatching; Rare/Epic have two (level 8 evolution); Legend/Rainbow have three (level 8 and 16 evolutions), with no day gate. Numeric levels/XP continue growing and existing saves retain all XP.

Each summon costs 10 earned tickets. A one-time 10-ticket welcome grant applies to new/migrated collections. Each clean arcade completion has ticket chance 5%, 10%, …, 100% on attempt 20 since the previous word ticket; any word ticket resets to 5%. All clean repeats are eligible, with no three-per-day cap. Corrected typos still qualify when the final answer is correct before timeout, without assistance; typing errors do not break the combo. Timed-out/assisted words and daily-mission tickets preserve the counter. Existing counter values remain valid, up to 19 misses; state persists through reload, date changes and JSON backup. Daily missions still award 2+4+2 tickets. Gacha rates and Rainbow soft/hard pity are unchanged (55/30/12/2.5/0.5%, soft pity from draw 41 and guarantee at 50).

The expedition map and study-day achievements remain separate long-term goals. Rest days never remove currency, pets or levels. Currency/tickets have no real-money purchase path. Everything is browser-local and included in the existing JSON backup. Legacy saves preserve learning, money, equipment and previously unlocked companions; this remains a single-player local save rather than a server account.

- `guardian-model.js`: base score/economy and legacy progression rules.
- `guardian-nursery.js`: collection migration, coin-only acquisition, per-species XP, egg incubation, ticket and pity rules.
- `guardian-art.js`: complete manifest of 60 species / 125 original PNG forms, SVG wrappers, separate vector egg illustrations and defensive fallback. Normal has one form, Rare/Epic two, Legend/Rainbow three, with evolution at levels 8 and 16. New art follows the rarity hierarchy: simple restrained lower tiers, richer Legend, prismatic Rainbow. Each multi-form in-game card links to its full evolution comparison. See [production history and art direction](docs/pet-art-rollout.md) and the established `pet-art-preview.html` gallery.
- `guardian.js`: station UI, collection/shop/gacha/history, HUD and real arena equipment.
- [Current research, exact odds, pity, pacing and persistence](docs/guardian-gacha.md).
- [Original research and rationale](docs/guardian-design.md).

Verification, against a running static server:

```sh
node tests/guardian_model.test.cjs
node tests/guardian_nursery.test.cjs
BASE_URL=http://127.0.0.1:8000 python3 tests/vocabulary_smoke.py
BASE_URL=http://127.0.0.1:8000 python3 tests/guardian_browser.py
BASE_URL=http://127.0.0.1:8000 python3 tests/guardian_nursery_browser.py
BASE_URL=http://127.0.0.1:8000 python3 tests/guardian_ticket_browser.py
BASE_URL=http://127.0.0.1:8000 python3 tests/pet_roaming_browser.py
BASE_URL=http://127.0.0.1:8000 python3 tests/guardian_art_browser.py
BASE_URL=http://127.0.0.1:8000 python3 tests/guardian_natural_refresh_browser.py
node tests/guardian_simple_expansion.test.cjs
BASE_URL=http://127.0.0.1:8000 python3 tests/guardian_simple_expansion_browser.py
node tests/guardian_rainbow_expansion.test.cjs
BASE_URL=http://127.0.0.1:8000 python3 tests/guardian_rainbow_expansion_browser.py
node tests/guardian_legend_expansion.test.cjs
BASE_URL=http://127.0.0.1:8000 python3 tests/guardian_legend_expansion_browser.py
node tests/guardian_epic_expansion.test.cjs
BASE_URL=http://127.0.0.1:8000 python3 tests/guardian_epic_expansion_browser.py
node tests/guardian_rare_expansion.test.cjs
BASE_URL=http://127.0.0.1:8000 python3 tests/guardian_rare_expansion_browser.py
node tests/guardian_expansion.test.cjs
BASE_URL=http://127.0.0.1:8000 python3 tests/guardian_expansion_browser.py
node tests/guardian_rainbow_art.test.cjs
BASE_URL=http://127.0.0.1:8000 python3 tests/guardian_rainbow_art_browser.py
node tests/guardian_legend_art.test.cjs
BASE_URL=http://127.0.0.1:8000 python3 tests/guardian_legend_art_browser.py
node tests/guardian_epic_art.test.cjs
BASE_URL=http://127.0.0.1:8000 python3 tests/guardian_epic_art_browser.py
node tests/guardian_rare_art.test.cjs
BASE_URL=http://127.0.0.1:8000 python3 tests/guardian_rare_art_browser.py
```

Pure tests cover legacy progression, coin-only purchases, 60 species, duplicate XP, incubation pause/resume/hatch, ticket boundaries/mission caps, exactly forced hard pity, early reset, guaranteed ten-Rainbow collection, probability sums, a reproducible 100,000-draw base-rate simulation, migration and backup validation. Browser integration covers actual typing, combo/ticket HUD, seamless transitions, real cosmetic changes, acquisition/hatching, gacha and duplicate display, preserved draw results, export/import, mobile layout and keyboard navigation. Test data only exists in isolated browser contexts.

The first collection expansion adds penguin, hedgehog, raccoon, otter and seahorse: coin eggs cost 1,200 / 1,400 / 1,600 / 1,800 / 2,000; all incubate in 30 clean words, stay in one form and award 40 species XP on duplicate. Normal gacha remains 55% total, now shared across ten species (5.5% each at base; soft pity reduces Normal). No save reset or daily gate.

Expansion 2 adds koi, bat, chameleon, seal and peacock: Rare coin eggs 3000 / 3400 / 3800 / 4200 / 4600, 60 clean-word incubation, two forms with level-8 evolution, duplicate 100 species XP. Rare remains 30% total, split across ten species at 3% each. Collection total: 35 species / 70 forms.

Expansion 3 adds beetle, lynx, octopus, scorpion and crane: Epic gacha eggs, 100-word incubation, two forms at level 8 and 240 duplicate species XP. Epic remains 12% total, shared across ten species (1.2% each). New art follows restrained three-material violet/charcoal/ivory palettes, with silhouette-led evolution and no legendary/rainbow ornamentation. Total 40 species / 80 forms.

Expansion 4 adds tiger, genbu, swan, elephant and dragon-horse: Legend gacha eggs, 160-word incubation, three forms at levels 8/16 and 600 duplicate species XP. Legend remains 2.5% total, shared across ten species (0.25% each). Rich but coherent palettes and more elaborate anatomy distinguish Legend from restrained lower tiers; rainbow effects remain reserved for Rainbow. Total 45 species / 95 forms.

Expansion 5 adds aurora red panda, leviathan sea dragon, sphinx, moon rabbit and butterfly dragon: Rainbow gacha eggs, 240-word incubation, three forms at levels 8/16 and 1600 duplicate species XP. Rainbow remains 0.5% base with unchanged soft/hard pity; unseen preference now covers ten species including the original five and eggs. At most 500 draws collect all ten from zero, or 250 additional draws collect five new species if the original five are owned. Existing pity, ownership and tickets are preserved. Total 50 species / 110 forms.

Expansion 6 follows the owner’s preference to grow common rosters only: five simple Normal animals and five restrained Rare animals, 15 sprites total. Normal eggs 700–1100 coins, 30 clean words; Rare eggs 2000–2800 coins, 60 clean words and level-8 evolution. Low-saturation natural two/three-color palettes, plain eyes and minimal shading, no glitter or ornaments. Higher-tier roster sizes stay fixed at ten each. Total 60 species / 125 forms.

Natural Normal refresh: all fifteen Normal companions are ordinary animals. Ten earlier fantasy sprites are replaced at `assets/pets/normal/natural-v2/`; five recent natural animals stay as-is. Stable IDs, costs and saved XP remain intact; `sprout` becomes a brown squirrel. Shared `pet-art-tone.css` reduces displayed saturation for Rare/Epic/Legend/Rainbow at 0.68/0.80/0.88/0.92 respectively while preserving their source art and evolution. The gallery and full-size `pet-portrait.html` use the same presentation. No collection or reward-rule expansion.

The selected hatched companion patrols a short horizontal route inside the Guardian battlefield only, with a gentle step animation and a celebratory hop after unaided correct answers. There is no floating corner pet or companion dock. The companion never intercepts input, pauses with the game, and respects reduced motion. Animation does not award XP/currency.

## Equipment support

`guardian-equipment.js` decorates the existing model after nursery initialization. Owned items remain owned at no additional cost; only new purchases use revised prices. One active item per slot grants its effect. No day/level gates.

| Slot | Four prices in coins | Effect by tier |
| --- | --- | --- |
| Ship | 0 / 2,400 / 12,000 / 48,000 | One hint charge after 18 / 12 / 8 / 5 clean words |
| Flying target | 0 / 4,000 / 16,000 / 45,000 | +0 / 1 / 2 / 3 percentage points to word-ticket chance, capped at 100% |
| Sky | 0 / 2,000 / 9,000 / 30,000 | +5 / 10 / 15 / 20 seconds per arcade word |
| Laser trail | 0 / 3,000 / 16,000 / 55,000 | +0 / 1 / 2 / 3 coins on a word's first clean completion per local day |

Hint storage caps at one; no progress is banked while full. Use Tab only from the active unpaused arcade answer input, or the visible hint button; Shift+Tab from the active arcade answer input opens relearning; Tab/Shift+Tab elsewhere remain native. Using a hint marks the word assisted and does not refill the meter. Free review hints remain available. Charge/progress live in optional validated `guardian.gear` fields inside existing JSON backup, with backward-compatible migration. Switching ships cannot grant free charges. Coin bonuses encourage vocabulary variety; repeated words do not receive extra trail coins. Background/pet state does not affect support rewards.

Additional verification: `node tests/guardian_equipment.test.cjs`, `BASE_URL=http://127.0.0.1:8000 python3 tests/guardian_support_browser.py`.


## Word Orbit flight interface

The learning home now recommends due review first, with an original vector space theme shared by the arcade. Flights have three shields, adaptive thinking time for fragile memories, letter-hit feedback and an arena-only companion. Timeout or Shift+Tab from the answer input opens a stopped-clock word/context/pronunciation panel; supported copying never counts as clean recall. Missed words reappear after three distinct other words when possible, with bounded retries, and can be reviewed without a timer from the result screen. Correct typing still advances instantly without Enter. Old progress, wallet, gear and pet ownership are preserved. See [design and access limitations](docs/vocabulary-flight-design.md).

Additional checks:

```bash
node tests/vocabulary_practice.test.cjs
BASE_URL=http://127.0.0.1:8008 python3 tests/vocabulary_flight_browser.py
```


The arcade clock is a local SVG seven-segment MM:SS display inside the upper-right of the arena. Standard speed starts stage-zero words of up to 12 characters at 40 seconds with the default sky: 35 base + 5 sky. Sky tiers add 5/10/15/20 seconds, so their standard starting totals are 40/45/50/55 seconds. Slow/fast base times are 45/25 seconds; familiar memories and clean streaks retain a small capped adjustment, and long phrases add at most 6 seconds. Shift+Tab in the answer input opens relearning; Tab consumes one available ship hint, with native focus navigation otherwise. No function keys are required.


## Equipment hangar art

All sixteen non-pet catalog entries now have detailed original vector presentation: four distinct hulls, cratered meteor / luminous jelly / two different saucers, four energy-beam designs, and four illustrated sky scenes. Shop cards show their functional effect and equipped status; a free keyboard-accessible preview panel does not spend coins or change equipment. Purchasing/equipping applies the same ship/target/beam and sky artwork in the real arena. Existing IDs, prices, effects, saves and all pet artwork remain intact.

`guardian-gear-art.js` draws the shared equipment and previews, `guardian-gear-art.css` styles the hangar and sparse meteor/nebula effects, and `assets/scenes/gear-*.svg` supplies the four small local sky illustrations. SVG gradient IDs are unique across cards and arena. Meteor/engine motion pauses with the game, and reduced motion hides meteors and stops decorative animations. Beams now align with the ship center.

Check: `BASE_URL=http://127.0.0.1:8008 python3 tests/guardian_gear_art_browser.py` covers sixteen previews without state changes, SVG isolation, real purchases and equipped assets, beam alignment, meteor visibility/pause, mobile/reduced motion and the egg collection.


## Species eggs, album and ten summons

Trạm Sao → **Bộ sưu tập** displays all 60 species. Unowned portraits are dark silhouettes; receiving an egg lights up that species before hatching. Filter by Normal, Rare, Epic, Legend or Rainbow, or view owned species only. Egg shells now carry species-inspired ears, horns, wings, fins or other accessories plus a crest showing the matching companion.

**Triệu hồi x10** costs 100 tickets and requires the full amount before drawing. All ten pulls apply the existing rates and pity sequentially; duplicates still award species XP. The result panel names each received egg and shows duplicate XP. Acknowledge results before drawing again. Existing collection, incubation and backup formats remain compatible.

Checks: `node tests/guardian_multisummon.test.cjs` and `BASE_URL=http://127.0.0.1:8000 python3 tests/guardian_collection_browser.py`.


## Adaptive Guardian practice

Guardian quietly tracks active response time and distinct typing-error episodes per word, normalized for phrase length. Timeouts, ship hints and relearning count as difficulty; paused time and copying during relearning do not create extra observations. A smoothed score prioritizes difficult words and adds up to two spaced repetitions per round, while fast accurate words return to the normal frequency as familiarity improves. Every familiarized word remains in the pool; small pools avoid forced extra repeats. Corrected typing still earns the existing clean rewards, combo and ticket chances.

The optional `records[word].arcade` memory persists with existing browser progress and JSON backups; old saves need no migration. Check with `node tests/vocabulary_practice.test.cjs` and `BASE_URL=http://127.0.0.1:8000 python3 tests/vocabulary_adaptive_browser.py`.

The 2026-11-04 vocabulary import adds 50 new words/phrases, bringing the total to 192. Four existing entries (`cue`, `friction`, `apparently`, `vulnerable`) receive additional context; `friction` includes both physical friction and figurative obstacles. New entries are appended; existing word keys and indices stay unchanged so saved records, daily word IDs, wallet and collection remain valid. New words enter the familiarization flow before review or arcade.

## Vocabulary library and deck assessment

Open **Bộ từ & flashcard** on the vocabulary home, or use `vocabulary.html?view=library`. All current vocabulary is grouped in stable source order: 12 words per deck by default (16 decks for 192 words), with a 24-word option. Browse the full list or search English, Vietnamese meanings and contexts without accent sensitivity. Filters identify words not yet introduced, due words, and words with weak self-ratings or revealed test answers. Each expandable row includes its context and pronunciation.

Decks offer two-way flashcards (Vietnamese → English or English → Vietnamese), optional shuffle, and untimed Vietnamese-to-English typing assessments. Space/Enter flips a focused card; 1/2/3 rates it and advances. Escape ends a practice round with its partial result, then returns through deck/library navigation. Typing corrections remain eligible; revealing an answer counts as requiring review. Each result lists words to reinforce and offers a targeted retest. Partial sessions only score answered words, not untouched words. Latest assessment results are shown on their matching deck, while per-word data survives changing deck size.

Self-ratings and typing evidence are recorded separately in optional `library` data inside the existing `letsstudy-vocabulary-v1` JSON backup. The last 20 typing-session summaries are retained. Library use does not alter existing familiarization/SRS records, game difficulty observations, wallet, nursery or purchases, and self-rating alone does not unlock new words in arcade. Legacy backups remain valid; malformed library data is rejected on import. Original bundled flashcards at `index.html` remain available.

Implementation: `vocabulary-library-model.js`, `vocabulary-library.js`, `vocabulary-library.css`, mounted using the vocabulary app’s current store/save callbacks. No new dependency, server or separate browser-storage key.

```sh
node tests/vocabulary_library.test.cjs
BASE_URL=http://127.0.0.1:8008 python3 tests/vocabulary_library_browser.py
BASE_URL=http://127.0.0.1:8008 python3 tests/vocabulary_smoke.py
```

## Cambridge Vocabulary for IELTS (Word Lab 3.29)

Choose the personal collection or one of 25 Cambridge-aligned practice units on the Home, Study, Games or Progress panel. Includes 3,544 bilingual study cards: 1,260 Wordlist cards, 1,892 lesson-target cards, and 392 labelled supplementary cards; scoped learning progress and game pools, and shared Guardian rewards. Existing personal data remains unchanged. See [scope, sources, upgrade steps, study plan and tests](docs/cambridge-decks.md).

### Word Lab 3.30 — Vocabulary-first interface
Giữ nguyên kho 3.544 thẻ Cambridge và 226 thẻ cá nhân. Bảng chọn Unit có tìm kiếm, lọc trạng thái và tiến độ riêng; gợi ý xuyên Unit ưu tiên lịch ôn cũ nhất, nhóm học dở, rồi từ mới. Không gộp dữ liệu học hay tự khởi chạy bài học. Thống kê mở rộng trên Tổng quan được thu gọn (vẫn mở được). Các trò chơi, Trạm Sao, Luyện câu và Ankis được giữ nguyên. Phiên âm tham khảo và độ bao phủ sách vẫn có giới hạn như bản 3.29.

### Word Lab 3.31 — Phòng tuyến thiên thạch: vòng ôn từ vựng
- `meteor-round.js` replaces weighted duplicate queues for the meteor game only. Each shuffled pass visits every unfinished learned word once; a word retires when it reaches its fixed target for the current round (3 correct recalls normally, 4 for arcade difficulty ≥ .35, 5 for ≥ .7). A clean mastery hit requires no mistyped key and no hint/coaching. A wrong attempt leaves earlier mastery hits intact. Existing reward/combo/SRS logic still uses its previous final-answer rule.
- Newly familiarized words carry `meteorFresh` and `introducedAt`; they enter the current round at the front (newest first) once. Legacy cards introduced today with no arcade history are also prioritized. Subsequent passes are shuffled normally. Finished cards return only when all learned words in the round have reached their target. Avoid immediate repetition where possible; a one-word remainder necessarily repeats.
- Deck-local `meteorRound` persists in the existing backup/save; older saves initialize lazily, and invalid optional round state restarts without discarding vocabulary progress. Finishing or losing a game does not reset the round. New learned words are enrolled when play resumes. Boss, coins, tickets, pets, timer, shields, and other study modes are unchanged. The round HUD displays pass, completed words, and individual hits/target.
- Verification: `node tests/meteor_round.test.cjs`; `python tests/meteor_round_offline_browser.py` (offline in-memory fixture, desktop/mobile, fresh-first, typo handling, coaching, exit/re-entry, next round). Existing six regression suites pass. Live deployed site and real-origin reload not tested.
