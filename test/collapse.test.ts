import { Collapse as MCollapse } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlPlay } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import type { ReactElement } from "react"
import { Collapse, type CollapseOptions, collapseStyle } from "../src/components/Collapse.ts"
import { m, type NormalNode, normalizeEffect, normalizeMantine, renderEffect, renderMantine } from "./parity.ts"

/**
 * Parity with what only the kit's Collapsible writes removed: `id`,
 * `data-open`/`data-closed`, `hidden`, and the `--collapsible-panel-*`
 * properties and `animation-name` in the style. On an open panel the port
 * also keeps `height: var(--collapsible-panel-height)`, `overflow: hidden`
 * and a `height` transition (see Collapse.ts); those are removed too, so the
 * rest of the open style is compared. Mantine's empty `class=""` is dropped.
 */
const normalizeNode = (node: NormalNode | string): NormalNode | string => {
  if (typeof node === "string") return node
  const attrs: Record<string, unknown> = {}
  for (const [name, value] of Object.entries(node.attrs)) {
    if (["id", "data-open", "data-closed", "hidden"].includes(name)) continue
    // Mantine writes `class=""` when Collapse has no className.
    if (name === "class" && (value as ReadonlyArray<string>).length === 0) continue
    if (name === "style") {
      const style: Record<string, string> = {}
      for (const [key, v] of Object.entries(value as Record<string, string>)) {
        if (key.startsWith("--collapsible-panel-") || key === "animation-name") continue
        if (key === "height" && v === "var(--collapsible-panel-height)") continue
        if (key === "overflow" && (value as Record<string, string>).height === "var(--collapsible-panel-height)") continue
        style[key] = key === "transition" ? v.replace(/^height [^,]+, /, "") : v
      }
      attrs.style = style
    } else attrs[name] = value
  }
  return { tag: node.tag, attrs, children: node.children.map(normalizeNode) }
}

const expectCollapseParity = (port: (h: Html.H<never>) => unknown, mantine: ReactElement) =>
  Effect.map(renderEffect(port as any), (portHtml) => {
    const mantineHtml = renderMantine(mantine)
    try {
      assert.deepStrictEqual(normalizeEffect(portHtml).map(normalizeNode), normalizeMantine(mantineHtml).map(normalizeNode))
    } catch (error) {
      ;(error as Error).message += `\n\nport:    ${portHtml}\nmantine: ${mantineHtml}`
      throw error
    }
  })

describe("Collapse parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["closed", { in: false }],
    ["open", { in: true }],
    ["closed keepMounted, no opacity, duration, style props", {
      in: false,
      keepMounted: true,
      transitionDuration: 300,
      animateOpacity: false,
      mt: "md",
      className: "x",
      style: { color: "red" }
    }],
    ["open timing", { in: true, transitionTimingFunction: "linear", transitionDuration: 120 }],
    ["duration 0 open", { in: true, transitionDuration: 0, className: "x" }],
    ["duration 0 closed", { in: false, transitionDuration: 0 }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectCollapseParity(
        (h) => Collapse(h, { ...(props as unknown as CollapseOptions<never>), children: h.p("Content") }),
        m(MCollapse, props, m("p", null, "Content"))
      ))
  }

  it.effect("closed markup is Mantine's exactly, besides the kit's attributes", () =>
    Effect.map(renderEffect((h) => Collapse(h, { in: false, children: "X" })), (html) => {
      assert.match(html, /aria-hidden="true"/)
      assert.match(html, /inert/)
      assert.match(html, /display:none/)
    }))
})

describe("collapseStyle", () => {
  it("animates from and to the kit's measured height", () => {
    const at = (opened: boolean, mounted: boolean, transitionStatus: "starting" | "ending" | null) =>
      collapseStyle({ opened, mounted, transitionStatus }) as Record<string, string>
    assert.strictEqual(at(true, false, "starting").height, "0")
    assert.strictEqual(at(true, true, null).height, "var(--collapsible-panel-height)")
    assert.strictEqual(at(true, true, null).transition, "height 200ms ease, opacity 200ms ease")
    assert.strictEqual(at(false, true, null).height, "var(--collapsible-panel-height)")
    assert.strictEqual(at(false, true, "ending").height, "0")
    assert.strictEqual(at(false, false, null).display, "none")
  })
})

const HarnessMessage = UiSchema.TaggedEnum({ ClickedToggle: {}, SettledCollapse: {} })

const Harness = Html.component({
  name: "CollapseHarness",
  model: Schema.Struct({ open: Schema.Boolean, settled: Schema.Number }),
  message: HarnessMessage
}).make({
  init: () => ({ open: false, settled: 0 }),
  update: {
    ClickedToggle: ($) => $.evolve({ open: (open) => !open }),
    SettledCollapse: ($) => $.evolve({ settled: (n) => n + 1 })
  },
  view: (h, model) =>
    h.div.children(
      h.button.on("click", HarnessMessage.ClickedToggle()).children("Toggle"),
      Collapse(h, {
        in: model.open,
        onTransitionEnd: HarnessMessage.SettledCollapse(),
        children: h.p("Hidden text")
      })
    )
})

it.layer(TestHost.layer(), { buildPerTest: true })("Collapse behaviour", (it) => {
  it.effect("follows the caller's `in`", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, {})
      const panel = Locator.attr("aria-hidden")
      yield* play.expect(panel).toHaveAttributes({ "aria-hidden": "true", inert: "", hidden: "" })
      yield* play.click("Toggle")
      yield* play.expect(panel).toHaveAttributes({ "aria-hidden": "false", inert: false, hidden: false })
      yield* play.expect(Locator.text("Hidden text")).toExist()
    }))
})
