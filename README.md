# Golden Cross Indicator Bot

A TypeScript Node.js Telegram bot that monitors cryptocurrency tokens using the TAAPI.io API and sends alerts when technical indicators show potential bullish reversals or golden cross signals.

## Features

- **Real-time Monitoring**: Monitors multiple crypto tokens on configurable intervals
- **Technical Analysis**: Uses RSI and Stochastic indicators for signal detection
- **Market Cap Filtering**: Only monitors coins below specified market cap threshold
- **Multi-timeframe Analysis**: Confirms signals across 4-hour and 1-day timeframes
- **Telegram Notifications**: Sends formatted alerts with detailed analysis
- **Rate Limiting**: Respects API limits with proper request throttling
- **Error Handling**: Comprehensive error handling and recovery mechanisms

## Monitored Indicators

### RSI (Relative Strength Index)

- **Length**: 10 periods (configurable)
- **Conditions**:
  - RSI < 30 (oversold condition)
  - RSI < 50 (weak trend condition)
- **Confirmation**: Required on both 4h and 1d timeframes

### Stochastic Oscillator

- **Settings**: Length=10, %K=5, %D=5 (configurable)
- **Conditions**:
  - %K < 20 (oversold condition)
  - %K > %D (bullish crossover)
- **Primary timeframe**: 4-hour for main signal

### Market Cap Filter

- **Default threshold**: $1 billion
- **Source**: CoinGecko API
- **Purpose**: Focus on smaller market cap opportunities

## Installation

### Prerequisites

- Node.js 16+ installed
- npm package manager
- Telegram Bot Token (from @BotFather)
- TAAPI.io API key (free tier available)

### Setup Steps

1. **Clone and install dependencies**:

   ```bash
   git clone <repository-url>
   cd golden-cross-indicator
   npm install
   ```

2. **Configure environment variables**:

   ```bash
   cp .env.example .env
   ```

   Edit `.env` with your credentials:

   ```env
   TELEGRAM_BOT_TOKEN=your_telegram_bot_token_here
   TELEGRAM_CHAT_ID=your_telegram_chat_id_here
   TAAPI_API_KEY=your_taapi_api_key_here
   ```

3. **Build the project**:

   ```bash
   npm run build
   ```

4. **Start the bot**:
   ```bash
   npm start
   ```

## Docker Deployment

For production deployment, Docker is recommended:

### Quick Docker Setup

1. **Configure environment**:

   ```bash
   cp .env.example .env
   # Edit .env with your actual values
   ```

2. **Deploy with Docker Compose**:

   ```bash
   chmod +x deploy.sh
   ./deploy.sh
   ```

3. **Manage the bot**:
   ```bash
   ./deploy.sh logs      # View live logs
   ./deploy.sh status    # Check status
   ./deploy.sh stop      # Stop bot
   ./deploy.sh restart   # Restart bot
   ./deploy.sh update    # Update and redeploy
   ```

### Manual Docker Commands

```bash
# Build and run with Docker Compose
docker-compose up -d

# View logs
docker-compose logs -f golden-cross-bot

# Stop the bot
docker-compose down
```

For detailed server deployment instructions, see [DEPLOYMENT.md](DEPLOYMENT.md).

## Configuration

### Required Environment Variables

| Variable             | Description               | Example                      |
| -------------------- | ------------------------- | ---------------------------- |
| `TELEGRAM_BOT_TOKEN` | Bot token from @BotFather | `1234567890:ABCdef...`       |
| `TELEGRAM_CHAT_ID`   | Your Telegram chat ID     | `-1001234567890`             |
| `TAAPI_API_KEY`      | Your TAAPI.io API key     | `eyJ0eXAiOiJKV1QiLCJhbGc...` |

### Optional Configuration

| Variable                 | Default                               | Description                              |
| ------------------------ | ------------------------------------- | ---------------------------------------- |
| `CHECK_INTERVAL_MINUTES` | `60`                                  | How often to check for signals (minutes) |
| `MAX_MARKET_CAP_USD`     | `1000000000`                          | Maximum market cap filter ($1B)          |
| `TOKENS`                 | `BTC/USDT,ETH/USDT,SOL/USDT,SUI/USDT` | Comma-separated token pairs              |
| `DEBUG_MODE`             | `true`                                | Enable debug logging                     |

### Indicator Settings

| Variable               | Default | Description                   |
| ---------------------- | ------- | ----------------------------- |
| `RSI_LENGTH`           | `10`    | RSI calculation period        |
| `RSI_OVERSOLD_LEVEL`   | `30`    | RSI oversold threshold        |
| `RSI_WEAK_TREND_LEVEL` | `50`    | RSI weak trend threshold      |
| `STOCH_LENGTH`         | `10`    | Stochastic calculation period |
| `STOCH_K_PERIOD`       | `5`     | Stochastic %K smoothing       |
| `STOCH_D_PERIOD`       | `5`     | Stochastic %D smoothing       |
| `STOCH_OVERSOLD_LEVEL` | `20`    | Stochastic oversold threshold |

## API Requirements

### Telegram Bot Setup

1. Message @BotFather on Telegram
2. Use `/newbot` command and follow instructions
3. Copy the bot token to your `.env` file
4. Get your chat ID by messaging your bot and checking updates

### TAAPI.io API

1. Register at [taapi.io](https://taapi.io)
2. Get your free API key (150 requests/month)
3. Add the key to your `.env` file

### CoinGecko API

- No API key required for basic usage
- Used for market cap data
- Free tier has rate limits (30 calls/min)

## Usage

### Development Mode

Run with TypeScript compilation and auto-restart:

```bash
npm run dev
```

### Production Mode

Build and run the compiled JavaScript:

```bash
npm run build
npm start
```

### Available Scripts

- `npm run build` - Compile TypeScript to JavaScript
- `npm run start` - Run the compiled bot
- `npm run dev` - Run in development mode with ts-node
- `npm run watch` - Watch mode compilation
- `npm run clean` - Clean build directory
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint issues

## Signal Detection Logic

The bot detects golden cross signals when ALL of the following conditions are met:

### Core Conditions

1. **RSI Confirmation**: Either of these must be true on BOTH 4h and 1d timeframes:

   - RSI < 30 on both timeframes (oversold)
   - RSI < 50 on both timeframes (weak trend)

2. **Stochastic Signal**: Both must be true on 4h timeframe:

   - %K < 20 (oversold condition)
   - %K > %D (bullish crossover)

3. **Market Cap Filter**: Token market cap must be below threshold

### Signal Strength Calculation

Signals are classified as **Weak**, **Moderate**, or **Strong** based on:

- **Strong RSI conditions** (+1-2 points)
- **Strong stochastic crossover** (+1-2 points)
- **1d timeframe confirmation** (+1-2 points)
- **Very small market cap** (+1 point for <$100M)

## Alert Examples

### Single Signal Alert

```
⚡ Golden Cross Signal Detected! 🔴

📊 Symbol: SOL/USDT
💰 Market Cap: $750M
📈 Signal Strength: STRONG

4H Analysis:
• RSI: 28.7
• Stoch %K: 15.2
• Stoch %D: 13.9

1D Analysis:
• RSI: 31.4
• Stoch %K: 22.1
• Stoch %D: 18.8

✅ Conditions Met:
• RSI Oversold
• Stoch Oversold
• Stoch Crossover

⏰ Detected at 10/12/2025, 2:30:15 PM
```

### Multiple Signals Alert

```
🚨 Multiple Golden Cross Signals Detected!

📊 Summary:
• 2 Strong signals 🔴
• 1 Moderate signals 🟠
• 0 Weak signals 🟡

🔴 Strong:
• SOL/USDT ($750M)
• SUI/USDT ($890M)

🟠 Moderate:
• ADA/USDT ($445M)

⏰ Detected at 10/12/2025, 2:30:15 PM
```

## Monitoring & Logs

The bot provides detailed logging for:

- API connection status
- Signal detection results
- Error conditions and recovery
- Performance metrics

Example log output:

```
[2025-10-12T14:30:00.123Z] [INFO] 🤖 Golden Cross Indicator Bot initialized
[2025-10-12T14:30:01.456Z] [INFO] ✅ TAAPI.io connection successful
[2025-10-12T14:30:02.789Z] [INFO] ✅ Telegram Bot connection successful
[2025-10-12T14:30:03.012Z] [INFO] ✅ CoinGecko API connection successful
[2025-10-12T14:30:04.345Z] [INFO] 🔍 Starting golden cross signal scan...
[2025-10-12T14:30:15.678Z] [INFO] 📊 Analyzing 4 tokens: BTC/USDT, ETH/USDT, SOL/USDT, SUI/USDT
[2025-10-12T14:30:35.901Z] [INFO] ✅ Scan completed in 31.23s - Found 2 signals
```

## Error Handling

The bot includes comprehensive error handling for:

- **API failures**: Automatic retry with exponential backoff
- **Rate limiting**: Request throttling and queue management
- **Network issues**: Connection timeout and retry logic
- **Configuration errors**: Validation and helpful error messages
- **Telegram delivery**: Fallback mechanisms for message delivery

## Development

### Project Structure

```
src/
├── services/
│   ├── taapiService.ts      # TAAPI.io API integration
│   ├── telegramService.ts   # Telegram Bot API
│   └── coinGeckoService.ts  # CoinGecko market data
├── utils/
│   ├── indicatorLogic.ts    # Signal detection logic
│   └── config.ts            # Configuration management
├── types/
│   └── index.ts             # TypeScript interfaces
└── index.ts                 # Main application entry
```

### Adding New Indicators

1. Add indicator interface to `src/types/index.ts`
2. Implement API calls in appropriate service
3. Add analysis logic to `src/utils/indicatorLogic.ts`
4. Update configuration in `src/utils/config.ts`

### Adding New Token Pairs

1. Add token symbols to `TOKENS` environment variable
2. Add CoinGecko ID mapping in `coinGeckoService.ts`
3. Ensure the token is available on Binance (TAAPI.io requirement)

## Troubleshooting

### Common Issues

**Bot not starting:**

- Check all required environment variables are set
- Verify API keys are valid and have sufficient quota
- Ensure Telegram bot token is correct

**No signals detected:**

- Verify tokens are trading on Binance
- Check market conditions (signals require specific technical setup)
- Enable debug mode to see detailed analysis

**Rate limit errors:**

- Reduce check interval frequency
- Consider upgrading TAAPI.io plan
- Check if multiple instances are running

### Debug Mode

Enable debug logging by setting:

```env
DEBUG_MODE=true
```

This provides detailed information about:

- API request/response details
- Signal detection calculations
- Error stack traces
- Performance timing

## License

MIT License - see LICENSE file for details.

## Support

For issues and questions:

1. Check the troubleshooting section above
2. Review debug logs with `DEBUG_MODE=true`
3. Verify API quotas and limits
4. Check API service status pages

## Disclaimer

This bot is for educational and informational purposes only. The signals generated should not be considered as financial advice. Always do your own research and consider consulting with a qualified financial advisor before making investment decisions.

The bot's technical analysis is based on historical data and mathematical indicators, which do not guarantee future performance. Cryptocurrency trading involves significant risk and can result in the loss of your investment.
