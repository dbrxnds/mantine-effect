---
title: Pill
description: Removable and non-removable tags
group: Combobox
props: Pill, PillGroup
styles: Pill, PillGroup
upstream: core/pill
source: components/Pill.ts
---

## Usage

::Demo{id="usage"}

## Inside inputs

The `Pill` component is designed to be used inside inputs. It can be used to create custom
multi-select or tag inputs.

::Demo{id="within-input"}

:::Note{tone="port" title="Effect UI"}
Mantine's `Pill.Group` shares its `size` and `disabled` with the pills inside it through React
context. Here `PillGroup` is its own view function, and a pill reads the group's values from its
`group` option: `Pill(h, { group: { size: "sm" } })`. The remove button sends the message you
pass as `onRemove`.
:::

::StylesApiSelectors{component="Pill"}

::Demo{id="styles-api"}
