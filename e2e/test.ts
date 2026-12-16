import { test as base } from "@playwright/test";

export { expect, type Browser, type Page } from "@playwright/test";

/**
 * Closes every page a test opened. All tests share one browser, so without this their boards and phones stay
 * open and keep playing, until the last tests of a full run are too slow to finish.
 */
export const test = base.extend<{ closePages: void }>({
  closePages: [
    async ({ browser }, use) => {
      await use();
      await Promise.all(browser.contexts().map((c) => c.close()));
    },
    { auto: true },
  ],
});
