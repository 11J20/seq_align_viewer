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
 * Computes consensus/match symbols based on BLOSUM-style rules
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
    } else if (isConservative(q, t)) {
      result += ':'; // strongly similar
    } else if (isSemiConservative(q, t)) {
      result += '.'; // weakly similar
    } else {
      result += ' '; // mismatch
    }
  }
  return result;
}

/**
 * Conservative substitution groups (standard BLOSUM scoring)
 */
const CONSERVATIVE_GROUPS = [
  new Set(['S', 'T', 'A']),
  new Set(['N', 'E', 'Q', 'K']),
  new Set(['N', 'H', 'Q', 'K']),
  new Set(['N', 'D', 'E', 'Q']),
  new Set(['Q', 'H', 'R', 'K']),
  new Set(['M', 'I', 'L', 'V']),
  new Set(['M', 'I', 'L', 'F']),
  new Set(['H', 'Y']),
  new Set(['F', 'Y', 'W'])
];

const SEMI_CONSERVATIVE_GROUPS = [
  new Set(['C', 'S', 'A']),
  new Set(['A', 'T', 'V']),
  new Set(['S', 'A', 'G']),
  new Set(['S', 'T', 'N', 'K']),
  new Set(['S', 'T', 'P', 'A']),
  new Set(['S', 'G', 'N', 'D']),
  new Set(['S', 'N', 'D', 'E', 'Q', 'K']),
  new Set(['N', 'D', 'E', 'Q', 'H', 'K']),
  new Set(['N', 'E', 'Q', 'H', 'R', 'K']),
  new Set(['F', 'V', 'L', 'I', 'M']),
  new Set(['H', 'F', 'Y'])
];

function isConservative(a, b) {
  return CONSERVATIVE_GROUPS.some(group => group.has(a) && group.has(b));
}

function isSemiConservative(a, b) {
  return SEMI_CONSERVATIVE_GROUPS.some(group => group.has(a) && group.has(b));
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
