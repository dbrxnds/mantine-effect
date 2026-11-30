import { Marquee as MMarquee } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { Marquee } from "../src/components/Marquee.ts"
import { expectParity, m } from "./parity.ts"

describe("Marquee parity", () => {
  const cases: ReadonlyArray<[string, Record<string, unknown>]> = [
    ["default", {}],
    ["reverse, pauseOnHover, vertical", { reverse: true, pauseOnHover: true, orientation: "vertical" }],
    ["repeat and duration", { repeat: 2, duration: 5000 }],
    ["repeat 0", { repeat: 0 }],
    ["gap key", { gap: "lg" }],
    ["gap number", { gap: 12 }],
    ["no fade edges", { fadeEdges: false }],
    ["fade color and size", { fadeEdgeColor: "red", fadeEdgeSize: "20%" }],
    ["styles api and style props", {
      className: "c",
      classNames: { root: "r", content: "ct", group: "g" },
      styles: { group: { color: "red" }, content: { padding: "1px" } },
      style: { margin: "2px" },
      mt: "md",
      mod: { tone: "x" },
      variant: "v"
    }],
    ["unstyled", { unstyled: true }],
    ["responsive style props", { p: { base: "xs", md: "xl" } }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity(
        (h) => Marquee(h, props as any).children("a", h.b("b")),
        m(MMarquee, props, "a", m("b", null, "b"))
      ))
  }

  it.effect("vars override", () =>
    expectParity(
      (h) => Marquee(h, { vars: () => ({ root: { "--marquee-gap": "3px" } }) }).children("a"),
      m(MMarquee, { vars: () => ({ root: { "--marquee-gap": "3px" } }) }, "a")
    ))
})
