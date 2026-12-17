import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';

function loadAbstractAlgebra() {
  const window = {};
  vm.runInNewContext(
    readFileSync(new URL('../../abstractAlgebra.js', import.meta.url), 'utf8'),
    { window }
  );
  return window;
}

describe('abstract algebra calculator integration', () => {
  it('registers abstract algebra modes', () => {
    const window = loadAbstractAlgebra();

    expect(window.ABSTRACT_ALGEBRA_MODE_NAMES.has('cardinality')).toBe(true);
    expect(window.ABSTRACT_ALGEBRA_MODE_NAMES.has('equivalencerelation')).toBe(true);
  });

  it('solves cardinality with a step-by-step explanation', () => {
    const window = loadAbstractAlgebra();

    const result = window.solveAbstractAlgebra('cardinality([1, 2, 2, 3])');

    expect(result).toContain('Distinct set: {1, 2, 3}');
    expect(result).toContain('Cardinality: |A| = 3');
    expect(result).toContain('Final result: |A| = 3');
  });

  it('checks whether a relation is an equivalence relation', () => {
    const window = loadAbstractAlgebra();

    const result = window.solveAbstractAlgebra(
      'equivalenceRelation([[1,1],[2,2],[1,2],[2,1]],[1,2])'
    );

    expect(result).toContain('Reflexive: true');
    expect(result).toContain('Symmetric: true');
    expect(result).toContain('Transitive: true');
  });
});
