# Porting mantine.dev's docs

The docs site (`site/`) is mantine.dev ported page by page, demo by demo, to
this package. It is an Effect UI app built with the port itself. This guide is
how a page is ported, by hand or by the daily sync job.

`pnpm dev:docs` serves it at http://127.0.0.1:5299 with the Effect UI DevTools.
`pnpm build:docs` builds it to `site/dist`.

## Sources

`node site/scripts/upstream.mjs` prints the path of a sparse checkout of
mantinedev/mantine at the pinned version (`site/.upstream/<version>`, cloned on
first use). In it:

- `apps/mantine.dev/src/pages/<path>.mdx`: the page. Its URL is its path, and
  so is ours: `core/badge.mdx` → `site/content/core/badge.md` → `/core/badge`.
- `apps/mantine.dev/src/mdx/data/mdx-*-data.ts`: each page's title,
  description, props and styles components, and source file.
- `apps/mantine.dev/src/mdx/mdx-nav-data.ts`: the sidebar group of each page.
- `packages/@docs/demos/src/demos/<package>/<Component>/<Component>.demo.<name>.tsx`:
  the demos. `<Demo data={BadgeDemos.usage} />` is `Badge.demo.usage.tsx`.
- `apps/mantine.dev/src/components/MdxProvider/MdxSharedContent/*.tsx`: the
  shared paragraphs pages place with `<StylesApiSelectors />` and the rest.

The port's API is in `src/components/<Component>.ts`. Each file's header shows
its usage and lists where it differs from Mantine, by the categories in
`docs/PORTING.md`. Read both before writing a page: **a demo must use the
port's real API**, which `pnpm check` and `test/docs.test.ts` verify.

## A page

`site/content/<path>.md`, Markdown with frontmatter:

```md
---
title: Badge
description: Display badge, pill or tag
group: Data display
props: Badge
styles: Badge
upstream: core/badge
source: components/Badge.ts
---

## Usage

::Demo{id="usage"}
```

- `title`, `description`: from `mdx-*-data.ts`.
- `group`: the sidebar category from `mdx-nav-data.ts` (Layout, Inputs, Combobox,
  Buttons, Navigation, Feedback, Overlays, Data display, Typography,
  Miscellaneous). Guides use Getting started, Theming or Styles; extensions
  use Extensions. The header section (Get started, Theming & Styles,
  Components, Extensions) comes from the path, and `site/src/nav.ts` holds
  mantine.dev's order of the theming and styling pages: add a new guide there.
- `props`: the port's `<Name>Options` interfaces for the Props tab, comma
  separated (`Tabs, TabsTab, TabsPanel`). The tab is generated from them by
  `site/scripts/gen-props.mjs`, so name only interfaces that exist.
- `styles`: the components of the Styles API tab (Mantine's `styles` field).
  Only names in `site/src/generated/stylesApi.ts`.
- `upstream`: the page's path on mantine.dev. `source`: the port's file under `src/`.
- `order`: optional, sorts a page before others in its group (lower first).

Values are plain `key: value` lines, no quotes. An unknown field fails the build.

The body is Mantine's MDX, translated:

- Keep Mantine's sections, order and wording. Change what the port does
  differently: "prop" becomes "option" for a view function's options, React
  terms become Effect UI ones (state → the Model, `onChange` callback → a
  function that returns a message, `ref` → a mount or the `attributes` option,
  context → the explicit parts the component hands out).
- Where the port differs from Mantine, say how in a callout:
  `:::Note{tone="port" title="Effect UI"}` … `:::`. Where the port lacks a
  feature, keep the section and say so in such a note. Don't fake it in a demo.
- Links to mantine.dev pages stay as paths (`/core/input`, `/styles/styles-api`):
  they resolve to our page of the same path. A page the site doesn't port
  (`/hooks/*`, `/form/*`, `/dates/*`, `/guides/*`) is linked by its full URL,
  `https://mantine.dev/hooks/use-move/`; the docs test fails on a path link
  with no page.
- Raw HTML and JSX are not allowed in Markdown. A table is a Markdown table.
- `<Demo data={XDemos.name} />` → `::Demo{id="name-in-kebab-case"}`.
- Mantine's shared components are islands with the same names and attributes:
  `::StylesApiSelectors{component="Badge"}`, `::Polymorphic{component="Badge" defaultElement="div" changeToElement="a"}`,
  `::GetElementRef`, `::AutoContrast`, `::Gradient`, `::InputFeatures`,
  `::InputAccessibility`, `::InputSections`, `::ComboboxProps`, `::ComboboxData`,
  `::ComboboxFiltering`, `::ComboboxLargeData`, `::ComboboxDisclaimer`,
  `::ClearSectionMode`, `::WrapperProps`, `::TargetComponent`, `::FlexboxGapSupport`.
  Each renders `site/content/_shared/<kebab-name>.md` with `{{attribute}}`
  replaced by the island's attributes. `<KeyboardEventsTable>` and `<DataTable>`
  become Markdown tables. `<ServerComponentsIncompatible>` is dropped (there are
  no React server components).
- `::PropsTable{component="Badge"}` places a props table in the prose.
- Islands are attributes in double quotes on their own line, with an empty line
  before and after.

## A demo

One file per demo: `site/demos/<path>/<id>.ts`. The page shows what the file
renders and, under it, **the file itself** as the demo's code, so write it as a
reader would: imports from `mantine-effect`, `#icons`, `@effect/ui` and
`effect`, then the demo. The docs' `meta` export is left out of the shown code.

A file exports exactly one of these, plus optionally `meta`:

```ts
// Stateless: a view function, generic in Msg.
import type { Html } from "@effect/ui/html"
import { Badge, Group } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h).children(Badge(h, { color: "teal" }).children("Online"))

export const meta = { centered: true }
```

```ts
// With state: an Html.component with no props. Its Model owns every value, as
// in an app. Name it <Page><Demo>Demo so every demo's name is unique.
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Checkbox } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ToggledChecked: { checked: Schema.Boolean } })

export const Demo = Html.component({
  name: "CheckboxControlledDemo",
  model: Schema.Struct({ checked: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ checked: false }),
  update: ($, message) => Msg.match(message, { ToggledChecked: ({ checked }) => $.evolve({ checked }) }),
  view: (h, model) =>
    Checkbox(h, { label: "I agree", checked: model.checked, onChange: (checked) => Msg.ToggledChecked({ checked }) })
})
```

```ts
// Mantine's `type: 'configurator'`: same controls, code printed from a template.
import { Badge } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) => Badge(h, props).children("Badge"),
  code: `
import { Badge } from "mantine-effect"

const view = (h) => Badge(h, {{props}}).children("Badge")
`,
  controls: [
    { prop: "variant", type: "select", initialValue: "filled", libraryValue: "filled", data: ["filled", "light"] },
    { prop: "color", type: "color", initialValue: "blue", libraryValue: null },
    { prop: "size", type: "size", initialValue: "md", libraryValue: "md" },
    { prop: "radius", type: "size", initialValue: "xl", libraryValue: "xl" }
  ]
}

export const meta = { centered: true }
```

Controls: `boolean`, `color`, `size`, `select`, `segmented`, `string`,
`number` (`min`, `max`, `step`). Mantine's rarer controls map to the nearest one.
`{{props}}` prints the props that differ from `libraryValue` as an object
literal, and `{{, props}}` prints them as more fields of an object you
already write (`Badge(h, { leftSection: icon{{, props}} })`). When the code
needs values the placeholders can't print, `code` can be a function of the
values: `code: (props) => \`…${props.gradientFrom}…\``.

```ts
// Mantine's `type: 'styles-api'`: hovering a selector outlines its element.
// `render` must pass `props` (a `classNames`) on to the component.
import { Badge } from "mantine-effect"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "Badge",
  render: (h, props) => Badge(h, props).children("Badge component"),
  code: `
import { Badge } from "mantine-effect"

const view = (h) => Badge(h{{, props}}).children("Badge component")
`
}
```

`meta` is `MantineDemo`'s frame options: `centered`, `maxWidth`, `minHeight`,
`withPadding`, `dimmed`, `defaultExpanded`. Write it as a plain object literal
with no type import, as the last statement of the file.

Rules:

- Ids are Mantine's demo names in kebab case (`fullWidth` → `full-width`).
  Every demo file is placed on its page and every `::Demo` has a file: the docs
  test checks both.
- Icons are Phosphor's, as mantine.dev's: `import { AtIcon } from "#icons"`,
  then `AtIcon(h, { size: 14 })`. Mantine's `<AtIcon size={14} />` keeps its
  name. `XFillIcon`/`XBoldIcon` pick a weight. After adding an icon, run
  `node site/scripts/gen-icons.mjs`; it fails on a name Phosphor doesn't have.
- A theme override (`<MantineProvider theme={…}>` inside a demo) is
  `createMantine(theme)`, whose result has every view function with the theme bound:
  `const { Button } = createMantine({ primaryColor: "grape" })`.
- Mantine's `useState`, `useDisclosure` and friends become the demo's Model and
  messages. Timers and async work are Commands. No module-level mutable state.
- Two stateful parts of one kind under one parent take a `key` (Tooltips,
  Selects, CopyButtons…). The renderer's error names the part.
- Popups render in the top layer: no `withinPortal`, `portalProps` or
  `comboboxProps.withinPortal` demos.
- Server-only or React-only demos (Next.js links, React refs, `forwardRef`
  wrappers, React context) become the port's form of the same thing, or a note
  that says what to do instead.

## Checking a page

```sh
node site/scripts/gen-icons.mjs
pnpm check 2>&1 | grep -E "site/(demos|content)/core/badge"
pnpm vitest run test/docs.test.ts -t "core/badge"
```

`pnpm check` checks the demos as part of the project. The docs test parses the
page, matches its demos with their files and server-renders every demo.
Finally open the page in `pnpm dev:docs` and use each demo.

## Generated data

- `site/src/generated/stylesApi.ts` (`node site/scripts/gen-styles-api.mjs`):
  Mantine's Styles API data at the pinned version, for the ported components.
- `site/src/generated/props.ts` (`node site/scripts/gen-props.mjs`): the props
  tables, from the port's `*Options` interfaces, with Mantine's JSDoc where the
  port has none.
- `site/src/generated/icons.ts` (`node site/scripts/gen-icons.mjs`): the icons
  in use.

Regenerate them after a change to the port or a Mantine upgrade. `pnpm build:docs`
regenerates the icons and the props tables.
