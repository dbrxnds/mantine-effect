# Porting rules

mantine-effect is Mantine (`@mantine/core` **9.8.3**, `@mantine/notifications` 9.8.3) on Effect UI
(`@effect/ui`, `@effect/ui-kit`), with no React. The goal is **complete parity, the Effect UI way**:

- A port renders **Mantine's DOM**: the same elements, class names, `data-*` attributes and CSS
  variables, so the vendored `src/styles/styles.css` (Mantine's CSS + generated responsive rules)
  styles it unchanged.
- A port has **every prop and behavior** Mantine has, except where Mantine's mechanism is React's
  own and Effect UI has a different, idiomatic one (the list under "The Effect UI way").

## Sources of truth

- Mantine's compiled source is readable: `node_modules/@mantine/core/esm/components/<Name>/<Name>.mjs`
  (and `esm/core/**`, `esm/components/<Name>/**`). Class maps there are `<Name>.module.mjs`.
  Port `varsResolver`, `defaultProps`, `mod`, markup and behavior line by line. Never guess.
- Class maps are generated in `src/core/classes.ts` (`ButtonClasses`, …). Never hard-code `m_xxxx`.
- Effect UI: `node_modules/@effect/ui/AGENTS.md` (the repo's `LLMS.md`), `node_modules/@effect/ui/ai-docs/src/10_ui/*.ts`,
  and `node_modules/@effect/ui-kit/src/<Name>.ts` (each kit file's doc comment has a runnable
  example). Never guess an Effect UI API.

## Core (`src/core`, don't edit; report problems)

- `useProps`, `createStyles` → `getStyles(selector, { focusable, active, variant, className, style })`,
  `applyBox(builder, styles, { variant, size, mod, box: props, theme })`, `styled(...)` — Mantine's
  `useProps`/`useStyles`/`Box`, Styles API included. Style props accept responsive values.
- `units.ts` (`rem`, `em`, `px`, `getSize`…), `color.ts` (Mantine 9 color functions and variant resolver).
- `responsive.ts` — responsive values (see below). `transitionStyles.ts` + `components/Transition.ts` — transitions.
- `zIndex.ts` (`getDefaultZIndex`).
- References: `components/Button.ts` (stateless), `components/Transition.ts` (headless component with
  Model, Commands, Subscription, events), `components/Tabs.ts` (kit-backed compound).

## The Effect UI way (allowed differences, and only these)

1. **State ownership.** The caller's Model owns values: controlled `value`/`checked`/`opened` +
   an option mapping the new value to the caller's message (`onChange: (v) => Msg`). Mantine's
   uncontrolled `defaultValue`/`defaultOpened` and `ref`s are not ported. Interaction state the
   caller would never store (hover, a typeahead buffer, a measured size, a transition status) lives
   in an Effect UI component's Model or in a kit component — never dropped.
2. **Composition.** React context and compound children become explicit data: a `view`/`children`
   closure handing out parts (`tabs.tab(...)`), a parent options object passed to parts, or an
   `items` list the kit needs up front.
3. **No portals.** Popups use the top layer through the kit (`Popover`, `Dialog`, `Menu`,
   `Positioning`…) instead of portals + Floating UI; fixed-position elements Mantine portals
   (`Affix`) render where they're written, which `position: fixed` places the same way. Positioning options Mantine has (`position`, `offset`, `arrow*`,
   `middlewares` equivalents the kit supports) must be wired.
4. **React's `<Activity>`.** `keepMountedMode: "activity"` keeps hidden content mounted with
   `display: none`, as `"display-none"` does (state survives; server HTML includes it). A caller
   that wants a component kept without its nodes uses Effect UI's `h.keepAlive`.
5. **Identity is explicit.** Effect UI identifies stateful children by `key`; a view function
   can't invent one. A stateful piece inside a frequently repeated view function (a Button's
   loader transition) must not require a key in normal use: render the settled state, and use a
   keyed child only when the caller passes `key` (or the component is rarely repeated).
6. **Mantine's own bugs** (props leaked as DOM attributes: `color`, `radius`, `justify`…) aren't copied.
7. **Element changes the kit requires** (e.g. a kit part only takes a `<div>`), when no kit API
   avoids them. Prefer the kit's `element` options first.

Everything else is parity work, including:

- **Transitions.** Use `Transition` (headless) wherever Mantine uses `Transition`/`useTransition`
  (dropdowns, modals, overlays, loaders, collapse, notifications…), with Mantine's
  `transitionProps` (`transition`, `duration`, `exitDuration`, `timingFunction`, `keepMounted`,
  `enterDelay`, `exitDelay`) and callbacks as events/options. Kit components own mount/unmount of
  popups; apply `Transition`'s `styles` to the element Mantine animates. A headless closure returns
  one node: "nothing" is `h.text("")`.
- **Responsive props.** Every prop Mantine types as `StyleProp<T>` takes `StyleProp<T>` from
  `core/responsive.ts`; props that accept arbitrary breakpoint keys or container queries (SimpleGrid,
  Grid, GridCol, AppShell) take `ResponsiveProp<T>`. Turn per-breakpoint declarations into
  `resolveResponsive(byBreakpoint, theme)` → add its `className` and `style` to the element; if it
  returns `css` (arbitrary keys, container queries, properties not in `RESPONSIVE_PROPERTIES`), render
  `InlineStyles(h, css)` as the first child of the component's root (Mantine renders it before the
  root). `RESPONSIVE_PROPERTIES` lists the CSS properties/variables the generated sheet covers; if you
  need another one, report it (don't edit core).
- Hover/focus/measure behaviors, autosize, number formatting, keyboard handling, `data-*` states,
  `aria-*` — everything Mantine does.

## Component shape

- Stateless → a view function named like the Mantine component:
  `export const Badge = <Msg>(h: Html.H<Msg>, options: BadgeOptions<Msg> = {}) => …`, options extending
  `BoxProps`, `StylesApiProps<Selector>`, `ThemeProps`. Export `<Name>Options`, `<Name>Selector`, vars fn.
- Return the builder where Mantine puts `children` (root, or a nested hole via `.forward`).
- `ReactNode` props are `View.Input<Msg>`. Clicks are `onPress?: Msg`-style message options.
- Stateful → kit component, or an `Html.component` with Schema Model, `UiSchema.TaggedEnum` messages,
  `events`, Commands and Subscriptions, following the naming rules in AGENTS.md (past-tense facts).
- Ids: `id?: string`, else `h.id("mantine-<Name>", options.name ?? labelIfString)`; Mantine's suffixes.
- No React idioms. No new dependencies (ask if one seems unavoidable).

## Tests (`test/<name>.test.ts`)

- Parity: `expectParity((h) => Port(h, opts).children("x"), m(MantineComponent, props, "x"), { mantineQuirks: ["color"] })`
  from `test/parity.ts`, inside `it.effect`. It compares trees (class sets, style maps, ids renamed,
  `data-x=""` ≡ `"true"`), applies both sides' style rules per media/container query (so responsive
  output compares by effect, not by delivery), removes React 19's image preload links, and drops
  `mantineQuirks` attributes from Mantine's side. Use it instead of local normalizers.
  `test/overlayParity.ts` projects popups where the kit owns ARIA/ids. Both files are shared: don't
  edit them; if you need more, write a local helper and report it.
- Cover every branch of `varsResolver`/`mod`, sizes, variants, states, responsive values, transitions.
- Behavior: Story/HtmlScene/HtmlPlay tests for every interaction and Command.
- `pnpm test test/<file>.test.ts` and `pnpm check` (filtered to your files) must pass.

## Divergences

Each file header lists "Declared divergences" — only items from "The Effect UI way" list above, each
with the reason. Anything else is a bug to fix.
