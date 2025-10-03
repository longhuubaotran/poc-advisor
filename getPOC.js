const TradingView = require('@mathieuc/tradingview');
const {computePOC} = require("./calculatePOC");

function getPOC(config) {
    return new Promise((resolve, reject) => {
        const client = new TradingView.Client()
        const chart = new client.Session.Chart();

        const cleanup = (err) => {
            try {
                chart && chart.delete && chart.delete();
            } catch {
            }
            try {
                client && client.end && client.end();
            } catch {
            }
            if (err) reject(err);
        };


        chart.onError((e) => {
            cleanup(e instanceof Error ? e : new Error(String(e)));
        });
        let resolved = false;

        chart.setMarket(config.symbol, {
            timeframe: config.timeframe,
            range: config.timeframe === '1W' ? 50 : config.range,
        });
        chart.onUpdate(async (e) => {
            console.log(chart.periods);
            
            try {
                const periods = chart.periods || [];
                if (!periods.length) return;
                const currentPrice = periods[0].close;
                const {pocLevel} = computePOC(chart.periods)
                if (!resolved) {
                    resolved = true;
                    cleanup();
                    resolve({pocLevel, currentPrice});
                }
            } catch (err) {
                cleanup(err);
            }
        })
    })
}

module.exports = {getPOC};
