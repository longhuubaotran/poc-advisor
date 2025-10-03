const openai = require("./openaiClient");

/**
 * Ask OpenAI to summarize/interpret the POC levels.
 * @param {{symbol:string, levels:{'1H':number,'4H':number,'D':number}}} data
 * @returns {Promise<string>}
 */
async function getPocInsights({symbol, levels}) {
    // Use the Responses API (recommended in current docs).
    // If you prefer Chat Completions, it's similar—this keeps you on the latest path.
    const rsp = await openai.responses.create({
        model: "gpt-5-nano", // pick a cost/speed tier you like
        input: [
            {
                role: "system",
                content:
                    "You are a concise trading assistant",
            },
            {
                role: "user",
                content:
                    `Symbol: ${symbol}\n` +
                    `POC levels:\n` +
                    `- 1H: ${levels["1H"]}\n` +
                    `- 4H: ${levels["4H"]}\n` +
                    `- 1D: ${levels["1D"]}\n\n` +
                    (levels["1W"] ? `- 1W: ${levels["1W"]}\n` : "") +
                    `- Current price: ${levels["currentPrice"]}\n\n` +
                    "Above is volume profile POC, interpret it",
            },
        ],
    });

    // The Node SDK exposes a convenience string for Responses API:
    // .output_text -> the concatenated textual output
    return rsp.output_text?.trim() ?? "";
}

module.exports = {getPocInsights};
