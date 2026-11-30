---
title: TreeSelect
description: Select with hierarchical tree data
group: Combobox
props: TreeSelect
styles: TreeSelect
upstream: core/tree-select
source: components/TreeSelect.ts
---

## Usage

`TreeSelect` allows picking one or more values from hierarchical tree data.
It supports three selection modes: single, multiple, and checkbox (with parent-child cascade).

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
The caller's Model owns the value, the expanded nodes and the dropdown's opened state (and the
search text of a searchable select). `TreeSelect` asks for changes with `onChange`,
`onExpandedChange`, `onDropdownOpen` and `onDropdownClose`, which return your messages. That is why
every demo on this page has a Model, where Mantine's demos are uncontrolled.
:::

## Data prop

Data passed to the `data` option must follow the same rules as the [Tree](/core/tree) component:

- Data must be an array of `TreeNodeData` objects
- Each node must have `value` and `label` keys, `value` must be unique
- Each node can have a `children` key with an array of child nodes

```ts
import type { TreeNodeData } from "mantine-effect"

const data: ReadonlyArray<TreeNodeData> = [
  {
    value: "fruits",
    label: "Fruits",
    children: [
      { value: "apple", label: "Apple" },
      { value: "banana", label: "Banana" }
    ]
  },
  { value: "milk", label: "Milk" }
]
```

## Selection modes

Use the `mode` option to change the selection mode:

- `single` (default) – single value selection, renders as an input
- `multiple` – multiple value selection, renders as pills
- `checkbox` – checkbox selection with parent-child cascade, renders as pills

### Multiple mode

::Demo{id="multiple"}

### Checkbox mode

In checkbox mode, checking or unchecking a parent node does the same for all its children.
If only some children are checked, the parent is displayed in indeterminate state.

::Demo{id="checkbox"}

## Controlled

`TreeSelect` is always controlled: the value lives in your Model, and `onChange` maps the new
value to a message.

```ts
import { TreeSelect } from "mantine-effect"

// Single mode: the value is a string or null
TreeSelect(h, {
  data: [],
  value: model.value,
  onChange: (value) => Msg.PickedItem({ value }),
  dropdownOpened: model.opened,
  onDropdownOpen: Msg.RequestedOpen(),
  onDropdownClose: Msg.RequestedClose()
})

// Multiple or checkbox mode: the value is an array of strings
TreeSelect(h, {
  data: [],
  mode: "multiple",
  value: model.values,
  onChange: (values) => Msg.PickedItems({ values }),
  dropdownOpened: model.opened,
  onDropdownOpen: Msg.RequestedOpen(),
  onDropdownClose: Msg.RequestedClose()
})
```

## Searchable

Set the `searchable` option to allow filtering options by user input.
When searching, matching nodes and their ancestors are shown:

::Demo{id="searchable"}

:::Note{tone="port" title="Effect UI"}
The search text is in your Model too: pass `searchValue` and `onSearchChange`. Mantine expands the
picked node's ancestors as a searchable select opens; here your open message does it, with
`expandedForValue(data, value, expanded)`.
:::

## Nothing found

Set the `nothingFoundMessage` option to display a given message when no options match the search query
or there is no data available:

::Demo{id="nothing-found"}

## Clearable

Set the `clearable` option to display the clear button in the right section:

::Demo{id="clearable"}

## Expand on click

Set the `expandOnClick` option to also toggle expansion when clicking a parent node
(in addition to the chevron). Behavior depends on the selection mode:

- `single` and `multiple` – clicking a parent only expands/collapses it. Only leaf nodes can be selected.
- `checkbox` – clicking a parent both toggles its checked state and expands it.

::Demo{id="expand-on-click"}

## Connecting lines

`TreeSelect` renders connecting lines between parent and child nodes by default.
Set `withLines: false` to disable them:

::Demo{id="with-lines"}

## Check strictly

Set `checkStrictly` to disable parent-child cascade in checkbox mode.
Each node's checked state becomes fully independent:

::Demo{id="check-strictly"}

## Checked strategy

The `checkedStrategy` option controls which checked nodes appear in the value and pills
in checkbox mode:

- `child` (default) – only leaf nodes appear in the value
- `all` – all checked nodes (parents and children) appear in the value
- `parent` – only the topmost fully-checked parents appear in the value

::Demo{id="checked-strategy"}

## Max values

Set the `maxValues` option to limit the number of selected values in multiple and checkbox modes:

::Demo{id="max-values"}

## renderNode

Use the `renderNode` function to customize node rendering in the dropdown. It is called
with the node and its state:

::Demo{id="render-node"}

The payload includes `expand`, the message that toggles the expanded state of the node.
Use it to build a custom expand control. Set `expandOnClick: false` to expand nodes
only with your control:

::Demo{id="render-node-expand"}

:::Note{tone="port" title="Effect UI"}
`expand` is a message, not a handler: send it from your control's `click`. Effect UI gives an event
to the innermost element with a handler for it, so a click on the control doesn't also pick the node.
:::

## renderPill

Use the `renderPill` function to customize pills of selected values in `multiple` and
`checkbox` modes. Pass `onRemove` to your pill to remove the value.

`renderPill` is not called for the overflow pill displayed when the number of selected values
exceeds `maxDisplayedValues`, use `maxDisplayedValuesContent` to customize it instead.

::Demo{id="render-pill"}

:::Note{tone="port" title="Effect UI"}
`onRemove` is the message that asks for the value without this item (sent through `onChange`), so it
goes straight to `Pill`'s `onRemove` option.
:::

## Scrollable dropdown

By default, the options list is wrapped with [ScrollArea.Autosize](/core/scroll-area).
You can control the dropdown max-height with the `maxDropdownHeight` option:

::Demo{id="scroll-area"}

::ComboboxProps{component="TreeSelect"}

## Control dropdown opened state

The dropdown opened state is always yours: set `dropdownOpened`, and use `onDropdownOpen` and
`onDropdownClose` to hear the requests to open and close it. Leave them out, as here, and only your
own controls open and close the dropdown.

::Demo{id="dropdown-opened"}

## Dropdown position

By default, the dropdown is displayed below the input if there is enough space; otherwise it is displayed above the input.
You can change this behavior by setting the `position` and `middlewares` options in `comboboxProps`, which are passed down to the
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

:::Note{tone="port" title="Effect UI"}
Mantine's demo styles the dropdown and the input with a CSS module. Here the same rules are written
with `InlineStyles` and their classes passed in `classNames`.
:::

## Dropdown animation

By default, dropdown animations are disabled. To enable them, you can set `transitionProps`,
which will be passed down to the underlying [Transition](/core/transition) component.

::Demo{id="dropdown-animation"}

## Dropdown padding

::Demo{id="dropdown-padding"}

## Dropdown shadow

::Demo{id="dropdown-shadow"}

## Keyboard navigation

`TreeSelect` supports the following keyboard interactions when the dropdown is open:

- `ArrowRight` – expand the highlighted parent node
- `ArrowLeft` – collapse the highlighted parent node, or move to its parent
- `ArrowUp` / `ArrowDown` – move between options
- `Enter` – select the highlighted option

:::Note{tone="port" title="Effect UI"}
The highlight belongs to the kit's combobox, so `ArrowLeft` on a collapsed node doesn't move it to the
node's parent.
:::

## Expand state

The expanded nodes are always controlled: pass `expandedValues` and `onExpandedChange`.
Mantine's `defaultExpandedValues` is the list you start your Model with, and `defaultExpandAll`
is every node of the data:

```ts
import { getTreeExpandedState, TreeSelect } from "mantine-effect"

// Expand specific nodes at first: the Model's initial value
const init = () => ({ expanded: ["fruits", "vegetables"] })

// Expand all nodes at first
const initAll = () => ({ expanded: Object.keys(getTreeExpandedState(data, "*")) })

// In the view
TreeSelect(h, {
  data,
  expandedValues: model.expanded,
  onExpandedChange: (expanded) => Msg.ToggledFolder({ expanded })
  // …
})
```

::InputSections{component="TreeSelect"}

::Demo{id="sections"}

## Input props

::InputFeatures{component="TreeSelect" element="input"}

::Demo{id="configurator"}

## Read only

Set `readOnly` to make the input read only. When `readOnly` is set,
`TreeSelect` will not show suggestions and will not send the `onChange` message.

::Demo{id="read-only"}

## Disabled

Set `disabled` to disable the input. When `disabled` is set,
the user cannot interact with the input and `TreeSelect` will not show suggestions.

::Demo{id="disabled"}

## Error state

::Demo{id="error"}

## Success state

::Demo{id="success"}

::GetElementRef{component="TreeSelect" refType="input"}

::InputAccessibility{component="TreeSelect"}

To set `aria-label` on the clear button, use `clearButtonProps`. Note that this is required
only when `clearable` is set.

```ts
import { TreeSelect } from "mantine-effect"

TreeSelect(h, {
  data: [],
  clearable: true,
  clearButtonProps: {
    "aria-label": "Clear input"
  }
  // value, onChange, dropdownOpened…
})
```
