// @vitest-environment happy-dom
// The demo app: it server-renders with every component and nothing fails,
// and it runs on the test host: scheme toggle, a toast, the modal, tabs.
import { HtmlServer } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect } from "effect"
import { App } from "../demo/src/App.ts"

describe("demo", () => {
  it.effect("server-renders the kitchen sink", () =>
    Effect.gen(function*() {
      const rendered = yield* HtmlServer.renderToHtml(App, {})
      assert.deepStrictEqual(rendered.failures, [])
      assert.include(rendered.htmlAttributes, "data-mantine-color-scheme=\"light\"")
      for (
        const text of [
          "mantine-Button-root",
          "mantine-Tabs-tab",
          "mantine-Accordion-control",
          "mantine-Pagination-control",
          "mantine-Stepper-step",
          "mantine-Table-table",
          "mantine-SegmentedControl-root",
          "mantine-Slider-root",
          "--mantine-color-violet-filled"
        ]
      ) assert.include(rendered.html, text)
    }))

  it.layer(TestHost.layer(), { buildPerTest: true })("as a Play", (it) => {
    it.effect("toggles the scheme, saves with a toast, opens the modal and switches tabs", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(App, {})
        // Light shows the moon; the toggle asks MantineProvider for dark, and the
        // Showcase, which reads the provider, draws the sun.
        yield* play.expect(Locator.attr("d", /^M21 12\.79/)).toExist()
        yield* play.click(HtmlLocator.role("button", { name: "Toggle color scheme" }))
        yield* play.expect(Locator.attr("d", /^M12 4V2/)).toExist()
        yield* play.click(Locator.text("Save profile"))
        yield* play.expect(Locator.className("mantine-Notification-title")).toHaveText("Profile saved")
        yield* play.click(Locator.text("Open modal"))
        yield* play.expect(HtmlLocator.role("dialog", { name: "Edit profile" })).toExist()
        yield* play.click(HtmlLocator.role("button", { name: "Done" }))
        yield* play.expect(HtmlLocator.role("dialog", { name: "Edit profile" })).toBeAbsent()
        yield* play.click(HtmlLocator.role("tab", { name: "Activity" }))
        yield* play.expect(Locator.text("Ported Button")).toExist()
        yield* play.click(Locator.inside(Locator.className("mantine-Pagination-root"), Locator.text("5")))
        yield* play.expect(Locator.text("Page 5 of 12")).toExist()
      }))
  })
})
