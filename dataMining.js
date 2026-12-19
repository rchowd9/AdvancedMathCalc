function weightedAvg(data, weights) {
    if (
        !Array.isArray(data) ||
        !Array.isArray(weights) ||
        data.length === 0 ||
        data.length !== weights.length
    ) {
        throw new Error("Data and weights must be non-empty arrays of equal length.");
    }

    if (
        data.some(x => !Number.isFinite(x)) ||
        weights.some(w => !Number.isFinite(w) || w < 0)
    ) {
        throw new Error("Data must be finite and weights must be nonnegative.");
    }

    let weightedSum = 0;
    let totalWeight = 0;

    for (let i = 0; i < data.length; i++) {
        weightedSum += data[i] * weights[i];
        totalWeight += weights[i];
    }

    if (totalWeight === 0) {
        throw new Error("Total weight cannot be zero.");
    }

    return weightedSum / totalWeight;
}

function dissimilarityMatrix(data) {
    if (
        !Array.isArray(data) ||
        data.length === 0 ||
        !Array.isArray(data[0])
    ) {
        throw new Error("Data must be a non-empty matrix.");
    }

    const dimensions = data[0].length;

    if (
        dimensions === 0 ||
        !data.every(row =>
            Array.isArray(row) &&
            row.length === dimensions &&
            row.every(Number.isFinite)
        )
    ) {
        throw new Error("Data must contain equal-length numeric vectors.");
    }

    const n = data.length;

    const matrix = Array.from(
        { length: n },
        () => Array(n).fill(0)
    );

    for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
            let sum = 0;

            for (let k = 0; k < dimensions; k++) {
                sum += (data[i][k] - data[j][k]) ** 2;
            }

            const distance = Math.sqrt(sum);

            matrix[i][j] = distance;
            matrix[j][i] = distance;
        }
    }

    return matrix;
}

function symmetricBinaryDissimilarity(A, B) {
    if (
        !Array.isArray(A) ||
        !Array.isArray(B) ||
        A.length === 0 ||
        A.length !== B.length
    ) {
        throw new Error("Binary vectors must have equal nonzero lengths.");
    }

    let mismatches = 0;

    for (let i = 0; i < A.length; i++) {
        if (
            ![0, 1].includes(A[i]) ||
            ![0, 1].includes(B[i])
        ) {
            throw new Error("Vectors must contain only 0 and 1.");
        }

        if (A[i] !== B[i]) {
            mismatches++;
        }
    }

    return mismatches / A.length;
}

function asymmetricBinaryDissimilarity(A, B) {
    if (
        !Array.isArray(A) ||
        !Array.isArray(B) ||
        A.length === 0 ||
        A.length !== B.length
    ) {
        throw new Error("Binary vectors must have equal nonzero lengths.");
    }

    let intersection = 0;
    let union = 0;

    for (let i = 0; i < A.length; i++) {
        if (
            ![0, 1].includes(A[i]) ||
            ![0, 1].includes(B[i])
        ) {
            throw new Error("Vectors must contain only 0 and 1.");
        }

        if (A[i] === 1 && B[i] === 1) {
            intersection++;
        }

        if (A[i] === 1 || B[i] === 1) {
            union++;
        }
    }

    if (union === 0) {
        return 0;
    }

    return 1 - intersection / union;
}


function asymmetricBinarySimilarity(A, B) {
    return 1 - asymmetricBinaryDissimilarity(A, B);
}

function supremumDistance(A, B) {
    if (
        !Array.isArray(A) ||
        !Array.isArray(B) ||
        A.length === 0 ||
        A.length !== B.length ||
        !A.every(Number.isFinite) ||
        !B.every(Number.isFinite)
    ) {
        throw new Error("Vectors must have equal nonzero dimensions and finite values.");
    }

    let maximum = 0;

    for (let i = 0; i < A.length; i++) {
        const difference = Math.abs(A[i] - B[i]);

        maximum = Math.max(maximum, difference);
    }

    return maximum;
}

function klDivergence(P, Q) {
    if (
        !Array.isArray(P) ||
        !Array.isArray(Q) ||
        P.length === 0 ||
        P.length !== Q.length
    ) {
        throw new Error("Probability distributions must have equal nonzero lengths.");
    }

    if (
        !P.every(p => Number.isFinite(p) && p >= 0) ||
        !Q.every(q => Number.isFinite(q) && q >= 0)
    ) {
        throw new Error("Probabilities must be finite and nonnegative.");
    }

    const tolerance = 1e-10;

    const sumP = P.reduce((a, b) => a + b, 0);
    const sumQ = Q.reduce((a, b) => a + b, 0);

    if (
        Math.abs(sumP - 1) > tolerance ||
        Math.abs(sumQ - 1) > tolerance
    ) {
        throw new Error("Both distributions must sum to 1.");
    }

    let divergence = 0;

    for (let i = 0; i < P.length; i++) {
        if (P[i] === 0) {
            continue;
        }

        if (Q[i] === 0) {
            return Infinity;
        }

        divergence += P[i] * Math.log(P[i] / Q[i]);
    }

    return Math.max(0, divergence);
}


function zeromeanNormalization(data) {
    if (!Array.isArray(data) || data.length === 0) {
        throw new Error("Data must be a non-empty array.");
    }

    if (Array.isArray(data[0])) {
        const rows = data.length;
        const cols = data[0].length;

        if (
            cols === 0 ||
            !data.every(row =>
                Array.isArray(row) &&
                row.length === cols &&
                row.every(Number.isFinite)
            )
        ) {
            throw new Error("Invalid numeric matrix.");
        }

        const means = Array(cols).fill(0);

        for (let j = 0; j < cols; j++) {
            for (let i = 0; i < rows; i++) {
                means[j] += data[i][j];
            }

            means[j] /= rows;
        }

        return data.map(row =>
            row.map((value, j) => value - means[j])
        );
    }

    if (!data.every(Number.isFinite)) {
        throw new Error("Data must contain finite numbers.");
    }

    const mean =
        data.reduce((a, b) => a + b, 0) / data.length;

    return data.map(value => value - mean);
}


function stochasticNeighborEmbedding(
    data,
    dimensions = 2,
    iterations = 500,
    learningRate = 0.1
) {
    if (
        !Array.isArray(data) ||
        data.length < 2 ||
        !Array.isArray(data[0])
    ) {
        throw new Error("At least two data points are required.");
    }

    const n = data.length;
    const inputDim = data[0].length;

    if (
        inputDim === 0 ||
        !data.every(row =>
            Array.isArray(row) &&
            row.length === inputDim &&
            row.every(Number.isFinite)
        )
    ) {
        throw new Error("Invalid numeric dataset.");
    }

    if (
        !Number.isInteger(dimensions) ||
        dimensions < 1 ||
        !Number.isInteger(iterations) ||
        iterations < 1 ||
        !Number.isFinite(learningRate) ||
        learningRate <= 0
    ) {
        throw new Error("Invalid embedding parameters.");
    }

    // Squared Euclidean distance
    function distanceSquared(a, b) {
        let sum = 0;

        for (let k = 0; k < a.length; k++) {
            sum += (a[k] - b[k]) ** 2;
        }

        return sum;
    }

    // High-dimensional affinities
    const P = Array.from(
        { length: n },
        () => Array(n).fill(0)
    );

    let totalP = 0;

    // Estimate a global bandwidth from pairwise distances
    let distanceSum = 0;
    let pairCount = 0;

    for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
            distanceSum += distanceSquared(data[i], data[j]);
            pairCount++;
        }
    }

    const sigmaSquared = Math.max(
        distanceSum / pairCount,
        1e-12
    );

    for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
            const value = Math.exp(
                -distanceSquared(data[i], data[j]) /
                (2 * sigmaSquared)
            );

            P[i][j] = value;
            P[j][i] = value;

            totalP += 2 * value;
        }
    }

    if (totalP === 0) {
        throw new Error("Could not calculate high-dimensional affinities.");
    }

    for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
            P[i][j] /= totalP;
        }
    }

    // Random low-dimensional initialization
    const Y = Array.from(
        { length: n },
        () => Array.from(
            { length: dimensions },
            () => (Math.random() - 0.5) * 0.01
        )
    );

    // Gradient descent
    for (let iteration = 0; iteration < iterations; iteration++) {
        const Q = Array.from(
            { length: n },
            () => Array(n).fill(0)
        );

        let totalQ = 0;

        for (let i = 0; i < n; i++) {
            for (let j = i + 1; j < n; j++) {
                const value = Math.exp(
                    -distanceSquared(Y[i], Y[j])
                );

                Q[i][j] = value;
                Q[j][i] = value;

                totalQ += 2 * value;
            }
        }

        if (totalQ === 0) {
            throw new Error("Low-dimensional affinities underflowed.");
        }

        const gradient = Array.from(
            { length: n },
            () => Array(dimensions).fill(0)
        );

        for (let i = 0; i < n; i++) {
            for (let j = 0; j < n; j++) {
                if (i === j) continue;

                const q = Q[i][j] / totalQ;
                const difference = P[i][j] - q;

                for (let d = 0; d < dimensions; d++) {
                    gradient[i][d] +=
                        4 * difference * (Y[i][d] - Y[j][d]);
                }
            }
        }

        for (let i = 0; i < n; i++) {
            for (let d = 0; d < dimensions; d++) {
                Y[i][d] -= learningRate * gradient[i][d];
            }
        }
    }

    return Y;
}

function tSNE(
    data,
    dimensions = 2,
    iterations = 300,
    learningRate = 50
) {
    if (
        !Array.isArray(data) ||
        data.length < 2 ||
        !Array.isArray(data[0])
    ) {
        throw new Error("At least two data points are required.");
    }

    const n = data.length;
    const inputDimensions = data[0].length;
    if (
        inputDimensions === 0 ||
        !data.every(row =>
            Array.isArray(row) &&
            row.length === inputDimensions &&
            row.every(Number.isFinite)
        )
    ) {
        throw new Error("Invalid numeric dataset.");
    }
    if (
        !Number.isInteger(dimensions) ||
        dimensions < 1 ||
        !Number.isInteger(iterations) ||
        iterations < 1 ||
        !Number.isFinite(learningRate) ||
        learningRate <= 0
    ) {
        throw new Error("Invalid embedding parameters.");
    }

    const squaredDistances = Array.from(
        { length: n },
        () => Array(n).fill(0)
    );
    let distanceTotal = 0;
    let pairCount = 0;
    for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
            const distance = data[i].reduce(
                (sum, value, feature) => sum + (value - data[j][feature]) ** 2,
                0
            );
            squaredDistances[i][j] = distance;
            squaredDistances[j][i] = distance;
            distanceTotal += distance;
            pairCount++;
        }
    }

    const bandwidth = Math.max(distanceTotal / pairCount, 1e-12);
    const probabilities = Array.from(
        { length: n },
        () => Array(n).fill(0)
    );
    let probabilityTotal = 0;
    for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
            const probability = Math.exp(-squaredDistances[i][j] / (2 * bandwidth));
            probabilities[i][j] = probability;
            probabilities[j][i] = probability;
            probabilityTotal += 2 * probability;
        }
    }
    if (probabilityTotal === 0) {
        throw new Error("Could not calculate high-dimensional affinities.");
    }
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
            probabilities[i][j] /= probabilityTotal;
        }
    }

    const embedding = Array.from({ length: n }, (_, index) =>
        Array.from({ length: dimensions }, (_, component) =>
            0.01 * Math.sin((index + 1) * (component + 1) * 1.7)
        )
    );

    for (let iteration = 0; iteration < iterations; iteration++) {
        const numerators = Array.from(
            { length: n },
            () => Array(n).fill(0)
        );
        let numeratorTotal = 0;
        for (let i = 0; i < n; i++) {
            for (let j = i + 1; j < n; j++) {
                const distance = embedding[i].reduce(
                    (sum, value, component) => sum + (value - embedding[j][component]) ** 2,
                    0
                );
                const numerator = 1 / (1 + distance);
                numerators[i][j] = numerator;
                numerators[j][i] = numerator;
                numeratorTotal += 2 * numerator;
            }
        }

        const gradients = Array.from(
            { length: n },
            () => Array(dimensions).fill(0)
        );
        for (let i = 0; i < n; i++) {
            for (let j = 0; j < n; j++) {
                if (i === j) continue;
                const q = numerators[i][j] / numeratorTotal;
                const scale = 4 * (probabilities[i][j] - q) * numerators[i][j];
                for (let component = 0; component < dimensions; component++) {
                    gradients[i][component] +=
                        scale * (embedding[i][component] - embedding[j][component]);
                }
            }
        }

        for (let i = 0; i < n; i++) {
            for (let component = 0; component < dimensions; component++) {
                embedding[i][component] -= learningRate * gradients[i][component];
            }
        }
    }

    return embedding;
}

function kernelPCA(
    data,
    components = 2,
    gamma = 1
) {
    if (
        !Array.isArray(data) ||
        data.length < 2 ||
        !Array.isArray(data[0])
    ) {
        throw new Error("At least two data points are required.");
    }

    const n = data.length;
    const dimensions = data[0].length;

    if (
        dimensions === 0 ||
        !data.every(row =>
            Array.isArray(row) &&
            row.length === dimensions &&
            row.every(Number.isFinite)
        )
    ) {
        throw new Error("Invalid numeric dataset.");
    }

    if (
        !Number.isInteger(components) ||
        components < 1 ||
        components > n - 1 ||
        !Number.isFinite(gamma) ||
        gamma <= 0
    ) {
        throw new Error("Invalid components or gamma.");
    }

    function dot(a, b) {
        return a.reduce(
            (sum, value, i) => sum + value * b[i],
            0
        );
    }

    function norm(vector) {
        return Math.sqrt(dot(vector, vector));
    }

    function multiplyMatrixVector(A, v) {
        return A.map(row => dot(row, v));
    }

    function squaredDistance(a, b) {
        let sum = 0;

        for (let i = 0; i < a.length; i++) {
            sum += (a[i] - b[i]) ** 2;
        }

        return sum;
    }

    // Step 1: RBF kernel matrix
    const K = Array.from(
        { length: n },
        () => Array(n).fill(0)
    );

    for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
            K[i][j] = Math.exp(
                -gamma * squaredDistance(data[i], data[j])
            );
        }
    }

    // Step 2: Center the kernel
    const rowMeans = K.map(row =>
        row.reduce((a, b) => a + b, 0) / n
    );

    const totalMean =
        rowMeans.reduce((a, b) => a + b, 0) / n;

    const centeredK = K.map((row, i) =>
        row.map((value, j) =>
            value - rowMeans[i] - rowMeans[j] + totalMean
        )
    );

    // Step 3: Extract eigenvectors with orthogonal iteration
    const eigenvectors = [];
    const eigenvalues = [];

    const tolerance = 1e-10;
    const maxIterations = 1000;

    for (let component = 0; component < components; component++) {
        let v = Array.from(
            { length: n },
            () => Math.random() - 0.5
        );

        // Orthogonalize against previously found eigenvectors
        function orthogonalize(vector) {
            let result = [...vector];

            // The centered kernel has the constant vector
            // in its null space.
            const mean =
                result.reduce((a, b) => a + b, 0) / n;

            result = result.map(x => x - mean);

            for (const previous of eigenvectors) {
                const projection = dot(result, previous);

                result = result.map(
                    (x, i) => x - projection * previous[i]
                );
            }

            return result;
        }

        v = orthogonalize(v);

        let length = norm(v);

        if (length < tolerance) break;

        v = v.map(x => x / length);

        for (let iteration = 0; iteration < maxIterations; iteration++) {
            let next = multiplyMatrixVector(centeredK, v);

            next = orthogonalize(next);

            length = norm(next);

            if (length < tolerance) break;

            next = next.map(x => x / length);

            const change = Math.min(
                norm(next.map((x, i) => x - v[i])),
                norm(next.map((x, i) => x + v[i]))
            );

            v = next;

            if (change < tolerance) break;
        }

        const Kv = multiplyMatrixVector(centeredK, v);
        const eigenvalue = dot(v, Kv);

        if (eigenvalue <= tolerance) break;

        eigenvectors.push(v);
        eigenvalues.push(eigenvalue);
    }

    // Step 4: Project observations
    const transformed = Array.from(
        { length: n },
        (_, i) => eigenvectors.map(
            (vector, j) =>
                vector[i] * Math.sqrt(eigenvalues[j])
        )
    );

    return {
        transformed,
        eigenvalues,
        eigenvectors,
        centeredKernel: centeredK
    };
}

function imbalanceRatio(supportA, supportB, supportAB) {
    validateSupports(supportA, supportB, supportAB);

    const denominator = supportA + supportB - supportAB;

    if (denominator === 0) {
        return 0;
    }

    return Math.abs(supportA - supportB) / denominator;
}

function kulcyznskiMeasure(supportA, supportB, supportAB) {
    validateSupports(supportA, supportB, supportAB);

    if (supportA === 0 || supportB === 0) {
        return 0;
    }

    const confidenceAB = supportAB / supportA;
    const confidenceBA = supportAB / supportB;

    return (confidenceAB + confidenceBA) / 2;
}

function allConfidenceIntervals(supportA, supportB, supportAB) {
    validateSupports(supportA, supportB, supportAB);

    const maximumSupport = Math.max(supportA, supportB);

    if (maximumSupport === 0) {
        return 0;
    }

    return supportAB / maximumSupport;
}

function maxConfidenceIntervals(supportA, supportB, supportAB) {
    validateSupports(supportA, supportB, supportAB);

    const minimumSupport = Math.min(supportA, supportB);

    if (minimumSupport === 0) {
        return 0;
    }

    return supportAB / minimumSupport;
}

function pointwiseMutualInformation(supportA, supportB, supportAB) {
    if (
        ![supportA, supportB, supportAB].every(
            x => Number.isFinite(x) && x >= 0 && x <= 1
        )
    ) {
        throw new Error("Supports must be between 0 and 1.");
    }

    if (
        supportAB > Math.min(supportA, supportB) ||
        supportA + supportB - supportAB > 1 + 1e-12
    ) {
        throw new Error("Inconsistent support probabilities.");
    }

    if (supportAB === 0) return -Infinity;

    return Math.log2(
        supportAB / (supportA * supportB)
    );
}

function averageInverseDocumentFrequency(documents) {
    if (!Array.isArray(documents) || documents.length === 0) {
        throw new Error("Documents must be a non-empty array.");
    }

    const tokenized = documents.map(doc => {
        if (typeof doc !== "string") {
            throw new Error("Every document must be a string.");
        }

        return new Set(
            doc.toLowerCase().match(/\b[\w]+\b/g) || []
        );
    });

    const N = documents.length;
    const vocabulary = new Set();

    tokenized.forEach(words => {
        words.forEach(word => vocabulary.add(word));
    });

    if (vocabulary.size === 0) return 0;

    let totalIDF = 0;

    for (const word of vocabulary) {
        const documentFrequency = tokenized.filter(
            words => words.has(word)
        ).length;

        const idf = Math.log(
            (N + 1) / (documentFrequency + 1)
        ) + 1;

        totalIDF += idf;
    }

    return totalIDF / vocabulary.size;
}

function maximumPosterioriHypothesis(hypotheses) {
    if (!Array.isArray(hypotheses) || hypotheses.length === 0) {
        throw new Error("Provide at least one hypothesis.");
    }

    let total = 0;

    const results = hypotheses.map(h => {
        if (
            !Number.isFinite(h.prior) ||
            !Number.isFinite(h.likelihood) ||
            h.prior < 0 ||
            h.prior > 1 ||
            h.likelihood < 0 ||
            h.likelihood > 1
        ) {
            throw new Error("Invalid prior or likelihood.");
        }

        const score = h.prior * h.likelihood;
        total += score;

        return {
            hypothesis: h.name,
            score
        };
    });

    if (total <= 0) {
        throw new Error("The evidence has zero total probability.");
    }

    results.forEach(result => {
        result.posterior = result.score / total;
    });

    const best = results.reduce(
        (a, b) => a.posterior >= b.posterior ? a : b
    );

    return {
        bestHypothesis: best.hypothesis,
        posteriorProbability: best.posterior,
        allHypotheses: results
    };
}

function fisherScore(values, labels) {
    if (
        !Array.isArray(values) ||
        !Array.isArray(labels) ||
        values.length !== labels.length ||
        values.length < 2 ||
        !values.every(Number.isFinite)
    ) {
        throw new Error("Invalid values or labels.");
    }

    const classes = [...new Set(labels)];

    if (classes.length < 2) {
        throw new Error("At least two classes are required.");
    }

    const globalMean =
        values.reduce((a, b) => a + b, 0) / values.length;

    let between = 0;
    let within = 0;

    for (const label of classes) {
        const group = values.filter(
            (_, i) => labels[i] === label
        );

        const mean =
            group.reduce((a, b) => a + b, 0) / group.length;

        between += group.length * (mean - globalMean) ** 2;

        within += group.reduce(
            (sum, x) => sum + (x - mean) ** 2,
            0
        );
    }

    return within === 0
        ? (between === 0 ? 0 : Infinity)
        : between / within;
}

function laplaceEstimate(count, total, categories, alpha = 1) {
    if (
        !Number.isInteger(count) ||
        !Number.isInteger(total) ||
        count < 0 ||
        total < count ||
        !Number.isInteger(categories) ||
        categories < 1 ||
        !Number.isFinite(alpha) ||
        alpha <= 0
    ) {
        throw new Error("Invalid Laplace smoothing parameters.");
    }

    return (count + alpha) /
        (total + alpha * categories);
}

function coverage(transactions, antecedent) {
    if (
        !Array.isArray(transactions) ||
        transactions.length === 0 ||
        !transactions.every(Array.isArray) ||
        !Array.isArray(antecedent)
    ) {
        throw new Error("Invalid transactions or antecedent.");
    }

    const covered = transactions.filter(transaction =>
        antecedent.every(item => transaction.includes(item))
    ).length;

    return {
        covered,
        total: transactions.length,
        coverage: covered / transactions.length
    };
}

function foil(p0, n0, p1, n1, t = p1) {
    const values = [p0, n0, p1, n1, t];

    if (
        values.some(x => !Number.isFinite(x) || x < 0)
    ) {
        throw new Error("Counts must be nonnegative.");
    }

    if (p0 === 0 || p0 + n0 === 0) {
        throw new Error("Original rule must cover positive examples.");
    }

    if (p1 > p0 || n1 > n0 || t > p1) {
        throw new Error("Invalid refinement counts.");
    }

    if (t === 0) return 0;

    const before = Math.log2(p0 / (p0 + n0));
    const after = Math.log2(p1 / (p1 + n1));

    return t * (after - before);
}

function likelihoodRatio(likelihoodH1, likelihoodH0) {
    if (
        !Number.isFinite(likelihoodH1) ||
        !Number.isFinite(likelihoodH0) ||
        likelihoodH1 < 0 ||
        likelihoodH0 < 0
    ) {
        throw new Error("Likelihoods must be nonnegative.");
    }

    if (likelihoodH0 === 0) {
        if (likelihoodH1 === 0) {
            throw new Error("Both likelihoods are zero.");
        }

        return Infinity;
    }

    return likelihoodH1 / likelihoodH0;
}

function mahalanobisDistance(point, mean, covarianceMatrix) {
    const mathLib = window.mathInstance || window.math;

    if (!mathLib) {
        throw new Error("Math.js must be loaded.");
    }

    if (
        !Array.isArray(point) ||
        !Array.isArray(mean) ||
        point.length === 0 ||
        point.length !== mean.length ||
        !point.every(Number.isFinite) ||
        !mean.every(Number.isFinite)
    ) {
        throw new Error("Invalid point or mean vector.");
    }

    validateMLPoints(covarianceMatrix);

    if (
        covarianceMatrix.length !== point.length ||
        covarianceMatrix[0].length !== point.length
    ) {
        throw new Error("Covariance matrix dimensions do not match.");
    }

    const difference = mathLib.subtract(point, mean);

    let inverse;

    try {
        inverse = mathLib.inv(covarianceMatrix);
    } catch {
        throw new Error(
            "Covariance matrix is singular. Use regularization or a pseudoinverse."
        );
    }

    const transformed = mathLib.multiply(inverse, difference);

    const distanceSquared = mathLib.dot(
        difference,
        transformed
    );

    if (distanceSquared < -1e-8) {
        throw new Error("Invalid covariance matrix.");
    }

    return Math.sqrt(Math.max(0, distanceSquared));
}

function withinClusterVariation(clusters) {
    if (
        !Array.isArray(clusters) ||
        clusters.length === 0
    ) {
        throw new Error("Provide at least one cluster.");
    }

    return mlWithinSumSquares(clusters);
}

function gapStatistic(clusters, referenceClusterings) {
    if (
        !Array.isArray(referenceClusterings) ||
        referenceClusterings.length === 0
    ) {
        throw new Error(
            "Provide reference clusterings generated from a null distribution."
        );
    }

    const observedWSS = mlWithinSumSquares(clusters);

    if (observedWSS <= 0) {
        throw new Error(
            "Observed dispersion must be positive for the log-gap calculation."
        );
    }

    const referenceLogs = referenceClusterings.map(reference => {
        if (
            !Array.isArray(reference) ||
            reference.length !== clusters.length
        ) {
            throw new Error(
                "Each reference must use the same number of clusters."
            );
        }

        const wss = mlWithinSumSquares(reference);

        if (wss <= 0) {
            throw new Error("Reference dispersion must be positive.");
        }

        return Math.log(wss);
    });

    const meanLog =
        referenceLogs.reduce((a, b) => a + b, 0) /
        referenceLogs.length;

    const gap = meanLog - Math.log(observedWSS);

    const variance = referenceLogs.length > 1
        ? referenceLogs.reduce(
            (sum, x) => sum + (x - meanLog) ** 2,
            0
        ) / (referenceLogs.length - 1)
        : 0;

    return {
        gap,
        observedWSS,
        referenceMeanLogWSS: meanLog,
        standardError: Math.sqrt(variance) *
            Math.sqrt(1 + 1 / referenceLogs.length)
    };
}

function calinskiHarabaszIndex(clusters) {
    if (
        !Array.isArray(clusters) ||
        clusters.length < 2
    ) {
        throw new Error("At least two clusters are required.");
    }

    clusters.forEach(validateMLPoints);

    const points = clusters.flat();
    const N = points.length;
    const K = clusters.length;

    if (N <= K) {
        throw new Error(
            "Number of observations must exceed number of clusters."
        );
    }

    const globalCenter = mlCentroid(points);

    let between = 0;

    for (const cluster of clusters) {
        const center = mlCentroid(cluster);

        between += cluster.length *
            mlSquaredDistance(center, globalCenter);
    }

    const within = mlWithinSumSquares(clusters);

    if (within === 0) {
        return between === 0 ? 0 : Infinity;
    }

    return (between / (K - 1)) /
        (within / (N - K));
}

function jacardCoefficient(setA, setB) {
    const A = new Set(setA);
    const B = new Set(setB);

    const intersection = [...A].filter(x => B.has(x));
    const union = new Set([...A, ...B]);

    return {
        intersection: intersection,
        union: [...union],
        similarity: union.size === 0
            ? 1
            : intersection.length / union.size,
        distance: union.size === 0
            ? 0
            : 1 - intersection.length / union.size
    };
}


function fuzzySet(elements, memberships) {
    if (
        !Array.isArray(elements) ||
        !Array.isArray(memberships) ||
        elements.length !== memberships.length
    ) {
        throw new Error("Elements and memberships must have equal lengths.");
    }

    const fuzzy = elements.map((element, i) => {
        const membership = memberships[i];

        if (
            !Number.isFinite(membership) ||
            membership < 0 ||
            membership > 1
        ) {
            throw new Error("Membership values must be between 0 and 1.");
        }

        return {
            element,
            membership
        };
    });

    return {
        fuzzySet: fuzzy,
        height: Math.max(0, ...memberships),
        core: fuzzy
            .filter(x => x.membership === 1)
            .map(x => x.element),
        support: fuzzy
            .filter(x => x.membership > 0)
            .map(x => x.element)
    };
}


function expectationMaximizaiton(
    data,
    k = 2,
    iterations = 100
) {
    if (
        !Array.isArray(data) ||
        data.length < 2 ||
        !data.every(Number.isFinite)
    ) {
        throw new Error("Provide at least two numeric observations.");
    }

    if (
        !Number.isInteger(k) ||
        k < 1 ||
        k > data.length
    ) {
        throw new Error("Invalid number of components.");
    }

    if (!Number.isInteger(iterations) || iterations < 1) {
        throw new Error("Iterations must be a positive integer.");
    }

    const n = data.length;
    const sorted = [...data].sort((a, b) => a - b);

    let means = Array.from(
        { length: k },
        (_, i) => sorted[Math.floor((i + 0.5) * n / k)]
    );

    const globalMean = data.reduce((a, b) => a + b, 0) / n;

    const globalVariance = Math.max(
        data.reduce(
            (sum, x) => sum + (x - globalMean) ** 2,
            0
        ) / n,
        1e-6
    );

    let variances = Array(k).fill(globalVariance);
    let weights = Array(k).fill(1 / k);

    let responsibilities = [];
    let logLikelihood = -Infinity;

function normDistance
{}

function proclus
{}

function LAC
{}

function nonnegativeMatrixFactorization
{}

function geodsicDistance
{}

function personalizedPageRank
{}

function structuralClusteringAlgorithm
{}

function alignmentVector
{}

function hopkinsStatistic(data, sampleSize = null) {
    validateMLPoints(data);

    const n = data.length;
    const dimensions = data[0].length;

    if (n < 3) {
        throw new Error("At least three observations are required.");
    }

    const m = sampleSize === null
        ? Math.max(1, Math.floor(n * 0.1))
        : sampleSize;

    if (!Number.isInteger(m) || m < 1 || m > n) {
        throw new Error("Invalid sample size.");
    }

    const mins = Array(dimensions).fill(Infinity);
    const maxs = Array(dimensions).fill(-Infinity);

    for (const point of data) {
        for (let d = 0; d < dimensions; d++) {
            mins[d] = Math.min(mins[d], point[d]);
            maxs[d] = Math.max(maxs[d], point[d]);
        }
    }

    const indices = Array.from({ length: n }, (_, i) => i);

    // Sample existing observations without replacement.
    for (let i = indices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [indices[i], indices[j]] = [indices[j], indices[i]];
    }

    let randomDistances = 0;
    let observedDistances = 0;

    for (let i = 0; i < m; i++) {
        const selectedIndex = indices[i];
        const selected = data[selectedIndex];

        const randomPoint = mins.map(
            (minimum, d) =>
                minimum + Math.random() * (maxs[d] - minimum)
        );

        let nearestRandom = Infinity;
        let nearestObserved = Infinity;

        for (let j = 0; j < n; j++) {
            const randomDistance = mlDistance(
                randomPoint,
                data[j]
            );

            nearestRandom = Math.min(
                nearestRandom,
                randomDistance
            );

            // Exclude the observation itself.
            if (j !== selectedIndex) {
                nearestObserved = Math.min(
                    nearestObserved,
                    mlDistance(selected, data[j])
                );
            }
        }

        randomDistances += nearestRandom ** dimensions;
        observedDistances += nearestObserved ** dimensions;
    }

    const denominator = randomDistances + observedDistances;

    if (denominator === 0) {
        throw new Error(
            "Hopkins statistic is undefined for this dataset."
        );
    }

    return {
        statistic: randomDistances / denominator,
        sampleSize: m,
        dimensions
    };
}

function associatonRuleMining(
    transactions,
    minSupport = 0.2,
    minConfidence = 0.5
) {
    validateTransactions(transactions);

    if (
        !Number.isFinite(minSupport) ||
        !Number.isFinite(minConfidence) ||
        minSupport < 0 ||
        minSupport > 1 ||
        minConfidence < 0 ||
        minConfidence > 1
    ) {
        throw new Error("Thresholds must be between 0 and 1.");
    }

    const items = [...new Set(transactions.flat())];

    // Brute-force mining is intended for small datasets.
    if (items.length > 16) {
        throw new Error(
            "This implementation supports at most 16 unique items."
        );
    }

    const rules = [];

    function getSubsets(array) {
        const subsets = [];
        const total = 2 ** array.length;

        for (let mask = 1; mask < total; mask++) {
            const subset = [];

            for (let i = 0; i < array.length; i++) {
                if (mask & (1 << i)) {
                    subset.push(array[i]);
                }
            }

            subsets.push(subset);
        }

        return subsets;
    }

    const itemsets = getSubsets(items);

    const supportCache = new Map();

    function support(itemset) {
        const key = JSON.stringify(
            [...itemset].sort()
        );

        if (supportCache.has(key)) {
            return supportCache.get(key);
        }

        const count = transactions.filter(transaction =>
            itemset.every(item => transaction.includes(item))
        ).length;

        const result = count / transactions.length;

        supportCache.set(key, result);

        return result;
    }

    for (const itemset of itemsets) {
        if (itemset.length < 2) {
            continue;
        }

        const itemsetSupport = support(itemset);

        if (itemsetSupport < minSupport) {
            continue;
        }

        const antecedents = getSubsets(itemset);

        for (const antecedent of antecedents) {
            if (antecedent.length === itemset.length) {
                continue;
            }

            const consequent = itemset.filter(
                item => !antecedent.includes(item)
            );

            const antecedentSupport = support(antecedent);
            const consequentSupport = support(consequent);

            if (antecedentSupport === 0) {
                continue;
            }

            const confidence =
                itemsetSupport / antecedentSupport;

            if (confidence < minConfidence) {
                continue;
            }

            const lift = consequentSupport === 0
                ? 0
                : confidence / consequentSupport;

            rules.push({
                antecedent,
                consequent,
                support: itemsetSupport,
                confidence,
                lift
            });
        }
    }

    rules.sort((a, b) =>
        b.confidence - a.confidence ||
        b.lift - a.lift
    );

    return rules;
}

function minimumSupportThreshold(
    transactions,
    itemset,
    threshold = 0.3
) {
    validateTransactions(transactions);

    if (!Array.isArray(itemset) || itemset.length === 0) {
        throw new Error("Itemset must be a non-empty array.");
    }

    if (
        !Number.isFinite(threshold) ||
        threshold < 0 ||
        threshold > 1
    ) {
        throw new Error("Threshold must be between 0 and 1.");
    }

    const count = transactions.filter(transaction =>
        itemset.every(item => transaction.includes(item))
    ).length;

    const support = count / transactions.length;

    return {
        itemset,
        occurrenceCount: count,
        totalTransactions: transactions.length,
        support,
        minimumSupport: threshold,
        frequent: support >= threshold
    };
}

export { kernelPCA, tSNE };