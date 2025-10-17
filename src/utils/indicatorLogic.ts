import {
  TokenAnalysis,
  GoldenCrossSignal,
  BotConfig,
  TokenPair
} from '../types';

/**
 * Utility functions for analyzing technical indicators and detecting golden cross signals
 */
export class IndicatorLogic {
  private readonly config: BotConfig;

  constructor(config: BotConfig) {
    this.config = config;
  }

  /**
   * Check if RSI indicates oversold conditions
   */
  isRsiOversold(rsi: number): boolean {
    return rsi < this.config.indicators.rsi.oversoldLevel;
  }

  /**
   * Check if RSI indicates weak trend
   */
  isRsiWeakTrend(rsi: number): boolean {
    return rsi < this.config.indicators.rsi.weakTrendLevel;
  }

  /**
   * Check if Stochastic indicates oversold conditions
   */
  isStochasticOversold(stochasticK: number): boolean {
    return stochasticK < this.config.indicators.stochastic.oversoldLevel;
  }

  /**
   * Check if Stochastic shows bullish crossover (%K > %D)
   */
  isStochasticCrossover(stochasticK: number, stochasticD: number): boolean {
    return stochasticK > stochasticD;
  }

  /**
   * Check if market cap is within the specified threshold
   */
  isMarketCapValid(marketCap: number | undefined): boolean {
    if (marketCap === undefined) {
      // If market cap is not available, we include it (might be a new token)
      return true;
    }
    return marketCap < this.config.trading.maxMarketCapUsd;
  }

  /**
   * Analyze a single token analysis for golden cross conditions
   */
  analyzeTokenConditions(analysis: TokenAnalysis): {
    rsiOversold: boolean;
    rsiWeakTrend: boolean;
    stochasticOversold: boolean;
    stochasticCrossover: boolean;
    marketCapFilter: boolean;
  } {
    return {
      rsiOversold: this.isRsiOversold(analysis.rsi),
      rsiWeakTrend: this.isRsiWeakTrend(analysis.rsi),
      stochasticOversold: this.isStochasticOversold(analysis.stochasticK),
      stochasticCrossover: this.isStochasticCrossover(analysis.stochasticK, analysis.stochasticD),
      marketCapFilter: this.isMarketCapValid(analysis.marketCap),
    };
  }

  /**
   * Detect golden cross signal from 4h and 1d analyses
   */
  detectGoldenCrossSignal(
    analysis4h: TokenAnalysis,
    analysis1d: TokenAnalysis
  ): GoldenCrossSignal | null {
    // Both analyses should be for the same symbol
    if (analysis4h.symbol !== analysis1d.symbol) {
      throw new Error('Analysis symbols do not match');
    }

    const conditions4h = this.analyzeTokenConditions(analysis4h);
    const conditions1d = this.analyzeTokenConditions(analysis1d);

    // Core golden cross conditions that must be met
    const coreConditions = {
      // RSI conditions: either oversold on both timeframes OR weak trend on both
      rsiCondition: 
        (conditions4h.rsiOversold && conditions1d.rsiOversold) ||
        (conditions4h.rsiWeakTrend && conditions1d.rsiWeakTrend),
      
      // Stochastic conditions: oversold AND crossover on 4h timeframe
      stochasticCondition: 
        conditions4h.stochasticOversold && conditions4h.stochasticCrossover,
      
      // Market cap filter
      marketCapCondition: 
        conditions4h.marketCapFilter && conditions1d.marketCapFilter,
    };

    // Check if core conditions are met
    if (!coreConditions.rsiCondition || 
        !coreConditions.stochasticCondition || 
        !coreConditions.marketCapCondition) {
      return null;
    }

    // Calculate signal strength
    const signalStrength = this.calculateSignalStrength(
      analysis4h,
      analysis1d,
      conditions4h,
      conditions1d
    );

    // Create the golden cross signal
    const signal: GoldenCrossSignal = {
      symbol: analysis4h.symbol,
      analysis4h,
      analysis1d,
      signalStrength,
      conditions: {
        rsiOversold: conditions4h.rsiOversold && conditions1d.rsiOversold,
        rsiWeakTrend: conditions4h.rsiWeakTrend && conditions1d.rsiWeakTrend,
        stochasticOversold: conditions4h.stochasticOversold,
        stochasticCrossover: conditions4h.stochasticCrossover,
        marketCapFilter: conditions4h.marketCapFilter && conditions1d.marketCapFilter,
      },
      timestamp: new Date(),
    };

    return signal;
  }

  /**
   * Calculate signal strength based on how many conditions are strongly met
   */
  private calculateSignalStrength(
    analysis4h: TokenAnalysis,
    analysis1d: TokenAnalysis,
    conditions4h: any,
    conditions1d: any
  ): 'weak' | 'moderate' | 'strong' {
    let strengthScore = 0;

    // Strong RSI oversold conditions (+2 points)
    if (conditions4h.rsiOversold && conditions1d.rsiOversold) {
      if (analysis4h.rsi < 25 && analysis1d.rsi < 25) {
        strengthScore += 2; // Very oversold
      } else {
        strengthScore += 1; // Moderately oversold
      }
    }

    // Strong stochastic conditions (+2 points)
    if (conditions4h.stochasticOversold && conditions4h.stochasticCrossover) {
      const crossoverStrength = analysis4h.stochasticK - analysis4h.stochasticD;
      if (crossoverStrength > 2 && analysis4h.stochasticK < 15) {
        strengthScore += 2; // Strong crossover from very oversold
      } else {
        strengthScore += 1; // Moderate crossover
      }
    }

    // Confirmation from 1d stochastic (+1 point)
    if (conditions1d.stochasticOversold) {
      strengthScore += 1;
    }

    // Additional confirmation from 1d stochastic crossover (+1 point)
    if (conditions1d.stochasticCrossover) {
      strengthScore += 1;
    }

    // Market cap bonus for very small caps (+1 point)
    if (analysis4h.marketCap && analysis4h.marketCap < 100_000_000) { // < $100M
      strengthScore += 1;
    }

    // Determine strength level
    if (strengthScore >= 5) {
      return 'strong';
    } else if (strengthScore >= 3) {
      return 'moderate';
    } else {
      return 'weak';
    }
  }

  /**
   * Batch process multiple token pairs for golden cross detection
   */
  processBatchAnalysis(
    analyses: TokenAnalysis[]
  ): GoldenCrossSignal[] {
    const signals: GoldenCrossSignal[] = [];
    
    // Group analyses by symbol
    const analysesBySymbol = new Map<string, TokenAnalysis[]>();
    
    for (const analysis of analyses) {
      if (!analysesBySymbol.has(analysis.symbol)) {
        analysesBySymbol.set(analysis.symbol, []);
      }
      analysesBySymbol.get(analysis.symbol)!.push(analysis);
    }

    // Process each symbol
    for (const [symbol, symbolAnalyses] of analysesBySymbol) {
      const analysis4h = symbolAnalyses.find(a => a.timeframe === '4h');
      const analysis1d = symbolAnalyses.find(a => a.timeframe === '1d');

      if (analysis4h && analysis1d) {
        try {
          const signal = this.detectGoldenCrossSignal(analysis4h, analysis1d);
          if (signal) {
            signals.push(signal);
          }
        } catch (error) {
          if (this.config.debugMode) {
            console.error(`Error processing ${symbol}:`, error);
          }
        }
      } else {
        if (this.config.debugMode) {
          console.warn(`Missing analysis data for ${symbol}: 4h=${!!analysis4h}, 1d=${!!analysis1d}`);
        }
      }
    }

    // Sort signals by strength
    signals.sort((a, b) => {
      const strengthOrder = { strong: 3, moderate: 2, weak: 1 };
      return strengthOrder[b.signalStrength] - strengthOrder[a.signalStrength];
    });

    return signals;
  }

  /**
   * Filter signals by minimum strength
   */
  filterSignalsByStrength(
    signals: GoldenCrossSignal[],
    minimumStrength: 'weak' | 'moderate' | 'strong' = 'weak'
  ): GoldenCrossSignal[] {
    const strengthLevels = { weak: 1, moderate: 2, strong: 3 };
    const minLevel = strengthLevels[minimumStrength];

    return signals.filter(signal => 
      strengthLevels[signal.signalStrength] >= minLevel
    );
  }

  /**
   * Create a summary of detected signals
   */
  createSignalSummary(signals: GoldenCrossSignal[]): {
    total: number;
    byStrength: Record<'strong' | 'moderate' | 'weak', number>;
    symbols: string[];
    averageRsi4h: number;
    averageRsi1d: number;
  } {
    const summary = {
      total: signals.length,
      byStrength: {
        strong: signals.filter(s => s.signalStrength === 'strong').length,
        moderate: signals.filter(s => s.signalStrength === 'moderate').length,
        weak: signals.filter(s => s.signalStrength === 'weak').length,
      },
      symbols: signals.map(s => s.symbol),
      averageRsi4h: signals.length > 0 ? 
        signals.reduce((sum, s) => sum + s.analysis4h.rsi, 0) / signals.length : 0,
      averageRsi1d: signals.length > 0 ? 
        signals.reduce((sum, s) => sum + s.analysis1d.rsi, 0) / signals.length : 0,
    };

    return summary;
  }

  /**
   * Validate configuration parameters
   */
  validateConfig(): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Validate RSI settings
    if (this.config.indicators.rsi.length < 1 || this.config.indicators.rsi.length > 50) {
      errors.push('RSI length should be between 1 and 50');
    }
    
    if (this.config.indicators.rsi.oversoldLevel < 1 || this.config.indicators.rsi.oversoldLevel > 99) {
      errors.push('RSI oversold level should be between 1 and 99');
    }

    if (this.config.indicators.rsi.weakTrendLevel < 1 || this.config.indicators.rsi.weakTrendLevel > 99) {
      errors.push('RSI weak trend level should be between 1 and 99');
    }

    // Validate Stochastic settings
    if (this.config.indicators.stochastic.length < 1 || this.config.indicators.stochastic.length > 50) {
      errors.push('Stochastic length should be between 1 and 50');
    }

    if (this.config.indicators.stochastic.kPeriod < 1 || this.config.indicators.stochastic.kPeriod > 20) {
      errors.push('Stochastic K period should be between 1 and 20');
    }

    if (this.config.indicators.stochastic.dPeriod < 1 || this.config.indicators.stochastic.dPeriod > 20) {
      errors.push('Stochastic D period should be between 1 and 20');
    }

    if (this.config.indicators.stochastic.oversoldLevel < 1 || this.config.indicators.stochastic.oversoldLevel > 99) {
      errors.push('Stochastic oversold level should be between 1 and 99');
    }

    // Validate trading settings
    if (this.config.trading.checkIntervalMinutes < 1) {
      errors.push('Check interval should be at least 1 minute');
    }

    if (this.config.trading.maxMarketCapUsd < 1000000) { // $1M minimum
      errors.push('Maximum market cap should be at least $1M');
    }

    if (this.config.trading.tokens.length === 0) {
      errors.push('At least one token should be specified');
    }

    if (this.config.trading.timeframes.length === 0) {
      errors.push('At least one timeframe should be specified');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}