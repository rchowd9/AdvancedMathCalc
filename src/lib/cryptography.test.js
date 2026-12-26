import { describe, expect, it } from 'vitest';
import {
  CRYPTOGRAPHY_MODE_NAMES,
  caesarCipher,
  modularExponentiation,
  quadraticResidue,
  solveCryptography
} from '../../cryptography.js';

describe('cryptography calculator integration', () => {
  it('registers cryptography modes', () => {
    expect(CRYPTOGRAPHY_MODE_NAMES.has('caesarcipher')).toBe(true);
    expect(CRYPTOGRAPHY_MODE_NAMES.has('sha256')).toBe(true);
  });

  it('encrypts Caesar cipher text and explains every step', () => {
    expect(caesarCipher('Zoo!', 3)).toBe('Crr!');
    const result = solveCryptography("caesarCipher('Meet me', 3)");
    expect(result).toContain('Step 1:');
    expect(result).toContain('Final result: "Phhw ph"');
  });

  it('uses repeated squaring for modular exponentiation', () => {
    expect(modularExponentiation(7, 128, 13)).toBe(9);
    expect(solveCryptography('modularExponentiation(7, 128, 13)')).toContain('Final result: 9');
  });

  it('checks quadratic residues deterministically', () => {
    expect(quadraticResidue(1, 7).isQuadraticResidue).toBe(true);
    expect(quadraticResidue(3, 7).isQuadraticResidue).toBe(false);
  });
});
