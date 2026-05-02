// setup.js — current income + expense list + leftover + save snapshot
(function (global) {
  'use strict';

  const $ = (sel) => document.querySelector(sel);

  function escapeAttr(s) {
    return String(s).replace(/"/g, '&quot;');
  }

  function currentMonthKey() {
    return new Date().toISOString().slice(0, 7);
  }

  function renderIncome() {
    const { current } = Storage.getState();
    const el = $('#income');
    if (document.activeElement !== el) {
      el.value = current.income || '';
    }
  }

  function renderExpenses() {
    const { current } = Storage.getState();
    const list = $('#expenses-list');
    const empty = $('#expenses-empty');
    if (!current.expenses.length) {
      list.innerHTML = '<div class="text-sm text-slate-500" id="expenses-empty">No expenses yet — click "Add expense".</div>';
    } else {
      list.innerHTML = current.expenses.map(e => `
        <div class="grid grid-cols-12 gap-2 items-center" data-row="${e.id}">
          <input type="text" class="input col-span-7" data-field="name" data-id="${e.id}"
                 value="${escapeAttr(e.name)}" placeholder="e.g. Rent" />
          <input type="number" class="input col-span-4" data-field="amount" data-id="${e.id}"
                 step="0.01" min="0" value="${e.amount || ''}" placeholder="0.00" />
          <button type="button" class="row-action col-span-1 justify-self-end" data-del="${e.id}" title="Delete">✕</button>
        </div>
      `).join('');
    }
    renderTotals();
  }

  function renderTotals() {
    const { current } = Storage.getState();
    const total = Storage.totalExpenses(current.expenses);
    const leftover = (current.income || 0) - total;
    $('#total-expenses').textContent = Storage.formatCurrency(total);
    const leftEl = $('#leftover');
    leftEl.textContent = Storage.formatCurrency(leftover);
    leftEl.className = 'text-3xl font-bold ' + (leftover >= 0 ? 'text-emerald-300' : 'text-rose-300');
    $('#leftover-detail').textContent =
      `${Storage.formatCurrency(current.income || 0)} income − ${Storage.formatCurrency(total)} expenses`;
  }

  function render() {
    renderIncome();
    renderExpenses();
  }

  function init() {
    if (!$('#snap-month').value) $('#snap-month').value = currentMonthKey();
    render();

    // Income — live save on input
    $('#income').addEventListener('input', (e) => {
      Storage.setIncome(e.target.value);
      renderTotals();
    });

    // Add expense
    $('#add-expense').addEventListener('click', () => {
      Storage.addExpense('', 0);
      renderExpenses();
      // Focus the name field of the row we just added
      const rows = document.querySelectorAll('#expenses-list [data-field="name"]');
      const last = rows[rows.length - 1];
      if (last) last.focus();
    });

    // Edit / delete expenses (event delegation)
    $('#expenses-list').addEventListener('input', (e) => {
      const id = e.target.dataset.id;
      const field = e.target.dataset.field;
      if (!id || !field) return;
      Storage.updateExpense(id, { [field]: e.target.value });
      renderTotals();
    });

    $('#expenses-list').addEventListener('click', (e) => {
      const id = e.target.dataset.del;
      if (!id) return;
      Storage.deleteExpense(id);
      renderExpenses();
    });

    // Save snapshot
    $('#snap-save').addEventListener('click', () => {
      const month = $('#snap-month').value;
      if (!month) {
        App.toast('Pick a month first');
        return;
      }
      const result = Storage.saveSnapshot(month, { overwrite: false });
      if (result.existing) {
        const human = Storage.formatMonth(month);
        if (!confirm(`A snapshot for ${human} already exists. Overwrite it with the current values?`)) return;
        Storage.saveSnapshot(month, { overwrite: true });
        App.toast(`Snapshot for ${human} overwritten`);
      } else {
        App.toast(`Snapshot saved for ${Storage.formatMonth(month)}`);
      }
      Snapshots.render();
    });
  }

  global.Setup = { init, render, renderTotals };
})(window);
