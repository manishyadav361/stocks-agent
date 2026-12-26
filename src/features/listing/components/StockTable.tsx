"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { formatInr, formatSignedPct, formatVolume } from "@/lib/format";
import { Sparkline } from "./Sparkline";

export interface StockRow {
  symbol: string;
  name: string;
  quote: { price: number; changePct: number; volume: number } | null;
  sparkline: number[];
}

interface StockTableProps {
  rows: StockRow[];
}

function matchesQuery(row: StockRow, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return row.symbol.toLowerCase().includes(needle) || row.name.toLowerCase().includes(needle);
}

export function StockTable({ rows }: StockTableProps) {
  const [query, setQuery] = useState("");
  const visibleRows = useMemo(() => rows.filter((row) => matchesQuery(row, query)), [rows, query]);

  if (rows.length === 0) {
    return <p className="text-zinc-600 dark:text-zinc-400">No stocks are available right now.</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="stock-search" className="text-sm font-medium">
          Search stocks
        </label>
        <input
          id="stock-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by name or symbol"
          className="max-w-md rounded-md border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900"
        />
      </div>

      {visibleRows.length === 0 ? (
        <p className="text-zinc-600 dark:text-zinc-400">No stocks match &ldquo;{query.trim()}&rdquo;.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <caption className="sr-only">NSE stocks with latest price and change</caption>
            <thead className="border-b border-zinc-300 dark:border-zinc-700">
              <tr>
                <th scope="col" className="px-3 py-2 font-semibold">Stock</th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">Price</th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">Change</th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">Volume</th>
                <th scope="col" className="px-3 py-2 font-semibold">Last 30 days</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((row) => (
                <tr key={row.symbol} className="border-b border-zinc-200 dark:border-zinc-800">
                  <td className="px-3 py-3">
                    <Link href={`/stocks/${row.symbol}`} className="font-medium underline-offset-2 hover:underline">
                      {row.name}
                    </Link>
                    <span className="block text-xs text-zinc-600 dark:text-zinc-400">{row.symbol}</span>
                  </td>
                  {row.quote ? (
                    <>
                      <td className="px-3 py-3 text-right tabular-nums">{formatInr(row.quote.price)}</td>
                      <td
                        className={`px-3 py-3 text-right tabular-nums ${
                          row.quote.changePct >= 0
                            ? "text-emerald-700 dark:text-emerald-400"
                            : "text-red-700 dark:text-red-400"
                        }`}
                      >
                        {formatSignedPct(row.quote.changePct)}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">{formatVolume(row.quote.volume)}</td>
                    </>
                  ) : (
                    <td colSpan={3} className="px-3 py-3 text-right text-zinc-600 dark:text-zinc-400">
                      Data unavailable
                    </td>
                  )}
                  <td className="px-3 py-3">
                    {row.sparkline.length > 1 ? (
                      <Sparkline values={row.sparkline} label={`${row.name}, last 30 days`} />
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
