/**
 * Authenticated Playwright End-to-End Test Suite (for GitHub Actions CI).
 *
 * Signs in through the real /auth UI using seeded synthetic demonstration
 * accounts (no authentication bypasses, no real student data, no secrets).
 * Covers desktop, tablet, and mobile viewports plus Phase 6B Founder Demo RBAC.
 */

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

    for (const route of ["/subjects", "/assessments", "/resources", "/progress", "/privacy"]) {
      await page.goto(route);
      await expect(page.locator("h1")).toBeVisible();
    }
  });
}

test("student completes synthetic tutoring turn and views interactive Maths & English studios", async ({
  page,
}) => {
  await page.goto("/auth");
  await page.fill("#email", "maya.synthetic@studdzi.demo");
  await page.fill("#password", DEMO_PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL("**/dashboard");

  await page.goto("/study?subject=mathematics");
  await expect(page.locator("h1")).toContainText(/Mathematics Tutor Session/i);

  await page.goto("/study?subject=english");
  await expect(page.locator("h1")).toContainText(/English Tutor Session/i);

  // Student must be blocked from ADMIN-only Founder Design Review
  await page.goto("/founder-demo");
  await expect(page.locator("h1")).toContainText(/Administrator Access Required/i);
});

test("admin accesses private Founder Design Review across desktop, tablet, and mobile viewports", async ({
  page,
}) => {
  await page.goto("/auth");
  await page.fill("#email", "admin.synthetic@studdzi.demo");
  await page.fill("#password", DEMO_PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL((url) => !url.pathname.startsWith("/auth"));

  for (const vp of [
    { width: 1280, height: 800 },
    { width: 834, height: 1112 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(vp);
    await page.goto("/founder-demo");
    await expect(page.locator("h1")).toContainText(/Founder Design Review/i);
    // Verify no horizontal overflow on responsive viewports
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2
    );
    expect(hasOverflow).toBe(false);
  }
});
