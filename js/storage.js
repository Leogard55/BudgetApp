// storage.js — localStorage persistence + JSON import/export
(function (global) {
  'use strict';

  const KEY = 'budgetApp.v1';
  const SCHEMA_VERSION = 1;

  const DEFAULT_CATEGORIES = [
    { name: 'Food',          color: '#ef4444', monthlyBudget: null },
    { name: 'Rent',          color: '#3b82f6', monthlyBudget: null },
    { name: 'Transport',     color: '#f59e0b', monthlyBudget: null },
    { name: 'Entertainment', color: '#8b5cf6', monthlyBudget: null },
    { name: 'Other',         color: '#64748b', monthlyBudget: null }
  ];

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
      categories: DEFAULT_CATEGORIES.map(c => ({ id: uid(), ...c })),
      transactions: []
    };
  }

  let state = null;

  function load() {
    if (state) return state;
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) {
        state = freshState();
        save();
        return state;
      }
      const parsed = JSON.parse(raw);
      state = normalize(parsed);
      return state;
    } catch (err) {
      console.error('Failed to load state, starting fresh:', err);
      state = freshState();
      save();
      return state;
    }
  }

  function normalize(obj) {
    const s = freshState();
    if (obj && typeof obj === 'object') {
      if (obj.settings && typeof obj.settings.currency === 'string') {
        s.settings.currency = obj.settings.currency.toUpperCase().slice(0, 3);
      }
      if (Array.isArray(obj.categories) && obj.categories.length) {
        s.categories = obj.categories
          .filter(c => c && typeof c.name === 'string')
          .map(c => ({
            id: c.id || uid(),
            name: c.name,
            color: typeof c.color === 'string' ? c.color : '#64748b',
            monthlyBudget: typeof c.monthlyBudget === 'number' ? c.monthlyBudget : null
          }));
      }
      if (Array.isArray(obj.transactions)) {
        s.transactions = obj.transactions
          .filter(t => t && (t.type === 'income' || t.type === 'expense') && typeof t.amount === 'number')
          .map(t => ({
            id: t.id || uid(),
            type: t.type,
            amount: t.amount,
            categoryId: t.categoryId || null,
            date: typeof t.date === 'string' ? t.date : new Date().toISOString().slice(0, 10),
            note: typeof t.note === 'string' ? t.note : ''
          }));
      }
    }
    return s;
  }

  function save() {
    localStorage.setItem(KEY, JSON.stringify(state));
  }

  function getState() { return load(); }

  // Category operations
  function addCategory(data) {
    load();
    const cat = {
      id: uid(),
      name: data.name.trim(),
      color: data.color || '#64748b',
      monthlyBudget: data.monthlyBudget != null && data.monthlyBudget !== '' ? Number(data.monthlyBudget) : null
    };
    state.categories.push(cat);
    save();
    return cat;
  }

  function updateCategory(id, data) {
    load();
    const cat = state.categories.find(c => c.id === id);
    if (!cat) return null;
    if (data.name != null) cat.name = data.name.trim();
    if (data.color != null) cat.color = data.color;
    cat.monthlyBudget = data.monthlyBudget != null && data.monthlyBudget !== ''
      ? Number(data.monthlyBudget) : null;
    save();
    return cat;
  }

  function deleteCategory(id) {
    load();
    state.categories = state.categories.filter(c => c.id !== id);
    // Orphan transactions: keep them but null out the categoryId
    state.transactions.forEach(t => { if (t.categoryId === id) t.categoryId = null; });
    save();
  }

  // Transaction operations
  function addTransaction(data) {
    load();
    const tx = {
      id: uid(),
      type: data.type,
      amount: Number(data.amount),
      categoryId: data.categoryId || null,
      date: data.date,
      note: (data.note || '').trim()
    };
    state.transactions.push(tx);
    save();
    return tx;
  }

  function updateTransaction(id, data) {
    load();
    const tx = state.transactions.find(t => t.id === id);
    if (!tx) return null;
    if (data.type) tx.type = data.type;
    if (data.amount != null) tx.amount = Number(data.amount);
    if (data.categoryId !== undefined) tx.categoryId = data.categoryId || null;
    if (data.date) tx.date = data.date;
    if (data.note !== undefined) tx.note = (data.note || '').trim();
    save();
    return tx;
  }

  function deleteTransaction(id) {
    load();
    state.transactions = state.transactions.filter(t => t.id !== id);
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
      return cur + ' ' + amount.toFixed(2);
    }
  }

  global.Storage = {
    SCHEMA_VERSION,
    getState, save,
    addCategory, updateCategory, deleteCategory,
    addTransaction, updateTransaction, deleteTransaction,
    updateSettings,
    exportJson, importJson, wipe,
    formatCurrency, uid
  };
})(window);
