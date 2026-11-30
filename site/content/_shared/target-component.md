## {{component}}Target children

`{{component}}Target` takes the target as an **element builder** and returns it with the target's attributes and events (`aria-*`, the id the dropdown is placed against, the press that toggles it). Strings, numbers, lists of nodes and finished views are not element builders and can't be a target. A Mantine component with a `renderRoot` option (`Button`, `ActionIcon`, `Badge`, `UnstyledButton`…) is a target when you pass `{{component}}Target` as its `renderRoot`, so the target's attributes land on the component's root element.

```ts
import { {{component}}, {{component}}Target, {{component}}Dropdown, Button } from "mantine-effect"

const view = (h, model) =>
  {{component}}(h, {
    …,
    children: (target) => [
      // Native element – ok
      {{component}}Target(target, h.button.attr("type", "button").children("Native button – ok")),

      // Mantine component – ok
      Button(h, { renderRoot: (root) => {{component}}Target(target, root) }).children("Mantine component – ok"),

      {{component}}Dropdown(target).children("Dropdown")
    ]
  })
```

## Custom components as targets

Mantine requires a custom component inside `{{component}}.Target` to forward `ref` to its root element. In the port there are no refs: a view function of your own can be a target when it returns the builder of its root element, so `{{component}}Target` can add to it. A function that returns something else, such as a list of nodes or a stateful component, can't:

```ts
// Example of code that WILL NOT WORK
import { {{component}}Target } from "mantine-effect"

// ❌ returns two nodes, not one element
const MyComponent = (h) => [h.button.children("My component"), h.button.children("NOT OK")]

{{component}}Target(target, MyComponent(h))
```

Return the root element's builder:

```ts
// Example of code that will work
import { {{component}}Target } from "mantine-effect"

// ✅ returns the root element's builder
const MyComponent = (h) => h.button.attr("type", "button").class("my-component").children("My component")

{{component}}Target(target, MyComponent(h))
```
