/**
 * BTC Flow Radar - Utility Functions
 */

const Utils = (() => {
  /**
   * Format satoshis to BTC string (8 decimals)
   */
  function formatBTC(sats) {
    const btc = sats / 100000000;
    return btc.toLocaleString('en-US', {
      minimumFractionDigits: 8,
      maximumFractionDigits: 8,
    });
  }

  /**
   * Format BTC compactly (e.g. 1,234.5)
   */
  function formatBTCShort(sats) {
    const btc = sats / 100000000;
    if (btc === 0) return '0';
    return btc.toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 4,
    });
  }

  /**
   * Format USD with thousands separators
   */
  function formatUSD(usd) {
    if (usd === 0) return '$0';
    return '$' + usd.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  /**
   * Convert satoshis to USD value
   */
  function satsToUSD(sats, btcPrice) {
    return (sats / 100000000) * btcPrice;
  }

  /**
   * Format timestamp to human-readable date
   */
  function formatTime(timestamp) {
    if (!timestamp) return 'N/A';
    const d = new Date(timestamp * 1000);
    return d.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  /**
   * Relative time (e.g., "3 hours ago")
   */
  function timeAgo(timestamp) {
    if (!timestamp) return 'N/A';
    const now = Math.floor(Date.now() / 1000);
    const diff = now - timestamp;
    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 2592000) return `${Math.floor(diff / 86400)}d ago`;
    return `${Math.floor(diff / 2592000)}mo ago`;
  }

  /**
   * Truncate address for display
   */
  function shortAddr(addr) {
    if (!addr || addr.length < 16) return addr || '';
    return addr.substring(0, 8) + '...' + addr.substring(addr.length - 6);
  }

  /**
   * Truncate txid for display
   */
  function shortTxid(txid) {
    if (!txid || txid.length < 16) return txid || '';
    return txid.substring(0, 10) + '...' + txid.substring(txid.length - 8);
  }

  /**
   * Create a mempool.space link for a txid
   */
  function txLink(txid) {
    return `https://mempool.space/tx/${txid}`;
  }

  /**
   * Create a mempool.space link for an address
   */
  function addrLink(addr) {
    return `https://mempool.space/address/${addr}`;
  }

  /**
   * Show a loading spinner HTML
   */
  function loadingSpinner(text = 'Loading...') {
    return `<div class="loading"><div class="spinner"></div><span>${text}</span></div>`;
  }

  /**
   * Debounce
   */
  function debounce(fn, ms = 300) {
    let timer;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), ms);
    };
  }

  /**
   * Show toast notification
   */
  function showToast(msg, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = msg;
    document.body.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 50);
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  return {
    formatBTC,
    formatBTCShort,
    formatUSD,
    satsToUSD,
    formatTime,
    timeAgo,
    shortAddr,
    shortTxid,
    txLink,
    addrLink,
    loadingSpinner,
    debounce,
    showToast,
  };
})();

if (typeof window !== 'undefined') {
  window.Utils = Utils;
}
