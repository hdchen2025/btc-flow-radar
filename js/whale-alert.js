/**
 * BTC Flow Radar - Large Transfer (Whale Alert) Module
 */

const WhaleAlert = (() => {
  let lastScanResults = [];
  let thresholdBTC = 100;

  function init() {
    renderShell();
  }

  function renderShell() {
    const container = document.getElementById('tab-whale');
    container.innerHTML = `
      <div class="whale-controls">
        <div class="control-group">
          <label for="threshold-input">Threshold (BTC):</label>
          <input type="number" id="threshold-input" value="${thresholdBTC}" min="0.1" step="0.1" class="input-num" />
          <button class="btn btn-primary" id="scan-btn" onclick="WhaleAlert.scan()">
            🔍 Scan All Exchange Addresses
          </button>
        </div>
        <p class="muted">Scans ${getAllExchangeAddresses().length} known exchange addresses for recent transactions above the threshold.</p>
      </div>
      <div id="whale-results">
        <p class="muted center">Click "Scan" to start monitoring.</p>
      </div>
    `;
  }

  async function scan() {
    const thresholdInput = document.getElementById('threshold-input');
    thresholdBTC = parseFloat(thresholdInput.value) || 100;
    const thresholdSats = Math.floor(thresholdBTC * 100000000);
    
    const btn = document.getElementById('scan-btn');
    const resultsEl = document.getElementById('whale-results');
    
    btn.disabled = true;
    btn.textContent = '⏳ Scanning...';
    resultsEl.innerHTML = Utils.loadingSpinner(`Scanning ${getAllExchangeAddresses().length} addresses...`);

    const allAddresses = getAllExchangeAddresses();
    const findings = [];
    const now = Math.floor(Date.now() / 1000);
    const dayAgo = now - 86400 * 7; // Check last 7 days

    for (const addrEntry of allAddresses) {
      try {
        const txs = await API.getAddressTxs(addrEntry.address, 20);
        for (const tx of txs) {
          if (tx.time < dayAgo) continue;
          if (tx.value >= thresholdSats) {
            // Check counter addresses for exchange tags
            let fromExchange = null;
            let toExchange = null;
            
            if (tx.direction === 'sent') {
              fromExchange = lookupExchange(addrEntry.address);
              if (tx.counterAddresses.length > 0) {
                toExchange = lookupExchange(tx.counterAddresses[0]);
              }
            } else if (tx.direction === 'received') {
              toExchange = lookupExchange(addrEntry.address);
              if (tx.counterAddresses.length > 0) {
                fromExchange = lookupExchange(tx.counterAddresses[0]);
              }
            }

            findings.push({
              ...tx,
              exchangeAddress: addrEntry.address,
              exchangeName: addrEntry.exchangeName,
              exchangeColor: addrEntry.exchangeColor,
              fromExchange,
              toExchange,
            });
          }
        }
      } catch (e) {
        console.warn(`Failed to scan ${addrEntry.address}:`, e);
      }
    }

    // Sort by value descending
    findings.sort((a, b) => b.value - a.value);
    lastScanResults = findings;

    renderResults(findings);

    btn.disabled = false;
    btn.textContent = '🔍 Scan All Exchange Addresses';
  }

  function renderResults(findings) {
    const resultsEl = document.getElementById('whale-results');

    if (findings.length === 0) {
      resultsEl.innerHTML = `
        <div class="empty-state">
          <p>✅ No transactions above ${thresholdBTC} BTC found in the last 7 days.</p>
        </div>
      `;
      return;
    }

    const price = App.getPrice();

    resultsEl.innerHTML = `
      <div class="whale-summary">
        <span class="whale-count">🐋 ${findings.length} large transfer${findings.length > 1 ? 's' : ''} detected</span>
        <span class="whale-total">Total: ${Utils.formatBTCShort(findings.reduce((s, f) => s + f.value, 0))} BTC</span>
      </div>
      <div class="whale-list">
        ${findings.map(f => renderWhaleItem(f, price)).join('')}
      </div>
    `;
  }

  function renderWhaleItem(f, price) {
    const usdVal = Utils.satsToUSD(f.value, price.usd);
    const fromTag = f.fromExchange 
      ? `<span class="ex-tag" style="color:${f.fromExchange.exchangeColor}">${f.fromExchange.exchangeName}</span>`
      : '<span class="muted">Unknown</span>';
    const toTag = f.toExchange
      ? `<span class="ex-tag" style="color:${f.toExchange.exchangeColor}">${f.toExchange.exchangeName}</span>`
      : '<span class="muted">Unknown</span>';

    const dirArrow = f.direction === 'sent' ? '🔴' : '🟢';

    return `
      <div class="whale-item">
        <div class="whale-dir">${dirArrow} ${f.direction.toUpperCase()}</div>
        <div class="whale-amount">
          <div class="whale-btc">${Utils.formatBTC(f.value)} BTC</div>
          <div class="whale-usd">${Utils.formatUSD(usdVal)}</div>
        </div>
        <div class="whale-route">
          <div class="whale-from">From: ${fromTag}</div>
          <div class="whale-to">To: ${toTag}</div>
        </div>
        <div class="whale-meta">
          <div class="whale-time">${Utils.formatTime(f.time)}</div>
          <div class="whale-ago">${Utils.timeAgo(f.time)}</div>
          <a href="${Utils.txLink(f.txid)}" target="_blank" class="whale-txid">${Utils.shortTxid(f.txid)} ↗</a>
        </div>
        <div class="whale-addr muted">${Utils.shortAddr(f.exchangeAddress)}</div>
      </div>
    `;
  }

  return { init, scan };
})();

if (typeof window !== 'undefined') {
  window.WhaleAlert = WhaleAlert;
}
