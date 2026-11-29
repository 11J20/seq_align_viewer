/**
 * Comprehensive Amino Acid Pastel Color Palette
 * Defined strictly according to specification (all 26 uppercase letters + gap '-')
 */

export const AA_COLORS = {
  // Standard 20 Amino Acids
  A: '#FFD1DC', // Pastel Pink
  R: '#D6EEFF', // Pastel Ice Blue
  N: '#E8FFD9', // Pastel Mint Green
  D: '#FFB7B2', // Pastel Red/Coral
  C: '#FFF1C5', // Pastel Yellow
  Q: '#E1CBD7', // Pastel Dusty Rose
  E: '#FFDAC1', // Pastel Orange
  G: '#E2F0CB', // Pastel Lime
  H: '#D4C4FB', // Pastel Lavender
  I: '#FFC6FF', // Pastel Magenta
  L: '#BFFCC6', // Pastel Light Green
  K: '#C7CEEA', // Pastel Periwinkle
  M: '#FFECEF', // Pastel Blush
  F: '#C5E0DC', // Pastel Sage Green
  P: '#F3E5AB', // Pastel Vanilla
  S: '#E8E8E8', // Pastel Silver
  T: '#F0E6EF', // Pastel Orchid
  W: '#DED2F9', // Pastel Violet
  Y: '#FCE1E4', // Pastel Salmon
  V: '#D8F8F8', // Pastel Cyan

  // Rare & Ambiguous Cases
  U: '#F0FFF0', // Pastel Honeydew (Selenocysteine)
  O: '#FFF0F5', // Pastel Lavender Blush (Pyrrolysine)
  B: '#FFE4E1', // Pastel Misty Rose (Asparagine / Aspartate)
  Z: '#E6E6FA', // Pastel Lavender Gray (Glutamine / Glutamate)
  X: '#F5F5DC', // Pastel Beige (Any / Unknown AA)
  J: '#FAF0E6', // Pastel Linen (Leucine / Isoleucine)

  // Gap
  '-': '#F1F3F5', // Neutral Light Gray
};

export const AA_INFO = {
  A: { name: 'Alanine', code3: 'Ala', group: 'Aliphatic / Hydrophobic', colorName: 'Pastel Pink' },
  R: { name: 'Arginine', code3: 'Arg', group: 'Basic (+)', colorName: 'Pastel Ice Blue' },
  N: { name: 'Asparagine', code3: 'Asn', group: 'Polar / Neutral', colorName: 'Pastel Mint Green' },
  D: { name: 'Aspartate', code3: 'Asp', group: 'Acidic (-)', colorName: 'Pastel Red/Coral' },
  C: { name: 'Cysteine', code3: 'Cys', group: 'Special / Thiol', colorName: 'Pastel Yellow' },
  Q: { name: 'Glutamine', code3: 'Gln', group: 'Polar / Neutral', colorName: 'Pastel Dusty Rose' },
  E: { name: 'Glutamate', code3: 'Glu', group: 'Acidic (-)', colorName: 'Pastel Orange' },
  G: { name: 'Glycine', code3: 'Gly', group: 'Special / Small', colorName: 'Pastel Lime' },
  H: { name: 'Histidine', code3: 'His', group: 'Basic / Aromatic', colorName: 'Pastel Lavender' },
  I: { name: 'Isoleucine', code3: 'Ile', group: 'Aliphatic / Hydrophobic', colorName: 'Pastel Magenta' },
  L: { name: 'Leucine', code3: 'Leu', group: 'Aliphatic / Hydrophobic', colorName: 'Pastel Light Green' },
  K: { name: 'Lysine', code3: 'Lys', group: 'Basic (+)', colorName: 'Pastel Periwinkle' },
  M: { name: 'Methionine', code3: 'Met', group: 'Hydrophobic / Sulfur', colorName: 'Pastel Blush' },
  F: { name: 'Phenylalanine', code3: 'Phe', group: 'Aromatic / Hydrophobic', colorName: 'Pastel Sage Green' },
  P: { name: 'Proline', code3: 'Pro', group: 'Special / Cyclic', colorName: 'Pastel Vanilla' },
  S: { name: 'Serine', code3: 'Ser', group: 'Polar / Hydroxyl', colorName: 'Pastel Silver' },
  T: { name: 'Threonine', code3: 'Thr', group: 'Polar / Hydroxyl', colorName: 'Pastel Orchid' },
  W: { name: 'Tryptophan', code3: 'Trp', group: 'Aromatic / Hydrophobic', colorName: 'Pastel Violet' },
  Y: { name: 'Tyrosine', code3: 'Tyr', group: 'Aromatic / Polar', colorName: 'Pastel Salmon' },
  V: { name: 'Valine', code3: 'Val', group: 'Aliphatic / Hydrophobic', colorName: 'Pastel Cyan' },
  U: { name: 'Selenocysteine', code3: 'Sec', group: 'Rare / 21st AA', colorName: 'Pastel Honeydew' },
  O: { name: 'Pyrrolysine', code3: 'Pyl', group: 'Rare / 22nd AA', colorName: 'Pastel Lavender Blush' },
  B: { name: 'Asx (Asp/Asn)', code3: 'Asx', group: 'Ambiguous', colorName: 'Pastel Misty Rose' },
  Z: { name: 'Glx (Glu/Gln)', code3: 'Glx', group: 'Ambiguous', colorName: 'Pastel Lavender Gray' },
  X: { name: 'Any / Unknown', code3: 'Xaa', group: 'Unknown', colorName: 'Pastel Beige' },
  J: { name: 'Xle (Leu/Ile)', code3: 'Xle', group: 'Ambiguous', colorName: 'Pastel Linen' },
  '-': { name: 'Gap', code3: 'Gap', group: 'Indel Gap', colorName: 'Light Gray' }
};

/**
 * Returns background color for an amino acid code
 */
export function getResidueColor(char) {
  if (!char) return '#FFFFFF';
  const upper = char.toUpperCase();
  return AA_COLORS[upper] || (upper === '-' ? '#F1F3F5' : '#F8FAFC');
}

/**
 * Returns accessible text color for contrast with pastel backgrounds
 */
export function getResidueTextColor(char) {
  if (!char || char === ' ') return '#64748B';
  if (char === '-') return '#94A3B8';
  return '#1E293B'; // Dark slate for excellent readability on soft pastel colors
}

/**
 * Group definitions for legend
 */
export const AA_GROUPS = [
  {
    name: 'Aliphatic & Hydrophobic',
    description: 'Non-polar side chains',
    members: ['A', 'V', 'I', 'L', 'M']
  },
  {
    name: 'Aromatic',
    description: 'Ring-containing residues',
    members: ['F', 'W', 'Y']
  },
  {
    name: 'Acidic (-)',
    description: 'Negatively charged at physiological pH',
    members: ['D', 'E']
  },
  {
    name: 'Basic (+)',
    description: 'Positively charged at physiological pH',
    members: ['K', 'R', 'H']
  },
  {
    name: 'Polar / Neutral',
    description: 'Hydrophilic uncharged side chains',
    members: ['S', 'T', 'N', 'Q']
  },
  {
    name: 'Special / Conformation',
    description: 'Thiol, small or rigid structure',
    members: ['C', 'G', 'P']
  },
  {
    name: 'Rare & Ambiguous',
    description: 'Non-standard or ambiguous codes',
    members: ['U', 'O', 'B', 'Z', 'X', 'J']
  }
];
