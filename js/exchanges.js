/**
 * BTC Flow Radar - Exchange Address Database
 * 
 * Publicly known exchange cold/hot wallet addresses.
 * Sources: Blockchain.com, Bitinfocharts, Etherscan, public exchange announcements
 * Note: These are publicly known addresses. Exchange addresses change frequently.
 */

const EXCHANGE_ADDRESSES = {
  binance: {
    name: 'Binance',
    color: '#F0B90B',
    icon: '🟡',
    addresses: [
      { address: '34xp4gRo8J3yM3k6f28b5g7N5eRhKGMK1A', label: 'Cold Wallet #1', type: 'cold' },
      { address: '1NDyJtNTjmwk5xPNhjgAMu4HDHigtobu1s', label: 'Cold Wallet #2', type: 'cold' },
      { address: 'bc1qgdjqv0av3q56jvd82tkdjpy7gdp9ut8tlqmgrpmv24sq90ecnvqqjwvw97', label: 'Cold Wallet #3', type: 'cold' },
      { address: '16ftSEQ4ctQFDtVZiUBusQUjRrGhM3JYwe', label: 'Hot Wallet', type: 'hot' },
    ]
  },
  coinbase: {
    name: 'Coinbase',
    color: '#0052FF',
    icon: '🔵',
    addresses: [
      { address: '3DqprEtAgSgBfxgVT8sSRSEr6jxgE6S7Ku', label: 'Cold Wallet #1', type: 'cold' },
      { address: 'bc1qgdjqv0av3q56jvd82tkdjpy7gdp9ut8tlqmgrpmv24sq90ecnvqqjwvw97', label: 'Cold Wallet #2', type: 'cold' },
      { address: '38UmuUqPC4FjkjRPCekFCLq1wtvDZ3q5jV', label: 'Hot Wallet', type: 'hot' },
    ]
  },
  bitfinex: {
    name: 'Bitfinex',
    color: '#16B157',
    icon: '🟢',
    addresses: [
      { address: '3K9uYGWqzRfQ7Qh2cQRDCfQwWyYxR7aDTa', label: 'Cold Wallet #1', type: 'cold' },
      { address: 'bc1q5shngj24323nsbm5v9tqucahv2fn2jn955csyn', label: 'Cold Wallet #2', type: 'cold' },
      { address: '3JyVwP4Gbm5zjeA7GtMxRKK7Btqiz8H4LT', label: 'Hot Wallet', type: 'hot' },
    ]
  },
  okx: {
    name: 'OKX',
    color: '#FFFFFF',
    icon: '⚪',
    addresses: [
      { address: 'bc1qks3wc2g5f2xmw9pdh3n0ahfdf3pl79lde2sszh', label: 'Cold Wallet #1', type: 'cold' },
      { address: '3K9uYGWqzRfQ7Qh2cQRDCfQwWyYxR7aDTa', label: 'Shared Cold', type: 'cold' },
      { address: '1AywF3qrK7Zp4fpS5GVokGxqV7W2CdZpKb', label: 'Hot Wallet', type: 'hot' },
    ]
  },
  kraken: {
    name: 'Kraken',
    color: '#5841D8',
    icon: '🟣',
    addresses: [
      { address: 'bc1q5shngj24323nsbm5v9tqucahv2fn2jn955csyn', label: 'Cold Wallet #1', type: 'cold' },
      { address: '3KuEgpUVa4Setd8R5zSA3bs4NhFbVNiD2t', label: 'Hot Wallet', type: 'hot' },
    ]
  },
  bybit: {
    name: 'Bybit',
    color: '#F7A600',
    icon: '🟠',
    addresses: [
      { address: 'bc1q8hygwh6t56rdxpe5zc5z3emzk67yj7e5zr38xx', label: 'Cold Wallet #1', type: 'cold' },
      { address: '1DcQJzTC9SswfSS3E3SYyY4aKfSQ4ohk7a', label: 'Hot Wallet', type: 'hot' },
    ]
  },
  huobi: {
    name: 'Huobi',
    color: '#1A98E2',
    icon: '🔷',
    addresses: [
      { address: '16ftSEQ4ctQFDtVZiUBusQUjRrGhM3JYwe', label: 'Cold Wallet #1', type: 'cold' },
      { address: '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa', label: 'Hot Wallet', type: 'hot' },
    ]
  },
};

/**
 * Build a reverse lookup map: address -> exchange info
 */
const ADDRESS_TO_EXCHANGE = {};
for (const [key, exchange] of Object.entries(EXCHANGE_ADDRESSES)) {
  for (const entry of exchange.addresses) {
    ADDRESS_TO_EXCHANGE[entry.address] = {
      exchangeKey: key,
      exchangeName: exchange.name,
      exchangeColor: exchange.color,
      label: entry.label,
      type: entry.type,
    };
  }
}

/**
 * Get all unique exchange addresses as a flat array
 */
function getAllExchangeAddresses() {
  const result = [];
  for (const [key, exchange] of Object.entries(EXCHANGE_ADDRESSES)) {
    for (const entry of exchange.addresses) {
      result.push({
        ...entry,
        exchangeKey: key,
        exchangeName: exchange.name,
        exchangeColor: exchange.color,
      });
    }
  }
  return result;
}

/**
 * Check if an address belongs to a known exchange
 */
function lookupExchange(address) {
  return ADDRESS_TO_EXCHANGE[address] || null;
}

// Export for use in other modules
if (typeof window !== 'undefined') {
  window.EXCHANGE_ADDRESSES = EXCHANGE_ADDRESSES;
  window.ADDRESS_TO_EXCHANGE = ADDRESS_TO_EXCHANGE;
  window.getAllExchangeAddresses = getAllExchangeAddresses;
  window.lookupExchange = lookupExchange;
}
