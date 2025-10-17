import axios, { AxiosInstance, AxiosError } from 'axios';
import {
  TaapiIndicatorResponse,
  TaapiStochasticResponse,
  TaapiErrorResponse,
  ServiceResult,
  TokenAnalysis
} from '../types';

/**
 * Service for interacting with TAAPI.io API
 * Fetches technical indicators for cryptocurrency pairs
 */
export class TaapiService {
  private readonly client: AxiosInstance;
  private readonly apiKey: string;
  private readonly baseUrl = 'https://api.taapi.io';

  constructor(apiKey: string) {
    this.apiKey = apiKey;
    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add request interceptor for API key
    this.client.interceptors.request.use((config) => {
      config.params = {
        ...config.params,
        secret: this.apiKey,
      };
      return config;
    });
  }

  /**
   * Fetch RSI indicator for a given symbol and timeframe
   */
  async getRSI(
    symbol: string,
    timeframe: string,
    length: number = 10
  ): ServiceResult<number> {
    try {
      const response = await this.client.get<TaapiIndicatorResponse>('/rsi', {
        params: {
          exchange: 'binance',
          symbol,
          interval: timeframe,
          period: length,
        },
      });

      return {
        success: true,
        data: response.data.value,
        statusCode: response.status,
      };
    } catch (error) {
      return this.handleError(error, 'Failed to fetch RSI');
    }
  }

  /**
   * Fetch Stochastic indicator for a given symbol and timeframe
   */
  async getStochastic(
    symbol: string,
    timeframe: string,
    length: number = 10,
    kPeriod: number = 5,
    dPeriod: number = 5
  ): ServiceResult<{ k: number; d: number }> {
    try {
      const response = await this.client.get<TaapiStochasticResponse>('/stoch', {
        params: {
          exchange: 'binance',
          symbol,
          interval: timeframe,
          period: length,
          kperiod: kPeriod,
          dperiod: dPeriod,
        },
      });

      return {
        success: true,
        data: {
          k: response.data.valueK,
          d: response.data.valueD,
        },
        statusCode: response.status,
      };
    } catch (error) {
      return this.handleError(error, 'Failed to fetch Stochastic');
    }
  }

  /**
   * Get comprehensive analysis for a token pair
   */
  async getTokenAnalysis(
    symbol: string,
    timeframe: string,
    rsiLength: number = 10,
    stochLength: number = 10,
    stochK: number = 5,
    stochD: number = 5
  ): ServiceResult<TokenAnalysis> {
    try {
      // Fetch RSI and Stochastic in parallel
      const [rsiResult, stochResult] = await Promise.all([
        this.getRSI(symbol, timeframe, rsiLength),
        this.getStochastic(symbol, timeframe, stochLength, stochK, stochD),
      ]);

      // Check if both requests were successful
      if (!rsiResult.success || !stochResult.success) {
        return {
          success: false,
          error: `Failed to fetch indicators: RSI=${rsiResult.error || 'unknown'}, Stoch=${stochResult.error || 'unknown'}`,
        };
      }

      const analysis: TokenAnalysis = {
        symbol,
        timeframe,
        rsi: rsiResult.data!,
        stochasticK: stochResult.data!.k,
        stochasticD: stochResult.data!.d,
        timestamp: new Date(),
      };

      return {
        success: true,
        data: analysis,
      };
    } catch (error) {
      return this.handleError(error, 'Failed to get token analysis');
    }
  }

  /**
   * Batch fetch analysis for multiple symbols and timeframes
   */
  async getBatchAnalysis(
    symbols: string[],
    timeframes: string[],
    rsiLength: number = 10,
    stochLength: number = 10,
    stochK: number = 5,
    stochD: number = 5
  ): ServiceResult<TokenAnalysis[]> {
    try {
      const analyses: TokenAnalysis[] = [];

      // Execute requests sequentially with delays to respect rate limits
      for (const symbol of symbols) {
        for (const timeframe of timeframes) {
          const result = await this.getTokenAnalysis(symbol, timeframe, rsiLength, stochLength, stochK, stochD);
          
          if (result.success && result.data) {
            analyses.push(result.data);
          } else if (process.env.DEBUG_MODE === 'true') {
            console.warn(`Failed analysis for ${symbol}/${timeframe}:`, result.error);
          }

          // Add delay between requests to respect rate limits
          await new Promise(resolve => setTimeout(resolve, 200));
        }
      }

      return {
        success: true,
        data: analyses,
      };
    } catch (error) {
      return this.handleError(error, 'Failed to get batch analysis');
    }
  }

  /**
   * Execute requests with rate limiting
   */
  private async delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Handle API errors consistently
   */
  private handleError(error: unknown, context: string): { success: false; error: string; statusCode?: number } {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError<TaapiErrorResponse>;
      
      if (axiosError.response) {
        // Server responded with error status
        const errorMessage = axiosError.response.data?.error || 
                           axiosError.response.data?.message || 
                           axiosError.message;
        
        return {
          success: false,
          error: `${context}: ${errorMessage}`,
          statusCode: axiosError.response.status,
        };
      } else if (axiosError.request) {
        // Network error
        return {
          success: false,
          error: `${context}: Network error - ${axiosError.message}`,
        };
      }
    }

    // Unknown error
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
      // Test with a simple RSI call for BTC/USDT
      const result = await this.getRSI('BTC/USDT', '1h');
      
      if (result.success) {
        return {
          success: true,
          data: true,
        };
      } else {
        return {
          success: false,
          error: `API test failed: ${result.error}`,
        };
      }
    } catch (error) {
      return this.handleError(error, 'API connection test failed');
    }
  }
}