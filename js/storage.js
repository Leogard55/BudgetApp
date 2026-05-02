// storage.js — localStorage persistence + JSON import/export (v2 schema)
(function (global) {
  'use strict';

  const KEY = 'budgetApp.v2';
  const OLD_KEY = 'budgetApp.v1'; // ledger schema, no longer used
  const SCHEMA_VERSION = 2;

  function uid() {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') {
      return global.crypto.randomUUID();
    }
    return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  function freshState() {
    return {
      version: SCHEMA_VERSION,
      settings: { currency: 'USD' },
      current: {
        income: 0,
        expenses: []
      },
      snapshots: []
    };
  }

  let state = null;

  function load() {
    if (state) return state;
    // Clean up obsolete v1 data so it doesn't sit in localStorage forever.
    try { localStorage.removeItem(OLD_KEY); } catch {}
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) {
        state = freshState();
        save();
        return state;
      }
      state = normalize(JSON.parse(raw));
      return state;
    } catch (err) {
      console.error('Failed to load state, starting fresh:', err);
      state = freshState();
      save();
      return state;
    }
  }

  function normalizeExpense(e) {
    return {
      id: e && e.id ? e.id : uid(),
      name: e && typeof e.name === 'string' ? e.name : '',
      amount: e && typeof e.amount === 'number' && isFinite(e.amount) ? e.amount : 0
    };
  }

  function normalize(obj) {
    const s = freshState();
    if (obj && typeof obj === 'object') {
      if (obj.settings && typeof obj.settings.currency === 'string') {
        s.settings.currency = obj.settings.currency.toUpperCase().slice(0, 3) || 'USD';
      }
      if (obj.current && typeof obj.current === 'object') {
        if (typeof obj.current.income === 'number' && isFinite(obj.current.income)) {
          s.current.income = obj.current.income;
        }
        if (Array.isArray(obj.current.expenses)) {
          s.current.expenses = obj.current.expenses.map(normalizeExpense);
        }
      }
      if (Array.isArray(obj.snapshots)) {
        s.snapshots = obj.snapshots
          .filter(snap => snap && typeof snap.month === 'string' && /^\d{4}-\d{2}$/.test(snap.month))
          .map(snap => ({
            id: snap.id || uid(),
            month: snap.month,
            savedAt: typeof snap.savedAt === 'string' ? snap.savedAt : new Date().toISOString(),
            income: typeof snap.income === 'number' && isFinite(snap.income) ? snap.income : 0,
            expenses: Array.isArray(snap.expenses) ? snap.expenses.map(normalizeExpense) : []
          }));
      }
    }
    return s;
  }

  function save() {
    localStorage.setItem(KEY, JSON.stringify(state));
  }

  function getState() { return load(); }

  // Income / expense ops on current setup
  function setIncome(value) {
    load();
    const n = Number(value);
    state.current.income = isFinite(n) && n >= 0 ? n : 0;
    save();
  }

  function addExpense(name, amount) {
    load();
    const e = { id: uid(), name: (name || '').trim(), amount: Number(amount) || 0 };
    state.current.expenses.push(e);
    save();
    return e;
  }

  function updateExpense(id, patch) {
    load();
    const e = state.current.expenses.find(x => x.id === id);
    if (!e) return null;
    if (patch.name != null) e.name = patch.name.trim();
    if (patch.amount != null) {
      const n = Number(patch.amount);
      e.amount = isFinite(n) && n >= 0 ? n : 0;
    }
    save();
    return e;
  }

  function deleteExpense(id) {
    load();
    state.current.expenses = state.current.expenses.filter(e => e.id !== id);
    save();
  }

  // Snapshots
  function totalExpenses(expenses) {
    return expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  }

  function findSnapshotByMonth(monthKey) {
    load();
    return state.snapshots.find(s => s.month === monthKey) || null;
  }

  function saveSnapshot(monthKey, opts) {
    load();
    if (!/^\d{4}-\d{2}$/.test(monthKey)) throw new Error('Invalid month');
    const overwrite = opts && opts.overwrite;
    const existing = findSnapshotByMonth(monthKey);
    if (existing && !overwrite) return { existing, snapshot: null };
    const data = {
      id: existing ? existing.id : uid(),
      month: monthKey,
      savedAt: new Date().toISOString(),
      income: state.current.income,
      expenses: state.current.expenses.map(e => ({ ...e }))
    };
    if (existing) {
      Object.assign(existing, data);
    } else {
      state.snapshots.push(data);
    }
    save();
    return { existing: null, snapshot: data };
  }

  function deleteSnapshot(id) {
    load();
    state.snapshots = state.snapshots.filter(s => s.id !== id);
    save();
  }

  // Settings
  function updateSettings(patch) {
    load();
    if (patch.currency) state.settings.currency = patch.currency.toUpperCase().slice(0, 3) || 'USD';
    save();
  }

  // Import / Export
  function exportJson() {
    load();
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `budget-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function importJson(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read file.'));
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (typeof parsed !== 'object' || parsed == null) {
            return reject(new Error('Not a valid backup file.'));
          }
          if (parsed.version != null && parsed.version > SCHEMA_VERSION) {
            return reject(new Error(`Backup is from a newer version (v${parsed.version}). Update the app first.`));
          }
          state = normalize(parsed);
          save();
          resolve(state);
        } catch (err) {
          reject(new Error('Invalid JSON: ' + err.message));
        }
      };
      reader.readAsText(file);
    });
  }

  function wipe() {
    localStorage.removeItem(KEY);
    state = null;
    return load();
  }

  // Currency formatting helper
  function formatCurrency(amount) {
    const cur = (state && state.settings && state.settings.currency) || 'USD';
    try {
      return new Intl.NumberFormat(undefined, { style: 'currency', currency: cur }).format(amount);
    } catch {
      return cur + ' ' + Number(amount).toFixed(2);
    }
  }

  function formatMonth(monthKey) {
    const [y, m] = monthKey.split('-');
    return new Date(Number(y), Number(m) - 1, 1).toLocaleString(undefined, { month: 'long', year: 'numeric' });
  }

  global.Storage = {
    SCHEMA_VERSION,
    getState, save, uid,
    setIncome, addExpense, updateExpense, deleteExpense,
    totalExpenses, findSnapshotByMonth, saveSnapshot, deleteSnapshot,
    updateSettings,
    exportJson, importJson, wipe,
    formatCurrency, formatMonth
  };
})(window);
