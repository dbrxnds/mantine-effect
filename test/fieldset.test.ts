import { Fieldset as MFieldset } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { Fieldset } from "../src/components/Fieldset.ts"
import { expectParity, m } from "./parity.ts"

describe("Fieldset parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["legend", { legend: "Personal information" }],
    ["filled", { variant: "filled", legend: "Info" }],
    ["unstyled", { variant: "unstyled", legend: "Info" }],
    ["disabled", { disabled: true, legend: "Info" }],
    ["name id", { name: "person", id: "fs" }],
    ["style props", { mt: "md", p: 20, className: "extra", classNames: { legend: "lg" } }],
    ["responsive style props", { p: { base: "xs", md: "xl" }, maw: { base: 300, lg: 600 } }],
    ["styles", { styles: { legend: { color: "red" }, root: { color: "blue" } }, legend: "L" }],
    ["unstyled prop", { unstyled: true, legend: "L" }],
    ["mod", { mod: { custom: true } }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity((h) => Fieldset(h, props as any).children(h.p("Body")), m(MFieldset, props, m("p", null, "Body"))))
  }
  // Mantine also writes `radius` on the <fieldset> as a DOM attribute (a prop it
  // leaks): dropped from Mantine's side.
  for (const radius of ["xl", 10] as const) {
    it.effect(`radius ${radius}`, () =>
      expectParity(
        (h) => Fieldset(h, { radius, legend: "L" }).children(h.p("Body")),
        m(MFieldset, { radius, legend: "L" }, m("p", null, "Body")),
        { mantineQuirks: ["radius"] }
      ))
  }
})
