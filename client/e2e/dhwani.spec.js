import { test, expect } from '@playwright/test';

const FAKE_KEY = 'gsk_playwrightMockKey1234567890';

function mockHealth(page) {
  return page.route('**/api/health', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        status: 'ok',
        service: 'Dhwani AI Backend',
        version: '2.0.0',
        mode: 'byok-stateless',
        database: 'none',
      }),
    });
  });
}

function mockValidGroqKey(page) {
  return page.route('**/api/groq/validate', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        connected: true,
        provider: 'groq',
        models: [
          { id: 'llama-3.3-70b-versatile', ownedBy: 'Meta' },
          { id: 'llama-3.1-8b-instant', ownedBy: 'Meta' },
        ],
        defaultModel: 'llama-3.3-70b-versatile',
      }),
    });
  });
}

async function connectFakeKey(page) {
  await page.goto('/');
  await page.getByLabel('Groq API Key').fill(FAKE_KEY);
  await page.getByRole('button', { name: 'Connect API' }).click();
  await expect(page.getByRole('button', { name: /Start Chatting/i })).toBeVisible();
  await page.getByRole('button', { name: /Start Chatting/i }).click();
  await expect(page.getByRole('button', { name: /API status: Connected/i })).toBeVisible();
}

test.describe('Dhwani AI — Phase 4 E2E Suite (Mocked API)', () => {
  test('1. key entry connects and shows Connected in header + model selector in Settings', async ({ page }) => {
    await mockHealth(page);
    await mockValidGroqKey(page);
    await connectFakeKey(page);

    await expect(page.getByRole('button', { name: /API status: Connected/i })).toBeVisible();
    await page.getByRole('button', { name: 'Settings' }).click();
    await expect(page.getByLabel('Active Groq Model')).toHaveValue('llama-3.3-70b-versatile');

    // Memory-only by default: localStorage must NOT contain the key
    const stored = await page.evaluate(() => window.localStorage.getItem('dhwani_device_api_key'));
    expect(stored).toBeNull();
  });

  test('2. invalid API key shows friendly error without crashing', async ({ page }) => {
    await mockHealth(page);
    await page.route('**/api/groq/validate', async (route) => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({
          connected: false,
          code: 'INVALID_API_KEY',
          error: 'Invalid Groq API key. Please check your key in console.groq.com (starts with gsk_) and try again.',
        }),
      });
    });

    await page.goto('/');
    await page.getByLabel('Groq API Key').fill('gsk_invalid_0000000000');
    await page.getByRole('button', { name: 'Connect API' }).click();
    await expect(page.getByRole('alert')).toContainText(/Invalid Groq API key/i);
  });

  test('3. SSE streaming renders assistant response in Hinglish', async ({ page }) => {
    await mockHealth(page);
    await mockValidGroqKey(page);
    await page.route('**/api/chat', async (route) => {
      const sse = [
        'event: meta\ndata: {"language":"hinglish","model":"llama-3.3-70b-versatile"}\n\n',
        'event: token\ndata: {"content":"Main sun rahi hoon, "}\n\n',
        'event: token\ndata: {"content":"sunaiye! Kya baat hai?"}\n\n',
        'event: done\ndata: {"content":"Main sun rahi hoon, sunaiye! Kya baat hai?","emotion":"caring","language":"hinglish"}\n\n',
      ].join('');
      await route.fulfill({
        status: 200,
        contentType: 'text/event-stream; charset=utf-8',
        body: sse,
      });
    });

    await connectFakeKey(page);
    await page.getByLabel('Message text').fill('Aaj mood kharab hai');
    await page.getByRole('button', { name: 'Send message' }).click();
    await expect(page.getByRole('log')).toContainText('Main sun rahi hoon, sunaiye!');
  });

  test('4. stop button aborts an active streaming request cleanly', async ({ page }) => {
    await mockHealth(page);
    await mockValidGroqKey(page);
    await page.route('**/api/chat', async (route) => {
      // Keep request pending long enough for user to press Stop
      await new Promise((r) => setTimeout(r, 8000));
      await route.abort('aborted').catch(() => {});
    });

    await connectFakeKey(page);
    await page.getByLabel('Message text').fill('Write a very long story');
    await page.getByRole('button', { name: 'Send message' }).click();
    const stopBtn = page.getByRole('button', { name: 'Stop generating response' });
    await expect(stopBtn).toBeVisible();
    await stopBtn.click();
    await expect(page.getByRole('status').filter({ hasText: 'Generation stopped.' })).toBeVisible();
  });

  test('5. rate limit (429) shows friendly message', async ({ page }) => {
    await mockHealth(page);
    await mockValidGroqKey(page);
    await page.route('**/api/chat', async (route) => {
      await route.fulfill({
        status: 429,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 'RATE_LIMITED',
          error: 'Groq rate limit reached on your account. Please wait a moment and try again.',
        }),
      });
    });

    await connectFakeKey(page);
    await page.getByLabel('Message text').fill('Hello');
    await page.getByRole('button', { name: 'Send message' }).click();
    await expect(page.getByRole('log')).toContainText(/rate limit reached/i);
  });

  test('6. denied microphone disables Hands-Free and shows friendly error', async ({ page }) => {
    await page.addInitScript(() => {
      class MockSpeechRecognition {
        constructor() {
          this.continuous = false;
          this.interimResults = false;
          this.lang = 'hi-IN';
        }
        start() {
          setTimeout(() => {
            this.onerror?.({ error: 'not-allowed' });
            this.onend?.();
          }, 20);
        }
        stop() { this.onend?.(); }
        abort() { this.onend?.(); }
      }
      window.SpeechRecognition = MockSpeechRecognition;
    });

    await mockHealth(page);
    await mockValidGroqKey(page);
    await connectFakeKey(page);

    const autoBtn = page.getByRole('button', { name: 'Toggle hands-free voice mode' });
    await autoBtn.click();
    await expect(autoBtn).toHaveAttribute('aria-pressed', 'true');

    await page.getByRole('button', { name: 'Start voice input' }).click();
    await expect(page.getByRole('status').filter({ hasText: /Microphone permission was denied/i })).toBeVisible();
    await expect(autoBtn).toHaveAttribute('aria-pressed', 'false');
  });

  test('7. distress message displays real crisis help resources', async ({ page }) => {
    await mockHealth(page);
    await mockValidGroqKey(page);
    await page.route('**/api/chat', async (route) => {
      const text =
        "I'm really glad you spoke up. Please reach out for real help:\\n- **Tele-MANAS:** `14416`\\n- **International:** https://findahelpline.com/";
      const sse = [
        'event: meta\ndata: {"language":"english","model":"llama-3.3-70b-versatile","safety":"crisis_support"}\n\n',
        `event: token\ndata: ${JSON.stringify({ content: text.replace(/\\n/g, '\n') })}\n\n`,
        `event: done\ndata: ${JSON.stringify({ content: text.replace(/\\n/g, '\n'), emotion: 'caring', language: 'english', safety: 'crisis_support' })}\n\n`,
      ].join('');
      await route.fulfill({
        status: 200,
        contentType: 'text/event-stream; charset=utf-8',
        body: sse,
      });
    });

    await connectFakeKey(page);
    await page.getByLabel('Message text').fill('I want to hurt myself');
    await page.getByRole('button', { name: 'Send message' }).click();
    await expect(page.getByRole('log')).toContainText('14416');
    await expect(page.getByRole('log')).toContainText('findahelpline.com');
  });

  test('8. responsive layout sweep: 360px, 390px, 768px, 1440px in dark and light themes', async ({ page }) => {
    await mockHealth(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.waitForTimeout(250);
    await page.screenshot({ path: '../docs/screenshots/onboarding.png' });

    await page.getByRole('button', { name: 'Explore Dhwani AI First' }).click();
    // Wait for transient preview toast to auto-dismiss so screenshots show unobstructed chrome
    await expect(page.locator('.toast.show')).toHaveCount(0, { timeout: 6000 });

    const viewports = [
      { width: 360, height: 740 },
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1440, height: 900 },
    ];

    for (const theme of ['dark', 'light']) {
      if (theme === 'light') {
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.getByRole('button', { name: 'Switch to light theme' }).click();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
      }
      for (const vp of viewports) {
        await page.setViewportSize(vp);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        );
        expect(overflow, `Horizontal overflow at ${vp.width}x${vp.height} (${theme})`).toBeLessThanOrEqual(1);
      }

      if (theme === 'dark') {
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.waitForTimeout(250);
        await page.screenshot({ path: '../docs/screenshots/desktop-dark.png' });
        await page.setViewportSize({ width: 390, height: 844 });
        await page.waitForTimeout(250);
        await page.screenshot({ path: '../docs/screenshots/mobile-dark.png' });
      }
      if (theme === 'light') {
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.waitForTimeout(250);
        await page.screenshot({ path: '../docs/screenshots/desktop-light.png' });
        await page.setViewportSize({ width: 390, height: 844 });
        await page.waitForTimeout(250);
        await page.screenshot({ path: '../docs/screenshots/mobile-light.png' });
      }
    }
  });
});
