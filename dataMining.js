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

// ============================================================
// ADVANCED DATA MINING AND MACHINE LEARNING FUNCTIONS
// ============================================================

// -------------------------------
// Shared mathematical helpers
// -------------------------------

function mlValidatePoints(points) {
    if (
        !Array.isArray(points) ||
        points.length === 0 ||
        !Array.isArray(points[0]) ||
        points[0].length === 0
    ) {
        throw new Error("Provide a non-empty matrix of points.");
    }

    const dimensions = points[0].length;

    if (!points.every(row =>
        Array.isArray(row) &&
        row.length === dimensions &&
        row.every(Number.isFinite)
    )) {
        throw new Error("Points must contain finite numbers with equal dimensions.");
    }
}

function mlDistanceSquared(a, b) {
    if (a.length !== b.length) {
        throw new Error("Vector dimensions must match.");
    }

    return a.reduce(
        (sum, value, i) => sum + (value - b[i]) ** 2,
        0
    );
}

function mlCentroidOf(points) {
    mlValidatePoints(points);

    return points[0].map((_, j) =>
        points.reduce((sum, row) => sum + row[j], 0) /
        points.length
    );
}

function mlNormalizeWeights(weights) {
    if (
        !Array.isArray(weights) ||
        weights.length === 0 ||
        weights.some(w => !Number.isFinite(w) || w < 0)
    ) {
        throw new Error("Weights must be finite and nonnegative.");
    }

    const sum = weights.reduce((a, b) => a + b, 0);

    if (sum <= 0) {
        throw new Error("Weights must have a positive sum.");
    }

    return weights.map(w => w / sum);
}


// ============================================================
// 1. JACCARD COEFFICIENT
// ============================================================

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


// ============================================================
// 2. FUZZY SET
// ============================================================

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


// ============================================================
// 3. EXPECTATION MAXIMIZATION
// One-dimensional Gaussian Mixture Model
// ============================================================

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

    function normalPDF(x, mean, variance) {
        return Math.exp(
            -((x - mean) ** 2) / (2 * variance)
        ) / Math.sqrt(2 * Math.PI * variance);
    }

    for (let iteration = 0; iteration < iterations; iteration++) {

        // E-step: responsibilities
        responsibilities = data.map(x => {
            const probabilities = means.map(
                (mean, j) =>
                    weights[j] * normalPDF(
                        x,
                        mean,
                        variances[j]
                    )
            );

            const total = probabilities.reduce(
                (a, b) => a + b,
                0
            );

            if (total <= 0) {
                return Array(k).fill(1 / k);
            }

            return probabilities.map(p => p / total);
        });

        // M-step: update mixture parameters
        for (let j = 0; j < k; j++) {
            const effectiveCount = responsibilities.reduce(
                (sum, row) => sum + row[j],
                0
            );

            if (effectiveCount < 1e-10) {
                continue;
            }

            weights[j] = effectiveCount / n;

            const mean = data.reduce(
                (sum, x, i) =>
                    sum + responsibilities[i][j] * x,
                0
            ) / effectiveCount;

            means[j] = mean;

            variances[j] = Math.max(
                data.reduce(
                    (sum, x, i) =>
                        sum + responsibilities[i][j] * (x - mean) ** 2,
                    0
                ) / effectiveCount,
                1e-6
            );
        }

        weights = mlNormalizeWeights(weights);

        const newLikelihood = data.reduce((sum, x) => {
            const probability = means.reduce(
                (total, mean, j) =>
                    total + weights[j] *
                    normalPDF(x, mean, variances[j]),
                0
            );

            return sum + Math.log(Math.max(probability, 1e-300));
        }, 0);

        if (Math.abs(newLikelihood - logLikelihood) < 1e-7) {
            logLikelihood = newLikelihood;
            break;
        }

        logLikelihood = newLikelihood;
    }

    return {
        means,
        variances,
        weights,
        responsibilities,
        logLikelihood
    };
}


// ============================================================
// 4. NORM DISTANCE
// Minkowski distance
// ============================================================

function normDistance(vectorA, vectorB, p = 2) {
    if (
        !Array.isArray(vectorA) ||
        !Array.isArray(vectorB) ||
        vectorA.length === 0 ||
        vectorA.length !== vectorB.length ||
        !vectorA.every(Number.isFinite) ||
        !vectorB.every(Number.isFinite)
    ) {
        throw new Error("Vectors must have matching numeric dimensions.");
    }

    if (p === Infinity) {
        return Math.max(
            ...vectorA.map((x, i) => Math.abs(x - vectorB[i]))
        );
    }

    if (!Number.isFinite(p) || p < 1) {
        throw new Error("p must be at least 1.");
    }

    return Math.pow(
        vectorA.reduce(
            (sum, x, i) =>
                sum + Math.abs(x - vectorB[i]) ** p,
            0
        ),
        1 / p
    );
}


// ============================================================
// 5. PROCLUS
// Simplified projected medoid-based clustering
// ============================================================

function proclus(data, k = 2, dimensions = 2, iterations = 30) {
    mlValidatePoints(data);

    const n = data.length;
    const d = data[0].length;

    if (
        !Number.isInteger(k) || k < 1 || k > n ||
        !Number.isInteger(dimensions) ||
        dimensions < 1 || dimensions > d ||
        !Number.isInteger(iterations) || iterations < 1
    ) {
        throw new Error("Invalid PROCLUS parameters.");
    }

    // Initialize medoids from different portions of the dataset.
    let medoidIndices = Array.from(
        { length: k },
        (_, i) => Math.floor((i + 0.5) * n / k)
    );

    let relevantDimensions = Array.from(
        { length: k },
        () => Array.from({ length: dimensions }, (_, j) => j)
    );

    let assignments = Array(n).fill(0);

    for (let iteration = 0; iteration < iterations; iteration++) {

        // Assign points by projected distance.
        assignments = data.map(point => {
            let bestCluster = 0;
            let bestDistance = Infinity;

            for (let c = 0; c < k; c++) {
                const medoid = data[medoidIndices[c]];

                const distance = relevantDimensions[c].reduce(
                    (sum, j) =>
                        sum + (point[j] - medoid[j]) ** 2,
                    0
                );

                if (distance < bestDistance) {
                    bestDistance = distance;
                    bestCluster = c;
                }
            }

            return bestCluster;
        });

        const nextMedoids = [...medoidIndices];

        for (let c = 0; c < k; c++) {
            const indices = assignments
                .map((label, i) => label === c ? i : -1)
                .filter(i => i !== -1);

            if (indices.length === 0) continue;

            // Select features with smallest within-cluster variation.
            const variances = Array.from({ length: d }, (_, j) => {
                const mean = indices.reduce(
                    (sum, i) => sum + data[i][j],
                    0
                ) / indices.length;

                return {
                    dimension: j,
                    variance: indices.reduce(
                        (sum, i) =>
                            sum + (data[i][j] - mean) ** 2,
                        0
                    ) / indices.length
                };
            });

            variances.sort((a, b) => a.variance - b.variance);

            relevantDimensions[c] = variances
                .slice(0, dimensions)
                .map(x => x.dimension);

            // Choose the best medoid among cluster members.
            let bestCost = Infinity;

            for (const candidate of indices) {
                const cost = indices.reduce(
                    (sum, index) =>
                        sum + relevantDimensions[c].reduce(
                            (distance, j) =>
                                distance +
                                (data[index][j] - data[candidate][j]) ** 2,
                            0
                        ),
                    0
                );

                if (cost < bestCost) {
                    bestCost = cost;
                    nextMedoids[c] = candidate;
                }
            }
        }

        if (
            nextMedoids.every((value, i) => value === medoidIndices[i])
        ) {
            medoidIndices = nextMedoids;
            break;
        }

        medoidIndices = nextMedoids;
    }

    // Report assignments using the final medoids and dimensions.
    assignments = data.map(point => {
        let bestCluster = 0;
        let bestDistance = Infinity;

        for (let c = 0; c < k; c++) {
            const medoid = data[medoidIndices[c]];

            const distance = relevantDimensions[c].reduce(
                (sum, j) =>
                    sum + (point[j] - medoid[j]) ** 2,
                0
            );

            if (distance < bestDistance) {
                bestDistance = distance;
                bestCluster = c;
            }
        }

        return bestCluster;
    });

    return {
        medoids: medoidIndices.map(i => data[i]),
        medoidIndices,
        relevantDimensions,
        assignments,
        note: "Educational projected clustering approximation."
    };
}


// ============================================================
// 6. LAC
// Simplified Locally Adaptive Clustering
// ============================================================

function LAC(data, k = 2, h = 1, iterations = 50) {
    mlValidatePoints(data);

    const n = data.length;
    const d = data[0].length;

    if (
        !Number.isInteger(k) || k < 1 || k > n ||
        !Number.isFinite(h) || h <= 0 ||
        !Number.isInteger(iterations) || iterations < 1
    ) {
        throw new Error("Invalid LAC parameters.");
    }

    let centroids = Array.from(
        { length: k },
        (_, i) => [
            ...data[Math.floor((i + 0.5) * n / k)]
        ]
    );

    let weights = Array.from(
        { length: k },
        () => Array(d).fill(1 / d)
    );

    let assignments = Array(n).fill(0);

    for (let iteration = 0; iteration < iterations; iteration++) {

        assignments = data.map(point => {
            let best = 0;
            let minimum = Infinity;

            for (let c = 0; c < k; c++) {
                const distance = point.reduce(
                    (sum, x, j) =>
                        sum + weights[c][j] *
                        (x - centroids[c][j]) ** 2,
                    0
                );

                if (distance < minimum) {
                    minimum = distance;
                    best = c;
                }
            }

            return best;
        });

        for (let c = 0; c < k; c++) {
            const members = data.filter(
                (_, i) => assignments[i] === c
            );

            if (members.length === 0) continue;

            centroids[c] = mlCentroidOf(members);

            const variances = Array.from(
                { length: d },
                (_, j) => members.reduce(
                    (sum, point) =>
                        sum + (point[j] - centroids[c][j]) ** 2,
                    0
                ) / members.length
            );

            const minimumVariance = Math.min(...variances);

            const featureWeights = variances.map(
                variance => Math.exp(
                    -(variance - minimumVariance) / h
                )
            );

            weights[c] = mlNormalizeWeights(featureWeights);
        }
    }

    return {
        centroids,
        featureWeights: weights,
        assignments,
        note: "Educational locally weighted k-means approximation."
    };
}


// ============================================================
// 7. NONNEGATIVE MATRIX FACTORIZATION
// Multiplicative-update NMF
// ============================================================

function nonnegativeMatrixFactorization(
    matrix,
    rank = 2,
    iterations = 500
) {
    mlValidatePoints(matrix);

    if (matrix.some(row => row.some(value => value < 0))) {
        throw new Error("NMF requires nonnegative matrix entries.");
    }

    const m = matrix.length;
    const n = matrix[0].length;

    if (
        !Number.isInteger(rank) ||
        rank < 1 ||
        rank > Math.min(m, n) ||
        !Number.isInteger(iterations) ||
        iterations < 1
    ) {
        throw new Error("Invalid NMF parameters.");
    }

    const epsilon = 1e-10;

    let W = Array.from(
        { length: m },
        () => Array.from({ length: rank }, () => Math.random() + 0.1)
    );

    let H = Array.from(
        { length: rank },
        () => Array.from({ length: n }, () => Math.random() + 0.1)
    );

    for (let iteration = 0; iteration < iterations; iteration++) {

        // Update H
        const newH = H.map(row => [...row]);

        for (let a = 0; a < rank; a++) {
            for (let j = 0; j < n; j++) {
                let numerator = 0;
                let denominator = 0;

                for (let i = 0; i < m; i++) {
                    numerator += W[i][a] * matrix[i][j];

                    let reconstructed = 0;

                    for (let b = 0; b < rank; b++) {
                        reconstructed += W[i][b] * H[b][j];
                    }

                    denominator += W[i][a] * reconstructed;
                }

                newH[a][j] *= numerator / Math.max(
                    denominator,
                    epsilon
                );
            }
        }

        H = newH;

        // Update W
        const newW = W.map(row => [...row]);

        for (let i = 0; i < m; i++) {
            for (let a = 0; a < rank; a++) {
                let numerator = 0;
                let denominator = 0;

                for (let j = 0; j < n; j++) {
                    numerator += matrix[i][j] * H[a][j];

                    let reconstructed = 0;

                    for (let b = 0; b < rank; b++) {
                        reconstructed += W[i][b] * H[b][j];
                    }

                    denominator += reconstructed * H[a][j];
                }

                newW[i][a] *= numerator / Math.max(
                    denominator,
                    epsilon
                );
            }
        }

        W = newW;
    }

    const reconstruction = W.map(row =>
        Array.from(
            { length: n },
            (_, j) => row.reduce(
                (sum, value, a) => sum + value * H[a][j],
                0
            )
        )
    );

    let reconstructionError = 0;

    for (let i = 0; i < m; i++) {
        for (let j = 0; j < n; j++) {
            reconstructionError +=
                (matrix[i][j] - reconstruction[i][j]) ** 2;
        }
    }

    return {
        W,
        H,
        reconstruction,
        reconstructionError: Math.sqrt(reconstructionError)
    };
}


// ============================================================
// 8. GEODESIC DISTANCE
// Shortest paths in a weighted graph
// ============================================================

function geodsicDistance(graph, start, end) {
    if (
        !Array.isArray(graph) ||
        graph.length === 0 ||
        !graph.every(row =>
            Array.isArray(row) &&
            row.length === graph.length &&
            row.every(x =>
                (Number.isFinite(x) && x >= 0) || x === Infinity
            )
        )
    ) {
        throw new Error("Graph must be a square nonnegative weight matrix.");
    }

    const n = graph.length;

    if (
        !Number.isInteger(start) ||
        !Number.isInteger(end) ||
        start < 0 || start >= n ||
        end < 0 || end >= n
    ) {
        throw new Error("Invalid start or end vertex.");
    }

    const distances = Array(n).fill(Infinity);
    const previous = Array(n).fill(null);
    const visited = Array(n).fill(false);

    distances[start] = 0;

    for (let step = 0; step < n; step++) {
        let u = -1;

        for (let i = 0; i < n; i++) {
            if (
                !visited[i] &&
                (u === -1 || distances[i] < distances[u])
            ) {
                u = i;
            }
        }

        if (u === -1 || distances[u] === Infinity) break;

        visited[u] = true;

        for (let v = 0; v < n; v++) {
            const weight = graph[u][v];

            if (
                !visited[v] &&
                distances[u] + weight < distances[v]
            ) {
                distances[v] = distances[u] + weight;
                previous[v] = u;
            }
        }
    }

    const path = [];

    if (distances[end] !== Infinity) {
        let current = end;

        while (current !== null) {
            path.unshift(current);
            current = previous[current];
        }
    }

    return {
        distance: distances[end],
        path,
        reachable: distances[end] !== Infinity
    };
}


// ============================================================
// 9. PERSONALIZED PAGERANK
// ============================================================

function personalizedPageRank(
    adjacencyMatrix,
    personalizationVector,
    damping = 0.85,
    iterations = 100
) {
    if (
        !Array.isArray(adjacencyMatrix) ||
        adjacencyMatrix.length === 0
    ) {
        throw new Error("Invalid adjacency matrix.");
    }

    const n = adjacencyMatrix.length;

    if (!adjacencyMatrix.every(row =>
        Array.isArray(row) &&
        row.length === n &&
        row.every(x => Number.isFinite(x) && x >= 0)
    )) {
        throw new Error("Adjacency matrix must be square and nonnegative.");
    }

    if (
        !Array.isArray(personalizationVector) ||
        personalizationVector.length !== n ||
        !Number.isFinite(damping) ||
        damping < 0 || damping >= 1 ||
        !Number.isInteger(iterations) ||
        iterations < 1
    ) {
        throw new Error("Invalid PageRank parameters.");
    }

    const personalization = mlNormalizeWeights(personalizationVector);

    let ranks = [...personalization];

    for (let iteration = 0; iteration < iterations; iteration++) {
        const next = personalization.map(
            value => (1 - damping) * value
        );

        for (let i = 0; i < n; i++) {
            const outWeight = adjacencyMatrix[i].reduce(
                (a, b) => a + b,
                0
            );

            if (outWeight === 0) {
                // Dangling node redistributes according to personalization.
                for (let j = 0; j < n; j++) {
                    next[j] += damping * ranks[i] * personalization[j];
                }
            } else {
                for (let j = 0; j < n; j++) {
                    next[j] += damping * ranks[i] *
                        adjacencyMatrix[i][j] / outWeight;
                }
            }
        }

        const difference = next.reduce(
            (sum, value, i) => sum + Math.abs(value - ranks[i]),
            0
        );

        ranks = next;

        if (difference < 1e-12) break;
    }

    return {
        pageRank: ranks,
        damping,
        personalization
    };
}


// ============================================================
// 10. STRUCTURAL CLUSTERING ALGORITHM
// SCAN-style graph clustering
// ============================================================

function structuralClusteringAlgorithm(
    adjacencyMatrix,
    epsilon = 0.7,
    mu = 2
) {
    if (
        !Array.isArray(adjacencyMatrix) ||
        adjacencyMatrix.length === 0
    ) {
        throw new Error("Invalid adjacency matrix.");
    }

    const n = adjacencyMatrix.length;

    if (!adjacencyMatrix.every(row =>
        Array.isArray(row) &&
        row.length === n &&
        row.every(x => x === 0 || x === 1)
    )) {
        throw new Error("Graph must contain binary adjacency values.");
    }

    if (
        !Number.isFinite(epsilon) ||
        epsilon < 0 || epsilon > 1 ||
        !Number.isInteger(mu) ||
        mu < 1
    ) {
        throw new Error("Invalid SCAN parameters.");
    }

    for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
            if (adjacencyMatrix[i][j] !== adjacencyMatrix[j][i]) {
                throw new Error("SCAN requires an undirected graph.");
            }
        }
    }

    // Closed neighborhoods include the vertex itself.
    const neighborhoods = Array.from(
        { length: n },
        (_, i) => {
            const neighbors = new Set([i]);

            for (let j = 0; j < n; j++) {
                if (adjacencyMatrix[i][j] === 1) {
                    neighbors.add(j);
                }
            }

            return neighbors;
        }
    );

    function similarity(i, j) {
        const A = neighborhoods[i];
        const B = neighborhoods[j];

        let intersection = 0;

        for (const x of A) {
            if (B.has(x)) intersection++;
        }

        return intersection / Math.sqrt(A.size * B.size);
    }

    const epsilonNeighbors = Array.from(
        { length: n },
        (_, i) => {
            const neighbors = [];

            for (let j = 0; j < n; j++) {
                if (
                    (i === j || adjacencyMatrix[i][j] === 1) &&
                    similarity(i, j) >= epsilon
                ) {
                    neighbors.push(j);
                }
            }

            return neighbors;
        }
    );

    const core = epsilonNeighbors.map(
        neighbors => neighbors.length >= mu
    );

    const labels = Array(n).fill(-1);
    const clusters = [];

    for (let i = 0; i < n; i++) {
        if (!core[i] || labels[i] !== -1) continue;

        const clusterId = clusters.length;
        const queue = [i];
        const cluster = [];

        labels[i] = clusterId;

        while (queue.length > 0) {
            const current = queue.shift();
            cluster.push(current);

            if (!core[current]) continue;

            for (const neighbor of epsilonNeighbors[current]) {
                if (labels[neighbor] === -1) {
                    labels[neighbor] = clusterId;
                    queue.push(neighbor);
                }
            }
        }

        clusters.push(cluster);
    }

    const hubs = [];
    const outliers = [];

    for (let i = 0; i < n; i++) {
        if (labels[i] !== -1) continue;

        const neighboringClusters = new Set();

        for (let j = 0; j < n; j++) {
            if (
                adjacencyMatrix[i][j] === 1 &&
                labels[j] !== -1
            ) {
                neighboringClusters.add(labels[j]);
            }
        }

        if (neighboringClusters.size >= 2) {
            hubs.push(i);
        } else {
            outliers.push(i);
        }
    }

    return {
        clusters,
        labels,
        coreVertices: core
            .map((value, i) => value ? i : -1)
            .filter(i => i !== -1),
        hubs,
        outliers
    };
}


// ============================================================
// 11. ALIGNMENT VECTOR
// Cosine-based vector alignment
// ============================================================

function alignmentVector(vectorA, vectorB) {
    if (
        !Array.isArray(vectorA) ||
        !Array.isArray(vectorB) ||
        vectorA.length === 0 ||
        vectorA.length !== vectorB.length ||
        !vectorA.every(Number.isFinite) ||
        !vectorB.every(Number.isFinite)
    ) {
        throw new Error("Vectors must be numeric and have equal dimensions.");
    }

    const dotProduct = vectorA.reduce(
        (sum, value, i) => sum + value * vectorB[i],
        0
    );

    const normA = Math.sqrt(
        vectorA.reduce((sum, x) => sum + x * x, 0)
    );

    const normB = Math.sqrt(
        vectorB.reduce((sum, x) => sum + x * x, 0)
    );

    if (normA === 0 || normB === 0) {
        throw new Error("Cannot calculate alignment with a zero vector.");
    }

    const cosineSimilarity = Math.max(
        -1,
        Math.min(1, dotProduct / (normA * normB))
    );

    const angleRadians = Math.acos(cosineSimilarity);

    return {
        dotProduct,
        cosineSimilarity,
        angleDegrees: angleRadians * 180 / Math.PI,
        aligned: Math.abs(cosineSimilarity - 1) < 1e-10
    };
}

function maximumLikelihoodEstimation(data, distribution = "normal") {
    if (
        !Array.isArray(data) ||
        data.length === 0 ||
        !data.every(Number.isFinite)
    ) {
        throw new Error("Provide a non-empty numeric dataset.");
    }

    const n = data.length;
    const mean = data.reduce((a, b) => a + b, 0) / n;

    switch (distribution.toLowerCase()) {
        case "normal": {
            const variance = data.reduce(
                (sum, x) => sum + (x - mean) ** 2,
                0
            ) / n;

            return {
                distribution: "Normal",
                mean,
                variance,
                standardDeviation: Math.sqrt(variance),
                sampleSize: n
            };
        }

        case "poisson": {
            if (data.some(x => !Number.isInteger(x) || x < 0)) {
                throw new Error(
                    "Poisson data must contain nonnegative integers."
                );
            }

            return {
                distribution: "Poisson",
                lambda: mean,
                sampleSize: n
            };
        }

        case "exponential": {
            if (data.some(x => x < 0) || mean <= 0) {
                throw new Error(
                    "Exponential observations must be nonnegative with positive mean."
                );
            }

            return {
                distribution: "Exponential",
                lambda: 1 / mean,
                sampleSize: n
            };
        }

        case "bernoulli": {
            if (data.some(x => x !== 0 && x !== 1)) {
                throw new Error("Bernoulli data must contain only 0 and 1.");
            }

            return {
                distribution: "Bernoulli",
                probability: mean,
                sampleSize: n
            };
        }

        default:
            throw new Error("Supported distributions: normal, poisson, exponential, bernoulli.");
    }
}

function grubbTest(data) {
    if (
        !Array.isArray(data) ||
        data.length < 3 ||
        !data.every(Number.isFinite)
    ) {
        throw new Error("Grubbs' test requires at least 3 numeric observations.");
    }

    const n = data.length;
    const mean = data.reduce((a, b) => a + b, 0) / n;

    const variance = data.reduce(
        (sum, x) => sum + (x - mean) ** 2,
        0
    ) / (n - 1);

    const standardDeviation = Math.sqrt(variance);

    if (standardDeviation === 0) {
        return {
            statistic: 0,
            suspectedOutlier: null,
            index: null,
            mean,
            standardDeviation,
            note: "All observations are identical."
        };
    }

    const deviations = data.map(x => Math.abs(x - mean));

    const maximumDeviation = Math.max(...deviations);
    const index = deviations.indexOf(maximumDeviation);

    return {
        statistic: maximumDeviation / standardDeviation,
        suspectedOutlier: data[index],
        index,
        mean,
        standardDeviation,
        sampleSize: n,
        note: "Compare the statistic against the appropriate critical value before declaring an outlier."
    };
}

function outliernessScore(data) {
    if (
        !Array.isArray(data) ||
        data.length < 2 ||
        !data.every(Number.isFinite)
    ) {
        throw new Error("Provide at least two numeric observations.");
    }

    const n = data.length;
    const mean = data.reduce((a, b) => a + b, 0) / n;

    const variance = data.reduce(
        (sum, x) => sum + (x - mean) ** 2,
        0
    ) / n;

    const standardDeviation = Math.sqrt(variance);

    const scores = data.map(x =>
        standardDeviation === 0
            ? 0
            : Math.abs(x - mean) / standardDeviation
    );

    return {
        mean,
        standardDeviation,
        scores,
        ranking: scores
            .map((score, index) => ({
                index,
                value: data[index],
                score
            }))
            .sort((a, b) => b.score - a.score)
    };
}

function sparsityCoefficient(vector) {
    if (
        !Array.isArray(vector) ||
        vector.length < 2 ||
        !vector.every(Number.isFinite)
    ) {
        throw new Error("Provide a numeric vector with at least two elements.");
    }

    const n = vector.length;

    const L1 = vector.reduce(
        (sum, x) => sum + Math.abs(x),
        0
    );

    const L2 = Math.sqrt(
        vector.reduce((sum, x) => sum + x * x, 0)
    );

    if (L2 === 0) {
        return {
            sparsity: 1,
            zeroFraction: 1,
            note: "Zero vector: sparsity set to 1 by convention."
        };
    }

    const sparsity =
        (Math.sqrt(n) - L1 / L2) /
        (Math.sqrt(n) - 1);

    return {
        sparsity: Math.max(0, Math.min(1, sparsity)),
        zeroFraction: vector.filter(x => x === 0).length / n,
        L1,
        L2
    };
}

function validateOutlierDataset(data, minPoints = 3) {
    if (
        !Array.isArray(data) ||
        data.length < minPoints ||
        !Array.isArray(data[0]) ||
        data[0].length === 0
    ) {
        throw new Error(`Provide at least ${minPoints} multidimensional observations.`);
    }

    const dimensions = data[0].length;

    if (!data.every(point =>
        Array.isArray(point) &&
        point.length === dimensions &&
        point.every(Number.isFinite)
    )) {
        throw new Error("All observations must have matching numeric dimensions.");
    }
}

function outlierEuclideanDistance(a, b) {
    return Math.sqrt(
        a.reduce(
            (sum, x, i) => sum + (x - b[i]) ** 2,
            0
        )
    );
}

function buildOutlierNeighborhoods(data, k) {
    validateOutlierDataset(data);

    if (
        !Number.isInteger(k) ||
        k < 1 ||
        k >= data.length
    ) {
        throw new Error("k must be between 1 and n - 1.");
    }

    const distances = data.map((pointA, i) =>
        data.map((pointB, j) =>
            i === j ? 0 : outlierEuclideanDistance(pointA, pointB)
        )
    );

    const kDistances = [];
    const neighborhoods = [];

    for (let i = 0; i < data.length; i++) {
        const sorted = distances[i]
            .map((distance, index) => ({ index, distance }))
            .filter(item => item.index !== i)
            .sort((a, b) => a.distance - b.distance);

        const kthDistance = sorted[k - 1].distance;

        kDistances.push(kthDistance);

        // Include all tied neighbors at the kth distance.
        neighborhoods.push(
            sorted
                .filter(item => item.distance <= kthDistance)
                .map(item => item.index)
        );
    }

    return {
        distances,
        kDistances,
        neighborhoods
    };
}

function angleBasedOutlierFactor(data, k = 10) {
    validateOutlierDataset(data, 4);

    k = Math.min(k, data.length - 1);

    if (!Number.isInteger(k) || k < 2) {
        throw new Error("k must be at least 2.");
    }

    const { neighborhoods } = buildOutlierNeighborhoods(data, k);

    const scores = data.map((point, index) => {
        const neighbors = neighborhoods[index];

        const values = [];

        for (let i = 0; i < neighbors.length; i++) {
            for (let j = i + 1; j < neighbors.length; j++) {
                const A = data[neighbors[i]].map(
                    (x, d) => x - point[d]
                );

                const B = data[neighbors[j]].map(
                    (x, d) => x - point[d]
                );

                const normA2 = A.reduce(
                    (sum, x) => sum + x * x,
                    0
                );

                const normB2 = B.reduce(
                    (sum, x) => sum + x * x,
                    0
                );

                if (normA2 === 0 || normB2 === 0) {
                    continue;
                }

                const dot = A.reduce(
                    (sum, x, d) => sum + x * B[d],
                    0
                );

                values.push(dot / (normA2 * normB2));
            }
        }

        if (values.length === 0) {
            return null;
        }

        const mean = values.reduce(
            (a, b) => a + b,
            0
        ) / values.length;

        const variance = values.reduce(
            (sum, x) => sum + (x - mean) ** 2,
            0
        ) / values.length;

        return variance;
    });

    return {
        scores,
        ranking: scores
            .map((score, index) => ({ index, score }))
            .filter(item => item.score !== null)
            .sort((a, b) => a.score - b.score),
        interpretation: "Lower scores indicate potentially stronger outliers."
    };
}

function localOutlierFactor(data, k = 5) {
    validateOutlierDataset(data);

    const {
        densities,
        neighborhoods
    } = localreachabilityDensity(data, k);

    const scores = densities.map((density, i) => {
        const neighbors = neighborhoods[i];

        // Handle exact duplicate clusters.
        if (density === Infinity) {
            return 1;
        }

        if (density <= 0 || !Number.isFinite(density)) {
            throw new Error("Invalid local reachability density.");
        }

        const ratios = neighbors.map(j => {
            if (densities[j] === Infinity) {
                return Infinity;
            }

            return densities[j] / density;
        });

        return ratios.reduce((a, b) => a + b, 0) /
            ratios.length;
    });

    return {
        scores,
        ranking: scores
            .map((score, index) => ({
                index,
                point: data[index],
                score
            }))
            .sort((a, b) => b.score - a.score),
        k,
        interpretation: "Higher LOF scores indicate stronger local outlier candidates."
    };
}

function localreachabilityDensity(data, k = 5) {
    validateOutlierDataset(data);

    const {
        distances,
        kDistances,
        neighborhoods
    } = buildOutlierNeighborhoods(data, k);

    const densities = [];

    for (let i = 0; i < data.length; i++) {
        const neighbors = neighborhoods[i];

        let reachabilitySum = 0;

        for (const j of neighbors) {
            const reachDistance = Math.max(
                kDistances[j],
                distances[i][j]
            );

            reachabilitySum += reachDistance;
        }

        const averageReachability =
            reachabilitySum / neighbors.length;

        // Identical points can have zero reachability distance.
        densities.push(
            averageReachability === 0
                ? Infinity
                : 1 / averageReachability
        );
    }

    return {
        densities,
        k,
        neighborhoods,
        kDistances
    };
}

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

const formatDataMiningValue = (value) => {
    if (typeof value === 'number') {
        if (Number.isNaN(value)) return 'undefined';
        return Number.isFinite(value) ? String(Number(value.toPrecision(8))) : String(value);
    }
    if (Array.isArray(value)) return `[${value.map(formatDataMiningValue).join(', ')}]`;
    if (value && typeof value === 'object') {
        return `{ ${Object.entries(value).map(([key, item]) => `${key}: ${formatDataMiningValue(item)}`).join(', ')} }`;
    }
    return String(value);
};

const dataMiningFunctions = {
    weightedAvg,
    dissimilarityMatrix,
    symmetricBinaryDissimilarity,
    asymmetricBinaryDissimilarity,
    asymmetricBinarySimilarity,
    supremumDistance,
    klDivergence,
    zeromeanNormalization,
    stochasticNeighborEmbedding,
    tSNE,
    kernelPCA,
    imbalanceRatio,
    kulcyznskiMeasure,
    allConfidenceIntervals,
    maxConfidenceIntervals,
    pointwiseMutualInformation,
    averageInverseDocumentFrequency,
    maximumPosterioriHypothesis,
    fisherScore,
    laplaceEstimate,
    coverage,
    foil,
    likelihoodRatio,
    mahalanobisDistance,
    withinClusterVariation,
    gapStatistic,
    calinskiHarabaszIndex,
    jacardCoefficient,
    fuzzySet,
    expectationMaximizaiton,
    normDistance,
    proclus,
    LAC,
    nonnegativeMatrixFactorization,
    geodsicDistance,
    personalizedPageRank,
    structuralClusteringAlgorithm,
    alignmentVector,
    maximumLikelihoodEstimation,
    grubbTest,
    outliernessScore,
    sparsityCoefficient,
    angleBasedOutlierFactor,
    localOutlierFactor,
    localreachabilityDensity,
    hopkinsStatistic,
    associatonRuleMining,
    minimumSupportThreshold
};

export const DATA_MINING_MODE_NAMES = new Set(
    Object.keys(dataMiningFunctions).map(name => name.toLowerCase())
);

export function solveDataMining(mode, values) {
    const canonicalName = Object.keys(dataMiningFunctions)
        .find(name => name.toLowerCase() === mode.toLowerCase());
    if (!canonicalName) {
        throw new Error(`Unknown data-mining formula: ${mode}.`);
    }

    const modeName = canonicalName.toLowerCase();
    const result = dataMiningFunctions[canonicalName](...values);
    let formula = `${canonicalName} applies the corresponding data-mining computation to the supplied inputs`;
    let interpretation = `Inputs: ${formatDataMiningValue(values)}.`;
    let calculationDetails = '';

    if (modeName === 'weightedavg') {
        const [data, weights] = values;
        formula = 'weighted mean = Σ(dataᵢ × weightᵢ) / Σweightᵢ';
        interpretation = `Weighted sum = ${formatDataMiningValue(data.reduce((sum, value, index) => sum + value * weights[index], 0))}; total weight = ${formatDataMiningValue(weights.reduce((sum, weight) => sum + weight, 0))}.`;
    } else if (modeName === 'dissimilaritymatrix') {
        formula = 'Euclidean distance d(i,j) = √Σ(xᵢₖ − xⱼₖ)²';
        interpretation = `Pairwise distance matrix: ${formatDataMiningValue(result)}.`;
    } else if (['symmetricbinarydissimilarity', 'asymmetricbinarydissimilarity', 'asymmetricbinarysimilarity'].includes(modeName)) {
        const [left, right] = values;
        const mismatches = left.filter((value, index) => value !== right[index]).length;
        formula = modeName === 'symmetricbinarydissimilarity'
            ? 'symmetric dissimilarity = mismatches / total attributes'
            : modeName === 'asymmetricbinarysimilarity'
                ? 'asymmetric similarity = Jaccard similarity'
                : 'asymmetric dissimilarity = 1 − Jaccard similarity';
        interpretation = `Mismatches = ${mismatches}; binary attributes = ${left.length}.`;
    } else if (modeName === 'supremumdistance') {
        const [left, right] = values;
        formula = 'supremum distance = maxᵢ |aᵢ − bᵢ|';
        interpretation = `Absolute coordinate differences: ${formatDataMiningValue(left.map((value, index) => Math.abs(value - right[index])))}.`;
    } else if (modeName === 'kldivergence') {
        formula = 'KL(P‖Q) = Σpᵢ log(pᵢ/qᵢ)';
        interpretation = `P = ${formatDataMiningValue(values[0])}; Q = ${formatDataMiningValue(values[1])}.`;
    } else if (modeName === 'zeromeannormalization') {
        formula = 'normalized value = x − mean(feature)';
        interpretation = `Zero-centered output: ${formatDataMiningValue(result)}.`;
    } else if (modeName === 'minimumsupportthreshold') {
        formula = 'support(itemset) = transactions containing itemset / all transactions';
        interpretation = `${result.occurrenceCount} of ${result.totalTransactions} transactions contain the itemset; frequent = ${result.frequent}.`;
    } else if (modeName === 'associatonrulemining') {
        formula = 'support = support(A∪C); confidence = support(A∪C)/support(A); lift = confidence/support(C)';
        interpretation = `Generated rules: ${formatDataMiningValue(result)}.`;
    } else if (modeName === 'maximumaposterioryhypothesis' || modeName === 'maximumposteriorihypothesis') {
        formula = 'MAP posterior ∝ prior × likelihood';
        interpretation = `Selected hypothesis: ${result.bestHypothesis}; posterior = ${formatDataMiningValue(result.posteriorProbability)}.`;
    } else if (modeName === 'averaginversedocumentfrequency') {
        formula = 'IDF(w) = log((N+1)/(df(w)+1)) + 1';
        interpretation = 'Each document term set is evaluated, then the mean IDF across the vocabulary is returned.';
    } else if (modeName === 'kernelpca') {
        formula = 'RBF kernel Kᵢⱼ = exp(−γ‖xᵢ − xⱼ‖²); then center K and extract eigenvectors';
        interpretation = `Eigenvalues: ${formatDataMiningValue(result.eigenvalues)}.`;
        calculationDetails = `Projected observations: ${formatDataMiningValue(result.transformed)}.`;
    } else if (modeName === 'tsne' || modeName === 'stochasticneighborembedding') {
        formula = modeName === 'tsne'
            ? 't-SNE: minimize divergence between high- and low-dimensional neighbor probabilities'
            : 'SNE: minimize divergence between high- and low-dimensional neighbor affinities';
        interpretation = `Embedded coordinates: ${formatDataMiningValue(result)}.`;
    }

    const steps = [
        `Data mining — ${canonicalName}`,
        `Step 1: Identify the inputs: ${formatDataMiningValue(values)}.`,
        `Step 2: Apply the formula: ${formula}.`,
        `Step 3: ${interpretation}`
    ];
    if (calculationDetails) steps.push(`Step 4: ${calculationDetails}`);
    steps.push(`Result: ${formatDataMiningValue(result)}`);
    return steps.join('\n');
}

export {
    weightedAvg,
    dissimilarityMatrix,
    symmetricBinaryDissimilarity,
    asymmetricBinaryDissimilarity,
    asymmetricBinarySimilarity,
    supremumDistance,
    klDivergence,
    zeromeanNormalization,
    stochasticNeighborEmbedding,
    tSNE,
    kernelPCA,
    imbalanceRatio,
    kulcyznskiMeasure,
    allConfidenceIntervals,
    maxConfidenceIntervals,
    pointwiseMutualInformation,
    averageInverseDocumentFrequency,
    maximumPosterioriHypothesis,
    fisherScore,
    laplaceEstimate,
    coverage,
    foil,
    likelihoodRatio,
    mahalanobisDistance,
    withinClusterVariation,
    gapStatistic,
    calinskiHarabaszIndex,
    jacardCoefficient,
    fuzzySet,
    expectationMaximizaiton,
    normDistance,
    proclus,
    LAC,
    nonnegativeMatrixFactorization,
    geodsicDistance,
    personalizedPageRank,
    structuralClusteringAlgorithm,
    alignmentVector,
    maximumLikelihoodEstimation,
    grubbTest,
    outliernessScore,
    sparsityCoefficient,
    angleBasedOutlierFactor,
    localOutlierFactor,
    localreachabilityDensity,
    hopkinsStatistic,
    associatonRuleMining,
    minimumSupportThreshold
};