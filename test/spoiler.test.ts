import { Spoiler as MSpoiler } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay } from "@effect/ui/html/testing"
import { Locator, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema, Stream } from "effect"
import { MeasureSpoilerContent, Spoiler } from "../src/components/Spoiler.ts"
import { expectParity, m } from "./parity.ts"

describe("Spoiler parity", () => {
  // Mantine's server render has measured nothing (height 0), so the control
  // never shows there; the port's frame starts at height 0 too.
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["collapsed", {}],
    ["maxHeight", { maxHeight: 40 }],
    ["expanded", { expanded: true }],
    ["transitionDuration", { transitionDuration: 300 }],
    ["style props and mod", { mt: "md", className: "extra", style: { color: "red" }, mod: { tone: "info" } }],
    ["classNames, styles, id", { id: "faq", classNames: { content: "c" }, styles: { content: { padding: "1px" } } }],
    ["responsive style props, unstyled, aria labels", { p: { base: 2, md: 8 }, unstyled: true, showAriaLabel: "more", hideAriaLabel: "less" }],
    ["null labels", { showLabel: null, hideLabel: null }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity(
        (h) => Spoiler(h, { showLabel: "Show more", hideLabel: "Hide", ...props, children: h.p("Long text") }),
        m(MSpoiler, { showLabel: "Show more", hideLabel: "Hide", ...props }, m("p", null, "Long text"))
      ))
  }
})

describe("MeasureSpoilerContent mount (useElementSize)", () => {
  it.live("reports the border-box height of each resize, in an animation frame", () =>
    Effect.gen(function*() {
      let observed: unknown
      let callback: ((entries: Array<unknown>) => void) | undefined
      let disconnected = false
      const frames: Array<() => void> = []
      const view = {
        ResizeObserver: class {
          constructor(f: (entries: Array<unknown>) => void) {
            callback = f
          }
          observe(node: unknown) {
            observed = node
          }
          disconnect() {
            disconnected = true
          }
        },
        requestAnimationFrame: (f: () => void) => frames.push(f),
        cancelAnimationFrame: () => {}
      }
      const node = { nodeType: 1, ownerDocument: { defaultView: view } }
      const sent: Array<number> = []
      const mount = MeasureSpoilerContent() as unknown as {
        run: (n: unknown, a: unknown, c: Stream.Stream<unknown>, send: (m: number) => Effect.Effect<void>) => Effect.Effect<void>
      }
      yield* Effect.forkScoped(mount.run(node, {}, Stream.make({}), (height) => Effect.sync(() => sent.push(height))))
      yield* Effect.sleep("5 millis")
      assert.strictEqual(observed, node)
      callback!([{ borderBoxSize: [{ blockSize: 140 }], contentRect: { height: 120 } }])
      assert.deepStrictEqual(sent, [])
      frames.shift()!()
      callback!([{ contentRect: { height: 90 } }])
      frames.shift()!()
      yield* Effect.sleep("5 millis")
      assert.deepStrictEqual(sent, [140, 90])
      assert.isFalse(disconnected)
    }).pipe(Effect.scoped))
})

const HarnessMessage = UiSchema.TaggedEnum({ ToggledSpoiler: { expanded: Schema.Boolean } })

const makeHarness = (labels: { readonly showLabel?: string | null; readonly hideLabel?: string | null }) =>
  Html.component({
    name: "SpoilerLabelsHarness",
    model: Schema.Struct({ expanded: Schema.Boolean }),
    message: HarnessMessage
  }).make({
    init: () => ({ expanded: false }),
    update: { ToggledSpoiler: ($, { expanded }) => $.evolve({ expanded }) },
    view: (h, model) =>
      Spoiler(h, {
        expanded: model.expanded,
        onExpandedChange: (expanded) => HarnessMessage.ToggledSpoiler({ expanded }),
        maxHeight: 50,
        showAriaLabel: "Show all",
        hideAriaLabel: "Show less",
        ...labels,
        children: h.p("Long text")
      })
  })

const Harness = Html.component({
  name: "SpoilerHarness",
  model: Schema.Struct({ expanded: Schema.Boolean, log: Schema.Array(Schema.Boolean) }),
  message: HarnessMessage
}).make({
  init: () => ({ expanded: false, log: [] }),
  update: {
    ToggledSpoiler: ($, { expanded }) => $.evolve({ expanded, log: (log) => [...log, expanded] })
  },
  view: (h, model) =>
    h.div.children(
      h.output.children(model.log.join(",")),
      Spoiler(h, {
        expanded: model.expanded,
        onExpandedChange: (expanded) => HarnessMessage.ToggledSpoiler({ expanded }),
        maxHeight: 50,
        showLabel: "Show more",
        hideLabel: "Hide",
        children: h.p("Long text")
      })
    )
})

const log = HtmlLocator.role("status")
const region = HtmlLocator.role("region")

it.layer(TestHost.layer(), { buildPerTest: true })("Spoiler behaviour", (it) => {
  it.effect("shows the control once the content is taller than maxHeight", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, {})
      yield* play.expect(HtmlLocator.role("button")).toBeAbsent()
      yield* play.mounted(MeasureSpoilerContent, 30)
      yield* play.expect(HtmlLocator.role("button")).toBeAbsent()
      yield* play.mounted(MeasureSpoilerContent, 200)
      yield* play.expect(HtmlLocator.role("button", { name: "Show more" })).toHaveAttribute("aria-expanded", "false")
      yield* play.expect(region).toHaveStyle({ maxHeight: "calc(3.125rem * var(--mantine-scale))" })
    }))

  it.effect("clicking the control sends the caller's message with the new state", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Harness, {})
      yield* play.mounted(MeasureSpoilerContent, 200)
      yield* play.click(HtmlLocator.role("button", { name: "Show more" }))
      yield* play.expect(log).toHaveText("true")
      yield* play.expect(HtmlLocator.role("button", { name: "Hide" })).toHaveAttribute("aria-expanded", "true")
      yield* play.expect(region).toHaveStyle({ maxHeight: "calc(12.5rem * var(--mantine-scale))" })
      yield* play.click(HtmlLocator.role("button", { name: "Hide" }))
      yield* play.expect(log).toHaveText("true,false")
    }))

  it.effect("the control is Mantine's Anchor as a button, with the region's id and the aria labels", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(makeHarness({ showLabel: "More", hideLabel: "Less" }), {})
      yield* play.mounted(MeasureSpoilerContent, 120)
      const control = HtmlLocator.role("button", { name: "Show all" })
      yield* play.expect(control).toHaveAttributes({
        class: /mantine-Text-root.*mantine-Anchor-root.*mantine-Spoiler-control|mantine-Spoiler-control/,
        type: "button",
        "data-underline": "hover",
        "aria-controls": /-region$/
      })
      yield* play.expect(control).toHaveText("More")
      yield* play.expect(Locator.attr("data-has-spoiler")).toExist()
      yield* play.click(control)
      yield* play.expect(HtmlLocator.role("button", { name: "Show less" })).toHaveText("Less")
    }))

  it.effect("a null label hides the control; an absent one shows it empty", () =>
    Effect.gen(function*() {
      const hidden = yield* HtmlPlay.make(makeHarness({ showLabel: null, hideLabel: "Less" }), {})
      yield* hidden.mounted(MeasureSpoilerContent, 120)
      yield* hidden.expect(HtmlLocator.role("button")).toBeAbsent()
    }))

  it.effect("an absent label still shows the control, empty", () =>
    Effect.gen(function*() {
      const empty = yield* HtmlPlay.make(makeHarness({}), {})
      yield* empty.mounted(MeasureSpoilerContent, 120)
      yield* empty.expect(HtmlLocator.role("button", { name: "Show all" })).toHaveText("")
    }))
})
