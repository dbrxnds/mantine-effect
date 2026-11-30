# Porting rules

mantine-effect is Mantine (`@mantine/core` 8.3.x) on Effect UI (`@effect/ui`,
`@effect/ui-kit`), with no React. A port renders **Mantine's DOM**: the same
elements, class names, `data-*` attributes and CSS variables. The vendored
`src/styles/mantine.css` then styles it unchanged.

## Sources of truth

- Mantine's compiled source is readable: `node_modules/@mantine/core/esm/components/<Name>/<Name>.mjs`
  (and `esm/core/**`). Port its `varsResolver`, `defaultProps`, `mod`, and
  markup line by line. Never guess a CSS variable or class.
- Class maps are generated in `src/core/classes.ts` (`ButtonClasses`, …).
  Import from there; never hard-code `m_xxxx` hashes.
- Effect UI: `node_modules/@effect/ui/AGENTS.md` (the repo's `LLMS.md`), `node_modules/@effect/ui/ai-docs/src/10_ui/*.ts`
  and `node_modules/@effect/ui-kit/src/<Name>.ts` (each kit file's doc
  comment has a runnable example). Never guess an Effect UI API.

## Core helpers (`src/core`, don't edit)

- `useProps(name, defaultProps, options)`: defaults + `theme.components[name].defaultProps` + options.
- `createStyles({ name, classes, props, varsResolver })` → `getStyles(selector, { focusable, active, variant, className, style })`:
  Mantine's `useStyles`, with `classNames`, `styles`, `unstyled`, `attributes`, `vars`.
- `applyBox(builder, getStyles("root"), { variant, size, mod, box: props, theme })`: Mantine's `Box`
  (`data-variant`, `data-size`, `mod` → `data-*`, style props, `hiddenFrom`…). Use it on the root.
- `styled(builder, getStyles, "inner", { mod, style })` for inner elements.
- `units.ts` (`rem`, `getSize`, `getSpacing`, `getRadius`, `getFontSize`, …), `color.ts`
  (`getThemeColor`, `parseThemeColor`, `getContrastColor`, `rgba`, `darken`, the variant resolver).
- `src/components/Button.ts` is the reference stateless port; `src/components/Loader.ts` the smallest.

## Component shape

- Stateless → a **view function** named like the Mantine component:
  `export const Badge = <Msg>(h: Html.H<Msg>, options: BadgeOptions<Msg> = {}) => …`.
  Options interface extends `BoxProps`, `StylesApiProps<Selector>`, `ThemeProps`.
  Export `<Name>Options`, `<Name>Selector`, and the vars function if useful.
- Return a builder whose `.children(...)` lands where Mantine puts `children`.
  When that's the root, return the root builder. When it's nested (Button's
  label), return the inner builder and wrap with `.forward((inner) => root.children(…, inner, …))`.
  Components without children (inputs) return their root builder.
- Slots Mantine takes as `ReactNode` (`leftSection`, `label`, `icon`, `title`…)
  are typed `View.Input<Msg>`.
- Events: Mantine's `onChange(value)` becomes an option that maps the new
  value to the caller's message, e.g. `onChange?: (value: string) => Msg | undefined`.
  Clicks are `onPress?: Msg` (Button) or `onClick?: Msg`. Controlled values come in as options (`value`, `checked`).
  Prefer native elements Mantine uses (Mantine's Checkbox/Radio/Switch are native
  `<input>`s and its CSS depends on `:checked`).
- Stateful (Mantine keeps internal state: Tabs, Accordion, Menu, Popover, Select…)
  → build on the matching `@effect/ui-kit` headless component and draw Mantine's
  markup with its parts. Effect UI rule: the caller owns the value (controlled
  `value` prop + an event/`onChange`), the kit owns interaction state. Where Mantine
  only offers uncontrolled state the caller can't hold (PasswordInput's
  visibility), write an `Html.component` with a Schema Model, `UiSchema.TaggedEnum`
  messages and `events`, following LLMS.md naming (past-tense facts:
  `ClickedToggle`, events `Toggled`, `RequestedOpen`…).
- Ids: Mantine uses `useId`. Here take `id?: string`; when absent derive one with
  `h.id("mantine-<Name>", key)` where `key` is `options.name` or the label when it's
  a string. Use the same `-label`, `-description`, `-error` suffixes as Mantine.
- No React idioms (hooks, context, refs, portals). No new dependencies.

## Divergences

Write every place the port can't match Mantine in the file's header comment, under
"Declared divergences" (see Button.ts). Typical ones: no enter/exit `Transition`
animations, no portals (popups use the top layer via the kit), no responsive
(object) values for style props.

## Tests (`test/<name>.test.ts`)

- Parity first: `expectParity((h) => Port(h, opts).children("x"), m(MantineComponent, props, "x"))`
  from `test/parity.ts`, inside `it.effect`. It renders both to HTML and compares
  the trees (class sets, style maps, ids renamed, `data-x=""` ≡ `data-x="true"`).
  Cover the default, each variant/size/color path of the varsResolver, sections,
  disabled/error states, and style props. A real Mantine quirk the port shouldn't copy
  (e.g. Button leaking `justify` as a DOM attribute) is noted in the test and skipped.
- Behaviour: for anything stateful or with events, a `Scene`/`HtmlScene`/`Story`
  test (see `ai-docs/src/10_ui/50_testing.ts`) that clicks/types and checks the
  emitted message or Model.
- `pnpm test test/<name>.test.ts` and `pnpm check` must pass for your files.
