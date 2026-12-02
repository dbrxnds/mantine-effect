/**
 * One docs page, as mantine.dev's `MdxPage`: `MdxPageHeader` (title,
 * description and links), then `MdxTabs` (Documentation, Props and Styles API,
 * with the table of contents beside the documentation) or, for a page with no
 * props, `MdxRawContent`. `MdxSiblings` links the previous and next pages.
 *
 * Each page is its own chunk: `App.ts` loads the page's Markdown, demos and
 * their sources with `Component.lazy` and builds the page with `makeDocPage`.
 */
import { Head, UiSchema, type View } from "@effect/ui"
import { Html, HtmlHead, Markdown } from "@effect/ui/html"
import { Schema } from "effect"
import {
  Alert,
  Anchor,
  Code,
  Table,
  TableOfContents,
  TableScrollContainer,
  TableTbody,
  TableTd,
  TableTh,
  TableThead,
  TableTr,
  Tabs,
  Text,
  TextInput,
  Title
} from "mantine-effect"
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BookOpenIcon,
  CodeIcon,
  FileTextIcon,
  InfoIcon,
  MagnifyingGlassIcon,
  PencilSimpleIcon,
  SlidersHorizontalIcon,
  WarningIcon
} from "#icons"
import type { PageEntry } from "virtual:docs-pages"
import { editHref, mantineHref, sourceHref } from "../config.ts"
import { siblings, navTitle } from "../nav.ts"
import { pageHref } from "../routes.ts"
import { propsTables } from "../generated/props.ts"
import { stylesApiData } from "../generated/stylesApi.ts"
import { type DemoModule, DemoView } from "./Demo.ts"
import { docsViews, slugify } from "./markdown.ts"
import { GithubMark, NpmMark } from "./marks.ts"

export interface LoadedPage {
  readonly entry: PageEntry
  readonly document: Markdown.DocumentEncoded
  /** Demo modules by id: `usage` for `site/demos/core/badge/usage.ts`. */
  readonly demos: Readonly<Record<string, DemoModule>>
  readonly sources: Readonly<Record<string, string>>
}

// ---------------------------------------------------------------------------
// Shared snippets: mantine.dev's MdxSharedContent, as Markdown templates
// ---------------------------------------------------------------------------

const shared = import.meta.glob<Markdown.DocumentEncoded>("../../content/_shared/*.md", {
  eager: true,
  import: "default"
})

const kebab = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase()

const sharedView = <Msg>(
  h: Html.H<Msg>,
  name: string,
  attributes: Readonly<Record<string, string>>,
  occurrence = 0,
  islands: Markdown.Islands<Msg> = {}
) => {
  const document = shared[`../../content/_shared/${kebab(name)}.md`]
  if (document === undefined) return h.div.class("docs-demo-missing").children(`Missing shared snippet: ${name}`)
  return h.div.class("docs-shared").children(
    ...Markdown.viewBlocks(h, Markdown.decodeDocument(document), {
      views: docsViews<Msg>({ package: "mantine-effect", ...attributes }, `${kebab(name)}-${occurrence}`),
      islands
    })
  )
}

// ---------------------------------------------------------------------------
// Props and Styles API tables, as mantine.dev's PropsTable and StylesApiTable
// ---------------------------------------------------------------------------

/** mantine.dev's `TableInlineCode`. */
const inlineCode = <Msg>(h: Html.H<Msg>, text: string) => h.span.class("docs-table-code").children(text)

/** Text with `code` spans, as mantine.dev's `HtmlText` draws a description's `<code>`. */
const inline = <Msg>(h: Html.H<Msg>, text: string) =>
  text.split(/(`[^`]+`)/g).map((part) => (part.startsWith("`") && part.endsWith("`") ? Code(h).children(part.slice(1, -1)) : part))

const fixedTable = <Msg>(
  h: Html.H<Msg>,
  head: ReadonlyArray<string>,
  rows: ReadonlyArray<View.Input<Msg>>,
  fixed = true
) =>
  TableScrollContainer(h, {
    minWidth: 800,
    type: "native",
    children: Table(h, fixed ? { layout: "fixed" } : {}).children(
      TableThead(h).children(
        TableTr(h).children(
          ...head.map((cell, index) =>
            TableTh(h, fixed && index === 0 ? { w: 210 } : fixed && index === 1 ? { w: 310 } : {}).children(cell)
          )
        )
      ),
      TableTbody(h).children(...rows)
    )
  })

/** Splits Mantine's `@default x` (the port's JSDoc keeps it) off a description. */
const splitDefault = (description: string) => {
  const match = /\s*@default\s+([\s\S]+)$/.exec(description)
  return match === null
    ? { text: description, defaultValue: undefined }
    : { text: description.slice(0, match.index), defaultValue: match[1]!.trim() }
}

const matchesQuery = (query: string, ...fields: ReadonlyArray<string>) => {
  const q = query.trim().toLowerCase()
  return q === "" || fields.some((field) => field.toLowerCase().includes(q))
}

const propRows = <Msg>(h: Html.H<Msg>, component: string, query: string) => {
  const doc = propsTables[component]
  if (doc === undefined) return []
  return doc.props
    .filter((prop) => matchesQuery(query, prop.name, prop.type, prop.description ?? ""))
    .map((prop) => {
      const { text, defaultValue } = splitDefault(prop.description ?? "")
      return TableTr(h).children(
        TableTd(h, { style: { whiteSpace: "nowrap" } }).children(
          h.span.class("docs-prop-name").attr("title", prop.name).children(prop.name),
          prop.required ? Text(h, { component: "sup", c: "red" }).children(" *") : null
        ),
        TableTd(h).children(inlineCode(h, prop.type)),
        TableTd(h).children(
          Text(h, { fz: "sm", component: "span", display: "block" }).children(...inline(h, text)),
          defaultValue === undefined
            ? null
            : Text(h, { fz: "sm", component: "span", display: "block" }).children("Default value: ", Code(h).children(defaultValue))
        )
      )
    })
}

const BASE_PROPS: Record<string, string> = {
  BoxProps: "style props (`m`, `p`, `c`, `bg`, `w`, `h`…) and `className`, `style`, `hiddenFrom`, `visibleFrom`, `mod`",
  StylesApiProps: "Styles API props: `classNames`, `styles`, `vars`, `unstyled`, `attributes`",
  ThemeProps: "`theme`, the theme from `createMantine` (the default theme otherwise)",
  PolymorphicProps: "`component` and `renderRoot`, which change the root element"
}

const basesNote = <Msg>(h: Html.H<Msg>, component: string) => {
  const doc = propsTables[component]
  const bases = doc === undefined ? [] : doc.extends.filter((name) => BASE_PROPS[name] !== undefined)
  return bases.length === 0
    ? null
    : Text(h, { size: "sm", c: "dimmed", className: "docs-props-bases" }).children(
      "Also accepts ",
      ...bases.flatMap((name, index) => [index === 0 ? "" : "; ", ...inline(h, BASE_PROPS[name]!)]),
      "."
    )
}

/** A props table in the prose: `::PropsTable{component="Badge"}`. */
export const PropsTableView = <Msg>(h: Html.H<Msg>, component: string) =>
  propsTables[component] === undefined
    ? Text(h, { c: "dimmed" }).children(`No props table for ${component}.`)
    : h.div.class("docs-props-inline").children(fixedTable(h, ["Name", "Type", "Description"], propRows(h, component, "")), basesNote(h, component))

const StylesTab = Schema.Literals(["selectors", "variables", "modifiers"])

const stylesApiTable = <Msg>(
  h: Html.H<Msg>,
  component: string,
  tab: typeof StylesTab.Type,
  onTab: (tab: typeof StylesTab.Type) => Msg
) => {
  const data = stylesApiData[component]
  if (data === undefined) return Text(h, { c: "dimmed" }).children(`No Styles API data for ${component}.`)
  const vars = Object.entries(data.vars ?? {})
  const modifiers = data.modifiers ?? []
  const hasConditions = modifiers.some((modifier) => modifier.condition !== undefined)
  const hasValues = modifiers.some((modifier) => modifier.value !== undefined)
  return h.div.class("docs-styles-group").children(
    Title(h, { order: 3, className: "docs-styles-title" }).children(`${component} Styles API`),
    Tabs(h, {
      key: `styles-${component}`,
      value: tab,
      onChange: (value) => onTab((value ?? "selectors") as typeof StylesTab.Type),
      variant: "pills",
      radius: "md",
      tabs: [
        { value: "selectors" },
        ...(vars.length === 0 ? [] : [{ value: "variables" }]),
        ...(modifiers.length === 0 ? [] : [{ value: "modifiers" }])
      ],
      view: (tabs) => [
        tabs.list({ mod: { "with-radius": true } }).children(
          tabs.tab({ value: "selectors", className: "docs-styles-tab" }).children("Selectors"),
          vars.length === 0 ? null : tabs.tab({ value: "variables", className: "docs-styles-tab" }).children("CSS variables"),
          modifiers.length === 0 ? null : tabs.tab({ value: "modifiers", className: "docs-styles-tab" }).children("Data attributes")
        ),
        tabs.panel({ value: "selectors", className: "docs-styles-panel" }).children(
          fixedTable(
            h,
            ["Selector", "Static selector", "Description"],
            Object.entries(data.selectors).map(([selector, description]) =>
              TableTr(h).children(
                TableTd(h).children(selector),
                TableTd(h).children(inlineCode(h, `.mantine-${component}-${selector}`)),
                TableTd(h).children(...inline(h, description))
              )
            )
          )
        ),
        vars.length === 0
          ? null
          : tabs.panel({ value: "variables", className: "docs-styles-panel" }).children(
            fixedTable(
              h,
              ["Selector", "Variable", "Description"],
              vars.flatMap(([selector, entries]) =>
                Object.entries(entries).map(([name, description], index) =>
                  TableTr(h).children(
                    index === 0 ? TableTd(h, { attributes: { td: { rowspan: String(Object.keys(entries).length) } } }).children(selector) : null,
                    TableTd(h).children(inlineCode(h, name)),
                    TableTd(h).children(...inline(h, description))
                  )
                )
              )
            )
          ),
        modifiers.length === 0
          ? null
          : tabs.panel({ value: "modifiers", className: "docs-styles-panel" }).children(
            fixedTable(
              h,
              ["Selector", "Attribute", ...(hasConditions ? ["Condition"] : []), ...(hasValues ? ["Value"] : [])],
              modifiers.map((modifier) =>
                TableTr(h).children(
                  TableTd(h).children(Array.isArray(modifier.selector) ? modifier.selector.join(", ") : String(modifier.selector)),
                  TableTd(h).children(inlineCode(h, modifier.modifier)),
                  hasConditions ? TableTd(h).children(...inline(h, modifier.condition ?? "–")) : null,
                  hasValues ? TableTd(h).children(...inline(h, modifier.value ?? "–")) : null
                )
              )
            )
          )
      ]
    })
  )
}

// ---------------------------------------------------------------------------
// The page
// ---------------------------------------------------------------------------

const DocTab = Schema.Literals(["docs", "props", "styles-api"])

const DocPageMessage = UiSchema.TaggedEnum({
  SelectedTab: { tab: DocTab },
  ChangedPropsQuery: { query: Schema.String },
  SelectedStylesTab: { component: Schema.String, tab: StylesTab }
})

const list = (value: string | undefined) =>
  (value ?? "").split(",").map((part) => part.trim()).filter((part) => part !== "")

/** mantine.dev's `LinkItem` in `MdxPageHeader`. */
const linkItem = <Msg>(h: Html.H<Msg>, label: string, icon: View.Input<Msg>, link: string, text: string) =>
  h.div.class("docs-page-header-item").children(
    Text(h, { fz: "sm", className: "docs-page-header-label" }).children(label),
    h.div.class("docs-page-header-link-wrapper").children(
      Anchor(h, { href: link, fz: "sm", className: "docs-page-header-link", target: "_blank", rel: "noopener noreferrer" }).children(
        h.div.class("docs-page-header-icon").children(icon),
        text
      )
    )
  )

/** mantine.dev's `MdxSiblings`. */
const pageSiblings = <Msg>(h: Html.H<Msg>, path: string) => {
  const { prev, next } = siblings(path)
  return h.div.class("docs-siblings").children(
    prev === undefined
      ? h.span
      : h.a.class("docs-sibling").attr("href", pageHref(prev.path)).children(
        ArrowLeftIcon(h, { className: "docs-sibling-icon" }),
        Text(h, { className: "docs-sibling-title" }).children(navTitle(prev))
      ),
    next === undefined
      ? null
      : h.a.class("docs-sibling").attr("href", pageHref(next.path)).children(
        Text(h, { className: "docs-sibling-title" }).children(navTitle(next)),
        ArrowRightIcon(h, { className: "docs-sibling-icon" })
      )
  )
}

/** Pages mantine.dev shows without its header (`hideHeader` in its data). */
const HIDE_HEADER = new Set(["core/package"])

export const makeDocPage = (page: LoadedPage) => {
  const { entry, demos, sources } = page
  const document = Markdown.decodeDocument(page.document)
  const props = list(entry.props)
  const styles = list(entry.styles)
  const withTabs = props.length > 0 || styles.length > 0
  return Html.component({
    name: "DocPage",
    model: Schema.Struct({
      tab: DocTab,
      propsQuery: Schema.String,
      stylesTabs: Schema.Record(Schema.String, StylesTab)
    }),
    message: DocPageMessage
  }).make({
    init: () => ({ tab: "docs" as const, propsQuery: "", stylesTabs: {} }),
    update: ($, message) =>
      DocPageMessage.match(message, {
        SelectedTab: ({ tab }) => $.evolve({ tab }),
        ChangedPropsQuery: ({ query }) => $.evolve({ propsQuery: query }),
        SelectedStylesTab: ({ component, tab }) => $.evolve({ stylesTabs: (tabs) => ({ ...tabs, [component]: tab }) })
      }),
    head: () => [Head.title(entry.title), HtmlHead.meta({ name: "description", content: entry.description })],
    view: (h, model) => {
      type Msg = typeof DocPageMessage.Type
      // The build checked every island against `DocsIslands`, so attributes arrive valid.
      const islands: Markdown.Islands<Msg> = {
        Demo: (h, { id = "" }) => DemoView(h, { id, module: demos[id], source: sources[id] }),
        StylesApiSelectors: (h, attributes, _content, occurrence) => sharedView(h, "StylesApiSelectors", attributes, occurrence, islands),
        Polymorphic: (h, attributes, _content, occurrence) => sharedView(h, "Polymorphic", attributes, occurrence, islands),
        GetElementRef: (h, attributes, _content, occurrence) => sharedView(h, "GetElementRef", attributes, occurrence, islands),
        AutoContrast: (h, attributes, _content, occurrence) =>
          // Mantine's `withVariant={false}`: the component has no filled-only limit.
          sharedView(h, attributes.withVariant === "false" ? "AutoContrastAllVariants" : "AutoContrast", attributes, occurrence, islands),
        Gradient: (h, attributes, _content, occurrence) => sharedView(h, "Gradient", attributes, occurrence, islands),
        InputFeatures: (h, attributes, _content, occurrence) => sharedView(h, "InputFeatures", { element: "input", ...attributes }, occurrence, islands),
        InputAccessibility: (h, attributes, _content, occurrence) => sharedView(h, "InputAccessibility", attributes, occurrence, islands),
        InputSections: (h, attributes, _content, occurrence) => sharedView(h, "InputSections", attributes, occurrence, islands),
        ComboboxProps: (h, attributes, _content, occurrence) => sharedView(h, "ComboboxProps", attributes, occurrence, islands),
        ComboboxData: (h, attributes, _content, occurrence) => sharedView(h, "ComboboxData", attributes, occurrence, islands),
        ComboboxFiltering: (h, attributes, _content, occurrence) => sharedView(h, "ComboboxFiltering", attributes, occurrence, islands),
        ComboboxLargeData: (h, attributes, _content, occurrence) => sharedView(h, "ComboboxLargeData", attributes, occurrence, islands),
        ComboboxDisclaimer: (h, attributes, _content, occurrence) => sharedView(h, "ComboboxDisclaimer", attributes, occurrence, islands),
        ClearSectionMode: (h, attributes, _content, occurrence) => sharedView(h, "ClearSectionMode", attributes, occurrence, islands),
        WrapperProps: (h, attributes, _content, occurrence) => sharedView(h, "WrapperProps", attributes, occurrence, islands),
        TargetComponent: (h, attributes, _content, occurrence) => sharedView(h, "TargetComponent", attributes, occurrence, islands),
        FlexboxGapSupport: (h, attributes, _content, occurrence) => sharedView(h, "FlexboxGapSupport", attributes, occurrence, islands),
        PropsTable: (h, { component = "" }) => PropsTableView(h, component),
        // mantine.dev draws a blockquote as `MdxInfo`; the port's notes are the same callout.
        Note: (h, { tone, title }, content) =>
          Alert(h, {
            className: "docs-note",
            variant: "light",
            radius: "md",
            color: tone === "warning" ? "orange" : tone === "port" ? "violet" : "blue",
            icon: tone === "warning" ? WarningIcon(h, { size: 28 }) : InfoIcon(h, { size: 28 }),
            ...(title === undefined ? {} : { title })
          }).children(...content)
      }

      const tableOfContents = (withTabsAbove: boolean) =>
        h.nav.class("docs-toc").attr("data-with-tabs", withTabsAbove ? "true" : undefined).attr("aria-label", "Table of contents").children(
          h.div.class("docs-toc-inner").children(
            Text(h, { className: "docs-toc-title" }).children("Table of contents"),
            h.div.class("docs-toc-scroll").children(
              TableOfContents(h, {
                key: `toc-${entry.path}`,
                variant: "none",
                size: "sm",
                radius: "sm",
                minDepthToOffset: 2,
                depthOffset: 20,
                className: "docs-toc-items",
                scrollSpyOptions: { selector: "#mdx :is(h2, h3).docs-heading", scrollHost: "#docs-scroll", offset: 100 },
                getControlProps: ({ data }) => ({
                  children: data.value,
                  className: "docs-toc-link",
                  component: h.a.attr("href", `#${data.id}`),
                  scrollIntoView: { behavior: "smooth", block: "start" }
                })
              }),
              withTabsAbove
                ? null
                : h.a.class("docs-toc-edit").attr("href", editHref(entry.path)).attr("target", "_blank").attr("rel", "noopener noreferrer").children(
                  PencilSimpleIcon(h, { size: 18, className: "docs-toc-edit-icon" }),
                  h.span.children("Edit this page")
                )
            )
          )
        )

      const body = [
        ...Markdown.viewBlocks(h, document, { views: docsViews<Msg>(), islands }),
        pageSiblings(h, entry.path)
      ]

      const header = HIDE_HEADER.has(entry.path)
        ? null
        : h.div.class("docs-page-header").attr("data-with-tabs", withTabs ? "true" : undefined).children(
          h.div.class("docs-page-header-inner").attr("data-with-tabs", withTabs ? "true" : undefined).children(
            Title(h, { className: "docs-page-title" }).children(entry.title),
            Text(h, { className: "docs-page-description" }).children(entry.description),
            entry.source === undefined
              ? null
              : linkItem(h, "Source", GithubMark(h, 14), sourceHref(`src/${entry.source}`), "View source code"),
            entry.upstream === undefined
              ? null
              : linkItem(h, "Mantine", BookOpenIcon(h, { size: 14 }), mantineHref(entry.upstream), "Original documentation"),
            withTabs ? linkItem(h, "Docs", PencilSimpleIcon(h, { size: 14 }), editHref(entry.path), "Edit this page") : null,
            entry.source === undefined && !withTabs
              ? null
              : linkItem(
                h,
                "Package",
                NpmMark(h, 14),
                `https://www.npmjs.com/package/${entry.package ?? "@mantine/core"}`,
                entry.package ?? "@mantine/core"
              )
          )
        )

      if (!withTabs) {
        // mantine.dev's `MdxRawContent`.
        return h.div.class("docs-page").children(
          header,
          h.div.class("docs-page-base").children(
            h.div.class("docs-raw-wrapper").children(
              h.div.class("docs-raw-container").attr("id", "mdx").children(...body),
              h.div.class("docs-raw-toc").children(tableOfContents(false))
            )
          )
        )
      }

      const tabIcon = (icon: View.Input<Msg>) => h.span.class("docs-tab-icon").children(icon)
      const stylesTab = (component: string) => model.stylesTabs[component] ?? "selectors"

      return h.div.class("docs-page").children(
        header,
        h.div.class("docs-page-base").children(
          Tabs(h, {
            key: `tabs-${entry.path}`,
            value: model.tab,
            onChange: (tab) => DocPageMessage.SelectedTab({ tab: (tab ?? "docs") as typeof DocTab.Type }),
            variant: "pills",
            radius: "md",
            keepMounted: false,
            tabs: [
              { value: "docs" },
              ...(props.length === 0 ? [] : [{ value: "props" }]),
              ...(styles.length === 0 ? [] : [{ value: "styles-api" }])
            ],
            view: (tabs) => [
              h.div.class("docs-tabs-wrapper").children(
                tabs.list().children(
                  tabs.tab({ value: "docs", className: "docs-tab" }).children(
                    h.div.class("docs-tab-inner").children(tabIcon(FileTextIcon(h, { size: 20 })), "Documentation")
                  ),
                  props.length === 0
                    ? null
                    : tabs.tab({ value: "props", className: "docs-tab" }).children(
                      h.div.class("docs-tab-inner").children(tabIcon(CodeIcon(h, { size: 20 })), "Props")
                    ),
                  styles.length === 0
                    ? null
                    : tabs.tab({ value: "styles-api", className: "docs-tab" }).children(
                      h.div.class("docs-tab-inner").children(tabIcon(SlidersHorizontalIcon(h, { size: 20 })), "Styles API")
                    )
                )
              ),
              tabs.panel({ value: "docs" }).children(
                h.div.class("docs-content-wrapper").children(
                  h.div.class("docs-tab-main").attr("id", "mdx").attr("data-with-toc", "true").children(...body),
                  h.div.class("docs-tab-toc").children(tableOfContents(true))
                )
              ),
              props.length === 0
                ? null
                : tabs.panel({ value: "props" }).children(
                  h.div.class("docs-tab-content").children(
                    h.div.class("docs-props-list").children(
                      TextInput(h, {
                        className: "docs-props-search",
                        value: model.propsQuery,
                        onChange: (query) => DocPageMessage.ChangedPropsQuery({ query }),
                        leftSection: MagnifyingGlassIcon(h, { size: 22, className: "docs-props-search-icon" }),
                        placeholder: "Search props",
                        radius: "md",
                        size: "lg",
                        pt: 7,
                        attributes: { input: { "aria-label": "Search props" } }
                      }),
                      ...props.map((name) => {
                        const rows = propRows(h, name, model.propsQuery)
                        return rows.length === 0
                          ? null
                          : h.div.class("docs-props-section").children(
                            Title(h, { order: 2, className: "docs-props-title", attributes: { root: { id: slugify(`${name} props`) } } }).children(
                              `${name} props`
                            ),
                            fixedTable(h, ["Name", "Type", "Description"], rows),
                            basesNote(h, name)
                          )
                      }),
                      props.every((name) => propRows(h, name, model.propsQuery).length === 0)
                        ? Text(h, { className: "docs-props-nothing" }).children("Nothing found...")
                        : null
                    )
                  )
                ),
              styles.length === 0
                ? null
                : tabs.panel({ value: "styles-api" }).children(
                  h.div.class("docs-tab-content").children(
                    h.div.class("docs-styles-header").children(
                      Title(h, { order: 2, className: "docs-styles-main-title" }).children("Styles API"),
                      sharedView(h, "StylesApiIntro", { component: styles[0]! })
                    ),
                    ...styles.map((name) =>
                      stylesApiTable(h, name, stylesTab(name), (tab) => DocPageMessage.SelectedStylesTab({ component: name, tab }))
                    )
                  )
                )
            ]
          })
        )
      )
    }
  })
}

