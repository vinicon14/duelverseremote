import asyncio,re,json
from pathlib import Path
from playwright.async_api import async_playwright,expect
OUT=Path('/tmp/browser/seo');OUT.mkdir(parents=True,exist_ok=True)
expect.set_options(timeout=15000)
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True)
  ctx=await browser.new_context(viewport={'width':1280,'height':1800},locale='pt-BR')
  page=await ctx.new_page()
  page.on('pageerror',lambda e: print('PAGEERROR',str(e)))
  page.on('console',lambda m:m.type=='error' and print('CONSOLE',m.text[:160]))
  try:
   cases=[('/comece','Como começar no Duelverse | Remote Duel com cards físicos',0,False),('/duelverse-yugioh-duelos-online','Yu-Gi-Oh online: duelos remotos e Arena Digital | Duelverse',0,False),('/como-jogar-yugioh-online','Como Jogar Yu-Gi-Oh Online em 2026 — Guia Completo | Duelverse',0,False),('/duels','Duelos Yu-Gi-Oh Online ao Vivo | Duelverse',0,False),('/en/','',17,False),('/en/como-jogar-yugioh-online','Como Jogar Yu-Gi-Oh Online em 2026 — Guia Completo | Duelverse',0,True),('/nao-existe','Página não encontrada | Duelverse',0,True)]
   for route,title,alternates,noindex in cases:
    await page.goto('http://localhost:8080'+route+'?utm_source=seo-check',wait_until='domcontentloaded')
    if title: await expect(page).to_have_title(title)
    else: await expect(page.get_by_role('heading',level=1)).to_be_visible()
    canonical='https://duelverse.site'+route
    await page.wait_for_function('(canonical)=>document.querySelector("link[rel=canonical]")?.href===canonical',arg=canonical)
    tags=await page.evaluate('''()=>({canonical:[...document.querySelectorAll('link[rel=canonical]')].map(e=>e.href),og:[...document.querySelectorAll('meta[property="og:url"]')].map(e=>e.content),alternates:[...document.querySelectorAll('link[hreflang]')].map(e=>e.href),robots:document.querySelector('meta[name=robots]').content,description:document.querySelector('meta[name=description]').content,lang:document.documentElement.lang})''')
    assert tags['canonical']==[canonical],tags
    assert tags['og']==[canonical],tags
    assert len(tags['alternates'])==alternates,tags
    assert ('noindex' in tags['robots'])==noindex,tags
    assert tags['description'] and len(tags['description'])>50,tags
    if route=='/en/': assert tags['lang']=='en',tags
    if route=='/comece':
     await expect(page.get_by_role('heading',level=1)).to_be_visible()
     await expect(page.get_by_text('CARREGANDO...',exact=True)).to_be_hidden()
     await page.screenshot(path=str(OUT/'comece.png'))
    print('PASS metadados',route, 'alternates',alternates,'noindex',noindex)
   response=await ctx.request.get('http://localhost:8080/sitemap.xml')
   xml=await response.text()
   assert response.status==200 and len(re.findall('<loc>',xml))==27
   assert '<lastmod>' not in xml and '/en/blog' not in xml
   print('PASS sitemap servido com 27 URLs reais, sem datas artificiais')
  except Exception:
   print('FAILED',page.url);print(await page.locator('body').aria_snapshot());await page.screenshot(path=str(OUT/'failure.png'));raise
  await browser.close()
asyncio.run(main())
