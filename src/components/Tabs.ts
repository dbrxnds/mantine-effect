/**
 * Tabs — Mantine `Tabs` (with `Tabs.List`, `Tabs.Tab`, `Tabs.Panel`) on
 * Effect UI, built on the `@effect/ui-kit` headless `Tabs`.
 *
 * Upstream: `@mantine/core/components/Tabs`. Same DOM
 * (`root > list > tab > [section] label [section]`, `root > panel`),
 * classes, data attributes and CSS variables, so Mantine's CSS styles it
 * unchanged. The kit owns the ARIA, the ids, roving focus and the arrow keys;
 * the caller owns the active tab:
 *
 *   Tabs(h, {
 *     value: model.tab,
 *     onChange: (value) => Msg.SelectedTab({ value }),
 *     tabs: [{ value: "gallery" }, { value: "settings", disabled: true }],
 *     variant: "outline",
 *     view: (tabs) => [
 *       tabs.list({ grow: true }).children(
 *         tabs.tab({ value: "gallery", leftSection: icon }).children("Gallery"),
 *         tabs.tab({ value: "settings" }).children("Settings")
 *       ),
 *       tabs.panel({ value: "gallery" }).children("Gallery panel"),
 *       tabs.panel({ value: "settings" }).children("Settings panel")
 *     ]
 *   })
 *
 * The kit needs every tab up front, so `tabs` lists the values (and which are
 * disabled) that Mantine reads from its `Tabs.Tab` children. `tabs.tab(…)`
 * returns the label: `.children(…)` lands in `mantine-Tabs-tabLabel`.
 * `tabs.panel(…)` returns the panel. Two `Tabs` under one parent need a `key`.
 *
 * Declared divergences:
 * - A disabled tab keeps its focus, as the kit's do (APG): it has
 *   `aria-disabled="true"` and `data-disabled` instead of the native
 *   `disabled` attribute. Mantine's CSS reads `[data-disabled]` too.
 * - The kit writes its own ids (`id`, `aria-controls`, `aria-labelledby`),
 *   `tabindex`, `data-activation-direction`, and on each panel `data-index`,
 *   plus `hidden`, `inert` and `data-hidden` on the inactive ones (Mantine
 *   hides them with `display: none`, which the port writes as well). With no
 *   active tab, the kit puts only the first enabled tab in the Tab order;
 *   Mantine puts all of them.
 * - `aria-controls` is only written for tabs whose panel is drawn (kit).
 * - `allowTabDeactivation`: clicking the active tab sends `onChange(null)`
 *   from the port's own click handler, beside the kit's (which ignores it).
 * - Tabs take no handlers of their own (`onClick`, `onKeyDown`): the result
 *   of `tabs.tab` is the label span, so `.on(…)` chained on it lands there.
 * - `inverted`/`placement` RTL handling follows the kit's `DirectionProvider`.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Tabs as KitTabs } from "@effect/ui-kit"
import { TabsClasses, UnstyledButtonClasses } from "../core/classes.ts"
import { getAutoContrastValue, getContrastColor, getThemeColor } from "../core/color.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type GetStyles,
  type Mod,
  styled,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import { getRadius, type MantineRadius } from "../core/units.ts"

export type TabsVariant = "default" | "outline" | "pills" | (string & {})

export type TabsSelector = "root" | "list" | "panel" | "tab" | "tabLabel" | "tabSection"

export interface TabsEntry {
  readonly value: string
  readonly disabled?: boolean | undefined
}

export interface TabsListOptions {
  /** Tabs take all the list's width. */
  readonly grow?: boolean | undefined
  /** `justify-content` of the list. */
  readonly justify?: string | undefined
  readonly className?: string | undefined
  readonly style?: Html.Style | undefined
  readonly mod?: Mod | undefined
}

export interface TabsTabOptions<Msg> {
  readonly value: string
  readonly leftSection?: View.Input<Msg> | undefined
  readonly rightSection?: View.Input<Msg> | undefined
  /** This tab's `--tabs-color`. */
  readonly color?: string | undefined
  readonly className?: string | undefined
  readonly style?: Html.Style | undefined
  readonly mod?: Mod | undefined
}

export interface TabsPanelOptions {
  readonly value: string
  /** Keeps this panel's content drawn while it's inactive. */
  readonly keepMounted?: boolean | undefined
  readonly className?: string | undefined
  readonly style?: Html.Style | undefined
  readonly mod?: Mod | undefined
}

export interface TabsOptions<Msg> extends BoxProps, StylesApiProps<TabsSelector>, ThemeProps {
  /** The active tab, or `null`. The caller owns it. */
  readonly value: string | null
  /** Maps the tab the user activated to the caller's message. */
  readonly onChange?: ((value: string | null) => Msg | undefined) | undefined
  /** Every tab in list order, with whether it's disabled. */
  readonly tabs: ReadonlyArray<TabsEntry>
  /** The tabs, list and panels, drawn with the parts. */
  readonly view: (tabs: TabsParts<Msg>) => View.Input<Msg>
  /** Names this child among its parent's `Tabs`. */
  readonly key?: string | undefined
  readonly id?: string | undefined
  readonly variant?: TabsVariant | undefined
  readonly color?: string | undefined
  readonly radius?: MantineRadius | undefined
  readonly orientation?: "horizontal" | "vertical" | undefined
  /** Where the list sits in a vertical layout. */
  readonly placement?: "left" | "right" | undefined
  readonly inverted?: boolean | undefined
  /** Keeps inactive panels' content drawn (hidden). Default `true`. */
  readonly keepMounted?: boolean | undefined
  /** The arrow keys wrap. Default `true`. */
  readonly loop?: boolean | undefined
  /** Moving focus with the arrow keys activates the tab. Default `true`. */
  readonly activateTabWithKeyboard?: boolean | undefined
  /** Clicking the active tab deactivates it. */
  readonly allowTabDeactivation?: boolean | undefined
  readonly autoContrast?: boolean | undefined
}

const defaultProps: Partial<TabsOptions<unknown>> = {
  keepMounted: true,
  orientation: "horizontal",
  loop: true,
  activateTabWithKeyboard: true,
  variant: "default",
  placement: "left"
}

type Resolved<Msg> = TabsOptions<Msg> & {
  readonly theme: MantineTheme
  readonly orientation: "horizontal" | "vertical"
  readonly variant: TabsVariant
  readonly placement: "left" | "right"
}

export const tabsVars = (theme: MantineTheme, props: Pick<TabsOptions<unknown>, "radius" | "color" | "autoContrast">) => ({
  root: {
    "--tabs-radius": getRadius(props.radius),
    "--tabs-color": getThemeColor(props.color, theme),
    "--tabs-text-color": getAutoContrastValue(props.autoContrast, theme)
      ? getContrastColor({ color: props.color, theme, autoContrast: props.autoContrast })
      : undefined
  }
})

/** The kit's parts, as the port uses them. */
interface KitTabsParts {
  readonly root: <B>(element: B) => B
  readonly list: <B>(element: B) => B
  readonly tab: <B>(options: { readonly element: B; readonly value: string }) => B
  readonly panel: <B>(options: { readonly element: B; readonly value: string }) => B | undefined
}

const present = (input: unknown): boolean => input !== undefined && input !== null && input !== false

const makeParts = <Msg>(
  h: Html.H<Msg>,
  props: Resolved<Msg>,
  getStyles: GetStyles<TabsSelector>,
  kit: KitTabsParts
) => {
  const { theme, orientation, placement, inverted, variant } = props
  const vertical = orientation === "vertical"
  const entries = new Map(props.tabs.map((tab) => [tab.value, tab]))

  const list = (options: TabsListOptions = {}) =>
    kit.list(
      applyBox(
        h.div,
        getStyles("list", {
          variant,
          className: options.className,
          style: { ...options.style, "--tabs-justify": options.justify } as Html.Style
        }),
        {
          variant,
          mod: [{ grow: options.grow, orientation, placement: vertical && placement, inverted }, options.mod],
          theme
        }
      ).attr("role", "tablist")
    ).attr("aria-orientation", orientation)

  const tab = (options: TabsTabOptions<Msg>) => {
    const active = options.value === props.value
    const disabled = entries.get(options.value)?.disabled === true
    const tabStyles = getStyles("tab", {
      variant,
      className: options.className,
      style: {
        ...options.style,
        "--tabs-color": options.color ? getThemeColor(options.color, theme) : undefined
      } as Html.Style
    })
    // Tabs.Tab renders UnstyledButton with the tab's classes.
    const unstyled = createStyles<"root", ThemeProps & StylesApiProps<"root"> & BoxProps>({
      name: "UnstyledButton",
      classes: UnstyledButtonClasses,
      props: { theme, unstyled: props.unstyled, className: tabStyles.className }
    })("root", { focusable: true })
    let button = applyBox(h.button, { ...tabStyles, className: unstyled.className }, {
      variant,
      mod: [{ active, disabled, orientation, inverted, placement: vertical && placement }, options.mod],
      theme
    }).attr("type", "button")
    if (props.allowTabDeactivation === true && active && !disabled && props.onChange !== undefined) {
      const message = props.onChange(null)
      if (message !== undefined) button = button.on("click", message)
    }
    const kitTab = kit.tab({ element: button, value: options.value })
    const label = styled(h.span, getStyles, "tabLabel")
    return label.forward((labelNode) =>
      kitTab.children(
        present(options.leftSection) &&
          styled(h.span, getStyles, "tabSection", { mod: { position: "left" } }).children(options.leftSection),
        labelNode.content !== undefined && labelNode.content.length > 0 && labelNode,
        present(options.rightSection) &&
          styled(h.span, getStyles, "tabSection", { mod: { position: "right" } }).children(options.rightSection)
      )
    )
  }

  const panel = (options: TabsPanelOptions) => {
    const active = options.value === props.value
    const keep = props.keepMounted === true || options.keepMounted === true
    const outer = kit.panel({
      element: applyBox(
        h.div,
        getStyles("panel", {
          className: options.className,
          style: { ...options.style, ...(active ? {} : { display: "none" }) } as Html.Style
        }),
        { mod: [{ orientation }, options.mod], theme }
      ),
      value: options.value
    })!
    // Mantine draws an inactive panel without its content unless kept mounted.
    return active || keep ? outer : outer.forward(() => outer)
  }

  return { value: props.value, orientation, list, tab, panel }
}

/** What `view` gets: Mantine's `Tabs.List`, `Tabs.Tab` and `Tabs.Panel`. */
export type TabsParts<Msg> = ReturnType<typeof makeParts<Msg>>

export const Tabs = <Msg>(h: Html.H<Msg>, options: TabsOptions<Msg>) => {
  const props = useProps("Tabs", defaultProps as Partial<TabsOptions<Msg>>, options) as Resolved<Msg>
  const getStyles = createStyles<TabsSelector, typeof props>({
    name: "Tabs",
    classes: TabsClasses,
    props,
    varsResolver: tabsVars
  })
  const { orientation, placement, inverted, variant, theme } = props
  const id = props.id ?? h.id("mantine-Tabs", props.key)
  const onChange = props.onChange
  return KitTabs(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: {
      value: props.value,
      tabs: props.tabs.map((tab) => ({ value: tab.value, disabled: tab.disabled === true, keepMounted: true })),
      orientation,
      activateOnFocus: props.activateTabWithKeyboard,
      loopFocus: props.loop,
      keepMounted: true
    },
    onEmit: { Selected: ({ value }) => onChange?.(value) },
    view: (kit) => {
      const parts = makeParts(h, props, getStyles, kit as unknown as KitTabsParts)
      return (kit as unknown as KitTabsParts).root(
        applyBox(h.div, getStyles("root"), {
          variant,
          mod: [{
            orientation,
            inverted: orientation === "horizontal" && inverted,
            placement: orientation === "vertical" && placement
          }, props.mod],
          box: props,
          theme
        }).attr("id", id)
      ).children(props.view(parts))
    }
  })
}
