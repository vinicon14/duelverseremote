import asyncio,re
from playwright.async_api import async_playwright,expect
expect.set_options(timeout=15000)
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True)
  page=await browser.new_page(viewport={'width':390,'height':844})
  page.on('pageerror',lambda e: print('PAGEERROR',str(e)))
  try:
   for width,height in [(390,844),(1280,1800)]:
    await page.set_viewport_size({'width':width,'height':height})
    for route in ['/landing','/comece','/auth','/como-jogar-yugioh-online','/deck-builder-yugioh','/torneios-yugioh-online','/duelverse-discord','/phone-connect']:
     await page.goto('http://localhost:8080'+route,wait_until='domcontentloaded')
     heading=page.get_by_role('heading').filter(visible=True).filter(has_not_text=re.compile('^CARREGANDO',re.I)).first
     if route=='/auth':
      await expect(page.get_by_role('button',name='Sign in',exact=True)).to_be_visible()
     else: await expect(heading).to_be_visible()
     await page.screenshot(path=f'/tmp/browser/public-layout/{width}-{route[1:]}.png',animations='disabled')
     assert not await page.evaluate('document.documentElement.scrollWidth>innerWidth+1')
     print('PASS public',width,route)
  except Exception:
   print(await page.locator('body').aria_snapshot());await page.screenshot(path='/tmp/browser/public-layout/failure.png',animations='disabled');raise
  await browser.close()
asyncio.run(main())
