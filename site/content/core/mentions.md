---
title: Mentions
description: Capture @-mentions in a textarea with a markup value and suggestions dropdown
group: Combobox
props: Mentions, Mention
styles: Mentions
upstream: core/mentions
source: components/Mentions.ts
---

## Usage

`Mentions` is a textarea that opens a suggestions dropdown when the user types a trigger character,
for example `@` or `#`. Picking a suggestion inserts a mention into the value. Mentions are atomic:
deleting any part of a mention removes the whole mention.

:::Note{tone="port" title="Effect UI"}
The Model owns the markup value: `value` is required and `onChange` maps each change to a message.
There is no `defaultValue` or `ref`. Mantine's `<Mentions.Mention>` children are the `sources`
option, a list built with `Mention(...)`. What the caller never stores (the caret, the active query,
the highlighted suggestion, the undo history, async results) lives in the component.
:::

::Demo{id="usage"}

## Value and markup

`Mentions` value is a markup string: each mention is stored as `@[__display__](__id__)`,
while the user sees only the display text. For example, the value:

```ts
"Hey @[Walter White](walter), are you there?"
```

is displayed as `Hey Walter White, are you there?`. When `name` is set, the markup value
is submitted with native forms.

By default, the trigger character is not displayed. Set `withTrigger` on `Mention`
to display the same value as `Hey @Walter White, are you there?`:

::Demo{id="show-trigger"}

## Custom mention rendering

Use `renderMention` option to customize how mentions are displayed, for example to add
a tooltip or a `HoverCard`. The returned content must take the same space as the mention
text, otherwise mentions are misaligned with the input text:

:::Note{tone="port" title="Effect UI"}
A `HoverCard` keeps its hover state, so two of them in one view each take a `key`.
`renderMention` gets the mention's `id`, `display`, `trigger` and `selectionState` but no
position, so the demo keys each card by its id and how many mentions of that id came before it.
:::

::Demo{id="render-mention"}

## Custom suggestions

Use `renderSuggestion` on `Mention` to customize suggestions in the dropdown.
`item` is the data item with all of its additional fields:

::Demo{id="render-suggestion"}

## onChange payload

Unlike other Mantine inputs, `Mentions` `onChange` is called with an object instead of a string:

```ts
import { Mention, Mentions } from "mantine-effect"

const view = (h, model) =>
  Mentions(h, {
    value: model.comment,
    onChange: (payload) => {
      payload.value // Markup value: "Hey @[Walter White](walter)"
      payload.plainTextValue // What the user sees: "Hey Walter White"
      payload.idValue // Display replaced by id: "Hey walter"
      payload.mentions // Array of mentions present in the value
      payload.mentionId // Id of the mention that triggered the change, if any
      payload.previousValue // Previous markup value
      payload.reason // { type } – what caused the change
      return Msg.UpdatedComment({ comment: payload.value })
    },
    sources: [Mention({ trigger: "@", data: [{ id: "walter", display: "Walter White" }] })]
  })
```

`payload.reason.type` is one of:

- `'input'` – regular typing or deletion that does not remove a mention
- `'mention-add'` – a suggestion was inserted (`payload.mentionId` is set)
- `'mention-remove'` – an edit removed one or more mentions
- `'paste'` – text was pasted
- `'cut'` – a selection was cut
- `'insert-text'` – text was dragged and dropped into the field
- `'undo'` and `'redo'` – the change came from the undo history

:::Note{tone="port" title="Effect UI"}
`payload.reason` has no `nativeEvent`: a message carries data, not the DOM event.
:::

## Usage with form

`Mentions` `onChange` receives a payload object, so a form stores the markup string from
`payload.value` itself, and passes its `error` to the field:

```ts
import { Mention, Mentions } from "mantine-effect"

const view = (h, model) =>
  Mentions(h, {
    value: model.form.comment,
    error: model.errors.comment,
    onChange: (payload) => Msg.UpdatedComment({ comment: payload.value }),
    sources: [Mention({ trigger: "@", data: users })]
  })
```

:::Note{tone="port" title="Effect UI"}
`@mantine/form` is not ported: a form's values live in the Model, and Effect UI's `Validation`
validates them. The field takes the markup string from `payload.value`. The port's `Mentions`
has no `onFocus` or `onBlur` option, so a form that validates when a field is left can't hear
the blur of this field.
:::

## onAdd

`onAdd` on `Mention` is called when a suggestion is inserted. `startPos` and `endPos`
are positions in the text the user sees, not in the markup value:

```ts
import { Mention, Mentions } from "mantine-effect"

const view = (h, model) =>
  Mentions(h, {
    value: model.comment,
    onChange: (payload) => Msg.UpdatedComment({ comment: payload.value }),
    sources: [
      Mention({
        trigger: "@",
        data: [{ id: "walter", display: "Walter White" }],
        // Mentioned Walter White (walter) at 4–17
        onAdd: ({ id, display, startPos, endPos }) => Msg.MentionedUser({ id, display, startPos, endPos })
      })
    ]
  })
```

## Copy and paste

Mentions are kept when text is copied or cut and then pasted into a `Mentions` field
that has the same triggers. Other applications receive plain text. A mention that is
selected only partially is copied as plain text.

## Multiple triggers

Add one `Mention` to `sources` for each trigger. The markup starts with the trigger: mentions
of the `#` source below are stored as `#[__display__](__id__)`:

::Demo{id="multiple-triggers"}

## RegExp triggers

`trigger` also accepts a `RegExp` that matches the trigger character. Mentions of a `RegExp`
trigger are stored as `@[__display__](__id__)`, use `markup` option to change that.
For example, the source below opens the dropdown on both `@` and `+`:

```ts
import { Mention, Mentions } from "mantine-effect"

const view = (h, model) =>
  Mentions(h, {
    value: model.comment,
    onChange: (payload) => Msg.UpdatedComment({ comment: payload.value }),
    sources: [Mention({ trigger: /[@+]/, data: users })]
  })
```

To control how the query is matched, use a `RegExp` with two capture groups. It must be
anchored to the end of the text with `$`, group 1 must capture the trigger with the query
and group 2 the query.

## Data sources

`data` option of `Mention` accepts an array of `{ id, display }` items or a function
that returns matches. Array data is filtered by the query: an item matches when its `display`
or `id` contains the query, case-insensitively.

- Set `ignoreAccents` to ignore accents when filtering array data, for example to match `José` with `jose`
- Set `allowSpaceInQuery` to allow spaces in the query. By default, the query ends at the first whitespace.

## Custom filter

Use `filter` option of `Mentions` to change how array data is filtered. Set `filter: false`
to display array data as is, for example when it is already filtered on the server.

```ts
import { Mention, Mentions, type MentionsFilter } from "mantine-effect"

const startsWithFilter: MentionsFilter = ({ query, items }) =>
  items.filter((item) => (item.display ?? item.id).toLowerCase().startsWith(query.toLowerCase()))

const view = (h, model) =>
  Mentions(h, {
    filter: startsWithFilter,
    value: model.comment,
    onChange: (payload) => Msg.UpdatedComment({ comment: payload.value }),
    sources: [Mention({ trigger: "@", data: [{ id: "walter", display: "Walter White" }] })]
  })
```

## maxSuggestions

Set `maxSuggestions` on `Mention` to limit the number of displayed suggestions:

```ts
import { Mention, Mentions } from "mantine-effect"

const view = (h, model) =>
  Mentions(h, {
    value: model.comment,
    onChange: (payload) => Msg.UpdatedComment({ comment: payload.value }),
    sources: [Mention({ trigger: "@", data: users, maxSuggestions: 5 })]
  })
```

## Async data

`data` function can be asynchronous. It is called with the query and an object with
`signal` that is aborted when the request becomes stale. Use `debounceMs` to debounce requests:

::Demo{id="async"}

## Loading, empty and error states

Use `loadingMessage`, `errorMessage` and `nothingFoundMessage` options of `Mentions` to change
messages displayed in the dropdown. To change empty and error states of a single source,
use `renderEmpty` and `renderError` on `Mention`:

```ts
import { Mention, Mentions } from "mantine-effect"

const view = (h, model) =>
  Mentions(h, {
    loadingMessage: "Searching users…",
    errorMessage: "Could not load users",
    nothingFoundMessage: "No users found",
    value: model.comment,
    onChange: (payload) => Msg.UpdatedComment({ comment: payload.value }),
    sources: [
      Mention({
        trigger: "@",
        data: searchUsers,
        renderEmpty: (query) => `No users match "${query}"`,
        renderError: (query) => `Search for "${query}" failed`
      })
    ]
  })
```

## Custom markup

Use `markup` option of `Mention` to change how mentions are stored, for example
`{{__id__}}`. If the format cannot be described with a template, pass a serializer object
with `insert` and `findAll` methods.

With the default markup, `id` must not contain `)` and `display` must not contain `](`.
If your data can contain these characters, use a serializer object.

## displayTransform

`displayTransform` on `Mention` changes the displayed text of mentions without
changing the value:

```ts
import { Mention, Mentions } from "mantine-effect"

// init: () => ({ comment: "Assigned to @[Walter White](walter)" })
const view = (h, model) =>
  Mentions(h, {
    value: model.comment,
    onChange: (payload) => Msg.UpdatedComment({ comment: payload.value }),
    sources: [
      Mention({
        trigger: "@",
        data: users,
        displayTransform: (id, display) => display.split(" ")[0]
      })
    ]
  })
```

The value above is displayed as `Assigned to Walter`, while the markup still stores the full
`Walter White` display.

## Mention styles

Set `className` and `style` on `Mention` to style mentions of a single source:

```ts
import { Mention, Mentions } from "mantine-effect"

const view = (h, model) =>
  Mentions(h, {
    value: model.comment,
    onChange: (payload) => Msg.UpdatedComment({ comment: payload.value }),
    sources: [
      Mention({ trigger: "@", data: users }),
      Mention({
        trigger: "#",
        data: tags,
        style: { backgroundColor: "var(--mantine-color-teal-light)" }
      })
    ]
  })
```

To style mentions of all sources, use the `highlight` Styles API selector or the
`--mentions-highlight-color` and `--mentions-highlight-bg` CSS variables.

## Anchor mode

By default, the dropdown is displayed below the caret. Set `anchorMode: "left"` to align it
with the left edge of the input. Use `suggestionsPlacement` to display it above the input (`above`)
or on the side with more space (`auto`).

## Inline suggestions

Set `suggestionsDisplay: "inline"` to display the first match as ghost text at the caret
instead of the dropdown. The ghost text is displayed only when the match starts with the query.
Press `Tab` or `Enter` to accept it:

::Demo{id="inline"}

## Caret-aware styling

Mentions have `data-mention-selection` attribute that you can use to style them based on
the caret position and selection:

- `inside` – the caret is inside the mention
- `boundary` – the caret is at the edge of the mention
- `partial` – a part of the mention is selected
- `full` – the whole mention is selected

:::Note{tone="port" title="Effect UI"}
Mantine's demo styles the `highlight` selector with a CSS module. The demo below writes the same
rules in a stylesheet it renders with `InlineStyles`, under a class name it passes in `classNames`.
:::

::Demo{id="caret-styling"}

`onSelectionChange` is called with the current selection and the mentions it overlaps.

## Parsing mentions

Use `getMentions` function to get mentions from a markup value, for example on submit:

```ts
import { getMentions } from "mantine-effect"

const mentions = getMentions("Hey @[Walter White](walter)", [{ trigger: "@" }])
// [{ id: "walter", display: "Walter White", index: 4, plainTextIndex: 4, trigger: "@" }]
```

`mantine-effect` also exports `createMarkupSerializer` to build a serializer from a template
string and `makeTriggerRegex` to build a trigger `RegExp`.

## Undo and redo

`Mentions` keeps its own undo history instead of the native one: undo and redo shortcuts
restore removed mentions. Changes of the `value` made outside of the component,
for example a form reset, can be undone as well.

## Single line

Set `singleLine` to render an `input` instead of a `textarea`:

```ts
import { Mention, Mentions } from "mantine-effect"

const view = (h, model) =>
  Mentions(h, {
    singleLine: true,
    label: "Assignee",
    placeholder: "Type @ to mention someone",
    value: model.assignee,
    onChange: (payload) => Msg.UpdatedAssignee({ assignee: payload.value }),
    sources: [Mention({ trigger: "@", data: users })]
  })
```

## Disabled and static

Set `disabled` to disable the input. Set `mode: "static"` to display a value with mentions
that cannot be edited:

```ts
import { Mention, Mentions } from "mantine-effect"

const view = (h) =>
  Mentions(h, {
    mode: "static",
    value: "Ping @[Walter White](walter) about it",
    sources: [Mention({ trigger: "@" })]
  })
```

## Accessibility

Set `label` or `aria-label` option to label the input. The suggestions list is labelled
`Suggestions`, use `a11ySuggestionsListLabel` option to change or translate the label.

Keyboard interactions while the suggestions dropdown is open:

- `ArrowDown` / `ArrowUp` – highlight the next/previous suggestion
- `Enter` / `Tab` – insert the highlighted suggestion
- `Escape` – close the dropdown. Inside `Modal` or `Drawer`, the first `Escape`
  closes the dropdown only

Keyboard interactions with `suggestionsDisplay: "inline"` while the ghost text is visible:

- `Tab` / `Enter` – accept the suggestion
- `→` – accept the suggestion when the caret is at the end of the text
- `Escape` – dismiss the suggestion

## Styles API

::StylesApiSelectors{component="Mentions"}

::Demo{id="styles-api"}
