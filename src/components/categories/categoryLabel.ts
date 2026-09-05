/** Plain-text "icon name" label for contexts that can't render JSX (native <option>, chart Tooltip name slot). */
export function categoryOptionLabel(icon: string | null | undefined, name: string): string {
  return `${icon ?? "?"} ${name}`;
}
