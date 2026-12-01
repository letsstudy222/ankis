from pathlib import Path
from playwright.sync_api import sync_playwright
from bs4 import BeautifulSoup
import os
root=Path(__file__).resolve().parent.parent
output=Path(os.environ.get('PREVIEW_OUTPUT','/tmp/wordlab-v330-preview'));output.mkdir(parents=True,exist_ok=True)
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
# avoid remote resources in this offline fixture
for t in soup.select('iframe[src]'): t['src']='about:blank'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':1280,'height':900});errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 page.set_content(str(soup),wait_until='domcontentloaded',timeout=15000)
 page.wait_for_timeout(500)
 print('errors',errs[:8]);print('recommend',page.locator('#wl330-recommend-title').text_content());print('deck count',page.locator('#wl-deck-select option').count())
 assert page.locator('#wl330-recommend-title').text_content().startswith('Unit 1')
 page.locator('#wl330-deck-browser summary').click();page.locator('#wl330-deck-search').fill('business');assert page.locator('#wl330-deck-list button').count()==1
 assert 'Talking business' in page.locator('#wl330-deck-list button').inner_text()
 page.locator('#wl330-deck-filter').select_option('due');assert page.locator('#wl330-deck-list button').count()==0
 page.locator('#wl330-deck-filter').select_option('all');page.locator('#wl330-deck-search').fill('');assert page.locator('#wl330-deck-list button').count()==26
 page.locator('#wl330-deck-browser summary').click();page.screenshot(path=str(output/'wordlab-v3.30-desktop.png'),animations='disabled')
 page.set_viewport_size({'width':390,'height':844});page.wait_for_timeout(300);page.screenshot(path=str(output/'wordlab-v3.30-mobile.png'),animations='disabled')
 assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
 page.locator('#wl330-deck-browser summary').click();page.locator('#wl330-deck-search').fill('7');assert page.locator('#wl330-deck-list button').count()==1
 page.locator('#wl330-deck-search').fill('');page.screenshot(path=str(output/'wordlab-v3.30-unit-picker.png'),animations='disabled',full_page=True)
 print('OFFLINE UI PASS; errors:',errs[:8]);b.close()
