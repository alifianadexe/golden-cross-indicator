/**
 * Interface definitions for the crypto golden cross indicator bot
 */

// TAAPI.io API Response Interfaces
export interface TaapiIndicatorResponse {
  value: number;
  backtrack?: number;
}

export interface TaapiStochasticResponse {
  valueK: number;
  valueD: number;
  backtrack?: number;
}

export interface TaapiErrorResponse {
  error: string;
  message?: string;
}

// CoinGecko API Response Interfaces
export interface CoinGeckoMarketData {
  id: string;
  symbol: string;
  name: string;
  current_price: number;
  market_cap: number;
  market_cap_rank: number;
  price_change_percentage_24h: number;
  market_data?: {
    market_cap?: {
      usd?: number;
    };
  };
}

export interface CoinGeckoApiResponse {
  data: CoinGeckoMarketData[];
  status: {
    timestamp: string;
    error_code: number;
    error_message?: string;
  };
}

// Bot Configuration Interfaces
export interface BotConfig {
  telegram: {
    botToken: string;
    chatId: string;
  };
  taapi: {
    apiKey: string;
    baseUrl: string;
  };
  trading: {
    checkIntervalMinutes: number;
    maxMarketCapUsd: number;
    tokens: string[];
    timeframes: string[];
  };
  indicators: {
    rsi: {
      length: number;
      oversoldLevel: number;
      weakTrendLevel: number;
    };
    stochastic: {
      length: number;
      kPeriod: number;
      dPeriod: number;
      oversoldLevel: number;
    };
  };
  debugMode: boolean;
}

// Signal Detection Interfaces
export interface TokenAnalysis {
  symbol: string;
  timeframe: string;
  rsi: number;
  stochasticK: number;
  stochasticD: number;
  marketCap?: number;
  timestamp: Date;
}

export interface GoldenCrossSignal {
  symbol: string;
  analysis4h: TokenAnalysis;
  analysis1d: TokenAnalysis;
  signalStrength: 'weak' | 'moderate' | 'strong';
  conditions: {
    rsiOversold: boolean;
    rsiWeakTrend: boolean;
    stochasticOversold: boolean;
    stochasticCrossover: boolean;
    marketCapFilter: boolean;
  };
  timestamp: Date;
}

// Telegram Message Interface
export interface TelegramMessage {
  chat_id: string;
  text: string;
  parse_mode?: 'HTML' | 'Markdown';
  disable_web_page_preview?: boolean;
}

// API Response Wrappers
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  statusCode?: number;
}

// Service Result Types
export type ServiceResult<T> = Promise<ApiResponse<T>>;

// Token pair information
export interface TokenPair {
  symbol: string;
  base: string;
  quote: string;
  coinGeckoId?: string | null;
}