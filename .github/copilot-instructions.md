<!-- Use this file to provide workspace-specific custom instructions to Copilot. For more details, visit https://code.visualstudio.com/docs/copilot/copilot-customization#_use-a-githubcopilotinstructionsmd-file -->

## Crypto Golden Cross Indicator Bot

This is a TypeScript Node.js Telegram bot that monitors crypto tokens using TAAPI.io API and sends alerts for potential bullish reversals and golden cross signals.

### Key Components:
- **TAAPI Service**: Fetches technical indicators from TAAPI.io
- **Telegram Service**: Sends notifications to Telegram chat
- **Indicator Logic**: Analyzes RSI and Stochastic indicators
- **Market Cap Filter**: Uses CoinGecko API for market cap filtering

### Monitored Indicators:
- Stochastic (K < 20 oversold, K > D crossover)
- RSI (< 30 oversold or < 50 weak trend)
- Market cap filter (< $1B)

### Architecture:
- Modular TypeScript services
- Environment-based configuration
- Error handling and rate limiting
- Scheduled monitoring with cron jobs