import { Html, HtmlServer } from "@effect/ui/html"
import { Story } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { MantineProvider, MantineProviderMessage, MantineStyles } from "../src/MantineProvider.ts"

// `Story.make` is typed for components with a view; a headless owner runs the
// same init/update/subscriptions, so the story drives it through a cast.
const Provider = MantineProvider as unknown as Parameters<typeof Story.make>[0]

describe("MantineProvider", () => {
  it.effect("toggles from the computed scheme, and follows the system in auto", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(Provider, { defaultColorScheme: "auto" })
      assert.deepStrictEqual(s.subscriptions, ["@effect/ui/html/mediaQuery:\"(prefers-color-scheme: dark)\""])
      s.send(MantineProviderMessage.ChangedSystemColorScheme({ dark: true }))
      // In auto with a dark system, a toggle picks light explicitly.
      s.send(MantineProviderMessage.RequestedColorSchemeToggle())
      assert.strictEqual((s.model as { colorScheme: unknown }).colorScheme, "light")
      // An explicit scheme stops listening to the system.
      assert.deepStrictEqual(s.subscriptions, [])
      s.send(MantineProviderMessage.RequestedColorSchemeClear())
      assert.strictEqual((s.model as { colorScheme: unknown }).colorScheme, null)
    }))

  it.effect("ignores requests while a scheme is forced", () =>
    Effect.gen(function*() {
      const s = yield* Story.make(Provider, { forceColorScheme: "dark" })
      s.send(MantineProviderMessage.RequestedColorScheme({ colorScheme: "light" }))
        .send(MantineProviderMessage.RequestedColorSchemeToggle())
      assert.strictEqual((s.model as { colorScheme: unknown }).colorScheme, null)
    }))

  it.effect("sets data-mantine-color-scheme on <html> in server HTML, and writes theme CSS", () =>
    Effect.gen(function*() {
      const Page = Html.component({ name: "Page", model: Schema.Struct({}), message: Schema.Never }).make({
        init: () => ({}),
        update: ($) => $.model,
        view: (h) =>
          MantineProvider(h, {
            props: { defaultColorScheme: "dark" },
            view: (mantine) => h.main(MantineStyles(h, ":root{--x: 1;}"), `scheme: ${mantine.computedColorScheme}`)
          })
      })
      const rendered = yield* HtmlServer.renderToHtml(Page, {})
      assert.include(rendered.htmlAttributes, "data-mantine-color-scheme=\"dark\"")
      assert.include(rendered.html, "<style data-mantine-styles=\"true\">:root{--x: 1;}</style>")
      assert.include(rendered.html, "scheme: dark")
    }))
})
