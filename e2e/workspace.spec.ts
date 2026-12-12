import { expect, test, type Page } from "@playwright/test";
import { insertProblem, makeUser, signUpVerified } from "./support/helpers";
import { listSubjects } from "./support/mailpit";

test.setTimeout(180_000);

const run = `ws${Date.now().toString(36)}`;
const TITLE = `Flaky gRPC deadline errors under load ${run}`;

const panel = (page: Page) => page.getByRole("region", { name: "Participation" });
const tab = (page: Page, name: string) => page.getByRole("tab", { name: new RegExp(`^${name}`) });

test("workspace: participation, discussion, clarifications, activity", async ({ browser }) => {
  const ctx = async () => (await browser.newContext()).newPage();
  const [creator, alice, bob, anon] = await Promise.all([ctx(), ctx(), ctx(), ctx()]);
  const creatorUser = makeUser("owner", "Olivia Owner");
  const aliceUser = makeUser("alice", "Alice Solver");
  const bobUser = makeUser("bob", "Bob Builder");
  let url = "";

  await test.step("fixtures", async () => {
    await signUpVerified(creator, creatorUser);
    await signUpVerified(alice, aliceUser);
    await signUpVerified(bob, bobUser);
    const id = await insertProblem({ creatorEmail: creatorUser.email, title: TITLE, domain: "software-engineering", type: "bug-error", tech: ["go"] });
    url = `/problems/${id}`;
  });

  await test.step("signed-out visitors can read but are asked to sign in", async () => {
    await anon.goto(url);
    await expect(panel(anon)).toContainText("0 people working");
    await expect(panel(anon).getByRole("link", { name: "Sign in to participate" })).toBeVisible();
    await tab(anon, "Discussion").click();
    await expect(anon).toHaveURL(/\?tab=discussion$/);
    await expect(anon.getByText("to ask a question or join the discussion")).toBeVisible();
  });

  await test.step("I'm interested, then start working with an ETA and a private plan", async () => {
    await alice.goto(url);
    await panel(alice).getByRole("button", { name: "I’m interested" }).click();
    await expect(panel(alice)).toContainText("1 interested");
    await expect(panel(alice).getByRole("button", { name: /Unfollow/ })).toBeVisible();

    await panel(alice).getByRole("button", { name: "Start working" }).click();
    const eta = new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10);
    await alice.locator("#eta").fill(eta);
    await alice.locator("#planNote").fill("Reproduce with ghz, then tune keepalive and the server's MaxConcurrentStreams.");
    await panel(alice).getByRole("button", { name: "Start working" }).last().click();
    await expect(panel(alice)).toContainText("1 person working");
    await expect(panel(alice)).toContainText("You’re working on this.");
    await expect(alice.getByText("In progress").first()).toBeVisible(); // OPEN → IN_PROGRESS (E.1)

    await bob.goto(url);
    await panel(bob).getByRole("button", { name: "Start working" }).click();
    await panel(bob).getByRole("button", { name: "Start working" }).last().click();
    await expect(panel(bob)).toContainText("2 people working"); // non-exclusive
  });

  await test.step("plans are visible to the creator only", async () => {
    await creator.goto(url);
    await expect(panel(creator)).toContainText("You created this problem.");
    await expect(creator.getByText(/Plan: Reproduce with ghz/)).toBeVisible();
    await bob.reload();
    await expect(bob.getByRole("link", { name: "Alice Solver" }).first()).toBeVisible();
    await expect(bob.getByText(/Reproduce with ghz/)).toHaveCount(0);
  });

  await test.step("questions, replies, mentions and safe rendering", async () => {
    await alice.goto(`${url}?tab=discussion`);
    await alice.getByRole("textbox", { name: "Your comment" }).fill(
      `Which Go version and grpc-go release, @${creatorUser.username}? <img src=x onerror=alert(1)>`,
    );
    await alice.getByRole("button", { name: "Post" }).click();
    const question = alice.locator("article", { hasText: "Which Go version" });
    await expect(question).toBeVisible();
    await expect(question.getByText("Question", { exact: true })).toBeVisible();
    await expect(question.getByRole("link", { name: `@${creatorUser.username}` })).toHaveAttribute("href", `/u/${creatorUser.username}`);
    await expect(alice.locator("article img")).toHaveCount(0);

    await creator.goto(`${url}?tab=discussion`);
    await creator.locator("article", { hasText: "Which Go version" }).getByRole("button", { name: "Reply" }).click();
    await creator.getByRole("textbox", { name: "Your reply" }).fill("Go 1.23 and grpc-go 1.67; the deadline is 2 s on every call.");
    await creator.getByRole("button", { name: "Reply", exact: true }).last().click();
    const answer = creator.locator("article", { hasText: "grpc-go 1.67" });
    await expect(answer).toBeVisible();
    await expect(answer.getByText("Creator", { exact: true })).toBeVisible();
  });

  await test.step("pinning a clarification changes the requirements and notifies followers", async () => {
    await creator.locator("article", { hasText: "grpc-go 1.67" }).getByRole("button", { name: /Pin as clarification/ }).click();
    await expect(creator.locator("article", { hasText: "grpc-go 1.67" }).getByText(/Clarification · revision 2/)).toBeVisible();

    await tab(creator, "Overview").click();
    await expect(creator.getByRole("heading", { name: "Clarifications" })).toBeVisible();
    await expect(creator.getByText("Go 1.23 and grpc-go 1.67").first()).toBeVisible();

    await expect.poll(async () => (await listSubjects(aliceUser.email)).some((s) => s.startsWith("Requirements updated"))).toBe(true);
    await expect.poll(async () => (await listSubjects(bobUser.email)).some((s) => s.startsWith("Requirements updated"))).toBe(true);
    expect((await listSubjects(creatorUser.email)).some((s) => s.startsWith("Requirements updated"))).toBe(false);

    await alice.reload();
    await expect(panel(alice)).toContainText("The requirements changed since you started");
  });

  await test.step("own comments can be edited and deleted; pinned ones are locked", async () => {
    await alice.goto(`${url}?tab=discussion`);
    const question = alice.locator("article", { hasText: "Which Go version" });
    await question.getByRole("button", { name: "Edit" }).click();
    await alice.getByRole("textbox", { name: "Edit comment" }).fill("Which Go version and grpc-go release do you run?");
    await alice.getByRole("button", { name: "Save", exact: true }).click();
    await expect(alice.locator("article", { hasText: "do you run?" }).getByText("(edited)")).toBeVisible();

    await alice.getByRole("textbox", { name: "Your comment" }).fill("Typo, ignore this.");
    await alice.getByRole("button", { name: "Post" }).click();
    const discussion = alice.getByRole("list", { name: "Discussion" });
    await expect(discussion.getByText("Typo, ignore this.")).toBeVisible();
    alice.once("dialog", (d) => d.accept());
    await discussion.locator("article", { hasText: "Typo, ignore this." }).getByRole("button", { name: "Delete" }).click();
    // Gone from the discussion and from the public timeline excerpt.
    await expect(alice.getByText("Typo, ignore this.")).toHaveCount(0);

    await creator.goto(`${url}?tab=discussion`);
    await expect(creator.locator("article", { hasText: "grpc-go 1.67" }).getByRole("button", { name: "Edit" })).toHaveCount(0);
  });

  await test.step("leaving: stop working returns the problem to Open when nobody works", async () => {
    await alice.goto(url);
    await panel(alice).getByRole("button", { name: "Stop working" }).click();
    await expect(panel(alice)).toContainText("1 person working");
    await bob.goto(url);
    await panel(bob).getByRole("button", { name: "Stop working" }).click();
    await expect(panel(bob)).toContainText("0 people working");
    await expect(bob.getByText("Open", { exact: true }).first()).toBeVisible();
  });

  await test.step("unpinning is a new revision too", async () => {
    await creator.goto(`${url}?tab=discussion`);
    await creator.locator("article", { hasText: "grpc-go 1.67" }).getByRole("button", { name: /Unpin/ }).click();
    await expect(creator.locator("article", { hasText: "grpc-go 1.67" }).getByRole("button", { name: /Pin as clarification/ })).toBeVisible();
    await tab(creator, "Overview").click();
    await expect(creator.getByRole("heading", { name: "Clarifications" })).toHaveCount(0);
  });

  await test.step("activity timeline and card counters", async () => {
    await anon.goto(`${url}?tab=activity`);
    const timeline = anon.getByRole("list", { name: "Activity" });
    await expect(timeline).toContainText("Alice Solver started working on it");
    await expect(timeline).toContainText("Bob Builder stopped working on it");
    await expect(timeline).toContainText("Olivia Owner pinned a clarification (revision 2)");
    await expect(timeline).toContainText("Olivia Owner unpinned a clarification (revision 3)");
    await expect(timeline).toContainText(/Alice Solver started a discussion: “Which Go version/);

    await anon.goto(`/explore?q=${run}`);
    const card = anon.locator("article", { hasText: TITLE });
    // Alice and Bob still follow as interested (2); 2 comments remain (question + reply).
    await expect(card.getByTitle("Participants")).toContainText("2");
    await expect(card.getByTitle("Comments")).toContainText("2");
  });
});
