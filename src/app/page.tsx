
"use client";

import ReportExport from "@/components/ReportExport";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase";
import type { Expense } from "@/lib/types";
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis
} from "recharts";
import {
  Bird, CalendarDays, ChartNoAxesCombined, CirclePlus, IndianRupee, LogOut,
  Pencil, Search, Trash2, Wallet, X
} from "lucide-react";

const FAMILY_ID = process.env.NEXT_PUBLIC_FAMILY_ID || "11111111-1111-4111-8111-111111111111";

const DEFAULT_CATEGORIES = [
  "Chicks / Birds", "Feed", "Medicine & Vaccines", "Veterinary",
  "Labour", "Electricity", "Water", "Litter / Bedding",
  "Equipment", "Repairs & Maintenance", "Transport",
  "Rent / Land", "Packaging", "Cleaning & Disinfection",
  "Other", "Raathi Bandalu", "Road Preparation"
];

const METHODS = ["Cash", "UPI", "GPay", "PhonePe", "Bank Transfer", "Card", "Other"];

const COLORS = [
  "#e9b83e", "#e78c45", "#8fae72", "#79a7a0",
  "#c58c9b", "#9c8ac7", "#d2a66b", "#7e9ab7"
];

const money = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(n || 0);

const today = new Date().toISOString().slice(0, 10);

type FormData = {
  expense_date: string;
  batch_shed: string;
  category: string;
  description: string;
  quantity: string;
  unit: string;
  amount: string;
  paid_to: string;
  payment_method: string;
};

const blank: FormData = {
  expense_date: today,
  batch_shed: "",
  category: "Feed",
  description: "",
  quantity: "",
  unit: "",
  amount: "",
  paid_to: "",
  payment_method: "Cash"
};

export default function Home() {
  const supabase = useMemo(() => createClient(), []);

  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [form, setForm] = useState<FormData>(blank);
  const [editing, setEditing] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [month, setMonth] = useState("all");
  const [selectedYear, setSelectedYear] = useState(
    new Date().getFullYear()
  );
  const [search, setSearch] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accessCode, setAccessCode] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    return () => subscription.unsubscribe();
  }, [supabase]);

  useEffect(() => {
    if (session) loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  async function loadData() {
    setLoading(true);
    setError("");

    const [expenseRes, catRes] = await Promise.all([
      supabase
        .from("expenses")
        .select("*")
        .order("expense_date", { ascending: false })
        .order("created_at", { ascending: false }),

      supabase
        .from("categories")
        .select("name")
        .eq("family_id", FAMILY_ID)
        .order("name")
    ]);

    if (expenseRes.error) {
      setError(expenseRes.error.message);
    } else {
      setExpenses((expenseRes.data || []) as Expense[]);
    }

    if (catRes.data?.length) {
      setCategories(catRes.data.map((x: any) => x.name));
    }

    setLoading(false);
  }

  async function submitAuth(e: React.FormEvent) {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError("");

    try {
      if (authMode === "signup") {
        const response = await fetch("/api/family-signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email,
            password,
            accessCode,
            displayName
          })
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "Could not create account");
        }

        setAuthMode("login");
        setAuthError("Account created. Sign in with your email and password.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password
        });

        if (error) throw error;
      }
    } catch (err: any) {
      setAuthError(err.message || "Authentication failed");
    } finally {
      setAuthBusy(false);
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
    setExpenses([]);
  }

  function openNew() {
    setEditing(null);
    setForm({ ...blank, expense_date: today });
    setError("");
    setShowForm(true);
  }

  function openEdit(item: Expense) {
    setEditing(item.id);

    setForm({
      expense_date: item.expense_date,
      batch_shed: item.batch_shed || "",
      category: item.category,
      description: item.description || "",
      quantity: item.quantity?.toString() || "",
      unit: item.unit || "",
      amount: item.amount.toString(),
      paid_to: item.paid_to || "",
      payment_method: item.payment_method || "Cash"
    });

    setError("");
    setShowForm(true);
  }

  async function saveExpense(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");

    const amount = Number(form.amount);

    if (
      !form.expense_date ||
      !form.category ||
      !Number.isFinite(amount) ||
      amount < 0
    ) {
      setError("Please enter a date, category and valid amount.");
      setSaving(false);
      return;
    }

    const payload = {
      family_id: FAMILY_ID,
      expense_date: form.expense_date,
      batch_shed: form.batch_shed || null,
      category: form.category,
      description: form.description || null,
      quantity: form.quantity ? Number(form.quantity) : null,
      unit: form.unit || null,
      amount,
      paid_to: form.paid_to || null,
      payment_method: form.payment_method || null,
      ...(editing ? {} : { created_by: session.user.id })
    };

    const query = editing
      ? supabase.from("expenses").update(payload).eq("id", editing)
      : supabase.from("expenses").insert(payload);

    const { error: saveError } = await query;

    if (saveError) {
      setError(saveError.message);
    } else {
      setShowForm(false);
      setForm(blank);
      setEditing(null);
      await loadData();
    }

    setSaving(false);
  }

  async function deleteExpense(id: string) {
    if (!window.confirm("Delete this expense permanently?")) return;

    const { error } = await supabase
      .from("expenses")
      .delete()
      .eq("id", id);

    if (error) {
      setError(error.message);
    } else {
      await loadData();
    }
  }

  const filtered = useMemo(
    () =>
      expenses.filter((x) => {
        const matchMonth =
          month === "all" || x.expense_date.slice(0, 7) === month;

        const term = search.toLowerCase();

        const matchSearch =
          !term ||
          [
            x.category,
            x.description,
            x.paid_to,
            x.payment_method,
            x.batch_shed
          ].some((v) => (v || "").toLowerCase().includes(term));

        return matchMonth && matchSearch;
      }),
    [expenses, month, search]
  );

  const total = filtered.reduce((s, x) => s + Number(x.amount), 0);
  const average = filtered.length ? total / filtered.length : 0;

 const availableYears = useMemo(() => {
  const years = expenses.map(e =>
    Number(e.expense_date.slice(0, 4))
  );

  return [...new Set([
    new Date().getFullYear(),
    ...years
  ])].sort((a, b) => b - a);
}, [expenses]);

const monthly = useMemo(() => {
  return Array.from({ length: 12 }, (_, i) => {
    const key = `${selectedYear}-${String(i + 1).padStart(2, "0")}`;

    return {
      month: new Date(selectedYear, i, 1).toLocaleString("en-IN", {
        month: "short"
      }),
      total: expenses
        .filter(e => e.expense_date.startsWith(key))
        .reduce((s, e) => s + Number(e.amount), 0)
    };
  });
}, [expenses, selectedYear]);

  const byCategory = useMemo(() => {
    const sums = new Map<string, number>();

    filtered.forEach((e) => {
      sums.set(
        e.category,
        (sums.get(e.category) || 0) + Number(e.amount)
      );
    });

    return [...sums.entries()]
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [filtered]);

  if (loading && !session) {
    return (
      <main className="center-screen">
        <div className="loader">🐥</div>
        <p>Waking up the chicks…</p>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="auth-shell">
        <section className="auth-card">
          <div className="brand-mark">
            <Bird size={34} />
          </div>

          <p className="eyebrow">PRIVATE FAMILY FARM</p>
          <h1>Chickky</h1>
          <p className="muted">
            A little place to keep every farm expense together.
          </p>

          <div className="auth-tabs">
            <button
              className={authMode === "login" ? "active" : ""}
              onClick={() => {
                setAuthMode("login");
                setAuthError("");
              }}
            >
              Sign in
            </button>

            <button
              className={authMode === "signup" ? "active" : ""}
              onClick={() => {
                setAuthMode("signup");
                setAuthError("");
              }}
            >
              Create family account
            </button>
          </div>

          <form onSubmit={submitAuth} className="stack-form">
            {authMode === "signup" && (
              <>
                <label>
                  Your name
                  <input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    required
                    placeholder="Family member name"
                  />
                </label>

                <label>
                  Family access code
                  <input
                    value={accessCode}
                    onChange={(e) => setAccessCode(e.target.value)}
                    required
                    type="password"
                    placeholder="Ask your family admin"
                  />
                </label>
              </>
            )}

            <label>
              Email address
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@example.com"
              />
            </label>

            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                placeholder="At least 8 characters"
              />
            </label>

            {authError && <p className="error">{authError}</p>}

            <button className="primary-btn" disabled={authBusy}>
              {authBusy
                ? "Please wait…"
                : authMode === "login"
                  ? "Sign in to Chickky"
                  : "Create account"}
            </button>
          </form>

          <p className="tiny-note">
            Only family members with the private access code can create an account.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">
            <Bird size={25} />
          </div>

          <div>
            <strong>Chickky</strong>
            <small>Family Poultry Farm</small>
          </div>
        </div>

        <div className="top-actions">
          <span className="user-chip">{session.user.email}</span>

          <button
            className="icon-btn"
            title="Sign out"
            onClick={signOut}
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>

      <section className="welcome-row">
        <div>
          <p className="eyebrow">🐣 FARM OVERVIEW</p>
          <h1>Your farm, at a glance.</h1>
          <p className="muted">
            Every expense, in one happy little place.
          </p>
        </div>

        <div
          className="welcome-actions"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            flexWrap: "wrap"
          }}
        >
          <ReportExport expenses={expenses} />

          <button
            className="primary-btn add-btn"
            onClick={openNew}
          >
            <CirclePlus size={18} /> Add expense
          </button>
        </div>
      </section>

      {error && <div className="alert">{error}</div>}

      <section className="stats-grid">
        <Stat
          title="Total expenses"
          value={money(total)}
          icon={<Wallet />}
          note="For selected records"
        />

        <Stat
          title="Transactions"
          value={filtered.length.toString()}
          icon={<CalendarDays />}
          note="Expense entries"
        />

        <Stat
          title="Average expense"
          value={money(average)}
          icon={<IndianRupee />}
          note="Per transaction"
        />
      </section>

      <section className="filter-row">
        <div className="search-box">
          <Search size={17} />

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search description, category, paid to…"
          />
        </div>

        <label className="month-filter">
          Month

          <input
            type="month"
            value={month === "all" ? "" : month}
            onChange={(e) => setMonth(e.target.value || "all")}
          />
        </label>

        <button
          className="subtle-btn"
          onClick={() => {
            setMonth("all");
            setSearch("");
          }}
        >
          Clear filters
        </button>
      </section>

      <section className="charts-grid">
        <div className="panel chart-panel">
          
<div className="panel-heading">
  <div>
    <h2>
      <ChartNoAxesCombined size={19} />
      Monthly spending
    </h2>
    <p>All expenses grouped by month · {selectedYear}</p>
  </div>

  <select
    value={selectedYear}
    onChange={(e) => setSelectedYear(Number(e.target.value))}
    style={{
      padding: "10px 14px",
      borderRadius: "9px",
      border: "1px solid #e8dfc8",
      background: "#fffdf6",
      color: "#59401f",
      fontWeight: 600,
      cursor: "pointer"
    }}
  >
    {availableYears.map((year) => (
      <option key={year} value={year}>
        {year}
      </option>
    ))}
  </select>
</div>


          <div className="chart-area">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#eee4c8"
                />

                <XAxis
                  dataKey="month"
                  tick={{ fill: "#826b48", fontSize: 12 }}
                />

                <YAxis
                  tickFormatter={(v) => `₹${Number(v) / 1000}k`}
                  tick={{ fill: "#826b48", fontSize: 11 }}
                />

                <Tooltip
                  formatter={(v: any) => money(Number(v))}
                />

                <Bar
                  dataKey="total"
                  name="Expenses"
                  fill="#e9b83e"
                  radius={[7, 7, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <h2>Spending by category</h2>
              <p>Based on current filters</p>
            </div>
          </div>

          <div className="chart-area">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={byCategory}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={58}
                  outerRadius={94}
                  paddingAngle={3}
                >
                  {byCategory.map((x, i) => (
                    <Cell
                      key={x.name}
                      fill={COLORS[i % COLORS.length]}
                    />
                  ))}
                </Pie>

                <Tooltip
                  formatter={(v: any) => money(Number(v))}
                />

                <Legend
                  verticalAlign="bottom"
                  height={40}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      <section className="panel expense-panel">
        <div className="panel-heading table-heading">
          <div>
            <h2>Expense history</h2>
            <p>{filtered.length} records shown</p>
          </div>

          <button
            className="subtle-btn"
            onClick={loadData}
          >
            Refresh
          </button>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Category</th>
                <th>Description</th>
                <th>Paid to</th>
                <th>Payment</th>
                <th>Amount</th>
                <th></th>
              </tr>
            </thead>

            <tbody>
              {filtered.map((item) => (
                <tr key={item.id}>
                  <td>
                    {new Date(
                      item.expense_date + "T00:00:00"
                    ).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric"
                    })}
                  </td>

                  <td>
                    <span className="category-pill">
                      {item.category}
                    </span>
                  </td>

                  <td className="description-cell">
                    {item.description || "—"}

                    {item.batch_shed && (
                      <small>{item.batch_shed}</small>
                    )}
                  </td>

                  <td>{item.paid_to || "—"}</td>
                  <td>{item.payment_method || "—"}</td>

                  <td className="amount-cell">
                    {money(Number(item.amount))}
                  </td>

                  <td>
                    <div className="row-actions">
                      <button
                        className="mini-btn"
                        onClick={() => openEdit(item)}
                        title="Edit"
                      >
                        <Pencil size={15} />
                      </button>

                      <button
                        className="mini-btn danger"
                        onClick={() => deleteExpense(item.id)}
                        title="Delete"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="empty">
                    No expenses found. Add your first farm expense! 🐥
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showForm && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setShowForm(false);
            }
          }}
        >
          <section className="modal">
            <div className="modal-heading">
              <div>
                <p className="eyebrow">FARM RECORD</p>
                <h2>
                  {editing ? "Edit expense" : "Add new expense"}
                </h2>
              </div>

              <button
                className="icon-btn"
                onClick={() => setShowForm(false)}
              >
                <X />
              </button>
            </div>

            <form onSubmit={saveExpense} className="expense-form">
              <label>
                Date
                <input
                  type="date"
                  value={form.expense_date}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      expense_date: e.target.value
                    })
                  }
                  required
                />
              </label>

              <label>
                Category
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      category: e.target.value
                    })
                  }
                >
                  {categories.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>

              <label className="span-2">
                Description
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      description: e.target.value
                    })
                  }
                  placeholder="What was this expense for?"
                />
              </label>

              <label>
                Amount (₹)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.amount}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      amount: e.target.value
                    })
                  }
                  required
                  placeholder="0.00"
                />
              </label>

              <label>
                Batch / Shed
                <input
                  value={form.batch_shed}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      batch_shed: e.target.value
                    })
                  }
                  placeholder="Optional"
                />
              </label>

              <label>
                Quantity
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.quantity}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      quantity: e.target.value
                    })
                  }
                  placeholder="Optional"
                />
              </label>

              <label>
                Unit
                <input
                  value={form.unit}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      unit: e.target.value
                    })
                  }
                  placeholder="kg, bags, birds…"
                />
              </label>

              <label>
                Paid to
                <input
                  value={form.paid_to}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      paid_to: e.target.value
                    })
                  }
                  placeholder="Person / shop"
                />
              </label>

              <label>
                Payment method
                <select
                  value={form.payment_method}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      payment_method: e.target.value
                    })
                  }
                >
                  {METHODS.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </label>

              {error && (
                <p className="error span-2">{error}</p>
              )}

              <div className="form-footer span-2">
                <button
                  type="button"
                  className="subtle-btn"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button
                  className="primary-btn"
                  disabled={saving}
                >
                  {saving
                    ? "Saving…"
                    : editing
                      ? "Save changes"
                      : "Save expense"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      <footer className="footer">
        Made with 💛 for your family farm · Chickky
      </footer>
    </main>
  );
}

function Stat({
  title,
  value,
  icon,
  note
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
  note: string;
}) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{title}</span>
        <span className="stat-icon">{icon}</span>
      </div>

      <strong>{value}</strong>
      <small>{note}</small>
    </div>
  );
}
