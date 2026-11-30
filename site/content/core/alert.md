---
title: Alert
description: Attract user attention with important static message
group: Feedback
props: Alert
styles: Alert
upstream: core/alert
source: components/Alert.ts
---

## Usage

::Demo{id="configurator"}

:::Note{tone="port" title="Effect UI"}
The close button sends the message you give `onClose`: the Model that renders the alert decides
whether it stays.
:::

::StylesApiSelectors{component="Alert"}

::Demo{id="styles-api"}

## Accessibility

- Root element role set to `alert`
- `aria-describedby` set to body element id, `aria-labelledby` set to title element id if `title` is provided
- Set `closeButtonLabel` option to make close button accessible

```ts
import { Alert } from "mantine-effect"

// -> not ok
const invalid = (h) => Alert(h, { withCloseButton: true })

// -> ok
const valid = (h) => Alert(h, { withCloseButton: true, closeButtonLabel: "Dismiss" })

// -> ok, without close button, closeButtonLabel is not needed
const alsoValid = (h) => Alert(h)
```
