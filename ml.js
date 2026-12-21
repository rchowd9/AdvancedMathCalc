import { kernelPCA, tSNE } from './dataMining.js';

function euclideanDistance(point1, point2) 
{
    if (point1.length !== point2.length) {
        throw new Error('Points must have the same dimension.');
    }
    let sumOfSquares = 0;
    for (let i = 0; i < point1.length; i++) {
        const difference = point1[i] - point2[i];
        sumOfSquares += difference * difference;
    }
    return Math.sqrt(sumOfSquares);
}

function primalProblem(c, A, b) {

    return {
        objective: "maximize",
        objectiveFunction: c,
        constraints: A,
        bounds: b,
        standardForm:
            "Maximize c^T x subject to Ax ≤ b"
    };
}

function dualProblem(c, A, b) {

    return {
        objective: "minimize",
        objectiveFunction: b,
        constraints: math.transpose(A),
        bounds: c,
        standardForm:
            "Minimize b^T y subject to A^T y ≥ c"
    };
}

function centroidCluster(points) {

    if (!points.length) {
        throw new Error("Cluster cannot be empty.");
    }

    const dimensions = points[0].length;

    const centroid =
        Array(dimensions).fill(0);

    for (const point of points) {

        for (
            let i = 0;
            i < dimensions;
            i++
        ) {
            centroid[i] += point[i];
        }
    }

    for (
        let i = 0;
        i < dimensions;
        i++
    ) {
        centroid[i] /= points.length;
    }

    return centroid;
}

function inertiaCluster(points) {

    const centroid =
        centroidCluster(points);

    let inertia = 0;

    for (const point of points) {

        let distanceSquared = 0;

        for (
            let i = 0;
            i < point.length;
            i++
        ) {
            distanceSquared +=
                Math.pow(
                    point[i] - centroid[i],
                    2
                );
        }

        inertia += distanceSquared;
    }

    return inertia;
}

function meanInertia(points) {

    return (
        inertiaCluster(points) /
        points.length
    );
}

function silhouetteCoeff(
    point,
    ownCluster,
    neighborCluster
) {

    function distance(a, b) {

        let sum = 0;

        for (
            let i = 0;
            i < a.length;
            i++
        ) {
            sum +=
                Math.pow(
                    a[i] - b[i],
                    2
                );
        }

        return Math.sqrt(sum);
    }

    const a =
        ownCluster.reduce(
            (sum, p) =>
                sum +
                distance(point, p),
            0
        ) /
        ownCluster.length;

    const b =
        neighborCluster.reduce(
            (sum, p) =>
                sum +
                distance(point, p),
            0
        ) /
        neighborCluster.length;

    return (
        (b - a) /
        Math.max(a, b)
    );
}

function ward(
    clusterA,
    clusterB
) {

    const centroidA =
        centroidCluster(clusterA);

    const centroidB =
        centroidCluster(clusterB);

    let distanceSquared = 0;

    for (
        let i = 0;
        i < centroidA.length;
        i++
    ) {

        distanceSquared +=
            Math.pow(
                centroidA[i] -
                centroidB[i],
                2
            );
    }

    return (
        (clusterA.length *
         clusterB.length) /
        (clusterA.length +
         clusterB.length)
    ) * distanceSquared;
}

function hierarchicalClustering(features, clusterCount = 1) {
    assertFeatureMatrix(features, Array.isArray(features) ? Array(features.length).fill(0) : []);
    if (features.length > 100) {
        throw new Error('Hierarchical clustering supports at most 100 data points.');
    }
    if (!Number.isInteger(clusterCount) || clusterCount < 1 || clusterCount > features.length) {
        throw new Error(`Cluster count must be an integer from 1 to ${features.length}.`);
    }

    let activeClusters = features.map((_, index) => ({
        id: index,
        members: [index]
    }));
    const merges = [];

    while (activeClusters.length > clusterCount) {
        let bestPair = null;
        let bestCost = Infinity;
        for (let left = 0; left < activeClusters.length; left++) {
            for (let right = left + 1; right < activeClusters.length; right++) {
                const leftCluster = activeClusters[left];
                const rightCluster = activeClusters[right];
                const cost = ward(
                    leftCluster.members.map(index => features[index]),
                    rightCluster.members.map(index => features[index])
                );
                if (cost < bestCost) {
                    bestCost = cost;
                    bestPair = [left, right];
                }
            }
        }

        const [leftIndex, rightIndex] = bestPair;
        const leftCluster = activeClusters[leftIndex];
        const rightCluster = activeClusters[rightIndex];
        const mergedMembers = [...leftCluster.members, ...rightCluster.members];
        const mergedId = features.length + merges.length;
        merges.push({
            left: leftCluster.id,
            right: rightCluster.id,
            distance: Math.sqrt(2 * bestCost),
            wardCost: bestCost,
            size: mergedMembers.length
        });
        activeClusters = activeClusters.filter((_, index) => index !== leftIndex && index !== rightIndex);
        activeClusters.push({ id: mergedId, members: mergedMembers });
    }

    return {
        clusters: activeClusters.map(cluster => cluster.members),
        merges
    };
}



function slackVar(coefficients, rhs) {

    return {
        coefficients,
        slackVariable: 1,
        rhs,
        equation:
            `${coefficients.join(" + ")} + s = ${rhs}`,
        note:
            "Added slack variable s ≥ 0."
    };
}

function kernel(x, y, type = "linear", parameter = 2) {

    switch(type.toLowerCase()) {

        case "linear":
            assertKernelVectors(x, y);
            return x.reduce((sum, value, index) => sum + value * y[index], 0);

        case "polynomial":
            return polynomialKernel(x, y, parameter);

        case "rbf":
        case "radialbasis":
        case "radialbasisfunction":
            return radialBasisKernel(x, y, parameter);

        case "sigmoid":
            return sigmoidKernel(x, y, parameter);

        default:
            throw new Error(
                "Unknown kernel type."
            );
    }
}

function assertKernelVectors(x, y) {
    if (!Array.isArray(x) || !Array.isArray(y) || x.length === 0 || x.length !== y.length ||
        !x.every(Number.isFinite) || !y.every(Number.isFinite)) {
        throw new Error('Kernel vectors must be non-empty arrays of finite numbers with the same dimension.');
    }
}

function polynomialKernel(x, y, degree = 2) {
    assertKernelVectors(x, y);
    if (!Number.isFinite(degree) || !Number.isInteger(degree) || degree < 1) {
        throw new Error('Polynomial degree must be a positive integer.');
    }
    const dotProduct = x.reduce((sum, value, index) => sum + value * y[index], 0);
    return Math.pow(dotProduct + 1, degree);
}

function radialBasisKernel(x, y, gamma = 1) {
    assertKernelVectors(x, y);
    if (!Number.isFinite(gamma) || gamma < 0) {
        throw new Error('RBF gamma must be a finite non-negative number.');
    }
    const norm = x.reduce((sum, value, index) => sum + (value - y[index]) ** 2, 0);
    return Math.exp(-gamma * norm);
}

function sigmoidKernel(x, y, alpha = 1, c = 0) {
    assertKernelVectors(x, y);
    if (!Number.isFinite(alpha) || !Number.isFinite(c)) {
        throw new Error('Sigmoid alpha and c must be finite numbers.');
    }
    const dotProduct = x.reduce((sum, value, index) => sum + value * y[index], 0);
    return Math.tanh(alpha * dotProduct + c);
}

function kernelTrick(
    data,
    type = "rbf",
    parameter = 1
) {

    const K =
        Array(data.length)
            .fill(null)
            .map(() =>
                Array(data.length).fill(0)
            );

    for (let i = 0; i < data.length; i++) {

        for (let j = 0; j < data.length; j++) {

            K[i][j] =
                kernel(
                    data[i],
                    data[j],
                    type,
                    parameter
                );
        }
    }

    return K;
}

function decisionFunction(
    weights,
    vector,
    bias = 0
) {

    const score =
        math.dot(
            weights,
            vector
        ) + bias;

    return {
        score,
        prediction:
            score >= 0 ? 1 : -1
    };
}

function manhattanDistance(point1, point2)
{
    if (point1.length !== point2.length) {
        throw new Error('Points must have the same dimension.');
    }
    let sumOfAbsoluteDifferences = 0;
    for (let i = 0; i < point1.length; i++) {
        sumOfAbsoluteDifferences += Math.abs(point1[i] - point2[i]);
    }
    return sumOfAbsoluteDifferences;
}

function minkowskiDistance(point1, point2, p)
{
    if (point1.length !== point2.length) {
        throw new Error('Points must have the same dimension.');
    }
    if (!Number.isFinite(p) || p <= 0) {
        throw new Error('p must be a positive number.');
    }
    let sumOfPowers = 0;
    for (let i = 0; i < point1.length; i++) {
        sumOfPowers += Math.pow(Math.abs(point1[i] - point2[i]), p);
    }
    return Math.pow(sumOfPowers, 1 / p);
}

function gradientDescent(gradientFunc, initialPoint, learningRate, iterations)
{
    let point = initialPoint.slice();
    for (let i = 0; i < iterations; i++) {
        const gradient = gradientFunc(point);
        for (let j = 0; j < point.length; j++) {
            point[j] -= learningRate * gradient[j];
        }
    }
    return point;
}

function stochasticGradientDescent(gradientFunc, initialPoint, learningRate, iterations, batchSize)
{
    let point = initialPoint.slice();
    for (let i = 0; i < iterations; i++) {
        const gradient = Array(point.length).fill(0);
        for (let j = 0; j < batchSize; j++) {
            const sampleGradient = gradientFunc(point);
            if (sampleGradient.length !== point.length) {
                throw new Error('Gradient dimensions must match the initial point.');
            }
            for (let k = 0; k < point.length; k++) {
                gradient[k] += sampleGradient[k] / batchSize;
            }
        }
        for (let j = 0; j < point.length; j++) {
            point[j] -= learningRate * gradient[j];
        }
    }
    return point;
}

function discriminantWeighted(X, y, weights)
{
    if (X.length !== y.length || X.length !== weights.length) {
        throw new Error('Input arrays must have the same length.');
    }
    if (X.length === 0 || !X.every(row => Array.isArray(row) && row.length === X[0].length && row.every(Number.isFinite))) {
        throw new Error('Features must be a non-empty rectangular matrix.');
    }
    if (!y.every(Number.isFinite)) {
        throw new Error('Labels must contain finite numbers.');
    }
    const n = X.length;
    const meanX = Array(X[0].length).fill(0);
    let totalWeight = 0;
    for (let i = 0; i < n; i++) {
        if (!Number.isFinite(weights[i]) || weights[i] < 0) {
            throw new Error('Weights must be finite and non-negative.');
        }
        totalWeight += weights[i];
        for (let j = 0; j < X[i].length; j++) {
            meanX[j] += weights[i] * X[i][j];
        }
    }
    if (totalWeight === 0) {
        throw new Error('The sum of weights must be greater than zero.');
    }
    for (let j = 0; j < meanX.length; j++) {
        meanX[j] /= totalWeight;
    }
    const meanYWeighted = y.reduce((acc, val, idx) => acc + weights[idx] * val, 0) / totalWeight;
    return { meanX, meanYWeighted };
}

function linearRegression(X, y)
{
    if (X.length !== y.length) {
        throw new Error('Input arrays must have the same length.');
    }
    if (X.length === 0 || !X.every(row => Array.isArray(row) && row.length === X[0].length)) {
        throw new Error('Features must be a non-empty rectangular matrix.');
    }
    if (!y.every(Number.isFinite) || !X.every(row => row.every(Number.isFinite))) {
        throw new Error('Features and targets must contain finite numbers.');
    }
    const featureCount = X[0].length + 1;
    const normalMatrix = Array.from({ length: featureCount }, () => Array(featureCount).fill(0));
    const rightHandSide = Array(featureCount).fill(0);

    for (let rowIndex = 0; rowIndex < X.length; rowIndex++) {
        const row = [1, ...X[rowIndex]];
        for (let i = 0; i < featureCount; i++) {
            rightHandSide[i] += row[i] * y[rowIndex];
            for (let j = 0; j < featureCount; j++) {
                normalMatrix[i][j] += row[i] * row[j];
            }
        }
    }

    const augmented = normalMatrix.map((row, index) => [...row, rightHandSide[index]]);
    for (let pivot = 0; pivot < featureCount; pivot++) {
        let bestRow = pivot;
        for (let row = pivot + 1; row < featureCount; row++) {
            if (Math.abs(augmented[row][pivot]) > Math.abs(augmented[bestRow][pivot])) bestRow = row;
        }
        if (Math.abs(augmented[bestRow][pivot]) < 1e-12) {
            throw new Error('Linear regression requires independent features and at least one more observation than feature.');
        }
        [augmented[pivot], augmented[bestRow]] = [augmented[bestRow], augmented[pivot]];
        const divisor = augmented[pivot][pivot];
        for (let column = pivot; column <= featureCount; column++) {
            augmented[pivot][column] /= divisor;
        }
        for (let row = 0; row < featureCount; row++) {
            if (row === pivot) continue;
            const factor = augmented[row][pivot];
            for (let column = pivot; column <= featureCount; column++) {
                augmented[row][column] -= factor * augmented[pivot][column];
            }
        }
    }
    return augmented.map(row => row[featureCount]);
}

function logisticRegression(X, y)
{
    if (X.length !== y.length || X.length === 0 ||
        !X.every(row => Array.isArray(row) && row.length === X[0].length && row.length > 0 && row.every(Number.isFinite))) {
        throw new Error('Features must be a non-empty rectangular matrix with one row per label.');
    }
    if (!y.every(label => label === 0 || label === 1) || !y.includes(0) || !y.includes(1)) {
        throw new Error('Logistic regression requires binary labels containing both 0 and 1.');
    }

    const featureCount = X[0].length;
    const means = Array.from({ length: featureCount }, (_, column) =>
        X.reduce((sum, row) => sum + row[column], 0) / X.length
    );
    const scales = Array.from({ length: featureCount }, (_, column) => {
        const variance = X.reduce((sum, row) => sum + (row[column] - means[column]) ** 2, 0) / X.length;
        return Math.sqrt(variance) || 1;
    });
    const normalized = X.map(row => row.map((value, column) => (value - means[column]) / scales[column]));
    const coefficients = Array(featureCount + 1).fill(0);
    const learningRate = 0.5;
    const regularization = 1e-5;

    for (let iteration = 0; iteration < 2000; iteration++) {
        const gradient = Array(featureCount + 1).fill(0);
        for (let rowIndex = 0; rowIndex < normalized.length; rowIndex++) {
            const logit = coefficients[0] + normalized[rowIndex].reduce(
                (sum, value, column) => sum + value * coefficients[column + 1],
                0
            );
            const probability = logit >= 0
                ? 1 / (1 + Math.exp(-logit))
                : Math.exp(logit) / (1 + Math.exp(logit));
            const error = probability - y[rowIndex];
            gradient[0] += error;
            for (let column = 0; column < featureCount; column++) {
                gradient[column + 1] += error * normalized[rowIndex][column];
            }
        }
        coefficients[0] -= learningRate * gradient[0] / X.length;
        for (let column = 0; column < featureCount; column++) {
            coefficients[column + 1] -= learningRate *
                (gradient[column + 1] / X.length + regularization * coefficients[column + 1]);
        }
    }

    const rawCoefficients = coefficients.slice(1).map((coefficient, column) => coefficient / scales[column]);
    const intercept = coefficients[0] - rawCoefficients.reduce(
        (sum, coefficient, column) => sum + coefficient * means[column],
        0
    );
    return [intercept, ...rawCoefficients];
}

function assertBinaryScores(yTrue, scores)
{
    if (!Array.isArray(yTrue) || yTrue.length === 0 ||
        !Array.isArray(scores) || scores.length !== yTrue.length ||
        !yTrue.every(label => label === 0 || label === 1) ||
        !scores.every(Number.isFinite) || !yTrue.includes(0) || !yTrue.includes(1)) {
        throw new Error('Provide matching finite scores and binary labels containing both 0 and 1.');
    }
}

function rocCurve(yTrue, scores)
{
    assertBinaryScores(yTrue, scores);
    const positives = yTrue.filter(label => label === 1).length;
    const negatives = yTrue.length - positives;
    const ranked = scores.map((score, index) => ({ score, label: yTrue[index] }))
        .sort((left, right) => right.score - left.score);
    const fpr = [0];
    const tpr = [0];
    const thresholds = [Infinity];
    let truePositives = 0;
    let falsePositives = 0;

    for (let index = 0; index < ranked.length;) {
        const threshold = ranked[index].score;
        let nextIndex = index;
        while (nextIndex < ranked.length && ranked[nextIndex].score === threshold) {
            if (ranked[nextIndex].label === 1) truePositives++;
            else falsePositives++;
            nextIndex++;
        }
        fpr.push(falsePositives / negatives);
        tpr.push(truePositives / positives);
        thresholds.push(threshold);
        index = nextIndex;
    }
    return { fpr, tpr, thresholds };
}

function precisionRecallCurve(yTrue, scores)
{
    assertBinaryScores(yTrue, scores);
    const positives = yTrue.filter(label => label === 1).length;
    const ranked = scores.map((score, index) => ({ score, label: yTrue[index] }))
        .sort((left, right) => right.score - left.score);
    const recall = [0];
    const precisionValues = [1];
    const thresholds = [Infinity];
    let truePositives = 0;
    let falsePositives = 0;

    for (let index = 0; index < ranked.length;) {
        const threshold = ranked[index].score;
        let nextIndex = index;
        while (nextIndex < ranked.length && ranked[nextIndex].score === threshold) {
            if (ranked[nextIndex].label === 1) truePositives++;
            else falsePositives++;
            nextIndex++;
        }
        recall.push(truePositives / positives);
        precisionValues.push(truePositives / (truePositives + falsePositives));
        thresholds.push(threshold);
        index = nextIndex;
    }
    return { recall, precision: precisionValues, thresholds };
}

function rocAuc(yTrue, scores)
{
    const { fpr, tpr } = rocCurve(yTrue, scores);
    let area = 0;
    for (let index = 1; index < fpr.length; index++) {
        area += (fpr[index] - fpr[index - 1]) * (tpr[index] + tpr[index - 1]) / 2;
    }
    return area;
}

function partialDependence(modelType, features, coefficients, featureIndex, featureValues)
{
    if (typeof modelType !== 'string') {
        throw new Error('Choose a linear or logistic model for partial dependence.');
    }
    const model = modelType.toLowerCase();
    if (!['linear', 'logistic'].includes(model)) {
        throw new Error('Partial dependence supports linear or logistic models.');
    }
    if (!Array.isArray(features) || features.length === 0 ||
        !features.every(row => Array.isArray(row) && row.length > 0 && row.every(Number.isFinite)) ||
        features.some(row => row.length !== features[0].length)) {
        throw new Error('Features must be a non-empty rectangular matrix of finite numbers.');
    }
    if (!Array.isArray(coefficients) || coefficients.length !== features[0].length + 1 ||
        !coefficients.every(Number.isFinite)) {
        throw new Error('Provide one finite model coefficient per feature plus an intercept.');
    }
    if (!Number.isInteger(featureIndex) || featureIndex < 0 || featureIndex >= features[0].length) {
        throw new Error('Feature index must identify a column in the feature matrix.');
    }
    if (!Array.isArray(featureValues) || featureValues.length === 0 || !featureValues.every(Number.isFinite)) {
        throw new Error('Feature values must be a non-empty array of finite numbers.');
    }

    const averagePredictions = featureValues.map(featureValue => {
        const predictions = features.map(row => {
            const logit = coefficients[0] + row.reduce(
                (sum, value, column) =>
                    sum + (column === featureIndex ? featureValue : value) * coefficients[column + 1],
                0
            );
            if (model === 'linear') return logit;
            return logit >= 0
                ? 1 / (1 + Math.exp(-logit))
                : Math.exp(logit) / (1 + Math.exp(logit));
        });
        const average = predictions.reduce((sum, prediction) => sum + prediction, 0) / predictions.length;
        if (!Number.isFinite(average)) {
            throw new Error('Partial-dependence predictions must remain finite.');
        }
        return average;
    });
    return { featureValues: [...featureValues], averagePredictions };
}

function empiricalQuantile(sortedValues, probability)
{
    const position = (sortedValues.length - 1) * probability;
    const lowerIndex = Math.floor(position);
    const upperIndex = Math.ceil(position);
    const fraction = position - lowerIndex;
    return sortedValues[lowerIndex] +
        fraction * (sortedValues[upperIndex] - sortedValues[lowerIndex]);
}

function standardNormalQuantile(probability)
{
    if (!(probability > 0 && probability < 1)) {
        throw new Error('Normal quantile probability must be between 0 and 1.');
    }

    const a = [-39.6968302866538, 220.946098424521, -275.928510446969, 138.357751867269, -30.6647980661472, 2.50662827745924];
    const b = [-54.4760987982241, 161.585836858041, -155.698979859887, 66.8013118877197, -13.2806815528857];
    const c = [-0.00778489400243029, -0.322396458041136, -2.40075827716184, -2.54973253934373, 4.37466414146497, 2.93816398269878];
    const d = [0.00778469570904146, 0.32246712907004, 2.445134137143, 3.75440866190742];
    const lowerTail = 0.02425;

    if (probability < lowerTail) {
        const q = Math.sqrt(-2 * Math.log(probability));
        return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
            ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    }
    if (probability > 1 - lowerTail) {
        return -standardNormalQuantile(1 - probability);
    }

    const q = probability - 0.5;
    const r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
        (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

function createMachineLearningGraph(type)
{
    const chartOptions = {
        margin: { top: 40, right: 24, bottom: 56, left: 64 },
        paper_bgcolor: 'transparent',
        plot_bgcolor: '#020617',
        font: { color: '#cbd5e1' },
        hovermode: 'closest',
        xaxis: { gridcolor: '#334155', zerolinecolor: '#64748b', showline: true },
        yaxis: { gridcolor: '#334155', zerolinecolor: '#64748b', showline: true }
    };
    const classificationLabels = [0, 1, 0, 1, 1, 0, 1, 0];
    const classificationScores = [0.1, 0.9, 0.4, 0.7, 0.6, 0.35, 0.8, 0.2];

    if (type === 'precision-recall') {
        const curve = precisionRecallCurve(classificationLabels, classificationScores);
        return {
            traces: [{
                x: curve.recall,
                y: curve.precision,
                type: 'scatter',
                mode: 'lines+markers',
                name: 'Precision–recall',
                line: { color: '#38bdf8', width: 3 },
                marker: { size: 7 }
            }],
            layout: {
                ...chartOptions,
                title: 'Precision–Recall Curve',
                xaxis: { ...chartOptions.xaxis, title: 'Recall', range: [0, 1] },
                yaxis: { ...chartOptions.yaxis, title: 'Precision', range: [0, 1.05] }
            },
            summary: 'Precision–recall curve: precision versus recall across score thresholds.'
        };
    }

    if (type === 'roc') {
        const curve = rocCurve(classificationLabels, classificationScores);
        const area = rocAuc(classificationLabels, classificationScores);
        return {
            traces: [
                {
                    x: curve.fpr,
                    y: curve.tpr,
                    type: 'scatter',
                    mode: 'lines+markers',
                    name: `ROC (AUC = ${area.toFixed(3)})`,
                    line: { color: '#a78bfa', width: 3 },
                    marker: { size: 7 }
                },
                {
                    x: [0, 1],
                    y: [0, 1],
                    type: 'scatter',
                    mode: 'lines',
                    name: 'Random baseline',
                    line: { color: '#64748b', dash: 'dash' }
                }
            ],
            layout: {
                ...chartOptions,
                title: `ROC Curve — AUC ${area.toFixed(3)}`,
                xaxis: { ...chartOptions.xaxis, title: 'False Positive Rate', range: [0, 1] },
                yaxis: { ...chartOptions.yaxis, title: 'True Positive Rate', range: [0, 1] }
            },
            summary: `ROC-AUC = ${area.toFixed(3)}. The dashed diagonal is the random-classifier baseline.`
        };
    }

    if (type === 'dendrogram') {
        const features = [[1, 1], [1.5, 2], [3, 4], [5, 7], [3.5, 5], [4.5, 5]];
        const { merges } = hierarchicalClustering(features);
        const { clusters } = hierarchicalClustering(features, 2);
        const leafOrder = [];
        const collectLeaves = nodeId => {
            if (nodeId < features.length) {
                leafOrder.push(nodeId);
                return;
            }
            const merge = merges[nodeId - features.length];
            collectLeaves(merge.left);
            collectLeaves(merge.right);
        };
        collectLeaves(features.length + merges.length - 1);
        const leafX = new Map(leafOrder.map((leaf, index) => [leaf, index]));
        const nodeX = new Map(leafX);
        const nodeY = new Map(features.map((_, index) => [index, 0]));
        const branchX = [];
        const branchY = [];
        merges.forEach((merge, index) => {
            const nodeId = features.length + index;
            const leftX = nodeX.get(merge.left);
            const rightX = nodeX.get(merge.right);
            branchX.push(leftX, leftX, rightX, rightX, null);
            branchY.push(nodeY.get(merge.left), merge.distance, merge.distance, nodeY.get(merge.right), null);
            nodeX.set(nodeId, (leftX + rightX) / 2);
            nodeY.set(nodeId, merge.distance);
        });
        const colors = ['#38bdf8', '#fbbf24', '#a78bfa', '#34d399'];
        const clusterTraces = clusters.map((members, index) => {
            const orderedMembers = members.slice().sort((left, right) => leafX.get(left) - leafX.get(right));
            return {
                x: orderedMembers.map(leaf => leafX.get(leaf)),
                y: orderedMembers.map(() => 0),
                type: 'scatter',
                mode: 'markers',
                name: `Cluster ${index + 1}`,
                text: orderedMembers.map(leaf => `Point ${leaf + 1}: ${formatMLValue(features[leaf])}`),
                hovertemplate: '%{text}<extra>%{fullData.name}</extra>',
                marker: { color: colors[index % colors.length], size: 10 }
            };
        });
        const clusterSummary = clusters
            .map((members, index) => `Cluster ${index + 1}: ${members.map(leaf => leaf + 1).join(', ')}`)
            .join('; ');
        return {
            traces: [{
                x: branchX,
                y: branchY,
                type: 'scatter',
                mode: 'lines',
                name: 'Ward linkage',
                line: { color: '#cbd5e1', width: 2 },
                hoverinfo: 'skip'
            }, ...clusterTraces],
            layout: {
                ...chartOptions,
                title: 'Hierarchical Clustering Dendrogram (Ward Linkage)',
                xaxis: {
                    ...chartOptions.xaxis,
                    title: 'Data point',
                    tickmode: 'array',
                    tickvals: leafOrder.map((_, index) => index),
                    ticktext: leafOrder.map(leaf => `Point ${leaf + 1}`),
                    range: [-0.5, features.length - 0.5]
                },
                yaxis: { ...chartOptions.yaxis, title: 'Ward linkage distance', rangemode: 'tozero' }
            },
            summary: `Ward-linkage dendrogram. Cutting the tree into 2 clusters gives ${clusterSummary}.`
        };
    }

    if (type === 'linear-regression') {
        const features = [[1], [2], [3], [4], [5], [6]];
        const targets = [1.4, 2.1, 2.9, 3.8, 5.2, 5.7];
        const [intercept, slope] = linearRegression(features, targets);
        const x = [1, 6];
        return {
            traces: [
                {
                    x: features.map(row => row[0]),
                    y: targets,
                    type: 'scatter',
                    mode: 'markers',
                    name: 'Observed data',
                    marker: { color: '#38bdf8', size: 10 }
                },
                {
                    x,
                    y: x.map(value => intercept + slope * value),
                    type: 'scatter',
                    mode: 'lines',
                    name: `Fit: y = ${intercept.toFixed(2)} + ${slope.toFixed(2)}x`,
                    line: { color: '#fbbf24', width: 3 }
                }
            ],
            layout: {
                ...chartOptions,
                title: 'Linear Regression',
                xaxis: { ...chartOptions.xaxis, title: 'Feature (x)' },
                yaxis: { ...chartOptions.yaxis, title: 'Target (y)' }
            },
            summary: `Least-squares line: y = ${intercept.toFixed(3)} + ${slope.toFixed(3)}x.`
        };
    }

    if (type === 'least-squares') {
        const features = [[1], [2], [3], [4], [5], [6]];
        const targets = [1.4, 2.1, 2.9, 3.8, 5.2, 5.7];
        const [intercept, slope] = linearRegression(features, targets);
        const predicted = features.map(([value]) => intercept + slope * value);
        const residualX = [];
        const residualY = [];
        features.forEach(([value], index) => {
            residualX.push(value, value, null);
            residualY.push(targets[index], predicted[index], null);
        });
        const rss = residualSumOfSquares(
            features.map(([value]) => [1, value]),
            targets,
            [intercept, slope]
        );
        return {
            traces: [
                {
                    x: features.map(([value]) => value),
                    y: targets,
                    type: 'scatter',
                    mode: 'markers',
                    name: 'Observed data',
                    marker: { color: '#38bdf8', size: 10 }
                },
                {
                    x: [1, 6],
                    y: [1, 6].map(value => intercept + slope * value),
                    type: 'scatter',
                    mode: 'lines',
                    name: 'Least-squares fit',
                    line: { color: '#fbbf24', width: 3 }
                },
                {
                    x: residualX,
                    y: residualY,
                    type: 'scatter',
                    mode: 'lines',
                    name: 'Residuals',
                    line: { color: '#fb7185', width: 1.5, dash: 'dot' },
                    hoverinfo: 'skip'
                }
            ],
            layout: {
                ...chartOptions,
                title: 'Least-Squares Fit and Residuals',
                xaxis: { ...chartOptions.xaxis, title: 'Feature (x)' },
                yaxis: { ...chartOptions.yaxis, title: 'Target (y)' }
            },
            summary: `Least-squares line: y = ${intercept.toFixed(3)} + ${slope.toFixed(3)}x. Residual sum of squares (RSS) = ${rss.toFixed(3)}; dotted segments show each residual.`
        };
    }

    if (type === 'box-plot') {
        const groups = [
            { name: 'Group A', values: [12, 14, 15, 15, 16, 18, 19, 21] },
            { name: 'Group B', values: [9, 11, 12, 13, 14, 15, 17, 24] },
            { name: 'Group C', values: [14, 16, 17, 18, 18, 19, 20, 21] }
        ];
        return {
            traces: groups.map((group, index) => ({
                y: group.values,
                type: 'box',
                name: group.name,
                boxpoints: 'all',
                jitter: 0.35,
                pointpos: 0,
                marker: { color: ['#38bdf8', '#fbbf24', '#a78bfa'][index], size: 6 },
                line: { color: ['#38bdf8', '#fbbf24', '#a78bfa'][index] }
            })),
            layout: {
                ...chartOptions,
                title: 'Compare Distributions with Box Plots',
                xaxis: { ...chartOptions.xaxis, title: 'Group' },
                yaxis: { ...chartOptions.yaxis, title: 'Observed value' },
                boxmode: 'group'
            },
            summary: 'Each box shows the median and interquartile range; whiskers and points reveal spread and potential outliers across the three groups.'
        };
    }

    if (type === 'quantile-plot') {
        const values = [-2.4, -1.6, -1.1, -0.7, -0.3, 0, 0.2, 0.5, 0.9, 1.4, 2.6];
        const sortedValues = values.slice().sort((left, right) => left - right);
        const probabilities = Array.from({ length: 21 }, (_, index) => index / 20);
        const quantiles = probabilities.map(probability => empiricalQuantile(sortedValues, probability));
        return {
            traces: [{
                x: probabilities,
                y: quantiles,
                type: 'scatter',
                mode: 'lines+markers',
                name: 'Empirical quantiles',
                line: { color: '#38bdf8', width: 3 },
                marker: { size: 6 }
            }],
            layout: {
                ...chartOptions,
                title: 'Empirical Quantile Plot',
                xaxis: { ...chartOptions.xaxis, title: 'Cumulative probability', range: [0, 1] },
                yaxis: { ...chartOptions.yaxis, title: 'Observed quantile' }
            },
            summary: 'The empirical quantile curve maps each cumulative probability to the corresponding interpolated value in the sample.'
        };
    }

    if (type === 'qq-plot') {
        const values = [-2.4, -1.6, -1.1, -0.7, -0.3, 0, 0.2, 0.5, 0.9, 1.4, 2.6];
        const sortedValues = values.slice().sort((left, right) => left - right);
        const theoreticalQuantiles = sortedValues.map((_, index) =>
            standardNormalQuantile((index + 0.5) / sortedValues.length)
        );
        const referenceMin = Math.min(theoreticalQuantiles[0], sortedValues[0]);
        const referenceMax = Math.max(theoreticalQuantiles[theoreticalQuantiles.length - 1], sortedValues[sortedValues.length - 1]);
        return {
            traces: [
                {
                    x: theoreticalQuantiles,
                    y: sortedValues,
                    type: 'scatter',
                    mode: 'markers',
                    name: 'Sample quantiles',
                    marker: { color: '#a78bfa', size: 9 }
                },
                {
                    x: [referenceMin, referenceMax],
                    y: [referenceMin, referenceMax],
                    type: 'scatter',
                    mode: 'lines',
                    name: 'Normal reference',
                    line: { color: '#64748b', dash: 'dash' }
                }
            ],
            layout: {
                ...chartOptions,
                title: 'Normal Q–Q Plot',
                xaxis: { ...chartOptions.xaxis, title: 'Theoretical normal quantiles' },
                yaxis: { ...chartOptions.yaxis, title: 'Observed sample quantiles' }
            },
            summary: 'Sample quantiles are compared with standard normal quantiles; points near the dashed line indicate an approximately normal distribution.'
        };
    }

    if (type === 'pca') {
        const features = [
            [1, 1.1], [1.5, 1.8], [2, 1.7], [2.5, 2.4], [3, 2.7],
            [3.5, 3.2], [4, 3.7], [4.5, 4], [1.8, 2.6], [3.8, 3]
        ];
        const means = [0, 1].map(column =>
            features.reduce((sum, row) => sum + row[column], 0) / features.length
        );
        const covariance = features.reduce((result, row) => {
            const first = row[0] - means[0];
            const second = row[1] - means[1];
            result[0] += first * first;
            result[1] += first * second;
            result[2] += second * second;
            return result;
        }, [0, 0, 0]).map(value => value / (features.length - 1));
        const [varianceX, covarianceXY, varianceY] = covariance;
        const angle = 0.5 * Math.atan2(2 * covarianceXY, varianceX - varianceY);
        const firstComponent = [Math.cos(angle), Math.sin(angle)];
        const secondComponent = [-Math.sin(angle), Math.cos(angle)];
        const eigenvalueGap = Math.sqrt(
            (varianceX - varianceY) ** 2 + 4 * covarianceXY ** 2
        );
        const firstVariance = (varianceX + varianceY + eigenvalueGap) / 2;
        const secondVariance = (varianceX + varianceY - eigenvalueGap) / 2;
        const totalVariance = firstVariance + secondVariance;
        const firstExplained = firstVariance / totalVariance;
        const secondExplained = secondVariance / totalVariance;
        const projected = features.map(row => {
            const centered = [row[0] - means[0], row[1] - means[1]];
            return [
                centered[0] * firstComponent[0] + centered[1] * firstComponent[1],
                centered[0] * secondComponent[0] + centered[1] * secondComponent[1]
            ];
        });
        return {
            traces: [{
                x: projected.map(point => point[0]),
                y: projected.map(point => point[1]),
                type: 'scatter',
                mode: 'markers+text',
                name: 'Projected observations',
                text: features.map((_, index) => `Point ${index + 1}`),
                textposition: 'top center',
                marker: { color: '#34d399', size: 9 }
            }],
            layout: {
                ...chartOptions,
                title: 'Principal Component Analysis (PCA)',
                xaxis: {
                    ...chartOptions.xaxis,
                    title: `Principal Component 1 (${(firstExplained * 100).toFixed(1)}% variance)`
                },
                yaxis: {
                    ...chartOptions.yaxis,
                    title: `Principal Component 2 (${(secondExplained * 100).toFixed(1)}% variance)`
                }
            },
            summary: `PCA centers the two-feature data and projects it onto orthogonal principal components. PC1 explains ${(firstExplained * 100).toFixed(1)}% of the variance; PC2 explains ${(secondExplained * 100).toFixed(1)}%.`
        };
    }

    if (type === 'kernel-pca' || type === 'kernelpca') {
        const features = [
            [1, 0], [0.87, 0.5], [0.5, 0.87], [0, 1], [-0.5, 0.87], [-0.87, 0.5],
            [-1, 0], [-0.87, -0.5], [-0.5, -0.87], [0, -1], [0.5, -0.87], [0.87, -0.5],
            [3, 0], [2.6, 1.5], [1.5, 2.6], [0, 3], [-1.5, 2.6], [-2.6, 1.5],
            [-3, 0], [-2.6, -1.5], [-1.5, -2.6], [0, -3], [1.5, -2.6], [2.6, -1.5]
        ];
        const projection = kernelPCA(features, 2, 0.5).transformed;
        return {
            traces: [{
                x: projection.map(point => point[0]),
                y: projection.map(point => point[1]),
                type: 'scatter',
                mode: 'markers+text',
                name: 'Kernel PCA projection',
                text: features.map((_, index) => `Point ${index + 1}`),
                textposition: 'top center',
                marker: {
                    color: features.map((_, index) => index < 12 ? '#38bdf8' : '#fb7185'),
                    size: 9
                }
            }],
            layout: {
                ...chartOptions,
                title: 'Kernel Principal Component Analysis',
                xaxis: { ...chartOptions.xaxis, title: 'Kernel Principal Component 1' },
                yaxis: { ...chartOptions.yaxis, title: 'Kernel Principal Component 2' }
            },
            summary: 'RBF kernel PCA maps concentric-ring observations into a nonlinear feature space, then projects them onto its leading components.'
        };
    }

    if (type === 't-sne' || type === 'tsne') {
        const features = [
            [0.2, 0.4], [0.4, 0.1], [0.1, 0.2], [0.3, 0.5], [0.5, 0.3],
            [0.2, 0.1], [0.6, 0.2], [0.1, 0.6], [0.4, 0.6], [0.6, 0.5],
            [4.1, 4.2], [4.4, 4.1], [4.2, 4.5], [4.6, 4.3], [4.3, 4.6],
            [4.7, 4.1], [4.1, 4.7], [4.5, 4.5], [4.8, 4.6], [4.6, 4.8]
        ];
        const projection = tSNE(features, 2, 350, 50);
        return {
            traces: [{
                x: projection.map(point => point[0]),
                y: projection.map(point => point[1]),
                type: 'scatter',
                mode: 'markers+text',
                name: 't-SNE embedding',
                text: features.map((_, index) => `Point ${index + 1}`),
                textposition: 'top center',
                marker: {
                    color: features.map((_, index) => index < 10 ? '#34d399' : '#fbbf24'),
                    size: 9
                }
            }],
            layout: {
                ...chartOptions,
                title: 't-Distributed Stochastic Neighbor Embedding (t-SNE)',
                xaxis: { ...chartOptions.xaxis, title: 't-SNE Dimension 1' },
                yaxis: { ...chartOptions.yaxis, title: 't-SNE Dimension 2' }
            },
            summary: 't-SNE uses Student-t affinities in the embedding to preserve local neighborhoods; distances between separated groups should not be read as global measurements.'
        };
    }

    if (type === 'logistic-regression') {
        const features = [[0], [1], [2], [3], [4], [5], [6]];
        const labels = [0, 0, 0, 0, 1, 1, 1];
        const [intercept, slope] = logisticRegression(features, labels);
        const curveX = Array.from({ length: 81 }, (_, index) => index / 10 - 1);
        const sigmoid = value => 1 / (1 + Math.exp(-Math.max(-700, Math.min(700, value))));
        const positive = features.map((row, index) => labels[index] === 1 ? row[0] : null)
            .filter(value => value !== null);
        const negative = features.map((row, index) => labels[index] === 0 ? row[0] : null)
            .filter(value => value !== null);
        return {
            traces: [
                {
                    x: negative,
                    y: negative.map(() => 0),
                    type: 'scatter',
                    mode: 'markers',
                    name: 'Class 0',
                    marker: { color: '#38bdf8', size: 10, symbol: 'circle' }
                },
                {
                    x: positive,
                    y: positive.map(() => 1),
                    type: 'scatter',
                    mode: 'markers',
                    name: 'Class 1',
                    marker: { color: '#fb7185', size: 10, symbol: 'diamond' }
                },
                {
                    x: curveX,
                    y: curveX.map(value => sigmoid(intercept + slope * value)),
                    type: 'scatter',
                    mode: 'lines',
                    name: 'Fitted probability',
                    line: { color: '#a78bfa', width: 3 }
                }
            ],
            layout: {
                ...chartOptions,
                title: 'Logistic Regression',
                xaxis: { ...chartOptions.xaxis, title: 'Feature (x)' },
                yaxis: { ...chartOptions.yaxis, title: 'Probability of class 1', range: [-0.05, 1.05] }
            },
            summary: `Fitted probability: P(y = 1) = 1 / (1 + e^−(${intercept.toFixed(3)} + ${slope.toFixed(3)}x)).`
        };
    }

    if (type === 'decision-boundary' || type === 'decision-boundaries') {
        const features = [
            [1, 1], [1.5, 1.2], [2, 1.8], [2.2, 2.5],
            [2.8, 1.4], [3.2, 2.2], [3.5, 3.2], [4, 2.8],
            [4.2, 4], [4.8, 3.5], [5.2, 4.8], [5.5, 5.2]
        ];
        const labels = [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1];
        const coefficients = logisticRegression(features, labels);
        const [intercept, weightX, weightY] = coefficients;
        const xValues = [0.5, 6];
        const boundaryY = xValues.map(x =>
            weightY !== 0
                ? -(intercept + weightX * x) / weightY
                : 0
        );
        const negative = features.filter((_, index) => labels[index] === 0);
        const positive = features.filter((_, index) => labels[index] === 1);

        return {
            traces: [
                {
                    x: negative.map(point => point[0]),
                    y: negative.map(point => point[1]),
                    type: 'scatter',
                    mode: 'markers',
                    name: 'Class 0',
                    marker: { color: '#38bdf8', size: 10, symbol: 'circle' }
                },
                {
                    x: positive.map(point => point[0]),
                    y: positive.map(point => point[1]),
                    type: 'scatter',
                    mode: 'markers',
                    name: 'Class 1',
                    marker: { color: '#fb7185', size: 10, symbol: 'diamond' }
                },
                {
                    x: xValues,
                    y: boundaryY,
                    type: 'scatter',
                    mode: 'lines',
                    name: 'Decision boundary',
                    line: { color: '#fbbf24', width: 3 }
                }
            ],
            layout: {
                ...chartOptions,
                title: 'Logistic Decision Boundary',
                xaxis: { ...chartOptions.xaxis, title: 'Feature 1', range: [0.5, 6] },
                yaxis: { ...chartOptions.yaxis, title: 'Feature 2', range: [0.5, 6] }
            },
            summary: `The yellow line is the logistic decision boundary y = -((${intercept.toFixed(3)} + ${weightX.toFixed(3)}x) / ${weightY.toFixed(3)}); points on opposite sides are classified into different classes.`
        };
    }

    if (type === 'partial-dependence') {
        const features = [
            [1, 1], [2, 2], [2, 5], [3, 1], [3, 4], [4, 2],
            [4, 5], [5, 1], [5, 3], [6, 2], [6, 4], [7, 5]
        ];
        const labels = [0, 0, 0, 0, 0, 0, 1, 0, 1, 1, 1, 1];
        const coefficients = logisticRegression(features, labels);
        const featureValues = Array.from({ length: 61 }, (_, index) => 1 + index / 10);
        const curve = partialDependence('logistic', features, coefficients, 0, featureValues);
        const baseline = partialDependence('logistic', features, coefficients, 0, [
            ...features.map(row => row[0])
        ]).averagePredictions.reduce((sum, prediction) => sum + prediction, 0) / features.length;
        return {
            traces: [
                {
                    x: curve.featureValues,
                    y: curve.averagePredictions,
                    type: 'scatter',
                    mode: 'lines',
                    name: 'Partial dependence',
                    line: { color: '#34d399', width: 3 }
                },
                {
                    x: [featureValues[0], featureValues[featureValues.length - 1]],
                    y: [baseline, baseline],
                    type: 'scatter',
                    mode: 'lines',
                    name: 'Mean partial dependence',
                    line: { color: '#64748b', dash: 'dash' }
                }
            ],
            layout: {
                ...chartOptions,
                title: 'Partial Dependence — Feature 1',
                xaxis: { ...chartOptions.xaxis, title: 'Feature 1', range: [1, 7] },
                yaxis: { ...chartOptions.yaxis, title: 'Average predicted probability', range: [0, 1] }
            },
            summary: 'Each point averages the fitted probability over the observed Feature 2 values; the dashed line is the mean partial dependence across observed Feature 1 values.'
        };
    }

    if (type === 'fit-diagnostics') {
        const complexity = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
        const trainingError = [0.42, 0.34, 0.26, 0.19, 0.13, 0.09, 0.06, 0.04, 0.025, 0.015];
        const validationError = [0.45, 0.37, 0.29, 0.22, 0.17, 0.16, 0.19, 0.27, 0.38, 0.52];
        return {
            traces: [
                {
                    x: complexity,
                    y: trainingError,
                    type: 'scatter',
                    mode: 'lines+markers',
                    name: 'Training error',
                    line: { color: '#38bdf8', width: 3 },
                    marker: { size: 7 }
                },
                {
                    x: complexity,
                    y: validationError,
                    type: 'scatter',
                    mode: 'lines+markers',
                    name: 'Validation error',
                    line: { color: '#fb7185', width: 3 },
                    marker: { size: 7 }
                }
            ],
            layout: {
                ...chartOptions,
                title: 'Underfitting and Overfitting',
                xaxis: { ...chartOptions.xaxis, title: 'Model complexity', tickmode: 'linear', dtick: 1 },
                yaxis: { ...chartOptions.yaxis, title: 'Prediction error', tickformat: '.0%', rangemode: 'tozero' },
                annotations: [
                    {
                        x: 1.8,
                        y: 1.08,
                        xref: 'x',
                        yref: 'paper',
                        text: 'Underfitting',
                        showarrow: false,
                        font: { color: '#fbbf24' }
                    },
                    {
                        x: 9.1,
                        y: 1.08,
                        xref: 'x',
                        yref: 'paper',
                        text: 'Overfitting',
                        showarrow: false,
                        font: { color: '#fb7185' }
                    }
                ]
            },
            summary: 'As model complexity grows, training error falls. Validation error first improves, then rises as the model overfits; low complexity underfits, while high complexity overfits.'
        };
    }

    throw new Error(`Unknown machine-learning graph: ${type}.`);
}

function residualSumOfSquares(X, y, coefficients)
{
    if (X.length !== y.length) {
        throw new Error('Input arrays must have the same length.');
    }
    let rss = 0;
    for (let i = 0; i < X.length; i++) {
        let predicted = 0;
        for (let j = 0; j < X[i].length; j++) {
            predicted += X[i][j] * coefficients[j];
        }
        const residual = y[i] - predicted;
        rss += residual * residual;
    }
    return rss;
}

function absoluteLoss(X, y, coefficients)
{
    if (X.length !== y.length) {
        throw new Error('Input arrays must have the same length.');
    }
    let totalLoss = 0;
    for (let i = 0; i < X.length; i++) {
        let predicted = 0;
        for (let j = 0; j < X[i].length; j++) {
            predicted += X[i][j] * coefficients[j];
        }
        const loss = Math.abs(y[i] - predicted);
        totalLoss += loss;
    }
    return totalLoss;
}

function logLoss(X, y, coefficients)
{
    if (X.length !== y.length) {
        throw new Error('Input arrays must have the same length.');
    }
    let totalLoss = 0;
    for (let i = 0; i < X.length; i++) {
        let predicted = 0;
        for (let j = 0; j < X[i].length; j++) {
            predicted += X[i][j] * coefficients[j];
        }
        const loss = Math.max(predicted, 0) - y[i] * predicted + Math.log1p(Math.exp(-Math.abs(predicted)));
        totalLoss += loss;
    }
    return totalLoss;
}

function crossEntropyLoss(X, y, coefficients)
{
    if (X.length !== y.length) {
        throw new Error('Input arrays must have the same length.');
    }
    let totalLoss = 0;
    for (let i = 0; i < X.length; i++) {
        let predicted = 0;
        for (let j = 0; j < X[i].length; j++) {
            predicted += X[i][j] * coefficients[j];
        }
        const loss = Math.max(predicted, 0) - y[i] * predicted + Math.log1p(Math.exp(-Math.abs(predicted)));
        totalLoss += loss;
    }
    return totalLoss;
}

function hingeLoss(X, y, coefficients)
{
    if (X.length !== y.length) {
        throw new Error('Input arrays must have the same length.');
    }
    let totalLoss = 0;
    for (let i = 0; i < X.length; i++) {
        let predicted = 0;
        for (let j = 0; j < X[i].length; j++) {
            predicted += X[i][j] * coefficients[j];
        }
        const loss = Math.max(0, 1 - y[i] * predicted);
        totalLoss += loss;
    }
    return totalLoss;
}

function accuracy(yTrue, yPred)
{
    if (yTrue.length !== yPred.length) {
        throw new Error('Input arrays must have the same length.');
    }
    let correctCount = 0;
    for (let i = 0; i < yTrue.length; i++) {
        if (yTrue[i] === yPred[i]) {
            correctCount++;
        }
    }
    return correctCount / yTrue.length;
}

function precision(yTrue, yPred)
{
    if (yTrue.length !== yPred.length) {
        throw new Error('Input arrays must have the same length.');
    }
    let truePositive = 0;
    let falsePositive = 0;
    for (let i = 0; i < yTrue.length; i++) {
        if (yPred[i] === 1) {
            if (yTrue[i] === 1) {
                truePositive++;
            } else {
                falsePositive++;
            }
        }
    }
    const predictedPositive = truePositive + falsePositive;
    return predictedPositive === 0 ? 0 : truePositive / predictedPositive;
}

function recall(yTrue, yPred)
{
    if (yTrue.length !== yPred.length) {
        throw new Error('Input arrays must have the same length.');
    }
    let truePositive = 0;
    let falseNegative = 0;
    for (let i = 0; i < yTrue.length; i++) {
        if (yTrue[i] === 1) {
            if (yPred[i] === 1) {
                truePositive++;
            } else {
                falseNegative++;
            }
        }
    }
    const actualPositive = truePositive + falseNegative;
    return actualPositive === 0 ? 0 : truePositive / actualPositive;
}

function f1Score(yTrue, yPred)
{
    const p = precision(yTrue, yPred);
    const r = recall(yTrue, yPred);
    return p + r === 0 ? 0 : 2 * (p * r) / (p + r);
}

function accuracyExpected(yTrue, yPred, weights)
{
    if (yTrue.length !== yPred.length || yTrue.length !== weights.length) {
        throw new Error('Input arrays must have the same length.');
    }
    let weightedCorrectCount = 0;
    let totalWeight = 0;
    for (let i = 0; i < yTrue.length; i++) {
        totalWeight += weights[i];
        if (yTrue[i] === yPred[i]) {
            weightedCorrectCount += weights[i];
        }
    }
    return weightedCorrectCount / totalWeight;
}

function truePositiveRate(yTrue, yPred)
{
    if (yTrue.length !== yPred.length) {
        throw new Error('Input arrays must have the same length.');
    }
    let truePositive = 0;
    let falseNegative = 0;
    for (let i = 0; i < yTrue.length; i++) {
        if (yTrue[i] === 1) {
            if (yPred[i] === 1) {
                truePositive++;
            } else {
                falseNegative++;
            }
        }
    }
    const actualPositive = truePositive + falseNegative;
    return actualPositive === 0 ? 0 : truePositive / actualPositive;
}

function bootStrapAccuracy(yTrue, yPred, numSamples = 1000)
{
    if (yTrue.length !== yPred.length) {
        throw new Error('Input arrays must have the same length.');
    }
    const n = yTrue.length;
    const accuracies = [];
    for (let i = 0; i < numSamples; i++) {
        startingIndex = Math.floor(Math.random() * n);
        const sampleIndices = Array.from({ length: n }, (_, idx) => (startingIndex + idx) % n);
        const sampleYTrue = sampleIndices.map(idx => yTrue[idx]);
        const sampleYPred = sampleIndices.map(idx => yPred[idx]);
        accuracies.push(accuracy(sampleYTrue, sampleYPred));
    }
    const meanAccuracy = accuracies.reduce((sum, acc) => sum + acc, 0) / numSamples;
    const variance = accuracies.reduce((sum, acc) => sum + (acc - meanAccuracy) ** 2, 0) / numSamples;
    const stdDev = Math.sqrt(variance);
    return { meanAccuracy, stdDev };
}


function trueNegativeRate(yTrue, yPred)
{
    if (yTrue.length !== yPred.length) {
        throw new Error('Input arrays must have the same length.');
    }
    let trueNegative = 0;
    let falsePositive = 0;
    for (let i = 0; i < yTrue.length; i++) {
        if (yTrue[i] === 0) {
            if (yPred[i] === 0) {
                trueNegative++;
            } else {
                falsePositive++;
            }
        }
    }
    const actualNegative = trueNegative + falsePositive;
    return actualNegative === 0 ? 0 : trueNegative / actualNegative;
}

function cohenKappa(yTrue, yPred)
{
    if (yTrue.length !== yPred.length) {
        throw new Error('Input arrays must have the same length.');
    }
    const n = yTrue.length;
    const labelSet = new Set([...yTrue, ...yPred]);
    const labelArray = Array.from(labelSet);
    const labelCount = labelArray.length;
    const confusionMatrix = Array.from({ length: labelCount }, () => Array(labelCount).fill(0));
    const labelIndexMap = new Map(labelArray.map((label, index) => [label, index]));
    for (let i = 0; i < n; i++) {
        const trueIndex = labelIndexMap.get(yTrue[i]);
        const predIndex = labelIndexMap.get(yPred[i]);
        confusionMatrix[trueIndex][predIndex]++;
    }
    let observedAgreement = 0;
    for (let i = 0; i < labelCount; i++) {
        observedAgreement += confusionMatrix[i][i];
    }
    observedAgreement /= n;
    const trueLabelCounts = Array(labelCount).fill(0);
    const predLabelCounts = Array(labelCount).fill(0);
    for (let i = 0; i < labelCount; i++) {
        for (let j = 0; j < labelCount; j++) {
            trueLabelCounts[i] += confusionMatrix[i][j];
            predLabelCounts[j] += confusionMatrix[i][j];
        }
    }
    let expectedAgreement = 0;
    for (let i = 0; i < labelCount; i++) {
        expectedAgreement += (trueLabelCounts[i] / n) * (predLabelCounts[i] / n);
    }
    if (expectedAgreement === 1) return 1;
    return (observedAgreement - expectedAgreement) / (1 - expectedAgreement);
}

function meanAbsoluteError(yTrue, yPred)
{
    if (yTrue.length !== yPred.length) {
        throw new Error('Input arrays must have the same length.');
    }
    let totalError = 0;
    for (let i = 0; i < yTrue.length; i++) {
        totalError += Math.abs(yTrue[i] - yPred[i]);
    }
    return totalError / yTrue.length;
}

function meanSquaredError(yTrue, yPred)
{
    if (yTrue.length !== yPred.length) {
        throw new Error('Input arrays must have the same length.');
    }
    let totalError = 0;
    for (let i = 0; i < yTrue.length; i++) {
        const error = yTrue[i] - yPred[i];
        totalError += error * error;
    }
    return totalError / yTrue.length;
}

function rootMeanSquaredError(yTrue, yPred)
{
    return Math.sqrt(meanSquaredError(yTrue, yPred));
}

function rSquared(yTrue, yPred)
{
    if (yTrue.length !== yPred.length) {
        throw new Error('Input arrays must have the same length.');
    }
    const meanY = yTrue.reduce((acc, val) => acc + val, 0) / yTrue.length;
    let totalVariance = 0;
    let residualVariance = 0;
    for (let i = 0; i < yTrue.length; i++) {
        totalVariance += (yTrue[i] - meanY) * (yTrue[i] - meanY);
        residualVariance += (yTrue[i] - yPred[i]) * (yTrue[i] - yPred[i]);
    }
    if (totalVariance === 0) {
        if (residualVariance === 0) return 1;
        throw new Error('R-squared is undefined when actual values have zero variance.');
    }
    return 1 - (residualVariance / totalVariance);
}

function huberLoss(X, y, coefficients, delta)
{
    if (X.length !== y.length) {
        throw new Error('Input arrays must have the same length.');
    }
    let totalLoss = 0;
    for (let i = 0; i < X.length; i++) {
        let predicted = 0;
        for (let j = 0; j < X[i].length; j++) {
            predicted += X[i][j] * coefficients[j];
        }
        const error = y[i] - predicted;
        if (Math.abs(error) <= delta) {
            totalLoss += 0.5 * error * error;
        } else {
            totalLoss += delta * (Math.abs(error) - 0.5 * delta);
        }
    }
    return totalLoss;
}

function minmaxscaling(X)
{
    const n = X.length;
    const m = X[0].length;
    const minValues = Array(m).fill(Infinity);
    const maxValues = Array(m).fill(-Infinity);
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < m; j++) {
            if (X[i][j] < minValues[j]) {
                minValues[j] = X[i][j];
            }
            if (X[i][j] > maxValues[j]) {
                maxValues[j] = X[i][j];
            }
        }
    }
    const scaledX = Array.from({ length: n }, () => Array(m).fill(0));
    for (let i = 0; i < n; i++) {
        for (let j = 0; j < m; j++) {
            if (maxValues[j] - minValues[j] === 0) {
                scaledX[i][j] = 0; // Avoid division by zero
            } else {
                scaledX[i][j] = (X[i][j] - minValues[j]) / (maxValues[j] - minValues[j]);
            }
        }
    }
    return scaledX;
} 

function giniCoefficient(values)
{
    const n = values.length;
    if (n === 0) {
        return 0;
    }
    const sortedValues = values.slice().sort((a, b) => a - b);
    if (sortedValues.some(value => value < 0)) {
        throw new Error('Gini coefficient values must be non-negative.');
    }
    const totalSum = sortedValues.reduce((acc, val) => acc + val, 0);
    if (totalSum === 0) return 0;
    let gini = 0;
    for (let i = 0; i < n; i++) {
        gini += (i + 1) * sortedValues[i];
    }
    gini = (2 * gini) / (n * totalSum) - (n + 1) / n;
    return gini;
} 

function entropy(values)
{
    const n = values.length;
    if (n === 0) {
        return 0;
    }
    const valueCounts = new Map();
    for (const value of values) {
        valueCounts.set(value, (valueCounts.get(value) || 0) + 1);
    }
    let entropyValue = 0;
    for (const count of valueCounts.values()) {
        const probability = count / n;
        entropyValue -= probability * Math.log2(probability);
    }
    return entropyValue;
}

function classificationError(yTrue, yPred)
{
    if (yTrue.length !== yPred.length) {
        throw new Error('Input arrays must have the same length.');
    }
    let errorCount = 0;
    for (let i = 0; i < yTrue.length; i++) {
        if (yTrue[i] !== yPred[i]) {
            errorCount++;
        }
    }
    return errorCount / yTrue.length;
}

function falsePositiveRate(yTrue, yPred)
{
    if (yTrue.length !== yPred.length) {
        throw new Error('Input arrays must have the same length.');
    }
    let falsePositive = 0;
    let trueNegative = 0;
    for (let i = 0; i < yTrue.length; i++) {
        if (yTrue[i] === 0) {
            if (yPred[i] === 1) {
                falsePositive++;
            } else {
                trueNegative++;
            }
        }
    }

    const actualNegative = trueNegative + falsePositive;
    return actualNegative === 0 ? 0 : falsePositive / actualNegative;
}

function falseNegativeRate(yTrue, yPred)
{
    if (yTrue.length !== yPred.length) {
        throw new Error('Input arrays must have the same length.');
    }
    let falseNegative = 0;
    let truePositive = 0;
    for (let i = 0; i < yTrue.length; i++) {
        if (yTrue[i] === 1) {
            if (yPred[i] === 0) {
                falseNegative++;
            } else {
                truePositive++;
            }
        }
    }
    const actualPositive = truePositive + falseNegative;
    return actualPositive === 0 ? 0 : falseNegative / actualPositive;
}

function gainRatio(X, y)
{
    if (X.length !== y.length || X.length === 0 || !X.every(row => Array.isArray(row) && row.length === X[0].length)) {
        throw new Error('Features must be a non-empty rectangular matrix matching the labels.');
    }
    if (!Array.isArray(y) || y.length !== X.length) {
        throw new Error('Feature rows and labels must have the same length.');
    }
    const totalEntropy = entropy(y);
    const n = X.length;
    const m = X[0].length;
    const ratios = [];
    for (let j = 0; j < m; j++) {
        const featureValues = X.map(row => row[j]);
        const labelGroups = new Map();
        for (let i = 0; i < n; i++) {
            const key = featureValues[i];
            if (!labelGroups.has(key)) labelGroups.set(key, []);
            labelGroups.get(key).push(y[i]);
        }
        let weightedEntropy = 0;
        let splitInfo = 0;
        for (const [value, labels] of labelGroups) {
            const probability = labels.length / n;
            weightedEntropy += probability * entropy(labels);
            splitInfo -= probability * Math.log2(probability);
        }
        const informationGain = totalEntropy - weightedEntropy;
        ratios.push(splitInfo === 0 ? 0 : informationGain / splitInfo);
    }
    return ratios.length === 1 ? ratios[0] : ratios;
}

function splitInformation(X)
{
    if (X.length === 0 || !X.every(row => Array.isArray(row) && row.length === X[0].length)) {
        throw new Error('Features must be a non-empty rectangular matrix.');
    }
    const n = X.length;
    const m = X[0].length;
    const splitInfo = Array(m).fill(0);
    for (let j = 0; j < m; j++) {
        const featureValues = X.map(row => row[j]);
        const valueCounts = new Map();
        for (const value of featureValues) {
            valueCounts.set(value, (valueCounts.get(value) || 0) + 1);
        }
        for (const count of valueCounts.values()) {
            const probability = count / n;
            splitInfo[j] -= probability * Math.log2(probability);
        }
    }
    return splitInfo;
}

function specificity(yTrue, yPred)
{
    if (yTrue.length !== yPred.length) {
        throw new Error('Input arrays must have the same length.');
    }
    let trueNegative = 0;
    let falsePositive = 0;
    for (let i = 0; i < yTrue.length; i++) {
        if (yTrue[i] === 0) {
            if (yPred[i] === 0) {
                trueNegative++;
            } else {
                falsePositive++;
            }
        }
    }
    const actualNegative = trueNegative + falsePositive;
    return actualNegative === 0 ? 0 : trueNegative / actualNegative;
}

function tTest(sample1, sample2) 
{
    assertFiniteArray(sample1, 'First sample');
    assertFiniteArray(sample2, 'Second sample');
    if (sample1.length < 2 || sample2.length < 2) {
        throw new Error('Both samples must contain at least two values.');
    }

    const mean1 = sample1.reduce((sum, value) => sum + value, 0) / sample1.length;
    const mean2 = sample2.reduce((sum, value) => sum + value, 0) / sample2.length;
    const variance1 = sample1.reduce((sum, value) => sum + (value - mean1) ** 2, 0) / (sample1.length - 1);
    const variance2 = sample2.reduce((sum, value) => sum + (value - mean2) ** 2, 0) / (sample2.length - 1);
    const standardError = Math.sqrt(variance1 / sample1.length + variance2 / sample2.length);

    if (standardError === 0) return mean1 === mean2 ? 0 : (mean1 > mean2 ? Infinity : -Infinity);
    return (mean1 - mean2) / standardError;
}

function bellmanEquation(reward, discountFactor, nextActionValues) {
    if (typeof reward !== 'number' || !Number.isFinite(reward)) {
        throw new Error('Reward must be a finite number.');
    }
    if (typeof discountFactor !== 'number' || !Number.isFinite(discountFactor) ||
        discountFactor < 0 || discountFactor > 1) {
        throw new Error('Discount factor must be a finite number between 0 and 1.');
    }
    assertFiniteArray(nextActionValues, 'Next action values');
    return reward + discountFactor * Math.max(...nextActionValues);
}

function fStatistic(groups) {
    if (!Array.isArray(groups) || groups.length < 2 ||
        !groups.every(group => Array.isArray(group) && group.length > 0 && group.every(Number.isFinite))) {
        throw new Error('F-statistic requires at least two non-empty groups of finite numbers.');
    }
    const observationCount = groups.reduce((count, group) => count + group.length, 0);
    const groupCount = groups.length;
    if (observationCount <= groupCount) {
        throw new Error('F-statistic requires positive within-group degrees of freedom.');
    }

    const groupMeans = groups.map(group => group.reduce((sum, value) => sum + value, 0) / group.length);
    const grandMean = groups.reduce((sum, group) => sum + group.reduce((groupSum, value) => groupSum + value, 0), 0) /
        observationCount;
    const betweenGroupSumSquares = groups.reduce((sum, group, index) =>
        sum + group.length * (groupMeans[index] - grandMean) ** 2, 0);
    const withinGroupSumSquares = groups.reduce((sum, group, index) =>
        sum + group.reduce((groupSum, value) => groupSum + (value - groupMeans[index]) ** 2, 0), 0);
    if (withinGroupSumSquares === 0) {
        if (betweenGroupSumSquares === 0) {
            throw new Error('F-statistic is undefined when both between-group and within-group variance are zero.');
        }
        return Infinity;
    }
    return (betweenGroupSumSquares / (groupCount - 1)) /
        (withinGroupSumSquares / (observationCount - groupCount));
}

function pearsonCorrelation(x,y)
{
    if (x.length !== y.length) {
        throw new Error('Input arrays must have the same length.');
    }
    const n = x.length;
    const meanX = x.reduce((sum, value) => sum + value, 0) / n;
    const meanY = y.reduce((sum, value) => sum + value, 0) / n;
    let numerator = 0;
    let sumSqX = 0;
    let sumSqY = 0;
    for (let i = 0; i < n; i++) {
        const diffX = x[i] - meanX;
        const diffY = y[i] - meanY;
        numerator += diffX * diffY;
        sumSqX += diffX * diffX;
        sumSqY += diffY * diffY;
    }
}

function weightedErrorRate(yTrue, yPred, weights)
{
    if (yTrue.length !== yPred.length || yTrue.length !== weights.length) {
        throw new Error('Input arrays must have the same length.');
    }
    let weightedError = 0;
    let totalWeight = 0;
    for (let i = 0; i < yTrue.length; i++) {
        totalWeight += weights[i];
        if (yTrue[i] !== yPred[i]) {
            weightedError += weights[i];
        }
    }
    return totalWeight === 0 ? 0 : weightedError / totalWeight;
}

function unweightedErrorRate(yTrue, yPred)
{
    if (yTrue.length !== yPred.length || yTrue.length !== weights.length) {
        throw new Error('Input arrays must have the same length.');
    }
    let errorCount = 0;
    for (let i = 0; i < yTrue.length; i++) {
        if (yTrue[i] !== yPred[i]) {
            errorCount++;
        }
    }
    return errorCount / yTrue.length;
}

function weightedCoefficient(x, y, weights)
{
    if (x.length !== y.length || x.length !== weights.length) {
        throw new Error('Input arrays must have the same length.');
    }
    const n = x.length;
    const weightedMeanX = x.reduce((sum, value, index) => sum + value * weights[index], 0) / weights.reduce((sum, w) => sum + w, 0);
    const weightedMeanY = y.reduce((sum, value, index) => sum + value * weights[index], 0) / weights.reduce((sum, w) => sum + w, 0);
    let numerator = 0;
    let denominatorX = 0;
    let denominatorY = 0;
    for (let i = 0; i < n; i++) {
        const diffX = x[i] - weightedMeanX;
        const diffY = y[i] - weightedMeanY;
        numerator += weights[i] * diffX * diffY;
        denominatorX += weights[i] * diffX * diffX;
        denominatorY += weights[i] * diffY * diffY;
    }
    const denominator = Math.sqrt(denominatorX * denominatorY);
    return denominator === 0 ? 0 : numerator / denominator;
}



const machineLearningFunctions = {
    euclideanDistance,
    manhattanDistance,
    minkowskiDistance,
    primalProblem,
    dualProblem,
    slackVar,
    kernel,
    polynomialKernel,
    radialBasisKernel,
    sigmoidKernel,
    kernelTrick,
    decisionFunction,
    gradientDescent,
    stochasticGradientDescent,
    discriminantWeighted,
    linearRegression,
    logisticRegression,
    precisionRecallCurve,
    rocCurve,
    rocAuc,
    residualSumOfSquares,
    absoluteLoss,
    logLoss,
    crossEntropyLoss,
    hingeLoss,
    accuracy,
    precision,
    recall,
    f1Score,
    accuracyExpected,
    cohenKappa,
    meanAbsoluteError,
    meanSquaredError,
    rootMeanSquaredError,
    rSquared,
    huberLoss,
    minmaxscaling,
    giniCoefficient,
    entropy,
    classificationError,
    truePositiveRate,
    trueNegativeRate,
    falsePositiveRate,
    falseNegativeRate,
    bootStrapAccuracy,
    pearsonCorrelation,
    weightedErrorRate,
    unweightedErrorRate,
    weightedCoefficient,
    gainRatio,
    splitInformation,
    specificity,
    tTest,
    bellmanEquation,
    fStatistic,
    hierarchicalClustering
};

const formatMLValue = (value) => {
    if (typeof value === 'number') {
        if (Number.isNaN(value)) return 'undefined';
        return Number.isFinite(value) ? String(Number(value.toPrecision(8))) : String(value);
    }
    if (Array.isArray(value)) return `[${value.map(formatMLValue).join(', ')}]`;
    if (value && typeof value === 'object') {
        return `{ ${Object.entries(value).map(([key, item]) => `${key}: ${formatMLValue(item)}`).join(', ')} }`;
    }
    return String(value);
};

const formatMLInput = (values) => values.map(formatMLValue).join(', ');
export const MACHINE_LEARNING_MODE_NAMES = new Set(
    Object.keys(machineLearningFunctions).map(name => name.toLowerCase())
);

function assertFiniteArray(values, name) {
    if (!Array.isArray(values) || values.length === 0 || !values.every(Number.isFinite)) {
        throw new Error(`${name} must be a non-empty array of finite numbers.`);
    }
}

function assertFeatureMatrix(features, targets) {
    if (!Array.isArray(features) || features.length === 0 ||
        !features.every(row => Array.isArray(row) && row.length > 0 && row.every(Number.isFinite))) {
        throw new Error('Features must be a non-empty matrix of finite numbers.');
    }
    if (features.some(row => row.length !== features[0].length)) {
        throw new Error('Feature rows must all have the same number of columns.');
    }
    if (!Array.isArray(targets) || targets.length !== features.length || !targets.every(Number.isFinite)) {
        throw new Error('Targets must be finite numbers with one target per feature row.');
    }
}

function resolveGradientExpressions(expressions, dimension) {
    const components = typeof expressions === 'string' ? [expressions] : expressions;
    if (!Array.isArray(components) || components.length !== dimension ||
        !components.every(expression => typeof expression === 'string' && expression.trim())) {
        throw new Error(`Provide one quoted gradient expression for each of the ${dimension} parameters.`);
    }
    return components;
}

function evaluateGradient(expressions, point, mathInstance) {
    if (!mathInstance || typeof mathInstance.evaluate !== 'function') {
        throw new Error('Gradient descent requires the calculator math engine.');
    }
    const variableNames = ['x', 'y', 'z', 't', 'u', 'v'];
    const scope = {};
    point.forEach((value, index) => {
        scope[variableNames[index] || `x${index}`] = value;
        scope[`x${index}`] = value;
    });
    const gradient = expressions.map(expression => mathInstance.evaluate(expression, scope));
    if (!gradient.every(Number.isFinite)) throw new Error('Gradient expressions must evaluate to finite numbers.');
    return gradient;
}

function solveDescent(modeName, values, mathInstance) {
    const stochastic = modeName === 'stochasticGradientDescent';
    const expectedArgs = stochastic ? 5 : 4;
    if (values.length !== expectedArgs) {
        throw new Error(stochastic
            ? 'Use stochasticGradientDescent(sampleGradients, initialPoint, learningRate, iterations, batchSize).'
            : 'Use gradientDescent(gradientExpressions, initialPoint, learningRate, iterations).');
    }

    const [gradientInput, initialPoint, learningRate, iterations, batchSize] = values;
    assertFiniteArray(initialPoint, 'Initial point');
    if (typeof learningRate !== 'number' || !Number.isFinite(learningRate) || learningRate <= 0) {
        throw new Error('Learning rate must be a finite positive number.');
    }
    if (!Number.isInteger(iterations) || iterations < 1 || iterations > 1000) {
        throw new Error('Iterations must be an integer from 1 to 1000.');
    }

    const gradientSamples = stochastic ? gradientInput : [gradientInput];
    if (!Array.isArray(gradientSamples) || gradientSamples.length === 0) {
        throw new Error('Provide at least one sample gradient expression.');
    }
    const expressions = gradientSamples.map(sample =>
        resolveGradientExpressions(sample, initialPoint.length)
    );
    if (stochastic && (!Number.isInteger(batchSize) || batchSize < 1 || batchSize > 500)) {
        throw new Error('Batch size must be an integer from 1 to 500.');
    }

    const sampleGradient = (point) => {
        const selected = stochastic
            ? expressions[Math.floor(Math.random() * expressions.length)]
            : expressions[0];
        return evaluateGradient(selected, point, mathInstance);
    };

    let currentPoint = initialPoint.slice();
    const history = [];
    for (let iteration = 0; iteration < iterations; iteration++) {
        if (stochastic) {
            const previousPoint = currentPoint;
            currentPoint = stochasticGradientDescent(sampleGradient, currentPoint, learningRate, 1, batchSize);
            const gradient = previousPoint.map((value, index) => (value - currentPoint[index]) / learningRate);
            history.push({ iteration: iteration + 1, point: currentPoint.slice(), gradient });
        } else {
            const gradient = evaluateGradient(expressions[0], currentPoint, mathInstance);
            currentPoint = gradientDescent(() => gradient, currentPoint, learningRate, 1);
            history.push({ iteration: iteration + 1, point: currentPoint.slice(), gradient });
        }
    }

    const displayedIterations = history.length <= 6
        ? history
        : [...history.slice(0, 3), history[history.length - 1]];
    const steps = displayedIterations.map(({ iteration, point, gradient }) =>
        `Step ${iteration}: gradient = ${formatMLValue(gradient)}; update parameters to ${formatMLValue(point)}.`
    );
    if (displayedIterations.length < history.length) {
        steps.splice(3, 0, `... ${history.length - 4} intermediate updates omitted ...`);
    }
    return [
        `Machine learning — ${modeName}`,
        `Step 1: Start at parameters ${formatMLValue(initialPoint)} with learning rate ${formatMLValue(learningRate)}.`,
        `Step 2: ${stochastic
            ? `Sample ${formatMLValue(batchSize)} gradient${batchSize === 1 ? '' : 's'} per update from ${expressions.length} training-gradient expression(s).`
            : `Evaluate the gradient expression(s) ${formatMLValue(expressions[0])}.`}`,
        ...steps,
        `Result: parameters = ${formatMLValue(currentPoint)} after ${iterations} iteration(s).`
    ].join('\n');
}

export function solveMachineLearning(mode, values, mathInstance) {
    const canonicalName = Object.keys(machineLearningFunctions)
        .find(name => name.toLowerCase() === mode.toLowerCase());
    if (!canonicalName) throw new Error(`Unknown machine-learning formula: ${mode}.`);
    const modeName = canonicalName.toLowerCase();
    if (modeName === 'gradientdescent' || modeName === 'stochasticgradientdescent') {
        return solveDescent(canonicalName, values, mathInstance);
    }

    let result;
    let formula;
    let interpretation;
    let calculationDetails;
    const requireArgs = count => {
        if (values.length !== count) throw new Error(`Use ${canonicalName} with ${count} argument(s).`);
    };
    const requireEqualArrays = (left, right, leftName, rightName) => {
        assertFiniteArray(left, leftName);
        assertFiniteArray(right, rightName);
        if (left.length !== right.length) throw new Error(`${leftName} and ${rightName} must have the same length.`);
    };
    const requireEqualLabelArrays = (left, right) => {
        if (!Array.isArray(left) || left.length === 0 || !Array.isArray(right) || right.length !== left.length) {
            throw new Error('Actual and predicted labels must be non-empty arrays of the same length.');
        }
    };

    if (modeName === 'hierarchicalclustering') {
        if (values.length < 1 || values.length > 2) {
            throw new Error('Use hierarchicalClustering(features, clusterCount).');
        }
        const [features, clusterCount = 1] = values;
        assertFeatureMatrix(features, Array.isArray(features) ? Array(features.length).fill(0) : []);
        result = hierarchicalClustering(features, clusterCount);
        formula = 'Repeatedly merge the pair with the smallest Ward linkage distance';
        interpretation = `Clusters (0-based point indices): ${formatMLValue(result.clusters)}.`;
        calculationDetails = `Dendrogram merges (child node IDs, Ward distance, size): ${formatMLValue(result.merges)}.`;
    } else if (modeName === 'euclideandistance' || modeName === 'manhattandistance' || modeName === 'minkowskidistance') {
        requireArgs(modeName === 'minkowskidistance' ? 3 : 2);
        const [left, right, p] = values;
        assertFiniteArray(left, 'First point');
        assertFiniteArray(right, 'Second point');
        if (left.length !== right.length) throw new Error('Points must have the same dimension.');
        result = machineLearningFunctions[canonicalName](...values);
        formula = modeName === 'euclideandistance'
            ? 'd₂ = √Σ(aᵢ − bᵢ)²'
            : modeName === 'manhattandistance'
                ? 'd₁ = Σ|aᵢ − bᵢ|'
                : 'dₚ = (Σ|aᵢ − bᵢ|ᵖ)^(1/p)';
        const differences = left.map((value, index) => Math.abs(value - right[index]));
        const terms = differences.map(value => modeName === 'euclideandistance'
            ? value ** 2
            : modeName === 'manhattandistance'
                ? value
                : value ** p);
        const sum = terms.reduce((total, term) => total + term, 0);
        interpretation = `Coordinate differences: ${formatMLValue(differences)}.`;
        calculationDetails = `Contributions: ${formatMLValue(terms)}; sum = ${formatMLValue(sum)}${modeName === 'euclideandistance' ? `; square root = ${formatMLValue(result)}` : modeName === 'minkowskidistance' ? `; 1/p power = ${formatMLValue(result)}` : ''}.`;
    } else if (modeName === 'kernel' || modeName === 'polynomialkernel' ||
        modeName === 'radialbasiskernel' || modeName === 'sigmoidkernel') {
        const expectedArgs = modeName === 'kernel' ? 4
            : modeName === 'sigmoidkernel' ? 4
                : 3;
        requireArgs(expectedArgs);
        const [left, right, parameter, bias] = values;
        result = machineLearningFunctions[canonicalName](...values);
        formula = modeName === 'kernel'
            ? 'Select linear, polynomial, RBF, or sigmoid kernel behavior.'
            : modeName === 'polynomialkernel'
                ? 'Polynomial kernel = (xᵀy + 1)^d'
                : modeName === 'radialbasiskernel'
                    ? 'RBF kernel = exp(−γ‖x − y‖²)'
                    : 'Sigmoid kernel = tanh(αxᵀy + c)';
        interpretation = `Kernel value: ${formatMLValue(result)}.`;
        calculationDetails = `Vectors: ${formatMLValue(left)} and ${formatMLValue(right)}; ${modeName === 'sigmoidkernel'
            ? `alpha = ${formatMLValue(parameter)}, c = ${formatMLValue(bias)}`
            : `parameter = ${formatMLValue(parameter)}`}.`;
    } else if (modeName === 'linearregression') {
        requireArgs(2);
        const [features, targets] = values;
        assertFeatureMatrix(features, targets);
        result = linearRegression(features, targets);
        formula = 'β = (XᵀX)⁻¹Xᵀy, with an intercept column in X';
        interpretation = `Model: ŷ = ${formatMLValue(result[0])}${result.slice(1).map((coefficient, index) =>
            ` + (${formatMLValue(coefficient)})x${index + 1}`
        ).join('')}.`;
    } else if (modeName === 'logisticregression') {
        requireArgs(2);
        const [features, labels] = values;
        assertFeatureMatrix(features, labels);
        result = logisticRegression(features, labels);
        formula = 'P(y = 1 | x) = 1 / (1 + e⁻ᶻ), where z = β₀ + β₁x₁ + …';
        interpretation = `Logistic model coefficients (intercept first): ${formatMLValue(result)}.`;
    } else if (['precisionrecallcurve', 'roccurve', 'rocauc'].includes(modeName)) {
        requireArgs(2);
        const [labels, scores] = values;
        requireEqualLabelArrays(labels, scores);
        result = machineLearningFunctions[canonicalName](labels, scores);
        formula = modeName === 'precisionrecallcurve'
            ? 'Precision = TP / (TP + FP); recall = TP / (TP + FN), evaluated at each score threshold'
            : modeName === 'roccurve'
                ? 'TPR = TP / (TP + FN); FPR = FP / (FP + TN), evaluated at each score threshold'
                : 'ROC-AUC = trapezoidal area under the true-positive-rate versus false-positive-rate curve';
        interpretation = modeName === 'rocauc'
            ? `Area under the ROC curve: ${formatMLValue(result)}.`
            : `Curve points by threshold: ${formatMLValue(result)}.`;
    } else if (['residualsumsquares', 'absoluteloss', 'logloss', 'crossentropyloss', 'hingeloss', 'huberloss'].includes(modeName)) {
        requireArgs(modeName === 'huberloss' ? 4 : 3);
        const [features, targets, coefficients, delta] = values;
        assertFeatureMatrix(features, targets);
        assertFiniteArray(coefficients, 'Coefficients');
        if (coefficients.length !== features[0].length) {
            throw new Error('Provide one coefficient per feature column (include an intercept column in the features if needed).');
        }
        if (modeName === 'huberloss' && (typeof delta !== 'number' || !Number.isFinite(delta) || delta <= 0)) {
            throw new Error('Huber delta must be a finite positive number.');
        }
        if (['logloss', 'crossentropyloss'].includes(modeName) &&
            targets.some(target => target !== 0 && target !== 1)) {
            throw new Error('Log-loss targets must be 0 or 1.');
        }
        if (modeName === 'hingeloss' && targets.some(target => target !== -1 && target !== 1)) {
            throw new Error('Hinge-loss targets must be -1 or 1.');
        }
        result = machineLearningFunctions[canonicalName](...values);
        const prediction = features.map(row => row.reduce((sum, item, index) => sum + item * coefficients[index], 0));
        const residuals = targets.map((target, index) => target - prediction[index]);
        const contributions = residuals.map((error, index) => {
            if (modeName === 'absoluteloss') return Math.abs(error);
            if (modeName === 'hingeloss') return Math.max(0, 1 - targets[index] * prediction[index]);
            if (modeName === 'huberloss') {
                return Math.abs(error) <= delta
                    ? 0.5 * error * error
                    : delta * (Math.abs(error) - 0.5 * delta);
            }
            if (modeName === 'logloss' || modeName === 'crossentropyloss') {
                const logit = prediction[index];
                return Math.max(logit, 0) - targets[index] * logit + Math.log1p(Math.exp(-Math.abs(logit)));
            }
            return error * error;
        });
        interpretation = `Predictions: ${formatMLValue(prediction)}; residuals: ${formatMLValue(residuals)}.`;
        calculationDetails = `Per-row loss contributions: ${formatMLValue(contributions)}; sum = ${formatMLValue(contributions.reduce((sum, value) => sum + value, 0))}${modeName === 'meansquarederror' ? `; divide by n = ${formatMLValue(result)}` : ''}.`;
        formula = {
            residualsumsquares: 'RSS = Σ(yᵢ − ŷᵢ)²',
            absoluteloss: 'L₁ loss = Σ|yᵢ − ŷᵢ|',
            logloss: 'Log loss = −Σ[yᵢ ln(pᵢ) + (1−yᵢ)ln(1−pᵢ)]',
            crossentropyloss: 'Binary cross-entropy = −Σ[yᵢ ln(pᵢ) + (1−yᵢ)ln(1−pᵢ)]',
            hingeloss: 'Hinge loss = Σ max(0, 1 − yᵢŷᵢ)',
            huberloss: 'Huber loss uses ½e² when |e| ≤ δ, otherwise δ(|e| − ½δ)'
        }[modeName];
    } else if (['accuracy', 'precision', 'recall', 'f1score', 'accuracyexpected', 'cohenkappa', 'classificationerror'].includes(modeName)) {
        const expectedArgs = modeName === 'accuracyexpected' ? 3 : 2;
        requireArgs(expectedArgs);
        const [actual, predicted, weights] = values;
        requireEqualLabelArrays(actual, predicted);
        if (['precision', 'recall', 'f1score'].includes(modeName) &&
            [...actual, ...predicted].some(label => label !== 0 && label !== 1)) {
            throw new Error('Precision, recall, and F1 require binary labels encoded as 0 or 1.');
        }
        if (modeName === 'accuracyexpected') {
            assertFiniteArray(weights, 'Weights');
            if (weights.length !== actual.length || weights.some(weight => weight < 0) || weights.reduce((sum, weight) => sum + weight, 0) === 0) {
                throw new Error('Weights must be non-negative, match the labels, and have a positive sum.');
            }
        }
        result = machineLearningFunctions[canonicalName](...values);
        formula = {
            accuracy: 'Accuracy = correct predictions / all predictions',
            precision: 'Precision = TP / (TP + FP)',
            recall: 'Recall = TP / (TP + FN)',
            f1score: 'F₁ = 2 · precision · recall / (precision + recall)',
            accuracyexpected: 'Weighted accuracy = Σ(weightᵢ · correctᵢ) / Σweightᵢ',
            cohenkappa: 'κ = (observed agreement − expected agreement) / (1 − expected agreement)',
            classificationerror: 'Classification error = incorrect predictions / all predictions'
        }[modeName];
        interpretation = `Correct predictions: ${actual.filter((label, index) => label === predicted[index]).length} of ${actual.length}.`;
        const truePositive = actual.filter((label, index) => label === 1 && predicted[index] === 1).length;
        const falsePositive = actual.filter((label, index) => label !== 1 && predicted[index] === 1).length;
        const falseNegative = actual.filter((label, index) => label === 1 && predicted[index] !== 1).length;
        calculationDetails = `Confusion counts: TP = ${truePositive}, FP = ${falsePositive}, FN = ${falseNegative}.`;
    } else if (['meanabsoluteerror', 'meansquarederror', 'rootmeansquarederror', 'rsquared'].includes(modeName)) {
        requireArgs(2);
        const [actual, predicted] = values;
        requireEqualArrays(actual, predicted, 'Actual values', 'Predicted values');
        result = machineLearningFunctions[canonicalName](...values);
        formula = {
            meanabsoluteerror: 'MAE = Σ|yᵢ − ŷᵢ| / n',
            meansquarederror: 'MSE = Σ(yᵢ − ŷᵢ)² / n',
            rootmeansquarederror: 'RMSE = √MSE',
            rsquared: 'R² = 1 − Σ(yᵢ − ŷᵢ)² / Σ(yᵢ − ȳ)²'
        }[modeName];
        interpretation = `Actual values: ${formatMLValue(actual)}; predictions: ${formatMLValue(predicted)}.`;
        const errors = actual.map((value, index) => value - predicted[index]);
        calculationDetails = `Residuals: ${formatMLValue(errors)}; ${modeName === 'meanabsoluteerror'
            ? `absolute errors = ${formatMLValue(errors.map(Math.abs))}`
            : `squared errors = ${formatMLValue(errors.map(error => error ** 2))}`}.`;
    } else if (modeName === 'ttest') {
        requireArgs(2);
        const [sample1, sample2] = values;
        assertFiniteArray(sample1, 'First sample');
        assertFiniteArray(sample2, 'Second sample');
        if (sample1.length < 2 || sample2.length < 2) {
            throw new Error('Both samples must contain at least two values.');
        }
        result = tTest(sample1, sample2);
        const mean1 = sample1.reduce((sum, value) => sum + value, 0) / sample1.length;
        const mean2 = sample2.reduce((sum, value) => sum + value, 0) / sample2.length;
        formula = 't = (x̄₁ − x̄₂) / √(s₁²/n₁ + s₂²/n₂), using Welch’s two-sample test';
        interpretation = `Sample means: ${formatMLValue(mean1)} and ${formatMLValue(mean2)}.`;
        calculationDetails = `Welch t-statistic = ${formatMLValue(result)}.`;
    } else if (modeName === 'bellmanequation') {
        requireArgs(3);
        const [reward, discountFactor, nextActionValues] = values;
        result = bellmanEquation(reward, discountFactor, nextActionValues);
        formula = 'Q*(s, a) = R(s, a) + γ maxₐ′ Q*(s′, a′)';
        interpretation = `Immediate reward = ${formatMLValue(reward)}; best next-action value = ${formatMLValue(Math.max(...nextActionValues))}.`;
        calculationDetails = `Discounted future value = ${formatMLValue(discountFactor * Math.max(...nextActionValues))}.`;
    } else if (modeName === 'fstatistic') {
        requireArgs(1);
        const [groups] = values;
        result = fStatistic(groups);
        const observationCount = groups.reduce((count, group) => count + group.length, 0);
        const groupMeans = groups.map(group => group.reduce((sum, value) => sum + value, 0) / group.length);
        const grandMean = groups.reduce((sum, group) => sum + group.reduce((groupSum, value) => groupSum + value, 0), 0) /
            observationCount;
        const betweenGroupSumSquares = groups.reduce((sum, group, index) =>
            sum + group.length * (groupMeans[index] - grandMean) ** 2, 0);
        const withinGroupSumSquares = groups.reduce((sum, group, index) =>
            sum + group.reduce((groupSum, value) => groupSum + (value - groupMeans[index]) ** 2, 0), 0);
        formula = 'F = MSbetween / MSwithin';
        interpretation = `Group means: ${formatMLValue(groupMeans)}; grand mean: ${formatMLValue(grandMean)}.`;
        calculationDetails = `SSbetween = ${formatMLValue(betweenGroupSumSquares)} (df = ${groups.length - 1}); SSwithin = ${formatMLValue(withinGroupSumSquares)} (df = ${observationCount - groups.length)}.`;
    } else if (modeName === 'discriminantweighted') {
        requireArgs(3);
        const [features, labels, weights] = values;
        if (!Array.isArray(labels) || !Array.isArray(weights) || labels.length !== features.length || weights.length !== features.length) {
            throw new Error('Features, labels, and weights must have the same number of rows.');
        }
        result = discriminantWeighted(features, labels, weights);
        formula = 'Weighted mean = Σ(weightᵢ · valueᵢ) / Σweightᵢ';
        interpretation = `Weighted feature mean: ${formatMLValue(result.meanX)}; weighted label mean: ${formatMLValue(result.meanYWeighted)}.`;
        calculationDetails = `Total weight = ${formatMLValue(weights.reduce((sum, weight) => sum + weight, 0))}.`;
    } else if (modeName === 'minmaxscaling') {
        requireArgs(1);
        const features = values[0];
        if (!Array.isArray(features) || features.length === 0 || !features.every(row => Array.isArray(row) && row.length > 0 && row.every(Number.isFinite))) {
            throw new Error('Features must be a non-empty matrix of finite numbers.');
        }
        result = minmaxscaling(features);
        formula = 'x′ = (x − min) / (max − min), computed independently for each feature';
        interpretation = `Scaled data: ${formatMLValue(result)}. Constant-valued columns map to 0.`;
        calculationDetails = `Column minima: ${formatMLValue(features[0].map((_, column) => Math.min(...features.map(row => row[column]))))}; maxima: ${formatMLValue(features[0].map((_, column) => Math.max(...features.map(row => row[column]))))}.`;
    } else if (modeName === 'gainratio' || modeName === 'splitinformation') {
        requireArgs(modeName === 'gainratio' ? 2 : 1);
        const [features, labels] = values;
        if (modeName === 'gainratio') {
            if (!Array.isArray(labels)) throw new Error('Labels must be an array.');
            result = gainRatio(features, labels);
            formula = 'Gain ratio = information gain / split information';
        } else {
            result = splitInformation(features);
            formula = 'Split information = −Σpᵢlog₂(pᵢ) for each feature';
        }
        interpretation = Array.isArray(result)
            ? `Scores by feature: ${formatMLValue(result)}.`
            : `Score: ${formatMLValue(result)}.`;
        if (modeName === 'gainratio') {
            calculationDetails = `Class-label entropy = ${formatMLValue(entropy(labels))}; split information by feature = ${formatMLValue(splitInformation(features))}.`;
        } else {
            calculationDetails = `Feature split information values: ${formatMLValue(result)}.`;
        }
    } else if (['ginicoefficient', 'entropy'].includes(modeName)) {
        requireArgs(1);
        const data = values[0];
        if (!Array.isArray(data) || data.length === 0) throw new Error('Values must be a non-empty array.');
        result = machineLearningFunctions[canonicalName](data);
        formula = modeName === 'entropy'
            ? 'Entropy = −Σpᵢlog₂(pᵢ)'
            : 'Gini coefficient = (2Σi·xᵢ)/(nΣxᵢ) − (n+1)/n for sorted non-negative values';
        interpretation = `Input values: ${formatMLValue(data)}.`;
        if (modeName === 'entropy') {
            const counts = new Map();
            data.forEach(value => counts.set(value, (counts.get(value) || 0) + 1));
            calculationDetails = `Class probabilities: ${formatMLValue([...counts].map(([label, count]) => ({ label, probability: count / data.length })))}.`;
        } else {
            calculationDetails = `Sorted values: ${formatMLValue([...data].sort((left, right) => left - right))}; total = ${formatMLValue(data.reduce((sum, value) => sum + value, 0))}.`;
        }
    } else {
        result = machineLearningFunctions[canonicalName](...values);
        formula = `${canonicalName} applies the machine-learning formula to the supplied arguments`;
        interpretation = `Input values: ${formatMLValue(values)}.`;
    }

    return [
        `Machine learning — ${canonicalName}`,
        `Step 1: Identify the inputs: ${formatMLInput(values)}.`,
        `Step 2: Apply the formula: ${formula}.`,
        `Step 3: ${interpretation}`,
        ...(calculationDetails ? [`Step 4: ${calculationDetails}`] : []),
        `Result: ${formatMLValue(result)}`
    ].join('\n');
}

export {
    euclideanDistance,
    manhattanDistance,
    minkowskiDistance,
    primalProblem,
    dualProblem,
    slackVar,
    kernel,
    polynomialKernel,
    radialBasisKernel,
    sigmoidKernel,
    kernelTrick,
    decisionFunction,
    gradientDescent,
    stochasticGradientDescent,
    discriminantWeighted,
    linearRegression,
    logisticRegression,
    precisionRecallCurve,
    rocCurve,
    rocAuc,
    partialDependence,
    createMachineLearningGraph,
    residualSumOfSquares,
    absoluteLoss,
    logLoss,
    crossEntropyLoss,
    hingeLoss,
    accuracy,
    precision,
    recall,
    f1Score,
    accuracyExpected,
    cohenKappa,
    meanAbsoluteError,
    meanSquaredError,
    rootMeanSquaredError,
    rSquared,
    huberLoss,
    minmaxscaling,
    giniCoefficient,
    entropy,
    classificationError,
    gainRatio,
    splitInformation,
    specificity,
    tTest,
    bellmanEquation,
    fStatistic,
    hierarchicalClustering
};