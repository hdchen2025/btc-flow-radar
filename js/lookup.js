/**
 * BTC Flow Radar - Single Address Lookup Module
 */

const Lookup = (() => {
  let currentPage = 0;
  let currentAddress = '';
  const PAGE_SIZE = 10;

  async function lookup(address) {
    currentAddress = address;
    currentPage = 0;
    const container = document.getElementById('tab-lookup');
    
    container.innerHTML = Utils.loadingSpinner('Fetching address data...');

    // Check if known exchange
    const exchangeInfo = lookupExchange(address);

    try {
      const [info, txs] = await Promise.all([
        API.getAddressInfo(address),
        API.getAddressTxs(address, 50),
      ]);

      const price = App.getPrice();
      renderAddressInfo(info, exchangeInfo, price);
      renderTransactions(txs.slice(0, PAGE_SIZE), txs.length);
    } catch (e) {
      container.innerHTML = `<div class="error-box"><p>❌ Failed to fetch data: ${e.message}</p><button class="btn" onclick="Lookup.lookup('${address}')">Retry</button></div>`;
    }
  }

  function renderAddressInfo(info, exchangeInfo, price) {
    const container = document.getElementById('tab-lookup');
    const usdValue = Utils.satsToUSD(info.balance, price.usd);
    const usdReceived = Utils.satsToUSD(info.totalReceived, price.usd);
    const usdSent = Utils.satsToUSD(info.totalSent, price.usd);

    const exchangeBadge = exchangeInfo
      ? `<div class="exchange-badge" style="border-color:${exchangeInfo.exchangeColor};color:${exchangeInfo.exchangeColor}">
           ${exchangeInfo.exchangeName} — ${exchangeInfo.label}
         </div>`
      : '';

    container.innerHTML = `
      <div class="lookup-info" id="lookup-info">
        <div class="addr-header">
          <h3>Address Details</h3>
          <a href="${Utils.addrLink(currentAddress)}" target="_blank" class="btn btn-sm">View on mempool.space ↗</a>
        </div>
        <div class="addr-text" title="${currentAddress}">${currentAddress}</div>
        ${exchangeBadge}
        
        <div class="stats-grid" id="addr-stats">
          <div class="stat-card stat-balance">
            <div class="stat-label">Current Balance</div>
            <div class="stat-value primary">${Utils.formatBTC(info.balance)} <span class="unit">BTC</span></div>
            <div class="stat-sub">${Utils.formatUSD(usdValue)}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Total Received</div>
            <div class="stat-value received">↑ ${Utils.formatBTCShort(info.totalReceived)} BTC</div>
            <div class="stat-sub">${Utils.formatUSD(usdReceived)}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Total Sent</div>
            <div class="stat-value sent">↓ ${Utils.formatBTCShort(info.totalSent)} BTC</div>
            <div class="stat-sub">${Utils.formatUSD(usdSent)}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Transactions</div>
            <div class="stat-value">${info.txCount}</div>
            <div class="stat-sub">Source: ${info.source || 'N/A'}</div>
          </div>
        </div>
        
        <div id="tx-section">
          <h4>Recent Transactions</h4>
          <div id="tx-list"></div>
          <div id="tx-more"></div>
        </div>
      </div>
    `;
  }

  function renderTransactions(txs, total) {
    const listEl = document.getElementById('tx-list');
    if (!listEl) return;

    if (txs.length === 0) {
      listEl.innerHTML = '<p class="muted">No transactions found.</p>';
      return;
    }

    listEl.innerHTML = txs.map(tx => {
      const dirIcon = tx.direction === 'received' ? '📥' : tx.direction === 'sent' ? '📤' : '🔄';
      const dirClass = tx.direction === 'received' ? 'tx-in' : tx.direction === 'sent' ? 'tx-out' : 'tx-internal';
      
      // Check counter addresses for exchange
      let counterHtml = '';
      if (tx.counterAddresses && tx.counterAddresses.length > 0) {
        const counterAddr = tx.counterAddresses[0];
        const exInfo = lookupExchange(counterAddr);
        const exLabel = exInfo ? ` <span class="ex-tag" style="color:${exInfo.exchangeColor}">[${exInfo.exchangeName}]</span>` : '';
        counterHtml = `<a href="#" class="addr-link" onclick="App.switchTab('lookup');Lookup.lookup('${counterAddr}');return false">
          ${Utils.shortAddr(counterAddr)}
        </a>${exLabel}`;
      }

      return `
        <div class="tx-item ${dirClass}">
          <div class="tx-dir">${dirIcon} ${tx.direction}</div>
          <div class="tx-amount">${Utils.formatBTC(tx.value)} BTC</div>
          <div class="tx-time">${Utils.formatTime(tx.time)} <span class="muted">(${Utils.timeAgo(tx.time)})</span></div>
          <div class="tx-counter">${counterHtml || '—'}</div>
          <a href="${Utils.txLink(tx.txid)}" target="_blank" class="tx-txid">${Utils.shortTxid(tx.txid)} ↗</a>
          ${!tx.confirmed ? '<span class="unconfirmed">Unconfirmed</span>' : ''}
        </div>
      `;
    }).join('');

    // Load more button
    const moreEl = document.getElementById('tx-more');
    if (moreEl) {
      const shown = (currentPage + 1) * PAGE_SIZE;
      if (shown < total) {
        moreEl.innerHTML = `<button class="btn btn-more" onclick="Lookup.loadMore()">Load More (${total - shown} remaining)</button>`;
      } else {
        moreEl.innerHTML = '';
      }
    }
  }

  async function loadMore() {
    currentPage++;
    try {
      const txs = await API.getAddressTxs(currentAddress, 50);
      const sliced = txs.slice(0, (currentPage + 1) * PAGE_SIZE);
      renderTransactions(sliced, txs.length);
    } catch (e) {
      Utils.showToast('Failed to load more transactions', 'error');
    }
  }

  return { lookup, loadMore };
})();

if (typeof window !== 'undefined') {
  window.Lookup = Lookup;
}
