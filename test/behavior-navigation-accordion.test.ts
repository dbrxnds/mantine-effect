// @vitest-environment happy-dom
import { Accordion as MAccordion } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, click, clickText, key, type Scenario } from "./behavior.ts"
import { styled } from "./behaviorNavigation.ts"
import { m } from "./parity.ts"

interface Item {
  readonly value: string
  readonly disabled?: boolean
}

interface AccordionCase {
  readonly items?: ReadonlyArray<Item>
  readonly root?: Record<string, unknown>
  readonly panel?: Record<string, unknown>
  readonly multiple?: boolean
  readonly initial?: string | null | ReadonlyArray<string>
  readonly steps: Scenario["steps"]
}

const ITEMS: ReadonlyArray<Item> = [{ value: "one" }, { value: "two" }, { value: "three" }]

// Mantine's env="test" never uses React's <Activity>: a closed kept panel is
// left out there, while the port (as Mantine in a browser) keeps it hidden.
// The scenarios use keepMountedMode "display-none" (both keep it, hidden),
// or keepMounted: false (both drop it). See Collapse.ts' declared divergence.
const accordionScenario = ({ items = ITEMS, root = {}, panel = {}, multiple = false, initial, steps }: AccordionCase): Scenario => {
  const settings = { keepMountedMode: "display-none", ...root }
  return {
    initial: { value: initial === undefined ? (multiple ? [] : null) : initial },
    mantine: (s, set) =>
      m(
        MAccordion,
        { ...settings, multiple, value: s.value, onChange: set("value") },
        ...items.map((item) =>
          m(
            MAccordion.Item,
            { key: item.value, value: item.value },
            m(MAccordion.Control, { disabled: item.disabled }, item.value),
            m(MAccordion.Panel, panel, `Panel ${item.value}`)
          )
        )
      ),
    port: (M, h, s, set) =>
      M.Accordion(h, {
        ...settings,
        multiple,
        value: s.value as any,
        onChange: set("value"),
        view: (accordion: any) =>
          items.map((item) =>
            accordion.item({ value: item.value }, (it: any) => [
              it.control({ disabled: item.disabled }).children(item.value),
              it.panel(panel).children(`Panel ${item.value}`)
            ])
          )
      } as any),
    steps: styled(["display"], steps),
    keep: [...ARIA_STATES, "aria-controls", "aria-labelledby", "aria-hidden"]
  }
}

describe("behavior parity: Accordion", () => {
  it.live("single: open one, switch, close by clicking it again", () =>
    behaviorParity(accordionScenario({
      steps: [clickText("one", "span"), clickText("two", "span"), clickText("two", "span"), click("[data-accordion-control]", 2)]
    })))

  it.live("starts with an open item", () =>
    behaviorParity(accordionScenario({ initial: "two", steps: [click("[data-accordion-control]", 1)] })))

  it.live("disableCollapse keeps the open item open", () =>
    behaviorParity(accordionScenario({
      root: { disableCollapse: true },
      steps: [clickText("one", "span"), clickText("one", "span"), clickText("three", "span")]
    })))

  it.live("multiple: items toggle independently", () =>
    behaviorParity(accordionScenario({
      multiple: true,
      steps: [clickText("one", "span"), clickText("three", "span"), clickText("one", "span"), clickText("two", "span"), clickText("three", "span")]
    })))

  it.live("multiple ignores disableCollapse", () =>
    behaviorParity(accordionScenario({
      multiple: true,
      initial: ["two"],
      root: { disableCollapse: true },
      steps: [clickText("two", "span"), clickText("two", "span")]
    })))

  it.live("arrows move focus between controls (loop), Enter and Space toggle", () =>
    behaviorParity(accordionScenario({
      steps: [
        key("ArrowDown", { focus: "[data-accordion-control]" }),
        key("ArrowDown"),
        key("ArrowDown"),
        key("ArrowUp"),
        key("Enter"),
        key("ArrowUp"),
        key(" "),
        key("ArrowRight"),
        key("ArrowLeft")
      ]
    })))

  it.live("Home and End", () =>
    behaviorParity(accordionScenario({ steps: [key("End", { focus: "[data-accordion-control]" }), key("Home"), key("End"), key("Enter")] })))

  it.live("loop: false stops at the ends", () =>
    behaviorParity(accordionScenario({
      root: { loop: false },
      steps: [key("ArrowUp", { focus: "[data-accordion-control]" }), key("ArrowDown"), key("ArrowDown"), key("ArrowDown")]
    })))

  it.live("disabled controls are skipped and can't be toggled", () =>
    behaviorParity(accordionScenario({
      items: [{ value: "one" }, { value: "two", disabled: true }, { value: "three" }, { value: "four", disabled: true }],
      steps: [click("[data-accordion-control]", 1), key("ArrowDown", { focus: "[data-accordion-control]" }), key("ArrowDown"), key("End"), key("ArrowUp")]
    })))

  it.live("chevron on the left, no rotation, headings", () =>
    behaviorParity(accordionScenario({
      root: { chevronPosition: "left", disableChevronRotation: true, order: 3, variant: "separated" },
      steps: [clickText("one", "span"), key("ArrowDown"), key("Enter")]
    })))

  it.live("custom chevron, null chevron", () =>
    behaviorParity(accordionScenario({ root: { chevron: null }, steps: [clickText("two", "span")] })))

  it.live("keepMounted: false drops closed panels", () =>
    behaviorParity(accordionScenario({
      root: { keepMounted: false },
      steps: [clickText("one", "span"), clickText("two", "span"), clickText("two", "span")]
    })))

  it.live("a panel's keepMounted: false overrides the accordion's", () =>
    behaviorParity(accordionScenario({
      panel: { keepMounted: false },
      steps: [clickText("one", "span"), clickText("one", "span")]
    })))
})
