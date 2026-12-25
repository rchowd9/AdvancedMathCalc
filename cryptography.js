// ============================================================
// CRYPTOGRAPHY MODULE
// Advanced Math Calculator
// ============================================================

// ------------------------------------------------------------
// HELPER FUNCTIONS
// ------------------------------------------------------------

function bytesToHex(bytes) {
    return Array.from(
        bytes,
        byte => byte.toString(16).padStart(2, "0")
    ).join("");
}

function hexToBytes(hex) {
    if (
        typeof hex !== "string" ||
        hex.length % 2 !== 0 ||
        !/^[0-9a-f]*$/i.test(hex)
    ) {
        throw new Error("Invalid hexadecimal input.");
    }

    return Uint8Array.from(
        hex.match(/.{2}/g) || [],
        value => parseInt(value, 16)
    );
}


// ============================================================
// 1. SYMMETRIC KEY ENCRYPTION
// AES-256-GCM
// ============================================================

async function generateSymmetricKey() {
    return crypto.subtle.generateKey(
        {
            name: "AES-GCM",
            length: 256
        },
        false,
        ["encrypt", "decrypt"]
    );
}

async function symmetricKeyEncryption(message, key) {
    if (typeof message !== "string") {
        throw new Error("Message must be a string.");
    }

    if (!key) {
        throw new Error("An AES-GCM CryptoKey is required.");
    }

    const encoder = new TextEncoder();

    const encodedMessage = encoder.encode(message);

    // Generate a fresh 96-bit initialization vector.
    const iv = crypto.getRandomValues(
        new Uint8Array(12)
    );

    const ciphertext = await crypto.subtle.encrypt(
        {
            name: "AES-GCM",
            iv
        },
        key,
        encodedMessage
    );

    return {
        algorithm: "AES-256-GCM",
        iv: bytesToHex(iv),
        ciphertext: bytesToHex(
            new Uint8Array(ciphertext)
        )
    };
}

async function symmetricKeyDecryption(encrypted, key) {
    if (
        !encrypted ||
        typeof encrypted.iv !== "string" ||
        typeof encrypted.ciphertext !== "string"
    ) {
        throw new Error("Invalid encrypted message.");
    }

    const iv = hexToBytes(encrypted.iv);

    if (iv.length !== 12) {
        throw new Error("Invalid AES-GCM initialization vector.");
    }

    const ciphertext = hexToBytes(encrypted.ciphertext);

    const plaintext = await crypto.subtle.decrypt(
        {
            name: "AES-GCM",
            iv
        },
        key,
        ciphertext
    );

    return new TextDecoder().decode(plaintext);
}


// ============================================================
// 2. NEGLIGIBLE FUNCTION
// ============================================================

// Example of a negligible function:
// f(n) = 2^(-n)

function neglibleFunction(n) {
    if (!Number.isInteger(n) || n < 0) {
        throw new Error(
            "Security parameter must be a nonnegative integer."
        );
    }

    const value = Math.pow(2, -n);

    return {
        securityParameter: n,
        function: "2^(-n)",
        value,
        negligibleAsymptotically: true
    };
}


// ============================================================
// 3. MESSAGE INDISTINGUISHABILITY
// ============================================================

// Compare probabilities from two distinguishing experiments.

function messageIndistinguishability(p0, p1) {
    if (
        !Number.isFinite(p0) ||
        !Number.isFinite(p1) ||
        p0 < 0 ||
        p0 > 1 ||
        p1 < 0 ||
        p1 > 1
    ) {
        throw new Error(
            "Probabilities must be between 0 and 1."
        );
    }

    const advantage = Math.abs(p0 - p1);

    return {
        probabilityMessage0: p0,
        probabilityMessage1: p1,
        distinguishingAdvantage: advantage,
        identicalObservedProbabilities: advantage === 0,
        note:
            "This compares supplied probabilities. " +
            "It does not prove encryption security."
    };
}


// ============================================================
// 4. PERFECT SECURITY
// ============================================================

// Each row represents P(ciphertext | plaintext).
// Perfect secrecy requires identical ciphertext
// distributions for every plaintext.

function perfectSecurity(distributions, tolerance = 1e-10) {
    if (
        !Array.isArray(distributions) ||
        distributions.length < 2 ||
        !Array.isArray(distributions[0])
    ) {
        throw new Error(
            "Provide at least two ciphertext distributions."
        );
    }

    const columns = distributions[0].length;

    if (
        columns === 0 ||
        !Number.isFinite(tolerance) ||
        tolerance < 0
    ) {
        throw new Error("Invalid distributions or tolerance.");
    }

    for (const distribution of distributions) {
        if (
            !Array.isArray(distribution) ||
            distribution.length !== columns ||
            distribution.some(
                p => !Number.isFinite(p) || p < 0 || p > 1
            )
        ) {
            throw new Error(
                "All distributions must contain valid probabilities."
            );
        }

        const total = distribution.reduce(
            (a, b) => a + b,
            0
        );

        if (Math.abs(total - 1) > tolerance) {
            throw new Error(
                "Each probability distribution must sum to 1."
            );
        }
    }

    let maximumDifference = 0;

    for (let i = 1; i < distributions.length; i++) {
        for (let j = 0; j < columns; j++) {
            maximumDifference = Math.max(
                maximumDifference,
                Math.abs(
                    distributions[i][j] -
                    distributions[0][j]
                )
            );
        }
    }

    return {
        perfectSecrecyForProvidedModel:
            maximumDifference <= tolerance,
        maximumDifference,
        tolerance
    };
}


// ============================================================
// 5. SEMANTIC SECURITY
// ============================================================

// Empirical IND-CPA-style success advantage.
// Random guessing baseline = 0.5.

function semanticSecurity(successes, trials) {
    if (
        !Number.isInteger(successes) ||
        !Number.isInteger(trials) ||
        trials <= 0 ||
        successes < 0 ||
        successes > trials
    ) {
        throw new Error("Invalid experiment counts.");
    }

    const successProbability = successes / trials;

    const advantage = Math.abs(
        successProbability - 0.5
    );

    return {
        successes,
        trials,
        successProbability,
        advantage,
        randomGuessingBaseline: 0.5,
        note:
            "An empirical advantage cannot establish " +
            "semantic security for all adversaries."
    };
}


// ============================================================
// 6. PSEUDORANDOM GENERATOR
// HMAC-SHA256 counter-mode expansion
// ============================================================

function generatePRGSeed() {
    return crypto.getRandomValues(
        new Uint8Array(32)
    );
}

async function psuedorandomGenerator(seed, length = 32) {
    if (
        !(seed instanceof Uint8Array) ||
        seed.length !== 32
    ) {
        throw new Error(
            "Seed must be a Uint8Array containing 32 bytes."
        );
    }

    if (
        !Number.isInteger(length) ||
        length < 1 ||
        length > 65536
    ) {
        throw new Error(
            "Requested output length must be between 1 and 65536 bytes."
        );
    }

    const key = await crypto.subtle.importKey(
        "raw",
        seed,
        {
            name: "HMAC",
            hash: "SHA-256"
        },
        false,
        ["sign"]
    );

    const output = new Uint8Array(length);

    const domain = new TextEncoder().encode(
        "AdvancedMathCalc-PRG-v1"
    );

    let offset = 0;
    let counter = 0;

    while (offset < length) {
        const input = new Uint8Array(
            domain.length + 4
        );

        input.set(domain);

        new DataView(input.buffer).setUint32(
            domain.length,
            counter,
            false
        );

        counter++;

        const block = new Uint8Array(
            await crypto.subtle.sign(
                "HMAC",
                key,
                input
            )
        );

        const bytesNeeded = Math.min(
            block.length,
            length - offset
        );

        output.set(
            block.subarray(0, bytesNeeded),
            offset
        );

        offset += bytesNeeded;
    }

    return output;
}


// ============================================================
// 7. RC4
// Legacy stream cipher: EDUCATIONAL USE ONLY
// ============================================================

// RC4 is insecure and must never be used to
// protect sensitive or production data.
//
// Encryption and decryption use the same operation.

function RC4(data, key) {
    if (
        !(data instanceof Uint8Array) ||
        !(key instanceof Uint8Array) ||
        key.length < 1 ||
        key.length > 256
    ) {
        throw new Error(
            "Provide Uint8Array data and a key of 1 to 256 bytes."
        );
    }

    const S = Array.from(
        { length: 256 },
        (_, i) => i
    );

    let j = 0;

    // Key Scheduling Algorithm (KSA)
    for (let i = 0; i < 256; i++) {
        j = (
            j +
            S[i] +
            key[i % key.length]
        ) % 256;

        [S[i], S[j]] = [S[j], S[i]];
    }

    let i = 0;
    j = 0;

    const output = new Uint8Array(
        data.length
    );

    // Pseudorandom Generation Algorithm (PRGA)
    for (let k = 0; k < data.length; k++) {
        i = (i + 1) % 256;

        j = (j + S[i]) % 256;

        [S[i], S[j]] = [S[j], S[i]];

        const t = (S[i] + S[j]) % 256;

        const keystreamByte = S[t];

        output[k] = data[k] ^ keystreamByte;
    }

    return output;
}

async function psuedorandomFunction(key, input) {
    if (!key) {
        throw new Error("A valid HMAC key is required.");
    }

    const data = cryptoEncode(input);

    const result = await crypto.subtle.sign(
        "HMAC",
        key,
        data
    );

    return {
        algorithm: "HMAC-SHA256",
        output: cryptoBytesToHex(
            new Uint8Array(result)
        )
    };
}

async function randomizedCounterMode(message, key) {
    if (!key) {
        throw new Error("An AES-CTR key is required.");
    }

    const plaintext = cryptoEncode(message);

    // Limit message length for this demonstration.
    if (plaintext.length > 1048576) {
        throw new Error("Maximum message size is 1 MiB.");
    }

    // 64-bit random nonce + 64-bit initial counter.
    const nonce = new Uint8Array(8);

    crypto.getRandomValues(nonce);

    const counter = new Uint8Array(16);

    counter.set(nonce, 0);

    const ciphertext = await crypto.subtle.encrypt(
        {
            name: "AES-CTR",
            counter,
            length: 64
        },
        key,
        plaintext
    );

    return {
        algorithm: "AES-256-CTR",
        nonce: cryptoBytesToHex(nonce),
        ciphertext: cryptoBytesToHex(
            new Uint8Array(ciphertext)
        ),
        authenticated: false
    };
}

async function randomizedCounterModeDecrypt(encrypted, key) {
    if (
        !encrypted ||
        typeof encrypted.nonce !== "string" ||
        typeof encrypted.ciphertext !== "string"
    ) {
        throw new Error("Invalid encrypted message.");
    }

    const nonce = cryptoHexToBytes(encrypted.nonce);

    if (nonce.length !== 8) {
        throw new Error("Nonce must contain 8 bytes.");
    }

    const counter = new Uint8Array(16);

    counter.set(nonce, 0);

    const ciphertext = cryptoHexToBytes(
        encrypted.ciphertext
    );

    const plaintext = await crypto.subtle.decrypt(
        {
            name: "AES-CTR",
            counter,
            length: 64
        },
        key,
        ciphertext
    );

    return new TextDecoder().decode(plaintext);
}


async function psuedorandomPermutation(key, block) {
    if (!key) {
        throw new Error("An AES key is required.");
    }

    if (
        !(block instanceof Uint8Array) ||
        block.length !== 16
    ) {
        throw new Error(
            "Input block must contain exactly 16 bytes."
        );
    }

    // Encrypting 16 zero bytes with AES-CTR and
    // using the supplied block as the counter
    // produces AES_K(block).
    const zeros = new Uint8Array(16);

    const result = await crypto.subtle.encrypt(
        {
            name: "AES-CTR",
            counter: block,
            length: 128
        },
        key,
        zeros
    );

    return new Uint8Array(result);
}

async function AESpsuedorandomPermutation(key, block) {
    const output = await psuedorandomPermutation(
        key,
        block
    );

    return {
        algorithm: "AES-256",
        inputBlock: cryptoBytesToHex(block),
        outputBlock: cryptoBytesToHex(output),
        blockSize: 128
    };
}


async function authenticationScheme(
    message,
    key,
    tagHex = null
) {
    if (!key) {
        throw new Error("A valid HMAC key is required.");
    }

    const data = cryptoEncode(message);

    // Generate authentication tag.
    if (tagHex === null) {
        const tag = await crypto.subtle.sign(
            "HMAC",
            key,
            data
        );

        return {
            algorithm: "HMAC-SHA256",
            tag: cryptoBytesToHex(
                new Uint8Array(tag)
            )
        };
    }

    // Verify authentication tag.
    const tag = cryptoHexToBytes(tagHex);

    if (tag.length !== 32) {
        throw new Error(
            "HMAC-SHA256 tags must contain 32 bytes."
        );
    }

    const valid = await crypto.subtle.verify(
        "HMAC",
        key,
        tag,
        data
    );

    return {
        algorithm: "HMAC-SHA256",
        authenticated: valid
    };
}

function CBCMAC(message, key) {
  // Ensure key is 16 bytes for AES
  if (key.length !== 16) {
    throw new Error('Key must be 16 bytes for AES');
  }

  // Convert message to Buffer (pad to multiple of 16 bytes)
  const msgBuffer = Buffer.from(message, 'utf8');
  const blockSize = 16;
  const padded = Buffer.concat([
    msgBuffer,
    Buffer.alloc(blockSize - (msgBuffer.length % blockSize))
  ]);

  // AES CBC with zero IV
  const cipher = crypto.createCipheriv('aes-cbc', key, Buffer.alloc(16).fill(0));
  let ciphertext = cipher.update(padded, 'binary', 'binary');
  ciphertext = Buffer.concat([ciphertext, cipher.final('binary')]);

  // Return last block as MAC
  return ciphertext.slice(-blockSize).toString('hex');
}


function MAC(message, key, algorithm) {
  if (algorithm === 'CBCMAC') {
    return CBCMAC(message, key);
  }
  // Add other MAC algorithms here
}

async function encryptThenAuthenticate(data, key, salt) {
  // Step 1: Encrypt
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', key: key, iv: salt },
    data
  );

  // Step 2: Authenticate (e.g., sign the ciphertext)
  const signature = await crypto.subtle.sign('RSA-PSS', privateKey, encrypted);

  return { ciphertext: encrypted, signature };
}


async function encryptAndAuthenticate(data, key, salt) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', key: key, iv: iv },
    data
  );
  // The ciphertext already includes authentication tag
  return { ciphertext: encrypted, iv };
}


// 1. AuthenticateThenEncrypt
// Assumes we have a secure key and a hash function
function AuthenticateThenEncrypt(data, key) {
  // Step 1: Compute a collision‑resistant hash of the data
  const hash = collisionResistantHashFunction(data);

  // Step 2: Authenticate by combining hash with a MAC (e.g., HMAC)
  const mac = hmac(key, hash); // hypothetical HMAC function

  // Step 3: Encrypt the data (e.g., AES‑GCM)
  const encrypted = encrypt(data, key); // hypothetical encryption function

  // Return both the encrypted data and the authentication tag
  return {
    ciphertext: encrypted,
    tag: mac
  };
}

// 2. Collision‑Resistant Hash Function
// In practice, use a standard hash like SHA‑256
function collisionResistantHashFunction(message) {
  // Example: using Web Crypto API
  return crypto.subtle.digest('SHA-256', new TextEncoder().encode(message));
}

// 3. Merkle‑Damgård Transform (conceptual)
// This is a generic block‑processing scheme; in JS we simulate it
function merkleDamgardTransform(compressionFunction, message, blockLength) {
  // Pad message to multiple of blockLength
  const padded = padMessage(message, blockLength);

  // Split into blocks
  const blocks = splitIntoBlocks(padded, blockLength);

  // Initialize with IV
  let state = iv; // fixed initial vector

  // Iteratively apply compression function
  for (let i = 0; i < blocks.length; i++) {
    state = compressionFunction(state, blocks[i]);
  }

  // Return final hash
  return state;
}

// Helper: pad message to block length
function padMessage(message, blockLength) {
  const len = message.length;
  const paddingLen = blockLength - (len % blockLength);
  return message + Array(paddingLen).fill(0).join('');
}

// Helper: split into blocks
function splitIntoBlocks(message, blockLength) {
  const blocks = [];
  for (let i = 0; i < message.length; i += blockLength) {
    blocks.push(message.slice(i, i + blockLength));
  }
  return blocks;
}

// Example compression function (must be collision‑resistant)
function compressionFunction(state, block) {
  // In real use, this would be a cryptographic compression function
  return crypto.subtle.digest('SHA‑256', new TextEncoder().encode(state + block));
}

// Example IV
const iv = new Uint8Array(32).fill(0);

// Example HMAC (hypothetical)
function hmac(key, data) {
  // In real use, use Web Crypto API's subtle.hmac
  return crypto.subtle.digest('SHA‑256', new TextEncoder().encode(data));
}

// Example encryption (hypothetical)
function encrypt(data, key) {
  // In real use, use Web Crypto API's subtle.encrypt
  return crypto.subtle.encrypt({ name: 'AES-GCM', key: key }, new TextEncoder().encode(data));
}


function oneWayFunc(input) {
  // Example: simple hash-like transformation
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0; // convert to 32-bit integer
  }
  return hash;
}

// Example usage:
console.log(oneWayFunc("abc")); // some integer


function oneWayPermutation(arr) {
  const results = [];
  function permute(current, remaining) {
    if (remaining.length === 0) {
      results.push([...current]);
      return;
    }
    for (let i = 0; i < remaining.length; i++) {
      const [first, ...rest] = remaining;
      permute(current.concat(first), rest);
    }
  }
  permute([], arr);
  return results;
}

function subsetSum(arr, target) {
  const n = arr.length;
  // dp[i][j] = true if sum j is possible using first i elements
  const dp = Array(n + 1).fill(null).map(() => Array(target + 1).fill(false));

  // Base case: sum 0 is always possible (empty subset)
  for (let i = 0; i <= n; i++) dp[i][0] = true;

  // Fill DP table
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= target; j++) {
      if (arr[i - 1] > j) {
        dp[i][j] = dp[i - 1][j]; // cannot include arr[i-1]
      } else {
        dp[i][j] = dp[i - 1][j] || dp[i - 1][j - arr[i - 1]]; // include or exclude
      }
    }
  }

  return dp[n][target];
}




function hardCorePredicate(num) {
  if (num <= 1) return false;
  for (let i = 2; i <= Math.sqrt(num); i++) {
    if (num % i === 0) return false;
  }
  return num > 10; // "hard core" condition
}


function goldreichLevin(f, delta, numQueries) {
  // f: oracle function {-1,1}^n -> {-1,1}
  // delta: threshold for "heavy" Fourier coefficients
  // numQueries: number of random queries allowed

  let heavySets = [];

  // Initialize with the root bucket (all subsets)
  let buckets = [new Set()]; // each bucket is a set of subsets

  while (buckets.length > 0) {
    let bucket = buckets.pop();
    if (bucket.size <= 1) continue;

    // Split into two sub-buckets
    let B0 = new Set();
    let B1 = new Set();
    for (let s of bucket) {
      if (s.has(bucket[0])) B1.add(s);
      else B0.add(s);
    }

    // Estimate weight of each sub-bucket
    let w0 = estimateWeight(f, B0, delta);
    let w1 = estimateWeight(f, B1, delta);

    if (w0 >= (delta * delta) / 2) heavySets.push(...B0);
    if (w1 >= (delta * delta) / 2) heavySets.push(...B1);

    buckets.push(B0, B1);
  }

  return heavySets;
}

function estimateWeight(f, subset, delta) {
  // Sample random x in {-1,1}^n and compute Fourier weight estimate
  let sum = 0;
  for (let i = 0; i < delta / 4; i++) {
    let x = randomBitString();
    sum += f(x) * productOfBits(x, subset);
  }
  return sum / (delta / 4);
}


function chernoffBound(mu, delta, numTrials) {
  // mu: expected value of the sum
  // delta: allowed multiplicative deviation
  // numTrials: number of independent Bernoulli trials

  // Chernoff bound for upper tail:
  // P(X >= (1+delta)mu) <= (e^{delta} / (1+delta)^{1+delta})^mu
  let upperBound = Math.pow(Math.exp(delta) / Math.pow(1 + delta, 1 + delta), mu);
  return upperBound;
}


function feistelPermutation(data, roundFunction, numRounds) {
  // Convert input to an array of bytes (or bits)
  let left = data.slice(0, Math.ceil(data.length / 2));
  let right = data.slice(Math.ceil(data.length / 2));

  for (let round = 0; round < numRounds; round++) {
    // Apply round function to left half
    let f = roundFunction(left, round); // your custom round function

    // XOR with right half
    let newRight = left.map((val, i) => val ^ f[i]);

    // Swap halves
    [left, right] = [right, newRight];
  }

  // Combine halves
  return left.concat(right);
}

// Example round function: simple substitution
function roundFunction(left, round) {
  return left.map(val => (val + round) % 256);
}

// Example usage
const data = [1, 2, 3, 4, 5, 6];
const permuted = feistelPermutation(data, roundFunction, 3);
console.log(permuted);


function lubyRackoffEncrypt(plaintext, roundKeys) {
    if (plaintext.length % 2 !== 0) {
        throw new Error("Plaintext length must be even.");
    }
    if (roundKeys.length < 4) {
        throw new Error("Need at least 4 round keys for Luby–Rackoff.");
    }

    let left = plaintext.slice(0, plaintext.length / 2);
    let right = plaintext.slice(plaintext.length / 2);

    // 4 rounds
    for (let i = 0; i < 4; i++) {
        const f = roundFunction(right, roundKeys[i]);
        const newLeft = Buffer.alloc(left.length);
        for (let j = 0; j < left.length; j++) {
            newLeft[j] = left[j] ^ f[j]; // XOR
        }
        // Swap halves
        left = right;
        right = newLeft;
    }

    // Final swap to match Feistel output
    return Buffer.concat([left, right]);
}

function publicKeyEncryption(message, peerPublicKey) {
  // Generate a random private key
  const privateKey = crypto.generateKeyPairSync('x25519');
  const dh = crypto.diffieHellman({
    privateKey: privateKey.privateKey,
    publicKey: peerPublicKey
  });
  const sharedSecret = dh.generateSecret();

  // Derive an AES key from the shared secret
  const aesKey = Buffer.from(crypto.hkdfSync('sha256', sharedSecret, Buffer.alloc(32), 'app v1 key', 32));

  // Encrypt with AES-GCM
  const cipher = crypto.createCipheriv('aes-256-gcm', aesKey, Buffer.alloc(16));
  const encrypted = cipher.update(message, 'utf8', 'hex') + cipher.final('hex');
  const tag = cipher.getAuthTag();

  return { encrypted, tag };
}

function decisionDiffieHellman(myPrivateKey, peerPublicKey) {
  const dh = crypto.diffieHellman({
    privateKey: myPrivateKey,
    publicKey: peerPublicKey
  });
  const sharedSecret = dh.generateSecret();
  return sharedSecret;
}

function elGamalEncryption(message, publicKey, privateKey) {
  // publicKey = { p, g, y }, privateKey = { x }
  const { p, g, y } = publicKey;
  const { x } = privateKey;

  // Convert message to number (simple example: ASCII sum)
  const m = message.split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % (p - 1);

  // Random k
  const k = Math.floor(Math.random() * (p - 1)) + 1;

  // Compute a = g^k mod p
  const a = modPow(g, k, p);

  // Compute b = y^k mod p
  const b = modPow(y, k, p);

  // Compute c = m + k*x mod (p-1)
  const c = (m + k * x) % (p - 1);

  return { a, b, c };
}

function modPow(base, exp, mod) {
  let result = 1;
  base = base % mod;
  while (exp > 0) {
    if (exp & 1) result = (result * base) % mod;
    exp >>= 1;
    base = (base * base) % mod;
  }
  return result;
}


function hybridEncryption(message, publicKey, aesKey, rsaPrivateKey) {
  // 1. Encrypt message with AES
  const aesCipher = new CryptoJS.AES(aesKey, CryptoJS.mode.CBC, CryptoJS.pad.Pkcs7);
  const aesCiphertext = aesCipher.encrypt(message).toString();

  // 2. Encrypt AES key with RSA public key
  const rsa = new RSA({ entropy: 'random' });
  const rsaPublicKey = rsa.generateKeyPair();
  const rsaCiphertext = rsa.encrypt(rsaPublicKey, aesKey);

  // Return both ciphertexts
  return {
    aesCiphertext,
    rsaCiphertext
  };
}


function RSA(message, publicKey) {
  const { n, e } = publicKey;
  // Convert message to number (simple example)
  const m = message.split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % n;

  // Encrypt: c = m^e mod n
  const c = modPow(m, e, n);

  return c;
}


function trapdoorPermutation() {
  // Generate two large primes (demo only)
  function prime(n) {
    if (n < 2) return false;
    for (let i = 2; i <= Math.sqrt(n); i++) if (n % i === 0) return false;
    return true;
  }
  let p = 17, q = 19; // small primes for demo
  let n = p * q;
  let phi = (p - 1) * (q - 1);
  let e = 3; // public exponent
  let d = 13; // private exponent (trapdoor)

  // Public key
  let pk = { n, e };
  // Secret key
  let sk = { p, q, d };

  return {
    publicKey: pk,
    privateKey: sk,
    encrypt: (msg) => {
      let m = msg % n;
      return Math.pow(m, e, n);
    },
    decrypt: (c) => {
      let m = Math.pow(c, d, n);
      return m;
    }
  };
}


function signatureScheme() {
  let p = 17, q = 19, n = p * q;
  let phi = (p - 1) * (q - 1);
  let e = 3, d = 13;
  let pk = { n, e };
  let sk = { d };

  return {
    publicKey: pk,
    privateKey: sk,
    sign: (msg) => {
      let m = msg % n;
      return Math.pow(m, d, n);
    },
    verify: (msg, sig) => {
      let m = Math.pow(sig, e, n);
      return m === msg;
    }
  };
}


function oneTimeSignature() {
  const m = 2; // number of bits per message
  const n = 128; // hash output bits (demo)
  const secretKey = Array.from({ length: 2 * m }, () =>
    Array.from({ length: n }, () => Math.random() > 0.5 ? 1 : 0)
  );
  const publicKey = secretKey.map(row =>
    row.map(bit => (bit ? 1 : 0) * 2 ** (n - 1 - bit))
  );

  return {
    secretKey,
    publicKey,
    sign: (msg) => {
      let sig = [];
      for (let i = 0; i < m; i++) {
        let bit = msg[i];
        sig.push(secretKey[i][bit]);
      }
      return sig;
    },
    verify: (msg, sig) => {
      for (let i = 0; i < m; i++) {
        if (sig[i] !== secretKey[i][msg[i]]) return false;
      }
      return true;
    }
  };
}

function randomOracleModel() {
  // Internal storage: key -> value
  const oracleTable = new Map();

  return {
    // Query the oracle
    query: function(input) {
      // If input already in table, return stored value
      if (oracleTable.has(input)) {
        return oracleTable.get(input);
      }
      // Otherwise, generate a random output and store it
      const output = crypto.getRandomValues(new Uint8Array(32))[0]; // 32-byte random number
      oracleTable.set(input, output);
      return output;
    }
  };
}

import { chacha20 } from '@noble/ciphers/chacha';
import { ProofOfEncryption } from '@prifilabs/zk-toolbox'; // hypothetical ZK library

export async function CCAEncryption(plaintext, encryptionKey, nonce) {
  // Step 1: Encrypt with ChaCha20
  const ciphertext = chacha20.encrypt(plaintext, encryptionKey, nonce);

  // Step 2: Prepare ZK proof inputs
  // Public: nonce, ciphertext
  // Private: plaintext, encryptionKey
  // ZK proof asserts: ciphertext = E(key, nonce, plaintext)

  // In a real system, you'd call the ZK proof generator here
  // const proof = await ProofOfEncryption.create({
  //   public: { nonce, ciphertext },
  //   private: { plaintext, encryptionKey }
  // });

  return { ciphertext, proof };
}


import { snarkjs } from 'snarkjs';

export async function zeroKnowledgeProof(secret, publicCommitment) {
  // Define a Circom circuit in auth.circom:
  //   input secret (private), input commitment (public)
  //   assert: hash(secret) == commitment

  // Compile and setup (done once in dev)
  const { r1cs, wasm, zkey } = await snarkjs.compile('auth.circom', {
    r1cs: true, wasm: true, zkey: true
  });

  // Generate proof
  const { proof } = await snarkjs.groth16.prove(r1cs, wasm, zkey, {
    secret,
    commitment
  });

  return proof;
}


export async function identificationScheme(secret, publicCommitment, message, nonce) {
  // Step 1: Zero‑knowledge proof of identity
  const zkp = await zeroKnowledgeProof(secret, publicCommitment);

  // Step 2: Derive encryption key from secret (e.g., via hash)
  const key = await crypto.subtle.importKey(
    'raw',
    Buffer.from(secret),
    'PBKDF2',
    false,
    ['deriveKey'],
    { name: 'PBKDF2', salt: Buffer.from(publicCommitment), iterations: 100000, hash: 'SHA-256' }
  );
  const encKey = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: Buffer.from(nonce), iterations: 100000, hash: 'SHA-256' },
    key,
    { name: 'ChaCha20', length: 256 },
    false,
    ['encrypt']
  );

  // Step 3: Encrypt message
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'ChaCha20', key: encKey },
    message
  );

  return { ciphertext, zkp };
}


// Example: NonIsomorphismProtocol
// This is a placeholder for a protocol that relies on a non-isomorphic mapping
function NonIsomorphismProtocol(input, mapping) {
  // Validate inputs
  if (typeof input !== 'string' || typeof mapping !== 'function') {
    throw new Error('Invalid input types');
  }

  // Apply the non-isomorphic mapping
  const transformed = mapping(input);

  // Return the transformed value (could be used in further protocol steps)
  return transformed;
}

// Example: honestVerifierPerfectZero
// Placeholder for a verifier that checks a zero-knowledge proof
function honestVerifierPerfectZero(proof, publicParams) {
  // Check that proof is valid and matches public parameters
  if (!proof || !publicParams) {
    throw new Error('Missing proof or public parameters');
  }

  // Simulate verification logic (replace with actual ZKP verification)
  const isValid = verifyProof(proof, publicParams);

  return { valid: isValid, message: isValid ? 'Proof verified' : 'Proof invalid' };
}

// Example: quadraticResiduosity
// Placeholder for a function that checks if a number is a quadratic residue modulo n
function quadraticResiduosity(n, a) {
  if (n <= 1 || a <= 0) {
    throw new Error('Invalid parameters for quadratic residuosity check');
  }

  // In real code, use Euler's criterion or Jacobi symbol
  // const isQuadraticResidue = powerMod(a, (n - 1) / 2, n) === 1;
  // return isQuadraticResidue;

  // Placeholder
  return Math.random() > 0.5; // Replace with actual math
}

// Example: proofOfKnowledge
// Placeholder for a function that verifies a proof of knowledge
function proofOfKnowledge(claim, proof, challenge) {
  if (!claim || !proof || !challenge) {
    throw new Error('Missing claim, proof, or challenge');
  }

  // Simulate PoK verification (replace with actual protocol logic)
  const verified = verifyProofOfKnowledge(claim, proof, challenge);

  return { verified: verified, message: verified ? 'Proof of knowledge valid' : 'Proof invalid' };
}


function honestVerifierPerfectZero(proof, publicParams) {
  // Check that proof is valid and matches public parameters
  if (!proof || !publicParams) {
    throw new Error('Missing proof or public parameters');
  }

  // Simulate verification logic (replace with actual ZKP verification)
  const isValid = verifyProof(proof, publicParams);

  return { valid: isValid, message: isValid ? 'Proof verified' : 'Proof invalid' };
}


function quadraticResiduosity(n, a) {
  if (n <= 1 || a <= 0) {
    throw new Error('Invalid parameters for quadratic residuosity check');
  }

  // In real code, use Euler's criterion or Jacobi symbol
  // const isQuadraticResidue = powerMod(a, (n - 1) / 2, n) === 1;
  // return isQuadraticResidue;

  // Placeholder
  return Math.random() > 0.5; // Replace with actual math
}

function proofOfKnowledge(claim, proof, challenge) {
  if (!claim || !proof || !challenge) {
    throw new Error('Missing claim, proof, or challenge');
  }

  // Simulate PoK verification (replace with actual protocol logic)
  const verified = verifyProofOfKnowledge(claim, proof, challenge);

  return { verified: verified, message: verified ? 'Proof of knowledge valid' : 'Proof invalid' };
}

// Example: commitmentScheme
// In a real crypto context, this would implement a commitment protocol.
function commitmentScheme(message, salt) {
  // Placeholder: in real use, hash message + salt
  const hash = message + salt;
  return {
    commitment: hash,
    salt: salt
  };
}

function threeColoring(graph) {
  // Placeholder: return an array of colors for each vertex
  // In real use, this would be a proper 3-coloring algorithm.
  const colors = graph.map(() => Math.floor(Math.random() * 3));
  return colors;
}

function simulability(process, conditions) {
  // Placeholder: return true if simulatable, else false
  return process.length > 0 && conditions.includes("allowed");
}