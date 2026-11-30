## Accessibility

If `{{component}}` is used without the `label` option, it will not be announced properly by screen readers:

```ts
import { {{component}} } from "{{package}}"

// Inaccessible input – screen reader will not announce it properly
const view = (h) => {{component}}(h, { … })
```

Set `aria-label` to make the input accessible. In this case the label will not be visible, but screen readers will announce it:

```ts
import { {{component}} } from "{{package}}"

// Accessible input – it has aria-label
const view = (h) => {{component}}(h, { "aria-label": "My input", … })
```

If the `label` option is set, the input will be accessible and it is not required to set `aria-label`:

```ts
import { {{component}} } from "{{package}}"

// Accessible input – it has associated label element
const view = (h) => {{component}}(h, { label: "My input", … })
```
