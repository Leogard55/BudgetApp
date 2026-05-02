// app.js — bootstrap, hash routing, settings, toast
(function (global) {
  'use strict';

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const VIEWS = ['setup', 'snapshots', 'settings'];

  function showView(name) {
    if (!VIEWS.includes(name)) name = 'setup';
    $$('[data-view]').forEach(el => {
      el.classList.toggle('hidden', el.id !== 'view-' + name);
    });
    $$('[data-nav]').forEach(a => {
      a.classList.toggle('active', a.getAttribute('href') === '#' + name);
    });
    if (name === 'snapshots') Snapshots.render();
    if (name === 'setup') Setup.render();
  }

  function handleHash() {
    const name = (location.hash || '#setup').slice(1);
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
    Setup.render();
    Snapshots.render();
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
        $('#set-currency').value = Storage.getState().settings.currency;
        refreshAll();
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
      $('#set-currency').value = Storage.getState().settings.currency;
      refreshAll();
      toast('All data erased');
    });
  }

  function init() {
    Storage.getState();
    Setup.init();
    Snapshots.init();
    initSettings();

    window.addEventListener('hashchange', handleHash);
    handleHash();
  }

  global.App = { init, refreshAll, toast };

  document.addEventListener('DOMContentLoaded', init);
})(window);
