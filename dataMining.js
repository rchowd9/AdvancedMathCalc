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

function klDivergence
{
    
}

function zeromeanNormalization
{
    
}

function stochasticNeighborEmbedding
{
    
}

function kernelPCA
{
    
}