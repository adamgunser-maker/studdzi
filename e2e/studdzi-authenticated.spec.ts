/**
 * Authenticated Playwright End-to-End Test Suite (for GitHub Actions CI).
 *
 * Signs in through the real /auth UI using seeded synthetic demonstration
 * accounts (no authentication bypasses, no real student data, no secrets).
 * Covers desktop, tablet, and mobile viewports plus Phase 6B.2 marketing,
 * Student Home, Tutor/Maths/English workspaces, server-enforced progressive hints,
 * paper-first workings review, Turquoise Upload, Tomato Red Progress, and RBAC.
 */

import { test, expect } from "@playwright/test";

const DEMO_PASSWORD = "Studdzi-Synthetic-Demo-2026!";

const PERSONAS = [
  {
    name: "Secondary Student (Maya)",
    email: "maya.synthetic@studdzi.demo",
    expectedPath: "/dashboard",
    expectedHeading: /(Hello|Welcome back), Maya/i,
  },
  {
    name: "Primary Student (Leo)",
    email: "leo.synthetic@studdzi.demo",
    expectedPath: "/dashboard",
    expectedHeading: /(Hello|Welcome back), Leo/i,
  },
  {
    name: "University Student (Samira)",
    email: "samira.synthetic@studdzi.demo",
    expectedPath: "/dashboard",
    expectedHeading: /(Hello|Welcome back), Samira/i,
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

test("student verifies Phase 6B.2 responsive screens, progressive hint gating, and workings review", async ({
  page,
}) => {
  await page.goto("/auth");
  await page.fill("#email", "maya.synthetic@studdzi.demo");
  await page.fill("#password", DEMO_PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL("**/dashboard");

  // Verify Student Home across desktop, tablet, and mobile viewports
  for (const vp of [
    { width: 1280, height: 800 },
    { width: 834, height: 1112 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(vp);
    await expect(page.locator("h1")).toContainText(/Hello, Maya/i);
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2
    );
    expect(hasOverflow).toBe(false);
  }

  await page.setViewportSize({ width: 1280, height: 800 });

  // Maths Understand & Have a go + server-enforced progressive hint gating
  await page.goto("/study?subject=mathematics");
  await expect(page.locator("h1")).toContainText(/Understand\./i);
  await page.getByRole("button", { name: "Ask for a hint" }).click();
  await expect(page.getByRole("status")).toContainText(
    /Hint 1|show me what you've figured out/i
  );
  await page.getByRole("button", { name: "Ask for a hint" }).click();
  await expect(page.getByRole("status")).toContainText(
    /show me what you've figured out/i
  );

  // Switch to Have a go (paper-first)
  await page.getByRole("button", { name: /Have a go/i }).first().click();
  await expect(page.locator("h1")).toContainText(/Have a go\./i);
  await expect(page.getByRole("button", { name: /Photograph my workings/i })).toBeVisible();

  // English Read & explore + interactive passage highlighting
  await page.goto("/study?subject=english");
  await expect(page.locator("h1")).toContainText(/Read & explore\./i);
  await expect(page.getByText(/The Lost Photograph/i)).toBeVisible();

  // Turquoise Upload screen (two workflows)
  await page.goto("/resources");
  await expect(page.locator("h1")).toContainText(/Upload\./i);
  await expect(page.getByRole("button", { name: /Upload to learn/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /Upload my workings/i })).toBeVisible();

  // Tomato Red Progress screen (square approved-palette panels)
  await page.goto("/progress");
  await expect(page.locator("h1")).toContainText(/My progress\./i);
  await expect(page.getByText(/Look how far/i)).toBeVisible();
  await expect(page.getByRole("link", { name: /Check what I remember/i })).toBeVisible();

  // Reduced-motion toggle works cleanly
  await page.getByRole("button", { name: /Motion:/i }).click();
  const reducedAttr = await page.evaluate(
    () => document.documentElement.dataset.reducedMotion
  );
  expect(reducedAttr).toBe("true");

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
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2
    );
    expect(hasOverflow).toBe(false);
  }
});
