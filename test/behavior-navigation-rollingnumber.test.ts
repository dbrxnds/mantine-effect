// @vitest-environment happy-dom
import { RollingNumber as MRollingNumber } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { behaviorParity, click, type Scenario, type Step } from "./behavior.ts"
import { styled } from "./behaviorNavigation.ts"
import { m } from "./parity.ts"

/**
 * The value starts at `values[0]`; each step presses the button that sets
 * the next value. The port's RollingNumber has a `key`, so it rolls (without
 * one it shows the settled value, a declared divergence).
 */
const rollingScenario = (props: Record<string, unknown>, values: ReadonlyArray<number>): Scenario => ({
  initial: { value: values[0] },
  mantine: (s, set) =>
    m(
      "div",
      null,
      ...values.map((value, i) => m("button", { type: "button", key: i, "data-set": i, onClick: () => set("value")(value) }, String(value))),
      m(MRollingNumber, { ...props, value: s.value as number })
    ),
  port: (M, h, s, set) =>
    h.div.children(
      ...values.map((value, i) => h.button.attrs({ type: "button", "data-set": String(i) }).on("click", set("value")(value)).children(String(value))),
      M.RollingNumber(h, { ...props, key: "n", value: s.value as number } as any)
    ),
  // Each press changes the value: a press that sets the same value re-renders
  // Mantine's RollingNumber, which then forgets the previous value (declared).
  steps: styled(["top"], values.slice(1).map((_, i) => markingColumns(click(`[data-set="${i + 1}"]`)))),
  keep: ["aria-label", "aria-hidden"]
})

/**
 * Marks every digit column before the step: a column that's still marked
 * after it was kept, an unmarked one is new (a new column restarts the roll
 * animation, as Mantine's `key={digit}` remount does).
 */
const markingColumns = (inner: Step): Step => ({
  label: inner.label,
  run: (root, side) => {
    for (const column of Array.from(root.querySelectorAll(".mantine-RollingNumber-digitColumn"))) column.setAttribute("data-kept", "")
    return inner.run(root, side)
  }
})

describe("behavior parity: RollingNumber", () => {
  it.live("rolls up and down", () => behaviorParity(rollingScenario({}, [0, 5, 3, 9, 4])))

  it.live("digits wrap past 9 and the length changes", () => behaviorParity(rollingScenario({}, [9, 10, 99, 101, 7, 1234, 12])))

  it.live("negative values", () => behaviorParity(rollingScenario({}, [5, -5, -12, 3, -0.001])))

  it.live("decimals", () => behaviorParity(rollingScenario({}, [1, 1.5, 1.25, 2, 0.75, 10.5])))

  it.live("decimalScale and fixedDecimalScale", () =>
    behaviorParity(rollingScenario({ decimalScale: 2, fixedDecimalScale: true }, [1, 1.5, 1.256, 2, 0.004])))

  it.live("decimalScale trims zeros", () => behaviorParity(rollingScenario({ decimalScale: 2 }, [1, 1.5, 1.256, 2.001, 3.1])))

  it.live("thousand separators, prefix and suffix", () =>
    behaviorParity(rollingScenario({ thousandSeparator: true, prefix: "$", suffix: " USD" }, [999, 1000, 1234567, 45, -1000])))

  it.live("custom separators", () =>
    behaviorParity(rollingScenario({ thousandSeparator: " ", decimalSeparator: "," }, [1234.5, 98765.25, 3])))

  it.live("withLiveRegion, no tabular numbers, timing", () =>
    behaviorParity(rollingScenario({ withLiveRegion: true, tabularNumbers: false, animationDuration: 300, timingFunction: "linear" }, [1, 2, 30])))
})
