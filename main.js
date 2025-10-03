const {getPOC} = require("./getPOC");
const {getPocInsights} = require("./getPocInsights");
(async () => {
    const BTCConfig = {
        symbol: 'BINANCE:BTCUSDT',
        timeframe: ['1H', '4H', '1D'],
        range: 100
    };

    const USDJPYConfig = {
        symbol: 'USDJPY',
        timeframe: ['1H', '4H', '1D'],
        range: 100
    }

    const BTC_POC = await Promise.all(BTCConfig.timeframe.map(timeframe => {
        return getPOC({symbol: BTCConfig.symbol, timeframe, range: BTCConfig.range});
    }))
    const BTCLevels = {
        "1H": BTC_POC[0]['pocLevel'],
        "4H": BTC_POC[1]['pocLevel'],
        "1D": BTC_POC[2]['pocLevel'],
        currentPrice: BTC_POC[0]['currentPrice'],
    };

    console.log(BTCLevels);
    // const summary = await getPocInsights({
    //     symbol: BTCConfig.symbol,
    //     levels: BTCLevels,
    // });

    // console.log("\n--- OpenAI Insight ---\n" + summary + "\n");
})();

