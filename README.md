# mantine-effect

[Mantine](https://mantine.dev) 9 (`@mantine/core` 9.8.3, `@mantine/notifications` 9.8.3) ported to
[Effect UI](https://github.com/Effect-TS/ui) (`@effect/ui` + `@effect/ui-kit`). No React.

**Docs: https://dbrxnds.github.io/mantine-effect/**. mantine.dev ported page by page, with live demos.

> **A direct port of Mantine, with all credit to Mantine.** Mantine's components, design, CSS,
> theme, docs and demos are the work of [Vitaly Rtishchev](https://github.com/rtivital) and the
> [Mantine contributors](https://github.com/mantinedev/mantine/graphs/contributors). This project
> only translates them to Effect UI. It is not a fork and has no intention of splitting away from
> Mantine: it follows every Mantine release, version for version, and Mantine stays the source of
> truth for its API, behavior and design. Mantine's own CSS is imported from the `@mantine/*`
> packages, not copied. Bugs and ideas about Mantine itself belong
> [upstream](https://github.com/mantinedev/mantine). If Mantine is useful to you,
> [support Mantine](https://mantine.dev/support/).

Each port renders **Mantine's DOM**, so Mantine's stylesheet styles it unchanged. That means the same
elements, class names, `data-*` attributes and CSS variables. Each port also has Mantine's props and
behavior, written the Effect UI way:

- your Model owns every value;
- interactions are messages;
- timers and DOM work are Commands, Subscriptions and mounts;
- the headless components in `@effect/ui-kit` own focus, ARIA and keyboard handling where Mantine
  uses Floating UI.

```ts
import "mantine-effect/styles.css"
import { Button, Group, TextInput } from "mantine-effect"

view: (h, model) =>
  Group(h, { justify: "flex-end", gap: { base: "xs", sm: "md" } }).children(
    TextInput(h, { label: "Name", value: model.name, onChange: (name) => Msg.UpdatedName({ name }) }),
    Button(h, { variant: "light", color: "teal", onPress: Msg.ClickedSave() }).children("Save")
  )
```

## Styles

`mantine-effect/styles.css` (or `styles.layer.css`) **imports Mantine's own CSS from the pinned
packages**: `@mantine/core/styles.css` and `@mantine/notifications/styles.css`. Nothing is copied.
It then adds two files the port generates:

- `responsive.css`, the rules responsive values use (see below);
- `port.css`, one shared rule that Mantine writes once per popup instead.

You can also import only some components' CSS, from `@mantine/core/styles/<Component>.css`.

`@mantine/core`, `@mantine/hooks` and `@mantine/notifications` are pinned to exactly 9.8.3, because
the DOM and class names must match that CSS. Mantine's class maps aren't in its packages' `exports`;
the only public route, `Button.classes`, loads React. So `src/core/classes.ts` is generated, and
`test/installed.test.ts` fails if it drifts from the installed packages. The packages list React as a
peer dependency, so package managers install it, but no React code is imported or bundled.

## Theme, color scheme, responsive values, transitions

```ts
import { createMantine, MantineProvider, MantineStyles } from "mantine-effect"

export const mantine = createMantine({ primaryColor: "violet", defaultRadius: "md" })
const { Button, Badge } = mantine // every view function, with the theme bound

MantineProvider(h, {
  props: { defaultColorScheme: "auto" },
  view: () => h.div(MantineStyles(h, mantine.css), App(h, {}))
})
```

- **`createMantine`** merges a theme override like Mantine's provider does. It returns every view
  function with that theme bound, plus the CSS variables the theme changes. Pass
  `v8CssVariablesResolver` to keep Mantine 8's color look.
- **`MantineProvider`** is a headless owner. It sets `data-mantine-color-scheme` on `<html>` through
  the document head, so server HTML already has it. It resolves `auto` with a media-query
  Subscription. Descendants read the scheme and switch it with
  `$.send(MantineProvider, MantineProviderMessage.RequestedColorSchemeToggle())`.
- **Responsive values** (`{ base: 1, sm: 2 }`) work on every style prop and on every component prop
  Mantine types as responsive. Mantine writes a `<style>` element per element. The port instead
  ships generated rules once per theme (in `styles.css`, or `createMantine(theme).css` for custom
  breakpoints), and each element writes per-breakpoint custom properties inline. Server HTML is
  final and void elements work. Container queries and arbitrary breakpoint keys use an inline
  `<style>` inside the component.
- **`Transition`** is a headless component: the Model holds the status, a keyed Subscription
  watches `mounted`, and Commands do the waiting. Popups, modals, notifications, loaders and
  Collapse animate in and out as Mantine's do.

## Components (123 modules)

Every component of `@mantine/core` 9.8.3, plus `@mantine/notifications`:

| Area | Components |
|---|---|
| Layout | AppShell, AspectRatio, Box, Center, Container, Flex, Grid/GridCol, Group, SimpleGrid, Space, Stack, Splitter, ScrollArea, Scroller, Affix, OverflowList, FocusTrap |
| Typography | Title, Text, Anchor, Code, Kbd, Mark, Highlight, Blockquote, List, Typography, Table (+ ScrollContainer), NumberFormatter, RollingNumber, Marquee |
| Buttons | Button, ButtonGroup, UnstyledButton, ActionIcon (+ groups), CloseButton, Burger, CopyButton, FileButton, Toggle, Toolbar |
| Data display | Badge, Avatar/AvatarGroup, ThemeIcon, Indicator, ColorSwatch, Timeline, Breadcrumbs, Pill/PillGroup, Card, Paper, Image, BackgroundImage, Divider, DataList, EmptyState, Spoiler |
| Feedback | Alert, Notification, Notifications (toasts), Loader, LoadingOverlay, Overlay, Progress, RingProgress, SemiCircleProgress, Skeleton |
| Inputs | Input family, TextInput, Textarea (autosize), PasswordInput, NumberInput (full formatting), PinInput, MaskInput, PhoneInput, JsonInput, FileInput, NativeSelect, Fieldset |
| Selection controls | Checkbox, Radio, Switch, Chip (+ groups, cards, indicators), SegmentedControl, FloatingIndicator, Slider, RangeSlider, AngleSlider, Rating, ColorPicker, ColorInput |
| Comboboxes | Combobox primitives, ComboboxPopover, Select, Autocomplete, MultiSelect, TagsInput, PillsInput, Cascader, Tree, TreeSelect, Mentions |
| Navigation | Tabs, Accordion, Collapse, Pagination, Stepper, NavLink, TableOfContents, Menubar, ActionBar |
| Overlays | Modal/Drawer (+ compound parts, stacks), Popover, HoverCard (+ group), Tooltip (+ group, floating), Menu (+ submenus, checkbox/radio items), Dialog, FloatingWindow, Tour, Transition |

Portal has no port: popups use the top layer, and fixed elements render where they're written.

## The Effect UI way

Differences from Mantine fall only into these categories (`docs/PORTING.md`). Each file's header
lists its instances.

1. **Your Model owns values:** controlled `value`/`checked`/`opened` and message-mapping callbacks.
   There's no `defaultValue` and no refs. Interaction state you'd never store (hover, a drag, a
   measured size, a transition status) lives in small Effect UI components.
2. **Explicit composition instead of React context:** `view`/`children` closures hand out parts
   (`tabs.tab(…)`, `ModalTitle(modal)`), and parts take their parent's options.
3. **No portals:** popups open in the top layer through the kit, with Mantine's positioning options.
4. **React's `<Activity>`:** `keepMountedMode: "activity"` keeps hidden content mounted with
   `display: none`.
5. **Explicit identity:** components that need state inside a frequently repeated view function
   (a Button's loader animation) take a `key`. Without one, they render Mantine's settled state.
6. **Mantine's own bugs aren't copied:** props it leaks onto the DOM as attributes.
7. **Element changes the kit requires,** where no kit option avoids them.

## Verification

`pnpm test` runs 3,769 tests in 89 files:

- **Parity.** `test/parity.ts` renders each port with Effect UI's server renderer and the same
  component with real `@mantine/core` 9.8.3 in React, then compares the DOM trees. It compares
  class sets, style maps, attributes and text, and renames ids. It applies both sides' style rules
  for each media and container query, so responsive output is compared by its effect, not by how
  it's delivered. `test/overlayParity.ts` and `test/comboboxParity.ts` compare a projection for
  popups whose ARIA and ids the kit owns.
- **Core.** Differential tests (`test/core.test.ts`) compare the port's theme, color, unit,
  CSS-variable and style-prop functions with `@mantine/core`'s own exports over many inputs.
- **Behavior.** Story, Scene and Play tests click, type, drag, press keys, run Commands and fire
  Subscriptions, and check the caller's messages.
- **Installed version.** `test/installed.test.ts` checks the pinned version and the generated
  class maps.
- **Demo.** `test/demo.test.ts` server-renders the kitchen-sink app and drives it on the test host.

## Docs

`site/` is mantine.dev ported to this package: every component page, every demo and the theming
and styles guides, at the same paths (`/core/badge` here is `/core/badge` there). The site is an
Effect UI app built with the port. Pages are Markdown compiled by Effect UI's Markdown plugin,
demos are one file each and show their own source, the Props tab is generated from the port's
`*Options` interfaces and the Styles API tab from Mantine's own data. `site/PORTING-DOCS.md` is the
guide for porting a page, and `test/docs.test.ts` checks every page and server-renders every demo.

## Following Mantine

The version of `mantine-effect` is the Mantine version it ports. `.github/workflows/mantine-sync.yml`
runs daily:

- **Releases.** When npm has a newer stable `@mantine/core`, the job ports the next release. It
  bumps the pins and this package's version, regenerates the class maps, stylesheets and docs
  data, and has Claude port the upstream changes to the components and the docs, following
  `docs/PORTING.md` and `site/PORTING-DOCS.md`. Then it runs `pnpm check`, `pnpm test` and
  `pnpm build:docs` and opens a PR listing every upstream commit. When the PR passes, it merges
  it, tags `v<version>`, publishes a GitHub release and redeploys the docs. When it fails, the PR
  waits with the `needs-attention` label. Releases are ported one at a time, in order.
- **Commits.** Mantine's commits on master since the pinned release are kept in the "Mantine
  upstream: unreleased changes" issue. They're ported when Mantine releases them, because the parity
  tests compare against the published packages.

The porting step needs a `CLAUDE_CODE_OAUTH_TOKEN` (from `claude setup-token`) or
`ANTHROPIC_API_KEY` repository secret. Without one, the PR carries the mechanical bump only.
`scripts/sync/` holds the steps, which also run locally (`node scripts/sync/check.mjs`).

## Scripts

```sh
pnpm install
pnpm test           # parity, differential, behaviour and demo tests
pnpm check          # tsc (strict, exactOptionalPropertyTypes)
pnpm dev            # demo kitchen sink on http://localhost:5199, with DevTools
pnpm dev:docs       # docs site on http://localhost:5299, with DevTools
pnpm build:docs     # regenerate docs data and build the site to site/dist
pnpm build:demo
pnpm gen            # regenerate class maps, stylesheets and index after bumping Mantine
```

## DevTools

`pnpm dev` and `pnpm dev:docs` run the demo and the docs with the [Effect UI DevTools](https://github.com/Effect-TS/ui)
(`@effect/ui-devtools`), set up in `demo/vite.config.ts` and `site/vite.config.ts` with `DevToolsVite.plugin`, in development
only:

- **The inspector overlay** opens from the bottom-right corner. It shows every component instance
  (each `Transition`, `ComboboxStore`, `FloatingIndicator`, `ScrollArea`…), its Model and what each
  message changed. It also has the causal chain from a click to the Commands it started, and the
  Subscriptions and mounts. **Pick** jumps from an element to the instance that drew it, and
  **Time travel** repaints the page at any earlier entry.
- **Hot reload** updates edited components in place and keeps their Models.
- **The MCP server** at `http://127.0.0.1:4774/mcp` lets an agent read the log, inspect state and
  send messages (`dispatch` is on for the demo). `http://127.0.0.1:4774` shows the same panel in a
  tab of its own.

```json
{ "mcpServers": { "effect-ui": { "type": "http", "url": "http://127.0.0.1:4774/mcp" } } }
```

## Credits and license

All credit for Mantine goes to [Vitaly Rtishchev](https://github.com/rtivital) and the
[Mantine contributors](https://github.com/mantinedev/mantine/graphs/contributors). Mantine is MIT
licensed, © Vitaly Rtishchev. The docs' text and demos are ported from
[mantine.dev](https://mantine.dev) and every page links back to its original. This port is MIT
licensed under the same terms.

`@effect/ui` is in public preview and installs from `pkg.pr.new` snapshots, pinned to one Effect UI commit so every install and CI run tests the same code.
