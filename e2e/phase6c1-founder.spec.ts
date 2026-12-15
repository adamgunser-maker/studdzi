import { test, expect } from "@playwright/test";

const demoPassword = "Studdzi-Synthetic-Demo-2026!";

test("founder tools reject anonymous access", async ({ request }) => {
  expect((await request.get("/api/founder-demo/sample-booklet")).status()).toBe(401);
  expect((await request.post("/api/founder-demo/reset-student", { data: {} })).status()).toBe(401);
});

test("guardian cannot reset a student or use the founder voice route", async ({ request }) => {
  expect((await request.post("/api/auth/signin", {
    data: { email: "claire.guardian@studdzi.demo", password: demoPassword },
  })).ok()).toBeTruthy();
  expect((await request.post("/api/founder-demo/reset-student", {
    data: { studentEmail: "maya.synthetic@studdzi.demo" },
  })).status()).toBe(403);
  expect((await request.post("/api/voice/turn", {
    data: { utterance: "hello", requestedLiveVoice: false },
  })).status()).toBe(403);
});

for (const subject of ["mathematics", "english"]) {
  test(`founder ${subject} mock turn persists real relay evidence and resumes`, async ({ page }) => {
    const login = await page.request.post("/api/auth/signin", {
      data: { email: "maya.synthetic@studdzi.demo", password: demoPassword },
    });
    expect(login.ok()).toBeTruthy();
    const { session } = await login.json();
    const profileResponse = await page.request.get(`/api/students/${session.studentProfileId}`);
    const { profile } = await profileResponse.json();
    const selectedSubject = profile.subjects.find((s: { name: string }) =>
      s.name.toLowerCase().includes(subject === "english" ? "english" : "math"));
    expect(selectedSubject).toBeTruthy();
    const booklet = await page.request.get(`/api/founder-demo/sample-booklet?subject=${subject === "english" ? "english" : "maths"}`);
    expect(booklet.ok()).toBeTruthy();
    expect(await booklet.text()).toContain("FICTIONAL");
    const result = await page.request.post("/api/voice/turn", {
      data: {
        utterance: subject === "english"
          ? "'People laughing in the sun' makes the beach feel warm and welcoming."
          : "3 ÷ 8 = 0.375, then 0.375 × 100 = 37.5%",
        questionId: subject === "english" ? "english-lost-photograph" : "maths-3-8-decimal-pct",
        subject,
        subjectId: selectedSubject.id,
        objectiveId: selectedSubject.objectives[0].id,
        requestedLiveVoice: false,
      },
    });
    expect(result.ok(), await result.text()).toBeTruthy();
    const turn = await result.json();
    expect(turn.isSimulated).toBe(true);
    expect(turn.orchestration.connectedToVault1Relay).toBe(true);
    expect(turn.orchestration.selectedStrategy).toBeTruthy();
    expect(turn.orchestration.resultingLearningState).toBeTruthy();
    await page.goto(`/study?subject=${subject}`);
    await page.getByRole("button", { name: subject === "english" ? "Discuss with my tutor" : "Talk to my tutor", exact: true }).click();
    await expect(page.getByText(/Resumed saved learning relay/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Speak to Coral", exact: true })).toBeVisible();
  });
}
