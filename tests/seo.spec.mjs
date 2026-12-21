import { test, expect } from '@playwright/test';

import pkg from '../packaging/npm/package.json' with {type:'json'};

const base = '/actoglyph';
const cli = 'npx -y actoglyph@' + pkg.version;

test('project URL preserves incoming query and section', async ({ page }) => {
  await page.goto(`${base}/?ref=docs#about-dfc-bridge`);
  await expect(page).toHaveURL(`${base}/ru/?ref=docs#about-dfc-bridge`);
  await expect(page.locator('#about-dfc-bridge')).toBeAttached();
});

for (const [locale, language] of [['en', 'en'], ['ru', 'ru'], ['zh', 'zh-CN']]) {
  test(`${locale}: discover the Figma handoff skill from the homepage`, async ({ page }) => {
    await page.goto(`${base}/${locale}/`);
    const route = `${base}/${locale}/start/figma-handoff/`;
    await expect(page.locator('.bridge-primary-nav a').nth(1)).toHaveAttribute('href',route);
    await expect(page.locator('.bridge-site-footer a[href="'+route+'"]')).toHaveCount(1);
    await page.locator(`#agents a[href="${route}"]`).click();
    await expect(page).toHaveURL(route);
    await expect(page.locator('h1')).toContainText('Figma');
    await expect(page.locator('main')).toContainText('contact-action');
    await expect(page.locator('main')).toContainText('figma-handoff-actoglyph');
    await expect(page.locator('link[rel="alternate"][type="text/markdown"]')).toHaveAttribute(
      'href', `${base}/markdown/${locale}/start/figma-handoff.md`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  });

  test(`${locale}: official identities and JSON-LD agree with visible content`, async ({ page }, testInfo) => {
    for (const suffix of ['', 'check/']) {
      await page.goto(`${base}/${locale}/${suffix}`);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
      const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
      expect(canonical).toBe(`https://poliklot.github.io${base}/${locale}/${suffix}`);
      const graph = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())['@graph'];
      const document = graph.find((node) => node['@type'] === 'WebPage');
      expect(document.url).toBe(canonical);
      expect(document.inLanguage).toBe(language);
      expect(document.name).toBe(await page.locator('meta[property="og:title"]').getAttribute('content'));
      const methodology = graph.find((node) => node['@type'] === 'CreativeWork');
      expect(methodology.name).toBe('Actoglyph');
      await expect(page.locator('.bridge-footer-meta')).toContainText('Actoglyph Assistant v1.0.0');
      await expect(page.locator('main')).not.toContainText('DFC Bridge');
      expect(methodology.alternateName).toBe('DFC Bridge');
      expect(methodology.sameAs).toBe('https://github.com/Poliklot/actoglyph');
      if (suffix) {
        await expect(page.locator('main')).toContainText('Actoglyph Assistant');
        const plugin = graph.find((node) => node['@type'] === 'SoftwareApplication');
        expect(plugin.softwareVersion).toBe('1.0.0');
        expect(plugin.url).toBe('https://www.figma.com/community/plugin/1654485530503673254');
        expect(plugin['@id']).not.toBe(methodology['@id']);
        expect(plugin.offers).toBeUndefined();
        expect(plugin.aggregateRating).toBeUndefined();
        await page.locator('.plugin-brief-copy').screenshot({ path: testInfo.outputPath('assistant.png') });
      } else {
        await expect(page.locator('#about-dfc-bridge + p')).toContainText('Actoglyph');
        await expect(page.locator('main')).toContainText('Actoglyph Assistant');
        await page.locator('section[aria-labelledby="about-dfc-bridge"]').screenshot({ path: testInfo.outputPath('definition.png') });
        const agents=page.locator('section#agents[aria-labelledby="agents-title"]');
        await expect(agents.locator('.agent-command')).toHaveText([
          cli + ' demo auto | ' + cli + ' plan',
          cli + ' mcp /absolute/path/to/bundle.json'
        ]);
        for (const asset of ['actoglyph.tgz','actoglyph.mcpb','SKILL.md','agent.json','llms.txt','actoglyph.mjs','actoglyph-mcp.mjs']) {
          await expect(agents.locator(`a[href$="/${asset}"]`)).toBeVisible();
        }
        await agents.screenshot({path:testInfo.outputPath('agents.png')});
      }
    }
  });
}

test('Chinese compatibility anchors do not leak into metadata or duplicate the title', async ({ page }) => {
  for (const [route, anchor] of [
    ['guides/motion-and-scroll/', '动作和长卷轴合约'],
    ['guides/wrapper-policy/', '包装器'],
    ['project/brand-system/', 'dfc-bridge品牌体系'],
    ['quality/hard-cases-and-edge-cases/', '硬案例和边缘案例'],
    ['reference/transfer-contract/', 'dfc-bridge-转让合约'],
  ]) {
    await page.goto(`${base}/zh/${route}`);
    await expect(page.locator('h1')).toHaveCount(1);
    const description = await page.locator('meta[name="description"]').getAttribute('content');
    expect(description.length).toBeGreaterThan(20);
    expect(description).not.toMatch(/<\/?[a-z]|<!--/iu);
    expect(await page.evaluate((id) => Boolean(document.getElementById(id)), anchor)).toBe(true);
  }
});
