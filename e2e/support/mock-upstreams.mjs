// Deterministic stand-ins for the market-data feed and the Claude Messages API.
// Used only by Playwright: no real network calls or API keys are needed for e2e runs.
import { createServer } from "node:http";

const PORT = Number(process.env.MOCK_PORT ?? 4010);
const LAST_TRADING_DAY_UTC = Date.UTC(2026, 11, 25);

function hashString(value) {
  let hash = 2166136261;
  for (const char of value) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed) {
  let state = seed;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildChart(symbol) {
  const seed = hashString(symbol);
  const random = mulberry32(seed);
  const days = [];
  let cursor = LAST_TRADING_DAY_UTC;
  while (days.length < 260) {
    const weekday = new Date(cursor).getUTCDay();
    if (weekday !== 0 && weekday !== 6) days.push(cursor);
    cursor -= 86400000;
  }
  days.reverse();

  let close = 200 + (seed % 2500);
  const timestamp = [];
  const open = [];
  const high = [];
  const low = [];
  const closes = [];
  const volume = [];
  for (const day of days) {
    const dayOpen = close;
    close = dayOpen * (1 + (random() - 0.5) * 0.03);
    timestamp.push(day / 1000 + 10 * 3600);
    open.push(Number(dayOpen.toFixed(2)));
    high.push(Number((Math.max(dayOpen, close) * (1 + random() * 0.01)).toFixed(2)));
    low.push(Number((Math.min(dayOpen, close) * (1 - random() * 0.01)).toFixed(2)));
    closes.push(Number(close.toFixed(2)));
    volume.push(Math.round(1_000_000 + random() * 5_000_000));
  }

  const last = closes.length - 1;
  const yearCloses = closes.slice(-252);
  return {
    chart: {
      result: [
        {
          meta: {
            currency: "INR",
            symbol: `${symbol}.NS`,
            regularMarketPrice: closes[last],
            regularMarketTime: timestamp[last],
            regularMarketDayHigh: high[last],
            regularMarketDayLow: low[last],
            regularMarketVolume: volume[last],
            fiftyTwoWeekHigh: Math.max(...yearCloses),
            fiftyTwoWeekLow: Math.min(...yearCloses),
          },
          timestamp,
          indicators: { quote: [{ open, high, low, close: closes, volume }] },
        },
      ],
      error: null,
    },
  };
}

function textMessage(text) {
  return {
    id: "msg_mock",
    type: "message",
    role: "assistant",
    model: "mock",
    content: [{ type: "text", text }],
    stop_reason: "end_turn",
    stop_sequence: null,
    usage: { input_tokens: 1, output_tokens: 1 },
  };
}

function toolUseMessage(symbol) {
  return {
    id: "msg_mock_tool",
    type: "message",
    role: "assistant",
    model: "mock",
    content: [
      { type: "tool_use", id: "toolu_mock_1", name: "get_stock_snapshot", input: { symbol } },
    ],
    stop_reason: "tool_use",
    stop_sequence: null,
    usage: { input_tokens: 1, output_tokens: 1 },
  };
}

function handleMessages(body) {
  const messages = body.messages ?? [];
  const last = messages[messages.length - 1];
  const hasToolResult = Array.isArray(last?.content) && last.content.some((block) => block.type === "tool_result");
  if (hasToolResult) {
    return textMessage("Mock answer: comparison complete.");
  }

  const question = typeof last?.content === "string" ? last.content : "";
  const compare = question.match(/[Cc]ompare\s+(?:with\s+)?([A-Z]{2,})\b/);
  if (compare) {
    return toolUseMessage(compare[1]);
  }

  const price = /"price":\s*([\d.]+)/.exec(body.system ?? "")?.[1] ?? "unknown";
  const asOf = /"asOf":\s*"([^"]+)"/.exec(body.system ?? "")?.[1] ?? "unknown";
  return textMessage(`Mock answer: last price ${price} as of ${asOf}.`);
}

const server = createServer((request, response) => {
  const url = new URL(request.url ?? "/", `http://localhost:${PORT}`);

  if (request.method === "GET" && url.pathname === "/health") {
    response.writeHead(200, { "Content-Type": "text/plain" });
    response.end("ok");
    return;
  }

  const chartMatch = /^\/v8\/finance\/chart\/([A-Z]+)\.NS$/.exec(url.pathname);
  if (request.method === "GET" && chartMatch) {
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify(buildChart(chartMatch[1])));
    return;
  }

  if (request.method === "POST" && url.pathname === "/v1/messages") {
    let raw = "";
    request.on("data", (chunk) => (raw += chunk));
    request.on("end", () => {
      const body = JSON.parse(raw || "{}");
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(JSON.stringify(handleMessages(body)));
    });
    return;
  }

  response.writeHead(404, { "Content-Type": "application/json" });
  response.end(JSON.stringify({ error: "not mocked" }));
});

server.listen(PORT, () => {
  console.log(`Mock upstreams listening on http://localhost:${PORT}`);
});
