---
title: ComboboxPopover
description: Add combobox dropdown to any button element
group: Combobox
props: ComboboxPopover
styles: ComboboxPopover
upstream: core/combobox-popover
source: components/ComboboxPopover.ts
---

## Usage

`ComboboxPopover` adds a dropdown with selectable options to any button. Unlike `Select`
and `MultiSelect`, it does not render an input: pass your own target element to
`ComboboxPopoverTarget`. The target must be a single element or component that accepts a builder.

:::Note{tone="port" title="Effect UI"}
The Model owns the value, the dropdown's opened state and the search text: `value` with
`onChange`, `dropdownOpened` with `onDropdownOpen` and `onDropdownClose`, and `searchValue`
with `onSearchChange`. There is no `defaultValue`, `defaultDropdownOpened` or `defaultSearchValue`.

`ComboboxPopover.Target` is `ComboboxPopoverTarget(combobox, element)`, inside the `children`
function, which is given the combobox. A `Button` is made the target through its `component`
option: `Button(h, { component: ComboboxPopoverTarget(combobox, h.button) })`.
:::

::Demo{id="usage"}

## Data format

`ComboboxPopover` supports the same `data` format as [Select](/core/select) component:
an array of strings, objects with `value` and `label`, or grouped items.

::ComboboxData{component="ComboboxPopover"}

## Searchable

Set `searchable` option to add a search input to the dropdown:

::Demo{id="searchable"}

## Controlled search value

Use `searchValue` and `onSearchChange` options to control the search input value:

:::Note{tone="port" title="Effect UI"}
The search text is always the Model's: a `searchable` `ComboboxPopover` takes `searchValue`
and `onSearchChange` in every demo on this page. Once the dropdown closes, it asks for the
search to be emptied through `onSearchChange`.
:::

::Demo{id="controlled-search"}

## Sort options

Use `filter` option with `searchable` to provide a custom filtering and sorting function:

::Demo{id="sort"}

## Limit options

Use `limit` option with `searchable` to limit the number of options displayed at a time:

::Demo{id="limit"}

## Multiple selection

Set `multiple` option to allow selecting multiple values. `value` type changes
from `string | null` to `string[]`.

::Demo{id="multiple"}

## Check icon

::Demo{id="check-icon"}

## Allow deselect

By default, the selected option can be deselected by clicking it again.
Set `allowDeselect: false` to prevent this behavior.

::Demo{id="allow-deselect"}

## Nothing found message

Set `nothingFoundMessage` option to display a message when no options are available:

::Demo{id="nothing-found"}

## Disabled options

::Demo{id="disabled-options"}

## Groups

::Demo{id="groups"}

## Render option

Use `renderOption` option to customize option rendering:

::Demo{id="render-option"}

## Large data sets

By default, the dropdown is wrapped with `ScrollArea.Autosize`.
Use `maxDropdownHeight` to control the maximum height:

::Demo{id="scroll-area"}

## Control dropdown opened state

Use `dropdownOpened`, `onDropdownOpen` and `onDropdownClose` options to control the dropdown state:

::Demo{id="dropdown-opened"}

## Dropdown position

::Demo{id="dropdown-position"}

## Dropdown width

By default, the dropdown width matches the target element. Use `comboboxProps`
to set a custom width:

::Demo{id="dropdown-width"}

## Dropdown animation

::Demo{id="dropdown-animation"}

## Form submission

`ComboboxPopover` renders a hidden input with the selected value for native form submission.
Use `name` option to set the input name. For multiple selection, values are joined with a comma
by default – use `hiddenInputValuesDivider` to change the separator.

::Demo{id="form-submission"}

::StylesApiSelectors{component="ComboboxPopover"}

:::Note{tone="port" title="Effect UI"}
`ComboboxPopover` has the selectors of [Combobox](/core/combobox) (`dropdown`, `options`,
`option`, `search`, `empty`, `group`, `groupLabel`), with `mantine-ComboboxPopover-*` static
class names. The Styles API tab and the demo below list `Combobox`'s selectors, which include
those.
:::

::Demo{id="styles-api"}
