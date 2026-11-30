## Data formats

`{{component}}`'s `data` option accepts data in one of the following formats:

Array of strings:

```ts
import { {{component}} } from "mantine-effect"

const view = (h) => {{component}}(h, { data: ["React", "Angular"] })
```

Array of objects with `value`, `label` and optional `disabled` keys:

```ts
import { {{component}} } from "mantine-effect"

const view = (h) =>
  {{component}}(h, {
    data: [
      { value: "react", label: "React" },
      { value: "ng", label: "Angular" }
    ]
  })
```

Array of groups with string options:

```ts
import { {{component}} } from "mantine-effect"

const view = (h) =>
  {{component}}(h, {
    data: [
      { group: "Frontend", items: ["React", "Angular"] },
      { group: "Backend", items: ["Express", "Django"] }
    ]
  })
```

Array of groups with object options:

```ts
import { {{component}} } from "mantine-effect"

const view = (h) =>
  {{component}}(h, {
    data: [
      { group: "Frontend", items: [{ value: "react", label: "React" }, { value: "ng", label: "Angular" }] },
      { group: "Backend", items: [{ value: "express", label: "Express" }, { value: "django", label: "Django" }] }
    ]
  })
```

:::Note{tone="port" title="Effect UI"}
Values are strings: Mantine 9's numbers and booleans as option values aren't in the port's `data` type. Use their string form (`"1"`, `"true"`) and convert in your `onChange` message.
:::
