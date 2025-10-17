import axios, { AxiosInstance, AxiosError } from 'axios';
import { CoinGeckoMarketData, ServiceResult, TokenPair } from '../types';

/**
 * Service for fetching market cap data from CoinGecko API
 */
export class CoinGeckoService {
  private readonly client: AxiosInstance;
  private readonly baseUrl = 'https://api.coingecko.com/api/v3';
  private readonly cache = new Map<string, { data: number; timestamp: number }>();
  private readonly cacheTimeout = 300000; // 5 minutes cache

  constructor() {
    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: 10000,
      headers: {
        'Accept': 'application/json',
      },
    });

    // Add rate limiting
    this.client.interceptors.request.use(async (config) => {
      // Add small delay to respect rate limits (free tier: 30 calls/min)
      await new Promise(resolve => setTimeout(resolve, 2000));
      return config;
    });
  }

  /**
   * Get market cap for a single coin by its CoinGecko ID
   */
  async getMarketCap(coinId: string): ServiceResult<number> {
    try {
      // Check cache first
      const cacheKey = coinId.toLowerCase();
      const cached = this.cache.get(cacheKey);
      
      if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
        return {
          success: true,
          data: cached.data,
        };
      }

      const response = await this.client.get<CoinGeckoMarketData>(`/coins/${coinId}`, {
        params: {
          localization: false,
          tickers: false,
          market_data: true,
          community_data: false,
          developer_data: false,
          sparkline: false,
        },
      });

      const marketCap = response.data.market_data?.market_cap?.usd;
      
      if (typeof marketCap !== 'number') {
        return {
          success: false,
          error: `Market cap data not available for ${coinId}`,
        };
      }

      // Cache the result
      this.cache.set(cacheKey, {
        data: marketCap,
        timestamp: Date.now(),
      });

      return {
        success: true,
        data: marketCap,
        statusCode: response.status,
      };
    } catch (error) {
      return this.handleError(error, `Failed to fetch market cap for ${coinId}`);
    }
  }

  /**
   * Get market caps for multiple coins
   */
  async getBatchMarketCaps(coinIds: string[]): ServiceResult<Record<string, number>> {
    try {
      const results: Record<string, number> = {};
      const uncachedIds: string[] = [];

      // Check cache for each coin
      for (const coinId of coinIds) {
        const cacheKey = coinId.toLowerCase();
        const cached = this.cache.get(cacheKey);
        
        if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
          results[coinId] = cached.data;
        } else {
          uncachedIds.push(coinId);
        }
      }

      // Fetch uncached data
      if (uncachedIds.length > 0) {
        const response = await this.client.get('/coins/markets', {
          params: {
            vs_currency: 'usd',
            ids: uncachedIds.join(','),
            order: 'market_cap_desc',
            per_page: uncachedIds.length,
            page: 1,
            sparkline: false,
            price_change_percentage: '24h',
          },
        });

        const coins: CoinGeckoMarketData[] = response.data;

        for (const coin of coins) {
          if (coin.market_cap) {
            results[coin.id] = coin.market_cap;
            
            // Cache the result
            this.cache.set(coin.id.toLowerCase(), {
              data: coin.market_cap,
              timestamp: Date.now(),
            });
          }
        }
      }

      return {
        success: true,
        data: results,
      };
    } catch (error) {
      return this.handleError(error, 'Failed to fetch batch market caps');
    }
  }

  /**
   * Search for coins by symbol to get CoinGecko IDs
   */
  async searchCoinBySymbol(symbol: string): ServiceResult<string | null> {
    try {
      // Remove /USDT, /USD, etc. from symbol
      const cleanSymbol = symbol.replace(/\/.*$/, '').toLowerCase();

      const response = await this.client.get('/search', {
        params: {
          query: cleanSymbol,
        },
      });

      const coins = response.data.coins || [];
      
      // Look for exact symbol match
      const exactMatch = coins.find((coin: any) => 
        coin.symbol?.toLowerCase() === cleanSymbol
      );

      if (exactMatch) {
        return {
          success: true,
          data: exactMatch.id,
        };
      }

      // If no exact match, return the first result if available
      if (coins.length > 0) {
        return {
          success: true,
          data: coins[0].id,
        };
      }

      return {
        success: true,
        data: null,
      };
    } catch (error) {
      return this.handleError(error, `Failed to search for coin ${symbol}`);
    }
  }

  /**
   * Get market cap for a trading pair symbol (e.g., "BTC/USDT")
   */
  async getMarketCapBySymbol(symbol: string): ServiceResult<number | null> {
    try {
      // First try to get CoinGecko ID from known mappings
      const coinGeckoId = this.getCoinGeckoIdFromSymbol(symbol);
      
      if (coinGeckoId) {
        const result = await this.getMarketCap(coinGeckoId);
        if (result.success) {
          return result;
        }
      }

      // If not found in mappings, search by symbol
      const searchResult = await this.searchCoinBySymbol(symbol);
      
      if (!searchResult.success || !searchResult.data) {
        return {
          success: true,
          data: null,
        };
      }

      return this.getMarketCap(searchResult.data);
    } catch (error) {
      return this.handleError(error, `Failed to get market cap for symbol ${symbol}`);
    }
  }

  /**
   * Filter tokens by market cap threshold
   */
  async filterByMarketCap(
    tokenPairs: TokenPair[],
    maxMarketCap: number
  ): ServiceResult<TokenPair[]> {
    try {
      const filteredPairs: TokenPair[] = [];

      for (const pair of tokenPairs) {
        const marketCapResult = await this.getMarketCapBySymbol(pair.symbol);
        
        if (marketCapResult.success && marketCapResult.data) {
          if (marketCapResult.data <= maxMarketCap) {
            filteredPairs.push({
              ...pair,
              coinGeckoId: this.getCoinGeckoIdFromSymbol(pair.symbol) || undefined,
            });
          }
        } else {
          // If we can't get market cap data, include it anyway (might be a new token)
          console.warn(`Could not get market cap for ${pair.symbol}, including anyway`);
          filteredPairs.push(pair);
        }
      }

      return {
        success: true,
        data: filteredPairs,
      };
    } catch (error) {
      return this.handleError(error, 'Failed to filter tokens by market cap');
    }
  }

  /**
   * Get CoinGecko ID from trading symbol using known mappings
   */
  private getCoinGeckoIdFromSymbol(symbol: string): string | null {
    const cleanSymbol = symbol.replace(/\/.*$/, '').toLowerCase();
    
    // Common mappings for major cryptocurrencies
    const symbolMap: Record<string, string> = {
      'btc': 'bitcoin',
      'eth': 'ethereum',
      'bnb': 'binancecoin',
      'sol': 'solana',
      'ada': 'cardano',
      'dot': 'polkadot',
      'avax': 'avalanche-2',
      'matic': 'matic-network',
      'link': 'chainlink',
      'atom': 'cosmos',
      'near': 'near',
      'ftm': 'fantom',
      'algo': 'algorand',
      'icp': 'internet-computer',
      'flow': 'flow',
      'sand': 'the-sandbox',
      'mana': 'decentraland',
      'axs': 'axie-infinity',
      'gala': 'gala',
      'enj': 'enjincoin',
      'chz': 'chiliz',
      'theta': 'theta-token',
      'tfuel': 'theta-fuel',
      'klay': 'klay-token',
      'waves': 'waves',
      'one': 'harmony',
      'vet': 'vechain',
      'zil': 'zilliqa',
      'icx': 'icon',
      'ont': 'ontology',
      'qtum': 'qtum',
      'bat': 'basic-attention-token',
      'zrx': '0x',
      'omg': 'omisego',
      'knc': 'kyber-network-crystal',
      'lrc': 'loopring',
      'storj': 'storj',
      'gnt': 'golem',
      'ant': 'aragon',
      'mco': 'monaco',
      'pay': 'tenx',
      'mtl': 'metal',
      'sub': 'substratum',
      'powr': 'power-ledger',
      'req': 'request-network',
      'salt': 'salt',
      'fun': 'funfair',
      'ark': 'ark',
      'mod': 'modum',
      'eos': 'eos',
      'iota': 'iota',
      'trx': 'tron',
      'xlm': 'stellar',
      'neo': 'neo',
      'etc': 'ethereum-classic',
      'dash': 'dash',
      'xmr': 'monero',
      'zec': 'zcash',
      'ltc': 'litecoin',
      'bch': 'bitcoin-cash',
      'xrp': 'ripple',
      'sui': 'sui',
    };

    return symbolMap[cleanSymbol] || null;
  }

  /**
   * Handle API errors consistently
   */
  private handleError(error: unknown, context: string): { success: false; error: string; statusCode?: number } {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError;
      
      if (axiosError.response) {
        const errorData = axiosError.response.data as any;
        const errorMessage = errorData?.error || 
                           errorData?.status?.error_message || 
                           axiosError.message;
        
        return {
          success: false,
          error: `${context}: ${errorMessage}`,
          statusCode: axiosError.response.status,
        };
      } else if (axiosError.request) {
        return {
          success: false,
          error: `${context}: Network error - ${axiosError.message}`,
        };
      }
    }

    return {
      success: false,
      error: `${context}: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }

  /**
   * Test API connectivity
   */
  async testConnection(): ServiceResult<boolean> {
    try {
      const result = await this.getMarketCap('bitcoin');
      if (result.success) {
        return {
          success: true,
          data: true,
        };
      } else {
        return {
          success: false,
          error: result.error,
        };
      }
    } catch (error) {
      return this.handleError(error, 'CoinGecko API test failed');
    }
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache.clear();
  }
}