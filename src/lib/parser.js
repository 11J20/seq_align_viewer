/**
 * Pairwise Sequence Alignment Parser
 * Robust parsing for EMBOSS (Water, Needle), ClustalW / Clustal Omega (.aln),
 * BLAST-like pairwise formats, and paired FASTA sequences.
 */

import { getResidueColor, AA_COLORS } from './colors.js';

export function parseAlignment(rawText) {
  if (!rawText || !rawText.trim()) {
    return {
      isValid: false,
      error: 'Empty input provided'
    };
  }

  const lines = rawText.split(/\r?\n/);
  
  // Detect format
  const isEmboss = lines.some(l => l.startsWith('# Program:') || l.startsWith('# Aligned_sequence:'));
  const isClustal = lines.some(l => l.toUpperCase().includes('CLUSTAL'));
  const isFasta = lines.some(l => l.trim().startsWith('>'));

  if (isEmboss) {
    return parseEmbossFormat(lines, rawText);
  } else if (isClustal) {
    return parseClustalFormat(lines, rawText);
  } else if (isFasta) {
    return parseFastaPairFormat(lines, rawText);
  } else {
    // Try generic block parser
    const genericResult = parseGenericPairwise(lines, rawText);
    if (genericResult.isValid) return genericResult;
    // Fallback: try FASTA or clean lines
    return parseFlexiblePairwise(lines, rawText);
  }
}

/**
 * Parses EMBOSS Water / Needle / Matcher format
 */
function parseEmbossFormat(lines, rawText) {
  const metadata = {
    format: 'EMBOSS',
    program: 'EMBOSS Alignment',
    queryName: 'Sequence 1',
    targetName: 'Sequence 2',
    matrix: 'Unknown',
    gapPenalty: 'N/A',
    extendPenalty: 'N/A',
    length: 0,
    identityCount: 0,
    identityPct: 0,
    similarityCount: 0,
    similarityPct: 0,
    gapsCount: 0,
    gapsPct: 0,
    score: 'N/A',
    rawHeader: []
  };

  let queryFull = '';
  let targetFull = '';
  let matchFull = '';

  const seqNames = [];

  // Parse header metadata
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.startsWith('#')) {
      metadata.rawHeader.push(line);
      const progMatch = line.match(/#\s*Program:\s*(.+)/i);
      if (progMatch) metadata.program = `EMBOSS ${progMatch[1].trim()}`;

      const seqMatch = line.match(/#\s*Aligned_sequence:\s*\d+:\s*(.+)/i);
      if (seqMatch) seqNames.push(seqMatch[1].trim());

      const matrixMatch = line.match(/#\s*Matrix:\s*(.+)/i);
      if (matrixMatch) metadata.matrix = matrixMatch[1].trim();

      const gapPenMatch = line.match(/#\s*Gap_penalty:\s*([\d.]+)/i);
      if (gapPenMatch) metadata.gapPenalty = gapPenMatch[1].trim();

      const extPenMatch = line.match(/#\s*Extend_penalty:\s*([\d.]+)/i);
      if (extPenMatch) metadata.extendPenalty = extPenMatch[1].trim();

      const lenMatch = line.match(/#\s*Length:\s*(\d+)/i);
      if (lenMatch) metadata.length = parseInt(lenMatch[1], 10);

      const idMatch = line.match(/#\s*Identity:\s*(\d+)\/(\d+)\s*\(\s*([\d.]+)%\)/i);
      if (idMatch) {
        metadata.identityCount = parseInt(idMatch[1], 10);
        metadata.identityPct = parseFloat(idMatch[3]);
      }

      const simMatch = line.match(/#\s*Similarity:\s*(\d+)\/(\d+)\s*\(\s*([\d.]+)%\)/i);
      if (simMatch) {
        metadata.similarityCount = parseInt(simMatch[1], 10);
        metadata.similarityPct = parseFloat(simMatch[3]);
      }

      const gapMatch = line.match(/#\s*Gaps:\s*(\d+)\/(\d+)\s*\(\s*([\d.]+)%\)/i);
      if (gapMatch) {
        metadata.gapsCount = parseInt(gapMatch[1], 10);
        metadata.gapsPct = parseFloat(gapMatch[3]);
      }

      const scoreMatch = line.match(/#\s*Score:\s*([\d.]+)/i);
      if (scoreMatch) metadata.score = scoreMatch[1].trim();
    }
  }

  if (seqNames.length >= 2) {
    metadata.queryName = seqNames[0];
    metadata.targetName = seqNames[1];
  }

  // Parse alignment content
  // In EMBOSS srspair format:
  // Seq1_id   start seq_chunk   end
  //           match_symbols
  // Seq2_id   start seq_chunk   end
  let i = 0;
  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed || trimmed.startsWith('#')) {
      i++;
      continue;
    }

    // Try to match seq line: Name <start_num> <seq> <end_num>
    const seqLineRegex = /^(\S+)\s+(\d+)\s+([A-Za-z\-]+)\s*(\d*)/;
    const match1 = rawLine.match(seqLineRegex);

    if (match1 && i + 2 < lines.length) {
      const qName = match1[1];
      const qChunk = match1[3];
      if (!metadata.queryName || metadata.queryName === 'Sequence 1') {
        metadata.queryName = qName;
      }

      // The match line is usually at i + 1, indented
      const matchLineRaw = lines[i + 1];
      // Target line is at i + 2
      const targetLineRaw = lines[i + 2];
      const match2 = targetLineRaw.match(seqLineRegex);

      if (match2) {
        const tName = match2[1];
        const tChunk = match2[3];
        if (!metadata.targetName || metadata.targetName === 'Sequence 2') {
          metadata.targetName = tName;
        }

        // Extract consensus / match symbols aligning with the sequence chunk
        const qSeqStartCol = rawLine.indexOf(qChunk);
        let mChunk = '';
        if (qSeqStartCol !== -1 && matchLineRaw.length >= qSeqStartCol) {
          mChunk = matchLineRaw.substring(qSeqStartCol, qSeqStartCol + qChunk.length);
        } else {
          // Fallback compute match
          mChunk = computeMatchSymbols(qChunk, tChunk);
        }

        // Pad match chunk if shorter than qChunk
        if (mChunk.length < qChunk.length) {
          mChunk = mChunk.padEnd(qChunk.length, ' ');
        }

        queryFull += qChunk;
        matchFull += mChunk;
        targetFull += tChunk;

        i += 3;
        continue;
      }
    }
    i++;
  }

  return buildAlignmentResult(metadata, queryFull, targetFull, matchFull, rawText);
}

/**
 * Parses ClustalW / Clustal Omega (.aln) format
 */
function parseClustalFormat(lines, rawText) {
  const metadata = {
    format: 'ClustalW',
    program: 'Clustal Alignment',
    queryName: 'Sequence 1',
    targetName: 'Sequence 2',
    matrix: 'Clustal Matrix',
    gapPenalty: 'N/A',
    extendPenalty: 'N/A',
    score: 'N/A',
    rawHeader: []
  };

  const seqMap = new Map();
  const seqKeys = [];
  let consensusBlocks = [];

  // Identify sequence names and blocks
  let i = 0;
  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed || trimmed.toUpperCase().startsWith('CLUSTAL')) {
      if (trimmed) metadata.rawHeader.push(trimmed);
      i++;
      continue;
    }

    // Check if line is consensus symbol line (contains only *, :, ., and spaces)
    if (/^[ *:\.]*$/.test(rawLine) && rawLine.length > 0 && !/^\s*$/.test(rawLine)) {
      // This is a consensus line
      consensusBlocks.push({ lineIndex: i, text: rawLine });
      i++;
      continue;
    }

    // Check for sequence line: Name sequence [optional number]
    const seqMatch = rawLine.match(/^(\S+)\s+([A-Za-z\-]+)(\s+\d+)?$/);
    if (seqMatch) {
      const name = seqMatch[1];
      const seq = seqMatch[2];
      if (!seqMap.has(name)) {
        seqMap.set(name, '');
        seqKeys.push(name);
      }
      seqMap.set(name, seqMap.get(name) + seq);
    }
    i++;
  }

  if (seqKeys.length >= 2) {
    metadata.queryName = seqKeys[0];
    metadata.targetName = seqKeys[1];
    const queryFull = seqMap.get(seqKeys[0]);
    const targetFull = seqMap.get(seqKeys[1]);
    const matchFull = computeMatchSymbols(queryFull, targetFull);
    return buildAlignmentResult(metadata, queryFull, targetFull, matchFull, rawText);
  }

  return parseGenericPairwise(lines, rawText);
}

/**
 * Parses FASTA format with 2 sequences
 */
function parseFastaPairFormat(lines, rawText) {
  const metadata = {
    format: 'FASTA Pairwise',
    program: 'Pairwise Alignment',
    queryName: 'Sequence 1',
    targetName: 'Sequence 2',
    matrix: 'N/A',
    gapPenalty: 'N/A',
    extendPenalty: 'N/A',
    score: 'N/A',
    rawHeader: []
  };

  const records = [];
  let currentHeader = '';
  let currentSeq = '';

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('>')) {
      if (currentHeader || currentSeq) {
        records.push({ header: currentHeader, seq: currentSeq });
      }
      currentHeader = trimmed.substring(1).trim();
      currentSeq = '';
    } else if (trimmed) {
      currentSeq += trimmed.replace(/\s+/g, '');
    }
  }
  if (currentHeader || currentSeq) {
    records.push({ header: currentHeader, seq: currentSeq });
  }

  if (records.length >= 2) {
    metadata.queryName = records[0].header.split(/\s+/)[0] || 'Sequence 1';
    metadata.targetName = records[1].header.split(/\s+/)[0] || 'Sequence 2';
    const queryFull = records[0].seq;
    const targetFull = records[1].seq;
    const matchFull = computeMatchSymbols(queryFull, targetFull);
    return buildAlignmentResult(metadata, queryFull, targetFull, matchFull, rawText);
  }

  return {
    isValid: false,
    error: 'Could not find two aligned sequences in FASTA input'
  };
}

/**
 * Parses generic pairwise format (e.g. BLAST-like or block by block)
 */
function parseGenericPairwise(lines, rawText) {
  const metadata = {
    format: 'Pairwise Alignment',
    program: 'Pairwise Alignment',
    queryName: 'Query',
    targetName: 'Sbjct',
    matrix: 'N/A',
    gapPenalty: 'N/A',
    extendPenalty: 'N/A',
    score: 'N/A',
    rawHeader: []
  };

  let queryFull = '';
  let targetFull = '';
  let matchFull = '';

  let i = 0;
  while (i < lines.length) {
    const line1 = lines[i];
    const t1 = line1.trim();

    if (!t1 || t1.startsWith('#')) {
      i++;
      continue;
    }

    // Match Query/Seq1 line
    const match1 = line1.match(/^(\S+)\s+(\d+)?\s*([A-Za-z\-]{10,})\s*(\d+)?$/);
    if (match1 && i + 2 < lines.length) {
      const line2 = lines[i + 1];
      const line3 = lines[i + 2];
      const match3 = line3.match(/^(\S+)\s+(\d+)?\s*([A-Za-z\-]{10,})\s*(\d+)?$/);

      if (match3) {
        metadata.queryName = match1[1];
        metadata.targetName = match3[1];
        const qSeq = match1[3];
        const tSeq = match3[3];

        const qPos = line1.indexOf(qSeq);
        let mSeq = '';
        if (qPos !== -1 && line2.length >= qPos) {
          mSeq = line2.substring(qPos, qPos + qSeq.length);
        } else {
          mSeq = computeMatchSymbols(qSeq, tSeq);
        }

        queryFull += qSeq;
        targetFull += tSeq;
        matchFull += mSeq.padEnd(qSeq.length, ' ');

        i += 3;
        continue;
      }
    }
    i++;
  }

  if (queryFull.length > 0 && queryFull.length === targetFull.length) {
    return buildAlignmentResult(metadata, queryFull, targetFull, matchFull, rawText);
  }

  return { isValid: false, error: 'Unrecognized pairwise alignment format' };
}

/**
 * Flexible fallback parser for two long raw sequences or blocks
 */
function parseFlexiblePairwise(lines, rawText) {
  const validChars = /^[A-Za-z\-]+$/;
  const seqLines = lines.map(l => l.trim()).filter(l => l && !l.startsWith('#') && validChars.test(l));

  if (seqLines.length === 2 && seqLines[0].length === seqLines[1].length) {
    const metadata = {
      format: 'Raw Aligned Sequences',
      program: 'Pairwise Alignment',
      queryName: 'Sequence 1',
      targetName: 'Sequence 2',
      matrix: 'N/A',
      gapPenalty: 'N/A',
      extendPenalty: 'N/A',
      score: 'N/A',
      rawHeader: []
    };
    const qSeq = seqLines[0];
    const tSeq = seqLines[1];
    const mSeq = computeMatchSymbols(qSeq, tSeq);
    return buildAlignmentResult(metadata, qSeq, tSeq, mSeq, rawText);
  }

  return {
    isValid: false,
    error: 'Unable to parse alignment file. Please ensure it is a standard EMBOSS, ClustalW, or pairwise format.'
  };
}

/**
 * Extracts a plain DNA/RNA sequence from raw text (FASTA-aware).
 * Strips header lines and keeps only ACGTN/U bases.
 */
export function extractFastaSequence(text) {
  if (!text) return '';
  return text
    .split(/\r?\n/)
    .filter((line) => !line.trim().startsWith('>'))
    .join('')
    .toUpperCase()
    .replace(/[^ACGTUN]/g, '');
}

/**
 * Computes consensus/match symbols following standard ClustalW notation:
 *   '|' identical residue
 *   ':' strongly conserved substitution  (PAM250 score >= 0.5)
 *   '.' weakly conserved substitution    (0 < PAM250 score < 0.5)
 *   ' ' non-conserved substitution or gap
 */
export function computeMatchSymbols(qSeq, tSeq) {
  let result = '';
  const len = Math.min(qSeq.length, tSeq.length);

  for (let i = 0; i < len; i++) {
    const q = qSeq[i].toUpperCase();
    const t = tSeq[i].toUpperCase();

    if (q === '-' || t === '-') {
      result += ' ';
    } else if (q === t) {
      result += '|'; // identical
    } else {
      const score = pam250Score(q, t);
      if (score >= 0.5) result += ':'; // strongly conserved
      else if (score > 0) result += '.'; // weakly conserved
      else result += ' '; // non-conserved
    }
  }
  return result;
}

/**
 * Normalized PAM250 substitution scores (raw value / 10, as used by ClustalW).
 * Positive scores indicate substitutions observed more often than random chance.
 */
const PAM250 = {
  A: { A: 2, R: -2, N: 0, D: 0, C: -2, Q: 0, E: 0, G: 1, H: -1, I: -1, L: -2, K: -1, M: -1, F: -3, P: 1, S: 1, T: 1, W: -6, Y: -3, V: 0 },
  R: { A: -2, R: 6, N: 0, D: -6, C: -4, Q: 2, E: -4, G: -2, H: -4, I: -2, L: -4, K: 3, M: -2, F: -4, P: -2, S: -1, T: -1, W: 2, Y: -4, V: -2 },
  N: { A: 0, R: 0, N: 2, D: 2, C: -4, Q: 1, E: 1, G: 0, H: 2, I: -2, L: -3, K: 1, M: -2, F: -3, P: 0, S: 1, T: 0, W: -4, Y: -2, V: -2 },
  D: { A: 0, R: -6, N: 2, D: 4, C: -5, Q: 2, E: 3, G: 1, H: 1, I: -2, L: -4, K: 0, M: -3, F: -6, P: -1, S: 0, T: 0, W: -7, Y: -4, V: -2 },
  C: { A: -2, R: -4, N: -4, D: -5, C: 12, Q: -5, E: -5, G: -3, H: -3, I: -2, L: -6, K: -5, M: -5, F: -4, P: -3, S: 0, T: -2, W: -8, Y: 0, V: -2 },
  Q: { A: 0, R: 2, N: 1, D: 2, C: -5, Q: 4, E: 2, G: -1, H: 3, I: -2, L: -2, K: 1, M: -1, F: -5, P: 0, S: -1, T: -1, W: -5, Y: -4, V: -2 },
  E: { A: 0, R: -4, N: 1, D: 3, C: -5, Q: 2, E: 4, G: 0, H: 1, I: -2, L: -3, K: 0, M: -2, F: -5, P: -1, S: 0, T: -1, W: -7, Y: -5, V: -2 },
  G: { A: 1, R: -2, N: 0, D: 1, C: -3, Q: -1, E: 0, G: 5, H: -2, I: -3, L: -4, K: -2, M: -3, F: -5, P: 0, S: 1, T: 0, W: -7, Y: -5, V: -1 },
  H: { A: -1, R: -4, N: 2, D: 1, C: -3, Q: 3, E: 1, G: -2, H: 6, I: -2, L: -2, K: 0, M: -2, F: -2, P: 0, S: -1, T: -1, W: -3, Y: -2, V: -2 },
  I: { A: -1, R: -2, N: -2, D: -2, C: -2, Q: -2, E: -2, G: -3, H: -2, I: 5, L: 2, K: -2, M: 2, F: 1, P: -2, S: -1, T: 0, W: -5, Y: -1, V: 4 },
  L: { A: -2, R: -4, N: -3, D: -4, C: -6, Q: -2, E: -3, G: -4, H: -2, I: 2, L: 6, K: -3, M: 4, F: 2, P: -3, S: -3, T: -2, W: -2, Y: -1, V: 2 },
  K: { A: -1, R: 3, N: 1, D: 0, C: -5, Q: 1, E: 0, G: -2, H: 0, I: -2, L: -3, K: 5, M: -1, F: -5, P: -1, S: -1, T: 0, W: -4, Y: -4, V: -2 },
  M: { A: -1, R: -2, N: -2, D: -3, C: -5, Q: -1, E: -2, G: -3, H: -2, I: 2, L: 4, K: -1, M: 6, F: 0, P: -2, S: -1, T: -1, W: -4, Y: -2, V: 2 },
  F: { A: -3, R: -4, N: -3, D: -6, C: -4, Q: -5, E: -5, G: -5, H: -2, I: 1, L: 2, K: -5, M: 0, F: 9, P: -5, S: -3, T: -3, W: 0, Y: 7, V: -1 },
  P: { A: 1, R: -2, N: 0, D: -1, C: -3, Q: 0, E: -1, G: 0, H: 0, I: -2, L: -3, K: -1, M: -2, F: -5, P: 6, S: 1, T: 0, W: -6, Y: -5, V: -1 },
  S: { A: 1, R: -1, N: 1, D: 0, C: 0, Q: -1, E: 0, G: 1, H: -1, I: -1, L: -3, K: -1, M: -1, F: -3, P: 1, S: 3, T: 2, W: -2, Y: -3, V: -1 },
  T: { A: 1, R: -1, N: 0, D: 0, C: -2, Q: -1, E: -1, G: 0, H: -1, I: 0, L: -2, K: 0, M: -1, F: -3, P: 0, S: 2, T: 3, W: -5, Y: -3, V: 0 },
  W: { A: -6, R: 2, N: -4, D: -7, C: -8, Q: -5, E: -7, G: -7, H: -3, I: -5, L: -2, K: -4, M: -4, F: 0, P: -6, S: -2, T: -5, W: 17, Y: 0, V: -6 },
  Y: { A: -3, R: -4, N: -2, D: -4, C: 0, Q: -4, E: -5, G: -5, H: -2, I: -1, L: -1, K: -4, M: -2, F: 7, P: -5, S: -3, T: -3, W: 0, Y: 10, V: -2 },
  V: { A: 0, R: -2, N: -2, D: -2, C: -2, Q: -2, E: -2, G: -1, H: -2, I: 4, L: 2, K: -2, M: 2, F: -1, P: -1, S: -1, T: 0, W: -6, Y: -2, V: 4 }
};

function pam250Score(a, b) {
  const row = PAM250[a];
  if (!row || row[b] === undefined) return -1;
  return row[b] / 10;
}

/**
 * Builds the finalized alignment data structure with calculated statistics and residue info
 */
function buildAlignmentResult(metadata, queryFull, targetFull, matchFull, rawText) {
  const len = Math.max(queryFull.length, targetFull.length);
  // Pad if necessary
  const qSeq = queryFull.padEnd(len, '-');
  const tSeq = targetFull.padEnd(len, '-');
  const mSeq = matchFull.padEnd(len, ' ');

  // Compute stats if not already provided by header
  let identical = 0;
  let similar = 0;
  let gaps = 0;

  for (let i = 0; i < len; i++) {
    const q = qSeq[i];
    const t = tSeq[i];
    const m = mSeq[i];

    if (q === '-' || t === '-') {
      gaps++;
    } else if (q.toUpperCase() === t.toUpperCase()) {
      identical++;
      similar++;
    } else if (m === '|' || m === '*' || m === ':') {
      similar++;
    } else if (m === '.') {
      similar++;
    }
  }

  if (!metadata.length || metadata.length === 0) {
    metadata.length = len;
  }
  if (!metadata.identityCount || metadata.identityCount === 0) {
    metadata.identityCount = identical;
    metadata.identityPct = len > 0 ? parseFloat(((identical / len) * 100).toFixed(1)) : 0;
  }
  if (!metadata.similarityCount || metadata.similarityCount === 0) {
    metadata.similarityCount = similar;
    metadata.similarityPct = len > 0 ? parseFloat(((similar / len) * 100).toFixed(1)) : 0;
  }
  if (!metadata.gapsCount || metadata.gapsCount === 0) {
    metadata.gapsCount = gaps;
    metadata.gapsPct = len > 0 ? parseFloat(((gaps / len) * 100).toFixed(1)) : 0;
  }

  // Pre-calculate coordinate tracking arrays
  const queryCoords = [];
  const targetCoords = [];
  let qCounter = 0;
  let tCounter = 0;

  for (let i = 0; i < len; i++) {
    const qChar = qSeq[i];
    const tChar = tSeq[i];

    if (qChar !== '-') qCounter++;
    if (tChar !== '-') tCounter++;

    queryCoords.push(qChar === '-' ? null : qCounter);
    targetCoords.push(tChar === '-' ? null : tCounter);
  }

  // Total un-gapped sequence lengths
  metadata.queryLength = qCounter;
  metadata.targetLength = tCounter;

  return {
    isValid: true,
    metadata,
    querySeq: qSeq,
    targetSeq: tSeq,
    matchSeq: mSeq,
    queryCoords,
    targetCoords,
    rawText,
    totalColumns: len
  };
}

/**
 * Helper to split alignment into customizable blocks (e.g., 50, 60, 80 residues)
 */
export function chunkAlignment(alignmentData, blockSize = 50) {
  if (!alignmentData || !alignmentData.isValid) return [];

  const { querySeq, targetSeq, matchSeq, queryCoords, targetCoords } = alignmentData;
  const total = alignmentData.totalColumns;
  const effectiveBlockSize = blockSize > 0 ? blockSize : total;
  const blocks = [];

  for (let start = 0; start < total; start += effectiveBlockSize) {
    const end = Math.min(start + effectiveBlockSize, total);
    const qChunk = querySeq.slice(start, end);
    const tChunk = targetSeq.slice(start, end);
    const mChunk = matchSeq.slice(start, end);

    // Find first non-null coord in chunk
    let qStart = null;
    let qEnd = null;
    let tStart = null;
    let tEnd = null;

    for (let i = start; i < end; i++) {
      if (qStart === null && queryCoords[i] !== null) qStart = queryCoords[i];
      if (queryCoords[i] !== null) qEnd = queryCoords[i];

      if (tStart === null && targetCoords[i] !== null) tStart = targetCoords[i];
      if (targetCoords[i] !== null) tEnd = targetCoords[i];
    }

    // Array of column objects for granular rendering and tooltips
    const columns = [];
    for (let i = start; i < end; i++) {
      const colIndex = i;
      const qChar = querySeq[i];
      const tChar = targetSeq[i];
      const mChar = matchSeq[i];
      const isIdentical = qChar.toUpperCase() === tChar.toUpperCase() && qChar !== '-';
      const isGap = qChar === '-' || tChar === '-';
      const isSimilar = !isIdentical && !isGap && (mChar === ':' || mChar === '.' || mChar === '|');

      columns.push({
        columnIndex: colIndex,
        qChar,
        qCoord: queryCoords[i],
        tChar,
        tCoord: targetCoords[i],
        mChar,
        isIdentical,
        isSimilar,
        isGap,
        qColor: getResidueColor(qChar),
        tColor: getResidueColor(tChar)
      });
    }

    blocks.push({
      blockIndex: Math.floor(start / effectiveBlockSize) + 1,
      startColumn: start,
      endColumn: end,
      qStart: qStart || 0,
      qEnd: qEnd || 0,
      tStart: tStart || 0,
      tEnd: tEnd || 0,
      columns
    });
  }

  return blocks;
}
