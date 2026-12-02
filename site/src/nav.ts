/**
 * The docs' navigation, as mantine.dev's `mdx-nav-data.ts`: the header's
 * sections (Get started, Theming & Styles, Components, Extensions), each with
 * the categories its sidebar lists, in Mantine's order. A page's section comes
 * from its path, its category from its frontmatter `group`.
 *
 * mantine.dev also has Hooks and Form sections: `@mantine/hooks` is React's
 * (the port's Models, Commands and Subscriptions do its work) and `@mantine/form`
 * isn't ported, so they have no section here.
 */
import { type PageEntry, pages } from "virtual:docs-pages"

export type SectionId = "gettingStarted" | "theming" | "components" | "extensions"

export interface NavCategory {
  /** `""` for the section's lead page, listed without a title (Mantine's `category: ''`). */
  readonly category: string
  readonly pages: ReadonlyArray<PageEntry>
}

export interface NavSection {
  readonly id: SectionId
  readonly label: string
  /** The page the header's link opens. */
  readonly link: string
  readonly categories: ReadonlyArray<NavCategory>
}

/** mantine.dev's `THEMING_PAGES_GROUP` order, by path. */
const THEMING_ORDER = [
  "theming/mantine-provider",
  "theming/theme-object",
  "theming/colors",
  "theming/color-schemes",
  "theming/typography",
  "theming/default-props"
]

const STYLING_ORDER = [
  "styles/styles-overview",
  "styles/mantine-styles",
  "styles/css-files-list",
  "styles/global-styles",
  "styles/css-variables",
  "styles/css-variables-list",
  "styles/rem",
  "styles/style",
  "styles/responsive",
  "styles/styles-api",
  "styles/data-attributes",
  "styles/variants-sizes",
  "styles/style-props",
  "styles/color-functions",
  "styles/rtl",
  "styles/unstyled"
]

const COMPONENT_CATEGORIES = [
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
]

/** Titles the sidebar shows in place of the page's own, as mantine.dev's nav data does. */
const NAV_TITLES: Readonly<Record<string, string>> = {
  "core/package": "Get started"
}

export const navTitle = (page: PageEntry) => NAV_TITLES[page.path] ?? page.title

export const sectionOf = (path: string): SectionId =>
  path.startsWith("core/")
    ? "components"
    : path.startsWith("theming/") || path.startsWith("styles/")
    ? "theming"
    : path.startsWith("x/")
    ? "extensions"
    : "gettingStarted"

const byOrder = (order: ReadonlyArray<string>) => (a: PageEntry, b: PageEntry) => {
  const rank = (page: PageEntry) => {
    const index = order.indexOf(page.path)
    return index === -1 ? order.length : index
  }
  return rank(a) - rank(b) || a.title.localeCompare(b.title)
}

const byTitle = (a: PageEntry, b: PageEntry) => navTitle(a).localeCompare(navTitle(b))

const byPageOrder = (a: PageEntry, b: PageEntry) =>
  Number(a.order ?? 100) - Number(b.order ?? 100) || a.title.localeCompare(b.title)

const inSection = (id: SectionId) => pages.filter((page) => sectionOf(page.path) === id)

const category = (category: string, list: ReadonlyArray<PageEntry>): ReadonlyArray<NavCategory> =>
  list.length === 0 ? [] : [{ category, pages: list }]

const components = inSection("components")

export const NAV: ReadonlyArray<NavSection> = [
  {
    id: "gettingStarted",
    label: "Get started",
    link: "getting-started",
    categories: category("Overview", [...inSection("gettingStarted")].sort(byPageOrder))
  },
  {
    id: "theming",
    label: "Theming & Styles",
    link: "theming/mantine-provider",
    categories: [
      ...category("Theming", inSection("theming").filter((page) => page.path.startsWith("theming/")).sort(byOrder(THEMING_ORDER))),
      ...category("Styling", inSection("theming").filter((page) => page.path.startsWith("styles/")).sort(byOrder(STYLING_ORDER)))
    ]
  },
  {
    id: "components",
    label: "Components",
    link: "core/package",
    categories: [
      ...category("", components.filter((page) => page.path === "core/package")),
      ...COMPONENT_CATEGORIES.flatMap((name) => category(name, components.filter((page) => page.group === name).sort(byTitle))),
      // A page whose group isn't one of Mantine's still gets listed.
      ...category(
        "Other",
        components.filter((page) => page.path !== "core/package" && !COMPONENT_CATEGORIES.includes(page.group)).sort(byTitle)
      )
    ]
  },
  {
    id: "extensions",
    label: "Extensions",
    link: "x/notifications",
    categories: category("Other extensions", [...inSection("extensions")].sort(byTitle))
  }
]

/** Every page in sidebar order: the previous and next links at the bottom of a page follow it. */
export const NAV_PAGES: ReadonlyArray<PageEntry> = NAV.flatMap((section) => section.categories.flatMap((c) => c.pages))

export const siblings = (path: string) => {
  const index = NAV_PAGES.findIndex((page) => page.path === path)
  return index === -1
    ? { prev: undefined, next: undefined }
    : { prev: NAV_PAGES[index - 1], next: NAV_PAGES[index + 1] }
}
