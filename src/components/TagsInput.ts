/**
 * TagsInput — Mantine `TagsInput` on Effect UI: Mantine's `Combobox` (from
 * `Combobox.ts`, on the `@effect/ui-kit` headless `Combobox` with
 * `multiple`), a `PillsInput` with a `Pill` per tag and the suggestions'
 * `OptionsDropdown`.
 *
 * Upstream: `@mantine/core/components/TagsInput`. Same DOM (`InputWrapper`
 * root, `Input` wrapper with the optional clear button, the pills box
 * holding a `PillGroup` of tags and the field; then the dropdown of
 * suggestions not picked yet, hidden while none matches; then the hidden
 * input with the tags joined), classes (`mantine-TagsInput-pill`,
 * `-pillsList`, `-inputField`…), data attributes and CSS variables.
 *
 * The caller owns the tags, the text being typed and the dropdown's state:
 *
 *   TagsInput(h, {
 *     label: "Tags",
 *     data: ["urgent", "later"],
 *     value: model.tags,
 *     onChange: (tags) => Msg.UpdatedTags({ tags }),
 *     searchValue: model.draft,
 *     onSearchChange: (draft) => Msg.UpdatedDraft({ draft }),
 *     dropdownOpened: model.open,
 *     onDropdownOpen: Msg.RequestedOpenTags(),
 *     onDropdownClose: Msg.RequestedCloseTags()
 *   })
 *
 * Enter (with no suggestion highlighted) adds the text as a tag; a split
 * character (`,` by default) or a paste splits the text into tags; leaving
 * the field adds it too (`acceptValueOnBlur`). Each of these sends, as
 * Mantine calls them, `onDuplicate`/`onMaxTags`, `onOptionSubmit`,
 * `onSearchChange("")` and `onChange`, through `PillsInputRequests`.
 * Backspace in an empty field removes the last tag (`onRemove`, then
 * `onChange`); a pill's remove button sends `onChange`, then `onRemove`.
 * Picking a suggestion sends `onOptionSubmit`, `onSearchChange("")` and
 * `onChange` (or `onMaxTags`). The clear button asks for `[]` and `""`,
 * focuses the field, asks to open the dropdown and sends `onClear`.
 *
 * Declared divergences:
 * - State ownership: `value`, `searchValue` and `dropdownOpened` are
 *   controlled (no `default*`). `renderPill` gets one remove message in
 *   place of a function: `onChange` with the tag left out (or
 *   `onRemove(tag)` when there is no `onChange`).
 * - Composition and popups: see `Combobox.ts` (the kit's input group is the
 *   pills box and its input the field; top-layer dropdown; a `display:
 *   contents` wrapper around the box, the dropdown and the hidden input).
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { type BoxProps, createStyles, type StylesApiProps, type ThemeProps, useProps } from "../core/styles.ts"
import {
  Combobox,
  ComboboxClearButton,
  type ComboboxClearButtonProps,
  type ComboboxData,
  type ComboboxDropdownProps,
  ComboboxHiddenInput,
  type ComboboxItem,
  type ComboboxParsedItem,
  type ComboboxScrollAreaProps,
  type ComboboxSelector,
  filterOptionsData,
  flattenComboboxData,
  getComboboxLabelId,
  getOptionsLockup,
  getParsedComboboxData,
  inputClearSection,
  isOptionsGroup,
  type OptionsFilter,
  OptionsDropdown,
  type RenderOption
} from "./Combobox.ts"
import {
  deriveInputId,
  type InputBaseSelector,
  type InputFrameProps,
  type InputSize,
  type InputVariant,
  type InputWrapperProps
} from "./Input.ts"
import { Pill, PillGroup } from "./Pill.ts"
import { PillsInput, PillsInputField, PillsInputRequests, PillsInputRequestsEvents } from "./PillsInput.ts"

export type TagsInputSelector = InputBaseSelector | ComboboxSelector | "pill" | "pillsList" | "inputField"

/** Mantine's `filterPickedTags`: the suggestions whose label isn't a tag yet. */
export const filterPickedTags = (
  data: ReadonlyArray<ComboboxParsedItem>,
  value: ReadonlyArray<string>
): ReadonlyArray<ComboboxParsedItem> => {
  const picked = value.map((item) => item.trim().toLowerCase())
  return data.reduce<Array<ComboboxParsedItem>>((acc, item) => {
    if (isOptionsGroup(item)) {
      acc.push({ group: item.group, items: item.items.filter((option) => !picked.includes(option.label.toLowerCase().trim())) })
    } else if (!picked.includes(item.label.toLowerCase().trim())) acc.push(item)
    return acc
  }, [])
}

const splitTags = (splitChars: ReadonlyArray<string> | undefined, value: string): ReadonlyArray<string> =>
  splitChars === undefined
    ? [value]
    : splitChars
      .reduce<ReadonlyArray<string>>((parts, char) => parts.flatMap((part) => part.split(char)), [value])
      .map((tag) => tag.trim())
      .filter((tag) => tag !== "")

/**
 * Mantine's `getSplittedTags`: the tags after adding the split text, with
 * the duplicates it skipped (Mantine's `onDuplicate` calls).
 */
export const getSplittedTags = (options: {
  readonly splitChars: ReadonlyArray<string> | undefined
  readonly allowDuplicates: boolean | undefined
  readonly maxTags: number | undefined
  readonly value: string
  readonly currentTags: ReadonlyArray<string>
  readonly isDuplicate?: ((value: string, current: ReadonlyArray<string>) => boolean) | undefined
}): { readonly tags: ReadonlyArray<string>; readonly duplicates: ReadonlyArray<string> } => {
  const splitted = splitTags(options.splitChars, options.value)
  const merged: Array<string> = [...options.currentTags]
  const duplicates: Array<string> = []
  if (options.allowDuplicates) merged.push(...splitted)
  else {
    for (const tag of splitted) {
      const duplicate = options.isDuplicate
        ? options.isDuplicate(tag, merged)
        : merged.some((t) => t.toLowerCase() === tag.toLowerCase())
      if (duplicate) duplicates.push(tag)
      else merged.push(tag)
    }
  }
  return { tags: options.maxTags ? merged.slice(0, options.maxTags) : merged, duplicates }
}

/** What `renderPill` gets. */
export interface TagsInputRenderPillInput<Msg> {
  readonly option: ComboboxItem
  readonly value: string
  /** The message that removes this tag. */
  readonly onRemove: Msg | undefined
  readonly disabled: boolean | undefined
}

export interface TagsInputOptions<Msg>
  extends
    Omit<InputFrameProps<Msg>, "pointer" | "multiline" | "withAria">,
    Omit<InputWrapperProps<Msg>, "inputContainer">,
    BoxProps,
    StylesApiProps<TagsInputSelector>,
    ThemeProps
{
  readonly key?: string | undefined
  /** The suggestions. */
  readonly data?: ComboboxData | undefined
  /** The tags. The caller owns them. */
  readonly value: ReadonlyArray<string>
  readonly onChange?: ((value: ReadonlyArray<string>) => NoInfer<Msg> | undefined) | undefined
  /** A tag was added from a suggestion or the text. */
  readonly onOptionSubmit?: ((value: string) => NoInfer<Msg> | undefined) | undefined
  readonly onRemove?: ((value: string) => NoInfer<Msg> | undefined) | undefined
  /** `Infinity` by default. */
  readonly maxTags?: number | undefined
  readonly onMaxTags?: ((value: string) => NoInfer<Msg> | undefined) | undefined
  readonly allowDuplicates?: boolean | undefined
  readonly isDuplicate?: ((value: string, current: ReadonlyArray<string>) => boolean) | undefined
  readonly onDuplicate?: ((value: string) => NoInfer<Msg> | undefined) | undefined
  /** `[","]` by default. */
  readonly splitChars?: ReadonlyArray<string> | undefined
  /** `true` by default: leaving the field adds its text as a tag. */
  readonly acceptValueOnBlur?: boolean | undefined
  /** Whether the dropdown is open. The caller owns it. */
  readonly dropdownOpened: boolean
  readonly onDropdownOpen?: NoInfer<Msg> | undefined
  readonly onDropdownClose?: NoInfer<Msg> | undefined
  /** The text being typed. The caller owns it; `""` when left out. */
  readonly searchValue?: string | undefined
  readonly onSearchChange?: ((search: string) => NoInfer<Msg> | undefined) | undefined
  readonly maxDropdownHeight?: number | string | undefined
  readonly withScrollArea?: boolean | undefined
  readonly scrollAreaProps?: ComboboxScrollAreaProps<Msg> | undefined
  readonly floatingHeight?: "viewport" | number | undefined
  readonly limit?: number | undefined
  readonly filter?: OptionsFilter | undefined
  readonly comboboxProps?: ComboboxDropdownProps<Msg> | undefined
  readonly renderOption?: RenderOption<Msg> | undefined
  readonly renderPill?: ((input: TagsInputRenderPillInput<Msg>) => View.Input<Msg>) | undefined
  readonly selectFirstOptionOnChange?: boolean | undefined
  readonly selectFirstOptionOnDropdownOpen?: boolean | undefined
  /** Focus asks to open. `true` by default. */
  readonly openOnFocus?: boolean | undefined
  readonly clearable?: boolean | undefined
  readonly clearSectionMode?: "both" | "rightSection" | "clear" | undefined
  readonly clearButtonProps?: ComboboxClearButtonProps<Msg> | undefined
  readonly onClear?: NoInfer<Msg> | undefined
  readonly hiddenInputProps?: Readonly<Record<string, string | undefined>> | undefined
  /** `,` by default. */
  readonly hiddenInputValuesDivider?: string | undefined
  readonly placeholder?: string | undefined
  readonly name?: string | undefined
  readonly form?: string | undefined
  readonly autoComplete?: string | undefined
  readonly readOnly?: boolean | undefined
  readonly size?: InputSize | undefined
  readonly variant?: InputVariant | undefined
  readonly "aria-label"?: string | undefined
  readonly onFocus?: NoInfer<Msg> | undefined
  readonly onBlur?: NoInfer<Msg> | undefined
}

const defaultProps: Partial<TagsInputOptions<unknown>> = {
  maxTags: Infinity,
  acceptValueOnBlur: true,
  splitChars: [","],
  hiddenInputValuesDivider: ",",
  openOnFocus: true,
  size: "sm"
}

type Request = PillsInputRequestsEvents

export const TagsInput = <Msg>(h: Html.H<Msg>, options: TagsInputOptions<Msg>) => {
  const props = useProps("TagsInput", defaultProps as Partial<TagsInputOptions<Msg>>, options)
  const { theme, disabled, readOnly } = props
  const size = (props.size ?? "sm") as string
  const tags = props.value
  const search = props.searchValue ?? ""
  const maxTags = props.maxTags ?? Infinity
  const parsed = getParsedComboboxData(props.data)
  const lockup = getOptionsLockup(parsed)
  const inputId = deriveInputId(h, "TagsInput", props)
  const labelId = getComboboxLabelId({ id: inputId, label: props.label, labelProps: props.labelProps, inputWrapperOrder: props.inputWrapperOrder })
  const canInteract = !readOnly && !disabled
  const filtered = filterOptionsData({ data: filterPickedTags(parsed, tags), filter: props.filter, search, limit: props.limit })
  const clearable = props.clearable === true && tags.length > 0 && !disabled && !readOnly
  const getStyles = createStyles<"pill" | "pillsList" | "inputField", typeof props>({ name: "TagsInput", classes: {}, props })
  const keyed = props.key === undefined ? {} : { key: props.key }
  const isDuplicate = (value: string) =>
    props.isDuplicate ? props.isDuplicate(value, tags) : tags.some((tag) => tag.toLowerCase() === value.toLowerCase())

  /** Mantine's `handleValueSelect`: the text as a new tag. */
  const valueSelect = (value: string): ReadonlyArray<Request> => {
    if (isDuplicate(value)) {
      const duplicated = PillsInputRequestsEvents.Duplicated({ value })
      if (!props.allowDuplicates) return [duplicated, PillsInputRequestsEvents.RequestedSearch({ search: "" })]
      if (tags.length >= maxTags) return [duplicated, PillsInputRequestsEvents.ReachedMax({ value })]
      return [
        duplicated,
        PillsInputRequestsEvents.Submitted({ value }),
        PillsInputRequestsEvents.RequestedSearch({ search: "" }),
        ...(value.length > 0 ? [PillsInputRequestsEvents.RequestedValue({ value: [...tags, value] })] : [])
      ]
    }
    if (tags.length >= maxTags) return [PillsInputRequestsEvents.ReachedMax({ value })]
    return [
      PillsInputRequestsEvents.Submitted({ value }),
      PillsInputRequestsEvents.RequestedSearch({ search: "" }),
      ...(value.length > 0 ? [PillsInputRequestsEvents.RequestedValue({ value: [...tags, value] })] : [])
    ]
  }

  /** The split text as tags, Mantine's `setValue(getSplittedTags(…))` and `handleSearchChange("")`. */
  const split = (value: string): ReadonlyArray<Request> => {
    const result = getSplittedTags({
      splitChars: props.splitChars,
      allowDuplicates: props.allowDuplicates,
      maxTags,
      value,
      currentTags: tags,
      isDuplicate: props.isDuplicate
    })
    return [
      ...result.duplicates.map((tag) => PillsInputRequestsEvents.Duplicated({ value: tag })),
      PillsInputRequestsEvents.RequestedValue({ value: result.tags }),
      PillsInputRequestsEvents.RequestedSearch({ search: "" })
    ]
  }

  // The headless relay's closure is typed loosely; what it returns is the Combobox.
  return PillsInputRequests(h, {
    ...keyed,
    onEmit: {
      RequestedValue: ({ value }) => props.onChange?.(value),
      RequestedSearch: ({ search }) => props.onSearchChange?.(search),
      Removed: ({ value }) => props.onRemove?.(value),
      Duplicated: ({ value }) => props.onDuplicate?.(value),
      ReachedMax: ({ value }) => props.onMaxTags?.(value),
      Submitted: ({ value }) => props.onOptionSubmit?.(value),
      RequestedOpen: () => props.onDropdownOpen,
      RequestedClose: () => (props.dropdownOpened ? props.onDropdownClose : undefined)
    },
    view: (requests) =>
      Combobox(h, {
        ...keyed,
        staticSelector: "TagsInput",
        theme,
        classNames: props.classNames as any,
        styles: props.styles as any,
        unstyled: props.unstyled,
        readOnly,
        size,
        floatingHeight: props.floatingHeight,
        ...props.comboboxProps,
        opened: props.dropdownOpened,
        onDropdownOpen: props.onDropdownOpen,
        onDropdownClose: props.onDropdownClose,
        onOptionSubmit: props.onOptionSubmit,
        onValueChange: (requested, reason) => {
          if (reason === "clear-press") return props.onChange?.([])
          if (reason !== "item-press" || requested === null || typeof requested === "string") return undefined
          const picked = requested.find((v) => !tags.includes(v))
          if (picked === undefined) return undefined
          if (tags.length >= maxTags) return props.onMaxTags?.(picked)
          return props.onChange?.([...tags, lockup[picked]?.value ?? picked])
        },
        onClear: props.onClear,
        items: flattenComboboxData(filtered),
        value: tags,
        multiple: true,
        search,
        onSearchChange: props.onSearchChange,
        resetOnClose: true,
        resetOnSearch: true,
        resetOnSubmit: true,
        clearSearchOnSubmit: true,
        // Mantine's `onBlur` adds the text, then closes.
        closeOnBlur: "caller",
        openOnChange: false,
        clearFocuses: true,
        openOnFocus: props.openOnFocus !== false && canInteract,
        selectFirstOptionOnChange: props.selectFirstOptionOnChange,
        selectFirstOptionOnDropdownOpen: props.selectFirstOptionOnDropdownOpen,
        // A press only focuses the field (PillsInput's); the focus opens.
        openOnInputClick: false,
        id: inputId,
        view: (combobox) => {
          const pills = tags.map((item, index) => {
            const next = tags.slice()
            next.splice(index, 1)
            const onRemove = props.onChange !== undefined ? props.onChange(next) : props.onRemove?.(item)
            if (props.renderPill) {
              return props.renderPill({
                option: lockup[item] ?? { value: item, label: item, disabled: false },
                value: item,
                onRemove,
                disabled: disabled || readOnly
              })
            }
            const pill = getStyles("pill")
            return Pill(h, {
              theme,
              withRemoveButton: !readOnly,
              // Mantine's pill `onRemove`: `onChange` without it, then `onRemove`.
              removePart: (button) =>
                requests.remove(button as any, [
                  PillsInputRequestsEvents.RequestedValue({ value: next }),
                  PillsInputRequestsEvents.Removed({ value: item })
                ]) as typeof button,
              unstyled: props.unstyled,
              disabled,
              group: { size, disabled },
              variant: props.variant === "filled" ? "contrast" : undefined,
              className: pill.className,
              style: pill.style as Html.Style
            }).children(item)
          })
          const list = getStyles("pillsList")
          const inputField = getStyles("inputField")
          const clearButton = combobox.kit.clear({
            element: ComboboxClearButton(h, { theme, inputSize: props.size, ...props.clearButtonProps }),
            keepMounted: true
          })
          const box = PillsInput(h, {
            ...props,
            staticSelector: "TagsInput",
            size,
            id: inputId,
            combobox,
            rightSection: inputClearSection(h, {
              clearable,
              clearSection: clearButton,
              rightSection: props.rightSection,
              size,
              mode: props.clearSectionMode
            }),
            children: (pillsInput) =>
              PillGroup(h, { theme, size: pillsInput.size as string, disabled, unstyled: props.unstyled, className: list.className, style: list.style as Html.Style }).children(
                pills,
                PillsInputField(h, {
                  theme,
                  pillsInput,
                  unstyled: props.unstyled,
                  className: inputField.className,
                  style: inputField.style as Html.Style,
                  part: (field) =>
                    requests.field(field as any, {
                      keydown: (key) => {
                        const text = search.trim()
                        if ((props.splitChars ?? []).includes(key.key) && text.length > 0) return split(search)
                        if (key.key === "Enter" && text.length > 0 && !key.composing) {
                          // A highlighted suggestion is the kit's to pick.
                          return combobox.kit.highlighted !== null ? undefined : valueSelect(text)
                        }
                        const last = tags[tags.length - 1]
                        if (key.key === "Backspace" && text.length === 0 && search.length === 0 && last !== undefined && !key.composing && !readOnly) {
                          return [
                            PillsInputRequestsEvents.Removed({ value: last }),
                            PillsInputRequestsEvents.RequestedValue({ value: tags.slice(0, -1) })
                          ]
                        }
                        return undefined
                      },
                      paste: (text) => (readOnly ? undefined : split(`${search}${text}`)),
                      blur: () => [
                        ...(props.acceptValueOnBlur !== false ? valueSelect(search) : []),
                        PillsInputRequestsEvents.RequestedClose()
                      ]
                    }) as any,
                  id: inputId,
                  placeholder: props.placeholder,
                  value: search,
                  autoComplete: props.autoComplete,
                  required: props.required === true && tags.length === 0,
                  disabled,
                  readOnly,
                  onFocus: props.onFocus,
                  onBlur: props.onBlur
                })
              )
          })
          return [
            box,
            OptionsDropdown(combobox, {
              data: filtered,
              hidden: readOnly === true || disabled === true,
              hiddenWhenEmpty: true,
              withScrollArea: props.withScrollArea,
              maxDropdownHeight: props.maxDropdownHeight,
              unstyled: props.unstyled,
              labelId,
              "aria-label": labelId === undefined ? props["aria-label"] : undefined,
              renderOption: props.renderOption,
              scrollAreaProps: props.scrollAreaProps
            }),
            ComboboxHiddenInput(h, {
              value: tags,
              valuesDivider: props.hiddenInputValuesDivider,
              name: props.name,
              form: props.form,
              disabled,
              attrs: props.hiddenInputProps
            })
          ]
        }
      })
  }) as unknown as ReturnType<typeof Combobox<Msg>>
}
