import { expect, test } from '@playwright/test';
import { finishStory, skipIntroOnFreshProfile } from './helpers';
import { playQuiz } from './quiz';

test.beforeEach(async ({ page }) => {
  await skipIntroOnFreshProfile(page);
});

/** Picks the right or a wrong answer for whichever Berlin question is showing. */
test('Free explore quiz completion survives refresh without Story rewards (M4, SRS §12 steps 3–7)', async ({
  page,
}) => {
  // 3. Free explore → Berlin
  await page.goto('/');
  await page.getByRole('button', { name: 'Free explore' }).click();
  await page.goto('/region/europe');
  await page.getByRole('link', { name: 'Berlin, 1887, open' }).click();

  // 4. Finish the story → Quiz enables
  await finishStory(page);
  await page.getByRole('link', { name: 'Quiz ▶', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Berlin Quiz' })).toBeVisible();

  // 5. Wrong → hint, no penalty → right → next → right
  await playQuiz(page, 'berlin-1887', { wrongFirst: true });

  await expect(page.getByText(/Play in Story Mode to earn rewards/)).toBeVisible();
  await page.goto('/passport');
  await expect(page.getByText('0 of 25')).toBeVisible();
  await page.reload();
  await expect(page.getByText('0 of 25')).toBeVisible();
  await page.getByRole('link', { name: 'Open journal ▶' }).click();
  await expect(page.getByText(/No keepsakes yet/)).toBeVisible();

  await page.goto('/region/europe');
  await expect(page.getByRole('link', { name: 'Berlin, 1887, completed' })).toBeVisible();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test('a damaged save is kept aside and the game starts fresh with a notice', async ({ page }) => {
  await page.goto('/region/europe');
  await page.evaluate(() => localStorage.setItem('lakbay-rizal:v1', '{not json'));
  await page.reload();
  await expect(page.getByRole('status').filter({ hasText: 'could not be read' })).toBeVisible();
  // A fresh start shows the intro again (FR-4).
  await page.getByRole('button', { name: 'Skip' }).click();
  expect(await page.evaluate(() => localStorage.getItem('lakbay-rizal:v1:corrupt'))).toBe(
    '{not json',
  );
  await expect(page.getByRole('link', { name: /Passport · 0\/25/ })).toBeVisible();
});
