import React, { useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { all, create } from 'mathjs';
import Plotly from 'plotly.js-dist-min';
import { solveLinearAlgebra, solveSequence } from './lib/linearAlgebraSequences.js';
import { LEGACY_SCRIPTS } from './legacyScripts.js';
import {
  DATA_MINING_MODE_NAMES,
  solveDataMining
} from '../dataMining.js';
import {
  MACHINE_LEARNING_MODE_NAMES,
  createMachineLearningGraph,
  solveMachineLearning
} from '../ml.js';
import {
  ARTIFICIAL_INTELLIGENCE_MODE_NAMES,
  solveArtificialIntelligence
} from '../artificialIntelligence.js';
import { STATISTICS_MODE_NAMES, solveStatistics } from '../statistics.js';
import { DIFFERENTIAL_EQUATION_MODE_NAMES, solveDifferentialEquation } from '../differentialEquations.js';
import { GENETICS_FORMULAS, solveGenetics } from '../genetics.js';
import { STOCHASTIC_MODE_NAMES, solveStochasticExpression } from '../stochasticProcess.js';
import { CRYPTOGRAPHY_MODE_NAMES, solveCryptography } from '../cryptography.js';
import * as computerScienceFunctions from '../computerSci.js';
import * as binaryFunctions from '../binary.js';
import '../style.css';
import * as aerospaceEngineering from '../engineering/aerospace.js';
import * as biomedicalEngineering from '../engineering/biomedical.js';
import * as chemicalEngineering from '../engineering/chemical.js';
import * as civilEngineering from '../engineering/civil.js';
import * as computerEngineering from '../engineering/computer.js';
import * as electricalEngineering from '../engineering/electrical.js';
import * as environmentalEngineering from '../engineering/environmental.js';
import * as industrialEngineering from '../engineering/industrial.js';
import * as materialsEngineering from '../engineering/materials.js';
import * as mechanicalEngineering from '../engineering/mechanical.js';

window.math = {
  create: (config) => create(all, config),
};
window.Plotly = Plotly;
window.STATISTICS_MODE_NAMES = STATISTICS_MODE_NAMES;
window.solveStatistics = solveStatistics;
window.MACHINE_LEARNING_MODE_NAMES = MACHINE_LEARNING_MODE_NAMES;
window.solveMachineLearning = solveMachineLearning;
window.createMachineLearningGraph = createMachineLearningGraph;
window.DATA_MINING_MODE_NAMES = DATA_MINING_MODE_NAMES;
window.solveDataMining = solveDataMining;
window.ARTIFICIAL_INTELLIGENCE_MODE_NAMES = ARTIFICIAL_INTELLIGENCE_MODE_NAMES;
window.solveArtificialIntelligence = solveArtificialIntelligence;
window.GENETICS_FORMULAS = GENETICS_FORMULAS;
window.solveGenetics = solveGenetics;
window.STOCHASTIC_MODE_NAMES = STOCHASTIC_MODE_NAMES;
window.solveStochasticProcess = solveStochasticExpression;
window.CRYPTOGRAPHY_MODE_NAMES = CRYPTOGRAPHY_MODE_NAMES;
window.solveCryptography = solveCryptography;
window.COMPUTER_SCIENCE_FUNCTIONS = computerScienceFunctions;
window.BINARY_FUNCTIONS = binaryFunctions;
window.COMPUTER_SCIENCE_EXPLANATIONS = computerScienceFunctions.COMPUTER_SCIENCE_EXPLANATIONS;
window.BINARY_EXPLANATIONS = binaryFunctions.BINARY_EXPLANATIONS;
window.DIFFERENTIAL_EQUATION_MODE_NAMES = DIFFERENTIAL_EQUATION_MODE_NAMES;
window.solveDifferentialEquation = (expression) => solveDifferentialEquation(expression, window.math.create({ matrix: 'Array' }));
window.LINEAR_ALGEBRA_MODE_NAMES = new Set([
  'transpose',
  'rank',
  'trace',
  'matrixmultiply',
  'matrixadd',
  'scalarmultiply',
  'det',
  'determinant',
  'inv',
  'inverse',
  'eigenvalues',
  'nullspace',
  'basis',
  'columnspace',
  'rowspace',
  'projection',
  'orthogonalprojection'
]);
window.SEQUENCE_MODE_NAMES = new Set(['arithmeticsequence', 'geometricsequence', 'harmonicsequence', 'alternatingharmonic', 'pseries', 'fibonaccisequence']);
window.solveLinearAlgebra = solveLinearAlgebra;
window.solveSequence = solveSequence;

const engineeringDisciplineModules = {
  aerospace: aerospaceEngineering,
  biomedical: biomedicalEngineering,
  chemical: chemicalEngineering,
  civil: civilEngineering,
  computer: computerEngineering,
  electrical: electricalEngineering,
  environmental: environmentalEngineering,
  industrial: industrialEngineering,
  materials: materialsEngineering,
  mechanical: mechanicalEngineering,
};

const engineeringDisciplineFunctions = {};
for (const [discipline, module] of Object.entries(engineeringDisciplineModules)) {
  for (const [name, formula] of Object.entries(module)) {
    if (typeof formula !== 'function') continue;
    const normalizedName = name.toLowerCase();
    if (!engineeringDisciplineFunctions[normalizedName]) {
      engineeringDisciplineFunctions[normalizedName] = formula;
    }
    engineeringDisciplineFunctions[`${discipline}${name[0].toUpperCase()}${name.slice(1)}`.toLowerCase()] = formula;
  }
}
window.ENGINEERING_DISCIPLINE_FUNCTIONS = engineeringDisciplineFunctions;

const loadScript = (src) => {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = false;
    script.onload = resolve;
    script.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.body.appendChild(script);
  });
};

const loadLegacyScripts = async () => {
  if (window.__mathcalcLegacyLoaded) return;
  window.__mathcalcLegacyLoaded = true;

  try {
    for (const src of LEGACY_SCRIPTS) {
      await loadScript(`${import.meta.env.BASE_URL}${src}`);
    }
  } catch (error) {
    window.__mathcalcLegacyLoaded = false;
    console.error(error);
    const result = document.getElementById('result');
    const status = document.getElementById('statusBadge');
    if (result) result.textContent = `Calculator initialization failed: ${error.message}`;
    if (status) {
      status.textContent = 'Initialization error';
      status.className = 'status-badge warning';
    }
  }
};

function App() {
  useEffect(() => {
    loadLegacyScripts();
  }, []);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-block">
          <div className="brand-mark">M</div>
          <div>
            <p className="eyebrow">Math Quest</p>
            <h1>Brain Boost Lab</h1>
          </div>
        </div>

        <div className="player-card">
          <span className="level-badge" id="levelBadge">Lvl 1</span>
          <div>
            <strong>Player One</strong>
            <small id="xpLabel">0 XP</small>
          </div>
        </div>
      </header>

      <section className="hud" aria-label="Player status">
        <div className="hud-item">
          <span>XP</span>
          <strong id="xpValue">0</strong>
        </div>
        <div className="hud-item">
          <span>Streak</span>
          <strong id="streakValue">1</strong>
        </div>
        <div className="hud-item">
          <span>Level</span>
          <strong id="levelValue">1</strong>
        </div>
        <div className="hud-item">
          <span>Quests</span>
          <strong id="missionProgress">0/3</strong>
        </div>
      </section>

      <section className="quest-panel card">
        <div className="card-header">
          <div>
            <p className="eyebrow">Daily mission</p>
            <h2>Solve 3 challenges</h2>
          </div>
          <button id="randomChallengeBtn" className="secondary-btn" type="button">Random mission</button>
        </div>

        <div className="challenge-list" aria-label="Quick math challenges">
          <button className="challenge-chip" data-expression="derivative(sin(x), x)" type="button">Derivative drill</button>
          <button className="challenge-chip" data-expression="integrate(x^2, x, 0, 1)" type="button">Integral launch</button>
          <button className="challenge-chip" data-expression="limit(sin(x)/x, x, 0)" type="button">Limit test</button>
          <button className="challenge-chip" data-expression="det([[1,2],[3,4]])" type="button">Matrix power</button>
          <button className="challenge-chip" data-expression="matrixMultiply([[1,2],[3,4]], [[2],[1]])" type="button">Matrix product</button>
          <button className="challenge-chip" data-expression="transpose([[1,2,3],[4,5,6]])" type="button">Transpose drill</button>
          <button className="challenge-chip" data-expression="geometricSequence(2, 3, 5)" type="button">Geometric series</button>
          <button className="challenge-chip" data-expression="harmonicSequence(6)" type="button">Harmonic series</button>
          <button className="challenge-chip" data-expression="solveOde(x - y, x, y, 0, 1, 2, 100)" type="button">ODE solver</button>
          <button className="challenge-chip" data-expression="taylor(sin(x), x, 0, 4)" type="button">Taylor series</button>
          <button className="challenge-chip" data-expression="stats([4, 8, 15, 16, 23, 42])" type="button">Stats check</button>
          <button className="challenge-chip" data-expression="distributionStats(exp(-x^2 / 2), x, -5, 5)" type="button">Distribution moments</button>
          <button className="challenge-chip" data-expression="normalCdf(1.96, 0, 1)" type="button">Normal CDF</button>
          <button className="challenge-chip" data-expression="hardyWeinberg(0.7)" type="button">Hardy-Weinberg</button>
          <button className="challenge-chip" data-expression="stationaryDistribution([[0.9, 0.1], [0.5, 0.5]])" type="button">Markov chain</button>
          <button className="challenge-chip" data-expression="blackScholes(100, 100, 0.05, 0.2, 1)" type="button">Black-Scholes</button>
          <button className="challenge-chip" data-expression="frequency(0.02)" type="button">Frequency from period</button>
          <button className="challenge-chip" data-expression="combinations(6, 3)" type="button">Combinatorics</button>
          <button className="challenge-chip" data-expression="master_theorem(2, 2, n^2)" type="button">Master theorem</button>
          <button className="challenge-chip" data-expression="binary_to_decimal(1011)" type="button">Binary conversion</button>
          <button className="challenge-chip" data-expression="caesarCipher('Meet me at noon', 3)" type="button">Caesar cipher</button>
          <button className="challenge-chip" data-expression="modularExponentiation(7, 128, 13)" type="button">Cryptographic modular power</button>
          <button className="challenge-chip" data-expression="sha256('Brain Boost Lab')" type="button">SHA-256 hash</button>
          <button className="challenge-chip" data-expression="volumeOfRevolution(x^2, x, 0, 2)" type="button">Solid of revolution</button>
          <button className="challenge-chip" data-expression="totient(36)" type="button">Euler totient</button>
          <button className="challenge-chip" data-expression="modularExponentiation(7, 128, 13)" type="button">Modular power</button>
          <button className="challenge-chip" data-expression="extendedEuclid(48, 18)" type="button">Extended Euclid</button>
          <button className="challenge-chip" data-expression="diophantineEquation(3, 5, 7)" type="button">Diophantine equation</button>
          <button className="challenge-chip" data-expression="chineseRemainderTheorem([2,3,2],[3,5,7])" type="button">Chinese remainder</button>
          <button className="challenge-chip" data-expression="proof((x + 1)^2 = x^2 + 2*x + 1)" type="button">Proof drill</button>
          <button className="challenge-chip" data-expression="pigeonhole(100, 50)" type="button">Pigeonhole principle</button>
          <button className="challenge-chip" data-expression="combinatorial(C(n,k)=C(n,n-k))" type="button">Combinatorial proof</button>
          <button className="challenge-chip" data-expression="lawOfCosines(3, 4, 90, 5)" type="button">Cosine proof</button>
          <button className="challenge-chip" data-expression="epsilonDelta()" type="button">ε-δ definition</button>
          <button className="challenge-chip" data-expression="compactSet()" type="button">Compactness</button>
          <button className="challenge-chip" data-expression="metric()" type="button">Metric space</button>
          <button className="challenge-chip" data-expression="cardinality([1, 2, 2, 3])" type="button">Set cardinality</button>
          <button className="challenge-chip" data-expression="extendedEuclid(48, 18)" type="button">Abstract Euclid</button>
          <button className="challenge-chip" data-expression="chineseRemainderTheorem([2,3,2],[3,5,7])" type="button">CRT</button>
        </div>
      </section>

      <section className="card engineering-panel">
        <div className="card-header">
          <div>
            <p className="eyebrow">Design desk</p>
            <h2>Engineering Studio</h2>
          </div>
          <span className="status-badge ready">SI units</span>
        </div>
        <p className="panel-copy">Run quick design checks with transparent formulas and assumptions.</p>
        <div className="challenge-list" aria-label="Engineering calculator presets">
          <button className="challenge-chip" data-expression="stress(12000, 240)" type="button">Stress check</button>
          <button className="challenge-chip" data-expression="beam(800, 3, 200000000000, 0.0000012)" type="button">Beam deflection</button>
          <button className="challenge-chip" data-expression="reynolds(998, 2, 0.05, 0.001)" type="button">Flow regime</button>
          <button className="challenge-chip" data-expression="heatTransfer(0.8, 12, 25, 0.15)" type="button">Heat transfer</button>
          <button className="challenge-chip" data-expression="safetyFactor(250, 120)" type="button">Safety factor</button>
          <button className="challenge-chip" data-expression="pipeFlow(998, 2, 0.05, 0.001, 0.00005)" type="button">Pipe flow</button>
          <button className="challenge-chip" data-expression="rigidBodyDynamics(12, 48, 0.8, 16)" type="button">Rigid-body dynamics</button>
          <button className="challenge-chip" data-expression="electromagneticInduction(200, 0.03, 4, 12)" type="button">Induction coil</button>
        </div>
      </section>

      <main className="layout">
        <section className="card calculator-panel">
          <div className="card-header">
            <div>
              <p className="eyebrow">Expression arena</p>
              <h2>Build your move</h2>
            </div>
          </div>

          <label htmlFor="expr">Enter expression:</label>
          <textarea id="expr" rows="3" placeholder="Examples: derivative(sin(x), x); taylor(sin(x), x, 0, 4); proof((x+1)^2=x^2+2*x+1); pigeonhole(100,50); combinatorial(C(n,k)=C(n,n-k))" />

          <div className="action-row">
            <button id="evalBtn" type="button">Solve it!</button>
            <button id="clearBtn" className="ghost-btn" type="button">Reset</button>
          </div>
        </section>

        <aside className="card achievements-panel">
          <div className="card-header compact">
            <div>
              <p className="eyebrow">Rewards</p>
              <h2>Badges</h2>
            </div>
          </div>

          <ul className="achievement-list" id="achievementList">
            <li className="achievement locked">
              <span className="badge-icon">🌟</span>
              <div>
                <strong>Starter</strong>
                <small>First correct solve</small>
              </div>
            </li>
            <li className="achievement locked">
              <span className="badge-icon">📈</span>
              <div>
                <strong>Graph Explorer</strong>
                <small>Plot your first function</small>
              </div>
            </li>
            <li className="achievement locked">
              <span className="badge-icon">🧠</span>
              <div>
                <strong>Derivative Pro</strong>
                <small>Complete a derivative challenge</small>
              </div>
            </li>
            <li className="achievement locked">
              <span className="badge-icon">🏆</span>
              <div>
                <strong>Math Master</strong>
                <small>Earn 250 XP</small>
              </div>
            </li>
            <li className="achievement locked">
              <span className="badge-icon">🎨</span>
              <div>
                <strong>Renaissance Solver</strong>
                <small>Use 6 different math categories</small>
              </div>
            </li>
          </ul>
        </aside>
      </main>

      <section className="card result-panel">
        <div className="result-header">
          <h2>Quest Log</h2>
          <span id="statusBadge" className="status-badge ready">Ready</span>
        </div>
        <pre id="result">Your next big win is waiting...</pre>
      </section>

      <section className="card graph-section">
        <div className="graph-heading">
          <div>
            <p className="eyebrow">Graph mode</p>
            <h2>Plot a function</h2>
          </div>
          <div className="graph-actions">
            <button id="plotBtn" type="button">Plot it!</button>
            <button id="plotFitBtn" className="ghost-btn" type="button">Fit view</button>
            <button id="plotDownloadBtn" className="ghost-btn" type="button">Download PNG</button>
            <button id="plotClearBtn" className="ghost-btn" type="button">Clear</button>
          </div>
        </div>

        <div className="graph-controls">
          <label>
            Functions
            <input id="plotExpr" type="text" defaultValue="sin(x)" placeholder="Use ; between functions; parametric curves use x; y pairs" />
            <small id="plotInputHint">Separate function expressions with semicolons.</small>
          </label>
          <label>
            Variable
            <input id="plotVariable" type="text" defaultValue="x" maxLength="10" />
          </label>
          <label>
            From
            <input id="plotMin" type="number" defaultValue="-10" step="any" />
          </label>
          <label>
            To
            <input id="plotMax" type="number" defaultValue="10" step="any" />
          </label>
          <label>
            Graph type
            <select id="plotType" defaultValue="function">
              <option value="function">Function</option>
              <option value="scatter">Scatterplot</option>
              <option value="histogram">Histogram</option>
              <option value="bar">Bar chart</option>
            </select>
          </label>
          <label>
            Math mode
            <select id="plotMode" defaultValue="function">
              <option value="function">Function</option>
              <option value="derivative">Derivative</option>
              <option value="area">Area to zero</option>
              <option value="parametric">Parametric</option>
              <option value="polar">Polar</option>
            </select>
          </label>
          <label>
            Samples
            <select id="plotPoints" defaultValue="800">
              <option value="400">400</option>
              <option value="800">800</option>
              <option value="1600">1600</option>
            </select>
          </label>
          <label>
            Y scale
            <select id="plotScale" defaultValue="linear">
              <option value="linear">Linear</option>
              <option value="log">Logarithmic</option>
            </select>
          </label>
          <label>
            X scale
            <select id="plotXScale" defaultValue="linear">
              <option value="linear">Linear</option>
              <option value="log">Logarithmic</option>
            </select>
          </label>
          <label className="inline-field">
            <input id="plotGridToggle" type="checkbox" defaultChecked />
            Show axes and guides
          </label>
          <label>
            Reference lines
            <input id="plotReferenceLines" type="text" defaultValue="x=0; y=0" placeholder="x=0; y=0; x=2" />
            <small>Use entries like x=0 or y=5 separated by semicolons.</small>
          </label>
        </div>

        <div className="kernel-presets" aria-label="Kernel graph presets">
          <span>Kernel graphs</span>
          <button type="button" className="challenge-chip" data-kernel-preset="log-log" data-expression="x^2" data-min="1" data-max="100" data-x-scale="log" data-y-scale="log">Log-log plot</button>
          <button type="button" className="challenge-chip" data-kernel-preset="polynomial" data-expression="(x + 1)^2" data-min="-5" data-max="5">Polynomial</button>
          <button type="button" className="challenge-chip" data-kernel-preset="rbf" data-expression="exp(-x^2)" data-min="-5" data-max="5">Radial basis (RBF)</button>
          <button type="button" className="challenge-chip" data-kernel-preset="sigmoid" data-expression="tanh(x)" data-min="-5" data-max="5">Sigmoid</button>
        </div>

        <div className="kernel-presets" aria-label="Activation function graph presets">
          <span>Activation functions</span>
          <button type="button" className="challenge-chip" data-kernel-preset="relu" data-expression="max(0, x)" data-min="-5" data-max="5">ReLU</button>
          <button type="button" className="challenge-chip" data-kernel-preset="leakyrelu" data-expression="max(0.1 * x, x)" data-min="-5" data-max="5">Leaky ReLU</button>
          <button type="button" className="challenge-chip" data-kernel-preset="step" data-expression="x >= 0 ? 1 : 0" data-min="-5" data-max="5">Step</button>
          <button type="button" className="challenge-chip" data-kernel-preset="softmax" data-expression="exp(x) / sum(e .^ (-5:0.5:5))" data-min="-5" data-max="5">Softmax</button>
        </div>

        <div className="kernel-presets" aria-label="Machine-learning graph presets">
          <span>Machine learning graphs</span>
          <button type="button" className="challenge-chip" data-ml-graph="precision-recall">Precision–Recall</button>
          <button type="button" className="challenge-chip" data-ml-graph="roc">ROC–AUC</button>
          <button type="button" className="challenge-chip" data-ml-graph="linear-regression">Linear regression</button>
          <button type="button" className="challenge-chip" data-ml-graph="least-squares">Least squares</button>
          <button type="button" className="challenge-chip" data-ml-graph="box-plot">Box plot</button>
          <button type="button" className="challenge-chip" data-ml-graph="quantile-plot">Quantile plot</button>
          <button type="button" className="challenge-chip" data-ml-graph="qq-plot">Q–Q plot</button>
          <button type="button" className="challenge-chip" data-ml-graph="pca">PCA</button>
          <button type="button" className="challenge-chip" data-ml-graph="kernel-pca">Kernel PCA</button>
          <button type="button" className="challenge-chip" data-ml-graph="t-sne">t-SNE</button>
          <button type="button" className="challenge-chip" data-ml-graph="logistic-regression">Logistic regression</button>
          <button type="button" className="challenge-chip" data-ml-graph="decision-boundary">Decision boundary</button>
          <button type="button" className="challenge-chip" data-ml-graph="partial-dependence">Partial dependence</button>
          <button type="button" className="challenge-chip" data-ml-graph="fit-diagnostics">Underfitting &amp; overfitting</button>
          <button type="button" className="challenge-chip" data-ml-graph="dendrogram">Clustering dendrogram</button>
        </div>

        <div id="plot" aria-label="Function graph" />
        <p id="plotInsights" className="plot-insights" aria-live="polite" />
        <p id="plotStatus" className="plot-status" role="status" />
      </section>

      <section className="section examples-panel">
        <h2>Quick examples</h2>
        <div className="examples-grid">
          <div className="examples-group">
            <h3>Calculus</h3>
            <ul>
              <li>derivative(sin(x), x)</li>
              <li>partial(x^2*y + y^3, x)</li>
              <li>gradient(x^2*y + y^3, [x, y])</li>
              <li>integrate(x^2, x, 0, 1)</li>
              <li>limit(sin(x)/x, x, 0)</li>
              <li>taylor(sin(x), x, 0, 4)</li>
              <li>directionalDerivative(x^2*y + y^2, [x, y], [1, 2], [3, 4])</li>
              <li>tangentPlane(x^2 + y^2, 1, 2)</li>
              <li>doubleIntegral(x + y, x, 0, 1, y, 0, 2)</li>
              <li>tripleIntegral(x + y + z, x, 0, 1, y, 0, 1, z, 0, 1)</li>
              <li>divergence([x^2, y^2, z^2], [x, y, z], [1, 2, 3])</li>
              <li>curl([-y, x, 0], [x, y, z], [1, 2, 3])</li>
              <li>jacobian([x^2*y, sin(x*y)], [x, y], [1, 2])</li>
              <li>laplacian(exp(x*y), [x, y], [1, 2])</li>
            </ul>
          </div>
          <div className="examples-group">
            <h3>Differential Equations</h3>
            <ul>
              <li>solveOde(x - y, x, y, 0, 1, 2, 100)</li>
              <li>solveOdeSystem([v, -2*v - 5*x], [x, v], t, 0, [1, 0], 4, 200)</li>
            </ul>
          </div>
          <div className="examples-group">
            <h3>Real Analysis</h3>
            <ul>
              <li>epsilonDelta()</li>
              <li>sequenceLimit()</li>
              <li>seriesConvergence()</li>
              <li>monotoneConvergence()</li>
              <li>cauchy()</li>
              <li>uniformContinuity()</li>
              <li>continuity()</li>
              <li>differentiability()</li>
              <li>integrability()</li>
              <li>supremum()</li>
              <li>infimum()</li>
              <li>bounded()</li>
              <li>bolzanoWeierstrass()</li>
              <li>heineBorel()</li>
              <li>taylorTheorem()</li>
              <li>powerSeries()</li>
              <li>fourierSeries()</li>
            </ul>
          </div>
          <div className="examples-group">
            <h3>Topology</h3>
            <ul>
              <li>openSet()</li>
              <li>closedSet()</li>
              <li>compactSet()</li>
              <li>connectedSet()</li>
              <li>boundary()</li>
              <li>closure()</li>
              <li>interior()</li>
              <li>metric()</li>
              <li>hausdorff()</li>
              <li>neighborhood()</li>
              <li>denseSet()</li>
              <li>accumulationPoint()</li>
              <li>homeomorphism()</li>
              <li>continuityTopological()</li>
            </ul>
          </div>
          <div className="examples-group">
            <h3>Physics</h3>
            <ul>
              <li>kinematics(0, 9.8, 3)</li>
              <li>newton2(12, 4)</li>
              <li>projectile(20, 45)</li>
              <li>coulomb(0.000001, 0.000002, 0.5)</li>
              <li>ohm(12, 4)</li>
              <li>gravitation(5.97e24, 7.35e22, 384400000)</li>
              <li>bernoulli(100000, 2, 1000, 0.5, 0, 1000, 1)</li>
              <li>dampedOscillator(1, 0.4, 4, 1, 0, 5)</li>
            </ul>
          </div>
          <div className="examples-group">
            <h3>Algebra &amp; Linear Algebra</h3>
            <ul>
              <li>simplify((x+1)^2 - (x^2+2x+1))</li>
              <li>solveEquation(x^2 - 4 = 0, x)</li>
              <li>det([[1,2],[3,4]])</li>
              <li>inv([[1,2],[3,4]])</li>
              <li>eigenvalues([[2,1],[1,2]])</li>
              <li>transpose([[1,2],[3,4]])</li>
              <li>rank([[1,2],[2,4]])</li>
              <li>trace([[1,2],[3,4]])</li>
              <li>matrixMultiply([[1,2],[3,4]], [[2],[1]])</li>
              <li>matrixAdd([[1,2],[3,4]], [[4,3],[2,1]])</li>
              <li>scalarMultiply([[1,2],[3,4]], 3)</li>
            </ul>
          </div>
          <div className="examples-group">
            <h3>Sequences &amp; Statistics</h3>
            <ul>
              <li>sum(i^2, i, 1, 10)</li>
              <li>product(i, i, 1, 6)</li>
              <li>arithmeticSequence(2, 3, 6)</li>
              <li>geometricSequence(2, 3, 6)</li>
              <li>harmonicSequence(6)</li>
              <li>alternatingHarmonic(6)</li>
              <li>pSeries(2, 6)</li>
              <li>fibonacciSequence(8)</li>
              <li>stats([4, 8, 15, 16, 23, 42])</li>
              <li>distributionStats(exp(-x^2 / 2), x, -5, 5)</li>
              <li>normalPdf(1.96, 0, 1)</li>
              <li>normalCdf(1.96, 0, 1)</li>
            </ul>
          </div>
          <div className="examples-group">
            <h3>Statistics Formula Sheet</h3>
            <ul>
              <li>sampleVariance([2, 4, 6, 8])</li>
              <li>quartile([1, 2, 3, 4, 5, 6, 7, 8], 3)</li>
              <li>standardError(12, 36)</li>
              <li>meanConfidenceInterval(50, 12, 36, 1.96)</li>
              <li>binomialPmf(2, 5, 0.4)</li>
              <li>poissonPmf(3, 2.5)</li>
              <li>linearRegression([1, 2, 3], [2, 4, 5])</li>
              <li>chiSquareIndependence([[20, 30], [30, 20]])</li>
              <li>oneWayAnova([[1, 2, 3], [4, 5, 6]])</li>
            </ul>
          </div>
          <div className="examples-group">
            <h3>Stochastic Processes</h3>
            <ul>
              <li>markovChain(["Sun", "Rain"], [[0.9, 0.1], [0.5, 0.5]], "Sun")</li>
              <li>transitionProbability([[0.9, 0.1], [0.5, 0.5]], 0, 1, 3)</li>
              <li>stationaryDistribution([[0.9, 0.1], [0.5, 0.5]])</li>
              <li>convergenceTheorem([[0.5, 0.5], [0.2, 0.8]])</li>
              <li>markovPeriod([[0, 1], [1, 0]], 0)</li>
              <li>poissonProcess(2, 3, 4)</li>
              <li>nonHomogenousPoissonProcess(2*t, 0, 3)</li>
              <li>markovianQueue(2, 3)</li>
              <li>mmSqueue(4, 3, 2)</li>
              <li>pollaczekKhinchineFormula(0.5, 1, 2)</li>
              <li>uniformization([[-2, 2], [3, -3]])</li>
              <li>diffusionProcess(1, 0.5*x, 0.2*x, 0.01)</li>
              <li>ornsteinUhlenbeck(1, 2, 0, 0.5, 0.01)</li>
              <li>itoIntegral([0, 1, 2], [0.1, -0.2, 0.3])</li>
              <li>gamblersRuin(3, 10, 0.45)</li>
              <li>stoppingTime([1, 2, 3, 7, 8], x &gt; 5)</li>
              <li>riskNeutralProbability(1.1, 0.9, 0.02)</li>
              <li>blackScholes(100, 100, 0.05, 0.2, 1)</li>
            </ul>
          </div>
          <div className="examples-group">
            <h3>Machine Learning</h3>
            <ul>
              <li>euclideanDistance([1, 2], [4, 6])</li>
              <li>linearRegression([[1], [2], [3]], [2, 4, 5])</li>
              <li>meanSquaredError([2, 4, 5], [2, 4, 6])</li>
              <li>accuracy([1, 0, 1], [1, 1, 1])</li>
              <li>minmaxscaling([[1, 10], [2, 20], [3, 30]])</li>
              <li>entropy([0, 0, 1, 1])</li>
              <li>gradientDescent(["2*x"], [3], 0.1, 5)</li>
              <li>kernel([1, 2], [3, 4], "rbf", 1)</li>
              <li>polynomialKernel([1, 2], [3, 4], 2)</li>
              <li>radialBasisKernel([1, 2], [3, 4], 1)</li>
              <li>sigmoidKernel([1, 2], [3, 4], 1, 0)</li>
              <li>decisionFunction([1, -1], [2, 3], 0)</li>
              <li>hierarchicalClustering([[1, 1], [1.5, 2], [5, 5]], 2)</li>
            </ul>
          </div>
          <div className="examples-group">
            <h3>Data Mining</h3>
            <ul>
              <li>weightedAvg([2, 4, 6], [1, 2, 3])</li>
              <li>dissimilarityMatrix([[1, 2], [4, 6], [7, 8]])</li>
              <li>symmetricBinaryDissimilarity([1, 0, 1], [1, 1, 0])</li>
              <li>asymmetricBinarySimilarity([1, 0, 1], [1, 1, 0])</li>
              <li>supremumDistance([1, 5, 3], [4, 2, 7])</li>
              <li>klDivergence([0.5, 0.5], [0.25, 0.75])</li>
              <li>zeromeanNormalization([[1, 10], [3, 20], [5, 30]])</li>
              <li>minimumSupportThreshold([[milk, bread], [milk], [bread]], [milk, bread], 0.3)</li>
            </ul>
          </div>
          <div className="examples-group">
            <h3>Artificial Intelligence</h3>
            <ul>
              <li>DeMorgan("~(A&B)")</li>
              <li>generalizedDeMorgan("AND", ["A", "B", "C"])</li>
              <li>funcRelation([[1, "a"], [2, "b"]])</li>
              <li>nAryRelation([1, 2], ["a", "b"])</li>
              <li>skolemConstant("x", "c")</li>
            </ul>
          </div>
          <div className="examples-group">
            <h3>Combinatorics &amp; Number Theory</h3>
            <ul>
              <li>factorial(6)</li>
              <li>permutations(6, 3)</li>
              <li>combinations(6, 3)</li>
              <li>primeFactors(360)</li>
              <li>gcd(48, 18)</li>
              <li>lcm(4, 6)</li>
              <li>isPrime(97)</li>
              <li>modularPower(7, 128, 13)</li>
              <li>eulerPhi(36)</li>
              <li>divisorCount(360)</li>
              <li>multisetCombinations(5, 3)</li>
              <li>starsAndBars(10, 4)</li>
              <li>circularPermutations(6)</li>
              <li>derangements(6)</li>
              <li>totient(36)</li>
              <li>modularExponentiation(7, 128, 13)</li>
              <li>extendedEuclid(48, 18)</li>
              <li>diophantineEquation(3, 5, 7)</li>
              <li>chineseRemainderTheorem([2, 3, 2], [3, 5, 7])</li>
              <li>legendre(5, 11)</li>
              <li>perfectNumber(28)</li>
            </ul>
          </div>
          <div className="examples-group">
            <h3>Vectors &amp; Units</h3>
            <ul>
              <li>dot([1,2,3], [4,5,6])</li>
              <li>cross([1,0,0], [0,1,0])</li>
              <li>magnitude([3,4])</li>
              <li>convert(5 km, mi)</li>
            </ul>
          </div>
          <div className="examples-group">
            <h3>Engineering Design</h3>
            <ul>
              <li>stress(12000, 240)</li>
              <li>beam(800, 3, 200000000000, 0.0000012)</li>
              <li>reynolds(998, 2, 0.05, 0.001)</li>
              <li>heatTransfer(0.8, 12, 25, 0.15)</li>
              <li>safetyFactor(250, 120)</li>
              <li>pipeFlow(998, 2, 0.05, 0.001, 0.00005)</li>
              <li>civilBendingStress(12000, 0.05, 0.0002)</li>
              <li>mechanicalBucklingLoad(200000000000, 0.0000012, 3)</li>
              <li>electricalThreePhasePower(400, 12, 0.9)</li>
              <li>aerospaceLift(1.225, 70, 16, 0.8)</li>
              <li>biomedicalBMI(70, 1.75)</li>
              <li>chemicalMolarity(0.5, 2)</li>
              <li>computerAmdahlSpeedup(0.9, 8)</li>
              <li>environmentalDetentionTime(500, 25)</li>
              <li>industrialEconomicOrderQuantity(12000, 50, 2)</li>
              <li>materialsThermalExpansion(0.000012, 2, 50)</li>
            </ul>
          </div>
          <div className="examples-group">
            <h3>Computer Science &amp; Binary</h3>
            <ul>
              <li>master_theorem(2, 2, n^2)</li>
              <li>linear_probing(11, 7, 2)</li>
              <li>quadratic_probing(11, 7, 2)</li>
              <li>double_hashing(11, 7, 2, 3)</li>
              <li>load_factor(5, 10)</li>
              <li>modulo_division_hash(23, 7)</li>
              <li>multiplicative_hash(23, 7)</li>
              <li>binary_to_decimal(1011)</li>
              <li>decimal_to_binary(13)</li>
              <li>hexadecimal_to_octal("FF")</li>
              <li>hexadecimal_to_binary("FF")</li>
              <li>binary_addition(101, 11)</li>
              <li>hamming_distance(10101, 11100)</li>
              <li>binary_multiplication(101, 11)</li>
            </ul>
          </div>
          <div className="examples-group">
            <h3>Volume, Surface Area &amp; Boundary</h3>
            <ul>
              <li>volumeOfRevolution(x^2, x, 0, 2)</li>
              <li>surfaceOfRevolution(x^2, x, 0, 2)</li>
              <li>arcLength(x^2, x, 0, 2)</li>
            </ul>
          </div>
          <div className="examples-group">
            <h3>Proofs</h3>
            <ul>
              <li>proof((x + 1)^2 = x^2 + 2*x + 1)</li>
              <li>proofByInduction(2^n &gt;= n + 1, n, 0)</li>
              <li>contrapositive(n^2 % 2 = 0 =&gt; n % 2 = 0)</li>
              <li>proofByContradiction(x + 1 = x)</li>
              <li>proveInequality(x^2 + 1 &gt;= 2*x)</li>
              <li>proofByBiconditional(n % 2 = 0 &lt;=&gt; n^2 % 2 = 0)</li>
              <li>proofByCases(n^2 % 2 = 0, n, [2,4,6,8], [1,3,5,7])</li>
              <li>proofByExhaustion(n^2 &gt;= n, n, [0,1,2,3,4])</li>
              <li>disprove(x^2 &gt;= x)</li>
              <li>proofByDivisibility(n^3 - n, 6, n, 1)</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
