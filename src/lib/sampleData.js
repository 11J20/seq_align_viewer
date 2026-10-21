/**
 * Curated Sample Pairwise Alignments for immediate testing & demonstration
 */

export const SAMPLE_EMBOSS_WATER = `########################################
# Program: water
# Rundate: Mon 20 Oct 2026 14:22:01
# Commandline: water
#    -asequence HBA_HUMAN.fasta
#    -bsequence HBB_HUMAN.fasta
#    -gapopen 10.0
#    -gapextend 0.5
#    -outfile hba_hbb.water
# Align_format: srspair
# Report_file: hba_hbb.water
########################################

#=======================================
#
# Aligned_sequence: 1: HBA_HUMAN
# 1: HBA_HUMAN
# Aligned_sequence: 2: HBB_HUMAN
# 2: HBB_HUMAN
# Matrix: EBLOSUM62
# Gap_penalty: 10.0
# Extend_penalty: 0.5
#
# Length: 147
# Identity:      64/147 (43.5%)
# Similarity:    85/147 (57.8%)
# Gaps:           6/147 ( 4.1%)
# Score: 288.0
# 
#=======================================

HBA_HUMAN          1 VLSPADKTNVKAAWGKVGAHAGEYGAEALERMFLSFPTTKTYFPHF-DLS     49
                       | :|.. :|..| ||.|.|  .|..||||..|.....|...:..| :.|
HBB_HUMAN          1 VHLTPEEKSAVTALWGKVN--VDEVGGEALGRLLVVYPWTQRFFESFGDLS     48

HBA_HUMAN         50 HGSAQVKGHGKKVADALTNAVAHVDDMPNALSALSDLHAHKLRVDPVNFK     99
                       ...|.:||.||||..|    |..|||...||.|||.||.|||||||||||
HBB_HUMAN         49 TPDAVMGNPKVKAHGKKVLGAFSDGLAHLDNLKGTFATLSELHCDKLHVDPENFR     98

HBA_HUMAN        100 LLSHCLLVTLAAHLPAEFTPAVHASLDKFLASVSTVLTSKYR    141
                       ||..:|||..|||...||||.|.|.:|||||.|...|..||.
HBB_HUMAN         99 LLGNVLVCVLAHHFGKEFTPPVQAAYQKVVAGVANALAHKYH    141

#---------------------------------------
#---------------------------------------
`;

export const SAMPLE_CLUSTALW = `CLUSTAL W (1.83) multiple sequence alignment

CALM_HUMAN       MADQLTEEQIAEFKEAFSLFDKDGDGTITTKELGTVMRSLGQNPTEAELQDMINEVDADG     60
TNNC1_HUMAN      -MDDIYKAAVEQLTEEQKNEFKAAFDIFVLGAEDGCISTKELGKVMRMLGQNPTPEELQEMI     59
                  :*:: :  : ::: : . .**:.*.:.     .* *:****:*** ***:** **:::*:*

CALM_HUMAN       NGTIDFPEFLTMMARKMKDTDSEEEIREAFRVFDKDGNGYISAAELRHVMTNLGEKLTDE     120
TNNC1_HUMAN      NEVDEDGSGTVDFDEFLVMMVRCMKDDSKGKSEEELSDLFRMFDKNADGYIDLDELKIMLQ     119
                 * . : *     : ***.** *  ** *:.  : *:* : *   **...* * :: *  :: 

CALM_HUMAN       EVDEMIREADIDGDGQVNYEEFVQMMTAK    149
TNNC1_HUMAN      ATGETITEDDIEELMKDGDKNNDGRIDYD    148
                   .* * * **:   : : ::    :   
`;

export const SAMPLE_ALL_26_AA = `########################################
# Program: water
# Matrix: EBLOSUM62
# Gap_penalty: 10.0
# Extend_penalty: 0.5
#
# Length: 52
# Identity:      32/52 (61.5%)
# Similarity:    42/52 (80.8%)
# Gaps:           4/52 ( 7.7%)
# Score: 195.0
# 
# Sequence 1: FULL_26_AA_REF
# Sequence 2: FULL_26_AA_VAR
#=======================================

FULL_26_AA_REF     1 ACDEFGHIKLMNPQRSTVWYUO-BZXJACDEFGHIKLMNPQRSTVWYUOBZX     50
                      ||:||.|||||||||||||||  |:||||||:|||||||||||||||||||
FULL_26_AA_VAR     1 ACNEFTHIKLMNPQRSTVWYUO--BZXJACDQFGHIKLMNPQRSTVWYUOBZ     48

FULL_26_AA_REF    51 J-     52
                      | 
FULL_26_AA_VAR    49 J-     50
`;

export const SAMPLES = [
  {
    id: 'emboss_water',
    name: 'EMBOSS Water (HBA vs HBB)',
    description: 'Human Hemoglobin Alpha vs Beta (Pairwise Smith-Waterman with statistics & matrix)',
    data: SAMPLE_EMBOSS_WATER
  },
  {
    id: 'clustalw',
    name: 'ClustalW (.aln)',
    description: 'Calmodulin vs Troponin C (Pairwise Clustal multiple format with consensus)',
    data: SAMPLE_CLUSTALW
  },
  {
    id: 'all_26_aa',
    name: 'All 26 Amino Acids + Rare Codes',
    description: 'Demonstrates all 26 letter pastel tokens (including U, O, B, Z, X, J) and gaps',
    data: SAMPLE_ALL_26_AA
  }
];
