// Layout at 360, 768, 1440 and 1920 px and landscape (owner decisions 2026-11-26): the v2.2
// layout (map | panel with the timeline below; scene + dialogue | info cards; panels below
// on phones), Nunito for reading text and VT323 for the interface, and the soft style.
import { expect, test, type Page } from '@playwright/test';
import { skipIntroOnFreshProfile } from './helpers';

const WIDTHS: [number, number][] = [
  [320, 568],
  [360, 740],
  [768, 1024],
  [1024, 768],
  [1280, 720],
  [1440, 900],
  [1920, 1080],
  [740, 360], // landscape phone
];

test.beforeEach(async ({ page }, info) => {
  // Each test sets its own viewport, so one project is enough.
  test.skip(info.project.name !== 'desktop', 'viewports are set per test');
  await skipIntroOnFreshProfile(page);
  // Free mode and a finished Berlin story so every element is there.
  await page.addInitScript(() => {
    const key = 'lakbay-rizal:v1';
    const saved = JSON.parse(localStorage.getItem(key) ?? '{}') as {
      state?: Record<string, unknown>;
    };
    if (saved.state && !saved.state.layoutSeeded) {
      saved.state = { ...saved.state, mode: 'free', visited: ['berlin-1887'], layoutSeeded: true };
      localStorage.setItem(key, JSON.stringify(saved));
    }
  });
});

/** Every visible piece of text: its font family, size and weight. */
async function textStyles(page: Page) {
  return page.evaluate(() => {
    const out: { text: string; family: string; size: number; weight: number }[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent?.trim();
      const el = node.parentElement;
      if (!text || !el) continue;
      const rect = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      if (rect.width === 0 || style.visibility === 'hidden' || el.closest('.visually-hidden'))
        continue;
      out.push({
        text: text.slice(0, 30),
        family: style.fontFamily,
        size: parseFloat(style.fontSize),
        weight: Number(style.fontWeight),
      });
    }
    return out;
  });
}

async function expectNoSideScroll(page: Page) {
  const overflow = await page.evaluate(() =>
    Math.max(
      document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ...Array.from(
        document.querySelectorAll('main, header'),
        (el) => el.scrollWidth - el.clientWidth,
      ),
    ),
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

async function expectBadgesToFit(page: Page) {
  const labels = await page
    .getByRole('list', { name: 'Theme badges' })
    .locator('li')
    .evaluateAll((badges) =>
      badges.map((badge) => {
        const cell = badge.getBoundingClientRect();
        const name = badge.querySelector('span:nth-child(2)');
        if (!name) return false;
        const range = document.createRange();
        range.selectNodeContents(name);
        const label = range.getBoundingClientRect();
        return label.left >= cell.left - 1 && label.right <= cell.right + 1;
      }),
    );
  expect(labels).toEqual([true, true, true, true, true]);
}

for (const [width, height] of WIDTHS) {
  test(`${width} × ${height}: no sideways scroll; Nunito to read, VT323 for the interface`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    for (const size of ['normal', 'large'] as const) {
      await page.goto('/settings');
      await page.getByRole('radio', { name: size === 'normal' ? 'Normal' : 'Large' }).check();

      for (const [name, path] of [
        ['map', '/region/europe'],
        ['stop', '/stop/berlin-1887'],
        ['passport', '/passport'],
      ] as const) {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1 }).first()).toBeAttached();
        await page.evaluate(() => document.fonts.ready);
        await expectNoSideScroll(page);
        if (name === 'passport') await expectBadgesToFit(page);

        const styles = await textStyles(page);
        // Only the two fonts; the pixel font never below 18 px; only weights the fonts have.
        const wrong = styles.filter(
          (s) =>
            !/VT323|Nunito/.test(s.family) ||
            (s.family.includes('VT323') && (s.size < 18 || s.weight > 400)) ||
            ![400, 700].includes(s.weight),
        );
        expect(wrong, `${name} at ${width}px (${size})`).toEqual([]);

        if (size === 'normal') {
          await page.screenshot({
            path: testInfo().outputPath(`${name}-${width}x${height}.png`),
          });
        }
      }
    }
  });
}

test('guest confirmation fits large Filipino text on a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/settings');
  await page.getByRole('radio', { name: 'Large' }).check();
  await page.getByRole('radio', { name: 'Filipino' }).check();
  await expect(page.locator('html')).toHaveAttribute('lang', 'fil');

  for (const path of ['/login', '/signup']) {
    await page.goto(path);
    const guest = { name: 'Magpatuloy bilang bisita', exact: true };
    await page.getByRole('button', guest).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
    await expect(dialog.getByRole('button', guest)).toBeInViewport();
  }
});

test('Dapitan scenery moves with the scene and respects Reduce Motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/stop/dapitan-1892');
  const scene = page.locator('[data-guide="scene"]');
  const picture = scene.locator('img[src$="/scenes/dapitan_1893.png"]');
  const weather = scene.locator('img[src$="/scene-weather/dapitan_1893.png"]');
  for (const size of [
    { width: 1440, height: 900 },
    { width: 360, height: 740 },
  ]) {
    await page.setViewportSize(size);
    await expect(weather).toHaveJSProperty('naturalWidth', 384);
    await expect(async () => {
      expect(await weather.boundingBox()).toEqual(await picture.boundingBox());
    }).toPass();
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(weather).toHaveCount(0);
  await expect(picture).toBeVisible();
});

test('Biñan rain falls inside the window when the scene resizes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/stop/binan-1869');
  const scene = page.locator('[data-guide="scene"]');
  const picture = scene.locator('img[src$="/scenes/binan_1869.png"]');
  const rain = scene.locator('[data-ambient="rain"]');
  const idle = scene.locator('img[src$="/scene-motion/binan_1869.png"]');

  for (const [width, height] of [
    [1440, 900],
    [360, 740],
    [740, 360],
  ] as const) {
    await page.setViewportSize({ width, height });
    await expect(rain).toBeAttached();
    await expect(rain).toHaveCSS('clip-path', /^polygon\(/);
    await expect(async () => {
      const imageBox = await picture.boundingBox();
      const rainBox = await rain.boundingBox();
      if (!imageBox || !rainBox) throw new Error('Missing picture or rain layer');
      expect((rainBox.x - imageBox.x) / imageBox.width).toBeCloseTo(40 / 384, 2);
      expect((rainBox.y - imageBox.y) / imageBox.height).toBeCloseTo(56 / 216, 2);
      expect(rainBox.width / imageBox.width).toBeCloseTo(131 / 384, 2);
      expect(rainBox.height / imageBox.height).toBeCloseTo(69 / 216, 2);
    }).toPass();
    await expect(idle).toHaveJSProperty('naturalWidth', 384);
  }

  await page.setViewportSize({ width: 1440, height: 900 });
  expect(await rain.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBeGreaterThan(
    0,
  );
  const rainFrame = async (time: number) => {
    await rain.evaluate((el, currentTime) => {
      for (const drop of el.getAnimations({ subtree: true })) {
        drop.pause();
        drop.currentTime = currentTime;
      }
    }, time);
    return rain.screenshot();
  };
  const firstFrame = await rainFrame(0);
  expect(firstFrame.equals(await rainFrame(140))).toBe(false);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  const chapterTwo = scene.locator('[data-step="narration"]').filter({
    hasText: "The teacher's first questions were short",
  });
  for (let i = 0; i < 40 && !(await chapterTwo.isVisible()); i++) {
    await page.keyboard.press('ArrowRight');
  }
  await expect(chapterTwo).toBeVisible();
  await expect(scene.locator('img[src$="/scenes/story_binan_1869.png"]')).toHaveCount(0);
  await expect(rain).toBeVisible();
  await expect(rain).toHaveAttribute('data-still', 'true');
  expect(await rain.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
  const staticRain = await rain.screenshot();
  const bareWindow = await rain.screenshot({ style: '[data-ambient="rain"] { opacity: 0 }' });
  expect(staticRain.equals(bareWindow)).toBe(false);
  await expect(idle).toHaveCount(0);
  await expect(picture).toBeVisible();

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(rain).not.toHaveAttribute('data-still', 'true');
  await expect
    .poll(() => rain.evaluate((el) => el.getAnimations({ subtree: true }).length))
    .toBeGreaterThan(0);
});

test('reading text is Nunito; headings and buttons are VT323', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/stop/berlin-1887');
  await page.getByRole('button', { name: 'Next ▶' }).click();
  const narration = page.locator('[data-step="narration"] p').first();
  await expect(narration).toHaveCSS('font-family', /Nunito/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('font-family', /VT323/);
  await expect(page.getByRole('button', { name: 'Next ▶' })).toHaveCSS('font-family', /VT323/);
});

test('map: the map on the left, the side panel right beside it', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/region/europe');
  const panelRole = { name: 'Stops in this region' };
  const map = await page.locator('[data-guide="map"]').boundingBox();
  const panel = await page.getByRole('complementary', panelRole).boundingBox();
  if (!map || !panel) throw new Error('missing');
  // Right beside the map, with no wide gap, and the map uses the screen height.
  expect(panel.x).toBeGreaterThan(map.x + map.width - 1);
  expect(panel.x - (map.x + map.width)).toBeLessThan(80);
  expect(map.height).toBeGreaterThan(600);
  await expect(page.getByRole('slider', { name: 'Year' })).toHaveCount(0);

  // Phones: the panel goes below the map.
  await page.setViewportSize({ width: 360, height: 740 });
  const phoneMap = await page.locator('[data-guide="map"]').boundingBox();
  const phonePanel = await page.getByRole('complementary', panelRole).boundingBox();
  if (!phoneMap || !phonePanel) throw new Error('missing');
  expect(phonePanel.y).toBeGreaterThan(phoneMap.y + phoneMap.height - 1);
});

test('stop: the scene (dialogue box inside) on the left, info cards on the right; below on phones', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/stop/berlin-1887');
  const cardsRole = { name: 'About this stop' };
  const scene = await page.locator('[data-guide="scene"]').boundingBox();
  const text = await page.locator('[data-step]').boundingBox();
  const cards = await page.getByRole('complementary', cardsRole).boundingBox();
  if (!scene || !text || !cards) throw new Error('missing');
  // Wide screens: the dialogue box is inside the scene's frame, at its bottom.
  expect(text.y).toBeGreaterThan(scene.y + scene.height / 2);
  expect(text.y + text.height).toBeLessThanOrEqual(scene.y + scene.height);
  expect(cards.x).toBeGreaterThan(scene.x + scene.width - 1);

  await page.setViewportSize({ width: 360, height: 740 });
  const phoneText = await page.locator('[data-step]').boundingBox();
  const phoneCards = await page.getByRole('complementary', cardsRole).boundingBox();
  if (!phoneText || !phoneCards) throw new Error('missing');
  expect(phoneCards.y).toBeGreaterThan(phoneText.y);
});

test('the soft style: rounded cards, thin borders, blurred shadows', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/region/europe');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const look = await page.evaluate(() =>
    [...document.querySelectorAll('main aside > *')]
      .map((el) => getComputedStyle(el))
      .filter((cs) => cs.borderTopWidth !== '0px')
      .map((cs) => ({
        radius: cs.borderTopLeftRadius,
        width: cs.borderTopWidth,
        shadow: cs.boxShadow,
      })),
  );
  expect(look.length).toBeGreaterThan(0);
  for (const card of look) {
    expect(parseFloat(card.width)).toBeLessThanOrEqual(2);
    // No hard offset shadow (an un-blurred shadow ends in "0px" blur).
    expect(card.shadow).not.toMatch(/\) -?\d+px -?\d+px 0px/);
  }
  expect(look.some((card) => card.radius === '6px')).toBe(true);
  // The header keeps the v2.2 colours.
  await expect(page.getByRole('banner')).toHaveCSS('background-color', 'rgb(31, 26, 36)');
});

function testInfo() {
  return test.info();
}
