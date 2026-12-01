from pathlib import Path
from playwright.sync_api import sync_playwright
from bs4 import BeautifulSoup
import os
root=Path(__file__).resolve().parent.parent
output=Path(os.environ.get('PREVIEW_OUTPUT','/tmp/wordlab-v331-preview'));output.mkdir(parents=True,exist_ok=True)
soup=BeautifulSoup((root/'vocabulary.html').read_text(),'html.parser')
# Offline in-memory preview: inline local styles and scripts, no HTTP navigation or external requests.
for tag in soup.select('link[rel=stylesheet]'):
 p=root/tag['href'].split('?')[0]
 if p.is_file():
  style=soup.new_tag('style');style.string=p.read_text();tag.replace_with(style)
 else:tag.decompose()
for tag in soup.select('script[src]'):
 p=root/tag['src'].split('?')[0]
 if p.is_file():
  tag.attrs.pop('src');tag.string=p.read_text().replace('</script','<\\/script')
 else:tag.decompose()
# test-only localStorage in memory, about:blank has no persistent origin.
shim=soup.new_tag('script');shim.string='''Object.defineProperty(window,'localStorage',{value:(()=>{const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),key:i=>[...m.keys()][i],get length(){return m.size}}})()});''';soup.head.insert(0,shim)
seed=soup.new_tag('script');seed.string="""const initial={version:1,records:{mitigate:{learned:true,stage:1,attempts:0,due:0},'compacted soil':{learned:true,stage:1,attempts:0,due:0},'susceptible to':{learned:true,stage:0,attempts:0,due:0,meteorFresh:true,introducedAt:Date.now()}}};localStorage.setItem('letsstudy-vocabulary-v1',JSON.stringify(initial));""";shim.insert_after(seed)
# avoid remote resources in this offline fixture
for t in soup.select('iframe[src]'): t['src']='about:blank'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':1280,'height':900});errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 page.set_content(str(soup),wait_until='domcontentloaded',timeout=15000)
 page.locator('[data-wl-nav="game"]').click();page.locator('#game').click()
 def state(): return page.evaluate("JSON.parse(localStorage.getItem('letsstudy-vocabulary-v1'))")
 def word(): return page.evaluate("VOCABULARY.find(w=>w.meaning===document.querySelector('#enemy-meaning').textContent).word")
 def hit(typo=False):
  w=word()
  if typo: page.keyboard.type('zzzz')
  page.keyboard.type(w)
  page.wait_for_timeout(620)
  return w
 assert word()=='susceptible to', (word(),errs)
 page.screenshot(path=str(output/'wordlab-v3.31-meteor-desktop.png'),animations='disabled')
 hit(True);assert state()['meteorRound']['items']['2']['hits']==0
 assert state()['guardian']['cleanClears']==1
 assert state()['records']['susceptible to']['meteorFresh']==False
 seen=[hit(),hit()];assert len(set(seen))==2 and 'susceptible to' not in seen
 assert state()['meteorRound']['pass']==2
 # Quit and re-enter: counts and pending word survive the session boundary.
 previous=state()['meteorRound'];current=word();page.locator('#quit').click();page.locator('#back').click();page.locator('[data-wl-nav="game"]').click();page.locator('#game').click()
 assert state()['meteorRound']==previous and word()==current
 # Complete the round, verify all words become available again.
 for i in range(15):
  if state()['meteorRound']['number']==2: break
  hit()
 assert state()['meteorRound']['number']==2,state()['meteorRound']
 assert all(x['hits']==0 for x in state()['meteorRound']['items'].values())
 # Coaching is also not a mastery hit, even if the shown answer is typed correctly.
 target=state()['meteorRound']['pending'][0];page.locator('#game-study').click();hit()
 assert state()['meteorRound']['items'][str(target)]['hits']==0
 page.set_viewport_size({'width':390,'height':844});page.wait_for_timeout(300)
 assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
 page.screenshot(path=str(output/'wordlab-v3.31-meteor-mobile.png'),animations='disabled')
 assert not errs,errs
 print('PASS: real game fresh-first, typo does not count toward mastery but retains clean reward, one pass per word, resume, round reset, mobile layout')
 b.close()
