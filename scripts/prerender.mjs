import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { profile } from '../src/data/profile.js';
import { projects } from '../src/data/projects.js';
import { pageTitle } from '../src/lib/pageTitle.js';

const DIST = new URL('../dist/', import.meta.url);
const SITE = profile.siteUrl;
const OG_IMAGE = `${SITE}/og.png`;
const HOME_DESCRIPTION =
  'Hüseyin Sarpkaya — 42 öğrencisi. C/C++ ile sistem programlama ve Python ile backend projeleri, ' +
  'tarayıcıda çalışan canlı demolar.';

const escape = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function clip(text, max = 160) {
  if (text.length <= max) return text;
  return text.slice(0, text.lastIndexOf(' ', max - 1)).replace(/[,;:.]$/, '') + '…';
}

const personSchema = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: profile.name,
  url: `${SITE}/`,
  jobTitle: profile.headline,
  description: profile.tagline,
  sameAs: [profile.links.github, profile.links.linkedin].filter(Boolean),
  alumniOf: profile.education.map((e) => ({ '@type': 'EducationalOrganization', name: e.title })),
  knowsAbout: ['C', 'C++', 'Python', 'FastAPI', 'PostgreSQL', 'Docker', 'Nginx', 'WebSocket', 'POSIX'],
};

function seoBlock({ path, title, description, noindex = false, schema = null }) {
  const url = `${SITE}${path}`;
  const t = escape(pageTitle(title));
  const d = escape(description);
  const lines = [
    `<title>${t}</title>`,
    `<meta name="description" content="${d}" />`,
    noindex ? `<meta name="robots" content="noindex" />` : `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${escape(profile.name)}" />`,
    `<meta property="og:locale" content="tr_TR" />`,
    `<meta property="og:title" content="${t}" />`,
    `<meta property="og:description" content="${d}" />`,
    noindex ? null : `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${OG_IMAGE}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${escape(`${profile.name} · ${profile.headline}`)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${t}" />`,
    `<meta name="twitter:description" content="${d}" />`,
    `<meta name="twitter:image" content="${OG_IMAGE}" />`,
    schema && `<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>`,
  ];
  return lines.filter(Boolean).join('\n    ');
}

const pages = [
  { file: 'index.html', path: '/', title: null, description: HOME_DESCRIPTION, schema: personSchema },
  ...projects.map((p) => ({
    file: `proje/${p.slug}.html`,
    path: `/proje/${p.slug}`,
    title: p.title,
    description: clip(p.summary),
  })),
  ...projects
    .filter((p) => p.demo)
    .map((p) => ({
      file: `${p.demo.slice(1)}.html`,
      path: p.demo,
      title: `${p.title} demosu`,
      description: clip(`${p.title} projesinin tarayıcıda çalışan canlı demosu. ${p.summary}`),
    })),
  { file: '404.html', path: '/404', title: 'Sayfa bulunamadı', description: HOME_DESCRIPTION, noindex: true },
];

const template = await readFile(new URL('index.html', DIST), 'utf8');
const SEO = /<title>[\s\S]*?<\/title>\s*<meta name="description"[^>]*>/;
if (!SEO.test(template)) throw new Error('dist/index.html içinde <title> ve description bulunamadı');

for (const page of pages) {
  const out = new URL(page.file, DIST);
  await mkdir(dirname(out.pathname), { recursive: true });
  await writeFile(out, template.replace(SEO, seoBlock(page)));
}

const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...pages.filter((p) => !p.noindex).map((p) => `  <url><loc>${SITE}${p.path}</loc></url>`),
  '</urlset>',
  '',
].join('\n');
await writeFile(new URL('sitemap.xml', DIST), sitemap);

console.log(`prerender: ${pages.length} sayfa ve sitemap.xml yazıldı`);
