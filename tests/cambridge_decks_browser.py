"""Run against a served checkout: BASE_URL=http://127.0.0.1:8000 python tests/cambridge_decks_browser.py"""
import os
from playwright.sync_api import sync_playwright
BASE=os.environ.get('BASE_URL','http://127.0.0.1:8000')
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':390,'height':844})
    errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(BASE+'/vocabulary.html')
    assert page.locator('#wl-deck-select option').count()==26
    page.evaluate('''() => {const key='letsstudy-vocabulary-v1',s=JSON.parse(localStorage.getItem(key));const r={stage:1,due:0,attempts:1,learned:true};s.records.mitigate=r;s.cambridge={'cambridge-01':{version:1,records:Object.fromEntries(CAMBRIDGE_UNITS[0].words.slice(0,8).map(w=>[w.word,r])),daily:null}};localStorage.setItem(key,JSON.stringify(s));}''')
    page.reload();page.locator('[data-wl-nav="game"]').click()
    with page.expect_navigation():page.locator('#wl-deck-select').select_option('cambridge-01')
    assert page.locator('#wl-deck-select').input_value()=='cambridge-01'
    assert page.locator('#game').is_enabled() and page.locator('#wl-match-start').is_enabled() and page.locator('#wl-scramble-start').is_enabled()
    page.locator('#wl-match-start').click()
    shown=page.locator('.mini-match > div').first.locator('button').all_text_contents()
    assert len(shown)==4 and page.evaluate('(a)=>a.every(w=>CAMBRIDGE_UNITS[0].words.slice(0,8).some(x=>x.word===w))',shown)
    page.locator('#wl-scramble-start').click(); assert page.locator('.mini-letters').is_visible()
    page.locator('#game').click()
    word=page.evaluate('''()=>VOCABULARY.find(w=>w.meaning===document.querySelector('#enemy-meaning').textContent).word''')
    assert page.evaluate('(w)=>CAMBRIDGE_UNITS[0].words.slice(0,8).some(x=>x.word===w)',word)
    page.locator('#answer').press_sequentially(word,delay=5)
    assert '1 lượt' in page.locator('#progress').inner_text()
    page.locator('#quit').click();page.locator('#back').click()
    page.locator('[data-wl-nav="game"]').click()
    with page.expect_navigation():page.locator('#wl-deck-select').select_option('cambridge-02')
    assert page.locator('#game').is_disabled()
    with page.expect_navigation():page.locator('#wl-deck-select').select_option('legacy')
    assert page.locator('#game').is_enabled()
    state=page.evaluate("JSON.parse(localStorage.getItem('letsstudy-vocabulary-v1'))")
    assert state['records']['mitigate']['stage']==1
    assert state['cambridge']['cambridge-01']['records']
    assert not errors,errors
    browser.close()
print('PASS: deck selection, learned-only game pools, mini-games, switching, legacy preservation.')
