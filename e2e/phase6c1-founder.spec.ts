import { test, expect } from "@playwright/test";

const demoPassword = "Studdzi-Synthetic-Demo-2026!";

test("founder tools reject anonymous access", async ({ request }) => {
  expect((await request.get("/api/founder-demo/sample-booklet")).status()).toBe(401);
  expect((await request.post("/api/founder-demo/reset-student", { data: {} })).status()).toBe(401);
  expect((await request.get("/api/conversations")).status()).toBe(401);
});

test("guardian accesses parent portal management links and cannot reset students", async ({ page }) => {
  expect((await page.request.post("/api/auth/signin", {
    data: { email: "claire.guardian@studdzi.demo", password: demoPassword },
  })).ok()).toBeTruthy();
  expect((await page.request.post("/api/founder-demo/reset-student", {
    data: { studentEmail: "maya.synthetic@studdzi.demo" },
  })).status()).toBe(403);
  await page.goto("/guardian");
  await expect(page.getByText(/Parent Educational Management/i)).toBeVisible();
  await expect(page.getByRole("link", { name: /Uploaded resources & study plans/i })).toBeVisible();
});

for (const subject of ["mathematics", "english"] as const) {
  test(`Phase 6C.2 ${subject} continuous conversation persists across reload and progresses automatically`, async ({ page }) => {
    const login = await page.request.post("/api/auth/signin", {
      data: { email: "maya.synthetic@studdzi.demo", password: demoPassword },
    });
    expect(login.ok()).toBeTruthy();

    // Create a homework conversation with a 2-question booklet via the real Vault 1 API
    const createRes = await page.request.post("/api/conversations", {
      data: {
        subjectKey: subject,
        homeworkTitle: subject === "english" ? "Lost Photograph Homework" : "Fractions Homework",
        attachmentName: subject === "english" ? "english-booklet.txt" : "maths-booklet.txt",
        attachmentTextContent:
          subject === "english"
            ? "Question 1: How does the writer make the beach in 'The Lost Photograph' feel special?\nQuestion 2: What does the word 'dunes' mean in the passage?"
            : "1. Write 3/8 as a decimal and as a percentage, showing your division and × 100 steps.\n2. Work out 3/4 + 1/8 using a common denominator.",
      },
    });
    expect(createRes.status()).toBe(201);
    const { conversation } = await createRes.json();
    expect(conversation.id).toBeTruthy();

    // Send "yes" / readiness turn and verify autonomous progression to Question 2 from the uploaded booklet
    const turnRes = await page.request.post(`/api/conversations/${conversation.id}/messages`, {
      data: { content: "yes" },
    });
    expect(turnRes.ok(), await turnRes.text()).toBeTruthy();
    const turn = await turnRes.json();
    expect(turn.tutorMessage.content.length).toBeGreaterThan(20);
    expect(turn.tutorMessage.content).not.toMatch(/send me the next question/i);
    expect(turn.conversation.exerciseIndex).toBeGreaterThanOrEqual(1);

    // Open in browser, verify full history persists, reload, and confirm zero voice/strategy clutter
    await page.goto(`/study?subject=${subject}&conversationId=${conversation.id}`);
    await expect(page.getByText(turn.studentMessage.content)).toBeVisible();
    await page.reload();
    await expect(page.getByText(turn.studentMessage.content)).toBeVisible();
    await expect(page.getByRole("button", { name: /Speak to Coral/i })).toHaveCount(0);
  });
}
