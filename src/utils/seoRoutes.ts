/** Public indexable routes only; translations are advertised only for translated content. */
export const SEO_BASE_URL = "https://duelverse.site";
export const SEO_LANGUAGES = ["pt-BR", "en", "pt-PT", "es", "fr", "de", "it", "ja", "ko", "zh", "ru", "nl", "pl", "tr", "ar", "id"] as const;
export const PUBLIC_SEO_ROUTES = [
  { path: "/", localized: true, changefreq: "daily", priority: "1.0" },
  { path: "/comece", localized: false, changefreq: "monthly", priority: "0.9" },
  { path: "/duels", localized: false, changefreq: "daily", priority: "0.9" },
  { path: "/tournaments", localized: false, changefreq: "daily", priority: "0.9" },
  { path: "/duelverse-yugioh-duelos-online", localized: false, changefreq: "weekly", priority: "0.8" },
  { path: "/como-jogar-yugioh-online", localized: false, changefreq: "weekly", priority: "0.8" },
  { path: "/deck-builder-yugioh", localized: false, changefreq: "weekly", priority: "0.8" },
  { path: "/torneios-yugioh-online", localized: false, changefreq: "weekly", priority: "0.8" },
  { path: "/yugioh-remote-duel", localized: false, changefreq: "weekly", priority: "0.8" },
  { path: "/dueling-book-alternativa", localized: false, changefreq: "weekly", priority: "0.8" },
  { path: "/yugioh-omega-alternativa", localized: false, changefreq: "weekly", priority: "0.8" },
  { path: "/duelverse-discord", localized: false, changefreq: "weekly", priority: "0.8" },
] as const;

export const seoLanguagePrefix = (pathname: string) => SEO_LANGUAGES
  .filter(language => language !== "pt-BR")
  .find(language => pathname === `/${language}` || pathname.startsWith(`/${language}/`));

export const normalizeSeoPath = (pathname: string) => {
  const clean = pathname.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  return seoLanguagePrefix(clean) && clean.split("/").length === 2 ? `${clean}/` : clean;
};

export const localizedSeoPath = (path: string, language: string) =>
  language === "pt-BR" ? path : `/${language}${path}`;

export const seoAlternates = (path: string, noindex = false) => {
  if (noindex || !PUBLIC_SEO_ROUTES.some(route => route.path === path && route.localized)) return [];
  return [
    ...SEO_LANGUAGES.map(language => ({ language, href: `${SEO_BASE_URL}${localizedSeoPath(path, language)}` })),
    { language: "x-default", href: `${SEO_BASE_URL}${path}` },
  ];
};

export const generateSeoSitemap = () => {
  const entries = PUBLIC_SEO_ROUTES.flatMap(route => {
    const languages = route.localized ? SEO_LANGUAGES : ["pt-BR"];
    return languages.map(language => [
      "  <url>",
      `    <loc>${SEO_BASE_URL}${localizedSeoPath(route.path, language)}</loc>`,
      `    <changefreq>${route.changefreq}</changefreq>`,
      `    <priority>${route.priority}</priority>`,
      ...seoAlternates(route.path).map(alternate => `    <xhtml:link rel="alternate" hreflang="${alternate.language}" href="${alternate.href}"/>`),
      "  </url>",
    ].join("\n"));
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...entries,
    "</urlset>",
  ].join("\n");
};