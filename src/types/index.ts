export interface Transaction {
  id: number;
  date_operation: string;
  label: string;
  debit: number | null;
  credit: number | null;
  extra_context: string | null;
  original_currency: string;
  original_amount: number | null;
  // WHY: which side original_amount came from — backend already persists and
  // returns this (money-disk-back's transactions_view), this type was just
  // stale. Found while verifying backend readiness for Task 6a.
  direction: "debit" | "credit" | null;
  category: string | null;
  subcategory: string | null;
  category_id: number | null;
  subcategory_id: number | null;
  // WHY: resolved server-side via transactions_view's join to categories.icon
  // — same join that already produces `category`/`subcategory` names, so no
  // extra request needed to render an icon next to the category column.
  category_icon: string | null;
  assignment_method: "rule" | "manual" | null;
  matched_rule_id: number | null;
  source_file: string | null;
  imported_at: string | null;
}

export interface Subcategory {
  id: number;
  category_id: number;
  name: string;
}

export interface Category {
  id: number;
  name: string;
  icon: string | null;
  subcategories: Subcategory[];
}

export interface Rule {
  id: number;
  priority: number;
  pattern: string;
  is_regex: boolean;
  subcategory_id: number;
  category: string;
  subcategory: string;
  // WHY: separate axis from Transaction.assignment_method — this records how
  // the RULE itself was born (inline during import vs the Rules admin page),
  // not who decided any one transaction's category. Backend-stamped, immutable
  // after creation (Task 5.7).
  source: "import" | "admin";
  created_at: string;
}

export interface ExchangeRate {
  id: number;
  year_month: string;
  from_currency: string;
  to_currency: string;
  rate: number;
}

// Aggregation types (client-side)
export interface AggregatedData {
  period: string; // ISO date string "yyyy-MM-dd"
  category: string;
  value: number;
}

export interface CategoryTotal {
  category: string;
  amount: number;
}

// Import flow
export type ImportStep = "upload" | "mapping" | "review" | "done";

export interface ColumnMapping {
  date_column: string;
  label_columns: string[];
  amount_mode: "separate" | "combined";
  debit_column?: string;
  credit_column?: string;
  amount_column?: string;
  extra_context_column?: string;
  source_currency: string;
  sep: string;
}

export interface ProcessedTransaction {
  // Nullable pre-confirm: the backend coerces unparseable CSV dates to null
  // (pandas NaT) rather than guessing. Task 5bis's frontend validation is
  // what keeps a null date from ever reaching the confirmed Transaction,
  // whose date_operation stays non-null.
  date_operation: string | null;
  label: string;
  debit: number | null;
  credit: number | null;
  extra_context: string | null;
  original_currency: string;
  original_amount: number | null;
  category: string | null;
  subcategory: string | null;
  subcategory_id: number | null;
  assignment_method: "rule" | "manual" | null;
  matched_rule_id: number | null;
  rule_pattern: string | null;
}

export interface ProcessResult {
  rows: ProcessedTransaction[];
  stats: { total: number; matched: number; unmatched: number };
  conversion_stats: ConversionStats | null;
}

export interface ConversionStats {
  converted: number;
  missing_rates: string[];
  from: string;
  to: string;
}

export interface ImportResult {
  imported: number;
  skipped: number;
}

// UI constants
export const PERIOD_FILTERS = [
  "Max",
  "YTD",
  "Last 12 Months",
  "Last 6 Months",
  "Last 3 Months",
] as const;

// WHY: a separate list rather than appending to PERIOD_FILTERS — "Last Month"
// only makes sense for a row-level table (Task 6a), not the chart-driven
// Dashboard's rolling windows, and PeriodFilter (Controls.tsx) always maps
// over whichever list it's given, so Dashboard keeps its original 5 options
// unless a page explicitly opts into this longer one.
export const TRANSACTIONS_PERIOD_FILTERS = [...PERIOD_FILTERS, "Last Month"] as const;

export const AVERAGE_MODES = [
  "Off",
  "Over 12 Months",
  "Over Max",
  "Over Current Period",
] as const;

export const SCALE_OPTIONS = ["Day", "Week", "Month"] as const;

export type PeriodFilter = (typeof PERIOD_FILTERS)[number];
export type TransactionsPeriodFilter = (typeof TRANSACTIONS_PERIOD_FILTERS)[number];
export type AverageMode = (typeof AVERAGE_MODES)[number];
export type Scale = (typeof SCALE_OPTIONS)[number];
