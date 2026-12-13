import asyncio
import json
import os
import re
from pathlib import Path

from playwright.async_api import async_playwright, expect

WIDTH = int(os.environ.get("ARENA_CHECK_WIDTH", "1280"))
HEIGHT = int(os.environ.get("ARENA_CHECK_HEIGHT", "1800"))
OUT = Path("/tmp/browser/arena-extra-summon")
OUT.mkdir(parents=True, exist_ok=True)
expect.set_options(timeout=15_000)


def make_card(card_id, name, card_type="Effect Monster"):
    return {
        "id": card_id,
        "name": name,
        "type": card_type,
        "race": "Warrior",
        "desc": "Carta fictícia para teste da arena",
        "atk": 1800,
        "def": 1200,
        "quantity": 1,
        "card_images": [{
            "id": card_id,
            "image_url": "/favicon.png",
            "image_url_small": "/favicon.png",
            "image_url_cropped": "/favicon.png",
        }],
    }


async def main():
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(headless=True)
        context = await browser.new_context(viewport={"width": WIDTH, "height": HEIGHT})
        page = await context.new_page()
        page.on("pageerror", lambda error: print("PAGEERROR:", error))
        page.on("console", lambda message: message.type == "error" and print("CONSOLE ERROR:", message.text[:250]))
        base = "http://localhost:8080"

        index = await (await context.request.get(base)).text()
        room = await (await context.request.get(base + "/src/pages/DuelRoom.tsx")).text()
        viewer = re.search(r'import \{ DuelDeckViewer \} from "([^"]+)"', room).group(1)
        module = await (await context.request.get(base + viewer)).text()
        react = re.search(r'from "([^"]*react__oj_named[^"]+)"', module).group(1)
        main_url = re.search(r'<script type="module" src="([^"]*src/main.tsx[^"]*)"', index).group(1)
        main_module = await (await context.request.get(base + main_url)).text()
        dom = re.search(r'from "([^"]*react-dom[^"]+)"', main_module).group(1)
        css = re.search(r'import "([^"]*index.css[^"]*)"', main_module).group(1)
        preambles = "".join(re.findall(r'<script type="module" src="/@oj/[^"]+"></script>', index))

        deck = [make_card(index + 1, f"Matéria {index + 1}") for index in range(5)]
        extra = [
            make_card(101, "Fusão Zero", "Fusion Monster"),
            make_card(102, "Sincro Um", "Synchro Monster"),
            make_card(103, "Xyz Cinco", "XYZ Monster"),
            make_card(104, "Link Livre", "Link Monster"),
        ]
        html = f'''<html><head>{preambles}</head><body><div id="root"></div><script type="module">
import {{createElement as h}} from {json.dumps(react)};
import {{createRoot}} from {json.dumps(dom)};
import {{DuelDeckViewer}} from {json.dumps(viewer)};
import {json.dumps(css)};
const deck={json.dumps(deck)}, extraDeck={json.dumps(extra)}, side=[];
createRoot(document.getElementById('root')).render(h(DuelDeckViewer,{{isOpen:true,onClose:()=>{{}},deck,extraDeck,sideDeck:side,onLoadDeck:()=>{{}},embedded:true}}));
</script></body></html>'''
        await page.route(base + "/__arena-extra-summon", lambda route: route.fulfill(body=html, content_type="text/html"))

        async def draw_five():
            await page.get_by_test_id("arena-zone-deck").click(button="right")
            await page.get_by_role("button", name="Comprar 5 cartas", exact=True).click()
            await expect(page.get_by_test_id("arena-hand-card")).to_have_count(5)

        async def place_from_hand(name, zone_name):
            await page.get_by_role("img", name=name, exact=True).click()
            await page.get_by_test_id(f"arena-zone-{zone_name}").click()
            await page.get_by_role("button", name="Posição de Ataque", exact=True).click()
            zone = page.get_by_test_id(f"arena-zone-{zone_name}")
            await expect(zone.get_by_role("img", name=name, exact=True)).to_be_visible()

        async def choose_extra(name):
            await page.get_by_test_id("arena-zone-extraDeck").click()
            dialog = page.get_by_role("dialog")
            await expect(dialog.get_by_role("img", name=name, exact=True)).to_be_visible()
            await dialog.get_by_role("img", name=name, exact=True).click()

        try:
            await page.goto(base + "/__arena-extra-summon", wait_until="domcontentloaded")
            await expect(page.get_by_test_id("arena-zone-extraDeck")).to_be_visible()

            await choose_extra("Fusão Zero")
            await expect(page.get_by_text(
                "Invocar Fusão Zero sem sacrifícios: clique na zona de destino", exact=True
            )).to_be_visible()
            await page.get_by_test_id("arena-zone-extraMonster1").click()
            await page.get_by_role("button", name="Posição de Ataque", exact=True).click()
            await expect(page.get_by_test_id("arena-zone-extraMonster1").get_by_role(
                "img", name="Fusão Zero", exact=True
            )).to_be_visible()
            print("PASS: invocação do Extra Deck sem sacrifícios")

            await draw_five()
            await place_from_hand("Matéria 1", "monster1")
            await page.get_by_test_id("arena-zone-monster1").click()
            await expect(page.get_by_text(
                "1 monstro selecionado: escolha uma zona, outro monstro ou o Extra Deck", exact=True
            )).to_be_visible()
            await choose_extra("Sincro Um")
            await expect(page.get_by_text(
                "Invocar Sincro Um com 1 matéria: clique na zona de destino", exact=True
            )).to_be_visible()
            await page.get_by_test_id("arena-zone-monster1").click()
            await page.get_by_role("button", name="Posição de Ataque", exact=True).click()
            await expect(page.get_by_test_id("arena-zone-monster1").get_by_role(
                "img", name="Sincro Um", exact=True
            )).to_be_visible()
            await page.get_by_test_id("arena-zone-graveyard").click()
            await expect(page.get_by_role("dialog").get_by_text("Matéria 1", exact=True)).to_be_visible()
            await page.get_by_role("dialog").get_by_role("button", name="Close", exact=True).click()
            print("PASS: uma única carta selecionada funciona como sacrifício")

            for index in range(2, 6):
                await place_from_hand(f"Matéria {index}", f"monster{index}")

            await page.get_by_test_id("arena-zone-monster2").click()
            await page.get_by_test_id("arena-zone-monster3").click()
            await expect(page.get_by_text("2 matérias selecionadas: abra o Extra Deck", exact=True)).to_be_visible()
            await page.get_by_test_id("arena-zone-monster4").click()
            await page.get_by_test_id("arena-zone-monster5").click()
            await page.get_by_test_id("arena-zone-extraMonster1").click()
            await expect(page.get_by_text("5 matérias selecionadas: abra o Extra Deck", exact=True)).to_be_visible()

            sixth_zone = page.get_by_test_id("arena-zone-monster1")
            await sixth_zone.click()
            await expect(page.get_by_text("5 matérias selecionadas: abra o Extra Deck", exact=True)).to_be_visible()
            await expect(sixth_zone).not_to_have_class(re.compile(r"ring-2"))
            print("PASS: a interface bloqueia a seleção de um sexto monstro")

            await choose_extra("Xyz Cinco")
            await expect(page.get_by_text(
                "Invocar Xyz Cinco com 5 matérias: clique na zona de destino", exact=True
            )).to_be_visible()
            await page.get_by_test_id("arena-zone-monster2").click()
            await page.get_by_role("button", name="Posição de Ataque", exact=True).click()
            xyz_zone = page.get_by_test_id("arena-zone-monster2")
            await expect(xyz_zone.get_by_role("img", name="Xyz Cinco", exact=True)).to_be_visible()
            await xyz_zone.click(button="right")
            await page.get_by_role("button", name="Posição, revelar e matérias", exact=True).click()
            await expect(page.get_by_role("dialog").get_by_text("5 materiais", exact=True)).to_be_visible()
            await page.screenshot(path=str(OUT / f"five-materials-{WIDTH}x{HEIGHT}.png"))
            print("PASS: invocação Xyz com cinco matérias acopladas")
        except Exception:
            print("FAILED at", page.url)
            print(await page.locator("body").aria_snapshot())
            await page.screenshot(path=str(OUT / f"failure-{WIDTH}x{HEIGHT}.png"))
            raise

        await browser.close()


asyncio.run(main())
