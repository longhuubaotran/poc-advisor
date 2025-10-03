
/**
 * @typedef {Object} Bar
 * @property {number} time
 * @property {number} open
 * @property {number} close
 * @property {number} max   // high
 * @property {number} min   // low
 * @property {number} volume
 */

/**
 * Intersection-based volume contribution like in Pine:
 * overlap length (between [y11,y12] and [y21,y22]) / height * vol
 */
function getVol(y11, y12, y21, y22, height, vol) {
    const aMin = Math.min(y11, y12);
    const aMax = Math.max(y11, y12);
    const bMin = Math.min(y21, y22);
    const bMax = Math.max(y21, y22);
    const overlap = Math.max(Math.min(aMax, bMax) - Math.max(aMin, bMin), 0);
    if (!isFinite(overlap) || !isFinite(height) || height <= 0) return 0;
    return (overlap * (vol || 0)) / height;
}

/**
 * Compute POC from bars
 * @param {Bar[]} bars           - Array of bars
 * @param {Object} [opts]
 * @param {number} [opts.cnum=24]  - Row size / number of price bins
 * @param {number} [opts.useLastN] - If set, only last N bars are considered
 * @returns {{
 *   pocLevel: number,
 *   pocIndex: number,
 *   levels: number[],      // bin edges length = cnum+1
 *   totalVols: number[],   // per-bin total volumes length = cnum
 * }}
 */
function computePOC(bars, opts = {}) {
    const cnum = Math.max(5, Math.floor(opts.cnum ?? 24));
    let data = Array.isArray(bars) ? bars.slice() : [];
    if (opts.useLastN && Number.isFinite(opts.useLastN) && opts.useLastN > 0) {
        data = data.slice(-opts.useLastN);
    }
    if (data.length === 0) {
        throw new Error("No bars provided.");
    }

    // Determine global min/max from lows/highs.
    let glbMin = Infinity;
    let glbMax = -Infinity;
    for (const b of data) {
        if (typeof b?.min !== "number" || typeof b?.max !== "number") continue;
        if (b.min < glbMin) glbMin = b.min;
        if (b.max > glbMax) glbMax = b.max;
    }
    if (!isFinite(glbMin) || !isFinite(glbMax) || glbMax <= glbMin) {
        // Fallback to closes if min/max are weird
        const closes = data.map(b => b.close).filter(Number.isFinite);
        const minC = Math.min(...closes);
        const maxC = Math.max(...closes);
        glbMin = isFinite(minC) ? minC : 0;
        glbMax = isFinite(maxC) ? maxC : glbMin + 1e-6;
    }

    const range = Math.max(glbMax - glbMin, Number.EPSILON);
    const step = range / cnum;

    // Build bin edges
    const levels = new Array(cnum + 1);
    for (let x = 0; x <= cnum; x++) {
        levels[x] = glbMin + step * x;
    }

    // volumes array for up/down sides (as per Pine’s approach)
    const volumes = new Float64Array(cnum * 2); // initialized to 0

    // Accumulate volume contributions
    for (const b of data) {
        const o = +b.open, c = +b.close, h = +b.max, l = +b.min, v = +b.volume;
        if (![o, c, h, l, v].every(Number.isFinite)) continue;

        const bodyTop = Math.max(c, o);
        const bodyBot = Math.min(c, o);
        const green   = c >= o;

        const topWick    = h - bodyTop;
        const bottomWick = bodyBot - l;
        const body       = bodyTop - bodyBot;

        const denom = 2 * topWick + 2 * bottomWick + body;
        const bodyVol       = denom !== 0 ? (body       * v) / denom : 0;
        const topWickVol    = denom !== 0 ? (2 * topWick * v) / denom : 0;
        const bottomWickVol = denom !== 0 ? (2 * bottomWick * v) / denom : 0;

        for (let x = 0; x < cnum; x++) {
            const y1 = levels[x], y2 = levels[x + 1];

            // "Up" side contribution (greens only for body; wicks always half)
            const upv =
                (green ? getVol(y1, y2, bodyBot, bodyTop, body, bodyVol) : 0) +
                getVol(y1, y2, bodyTop, h, topWick, topWickVol) / 2 +
                getVol(y1, y2, bodyBot, l, bottomWick, bottomWickVol) / 2;
            volumes[x] += upv;

            // "Down" side contribution (reds only for body; wicks always half)
            const dnv =
                (!green ? getVol(y1, y2, bodyBot, bodyTop, body, bodyVol) : 0) +
                getVol(y1, y2, bodyTop, h, topWick, topWickVol) / 2 +
                getVol(y1, y2, bodyBot, l, bottomWick, bottomWickVol) / 2;
            volumes[x + cnum] += dnv;
        }
    }

    // Total per bin
    const totalVols = new Float64Array(cnum);
    for (let x = 0; x < cnum; x++) {
        totalVols[x] = volumes[x] + volumes[x + cnum];
    }

    // POC index & level (mid of bin)
    let pocIndex = 0;
    let maxVol = -Infinity;
    for (let i = 0; i < cnum; i++) {
        if (totalVols[i] > maxVol) {
            maxVol = totalVols[i];
            pocIndex = i;
        }
    }
    const rawPoc = (levels[pocIndex] + levels[pocIndex + 1]) / 2;
    const pocLevel = Math.round(rawPoc * 1000) / 1000;
    return { pocLevel, pocIndex, levels, totalVols: Array.from(totalVols) };
}

module.exports = { computePOC };