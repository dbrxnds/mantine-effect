// @vitest-environment happy-dom
import { DirectionProvider, Tabs as MTabs } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, click, clickText, key, type Scenario } from "./behavior.ts"
import { m } from "./parity.ts"

interface TabsCase {
  readonly tabs?: ReadonlyArray<{ readonly value: string; readonly disabled?: boolean }>
  readonly root?: Record<string, unknown>
  readonly panels?: Record<string, Record<string, unknown>>
  readonly initial?: string | null
  readonly dir?: "ltr" | "rtl"
  readonly steps: Scenario["steps"]
}

const DEFAULT_TABS = [{ value: "a" }, { value: "b" }, { value: "c" }]

const tabsScenario = ({ tabs = DEFAULT_TABS, root = {}, panels = {}, initial = "a", dir = "ltr", steps }: TabsCase): Scenario => ({
  initial: { tab: initial },
  mantine: (s, set) => {
    const element = m(
      MTabs,
      { ...root, value: s.tab, onChange: set("tab") },
      m(MTabs.List, null, ...tabs.map((tab) => m(MTabs.Tab, { key: tab.value, value: tab.value, disabled: tab.disabled }, tab.value.toUpperCase()))),
      ...tabs.map((tab) => m(MTabs.Panel, { key: tab.value, value: tab.value, ...panels[tab.value] }, `Panel ${tab.value}`))
    )
    return dir === "rtl" ? m(DirectionProvider, { initialDirection: "rtl", detectDirection: false }, element) : element
  },
  port: (M, h, s, set) =>
    M.Tabs(h, {
      ...root,
      dir,
      value: s.tab as string | null,
      onChange: set("tab"),
      view: (t) => [
        t.list().children(...tabs.map((tab) => t.tab({ value: tab.value, disabled: tab.disabled }).children(tab.value.toUpperCase()))),
        ...tabs.map((tab) => t.panel({ value: tab.value, ...panels[tab.value] }).children(`Panel ${tab.value}`))
      ]
    }),
  steps,
  keep: [...ARIA_STATES, "aria-controls", "aria-labelledby"]
})

describe("behavior parity: Tabs", () => {
  it.live("clicks activate tabs; clicking the active tab keeps it", () =>
    behaviorParity(tabsScenario({ steps: [clickText("B", "span"), clickText("C", "span"), clickText("C", "span"), click("[role=tab]", 0)] })))

  it.live("arrows move and activate, wrapping with loop (default)", () =>
    behaviorParity(tabsScenario({
      steps: [click("[role=tab]", 0), key("ArrowLeft"), key("ArrowLeft"), key("ArrowRight"), key("ArrowRight"), key("ArrowUp"), key("ArrowDown")]
    })))

  it.live("Home and End activate the first and last tab", () =>
    behaviorParity(tabsScenario({ steps: [click("[role=tab]", 1), key("End"), key("End"), key("Home"), key("Home")] })))

  it.live("loop: false stops at the ends", () =>
    behaviorParity(tabsScenario({
      root: { loop: false },
      steps: [click("[role=tab]", 0), key("ArrowLeft"), key("ArrowRight"), key("ArrowRight"), key("ArrowRight")]
    })))

  it.live("activateTabWithKeyboard: false moves focus only; Enter and Space activate", () =>
    behaviorParity(tabsScenario({
      root: { activateTabWithKeyboard: false },
      steps: [click("[role=tab]", 0), key("ArrowRight"), key("ArrowRight"), key("Enter"), key("ArrowLeft"), key(" "), key("Home"), key("End")]
    })))

  it.live("vertical orientation: Up/Down move, Left/Right don't", () =>
    behaviorParity(tabsScenario({
      root: { orientation: "vertical" },
      steps: [click("[role=tab]", 0), key("ArrowRight"), key("ArrowDown"), key("ArrowDown"), key("ArrowDown"), key("ArrowLeft"), key("ArrowUp")]
    })))

  it.live("vertical orientation with placement right and loop false", () =>
    behaviorParity(tabsScenario({
      root: { orientation: "vertical", placement: "right", loop: false },
      steps: [click("[role=tab]", 2), key("ArrowDown"), key("ArrowUp"), key("ArrowUp"), key("ArrowUp")]
    })))

  it.live("disabled tabs are skipped and can't be clicked", () =>
    behaviorParity(tabsScenario({
      tabs: [{ value: "a" }, { value: "b", disabled: true }, { value: "c" }, { value: "d", disabled: true }],
      steps: [click("[role=tab]", 1), click("[role=tab]", 0), key("ArrowRight"), key("ArrowRight"), key("ArrowLeft"), key("End"), key("Home")]
    })))

  it.live("allowTabDeactivation: clicking the active tab clears the value", () =>
    behaviorParity(tabsScenario({
      root: { allowTabDeactivation: true },
      steps: [clickText("A", "span"), clickText("B", "span"), clickText("B", "span"), click("[role=tab]", 2)]
    })))

  it.live("no active tab: every tab is tabbable, arrows activate", () =>
    behaviorParity(tabsScenario({ initial: null, steps: [key("ArrowRight", { focus: "[role=tab]" }), key("ArrowRight")] })))

  it.live("keepMounted: false draws only the active panel's content", () =>
    behaviorParity(tabsScenario({ root: { keepMounted: false }, steps: [clickText("B", "span"), clickText("C", "span")] })))

  it.live("a panel's own keepMounted keeps it drawn", () =>
    behaviorParity(tabsScenario({
      root: { keepMounted: false },
      panels: { a: { keepMounted: true } },
      steps: [clickText("B", "span"), clickText("A", "span")]
    })))

  it.live("keepMountedMode display-none", () =>
    behaviorParity(tabsScenario({ root: { keepMountedMode: "display-none" }, steps: [clickText("B", "span")] })))

  it.live("right-to-left: arrows swap", () =>
    behaviorParity(tabsScenario({
      dir: "rtl",
      steps: [click("[role=tab]", 0), key("ArrowLeft"), key("ArrowLeft"), key("ArrowRight"), key("ArrowRight")]
    })))

  it.live("right-to-left vertical: Up/Down don't swap", () =>
    behaviorParity(tabsScenario({
      dir: "rtl",
      root: { orientation: "vertical" },
      steps: [click("[role=tab]", 0), key("ArrowDown"), key("ArrowUp"), key("ArrowLeft")]
    })))

  it.live("Tab key leaves the list", () =>
    behaviorParity(tabsScenario({ steps: [click("[role=tab]", 1), key("Tab"), key("Tab", { shiftKey: true })] })))
})
