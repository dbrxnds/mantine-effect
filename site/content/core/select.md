---
title: Select
description: Custom searchable select
group: Combobox
props: Select
upstream: core/select
source: components/Select.ts
styles: Select
---

::ComboboxDisclaimer{component="Select"}

## Usage

`Select` allows capturing user input based on suggestions from a list.
Unlike [Autocomplete](/core/autocomplete/), `Select` does not allow entering custom values.

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
`Select` has no internal state: the Model owns the `value`, whether the dropdown is open
(`dropdownOpened`) and, when `searchable`, the search text (`searchValue`). The options that report
a change return a message: `onChange`, `onDropdownOpen`, `onDropdownClose` and `onSearchChange`.
There is no `defaultValue`, `defaultDropdownOpened` or `defaultSearchValue`. Every demo on this page
is a component whose Model holds these values.
:::

## Loading state

Set `loading` option to display a loading indicator. By default, the loader is displayed on the right side of the input.
This is useful for async operations like API calls, searches, or validations:

::Demo{id="loading"}

## Controlled

The `Select` value must be a string, or `null` when nothing is selected.
`onChange` is called with the value and returns the message that updates the Model:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Select } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  PickedValue: { value: Schema.NullOr(Schema.String) },
  RequestedOpen: {},
  RequestedClose: {}
})

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ value: Schema.NullOr(Schema.String), opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ value: "", opened: false }),
  update: {
    PickedValue: ($, { value }) => $.evolve({ value }),
    RequestedOpen: ($) => $.evolve({ opened: true }),
    RequestedClose: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    Select(h, {
      data: [],
      value: model.value,
      onChange: (value) => Msg.PickedValue({ value }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpen(),
      onDropdownClose: Msg.RequestedClose()
    })
})
```

## onChange handler

`onChange` is called with two arguments:

- `value` - string value of the selected option
- `option` – selected option object, or `null` when the value is cleared or the option is deselected

If you prefer the object format in the Model, use the second argument of the `onChange` handler:

```ts
import { UiSchema } from "@effect/ui"
import { Schema } from "effect"
import { Select } from "mantine-effect"

const ComboboxItem = Schema.Struct({ value: Schema.String, label: Schema.String })

const Msg = UiSchema.TaggedEnum({
  PickedOption: { option: Schema.NullOr(ComboboxItem) }
})

// In the view of a component whose Model has `option` and `opened`
Select(h, {
  data: [{ value: "react", label: "React library" }],
  value: model.option ? model.option.value : null,
  onChange: (_value, option) => Msg.PickedOption({ option }),
  dropdownOpened: model.opened,
  onDropdownOpen: Msg.RequestedOpen(),
  onDropdownClose: Msg.RequestedClose()
})
```

## autoSelectOnBlur

Set the `autoSelectOnBlur` option to automatically select the highlighted option when the input loses focus.
Note: This option only has an effect when `searchable` is set to `true`. To see this feature in action: select an option with the up/down arrows, then click outside the input:

::Demo{id="auto-select-on-blur"}

## Clearable

Set the `clearable` option to display the clear button in the right section. The button is not displayed
when:

- The component does not have a value
- The component is disabled
- The component is read only

::Demo{id="clearable"}

::ClearSectionMode{component="Select"}

::Demo{id="clear-section-mode"}

## Allow deselect

The `allowDeselect` option determines whether the value should be deselected when the user clicks on the selected option.
By default, `allowDeselect` is `true`:

::Demo{id="allow-deselect"}

## Open on focus

Set the `openOnFocus` option to open the dropdown when the input receives focus.
Note: This option only has an effect when `searchable` is set to `true`:

::Demo{id="open-on-focus"}

:::Note{tone="port" title="Effect UI"}
Focus sends `onDropdownOpen`, the message that asks to open: the dropdown opens once the Model says so.
:::

## Searchable

Set the `searchable` option to allow filtering options by user input:

::Demo{id="searchable"}

## Controlled search value

You can control the search value with `searchValue` and `onSearchChange` options:

```ts
// In the view of a component whose Model has `search`
Select(h, {
  searchable: true,
  searchValue: model.search,
  onSearchChange: (search) => Msg.UpdatedSearch({ search }),
  data: [],
  value: model.value,
  dropdownOpened: model.opened
})
```

:::Note{tone="port" title="Effect UI"}
A searchable `Select` always takes its search text from `searchValue`: leave it out and the input
shows the selected option's label, which typing can't change.
:::

## Nothing found

Set the `nothingFoundMessage` option to display a given message when no options match the search query
or there is no data available. If the `nothingFoundMessage` option is not set, the `Select` dropdown will be hidden.

::Demo{id="nothing-found"}

## Checked option icon

Set `checkIconPosition` option to `left` or `right` to control position of check icon in active option.
To remove the check icon, set `withCheckIcon: false`. To align unchecked labels with the checked one, set `withAlignedLabels` option.

::Demo{id="check-icon"}

## Value type

`Select` supports string values: an option's `value` is a string, and `value` and `onChange` use
`string | null`.

:::Note{tone="port" title="Effect UI"}
Mantine also accepts numbers and booleans as values, inferred or set with a type argument
(`Select<SelectValue>`). The port reads numbers and booleans in `data` as their string form and takes
no type argument: convert the value in `update` when the Model needs another type.
:::

::ComboboxData{component="Select"}

::ComboboxFiltering{component="Select"}

::Demo{id="search"}

## Sort options

By default, options are sorted by their position in the data array. You can change this behavior
with the `filter` function:

::Demo{id="sort"}

## Fuzzy search with fuse.js

You can implement fuzzy search using the [fuse.js](https://fusejs.io/) library to match options
even with typos or partial matches:

```ts
import Fuse from "fuse.js"
import type { ComboboxItem, OptionsFilter } from "mantine-effect"

const optionsFilter: OptionsFilter = ({ options, search }) => {
  if (!search.trim()) {
    return options
  }

  const fuse = new Fuse(options as Array<ComboboxItem>, {
    keys: ["label"],
    threshold: 0.3,
    minMatchCharLength: 1
  })

  return fuse.search(search).map((result) => result.item)
}

// In the view of a component whose Model has `value`, `search` and `opened`
Select(h, {
  label: "Your country",
  placeholder: "Pick value",
  data: ["Great Britain", "Russian Federation", "United States"],
  filter: optionsFilter,
  searchable: true,
  searchValue: model.search,
  onSearchChange: (search) => Msg.UpdatedSearch({ search }),
  value: model.value,
  onChange: (value) => Msg.PickedValue({ value }),
  dropdownOpened: model.opened,
  onDropdownOpen: Msg.RequestedOpen(),
  onDropdownClose: Msg.RequestedClose()
})
```

:::Note{tone="port" title="Effect UI"}
The docs don't bundle fuse.js, so this example has no live demo. `filter` takes Mantine's
`OptionsFilter` as it is: the code above works once fuse.js is installed in your app.
:::

::ComboboxLargeData{component="Select"}

::Demo{id="limit"}

## renderOption

The `renderOption` callback allows you to customize option rendering. It is called with an option object and
checked state. The function must return the option's content (a view).

::Demo{id="render-option"}

## Scrollable dropdown

By default, the options list is wrapped with [ScrollArea.Autosize](/core/scroll-area).
You can control the dropdown max-height with the `maxDropdownHeight` option if you do not change the default settings.

If you want to use native scrollbars, set `withScrollArea: false`. Note that in this case,
you will need to change the dropdown styles with [Styles API](/styles/styles-api).

::Demo{id="scroll-area"}

## Fit dropdown to viewport height

Set `floatingHeight: "viewport"` to make the dropdown grow to fill the available vertical
space in the viewport. The `flip` middleware is disabled in this mode – the dropdown
always opens in the configured direction and is constrained to the viewport edges instead
of flipping to the other side. Useful when working with large option lists:

::Demo{id="floating-height"}

## Group options

In Mantine, the `group` property accepts any React node, so you can render custom markup
(icons, badges, styled text) as a group label instead of a plain string. This
also applies to `MultiSelect`, `Autocomplete` and `TagsInput`. Note that
`NativeSelect` renders native `optgroup` elements and only supports string
group labels.

::Demo{id="groups"}

:::Note{tone="port" title="Effect UI"}
The port's `group` is a string: a group label can't be custom markup yet. This applies to
`MultiSelect`, `Autocomplete` and `TagsInput` too.
:::

## Disabled options

When an option is disabled, it cannot be selected and is ignored in keyboard navigation.

::Demo{id="disabled-options"}

::ComboboxProps{component="Select"}

## Inside Popover

To use `Select` inside popover, you need to set `withinPortal: false`:

::Demo{id="within-popover"}

:::Note{tone="port" title="Effect UI"}
The dropdown renders in the top layer, never in a portal, so `Select` works inside a popover as it
is: there is no `withinPortal` to set.
:::

## Control dropdown opened state

You can control the dropdown opened state with the `dropdownOpened` option. Additionally,
you can use `onDropdownClose` and `onDropdownOpen` to listen to dropdown opened state changes.

::Demo{id="dropdown-opened"}

:::Note{tone="port" title="Effect UI"}
`dropdownOpened` is always the Model's. `onDropdownOpen` and `onDropdownClose` are the messages the
component sends to ask for a change; leave them out, as in this demo, and only your own messages
open and close the dropdown.
:::

## Dropdown position

By default, the dropdown is displayed below the input if there is enough space; otherwise it is displayed above the input.
You can change this behavior by setting the `position` and `middlewares` options, which are passed down to the
underlying [Popover](/core/popover) component.

Example of a dropdown that is always displayed above the input:

::Demo{id="dropdown-position"}

## Dropdown width

To change the dropdown width, set the `width` option in `comboboxProps`. By default,
the dropdown width is equal to the input width.

::Demo{id="dropdown-width"}

## Dropdown offset

To change the dropdown offset, set the `offset` option in `comboboxProps`:

::Demo{id="dropdown-offset"}

## Prevent horizontal infinite scrolling

If you experience horizontal infinite scrolling in the dropdown, set the `shift` middleware `padding` to `0`:

```ts
import { Select } from "mantine-effect"

Select(h, {
  data: ["React", "Angular", "Vue"],
  comboboxProps: {
    middlewares: {
      shift: { padding: 0 }
    }
  },
  value: model.value,
  dropdownOpened: model.opened
})
```

## Dropdown animation

By default, dropdown animations are disabled. To enable them, you can set `transitionProps`,
which will be passed down to the underlying [Transition](/core/transition) component.

::Demo{id="dropdown-animation"}

## Dropdown padding

::Demo{id="dropdown-padding"}

## Dropdown shadow

::Demo{id="dropdown-shadow"}

::InputSections{component="Select"}

::Demo{id="sections"}

## Input props

::InputFeatures{component="Select" element="input"}

::Demo{id="configurator"}

## Read only

Set `readOnly` to make the input read only. When `readOnly` is set,
`Select` will not show suggestions and will not call the `onChange` function.

::Demo{id="read-only"}

## Disabled

Set `disabled` to disable the input. When `disabled` is set,
the user cannot interact with the input and `Select` will not show suggestions.

::Demo{id="disabled"}

## Error state

::Demo{id="error"}

## Success state

::Demo{id="success"}

::StylesApiSelectors{component="Select"}

::Demo{id="styles-api"}

::GetElementRef{component="Select" refType="input"}

::InputAccessibility{component="Select"}

To set `aria-label` on the clear button, use `clearButtonProps`. Note that this is required
only when `clearable` is set.

```ts
import { Select } from "mantine-effect"

Select(h, {
  data: [],
  clearable: true,
  clearButtonProps: {
    "aria-label": "Clear input"
  },
  value: model.value,
  dropdownOpened: model.opened
})
```
