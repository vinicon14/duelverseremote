import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { generateSeoSitemap, normalizeSeoPath, seoAlternates, SEO_LANGUAGES, PUBLIC_SEO_ROUTES } from "@/utils/seoRoutes";

describe("endereços públicos de SEO", () => {
  it("identifica a própria página sem parâmetros de campanha", () => {
    expect(normalizeSeoPath("/comece?utm_source=discord#inicio")).toBe("/comece");
    expect(normalizeSeoPath("/en/")).toBe("/en/");
    expect(normalizeSeoPath("/en/como-jogar-yugioh-online/")).toBe("/en/como-jogar-yugioh-online");
  });
  it("anuncia alternates somente para a página com conteúdo traduzido", () => {
    expect(seoAlternates("/")).toHaveLength(SEO_LANGUAGES.length + 1);
    expect(seoAlternates("/comece")).toEqual([]);
    expect(seoAlternates("/duels")).toEqual([]);
    expect(seoAlternates("/", true)).toEqual([]);
  });
  it("mantém no mapa apenas rotas explícitas existentes e a landing traduzida", () => {
    const routes = readFileSync("src/App.tsx", "utf8");
    PUBLIC_SEO_ROUTES.forEach(route => expect(routes).toContain(`path="${route.path}"`));
    expect(routes).toContain('path="/:lang"');
    const xml = generateSeoSitemap();
    const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
    expect(urls).toHaveLength(27);
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls).toContain("https://duelverse.site/comece");
    expect(urls).toContain("https://duelverse.site/en/");
    expect(urls).not.toContain("https://duelverse.site/en/blog");
    expect(urls).not.toContain("https://duelverse.site/pt/");
    expect(xml).not.toContain("<lastmod>");
  });
});