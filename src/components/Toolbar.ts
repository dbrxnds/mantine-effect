/**
 * Toolbar and its parts — Mantine `Toolbar`, `Toolbar.Group`,
 * `Toolbar.Toggle`, `Toolbar.ToggleGroup`, `Toolbar.ToggleItem` and
 * `Toolbar.Divider` on Effect UI, built on the `@effect/ui-kit` headless
 * `Toolbar`.
 *
 * Upstream: `@mantine/core/components/Toolbar`. Same DOM, classes, data
 * attributes (`data-orientation`, `data-with-border`, `data-variant`,
 * `data-size`; on toggles `data-toolbar-toggle`, `data-active`,
 * `data-disabled`, `data-auto-width`), ARIA (`role="toolbar"`,
 * `aria-orientation`, `aria-pressed`, `role="group"`, `role="separator"`)
 * and CSS variables. The kit owns the roving tab stop and the arrow keys
 * (Right/Left or Down/Up by `orientation`, reversed right-to-left, Home,
 * End, `loop`), as Mantine's `useToolbarNavigation` does: only the enabled
 * toggles take part, and the one focused last keeps the tab stop.
 *
 *   Toolbar(h, {
 *     "aria-label": "Formatting",
 *     items: [{ value: "bold" }, { value: "italic" }, { value: "left" }, { value: "right" }],
 *     children: (toolbar) => [
 *       ToolbarToggle(h, { toolbar, value: "bold", active: model.bold, onPress: Msg.ClickedBold() }).children("B"),
 *       ToolbarToggle(h, { toolbar, value: "italic", active: model.italic, onPress: Msg.ClickedItalic() }).children("I"),
 *       ToolbarDivider(h, { toolbar }),
 *       ToolbarToggleGroup(h, { toolbar, group: align }).children(
 *         ToolbarToggleItem(h, { toolbar, group: align, value: "left" }).children("Left"),
 *         ToolbarToggleItem(h, { toolbar, group: align, value: "right" }).children("Right")
 *       )
 *     ]
 *   })
 *
 * where `align = { type: "single", value: model.align, onChange: (align) => Msg.PickedAlign({ align }) }`.
 *
 * `Toolbar` returns the kit's node (the kit is a child component, so there's
 * no builder to return); the parts return their own builders. Two Toolbars
 * under one parent need a `key`.
 *
 * Declared divergences:
 * - State ownership (rule 1): a ToggleGroup's `value` is controlled, with
 *   `onChange(value)`; `defaultValue` isn't ported.
 * - Composition (rule 2): Mantine reads the toolbar and the toggle group
 *   from React context. Here every part takes the `toolbar` its closure
 *   hands out, and a ToggleItem the `group` options its ToggleGroup took.
 *   The kit needs the toggles up front, so `items` lists their values in
 *   order, with `disabled` (and `group`, naming an entry of `groups`, for a
 *   ToggleGroup's `disabled`): a toggle's disabled state comes from its entry
 *   instead of its own `disabled` prop.
 * - Kit attributes (rule 7): the kit renders the roving `tabindex` from the
 *   first render (`0` on the tab stop, `-1` on the others), the DOM
 *   Mantine's `useToolbarNavigation` effect leaves after mount; Mantine's
 *   server HTML has `0` on every enabled toggle until that effect runs.
 *   `Toolbar.Toggle`'s `component` is a `<button>` or an `<a>` (the kit's
 *   `button` and `link` parts).
 */
import { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Toolbar as KitToolbar } from "@effect/ui-kit"
import { ToolbarClasses } from "../core/classes.ts"
import type { MantineTheme } from "../core/theme.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type GetStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getRadius, getSize, type MantineRadius, type MantineSize } from "../core/units.ts"
import { mergeStylesApi } from "./Box.ts"
import {
  type AnyElement,
  type PolymorphicProps,
  polymorphicRoot,
  polymorphicTag,
  renderRootWith
} from "./UnstyledButton.ts"

export type ToolbarSelector = "root" | "group" | "toggle" | "divider"
export type ToolbarOrientation = "horizontal" | "vertical"

/** One toggle of the toolbar (`Toolbar.Toggle` or `Toolbar.ToggleItem`), in the order they're drawn. */
export interface ToolbarItem {
  readonly value: string
  readonly disabled?: boolean | undefined
  /** The `value` of an entry in `groups` that disables it with its group. */
  readonly group?: string | undefined
}

/** A toggle group that disables its items: Mantine's `Toolbar.ToggleGroup disabled`. */
export interface ToolbarGroupEntry {
  readonly value: string
  readonly disabled?: boolean | undefined
}

export interface ToolbarOptions<Msg> extends BoxProps, StylesApiProps<ToolbarSelector>, ThemeProps {
  /** Names this child among its parent's Toolbars. */
  readonly key?: string | undefined
  /** Every toggle, in the order they're drawn. */
  readonly items: ReadonlyArray<ToolbarItem>
  readonly groups?: ReadonlyArray<ToolbarGroupEntry> | undefined
  /** Defaults to `"horizontal"`. */
  readonly orientation?: ToolbarOrientation | undefined
  /** The arrow keys wrap around. Defaults to `true`. */
  readonly loop?: boolean | undefined
  /** `xs`…`xl`, a number of px or any CSS length: toggle size, padding and gap. */
  readonly size?: MantineSize | (string & {}) | number | undefined
  readonly radius?: MantineRadius | undefined
  /** Defaults to `true`. */
  readonly withBorder?: boolean | undefined
  /** Theme color key or any CSS color of active toggles. Defaults to `theme.primaryColor`. */
  readonly color?: string | undefined
  readonly autoContrast?: boolean | undefined
  /** Variant of active toggles. Defaults to `"filled"`. */
  readonly variant?: string | undefined
  readonly id?: string | undefined
  readonly "aria-label"?: string | undefined
  readonly "aria-labelledby"?: string | undefined
  /** The toolbar's content, drawn with the parts given the `toolbar`. */
  readonly children: (toolbar: ToolbarContext) => View.Input<Msg>
}

const defaultProps: Partial<ToolbarOptions<unknown>> = {
  orientation: "horizontal",
  loop: true,
  withBorder: true,
  variant: "filled"
}

export const toolbarVars = (theme: MantineTheme, props: ToolbarOptions<any>) => {
  const { size, radius, color, variant, autoContrast } = props
  const activeColors = theme.variantColorResolver({
    color: color || theme.primaryColor,
    theme,
    variant: variant || "filled",
    autoContrast
  })
  return {
    root: {
      "--toolbar-toggle-size": size !== undefined ? getSize(size, "toolbar-toggle-size") : undefined,
      "--toolbar-padding": size !== undefined ? getSize(size, "toolbar-padding") : undefined,
      "--toolbar-gap": size !== undefined ? getSize(size, "toolbar-gap") : undefined,
      "--toolbar-radius": radius !== undefined ? getRadius(radius) : undefined
    },
    toggle: {
      "--toolbar-toggle-active-bg": activeColors.background,
      "--toolbar-toggle-active-hover": activeColors.hover,
      "--toolbar-toggle-active-color": activeColors.color
    }
  }
}

/** A toggle's builder: any element, with no requirements of its own. */
export type ToolbarToggleElement<Msg> = Html.Element<Msg, never, any, any, any>

/** The kit's parts, as the port uses them. */
interface KitToolbarParts {
  readonly root: <B>(element: B) => B
  readonly button: (options: { readonly element: any; readonly value: string }) => any
  readonly link: (options: { readonly element: any; readonly value: string }) => any
  readonly isDisabled: (value: string) => boolean
}

/** What Mantine's Toolbar context holds: what every part takes as `toolbar`. */
export interface ToolbarContext {
  readonly orientation: ToolbarOrientation
  /** Whether a toggle is disabled, by its `items` entry or its group's. */
  readonly isDisabled: (value: string) => boolean
  readonly kit: KitToolbarParts
  /** The toolbar's resolved props, for the parts' Styles API. */
  readonly props: ToolbarOptions<any> & { readonly theme: MantineTheme }
}

/** The part's own Styles API over the toolbar's, as `ctx.getStyles(selector, { classNames, styles })`. */
const partStyles = (toolbar: ToolbarContext, part: StylesApiProps<ToolbarSelector>): GetStyles<ToolbarSelector> =>
  createStyles<ToolbarSelector, any>({
    name: "Toolbar",
    classes: ToolbarClasses,
    props: { ...toolbar.props, ...mergeStylesApi(toolbar.props, part), className: undefined, style: undefined },
    varsResolver: toolbarVars
  })

export const Toolbar = <Msg>(h: Html.H<Msg>, options: ToolbarOptions<Msg>) => {
  const props = useProps("Toolbar", defaultProps as Partial<ToolbarOptions<Msg>>, options)
  const orientation = props.orientation ?? "horizontal"
  const getStyles = createStyles<ToolbarSelector, typeof props>({
    name: "Toolbar",
    classes: ToolbarClasses,
    props,
    varsResolver: toolbarVars
  })
  return KitToolbar(h, {
    ...(props.key === undefined ? {} : { key: props.key }),
    props: {
      items: props.items.map((item) => ({
        value: item.value,
        // Mantine's navigation skips disabled toggles, which are natively disabled.
        focusableWhenDisabled: false,
        ...(item.disabled === undefined ? {} : { disabled: item.disabled }),
        ...(item.group === undefined ? {} : { group: item.group })
      })),
      ...(props.groups === undefined
        ? {}
        : {
          groups: props.groups.map((group) => ({
            value: group.value,
            ...(group.disabled === undefined ? {} : { disabled: group.disabled })
          }))
        }),
      orientation,
      loopFocus: props.loop !== false
    },
    view: (parts) => {
      const kit = parts as unknown as KitToolbarParts
      const toolbar: ToolbarContext = { orientation, isDisabled: kit.isDisabled, kit, props }
      return kit.root(
        applyBox(h.div, getStyles("root"), {
          variant: props.variant,
          size: props.size,
          mod: props.mod,
          box: props,
          theme: props.theme,
          attrs: {
            id: props.id,
            "aria-label": props["aria-label"],
            "aria-labelledby": props["aria-labelledby"],
            "data-with-border": props.withBorder ? "true" : undefined
          }
        })
      ).children(props.children(toolbar))
    }
  })
}

/** Options every part takes: the toolbar, its own Styles API, Box props. */
export interface ToolbarPartOptions<Selector extends ToolbarSelector> extends BoxProps, StylesApiProps<Selector> {
  readonly toolbar: ToolbarContext
}

export interface ToolbarGroupOptions extends ToolbarPartOptions<"group"> {
  readonly "aria-label"?: string | undefined
}

/** `Toolbar.Group`: a `role="group"` around some of the items. */
export const ToolbarGroup = <Msg>(h: Html.H<Msg>, options: ToolbarGroupOptions) => {
  const { toolbar } = options
  return applyBox(
    h.div,
    partStyles(toolbar, options)("group", { className: options.className, style: options.style }),
    {
      mod: options.mod,
      box: options,
      theme: toolbar.props.theme,
      attrs: { role: "group", "aria-label": options["aria-label"], "data-orientation": toolbar.orientation }
    }
  )
}

export interface ToolbarDividerOptions extends ToolbarPartOptions<"divider"> {
  /** Defaults to across the toolbar: `"vertical"` in a horizontal one. */
  readonly "aria-orientation"?: ToolbarOrientation | undefined
}

/** `Toolbar.Divider`: a `role="separator"` between items. */
export const ToolbarDivider = <Msg>(h: Html.H<Msg>, options: ToolbarDividerOptions) => {
  const { toolbar } = options
  return applyBox(
    h.div,
    partStyles(toolbar, options)("divider", { className: options.className, style: options.style }),
    {
      mod: options.mod,
      box: options,
      theme: toolbar.props.theme,
      attrs: {
        role: "separator",
        "aria-orientation": options["aria-orientation"] ??
          (toolbar.orientation === "horizontal" ? "vertical" : "horizontal"),
        "data-orientation": toolbar.orientation
      }
    }
  )
}

interface ToggleDomOptions<Msg> extends ToolbarPartOptions<"toggle">, PolymorphicProps<Msg> {
  readonly value: string
  readonly autoWidth?: boolean | undefined
  readonly "aria-label"?: string | undefined
}

/** A toggle's root, through the kit's button (or link) part. */
const toggleRoot = <Msg>(
  h: Html.H<Msg>,
  options: ToggleDomOptions<Msg>,
  state: { readonly active: boolean | undefined; readonly ariaDisabled: boolean; readonly message: Msg | undefined }
): ToolbarToggleElement<Msg> => {
  const { toolbar, value } = options
  const disabled = toolbar.isDisabled(value)
  const tag = polymorphicTag(options.component, "button")
  const element = applyBox(
    polymorphicRoot(h, options.component, "button"),
    partStyles(toolbar, options)("toggle", { className: options.className, style: options.style, focusable: true }),
    {
      mod: options.mod,
      box: options,
      theme: toolbar.props.theme,
      attrs: {
        type: tag === "button" ? "button" : undefined,
        "aria-label": options["aria-label"],
        "data-toolbar-toggle": "true",
        "data-active": state.active === true ? "true" : undefined,
        "data-disabled": disabled ? "true" : undefined,
        "data-auto-width": options.autoWidth ? "true" : undefined,
        "aria-disabled": state.ariaDisabled && disabled ? "true" : undefined,
        "aria-pressed": state.active === undefined ? undefined : String(state.active)
      }
    }
  )
  const pressable = disabled
    ? element.on("click", () => undefined, { preventDefault: "always" })
    : state.message !== undefined
    ? element.on("click", state.message)
    : element
  const part = tag === "a"
    ? toolbar.kit.link({ element: pressable, value })
    : toolbar.kit.button({ element: pressable, value })
  // The kit marks each item with the toolbar's orientation; Mantine doesn't.
  const item = (part as AnyElement<Msg>).attr("data-orientation", undefined)
  // The kit writes the disabled attributes again on the finished element;
  // Mantine's Toolbar.Toggle adds `aria-disabled` after them.
  const finished = state.ariaDisabled && disabled
    ? item.forward((node: AnyElement<Msg>) => {
      // Build the kit's layers first, then add the attribute on the result.
      const element = View.toNode(node) as View.Element<Msg, any>
      return { ...element, attrs: { ...element.attrs, "aria-disabled": "true" } }
    }) as AnyElement<Msg>
    : item
  return renderRootWith(finished, options.renderRoot) as ToolbarToggleElement<Msg>
}

export interface ToolbarToggleOptions<Msg> extends ToggleDomOptions<Msg> {
  /** Whether the toggle is on. The caller owns it. */
  readonly active?: boolean | undefined
  /** The message a press sends. */
  readonly onPress?: NoInfer<Msg> | undefined
}

/** `Toolbar.Toggle`: a pressed/unpressed button in the toolbar's navigation. */
export const ToolbarToggle = <Msg>(h: Html.H<Msg>, options: ToolbarToggleOptions<Msg>): ToolbarToggleElement<Msg> =>
  toggleRoot(h, options, { active: options.active, ariaDisabled: true, message: options.onPress })

/** A toggle group's value and change request, shared by the group and its items. */
export type ToolbarToggleGroupValue<Msg> =
  | {
    readonly type: "single"
    readonly value: string | null
    readonly onChange?: ((value: string | null) => NoInfer<Msg> | undefined) | undefined
  }
  | {
    readonly type: "multiple"
    readonly value: ReadonlyArray<string>
    readonly onChange?: ((value: ReadonlyArray<string>) => NoInfer<Msg> | undefined) | undefined
  }

export interface ToolbarToggleGroupOptions<Msg> extends ToolbarPartOptions<"group"> {
  /** The group's type, value and `onChange`, which its items take too. */
  readonly group: ToolbarToggleGroupValue<Msg>
  readonly "aria-label"?: string | undefined
}

/** `Toolbar.ToggleGroup`: a `role="group"` of items with one or several values. */
export const ToolbarToggleGroup = <Msg>(h: Html.H<Msg>, options: ToolbarToggleGroupOptions<Msg>) =>
  ToolbarGroup(h, options)

export interface ToolbarToggleItemOptions<Msg> extends ToolbarPartOptions<"toggle"> {
  /** The options its `ToolbarToggleGroup` took. */
  readonly group: ToolbarToggleGroupValue<Msg>
  readonly value: string
  readonly autoWidth?: boolean | undefined
  readonly "aria-label"?: string | undefined
}

/** Whether a toggle group's value holds `item`. */
export const isToggleGroupItemActive = (group: ToolbarToggleGroupValue<unknown>, item: string): boolean =>
  group.type === "single" ? group.value === item : group.value.includes(item)

/** The message pressing `item` sends: Mantine's `handleItemChange`. */
export const toggleGroupItemChange = <Msg>(group: ToolbarToggleGroupValue<Msg>, item: string): Msg | undefined => {
  if (group.type === "single") return group.onChange?.(group.value === item ? null : item)
  return group.onChange?.(
    group.value.includes(item) ? group.value.filter((value) => value !== item) : [...group.value, item]
  )
}

/** `Toolbar.ToggleItem`: one value of a toggle group. */
export const ToolbarToggleItem = <Msg>(
  h: Html.H<Msg>,
  options: ToolbarToggleItemOptions<Msg>
): ToolbarToggleElement<Msg> =>
  toggleRoot(h, options, {
    active: isToggleGroupItemActive(options.group, options.value),
    ariaDisabled: false,
    message: toggleGroupItemChange(options.group, options.value)
  })

