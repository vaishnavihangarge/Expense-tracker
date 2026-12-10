const $ = id => document.getElementById(id);
const KEY = "transactions";

let transactions = load();
let editId = null;

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; }
  catch { return []; }
}

function save() {
  localStorage.setItem(KEY, JSON.stringify(transactions));
}

const money = n => (n < 0 ? "-₹" : "₹") +
  Math.abs(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const total = type => transactions
  .filter(t => t.type === type)
  .reduce((sum, t) => sum + t.amount, 0);

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function render() {
  const income = total("income"), expense = total("expense");
  $("income").textContent = money(income);
  $("expense").textContent = money(expense);
  $("balance").textContent = money(income - expense);
  renderList();
  renderChart(expense);
}

function renderList() {
  const filter = $("filter").value;
  const shown = transactions
    .filter(t => filter === "All" || t.category === filter)
    .sort((a, b) => b.date.localeCompare(a.date));

  $("list").replaceChildren(...shown.map(t => {
    const li = el("li");
    const info = el("div", "", "info");
    info.append(el("div", t.desc), el("small", `${t.category} • ${t.date}`));
    const sign = t.type === "income" ? "+" : "-";
    const amount = el("strong", sign + money(t.amount), t.type === "income" ? "plus" : "minus");
    const edit = el("button", "Edit");
    edit.onclick = () => startEdit(t);
    const del = el("button", "✕", "del");
    del.onclick = () => remove(t.id);
    li.append(info, amount, edit, del);
    return li;
  }));

  if (!shown.length) $("list").append(el("li", "No transactions yet."));
}

function renderChart(expense) {
  const totals = {};
  transactions.filter(t => t.type === "expense")
    .forEach(t => totals[t.category] = (totals[t.category] || 0) + t.amount);

  $("chart").replaceChildren(...Object.entries(totals)
    .sort((a, b) => b[1] - a[1])
    .map(([category, sum]) => {
      const row = el("div", `${category}: ${money(sum)}`, "bar-row");
      const bar = el("div", "", "bar");
      bar.style.width = (sum / expense * 100) + "%";
      row.append(bar);
      return row;
    }));

  if (!expense) $("chart").textContent = "No expenses yet.";
}

function resetForm() {
  editId = null;
  $("form").reset();
  const now = new Date();
  $("date").value = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  $("form-title").textContent = "Add transaction";
  $("submit").textContent = "Add";
}

function startEdit(t) {
  editId = t.id;
  ["desc", "amount", "type", "category", "date"].forEach(k => $(k).value = t[k]);
  $("form-title").textContent = "Edit transaction";
  $("submit").textContent = "Save";
  $("form").scrollIntoView({ behavior: "smooth" });
}

function remove(id) {
  if (!confirm("Delete this transaction?")) return;
  transactions = transactions.filter(t => t.id !== id);
  if (editId === id) resetForm();
  save();
  render();
}

$("form").addEventListener("submit", e => {
  e.preventDefault();
  const entry = {
    id: editId ?? Date.now(),
    desc: $("desc").value.trim(),
    amount: Number($("amount").value),
    type: $("type").value,
    category: $("category").value,
    date: $("date").value
  };
  if (!entry.desc || !(entry.amount > 0)) return;
  transactions = editId === null
    ? [...transactions, entry]
    : transactions.map(t => t.id === editId ? entry : t);
  save();
  resetForm();
  render();
});

[...$("category").options].forEach(o => $("filter").add(new Option(o.value)));
$("filter").addEventListener("change", renderList);

resetForm();
render();
