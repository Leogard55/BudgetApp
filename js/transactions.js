// transactions.js — transaction CRUD UI + list with filters + dashboard stats
(function (global) {
  'use strict';

  const $ = (sel) => document.querySelector(sel);
  const escapeHtml = Categories.escapeHtml;

  function todayIso() {
    return new Date().toISOString().slice(0, 10);
  }

  function categoryName(id) {
    if (!id) return '<span class="text-slate-400 italic">uncategorized</span>';
    const c = Storage.getState().categories.find(c => c.id === id);
    if (!c) return '<span class="text-slate-400 italic">unknown</span>';
    return `<span class="cat-swatch" style="background:${c.color}"></span>${escapeHtml(c.name)}`;
  }

  function renderForm(editing) {
    $('#tx-id').value = editing ? editing.id : '';
    $('#tx-type').value = editing ? editing.type : 'expense';
    $('#tx-amount').value = editing ? editing.amount : '';
    $('#tx-category').value = editing ? (editing.categoryId || '') : '';
    $('#tx-date').value = editing ? editing.date : todayIso();
    $('#tx-note').value = editing ? editing.note : '';
    $('#tx-form-title').textContent = editing ? 'Edit transaction' : 'Add transaction';
    $('#tx-submit').textContent = editing ? 'Save' : 'Add';
    $('#tx-cancel').classList.toggle('hidden', !editing);
  }

  function getFiltered() {
    const { transactions } = Storage.getState();
    const month = $('#tx-filter-month').value;
    const cat = $('#tx-filter-category').value;
    return transactions
      .filter(t => !month || t.date.startsWith(month))
      .filter(t => !cat || t.categoryId === cat)
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  }

  function renderList() {
    const rows = getFiltered();
    const tbody = $('#tx-tbody');
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="py-6 text-center text-slate-500">No transactions match.</td></tr>';
      return;
    }
    tbody.innerHTML = rows.map(t => `
      <tr class="tx-row">
        <td>${t.date}</td>
        <td>
          <span class="text-xs px-2 py-0.5 rounded-full ${t.type === 'income' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}">
            ${t.type}
          </span>
        </td>
        <td>${categoryName(t.categoryId)}</td>
        <td class="text-slate-600">${escapeHtml(t.note || '')}</td>
        <td class="text-right ${t.type === 'income' ? 'amt-income' : 'amt-expense'}">
          ${t.type === 'income' ? '+' : '−'}${Storage.formatCurrency(t.amount)}
        </td>
        <td class="text-right whitespace-nowrap">
          <button class="row-action" data-tx-edit="${t.id}">Edit</button>
          <button class="row-action" data-tx-del="${t.id}">Delete</button>
        </td>
      </tr>
    `).join('');
  }

  function renderDashboardStats() {
    const month = Categories.currentMonthKey();
    const { transactions } = Storage.getState();
    const inMonth = transactions.filter(t => t.date.startsWith(month));
    const income = inMonth.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = inMonth.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const net = income - expense;
    $('#stat-income').textContent = Storage.formatCurrency(income);
    $('#stat-expense').textContent = Storage.formatCurrency(expense);
    const netEl = $('#stat-net');
    netEl.textContent = Storage.formatCurrency(net);
    netEl.className = 'text-2xl font-semibold mt-1 ' + (net >= 0 ? 'text-emerald-600' : 'text-rose-600');
  }

  function init() {
    if (!$('#tx-date').value) $('#tx-date').value = todayIso();
    if (!$('#tx-filter-month').value) $('#tx-filter-month').value = Categories.currentMonthKey();

    renderList();
    renderDashboardStats();

    $('#tx-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = $('#tx-id').value;
      const data = {
        type: $('#tx-type').value,
        amount: $('#tx-amount').value,
        categoryId: $('#tx-category').value,
        date: $('#tx-date').value,
        note: $('#tx-note').value
      };
      if (!data.amount || Number(data.amount) <= 0) return;
      if (id) Storage.updateTransaction(id, data);
      else Storage.addTransaction(data);
      renderForm(null);
      App.refreshAll();
      App.toast(id ? 'Transaction updated' : 'Transaction added');
    });

    $('#tx-cancel').addEventListener('click', () => renderForm(null));

    $('#tx-tbody').addEventListener('click', (e) => {
      const editId = e.target.dataset.txEdit;
      const delId = e.target.dataset.txDel;
      if (editId) {
        const tx = Storage.getState().transactions.find(t => t.id === editId);
        if (tx) {
          renderForm(tx);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      } else if (delId) {
        if (confirm('Delete this transaction?')) {
          Storage.deleteTransaction(delId);
          App.refreshAll();
          App.toast('Transaction deleted');
        }
      }
    });

    $('#tx-filter-month').addEventListener('change', renderList);
    $('#tx-filter-category').addEventListener('change', renderList);
    $('#tx-filter-clear').addEventListener('click', () => {
      $('#tx-filter-month').value = '';
      $('#tx-filter-category').value = '';
      renderList();
    });
  }

  global.Transactions = { init, renderList, renderDashboardStats };
})(window);
