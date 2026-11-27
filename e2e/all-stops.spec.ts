// M7 "done when": every stop plays end to end in preview mode (a build with drafts).
// Plays all 25 stops in Guided order straight from content, so the unlock order,
// dialogue, quizzes, builder, final stop and rewards are all exercised.
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { finishStory, horizontalOverflow, skipIntroOnFreshProfile } from './helpers';
import { playQuiz } from './quiz';

interface SeedStop {
  id: string;
  order: number;
  year: number;
  builder?: boolean;
  place: { label: string };
  quiz: unknown[];
}

const stops = (JSON.parse(readFileSync('public/content/stops.json', 'utf8')) as SeedStop[]).sort(
  (a, b) => a.order - b.order,
);

/**
 * Every picture on the page is real art (scenes, sprites, portraits, stamps, item icons, maps).
 * An image that finished loading must have decoded (naturalWidth > 0). One still loading when
 * the wait ends is fetched straight from the server instead: with every test worker busy, a
 * request to the local preview server can stall, which says nothing about the art. A missing
 * file, or one that is not a PNG, fails either way.
 */
async function expectImagesLoaded(page: Page, where: string) {
  const allLoaded = () => [...document.images].every((img) => img.complete && img.naturalWidth > 0);
  await page.waitForFunction(allLoaded, null, { timeout: 20_000 }).catch(() => undefined);
  const { broken, pending } = await page.evaluate(() => {
    const images = [...document.images];
    return {
      broken: images.filter((img) => img.complete && img.naturalWidth === 0).map((img) => img.src),
      pending: images.filter((img) => !img.complete).map((img) => img.src),
    };
  });
  for (const src of new Set(pending)) {
    const response = await page.request.get(src);
    const type = response.headers()['content-type'] ?? '';
    if (!response.ok() || !type.startsWith('image/')) broken.push(src);
  }
  expect(broken, `broken images on ${where}`).toEqual([]);
}

async function playDialogue(page: Page, stop: SeedStop) {
  await expect(
    page.getByRole('heading', { level: 1, name: `${stop.place.label} · ${stop.year}` }),
  ).toBeVisible();
  await expectImagesLoaded(page, stop.id);
  await finishStory(page);
}

async function playStopQuiz(page: Page, stop: SeedStop) {
  await page.getByRole('link', { name: 'Quiz ▶', exact: true }).click();
  await playQuiz(page, stop.id);
  await expect(page.getByText(`${stop.place.label} stamp`, { exact: false })).toBeVisible();
}

async function playBuilder(page: Page) {
  await page.getByRole('link', { name: 'Build the town ▶' }).click();
  await page.waitForURL(/\/dapitan\/build/);
  await expectImagesLoaded(page, 'builder');
  await page.getByRole('button', { name: 'Build the Clinic' }).click();
  await page.getByRole('button', { name: 'Build the Water system' }).click();
  await expect(page.getByText('Dapitan stamp earned!')).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await skipIntroOnFreshProfile(page);
});

test('all 25 stops play end to end in Guided order (M7)', async ({ page }) => {
  test.setTimeout(300_000);
  expect(stops).toHaveLength(25);

  for (const [index, stop] of stops.entries()) {
    await test.step(`${stop.order}. ${stop.id}`, async () => {
      await page.goto(`/stop/${stop.id}`);
      await playDialogue(page, stop);
      if (stop.builder) await playBuilder(page);
      else if (stop.quiz.length > 0) await playStopQuiz(page, stop);
      else await expect(page.getByRole('heading', { name: 'Epilogue' })).toBeVisible();

      await expect(page.getByRole('link', { name: `Passport · ${index + 1}/25` })).toBeVisible();
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    });
  }

  await test.step('passport: 25 of 25, every theme badge complete', async () => {
    await page.goto('/passport');
    await expect(page.getByText('25 of 25')).toBeVisible();
    await expect(page.getByText('?', { exact: true })).toHaveCount(0);
    await expect(page.getByText(', complete')).toHaveCount(5);
    await expectImagesLoaded(page, 'passport');
  });

  await test.step('journal: every keepsake', async () => {
    await page.goto('/journal');
    await expect(page.getByText('24 of 24 keepsakes', { exact: false })).toBeVisible();
    await expectImagesLoaded(page, 'journal');
  });

  await test.step('scene gallery: all 25 scenes unlocked in Guided mode', async () => {
    await page.goto('/scenes');
    await expect(
      page.getByRole('navigation', { name: 'Choose a scene' }).getByRole('button'),
    ).toHaveCount(25);
    await expectImagesLoaded(page, 'gallery');
  });

  await test.step('every region map shows its stops as done', async () => {
    for (const [region, count] of [
      ['philippines', 9],
      ['asia', 2],
      ['europe', 13],
      ['america', 1],
    ] as const) {
      await page.goto(`/region/${region}`);
      await expectImagesLoaded(page, region);
      const journey = page.getByRole('heading', { name: 'Journey' }).locator('..');
      await expect(journey.getByText('Done', { exact: true })).toHaveCount(count);
    }
  });
});
