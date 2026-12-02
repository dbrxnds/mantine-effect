// The docs' navigation, as mantine.dev's: every page is in exactly one section's
// sidebar, each header section opens a page of its own, the previous and next
// links follow the sidebar, and search finds pages by title first.
import { assert, describe, it } from "@effect/vitest"
import { pages } from "virtual:docs-pages"
import { NAV, NAV_PAGES, sectionOf, siblings } from "../site/src/nav.ts"
import { searchPages } from "../site/src/App.ts"

describe("docs navigation", () => {
  it("lists every page once, in the section its path names", () => {
    const listed = NAV_PAGES.map((page) => page.path)
    assert.deepStrictEqual([...listed].sort(), pages.map((page) => page.path).sort())
    assert.strictEqual(new Set(listed).size, listed.length)
    for (const section of NAV) {
      for (const category of section.categories) {
        for (const page of category.pages) assert.strictEqual(sectionOf(page.path), section.id, page.path)
      }
    }
  })

  it("opens each section on one of its own pages", () => {
    for (const section of NAV) {
      assert.isTrue(section.categories.some((category) => category.pages.some((page) => page.path === section.link)), section.id)
    }
  })

  it("keeps Mantine's component categories and theming order", () => {
    const components = NAV.find((section) => section.id === "components")!
    assert.deepStrictEqual(components.categories.map((category) => category.category), [
      "",
      "Layout",
      "Inputs",
      "Combobox",
      "Buttons",
      "Navigation",
      "Feedback",
      "Overlays",
      "Data display",
      "Typography",
      "Miscellaneous"
    ])
    const theming = NAV.find((section) => section.id === "theming")!
    assert.strictEqual(theming.categories[0]!.pages[0]!.path, "theming/mantine-provider")
    assert.strictEqual(theming.categories[1]!.pages[0]!.path, "styles/styles-overview")
  })

  it("links the previous and next pages in sidebar order", () => {
    const { prev, next } = siblings("core/badge")
    assert.strictEqual(prev?.path, "core/background-image")
    assert.strictEqual(next?.path, "core/card")
    assert.isUndefined(siblings(NAV_PAGES[0]!.path).prev)
  })

  it("ranks a title match above a description match", () => {
    const results = searchPages("select").map((page) => page.path)
    assert.strictEqual(results[0], "core/select")
    assert.isTrue(results.includes("core/multi-select"))
    assert.deepStrictEqual(searchPages("no page has this"), [])
  })
})
