
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Plus,
  Trash2,
  Pencil,
  X,
  ArrowUpRight,
  ArrowDownRight,
  Utensils,
  ShoppingBag,
  Car,
  Home,
  HeartPulse,
  GraduationCap,
  BriefcaseBusiness,
  CircleDollarSign,
  PiggyBank,
  CalendarDays,
  ChevronDown,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  createTransaction,
  updateTransaction,
  deleteTransaction,
  updateMonthlyBudget,
} from "@/app/finance/actions";

type TransactionType = "Income" | "Expense";

type Transaction = {
  id: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: string;
  date: string;
};

const categories = [
  "Food",
  "Shopping",
  "Transport",
  "Bills",
  "Health",
  "Education",
  "Work",
  "Other",
];

const categoryIcons: Record<string, React.ElementType> = {
  Food: Utensils,
  Shopping: ShoppingBag,
  Transport: Car,
  Bills: Home,
  Health: HeartPulse,
  Education: GraduationCap,
  Work: BriefcaseBusiness,
  Other: CircleDollarSign,
};

const currency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const currentMonth = () => today().slice(0, 7);

const emptyForm = {
  title: "",
  amount: "",
  type: "Expense" as TransactionType,
  category: "Food",
  date: today(),
};

export default function Finance() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budget, setBudget] = useState(10000);
  const [month, setMonth] = useState(currentMonth());
  const [filter, setFilter] = useState<"All" | TransactionType>("All");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadFinance = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const supabase = createClient();

      const [
        { data: transactionData, error: transactionError },
        { data: settings, error: settingsError },
      ] = await Promise.all([
        supabase
          .from("transactions")
          .select("id, title, amount, type, category, transaction_date")
          .order("transaction_date", { ascending: false }),
        supabase
          .from("user_settings")
          .select("monthly_budget")
          .maybeSingle(),
      ]);

      if (transactionError) throw transactionError;
      if (settingsError) throw settingsError;

      setTransactions(
        (transactionData || []).map((item) => ({
          id: item.id,
          title: item.title,
          amount: Number(item.amount),
          type: item.type === "income" ? "Income" : "Expense",
          category: item.category || "Other",
          date: item.transaction_date,
        }))
      );

      if (settings) {
        setBudget(Number(settings.monthly_budget ?? 10000));
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load finance data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFinance();
  }, [loadFinance]);

  const monthTransactions = useMemo(
    () => transactions.filter((item) => item.date.startsWith(month)),
    [transactions, month]
  );

  const income = monthTransactions
    .filter((item) => item.type === "Income")
    .reduce((sum, item) => sum + item.amount, 0);

  const expenses = monthTransactions
    .filter((item) => item.type === "Expense")
    .reduce((sum, item) => sum + item.amount, 0);

  const balance = income - expenses;
  const remainingBudget = budget - expenses;
  const budgetUsed = budget > 0 ? (expenses / budget) * 100 : 0;

  const filteredTransactions = monthTransactions
    .filter((item) => filter === "All" || item.type === filter)
    .sort((a, b) => b.date.localeCompare(a.date));

  const categoryTotals = categories
    .map((item) => ({
      name: item,
      total: monthTransactions
        .filter(
          (transaction) =>
            transaction.type === "Expense" && transaction.category === item
        )
        .reduce((sum, transaction) => sum + transaction.amount, 0),
    }))
    .filter((item) => item.total > 0)
    .sort((a, b) => b.total - a.total);

  const openAddForm = () => {
    setEditingId(null);
    setForm({ ...emptyForm, date: today() });
    setError("");
    setShowForm(true);
  };

  const openEditForm = (item: Transaction) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      amount: String(item.amount),
      type: item.type,
      category: item.category,
      date: item.date,
    });
    setError("");
    setShowForm(true);
  };

  const handleSaveTransaction = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    const numericAmount = Number(form.amount);

    if (!form.title.trim() || !numericAmount || numericAmount <= 0 || !form.date) {
      setError("Please enter a valid description, amount and date.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const data = {
        title: form.title.trim(),
        amount: numericAmount,
        type: form.type,
        category: form.category,
        date: form.date,
      };

      if (editingId) {
        await updateTransaction(editingId, data);
      } else {
        await createTransaction(data);
      }

      setMonth(form.date.slice(0, 7));
      setFilter("All");
      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);

      await loadFinance();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save transaction."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTransaction = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this transaction?")) {
      return;
    }

    const previous = transactions;
    setTransactions((current) => current.filter((item) => item.id !== id));
    setError("");

    try {
      await deleteTransaction(id);
    } catch (err) {
      setTransactions(previous);
      setError(
        err instanceof Error ? err.message : "Could not delete transaction."
      );
    }
  };

  const handleBudgetChange = async (value: string) => {
    const nextBudget = Math.max(0, Number(value) || 0);
    setBudget(nextBudget);
    setError("");

    try {
      await updateMonthlyBudget(nextBudget);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save budget."
      );
    }
  };

  const changeMonth = (direction: number) => {
    const [year, currentMonthValue] = month.split("-").map(Number);
    const next = new Date(year, currentMonthValue - 1 + direction, 1);

    setMonth(
      `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}`
    );
  };

  const monthLabel = new Date(`${month}-15T12:00:00`).toLocaleDateString(
    "en-US",
    { month: "long", year: "numeric" }
  );

  return (
    <section className="finance-page">
      <div className="finance-hero">
        <div>
          <div className="section-eyebrow">
            <Wallet size={14} />
            MONEY MANAGEMENT
          </div>

          <h1>Your Finance<span>.</span></h1>
          <p>
            Understand where your money goes, track what comes in,
            and make every rupee count.
          </p>
        </div>

        <button
          className="finance-add-button"
          onClick={openAddForm}
        >
          <Plus size={17} />
          Add transaction
        </button>
      </div>

      {error && !showForm && (
        <div className="finance-no-data">{error}</div>
      )}

      <div className="finance-month-bar">
        <div className="finance-month-label">
          <CalendarDays size={16} />
          <span>{monthLabel}</span>
        </div>

        <div className="finance-month-controls">
          <button onClick={() => changeMonth(-1)} aria-label="Previous month">
            ‹
          </button>
          <button onClick={() => changeMonth(1)} aria-label="Next month">
            ›
          </button>
        </div>
      </div>

      <div className="finance-stats">
        <div className="finance-stat-card balance-card">
          <div className="finance-stat-top">
            <span>Total balance</span>
            <div className="finance-stat-icon blue">
              <Wallet size={18} />
            </div>
          </div>
          <strong>{currency(balance)}</strong>
          <p>Income minus expenses this month</p>
        </div>

        <div className="finance-stat-card">
          <div className="finance-stat-top">
            <span>Total income</span>
            <div className="finance-stat-icon green">
              <TrendingUp size={18} />
            </div>
          </div>
          <strong>{currency(income)}</strong>
          <p>Money received this month</p>
        </div>

        <div className="finance-stat-card">
          <div className="finance-stat-top">
            <span>Total expenses</span>
            <div className="finance-stat-icon red">
              <TrendingDown size={18} />
            </div>
          </div>
          <strong>{currency(expenses)}</strong>
          <p>Money spent this month</p>
        </div>
      </div>

      <div className="finance-main-grid">
        <div className="finance-panel budget-panel">
          <div className="finance-panel-heading">
            <div>
              <span className="finance-overline">MONTHLY PLAN</span>
              <h2>Your budget</h2>
            </div>
            <div className="budget-heading-icon">
              <PiggyBank size={19} />
            </div>
          </div>

          <div className="budget-amount-row">
            <div>
              <span className="finance-muted-label">Spent so far</span>
              <strong>{currency(expenses)}</strong>
            </div>
            <div className="budget-total">
              <span className="finance-muted-label">Monthly limit</span>
              <label>
                ₹
                <input
                  type="number"
                  min="0"
                  value={budget}
                  onChange={(event) =>
                    handleBudgetChange(event.target.value)
                  }
                  aria-label="Monthly budget"
                />
              </label>
            </div>
          </div>

          <div className="budget-progress-track">
            <div
              className={`budget-progress-fill ${
                budgetUsed > 100 ? "over-budget" : ""
              }`}
              style={{ width: `${Math.min(budgetUsed, 100)}%` }}
            />
          </div>

          <div className="budget-footer">
            <span>{budgetUsed.toFixed(0)}% used</span>
            <strong className={remainingBudget < 0 ? "negative" : ""}>
              {currency(Math.abs(remainingBudget))}{" "}
              {remainingBudget < 0 ? "over budget" : "remaining"}
            </strong>
          </div>
        </div>

        <div className="finance-panel spending-panel">
          <div className="finance-panel-heading">
            <div>
              <span className="finance-overline">WHERE IT GOES</span>
              <h2>Spending breakdown</h2>
            </div>
            <div className="budget-heading-icon">
              <CircleDollarSign size={19} />
            </div>
          </div>

          {loading ? (
            <div className="finance-no-data">Loading spending data...</div>
          ) : categoryTotals.length === 0 ? (
            <div className="finance-no-data">
              No expenses recorded for this month yet.
            </div>
          ) : (
            <div className="spending-categories">
              {categoryTotals.map((item) => {
                const Icon = categoryIcons[item.name] || CircleDollarSign;
                const percentage =
                  expenses > 0 ? (item.total / expenses) * 100 : 0;

                return (
                  <div className="spending-category" key={item.name}>
                    <div className="spending-category-top">
                      <div className="spending-category-name">
                        <Icon size={15} />
                        <span>{item.name}</span>
                      </div>
                      <strong>{currency(item.total)}</strong>
                    </div>
                    <div className="spending-track">
                      <div
                        className="spending-fill"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="finance-panel transactions-panel">
        <div className="finance-transactions-heading">
          <div>
            <span className="finance-overline">YOUR MONEY ACTIVITY</span>
            <h2>Transactions</h2>
            <p>Your income and expenses for {monthLabel}.</p>
          </div>

          <div className="finance-filters">
            {(["All", "Income", "Expense"] as const).map((item) => (
              <button
                key={item}
                className={filter === item ? "active" : ""}
                onClick={() => setFilter(item)}
              >
                {item === "Expense" ? "Expenses" : item}
              </button>
            ))}
          </div>
        </div>

        <div className="finance-transaction-list">
          {loading ? (
            <div className="finance-no-data">Loading transactions...</div>
          ) : filteredTransactions.length === 0 ? (
            <div className="finance-no-data">
              No transactions found for this selection.
            </div>
          ) : (
            filteredTransactions.map((item) => {
              const Icon = categoryIcons[item.category] || CircleDollarSign;

              return (
                <div className="finance-transaction" key={item.id}>
                  <div className={`transaction-category-icon ${item.type.toLowerCase()}`}>
                    <Icon size={17} />
                  </div>

                  <div className="transaction-details">
                    <strong>{item.title}</strong>
                    <span>
                      {item.category} ·{" "}
                      {new Date(`${item.date}T12:00:00`).toLocaleDateString(
                        "en-US",
                        { month: "short", day: "numeric" }
                      )}
                    </span>
                  </div>

                  <div className={`transaction-amount ${item.type.toLowerCase()}`}>
                    {item.type === "Income" ? (
                      <ArrowDownRight size={15} />
                    ) : (
                      <ArrowUpRight size={15} />
                    )}
                    {item.type === "Income" ? "+" : "-"}
                    {currency(item.amount)}
                  </div>

                  <button
                    className="finance-delete-button"
                    onClick={() => openEditForm(item)}
                    aria-label="Edit transaction"
                    title="Edit transaction"
                  >
                    <Pencil size={15} />
                  </button>

                  <button
                    className="finance-delete-button"
                    onClick={() => handleDeleteTransaction(item.id)}
                    aria-label="Delete transaction"
                    title="Delete transaction"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {showForm && (
        <div
          className="finance-modal-backdrop"
          onClick={() => {
            if (!saving) setShowForm(false);
          }}
        >
          <div
            className="finance-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="finance-modal-heading">
              <div>
                <span>{editingId ? "EDIT ENTRY" : "NEW ENTRY"}</span>
                <h2>{editingId ? "Edit transaction" : "Add transaction"}</h2>
              </div>
              <button
                onClick={() => setShowForm(false)}
                aria-label="Close"
                disabled={saving}
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSaveTransaction}>
              <div className="finance-type-switch">
                <button
                  type="button"
                  className={form.type === "Expense" ? "selected expense" : ""}
                  onClick={() =>
                    setForm((current) => ({ ...current, type: "Expense" }))
                  }
                >
                  <TrendingDown size={16} />
                  Expense
                </button>
                <button
                  type="button"
                  className={form.type === "Income" ? "selected income" : ""}
                  onClick={() =>
                    setForm((current) => ({ ...current, type: "Income" }))
                  }
                >
                  <TrendingUp size={16} />
                  Income
                </button>
              </div>

              <label>
                Description
                <input
                  value={form.title}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      title: event.target.value,
                    }))
                  }
                  placeholder="e.g. Grocery shopping"
                  required
                />
              </label>

              <label>
                Amount (₹)
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.amount}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      amount: event.target.value,
                    }))
                  }
                  placeholder="Enter amount"
                  required
                />
              </label>

              <div className="finance-form-row">
                <label>
                  Category
                  <div className="finance-select-wrap">
                    <select
                      value={form.category}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          category: event.target.value,
                        }))
                      }
                    >
                      {categories.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={15} />
                  </div>
                </label>

                <label>
                  Date
                  <input
                    type="date"
                    value={form.date}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        date: event.target.value,
                      }))
                    }
                    required
                  />
                </label>
              </div>

              {error && (
                <div className="finance-no-data">{error}</div>
              )}

              <div className="finance-form-actions">
                <button
                  type="button"
                  className="finance-cancel"
                  onClick={() => setShowForm(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="finance-submit"
                  disabled={saving}
                >
                  {saving ? (
                    "Saving..."
                  ) : (
                    <>
                      <Plus size={16} />
                      {editingId ? "Update transaction" : "Save transaction"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
