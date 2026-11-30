/**
 * DataList, DataListItem, DataListItemLabel, DataListItemValue — Mantine
 * `DataList`, `DataList.Item`, `DataList.ItemLabel` and `DataList.ItemValue`
 * on Effect UI: a description list (`dl > div > dt + dd`).
 *
 * Upstream: `@mantine/core/components/DataList`. Same DOM, classes, data
 * attributes and CSS variables. Each function returns its element:
 * `.children(...)` lands in it.
 *
 * Mantine's parts read the list's Styles API through React context. Here a
 * part takes the list's options as `dataList` when it needs them
 * (`classNames.item`, `styles.itemLabel`, `unstyled`…):
 *
 *   const dataList = { orientation: "vertical", classNames: { itemLabel: "label" } } as const
 *   DataList(h, dataList).children(
 *     DataListItem(h, { dataList }).children(
 *       DataListItemLabel(h, { dataList }).children("Name"),
 *       DataListItemValue(h, { dataList }).children("Mantine")
 *     )
 *   )
 *
 * Declared divergences: the list's settings reach a part only through its
 * `dataList` option (PORTING.md "Composition": React context becomes a
 * parent options object passed to parts).
 */
import type { Html } from "@effect/ui/html"
import { DataListClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getFontSize, getLineHeight, getSpacing, type MantineSize, type MantineSpacing } from "../core/units.ts"
import { boxElement, type BoxElement, mergeStylesApi } from "./Box.ts"

export type DataListSelector = "root" | "item" | "itemLabel" | "itemValue"

export interface DataListOptions extends BoxProps, StylesApiProps<DataListSelector>, ThemeProps {
  /** Font size and line height: a theme key, a number of px or any CSS length. */
  readonly size?: MantineSize | (string & {}) | number | undefined
  /** Gap between items. */
  readonly gap?: MantineSpacing | undefined
  /** `horizontal` (label beside value, the default) or `vertical`. */
  readonly orientation?: "horizontal" | "vertical" | undefined
  /** A divider between items. */
  readonly withDivider?: boolean | undefined
  /** Label column width with `horizontal` orientation: px or any CSS length. */
  readonly labelWidth?: number | string | undefined
  readonly variant?: string | undefined
}

const defaultProps: Partial<DataListOptions> = { orientation: "horizontal" }

export const dataListVars = (_theme: unknown, { size, gap, labelWidth }: DataListOptions) => ({
  root: {
    "--data-list-fz": getFontSize(size),
    "--data-list-lh": getLineHeight(size),
    "--data-list-gap": getSpacing(gap),
    "--data-list-label-width": labelWidth !== undefined
      ? typeof labelWidth === "number" ? `${labelWidth}px` : labelWidth
      : undefined
  }
})

export const DataList = <Msg>(h: Html.H<Msg>, options: DataListOptions = {}): BoxElement<Msg, "dl"> => {
  const props = useProps("DataList", defaultProps, options)
  const getStyles = createStyles<DataListSelector, typeof props>({
    name: "DataList",
    classes: DataListClasses,
    props,
    varsResolver: dataListVars
  })
  return applyBox(h.dl, getStyles("root"), {
    variant: props.variant,
    size: props.size,
    mod: [{ orientation: props.orientation, "with-divider": props.withDivider }, props.mod],
    box: props,
    theme: props.theme
  })
}

export interface DataListPartOptions extends BoxProps, StylesApiProps<DataListSelector>, ThemeProps {
  /** The options of the `DataList` the part is in (Mantine's list context). */
  readonly dataList?: DataListOptions | undefined
  readonly variant?: string | undefined
}

const dataListPart = <T extends "div" | "dt" | "dd">(name: string, tag: T, selector: DataListSelector) =>
<Msg>(h: Html.H<Msg>, options: DataListPartOptions = {}): BoxElement<Msg, T> => {
  const props = useProps(name, null, options)
  const list = useProps("DataList", defaultProps, { theme: props.theme, ...props.dataList })
  const getStyles = createStyles<DataListSelector, DataListOptions>({
    name: "DataList",
    classes: DataListClasses,
    props: { ...list, ...mergeStylesApi(list, props) },
    varsResolver: dataListVars
  })
  return applyBox(boxElement(h, tag), getStyles(selector, { className: props.className, style: props.style }), {
    variant: props.variant,
    mod: props.mod,
    box: props,
    theme: props.theme
  })
}

export const DataListItem = dataListPart("DataListItem", "div", "item")
export const DataListItemLabel = dataListPart("DataListItemLabel", "dt", "itemLabel")
export const DataListItemValue = dataListPart("DataListItemValue", "dd", "itemValue")
