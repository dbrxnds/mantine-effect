---
title: Styles API
description: Style any inner element of a component with classNames, styles, vars and attributes
group: Styles
upstream: styles/styles-api
source: core/styles.ts
---

## What is Styles API

The Styles API is a set of options and techniques that customize the style of any element
inside a component, inline or with the [theme object](/theming/theme-object). All components that
have styles support the Styles API.

The port renders Mantine's DOM, so its selectors, class names, CSS variables and `data-*` attributes are Mantine's.

## Styles API selectors

Every component that supports the Styles API has a set of element names that can be used to
apply styles to inner elements of the component. For simplicity, these element names are called
selectors in this documentation. You can find selector information under the `Styles API` tab
of a component's page.

The selectors of the [Button](/core/button) component:

| Selector | Static selector | Description |
| --- | --- | --- |
| root | .mantine-Button-root | Root element |
| loader | .mantine-Button-loader | Loader component, displayed only when the `loading` option is set |
| inner | .mantine-Button-inner | Contains all other elements, child of the `root` element |
| section | .mantine-Button-section | Left and right sections of the button |
| label | .mantine-Button-label | Button children |

You can use these selectors in `classNames` and `styles`, both in a component's options and in `theme.components`:

```ts
import { Button, createMantine } from "mantine-effect"

const classNamesDemo = (h) =>
  Button(h, {
    classNames: { root: "my-root-class", label: "my-label-class", inner: "my-inner-class" }
  }).children("Button")

const stylesDemo = (h) =>
  Button(h, {
    styles: { root: { backgroundColor: "red" }, label: { color: "blue" }, inner: { fontSize: "20px" } }
  }).children("Button")

const mantine = createMantine({
  components: {
    Button: {
      classNames: { root: "my-root-class", label: "my-label-class", inner: "my-inner-class" },
      styles: { root: { backgroundColor: "red" }, label: { color: "blue" }, inner: { fontSize: "20px" } }
    }
  }
})

const themeDemo = (h) => mantine.Button(h).children("Button")
```

## classNames prop

With the `classNames` option you can add classes to inner elements of components. It accepts
an object with element names as keys and classes as values:

::Demo{id="class-names"}

## classNames in theme.components

You can also define `classNames` in [`theme.components`](/theming/theme-object) to apply them to all
components of a specific type:

```ts
import { createMantine } from "mantine-effect"
// Styles are the same as in the previous example
import "./Demo.css"

export const mantine = createMantine({
  components: {
    TextInput: {
      classNames: { root: "floating-root", input: "floating-input", label: "floating-label" }
    }
  }
})
```

:::Note{tone="port" title="Effect UI"}
There is no `TextInput.extend`: a `theme.components` entry is a plain object, keyed by the component's
name. It applies to the components `createMantine` returns.
:::

## Components CSS variables

Most components use CSS variables to define colors, sizes, paddings and other
properties. You can override these values with a custom CSS variables resolver function
in [theme.components](/theming/theme-object) or with the `vars` option.

You can find CSS variables information under the `Styles API` tab of a component's page.
The CSS variables of the [Button](/core/button) component:

| Selector | Variable | Description |
| --- | --- | --- |
| root | --button-bg | Controls `background` |
| root | --button-bd | Controls `border` |
| root | --button-hover | Controls `background` when hovered |
| root | --button-color | Controls text `color` |
| root | --button-hover-color | Controls text `color` when hovered |
| root | --button-radius | Controls `border-radius` |
| root | --button-height | Controls `height` of the button |
| root | --button-padding-x | Controls horizontal `padding` of the button |
| root | --button-fz | Controls `font-size` of the button |
| root | --button-justify | Controls `justify-content` of the `inner` element |

An example of a custom CSS variables resolver function that adds more sizes to the [Button](/core/button) component:

::Demo{id="vars"}

The same resolver in the theme applies to every Button:

```ts
import { createMantine } from "mantine-effect"

export const mantine = createMantine({
  components: {
    Button: {
      vars: (theme, props) => {
        if (props.size === "xxl") {
          return { root: { "--button-height": "60px", "--button-padding-x": "30px", "--button-fz": "24px" } }
        }
        return { root: {} }
      }
    }
  }
})
```

## styles prop

The `styles` option works the same way as `classNames`, but applies inline styles. Note that inline
styles have higher specificity than classes, so you can't override them with classes
without using `!important`. You can't use pseudo-classes (for example, `:hover`, `:first-of-type`)
and media queries inside the `styles` option.

::Demo{id="styles"}

> **styles prop usage**
>
> Some examples and demos in the documentation use the `styles` option for convenience, but it isn't
> recommended as the primary means of styling components: the `classNames` option is more flexible.

## Styles API based on component props

You can also pass a function to `classNames` and `styles` in `theme.components`. This function receives
the [theme](/theming/theme-object) as its first argument and the component's options as its second. It returns
an object of classes (for `classNames`) or styles (for `styles`).

You can use this feature to apply styles conditionally, based on the options. For example,
you can change the [TextInput](/core/text-input) label color if the input is required or change the input
background color if the input has an error:

::Demo{id="class-names-props"}

:::Note{tone="port" title="Effect UI"}
On a component's own options, `classNames` and `styles` take an object, not a function. Write the
condition where you call the component: `classNames: { label: cx(required && "label-required") }`.
:::

## Static classes

Every component that supports the Styles API also has static classes that can be used to style
the component without the `classNames` or `styles` options. Static classes have the
`.mantine-{ComponentName}-{selector}` format. For example, the `root` selector of the [Button](/core/button)
component has the `.mantine-Button-root` class.

You can use static classes to style a component with CSS:

```css
.mantine-Button-root {
  background-color: red;
}
```

:::Note{tone="port" title="Effect UI"}
The prefix of static classes is always `mantine`: there is no `classNamesPrefix`.
:::

## Components classes

Classes of each component are available in an object named after it, `<Component>Classes`. For example, you can
find the classes of [Button](/core/button) in `ButtonClasses`:

| Key | Class |
| --- | --- |
| root | m_77c9d27d |
| inner | m_80f1301b |
| label | m_811560b9 |
| section | m_a74036a |
| loader | m_a25b86ee |
| group | m_80d6d844 |
| groupSection | m_70be2a01 |

You can use these classes to create elements with the same styles as Mantine components:

```ts
import { ButtonClasses } from "mantine-effect"

const view = (h) => h.button.attr("type", "button").class(ButtonClasses.root)
```

:::Note{tone="port" title="Effect UI"}
Mantine exposes these as `Button.classes`. The port generates them from the installed `@mantine/core`
(`ButtonClasses`, `BadgeClasses`…), so they always match its CSS.
:::

## Attributes

You can pass attributes to inner elements of components with the `attributes` option.
For example, it can add data attributes for testing purposes:

```ts
import { Button } from "mantine-effect"

const view = (h) =>
  Button(h, {
    attributes: {
      root: { "data-test-id": "root" },
      label: { "data-test-id": "label" },
      inner: { "data-test-id": "inner" }
    }
  }).children("Button")
```
