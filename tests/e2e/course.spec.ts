import { expect, test } from '@playwright/test';

const LESSONS = ['1-1', '1-2', '1-3', '1-4', '1-5'];

test.describe('Home & navigation', () => {
  test('renders Hebrew RTL cover, all 5 lessons, and Codespaces link without horizontal overflow', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('h1')).toContainText('רשימות מקושרות ב-C#');
    await expect(page.locator('svg.cover-art')).toBeVisible();

    // All 5 lessons linked in TOC
    for (const slug of LESSONS) {
      await expect(page.locator(`a[href="/lessons/${slug}/"]`).first()).toBeVisible();
    }

    // GitHub Codespaces CTA link present
    await expect(page.locator('a[href*="codespaces.new/shaia/linked-list-hebrew"]').first()).toBeVisible();

    // No horizontal overflow on desktop or mobile
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(2);
    expect(errors).toEqual([]);
  });
});

test.describe('Lessons & interactive labs', () => {
  for (const slug of LESSONS) {
    test(`lesson ${slug} renders with Lab card, workbook link, and zero KaTeX/JS errors`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));

      await page.goto(`/lessons/${slug}/`);
      await expect(page.locator('.katex-error')).toHaveCount(0);
      await expect(page.locator('.lab-card a[href*="codespaces.new/shaia/linked-list-hebrew"]')).toBeVisible();
      await expect(page.locator(`a[href="/workbook/${slug}/"]`)).toBeVisible();
      expect(errors).toEqual([]);
    });
  }

  test('LinkedListLab interactive operations & Tail toggle work on lesson 1.4', async ({ page }) => {
    await page.goto('/lessons/1-4/');
    const sim = page.locator('[data-sim="linked-list-lab"]');
    await expect(sim).toBeVisible();

    // PushFront runs in O(1)
    await sim.getByRole('button', { name: 'PushFront' }).click();
    await expect(sim.locator('.ll-badge')).toContainText('O(1)');

    // Append without Tail runs in O(n)
    await sim.getByRole('button', { name: /Append/ }).click();
    await expect(sim.locator('.ll-badge')).toContainText('O(n)');

    // Enable Tail -> AddLast runs in O(1)
    await sim.getByLabel('שמור מצביע Tail').check();
    await sim.getByRole('button', { name: /AddLast/ }).click();
    await expect(sim.locator('.ll-badge')).toContainText('O(1)');
  });

  test('ReverseLab step animation and Floyd cycle tab work on lesson 1.5', async ({ page }) => {
    await page.goto('/lessons/1-5/');
    const sim = page.locator('[data-sim="reverse-lab"]');
    await expect(sim).toBeVisible();

    await expect(sim.locator('.ll-status')).toContainText('צעד 0');
    await sim.getByRole('button', { name: 'צעד הבא' }).click();
    await expect(sim.locator('.ll-status')).toContainText('צעד 1');
    await expect(sim.locator('.ll-code-line.active')).toHaveCount(1);

    // Switch to Floyd cycle detection tab
    await sim.getByRole('button', { name: /Floyd/ }).click();
    await expect(sim).toHaveAttribute('data-mode', 'cycle');
    await sim.getByRole('button', { name: 'צעד הבא' }).click();
    await expect(sim.locator('.ll-status')).toContainText('צעד 1');
    await expect(sim.locator('.ll-code-trace')).toBeVisible();

    // Switch back to reverse and verify buggy-order simulation toggle
    await sim.getByRole('button', { name: /Reverse/ }).click();
    await sim.getByLabel(/הדמיית באג/).check();
    await sim.getByRole('button', { name: 'צעד הבא' }).click();
    await expect(sim.locator('.ll-status')).toContainText('באג');
  });

  test('inline code renders without raw backticks and code blocks get copy buttons', async ({ page }) => {
    await page.goto('/lessons/1-4/');
    await expect(page.locator('.code-copy-btn').first()).toBeVisible();

    await page.goto('/workbook/1-4/');
    const firstSolution = page.locator('details.wb-solution').first();
    await firstSolution.locator('summary').click();
    await expect(firstSolution.locator('pre.code-block')).toBeVisible();
    await expect(page.locator('.wb-item').first()).not.toContainText('`');
  });
});

test.describe('Platform pages & workbooks', () => {
  const routes = [
    '/practice/ch1/',
    '/test/ch1/',
    '/summary/ch1/',
    '/formulas/',
    '/glossary/',
    '/me/',
    ...LESSONS.map((s) => `/workbook/${s}/`),
  ];

  for (const route of routes) {
    test(`${route} loads cleanly with zero errors`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));

      const res = await page.goto(route);
      expect(res?.status()).toBe(200);
      await expect(page.locator('.katex-error')).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  }

  test('workbook answer & full solution disclosures open cleanly', async ({ page }) => {
    await page.goto('/workbook/1-5/');
    const firstAnswer = page.locator('details.wb-answer').first();
    await firstAnswer.locator('summary').click();
    await expect(firstAnswer).toHaveAttribute('open', '');
  });
});
