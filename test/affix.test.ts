import { Affix as MAffix } from "@mantine/core"
import { describe, it } from "@effect/vitest"
import { Affix, type AffixOptions } from "../src/components/Affix.ts"
import { expectParity, m } from "./parity.ts"

describe("Affix parity", () => {
  // Mantine renders through a Portal, which renders nothing on the server;
  // `withinPortal: false` renders in place, as the port always does.
  const cases: ReadonlyArray<readonly [string, AffixOptions]> = [
    ["default", {}],
    ["position keys and numbers", { position: { top: "md", left: 20 } }],
    ["css lengths, zIndex string", { position: { bottom: "2rem", right: "5%" }, zIndex: "1000" }],
    ["zIndex number", { zIndex: 1 }],
    ["style props, styles api", {
      mt: "xs",
      className: "c",
      style: { color: "red" },
      classNames: { root: "r" },
      styles: { root: { padding: "1px" } },
      mod: "x",
      variant: "v"
    }],
    ["unstyled", { unstyled: true }]
  ]
  for (const [name, props] of cases) {
    it.effect(name, () =>
      expectParity((h) => Affix(h, props).children("x"), m(MAffix, { ...props, withinPortal: false }, "x")))
  }
})
