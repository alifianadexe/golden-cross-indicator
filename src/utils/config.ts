import { BotConfig, TokenPair } from "../types";

/**
 * Configuration management for the crypto golden cross indicator bot
 */
export class ConfigManager {
  /**
   * Load configuration from environment variables
   */
  static loadConfig(): BotConfig {
    // Validate required environment variables
    this.validateRequiredEnvVars();

    const config: BotConfig = {
      telegram: {
        botToken: process.env.TELEGRAM_BOT_TOKEN!,
        chatId: process.env.TELEGRAM_CHAT_ID!,
      },
      taapi: {
        apiKey: process.env.TAAPI_API_KEY!,
        baseUrl: "https://api.taapi.io",
      },
      trading: {
        checkIntervalMinutes: parseInt(
          process.env.CHECK_INTERVAL_MINUTES || "60"
        ),
        maxMarketCapUsd: parseInt(
          process.env.MAX_MARKET_CAP_USD || "1000000000"
        ), // $1B default
        tokens: this.parseTokenList(
          process.env.TOKENS || "BTC/USDT,ETH/USDT,SOL/USDT,SUI/USDT"
        ),
        timeframes: ["4h", "1d"],
      },
      indicators: {
        rsi: {
          length: parseInt(process.env.RSI_LENGTH || "10"),
          oversoldLevel: parseInt(process.env.RSI_OVERSOLD_LEVEL || "30"),
          weakTrendLevel: parseInt(process.env.RSI_WEAK_TREND_LEVEL || "50"),
        },
        stochastic: {
          length: parseInt(process.env.STOCH_LENGTH || "10"),
          kPeriod: parseInt(process.env.STOCH_K_PERIOD || "5"),
          dPeriod: parseInt(process.env.STOCH_D_PERIOD || "5"),
          oversoldLevel: parseInt(process.env.STOCH_OVERSOLD_LEVEL || "20"),
        },
      },
      debugMode: process.env.DEBUG_MODE?.toLowerCase() === "true",
    };

    return config;
  }

  /**
   * Validate that all required environment variables are set
   */
  private static validateRequiredEnvVars(): void {
    const required = [
      "TELEGRAM_BOT_TOKEN",
      "TELEGRAM_CHAT_ID",
      "TAAPI_API_KEY",
    ];

    const missing = required.filter((envVar) => !process.env[envVar]);

    if (missing.length > 0) {
      throw new Error(
        `Missing required environment variables: ${missing.join(", ")}`
      );
    }
  }

  /**
   * Parse token list from comma-separated string
   */
  private static parseTokenList(tokensString: string): string[] {
    return tokensString
      .split(",")
      .map((token) => token.trim())
      .filter((token) => token.length > 0);
  }

  /**
   * Get default token pairs with CoinGecko mappings
   */
  static getDefaultTokenPairs(): TokenPair[] {
    return [
      {
        symbol: "BTC/USDT",
        base: "BTC",
        quote: "USDT",
        coinGeckoId: "bitcoin",
      },
      {
        symbol: "ETH/USDT",
        base: "ETH",
        quote: "USDT",
        coinGeckoId: "ethereum",
      },
      {
        symbol: "BNB/USDT",
        base: "BNB",
        quote: "USDT",
        coinGeckoId: "binancecoin",
      },
      { symbol: "SOL/USDT", base: "SOL", quote: "USDT", coinGeckoId: "solana" },
      { symbol: "XRP/USDT", base: "XRP", quote: "USDT", coinGeckoId: "ripple" },
      { symbol: "TRX/USDT", base: "TRX", quote: "USDT", coinGeckoId: "tron" },

      {
        symbol: "DOGE/USDT",
        base: "DOGE",
        quote: "USDT",
        coinGeckoId: "dogecoin",
      },
      {
        symbol: "BCH/USDT",
        base: "BCH",
        quote: "USDT",
        coinGeckoId: "bitcoin-cash",
      },
      {
        symbol: "LTC/USDT",
        base: "LTC",
        quote: "USDT",
        coinGeckoId: "litecoin",
      },
      {
        symbol: "XLM/USDT",
        base: "XLM",
        quote: "USDT",
        coinGeckoId: "stellar",
      },
      {
        symbol: "LINK/USDT",
        base: "LINK",
        quote: "USDT",
        coinGeckoId: "chainlink",
      },
      {
        symbol: "DOT/USDT",
        base: "DOT",
        quote: "USDT",
        coinGeckoId: "polkadot",
      },
      {
        symbol: "UNI/USDT",
        base: "UNI",
        quote: "USDT",
        coinGeckoId: "uniswap",
      },
      {
        symbol: "ICP/USDT",
        base: "ICP",
        quote: "USDT",
        coinGeckoId: "internet-computer",
      },
      {
        symbol: "FTT/USDT",
        base: "FTT",
        quote: "USDT",
        coinGeckoId: "ftx-token",
      },
      { symbol: "NEAR/USDT", base: "NEAR", quote: "USDT", coinGeckoId: "near" },
      { symbol: "MKR/USDT", base: "MKR", quote: "USDT", coinGeckoId: "maker" },
      {
        symbol: "LDO/USDT",
        base: "LDO",
        quote: "USDT",
        coinGeckoId: "lido-dao",
      },
      {
        symbol: "SNX/USDT",
        base: "SNX",
        quote: "USDT",
        coinGeckoId: "synthetix-network-token",
      },
      { symbol: "AAVE/USDT", base: "AAVE", quote: "USDT", coinGeckoId: "aave" },
      {
        symbol: "GRT/USDT",
        base: "GRT",
        quote: "USDT",
        coinGeckoId: "the-graph",
      },
      {
        symbol: "SAND/USDT",
        base: "SAND",
        quote: "USDT",
        coinGeckoId: "the-sandbox",
      },
      {
        symbol: "AXS/USDT",
        base: "AXS",
        quote: "USDT",
        coinGeckoId: "axie-infinity",
      },
      {
        symbol: "MANA/USDT",
        base: "MANA",
        quote: "USDT",
        coinGeckoId: "decentraland",
      },
      { symbol: "CHZ/USDT", base: "CHZ", quote: "USDT", coinGeckoId: "chiliz" },
      {
        symbol: "VET/USDT",
        base: "VET",
        quote: "USDT",
        coinGeckoId: "vechain",
      },
      {
        symbol: "THETA/USDT",
        base: "THETA",
        quote: "USDT",
        coinGeckoId: "theta-token",
      },
      {
        symbol: "FIL/USDT",
        base: "FIL",
        quote: "USDT",
        coinGeckoId: "filecoin",
      },
      {
        symbol: "ICP/USDT",
        base: "ICP",
        quote: "USDT",
        coinGeckoId: "internet-computer",
      },
      { symbol: "FRAX/USDT", base: "FRAX", quote: "USDT", coinGeckoId: "frax" },
      {
        symbol: "TON/USDT",
        base: "TON",
        quote: "USDT",
        coinGeckoId: "toncoin",
      },
      { symbol: "APT/USDT", base: "APT", quote: "USDT", coinGeckoId: "aptos" },
      {
        symbol: "LUNC/USDT",
        base: "LUNC",
        quote: "USDT",
        coinGeckoId: "terra-luna",
      },
      { symbol: "XMR/USDT", base: "XMR", quote: "USDT", coinGeckoId: "monero" },
      { symbol: "EOS/USDT", base: "EOS", quote: "USDT", coinGeckoId: "eos" },
      {
        symbol: "KLAY/USDT",
        base: "KLAY",
        quote: "USDT",
        coinGeckoId: "klay-token",
      },
      {
        symbol: "QNT/USDT",
        base: "QNT",
        quote: "USDT",
        coinGeckoId: "quant-network",
      },
      { symbol: "ZEC/USDT", base: "ZEC", quote: "USDT", coinGeckoId: "zcash" },
      {
        symbol: "HT/USDT",
        base: "HT",
        quote: "USDT",
        coinGeckoId: "huobi-token",
      },
      {
        symbol: "ADA/USDT",
        base: "ADA",
        quote: "USDT",
        coinGeckoId: "cardano",
      },
      {
        symbol: "HYPE/USDT",
        base: "HYPE",
        quote: "USDT",
        coinGeckoId: "hyperliquid",
      },
      { symbol: "SUI/USDT", base: "SUI", quote: "USDT", coinGeckoId: "sui" },
      {
        symbol: "AVAX/USDT",
        base: "AVAX",
        quote: "USDT",
        coinGeckoId: "avalanche-2",
      },
      {
        symbol: "CRO/USDT",
        base: "CRO",
        quote: "USDT",
        coinGeckoId: "crypto-com",
      },
      {
        symbol: "ASTR/USDT",
        base: "ASTR",
        quote: "USDT",
        coinGeckoId: "aster-2",
      },
    ];
  }

  /**
   * Create token pairs from symbol list
   */
  static createTokenPairs(symbols: string[]): TokenPair[] {
    const defaultPairs = this.getDefaultTokenPairs();
    const defaultPairMap = new Map(defaultPairs.map((p) => [p.symbol, p]));

    return symbols.map((symbol) => {
      // Check if we have a default mapping
      if (defaultPairMap.has(symbol)) {
        return defaultPairMap.get(symbol)!;
      }

      // Create a basic pair structure
      const [base, quote] = symbol.split("/");
      return {
        symbol,
        base: base || "",
        quote: quote || "USDT",
      };
    });
  }

  /**
   * Validate configuration values
   */
  static validateConfig(config: BotConfig): {
    valid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    // Validate Telegram config
    if (!config.telegram.botToken || config.telegram.botToken.length < 10) {
      errors.push("Invalid Telegram bot token");
    }

    if (!config.telegram.chatId) {
      errors.push("Telegram chat ID is required");
    }

    // Validate TAAPI config
    if (!config.taapi.apiKey || config.taapi.apiKey.length < 10) {
      errors.push("Invalid TAAPI API key");
    }

    // Validate trading config
    if (
      config.trading.checkIntervalMinutes < 1 ||
      config.trading.checkIntervalMinutes > 1440
    ) {
      errors.push("Check interval should be between 1 and 1440 minutes");
    }

    if (config.trading.maxMarketCapUsd < 1000000) {
      errors.push("Maximum market cap should be at least $1,000,000");
    }

    if (config.trading.tokens.length === 0) {
      errors.push("At least one token must be specified");
    }

    if (config.trading.timeframes.length === 0) {
      errors.push("At least one timeframe must be specified");
    }

    // Validate indicator config
    if (
      config.indicators.rsi.length < 1 ||
      config.indicators.rsi.length > 100
    ) {
      errors.push("RSI length should be between 1 and 100");
    }

    if (
      config.indicators.rsi.oversoldLevel < 1 ||
      config.indicators.rsi.oversoldLevel > 99
    ) {
      errors.push("RSI oversold level should be between 1 and 99");
    }

    if (
      config.indicators.rsi.weakTrendLevel < 1 ||
      config.indicators.rsi.weakTrendLevel > 99
    ) {
      errors.push("RSI weak trend level should be between 1 and 99");
    }

    if (
      config.indicators.stochastic.length < 1 ||
      config.indicators.stochastic.length > 100
    ) {
      errors.push("Stochastic length should be between 1 and 100");
    }

    if (
      config.indicators.stochastic.kPeriod < 1 ||
      config.indicators.stochastic.kPeriod > 50
    ) {
      errors.push("Stochastic K period should be between 1 and 50");
    }

    if (
      config.indicators.stochastic.dPeriod < 1 ||
      config.indicators.stochastic.dPeriod > 50
    ) {
      errors.push("Stochastic D period should be between 1 and 50");
    }

    if (
      config.indicators.stochastic.oversoldLevel < 1 ||
      config.indicators.stochastic.oversoldLevel > 99
    ) {
      errors.push("Stochastic oversold level should be between 1 and 99");
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Get configuration summary for logging
   */
  static getConfigSummary(config: BotConfig): string {
    const summary = {
      "Check Interval": `${config.trading.checkIntervalMinutes} minutes`,
      "Max Market Cap": `$${(
        config.trading.maxMarketCapUsd / 1_000_000
      ).toFixed(0)}M`,
      Tokens: config.trading.tokens.join(", "),
      Timeframes: config.trading.timeframes.join(", "),
      "RSI Length": config.indicators.rsi.length,
      "RSI Oversold": config.indicators.rsi.oversoldLevel,
      "RSI Weak Trend": config.indicators.rsi.weakTrendLevel,
      "Stoch Length": config.indicators.stochastic.length,
      "Stoch K/D": `${config.indicators.stochastic.kPeriod}/${config.indicators.stochastic.dPeriod}`,
      "Stoch Oversold": config.indicators.stochastic.oversoldLevel,
      "Debug Mode": config.debugMode ? "Enabled" : "Disabled",
    };

    return Object.entries(summary)
      .map(([key, value]) => `${key}: ${value}`)
      .join("\n");
  }

  /**
   * Create example .env content
   */
  static createExampleEnv(): string {
    return `# Telegram Bot Configuration
TELEGRAM_BOT_TOKEN=your_telegram_bot_token_here
TELEGRAM_CHAT_ID=your_telegram_chat_id_here

# TAAPI.io API Configuration  
TAAPI_API_KEY=your_taapi_api_key_here

# Trading Configuration
CHECK_INTERVAL_MINUTES=60
MAX_MARKET_CAP_USD=1000000000
TOKENS=BTC/USDT,ETH/USDT,SOL/USDT,SUI/USDT,ADA/USDT

# RSI Indicator Settings
RSI_LENGTH=10
RSI_OVERSOLD_LEVEL=30
RSI_WEAK_TREND_LEVEL=50

# Stochastic Indicator Settings
STOCH_LENGTH=10
STOCH_K_PERIOD=5
STOCH_D_PERIOD=5
STOCH_OVERSOLD_LEVEL=20

# Debug Mode
DEBUG_MODE=true`;
  }
}
