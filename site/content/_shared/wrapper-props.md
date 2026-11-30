## Add props to the root element

Attributes passed to the component with `attributes` go to the element of their selector, and most of the input element's own attributes are options. If you need to add attributes to the root element, use `wrapperProps`. In the following example:

- `data-testid="wrapper"` is added to the root element
- `data-testid="input"` is added to the input element

```ts
import { {{component}} } from "mantine-effect"

const view = (h) =>
  {{component}}(h, {
    wrapperProps: { "data-testid": "wrapper" },
    attributes: { input: { "data-testid": "input" } }
  })
```

:::Note{tone="port" title="Effect UI"}
Mantine forwards the props it doesn't know to the input element. The port's options are typed, so element attributes go through `attributes`, keyed by the Styles API selector of the element: `input` (`radio` for `Radio`).
:::
