import { expect, test, type Browser } from '@playwright/test';

async function signIn(browser: Browser, email: string) {
  const page = await (await browser.newContext()).newPage();
  await page.goto('/login');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Password').fill('Password123!');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  return page;
}

test('two browsers: live updates, rollback and 403', async ({ browser }) => {
  const customer = await signIn(browser, 'customer@acme.test');
  const agent = await signIn(browser, 'agent@acme.test');
  await agent.goto('/tickets');
  await expect(agent.getByTestId('live-status')).toHaveText('Live');

  // 1. the customer creates a ticket, it appears for the agent without a refresh
  const title = `Live ticket ${Date.now()}`;
  await customer.goto('/tickets');
  await customer.getByRole('button', { name: '+ New ticket' }).click();
  await customer.getByLabel('Title', { exact: true }).fill(title);
  await customer.getByLabel('Description', { exact: true }).fill('This should appear for the agent instantly.');
  await customer.getByRole('button', { name: 'Create ticket' }).click();
  const link = agent.getByRole('link', { name: new RegExp(title) });
  await expect(link).toBeVisible();

  // 2. the agent changes the status, the customer's detail page updates
  await customer.getByRole('link', { name: new RegExp(title) }).click();
  await expect(customer.getByTestId('live-status')).toHaveText('Live');
  await link.click();
  await agent.getByLabel('Change status').selectOption('in_progress');
  await expect(customer.getByTestId('ticket-status')).toHaveText('In progress');

  // 3. an invalid transition shows an error and rolls back
  await agent.getByLabel('Change status').selectOption('closed');
  await expect(agent.getByRole('alert').filter({ hasText: 'previous status was restored' })).toBeVisible();
  await expect(agent.getByTestId('ticket-status')).toHaveText('In progress');

  // 4. a customer opening the admin page gets 403
  const response = await customer.goto('/admin/users');
  expect(response?.status()).toBe(403);
  await expect(customer.getByRole('heading', { name: 'Access denied' })).toBeVisible();
});
