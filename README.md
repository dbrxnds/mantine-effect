# mantine-effect

[Mantine](https://mantine.dev) (`@mantine/core` 8.3) ported to
[Effect UI](https://github.com/Effect-TS/ui) (`@effect/ui` + `@effect/ui-kit`).
No React.

Each port renders **Mantine's DOM**: the same elements, class names, `data-*`
attributes and CSS variables. Mantine's own stylesheet, vendored in
`src/styles/mantine.css`, styles it unchanged. Behavior Mantine gets from
React state and Floating UI (tabs, accordions, menus, popovers, modals,
comboboxes, toasts) comes from the headless `@effect/ui-kit` components. The
caller's Model owns every value, and changes arrive as messages.

```ts
import "mantine-effect/styles/mantine.css"
import { Button, Group, TextInput } from "mantine-effect"

view: (h, model) =>
  Group(h, { justify: "flex-end" }).children(
    TextInput(h, { label: "Name", value: model.name, onChange: (name) => Msg.UpdatedName({ name }) }),
    Button(h, { variant: "light", color: "teal", onPress: Msg.ClickedSave() }).children("Save")
  )
```

## Theme and color scheme

```ts
import { createMantine, MantineProvider, MantineStyles } from "mantine-effect"

export const mantine = createMantine({ primaryColor: "violet", defaultRadius: "md" })
const { Button, Badge } = mantine // every view function, with the theme bound

MantineProvider(h, {
  props: { defaultColorScheme: "auto" },
  view: () => h.div(MantineStyles(h, mantine.css), App(h, {}))
})
```

- `createMantine` merges the override over the default theme, as Mantine's
  provider does. It returns every view function with that theme bound, plus
  the CSS variables the theme changes. For the default theme the CSS is empty,
  since `mantine.css` already declares those variables.
- `MantineProvider` is a headless owner. It sets `data-mantine-color-scheme`
  on `<html>` through the document head, so server HTML has it. It resolves
  `auto` with a media query subscription and shares the scheme with
  descendants. A descendant switches it with
  `$.send(MantineProvider, MantineProviderMessage.RequestedColorSchemeToggle())`.

## Components (121 view functions in 83 modules)

| Area | Components |
|---|---|
| Layout | Box, Group, Stack, Flex, Center, Container, SimpleGrid, Grid/GridCol, Space, Divider, Paper, Card/CardSection, AspectRatio |
| Typography | Title, Text, Anchor, Code, Kbd, Mark, Blockquote, List/ListItem, Image, BackgroundImage, VisuallyHidden, Typography, Table (+ parts, `data`) |
| Buttons | Button, ButtonGroup, UnstyledButton, ActionIcon (+ groups), CloseButton, Burger |
| Data display | Badge, Avatar/AvatarGroup, ThemeIcon, Indicator, ColorSwatch, Timeline, Breadcrumbs, Pill/PillGroup |
| Feedback | Alert, Notification, Loader, Progress (+ compound), RingProgress, SemiCircleProgress, Skeleton, Overlay, LoadingOverlay, Notifications (toasts) |
| Inputs | Input (+ Wrapper/Label/Description/Error), InputBase, TextInput, Textarea, PasswordInput, NativeSelect, NumberInput, Checkbox (+ Group/Indicator/Card), Radio (+ Group/Indicator/Card), Switch/SwitchGroup, Chip/ChipGroup, SegmentedControl, Slider, RangeSlider, Rating, Fieldset, PinInput |
| Navigation | Tabs, Accordion, Collapse, Pagination, Stepper, NavLink, Spoiler |
| Overlays | Modal (+ compound), Drawer (+ compound), Popover, Tooltip, HoverCard, Menu, Select, Autocomplete |

Not ported yet: MultiSelect, TagsInput, ColorInput/ColorPicker, FileInput,
JsonInput, AppShell, ScrollArea, Tree, AngleSlider, FloatingIndicator,
Affix, TableOfContents, and the `@mantine/dates` / `@mantine/charts` packages.

## How it maps

| Mantine (React) | mantine-effect |
|---|---|
| `<Button onClick>` | `Button(h, { onPress: Msg.X() })`: a view function, and the press is a message |
| `value` + `onChange(v)` | `value` + `onChange: (v) => Msg.Changed({ v })`; the caller's Model owns the value |
| Compound components + context (`<Tabs.Tab>`) | A `view`/`children` closure that hands out the parts: `tabs.tab({ value })`, `ModalTitle(modal)` |
| `useStyles`, Styles API, `classNames`, `styles`, `vars`, `unstyled`, `attributes` | Same options, same output (`src/core/styles.ts`) |
| `theme.components.X.defaultProps/classNames/styles/vars` | Honored |
| Style props (`m`, `p`, `c`, `fw`, `w`…) | Same props, single values |
| Floating UI + portals | The kit's top-layer popovers and positioning |
| `Transition` | Static end state |

The full list of differences is under "Declared divergences" in each
component file's header. These apply across many components:

- No responsive (object) values for style props or `cols`/`span`.
- No enter/exit animations, except where Mantine's CSS animates on its own.
- Overlays use the top layer, not portals.
- A few elements are different because the kit requires it. For example,
  Menu items are `div[role=menuitem]`.

Mantine also writes some props onto the DOM as stray attributes
(`color`, `radius`, `justify`…). The port leaves those out.

## Verification

`pnpm test` runs 755 tests in 44 files:

- **Parity.** `test/parity.ts` renders each port with Effect UI's server
  renderer, and renders the same component with real `@mantine/core` in React
  (`renderToStaticMarkup`). It then compares the two DOM trees. Classes are
  compared as sets and inline styles as declaration maps. Generated ids are
  renamed. Every component has parity cases for its variants, sizes, colors
  and states. Overlays compare a projection (`test/overlayParity.ts`), because
  the kit owns their ARIA and ids.
- **Theme.** `themeCss` output equals the `<style>` tag Mantine's provider
  writes, for the default theme, a custom theme and a virtual color.
- **Behavior.** `HtmlScene` and `HtmlPlay` tests click, type, drag and press
  keys, and check that the caller's messages carry the new values.
- **Demo.** `test/demo.test.ts` server-renders the demo app. It then runs it
  on the test host: scheme toggle, save with a toast, the modal, tabs and
  pagination.

## Scripts

```sh
pnpm install
pnpm test            # vitest: parity, behaviour, demo
pnpm check           # tsc (strict, exactOptionalPropertyTypes)
pnpm dev             # demo kitchen sink on http://localhost:5199
pnpm build:demo
pnpm sync-css        # re-vendor mantine.css after bumping @mantine/core
node scripts/gen-classes.mjs   # regenerate Mantine's class maps
node scripts/gen-index.mjs     # regenerate src/index.ts and the createMantine list
```

`@effect/ui` is in public preview and installs from `pkg.pr.new` snapshots.
`@mantine/core`, `react` and `react-dom` are dev dependencies, used only to
vendor the CSS and as the parity reference.

See `docs/PORTING.md` for the rules a port follows.

Mantine is MIT licensed, © Vitaly Rtishchev. The vendored CSS and class maps
come from it.
