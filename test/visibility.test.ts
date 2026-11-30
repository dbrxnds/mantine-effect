// `hiddenFrom` / `visibleFrom`: the port ships Mantine's MantineClasses rules
// with the responsive rules. Compared with the <style> real MantineProvider writes.
import { MantineProvider as ReactMantineProvider } from "@mantine/core"
import { assert, describe, it } from "@effect/vitest"
import * as fs from "node:fs"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { createMantine, visibilityCss } from "../src/index.ts"

const mantineClasses = (theme?: Record<string, unknown>) => {
  const html = renderToStaticMarkup(createElement(ReactMantineProvider, theme === undefined ? {} : { theme }, null))
  const match = /<style data-mantine-styles="classes"[^>]*>([\s\S]*?)<\/style>/.exec(html)
  return match?.[1] ?? ""
}

describe("hiddenFrom / visibleFrom", () => {
  it("matches MantineProvider's classes for the default breakpoints", () => {
    assert.strictEqual(visibilityCss(createMantine().theme), mantineClasses())
  })

  it("matches for custom px breakpoints", () => {
    const breakpoints = { xs: "400px", sm: "700px", md: "1000px", lg: "1300px", xl: "1600px" }
    assert.strictEqual(visibilityCss(createMantine({ breakpoints }).theme), mantineClasses({ breakpoints }))
  })

  it("ships in styles.css through responsive.css", () => {
    const css = fs.readFileSync(new URL("../src/styles/responsive.css", import.meta.url), "utf8")
    assert.include(css, mantineClasses())
  })
})
