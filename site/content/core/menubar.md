---
title: Menubar
description: Desktop application style menubar with a row of menu triggers
group: Overlays
props: Menubar, MenubarMenu
styles: Menubar
upstream: core/menubar
source: components/Menubar.ts
---

## Usage

`Menubar` is a desktop-application style menu bar: a horizontal row of triggers
(File, Edit, View, …), each of them opens a dropdown. `Menubar` is built on top of
[Menu](/core/menu), dropdown content is composed from `MenuItem`, `MenuDivider` and other
`Menu` parts.

::Demo{id="usage"}

## How it differs from Menu

[Menu](/core/menu) is one target that toggles one dropdown. `Menubar` coordinates multiple menus:

- Only one menu is open at a time. Moving to another target while a menu is open switches the open menu.
- The whole bar is a single tab stop, arrow keys move focus between targets.

If you need a single dropdown attached to one button, use [Menu](/core/menu) instead.

## Composition

- `Menubar` – root element
- `MenubarMenu` – a single menu, accepts the same options as `Menu`
- `MenubarTarget` – top-level trigger button
- `MenubarDropdown` – dropdown container, accepts the same children as `MenuDropdown`

```ts
import { MenuItem, Menubar, MenubarDropdown, MenubarMenu, MenubarTarget } from "mantine-effect"

// In an Html.component whose Model owns `openIndex`.
const view = (h, model) =>
  Menubar(h, {
    openIndex: model.openIndex,
    onOpenChange: (index) => Msg.ChangedOpenIndex({ index }),
    children: (menubar) => [
      MenubarMenu(menubar, {
        index: 0,
        items: [
          { value: "new", label: "New file" },
          { value: "open", label: "Open…" }
        ],
        children: (menu) => [
          MenubarTarget(menu, h.button.children("File")),
          MenubarDropdown(menu).children(
            MenuItem(menu, { value: "new" }).children("New file"),
            MenuItem(menu, { value: "open" }).children("Open…")
          )
        ]
      }),
      MenubarMenu(menubar, {
        index: 1,
        items: [
          { value: "undo", label: "Undo" },
          { value: "redo", label: "Redo" }
        ],
        children: (menu) => [
          MenubarTarget(menu, h.button.children("Edit")),
          MenubarDropdown(menu).children(
            MenuItem(menu, { value: "undo" }).children("Undo"),
            MenuItem(menu, { value: "redo" }).children("Redo")
          )
        ]
      })
    ]
  })
```

:::Note{tone="port" title="Effect UI"}
The menus are parts of the `menubar` that `children` hands out, and each `MenubarMenu` names its `index`
(Mantine counts the targets in the DOM). As with [Menu](/core/menu), each menu lists its items in `items`,
and `MenubarTarget` takes the target's `<button>` builder.
:::

## Trigger and loop

By default, a menu opens when its target is clicked. Once a menu is open, hovering another
target switches to it. Set `trigger: "hover"` to open menus on hover, the menu closes when
the pointer leaves the bar.

Set `loop: false` to stop arrow key navigation from wrapping around from the last menu
to the first and vice versa.

::Demo{id="hover"}

## Submenus

Use `MenuSub` inside `MenubarDropdown` to create nested submenus, see the
[Menu submenus documentation](/core/menu/#submenus). The [usage demo](#usage) includes
a submenu in the File menu.

## Checkbox and radio items

Use `MenuCheckboxItem` for toggles and `MenuRadioGroup` with `MenuRadioItem` for
single-choice options. By default, clicking these items does not close the menu.

::Demo{id="selectable"}

## Controlled

Use the `openIndex` and `onOpenChange` options to control which menu is open. `openIndex` is the
index of the opened `MenubarMenu` or `null` when all menus are closed.

Use `defaultOpenIndex` to open a menu initially without controlling the state.

::Demo{id="controlled"}

:::Note{tone="port" title="Effect UI"}
The Model always owns `openIndex`: there is no `defaultOpenIndex`. To open a menu initially, start the
Model with its index in `init`.
:::

## Position

By default, dropdowns are positioned at `bottom-start`. Set the `position` option to use a different
[position](/core/menu/#dropdown-position) for all menus in the bar:

```ts
import { Menubar } from "mantine-effect"

const view = (h, model) =>
  Menubar(h, {
    openIndex: model.openIndex,
    onOpenChange: (index) => Msg.ChangedOpenIndex({ index }),
    position: "bottom-end",
    children: (menubar) => [/* …menus */]
  })
```

To override settings of a single menu, pass [Menu](/core/menu) options to `MenubarMenu`,
for example `position` or `closeOnItemClick`.

## Keyboard interactions

When RTL direction is set, `ArrowLeft` and `ArrowRight` are swapped.

| Key | Description |
| --- | --- |
| ArrowRight | Move to the next top-level menu, switch the open menu if one is open |
| ArrowLeft | Move to the previous top-level menu, switch the open menu if one is open |
| ArrowDown / Enter / Space | Open the focused menu and move focus to its first item |
| ArrowUp | Open the focused menu and move focus to its last item |
| Escape | Close the open menu and return focus to its target |
| Home / End | Move to the first / last top-level menu |
| Character keys | Move focus to the next top-level menu that starts with the typed character |
| Tab | Move focus into or out of the menu bar (single tab stop) |

::StylesApiSelectors{component="Menubar"}

::Demo{id="styles-api"}

## Accessibility

`Menubar` follows the [WAI-ARIA menubar pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/):

- The root element has `role="menubar"`
- Each `MenubarTarget` has `role="menuitem"`, `aria-haspopup="menu"` and `aria-expanded`
- `MenubarTarget` children are used as accessible names of the triggers
