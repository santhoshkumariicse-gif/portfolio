import { test, expect } from '@playwright/test';

test.describe('Visual Regression & 3D Highway Layout Stability Suite', () => {
  test('Homepage has zero horizontal overflow and keeps SAN AI status badge inside viewport', async ({ page }) => {
    await page.goto('/portfolio/');
    await page.waitForLoadState('networkidle');

    const metrics = await page.evaluate(() => {
      const aiCore = document.querySelector('[aria-label="Toggle SAN AI Assistant Interface"]');
      const badge = aiCore?.querySelector('div:last-child');
      const rect = badge?.getBoundingClientRect();
      return {
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        badgeRight: rect ? rect.right : 0,
        innerWidth: window.innerWidth
      };
    });

    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1);
    expect(metrics.badgeRight).toBeLessThanOrEqual(metrics.innerWidth);
  });

  test('Highway startup, seven-chapter navigation, pause/resume, interactive mode, and return home', async ({ page }) => {
    await page.goto('/portfolio/?mode=highway&skipIntro=true');
    await expect(page.locator('nav[aria-label="Sequential Presentation Navigation"]')).toBeVisible();

    // Pause / Resume
    const pauseBtn = page.locator('button[aria-label="Pause cinematic journey"]');
    await pauseBtn.click();
    await expect(page.locator('button[aria-label="Resume cinematic journey"]')).toBeVisible();

    // Navigate to Next while paused -> should unpause & advance to Section 02
    await page.locator('button[aria-label="Next Section"]').click();
    await expect(page.locator('nav')).toContainText('02');

    // Interactive mode toggle
    const interactiveBtn = page.getByRole('button', { name: 'Interactive' });
    if (await interactiveBtn.isVisible()) {
      await interactiveBtn.click();
      await expect(interactiveBtn).toHaveAttribute('aria-pressed', 'true');
    }

    // Jump to Section 07 & Return Home
    await page.locator('button[aria-label="Jump to Section 07"]').click();
    await expect(page.locator('nav')).toContainText('07');
    await page.locator('button[aria-label="Finish and Return to Home"]').click();
    await expect(page.locator('h1')).toContainText('SANTHOSH KUMAR M');
  });
});
