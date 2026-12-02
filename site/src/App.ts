/**
 * The docs app, as mantine.dev's `Shell`: the header (logo, links, version,
 * search, controls and the section tabs), the sidebar of the current section,
 * and the page the route names. Built with the port itself, as mantine.dev is
 * with Mantine.
 */
import { Command, Component, Head, Mount, Router, UiSchema, type View } from "@effect/ui"
import { Html, HtmlHead, HtmlKeyboard, HtmlSubscription, type Markdown } from "@effect/ui/html"
import { Effect, Schema, Stream } from "effect"
import {
  Anchor,
  Box,
  Burger,
  Button,
  Center,
  Group,
  Loader,
  MantineProvider,
  MantineProviderMessage,
  Modal,
  Notifications,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
  Tooltip,
  UnstyledButton
} from "mantine-effect"
import {
  ArrowRightIcon,
  ArrowSquareOutIcon,
  HeartFillIcon,
  MagnifyingGlassIcon,
  MoonIcon,
  SunIcon,
  TextAlignLeftIcon,
  TextAlignRightIcon
} from "#icons"
import { type PageEntry, pages } from "virtual:docs-pages"
import { MANTINE_VERSION, PORT_VERSION, REPOSITORY } from "./config.ts"
import type { DemoModule } from "./doc/Demo.ts"
import { makeDocPage } from "./doc/DocPage.ts"
import { GithubMark } from "./doc/marks.ts"
import { NAV, type NavSection, navTitle, sectionOf } from "./nav.ts"
import { DocsRoute, pageHref, pagePath } from "./routes.ts"

// ---------------------------------------------------------------------------
// Pages, each in its own chunk
// ---------------------------------------------------------------------------

const contents = import.meta.glob<Markdown.DocumentEncoded>(["../content/**/*.md", "!../content/_shared/**"], {
  import: "default"
})
const demoModules = import.meta.glob<DemoModule>("../demos/**/*.ts")
const demoSources = import.meta.glob<string>("../demos/**/*.ts", { query: "?raw", import: "default" })

const loadPage = async (entry: PageEntry) => {
  const prefix = `../demos/${entry.path}/`
  const ids = Object.keys(demoModules).filter((file) => file.startsWith(prefix) && !file.slice(prefix.length).includes("/"))
  const [document, demos, sources] = await Promise.all([
    contents[`../content/${entry.path}.md`]!(),
    Promise.all(ids.map((file) => demoModules[file]!())),
    Promise.all(ids.map((file) => demoSources[file]!()))
  ])
  const id = (file: string) => file.slice(prefix.length).replace(/\.ts$/, "")
  return makeDocPage({
    entry,
    document,
    demos: Object.fromEntries(ids.map((file, index) => [id(file), demos[index]!])),
    sources: Object.fromEntries(ids.map((file, index) => [id(file), sources[index]!]))
  })
}

const byPath = new Map(pages.map((entry) => [entry.path, entry]))
const lazyPages = new Map<string, ReturnType<typeof lazyPage>>()
const lazyPage = (entry: PageEntry) => Component.lazy(`Page_${entry.path.replace(/[^A-Za-z0-9]+/g, "_")}`, () => loadPage(entry))
const pageComponent = (entry: PageEntry) => {
  let page = lazyPages.get(entry.path)
  if (page === undefined) {
    page = lazyPage(entry)
    lazyPages.set(entry.path, page)
  }
  return page
}

// ---------------------------------------------------------------------------
// Search: mantine.dev's Spotlight, over every page's title and description
// ---------------------------------------------------------------------------

const SEARCH_LIMIT = 12

export const searchPages = (query: string): ReadonlyArray<PageEntry> => {
  const q = query.trim().toLowerCase()
  if (q === "") return pages.filter((page) => page.path.startsWith("core/") && page.path !== "core/package").slice(0, SEARCH_LIMIT)
  const scored = pages.flatMap((page) => {
    const title = navTitle(page).toLowerCase()
    const score = title === q ? 0 : title.startsWith(q) ? 1 : title.includes(q) ? 2 : page.description.toLowerCase().includes(q) ? 3 : -1
    return score === -1 ? [] : [{ page, score }]
  })
  return scored.sort((a, b) => a.score - b.score || a.page.title.localeCompare(b.page.title)).slice(0, SEARCH_LIMIT).map(({ page }) => page)
}

// ---------------------------------------------------------------------------
// Scrolling
// ---------------------------------------------------------------------------

const Navigation = Router.navigable(DocsRoute)

const navigateTo = (path: string) => {
  const [first, second] = path.split("/")
  return second === undefined
    ? Navigation.Top.push({ params: { slug: first! } })
    : Navigation.Section.push({ params: { section: first!, slug: second } })
}

/**
 * The page scrolls in `#docs-scroll`, below the header, not in the window: a
 * popup whose target scrolls under the header is then clipped, and hides as
 * Mantine's `hideDetached` hides it. This keeps the window itself at 0. Popups
 * sit in the top layer at page coordinates, so one whose target is far down
 * `#docs-scroll` makes the page taller than the viewport, and `scrollIntoView`
 * (a table of contents link, a `#hash`) would scroll the window under the
 * header too. `site.css` stops the wheel and keys; this undoes programmatic
 * scrolls.
 */
const PinWindowScroll = Mount.makeStream("PinWindowScroll", {}, (node: HTMLElement) =>
  Stream.callback<never>(() =>
    Effect.acquireRelease(
      Effect.sync(() => {
        const view = node.ownerDocument.defaultView
        if (view === null) return () => {}
        const reset = () => {
          if (view.scrollX !== 0 || view.scrollY !== 0) view.scrollTo(0, 0)
        }
        view.addEventListener("scroll", reset)
        return () => view.removeEventListener("scroll", reset)
      }),
      (remove) => Effect.sync(remove)
    )
  ))

/**
 * The sidebar shows its active link, as mantine.dev's `DocsNavbar` does when
 * it mounts, and again when the page changes another way (search, the
 * previous and next links). After the frame that draws the new active link.
 */
const RevealActiveLink = Mount.make("RevealActiveLink", { args: { path: Schema.String } }, (node: HTMLElement, _args, changes) => {
  const reveal = Effect.sync(() => {
    const view = node.ownerDocument.defaultView
    view?.requestAnimationFrame(() => node.querySelector("[data-active]")?.scrollIntoView({ block: "nearest" }))
  })
  return reveal.pipe(
    Effect.andThen(Stream.runForEach(changes, () => reveal)),
    Effect.andThen(Effect.never)
  )
})

const ScrollContentToTop = Command.make("ScrollContentToTop", { mode: "switch" }, () =>
  Effect.sync(() => {
    if (window.location.hash === "") document.getElementById("docs-scroll")?.scrollTo(0, 0)
  }))

/** mantine.dev keeps the visitor's color scheme across visits, under Mantine's localStorage key. */
const COLOR_SCHEME_KEY = "mantine-color-scheme-value"

const SaveColorScheme = Command.make("SaveColorScheme", { args: { colorScheme: Schema.Literals(["light", "dark"]) } }, ({ colorScheme }) =>
  Effect.sync(() => {
    try {
      window.localStorage.setItem(COLOR_SCHEME_KEY, colorScheme)
    } catch {
      // Storage can be unavailable (private mode): the choice then lasts for the visit.
    }
  }))

/** The scheme saved by an earlier visit, read once as the page starts. */
const savedColorScheme = (): "light" | "dark" | undefined => {
  try {
    const value = typeof window === "undefined" ? null : window.localStorage.getItem(COLOR_SCHEME_KEY)
    return value === "light" || value === "dark" ? value : undefined
  } catch {
    return undefined
  }
}

/** mantine.dev's `DirectionControl`: Mantine's CSS has its RTL rules on `[dir="rtl"]`. */
const SetDirection = Command.make("SetDirection", { args: { dir: Schema.Literals(["ltr", "rtl"]) } }, ({ dir }) =>
  Effect.sync(() => {
    document.documentElement.setAttribute("dir", dir)
  }))

// ---------------------------------------------------------------------------
// Shell
// ---------------------------------------------------------------------------

const ShellMessage = UiSchema.TaggedEnum({
  ChangedRoute: { route: DocsRoute },
  ToggledNavbar: {},
  ClickedColorScheme: {},
  ClickedDirection: {},
  OpenedSearch: {},
  ClosedSearch: {},
  ChangedQuery: { query: Schema.String },
  MovedSearchSelection: { by: Schema.Number },
  PickedSearchResult: {}
})
type ShellMessage = typeof ShellMessage.Type

const MAIN_LINKS = [
  { label: "Mantine", link: "https://mantine.dev" },
  { label: "Effect UI", link: "https://github.com/Effect-TS/ui" },
  { label: "Support Mantine", link: "https://mantine.dev/support/" }
]

const headerControl = <Msg>(
  h: Html.H<Msg>,
  options: { readonly key: string; readonly tooltip: string; readonly className?: string; readonly href?: string; readonly onPress?: Msg },
  icon: View.Input<Msg>
) =>
  Tooltip(h, {
    key: options.key,
    label: options.tooltip,
    openDelay: 600,
    closeDelay: 100,
    children: UnstyledButton(h, {
      className: `docs-header-control${options.className === undefined ? "" : ` ${options.className}`}`,
      ...(options.href === undefined ? {} : { href: options.href }),
      ...(options.onPress === undefined ? {} : { onPress: options.onPress }),
      attributes: {
        root: {
          "aria-label": options.tooltip,
          ...(options.href === undefined ? {} : { target: "_blank", rel: "noopener noreferrer" })
        }
      }
    }).children(icon)
  })

const categoriesList = <Msg>(h: Html.H<Msg>, section: NavSection, current: string | undefined, hideEmpty: boolean) =>
  h.div.class("docs-nav-categories").children(
    ...section.categories.map((category) =>
      hideEmpty && category.category === ""
        ? null
        : h.div.class("docs-nav-category").children(
          category.category === "" ? null : h.div.class("docs-nav-category-title").children(category.category),
          h.div.children(
            ...category.pages.map((page) =>
              h.a
                .class("docs-nav-link")
                .attr("href", pageHref(page.path))
                .attr("data-active", page.path === current ? "true" : undefined)
                .attr("aria-current", page.path === current ? "page" : undefined)
                .children(navTitle(page))
            )
          )
        )
    )
  )

const Shell = Html.component({
  name: "Shell",
  props: Schema.Struct({ route: DocsRoute }),
  model: Schema.Struct({
    route: DocsRoute,
    navbarOpened: Schema.Boolean,
    searchOpened: Schema.Boolean,
    query: Schema.String,
    selected: Schema.Number,
    dir: Schema.Literals(["ltr", "rtl"])
  }),
  message: ShellMessage,
  reads: { mantine: MantineProvider }
}).make({
  init: ($) => ({ route: $.props.route, navbarOpened: false, searchOpened: false, query: "", selected: 0, dir: "ltr" as const }),
  update: ($, message) =>
    ShellMessage.match(message, {
      ChangedRoute: ({ route }) => {
        const step = $.evolve({ route, navbarOpened: false, searchOpened: false })
        return pagePath(route) === pagePath($.model.route) && route._tag === $.model.route._tag
          ? step
          : step.run(ScrollContentToTop.make().pipe(Command.asNoop))
      },
      ToggledNavbar: () => $.evolve({ navbarOpened: (opened) => !opened }),
      ClickedColorScheme: () => {
        const colorScheme = $.reads.mantine.computedColorScheme === "dark" ? "light" as const : "dark" as const
        return $.send(MantineProvider, MantineProviderMessage.RequestedColorScheme({ colorScheme }))
          .run(SaveColorScheme.make({ colorScheme }).pipe(Command.asNoop))
      },
      ClickedDirection: () => {
        const dir = $.model.dir === "ltr" ? "rtl" as const : "ltr" as const
        return $.evolve({ dir }).run(SetDirection.make({ dir }).pipe(Command.asNoop))
      },
      OpenedSearch: () => $.evolve({ searchOpened: true, query: "", selected: 0 }),
      ClosedSearch: () => $.evolve({ searchOpened: false }),
      ChangedQuery: ({ query }) => $.evolve({ query, selected: 0 }),
      MovedSearchSelection: ({ by }) => {
        const count = searchPages($.model.query).length
        return count === 0 ? $.model : $.evolve({ selected: ($.model.selected + by + count) % count })
      },
      PickedSearchResult: () => {
        const page = searchPages($.model.query)[$.model.selected]
        return page === undefined ? $.model : $.evolve({ searchOpened: false }).run(navigateTo(page.path).pipe(Command.asNoop))
      }
    }),
  subscriptions: ({ model }) => [
    Router.subscription(DocsRoute, model.route, (route) => ShellMessage.ChangedRoute({ route })),
    // mantine.dev's Spotlight shortcut.
    HtmlSubscription.shortcuts([
      { key: "k", mod: true, message: ShellMessage.OpenedSearch(), whileTyping: true },
      { key: "/", message: ShellMessage.OpenedSearch() }
    ], { preventDefault: true })
  ],
  head: () => [Head.titleTemplate((title) => `${title} | mantine-effect`), HtmlHead.lang("en")],
  view: (h, model) => {
    const dark = h.reads.mantine.computedColorScheme === "dark"
    const current = pagePath(model.route)
    const entry = current === undefined ? undefined : byPath.get(current)
    const section = current === undefined || entry === undefined ? undefined : NAV.find((s) => s.id === sectionOf(current))
    const withNavbar = section !== undefined

    const header = h.header.class("docs-header").children(
      h.div.class("docs-container").children(
        h.div.class("docs-header-main").children(
          h.div.class("docs-header-main-wrapper").children(
            Burger(h, {
              opened: model.navbarOpened,
              size: 20,
              lineSize: 2,
              className: "docs-burger",
              attributes: { root: { "aria-label": "Toggle navigation" } }
            }).on("click", ShellMessage.ToggledNavbar()),
            h.div.class("docs-header-main-section").children(
              h.a.class("docs-logo").attr("href", DocsRoute.Home.href()).attr("aria-label", "mantine-effect home page").children(
                h.span.class("docs-logo-mark").children("M"),
                h.span.class("docs-logo-text").children("mantine", h.span.class("docs-logo-accent").children("effect"))
              ),
              h.div.class("docs-main-links").children(
                ...MAIN_LINKS.map(({ label, link }) =>
                  h.a.class("docs-main-link").attr("href", link).attr("target", "_blank").attr("rel", "noopener noreferrer").children(label)
                )
              )
            )
          ),
          h.div.class("docs-desktop-controls").children(
            h.a
              .class("docs-version-control")
              .attr("href", `https://github.com/mantinedev/mantine/releases/tag/${MANTINE_VERSION}`)
              .attr("target", "_blank")
              .attr("rel", "noopener noreferrer")
              .attr("title", `mantine-effect ${PORT_VERSION} ports Mantine ${MANTINE_VERSION}`)
              .children(h.span.children(`v${PORT_VERSION}`), ArrowSquareOutIcon(h, { size: 14, className: "docs-version-icon" })),
            Group(h, { gap: "xs", wrap: "nowrap" }).children(
              UnstyledButton(h, {
                className: "docs-search-control",
                onPress: ShellMessage.OpenedSearch(),
                attributes: { root: { "aria-label": "Search" } }
              }).children(
                Group(h, { gap: "xs", wrap: "nowrap" }).children(
                  MagnifyingGlassIcon(h, { size: 15 }),
                  Text(h, { fz: "sm", c: "dimmed", pr: 80 }).children("Search"),
                  Text(h, { fw: 700, className: "docs-search-shortcut" }).children("Ctrl + K")
                )
              ),
              headerControl(h, { key: "support", tooltip: "Support Mantine", className: "docs-support-control", href: "https://opencollective.com/mantinedev" }, HeartFillIcon(h, { size: 22 })),
              headerControl(h, { key: "github", tooltip: "Source code", href: REPOSITORY }, GithubMark(h, 22)),
              headerControl(
                h,
                { key: "direction", tooltip: `${model.dir === "ltr" ? "RTL" : "LTR"} direction`, onPress: ShellMessage.ClickedDirection() },
                model.dir === "rtl" ? TextAlignLeftIcon(h, { size: 22 }) : TextAlignRightIcon(h, { size: 22 })
              ),
              headerControl(
                h,
                { key: "color-scheme", tooltip: `${dark ? "Light" : "Dark"} mode`, onPress: ShellMessage.ClickedColorScheme() },
                dark ? SunIcon(h, { size: 22 }) : MoonIcon(h, { size: 22 })
              )
            )
          ),
          Group(h, { gap: 5, className: "docs-mobile-controls", wrap: "nowrap" }).children(
            headerControl(h, { key: "search-mobile", tooltip: "Search", onPress: ShellMessage.OpenedSearch() }, MagnifyingGlassIcon(h, { size: 22 })),
            headerControl(
              h,
              { key: "color-scheme-mobile", tooltip: `${dark ? "Light" : "Dark"} mode`, onPress: ShellMessage.ClickedColorScheme() },
              dark ? SunIcon(h, { size: 22 }) : MoonIcon(h, { size: 22 })
            ),
            headerControl(h, { key: "support-mobile", tooltip: "Support Mantine", className: "docs-support-control", href: "https://opencollective.com/mantinedev" }, HeartFillIcon(h, { size: 22 }))
          )
        ),
        h.nav.class("docs-header-nav").attr("aria-label", "Sections").children(
          ...NAV.map((s) =>
            h.a
              .class("docs-header-nav-link")
              .attr("href", pageHref(s.link))
              .attr("data-active", section?.id === s.id ? "true" : undefined)
              .children(s.label)
          )
        )
      )
    )

    const results = searchPages(model.query)
    const search = Modal(h, {
      key: "search",
      opened: model.searchOpened,
      onClose: ShellMessage.ClosedSearch(),
      withCloseButton: false,
      size: 600,
      yOffset: "80px",
      padding: 0,
      radius: "md",
      transitionProps: { transition: "pop", duration: 150 },
      className: "docs-search",
      children: [
        h.div.class("docs-search-field").on(
          "keydown",
          HtmlKeyboard.shortcuts([
            { key: "ArrowDown", message: ShellMessage.MovedSearchSelection({ by: 1 }), whileTyping: true },
            { key: "ArrowUp", message: ShellMessage.MovedSearchSelection({ by: -1 }), whileTyping: true },
            { key: "Enter", message: ShellMessage.PickedSearchResult(), whileTyping: true }
          ]),
          { preventDefault: true }
        ).children(
          TextInput(h, {
            value: model.query,
            onChange: (query) => ShellMessage.ChangedQuery({ query }),
            placeholder: "Search documentation...",
            size: "lg",
            variant: "unstyled",
            leftSection: MagnifyingGlassIcon(h, { size: 20 }),
            attributes: { input: { "aria-label": "Search documentation", "data-autofocus": "true", autocomplete: "off" } }
          })
        ),
        h.div.class("docs-search-actions").attr("role", "listbox").children(
          results.length === 0
            ? Text(h, { c: "dimmed", ta: "center", py: "xl" }).children("Nothing found...")
            : null,
          ...results.map((page, index) =>
            h.a
              .class("docs-search-action")
              .attr("href", pageHref(page.path))
              .attr("role", "option")
              .attr("data-selected", index === model.selected ? "true" : undefined)
              .attr("aria-selected", index === model.selected ? "true" : "false")
              .children(
                h.span.class("docs-search-action-label").children(navTitle(page)),
                h.span.class("docs-search-action-description").children(page.description)
              )
          )
        )
      ]
    })

    const page = model.route._tag === "Home"
      ? HomePage(h)
      : entry === undefined
      ? NotFound(h)
      : pageComponent(entry)(h, {
        key: entry.path,
        fallback: (result) =>
          result._tag === "Failure"
            ? Center(h, { mih: 300 }).children(Text(h, { c: "red" }).children("Couldn't load this page."))
            : Center(h, { mih: 300 }).children(Loader(h, {}))
      })

    return h.div.class("docs-shell").children(
      header,
      model.navbarOpened
        ? h.nav.class("docs-mobile-navbar").attr("aria-label", "Documentation").children(
          ...NAV.map((s) => categoriesList(h, s, current, true))
        )
        : null,
      h.div.class("docs-scroll").attr("id", "docs-scroll").onMount(PinWindowScroll()).children(
        h.div.class("docs-container").attr("data-with-navbar", withNavbar ? "true" : undefined).children(
          h.div.class("docs-inner").children(
            section === undefined
              ? null
              : h.nav
                .class("docs-navbar")
                .attr("aria-label", section.label)
                .onMount(RevealActiveLink({ path: current ?? "" }))
                .children(categoriesList(h, section, current, false)),
            h.main.class("docs-content").children(page)
          )
        ),
        DocsFooter(h)
      ),
      search
    )
  }
})

const NotFound = <Msg>(h: Html.H<Msg>) =>
  Stack(h, { align: "center", py: 80, gap: "md" }).children(
    Title(h, { order: 1, className: "docs-font-primary" }).children("Page not found"),
    Text(h, { c: "dimmed" }).children("There is no page at this address."),
    Button(h, { component: h.a.attr("href", DocsRoute.Home.href()), variant: "light" }).children("Back to the docs")
  )

const FOOTER_GROUPS = [
  {
    title: "About",
    links: [
      { label: "Mantine", link: "https://mantine.dev" },
      { label: "Support Mantine", link: "https://mantine.dev/support/" },
      { label: "Effect UI", link: "https://github.com/Effect-TS/ui" }
    ]
  },
  {
    title: "Project",
    links: [
      { label: "Source code", link: REPOSITORY },
      { label: "Releases", link: `${REPOSITORY}/releases` },
      { label: "Issues", link: `${REPOSITORY}/issues` }
    ]
  }
]

/** mantine.dev's `DocsFooter`, with the credit this port owes Mantine. */
const DocsFooter = <Msg>(h: Html.H<Msg>) =>
  h.footer.class("docs-footer").children(
    h.div.class("docs-footer-container").children(
      h.div.class("docs-footer-inner").children(
        h.div.class("docs-footer-logo-section").children(
          h.span.class("docs-logo-text").children("mantine", h.span.class("docs-logo-accent").children("effect")),
          Text(h, { fz: "sm", className: "docs-footer-description" }).children(
            "A direct port of Mantine to Effect UI. Mantine's components, design, CSS, docs and demos are the work of Vitaly Rtishchev and the Mantine contributors."
          )
        ),
        h.div.class("docs-footer-groups").children(
          ...FOOTER_GROUPS.map((group) =>
            h.div.class("docs-footer-group").children(
              Text(h, { className: "docs-footer-group-title" }).children(group.title),
              ...group.links.map(({ label, link }) =>
                h.a.class("docs-footer-link").attr("href", link).attr("target", "_blank").attr("rel", "noopener noreferrer").children(label)
              )
            )
          )
        )
      ),
      h.div.class("docs-footer-after").children(
        Text(h, { size: "xs", c: "dimmed" }).children(
          "Mantine is MIT licensed, © Vitaly Rtishchev. This port follows every Mantine release and won't split away from it."
        )
      )
    )
  )

const FEATURES = [
  ["Mantine's DOM and CSS", "Every port renders the same elements, classes, data attributes and CSS variables, so Mantine's own stylesheet styles it."],
  ["The Effect UI way", "Your Model owns every value, interactions are messages, and timers and DOM work are Commands, Subscriptions and mounts."],
  ["Checked against React", "Parity tests render each port next to real @mantine/core in React and compare the DOM trees."],
  ["Follows every release", "A daily job ports each Mantine release and its docs, and publishes the same version number."]
] as const

const HomePage = <Msg>(h: Html.H<Msg>) =>
  Box(h, { className: "docs-home" }).children(
    Stack(h, { gap: "lg", maw: 760 }).children(
      Text(h, { className: "docs-home-eyebrow" }).children(`Mantine ${MANTINE_VERSION} · Effect UI`),
      Title(h, { order: 1, className: "docs-home-title" }).children("Mantine, ported to Effect UI"),
      Text(h, { size: "xl", c: "dimmed" }).children(
        "All of @mantine/core and @mantine/notifications on @effect/ui, with no React: Mantine's components, theme and CSS, with Models, messages and Commands."
      ),
      Group(h, { gap: "sm" }).children(
        Button(h, { size: "md", radius: "md", component: h.a.attr("href", pageHref("getting-started")), rightSection: ArrowRightIcon(h, { size: 16 }) }).children(
          "Get started"
        ),
        Button(h, { size: "md", radius: "md", variant: "default", component: h.a.attr("href", pageHref("core/package")) }).children("Components")
      )
    ),
    SimpleGrid(h, { cols: { base: 1, sm: 2 }, spacing: "lg", mt: 60, maw: 1000 }).children(
      ...FEATURES.map(([title, text]) =>
        Box(h, { className: "docs-feature" }).children(
          Text(h, { fw: 600, mb: 4 }).children(title),
          Text(h, { c: "dimmed", size: "sm" }).children(text)
        )
      )
    ),
    Box(h, { className: "docs-feature", mt: 60, maw: 1000 }).children(
      Text(h, { fw: 600, mb: 4 }).children("A direct port of Mantine. All credit to Mantine."),
      Text(h, { c: "dimmed", size: "sm" }).children(
        "Mantine's components, design, CSS, docs and demos are the work of Vitaly Rtishchev and the Mantine contributors. This project only translates them to Effect UI. It is not a fork and won't split away: it follows every Mantine release, version for version, and Mantine stays the source of truth. Mantine's CSS is imported from the @mantine packages, and every page here links to its original on ",
        Anchor(h, { href: "https://mantine.dev", target: "_blank", size: "sm" }).children("mantine.dev"),
        ". If Mantine is useful to you, ",
        Anchor(h, { href: "https://mantine.dev/support/", target: "_blank", size: "sm" }).children("support Mantine"),
        "."
      )
    ),
    Text(h, { c: "dimmed", size: "sm", mt: "md" }).children(`${pages.length} pages · Mantine is MIT licensed, © Vitaly Rtishchev`)
  )

// ---------------------------------------------------------------------------
// Root
// ---------------------------------------------------------------------------

export const App = Html.component({
  name: "App",
  props: Schema.Struct({ route: DocsRoute }),
  model: Schema.Struct({ route: DocsRoute }),
  message: Schema.Never
}).make({
  init: ($) => ({ route: $.props.route }),
  update: ($) => $.model,
  view: (h, { route }) =>
    MantineProvider(h, {
      // mantine.dev's `defaultColorScheme="light"`. Its `fontFamilyMonospace` is in site.css.
      props: { defaultColorScheme: savedColorScheme() ?? "light" },
      view: () =>
        Notifications(h, {
          position: "top-right",
          children: Shell(h, { props: { route } })
        })
    })
})

export type { ShellMessage }
