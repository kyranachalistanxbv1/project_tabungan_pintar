"use strict";

/* =====================================
   ÉLÉGANCE SAVINGS
   PERSONAL FINANCE MANAGEMENT
   Currency: Indonesian Rupiah (IDR)
===================================== */

const STORAGE_KEY = "elegance_savings_transactions_v1";
const GOAL_KEY = "elegance_savings_goal_v1";

/* ELEMENTS */

const form = document.getElementById("transactionForm");
const typeInput = document.getElementById("type");
const amountInput = document.getElementById("amount");
const descriptionInput = document.getElementById("description");
const dateInput = document.getElementById("date");

const balanceElement = document.getElementById("balance");
const incomeElement = document.getElementById("income");
const expenseElement = document.getElementById("expense");
const savingsElement = document.getElementById("savings");

const historyElement = document.getElementById("history");
const filterInput = document.getElementById("filterType");

const goalInput = document.getElementById("goalInput");
const saveGoalButton = document.getElementById("saveGoal");
const progressText = document.getElementById("progressText");
const progressBar = document.getElementById("progressBar");
const goalCaption = document.getElementById("goalCaption");

const toastElement = document.getElementById("toast");

/* DATA */

function loadTransactions() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "[]"
    );

    if (!Array.isArray(saved)) return [];

    return saved.filter(item =>
      item &&
      typeof item.id === "string" &&
      ["income", "expense", "saving"].includes(item.type) &&
      Number.isSafeInteger(item.amount) &&
      item.amount > 0 &&
      typeof item.description === "string" &&
      typeof item.date === "string"
    );
  } catch (error) {
    console.error("Gagal membaca transaksi:", error);
    return [];
  }
}

let transactions = loadTransactions();

function loadGoal() {
  const saved = Number(localStorage.getItem(GOAL_KEY));

  return Number.isSafeInteger(saved) && saved > 0
    ? saved
    : 1000000;
}

let savingGoal = loadGoal();

/* FORMAT RUPIAH */

function formatRupiah(number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(number);
}

/* FORMAT TANGGAL */

function formatDate(dateString) {
  const parts = dateString.split("-");

  if (parts.length !== 3) return dateString;

  const date = new Date(
    Number(parts[0]),
    Number(parts[1]) - 1,
    Number(parts[2])
  );

  if (Number.isNaN(date.getTime())) return dateString;

  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

/* TANGGAL HARI INI */

function getToday() {
  const date = new Date();

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

document.getElementById("today").textContent =
  new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });

dateInput.value = getToday();
dateInput.max = getToday();

/* SAVE DATA */

function saveTransactions() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(transactions)
    );
    return true;
  } catch (error) {
    console.error("Gagal menyimpan data:", error);
    showToast("Penyimpanan gagal. Periksa ruang browser.");
    return false;
  }
}

function saveGoal() {
  try {
    localStorage.setItem(GOAL_KEY, String(savingGoal));
    return true;
  } catch (error) {
    console.error("Gagal menyimpan target:", error);
    showToast("Target gagal disimpan.");
    return false;
  }
}

/* NOTIFICATION */

let toastTimer;

function showToast(message) {
  toastElement.textContent = message;
  toastElement.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toastElement.classList.remove("show");
  }, 2600);
}

/* CALCULATE TOTAL */

function calculateTotals() {
  let income = 0;
  let expense = 0;
  let savings = 0;

  transactions.forEach(item => {
    if (item.type === "income") {
      income += item.amount;
    }

    if (item.type === "expense") {
      expense += item.amount;
    }

    if (item.type === "saving") {
      savings += item.amount;
    }
  });

  // Saldo adalah pemasukan dikurangi pengeluaran.
  // Tabungan merupakan bagian dari uang yang dimiliki,
  // sehingga tidak dikurangi lagi dari saldo keseluruhan.

  const balance = income - expense;

  return {
    income,
    expense,
    savings,
    balance
  };
}

/* UPDATE DASHBOARD */

function updateDashboard() {
  const totals = calculateTotals();

  balanceElement.textContent = formatRupiah(totals.balance);
  incomeElement.textContent = formatRupiah(totals.income);
  expenseElement.textContent = formatRupiah(totals.expense);
  savingsElement.textContent = formatRupiah(totals.savings);

  updateGoal(totals.savings);
  renderHistory();
}

/* TARGET TABUNGAN */

function updateGoal(totalSavings) {
  const percentage = savingGoal > 0
    ? Math.min((totalSavings / savingGoal) * 100, 100)
    : 0;

  progressText.textContent = `${Math.floor(percentage)}%`;

  progressBar.style.width = `${percentage}%`;

  goalInput.value = savingGoal;

  if (totalSavings >= savingGoal) {
    goalCaption.textContent =
      "Selamat! Target tabunganmu berhasil tercapai. ✧";
  } else {
    const remaining = savingGoal - totalSavings;

    goalCaption.textContent =
      `Sudah terkumpul ${formatRupiah(totalSavings)}. ` +
      `Tinggal ${formatRupiah(remaining)} lagi menuju impianmu.`;
  }
}

saveGoalButton.addEventListener("click", () => {
  const newGoal = Number(goalInput.value);

  if (!Number.isSafeInteger(newGoal) || newGoal <= 0) {
    showToast("Masukkan target tabungan yang valid.");
    return;
  }

  savingGoal = newGoal;

  if (saveGoal()) {
    updateDashboard();
    showToast("Target tabungan berhasil diperbarui!");
  }
});

/* ADD TRANSACTION */

form.addEventListener("submit", event => {
  event.preventDefault();

  const type = typeInput.value;
  const amount = Number(amountInput.value);
  const description = descriptionInput.value.trim();
  const date = dateInput.value;

  if (!["income", "expense", "saving"].includes(type)) {
    showToast("Jenis transaksi tidak valid.");
    return;
  }

  if (
    !Number.isSafeInteger(amount) ||
    amount <= 0
  ) {
    showToast("Masukkan nominal Rupiah yang valid.");
    return;
  }

  if (!description) {
    showToast("Keterangan transaksi belum diisi.");
    return;
  }

  if (!date || date > getToday()) {
    showToast("Tanggal transaksi tidak valid.");
    return;
  }

  const transaction = {
    id: (
      Date.now().toString(36) +
      Math.random().toString(36).slice(2, 10)
    ),
    type,
    amount,
    description,
    date
  };

  transactions.push(transaction);

  if (!saveTransactions()) {
    transactions.pop();
    return;
  }

  form.reset();

  dateInput.value = getToday();

  updateDashboard();

  showToast("Transaksi berhasil disimpan! ✧");

  document.getElementById("add-transaction").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
});

/* TRANSACTION INFORMATION */

function getTransactionInfo(type) {
  const information = {
    income: {
      icon: "↗",
      label: "Pemasukan",
      sign: "+"
    },

    expense: {
      icon: "↘",
      label: "Pengeluaran",
      sign: "-"
    },

    saving: {
      icon: "♡",
      label: "Menabung",
      sign: "+"
    }
  };

  return information[type];
}

/* RENDER HISTORY */

function renderHistory() {
  const filter = filterInput.value;

  let displayed = [...transactions];

  if (filter !== "all") {
    displayed = displayed.filter(
      item => item.type === filter
    );
  }

  displayed.sort((a, b) => {
    return b.date.localeCompare(a.date) ||
      b.id.localeCompare(a.id);
  });

  if (displayed.length === 0) {
    historyElement.innerHTML = `
      <div class="empty-state">
        <span>✧</span>
        <p>Belum ada transaksi.</p>
        <small>Catatan keuanganmu akan muncul di sini.</small>
      </div>
    `;

    return;
  }

  historyElement.innerHTML = displayed.map(item => {
    const info = getTransactionInfo(item.type);

    const colorClass = `${item.type}-color`;

    return `
      <article class="history-item">

        <div class="history-left">

          <div class="history-icon">
            ${info.icon}
          </div>

          <div class="history-details">
            <div class="history-name">
              ${escapeHTML(item.description)}
            </div>

            <div class="history-date">
              ${info.label} · ${formatDate(item.date)}
            </div>
          </div>

        </div>

        <div class="history-right">

          <div class="history-amount ${colorClass}">
            ${info.sign} ${formatRupiah(item.amount)}
          </div>

          <button
            type="button"
            class="delete-button"
            data-delete="${escapeHTML(item.id)}"
            aria-label="Hapus transaksi"
          >
            Hapus
          </button>

        </div>

      </article>
    `;
  }).join("");
}

/* SAFE TEXT */

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };

    return entities[character];
  });
}

/* FILTER */

filterInput.addEventListener("change", () => {
  renderHistory();
});

/* DELETE TRANSACTION */

historyElement.addEventListener("click", event => {
  const button = event.target.closest("[data-delete]");

  if (!button) return;

  const id = button.dataset.delete;

  const selected = transactions.find(
    item => item.id === id
  );

  if (!selected) return;

  const confirmed = confirm(
    `Hapus transaksi "${selected.description}"?`
  );

  if (!confirmed) return;

  const previous = transactions;

  transactions = transactions.filter(
    item => item.id !== id
  );

  if (!saveTransactions()) {
    transactions = previous;
    return;
  }

  updateDashboard();

  showToast("Transaksi berhasil dihapus.");
});

/* INITIALIZE */

updateDashboard();

console.log("ÉLÉGANCE SAVINGS berhasil dijalankan.");
console.log("Currency: Indonesian Rupiah (IDR)");