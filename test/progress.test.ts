import {
  Progress as MProgress,
  RingProgress as MRingProgress,
  SemiCircleProgress as MSemiCircleProgress
} from "@mantine/core"
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { assert, describe, it } from "@effect/vitest"
import { Effect } from "effect"
import type { ReactElement } from "react"
import { Progress, ProgressLabel, ProgressRoot, ProgressSection } from "../src/components/Progress.ts"
import { RingProgress } from "../src/components/RingProgress.ts"
import { SemiCircleProgress } from "../src/components/SemiCircleProgress.ts"
import { expectParity, m, type NormalNode, normalizeEffect, normalizeMantine, renderEffect, renderMantine } from "./parity.ts"

/** Parity, minus attributes Mantine leaks onto the DOM (Progress's root gets `radius`). */
const expectParityDropping = (
  port: (h: Html.H<never>) => View.Input<never, never>,
  mantine: ReactElement,
  leaked: ReadonlyArray<string>
) =>
  Effect.map(renderEffect(port), (portHtml) => {
    const strip = (nodes: ReadonlyArray<NormalNode | string>): ReadonlyArray<NormalNode | string> =>
      nodes.map((node) =>
        typeof node === "string" ? node : {
          ...node,
          attrs: Object.fromEntries(Object.entries(node.attrs).filter(([key]) => !leaked.includes(key))),
          children: strip(node.children)
        }
      )
    const mantineHtml = renderMantine(mantine)
    try {
      assert.deepStrictEqual(normalizeEffect(portHtml), strip(normalizeMantine(mantineHtml)))
    } catch (error) {
      ;(error as Error).message += `\n\nport:    ${portHtml}\nmantine: ${mantineHtml}`
      throw error
    }
  })

describe("Progress parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", { value: 30 }],
    ["size radius color", { value: 50, size: "xl", radius: "xs", color: "red" }],
    ["numeric size css color", { value: 10, size: 20, color: "#ff00aa" }],
    ["striped", { value: 40, striped: true }],
    ["animated", { value: 40, animated: true }],
    ["transition duration", { value: 40, transitionDuration: 200 }],
    ["vertical", { value: 40, orientation: "vertical" }],
    ["autoContrast", { value: 40, color: "yellow.2", autoContrast: true }],
    ["aria-label", { value: 40, "aria-label": "Upload" }],
    ["style props and styles api", {
      value: 40,
      mt: "md",
      className: "extra",
      style: { opacity: 0.5 },
      classNames: { section: "s" },
      styles: { section: { color: "red" } }
    }],
    ["unstyled", { value: 40, unstyled: true }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParityDropping((h) => Progress(h, props as any), m(MProgress, props), ["radius"]))
  }

  it.effect("compound", () =>
    expectParity(
      (h) =>
        ProgressRoot(h, { size: "xl", autoContrast: true }).children(
          ProgressSection(h, { value: 35, color: "cyan", autoContrast: true }).children(
            ProgressLabel(h).children("Documents")
          ),
          ProgressSection(h, { value: 28, color: "pink", striped: true, withAria: false, className: "x", autoContrast: true }).children(
            ProgressLabel(h, { className: "l", style: { color: "red" } }).children("Photos")
          )
        ),
      m(
        MProgress.Root,
        { size: "xl", autoContrast: true },
        m(MProgress.Section, { value: 35, color: "cyan" }, m(MProgress.Label, null, "Documents")),
        m(
          MProgress.Section,
          { value: 28, color: "pink", striped: true, withAria: false, className: "x" },
          m(MProgress.Label, { className: "l", style: { color: "red" } }, "Photos")
        )
      )
    ))
})

describe("RingProgress parity", () => {
  const sections = [{ value: 30, color: "red" }, { value: 20, color: "blue" }, { value: 15, color: "#00ff00" }]
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default one section", { sections: [{ value: 40, color: "cyan" }] }],
    ["three sections round caps", { sections, roundCaps: true, label: "L" }],
    ["two sections", { sections: sections.slice(0, 2) }],
    ["no sections", { sections: [] }],
    ["size thickness clamped", { sections, size: 80, thickness: 30 }],
    ["root color transition", { sections, rootColor: "gray.2", transitionDuration: 250 }],
    ["style props", { sections, mt: "md", className: "extra", classNames: { curve: "c" } }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => RingProgress(h, props as any), m(MRingProgress, props)))
  }
})

describe("SemiCircleProgress parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", { value: 30 }],
    ["label colors", { value: 50, label: "50%", filledSegmentColor: "teal", emptySegmentColor: "#eee" }],
    ["down", { value: 50, orientation: "down" }],
    ["down right-to-left", { value: 50, orientation: "down", fillDirection: "right-to-left" }],
    ["up right-to-left", { value: 50, fillDirection: "right-to-left" }],
    ["clamped value", { value: 150, size: 120, thickness: 8, transitionDuration: 100 }],
    ["center label", { value: 20, label: "x", labelPosition: "center" }],
    ["style props", { value: 20, mt: "md", className: "extra" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => SemiCircleProgress(h, props as any), m(MSemiCircleProgress, props)))
  }
})
