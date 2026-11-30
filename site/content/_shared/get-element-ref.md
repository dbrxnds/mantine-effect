## Get element ref

:::Note{tone="port" title="Effect UI"}
There are no refs: Mantine's `ref` isn't ported. Work that needs `{{component}}`'s `{{refType}}` element, such as measuring it, focusing it or handing it to a third-party library, is an Effect UI mount (`Mount.make`): an effect that runs with an element's DOM node once it is in the page, and maps its result to a message.
:::

Put the mount on an element you own around `{{component}}` and reach the `{{refType}}` element from its node:

```ts
import { Mount } from "@effect/ui"
import { Effect } from "effect"
import { {{component}} } from "{{package}}"

// Runs with the wrapper's DOM node once it's in the page.
const MeasureField = Mount.make("MeasureField", {}, (node: HTMLElement) =>
  Effect.sync(() => node.querySelector("{{refType}}")?.getBoundingClientRect().width ?? 0)
)

const view = (h, model) =>
  h.div
    .onMount(MeasureField().pipe(Mount.map((width) => Msg.CompletedMeasureField({ width }))))
    .children({{component}}(h, { … }))
```

To mark an inner element, pass attributes to it with the `attributes` option, keyed by its Styles API selector (`attributes: { root: { "data-measure": "true" } }`), and select it by them. When `{{component}}` takes an element builder in its `component` option, the mount can go on that builder directly (`component: h.button.onMount(…)`).
