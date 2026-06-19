/**
 * BTC Flow Radar - Exchange Dashboard Module
 */

const Dashboard = (() => {
  let exchangeData = [];
  let initialized = false;

  function init() {
    renderShell();
  }

  function renderShell() {
    const container = document.getElementById('tab-dashboard');
    container.innerHTML = `
      <div class="dashboard-summary" id="dash-summary">
        <div class="summary-card">
          <div class="summary-label">Total Exchange Balance</div>
          <div class="summary-value" id="total-btc">— BTC</div>
          <div class="summary-sub" id="total-usd">Loading...</div>
        </div>
        <div class="summary-card">
          <div class="summary-label">Exchanges Tracked</div>
          <div class="summary-value" id="total-exchanges">${Object.keys(EXCHANGE_ADDRESSES).length}</div>
          <div class="summary-sub">Addresses: ${getAllExchangeAddresses().length}</div>
        </div>
        <div class="summary-card">
          <div class="summary-label">24h Net Flow</div>
          <div class="summary-value" id="net-flow">—</div>
          <div class="summary-sub" id="net-flow-sub">Scan to compute</div>
        </div>
      </div>
      <div class="dash-actions">
        <button class="btn btn-primary" id="dash-refresh" onclick="Dashboard.refresh()">🔄 Refresh All</button>
      </div>
      <div class="exchange-grid" id="exchange-grid">
        ${renderCards()}
      </div>
      <div id="exchange-detail"></div>
    `;
  }

  function renderCards() {
    return Object.entries(EXCHANGE_ADDRESSES).map(([key, ex]) => {
      return `
        <div class="ex-card" id="ex-card-${key}" onclick="Dashboard.expand('${key}')">
          <div class="ex-card-header" style="border-left:4px solid ${ex.color}">
            <span class="ex-icon">${ex.icon}</span>
            <span class="ex-name">${ex.name}</span>
            <span class="ex-address-count">${ex.addresses.length} addrs</span>
          </div>
          <div class="ex-card-body">
            <div class="ex-balance" id="ex-balance-${key}"><span class="muted">Click refresh to load</span></div>
          </div>
        </div>
      `;
    }).join('');
  }

  async function refresh() {
    const btn = document.getElementById('dash-refresh');
    if (btn) {
      btn.disabled = true;
      btn.textContent = '⏳ Loading...';
    }

    const price = App.getPrice();
    let totalBalance = 0;
    let total24hInflow = 0;
    let total24hOutflow = 0;
    const allLargeTx = [];

    exchangeData = [];

    for (const [key, ex] of Object.entries(EXCHANGE_ADDRESSES)) {
      let exTotalBalance = 0;
      let ex24hIn = 0;
      let ex24hOut = 0;
      const addrResults = [];

      for (const addrEntry of ex.addresses) {
        try {
          const [info, txs] = await Promise.all([
            API.getAddressInfo(addrEntry.address),
            API.getAddressTxs(addrEntry.address, 10),
          ]);

          exTotalBalance += info.balance;

          // Compute 24h flow
          const now = Math.floor(Date.now() / 1000);
          const dayAgo = now - 86400;
          for (const tx of txs) {
            if (tx.time > dayAgo) {
              if (tx.direction === 'received') ex24hIn += tx.value;
              else if (tx.direction === 'sent') ex24hOut += tx.value;
            }
          }

          addrResults.push({ ...addrEntry, info, txs });
        } catch (e) {
          addrResults.push({ ...addrEntry, error: e.message });
        }
      }

      exchangeData.push({
        key,
        name: ex.name,
        color: ex.color,
        icon: ex.icon,
        totalBalance: exTotalBalance,
        balance24hIn: ex24hIn,
        balance24hOut: ex24hOut,
        addresses: addrResults,
      });

      totalBalance += exTotalBalance;
      total24hInflow += ex24hIn;
      total24hOutflow += ex24hOut;

      // Update card
      const cardEl = document.getElementById(`ex-balance-${key}`);
      if (cardEl) {
        const usd = Utils.satsToUSD(exTotalBalance, price.usd);
        cardEl.innerHTML = `
          <div class="ex-balance-btc">${Utils.formatBTCShort(exTotalBalance)} BTC</div>
          <div class="ex-balance-usd">${Utils.formatUSD(usd)}</div>
          <div class="ex-flow">
            <span class="flow-in">+${Utils.formatBTCShort(ex24hIn)} 24h</span>
            <span class="flow-out">-${Utils.formatBTCShort(ex24hOut)} 24h</span>
          </div>
        `;
      }
    }

    // Update summary
    document.getElementById('total-btc').textContent = Utils.formatBTCShort(totalBalance) + ' BTC';
    document.getElementById('total-usd').textContent = Utils.formatUSD(Utils.satsToUSD(totalBalance, price.usd));

    const netFlow = total24hInflow - total24hOutflow;
    const netFlowEl = document.getElementById('net-flow');
    const netFlowSubEl = document.getElementById('net-flow-sub');
    if (netFlow > 0) {
      netFlowEl.innerHTML = `<span class="flow-in">+${Utils.formatBTCShort(netFlow)} BTC</span>`;
      netFlowSubEl.textContent = 'Net inflow (bullish signal)';
    } else if (netFlow < 0) {
      netFlowEl.innerHTML = `<span class="flow-out">${Utils.formatBTCShort(netFlow)} BTC</span>`;
      netFlowSubEl.textContent = 'Net outflow (bearish signal)';
    } else {
      netFlowEl.textContent = '0 BTC';
      netFlowSubEl.textContent = 'No significant flow';
    }

    if (btn) {
      btn.disabled = false;
      btn.textContent = '🔄 Refresh All';
    }

    Utils.showToast('Dashboard updated', 'success');
  }

  function expand(key) {
    const detailEl = document.getElementById('exchange-detail');
    const data = exchangeData.find(d => d.key === key);
    if (!data) {
      detailEl.innerHTML = '<div class="error-box"><p>Click "Refresh All" first to load data.</p></div>';
      return;
    }

    const price = App.getPrice();
    detailEl.innerHTML = `
      <div class="detail-panel">
        <div class="detail-header">
          <h3 style="color:${data.color}">${data.icon} ${data.name} — Detailed View</h3>
          <button class="btn btn-sm" onclick="document.getElementById('exchange-detail').innerHTML=''">✕ Close</button>
        </div>
        <table class="addr-table">
          <thead>
            <tr>
              <th>Label</th>
              <th>Address</th>
              <th>Type</th>
              <th>Balance</th>
              <th>USD Value</th>
              <th>Tx Count</th>
            </tr>
          </thead>
          <tbody>
            ${data.addresses.map(a => {
              if (a.error) {
                return `<tr class="error-row"><td>${a.label}</td><td colspan="5" class="muted">Error: ${a.error}</td></tr>`;
              }
              return `
                <tr>
                  <td>${a.label}</td>
                  <td><a href="#" class="addr-link" onclick="App.switchTab('lookup');Lookup.lookup('${a.address}');return false" title="${a.address}">${Utils.shortAddr(a.address)}</a></td>
                  <td><span class="badge badge-${a.type}">${a.type}</span></td>
                  <td>${Utils.formatBTCShort(a.info.balance)} BTC</td>
                  <td>${Utils.formatUSD(Utils.satsToUSD(a.info.balance, price.usd))}</td>
                  <td>${a.info.txCount}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  return { init, refresh, expand };
})();

if (typeof window !== 'undefined') {
  window.Dashboard = Dashboard;
}
