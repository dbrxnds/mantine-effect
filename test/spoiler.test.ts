import { Spoiler as MSpoiler } from "@mantine/core"
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { HtmlLocator, HtmlPlay } from "@effect/ui/html/testing"
import { TestHost } from "@effect/ui/testing"
import { describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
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
    ["classNames, styles, id", { id: "faq", classNames: { content: "c" }, styles: { content: { padding: "1px" } } }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity(
        (h) => Spoiler(h, { showLabel: "Show more", hideLabel: "Hide", ...props, children: h.p("Long text") }),
        m(MSpoiler, { showLabel: "Show more", hideLabel: "Hide", ...props }, m("p", null, "Long text"))
      ))
  }
})

const HarnessMessage = UiSchema.TaggedEnum({ ToggledSpoiler: { expanded: Schema.Boolean } })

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
})
