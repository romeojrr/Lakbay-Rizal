import { expect, test } from '@playwright/test';
import { playStory, skipIntroOnFreshProfile } from './helpers';

test.beforeEach(async ({ page }) => {
  await skipIntroOnFreshProfile(page);
});

test('Dapitan: finish dialogue → builder → clinic + water system in Free explore (M5, SRS §12 step 9)', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Free explore' }).click();
  await page.goto('/region/philippines');
  await page
    .getByRole('complementary', { name: 'Stops in this region' })
    .getByRole('link', { name: 'Dapitan', exact: true })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: 'Dapitan · 1892' })).toBeVisible();

  await playStory(page);
  await page.getByRole('link', { name: 'Build the town ▶' }).click();

  await expect(page.getByText('Town projects 1/3')).toBeVisible();
  await page.getByRole('button', { name: 'Build the Clinic' }).click();
  await expect(page.getByRole('img', { name: 'Clinic' })).toBeVisible();
  await page.getByRole('button', { name: 'Build the Water system' }).click();
  await expect(page.getByText('Town projects 3/3')).toBeVisible();
  await expect(page.getByText('All three projects are built!', { exact: true })).toBeVisible();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);

  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem('lakbay-rizal:v1') ?? '{}').state.stamps,
    ),
  ).toEqual([]);

  // The builder survives a refresh too.
  await page.goto('/dapitan/build');
  await expect(page.getByText('Town projects 3/3')).toBeVisible();
});
