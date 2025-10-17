import dotenv from 'dotenv';
import cron from 'node-cron';
import { TaapiService } from './services/taapiService';
import { TelegramService } from './services/telegramService';
import { CoinGeckoService } from './services/coinGeckoService';
import { IndicatorLogic } from './utils/indicatorLogic';
import { ConfigManager } from './utils/config';
import { BotConfig, GoldenCrossSignal, TokenAnalysis } from './types';

/**
 * Main Golden Cross Indicator Bot Class
 */
class GoldenCrossBotMain {
  private readonly config: BotConfig;
  private readonly taapiService: TaapiService;
  private readonly telegramService: TelegramService;
  private readonly coinGeckoService: CoinGeckoService;
  private readonly indicatorLogic: IndicatorLogic;
  private cronJob: any = null;
  private isRunning = false;

  constructor() {
    // Load environment variables
    dotenv.config();

    // Load and validate configuration
    this.config = ConfigManager.loadConfig();
    const validation = ConfigManager.validateConfig(this.config);
    
    if (!validation.valid) {
      throw new Error(`Configuration validation failed:\n${validation.errors.join('\n')}`);
    }

    // Initialize services
    this.taapiService = new TaapiService(this.config.taapi.apiKey);
    this.telegramService = new TelegramService(
      this.config.telegram.botToken,
      this.config.telegram.chatId
    );
    this.coinGeckoService = new CoinGeckoService();
    this.indicatorLogic = new IndicatorLogic(this.config);

    this.log('🤖 Golden Cross Indicator Bot initialized');
    this.log(`Configuration:\n${ConfigManager.getConfigSummary(this.config)}`);
  }

  /**
   * Start the bot with scheduled monitoring
   */
  async start(): Promise<void> {
    try {
      // Test API connections
      await this.testConnections();

      // Send startup notification
      await this.telegramService.sendSystemNotification(
        'Bot Started',
        `Golden Cross Indicator Bot is now online!\n\n${ConfigManager.getConfigSummary(this.config)}`
      );

      // Run initial scan
      this.log('🔍 Running initial token scan...');
      await this.scanForSignals();

      // Set up cron job for regular monitoring
      const cronPattern = `*/${this.config.trading.checkIntervalMinutes} * * * *`;
      this.log(`⏰ Setting up monitoring schedule: every ${this.config.trading.checkIntervalMinutes} minutes`);

      this.cronJob = cron.schedule(cronPattern, async () => {
        if (!this.isRunning) {
          await this.scanForSignals();
        }
      }, {
        scheduled: true,
        timezone: 'UTC'
      });

      this.log('✅ Bot started successfully and monitoring crypto signals');

    } catch (error) {
      const errorMsg = `Failed to start bot: ${error instanceof Error ? error.message : 'Unknown error'}`;
      this.log(`❌ ${errorMsg}`, true);
      
      try {
        await this.telegramService.sendSystemNotification(
          'Bot Startup Failed',
          errorMsg,
          true
        );
      } catch (notificationError) {
        this.log(`Failed to send error notification: ${notificationError}`, true);
      }
      
      throw error;
    }
  }

  /**
   * Stop the bot and cleanup
   */
  async stop(): Promise<void> {
    this.log('🛑 Stopping Golden Cross Indicator Bot...');

    if (this.cronJob) {
      this.cronJob.destroy();
      this.cronJob = null;
    }

    try {
      await this.telegramService.sendSystemNotification(
        'Bot Stopped',
        'Golden Cross Indicator Bot has been stopped.'
      );
    } catch (error) {
      this.log(`Failed to send shutdown notification: ${error}`, true);
    }

    this.log('✅ Bot stopped successfully');
  }

  /**
   * Test API connections
   */
  private async testConnections(): Promise<void> {
    this.log('🔧 Testing API connections...');

    // Test TAAPI connection
    const taapiTest = await this.taapiService.testConnection();
    if (!taapiTest.success) {
      throw new Error(`TAAPI connection failed: ${taapiTest.error}`);
    }
    this.log('✅ TAAPI.io connection successful');

    // Test Telegram connection
    const telegramTest = await this.telegramService.testConnection();
    if (!telegramTest.success) {
      throw new Error(`Telegram connection failed: ${telegramTest.error}`);
    }
    this.log('✅ Telegram Bot connection successful');

    // Test CoinGecko connection
    const coinGeckoTest = await this.coinGeckoService.testConnection();
    if (!coinGeckoTest.success) {
      throw new Error(`CoinGecko connection failed: ${coinGeckoTest.error}`);
    }
    this.log('✅ CoinGecko API connection successful');
  }

  /**
   * Main scanning function for golden cross signals
   */
  private async scanForSignals(): Promise<void> {
    if (this.isRunning) {
      this.log('⏳ Scan already in progress, skipping...');
      return;
    }

    this.isRunning = true;
    const startTime = Date.now();

    try {
      this.log('🔍 Starting golden cross signal scan...');

      // Get token pairs and filter by market cap
      const tokenPairs = ConfigManager.createTokenPairs(this.config.trading.tokens);
      const filteredPairs = await this.coinGeckoService.filterByMarketCap(
        tokenPairs,
        this.config.trading.maxMarketCapUsd
      );

      if (!filteredPairs.success || !filteredPairs.data) {
        throw new Error(`Failed to filter tokens by market cap: ${filteredPairs.error}`);
      }

      const validTokens = filteredPairs.data.map(pair => pair.symbol);
      this.log(`📊 Analyzing ${validTokens.length} tokens: ${validTokens.join(', ')}`);

      // Fetch technical analysis for all tokens and timeframes
      const analysisResult = await this.taapiService.getBatchAnalysis(
        validTokens,
        this.config.trading.timeframes,
        this.config.indicators.rsi.length,
        this.config.indicators.stochastic.length,
        this.config.indicators.stochastic.kPeriod,
        this.config.indicators.stochastic.dPeriod
      );

      if (!analysisResult.success || !analysisResult.data) {
        throw new Error(`Failed to fetch technical analysis: ${analysisResult.error}`);
      }

      // Add market cap data to analyses
      const analysesWithMarketCap = await this.addMarketCapToAnalyses(
        analysisResult.data,
        filteredPairs.data
      );

      // Detect golden cross signals
      const signals = this.indicatorLogic.processBatchAnalysis(analysesWithMarketCap);

      // Process and send alerts
      await this.processSignals(signals);

      const duration = ((Date.now() - startTime) / 1000).toFixed(2);
      this.log(`✅ Scan completed in ${duration}s - Found ${signals.length} signals`);

    } catch (error) {
      const errorMsg = `Scan failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
      this.log(`❌ ${errorMsg}`, true);

      try {
        await this.telegramService.sendSystemNotification(
          'Scan Error',
          errorMsg,
          true
        );
      } catch (notificationError) {
        this.log(`Failed to send scan error notification: ${notificationError}`, true);
      }
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Add market cap data to token analyses
   */
  private async addMarketCapToAnalyses(
    analyses: TokenAnalysis[],
    tokenPairs: any[]
  ): Promise<TokenAnalysis[]> {
    const pairMap = new Map(tokenPairs.map(pair => [pair.symbol, pair]));

    for (const analysis of analyses) {
      const pair = pairMap.get(analysis.symbol);
      if (pair?.coinGeckoId) {
        const marketCapResult = await this.coinGeckoService.getMarketCap(pair.coinGeckoId);
        if (marketCapResult.success && marketCapResult.data) {
          analysis.marketCap = marketCapResult.data;
        }
      }
    }

    return analyses;
  }

  /**
   * Process and send signal alerts
   */
  private async processSignals(signals: GoldenCrossSignal[]): Promise<void> {
    if (signals.length === 0) {
      this.log('📊 No golden cross signals detected');
      return;
    }

    // Filter signals by minimum strength if configured
    const filteredSignals = this.indicatorLogic.filterSignalsByStrength(signals, 'weak');
    
    if (filteredSignals.length === 0) {
      this.log('📊 No signals meet minimum strength criteria');
      return;
    }

    // Log signal summary
    const summary = this.indicatorLogic.createSignalSummary(filteredSignals);
    this.log(`🚨 Found ${summary.total} golden cross signals:
- Strong: ${summary.byStrength.strong}
- Moderate: ${summary.byStrength.moderate}  
- Weak: ${summary.byStrength.weak}
Symbols: ${summary.symbols.join(', ')}`);

    // Send alerts
    try {
      if (filteredSignals.length === 1) {
        await this.telegramService.sendGoldenCrossAlert(filteredSignals[0]!);
      } else {
        await this.telegramService.sendBatchAlerts(filteredSignals);
      }

      this.log(`✅ Sent alerts for ${filteredSignals.length} signals`);
    } catch (error) {
      this.log(`❌ Failed to send alerts: ${error}`, true);
    }
  }

  /**
   * Logging utility
   */
  private log(message: string, isError = false): void {
    const timestamp = new Date().toISOString();
    const logLevel = isError ? 'ERROR' : 'INFO';
    const logMessage = `[${timestamp}] [${logLevel}] ${message}`;
    
    if (isError) {
      console.error(logMessage);
    } else {
      console.log(logMessage);
    }
  }
}

/**
 * Application entry point
 */
async function main(): Promise<void> {
  let bot: GoldenCrossBotMain | null = null;

  try {
    bot = new GoldenCrossBotMain();
    await bot.start();

    // Handle graceful shutdown
    const shutdown = async (signal: string) => {
      console.log(`\n📟 Received ${signal}, shutting down gracefully...`);
      if (bot) {
        await bot.stop();
      }
      process.exit(0);
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));

    // Keep the process alive
    console.log('🔄 Bot is running... Press Ctrl+C to stop');
    
    // Prevent the process from exiting
    process.stdin.resume();

  } catch (error) {
    console.error('💥 Fatal error starting bot:', error);
    
    if (bot) {
      try {
        await bot.stop();
      } catch (stopError) {
        console.error('Error during shutdown:', stopError);
      }
    }
    
    process.exit(1);
  }
}

// Start the application if this file is run directly
if (require.main === module) {
  main().catch(error => {
    console.error('💥 Unhandled error in main:', error);
    process.exit(1);
  });
}

export { GoldenCrossBotMain };
export default GoldenCrossBotMain;