import { describe, expect, it } from 'vitest';
import {
  DATA_MINING_MODE_NAMES,
  solveDataMining
} from '../../dataMining.js';

describe('data-mining calculator formulas', () => {
  it('registers data-mining formulas', () => {
    expect(DATA_MINING_MODE_NAMES.has('weightedavg')).toBe(true);
    expect(DATA_MINING_MODE_NAMES.has('dissimilaritymatrix')).toBe(true);
  });

  it('returns worked weighted-average explanations', () => {
    const explanation = solveDataMining('weightedAvg', [[2, 4, 6], [1, 2, 3]]);
    expect(explanation).toContain('Step 1:');
    expect(explanation).toContain('weighted mean =');
    expect(explanation).toContain('Step 3:');
    expect(explanation).toContain('Result: 4.6666667');
  });

  it('builds dissimilarity matrices and explains the result', () => {
    const explanation = solveDataMining('dissimilarityMatrix', [[[0, 0], [3, 4]]]);
    expect(explanation).toContain('Step 2: Apply the formula');
    expect(explanation).toContain('[[0,5],[5,0]]');
  });

  it('calculates binary similarity and support thresholds', () => {
    expect(solveDataMining('symmetricBinaryDissimilarity', [[1, 0, 1], [1, 1, 0]]))
      .toContain('Result: 0.66666667');
    expect(solveDataMining('minimumSupportThreshold', [
      [['milk', 'bread'], ['milk'], ['bread']],
      ['milk', 'bread'],
      0.3
    ])).toContain('frequent = true');
  });
});
