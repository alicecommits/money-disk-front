import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTransactions, useAssignTransaction, TRANSACTIONS_KEY } from "../hooks/useTransactions";
import { useCategories } from "../hooks/useCategories";
import { usePagination } from "../hooks/usePagination";
import { useConfirmDelete } from "../hooks/useConfirmDelete";
import { PaginationControls } from "../components/common/PaginationControls";
import { TransactionsAdminTable } from "../components/transactions/TransactionsAdminTable";
import { ConfirmDeleteModal } from "../components/ui/ConfirmDeleteModal";
import { PeriodFilter as PeriodFilterControl } from "../components/controls/Controls";
import { filterByPeriod } from "../lib/aggregation";
import { deleteTransaction } from "../api/client";
import { TRANSACTIONS_PERIOD_FILTERS, type TransactionsPeriodFilter, type Transaction } from "../types";

export function Transactions() {
  const { data: transactions = [], isLoading, error } = useTransactions();
  const { data: categories = [] } = useCategories();
  const queryClient = useQueryClient();
  const confirmDelete = useConfirmDelete<Transaction>();
  // WHY reused as-is rather than switching to useMutation: this is the
  // same hook Admin.tsx's unassigned-review table already uses for the
  // identical POST /assign + invalidate shape, and its default
  // method="manual" already satisfies 6c's requirement with no extra code.
  // It exposes no isPending/isError — flagged as a known gap in
  // docs/react-query-cache.md back when this hook was first documented;
  // accepted here too since Admin.tsx's own usage sets that precedent and
  // 6c's spec doesn't call for loading/error UI on this action.
  const assignTransaction = useAssignTransaction();

  const deleteMutation = useMutation({
    mutationFn: deleteTransaction,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: TRANSACTIONS_KEY }),
  });

  const [periodFilter, setPeriodFilter] = useState<TransactionsPeriodFilter>("Last 12 Months");
  const [unassignedOnly, setUnassignedOnly] = useState(false);
  const [labelSearch, setLabelSearch] = useState("");
  const [categorySearch, setCategorySearch] = useState("");
  const [subcategorySearch, setSubcategorySearch] = useState("");

  const filtered = useMemo(() => {
    // WHY filterByPeriod first, then the row-level filters: period narrows
    // by date (a different axis entirely from the text/assignment filters
    // below), and filterByPeriod already accepts a plain string filterType
    // — "Last Month" needs no change to its signature, only a new switch
    // case (see aggregation.ts).
    let rows = filterByPeriod(transactions, periodFilter);
    if (unassignedOnly) rows = rows.filter((tx) => tx.category == null);
    if (labelSearch) {
      const q = labelSearch.toLowerCase();
      rows = rows.filter((tx) => tx.label.toLowerCase().includes(q));
    }
    if (categorySearch) {
      const q = categorySearch.toLowerCase();
      rows = rows.filter((tx) => tx.category?.toLowerCase().includes(q));
    }
    if (subcategorySearch) {
      const q = subcategorySearch.toLowerCase();
      rows = rows.filter((tx) => tx.subcategory?.toLowerCase().includes(q));
    }
    return rows;
  }, [transactions, periodFilter, unassignedOnly, labelSearch, categorySearch, subcategorySearch]);

  // WHY one resetKey covering every filter: usePagination resets to page 1
  // whenever this value changes — a single joined string is simpler than
  // wiring five separate effects/comparisons for the same outcome, and
  // matches the resetKey pattern already established for Rules.tsx/
  // ImportWizard.tsx's pagination (Task 4).
  const resetKey = [periodFilter, unassignedOnly, labelSearch, categorySearch, subcategorySearch].join("|");
  const { page, setPage, pageSize, setPageSize, totalPages, pageItems } = usePagination(filtered, {
    initialPageSize: 50,
    resetKey,
  });

  // WHY a one-off formatter here rather than reusing TransactionsAdminTable's
  // debit/credit cells: those render both columns side by side (one always
  // blank); the delete modal's description wants a single "whichever side
  // this transaction used" figure, which is a different shape of question.
  function formatDeleteAmount(tx: Transaction): string {
    if (tx.debit != null) return `€${tx.debit.toFixed(2)} debit`;
    if (tx.credit != null) return `€${tx.credit.toFixed(2)} credit`;
    return "no amount";
  }

  const inputCls =
    "rounded-lg border border-border-default bg-bg-tertiary px-3 py-2 text-sm text-text-primary " +
    "placeholder:text-text-tertiary focus:border-accent-primary focus:outline-none " +
    "focus:ring-2 focus:ring-accent-primary/20";

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center text-text-tertiary">
        Loading transactions…
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex h-screen items-center justify-center">
        <p className="rounded-lg border border-red-900 bg-red-950/40 px-4 py-3 text-red-400">
          {(error as Error).message}
        </p>
      </div>
    );
  }

  return (
    <div className="px-8 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-text-primary">Transactions</h1>
        <p className="mt-1 text-sm text-text-secondary">
          {filtered.length.toLocaleString()} of {transactions.length.toLocaleString()} transactions
        </p>
      </div>

      <div className="flex flex-wrap gap-4 items-end rounded-xl border border-border-subtle bg-bg-secondary p-4">
        <PeriodFilterControl<TransactionsPeriodFilter>
          value={periodFilter}
          onChange={setPeriodFilter}
          options={TRANSACTIONS_PERIOD_FILTERS}
        />

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium uppercase tracking-wider text-text-tertiary">
            Label
          </label>
          <input
            type="text"
            value={labelSearch}
            onChange={(e) => setLabelSearch(e.target.value)}
            placeholder="Search label…"
            className={inputCls}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium uppercase tracking-wider text-text-tertiary">
            Category
          </label>
          <input
            type="text"
            value={categorySearch}
            onChange={(e) => setCategorySearch(e.target.value)}
            placeholder="Search category…"
            className={inputCls}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium uppercase tracking-wider text-text-tertiary">
            Subcategory
          </label>
          <input
            type="text"
            value={subcategorySearch}
            onChange={(e) => setSubcategorySearch(e.target.value)}
            placeholder="Search subcategory…"
            className={inputCls}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium uppercase tracking-wider text-text-tertiary">
            Filter
          </label>
          <button
            onClick={() => setUnassignedOnly((v) => !v)}
            className={
              "flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors " +
              (unassignedOnly
                ? "border-accent-primary bg-accent-primary/10 text-accent-primary"
                : "border-border-default bg-bg-tertiary text-text-secondary hover:bg-bg-hover")
            }
          >
            <span
              className={
                "relative inline-flex h-4 w-7 flex-shrink-0 rounded-full transition-colors " +
                (unassignedOnly ? "bg-accent-primary" : "bg-border-default")
              }
            >
              <span
                className={
                  "absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-transform " +
                  (unassignedOnly ? "translate-x-3.5" : "translate-x-0.5")
                }
              />
            </span>
            Unassigned only
          </button>
        </div>
      </div>

      <TransactionsAdminTable
        transactions={pageItems}
        categories={categories}
        onDeleteRequest={(tx) => confirmDelete.requestDelete(tx)}
        onAssign={(txId, subcategoryId) => assignTransaction(txId, subcategoryId)}
      />

      {filtered.length > 0 && (
        <PaginationControls
          page={page}
          totalPages={totalPages}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      )}

      <ConfirmDeleteModal
        isOpen={confirmDelete.isOpen}
        variant="danger"
        title="Delete transaction?"
        description={
          confirmDelete.target
            ? `${confirmDelete.target.date_operation?.slice(0, 10) ?? "—"} · ${confirmDelete.target.label} · ${formatDeleteAmount(confirmDelete.target)}`
            : ""
        }
        body="This will permanently remove the transaction from the database. Consider assigning it to the Internal category instead if it is a transfer between your own accounts."
        onConfirm={() => confirmDelete.confirm((tx) => deleteMutation.mutate(tx.id))}
        onCancel={confirmDelete.cancel}
      />
    </div>
  );
}
