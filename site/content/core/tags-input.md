---
title: TagsInput
description: Capture a list of values from user with free input and suggestions
group: Combobox
props: TagsInput
upstream: core/tags-input
source: components/TagsInput.ts
styles: TagsInput
---

::ComboboxDisclaimer{component="TagsInput"}

## Usage

`TagsInput` provides a way to enter multiple values. It can be used with suggestions or without them.
`TagsInput` is similar to [MultiSelect](/core/multi-select), but it allows entering custom values.

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
`TagsInput` has no internal state: the Model owns the tags (`value`), the text being typed
(`searchValue`) and whether the dropdown is open (`dropdownOpened`). The options that report a
change return a message: `onChange`, `onSearchChange`, `onDropdownOpen` and `onDropdownClose`. There
is no `defaultValue`, `defaultSearchValue` or `defaultDropdownOpened`. Every demo on this page is a
component whose Model holds these values.
:::

## Loading state

Set `loading` option to display a loading indicator. By default, the loader is displayed on the right side of the input.
You can change the position with the `loadingPosition` option to `'left'` or `'right'`. This is useful for async operations like API calls, searches, or validations:

::Demo{id="loading"}

## Controlled

The `TagsInput` value must be an array of strings; other types are not supported.
`onChange` is called with an array of strings as a single argument and returns the message that
updates the Model:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { TagsInput } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({
  UpdatedTags: { value: Schema.Array(Schema.String) },
  UpdatedSearch: { search: Schema.String },
  RequestedOpen: {},
  RequestedClose: {}
})

export const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({
    value: Schema.Array(Schema.String),
    search: Schema.String,
    opened: Schema.Boolean
  }),
  message: Msg
}).make({
  init: () => ({ value: [], search: "", opened: false }),
  update: {
    UpdatedTags: ($, { value }) => $.evolve({ value }),
    UpdatedSearch: ($, { search }) => $.evolve({ search }),
    RequestedOpen: ($) => $.evolve({ opened: true }),
    RequestedClose: ($) => $.evolve({ opened: false })
  },
  view: (h, model) =>
    TagsInput(h, {
      data: [],
      value: model.value,
      onChange: (value) => Msg.UpdatedTags({ value }),
      searchValue: model.search,
      onSearchChange: (search) => Msg.UpdatedSearch({ search }),
      dropdownOpened: model.opened,
      onDropdownOpen: Msg.RequestedOpen(),
      onDropdownClose: Msg.RequestedClose()
    })
})
```

## Controlled search value

You can control the search value with `searchValue` and `onSearchChange` options:

```ts
// In the view of a component whose Model has `search`
TagsInput(h, {
  searchValue: model.search,
  onSearchChange: (search) => Msg.UpdatedSearch({ search }),
  data: [],
  value: model.value,
  dropdownOpened: model.opened
})
```

:::Note{tone="port" title="Effect UI"}
The text being typed is always the Model's: without `searchValue` the field stays empty, so every
`TagsInput` that accepts typing needs `searchValue` and `onSearchChange`.
:::

## Clearable

Set the `clearable` option to display the clear button in the right section. The button is not displayed
when:

- The component does not have a value
- The component is disabled
- The component is read only

::Demo{id="clearable"}

::ClearSectionMode{component="TagsInput"}

::Demo{id="clear-section-mode"}

## Max selected values

You can limit the number of selected values with the `maxTags` option. This will not allow adding more values
once the limit is reached.

::Demo{id="max-tags"}

## Accept value on blur

By default, if the user types a value and blurs the input, the value is added to the list.
You can change this behavior by setting `acceptValueOnBlur` to `false`. In this case, the value is added
only when the user presses `Enter` or clicks on a suggestion.

::Demo{id="accept-value-on-blur"}

## Allow duplicates

By default, `TagsInput` does not allow adding duplicate values, but you can change this behavior by
setting the `allowDuplicates` option. A value is considered duplicate if it is already present in the `value` array,
regardless of the case and trailing whitespace.

::Demo{id="allow-duplicates"}

## isDuplicate

You can use the `isDuplicate` option to control how duplicates are detected. It is a function that
receives two arguments: tag value and current tags. The function must return `true` if the value is a duplicate.

Example of using `isDuplicate` to allow using the same value with different casing:

::Demo{id="is-duplicate"}

## Split chars

By default, `TagsInput` splits values by comma (`,`), you can change this behavior by setting
`splitChars` option to an array of strings. All values from `splitChars` cannot be included in the final value.
Values are also split on paste.

Example of splitting by `,`, `|` and space:

::Demo{id="split-chars"}

## With suggestions

`TagsInput` can be used with suggestions, it will render suggestions list under input and allow to select
suggestions with keyboard or mouse. Note that user is not limited to suggestions, it is still possible to
enter custom values. If you want to allow values only from suggestions, use [MultiSelect](/core/multi-select) component instead.

::Demo{id="data"}

::ComboboxData{component="TagsInput"}

::ComboboxFiltering{component="TagsInput"}

::Demo{id="search"}

## Sort options

By default, options are sorted by their position in the data array. You can change this behavior
with `filter` function:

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
TagsInput(h, {
  label: "Favorite fruits",
  placeholder: "Pick value or enter anything",
  data: ["Apple", "Banana", "Kiwi", "Mango", "Watermelon", "Raspberry"],
  filter: optionsFilter,
  value: model.value,
  onChange: (value) => Msg.UpdatedTags({ value }),
  searchValue: model.search,
  onSearchChange: (search) => Msg.UpdatedSearch({ search }),
  dropdownOpened: model.opened,
  onDropdownOpen: Msg.RequestedOpen(),
  onDropdownClose: Msg.RequestedClose()
})
```

:::Note{tone="port" title="Effect UI"}
The docs don't bundle fuse.js, so this example has no live demo. `filter` takes Mantine's
`OptionsFilter` as it is: the code above works once fuse.js is installed in your app.
:::

::ComboboxLargeData{component="TagsInput"}

::Demo{id="limit"}

## renderOption

`renderOption` callback allows you to customize option rendering. It is called with option object.
The function must return the option's content (a view).

::Demo{id="render-option"}

## Pill customization

`renderPill` callback allows customizing how pills are rendered. It is called with an object containing
`option` (combobox item), `value` (string), `onRemove` (the message that removes the tag) and `disabled`.
Note that since `TagsInput` allows adding custom values, `option` property might be generated on the fly.

::Demo{id="render-pill"}

:::Note{tone="port" title="Effect UI"}
`onRemove` is the message that removes the tag, not a function: pass it on as the pill's `onRemove`.
:::

## Reorder pills

Set the `withPillsReorder` option to allow reordering pills. Dropping a pill before or after
another pill updates the component value accordingly. Reordering is automatically disabled
when `disabled` or `readOnly` is set.

You can reorder pills with a mouse (drag-and-drop) or keyboard:

- Pills are not part of the `Tab` order. With focus on the input, press `ArrowLeft` (when the
  caret is at the start of the input) to move focus to the last pill.
- `ArrowLeft` and `ArrowRight` move focus between pills (RTL-aware). Pressing `ArrowRight` on
  the last pill returns focus to the input.
- `Alt + ArrowLeft` and `Alt + ArrowRight` reorder the focused pill (RTL-aware).

Focus follows the moved pill so multiple moves can be chained without re-focusing.

If you use a custom pill renderer with the `renderPill` option, spread the `reorderProps` from
the render callback payload onto the focusable pill root element to keep reordering working.
`reorderProps` carries the `tabIndex`, `data-mantine-pill-index` attribute and the keyboard
handler that drive keyboard reorder, so it must land on the element the user can focus.

:::Note{tone="port" title="Effect UI"}
The port doesn't have `withPillsReorder` yet: pills can't be reordered by drag-and-drop or keyboard,
and `renderPill` gets no `reorderProps`. Mantine's demo, a `TagsInput` whose pills can be dragged,
has no port.
:::

## Scrollable dropdown

By default, the options list is wrapped with [ScrollArea.Autosize](/core/scroll-area).
You can control dropdown max-height with `maxDropdownHeight` option if you do not change the default settings.

If you want to use native scrollbars, set `withScrollArea: false`. Note that in this case,
you will need to change dropdown styles with [Styles API](/styles/styles-api).

::Demo{id="scroll-area"}

## Fit dropdown to viewport height

Set `floatingHeight: "viewport"` to make the dropdown grow to fill the available vertical
space in the viewport. The `flip` middleware is disabled in this mode – the dropdown
always opens in the configured direction and is constrained to the viewport edges instead
of flipping to the other side. Useful when working with large option lists:

::Demo{id="floating-height"}

## Group options

::Demo{id="groups"}

## Disabled options

When option is disabled, it cannot be selected and is ignored in keyboard navigation.
Note that user can still enter disabled option as a value. If you want to prohibit certain values,
filter them out in `update` when the `onChange` message arrives.

::Demo{id="disabled-options"}

::ComboboxProps{component="TagsInput"}

## Inside Popover

To use `TagsInput` inside popover, you need to set `withinPortal: false`:

::Demo{id="within-popover"}

:::Note{tone="port" title="Effect UI"}
The dropdown renders in the top layer, never in a portal, so `TagsInput` works inside a popover as it
is: there is no `withinPortal` to set.
:::

## Control dropdown opened state

You can control dropdown opened state with `dropdownOpened` option. Additionally,
you can use `onDropdownClose` and `onDropdownOpen` to listen to dropdown opened state changes.

::Demo{id="dropdown-opened"}

:::Note{tone="port" title="Effect UI"}
`dropdownOpened` is always the Model's. `onDropdownOpen` and `onDropdownClose` are the messages the
component sends to ask for a change; leave them out, as in this demo, and only your own messages
open and close the dropdown.
:::

## Dropdown position

By default, the dropdown is displayed below the input if there is enough space; otherwise it is displayed above the input.
You can change this behavior by setting `position` and `middlewares` options, which are passed down to the
underlying [Popover](/core/popover) component.

Example of dropdown that is always displayed above the input:

::Demo{id="dropdown-position"}

## Dropdown animation

By default, dropdown animations are disabled. To enable them, you can set `transitionProps`,
which will be passed down to the underlying [Transition](/core/transition) component.

::Demo{id="dropdown-animation"}

## Dropdown width

To change dropdown width, set `width` option in `comboboxProps`. By default,
dropdown width is equal to the input width.

::Demo{id="dropdown-width"}

## Dropdown padding

::Demo{id="dropdown-padding"}

## Dropdown shadow

::Demo{id="dropdown-shadow"}

::InputSections{component="TagsInput"}

::Demo{id="sections"}

## Input props

::InputFeatures{component="TagsInput" element="input"}

::Demo{id="configurator"}

## Read only

Set `readOnly` to make the input read only. When `readOnly` is set,
`TagsInput` will not show suggestions and will not call `onChange` function.

::Demo{id="read-only"}

## Disabled

Set `disabled` to disable the input. When `disabled` is set,
user cannot interact with the input and `TagsInput` will not show suggestions.

::Demo{id="disabled"}

## Error state

::Demo{id="error"}

## Success state

::Demo{id="success"}

::StylesApiSelectors{component="TagsInput"}

::Demo{id="styles-api"}

::GetElementRef{component="TagsInput" refType="input"}

::InputAccessibility{component="TagsInput"}

To set `aria-label` on the clear button, use `clearButtonProps`. Note that it is required
only when `clearable` is set.

```ts
import { TagsInput } from "mantine-effect"

TagsInput(h, {
  data: [],
  clearable: true,
  clearButtonProps: {
    "aria-label": "Clear input"
  },
  value: model.value,
  dropdownOpened: model.opened
})
```
