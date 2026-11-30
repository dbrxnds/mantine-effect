---
title: Menu
description: Combine a list of secondary actions into single interactive area
group: Overlays
props: Menu, MenuItem, MenuSelectableItem, MenuSearch, MenuSub
styles: Menu
upstream: core/menu
source: components/Menu.ts
---

## Usage

::Demo{id="usage"}

:::Note{tone="port" title="Effect UI"}
The Model owns `opened`: `onChange` maps the requested state (a press on the target, Escape, an outside
press, a picked item) to a message. The menu lists every item up front in `items` (its `value`, the
`label` typeahead matches, `disabled` and `checked`), and each item part names its `value`. The target
and the dropdown are parts of the `menu` that `children` hands out: `MenuTarget(menu, element)` takes the
target's `<button>` builder, here a [Button](/core/button)'s root through `renderRoot`. A picked item
sends its own `onClick` message, or else `onItemClick(value)`.
:::

## Submenus

::Demo{id="sub"}

:::Note{tone="port" title="Effect UI"}
`MenuSub(menu, { value, opened, onChange, items, children })` draws a submenu inside a dropdown: `value`
names the parent's item that opens it (listed in the parent's `items`), and the Model owns each
submenu's `opened`, as the root's. `MenuSubItem(sub, …)` draws that item with the chevron and
`MenuSubDropdown(sub)` its dropdown.
:::

Use `safeAreaPolygon` to keep a submenu open while the cursor moves from the target toward the dropdown.
Pass an object to adjust [Floating UI `safePolygon`](https://floating-ui.com/docs/useHover#safepolygon) options, for example when `offset` creates a larger gap between the target and dropdown.

::Demo{id="sub-safe-area-polygon"}

:::Note{tone="port" title="Effect UI"}
`safeAreaPolygon` isn't an option: the port has no Floating UI, and the kit's submenu decides on its own
how the pointer may travel from the item to the dropdown. The demo keeps `offset: 16` without it.
:::

## Search

`MenuSearch` renders a search input inside the dropdown. Focus stays on the input while
`ArrowUp`/`ArrowDown` move a highlight through items, and `Enter` triggers the highlighted item.
Filtering is controlled by the user – pass `query` and `onQueryChange` to `Menu` and filter the `MenuItem`
children based on the query. By default, the search value is cleared automatically after the menu close
transition completes – disable with `clearSearchOnClose={false}` if you want to preserve the query
between openings.

::Demo{id="search"}

:::Note{tone="port" title="Effect UI"}
The menu's `query` holds the text and `onQueryChange` maps what's typed to a message. List only the
matching items in `items`, and draw the dropdown with `MenuDropdown(menu, { withSearch: true })`, which
leaves out the focus placeholder as Mantine does once a search is drawn. There is no
`clearSearchOnClose`: once the menu closes the kit sends `onQueryChange("")`, and an `update` that wants
to keep the query between openings ignores it while the menu is closed.
:::

The same approach works with submenus. To keep a parent visible when a nested item matches,
include the parent in the filtered tree if any of its descendants match the query:

::Demo{id="search-nested"}

## Checkbox items

`MenuCheckboxItem` renders a menu item with a check indicator. It works like a regular
[Checkbox](/core/checkbox/) – its entry in `items` holds `checked` and `onChange` maps the new state to a
message. By default, clicking a checkbox item does not close the menu;
set `closeMenuOnClick` on the item (or `closeOnItemClick: false` on the `Menu`)
to override:

::Demo{id="checkbox-item"}

## Checkbox group

Draw `MenuCheckboxItem` parts with the context `MenuCheckboxGroup` returns to manage multi-select state
with a single `value: string[]` / `onChange` pair. Each item needs a `value`. Clicking an item toggles its
value in the group.

`MenuCheckboxItem` can still be used standalone (without a group) with its own `checked` (in `items`) and
`onChange`. Item-level `onChange` also overrides the group when both are present.

::Demo{id="checkbox-group"}

:::Note{tone="port" title="Effect UI"}
Mantine's `Menu.CheckboxGroup` wraps its items. Here `MenuCheckboxGroup(menu, { value, onChange })`
returns a context, and the items drawn with it belong to the group. `defaultValue` and `defaultChecked`
aren't ported: the Model owns the values.
:::

## Radio items

`MenuRadioItem` represents a single option inside a `MenuRadioGroup`. The group manages
the selected value via `value`/`onChange`. The currently selected item displays an indicator dot. Like
checkbox items, radio items do not close the menu on click by default:

::Demo{id="radio-item"}

## Aligning labels of items with and without indicators

Use the `alignItemsLabels` option of `Menu` to control how indicator slot space is reserved.
This is useful when mixing `MenuItem` with `MenuCheckboxItem` or `MenuRadioItem` and you
want labels to start at the same horizontal position:

- `alignItemsLabels: "with-indicators"` (default) – reserves indicator space on `MenuCheckboxItem`
  and `MenuRadioItem` only. Regular `MenuItem` is not padded.
- `alignItemsLabels: "all"` – reserves indicator space on every `MenuItem`, so labels of plain
  items align with checkbox and radio items.
- `alignItemsLabels: "none"` – reserves indicator space only on items that currently show an
  indicator. Unchecked checkbox and radio items render without the slot (layout shifts when
  toggled).

::Demo{id="align-items-labels"}

## Custom check icon

Use the `checkIcon` option to replace the default indicator rendered by `MenuCheckboxItem` and
`MenuRadioItem`. Setting `checkIcon` on `Menu` applies to all checkbox/radio items in the
dropdown. Setting `checkIcon` on an individual item overrides the menu-level value:

::Demo{id="check-icon"}

## Type-ahead navigation

When focus is inside the dropdown and `MenuSearch` is not used, pressing a printable character
key moves focus to the next menu item whose label starts with the typed character. Pressing the
same character again cycles through items that start with it. Multiple characters typed in quick
succession (within 500ms) match items whose labels start with the full typed string. Disabled
items are skipped.

:::Note{tone="port" title="Effect UI"}
Type-ahead matches the `label` of each entry in `items`.
:::

## Context menu

Use `MenuContextMenu` to open the menu dropdown at the cursor position on right-click.
It replaces `MenuTarget` and takes the element that should respond to the `contextmenu` event –
the browser's default context menu is suppressed, and the Mantine `MenuDropdown` is positioned
at the cursor instead. Right-clicking again repositions the dropdown to the new coordinates.
Set `disabled` to restore the browser's default context menu:

::Demo{id="context-menu"}

### Touch devices

On touch devices (most notably iOS Safari, which does not fire the `contextmenu` event),
the dropdown is opened with a long-press instead. Use the `longPressDelay` prop to control
how long the element must be pressed before the dropdown opens, `500`ms by default.

:::Note{tone="port" title="Effect UI"}
The kit opens the dropdown on a long press too, but `MenuContextMenu` takes only `disabled`:
there is no `longPressDelay`, the kit's own delay applies.
:::

To prevent the native text-selection callout from appearing under the dropdown on touch
devices, `MenuContextMenu` disables text selection (`user-select: none`) on the element.

## Controlled

The dropdown's opened state is controlled with the `opened` and `onChange` options:

```ts
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Menu } from "mantine-effect"

const Msg = UiSchema.TaggedEnum({ ChangedOpened: { opened: Schema.Boolean } })

const Demo = Html.component({
  name: "Demo",
  model: Schema.Struct({ opened: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ opened: false }),
  update: { ChangedOpened: ($, { opened }) => $.evolve({ opened }) },
  view: (h, model) =>
    Menu(h, {
      opened: model.opened,
      onChange: (opened) => Msg.ChangedOpened({ opened }),
      items: [/* … */],
      children: (menu) => [/* Menu content */]
    })
})
```

:::Note{tone="port" title="Effect UI"}
Every menu is controlled: the Model owns `opened`, and there is no uncontrolled `defaultOpened`.
Without `onChange`, the requests go to `onOpen` and `onClose`.
:::

## Show menu on hover

Set `trigger: "hover"` to reveal the dropdown when hovering over the menu target and dropdown.
The `closeDelay` and `openDelay` options can be used to control open and close delay in ms.
Note that:

- If you set `closeDelay: 0` then the menu will close before the user reaches the dropdown, so set `offset: 0` to remove space between the target element and dropdown.
- Menu with `trigger: "hover"` is not accessible – users that navigate with the keyboard will not be able to use it. If you need both hover and click triggers, use `trigger: "click-hover"`.

::Demo{id="hover"}

To make a `Menu` that is revealed on hover accessible on all devices, use `trigger: "click-hover"` instead.
The dropdown will be revealed on hover on desktop and on click on mobile devices.

::Demo{id="click-hover"}

## Disabled items

::Demo{id="disabled"}

## Dropdown position

::Demo{id="position-configurator"}

## Transitions

The Menu dropdown can be animated with any of the premade transitions from the [Transition](/core/transition/) component:

::Demo{id="transitions"}

## Custom component as MenuItem

By default, Mantine's `Menu.Item` renders as a button element. To change that, set the `component` prop.

:::Note{tone="port" title="Effect UI"}
`MenuItem` has no `component` option: an item is the kit's item part, which takes a `<div>`
(`role="menuitem"`), so it can't be an `<a>`. To navigate from a menu, give the item an `onClick` message
and navigate in `update` (with the Router's `push`, for example). Mantine's demo of
`component="a" href="https://mantine.dev"` items isn't ported, nor its note on components that must
spread props to their root, which is a React concern.
:::

## Custom component as target

::Demo{id="custom-control"}

:::Note{tone="port" title="Effect UI"}
`MenuTarget(menu, element)` adds the kit's trigger to a `<button>` builder. A view function of your own
makes itself a target the way Mantine's components do here: it takes `renderRoot` and passes it to its
root (`UnstyledButton`, `Button`, `ActionIcon`…), and the caller passes `(root) => MenuTarget(menu, root)`.
:::

::StylesApiSelectors{component="Menu"}

::Demo{id="styles-api"}

::TargetComponent{component="Menu"}

## Accessibility

Menu follows [WAI-ARIA recommendations](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/examples/menu-button-links/):

- Dropdown element has `role="menu"` and `aria-labelledby="target-id"` attributes
- Target element has `aria-haspopup="menu"`, `aria-expanded`, `aria-controls="dropdown-id"` attributes
- Menu item has `role="menuitem"` attribute

Whilst the dropdown is unopened, the `aria-controls` attribute will be undefined

:::Note{tone="port" title="Effect UI"}
The kit writes the ids and ARIA of the target, the dropdown and the items.
:::

### Supported target elements

A Menu with `trigger: "click"` (default) is accessible only when its target is a `button` element or a
component that renders one ([Button](/core/button/), [ActionIcon](/core/action-icon/), etc.).
Other elements will not support `Space` and `Enter` key presses.

:::Note{tone="port" title="Effect UI"}
`MenuTarget` is typed to take a `<button>` builder: the kit's trigger part requires one.
:::

### Hover menu

Menu with `trigger: "hover"` is not accessible – it cannot be accessed with the keyboard. Use it only if you do not care about accessibility. If you need both hover and click triggers, use `trigger: "click-hover"`.

### Navigation

If you are using the Menu to build navigation, you can use the options from the demo below to follow the [WAI-ARIA recommendations for navigation](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/).

::Demo{id="navigation"}

:::Note{tone="port" title="Effect UI"}
Mantine's demo also sets `withinPortal={false}`, `trapFocus={false}` and `menuItemTabIndex={0}`. The
port has none of them: the dropdown sits in the top layer (no portal), the kit's menu doesn't trap
focus, and the kit owns each item's `tabindex`.
:::

### Keyboard interactions

| Key | Description | Condition |
| --- | --- | --- |
| Escape | Closes dropdown | Focus within dropdown |
| Space/Enter | Opens/closes dropdown | Focus on target element |
| ArrowUp | Moves focus to previous menu item | Focus within dropdown |
| ArrowDown | Moves focus to next menu item | Focus within dropdown |
| Home | Moves focus to first menu item | Focus within dropdown |
| End | Moves focus to last menu item | Focus within dropdown |
| ArrowUp/ArrowDown | Moves highlight to previous/next menu item without leaving the input | Focus on MenuSearch |
| Enter | Triggers the highlighted item | Focus on MenuSearch |
| Printable character | Moves focus to the next item whose label starts with the typed character. Pressing the same character cycles through matches. Multiple characters typed within 500ms match items whose labels start with the typed string. | Focus within dropdown, no MenuSearch |

If you also need to support `Tab` and `Shift + Tab` then set `menuItemTabIndex={0}`.

:::Note{tone="port" title="Effect UI"}
There is no `menuItemTabIndex`: the kit owns the items' `tabindex`.
:::
