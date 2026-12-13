/**
 * Auto-generates public/sitemap.xml from the crawlable "Navegue pelo Duelverse"
 * routes, pings IndexNow (Bing/Yandex) and submits the sitemap ping signal.
 * Runs before `vite dev` and `vite build` via the predev/prebuild hooks.
 */
import { writeFileSync } from "fs";
import { resolve } from "path";

const BASE_URL = "https://duelverse.site";
const INDEXNOW_KEY = "becfa544f02e61df6836f95b0d2bb222";

import { generateSeoSitemap } from "../src/utils/seoRoutes";

async function ping(urls: string[]) {
  // Google sitemap ping (still supported via re-crawl signal)
  const sitemapUrl = `${BASE_URL}/sitemap.xml`;
  const pings = [
    `https://www.google.com/ping?sitemap=${encodeURIComponent(sitemapUrl)}`,
    `https://www.bing.com/ping?sitemap=${encodeURIComponent(sitemapUrl)}`,
  ];
  await Promise.allSettled(pings.map((u) => fetch(u).catch(() => null)));

  // IndexNow (Bing, Yandex, Seznam, Naver) — instant indexing.
  try {
    await fetch("https://api.indexnow.org/IndexNow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host: "duelverse.site",
        key: INDEXNOW_KEY,
        keyLocation: `${BASE_URL}/${INDEXNOW_KEY}.txt`,
        urlList: urls.slice(0, 10000),
      }),
    });
  } catch { /* offline build */ }
}

function main() {
  const xml = generateSeoSitemap();
  writeFileSync(resolve("public/sitemap.xml"), xml);
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
  console.log(`sitemap.xml written — ${urls.length} public routes`);
  // Preserve existing opt-in submission behavior; development generation stays local.
  if (process.env.NODE_ENV === "production" || process.argv.includes("--ping")) {
    ping(urls).then(() => console.log(`Submitted sitemap signals (${urls.length} urls)`));
  }
}

main();
