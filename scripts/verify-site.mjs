import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const out = path.join(process.cwd(), "tmp-verify");
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
const notes = [];

async function shot(name) {
  await page.screenshot({ path: path.join(out, `${name}.png`), fullPage: true });
}

await page.goto("http://localhost:3000/", { waitUntil: "networkidle" });
await page.getByRole("button", { name: "Skip intro" }).click();
await page.getByRole("heading", { name: "Hawaiʻi Island" }).waitFor();
await shot("01-hero");
notes.push(`hero title: ${await page.locator("h1").first().textContent()}`);

await page.getByRole("link", { name: "Open the calendar" }).click();
await page.waitForURL("**/dates");
await page.getByRole("heading", { name: "Availability", exact: true }).waitFor();
await page.getByText("Live").waitFor({ timeout: 10000 });
await page.locator(".people b").filter({ hasText: /^[1-9]/ }).waitFor({ timeout: 10000 });
await shot("02-calendar");
notes.push(`people: ${await page.locator(".people").innerText()}`);
notes.push(`month: ${await page.locator(".cal-toolbar h2").innerText()}`);

await page.locator(".month-tabs").getByRole("button", { name: "April", exact: true }).click();
await page.getByRole("heading", { name: "April 2027" }).waitFor();
notes.push("april tab works");
notes.push(`april 1 label: ${await page.locator('[data-date="2027-04-01"]').getAttribute("aria-label")}`);

await page.locator(".month-tabs").getByRole("button", { name: "March", exact: true }).click();
const day = page.locator('[data-date="2027-03-12"]');
await day.click();
await page.getByRole("heading", { name: "Friday, March 12" }).waitFor();
await page.locator("#name").fill("Verify");
await page.getByRole("button", { name: /Save availability|Update availability/ }).click();
await page.getByText("Saved. Everyone can see your update.").waitFor();
await shot("03-saved");
notes.push("saved a March 12 response");

await page.getByRole("button", { name: "Multi-select" }).click();
await page.locator('[data-date="2027-03-13"]').click();
await page.locator('[data-date="2027-03-14"]').click();
await page.getByText("dates selected").first().waitFor();
await shot("04-multiselect");
notes.push(`selection: ${await page.locator(".selectioncount").innerText()}`);

const start = page.locator('[data-date="2027-03-20"]');
const end = page.locator('[data-date="2027-03-22"]');
const startBox = await start.boundingBox();
const endBox = await end.boundingBox();
if (startBox && endBox) {
  await page.mouse.move(startBox.x + 10, startBox.y + 10);
  await page.mouse.down();
  await page.mouse.move(endBox.x + 10, endBox.y + 10, { steps: 8 });
  await page.mouse.up();
}
await shot("05-drag");
notes.push(`after drag: ${await page.locator(".selectioncount").innerText()}`);

await page.goto("http://localhost:3000/activities", { waitUntil: "networkidle" });
await page.getByRole("heading", { name: "Draft loop" }).waitFor();
await shot("06-activities");
notes.push(`activities cards: ${await page.locator("[data-activity-id]").count()}`);

await page.goto("http://localhost:3000/places", { waitUntil: "networkidle" });
await page.getByRole("heading", { name: "Where the light is" }).waitFor();
await shot("07-places");
notes.push(`places cards: ${await page.locator("[data-location-id]").count()}`);

await page.goto("http://localhost:3000/flights", { waitUntil: "networkidle" });
await page.getByRole("heading", { name: "Getting to KOA" }).waitFor();
await shot("08-flights");
notes.push(`flight cards: ${await page.locator("[data-flight-id]").count()}`);

await page.setViewportSize({ width: 390, height: 844 });
await page.goto("http://localhost:3000/", { waitUntil: "networkidle" });
await shot("09-hero-mobile");
await page.goto("http://localhost:3000/dates", { waitUntil: "networkidle" });
await page.getByText("Live").waitFor({ timeout: 10000 });
await shot("10-calendar-mobile");

fs.writeFileSync(path.join(out, "notes.txt"), notes.join("\n"));
console.log(notes.join("\n"));
await browser.close();
