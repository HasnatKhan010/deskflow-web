import { expect, test } from '@playwright/test';

test('log in, create a ticket and see it in the list', async ({ page }) => {
  const title = `Playwright ticket ${Date.now()}`;
  await page.goto('/login');
  await page.getByLabel('E-mail').fill('customer@acme.test');
  await page.getByLabel('Password').fill('Password123!');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();

  await page.getByRole('link', { name: 'My tickets' }).click();
  await page.getByRole('button', { name: '+ New ticket' }).click();
  await page.getByLabel('Title', { exact: true }).fill(title);
  await page.getByLabel('Description', { exact: true }).fill('Created by the end-to-end journey test.');
  await page.getByRole('button', { name: 'Create ticket' }).click();

  await expect(page.getByRole('link', { name: new RegExp(title) })).toBeVisible();
});

test('a wrong password shows an inline error', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('E-mail').fill('customer@acme.test');
  await page.getByLabel('Password').fill('definitely-wrong');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Incorrect e-mail or password' })).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
});
