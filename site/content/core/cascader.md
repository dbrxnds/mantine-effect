---
title: Cascader
description: Select a path from hierarchical data with cascading columns
group: Combobox
props: Cascader
styles: Cascader
upstream: core/cascader
source: components/Cascader.ts
---

## Usage

`Cascader` lets users select a value from hierarchical data: picking an option in one column
reveals its children in the next column. The value is a path from the root option to the
selected one, for example `["asia", "jp", "tokyo"]`.

All demos on this page switch to the [flat list layout](#flat-list-layout) on small screens,
open them on a larger screen to see the columns.

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
The caller's Model owns the value and whether the dropdown is open: pass `value` and
`dropdownOpened`, and map `onChange`, `onDropdownOpen` and `onDropdownClose` to your messages.
There is no `defaultValue` or `defaultDropdownOpened`. Mantine's demos switch layouts with
`useMatches`; these keep `withColumns` in the Model and set it from an
`HtmlSubscription.onMediaQuery` for the `sm` breakpoint.
:::

## Data prop

Data passed to the `data` option is an array of `CascaderOption` objects:

- Each option must have a unique `value` across the whole data tree
- `label` is optional, `value` is used when it is not set
- `children` contains an array of nested options
- `disabled` prevents an option from being selected or expanded

```ts
import type { CascaderOption } from "mantine-effect"

const data: ReadonlyArray<CascaderOption> = [
  {
    value: "asia",
    label: "Asia",
    children: [
      {
        value: "jp",
        label: "Japan",
        children: [{ value: "tokyo", label: "Tokyo" }]
      }
    ]
  }
]
```

:::Note{tone="port" title="Effect UI"}
Option labels are strings. Render richer content with [renderOption](#custom-option-rendering).
:::

## Value and onChange

`Cascader` value is an array of option values or `null` when nothing is selected.
`onChange` is called with the selected path and returns your message. The path's
`CascaderOption` objects are `getCascaderPathOptions(data, path)`:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Cascader, getCascaderPathOptions } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  PickedLocation: { value: Schema.NullOr(Schema.Array(Schema.String)) },
  RequestedOpenLocation: {},
  RequestedCloseLocation: {}
})

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ value: Schema.NullOr(Schema.Array(Schema.String)), opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ value: ["europe", "fr", "paris"], opened: false }),
  update: {
    PickedLocation: ($, { value }) => {
      console.log(value, value === null ? [] : getCascaderPathOptions(data, value))
      return $.evolve({ value })
    },
    RequestedOpenLocation: ($) => $.evolve({ opened: true }),
    RequestedCloseLocation: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    Cascader(h, {
      data,
      value: model.value,
      onChange: (value) => Msg.PickedLocation({ value }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpenLocation(),
      onDropdownClose: Msg.RequestedCloseLocation()
    })
})
```

By default, only leaf options (options without children) can be selected. Clicking a parent
option only expands the next column.

## Change on select

Set the `changeOnSelect` option to allow selecting any option, not only leaves. Clicking a parent
option then both selects it and expands the next column:

::Demo{id="change-on-select"}

## Close on select

`closeOnSelect` controls whether the dropdown is closed after a value is selected. By default,
the dropdown stays open, unless [allowDeselect](#allow-deselect) is set to `false`:

::Demo{id="close-on-select"}

## Allow deselect

By default, clicking the selected option again removes the value. Set `allowDeselect: false` to
disable this behavior:

::Demo{id="allow-deselect"}

## Expand trigger

By default, the next column is opened when an option is clicked. Set `expandTrigger: "hover"`
to open the next column on hover instead – selecting a leaf still requires a click:

::Demo{id="hover-expand"}

With `expandTrigger: "hover"`, the open column stays in place while the cursor moves diagonally
toward it. Set `safeAreaPolygon: false` to disable this behavior, or pass an object to configure
[Floating UI `safePolygon`](https://floating-ui.com/docs/useHover#safepolygon) options:

::Demo{id="safe-area-polygon"}

:::Note{tone="port" title="Effect UI"}
`safeAreaPolygon` is a boolean: the port follows the pointer with its own safe-area triangle
instead of Floating UI, so it takes no `safePolygon` options object.
:::

## Flat list layout

Columns require horizontal space and do not fit narrow screens. Set `withColumns: false`
to render options as a flat list of full paths instead:

::Demo{id="flat-list"}

Combine `withColumns` with a media query to render columns on desktop and the flat list on
mobile. Mantine uses the [use-matches](/styles/responsive/#use-matches-hook) hook; in Effect UI
the Model holds the flag and a Subscription sets it:

```ts
const Msg = UiSchema.TaggedEnum({ ChangedScreenWidth: { wide: Schema.Boolean } /* … */ })

export const Demo = Html.component({ /* … */ }).make({
  init: () => ({ withColumns: true /* … */ }),
  update: {
    ChangedScreenWidth: ($, { wide }) => $.evolve({ withColumns: wide })
    // …
  },
  subscriptions: () => [
    HtmlSubscription.onMediaQuery("(min-width: 48em)", (wide) => Msg.ChangedScreenWidth({ wide }))
  ],
  view: (h, model) => Cascader(h, { withColumns: model.withColumns, data /* … */ })
})
```

## Max displayed levels

Use the `maxDisplayedLevels` option (`3` by default) to limit the number of columns displayed
next to each other. When the limit is exceeded, the first columns are hidden and a control
to reveal them is displayed on the left:

::Demo{id="max-displayed-levels"}

## Searchable

Set the `searchable` option to allow filtering options. In search mode, the columns are replaced
with a flat list of full paths that match the query:

::Demo{id="searchable"}

:::Note{tone="port" title="Effect UI"}
The search text is controlled too: pass `searchValue` and `onSearchChange` with `searchable`, or
there is nothing to search with. See [controlled search value](#controlled-search-value).
:::

Use the `filter` option to customize how paths are matched and `renderSearchOption` to customize
how search results are rendered:

```ts
import { Cascader } from "mantine-effect"

const view = (h, model) =>
  Cascader(h, {
    searchable: true,
    data,
    filter: (query, options) =>
      options.some((option) => String(option.label).toLowerCase().includes(query.toLowerCase())),
    renderSearchOption: (query, options) => options.map((option) => option.label).join(" → "),
    // the value, search and dropdown state, as in the demos
  })
```

## Controlled search value

Use `searchValue` and `onSearchChange` options to control the search value:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Cascader } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  ChangedLocationSearch: { search: Schema.String }
  // PickedLocation, RequestedOpenLocation, RequestedCloseLocation…
})

export const Demo = Html.component({ /* … */ }).make({
  init: () => ({ search: "" /* … */ }),
  update: {
    ChangedLocationSearch: ($, { search }) => $.evolve({ search })
    // …
  },
  view: (h, model) =>
    Cascader(h, {
      searchable: true,
      data,
      searchValue: model.search,
      onSearchChange: (search) => Msg.ChangedLocationSearch({ search })
      // value, onChange, dropdownOpened…
    })
})
```

## Nothing found

Set the `nothingFoundMessage` option to display a message when no options match the search query:

::Demo{id="nothing-found"}

## Display value

By default, the selected path is displayed in the input as option labels joined by the `separator`
(`/` by default). Use the `separator` option to change the divider and the `formatValue` option to
fully customize the input label:

::Demo{id="format-value"}

## Column width

Use the `columnWidth` option to set a fixed width for every column and `maxDropdownHeight`
(`260` by default) to set the max height of a column:

::Demo{id="column-width"}

## Custom option rendering

Use the `renderOption` option to customize how options are rendered in columns. The function receives
the option and its column level:

::Demo{id="render-option"}

## Check icon

Use the `withCheckIcon` option to toggle the check icon on the selected option and `checkIconPosition`
to change its position (`left` or `right`):

::Demo{id="check-icon"}

## Disabled options

Set the `disabled` property on an option to prevent it from being selected or expanded. Disabled
options are skipped during keyboard navigation:

::Demo{id="disabled-options"}

## Left and right sections

`Cascader` supports `leftSection` and `rightSection` options the same way as other inputs:

::Demo{id="sections"}

## Clearable

Set the `clearable` option to display the clear button when a value is selected:

::Demo{id="clearable"}

Use the `clearSectionMode` option to control how the clear button and `rightSection` are rendered:

::Demo{id="clear-section-mode"}

## Scrollable columns

Each column is scrollable. Use `scrollAreaProps` to pass options down to the
[ScrollArea](/core/scroll-area) of each column:

::Demo{id="scroll-area"}

## Control dropdown opened state

Use `dropdownOpened`, `onDropdownOpen` and `onDropdownClose` options to control the dropdown
opened state:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Cascader } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  RequestedOpenLocation: {},
  RequestedCloseLocation: {}
  // PickedLocation…
})

export const Demo = Html.component({ /* … */ }).make({
  init: () => ({ dropdownOpened: false /* … */ }),
  update: {
    RequestedOpenLocation: ($) => $.evolve({ dropdownOpened: true }),
    RequestedCloseLocation: ($) => $.evolve({ dropdownOpened: false })
    // …
  },
  view: (h, model) =>
    Cascader(h, {
      data,
      dropdownOpened: model.dropdownOpened,
      onDropdownOpen: Msg.RequestedOpenLocation(),
      onDropdownClose: Msg.RequestedCloseLocation()
      // value, onChange…
    })
})
```

:::Note{tone="port" title="Effect UI"}
`dropdownOpened` is always controlled, so there is no `defaultDropdownOpened`: start the Model
with `true` instead.
:::

## Dropdown position

Use `comboboxProps` to pass options down to the underlying [Combobox](/core/combobox) and
[Popover](/core/popover). For example, set `position` to change the dropdown position:

::Demo{id="dropdown-position"}

## Dropdown offset

::Demo{id="dropdown-offset"}

## Dropdown width

In flat list mode (`withColumns: false`) the dropdown width can be controlled with
`comboboxProps: { width }`. In columns mode the dropdown is sized to the columns:

::Demo{id="dropdown-width"}

## Dropdown padding

::Demo{id="dropdown-padding"}

## Dropdown shadow

::Demo{id="dropdown-shadow"}

## Dropdown animation

::Demo{id="dropdown-animation"}

## Inside Popover

To use `Cascader` inside a `Popover`, place it in the popover's dropdown:

::Demo{id="within-popover"}

:::Note{tone="port" title="Effect UI"}
Mantine sets `comboboxProps={{ withinPortal: false }}` here. The port has no portals: both
dropdowns render in the top layer, the Cascader's above the Popover's, so nothing needs setting.
:::

::ComboboxProps{component="Cascader"}

## Styles API

Use the [Styles API](/styles/styles-api/) to customize `Cascader` styles:

::Demo{id="styles-api"}

::InputSections{component="Cascader"}

## Input props

::InputFeatures{component="Cascader" element="input"}

::Demo{id="configurator"}

## Read only

Set `readOnly` to make the input read only. When `readOnly` is set, `Cascader` will not open the
dropdown and will not call the `onChange` function.

::Demo{id="read-only"}

## Disabled

Set `disabled` to disable the input. When `disabled` is set, the user cannot interact with the
input and `Cascader` will not open the dropdown.

::Demo{id="disabled"}

## Error state

::Demo{id="error"}

## Success state

::Demo{id="success"}

## Loading state

Set the `loading` option to display a loader in the right section instead of the chevron:

::Demo{id="loading"}

## Accessibility

`Cascader` columns are rendered as nested listboxes with `option` elements. To make the component
accessible, set the `label` option or pass `aria-label` to the component:

```ts
import { Cascader } from "mantine-effect"

// Set aria-label when the input does not have a visible label
const view = (h, model) =>
  Cascader(h, {
    data,
    attributes: { input: { "aria-label": "Pick location" } }
    // value, onChange, dropdownOpened…
  })
```

## Keyboard interactions

| Key | Description |
| --- | --- |
| `ArrowDown/ArrowUp` | Opens the dropdown, then moves between options in the current column |
| `ArrowRight` | Expands the highlighted option into the next column |
| `ArrowLeft` | Collapses the current column and moves back to the previous one |
| `Enter` | Expands a parent option or selects the highlighted leaf option |
| `Escape` | Closes the dropdown |
