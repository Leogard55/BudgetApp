// snapshots.js — list of saved monthly snapshots, expandable details, delete
(function (global) {
  'use strict';

  const $ = (sel) => document.querySelector(sel);

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  }

  const expanded = new Set();

  function render() {
    const { snapshots } = Storage.getState();
    const wrap = $('#snap-list');
    if (!snapshots.length) {
      wrap.innerHTML = '<div class="text-sm text-slate-500">No snapshots yet. Save one from the Setup tab.</div>';
      return;
    }
    const sorted = snapshots.slice().sort((a, b) => b.month.localeCompare(a.month));
    wrap.innerHTML = sorted.map(s => {
      const total = Storage.totalExpenses(s.expenses);
      const leftover = s.income - total;
      const isOpen = expanded.has(s.id);
      const leftoverColor = leftover >= 0 ? 'text-emerald-600' : 'text-rose-600';
      return `
        <div class="border border-slate-200 rounded-lg">
          <div class="flex items-center gap-3 p-3 flex-wrap cursor-pointer" data-toggle="${s.id}">
            <span class="font-medium">${escapeHtml(Storage.formatMonth(s.month))}</span>
            <span class="text-xs text-slate-500">
              ${Storage.formatCurrency(s.income)} − ${Storage.formatCurrency(total)} =
              <span class="${leftoverColor} font-semibold">${Storage.formatCurrency(leftover)}</span>
            </span>
            <div class="ml-auto flex items-center gap-2">
              <span class="text-xs text-slate-400">${isOpen ? '▴' : '▾'}</span>
              <button class="row-action" data-del-snap="${s.id}" title="Delete snapshot">Delete</button>
            </div>
          </div>
          ${isOpen ? `
            <div class="border-t border-slate-200 p-3 bg-slate-50">
              <div class="text-xs text-slate-500 mb-2">Saved ${new Date(s.savedAt).toLocaleString()}</div>
              <div class="text-sm mb-2"><span class="text-slate-500">Income:</span> <span class="font-medium">${Storage.formatCurrency(s.income)}</span></div>
              ${s.expenses.length ? `
                <table class="w-full text-sm">
                  <tbody>
                    ${s.expenses.map(e => `
                      <tr class="border-b border-slate-200 last:border-0">
                        <td class="py-1.5">${escapeHtml(e.name) || '<span class="text-slate-400 italic">unnamed</span>'}</td>
                        <td class="py-1.5 text-right">${Storage.formatCurrency(e.amount)}</td>
                      </tr>
                    `).join('')}
                    <tr class="font-semibold">
                      <td class="pt-2">Total expenses</td>
                      <td class="pt-2 text-right text-rose-600">${Storage.formatCurrency(total)}</td>
                    </tr>
                    <tr class="font-semibold">
                      <td class="pt-1">Leftover</td>
                      <td class="pt-1 text-right ${leftoverColor}">${Storage.formatCurrency(leftover)}</td>
                    </tr>
                  </tbody>
                </table>
              ` : '<div class="text-xs text-slate-500">No expenses recorded for this snapshot.</div>'}
            </div>
          ` : ''}
        </div>
      `;
    }).join('');
  }

  function init() {
    render();
    $('#snap-list').addEventListener('click', (e) => {
      const delId = e.target.dataset.delSnap;
      const toggleEl = e.target.closest('[data-toggle]');
      if (delId) {
        e.stopPropagation();
        const snap = Storage.getState().snapshots.find(s => s.id === delId);
        const human = snap ? Storage.formatMonth(snap.month) : 'this snapshot';
        if (confirm(`Delete the snapshot for ${human}?`)) {
          Storage.deleteSnapshot(delId);
          expanded.delete(delId);
          render();
          App.toast('Snapshot deleted');
        }
        return;
      }
      if (toggleEl) {
        const id = toggleEl.dataset.toggle;
        if (expanded.has(id)) expanded.delete(id);
        else expanded.add(id);
        render();
      }
    });
  }

  global.Snapshots = { init, render };
})(window);
