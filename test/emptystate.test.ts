import {
  EmptyState as MEmptyState,
  EmptyStateActions as MEmptyStateActions,
  EmptyStateDescription as MEmptyStateDescription,
  EmptyStateIndicator as MEmptyStateIndicator,
  EmptyStateTitle as MEmptyStateTitle
} from "@mantine/core"
import { describe, it } from "@effect/vitest"
import {
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateIndicator,
  type EmptyStateOptions,
  EmptyStateTitle
} from "../src/components/EmptyState.ts"
import { expectParity, m } from "./parity.ts"

describe("EmptyState parity", () => {
  // Mantine's root spreads its remaining props on the <div>; `title` is not
  // among them (it's destructured), so nothing leaks.
  const cases: ReadonlyArray<readonly [string, Record<string, unknown>]> = [
    ["empty", {}],
    ["title only", { title: "No results" }],
    ["title, description, icon", { title: "No results", description: "Try again", icon: "🔍" }],
    ["filled variant", { variant: "filled", icon: "i", title: "t" }],
    ["light variant, color", { variant: "light", color: "red", icon: "i" }],
    ["withIndicatorBackground", { withIndicatorBackground: true, icon: "i" }],
    ["sizes and align", { size: "xl", align: "left", title: "t" }],
    ["align right, size xs", { size: "xs", align: "right", description: "d" }],
    ["style props, mod, styles api", {
      title: "t",
      description: "d",
      icon: "i",
      mt: "md",
      mod: "x",
      className: "c",
      style: { color: "red" },
      classNames: { root: "r", body: "b", indicator: "in", title: "ti", description: "de" },
      styles: { body: { padding: "1px" }, title: { color: "blue" } }
    }],
    ["unstyled", { unstyled: true, title: "t", icon: "i" }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () => expectParity((h) => EmptyState(h, props as EmptyStateOptions<never>), m(MEmptyState, props)))
  }

  it.effect("compound children: indicator moves in front, actions stay in the body", () => {
    const emptyState = { variant: "light", title: "No results", classNames: { actions: "a" } } as const
    return expectParity(
      (h) =>
        EmptyState(h, emptyState).children(
          EmptyStateDescription(h, { emptyState, className: "own" }).children("desc"),
          EmptyStateIndicator(h, { emptyState, mod: "m" }).children("icon"),
          EmptyStateActions(h, { emptyState, styles: { actions: { gap: "1px" } } }).children(h.button("Reset"))
        ),
      m(
        MEmptyState,
        emptyState,
        m(MEmptyStateDescription, { className: "own" }, "desc"),
        m(MEmptyStateIndicator, { mod: "m" }, "icon"),
        m(MEmptyStateActions, { styles: { actions: { gap: "1px" } } }, m("button", null, "Reset"))
      )
    )
  })

  it.effect("icon wins over an indicator child, and a lone indicator leaves no body", () =>
    expectParity(
      (h) => EmptyState(h, { icon: "a" }).children(EmptyStateIndicator(h).children("b")),
      m(MEmptyState, { icon: "a" }, m(MEmptyStateIndicator, null, "b"))
    ))

  it.effect("a lone indicator child, no body", () =>
    expectParity(
      (h) => EmptyState(h).children(EmptyStateIndicator(h).children("b")),
      m(MEmptyState, null, m(MEmptyStateIndicator, null, "b"))
    ))

  it.effect("title order", () =>
    expectParity(
      (h) => EmptyState(h).children(EmptyStateTitle(h, { order: 3 }).children("T")),
      m(MEmptyState, null, m(MEmptyStateTitle, { order: 3 }, "T"))
    ))
})
