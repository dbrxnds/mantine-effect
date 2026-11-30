// @vitest-environment happy-dom
import {
  Progress as MProgress,
  RingProgress as MRingProgress,
  SemiCircleProgress as MSemiCircleProgress
} from "@mantine/core"
import { Html } from "@effect/ui/html"
import { HtmlPlay } from "@effect/ui/html/testing"
import { Locator, Story, TestHost } from "@effect/ui/testing"
import { assert, describe, it } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { Progress, ProgressLabel, ProgressRoot, ProgressSection } from "../src/components/Progress.ts"
import {
  floatingTooltipPosition,
  getCurves,
  MeasureRingProgressTooltip,
  RingProgress,
  RingProgressTooltip,
  RingProgressTooltipMessage
} from "../src/components/RingProgress.ts"
import { SemiCircleProgress } from "../src/components/SemiCircleProgress.ts"
import { expectParity, m } from "./parity.ts"

// Mantine passes Progress's `radius` through ProgressRoot's `...others` onto
// the root <div> as a DOM attribute (a Mantine bug, not ported).
const progressQuirks = { mantineQuirks: ["radius"] }

describe("Progress parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", { value: 30 }],
    ["size radius color", { value: 50, size: "xl", radius: "xs", color: "red" }],
    ["numeric size css color", { value: 10, size: 20, color: "#ff00aa" }],
    ["css length size", { value: 10, size: "2rem" }],
    ["striped", { value: 40, striped: true }],
    ["animated", { value: 40, animated: true }],
    ["transition duration", { value: 40, transitionDuration: 200 }],
    ["transition duration 0", { value: 40, transitionDuration: 0 }],
    ["vertical", { value: 40, orientation: "vertical" }],
    ["horizontal", { value: 40, orientation: "horizontal" }],
    ["autoContrast", { value: 40, color: "yellow.2", autoContrast: true }],
    ["aria-label", { value: 40, "aria-label": "Upload" }],
    ["style props and styles api", {
      value: 40,
      mt: "md",
      className: "extra",
      style: { opacity: 0.5 },
      classNames: { root: "r", section: "s" },
      styles: { section: { color: "red" } },
      mod: { custom: true }
    }],
    ["responsive style props", { value: 40, mt: { base: "xs", md: "xl" }, w: { base: 100, sm: 300 } }],
    ["vars", { value: 40, vars: () => ({ root: { "--progress-size": "3px" }, section: { "--x": "1" } }) }],
    ["unstyled", { value: 40, unstyled: true }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => Progress(h, props as any), m(MProgress, props), progressQuirks))
  }

  it.effect("compound", () => {
    const root = { size: "xl", autoContrast: true, classNames: { section: "rs", label: "rl" } } as const
    return expectParity(
      (h) =>
        ProgressRoot(h, root).children(
          ProgressSection(h, { root, value: 35, color: "cyan" }).children(
            ProgressLabel(h, { root }).children("Documents")
          ),
          ProgressSection(h, {
            root,
            value: 28,
            color: "yellow.2",
            striped: true,
            withAria: false,
            className: "x",
            mod: { k: "v" },
            classNames: { section: "own" }
          }).children(
            ProgressLabel(h, { root, className: "l", style: { color: "red" } }).children("Photos")
          ),
          ProgressSection(h, { root, value: 10, animated: true, "aria-label": "Other", mt: 2 })
        ),
      m(
        MProgress.Root,
        root,
        m(MProgress.Section, { value: 35, color: "cyan" }, m(MProgress.Label, null, "Documents")),
        m(
          MProgress.Section,
          {
            value: 28,
            color: "yellow.2",
            striped: true,
            withAria: false,
            className: "x",
            mod: { k: "v" },
            classNames: { section: "own" }
          },
          m(MProgress.Label, { className: "l", style: { color: "red" } }, "Photos")
        ),
        m(MProgress.Section, { value: 10, animated: true, "aria-label": "Other", mt: 2 })
      )
    )
  })

  it.effect("compound root vertical unstyled", () => {
    const root = { orientation: "vertical", unstyled: true, transitionDuration: 100 } as const
    return expectParity(
      (h) => ProgressRoot(h, root).children(ProgressSection(h, { root, value: 50 })),
      m(MProgress.Root, root, m(MProgress.Section, { value: 50 }))
    )
  })
})

describe("RingProgress parity", () => {
  const sections = [{ value: 30, color: "red" }, { value: 20, color: "blue" }, { value: 15, color: "#00ff00" }]
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default one section", { sections: [{ value: 40, color: "cyan" }] }],
    ["three sections round caps", { sections, roundCaps: true, label: "L" }],
    ["four sections", { sections: [...sections, { value: 5, color: "grape" }] }],
    ["two sections", { sections: sections.slice(0, 2) }],
    ["no sections", { sections: [] }],
    ["size thickness clamped", { sections, size: 80, thickness: 30 }],
    ["thickness 0 falls back", { sections, thickness: 0 }],
    ["root color transition", { sections, rootColor: "gray.2", transitionDuration: 250 }],
    ["start angle and section gap", { sections, startAngle: 0, sectionGap: 10 }],
    ["gap larger than a section", { sections, sectionGap: 100 }],
    ["style props", { sections, mt: "md", className: "extra", classNames: { curve: "c", svg: "s" } }],
    ["responsive style props", { sections, m: { base: 4, lg: 20 } }],
    ["unstyled", { sections, unstyled: true, label: "x" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => RingProgress(h, props as any), m(MRingProgress, props)))
  }

  it.effect("section attributes", () =>
    expectParity(
      (h) => RingProgress(h, { sections: [{ value: 40, color: "cyan", attrs: { "data-x": "1" } }] }),
      m(MRingProgress, { sections: [{ value: 40, color: "cyan", "data-x": "1" }] })
    ))

  // On the server Mantine's Tooltip.Floating renders only the circle (its
  // tooltip is portalled after mount), as the port renders a closed tooltip.
  it.effect("section tooltips render as Mantine on the server", () =>
    expectParity(
      (h) =>
        RingProgress(h, {
          label: "L",
          sections: [{ value: 40, color: "cyan", tooltip: "Documents" }, { value: 20, color: "red" }]
        }),
      m(MRingProgress, {
        label: "L",
        sections: [{ value: 40, color: "cyan", tooltip: "Documents" }, { value: 20, color: "red" }]
      })
    ))

  it("floating tooltip position (Floating UI: right, offset 10, shift padding 5)", () => {
    assert.deepStrictEqual(floatingTooltipPosition({ x: 100, y: 50 }, null), { top: 50, left: 110 })
    const measure = { width: 40, height: 20, scrollX: 0, scrollY: 0, documentWidth: 1000, documentHeight: 800 }
    assert.deepStrictEqual(floatingTooltipPosition({ x: 100, y: 50 }, measure), { top: 40, left: 110 })
    // Shifted inside the document on both axes.
    assert.deepStrictEqual(floatingTooltipPosition({ x: 990, y: 2 }, measure), { top: 5, left: 955 })
    assert.deepStrictEqual(floatingTooltipPosition({ x: 10, y: 799 }, measure), { top: 775, left: 20 })
    // A scrolled document: its rect starts above the viewport.
    assert.deepStrictEqual(
      floatingTooltipPosition({ x: 10, y: 2 }, { ...measure, scrollY: 300, documentHeight: 2000 }),
      { top: -8, left: 20 }
    )
  })

  it("curves with a gap keep their offsets", () => {
    const curves = getCurves({
      size: 120,
      thickness: 12,
      sections: [{ value: 10, color: "a" }, { value: 50, color: "b" }],
      renderRoundedLineCaps: false,
      rootColor: undefined,
      sectionGap: 36
    })
    assert.deepStrictEqual(curves.map((curve) => curve.data.value), [undefined, 0, 40])
  })
})

const Ring = Html.component({
  name: "Ring",
  model: Schema.Struct({}),
  message: Schema.Never
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) =>
    h.div.children(
      RingProgress(h, {
        key: "a",
        sections: [
          { value: 40, color: "cyan", tooltip: "Documents", attrs: { "data-section": "docs" } },
          { value: 20, color: "red", attrs: { "data-section": "plain" } },
          { value: 10, color: "teal", tooltip: h.b("Other"), attrs: { "data-section": "other" } }
        ]
      }),
      RingProgress(h, { key: "b", sections: [{ value: 5, color: "red", tooltip: "Second" }] })
    )
})

const tooltip = Locator.className("mantine-TooltipFloating-tooltip")
const curve = (name: string) => Locator.attr("data-section", name)

it.layer(TestHost.layer(), { buildPerTest: true })("RingProgress section tooltip", (it) => {
  it.effect("shows the hovered section's tooltip at the pointer, in the top layer", () =>
    Effect.gen(function*() {
      const play = yield* HtmlPlay.make(Ring, {})
      yield* play.expect(tooltip).toHaveCount(0)
      yield* play.fire(curve("docs"), "pointerenter", { x: 100, y: 50 })
      yield* play.expect(tooltip).toHaveText("Documents")
      yield* play.expect(tooltip).toHaveAttributes({
        class: /m_1b3c8819/,
        popover: "manual",
        style: /position:\s*fixed.*top:\s*50px.*left:\s*110px/
      })
      yield* play.expect(tooltip).toHaveAttribute("style", /display:\s*block/)
      yield* play.expect(tooltip).toHaveAttribute("style", /z-index:\s*300/)
      // The measured tooltip is centered on the pointer.
      yield* play.mounted(MeasureRingProgressTooltip, {
        width: 40,
        height: 20,
        scrollX: 0,
        scrollY: 0,
        documentWidth: 1000,
        documentHeight: 800
      })
      yield* play.expect(tooltip).toHaveAttribute("style", /top:\s*40px.*left:\s*110px/)
      yield* play.fire(curve("docs"), "pointermove", { x: 140, y: 60 })
      yield* play.expect(tooltip).toHaveAttribute("style", /top:\s*50px.*left:\s*150px/)
      yield* play.fire(curve("docs"), "pointerleave", {})
      yield* play.expect(tooltip).toHaveCount(0)
      // A section without a tooltip has no pointer handlers (HtmlPlay.fire
      // would fail with "nothing handles"), so it shows none.
      yield* play.expect(curve("plain")).toExist()
      // Rich content.
      yield* play.fire(curve("other"), "pointerenter", { x: 1, y: 1 })
      yield* play.expect(Locator.inside(tooltip, Locator.tag("b"))).toHaveText("Other")
    }))
})

describe("RingProgressTooltip", () => {
  it.effect("ignores another section's moves and leaves, and a measure after it closed", () =>
    Effect.gen(function*() {
      const props = { sections: [0, 2] }
      const s = yield* Story.make(RingProgressTooltip as any, props)
      s.send(RingProgressTooltipMessage.EnteredCurve({ section: 0, x: 1, y: 2 }))
      s.send(RingProgressTooltipMessage.MovedPointerOverCurve({ section: 2, x: 9, y: 9 }))
      assert.deepStrictEqual(s.model, { section: 0, x: 1, y: 2, measure: null })
      s.send(RingProgressTooltipMessage.LeftCurve({ section: 2 }))
      assert.strictEqual((s.model as any).section, 0)
      s.send(RingProgressTooltipMessage.LeftCurve({ section: 0 }))
      assert.strictEqual((s.model as any).section, null)
      const measure = { width: 1, height: 1, scrollX: 0, scrollY: 0, documentWidth: 1, documentHeight: 1 }
      s.send(RingProgressTooltipMessage.CompletedMeasureRingProgressTooltip({ measure }))
      assert.strictEqual((s.model as any).measure, null)
    }))
})

describe("SemiCircleProgress parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", { value: 30 }],
    ["zero hides the filled segment", { value: 0 }],
    ["negative clamps to zero", { value: -10 }],
    ["label colors", { value: 50, label: "50%", filledSegmentColor: "teal", emptySegmentColor: "#eee" }],
    ["down", { value: 50, orientation: "down" }],
    ["down right-to-left", { value: 50, orientation: "down", fillDirection: "right-to-left" }],
    ["up right-to-left", { value: 50, fillDirection: "right-to-left" }],
    ["clamped value", { value: 150, size: 120, thickness: 8, transitionDuration: 100 }],
    ["center label", { value: 20, label: "x", labelPosition: "center" }],
    ["down label", { value: 20, label: "x", orientation: "down" }],
    ["style props", { value: 20, mt: "md", className: "extra", classNames: { label: "l" }, styles: { svg: { opacity: 0.5 } } }],
    ["responsive style props", { value: 20, p: { base: 2, xl: 8 } }],
    ["unstyled", { value: 20, unstyled: true, label: "u" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => SemiCircleProgress(h, props as any), m(MSemiCircleProgress, props)))
  }
})
