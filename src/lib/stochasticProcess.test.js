import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  STOCHASTIC_MODE_NAMES,
  blackScholes,
  continuousTimeMarkovChain,
  g1g1queue,
  irreducibleSet,
  itoIntegral,
  lampertiTransformation,
  setStochasticRandomSource,
  solveStochasticExpression,
  solveStochasticProcess,
  stoppingTime
} from '../../stochasticProcess.js';

// Small deterministic PRNG (mulberry32) so random-walk/SDE explanations are reproducible.
const seeded = (seed) => () => {
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const EXAMPLES = [
  'markovChain(["Sun", "Rain"], [[0.9, 0.1], [0.5, 0.5]], "Sun")',
  'ehrenfestChain(10, 4)',
  'wrightFisherModel(100, 0.3)',
  'twostageMarkov([[0.9, 0.1], [0.5, 0.5]], [[0.8, 0.2], [0.3, 0.7]])',
  'transitionProbability([[0.9, 0.1], [0.5, 0.5]], 0, 1, 3)',
  'strongMarkovProperty([0, 1, 1, 2, 0, 1], 2)',
  'irreducibleSet([[0.5, 0.5, 0], [0.2, 0.3, 0.5], [0, 0.4, 0.6]])',
  'stationaryDistribution([[0.9, 0.1], [0.5, 0.5]])',
  'renewalChain([0.5, 0.25, 0.25])',
  'stationaryMeasure([[0.9, 0.1], [0.5, 0.5]])',
  'asymptoticFrequency([0, 1, 1, 0, 1, 1])',
  'doublyStochastic([[0.3, 0.7], [0.7, 0.3]])',
  'markovPeriod([[0, 1], [1, 0]], 0)',
  'aperiodicChain([[0.5, 0.5], [0.5, 0.5]])',
  'detailedBalance([[0.9, 0.1], [0.5, 0.5]], [5/6, 1/6])',
  'metropolisHastings(0, x + 0.5, exp(-x^2 / 2))',
  'isingModel([1, 1, -1, 1], 1)',
  'convergenceTheorem([[0.9, 0.1], [0.5, 0.5]])',
  'infiniteStateSpace([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])',
  'mg1queue(2, 3)',
  'markovRecurrence(1)',
  'transience(0.6)',
  'stochasticProcess([3, 5, 4], [0, 1, 2])',
  'finiteDimensionalDistribution([3, 5, 4], [0, 1, 2], [0, 2])',
  'gaussianStochasticProcess(0, min(s, t), [1, 2, 3])',
  'stationaryProcess([1, 2, 1, 2, 1, 2])',
  'secondOrderStationaryProcess([1, 3, 2, 4, 3])',
  'densityFunction(1, 2)',
  'exponentialDistribution(1, 2)',
  'poissonProcess(2, 3, 4)',
  'independentIncrements([0, 1], [2, 3])',
  'totalVariationDistance([0.5, 0.5], [0.9, 0.1])',
  'nonHomogenousPoissonProcess(2*t, 0, 3)',
  'compoundPoissonProcess(2, [1.5, 2, 0.5])',
  'thinningPoissonProcess(10, 0.3)',
  'mginfinityqueue(4, 2)',
  'superpositionPoissonProcesses([1, 2, 3])',
  'poissonConditionalDistribution(5, 2, 10, 4)',
  'strictlyStationaryProcess([1, 2, 1, 2])',
  'diffusionProcess(1, 0.5*x, 0.2*x, 0.01)',
  'ergodicProcess([1, 2, 3, 4])',
  'adjointSemigroup([[1, 2], [3, 4]])',
  'multidimensionalDiffusionProcess([1, 2], [-x1, -x2], [[0.1, 0], [0, 0.2]], 0.01)',
  'lawOfLargeNumbers([1, 0, 1, 1, 0, 1, 0, 1], 0.5)',
  'renewalProcess([1, 2, 1.5])',
  'strongLawOfLargeNumbers([2, 4, 6])',
  'queuingTheory(3, 4)',
  'g1g1queue(2, 1.5)',
  'littlesFormula(3, 2)',
  'pollaczekKhinchineFormula(0.5, 1, 2)',
  'stochasticDifferentialEquation(1, -x, 0.3, 0.01)',
  'landauStuart(0.5 + 0.5i, 1, 2, 0.01)',
  'riemannStieltjes([1, 2, 3], [0, 1, 4])',
  'itoIntegral([0, 1, 2], [0.1, -0.2, 0.3])',
  'stratonovichIntegral([0, 1, 2, 3], [0.1, -0.2, 0.3])',
  'langevinEquation(1, 0.5, 0.2, 0.3, 0.01)',
  'frobeniusForm([1, -3, 2])',
  'feynmanKac(max(x - 100, 0), [95, 105, 110, 98])',
  'fokkerPlanck(-x, 1, 2)',
  'ornsteinUhlenbeck(1, 2, 0, 0.5, 0.01)',
  'coxIngersollRoss(0.05, 0.5, 0.04, 0.1, 0.01)',
  'coupledLotkaVolterra(40, 9, {alpha: 0.1, beta: 0.02, gamma: 0.3, delta: 0.01}, 0.1)',
  'verhulstLogistic(10, 0.5, 100, 0.1)',
  'proteinKinetics(5, 2, 0.1, 0.1)',
  'noisyDuffing(1, 0, {alpha: -1, beta: 1, delta: 0.2}, 0.1, 0.01)',
  'josephsonJunction(0.5, 1, 0.5, 0.01)',
  'lampertiTransformation(2, 0.5*x, 1)',
  'girsanovTheorem(0.1, 0.03, 0.2)',
  'continuousTimeMarkovChain([0, 1], [[-2, 2], [3, -3]], 0, 0.01)',
  'discreteTimeMarkovChain([0, 1], [[0.9, 0.1], [0.5, 0.5]], 1)',
  'chapmanKolmogorovEquation([[0.9, 0.1], [0.5, 0.5]], [[0.9, 0.1], [0.5, 0.5]])',
  'jumpRate([[-2, 2], [3, -3]], 0)',
  'mmSqueue(4, 3, 2)',
  'yuleProcess(10, 0.2, 5)',
  'birthDeathProcess(100, 0.3, 0.2, 0.1)',
  'formalConstruction([[-2, 2], [3, -3]])',
  'uniformization([[-2, 2], [3, -3]])',
  'kolmogorovForwardEquation([1, 0], [[-2, 2], [3, -3]])',
  'kolmogorovBackwardEquation([[-2, 2], [3, -3]], [1, 0])',
  'markovianQueue(2, 3)',
  'twoStationQueue(2, 3, 4)',
  'queueingNetwork([2, 3], [4, 5])',
  'embeddedMarkovChain([[-2, 1, 1], [3, -3, 0], [1, 1, -2]])',
  'hermitePolynomial(3, 2)',
  'hilbertSpace([1, 2], [3, 4])',
  'poincareInequality(2, 1, 3)',
  'smoluchowskiEquation(0.5, 2, 1)',
  'gibbsDistribution([0, 1, 2], 1)',
  'dirichletForm([1, 0], [[-2, 2], [3, -3]])',
  'bakryEmeryCriterion(2)',
  'spectralGap([1, 0.4, -0.2])',
  'martingale([0, 1, 0, 1, 0])',
  'indicatorFunction([1, 2, 7, 9], x > 5)',
  'conditionalExpectation([2, 4, 6])',
  'jensenInequality([1, 2, 3], x^2)',
  'randomWalk(10, 0.6)',
  'supermartingale([5, 4, 4, 3])',
  'submartingale([1, 2, 2, 3])',
  'gamblersRuin(3, 10, 0.45)',
  'symmetricRandomWalk(8)',
  'exponentialMartingale(1, 0.5, 2)',
  'orthogonalMartingale([1, -1, 1], [1, 1, 0])',
  'predictableProcess([1, 2, 3, 4])',
  'stoppingTime([1, 2, 3, 7, 8], x > 5)',
  'waldEquation(2, 5)',
  'leftContinuousRandomWalk(6)',
  'cramerEstimateOfRuin(10, 0.2)',
  'polyaUrn(1, 1, 10)',
  'subcritical(0.8)',
  'supercritical(1.5)',
  'arbitrageOpportunity(100, 102)',
  'twoPeriodBinaryTree(100, 1.1, 0.9)',
  'hedging(-0.5, 100, 52)',
  'riskNeutralProbability(1.1, 0.9, 0.02)',
  'putCallParity(10.45, 5.57, 100, 100, 0.05, 1)',
  'blackScholes(100, 100, 0.05, 0.2, 1)',
  'independentIncrement(1, 3, 4)',
  'stationaryIncrement(1, 3, 2)'
];

describe('stochastic process calculator', () => {
  beforeEach(() => setStochasticRandomSource(seeded(42)));
  afterEach(() => setStochasticRandomSource(Math.random));

  it('registers calculator names, using aliases where physics/proofs already own the name', () => {
    expect(STOCHASTIC_MODE_NAMES.has('blackscholes')).toBe(true);
    expect(STOCHASTIC_MODE_NAMES.has('markovperiod')).toBe(true);
    expect(STOCHASTIC_MODE_NAMES.has('markovrecurrence')).toBe(true);
    expect(STOCHASTIC_MODE_NAMES.has('period')).toBe(false);
    expect(STOCHASTIC_MODE_NAMES.has('recurrence')).toBe(false);
  });

  it('gives a step-by-step explanation for every registered formula', () => {
    const covered = new Set(EXAMPLES.map((example) => example.match(/^(\w+)/)[1].toLowerCase()));
    const aliasesOnly = new Set(['feymankacformula', 'feynmankacformula']);
    expect([...STOCHASTIC_MODE_NAMES].filter((name) => !covered.has(name) && !aliasesOnly.has(name))).toEqual([]);

    for (const example of EXAMPLES) {
      const output = solveStochasticExpression(example);
      expect(output, example).toMatch(/^Stochastic processes — /);
      expect(output, example).toContain('Step 1:');
      expect(output, example).toContain('Result:');
      expect(output, example).not.toMatch(/NaN|undefined|\[object/);
    }
  });

  it('explains Black-Scholes pricing', () => {
    const { call, put } = blackScholes(100, 100, 0.05, 0.2, 1);
    expect(call).toBeCloseTo(10.4506, 4);
    expect(put).toBeCloseTo(5.5735, 4);
    const output = solveStochasticExpression('blackScholes(100, 100, 0.05, 0.2, 1)');
    expect(output).toContain('d₂ = d₁ − σ√T = 0.15.');
    expect(output).toContain('Result: Call = 10.4506, Put = 5.57353');
  });

  it('solves the stationary distribution and n-step transition probabilities', () => {
    expect(solveStochasticExpression('stationaryDistribution([[0.9, 0.1], [0.5, 0.5]])'))
      .toContain('Result: π = [0.833333, 0.166667]');
    expect(solveStochasticExpression('transitionProbability([[0.9, 0.1], [0.5, 0.5]], 0, 1, 2)'))
      .toContain('Result: P(X2 = 1 | X0 = 0) = 0.14');
  });

  it('computes Poisson and queueing quantities', () => {
    expect(solveStochasticExpression('poissonProcess(2, 3, 4)')).toContain('Result: P(N(3) = 4) = 0.133853');
    const mmc = solveStochasticExpression('mmSqueue(4, 3, 2)');
    expect(mmc).toContain('P₀ = [Σₖ₌₀^{c−1} aᵏ/k! + aᶜ/(c!(1 − ρ))]⁻¹ = 0.2.');
    expect(mmc).toContain('L_q = C·ρ/(1 − ρ) = 1.06667');
    expect(solveStochasticExpression('markovianQueue(3, 2)')).toContain('unstable');
  });

  it('accepts typed expressions as functions, even with unit-like variable names t and s', () => {
    expect(solveStochasticExpression('nonHomogenousPoissonProcess(2*t, 0, 3)')).toContain('Λ ≈ 8.991');
    expect(solveStochasticExpression('gaussianStochasticProcess(0, min(s, t), [1, 2])'))
      .toContain('K = [[1, 1], [1, 2]]');
    expect(solveStochasticExpression('stoppingTime([1, 2, 3, 7, 8], x > 5)')).toContain('Result: τ = 3, X_τ = 7');
  });

  it('reproduces random explanations with a seeded source', () => {
    setStochasticRandomSource(seeded(7));
    const first = solveStochasticExpression('randomWalk(10, 0.5)');
    setStochasticRandomSource(seeded(7));
    expect(solveStochasticExpression('randomWalk(10, 0.5)')).toBe(first);
    expect(first).toContain('Note: This step uses a random draw');
  });

  it('reports the expected syntax and validates inputs', () => {
    expect(() => solveStochasticProcess('poissonProcess', [1])).toThrow('Use poissonProcess(lambda, t, k).');
    expect(() => solveStochasticExpression('stationaryDistribution([[0.9, 0.2], [0.5, 0.5]])'))
      .toThrow('Row 0 of P sums to 1.1');
    expect(() => solveStochasticExpression('jumpRate([[-2, 1], [3, -3]], 0)')).toThrow('must sum to 0');
  });
});

describe('stochastic process formula fixes', () => {
  it('requires every state to reach every other state for irreducibility', () => {
    // State 0 reaches everything, but state 1 is absorbing.
    expect(irreducibleSet([[0.5, 0.5], [0, 1]])).toBe(false);
    expect(irreducibleSet([[0.5, 0.5], [0.5, 0.5]])).toBe(true);
  });

  it('keeps the CTMC stay probability 1 + q_ii dt so the row sums to 1', () => {
    const { transitionProbabilities } = continuousTimeMarkovChain([0, 1], [[-2, 2], [3, -3]], 0, 0.01);
    expect(transitionProbabilities[0]).toBeCloseTo(0.98);
    expect(transitionProbabilities[1]).toBeCloseTo(0.02);
  });

  it('uses E[S]/E[A] for G/G/1 utilization', () => {
    expect(g1g1queue(2, 1.5).utilization).toBeCloseTo(0.75);
    expect(g1g1queue(2, 1.5).stable).toBe(true);
  });

  it('only sums Itô terms where an increment exists', () => {
    expect(itoIntegral([1, 2, 3], [0.5, 0.5])).toBeCloseTo(1.5);
  });

  it('integrates 1/σ for the Lamperti transform', () => {
    // σ(x) = 0.5x  ⇒  ∫₁² du / (0.5u) = 2 ln 2
    expect(lampertiTransformation(2, (u) => 0.5 * u, 1)).toBeCloseTo(2 * Math.log(2), 6);
  });

  it('finds the first hitting time', () => {
    expect(stoppingTime([1, 2, 3, 7, 8], (x) => x > 5)).toEqual({ stoppingTime: 3, stoppedValue: 7 });
    expect(stoppingTime([1, 2], (x) => x > 5)).toEqual({ stoppingTime: null, stoppedValue: null });
  });
});
