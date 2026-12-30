import { test, expect } from '@playwright/test';

/** Presses Tab until the control has focus. */
async function tabTo(page, locator) {
  for (const key of ['Tab', 'Shift+Tab']) {
    for (let i = 0; i < 60; i += 1) {
      if (await locator.evaluate((el) => el === document.activeElement)) return;
      await page.keyboard.press(key);
    }
  }
  throw new Error('not reachable by keyboard');
}
const hit = async (page, role, name, key = 'Enter') => {
  await tabTo(page, page.getByRole(role, { name, exact: true }).first());
  await page.keyboard.press(key);
};

const inDialog = async (page, name) => {
  await tabTo(page, page.getByRole('dialog').getByRole('button', { name, exact: true }));
  await page.keyboard.press('Enter');
};

test('add a job, move it, log a message and work through Today using only the keyboard', async ({ page }) => {
  await page.route('https://openrouter.ai/**', (r) => r.fulfill({ json: { data: [] }, headers: { 'access-control-allow-origin': '*' } })); // tabbing may pass the assistant
  await page.clock.install({ time: new Date(2027, 0, 15, 9, 0, 0) });
  await page.goto('./#/');
  await hit(page, 'button', 'Add my first job');
  for (const [label, text] of [['Company', 'Northwind'], ['Role', 'Backend Engineer']]) {
    await tabTo(page, page.getByLabel(label, { exact: true }));
    await page.keyboard.type(text);
  }
  await hit(page, 'button', 'Add card');
  await expect(page.getByRole('heading', { name: 'Northwind' })).toBeVisible();

  await hit(page, 'link', 'Board');
  const narrow = page.viewportSize().width < 704;
  if (narrow) {
    await hit(page, 'button', 'Wishlist 1');
    await hit(page, 'button', 'Move Northwind');
    await hit(page, 'button', 'Applied');
    await hit(page, 'button', 'Applied 1');
  } else {
    await hit(page, 'button', 'Pick up Northwind');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('region', { name: 'Applied' })).toContainText('Northwind');
    await expect(page.getByRole('button', { name: 'Pick up Northwind' })).toBeFocused();
  }
  await expect(page.getByText('Moved Northwind to Applied.')).toBeVisible();

  await hit(page, 'link', 'Northwind');
  await hit(page, 'button', 'Add to log');
  await expect(page.getByRole('dialog')).toContainText('Suggested: day 3, Mon 18 Jan.');
  await inDialog(page, 'Save next step');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // Monday: the follow-up is due.
  await page.clock.setSystemTime(new Date(2027, 0, 18, 9, 0, 0));
  await hit(page, 'link', 'Today');
  await expect(page.getByRole('heading', { name: 'Due today (1)' })).toBeVisible();
  await hit(page, 'button', 'Done: Northwind');
  await inDialog(page, 'I wrote');
  await expect(page.getByRole('dialog')).toContainText('Suggested: day 7, Fri 22 Jan.');
  await inDialog(page, 'Save next step');
  await expect(page.getByText('Nothing due. Well done.')).toBeVisible();
});

test('drags a card to another column', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'phones and tablets move with the Move menu or buttons');
  await page.goto('./#/');
  await page.getByRole('button', { name: 'Try sample data' }).click();
  await page.getByRole('link', { name: 'Board', exact: true }).click();
  await page.locator('[data-id="sample-0"]').dragTo(page.getByRole('region', { name: 'Screen' }).getByRole('heading', { level: 2 })); // the header: long sample columns run below the fold
  await expect(page.getByRole('region', { name: 'Screen' })).toContainText('Northwind Labs');
});
