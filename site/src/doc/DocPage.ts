/**
 * One docs page, as mantine.dev's `MdxPage`: the header (title, description,
 * import, source and Mantine links), then the Documentation, Props and Styles
 * API tabs, with a table of contents beside the documentation.
 *
 * Each page is its own chunk: `App.ts` loads the page's Markdown, demos and
 * their sources with `Component.lazy` and builds the page with `makeDocPage`.
 */
import { Head, UiSchema } from "@effect/ui"
import { Html, HtmlHead, Markdown } from "@effect/ui/html"
import { Schema } from "effect"
import {
  Alert,
  Anchor,
  Badge,
  Code,
  Stack,
  Table,
  TableOfContents,
  TableTbody,
  TableTd,
  TableTh,
  TableThead,
  TableTr,
  Tabs,
  Text,
  Title
} from "mantine-effect"
import { GithubLogoIcon, InfoIcon, WarningIcon } from "#icons"
import type { PageEntry } from "virtual:docs-pages"
import { mantineHref, sourceHref } from "../config.ts"
import { propsTables } from "../generated/props.ts"
import { stylesApiData } from "../generated/stylesApi.ts"
import { CodeHighlight } from "./CodeHighlight.ts"
import { type DemoModule, DemoView } from "./Demo.ts"
import { docsViews, slugify } from "./markdown.ts"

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
// Props and Styles API tables
// ---------------------------------------------------------------------------

const table = { withTableBorder: true, verticalSpacing: "xs", horizontalSpacing: "sm" } as const

const dataTable = <Msg>(h: Html.H<Msg>, head: ReadonlyArray<string>, rows: ReadonlyArray<ReadonlyArray<unknown>>) =>
  h.div.class("docs-table").children(
    Table(h, table).children(
      TableThead(h, { table }).children(
        TableTr(h, { table }).children(...head.map((cell) => TableTh(h, { table }).children(cell)))
      ),
      TableTbody(h, { table }).children(
        ...rows.map((row) => TableTr(h, { table }).children(...row.map((cell) => TableTd(h, { table }).children(cell as string))))
      )
    )
  )

const inline = <Msg>(h: Html.H<Msg>, text: string) =>
  text.split(/(`[^`]+`)/g).map((part) => (part.startsWith("`") && part.endsWith("`") ? Code(h).children(part.slice(1, -1)) : part))

const BASE_PROPS: Record<string, string> = {
  BoxProps: "style props (`m`, `p`, `c`, `bg`, `w`, `h`…) and `className`, `style`, `hiddenFrom`, `visibleFrom`, `mod`",
  StylesApiProps: "Styles API props: `classNames`, `styles`, `vars`, `unstyled`, `attributes`",
  ThemeProps: "`theme`, the theme from `createMantine` (the default theme otherwise)",
  PolymorphicProps: "`component` and `renderRoot`, which change the root element"
}

export const PropsTableView = <Msg>(h: Html.H<Msg>, component: string) => {
  const doc = propsTables[component]
  if (doc === undefined) return Text(h, { c: "dimmed" }).children(`No props table for ${component}.`)
  const bases = doc.extends.filter((name) => BASE_PROPS[name] !== undefined)
  return Stack(h, { gap: "xs", mb: "xl" }).children(
    Title(h, { order: 3, attributes: { root: { id: slugify(`${component} props`) } } }).children(`${component}Options`),
    dataTable(
      h,
      ["Name", "Type", "Description"],
      doc.props.map((prop) => [
        h.span.children(Code(h).children(prop.name), prop.required ? h.span.class("docs-required").children(" *") : null),
        Code(h, { className: "docs-type" }).children(prop.type),
        h.span.children(...inline(h, prop.description ?? ""))
      ])
    ),
    bases.length === 0
      ? null
      : Text(h, { size: "sm", c: "dimmed" }).children(
        "Also accepts ",
        ...bases.flatMap((name, index) => [index === 0 ? "" : "; ", ...inline(h, BASE_PROPS[name]!)]),
        "."
      ),
    Text(h, { size: "xs", c: "dimmed" }).children(
      "Read from ",
      Anchor(h, { href: sourceHref(doc.file), target: "_blank", size: "xs" }).children(doc.file),
      "."
    )
  )
}

export const StylesApiView = <Msg>(h: Html.H<Msg>, component: string) => {
  const data = stylesApiData[component]
  if (data === undefined) return Text(h, { c: "dimmed" }).children(`No Styles API data for ${component}.`)
  const vars = Object.entries(data.vars ?? {}).flatMap(([selector, entries]) =>
    Object.entries(entries).map(([name, description]) => [selector, name, description] as const)
  )
  return Stack(h, { gap: "md", mb: "xl" }).children(
    Title(h, { order: 2, attributes: { root: { id: slugify(`${component} selectors`) } } }).children(`${component} selectors`),
    dataTable(
      h,
      ["Selector", "Static selector", "Description"],
      Object.entries(data.selectors).map(([selector, description]) => [
        Code(h).children(selector),
        Code(h).children(`.mantine-${component}-${selector}`),
        h.span.children(...inline(h, description))
      ])
    ),
    vars.length === 0 ? null : Title(h, { order: 2 }).children(`${component} CSS variables`),
    vars.length === 0
      ? null
      : dataTable(
        h,
        ["Selector", "Variable", "Description"],
        vars.map(([selector, name, description]) => [Code(h).children(selector), Code(h).children(name), h.span.children(...inline(h, description))])
      ),
    (data.modifiers ?? []).length === 0 ? null : Title(h, { order: 2 }).children(`${component} data attributes`),
    (data.modifiers ?? []).length === 0
      ? null
      : dataTable(
        h,
        ["Selector", "Attribute", "Condition", "Value"],
        (data.modifiers ?? []).map((modifier) => [
          Code(h).children(Array.isArray(modifier.selector) ? modifier.selector.join(", ") : String(modifier.selector)),
          Code(h).children(modifier.modifier),
          h.span.children(...inline(h, modifier.condition ?? "–")),
          h.span.children(...inline(h, modifier.value ?? "–"))
        ])
      )
  )
}

// ---------------------------------------------------------------------------
// The page
// ---------------------------------------------------------------------------

const DocTab = Schema.Literals(["docs", "props", "styles-api"])

const DocPageMessage = UiSchema.TaggedEnum({
  SelectedTab: { tab: DocTab }
})

const list = (value: string | undefined) =>
  (value ?? "").split(",").map((part) => part.trim()).filter((part) => part !== "")

const headerRow = <Msg>(h: Html.H<Msg>, label: string, value: unknown) =>
  h.div.class("docs-header-row").children(
    Text(h, { size: "sm", c: "dimmed", className: "docs-header-label" }).children(label),
    h.div.class("docs-header-value").children(value as string)
  )

export const makeDocPage = (page: LoadedPage) => {
  const { entry, demos, sources } = page
  const document = Markdown.decodeDocument(page.document)
  const props = list(entry.props)
  const styles = list(entry.styles)
  const imports = props.length === 0 ? [] : [props[0]!]
  return Html.component({
    name: "DocPage",
    model: Schema.Struct({ tab: DocTab }),
    message: DocPageMessage
  }).make({
    init: () => ({ tab: "docs" as const }),
    update: ($, message) => DocPageMessage.match(message, { SelectedTab: ({ tab }) => $.evolve({ tab }) }),
    head: () => [Head.title(entry.title), HtmlHead.meta({ name: "description", content: entry.description })],
    view: (h, model) => {
      type Msg = typeof DocPageMessage.Type
      // The build checked every island against `DocsIslands`, so attributes arrive valid.
      const islands: Markdown.Islands<Msg> = {
        Demo: (h, { id = "" }) => DemoView(h, { id, module: demos[id], source: sources[id] }),
        StylesApiSelectors: (h, attributes, _content, occurrence) => sharedView(h, "StylesApiSelectors", attributes, occurrence, islands),
        Polymorphic: (h, attributes, _content, occurrence) => sharedView(h, "Polymorphic", attributes, occurrence, islands),
        GetElementRef: (h, attributes, _content, occurrence) => sharedView(h, "GetElementRef", attributes, occurrence, islands),
        AutoContrast: (h, attributes, _content, occurrence) => sharedView(h, // Mantine's `withVariant={false}`: the component has no filled-only limit.
          attributes.withVariant === "false" ? "AutoContrastAllVariants" : "AutoContrast", attributes, occurrence, islands),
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
        Note: (h, { tone, title }, content) =>
          Alert(h, {
            className: "docs-note",
            variant: "light",
            color: tone === "warning" ? "orange" : tone === "port" ? "violet" : "blue",
            icon: tone === "warning" ? WarningIcon(h, { size: 20 }) : InfoIcon(h, { size: 20 }),
            ...(title === undefined ? {} : { title })
          }).children(...content)
      }

      const docs = h.div.class("docs-with-toc").children(
        h.div.class("docs-content").attr("id", "docs-content").children(
          ...Markdown.viewBlocks(h, document, { views: docsViews<Msg>(), islands })
        ),
        h.nav.class("docs-toc").attr("aria-label", "On this page").children(
          Text(h, { size: "sm", fw: 600, mb: "xs" }).children("On this page"),
          TableOfContents(h, {
            key: `toc-${entry.path}`,
            variant: "light",
            size: "sm",
            radius: "sm",
            minDepthToOffset: 2,
            depthOffset: 16,
            scrollSpyOptions: { selector: "#docs-content :is(h2, h3).docs-heading", scrollHost: "#docs-scroll", offset: 80 },
            getControlProps: ({ data }) => ({
              children: data.value,
              component: h.a.attr("href", `#${data.id}`),
              scrollIntoView: { behavior: "smooth", block: "start" }
            })
          })
        )
      )

      return h.article.class("docs-page").children(
        h.header.class("docs-header").children(
          Title(h, { order: 1, className: "docs-title" }).children(entry.title),
          Text(h, { size: "lg", c: "dimmed", mb: "lg" }).children(entry.description),
          imports.length === 0
            ? null
            : headerRow(h, "Import", CodeHighlight(h, { code: `import { ${imports.join(", ")} } from "mantine-effect"`, key: "import", language: "ts" })),
          entry.source === undefined
            ? null
            : headerRow(
              h,
              "Source",
              Anchor(h, { href: sourceHref(`src/${entry.source}`), target: "_blank", size: "sm" }).children(
                h.span.class("docs-inline-icon").children(GithubLogoIcon(h, { size: 16 }), `src/${entry.source}`)
              )
            ),
          entry.upstream === undefined
            ? null
            : headerRow(
              h,
              "Mantine",
              Anchor(h, { href: mantineHref(entry.upstream), target: "_blank", size: "sm" }).children(
                `mantine.dev/${entry.upstream}`
              )
            ),
          headerRow(h, "Package", Badge(h, { variant: "light", color: "gray", radius: "sm", tt: "none" }).children(entry.package ?? "@mantine/core"))
        ),
        props.length === 0 && styles.length === 0
          ? docs
          : Tabs(h, {
            key: `tabs-${entry.path}`,
            value: model.tab,
            onChange: (tab) => DocPageMessage.SelectedTab({ tab: (tab ?? "docs") as typeof DocTab.Type }),
            variant: "outline",
            tabs: [
              { value: "docs" },
              ...(props.length === 0 ? [] : [{ value: "props" }]),
              ...(styles.length === 0 ? [] : [{ value: "styles-api" }])
            ],
            view: (tabs) => [
              tabs.list({ className: "docs-tabs-list" }).children(
                tabs.tab({ value: "docs" }).children("Documentation"),
                props.length === 0 ? null : tabs.tab({ value: "props" }).children("Props"),
                styles.length === 0 ? null : tabs.tab({ value: "styles-api" }).children("Styles API")
              ),
              tabs.panel({ value: "docs", className: "docs-panel" }).children(docs),
              props.length === 0
                ? null
                : tabs.panel({ value: "props", className: "docs-panel" }).children(...props.map((name) => PropsTableView(h, name))),
              styles.length === 0
                ? null
                : tabs.panel({ value: "styles-api", className: "docs-panel" }).children(
                  sharedView(h, "StylesApiIntro", { component: styles[0]! }),
                  ...styles.map((name) => StylesApiView(h, name))
                )
            ]
          })
      )
    }
  })
}
