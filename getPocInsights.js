const openai = require("./openaiClient");

/**
 * Ask OpenAI to summarize/interpret the POC levels.
 * @param {{symbol:string, levels:{'1H':number,'4H':number,'D':number}}} data
 * @returns {Promise<string>}
 */
async function getPocInsights({ symbol, levels, volume }) {
    const rsp = await openai.responses.create({
        model: 'gpt-5-nano', // pick a cost/speed tier you like
        input: [
            {
                role: 'system',
                content: 'You are a concise trading assistant'
            },
            {
                role: 'user',
                content:
                    `Symbol: ${symbol}\n` +
                    `POC levels:\n` +
                    `- 1H: ${levels['1H']}\n` +
                    `- 4H: ${levels['4H']}\n` +
                    `- 1D: ${levels['1D']}\n\n` +
                    (levels['1W'] ? `- 1W: ${levels['1W']}\n` : '') +
                    `Array of volume of each candles in each timeframe:\n` +
                    `- 1H: ${JSON.stringify(volume['1H'])}\n` +
                    `- 4H: ${JSON.stringify(volume['4H'])}\n` +
                    `- 1D: ${JSON.stringify(volume['1D'])}\n\n` +
                    `- Current price: ${levels['currentPrice']}\n\n` +
                    `Above is volume profile POC of 1H, 4H, 1D timeframe, and also an array of volume of each candles with open, close, min, max in each timeframe, this is example format "[{
    time: xxx,
    open: xxx,
    close: xxx,
    max: xxx,
    min: xxx,
    volume: xxx
            }]",  interpret it based on poc of multi timeframe and volume of each candles in each timeframe and current price`
            }
        ]
    })

    // The Node SDK exposes a convenience string for Responses API:
    // .output_text -> the concatenated textual output
    return rsp.output_text?.trim() ?? ''
}

module.exports = {getPocInsights};
