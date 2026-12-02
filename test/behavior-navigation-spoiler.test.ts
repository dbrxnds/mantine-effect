// @vitest-environment happy-dom
import { Spoiler as MSpoiler } from "@mantine/core"
import { beforeAll, describe, it } from "@effect/vitest"
import { ARIA_STATES, behaviorParity, click, key, type Scenario } from "./behavior.ts"
import { installResizeObserver, resize, styled } from "./behaviorNavigation.ts"
import { m } from "./parity.ts"

beforeAll(installResizeObserver)

const spoilerScenario = (props: Record<string, unknown>, steps: Scenario["steps"], expanded = false): Scenario => ({
  initial: { expanded },
  mantine: (s, set) =>
    m(MSpoiler, { showLabel: "Show more", hideLabel: "Hide", ...props, expanded: s.expanded, onExpandedChange: set("expanded") }, m("p", null, "Long text")),
  port: (M, h, s, set) =>
    M.Spoiler(h, {
      showLabel: "Show more",
      hideLabel: "Hide",
      ...props,
      expanded: s.expanded as boolean,
      onExpandedChange: set("expanded"),
      children: h.p.children("Long text")
    } as any),
  steps: styled(["max-height"], steps),
  keep: [...ARIA_STATES, "aria-controls", "aria-label"]
})

describe("behavior parity: Spoiler", () => {
  it.live("short content has no control", () => behaviorParity(spoilerScenario({}, [resize({ height: 60 }), resize({ height: 100 })])))

  it.live("tall content: the control shows more and less", () =>
    behaviorParity(spoilerScenario({}, [resize({ height: 240 }), click("button"), click("button"), key("Enter"), key(" ")])))

  it.live("the content grows and shrinks while expanded", () =>
    behaviorParity(spoilerScenario({}, [resize({ height: 240 }), click("button"), resize({ height: 300 }), resize({ height: 80 })])))

  it.live("starts expanded", () => behaviorParity(spoilerScenario({}, [resize({ height: 150 }), click("button")], true)))

  it.live("hideLabel null: no control once expanded", () =>
    behaviorParity(spoilerScenario({ hideLabel: null }, [resize({ height: 240 }), click("button")])))

  it.live("custom maxHeight, aria labels and transition duration", () =>
    behaviorParity(spoilerScenario(
      { maxHeight: 40, showAriaLabel: "Show all", hideAriaLabel: "Collapse", transitionDuration: 500 },
      [resize({ height: 41 }), click("button"), click("button"), resize({ height: 40 })]
    )))
})
