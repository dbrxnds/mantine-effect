/**
 * The docs app: the shell (header, sidebar, color scheme) around the page the
 * route names. Built with the port itself, as mantine.dev is with Mantine.
 */
import { Command, Component, Head, Mount, Router, UiSchema } from "@effect/ui"
import { Html, HtmlHead, type Markdown } from "@effect/ui/html"
import { Effect, Schema, Stream } from "effect"
import {
  ActionIcon,
  Anchor,
  AppShell,
  AppShellHeader,
  AppShellMain,
  AppShellNavbar,
  AppShellSection,
  Badge,
  Box,
  Burger,
  Button,
  Center,
  Group,
  Loader,
  MantineProvider,
  MantineProviderMessage,
  NavLink,
  Notifications,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
  Tooltip
} from "mantine-effect"
import { ArrowRightIcon, GithubLogoIcon, MagnifyingGlassIcon, MoonIcon, SunIcon } from "#icons"
import { type PageEntry, pages } from "virtual:docs-pages"
import { MANTINE_VERSION, REPOSITORY } from "./config.ts"
import type { DemoModule } from "./doc/Demo.ts"
import { makeDocPage } from "./doc/DocPage.ts"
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
// Navigation
// ---------------------------------------------------------------------------

const GROUPS = [
  "Getting started",
  "Theming",
  "Styles",
  "Layout",
  "Inputs",
  "Combobox",
  "Buttons",
  "Navigation",
  "Feedback",
  "Overlays",
  "Data display",
  "Typography",
  "Miscellaneous",
  "Extensions"
]

const groupIndex = (group: string) => {
  const index = GROUPS.indexOf(group)
  return index === -1 ? GROUPS.length : index
}

const navGroups = (filter: string) => {
  const query = filter.trim().toLowerCase()
  const matching = pages.filter((entry) =>
    query === "" || entry.title.toLowerCase().includes(query) || entry.description.toLowerCase().includes(query)
  )
  const groups = [...new Set(matching.map((entry) => entry.group))].sort((a, b) => groupIndex(a) - groupIndex(b) || a.localeCompare(b))
  return groups.map((group) => ({
    group,
    pages: matching
      .filter((entry) => entry.group === group)
      .sort((a, b) => Number(a.order ?? 100) - Number(b.order ?? 100) || a.title.localeCompare(b.title))
  }))
}

// ---------------------------------------------------------------------------
// Shell
// ---------------------------------------------------------------------------

const Navigation = Router.navigable(DocsRoute)

/**
 * The page scrolls in `#docs-scroll`, below the header, not in the window: a
 * popup whose target scrolls under the header is then clipped, and hides as
 * Mantine's `hideDetached` hides it. The Router scrolls the window, so a new
 * page starts at the top here. A `#hash` it scrolls into view itself.
 */
/**
 * Keeps the window itself at 0. Popups sit in the top layer at page
 * coordinates, so one whose target is far down `#docs-scroll` makes the page
 * taller than the viewport, and `scrollIntoView` (a table of contents link, a
 * `#hash`) would scroll the window under the header too. `site.css` stops the
 * wheel and keys; this undoes programmatic scrolls.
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

const ScrollContentToTop = Command.make("ScrollContentToTop", { mode: "switch" }, () =>
  Effect.sync(() => {
    if (window.location.hash === "") document.getElementById("docs-scroll")?.scrollTo(0, 0)
  }))

const ShellMessage = UiSchema.TaggedEnum({
  ChangedRoute: { route: DocsRoute },
  ToggledNavbar: {},
  ChangedFilter: { filter: Schema.String },
  ClickedColorScheme: {},
  ClickedHome: {}
})

const Shell = Html.component({
  name: "Shell",
  props: Schema.Struct({ route: DocsRoute }),
  model: Schema.Struct({ route: DocsRoute, navbarOpened: Schema.Boolean, filter: Schema.String }),
  message: ShellMessage,
  reads: { mantine: MantineProvider }
}).make({
  init: ($) => ({ route: $.props.route, navbarOpened: false, filter: "" }),
  update: ($, message) =>
    ShellMessage.match(message, {
      ChangedRoute: ({ route }) => {
        const step = $.evolve({ route, navbarOpened: false })
        return pagePath(route) === pagePath($.model.route) && route._tag === $.model.route._tag
          ? step
          : step.run(ScrollContentToTop.make().pipe(Command.asNoop))
      },
      ToggledNavbar: () => $.evolve({ navbarOpened: (opened) => !opened }),
      ChangedFilter: ({ filter }) => $.evolve({ filter }),
      ClickedColorScheme: () => $.send(MantineProvider, MantineProviderMessage.RequestedColorSchemeToggle()),
      ClickedHome: () => $.run(Navigation.Home.push().pipe(Command.asNoop))
    }),
  subscriptions: ({ model }) => [
    Router.subscription(DocsRoute, model.route, (route) => ShellMessage.ChangedRoute({ route }))
  ],
  head: () => [Head.titleTemplate((title) => `${title} · mantine-effect`), HtmlHead.lang("en")],
  view: (h, model) => {
    const dark = h.reads.mantine.computedColorScheme === "dark"
    const current = pagePath(model.route)
    const entry = current === undefined ? undefined : byPath.get(current)
    return AppShell(h, {
      header: { height: 60 },
      navbar: { width: 280, breakpoint: "md", collapsed: { mobile: !model.navbarOpened } },
      padding: 0,
      children: (appShell) => [
        AppShellHeader(h, { appShell, className: "docs-app-header" }).children(
          Group(h, { h: "100%", px: "md", justify: "space-between", wrap: "nowrap" }).children(
            Group(h, { gap: "sm", wrap: "nowrap" }).children(
              Burger(h, {
                opened: model.navbarOpened,
                hiddenFrom: "md",
                size: "sm",
                attributes: { root: { "aria-label": "Toggle navigation" } }
              }).on("click", ShellMessage.ToggledNavbar()),
              h.a.class("docs-logo").attr("href", DocsRoute.Home.href()).children(
                h.span.class("docs-logo-mark").children("M"),
                h.span.children("mantine-effect")
              ),
              Badge(h, { variant: "light", radius: "sm", visibleFrom: "xs" }).children(`Mantine ${MANTINE_VERSION}`)
            ),
            Group(h, { gap: "xs", wrap: "nowrap" }).children(
              Tooltip(h, {
                key: "github",
                label: "Source on GitHub",
                children: ActionIcon(h, {
                  variant: "default",
                  size: "lg",
                  component: h.a.attr("href", REPOSITORY).attr("target", "_blank").attr("aria-label", "Source on GitHub")
                }).children(GithubLogoIcon(h, { size: 20 }))
              }),
              Tooltip(h, {
                key: "color-scheme",
                label: dark ? "Light mode" : "Dark mode",
                children: ActionIcon(h, {
                  variant: "default",
                  size: "lg",
                  onPress: ShellMessage.ClickedColorScheme(),
                  attributes: { root: { "aria-label": "Toggle color scheme" } }
                }).children(dark ? SunIcon(h, { size: 20 }) : MoonIcon(h, { size: 20 }))
              })
            )
          )
        ),
        AppShellNavbar(h, { appShell, className: "docs-navbar" }).children(
          AppShellSection(h, { appShell, p: "md", pb: "xs" }).children(
            TextInput(h, {
              placeholder: "Search components",
              value: model.filter,
              onChange: (filter) => ShellMessage.ChangedFilter({ filter }),
              leftSection: MagnifyingGlassIcon(h, { size: 16 }),
              attributes: { input: { "aria-label": "Search components" } }
            })
          ),
          AppShellSection(h, { appShell, grow: true, className: "docs-nav-scroll", px: "xs", pb: "xl" }).children(
            ...navGroups(model.filter).map(({ group, pages }) =>
              Box(h, { mb: "md" }).children(
                Text(h, { size: "xs", fw: 700, tt: "uppercase", c: "dimmed", px: "sm", mb: 4, className: "docs-nav-group" }).children(group),
                ...pages.map((page) =>
                  NavLink(h, {
                    href: pageHref(page.path),
                    label: page.title,
                    active: page.path === current,
                    variant: "light",
                    className: "docs-nav-link"
                  })
                )
              )
            )
          )
        ),
        AppShellMain(h, { appShell, className: "docs-main" }).children(
          h.div.class("docs-scroll").attr("id", "docs-scroll").onMount(PinWindowScroll()).children(
          model.route._tag === "Home"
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
          )
        )
      ]
    })
  }
})

const NotFound = <Msg>(h: Html.H<Msg>) =>
  Stack(h, { align: "center", py: 80, gap: "md" }).children(
    Title(h, { order: 1 }).children("Page not found"),
    Text(h, { c: "dimmed" }).children("There is no page at this address."),
    Button(h, { component: h.a.attr("href", DocsRoute.Home.href()), variant: "light" }).children("Back to the docs")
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
      Badge(h, { variant: "light", size: "lg", radius: "sm" }).children(`Mantine ${MANTINE_VERSION} · Effect UI`),
      Title(h, { order: 1, className: "docs-home-title" }).children("Mantine, ported to Effect UI"),
      Text(h, { size: "xl", c: "dimmed" }).children(
        "All of @mantine/core and @mantine/notifications on @effect/ui, with no React: Mantine's components, theme and CSS, with Models, messages and Commands."
      ),
      Group(h, { gap: "sm" }).children(
        Button(h, { size: "md", component: h.a.attr("href", pageHref("getting-started")), rightSection: ArrowRightIcon(h, { size: 16 }) }).children(
          "Get started"
        ),
        Button(h, { size: "md", variant: "default", component: h.a.attr("href", pageHref("core/button")) }).children("Browse components")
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
      props: { defaultColorScheme: "auto" },
      view: () =>
        Notifications(h, {
          position: "top-right",
          children: Shell(h, { props: { route } })
        })
    })
})
