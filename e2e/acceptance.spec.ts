import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name });
const score = (page: Page, name: string) => page.getByRole('textbox', { name });
const totals = (page: Page) => page.getByRole('row', { name: /^Total/ });

async function saveRound(page: Page, round: number, points: Record<string, string>) {
  for (const [name, value] of Object.entries(points)) await score(page, name).fill(value);
  await button(page, `Save round ${round}`).click();
}

async function newGame(page: Page) {
  await button(page, 'New game').click();
  await button(page, 'Start game').click();
  await expect(button(page, 'Save round 1')).toBeVisible();
}

/** Plays Player 1 past 101. */
async function playToBust(page: Page) {
  for (let round = 1; round <= 3; round++) await saveRound(page, round, { 'Player 1': '36' });
  await expect(page.getByRole('region', { name: 'Game over' })).toBeVisible();
}

test('plays a full evening with no network', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await newGame(page);

  // Rest
  await score(page, 'Player 1').fill('13');
  await button(page, 'Rest to Player 2').click();
  await button(page, 'Save round 1').click();
  await expect(totals(page)).toHaveText('Total132300');

  // Off-total round, saved with the override
  await saveRound(page, 2, { 'Player 3': '30' });
  await expect(page.getByRole('alert')).toHaveText('Round total is 30 (6 short of 36)');
  await button(page, 'Save anyway').click();
  await expect(totals(page)).toHaveText('Total1323300');

  // Editing an earlier round
  await button(page, 'Edit round 1').click();
  await score(page, 'Player 1').fill('0');
  await score(page, 'Player 2').fill('36');
  await button(page, 'Save changes').click();
  await expect(totals(page)).toHaveText('Total036300');

  // Bust, then rematch
  await saveRound(page, 3, { 'Player 2': '36' });
  await saveRound(page, 4, { 'Player 2': '36' });
  await button(page, 'Rematch (same players)').click();
  await expect(button(page, 'Save round 1')).toBeVisible();
  await expect(totals(page)).toHaveText('Total0000');
});

/** Every screen, in a state that shows most of its controls and colours. */
const screens: [string, (page: Page) => Promise<void>][] = [
  ['games list', async (page) => {
    await newGame(page);
    await page.getByRole('link', { name: 'Games' }).click();
    await expect(button(page, /Player 1, Player 2/)).toBeVisible();
  }],
  ['new game', async (page) => {
    await button(page, 'New game').click();
    await expect(button(page, 'Start game')).toBeVisible();
  }],
  ['scoreboard', async (page) => {
    await newGame(page);
    await playToBust(page);
    await saveRound(page, 4, { 'Player 2': '5' });
    await expect(button(page, 'Save anyway')).toBeVisible();
  }],
  ['player names', async (page) => {
    await newGame(page);
    await page.getByRole('link', { name: 'Edit names' }).click();
    await expect(button(page, 'Save names')).toBeVisible();
  }],
];

for (const [screen, visit] of screens) {
  test(`${screen}: controls are at least 44px`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/');
    await visit(page);
    const small = await page.locator('button:visible, a:visible, input:visible').evaluateAll((all) =>
      all
        .map((el) => ({ el, box: el.getBoundingClientRect() }))
        .filter(({ box }) => box.width < 44 || box.height < 44)
        .map(({ el, box }) => `${el.outerHTML.slice(0, 60)} ${box.width}x${box.height}`),
    );
    expect(small).toEqual([]);
  });

  for (const colorScheme of ['light', 'dark'] as const) {
    test(`${screen}: passes accessibility checks in ${colorScheme} mode`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto('/');
      await visit(page);
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      expect(violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.html} ${n.failureSummary}`))).toEqual([]);
    });
  }
}

// Stricter than usual, because scores are read across a table in a dim room.
for (const colorScheme of ['light', 'dark'] as const) {
  test(`scores have 7:1 contrast in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto('/');
    await newGame(page);
    await saveRound(page, 1, { 'Player 1': '36' });
    await expect(button(page, 'Save round 2')).toBeVisible();
    const { violations, passes } = await new AxeBuilder({ page })
      .include('table')
      .withRules(['color-contrast-enhanced'])
      .analyze();
    expect(passes.length).toBeGreaterThan(0);
    expect(violations.flatMap((v) => v.nodes.map((n) => `${n.html} ${n.failureSummary}`))).toEqual([]);
  });

  test(`bust totals have 7:1 contrast in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto('/');
    await newGame(page);
    await playToBust(page);
    const { violations } = await new AxeBuilder({ page })
      .include('td.bust')
      .withRules(['color-contrast-enhanced'])
      .analyze();
    expect(violations.flatMap((v) => v.nodes.map((n) => `${n.html} ${n.failureSummary}`))).toEqual([]);
  });
}

test('digits are tabular everywhere scores appear', async ({ page }) => {
  await page.goto('/');
  await newGame(page);
  await saveRound(page, 1, { 'Player 1': '36' });
  await expect(button(page, 'Save round 2')).toBeVisible();
  for (const selector of ['.totals td', 'tbody td', '.entry input', '.edit']) {
    await expect(page.locator(selector).first()).toHaveCSS('font-variant-numeric', 'tabular-nums');
  }
});

test('rounds scroll under the pinned totals, not over them', async ({ page }) => {
  await page.goto('/');
  await newGame(page);
  for (let round = 1; round <= 12; round++) {
    await saveRound(page, round, { 'Player 1': '1' });
    await page.getByRole('button', { name: 'Save anyway' }).click();
  }
  // Put the first round's "+1" behind the header, then ask what is on top there.
  const onTop = await page.locator('tbody .delta').first().evaluate((delta) => {
    const header = document.querySelector('thead')!;
    window.scrollBy(0, delta.getBoundingClientRect().top - header.offsetHeight / 2);
    const box = delta.getBoundingClientRect();
    return document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)!.closest('thead') !== null;
  });
  expect(onTop).toBe(true);
});

// Netlify's free plan fixes a badge, 64px tall, over the bottom corner of the page.
test('every bottom button can scroll clear of the hosting badge', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');

  async function expectClear(name: string) {
    await expect(button(page, name)).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const box = await button(page, name).boundingBox();
    expect(box!.y + box!.height).toBeLessThanOrEqual(568 - 64);
  }

  await button(page, 'New game').click();
  await expectClear('Start game');
  await button(page, 'Start game').click();
  await expectClear('Save round 1');
  await playToBust(page);
  await expectClear('Save round 4');
});
