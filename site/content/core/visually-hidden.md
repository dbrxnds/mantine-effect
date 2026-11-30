---
title: VisuallyHidden
description: Hide element visually but keep it accessible for screen readers
group: Miscellaneous
upstream: core/visually-hidden
source: components/VisuallyHidden.ts
---

## Usage

`VisuallyHidden` is a utility component that hides content visually but leaves it available to screen readers.

For example, it can be used with [ActionIcon](/core/action-icon) component:

```ts
import { ActionIcon, VisuallyHidden } from "mantine-effect"
import { HeartIcon } from "#icons"

const view = (h) =>
  ActionIcon(h).children(HeartIcon(h), VisuallyHidden(h).children("Like post"))
```
