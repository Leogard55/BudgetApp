// categories.js — category CRUD UI + per-category month totals + budget progress
(function (global) {
  'use strict';

  const $ = (sel) => document.querySelector(sel);

  function currentMonthKey(d) {
    const date = d || new Date();
    return date.toISOString().slice(0, 7); // YYYY-MM
  }

  function spentInMonth(categoryId, monthKey) {
    const { transactions } = Storage.getState();
    return transactions
      .filter(t => t.type === 'expense' && t.categoryId === categoryId && t.date.startsWith(monthKey))
      .reduce((sum, t) => sum + t.amount, 0);
  }

  function progressClass(pct) {
    if (pct >= 100) return 'over';
    if (pct >= 75) return 'warn';
    return 'ok';
  }

  function renderForm(editing) {
    $('#cat-id').value = editing ? editing.id : '';
    $('#cat-name').value = editing ? editing.name : '';
    $('#cat-budget').value = editing && editing.monthlyBudget != null ? editing.monthlyBudget : '';
    $('#cat-color').value = editing ? editing.color : '#3b82f6';
    $('#cat-form-title').textContent = editing ? 'Edit category' : 'Add category';
    $('#cat-submit').textContent = editing ? 'Save' : 'Add';
    $('#cat-cancel').classList.toggle('hidden', !editing);
  }

  function renderList() {
    const { categories } = Storage.getState();
    const list = $('#cat-list');
    if (!categories.length) {
      list.innerHTML = '<div class="text-sm text-slate-500">No categories yet.</div>';
      return;
    }
    const month = currentMonthKey();
    list.innerHTML = categories.map(cat => {
      const spent = spentInMonth(cat.id, month);
      const hasBudget = cat.monthlyBudget != null && cat.monthlyBudget > 0;
      const pct = hasBudget ? Math.min(999, (spent / cat.monthlyBudget) * 100) : 0;
      const cls = progressClass(pct);
      const widthPct = Math.min(100, pct);
      return `
        <div class="border border-slate-200 rounded-lg p-3">
          <div class="flex items-center gap-3 flex-wrap">
            <span class="cat-swatch" style="background:${cat.color}"></span>
            <span class="font-medium">${escapeHtml(cat.name)}</span>
            <span class="text-xs text-slate-500">
              Spent ${Storage.formatCurrency(spent)}${hasBudget ? ' of ' + Storage.formatCurrency(cat.monthlyBudget) : ''}
            </span>
            <div class="ml-auto flex gap-1">
              <button class="row-action" data-cat-edit="${cat.id}">Edit</button>
              <button class="row-action" data-cat-del="${cat.id}">Delete</button>
            </div>
          </div>
          ${hasBudget ? `
            <div class="progress-track mt-3">
              <div class="progress-fill ${cls}" style="width:${widthPct}%"></div>
            </div>
            <div class="text-xs text-slate-500 mt-1">${pct.toFixed(0)}%${pct >= 100 ? ' — over budget' : ''}</div>
          ` : ''}
        </div>
      `;
    }).join('');
  }

  function renderDashboardBudgets() {
    const { categories } = Storage.getState();
    const wrap = $('#dash-budgets');
    const withBudgets = categories.filter(c => c.monthlyBudget != null && c.monthlyBudget > 0);
    if (!withBudgets.length) {
      wrap.innerHTML = '<div class="text-sm text-slate-500">No categories with budgets set yet.</div>';
      return;
    }
    const month = currentMonthKey();
    wrap.innerHTML = withBudgets.map(cat => {
      const spent = spentInMonth(cat.id, month);
      const pct = Math.min(999, (spent / cat.monthlyBudget) * 100);
      const cls = progressClass(pct);
      const widthPct = Math.min(100, pct);
      return `
        <div>
          <div class="flex items-center text-sm mb-1">
            <span class="cat-swatch" style="background:${cat.color}"></span>
            <span class="font-medium">${escapeHtml(cat.name)}</span>
            <span class="ml-auto text-xs text-slate-500">
              ${Storage.formatCurrency(spent)} / ${Storage.formatCurrency(cat.monthlyBudget)}
              <span class="ml-1 ${pct >= 100 ? 'text-rose-600 font-semibold' : ''}">${pct.toFixed(0)}%</span>
            </span>
          </div>
          <div class="progress-track">
            <div class="progress-fill ${cls}" style="width:${widthPct}%"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  function populateCategoryDropdowns() {
    const { categories } = Storage.getState();
    const txSel = $('#tx-category');
    const filterSel = $('#tx-filter-category');
    const txCurrent = txSel.value;
    const filterCurrent = filterSel.value;
    const opts = categories.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
    txSel.innerHTML = '<option value="">— none —</option>' + opts;
    filterSel.innerHTML = '<option value="">All</option>' + opts;
    if (txCurrent) txSel.value = txCurrent;
    if (filterCurrent) filterSel.value = filterCurrent;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  }

  function init() {
    renderList();
    renderDashboardBudgets();
    populateCategoryDropdowns();

    $('#cat-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = $('#cat-id').value;
      const data = {
        name: $('#cat-name').value,
        color: $('#cat-color').value,
        monthlyBudget: $('#cat-budget').value
      };
      if (!data.name.trim()) return;
      if (id) Storage.updateCategory(id, data);
      else Storage.addCategory(data);
      renderForm(null);
      App.refreshAll();
      App.toast(id ? 'Category updated' : 'Category added');
    });

    $('#cat-cancel').addEventListener('click', () => renderForm(null));

    $('#cat-list').addEventListener('click', (e) => {
      const editId = e.target.dataset.catEdit;
      const delId = e.target.dataset.catDel;
      if (editId) {
        const cat = Storage.getState().categories.find(c => c.id === editId);
        if (cat) {
          renderForm(cat);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      } else if (delId) {
        if (confirm('Delete this category? Transactions will be kept but uncategorized.')) {
          Storage.deleteCategory(delId);
          App.refreshAll();
          App.toast('Category deleted');
        }
      }
    });
  }

  global.Categories = {
    init, renderList, renderDashboardBudgets, populateCategoryDropdowns,
    spentInMonth, currentMonthKey, escapeHtml
  };
})(window);
