/**
 * BTC Flow Radar - Main Application
 * Tab switching, initialization, price caching
 */

const App = (() => {
  let btcPrice = { usd: 0, cny: 0, source: 'N/A' };
  let lastPriceUpdate = 0;
  const PRICE_REFRESH_INTERVAL = 60000; // 1 minute

  /**
   * Initialize the app
   */
  async function init() {
    // Tab switching
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Address search
    const searchInput = document.getElementById('search-input');
    const searchBtn = document.getElementById('search-btn');
    
    if (searchBtn) {
      searchBtn.addEventListener('click', handleSearch);
    }
    if (searchInput) {
      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') handleSearch();
      });
    }

    // Footer source
    updateFooter();

    // Load BTC price
    await refreshPrice();

    // Initialize modules
    Dashboard.init();
    WhaleAlert.init();
    FlowChart.init();

    // Default tab
    switchTab('dashboard');
  }

  /**
   * Handle address search
   */
  function handleSearch() {
    const input = document.getElementById('search-input');
    const addr = input.value.trim();
    if (!addr) return;

    // Validate BTC address (basic)
    if (!/^(bc1|[13])[a-zA-HJ-NP-Z0-9]{25,62}$/.test(addr)) {
      Utils.showToast('Invalid BTC address format', 'error');
      return;
    }

    switchTab('lookup');
    Lookup.lookup(addr);
  }

  /**
   * Switch active tab
   */
  function switchTab(tabName) {
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    document.querySelectorAll('.tab-content').forEach(panel => {
      panel.classList.toggle('active', panel.id === `tab-${tabName}`);
    });
  }

  /**
   * Refresh BTC price
   */
  async function refreshPrice() {
    const now = Date.now();
    if (now - lastPriceUpdate < PRICE_REFRESH_INTERVAL && btcPrice.usd > 0) {
      return btcPrice;
    }
    try {
      btcPrice = await API.getBtcPrice();
      lastPriceUpdate = now;
      updatePriceDisplay();
    } catch (e) {
      console.warn('Price refresh failed', e);
    }
    return btcPrice;
  }

  /**
   * Get cached price
   */
  function getPrice() {
    return btcPrice;
  }

  /**
   * Update price display in header
   */
  function updatePriceDisplay() {
    const el = document.getElementById('btc-price');
    if (el && btcPrice.usd) {
      el.textContent = `BTC: ${Utils.formatUSD(btcPrice.usd)}`;
    }
  }

  /**
   * Update footer info
   */
  function updateFooter() {
    const el = document.getElementById('footer-source');
    if (el) {
      el.textContent = API.getSourceName();
    }
    const timeEl = document.getElementById('footer-updated');
    if (timeEl) {
      timeEl.textContent = new Date().toLocaleTimeString();
    }
  }

  // Init on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  return { init, switchTab, refreshPrice, getPrice };
})();

if (typeof window !== 'undefined') {
  window.App = App;
}
