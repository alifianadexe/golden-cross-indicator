import axios, { AxiosInstance, AxiosError } from 'axios';
import { TelegramMessage, ServiceResult, GoldenCrossSignal } from '../types';

/**
 * Service for sending notifications via Telegram Bot API
 */
export class TelegramService {
  private readonly client: AxiosInstance;
  private readonly botToken: string;
  private readonly chatId: string;
  private readonly baseUrl: string;

  constructor(botToken: string, chatId: string) {
    this.botToken = botToken;
    this.chatId = chatId;
    this.baseUrl = `https://api.telegram.org/bot${botToken}`;

    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Send a simple text message
   */
  async sendMessage(
    text: string,
    parseMode: 'HTML' | 'Markdown' = 'HTML',
    disableWebPagePreview = true
  ): ServiceResult<boolean> {
    try {
      const message: TelegramMessage = {
        chat_id: this.chatId,
        text,
        parse_mode: parseMode,
        disable_web_page_preview: disableWebPagePreview,
      };

      const response = await this.client.post('/sendMessage', message);

      return {
        success: true,
        data: true,
        statusCode: response.status,
      };
    } catch (error) {
      return this.handleError(error, 'Failed to send message');
    }
  }

  /**
   * Send a golden cross alert with formatted message
   */
  async sendGoldenCrossAlert(signal: GoldenCrossSignal): ServiceResult<boolean> {
    const message = this.formatGoldenCrossMessage(signal);
    return this.sendMessage(message);
  }

  /**
   * Send multiple alerts in a batch
   */
  async sendBatchAlerts(signals: GoldenCrossSignal[]): ServiceResult<boolean> {
    try {
      if (signals.length === 0) {
        return { success: true, data: true };
      }

      if (signals.length === 1) {
        return this.sendGoldenCrossAlert(signals[0]!);
      }

      // Send summary message for multiple signals
      const summaryMessage = this.formatBatchMessage(signals);
      return this.sendMessage(summaryMessage);
    } catch (error) {
      return {
        success: false,
        error: `Failed to send batch alerts: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }

  /**
   * Send system notification (startup, error, etc.)
   */
  async sendSystemNotification(
    title: string,
    message: string,
    isError = false
  ): ServiceResult<boolean> {
    const emoji = isError ? '❌' : '🤖';
    const formattedMessage = `${emoji} <b>${title}</b>\n\n${message}`;
    
    return this.sendMessage(formattedMessage);
  }

  /**
   * Format golden cross signal into a Telegram message
   */
  private formatGoldenCrossMessage(signal: GoldenCrossSignal): string {
    const { symbol, analysis4h, analysis1d, signalStrength, conditions } = signal;
    
    // Determine signal strength emoji
    const strengthEmoji = {
      weak: '🟡',
      moderate: '🟠',
      strong: '🔴'
    }[signalStrength];

    // Format market cap
    const marketCapText = analysis4h.marketCap 
      ? `$${(analysis4h.marketCap / 1_000_000).toFixed(0)}M`
      : 'N/A';

    // Build conditions text
    const conditionsText = [];
    if (conditions.rsiOversold) conditionsText.push('RSI Oversold');
    if (conditions.rsiWeakTrend) conditionsText.push('RSI Weak Trend');
    if (conditions.stochasticOversold) conditionsText.push('Stoch Oversold');
    if (conditions.stochasticCrossover) conditionsText.push('Stoch Crossover');

    const message = `
⚡ <b>Golden Cross Signal Detected!</b> ${strengthEmoji}

📊 <b>Symbol:</b> ${symbol}
💰 <b>Market Cap:</b> ${marketCapText}
📈 <b>Signal Strength:</b> ${signalStrength.toUpperCase()}

<b>4H Analysis:</b>
• RSI: ${analysis4h.rsi.toFixed(1)}
• Stoch %K: ${analysis4h.stochasticK.toFixed(1)}
• Stoch %D: ${analysis4h.stochasticD.toFixed(1)}

<b>1D Analysis:</b>
• RSI: ${analysis1d.rsi.toFixed(1)}
• Stoch %K: ${analysis1d.stochasticK.toFixed(1)}
• Stoch %D: ${analysis1d.stochasticD.toFixed(1)}

✅ <b>Conditions Met:</b>
${conditionsText.map(c => `• ${c}`).join('\n')}

⏰ <i>Detected at ${signal.timestamp.toLocaleString()}</i>
    `.trim();

    return message;
  }

  /**
   * Format batch message for multiple signals
   */
  private formatBatchMessage(signals: GoldenCrossSignal[]): string {
    const strongCount = signals.filter(s => s.signalStrength === 'strong').length;
    const moderateCount = signals.filter(s => s.signalStrength === 'moderate').length;
    const weakCount = signals.filter(s => s.signalStrength === 'weak').length;

    let message = `🚨 <b>Multiple Golden Cross Signals Detected!</b>\n\n`;
    message += `📊 <b>Summary:</b>\n`;
    message += `• ${strongCount} Strong signals 🔴\n`;
    message += `• ${moderateCount} Moderate signals 🟠\n`;
    message += `• ${weakCount} Weak signals 🟡\n\n`;

    message += `<b>Detected Symbols:</b>\n`;
    
    // Group by strength
    const strongSignals = signals.filter(s => s.signalStrength === 'strong');
    const moderateSignals = signals.filter(s => s.signalStrength === 'moderate');
    const weakSignals = signals.filter(s => s.signalStrength === 'weak');

    if (strongSignals.length > 0) {
      message += `\n🔴 <b>Strong:</b>\n`;
      strongSignals.forEach(signal => {
        const marketCap = signal.analysis4h.marketCap 
          ? `($${(signal.analysis4h.marketCap / 1_000_000).toFixed(0)}M)`
          : '';
        message += `• ${signal.symbol} ${marketCap}\n`;
      });
    }

    if (moderateSignals.length > 0) {
      message += `\n🟠 <b>Moderate:</b>\n`;
      moderateSignals.forEach(signal => {
        const marketCap = signal.analysis4h.marketCap 
          ? `($${(signal.analysis4h.marketCap / 1_000_000).toFixed(0)}M)`
          : '';
        message += `• ${signal.symbol} ${marketCap}\n`;
      });
    }

    if (weakSignals.length > 0) {
      message += `\n🟡 <b>Weak:</b>\n`;
      weakSignals.forEach(signal => {
        const marketCap = signal.analysis4h.marketCap 
          ? `($${(signal.analysis4h.marketCap / 1_000_000).toFixed(0)}M)`
          : '';
        message += `• ${signal.symbol} ${marketCap}\n`;
      });
    }

    message += `\n⏰ <i>Detected at ${new Date().toLocaleString()}</i>`;

    return message;
  }

  /**
   * Test bot connectivity and permissions
   */
  async testConnection(): ServiceResult<boolean> {
    try {
      // Test by getting bot info
      const response = await this.client.get('/getMe');
      
      if (response.data?.ok) {
        // Test sending a message
        const testResult = await this.sendMessage(
          '🤖 <b>Bot Connection Test</b>\n\nThe Golden Cross Indicator Bot is online and ready to monitor crypto signals!',
          'HTML'
        );
        
        return testResult;
      } else {
        return {
          success: false,
          error: 'Bot API responded but not OK',
        };
      }
    } catch (error) {
      return this.handleError(error, 'Bot connection test failed');
    }
  }

  /**
   * Handle API errors consistently
   */
  private handleError(error: unknown, context: string): { success: false; error: string; statusCode?: number } {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError;
      
      if (axiosError.response) {
        const errorData = axiosError.response.data as any;
        const errorMessage = errorData?.description || 
                           errorData?.error_code || 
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
}