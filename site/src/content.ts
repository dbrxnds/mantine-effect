/**
 * The docs' Markdown vocabulary: the frontmatter every page has and the
 * islands a page can place in its prose. The Vite config checks the source
 * against these while it builds, and `doc/DocPage.ts` decodes them while it
 * renders, so a page can't use a field or an island nobody draws.
 *
 * The islands mirror the MDX components of mantine.dev, by the same names, so
 * a page ports line by line: `<Demo data={BadgeDemos.usage} />` becomes
 * `::Demo{id="usage"}`, and `<Polymorphic component="Badge" … />` becomes
 * `::Polymorphic{component="Badge" …}`.
 */
import { Schema } from "effect"

const component = Schema.String
const optional = Schema.optionalKey(Schema.String)

export const DocsIslands = {
  /** A demo from `site/demos/<page path>/<id>.ts`, drawn with its source. */
  Demo: Schema.Struct({ id: Schema.String }),
  /** mantine.dev's shared paragraphs, rewritten for this port (`doc/shared.ts`). */
  StylesApiSelectors: Schema.Struct({ component }),
  Polymorphic: Schema.Struct({ component, defaultElement: optional, changeToElement: optional, withNext: optional }),
  GetElementRef: Schema.Struct({ component, refType: optional, package: optional }),
  AutoContrast: Schema.Struct({ component, withVariant: optional }),
  Gradient: Schema.Struct({ component }),
  InputFeatures: Schema.Struct({ component, element: optional }),
  InputAccessibility: Schema.Struct({ component, package: optional }),
  InputSections: Schema.Struct({ component }),
  ComboboxProps: Schema.Struct({ component }),
  ComboboxData: Schema.Struct({ component }),
  ComboboxFiltering: Schema.Struct({ component }),
  ComboboxLargeData: Schema.Struct({ component }),
  ComboboxDisclaimer: Schema.Struct({ component }),
  ClearSectionMode: Schema.Struct({ component }),
  WrapperProps: Schema.Struct({ component }),
  TargetComponent: Schema.Struct({ component }),
  FlexboxGapSupport: Schema.Struct({ component }),
  /** The props table of one of the port's `*Options` interfaces (`generated/props.json`). */
  PropsTable: Schema.Struct({ component }),
  /** A callout around Markdown: `:::Note{tone="warning"}` … `:::`. */
  Note: Schema.Struct({ tone: Schema.optionalKey(Schema.Literals(["info", "warning", "port"])), title: optional })
}

export const DocsFrontmatter = Schema.Struct({
  title: Schema.String,
  description: Schema.String,
  /** The sidebar group, as on mantine.dev: Layout, Inputs, Combobox… */
  group: Schema.String,
  /** The Props tab lists these `*Options` interfaces, comma separated (`Badge`, `Tabs, TabsTab`). */
  props: optional,
  /** The Styles API tab shows Mantine's selectors, variables and modifiers of these components. */
  styles: optional,
  /** The page's path on mantine.dev, for the "Mantine docs" link (`core/badge`). */
  upstream: optional,
  /** The port's source file, under `src/` (`components/Badge.ts`). */
  source: optional,
  /** Mantine's package: `@mantine/core` when absent. */
  package: optional,
  /** Sorts pages in their group before the title does (lower first). */
  order: optional
})

export type DocsFrontmatter = typeof DocsFrontmatter.Type
