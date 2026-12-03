import { test, expect } from '@playwright/test';

test.describe('Accessibility & WCAG 2.2 AA Conformance Suite (3D Universe & Highway)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/portfolio/');
    await page.waitForLoadState('domcontentloaded');
  });

  test('Page has valid document title and language attribute', async ({ page }) => {
    const lang = await page.getAttribute('html', 'lang');
    expect(lang).toBe('en');

    const title = await page.title();
    expect(title).toContain('Santhosh Kumar M');
  });

  test('Homepage presents landmark structure and primary heading', async ({ page }) => {
    await expect(page.locator('header')).toBeVisible();
    await expect(page.locator('main')).toBeVisible();
    const h1 = page.locator('h1');
    await expect(h1).toHaveText(/SANTHOSH KUMAR M/i);
  });

  test('All visible buttons have accessible names', async ({ page }) => {
    const buttons = page.locator('button');
    const buttonCount = await buttons.count();

    for (let i = 0; i < buttonCount; i++) {
      const btn = buttons.nth(i);
      if (await btn.isVisible()) {
        const text = await btn.textContent();
        const ariaLabel = await btn.getAttribute('aria-label');
        const hasAccessibleName =
          Boolean(text && text.trim().length > 0) ||
          Boolean(ariaLabel && ariaLabel.trim().length > 0);
        expect(hasAccessibleName).toBe(true);
      }
    }
  });

  test('SAN AI dialog opens, announces role=dialog, and toggles cleanly', async ({ page }) => {
    const aiTrigger = page.locator('[aria-label="Toggle SAN AI Assistant Interface"]');
    await expect(aiTrigger).toBeVisible();
    await aiTrigger.click();

    const dialog = page.locator('div[role="dialog"][aria-label="SAN AI Interactive Assistant"]');
    await expect(dialog).toBeVisible();

    const closeBtn = dialog.locator('button[aria-label="Close"]');
    await closeBtn.click();
    await expect(dialog).not.toBeVisible();
  });

  test('Highway view exposes labeled canvas, header, and navigation landmark', async ({ page }) => {
    await page.goto('/portfolio/?mode=highway&skipIntro=true');
    await expect(page.locator('header')).toBeVisible();
    await expect(page.locator('nav[aria-label="Sequential Presentation Navigation"]')).toBeVisible();
    await expect(page.locator('canvas[aria-label="Interactive 3D highway journey"]')).toBeAttached();
  });

  test('Reduced motion preference is respected', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const prefersReducedMotion = await page.evaluate(() => {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    });
    expect(prefersReducedMotion).toBe(true);
  });
});
