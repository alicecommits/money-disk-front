import type { Category } from "../../types";
import { CategoryLabel } from "../categories/CategoryIcon";
import { categoryOptionLabel } from "../categories/categoryLabel";

interface Props {
  categories: Category[];
  categoryName: string | null;
  subcategoryName: string | null;
  subcategoryId: number | null;
  /** false renders plain display text; true renders the editable dropdown pair. */
  editable: boolean;
  onAssign: (subcategoryId: number) => void;
  // WHY this exists: UnassignedReviewTable's category cell was always
  // ambient-sized (inherits the table's text-sm) pre-extraction, while
  // TransactionsAdminTable's (6a) was always text-xs, to match its denser
  // column set. Hardcoding either would silently change one table's
  // appearance — this keeps both unchanged. The subcategory cell needed no
  // such flag: both tables already used text-xs there before this existed.
  compactCategory?: boolean;
}

/**
 * Renders the (category, subcategory) column PAIR for one transaction row —
 * two <td>s, always used together, never independently.
 *
 * Task 6c: extracted from UnassignedReviewTable.tsx, where this exact
 * inline-assign interaction already lived (unchanged here), so
 * TransactionsAdminTable can reuse the identical UX rather than a second,
 * independently-drifting implementation of the same idea.
 *
 * WHY picking a category immediately assigns its first subcategory (one
 * click = done) instead of a two-step "pick category, then pick
 * subcategory, then confirm" flow: that's the behavior UnassignedReviewTable
 * already shipped and this extraction is explicitly not meant to change it.
 * Picking a different subcategory afterwards (second dropdown) reassigns
 * within the same category.
 */
// WHY fixed width + truncate + title, not wrapping: a native <select>'s
// closed box always renders its current value on one line — that's drawn
// by the browser/OS widget, not something CSS can turn into a wrapping
// multi-line box. Ellipsis + a hover tooltip for the full text is the
// standard compromise, and it's what keeps the column width constant
// regardless of how long a category/subcategory name is — the actual goal
// here, just not literally achieved via wrapping.
const FIXED_WIDTH_CLS = "w-32 truncate";

export function CategoryAssigner({
  categories, categoryName, subcategoryName, subcategoryId, editable, onAssign,
  compactCategory = false,
}: Props) {
  const cat = categories.find((c) => c.name === categoryName);

  return (
    <>
      <td className={"px-4 py-2" + (compactCategory ? " text-xs" : "")}>
        {editable ? (
          <select
            className={`rounded border border-border-default bg-bg-tertiary px-2 py-1 text-xs text-text-primary ${FIXED_WIDTH_CLS}`}
            value={categoryName ?? ""}
            title={categoryName ?? undefined}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => {
              const c = categories.find((c) => c.name === e.target.value);
              if (c?.subcategories[0]) onAssign(c.subcategories[0].id);
            }}
          >
            <option value="">— unassigned —</option>
            {categories.map((c) => (
              <option key={c.id} value={c.name}>{categoryOptionLabel(c.icon, c.name)}</option>
            ))}
          </select>
        ) : categoryName ? (
          <CategoryLabel icon={cat?.icon} name={categoryName} className={`text-text-primary ${FIXED_WIDTH_CLS}`} title={categoryName} />
        ) : (
          <span className="text-text-tertiary italic">unassigned</span>
        )}
      </td>
      <td className="px-4 py-2 text-xs text-text-secondary">
        {editable && cat ? (
          <select
            className={`rounded border border-border-default bg-bg-tertiary px-2 py-1 text-xs text-text-primary ${FIXED_WIDTH_CLS}`}
            value={subcategoryId ?? ""}
            title={subcategoryName ?? undefined}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => onAssign(Number(e.target.value))}
          >
            {cat.subcategories.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        ) : (
          <span className={`inline-block ${FIXED_WIDTH_CLS}`} title={subcategoryName ?? undefined}>
            {subcategoryName ?? "—"}
          </span>
        )}
      </td>
    </>
  );
}
