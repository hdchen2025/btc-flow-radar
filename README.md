# BTC Flow Radar 🛰️

Bitcoin Exchange Address Tracking System — a pure static website that tracks BTC exchange wallets, monitors large transfers, and visualizes fund flows.

## Features

### 📊 Exchange Dashboard
- Monitors 7 major exchanges (Binance, Coinbase, Bitfinex, OKX, Kraken, Bybit, Huobi)
- Real-time balance for each exchange's known addresses
- 24h net inflow/outflow tracking
- Click any exchange card for detailed address breakdown

### 🐋 Large Transfer Monitor
- Customizable threshold (default: 100 BTC)
- Scans all exchange addresses for recent whale movements
- Tags transactions with source/destination exchange
- Shows USD value of each transfer

### 🌊 Fund Flow Visualization
- Force-directed graph of address-to-address flows
- Highlights exchange-to-exchange transfers
- Edge thickness indicates transfer volume
- Detailed flow summary table

### 🔎 Address Lookup
- Query any BTC address (Legacy, SegWit, or Native SegWit)
- Balance, total received/sent, transaction count
- Exchange label detection for known addresses
- Recent transaction list with direction indicators
- "Load more" pagination

## Data Sources (all free, no API key required)

1. **mempool.space** (primary) — `https://mempool.space/api/`
2. **blockstream.info** (fallback) — `https://blockstream.info/api/`
3. **blockchain.info** (fallback + price) — `https://blockchain.info/`

Automatic source failover: if one API is down, the app tries the next.

## Tech Stack

- Pure HTML + CSS + JavaScript (no build step)
- Chart.js via CDN (ready for chart integration)
- D3.js force-directed graph (custom SVG implementation)
- Responsive dark theme with CSS variables
- Deployable to GitHub Pages, Netlify, or any static host

## File Structure

```
btc-flow-radar/
├── index.html          # Main page
├── css/
│   └── style.css       # Dark theme styling
├── js/
│   ├── app.js          # Main app logic, tabs, price
│   ├── api.js          # Multi-source API layer
│   ├── exchanges.js    # Exchange address database
│   ├── utils.js        # Formatting helpers
│   ├── dashboard.js    # Exchange monitoring
│   ├── lookup.js       # Single address search
│   ├── whale-alert.js  # Large transfer scanner
│   └── flow-chart.js   # Fund flow graph
└── README.md
```

## Local Development

```bash
cd btc-flow-radar
python3 -m http.server 8080
# Open http://localhost:8080
```

## Deployment

### GitHub Pages
```bash
git init
git add .
git commit -m "Initial commit: BTC Flow Radar"
git remote add origin https://github.com/hdchen2025/btc-flow-radar.git
git push -u origin main
# Enable GitHub Pages in repo settings → Pages → Source: main branch
```

## Disclaimer

Exchange addresses change frequently. The addresses in this project are publicly known representative addresses for educational purposes. Always verify with on-chain analytics platforms before making financial decisions.

## License

MIT
