import { expect, test, type Page } from '@playwright/test';

async function startGame(page: Page, players: number) {
  await page.getByRole('button', { name: 'New game' }).click();
  await page.getByRole('button', { name: `${players} players` }).click();
  await page.getByRole('button', { name: 'Start game' }).click();
  await expect(page.getByRole('button', { name: 'Save round 1' })).toBeVisible();
}

async function scoreRound(page: Page, round: number) {
  await page.getByRole('textbox', { name: 'Player 1' }).fill('13');
  await page.getByRole('button', { name: 'Rest to Player 2' }).click();
  await page.getByRole('button', { name: `Save round ${round}` }).click();
  await expect(page.getByRole('button', { name: `Save round ${round + 1}` })).toBeVisible();
}

const totals = (page: Page) => page.getByRole('row', { name: /^Total/ });

test('keeps working, and keeps its games, with no network', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();

  await startGame(page, 4);
  await scoreRound(page, 1);
  await page.reload();
  await expect(totals(page)).toHaveText('Total132300');

  // Closing the tab and coming back stands in for reopening the app.
  await page.close();
  const reopened = await context.newPage();
  await reopened.goto('/');
  await reopened.getByRole('button', { name: /Player 1, Player 2/ }).click();
  await expect(totals(reopened)).toHaveText('Total132300');
});

test('can be installed', async ({ page, request }) => {
  await page.goto('/');
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  const manifest = await (await request.get(href!)).json();
  expect(manifest).toMatchObject({ name: 'Leekha Tally', display: 'standalone', start_url: '/' });
  for (const icon of manifest.icons) {
    expect((await request.get(icon.src)).headers()['content-type']).toBe('image/png');
  }
});

test('fits six players on a 320px screen', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  await startGame(page, 6);
  for (let round = 1; round <= 9; round++) await scoreRound(page, round);

  // Default names don't break in the middle of a word.
  const brokenWords = await page.locator('thead th[scope="col"]:not(.round)').evaluateAll((cells) =>
    cells.flatMap((cell) => {
      const text = cell.firstChild!;
      return [...text.textContent!.matchAll(/\S+/g)].filter((word) => {
        const range = document.createRange();
        range.setStart(text, word.index);
        range.setEnd(text, word.index + word[0].length);
        return range.getClientRects().length > 1;
      });
    }),
  );
  expect(brokenWords).toHaveLength(0);

  // Three-digit totals stay on one line, and nothing scrolls sideways.
  for (const cell of await totals(page).getByRole('cell').all()) {
    const overflows = await cell.evaluate((el) => el.scrollWidth > el.clientWidth);
    expect(overflows).toBe(false);
  }
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(320);

  await page.screenshot({ path: testInfo.outputPath('six-players.png') });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: testInfo.outputPath('six-players-full.png'), fullPage: true });
});
