import { readFile, writeFile } from 'node:fs/promises';

const SITE_URL = 'https://www.tekmorasolution.com';
const insightsText = [
  await readFile(new URL('../src/data/insightsPack.ts', import.meta.url), 'utf8'),
  await readFile(new URL('../src/data/insights.ts', import.meta.url), 'utf8')
].join('\n');

const escapeXml = (value) => value
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&apos;');

const toRfc822 = (value) => {
  const date = new Date(`${value} UTC`);
  return Number.isNaN(date.valueOf()) ? new Date().toUTCString() : date.toUTCString();
};

const articles = [...insightsText.matchAll(/slug: '([^']+)'[\s\S]*?title: '([^']+)'[\s\S]*?summary:\s*(?:'([^']+)'|\n\s*'([^']+)')[\s\S]*?publishDate: '([^']+)'/g)]
  .map((match) => ({
    slug: match[1],
    title: match[2],
    summary: match[3] || match[4],
    publishDate: match[5]
  }));

const items = articles.map((article) => `    <item>
      <title>${escapeXml(article.title)}</title>
      <link>${SITE_URL}/insights/${article.slug}</link>
      <guid>${SITE_URL}/insights/${article.slug}</guid>
      <pubDate>${toRfc822(article.publishDate)}</pubDate>
      <description>${escapeXml(article.summary)}</description>
    </item>`).join('\n');

const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Tekmora Solutions Insights</title>
    <link>${SITE_URL}/insights</link>
    <description>Practical notes on warehouse software, operations dashboards, architecture, and custom business systems.</description>
    <language>en-us</language>
${items}
  </channel>
</rss>
`;

await writeFile(new URL('../public/rss.xml', import.meta.url), rss, 'utf8');
console.log(`Generated RSS with ${articles.length} insights.`);
