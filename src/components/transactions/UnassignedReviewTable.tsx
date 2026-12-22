import { useState } from "react";
import type { Transaction, Category } from "../../types";
import { CategoryAssigner } from "./CategoryAssigner";

interface Props {
  transactions: Transaction[];
  categories: Category[];
  onAssign: (id: number, subcategoryId: number) => void;
  maxRows?: number;
}

export function UnassignedReviewTable({ transactions, categories, onAssign, maxRows = 50 }: Props) {
  const [expandedRow, setExpandedRow] = useState<number | null>(null);
  const visible = transactions.slice(0, maxRows);

  return (
    <div className="overflow-x-auto rounded-lg border border-border-subtle">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="border-b border-border-subtle bg-bg-tertiary">
            {["Date", "Label", "Debit", "Credit", "Category", "Subcategory", "Method"].map((h) => (
              <th key={h} className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wider text-text-secondary whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {visible.map((tx) => {
            const isExpanded = expandedRow === tx.id;
            return (
              <tr
                key={tx.id}
                className={"border-b border-border-subtle transition-colors cursor-pointer " + (isExpanded ? "bg-bg-tertiary" : "hover:bg-bg-hover")}
                onClick={() => setExpandedRow(isExpanded ? null : tx.id)}
              >
                <td className="px-4 py-2 font-mono text-xs text-text-secondary whitespace-nowrap">
                  {tx.date_operation.slice(0, 10)}
                </td>
                <td className="px-4 py-2 text-text-primary max-w-xs truncate" title={tx.label}>
                  {tx.label}
                </td>
                <td className="px-4 py-2 text-right font-mono text-red-400">
                  {tx.debit != null ? `€${tx.debit.toFixed(2)}` : ""}
                </td>
                <td className="px-4 py-2 text-right font-mono text-green-400">
                  {tx.credit != null ? `€${tx.credit.toFixed(2)}` : ""}
                </td>
                <CategoryAssigner
                  categories={categories}
                  categoryName={tx.category}
                  subcategoryName={tx.subcategory}
                  subcategoryId={tx.subcategory_id}
                  editable={isExpanded}
                  onAssign={(subcategoryId) => onAssign(tx.id, subcategoryId)}
                />
                <td className="px-4 py-2">
                  {tx.assignment_method ? (
                    <span className={"rounded-full px-2 py-0.5 text-xs font-medium " + (tx.assignment_method === "rule" ? "bg-accent-primary/10 text-accent-primary" : "bg-green-900/30 text-green-400")}>
                      {tx.assignment_method}
                    </span>
                  ) : (
                    <span className="rounded-full px-2 py-0.5 text-xs bg-yellow-900/30 text-yellow-400">unassigned</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {transactions.length > maxRows && (
        <p className="px-4 py-3 text-sm text-text-tertiary border-t border-border-subtle">
          Showing {maxRows} of {transactions.length} transactions
        </p>
      )}
    </div>
  );
}
