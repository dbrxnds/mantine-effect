---
title: CSS files list
description: The CSS files of @mantine/core you can import per component
group: Styles
upstream: styles/css-files-list
source: styles/styles.css
---

This page lists the CSS files that you can import from the `@mantine/core` package
as a replacement for `mantine-effect/styles.css`, which imports `@mantine/core/styles.css`.

:::Note{tone="port" title="Effect UI"}
Importing per component, also import `mantine-effect/styles/responsive.css` if you use
[responsive values](/styles/responsive). With pnpm, add `@mantine/core@9.8.3` to your own dependencies
to import its files. See [Mantine styles](/styles/mantine-styles).
:::

## Components dependencies

Some components require additional styles to work properly. For example, the [Button](/core/button)
component is based on [UnstyledButton](/core/unstyled-button). If you want to use [Button](/core/button),
you need to import styles for `UnstyledButton` as well.

```ts
import "@mantine/core/styles/UnstyledButton.css"
import "@mantine/core/styles/Button.css"
```

Some components like [Select](/core/select) don't have any styles of their own: they are built
on top of other components. To find out which components a particular component uses, check
the component's source code, or its rendered classes (`mantine-Input-input`, `mantine-Popover-dropdown`…).

If you aren't sure which components a particular component uses, you can import
all styles of components that are reused in other components:

```ts
import "@mantine/core/styles/ScrollArea.css"
import "@mantine/core/styles/UnstyledButton.css"
import "@mantine/core/styles/VisuallyHidden.css"
import "@mantine/core/styles/Paper.css"
import "@mantine/core/styles/Popover.css"
import "@mantine/core/styles/CloseButton.css"
import "@mantine/core/styles/Group.css"
import "@mantine/core/styles/Loader.css"
import "@mantine/core/styles/Overlay.css"
import "@mantine/core/styles/ModalBase.css"
import "@mantine/core/styles/Input.css"
import "@mantine/core/styles/InlineInput.css"
import "@mantine/core/styles/Flex.css"
import "@mantine/core/styles/FloatingIndicator.css"
import "@mantine/core/styles/ActionIcon.css"
```

## Global styles

All components depend on global styles. You need to import them before
all other styles:

- `baseline.css`: a minimal CSS reset, sets `box-sizing: border-box` and changes font properties
- `default-css-variables.css`: contains all CSS variables generated from the default theme
- `global.css`: global classes used in components

```ts
import "@mantine/core/styles/baseline.css"
import "@mantine/core/styles/default-css-variables.css"
import "@mantine/core/styles/global.css"
```

## Import order

It is important to maintain the correct styles import order. For example, if you want to use
the [Button](/core/button) component, you need to import styles for
[UnstyledButton](/core/unstyled-button) first and then import styles for [Button](/core/button).

```ts
// ✅ Correct order: Button styles override UnstyledButton styles
import "@mantine/core/styles/UnstyledButton.css"
import "@mantine/core/styles/Button.css"
```

```ts
// ❌ Incorrect order: UnstyledButton styles override Button styles
import "@mantine/core/styles/Button.css"
import "@mantine/core/styles/UnstyledButton.css"
```

## Files list

Note that if you can't find a particular file in the list below, the component
doesn't have any styles of its own or is built on top of other components. Each file also has a
`.layer.css` version, wrapped in `@layer mantine`.

| Component | Import |
| --- | --- |
| Accordion | `import "@mantine/core/styles/Accordion.css"` |
| ActionBar | `import "@mantine/core/styles/ActionBar.css"` |
| ActionIcon | `import "@mantine/core/styles/ActionIcon.css"` |
| Affix | `import "@mantine/core/styles/Affix.css"` |
| Alert | `import "@mantine/core/styles/Alert.css"` |
| Anchor | `import "@mantine/core/styles/Anchor.css"` |
| AngleSlider | `import "@mantine/core/styles/AngleSlider.css"` |
| AppShell | `import "@mantine/core/styles/AppShell.css"` |
| AspectRatio | `import "@mantine/core/styles/AspectRatio.css"` |
| Avatar | `import "@mantine/core/styles/Avatar.css"` |
| BackgroundImage | `import "@mantine/core/styles/BackgroundImage.css"` |
| Badge | `import "@mantine/core/styles/Badge.css"` |
| Blockquote | `import "@mantine/core/styles/Blockquote.css"` |
| Breadcrumbs | `import "@mantine/core/styles/Breadcrumbs.css"` |
| Burger | `import "@mantine/core/styles/Burger.css"` |
| Button | `import "@mantine/core/styles/Button.css"` |
| Card | `import "@mantine/core/styles/Card.css"` |
| Cascader | `import "@mantine/core/styles/Cascader.css"` |
| Center | `import "@mantine/core/styles/Center.css"` |
| Checkbox | `import "@mantine/core/styles/Checkbox.css"` |
| CheckboxCard | `import "@mantine/core/styles/CheckboxCard.css"` |
| CheckboxIndicator | `import "@mantine/core/styles/CheckboxIndicator.css"` |
| Chip | `import "@mantine/core/styles/Chip.css"` |
| CloseButton | `import "@mantine/core/styles/CloseButton.css"` |
| Code | `import "@mantine/core/styles/Code.css"` |
| ColorInput | `import "@mantine/core/styles/ColorInput.css"` |
| ColorPicker | `import "@mantine/core/styles/ColorPicker.css"` |
| ColorSwatch | `import "@mantine/core/styles/ColorSwatch.css"` |
| Combobox | `import "@mantine/core/styles/Combobox.css"` |
| Container | `import "@mantine/core/styles/Container.css"` |
| DataList | `import "@mantine/core/styles/DataList.css"` |
| Dialog | `import "@mantine/core/styles/Dialog.css"` |
| Divider | `import "@mantine/core/styles/Divider.css"` |
| Drawer | `import "@mantine/core/styles/Drawer.css"` |
| EmptyState | `import "@mantine/core/styles/EmptyState.css"` |
| Fieldset | `import "@mantine/core/styles/Fieldset.css"` |
| Flex | `import "@mantine/core/styles/Flex.css"` |
| FloatingIndicator | `import "@mantine/core/styles/FloatingIndicator.css"` |
| FloatingWindow | `import "@mantine/core/styles/FloatingWindow.css"` |
| Grid | `import "@mantine/core/styles/Grid.css"` |
| Group | `import "@mantine/core/styles/Group.css"` |
| Image | `import "@mantine/core/styles/Image.css"` |
| Indicator | `import "@mantine/core/styles/Indicator.css"` |
| InlineInput | `import "@mantine/core/styles/InlineInput.css"` |
| Input | `import "@mantine/core/styles/Input.css"` |
| Kbd | `import "@mantine/core/styles/Kbd.css"` |
| List | `import "@mantine/core/styles/List.css"` |
| Loader | `import "@mantine/core/styles/Loader.css"` |
| LoadingOverlay | `import "@mantine/core/styles/LoadingOverlay.css"` |
| Mark | `import "@mantine/core/styles/Mark.css"` |
| Marquee | `import "@mantine/core/styles/Marquee.css"` |
| Mentions | `import "@mantine/core/styles/Mentions.css"` |
| Menu | `import "@mantine/core/styles/Menu.css"` |
| Menubar | `import "@mantine/core/styles/Menubar.css"` |
| Modal | `import "@mantine/core/styles/Modal.css"` |
| ModalBase | `import "@mantine/core/styles/ModalBase.css"` |
| NavLink | `import "@mantine/core/styles/NavLink.css"` |
| Notification | `import "@mantine/core/styles/Notification.css"` |
| NumberInput | `import "@mantine/core/styles/NumberInput.css"` |
| OverflowList | `import "@mantine/core/styles/OverflowList.css"` |
| Overlay | `import "@mantine/core/styles/Overlay.css"` |
| Pagination | `import "@mantine/core/styles/Pagination.css"` |
| Paper | `import "@mantine/core/styles/Paper.css"` |
| PasswordInput | `import "@mantine/core/styles/PasswordInput.css"` |
| PhoneInput | `import "@mantine/core/styles/PhoneInput.css"` |
| Pill | `import "@mantine/core/styles/Pill.css"` |
| PillsInput | `import "@mantine/core/styles/PillsInput.css"` |
| PinInput | `import "@mantine/core/styles/PinInput.css"` |
| Popover | `import "@mantine/core/styles/Popover.css"` |
| Progress | `import "@mantine/core/styles/Progress.css"` |
| Radio | `import "@mantine/core/styles/Radio.css"` |
| RadioCard | `import "@mantine/core/styles/RadioCard.css"` |
| RadioIndicator | `import "@mantine/core/styles/RadioIndicator.css"` |
| Rating | `import "@mantine/core/styles/Rating.css"` |
| RingProgress | `import "@mantine/core/styles/RingProgress.css"` |
| RollingNumber | `import "@mantine/core/styles/RollingNumber.css"` |
| ScrollArea | `import "@mantine/core/styles/ScrollArea.css"` |
| Scroller | `import "@mantine/core/styles/Scroller.css"` |
| SegmentedControl | `import "@mantine/core/styles/SegmentedControl.css"` |
| SemiCircleProgress | `import "@mantine/core/styles/SemiCircleProgress.css"` |
| SimpleGrid | `import "@mantine/core/styles/SimpleGrid.css"` |
| Skeleton | `import "@mantine/core/styles/Skeleton.css"` |
| Slider | `import "@mantine/core/styles/Slider.css"` |
| Splitter | `import "@mantine/core/styles/Splitter.css"` |
| Spoiler | `import "@mantine/core/styles/Spoiler.css"` |
| Stack | `import "@mantine/core/styles/Stack.css"` |
| Stepper | `import "@mantine/core/styles/Stepper.css"` |
| Switch | `import "@mantine/core/styles/Switch.css"` |
| Table | `import "@mantine/core/styles/Table.css"` |
| TableOfContents | `import "@mantine/core/styles/TableOfContents.css"` |
| Tabs | `import "@mantine/core/styles/Tabs.css"` |
| Text | `import "@mantine/core/styles/Text.css"` |
| ThemeIcon | `import "@mantine/core/styles/ThemeIcon.css"` |
| Timeline | `import "@mantine/core/styles/Timeline.css"` |
| Title | `import "@mantine/core/styles/Title.css"` |
| Toggle | `import "@mantine/core/styles/Toggle.css"` |
| Toolbar | `import "@mantine/core/styles/Toolbar.css"` |
| Tooltip | `import "@mantine/core/styles/Tooltip.css"` |
| Tour | `import "@mantine/core/styles/Tour.css"` |
| Tree | `import "@mantine/core/styles/Tree.css"` |
| TreeSelect | `import "@mantine/core/styles/TreeSelect.css"` |
| Typography | `import "@mantine/core/styles/Typography.css"` |
| UnstyledButton | `import "@mantine/core/styles/UnstyledButton.css"` |
| VisuallyHidden | `import "@mantine/core/styles/VisuallyHidden.css"` |
