// The docs' configurator demos (Mantine's `type: 'configurator'`): every control
// must reach the preview and the printed code. For each control, the demo is
// rendered with the controls' initial values and again with that one control
// changed; the two previews must differ, and so must the two printed codes.
//
//   pnpm vitest run test/docs-configurators.test.ts -t "core/badge"
import { Html, HtmlServer } from "@effect/ui/html"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import * as fs from "node:fs"
import * as path from "node:path"
import { MantineProvider } from "../src/index.ts"
import type { Control, DemoModule } from "../site/src/doc/Demo.ts"

const demosDir = path.resolve(import.meta.dirname, "../site/demos")

const walk = (dir: string): Array<string> =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name)
    return entry.isDirectory() ? walk(file) : entry.name.endsWith(".ts") ? [file] : []
  })

const configurators = walk(demosDir).filter((file) => /export const configurator\b/.test(fs.readFileSync(file, "utf8")))

/**
 * Controls whose effect the server render can't show, checked in the browser
 * instead: positioning the kit does on the client, behaviour on hover or over
 * time, popups that start closed, an arrow position without `withArrow`, and
 * `autoContrast` over a dark color.
 */
const BROWSER_ONLY: Readonly<Record<string, ReadonlyArray<string>>> = {
  "core/menu/position-configurator": ["offset", "arrowPosition"],
  "core/popover/arrow": ["arrowOffset"],
  "core/popover/offset": ["offset"],
  "core/popover/offset-axis": ["mainAxis", "crossAxis"],
  "core/tooltip/arrow": ["arrowOffset"],
  "core/tooltip/offset": ["offset"],
  "core/tooltip/offset-axis": ["mainAxis", "crossAxis"],
  "core/tooltip/configurator": ["color"],
  "core/slider/configurator": ["showLabelOnHover"],
  "core/range-slider/configurator": ["showLabelOnHover"],
  "core/scroll-area/usage": ["scrollHideDelay"],
  "core/tour/overlay": ["withOverlay", "withOverlayInteraction", "closeOnOverlayClick", "closeOnEscape", "withCloseButton"],
  "core/toggle/configurator": ["autoContrast"],
  "core/toolbar/configurator": ["autoContrast"]
}

type Values = Record<string, string | number | boolean | null>

/** Another value the control can take, as a reader would pick in the controls panel. */
const changed = (control: Control): string | number | boolean => {
  switch (control.type) {
    case "boolean":
      return !control.initialValue
    case "color":
      return control.initialValue === "red" ? "teal" : "red"
    case "size":
      return control.initialValue === "xl" ? "xs" : "xl"
    case "select":
    case "segmented": {
      const values = control.data.map((item) => (typeof item === "string" ? item : item.value))
      return values.find((value) => value !== control.initialValue) ?? control.initialValue
    }
    case "string":
      return `${control.initialValue}Changed`
    case "number": {
      const step = control.step ?? 1
      const up = control.initialValue + step
      return control.max !== undefined && up > control.max ? control.initialValue - step : up
    }
  }
}

// The configurator's own rule (`site/src/doc/Demo.ts`): `null` values aren't passed on.
const propsOf = (values: Values) => Object.fromEntries(Object.entries(values).filter(([, value]) => value !== null))

const printed = (module: DemoModule, values: Values): string => {
  const { code, controls } = module.configurator!
  if (typeof code === "function") return code(values)
  return code.replaceAll(
    /\{\{(, )?props\}\}/g,
    controls
      .filter((control) => values[control.prop] !== control.libraryValue && values[control.prop] !== "")
      .map((control) => `${control.prop}: ${JSON.stringify(values[control.prop])}`)
      .join(", ")
  )
}

const render = (module: DemoModule, values: Values) =>
  HtmlServer.renderToHtml(
    Html.component({ name: "ConfiguratorHost", model: Schema.Struct({}), message: Schema.Never }).make({
      init: () => ({}),
      update: ($) => $.model,
      view: (h) =>
        MantineProvider(h, {
          props: { defaultColorScheme: "light" },
          view: () => h.div.children(module.configurator!.render(h as never, propsOf(values)) as never)
        })
    }),
    {}
  )

describe("docs configurators", () => {
  it("has configurators", () => {
    assert.isAbove(configurators.length, 0)
  })

  for (const file of configurators) {
    const name = path.relative(demosDir, file).replace(/\.ts$/, "")
    it.effect(`${name}: every control changes the preview and the code`, () =>
      Effect.gen(function*() {
        const module = (yield* Effect.promise(() => import(file))) as DemoModule
        const { controls } = module.configurator!
        const initial: Values = Object.fromEntries(controls.map((control) => [control.prop, control.initialValue]))
        const base = yield* render(module, initial)
        assert.deepStrictEqual(base.failures, [])
        const inert: Array<string> = []
        const unprinted: Array<string> = []
        for (const control of controls) {
          if (BROWSER_ONLY[name]?.includes(control.prop)) continue
          const value = changed(control)
          if (value === control.initialValue) continue
          const values = { ...initial, [control.prop]: value }
          const next = yield* render(module, values)
          assert.deepStrictEqual(next.failures, [], control.prop)
          if (next.html === base.html) inert.push(`${control.prop}: ${JSON.stringify(value)}`)
          if (value !== control.libraryValue && printed(module, values) === printed(module, initial)) {
            unprinted.push(`${control.prop}: ${JSON.stringify(value)}`)
          }
        }
        assert.deepStrictEqual(inert, [], "controls that don't change the preview")
        assert.deepStrictEqual(unprinted, [], "controls that don't change the code")
      }))
  }
})
