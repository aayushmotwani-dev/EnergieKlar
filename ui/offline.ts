import { test as base, expect, type Page } from "@playwright/test";
export { expect, type Page };
// Windows WebKit's offline flag also blocks file: navigation. Deny network requests at the context instead.
export const test = base.extend({
  context: async ({ context }, use) => {
    await context.route(/^https?:/, (route) => route.abort());
    await use(context);
  },
});
