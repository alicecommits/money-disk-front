import type { Category, Transaction } from "../../types";
import { CategoryAssigner } from "./CategoryAssigner";

interface Props {
  transactions: Transaction[];
  categories: Category[];
  /** Task 6b — opens the delete confirmation for this row; no API call happens here. */
  onDeleteRequest: (tx: Transaction) => void;
  /** Task 6c — reassign a row's category/subcategory. The caller owns the actual POST + cache invalidation. */
  onAssign: (txId: number, subcategoryId: number) => void;
}

const COLUMNS = [
  "Date", "Label", "Category", "Subcategory", "Debit", "Credit",
  "Original", "Direction", "Method", "Note", "",
];

/**
 * Table for the Transactions admin realm (Task 6a), gaining delete (6b)
 * and category/subcategory editing (6c) inline.
 * WHY a separate component from UnassignedReviewTable.tsx (Admin.tsx's existing
 * "unassigned review" table): that one is a narrower expand-to-edit quick
 * triage widget (7 columns, no pagination, no filters). This page needs the
 * full persisted-row column set plus pagination/filters — extending the
 * Admin table in place would have mixed two different jobs into one
 * component. They do share CategoryAssigner (Task 6c) for the one piece of
 * UX that's genuinely identical between them.
 *
 * WHY category/subcategory are always-editable dropdowns here, unlike
 * UnassignedReviewTable's click-row-to-expand pattern: that table is a
 * narrow quick-triage widget where only one row is ever being worked on at
 * a time. This is a wide bulk-review admin table (up to 100 rows/page) —
 * an extra click per row before editing would cost more than the visual
 * density of always-visible dropdowns.
 */
export function TransactionsAdminTable({ transactions, categories, onDeleteRequest, onAssign }: Props) {
  return (
    <div className="overflow-x-auto rounded-xl border border-border-subtle bg-bg-secondary">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="border-b border-border-subtle bg-bg-tertiary">
            {COLUMNS.map((h) => (
              <th key={h} className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-text-secondary whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {transactions.map((tx) => (
            <tr key={tx.id} className="border-b border-border-subtle transition-colors hover:bg-bg-hover">
              {/*
                WHY plain text, not a disabled input: the date is never meant
                to be edited (it's sourced from the original bank statement),
                and a greyed-out disabled-looking input invites "why can't I
                click this" — plain text reads immediately as non-interactive.
              */}
              <td className="px-4 py-2 font-mono text-xs text-text-secondary whitespace-nowrap">
                {tx.date_operation?.slice(0, 10) ?? "—"}
              </td>
              <td className="px-4 py-2 text-text-primary max-w-[280px] truncate" title={tx.label}>
                {tx.label}
              </td>
              <CategoryAssigner
                categories={categories}
                categoryName={tx.category}
                subcategoryName={tx.subcategory}
                subcategoryId={tx.subcategory_id}
                editable
                compactCategory
                onAssign={(subcategoryId) => onAssign(tx.id, subcategoryId)}
              />
              <td className="px-4 py-2 text-right font-mono text-xs text-red-400">
                {tx.debit != null ? `€${tx.debit.toFixed(2)}` : ""}
              </td>
              <td className="px-4 py-2 text-right font-mono text-xs text-green-400">
                {tx.credit != null ? `€${tx.credit.toFixed(2)}` : ""}
              </td>
              <td className="px-4 py-2 text-right font-mono text-xs text-text-secondary whitespace-nowrap">
                {tx.original_amount != null ? `${tx.original_amount.toFixed(2)} ${tx.original_currency}` : "—"}
              </td>
              <td className="px-4 py-2 text-xs text-text-tertiary">{tx.direction ?? "—"}</td>
              <td className="px-4 py-2">
                {tx.assignment_method ? (
                  <span className={"rounded-full px-2 py-0.5 text-xs font-medium " + (tx.assignment_method === "rule" ? "bg-accent-primary/10 text-accent-primary" : "bg-green-900/30 text-green-400")}>
                    {tx.assignment_method}
                  </span>
                ) : (
                  <span className="rounded-full px-2 py-0.5 text-xs bg-yellow-900/30 text-yellow-400">unassigned</span>
                )}
              </td>
              <td className="px-4 py-2 text-xs text-text-tertiary max-w-[200px] truncate" title={tx.extra_context ?? undefined}>
                {tx.extra_context ?? ""}
              </td>
              <td className="px-4 py-2 text-right">
                {/* WHY hover:text-red-400, not the amber used for the import
                    wizard's bin icon (Task 4bis): that one is a "skip, non-
                    destructive" action (warning variant); this one is a real
                    DELETE FROM the database (danger variant) — the hover
                    color should match the modal variant it opens. */}
                <button
                  onClick={() => onDeleteRequest(tx)}
                  title="Delete transaction"
                  className="text-text-tertiary hover:text-red-400 transition-colors"
                >
                  🗑️
                </button>
              </td>
            </tr>
          ))}
          {!transactions.length && (
            <tr>
              <td colSpan={COLUMNS.length} className="px-4 py-8 text-center text-text-tertiary">
                No transactions found
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
