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

function dissimilarityMatrix
{
    
}

function symmetricBinaryDissimilarity
{
    
}

function asymmetricBinaryDissimilarity
{
    
}

function asymmetricBinarySimilarity
{
    
}

function supremumDistance
{
    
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