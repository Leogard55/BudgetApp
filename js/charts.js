// charts.js — Chart.js wrappers for the dashboard
(function (global) {
  'use strict';

  let pieChart = null;
  let barChart = null;

  function pieData() {
    const { categories, transactions } = Storage.getState();
    const month = Categories.currentMonthKey();
    const totals = new Map();
    transactions
      .filter(t => t.type === 'expense' && t.date.startsWith(month))
      .forEach(t => {
        const key = t.categoryId || '__none__';
        totals.set(key, (totals.get(key) || 0) + t.amount);
      });
    const labels = [];
    const data = [];
    const colors = [];
    categories.forEach(c => {
      if (totals.has(c.id)) {
        labels.push(c.name);
        data.push(totals.get(c.id));
        colors.push(c.color);
      }
    });
    if (totals.has('__none__')) {
      labels.push('Uncategorized');
      data.push(totals.get('__none__'));
      colors.push('#cbd5e1');
    }
    return { labels, data, colors };
  }

  function barData() {
    const { transactions } = Storage.getState();
    const months = [];
    const today = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      months.push(d.toISOString().slice(0, 7));
    }
    const totals = months.map(mk =>
      transactions
        .filter(t => t.type === 'expense' && t.date.startsWith(mk))
        .reduce((sum, t) => sum + t.amount, 0)
    );
    const labels = months.map(mk => {
      const [y, m] = mk.split('-');
      return new Date(Number(y), Number(m) - 1, 1).toLocaleString(undefined, { month: 'short', year: '2-digit' });
    });
    return { labels, totals };
  }

  function renderPie() {
    const ctx = document.getElementById('chart-pie');
    if (!ctx) return;
    const { labels, data, colors } = pieData();
    if (pieChart) { pieChart.destroy(); pieChart = null; }
    if (!data.length) {
      const c = ctx.getContext('2d');
      c.clearRect(0, 0, ctx.width, ctx.height);
      c.fillStyle = '#94a3b8';
      c.font = '14px system-ui, sans-serif';
      c.textAlign = 'center';
      c.fillText('No expenses this month', ctx.width / 2, ctx.height / 2);
      return;
    }
    pieChart = new Chart(ctx, {
      type: 'doughnut',
      data: { labels, datasets: [{ data, backgroundColor: colors, borderWidth: 1, borderColor: '#fff' }] },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.label}: ${Storage.formatCurrency(ctx.parsed)}`
            }
          }
        }
      }
    });
  }

  function renderBar() {
    const ctx = document.getElementById('chart-bar');
    if (!ctx) return;
    const { labels, totals } = barData();
    if (barChart) { barChart.destroy(); barChart = null; }
    barChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Expenses',
          data: totals,
          backgroundColor: '#0f172a',
          borderRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => Storage.formatCurrency(ctx.parsed.y)
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              callback: (v) => Storage.formatCurrency(v)
            }
          }
        }
      }
    });
  }

  function renderAll() {
    renderPie();
    renderBar();
  }

  global.Charts = { renderAll, renderPie, renderBar };
})(window);
