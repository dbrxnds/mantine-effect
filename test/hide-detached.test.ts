// Mantine's Popover `hideDetached` (on by default) also covers the dropdowns
// built on Popover: Combobox (Select, Autocomplete, MultiSelect…) and Menu. The
// positioner carries `data-mantine-hide-detached`, which port.css pairs with the
// kit's `data-anchor-hidden` to hide a dropdown whose target scrolled away.
import { Html, HtmlServer } from "@effect/ui/html"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { Menu, MenuDropdown, MenuItem, MenuTarget, Select } from "../src/index.ts"

const render = (view: (h: Html.H<never>) => any) =>
  HtmlServer.renderToHtml(
    Html.component({ name: "Host", model: Schema.Struct({}), message: Schema.Never }).make({
      init: () => ({}),
      update: ($) => $.model,
      view: (h) => view(h as Html.H<never>)
    }),
    {}
  )

const hidesDetached = (html: string) => html.includes("data-mantine-hide-detached=\"true\"")

const select = (h: Html.H<never>, hideDetached?: boolean) =>
  Select(h, {
    data: ["React", "Vue"],
    value: null,
    dropdownOpened: true,
    ...(hideDetached === undefined ? {} : { comboboxProps: { hideDetached } })
  })

const menu = (h: Html.H<never>, hideDetached?: boolean) =>
  Menu(h, {
    opened: true,
    items: [{ value: "settings", label: "Settings" }],
    ...(hideDetached === undefined ? {} : { hideDetached }),
    children: (menu) => [
      MenuTarget(menu, h.button.attr("type", "button").children("Open")),
      MenuDropdown(menu).children(MenuItem(menu, { value: "settings" }).children("Settings"))
    ]
  })

describe("hideDetached", () => {
  it.effect("is on by default for a Combobox dropdown, and comboboxProps turns it off", () =>
    Effect.gen(function*() {
      const on = yield* render((h) => select(h))
      assert.deepStrictEqual(on.failures, [])
      assert.isTrue(hidesDetached(on.html))
      const off = yield* render((h) => select(h, false))
      assert.isFalse(hidesDetached(off.html))
    }))

  it.effect("is on by default for a Menu dropdown, and hideDetached turns it off", () =>
    Effect.gen(function*() {
      const on = yield* render((h) => menu(h))
      assert.deepStrictEqual(on.failures, [])
      assert.isTrue(hidesDetached(on.html))
      const off = yield* render((h) => menu(h, false))
      assert.isFalse(hidesDetached(off.html))
    }))
})
