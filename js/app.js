// app.js — bootstrap, hash routing, settings wiring, refresh orchestration
(function (global) {
  'use strict';

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const VIEWS = ['dashboard', 'transactions', 'categories', 'settings'];

  function showView(name) {
    if (!VIEWS.includes(name)) name = 'dashboard';
    $$('[data-view]').forEach(el => {
      el.classList.toggle('hidden', el.id !== 'view-' + name);
    });
    $$('[data-nav]').forEach(a => {
      a.classList.toggle('active', a.getAttribute('href') === '#' + name);
    });
    if (name === 'dashboard') {
      // Charts need to render after their canvas becomes visible
      // (Chart.js measures container size on init).
      requestAnimationFrame(() => Charts.renderAll());
    }
  }

  function handleHash() {
    const name = (location.hash || '#dashboard').slice(1);
    showView(name);
  }

  let toastTimer = null;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2200);
  }

  function refreshAll() {
    Categories.populateCategoryDropdowns();
    Categories.renderList();
    Categories.renderDashboardBudgets();
    Transactions.renderList();
    Transactions.renderDashboardStats();
    if (!$('#view-dashboard').classList.contains('hidden')) {
      Charts.renderAll();
    }
  }

  function initSettings() {
    const state = Storage.getState();
    $('#set-currency').value = state.settings.currency;

    $('#set-save').addEventListener('click', () => {
      const cur = $('#set-currency').value.trim();
      if (!cur) return;
      Storage.updateSettings({ currency: cur });
      refreshAll();
      toast('Settings saved');
    });

    $('#set-export').addEventListener('click', () => {
      Storage.exportJson();
      toast('Backup downloaded');
    });

    $('#set-import').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      if (!confirm('Importing will replace all current data. Continue?')) {
        e.target.value = '';
        return;
      }
      try {
        await Storage.importJson(file);
        refreshAll();
        $('#set-currency').value = Storage.getState().settings.currency;
        toast('Backup imported');
      } catch (err) {
        alert('Import failed: ' + err.message);
      } finally {
        e.target.value = '';
      }
    });

    $('#set-wipe').addEventListener('click', () => {
      if (!confirm('Erase ALL data in this browser? This cannot be undone.')) return;
      if (!confirm('Are you absolutely sure? Export a backup first if you want it.')) return;
      Storage.wipe();
      refreshAll();
      $('#set-currency').value = Storage.getState().settings.currency;
      toast('All data erased');
    });
  }

  function init() {
    Storage.getState(); // ensures default seed
    Categories.init();
    Transactions.init();
    initSettings();

    window.addEventListener('hashchange', handleHash);
    handleHash();

    refreshAll();
  }

  global.App = { init, refreshAll, toast };

  document.addEventListener('DOMContentLoaded', init);
})(window);
