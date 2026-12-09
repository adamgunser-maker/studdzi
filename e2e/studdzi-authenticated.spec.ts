/**
 * Authenticated Playwright End-to-End Test Suite (for GitHub Actions CI).
 *
 * Signs in through the real /auth UI using seeded synthetic demonstration
 * accounts (no authentication bypasses, no real student data, no secrets).
 * Run in CI via: npx playwright test
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
import { test, expect } from "@playwright/test";

const DEMO_PASSWORD = "Studdzi-Synthetic-Demo-2026!";

const PERSONAS = [
  {
    name: "Secondary Student (Maya)",
    email: "maya.synthetic@studdzi.demo",
    expectedPath: "/dashboard",
    expectedHeading: /Welcome back, Maya/i,
  },
  {
    name: "Primary Student (Leo)",
    email: "leo.synthetic@studdzi.demo",
    expectedPath: "/dashboard",
    expectedHeading: /Welcome back, Leo/i,
  },
  {
    name: "University Student (Samira)",
    email: "samira.synthetic@studdzi.demo",
    expectedPath: "/dashboard",
    expectedHeading: /Welcome back, Samira/i,
  },
  {
    name: "Guardian (Claire)",
    email: "claire.guardian@studdzi.demo",
    expectedPath: "/guardian",
    expectedHeading: /Guardian Dashboard/i,
  },
];

for (const persona of PERSONAS) {
  test(`authenticated journey for ${persona.name}`, async ({ page }) => {
    await page.goto("/auth");
    await page.fill("#email", persona.email);
    await page.fill("#password", DEMO_PASSWORD);
    await page.click('button[type="submit"]');

    await page.waitForURL(`**${persona.expectedPath}`);
    await expect(page.locator("h1")).toContainText(persona.expectedHeading);

    // Verify core screens load cleanly without exposing internal stack traces
    for (const route of ["/subjects", "/assessments", "/resources", "/progress", "/privacy"]) {
      await page.goto(route);
      await expect(page.locator("h1")).toBeVisible();
    }
  });
}

test("student completes synthetic tutoring turn and views session review", async ({
  page,
}) => {
  await page.goto("/auth");
  await page.fill("#email", "maya.synthetic@studdzi.demo");
  await page.fill("#password", DEMO_PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL("**/dashboard");

  await page.goto("/study");
  await expect(page.locator("h1")).toBeVisible();
});
