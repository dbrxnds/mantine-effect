## Combobox props

You can override [Combobox](/core/combobox) props with `comboboxProps`. This is useful when you need to change some of the props that are not exposed by `{{component}}`, for example the dropdown's `position` and `offset`:

```ts
import { {{component}} } from "mantine-effect"

const view = (h) => {{component}}(h, { comboboxProps: { position: "top", offset: 0 }, data: [] })
```

:::Note{tone="port" title="Effect UI"}
The dropdown renders in the browser's top layer, so there is no portal: `comboboxProps.withinPortal` is accepted and does nothing.
:::

## Change dropdown z-index

```ts
import { {{component}} } from "mantine-effect"

const view = (h) => {{component}}(h, { comboboxProps: { zIndex: 1000 }, data: [] })
```
