// @vitest-environment happy-dom
import { MantineProvider, RollingNumber as MRollingNumber } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay } from "@effect/ui/html/testing"
import { Story, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { createElement } from "react"
import {
  buildValue,
  getDigitParts,
  getRenderSlots,
  RollingNumber,
  RollingNumberState,
  RollingNumberStateMessage
} from "../src/components/RollingNumber.ts"
import { expectParity, m } from "./parity.ts"

// Mantine's helpers aren't exported from the package; they're read from its
// compiled source by path (a variable keeps TypeScript out of it).
const mantineHelper = (name: string): Promise<any> => {
  const path = `../node_modules/@mantine/core/esm/components/RollingNumber/${name}.mjs`
  return import(/* @vite-ignore */ path)
}

describe("RollingNumber parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["integer", { value: 1234 }],
    ["zero", { value: 0 }],
    ["negative", { value: -42 }],
    ["thousands (true)", { value: 1234567, thousandSeparator: true }],
    ["thousands (string) and decimals", { value: 1234567.891, thousandSeparator: " ", decimalSeparator: "," }],
    ["prefix and suffix", { value: 99.5, prefix: "$", suffix: " USD" }],
    ["decimal scale", { value: 3.14159, decimalScale: 2 }],
    ["decimal scale trims zeros", { value: 2.5, decimalScale: 3 }],
    ["fixed decimal scale", { value: 2.5, decimalScale: 3, fixedDecimalScale: true }],
    ["negative rounded to zero", { value: -0.001, decimalScale: 2 }],
    ["exponent", { value: 1e21 }],
    ["small exponent", { value: 1e-7 }],
    ["duration and timing", { animationDuration: 300, timingFunction: "linear", value: 7 }],
    ["no tabular numbers", { value: 5, tabularNumbers: false }],
    ["live region", { value: 5, withLiveRegion: true }],
    ["style props and styles api", {
      value: 12,
      mt: "md",
      className: "extra",
      style: { color: "red" },
      classNames: { digit: "d", char: "c", copyValue: "cv", digitColumn: "dc" },
      styles: { digitColumn: { color: "blue" }, root: { opacity: "0.5" } },
      prefix: "#"
    }],
    ["responsive style props", { value: 3, fz: { base: "sm", md: "xl" } }],
    ["unstyled", { value: 10, unstyled: true }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => RollingNumber(h, props as any), m(MRollingNumber, props)))
    it.effect(`${name}, keyed`, () =>
      expectParity((h) => RollingNumber(h, { ...(props as any), key: "k" }), m(MRollingNumber, props)))
  }
})

describe("RollingNumber helpers match Mantine's", () => {
  const values = [0, 7, 10, 1234, -1234, 0.5, 1.25, 1234567.891, -0.001, 1e21, 1e-7, 999.999, Infinity, NaN]
  const scales = [undefined, 0, 2, 4]
  it.effect("getDigitParts and buildValue", () =>
    Effect.promise(async () => {
      const { getDigitParts: mGetDigitParts } = await mantineHelper("get-digit-parts")
      const { buildValue: mBuildValue } = await mantineHelper("build-value")
      for (const value of values) {
        for (const decimalScale of scales) {
          for (const fixedDecimalScale of [false, true]) {
            const args = { value, decimalScale, fixedDecimalScale }
            assert.deepStrictEqual(getDigitParts(args), mGetDigitParts(args), JSON.stringify(args))
            for (const thousandSeparator of [undefined, true, "'"]) {
              const full = { ...args, thousandSeparator, prefix: "~", suffix: "%", decimalSeparator: "," }
              assert.strictEqual(buildValue(full), mBuildValue(full), JSON.stringify(full))
            }
          }
        }
      }
    }))
  it.effect("getRenderSlots", () =>
    Effect.promise(async () => {
      const { getDigitParts: mGetDigitParts } = await mantineHelper("get-digit-parts")
      const { getRenderSlots: mGetRenderSlots } = await mantineHelper("get-render-slots")
      for (const current of values) {
        for (const previous of [0, 5, 1234, -99999, 12.345]) {
          for (const thousandSeparator of [undefined, true, "."]) {
            const parts = (value: number) => mGetDigitParts({ value })
            const args = { current: parts(current), previous: parts(previous), prefix: "$", suffix: "k", thousandSeparator }
            assert.deepStrictEqual(getRenderSlots(args), mGetRenderSlots(args), JSON.stringify([current, previous]))
          }
        }
      }
    }))
})

describe("RollingNumberState", () => {
  it.effect("remembers the value before the current one", () =>
    Effect.gen(function*() {
      const S = RollingNumberState as unknown as Parameters<typeof Story.make>[0]
      const parts = (model: unknown, value: number) =>
        Story.parts(RollingNumberState as any, { model, props: { value } } as any) as unknown as {
          value: number
          previous: number
        }
      const s = yield* Story.make(S, { value: 5 })
      assert.deepStrictEqual(parts(s.model, 5), { value: 5, previous: 5 })
      // Before the Subscription reports, the previous value is the one last seen.
      assert.deepStrictEqual(parts(s.model, 12), { value: 12, previous: 5 })
      s.send(RollingNumberStateMessage.ChangedValue({ value: 12 }))
      assert.deepStrictEqual(s.model as unknown, { previous: 5, current: 12 })
      assert.deepStrictEqual(parts(s.model, 12), { value: 12, previous: 5 })
      // The first report, already the current value, changes nothing.
      s.send(RollingNumberStateMessage.ChangedValue({ value: 12 }))
      assert.deepStrictEqual(s.model as unknown, { previous: 5, current: 12 })
      s.send(RollingNumberStateMessage.ChangedValue({ value: 9 }))
      assert.deepStrictEqual(parts(s.model, 9), { value: 9, previous: 12 })
    }))
})

describe("RollingNumber without a key", () => {
  it.effect("two in one parent render their settled values", () =>
    expectParity(
      (h) => h.div(RollingNumber(h, { value: 12 }), RollingNumber(h, { value: 3.5 })),
      m("div", null, m(MRollingNumber, { value: 12 }), m(MRollingNumber, { value: 3.5 }))
    ))
})

const CounterMessage = UiSchema.TaggedEnum({ ClickedSet: { value: Schema.Number } })

const Counter = Html.component({
  name: "Counter",
  model: Schema.Number,
  message: CounterMessage
}).make({
  init: () => 98,
  update: (_, { value }) => value,
  view: (h, value) =>
    h.div(
      h.button.on("click", CounterMessage.ClickedSet({ value: 1002 })).children("Up"),
      h.button.on("click", CounterMessage.ClickedSet({ value: 7 })).children("Down"),
      RollingNumber(h, { key: "count", value, thousandSeparator: true })
    )
})

interface Column {
  readonly top: string | undefined
  readonly from: string | undefined
  readonly to: string | undefined
  readonly direction: string | undefined
  readonly empty: boolean
}

const styleOf = (style: string | null | undefined): Record<string, string> =>
  Object.fromEntries(
    (style ?? "").split(";").map((d) => d.split(":").map((x) => x.trim())).filter(([k]) => k).map(([k, ...v]) => [k, v.join(":")])
  )

/** The digit columns of the port's tree on the TestHost. */
const portColumns = (node: TestHost.TestNode): Array<Column> => {
  if (node._tag !== "Element") return []
  if ((node.attrs.class ?? "").split(" ").includes("m_b301d46e")) {
    const column = node.children.find((c): c is TestHost.TestElement => c._tag === "Element")!
    const style = styleOf(column.attrs.style)
    return [{
      top: style.top,
      from: style["--rn-roll-from"],
      to: style["--rn-roll-to"],
      direction: column.attrs["data-direction"],
      empty: node.attrs["data-empty"] !== undefined
    }]
  }
  return node.children.flatMap(portColumns)
}

/** The digit columns Mantine renders for `value` after `previous`, through React's own rerender. */
const mantineColumns = async (previous: number, value: number): Promise<Array<Column>> => {
  const { createRoot } = await import("react-dom/client")
  const { flushSync } = await import("react-dom")
  const container = document.createElement("div")
  const root = createRoot(container)
  const render = (v: number) =>
    flushSync(() =>
      root.render(
        createElement(MantineProvider, { withCssVariables: false, withGlobalClasses: false } as any,
          createElement(MRollingNumber, { value: v, thousandSeparator: true }))
      )
    )
  render(previous)
  await new Promise((resolve) => setTimeout(resolve, 0))
  render(value)
  const out = Array.from(container.querySelectorAll(".m_b301d46e")).map((digit): Column => {
    const column = digit.firstElementChild!
    const style = styleOf(column.getAttribute("style"))
    return {
      top: style.top,
      from: style["--rn-roll-from"],
      to: style["--rn-roll-to"],
      direction: column.getAttribute("data-direction") ?? undefined,
      empty: digit.hasAttribute("data-empty")
    }
  })
  root.unmount()
  return out
}

describe("RollingNumber in a running app", () => {
  it.layer(TestHost.layer())("Play", (it) => {
    it.effect("a new value rolls each column from its previous digit, as Mantine's", () =>
      Effect.gen(function*() {
        const play = yield* HtmlPlay.make(Counter, {})
        yield* play.expect(HtmlLocator.role("img", { name: "98" })).toExist()
        yield* play.click(HtmlLocator.role("button", { name: "Up" }))
        yield* play.expect(HtmlLocator.role("img", { name: "1,002" })).toExist()
        const up = portColumns(play.root.container)
        assert.deepStrictEqual(up, yield* Effect.promise(() => mantineColumns(98, 1002)))
        // 98 → 1002: the tens' 9 → 0 rolls on through 10, as an odometer.
        assert.deepStrictEqual(up.map((c) => c.to), ["translateY(0em)", "translateY(0em)", "translateY(-10em)", "translateY(0em)"])
        yield* play.click(HtmlLocator.role("button", { name: "Down" }))
        yield* play.expect(HtmlLocator.role("img", { name: "7" })).toExist()
        const down = portColumns(play.root.container)
        assert.deepStrictEqual(down, yield* Effect.promise(() => mantineColumns(1002, 7)))
        assert.deepStrictEqual(down.map((c) => c.empty), [true, true, true, false])
        assert.deepStrictEqual(down.map((c) => c.direction), ["down", "up", "up", "up"])
      }))
  })
})

