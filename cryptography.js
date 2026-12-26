// ============================================================
// CRYPTOGRAPHY MODULE
// Educational implementations for the Advanced Math Calculator.
// ============================================================

function bytesToHex(bytes) {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
}

function hexToBytes(hex) {
  if (typeof hex !== "string" || hex.length % 2 !== 0 || !/^[0-9a-f]*$/i.test(hex)) {
    throw new Error("Invalid hexadecimal input.");
  }
  return Uint8Array.from(hex.match(/.{2}/g) || [], value => parseInt(value, 16));
}

function mod(value, modulus) {
  if (!Number.isSafeInteger(modulus) || modulus <= 0) {
    throw new Error("Modulus must be a positive integer.");
  }
  return ((value % modulus) + modulus) % modulus;
}

export function modularExponentiation(base, exponent, modulus) {
  if (![base, exponent, modulus].every(Number.isSafeInteger) || modulus <= 0 || exponent < 0) {
    throw new Error("Base, exponent, and modulus must be integers; modulus must be positive.");
  }

  let result = 1n;
  let factor = BigInt(mod(base, modulus));
  let power = BigInt(exponent);
  const m = BigInt(modulus);

  while (power > 0n) {
    if (power & 1n) result = (result * factor) % m;
    power >>= 1n;
    if (power > 0n) factor = (factor * factor) % m;
  }

  return Number(result);
}

export const modPow = modularExponentiation;

export function extendedEuclideanAlgorithm(a, b) {
  if (![a, b].every(Number.isSafeInteger)) {
    throw new Error("Both inputs must be integers.");
  }

  let oldR = a;
  let r = b;
  let oldS = 1;
  let s = 0;
  let oldT = 0;
  let t = 1;

  while (r !== 0) {
    const quotient = Math.trunc(oldR / r);
    [oldR, r] = [r, oldR - quotient * r];
    [oldS, s] = [s, oldS - quotient * s];
    [oldT, t] = [t, oldT - quotient * t];
  }

  const sign = oldR < 0 ? -1 : 1;
  return { gcd: sign * oldR, x: sign * oldS, y: sign * oldT };
}

export const extendedEuclid = extendedEuclideanAlgorithm;

export function caesarCipher(text, shift) {
  if (typeof text !== "string" || !Number.isInteger(shift)) {
    throw new Error("Caesar cipher requires text and an integer shift.");
  }

  const normalizedShift = mod(shift, 26);
  let output = "";
  for (const character of text) {
    const code = character.charCodeAt(0);
    if (code >= 65 && code <= 90) {
      output += String.fromCharCode(mod(code - 65 + normalizedShift, 26) + 65);
    } else if (code >= 97 && code <= 122) {
      output += String.fromCharCode(mod(code - 97 + normalizedShift, 26) + 97);
    } else {
      output += character;
    }
  }
  return output;
}

export function quadraticResidue(a, n) {
  if (!Number.isSafeInteger(n) || n <= 1 || !Number.isSafeInteger(a)) {
    throw new Error("Use quadraticResidue(a, n) with integers and n > 1.");
  }

  const residue = mod(a, n);
  const roots = [];
  for (let x = 0; x < n; x++) {
    if ((x * x) % n === residue) roots.push(x);
  }
  return { residue, modulus: n, roots, isQuadraticResidue: roots.length > 0 };
}

export function quadraticResiduosity(n, a) {
  return quadraticResidue(a, n);
}

export async function sha256(message) {
  if (typeof message !== "string") {
    throw new Error("SHA-256 input must be text.");
  }
  if (!globalThis.crypto?.subtle) {
    throw new Error("SHA-256 requires a browser with Web Crypto support.");
  }
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(message));
  return bytesToHex(new Uint8Array(digest));
}

export function neglibleFunction(n) {
  if (!Number.isInteger(n) || n < 0) {
    throw new Error("Security parameter must be a nonnegative integer.");
  }
  const value = 2 ** -n;
  return {
    securityParameter: n,
    function: "2^(-n)",
    value,
    negligibleAsymptotically: true
  };
}

export const negligibleFunction = neglibleFunction;

export function messageIndistinguishability(p0, p1) {
  if (!Number.isFinite(p0) || !Number.isFinite(p1) || p0 < 0 || p0 > 1 || p1 < 0 || p1 > 1) {
    throw new Error("Probabilities must be between 0 and 1.");
  }
  const advantage = Math.abs(p0 - p1);
  return {
    probabilityMessage0: p0,
    probabilityMessage1: p1,
    distinguishingAdvantage: advantage,
    identicalObservedProbabilities: advantage === 0,
    note: "This compares supplied probabilities. It does not prove encryption security."
  };
}

export function semanticSecurity(successes, trials) {
  if (!Number.isInteger(successes) || !Number.isInteger(trials) || trials <= 0 ||
      successes < 0 || successes > trials) {
    throw new Error("Invalid experiment counts.");
  }
  const successProbability = successes / trials;
  const advantage = Math.abs(successProbability - 0.5);
  return {
    successes,
    trials,
    successProbability,
    advantage,
    randomGuessingBaseline: 0.5,
    note: "An empirical advantage cannot establish semantic security for all adversaries."
  };
}

export function perfectSecurity(distributions, tolerance = 1e-10) {
  if (!Array.isArray(distributions) || distributions.length < 2 || !Array.isArray(distributions[0])) {
    throw new Error("Provide at least two ciphertext distributions.");
  }
  const columns = distributions[0].length;
  if (columns === 0 || !Number.isFinite(tolerance) || tolerance < 0) {
    throw new Error("Invalid distributions or tolerance.");
  }

  let maximumDifference = 0;
  for (const distribution of distributions) {
    if (!Array.isArray(distribution) || distribution.length !== columns ||
        distribution.some(p => !Number.isFinite(p) || p < 0 || p > 1)) {
      throw new Error("All distributions must contain valid probabilities.");
    }
    if (Math.abs(distribution.reduce((a, b) => a + b, 0) - 1) > tolerance) {
      throw new Error("Each probability distribution must sum to 1.");
    }
  }
  for (let i = 1; i < distributions.length; i++) {
    for (let j = 0; j < columns; j++) {
      maximumDifference = Math.max(maximumDifference, Math.abs(distributions[i][j] - distributions[0][j]));
    }
  }
  return {
    perfectSecrecyForProvidedModel: maximumDifference <= tolerance,
    maximumDifference,
    tolerance
  };
}

export function RSA(message, publicKey) {
  if (!publicKey || !Number.isSafeInteger(publicKey.n) || !Number.isSafeInteger(publicKey.e)) {
    throw new Error("RSA public key must contain integer n and e values.");
  }
  const m = typeof message === "string"
    ? Array.from(message).reduce((sum, character) => sum + character.charCodeAt(0), 0) % publicKey.n
    : mod(message, publicKey.n);
  return modularExponentiation(m, publicKey.e, publicKey.n);
}

export function decryptRSA(ciphertext, privateKey) {
  if (!privateKey || !Number.isSafeInteger(privateKey.n) || !Number.isSafeInteger(privateKey.d)) {
    throw new Error("RSA private key must contain integer n and d values.");
  }
  return modularExponentiation(ciphertext, privateKey.d, privateKey.n);
}

function splitCryptographyArguments(input) {
  const args = [];
  let current = "";
  let depth = 0;
  let quote = null;
  for (const character of input) {
    if (quote) {
      current += character;
      if (character === quote) quote = null;
      continue;
    }
    if (character === '"' || character === "'") {
      quote = character;
      current += character;
    } else if (character === "[" || character === "{") {
      depth++;
      current += character;
    } else if (character === "]" || character === "}") {
      depth--;
      current += character;
    } else if (character === "," && depth === 0) {
      args.push(current.trim());
      current = "";
    } else {
      current += character;
    }
  }
  if (current.trim()) args.push(current.trim());
  return args;
}

function parseCryptographyArgument(value) {
  const trimmed = value.trim();
  if ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
    return trimmed.slice(1, -1);
  }
  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return trimmed;
    }
  }
  if (/^[-+]?\d+$/.test(trimmed)) return Number(trimmed);
  if (/^(true|false)$/i.test(trimmed)) return /^true$/i.test(trimmed);
  return trimmed;
}

export const CRYPTOGRAPHY_MODE_NAMES = new Set([
  "caesarcipher",
  "modularexponentiation",
  "modpow",
  "extendedeuclideanalgorithm",
  "extendedeuclid",
  "quadraticresidue",
  "quadraticresiduosity",
  "sha256",
  "negligiblefunction",
  "negligible",
  "messageindistinguishability",
  "semanticsecurity",
  "perfectsecurity",
  "rsa"
]);

function formatResult(name, args, result) {
  let steps = [];
  const normalizedName = name.toLowerCase();
  if (normalizedName === "caesarcipher") {
    steps = [
      `Normalize shift: ${args[1]} mod 26 = ${mod(args[1], 26)}.`,
      "Shift each letter independently while preserving its case.",
      "Leave non-letter characters unchanged."
    ];
  } else if (normalizedName === "modularexponentiation" || normalizedName === "modpow") {
    steps = [
      `Reduce the base: ${args[0]} mod ${args[2]} = ${mod(args[0], args[2])}.`,
      `Represent exponent ${args[1]} in binary and apply repeated squaring.`,
      "Reduce after every multiplication."
    ];
  } else if (normalizedName === "extendedeuclideanalgorithm" || normalizedName === "extendedeuclid") {
    steps = [
      `Apply Euclid's algorithm to ${args[0]} and ${args[1]}.`,
      "Back-substitute remainders to find Bezout coefficients.",
      `Verify that ${args[0]}x + ${args[1]}y = gcd(${args[0]}, ${args[1]}).`
    ];
  } else if (normalizedName === "quadraticresidue" || normalizedName === "quadraticresiduosity") {
    steps = [
      `Reduce a modulo n: ${args[0]} mod ${args[1]} = ${mod(args[0], args[1])}.`,
      `Test x^2 mod ${args[1]} for x = 0 through ${args[1] - 1}.`,
      "The matching roots determine whether a is a quadratic residue."
    ];
  } else if (normalizedName === "sha256") {
    steps = [
      "Encode the input text as UTF-8 bytes.",
      "Compute the SHA-256 digest.",
      "Convert the 32 digest bytes to hexadecimal."
    ];
  } else if (normalizedName === "negligiblefunction" || normalizedName === "negligible") {
    steps = [
      `Substitute n = ${args[0]}: f(n) = 2^(-${args[0]}).`,
      `The value is ${result.value}.`,
      "The function approaches zero faster than every inverse polynomial."
    ];
  } else if (normalizedName === "messageindistinguishability") {
    steps = [
      `Compute |${args[0]} - ${args[1]}|.`,
      `The distinguishing advantage is ${result.distinguishingAdvantage}.`,
      "This does not by itself prove cryptographic security."
    ];
  } else if (normalizedName === "semanticsecurity") {
    steps = [
      `Divide successes by trials: ${args[0]} / ${args[1]} = ${result.successProbability}.`,
      `Subtract the 0.5 guessing baseline: advantage = ${result.advantage}.`,
      "This is empirical evidence, not a proof."
    ];
  } else if (normalizedName === "perfectsecurity") {
    steps = [
      "Check that every ciphertext distribution sums to 1.",
      "Compare the distributions column by column.",
      "Perfect secrecy holds if the maximum difference is within tolerance."
    ];
  } else if (normalizedName === "rsa") {
    steps = [
      "Convert the message to an integer in the RSA ring.",
      "Reduce the message modulo n.",
      "Compute ciphertext c = m^e mod n."
    ];
  }

  const answer = typeof result === "string" ? result : JSON.stringify(result);
  return `Cryptography result:\n${steps.map((step, index) => `Step ${index + 1}: ${step}`).join("\n")}\nFinal result: ${answer}`;
}

export function solveCryptography(expression) {
  const match = expression.match(/^([a-zA-Z]\w*)\(([\s\S]*)\)$/);
  if (!match) throw new Error("Enter a valid cryptography function call.");

  const normalizedName = match[1].toLowerCase();
  const canonicalName = normalizedName === "negligible"
    ? "negligiblefunction"
    : normalizedName === "quadraticresiduosity"
      ? "quadraticresidue"
      : normalizedName;
  if (!CRYPTOGRAPHY_MODE_NAMES.has(canonicalName)) {
    throw new Error(`Unknown cryptography function: ${match[1]}`);
  }

  const args = splitCryptographyArguments(match[2]).map(parseCryptographyArgument);

  if (canonicalName === "caesarcipher") {
    if (args.length !== 2) throw new Error("Use caesarCipher(text, shift).");
    return formatResult(canonicalName, args, caesarCipher(args[0], args[1]));
  }
  if (canonicalName === "modularexponentiation" || canonicalName === "modpow") {
    if (args.length !== 3) throw new Error("Use modularExponentiation(base, exponent, modulus).");
    return formatResult(canonicalName, args, modularExponentiation(args[0], args[1], args[2]));
  }
  if (canonicalName === "extendedeuclideanalgorithm" || canonicalName === "extendedeuclid") {
    if (args.length !== 2) throw new Error("Use extendedEuclid(a, b).");
    return formatResult(canonicalName, args, extendedEuclideanAlgorithm(args[0], args[1]));
  }
  if (canonicalName === "quadraticresidue") {
    if (args.length !== 2) throw new Error("Use quadraticResidue(a, n).");
    return formatResult(canonicalName, args, quadraticResidue(args[0], args[1]));
  }
  if (canonicalName === "sha256") {
    if (args.length !== 1) throw new Error("Use sha256(text).");
    return sha256(args[0]).then(result => formatResult(canonicalName, args, result));
  }
  if (canonicalName === "negligiblefunction") {
    if (args.length !== 1) throw new Error("Use negligibleFunction(n).");
    return formatResult(canonicalName, args, neglibleFunction(args[0]));
  }
  if (canonicalName === "messageindistinguishability") {
    if (args.length !== 2) throw new Error("Use messageIndistinguishability(p0, p1).");
    return formatResult(canonicalName, args, messageIndistinguishability(args[0], args[1]));
  }
  if (canonicalName === "semanticsecurity") {
    if (args.length !== 2) throw new Error("Use semanticSecurity(successes, trials).");
    return formatResult(canonicalName, args, semanticSecurity(args[0], args[1]));
  }
  if (canonicalName === "perfectsecurity") {
    if (args.length !== 1 && args.length !== 2) throw new Error("Use perfectSecurity(distributions, tolerance?).");
    return formatResult(canonicalName, args, perfectSecurity(args[0], args[1]));
  }
  if (canonicalName === "rsa") {
    if (args.length !== 2) throw new Error("Use rsa(message, {n,e}).");
    return formatResult(canonicalName, args, RSA(args[0], args[1]));
  }

  throw new Error(`Unknown cryptography function: ${match[1]}`);
}

if (typeof window !== "undefined") {
  window.CRYPTOGRAPHY_MODE_NAMES = CRYPTOGRAPHY_MODE_NAMES;
  window.solveCryptography = solveCryptography;
}
