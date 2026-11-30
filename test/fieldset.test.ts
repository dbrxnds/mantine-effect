import { Fieldset as MFieldset } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { Fieldset } from "../src/components/Fieldset.ts"
import { expectParity, m } from "./parity.ts"

describe("Fieldset parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["legend", { legend: "Personal information" }],
    // Mantine also leaks `radius` onto the <fieldset> as a DOM attribute; the port
    // only writes --fieldset-radius, checked by the "radius" case below.
    ["filled", { variant: "filled", legend: "Info" }],
    ["unstyled", { variant: "unstyled", legend: "Info" }],
    ["disabled", { disabled: true, legend: "Info" }],
    ["style props", { mt: "md", p: 20, className: "extra", classNames: { legend: "lg" } }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity((h) => Fieldset(h, props as any).children(h.p("Body")), m(MFieldset, props, m("p", null, "Body"))))
  }
})

describe("Fieldset radius", () => {
  it.effect("writes --fieldset-radius", () =>
    expectParity(
      (h) => Fieldset(h, { radius: "xl" }).attr("radius", "xl"),
      m(MFieldset, { radius: "xl" })
    ))
})
