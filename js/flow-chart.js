/**
 * BTC Flow Radar - Fund Flow Chart Module
 * Uses D3.js force-directed graph to visualize fund flows
 */

const FlowChart = (() => {
  function init() {
    renderShell();
  }

  function renderShell() {
    const container = document.getElementById('tab-flow');
    container.innerHTML = `
      <div class="flow-controls">
        <p class="muted">Enter a BTC address to trace fund flows between exchanges.</p>
        <div class="control-group">
          <input type="text" id="flow-input" placeholder="Paste BTC address..." class="input-text" />
          <button class="btn btn-primary" onclick="FlowChart.trace()">🌊 Trace Flow</button>
        </div>
        <p class="muted small">Or try a preset exchange address:
          <a href="#" class="addr-link" onclick="document.getElementById('flow-input').value='34xp4gRo8J3yM3k6f28b5g7N5eRhKGMK1A';FlowChart.trace();return false">Binance Cold</a> ·
          <a href="#" class="addr-link" onclick="document.getElementById('flow-input').value='3DqprEtAgSgBfxgVT8sSRSEr6jxgE6S7Ku';FlowChart.trace();return false">Coinbase</a>
        </p>
      </div>
      <div id="flow-result"></div>
    `;
  }

  async function trace() {
    const input = document.getElementById('flow-input');
    const addr = input.value.trim();
    const resultEl = document.getElementById('flow-result');

    if (!addr) {
      Utils.showToast('Please enter an address', 'error');
      return;
    }

    resultEl.innerHTML = Utils.loadingSpinner('Tracing fund flows...');

    try {
      // Fetch transactions
      const txs = await API.getAddressTxs(addr, 30);
      
      if (txs.length === 0) {
        resultEl.innerHTML = '<p class="muted center">No transactions found for this address.</p>';
        return;
      }

      // Build nodes and edges
      const nodes = [];
      const edges = [];
      const nodeMap = new Map();

      function addNode(address, label, isExchange, exchangeName, color) {
        if (!nodeMap.has(address)) {
          nodeMap.set(address, true);
          nodes.push({ id: address, label, isExchange, exchangeName, color });
        }
      }

      // Add the source address
      const sourceExchange = lookupExchange(addr);
      const sourceLabel = sourceExchange ? sourceExchange.exchangeName : Utils.shortAddr(addr);
      const sourceColor = sourceExchange ? sourceExchange.exchangeColor : '#ff9500';
      addNode(addr, sourceLabel, !!sourceExchange, sourceExchange?.exchangeName, sourceColor);

      // Process transactions
      for (const tx of txs) {
        for (const counterAddr of (tx.counterAddresses || [])) {
          const counterEx = lookupExchange(counterAddr);
          const counterLabel = counterEx ? counterEx.exchangeName : Utils.shortAddr(counterAddr);
          const counterColor = counterEx ? counterEx.exchangeColor : '#555';
          addNode(counterAddr, counterLabel, !!counterEx, counterEx?.exchangeName, counterColor);

          // Create edge
          const fromNode = tx.direction === 'sent' ? addr : counterAddr;
          const toNode = tx.direction === 'sent' ? counterAddr : addr;
          
          edges.push({
            source: fromNode,
            target: toNode,
            value: tx.value,
            txid: tx.txid,
            time: tx.time,
          });
        }
      }

      // Aggregate edges (combine multiple txs between same pair)
      const edgeMap = new Map();
      for (const edge of edges) {
        const key = `${edge.source}->${edge.target}`;
        if (edgeMap.has(key)) {
          edgeMap.get(key).value += edge.value;
          edgeMap.get(key).count++;
        } else {
          edgeMap.set(key, { ...edge, count: 1 });
        }
      }
      const aggregatedEdges = Array.from(edgeMap.values());

      renderGraph(nodes, aggregatedEdges, addr);
    } catch (e) {
      resultEl.innerHTML = `<div class="error-box"><p>❌ ${e.message}</p></div>`;
    }
  }

  function renderGraph(nodes, edges, centerAddr) {
    const resultEl = document.getElementById('flow-result');

    const price = App.getPrice();
    const width = Math.min(900, window.innerWidth - 40);
    const height = 450;

    // SVG-based force graph
    const exchangeNodes = nodes.filter(n => n.isExchange);
    const unknownNodes = nodes.filter(n => !n.isExchange);

    resultEl.innerHTML = `
      <h4>Fund Flow Graph — ${nodes.length} addresses, ${edges.length} flows</h4>
      <div class="flow-stats">
        ${exchangeNodes.map(n => `
          <div class="flow-stat" style="color:${n.color}">
            ● ${n.exchangeName || n.label}
          </div>
        `).join('')}
        <div class="flow-stat" style="color:#555">● Unknown addresses (${unknownNodes.length})</div>
      </div>
      <svg id="flow-svg" width="${width}" height="${height}" class="flow-svg"></svg>
      <div class="flow-edge-list">
        <table class="flow-table">
          <thead><tr><th>From</th><th>To</th><th>Amount (BTC)</th><th>USD</th><th>Txs</th></tr></thead>
          <tbody>
            ${edges.sort((a, b) => b.value - a.value).map(e => {
              const fromNode = nodes.find(n => n.id === e.source);
              const toNode = nodes.find(n => n.id === e.target);
              return `
                <tr>
                  <td style="color:${fromNode?.color || '#555'}">${fromNode?.label || Utils.shortAddr(e.source)}</td>
                  <td style="color:${toNode?.color || '#555'}">${toNode?.label || Utils.shortAddr(e.target)}</td>
                  <td>${Utils.formatBTCShort(e.value)}</td>
                  <td>${Utils.formatUSD(Utils.satsToUSD(e.value, price.usd))}</td>
                  <td>${e.count}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;

    // Simple SVG force-directed layout
    drawForceGraph(nodes, edges, centerAddr, width, height);
  }

  function drawForceGraph(nodes, edges, centerAddr, width, height) {
    const svg = document.getElementById('flow-svg');
    if (!svg) return;

    // Initialize positions
    nodes.forEach((node, i) => {
      if (node.id === centerAddr) {
        node.x = width / 2;
        node.y = height / 2;
      } else {
        const angle = (i / nodes.length) * 2 * Math.PI;
        node.x = width / 2 + Math.cos(angle) * 150;
        node.y = height / 2 + Math.sin(angle) * 150;
      }
      node.vx = 0;
      node.vy = 0;
    });

    // Simple force simulation (a few iterations)
    const iterations = 100;
    const k = 80; // spring length
    const repulsion = 8000;

    for (let iter = 0; iter < iterations; iter++) {
      // Repulsive forces between nodes
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          let dx = nodes[i].x - nodes[j].x;
          let dy = nodes[i].y - nodes[j].y;
          let dist = Math.sqrt(dx * dx + dy * dy) || 1;
          let force = repulsion / (dist * dist);
          let fx = (dx / dist) * force;
          let fy = (dy / dist) * force;
          nodes[i].vx += fx;
          nodes[i].vy += fy;
          nodes[j].vx -= fx;
          nodes[j].vy -= fy;
        }
      }

      // Attractive forces along edges
      for (const edge of edges) {
        const source = nodes.find(n => n.id === edge.source);
        const target = nodes.find(n => n.id === edge.target);
        if (!source || !target) continue;
        let dx = target.x - source.x;
        let dy = target.y - source.y;
        let dist = Math.sqrt(dx * dx + dy * dy) || 1;
        let force = (dist - k) * 0.05;
        let fx = (dx / dist) * force;
        let fy = (dy / dist) * force;
        source.vx += fx;
        source.vy += fy;
        target.vx -= fx;
        target.vy -= fy;
      }

      // Apply velocity with damping
      const centerForce = 0.01;
      for (const node of nodes) {
        node.vx *= 0.9;
        node.vy *= 0.9;
        // Center gravity
        node.vx += (width / 2 - node.x) * centerForce;
        node.vy += (height / 2 - node.y) * centerForce;
        node.x += node.vx * 0.1;
        node.y += node.vy * 0.1;
        // Boundary
        node.x = Math.max(40, Math.min(width - 40, node.x));
        node.y = Math.max(30, Math.min(height - 30, node.y));
      }
    }

    // Draw edges
    let svgContent = '';
    
    // Defs for arrowhead
    svgContent += `
      <defs>
        <marker id="arrow" markerWidth="10" markerHeight="10" refX="20" refY="3" orient="auto" markerUnits="strokeWidth">
          <path d="M0,0 L0,6 L9,3 z" fill="#666"/>
        </marker>
      </defs>
    `;

    // Edge widths based on value
    const maxVal = Math.max(...edges.map(e => e.value), 1);
    
    for (const edge of edges) {
      const source = nodes.find(n => n.id === edge.source);
      const target = nodes.find(n => n.id === edge.target);
      if (!source || !target) continue;
      const widthRatio = Math.max(1, Math.min(6, (edge.value / maxVal) * 6));
      svgContent += `
        <line x1="${source.x}" y1="${source.y}" x2="${target.x}" y2="${target.y}"
          stroke="rgba(100,200,100,0.4)" stroke-width="${widthRatio}"
          marker-end="url(#arrow)"/>
      `;
    }

    // Draw nodes
    for (const node of nodes) {
      const r = node.id === centerAddr ? 18 : (node.isExchange ? 14 : 8);
      svgContent += `
        <circle cx="${node.x}" cy="${node.y}" r="${r}"
          fill="${node.color || '#555'}" fill-opacity="${node.isExchange ? 0.9 : 0.5}"
          stroke="${node.color || '#555'}" stroke-width="2"/>
        <text x="${node.x}" y="${node.y + r + 14}" text-anchor="middle"
          fill="${node.isExchange ? node.color : '#888'}" font-size="${node.isExchange ? 12 : 9}">
          ${node.label.length > 15 ? node.label.substring(0, 13) + '..' : node.label}
        </text>
      `;
    }

    svg.innerHTML = svgContent;
  }

  return { init, trace };
})();

if (typeof window !== 'undefined') {
  window.FlowChart = FlowChart;
}
