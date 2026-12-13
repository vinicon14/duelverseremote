"""Run after lovable auth-session; read-only viewport regression for main routes."""
import asyncio,re
from pathlib import Path
from playwright.async_api import async_playwright,expect
from lovable_playwright_defaults import signed_in_context
expect.set_options(timeout=15000)
OUT=Path('/tmp/browser/layout-validation'); OUT.mkdir(exist_ok=True)
ROUTES=['/','/duels','/tournaments','/deck-builder','/friends','/ranking','/news','/party','/my-tournaments','/wallet','/profile','/admin','/deck-builder?format=genesis','/deck-builder?format=rush']
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True)
  ctx=await signed_in_context(browser,viewport={'width':1280,'height':1800})
  page=await ctx.new_page()
  page.on('pageerror',lambda e: print('PAGEERROR',str(e)))
  page.on('console',lambda m: m.type=='error' and print('CONSOLE',m.text[:160]))
  try:
   for width,height in [(1280,1800),(590,677),(390,844)]:
    await page.set_viewport_size({'width':width,'height':height})
    for i,route in enumerate(ROUTES):
     await page.goto('http://localhost:8080'+route,wait_until='domcontentloaded')
     heading=page.get_by_role('heading').filter(visible=True).filter(has_not_text=re.compile(r'^CARREGANDO',re.I)).first
     await expect(heading).to_be_visible()
     await page.screenshot(path=str(OUT/f'{width}-{i}.png'),animations='disabled')
     overflow=await page.evaluate('document.documentElement.scrollWidth > innerWidth + 1')
     assert not overflow, f'horizontal overflow {route} {width}'
     if route=='/':
      await expect(page.get_by_role('heading',name='XP diário',exact=True)).to_be_visible()
      await expect(page.get_by_role('link',name='Battle Pass',exact=True)).to_be_visible()
      main=page.get_by_role('main')
      assert await main.evaluate('(e)=>getComputedStyle(e).overflowY')!='hidden','Home must scroll'
      balance=page.get_by_text('Seu Saldo',exact=True)
      await expect(balance).to_be_visible()
      assert (await balance.bounding_box())['y']>=64,'Balance must not overlap navbar'
      bp=page.get_by_role('link',name='Battle Pass',exact=True)
      await bp.scroll_into_view_if_needed()
      await page.screenshot(path=str(OUT/f'{width}-home-bottom.png'),animations='disabled')
      box=await bp.bounding_box()
      navHeight=56 if width<768 else 0
      assert box['y']+box['height']<=height-navHeight+1,'Battle pass accessible above nav'
     if route=='/deck-builder' and width<768:
      nav=page.get_by_role('navigation',name='Main menu',exact=True)
      await expect(nav).to_be_visible()
      # The fixed-height editor must stop above the bottom navigation.
      navbox=await nav.bounding_box()
      editor=await page.locator('.pt-16').evaluate('(e)=>e.getBoundingClientRect().bottom')
      assert editor<=navbox['y']+1,'Editor must not sit behind navigation'
     print('PASS',width,route,await heading.inner_text())
   # Reference viewport, short desktop: content must remain reachable.
   await page.set_viewport_size({'width':1665,'height':768})
   await page.goto('http://localhost:8080/',wait_until='domcontentloaded')
   await expect(page.get_by_role('heading',name='XP diário',exact=True)).to_be_visible()
   await page.screenshot(path=str(OUT/'reference-top.png'),animations='disabled')
   bp=page.get_by_role('link',name='Battle Pass',exact=True)
   await bp.scroll_into_view_if_needed()
   await page.screenshot(path=str(OUT/'reference-bottom.png'),animations='disabled')
   box=await bp.bounding_box(); assert box['y']+box['height']<=768
   print('PASS reference viewport: full Home reachable')
   # Party's long form must fit a short viewport and expose its last action via scroll.
   await page.set_viewport_size({'width':590,'height':430})
   await page.goto('http://localhost:8080/party',wait_until='domcontentloaded')
   await expect(page.get_by_role('heading',name='Modo Party',exact=True)).to_be_visible()
   await page.get_by_role('button',name='Criar sala Party',exact=True).click()
   dialog=page.get_by_role('dialog',name='Nova sala Party',exact=True)
   await expect(dialog).to_be_visible()
   await page.screenshot(path=str(OUT/'party-dialog.png'),animations='disabled')
   box=await dialog.bounding_box(); assert box['y']>=0 and box['y']+box['height']<=430
   assert await dialog.evaluate('(e)=>getComputedStyle(e).overflowY')=='auto'
   await dialog.get_by_role('button',name='Criar e entrar',exact=True).scroll_into_view_if_needed()
   await page.screenshot(path=str(OUT/'party-dialog-bottom.png'),animations='disabled')
   print('PASS short dialog: contained and scrollable')
  except Exception:
   print('FAILED',page.url)
   print(await page.locator('body').aria_snapshot())
   await page.screenshot(path=str(OUT/'failure.png'),animations='disabled')
   raise
  await browser.close()
asyncio.run(main())
