export type Bar = { date: string; open: number; high: number; low: number; close: number; volume: number };
export type Market = { symbol: string; name: string; currency: string; exchange: string; kind: 'equity'; provider: string; sourceUrl: string; fetchedAt: string; asOf: string; bars: Bar[]; availability?: 'cached-fallback' };
export type Evidence = { id: string; title: string; value: string; sourceUrl: string; asOf: string };
export type Opinion = { thesis: string; claims: { text: string; evidenceIds: string[] }[]; limitations: string[]; confidence: number };
export type Report = { version: 1; id: string; symbol: string; createdAt: string; scope: string; models: Record<'bull'|'bear'|'judge', string>; evidence: Evidence[]; market: Market; bull: Opinion; bear: Opinion; judge: Opinion & { verdict: 'bullish'|'bearish'|'mixed'|'insufficient-evidence' }; token?: TokenRecord };
export type SavedReport = { report: Report; hash: `0x${string}`; persistence: 'postgresql'|'local-file' };
export type TokenRecord = { contract_address: string; symbol: string; name: string; description?: string; multiplier?: string; nav_price?: string; nav_price_updated_at?: string; isin?: string; [key: string]: unknown };
