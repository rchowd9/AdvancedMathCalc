import { describe, expect, it } from 'vitest';
import { all, create } from 'mathjs';
import {
  MACHINE_LEARNING_MODE_NAMES,
  bellmanEquation,
  createMachineLearningGraph,
  fStatistic,
  gainRatio,
  hierarchicalClustering,
  linearRegression,
  logisticRegression,
  partialDependence,
  polynomialKernel,
  precisionRecallCurve,
  radialBasisKernel,
  rocAuc,
  rocCurve,
  sigmoidKernel,
  solveMachineLearning
} from '../../ml.js';

const math = create(all, { matrix: 'Array' });

describe('machine-learning calculator formulas', () => {
  it('registers machine-learning modes and explains distance calculations', () => {
    expect(MACHINE_LEARNING_MODE_NAMES.has('euclideandistance')).toBe(true);
    const explanation = solveMachineLearning('euclideanDistance', [[1, 2], [4, 6]]);
    expect(explanation).toContain('Step 1: Identify the inputs');
    expect(explanation).toContain('d₂ = √Σ(aᵢ − bᵢ)²');
    expect(explanation).toContain('Result: 5');
  });

  it('fits a linear model with an intercept', () => {
    expect(linearRegression([[1], [2], [3]], [2, 4, 6])).toEqual([0, 2]);
    const explanation = solveMachineLearning('linearRegression', [[[1], [2], [3]], [2, 4, 6]]);
    expect(explanation).toContain('Model: ŷ = 0 + (2)x1.');
    expect(explanation).toContain('Result: [0, 2]');
  });

  it('fits logistic regression and returns increasing probabilities for increasing features', () => {
    const coefficients = logisticRegression(
      [[0], [1], [2], [3], [4], [5], [6]],
      [0, 0, 0, 0, 1, 1, 1]
    );
    expect(coefficients[1]).toBeGreaterThan(0);
    expect(solveMachineLearning('logisticRegression', [
      [[0], [1], [2], [3], [4], [5], [6]],
      [0, 0, 0, 0, 1, 1, 1]
    ])).toContain('Logistic model coefficients');
    expect(() => logisticRegression([[1], [2]], [1, 1])).toThrow('both 0 and 1');
  });

  it('computes threshold-based precision-recall and ROC curves with tied scores grouped', () => {
    const labels = [0, 1, 0, 1];
    const scores = [0.1, 0.4, 0.35, 0.8];
    expect(rocCurve(labels, scores)).toEqual({
      fpr: [0, 0, 0, 0.5, 1],
      tpr: [0, 0.5, 1, 1, 1],
      thresholds: [Infinity, 0.8, 0.4, 0.35, 0.1]
    });
    expect(rocAuc(labels, scores)).toBe(0.75);
    expect(precisionRecallCurve(labels, scores)).toEqual({
      recall: [0, 0.5, 1, 1, 1],
      precision: [1, 1, 1, 2 / 3, 0.5],
      thresholds: [Infinity, 0.8, 0.4, 0.35, 0.1]
    });
    expect(() => rocAuc([0, 1], [0.2, Number.NaN])).toThrow('finite scores');
  });

  it('builds Plotly-ready data for the machine-learning graph presets', () => {
    for (const type of ['precision-recall', 'roc', 'linear-regression', 'least-squares', 'box-plot', 'quantile-plot', 'qq-plot', 'pca', 'kernel-pca', 't-sne', 'logistic-regression', 'decision-boundary', 'partial-dependence', 'fit-diagnostics']) {
      const graph = createMachineLearningGraph(type);
      expect(graph.traces.length).toBeGreaterThan(0);
      expect(graph.layout.xaxis.title).toBeTruthy();
      expect(graph.layout.yaxis.title).toBeTruthy();
      expect(graph.summary).toBeTruthy();
    }
  });

  it('plots a logistic decision boundary with two observed classes', () => {
    const graph = createMachineLearningGraph('decision-boundary');
    expect(graph.traces.map(trace => trace.name)).toEqual(['Class 0', 'Class 1', 'Decision boundary']);
    expect(graph.traces[0].x).toHaveLength(6);
    expect(graph.traces[1].x).toHaveLength(6);
    expect(graph.traces[2].x).toEqual([0.5, 6]);
    expect(graph.layout.title).toBe('Logistic Decision Boundary');
    expect(graph.summary).toContain('decision boundary');
    expect(createMachineLearningGraph('roc').summary).toContain('ROC-AUC =');
    expect(createMachineLearningGraph('partial-dependence').summary).toContain('averages the fitted probability');
    expect(() => createMachineLearningGraph('unknown')).toThrow('Unknown machine-learning graph');
  });

  it('shows training error falling and validation error rising at high model complexity', () => {
    const graph = createMachineLearningGraph('fit-diagnostics');
    const [training, validation] = graph.traces;
    expect(training.name).toBe('Training error');
    expect(training.y[training.y.length - 1]).toBeLessThan(training.y[0]);
    expect(validation.name).toBe('Validation error');
    expect(validation.y[5]).toBeLessThan(validation.y[0]);
    expect(validation.y[validation.y.length - 1]).toBeGreaterThan(validation.y[5]);
    expect(graph.layout.annotations.map(annotation => annotation.text)).toEqual(['Underfitting', 'Overfitting']);
  });

  it('creates a box plot with separate observed-value distributions', () => {
    const graph = createMachineLearningGraph('box-plot');
    expect(graph.traces.map(trace => trace.name)).toEqual(['Group A', 'Group B', 'Group C']);
    expect(graph.traces.every(trace => trace.type === 'box' && trace.boxpoints === 'all')).toBe(true);
    expect(graph.layout.yaxis.title).toBe('Observed value');
  });

  it('plots empirical quantiles over the full probability range', () => {
    const graph = createMachineLearningGraph('quantile-plot');
    const [quantiles] = graph.traces;
    expect(quantiles.x).toHaveLength(21);
    expect(quantiles.x[0]).toBe(0);
    expect(quantiles.x[quantiles.x.length - 1]).toBe(1);
    expect(quantiles.y[0]).toBe(-2.4);
    expect(quantiles.y[quantiles.y.length - 1]).toBe(2.6);
    expect(quantiles.y).toEqual(quantiles.y.slice().sort((left, right) => left - right));
    expect(graph.layout.xaxis.title).toBe('Cumulative probability');
  });

  it('compares sample quantiles with standard normal quantiles in a Q–Q plot', () => {
    const graph = createMachineLearningGraph('qq-plot');
    const [sample, reference] = graph.traces;
    expect(sample.x).toHaveLength(11);
    expect(sample.y).toHaveLength(11);
    expect(sample.x[0]).toBeLessThan(0);
    expect(sample.x[sample.x.length - 1]).toBeGreaterThan(0);
    expect(sample.y).toEqual(sample.y.slice().sort((left, right) => left - right));
    expect(reference.x).toEqual(reference.y);
    expect(graph.layout.xaxis.title).toBe('Theoretical normal quantiles');
    expect(graph.layout.yaxis.title).toBe('Observed sample quantiles');
  });

  it('projects observations onto PCA components with explained-variance labels', () => {
    const graph = createMachineLearningGraph('pca');
    const [projected] = graph.traces;
    expect(projected.x).toHaveLength(10);
    expect(projected.y).toHaveLength(10);
    expect(graph.layout.xaxis.title).toContain('Principal Component 1');
    expect(graph.layout.yaxis.title).toContain('Principal Component 2');
    expect(graph.summary).toContain('projects it onto orthogonal principal components');
  });

  it('plots kernel PCA and t-SNE embeddings with separated sample groups', () => {
    const kernelGraph = createMachineLearningGraph('kernel-pca');
    const tsneGraph = createMachineLearningGraph('t-sne');

    for (const graph of [kernelGraph, tsneGraph]) {
      expect(graph.traces[0].x).toHaveLength(graph.traces[0].text.length);
      expect(graph.traces[0].y).toHaveLength(graph.traces[0].text.length);
      expect(graph.traces[0].x.every(Number.isFinite)).toBe(true);
      expect(graph.traces[0].y.every(Number.isFinite)).toBe(true);
    }
    expect(kernelGraph.layout.title).toContain('Kernel');
    expect(kernelGraph.summary).toContain('nonlinear feature space');
    expect(tsneGraph.layout.title).toContain('t-SNE');
    expect(tsneGraph.summary).toContain('local neighborhoods');
  });

  it('plots least-squares residuals and reports their sum of squares', () => {
    const graph = createMachineLearningGraph('least-squares');
    expect(graph.traces.map(trace => trace.name)).toEqual([
      'Observed data',
      'Least-squares fit',
      'Residuals'
    ]);
    expect(graph.traces[2].x.filter(value => value === null)).toHaveLength(6);
    expect(graph.summary).toContain('Residual sum of squares (RSS) =');
  });

  it('averages model predictions over the other feature for partial dependence', () => {
    const features = [[0, 0], [1, 2], [2, 4]];
    const coefficients = [-1, 0.5, 0.25];
    const curve = partialDependence('logistic', features, coefficients, 0, [0, 2]);
    const sigmoid = value => 1 / (1 + Math.exp(-value));
    expect(curve.featureValues).toEqual([0, 2]);
    expect(curve.averagePredictions[0]).toBeCloseTo((sigmoid(-1) + sigmoid(-0.5) + sigmoid(0)) / 3);
    expect(curve.averagePredictions[1]).toBeCloseTo((sigmoid(0) + sigmoid(0.5) + sigmoid(1)) / 3);
    expect(() => partialDependence('tree', features, coefficients, 0, [1])).toThrow('supports linear or logistic');
  });

  it('calculates gain ratio separately for each feature', () => {
    expect(gainRatio([[0, 1], [0, 2], [1, 1], [1, 2]], [0, 0, 1, 1])).toEqual([1, 0]);
    expect(() => gainRatio([[0], [1]], [0])).toThrow('matching the labels');
  });

  it('calculates polynomial, RBF, and sigmoid kernels', () => {
    expect(polynomialKernel([1, 2], [3, 4], 2)).toBe(144);
    expect(radialBasisKernel([0], [1], 1)).toBeCloseTo(Math.exp(-1));
    expect(sigmoidKernel([1], [1], 1, 0)).toBeCloseTo(Math.tanh(1));
  });

  it('calculates and explains the Bellman optimality equation', () => {
    expect(MACHINE_LEARNING_MODE_NAMES.has('bellmanequation')).toBe(true);
    expect(bellmanEquation(5, 0.9, [2, 3])).toBeCloseTo(7.7);
    const explanation = solveMachineLearning('bellmanEquation', [5, 0.9, [2, 3]]);
    expect(explanation).toContain('Q*(s, a) = R(s, a) + γ maxₐ′ Q*(s′, a′)');
    expect(explanation).toContain('Result: 7.7');
    expect(() => bellmanEquation(5, 1.1, [2, 3])).toThrow('between 0 and 1');
    expect(() => bellmanEquation(5, 0.9, [])).toThrow('Next action values');
  });

  it('calculates and explains a one-way ANOVA F-statistic', () => {
    expect(MACHINE_LEARNING_MODE_NAMES.has('fstatistic')).toBe(true);
    expect(fStatistic([[1, 2], [3, 4]])).toBe(2);
    const explanation = solveMachineLearning('fStatistic', [[[1, 2], [3, 4]]]);
    expect(explanation).toContain('F = MSbetween / MSwithin');
    expect(explanation).toContain('SSbetween = 2 (df = 1); SSwithin = 2 (df = 2)');
    expect(explanation).toContain('Result: 2');
    expect(() => fStatistic([[1, 2]])).toThrow('at least two non-empty groups');
    expect(() => fStatistic([[1], [2]])).toThrow('within-group degrees of freedom');
  });

  it('builds Ward-linkage clusters and a complete dendrogram', () => {
    const features = [[0], [0.2], [8], [10]];
    const result = hierarchicalClustering(features, 2);
    expect(result.clusters).toEqual([[0, 1], [2, 3]]);
    expect(result.merges).toHaveLength(2);
    expect(result.merges[0]).toMatchObject({ left: 0, right: 1, distance: 0.2, size: 2 });
    expect(result.merges[1].distance).toBeGreaterThan(result.merges[0].distance);
    expect(solveMachineLearning('hierarchicalClustering', [features, 2])).toContain('Dendrogram merges');
    expect(() => hierarchicalClustering(features, 0)).toThrow('Cluster count must be an integer');
    expect(() => hierarchicalClustering([[1], [Number.NaN]])).toThrow('finite numbers');
  });

  it('creates a Plotly dendrogram with leaves assigned to two clusters', () => {
    const graph = createMachineLearningGraph('dendrogram');
    expect(graph.traces).toHaveLength(3);
    expect(graph.traces[0].x.filter(value => value === null)).toHaveLength(5);
    expect(graph.traces.slice(1).map(trace => trace.name)).toEqual(['Cluster 1', 'Cluster 2']);
    expect(graph.layout.title).toContain('Dendrogram');
    expect(graph.summary).toContain('Ward-linkage dendrogram');
  });

  it('returns a worked error-metric explanation', () => {
    const explanation = solveMachineLearning('meanSquaredError', [[2, 4, 5], [2, 4, 6]]);
    expect(explanation).toContain('MSE = Σ(yᵢ − ŷᵢ)² / n');
    expect(explanation).toContain('Result: 0.33333333');
  });

  it('shows parameter updates for gradient descent', () => {
    const explanation = solveMachineLearning('gradientDescent', [['2*x'], [3], 0.1, 2], math);
    expect(explanation).toContain('Step 1: gradient = [6]; update parameters to [2.4].');
    expect(explanation).toContain('Result: parameters = [1.92] after 2 iteration(s).');
  });

  it('supports minibatch stochastic gradient descent', () => {
    const explanation = solveMachineLearning(
      'stochasticGradientDescent',
      [[['2*x']], [3], 0.1, 2, 2],
      math
    );
    expect(explanation).toContain('Sample 2 gradients per update');
    expect(explanation).toContain('Result: parameters = [1.92] after 2 iteration(s).');
  });

  it('uses stable logistic loss for large logits', () => {
    const explanation = solveMachineLearning('logLoss', [[[1]], [0], [1000]]);
    expect(explanation).toContain('Result: 1000');
  });

  it('rejects invalid formula dimensions instead of returning a result', () => {
    expect(() => solveMachineLearning('euclideanDistance', [[1, 2], [1]])).toThrow('same dimension');
    expect(() => solveMachineLearning('meanSquaredError', [[1, 2], [1]])).toThrow('same length');
  });
});
