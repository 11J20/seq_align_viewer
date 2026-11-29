/**
 * Advanced pairwise-alignment statistics for bioinformaticians.
 * Computes metrics from the parsed alignment result (querySeq/targetSeq/matchSeq).
 */

function round1(n) {
  return Math.round(n * 10) / 10;
}

export function computeAdvancedStats(data) {
  const empty = {
    gapOpeningsQuery: 0,
    gapOpeningsTarget: 0,
    longestGapQuery: 0,
    longestGapTarget: 0,
    mismatches: 0,
    longestIdenticalRun: 0,
    longestAlignedStretch: 0,
    alignedColumns: 0,
    coveragePct: 0,
    avgColumnEntropy: 0,
    normalizedScore: null
  };
  if (!data || !data.isValid || !data.querySeq || !data.targetSeq) return empty;

  const q = data.querySeq;
  const t = data.targetSeq;
  const n = Math.min(q.length, t.length);

  let gapOpenQ = 0;
  let gapOpenT = 0;
  let runQ = 0;
  let runT = 0;
  let longestGapQ = 0;
  let longestGapT = 0;
  let mismatches = 0;
  let identical = 0;
  let identRun = 0;
  let longestIdenticalRun = 0;
  let alignedCols = 0;
  let stretch = 0;
  let longestAlignedStretch = 0;
  let entropySum = 0;

  for (let i = 0; i < n; i++) {
    const a = q[i];
    const b = t[i];
    const qGap = a === '-';
    const tGap = b === '-';

    // Gap runs (indel segments)
    if (qGap) {
      runQ++;
      if (runQ === 1) gapOpenQ++;
      if (runQ > longestGapQ) longestGapQ = runQ;
    } else {
      runQ = 0;
    }
    if (tGap) {
      runT++;
      if (runT === 1) gapOpenT++;
      if (runT > longestGapT) longestGapT = runT;
    } else {
      runT = 0;
    }

    if (!qGap && !tGap) {
      alignedCols++;
      stretch++;
      if (stretch > longestAlignedStretch) longestAlignedStretch = stretch;

      const x = a.toUpperCase();
      const y = b.toUpperCase();
      if (x === y) {
        identical++;
        identRun++;
        if (identRun > longestIdenticalRun) longestIdenticalRun = identRun;
      } else {
        identRun = 0;
        mismatches++;
      }

      // Shannon entropy of the column (2 sequences -> 0 or 1 bit)
      if (x === y) {
        entropySum += 0;
      } else {
        entropySum += 1; // log2(2) with p=0.5 each
      }
    } else {
      identRun = 0;
      stretch = 0;
    }
  }

  const coveragePct = n > 0 ? (alignedCols / n) * 100 : 0;
  const avgEntropy = alignedCols > 0 ? entropySum / alignedCols : 0;

  // Normalized score: raw score per aligned column (when a numeric score exists)
  let normalizedScore = null;
  const score = data.metadata?.score;
  if (score && score !== 'N/A' && !isNaN(parseFloat(score)) && alignedCols > 0) {
    normalizedScore = round1(parseFloat(score) / alignedCols);
  }

  return {
    gapOpeningsQuery: gapOpenQ,
    gapOpeningsTarget: gapOpenT,
    longestGapQuery: longestGapQ,
    longestGapTarget: longestGapT,
    mismatches,
    longestIdenticalRun,
    longestAlignedStretch,
    alignedColumns: alignedCols,
    coveragePct: round1(coveragePct),
    avgColumnEntropy: round1(avgEntropy),
    normalizedScore
  };
}
