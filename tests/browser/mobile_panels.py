"""Read-only mobile layout regression; friend and recording data are mocked."""
import asyncio,json
from pathlib import Path
from playwright.async_api import async_playwright,expect
from lovable_playwright_defaults import signed_in_context
expect.set_options(timeout=15000)
OUT=Path('/tmp/browser/mobile-panels')
FRIEND='11111111-1111-4111-8111-111111111111'
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True)
  ctx=await signed_in_context(browser,viewport={'width':390,'height':677})
  async def mock(route):
   url=route.request.url
   if '/profiles?' in url and FRIEND in url:
    profile={'user_id':FRIEND,'username':'Amigo de teste','is_online':False,'avatar_url':None}
    await route.fulfill(json=[profile] if 'in.' in url else profile)
   elif '/private_messages?' in url and FRIEND in url:
    await route.fulfill(json=[])
   elif '/match_recordings?' in url:
    await route.fulfill(json=[{'id':FRIEND,'user_id':FRIEND,'title':'Gravação de teste','description':'Descrição visível acima da navegação','video_url':'','created_at':'2026-12-13T00:00:00Z','views':0,'is_public':True,'profiles':{'username':'Jogador de teste','avatar_url':None}}])
   elif '/rpc/sync_storage_recordings' in url or '/rpc/increment_video_views' in url:
    await route.fulfill(json=0)
   else: await route.continue_()
  await ctx.route('**/rest/v1/**',mock)
  page=await ctx.new_page()
  page.on('pageerror',lambda e: print('PAGEERROR',str(e)))
  page.on('console',lambda m: m.type=='error' and print('CONSOLE',m.text[:150]))
  try:
   await page.goto('http://localhost:8080/chat/'+FRIEND,wait_until='domcontentloaded')
   # Placeholder is the input's only accessible selector in source.
   composer=page.get_by_placeholder('Mensagem',exact=True)
   await expect(composer).to_be_visible()
   nav=page.get_by_role('navigation',name='Main menu',exact=True)
   await expect(nav).to_be_visible()
   await page.screenshot(path=str(OUT/'chat.png'),animations='disabled')
   box=await composer.bounding_box(); nb=await nav.bounding_box()
   assert box['y']>=0 and box['y']+box['height']<=nb['y'],'Composer above nav'
   print('PASS chat composer above bottom navigation (mock friend, no messages sent)')
   await page.goto('http://localhost:8080/gallery',wait_until='domcontentloaded')
   text=page.get_by_text('Descrição visível acima da navegação',exact=True)
   await expect(text).to_be_visible()
   await expect(nav).to_be_visible()
   await page.screenshot(path=str(OUT/'gallery.png'),animations='disabled')
   box=await text.bounding_box();nb=await nav.bounding_box()
   assert box['y']>=0 and box['y']+box['height']<=nb['y'],'Video metadata above nav'
   assert await text.evaluate('(e)=>e.closest(".fixed").clientHeight')>500, 'Feed must fill available viewport'
   print('PASS gallery metadata above bottom navigation (mock recording)')
   await page.goto('http://localhost:8080/duels',wait_until='domcontentloaded')
   menu=page.get_by_role('button',name='Open menu',exact=True)
   await expect(menu).to_be_visible()
   await menu.click()
   sheet=page.get_by_role('dialog')
   await expect(sheet).to_be_visible()
   logout=sheet.get_by_role('button',name='Log out',exact=True)
   await logout.scroll_into_view_if_needed()
   await page.screenshot(path=str(OUT/'menu-bottom.png'),animations='disabled')
   box=await logout.bounding_box();assert box['y']>=0 and box['y']+box['height']<=677
   print('PASS mobile menu last action reachable without logging out')
  except Exception:
   print('FAILED',page.url); print(await page.locator('body').aria_snapshot())
   await page.screenshot(path=str(OUT/'failure.png'),animations='disabled');raise
  await browser.close()
asyncio.run(main())
