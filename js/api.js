/**
 * BTC Flow Radar - API Layer
 * 
 * Handles all blockchain data fetching with automatic fallback:
 * mempool.space (primary) → blockstream.info → blockchain.info
 */

const API = (() => {
  const SOURCES = {
    MEMPOOL: 'https://mempool.space/api',
    BLOCKSTREAM: 'https://blockstream.info/api',
    BLOCKCHAIN: 'https://blockchain.info',
  };

  let currentSource = SOURCES.MEMPOOL;
  let sourceName = 'mempool.space';

  function getSourceName() {
    return sourceName;
  }

  /**
   * Fetch JSON with timeout
   */
  async function fetchJSON(url, timeoutMs = 15000) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const resp = await fetch(url, {
        signal: controller.signal,
        headers: { 'Accept': 'application/json' },
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      return await resp.json();
    } finally {
      clearTimeout(timeout);
    }
  }

  /**
   * Get address info (balance, totals, tx count)
   */
  async function getAddressInfo(address) {
    // Try mempool.space
    try {
      const data = await fetchJSON(`${SOURCES.MEMPOOL}/address/${address}`);
      return {
        address,
        balance: data.chain_stats.funded_txo_sum - data.chain_stats.spent_txo_sum,
        totalReceived: data.chain_stats.funded_txo_sum,
        totalSent: data.chain_stats.spent_txo_sum,
        txCount: data.chain_stats.tx_count,
        source: 'mempool.space',
      };
    } catch (e) {
      console.warn('mempool.space failed, trying blockstream...');
    }

    // Try blockstream.info
    try {
      const data = await fetchJSON(`${SOURCES.BLOCKSTREAM}/address/${address}`);
      return {
        address,
        balance: data.chain_stats.funded_txo_sum - data.chain_stats.spent_txo_sum,
        totalReceived: data.chain_stats.funded_txo_sum,
        totalSent: data.chain_stats.spent_txo_sum,
        txCount: data.chain_stats.tx_count,
        source: 'blockstream.info',
      };
    } catch (e) {
      console.warn('blockstream.info failed, trying blockchain.info...');
    }

    // Try blockchain.info
    try {
      const data = await fetchJSON(`${SOURCES.BLOCKCHAIN}/rawaddr/${address}?limit=5`);
      const balance = data.final_balance;
      return {
        address,
        balance,
        totalReceived: data.total_received,
        totalSent: data.total_sent,
        txCount: data.n_tx,
        source: 'blockchain.info',
      };
    } catch (e) {
      throw new Error(`All API sources failed for address ${address}`);
    }
  }

  /**
   * Get address transactions
   * Returns normalized transaction objects
   */
  async function getAddressTxs(address, limit = 50) {
    // Try mempool.space
    try {
      const txs = await fetchJSON(`${SOURCES.MEMPOOL}/address/${address}/txs`);
      return txs.slice(0, limit).map(tx => normalizeTx(tx, address));
    } catch (e) {
      console.warn('mempool.space txs failed, trying blockstream...');
    }

    // Try blockstream.info
    try {
      const txs = await fetchJSON(`${SOURCES.BLOCKSTREAM}/address/${address}/txs`);
      return txs.slice(0, limit).map(tx => normalizeTx(tx, address));
    } catch (e) {
      console.warn('blockstream txs failed, trying blockchain.info...');
    }

    // Try blockchain.info
    try {
      const data = await fetchJSON(`${SOURCES.BLOCKCHAIN}/rawaddr/${address}?limit=${limit}`);
      return (data.txs || []).map(tx => normalizeBlockchainTx(tx, address));
    } catch (e) {
      throw new Error(`All API sources failed for txs of ${address}`);
    }
  }

  /**
   * Normalize a mempool.space/blockstream tx to common format
   */
  function normalizeTx(tx, targetAddress) {
    let received = 0;
    let sent = 0;
    const counterAddresses = new Set();

    // Calculate received (outputs matching our address)
    for (const vout of (tx.vout || [])) {
      if (vout.scriptpubkey_address === targetAddress) {
        received += vout.value;
      } else if (vout.scriptpubkey_address) {
        counterAddresses.add(vout.scriptpubkey_address);
      }
    }

    // Calculate sent (inputs from our address)
    for (const vin of (tx.vin || [])) {
      if (vin.prevout && vin.prevout.scriptpubkey_address === targetAddress) {
        sent += vin.prevout.value;
      } else if (vin.prevout && vin.prevout.scriptpubkey_address) {
        counterAddresses.add(vin.prevout.scriptpubkey_address);
      }
    }

    const netAmount = received - sent;
    const direction = netAmount > 0 ? 'received' : (netAmount < 0 ? 'sent' : 'internal');

    return {
      txid: tx.txid,
      time: tx.status?.block_time || tx.status?.confirmed ? tx.status.block_time : Math.floor(Date.now() / 1000),
      confirmed: tx.status?.confirmed || false,
      value: Math.abs(netAmount),
      direction,
      fee: tx.fee || 0,
      counterAddresses: Array.from(counterAddresses),
      targetAddress,
    };
  }

  /**
   * Normalize blockchain.info tx format
   */
  function normalizeBlockchainTx(tx, targetAddress) {
    let received = 0;
    let sent = 0;
    const counterAddresses = new Set();

    for (const out of (tx.out || [])) {
      if (out.addr === targetAddress) {
        received += out.value;
      } else if (out.addr) {
        counterAddresses.add(out.addr);
      }
    }

    for (const inp of (tx.inputs || [])) {
      if (inp.prev_out && inp.prev_out.addr === targetAddress) {
        sent += inp.prev_out.value;
      } else if (inp.prev_out && inp.prev_out.addr) {
        counterAddresses.add(inp.prev_out.addr);
      }
    }

    const netAmount = received - sent;
    const direction = netAmount > 0 ? 'received' : (netAmount < 0 ? 'sent' : 'internal');

    return {
      txid: tx.hash,
      time: tx.time,
      confirmed: true,
      value: Math.abs(netAmount),
      direction,
      fee: (tx.fee || 0),
      counterAddresses: Array.from(counterAddresses),
      targetAddress,
    };
  }

  /**
   * Get BTC price from blockchain.info
   */
  async function getBtcPrice() {
    try {
      const data = await fetchJSON(`${SOURCES.BLOCKCHAIN}/ticker`, 10000);
      return {
        usd: data.USD?.last || 0,
        cny: data.CNY?.last || 0,
        source: 'blockchain.info',
      };
    } catch (e) {
      console.warn('Failed to get BTC price');
      return { usd: 0, cny: 0, source: 'N/A' };
    }
  }

  /**
   * Get latest block height
   */
  async function getLatestBlock() {
    try {
      const height = await fetchJSON(`${SOURCES.MEMPOOL}/blocks/tip/height`, 10000);
      return height;
    } catch (e) {
      try {
        const data = await fetchJSON(`${SOURCES.BLOCKSTREAM}/blocks/tip/height`, 10000);
        return data;
      } catch (e2) {
        return null;
      }
    }
  }

  return {
    getAddressInfo,
    getAddressTxs,
    getBtcPrice,
    getLatestBlock,
    getSourceName,
    SOURCES,
  };
})();

if (typeof window !== 'undefined') {
  window.API = API;
}
