// Configure math.js
const mathConfig = { matrix: 'Array' };
const mathInstance = math.create(mathConfig);

const STORAGE_KEY = 'math-quest-save';

const state = loadGameState();

const exprInput = document.getElementById('expr');
const evalBtn = document.getElementById('evalBtn');
const clearBtn = document.getElementById('clearBtn');
const resultEl = document.getElementById('result');
const statusBadgeEl = document.getElementById('statusBadge');
const xpValueEl = document.getElementById('xpValue');
const xpLabelEl = document.getElementById('xpLabel');
const streakValueEl = document.getElementById('streakValue');
const levelBadgeEl = document.getElementById('levelBadge');
const levelValueEl = document.getElementById('levelValue');
const missionProgressEl = document.getElementById('missionProgress');
const plotBtn = document.getElementById('plotBtn');
const plotClearBtn = document.getElementById('plotClearBtn');
const randomChallengeBtn = document.getElementById('randomChallengeBtn');
const plotExprInput = document.getElementById('plotExpr');
const plotVariableInput = document.getElementById('plotVariable');
const plotMinInput = document.getElementById('plotMin');
const plotMaxInput = document.getElementById('plotMax');
const plotModeInput = document.getElementById('plotMode');
const plotTypeInput = document.getElementById('plotType');
const plotPointsInput = document.getElementById('plotPoints');
const plotScaleInput = document.getElementById('plotScale');
const plotXScaleInput = document.getElementById('plotXScale');
const plotReferenceLinesInput = document.getElementById('plotReferenceLines');
const plotGridToggleInput = document.getElementById('plotGridToggle');
const plotInsightsEl = document.getElementById('plotInsights');
const plotFitBtn = document.getElementById('plotFitBtn');
const plotDownloadBtn = document.getElementById('plotDownloadBtn');
const plotEl = document.getElementById('plot');
const plotStatusEl = document.getElementById('plotStatus');
const achievementItems = [...document.querySelectorAll('.achievement')];
const challengeButtons = [...document.querySelectorAll('.challenge-chip')];

updateGameHud();

plotBtn.addEventListener('click', plotFunction);
plotClearBtn.addEventListener('click', () => {
  clearPlot();
  setPlotStatus('Graph cleared.');
});
plotFitBtn.addEventListener('click', fitCurrentPlotToData);
plotDownloadBtn.addEventListener('click', downloadCurrentPlot);
plotExprInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') plotFunction();
});
plotReferenceLinesInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') plotFunction();
});
plotTypeInput.addEventListener('change', updatePlotInputHint);
randomChallengeBtn.addEventListener('click', loadRandomChallenge);
document.querySelectorAll('[data-kernel-preset]').forEach((button) => {
  button.addEventListener('click', () => {
    plotExprInput.value = button.dataset.expression;
    plotVariableInput.value = 'x';
    plotMinInput.value = button.dataset.min;
    plotMaxInput.value = button.dataset.max;
    plotTypeInput.value = 'function';
    plotModeInput.value = 'function';
    plotScaleInput.value = button.dataset.yScale || 'linear';
    plotXScaleInput.value = button.dataset.xScale || 'linear';
    updatePlotInputHint();
    plotFunction();
  });
});
document.querySelectorAll('[data-ml-graph]').forEach((button) => {
  button.addEventListener('click', () => {
    try {
      const graph = window.createMachineLearningGraph(button.dataset.mlGraph);
      Plotly.react(plotEl, graph.traces, graph.layout, {
        responsive: true,
        displaylogo: false,
        scrollZoom: true,
        modeBarButtonsToRemove: ['lasso2d', 'select2d']
      });
      if (plotInsightsEl) plotInsightsEl.textContent = graph.summary;
      setPlotStatus(`${button.textContent.trim()} graph ready.`);
      state.xp += 15;
      saveGameState();
      updateGameHud();
      setStatus('Graph unlocked', 'success');
    } catch (error) {
      clearPlot();
      setPlotStatus(`Unable to plot ${button.textContent.trim()}: ${error.message}`);
    }
  });
});
clearBtn.addEventListener('click', () => {
  exprInput.value = '';
  resultEl.textContent = 'Fresh board. Pick a challenge and go!';
  setStatus('Ready', 'ready');
});

challengeButtons.forEach((button) => {
  button.addEventListener('click', () => {
    exprInput.value = button.dataset.expression;
    exprInput.focus();
    setStatus('Challenge loaded', 'ready');
    evalBtn.click();
  });
});

evalBtn.addEventListener('click', async () => {
  const expr = exprInput.value.trim();
  if (!expr) {
    resultEl.textContent = 'Please enter an expression.';
    setStatus('Need input', 'warning');
    return;
  }

  try {
    let solvedMessage = '';

    const artificialIntelligenceMatch = expr.match(/^([a-zA-Z]\w*)\(/);
    if (artificialIntelligenceMatch &&
        window.ARTIFICIAL_INTELLIGENCE_MODE_NAMES?.has(artificialIntelligenceMatch[1].toLowerCase())) {
      const call = mathInstance.parse(expr);
      if (call.type !== 'FunctionNode') throw new Error('Enter a valid artificial-intelligence formula call.');
      const values = call.args.map((argument) => argument.compile().evaluate());
      solvedMessage = window.solveArtificialIntelligence(artificialIntelligenceMatch[1], values);
      awardProgress(40, 'AI logic formula solved!', 'artificialintelligence');
      resultEl.textContent = solvedMessage;
      return;
    }

    const stochasticMatch = expr.match(/^([a-zA-Z]\w*)\(/);
    if (stochasticMatch && window.STOCHASTIC_MODE_NAMES?.has(stochasticMatch[1].toLowerCase())) {
      solvedMessage = window.solveStochasticProcess(expr);
      awardProgress(45, 'Stochastic process solved!', 'stochasticprocesses');
      resultEl.textContent = solvedMessage;
      return;
    }

    if (expr.startsWith("proof(") || expr.startsWith("prove(")) {
      solvedMessage = solveProof(expr);
      awardProgress(45, 'Proof complete!', 'proofs');
      resultEl.textContent = solvedMessage;
      return;
    }

    const proofNameMatch = expr.match(/^([a-zA-Z]+)\(/);
    const proofModeNames = window.PROOF_MODE_NAMES ?? new Set();
    if (proofNameMatch && proofModeNames.has(proofNameMatch[1].toLowerCase())) {
      solvedMessage = solveProofMode(expr);
      awardProgress(45, 'Proof complete!', 'proofs');
      resultEl.textContent = solvedMessage;
      return;
    }

    const discreteLogicMatch = expr.match(/^([a-zA-Z]\w*)\(([\s\S]*)\)$/);
    const discreteLogicModes = window.DISCRETE_LOGIC_MODE_NAMES ?? new Set();
    if (discreteLogicMatch && discreteLogicModes.has(discreteLogicMatch[1].toLowerCase())) {
      const argumentsList = splitNamedFormulaArguments(discreteLogicMatch[2]);
      solvedMessage = solveDiscreteLogic(discreteLogicMatch[1].toLowerCase(), argumentsList);
      awardProgress(30, 'Discrete logic rule applied!', 'logic');
      resultEl.textContent = solvedMessage;
      return;
    }

    const geometryNameMatch = expr.match(/^([a-zA-Z]+)\(/);
    const geometryModeNames = window.GEOMETRY_PROOF_MODE_NAMES ?? new Set();
    if (geometryNameMatch && geometryModeNames.has(geometryNameMatch[1].toLowerCase())) {
      solvedMessage = solveGeometryProof(expr);
      awardProgress(45, 'Geometry proof complete!', 'geometry');
      resultEl.textContent = solvedMessage;
      return;
    }

    const chemistryNameMatch = expr.match(/^([a-zA-Z]+)\(/);
    const chemistryModeNames = window.CHEMISTRY_MODE_NAMES ?? new Set();
    if (chemistryNameMatch && chemistryModeNames.has(chemistryNameMatch[1].toLowerCase())) {
      solvedMessage = solveChemistry(expr);
      awardProgress(45, 'Chemistry problem solved!', 'chemistry');
      resultEl.textContent = solvedMessage;
      return;
    }

    const geneticsNameMatch = expr.match(/^([a-zA-Z]\w*)\(/);
    const geneticsFormulas = window.GENETICS_FORMULAS ?? new Set();
    if (geneticsNameMatch && geneticsFormulas.has(geneticsNameMatch[1].toLowerCase())) {
      solvedMessage = window.solveGenetics(expr);
      awardProgress(40, 'Genetics formula solved!', 'genetics');
      resultEl.textContent = solvedMessage;
      return;
    }

    const businessNameMatch = expr.match(/^([a-zA-Z]+)\(/);
    const businessModeNames = window.BUSINESS_MODE_NAMES ?? new Set();
    if (businessNameMatch && businessModeNames.has(businessNameMatch[1].toLowerCase())) {
      solvedMessage = solveBusiness(expr);
      awardProgress(40, 'Business formula solved!', 'business');
      resultEl.textContent = solvedMessage;
      return;
    }

    const physicsNameMatch = expr.match(/^([a-zA-Z]+)\(/);
    const physicsModeNames = window.PHYSICS_MODE_NAMES ?? new Set();
    if (physicsNameMatch && physicsModeNames.has(physicsNameMatch[1].toLowerCase())) {
      solvedMessage = solvePhysics(expr);
      awardProgress(45, 'Physics problem solved!', 'physics');
      resultEl.textContent = solvedMessage;
      return;
    }

    const differentialEquationModeNames = window.DIFFERENTIAL_EQUATION_MODE_NAMES ?? new Set();
    if (physicsNameMatch && differentialEquationModeNames.has(physicsNameMatch[1].toLowerCase())) {
      solvedMessage = window.solveDifferentialEquation(expr);
      awardProgress(50, 'Differential equation solved!', 'differentialequations');
      resultEl.textContent = solvedMessage;
      return;
    }

    const engineeringModeNames = window.ENGINEERING_MODE_NAMES ?? new Set();
    if (physicsNameMatch && engineeringModeNames.has(physicsNameMatch[1].toLowerCase())) {
      solvedMessage = solveEngineering(expr);
      awardProgress(50, 'Engineering check complete!', 'engineering');
      resultEl.textContent = solvedMessage;
      return;
    }

    const calculusModeNames = window.CALCULUS_MODE_NAMES ?? new Set();
    if (physicsNameMatch && calculusModeNames.has(physicsNameMatch[1].toLowerCase())) {
      solvedMessage = solveCalculus(expr);
      awardProgress(45, 'Calculus III formula solved!', 'calculus3');
      resultEl.textContent = solvedMessage;
      return;
    }

    const subjectModeMatch = expr.match(/^([a-zA-Z]\w*)\(/);
    if (subjectModeMatch && window.CRYPTOGRAPHY_MODE_NAMES?.has(subjectModeMatch[1].toLowerCase())) {
      solvedMessage = await window.solveCryptography(expr);
      awardProgress(40, 'Cryptography problem solved!', 'cryptography');
      resultEl.textContent = solvedMessage;
      return;
    }

    if (subjectModeMatch && window.NUMBER_THEORY_MODE_NAMES?.has(subjectModeMatch[1].toLowerCase())) {
      solvedMessage = window.solveNumberTheory(expr);
      awardProgress(40, 'Number theory solved!', 'numbertheory');
      resultEl.textContent = solvedMessage;
      return;
    }

    if (subjectModeMatch && window.REAL_ANALYSIS_FORMULAS?.has(subjectModeMatch[1].toLowerCase())) {
      solvedMessage = window.solveRealAnalysis(expr);
      awardProgress(30, 'Real analysis concept unlocked!', 'realanalysis');
      resultEl.textContent = solvedMessage;
      return;
    }

    if (subjectModeMatch && window.TOPOLOGY_FORMULAS?.has(subjectModeMatch[1].toLowerCase())) {
      solvedMessage = window.solveTopology(expr);
      awardProgress(30, 'Topology concept unlocked!', 'topology');
      resultEl.textContent = solvedMessage;
      return;
    }

    if (subjectModeMatch && window.ABSTRACT_ALGEBRA_MODE_NAMES?.has(subjectModeMatch[1].toLowerCase())) {
      solvedMessage = window.solveAbstractAlgebra(expr);
      awardProgress(40, 'Abstract algebra operation solved!', 'abstractalgebra');
      resultEl.textContent = solvedMessage;
      return;
    }

    const standaloneFormulaGroups = [
      { formulas: window.BIOLOGY_FORMULAS, solver: 'solveBiology', category: 'biology', message: 'Biology formula solved!' },
      { formulas: window.COMPUTER_FORMULAS, solver: 'solveComputer', category: 'computerengineering', message: 'Computer engineering formula solved!' },
      { formulas: window.CIVIL_FORMULAS, solver: 'solveCivil', category: 'civilengineering', message: 'Civil engineering formula solved!' },
      { formulas: window.ELECTRICAL_FORMULAS, solver: 'solveElectrical', category: 'electricalengineering', message: 'Electrical engineering formula solved!' },
      { formulas: window.MECHANICAL_FORMULAS, solver: 'solveMechanical', category: 'mechanicalengineering', message: 'Mechanical engineering formula solved!' },
    ];
    if (subjectModeMatch) {
      const standaloneGroup = standaloneFormulaGroups.find(({ formulas }) =>
        formulas?.has(subjectModeMatch[1].toLowerCase())
      );
      if (standaloneGroup) {
        solvedMessage = window[standaloneGroup.solver](expr);
        awardProgress(40, standaloneGroup.message, standaloneGroup.category);
        resultEl.textContent = solvedMessage;
        return;
      }
    }

    const disciplineFunctionName = physicsNameMatch?.[1]?.toLowerCase();
    const disciplineFunction = window.ENGINEERING_DISCIPLINE_FUNCTIONS?.[disciplineFunctionName];
    if (disciplineFunction) {
      const functionArgs = splitFormulaArguments(physicsNameMatch.input.slice(physicsNameMatch[0].length, -1));
      if (functionArgs.some((value) => !Number.isFinite(value))) {
        throw new Error('Engineering discipline formulas require numeric arguments.');
      }
      const result = disciplineFunction(...functionArgs);
      solvedMessage = buildDisciplineStepExplanation(physicsNameMatch[1], functionArgs, result);
      awardProgress(50, 'Engineering discipline formula solved!', 'engineering');
      resultEl.textContent = solvedMessage;
      return;
    }

    const computerScienceMatch = expr.match(/^([a-zA-Z]\w*)\(([\s\S]*)\)$/);
    if (computerScienceMatch) {
      const functionName = computerScienceMatch[1].toLowerCase();
      const functionGroups = [
        {
          functions: window.COMPUTER_SCIENCE_FUNCTIONS,
          explanations: window.COMPUTER_SCIENCE_EXPLANATIONS,
          category: 'computerscience',
        },
        {
          functions: window.BINARY_FUNCTIONS,
          explanations: window.BINARY_EXPLANATIONS,
          category: 'binary',
        },
      ];
      const functionGroup = functionGroups.find(({ functions }) =>
        functions && Object.keys(functions).some((name) =>
          typeof functions[name] === 'function' && name.toLowerCase() === functionName
        )
      );

      if (functionGroup) {
        const canonicalName = Object.keys(functionGroup.functions)
          .find((name) =>
            typeof functionGroup.functions[name] === 'function' &&
            name.toLowerCase() === functionName
          );
        const binaryStringArguments = {
          binary_to_decimal: [0],
          hexadecimal_to_octal: [0],
          hexadecimal_to_binary: [0],
          binary_addition: [0, 1],
          twos_complement: [0],
          negate_twos_complement: [0],
          hamming_distance: [0, 1],
          sign_magnitude: [0],
          sign_extension: [0],
          binary_multiplication: [0, 1],
          binary_division: [0, 1],
        };
        const stringPositions = new Set(binaryStringArguments[functionName] ?? []);
        const args = splitNamedFormulaArguments(computerScienceMatch[2]).map((value, index) => {
          const trimmed = value.trim();
          if ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
              (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
            return trimmed.startsWith('"')
              ? JSON.parse(trimmed)
              : trimmed.slice(1, -1);
          }
          if (stringPositions.has(index)) return trimmed;

          const number = Number(trimmed);
          return trimmed !== '' && Number.isFinite(number) ? number : trimmed;
        });

        const explanationFunction = functionGroup.explanations?.[canonicalName];
        solvedMessage = explanationFunction
          ? explanationFunction(...args)
          : functionGroup.functions[canonicalName](...args);
        awardProgress(35, 'Computer science formula solved!', functionGroup.category);
        resultEl.textContent = solvedMessage;
        return;
      }
    }

    if (expr.startsWith("derivative(")) {
      const parts = expr.match(/derivative\((.*),\s*(\w+)\)/);
      if (parts) {
        solvedMessage = explainDerivative(parts[1], parts[2]);
        const reward = 35;
        awardProgress(reward, 'Derivative win!');
        resultEl.textContent = solvedMessage;
        return;
      }
    }

    if (expr.startsWith("chain(")) {
  const parts = expr.match(/^chain\((.*),\s*(\w+)\)$/s);
  if (parts) {
    const composite = parts[1];
    const variable = parts[2];
    solvedMessage = explainChainRule(composite, variable);
    awardProgress(40, 'Chain rule applied!', 'calculus2');
    resultEl.textContent = solvedMessage;
    return;
  }
  resultEl.textContent = 'Use syntax: chain(f(g(x)), x)';
  setStatus('Syntax check', 'warning');
  return;
}

if (expr.startsWith("quotient(")) {
  const parts = expr.match(/^quotient\((.*),\s*(.*),\s*(\w+)\)$/s);
  if (parts) {
    const f = parts[1];
    const g = parts[2];
    const variable = parts[3];
    solvedMessage = explainQuotientRule(f, g, variable);
    awardProgress(40, 'Quotient rule applied!', 'calculus2');
    resultEl.textContent = solvedMessage;
    return;
  }
  resultEl.textContent = 'Use syntax: quotient(f(x), g(x), x)';
  setStatus('Syntax check', 'warning');
  return;
}



    if (expr.startsWith("integrate(")) {
      const parts = expr.match(/integrate\((.*),\s*(\w+),\s*([-\d.]+),\s*([-\d.]+)\)/);
      if (parts) {
        const fn = parts[1];
        const variable = parts[2];
        const lower = parseFloat(parts[3]);
        const upper = parseFloat(parts[4]);
        const steps = 1000;
        const res = numericIntegral(fn, variable, lower, upper, steps);
        solvedMessage = `Function: f(${variable}) = ${fn}\nStep 1: Approximate definite integral from ${lower} to ${upper}\nResult: ≈ ${res}`;
        awardProgress(40, 'Integral unlocked!');
        resultEl.textContent = solvedMessage;
        return;
      }
      resultEl.textContent = 'Use syntax: integrate(expression, variable, lower, upper)';
      setStatus('Syntax check', 'warning');
      return;
    }

    if (expr.startsWith("limit(")) {
      const parts = expr.match(/limit\((.*),\s*(\w+),\s*([^)]+)\)/);
      if (parts) {
        const fn = parts[1];
        const variable = parts[2];
        const point = parseFloat(parts[3]);
        const delta = 1e-6;
        const left = mathInstance.evaluate(fn, { [variable]: point - delta });
        const right = mathInstance.evaluate(fn, { [variable]: point + delta });
        const approx = (left + right) / 2;
        const steps = [
          `Function: f(${variable}) = ${fn}`,
          `Step 1: Approach ${variable} → ${point}`,
          `Step 2: Evaluate f(${point - delta}) = ${left}`,
          `Step 3: Evaluate f(${point + delta}) = ${right}`,
          `Step 4: Average both sides → (${left} + ${right}) / 2`,
          `Result: ≈ ${approx}`
        ];
        solvedMessage = steps.join("\n");
        awardProgress(30, 'Limit mastered!');
        resultEl.textContent = solvedMessage;
        return;
      }
    }

    if (expr.startsWith("lhopital(")) {
  const parts = expr.match(/^lhopital\((.*),\s*(.*),\s*(\w+),\s*([-\d.]+)\)$/s);
  if (parts) {
    const f = parts[1];
    const g = parts[2];
    const variable = parts[3];
    const point = parseFloat(parts[4]);

    solvedMessage = explainLHopital(f, g, variable, point);
    awardProgress(45, 'L’Hôpital applied!', 'calculus2');
    resultEl.textContent = solvedMessage;
    return;
  }
  resultEl.textContent = 'Use syntax: lhopital(f(x), g(x), x, point)';
  setStatus('Syntax check', 'warning');
  return;
}


    if (expr.startsWith("det(")) {
      const parts = expr.match(/^det\((.*)\)$/s);
      if (parts) {
        const matrix = mathInstance.evaluate(parts[1]);
        solvedMessage = explainDeterminant(matrix);
        awardProgress(35, 'Matrix genius!');
        resultEl.textContent = solvedMessage;
        return;
      }
    }

    if (expr.startsWith("eigenvalues(")) {
      const parts = expr.match(/eigenvalues\((.*)\)/);
      if (parts) {
        const matrix = mathInstance.evaluate(parts[1]);
        solvedMessage = explainEigenvalues(matrix);
        awardProgress(35, 'Matrix genius!');
        resultEl.textContent = solvedMessage;
        return;
      }
    }

    if (expr.startsWith("inv(")) {
      const parts = expr.match(/^inv\((.*)\)$/s);
      if (parts) {
        const matrix = mathInstance.evaluate(parts[1]);
        solvedMessage = explainInverse(matrix);
        awardProgress(35, 'Matrix genius!');
        resultEl.textContent = solvedMessage;
        return;
      }
    }

    const linearAlgebraMatch = expr.match(/^([a-zA-Z]\w*)\(/);
    if (linearAlgebraMatch && window.LINEAR_ALGEBRA_MODE_NAMES?.has(linearAlgebraMatch[1].toLowerCase())) {
      const call = mathInstance.parse(expr);
      if (call.type !== 'FunctionNode') throw new Error('Enter a valid linear algebra formula call.');
      const values = call.args.map((argument) => argument.compile().evaluate());
      solvedMessage = window.solveLinearAlgebra(linearAlgebraMatch[1], values, mathInstance);
      awardProgress(40, 'Linear algebra solved!', 'linearalgebra');
      resultEl.textContent = solvedMessage;
      return;
    }

    if (expr.startsWith("solveSystem(")) {
      const parts = expr.match(/^solveSystem\(\s*(\[[\s\S]*\])\s*,\s*(\[[\s\S]*\])\s*\)$/);
      if (parts) {
        const A = mathInstance.evaluate(parts[1]);
        const b = mathInstance.evaluate(parts[2]);
        const x = mathInstance.multiply(mathInstance.inv(A), b);
        solvedMessage = `Solution: ${JSON.stringify(x)}`;
        awardProgress(45, 'System solved!');
        resultEl.textContent = solvedMessage;
        return;
      }
    }

    if (expr.startsWith("solveEquation(")) {
      const parts = expr.match(/solveEquation\((.*)=0,\s*(\w+)\)/);
      if (parts) {
        const fn = parts[1];
        const variable = parts[2];
        const coeffs = mathInstance.evaluate(`coefficients(${fn})`);
        if (coeffs.length === 3) {
          const [a, b, c] = coeffs;
          const disc = b * b - 4 * a * c;
          const root1 = (-b + Math.sqrt(disc)) / (2 * a);
          const root2 = (-b - Math.sqrt(disc)) / (2 * a);
          solvedMessage = `Roots: ${root1}, ${root2}`;
          awardProgress(40, 'Equation cracked!');
          resultEl.textContent = solvedMessage;
          return;
        }
        resultEl.textContent = 'Only quadratic equations are supported here.';
        setStatus('Quadratic only', 'warning');
        return;
      }
    }

    if (expr.startsWith("findRoots(")) {
  // Syntax: findRoots(f(x), x, lower, upper)
  const parts = expr.match(/findRoots\((.*),\s*(\w+),\s*([-\d.]+),\s*([-\d.]+)\)/);
  if (parts) {
    const fnStr = parts[1];
    const variable = parts[2];
    const lower = parseFloat(parts[3]);
    const upper = parseFloat(parts[4]);
    const roots = findRootsInInterval(fnStr, variable, lower, upper);
    const solvedMessage = `Roots in [${lower}, ${upper}]: ${formatResult(roots)}`;
    awardProgress(45, 'Multiple roots found!');
    resultEl.textContent = solvedMessage;
    return;
  }
}

if (expr.startsWith("solveSystemNL(")) {
  // Syntax: solveSystemNL([eq1, eq2, ...], [x, y, ...], [x0, y0, ...])
  const parts = expr.match(/^solveSystemNL\(\s*(\[[\s\S]*\])\s*,\s*(\[[\s\S]*\])\s*,\s*(\[[\s\S]*\])\s*\)$/);
  if (parts) {
    const equations = mathInstance.evaluate(parts[1]);   // array of strings
    const variables = mathInstance.evaluate(parts[2]);   // array of variable names
    const initialGuess = mathInstance.evaluate(parts[3]); // array of numbers

    const solution = solveNonlinearSystem(equations, variables, initialGuess);
    const solvedMessage = `Nonlinear system solution:\n${variables.map((v, i) => `${v} ≈ ${solution[i]}`).join('\n')}`;
    awardProgress(55, 'Nonlinear system solved!');
    resultEl.textContent = solvedMessage;
    return;
  }
}



    if (expr.startsWith("solve(")) {
      const parts = expr.match(/solve\((.*)=([^,]+),\s*(\w+)\)/);
      if (parts) {
        const left = parts[1];
        const right = parts[2];
        const variable = parts[3];
        const fnStr = `(${left}) - (${right})`;
        const root = newtonSolve(fnStr, variable);
        solvedMessage = `Solution: ${root}`;
        awardProgress(40, 'Root found!');
        resultEl.textContent = solvedMessage;
        return;
      }
    }

    if (expr.startsWith("wordProblem(") || expr.startsWith("solveWordProblem(") || expr.startsWith("storyProblem(") || expr.startsWith("wp(")) {
  solvedMessage = solveWordProblem(expr);
  awardProgress(40, 'Word problem solved!', 'wordproblems');
  resultEl.textContent = solvedMessage;
  return;
}

    if (expr.startsWith("tripleIntegral(")) {
      const parts = expr.match(/tripleIntegral\((.*),\s*x=(\d+)\.\.(\d+),\s*y=(\d+)\.\.(\d+),\s*z=(\d+)\.\.(\d+),\s*steps=(\d+)\)/);
      if (parts) {
        const fnStr = parts[1];
        const xRange = [parseFloat(parts[2]), parseFloat(parts[3])];
        const yRange = [parseFloat(parts[4]), parseFloat(parts[5])];
        const zRange = [parseFloat(parts[6]), parseFloat(parts[7])];
        const steps = parseInt(parts[8], 10);
        const f = (x, y, z) => mathInstance.evaluate(fnStr, { x, y, z });
        const res = tripleIntegral(f, xRange, yRange, zRange, steps);
        solvedMessage = '≈ ' + res;
        awardProgress(50, 'Triple integral mastered!');
        resultEl.textContent = solvedMessage;
        return;
      }
    }

    if (expr.startsWith("greens(")) {
  // Syntax: greens(P(x,y), Q(x,y), region)
  const parts = expr.match(/^greens\((.*),\s*(.*),\s*(.*)\)$/s);
  if (parts) {
    const P = parts[1];
    const Q = parts[2];
    const region = parts[3];
    solvedMessage = explainGreensTheorem(P, Q, region);
    awardProgress(55, 'Green’s theorem applied!', 'calculus3');
    resultEl.textContent = solvedMessage;
    return;
  }
  resultEl.textContent = 'Use syntax: greens(P(x,y), Q(x,y), region)';
  setStatus('Syntax check', 'warning');
  return;
}

if (expr.startsWith("stokes(")) {
  // Syntax: stokes(F(x,y,z), surface)
  const parts = expr.match(/^stokes\((.*),\s*(.*)\)$/s);
  if (parts) {
    const F = parts[1];
    const surface = parts[2];
    solvedMessage = explainStokesTheorem(F, surface);
    awardProgress(60, 'Stokes’ theorem applied!', 'calculus3');
    resultEl.textContent = solvedMessage;
    return;
  }
  resultEl.textContent = 'Use syntax: stokes(F(x,y,z), surface)';
  setStatus('Syntax check', 'warning');
  return;
}

if (expr.startsWith("integrationByParts(")) {
  // Syntax: integrationByParts(u, dv, variable)
  const parts = expr.match(/^integrationByParts\((.*),\s*(.*),\s*(\w+)\)$/s);
  if (parts) {
    const u = parts[1];
    const dv = parts[2];
    const variable = parts[3];
    solvedMessage = explainIntegrationByParts(u, dv, variable);
    awardProgress(50, 'Integration by parts applied!', 'calculus2');
    resultEl.textContent = solvedMessage;
    return;
  }
  resultEl.textContent = 'Use syntax: integrationByParts(u, dv, variable)';
  setStatus('Syntax check', 'warning');
  return;
}

    if (expr.startsWith("volumeOfRevolution(")) {
      const parts = expr.match(/^volumeOfRevolution\((.*),\s*(\w+),\s*([-\d.]+),\s*([-\d.]+)\)$/s);
      if (parts) {
        const fn = parts[1];
        const variable = parts[2];
        const lower = parseFloat(parts[3]);
        const upper = parseFloat(parts[4]);
        solvedMessage = explainVolumeOfRevolution(fn, variable, lower, upper);
        awardProgress(45, 'Volume of revolution solved!', 'geometry');
        resultEl.textContent = solvedMessage;
        return;
      }
      resultEl.textContent = 'Use syntax: volumeOfRevolution(expression, variable, lower, upper)';
      setStatus('Syntax check', 'warning');
      return;
    }

    if (expr.startsWith("surfaceOfRevolution(")) {
      const parts = expr.match(/^surfaceOfRevolution\((.*),\s*(\w+),\s*([-\d.]+),\s*([-\d.]+)\)$/s);
      if (parts) {
        const fn = parts[1];
        const variable = parts[2];
        const lower = parseFloat(parts[3]);
        const upper = parseFloat(parts[4]);
        solvedMessage = explainSurfaceOfRevolution(fn, variable, lower, upper);
        awardProgress(50, 'Surface of revolution solved!', 'geometry');
        resultEl.textContent = solvedMessage;
        return;
      }
      resultEl.textContent = 'Use syntax: surfaceOfRevolution(expression, variable, lower, upper)';
      setStatus('Syntax check', 'warning');
      return;
    }

    if (expr.startsWith("arcLength(")) {
      const parts = expr.match(/^arcLength\((.*),\s*(\w+),\s*([-\d.]+),\s*([-\d.]+)\)$/s);
      if (parts) {
        const fn = parts[1];
        const variable = parts[2];
        const lower = parseFloat(parts[3]);
        const upper = parseFloat(parts[4]);
        solvedMessage = explainArcLength(fn, variable, lower, upper);
        awardProgress(40, 'Boundary length found!', 'geometry');
        resultEl.textContent = solvedMessage;
        return;
      }
      resultEl.textContent = 'Use syntax: arcLength(expression, variable, lower, upper)';
      setStatus('Syntax check', 'warning');
      return;
    }

    if (expr.startsWith("partial(")) {
      const parts = expr.match(/^partial\((.*),\s*(\w+)\)$/s);
      if (parts) {
        solvedMessage = explainPartialDerivative(parts[1], parts[2]);
        awardProgress(35, 'Partial derivative unlocked!', 'calculus2');
        resultEl.textContent = solvedMessage;
        return;
      }
    }

    if (expr.startsWith("gradient(")) {
      const parts = expr.match(/^gradient\((.+),\s*(\[[^\]]*\])\)$/s);
      if (parts) {
        const variables = parts[2].replace(/[[\]]/g, '').split(',').map((v) => v.trim());
        solvedMessage = explainGradient(parts[1], variables);
        awardProgress(45, 'Gradient calculated!', 'calculus2');
        resultEl.textContent = solvedMessage;
        return;
      }
    }

    if (expr.startsWith("taylor(")) {
      const parts = expr.match(/^taylor\((.*),\s*(\w+),\s*([-\d.]+),\s*(\d+)\)$/s);
      if (parts) {
        const fn = parts[1];
        const variable = parts[2];
        const point = parseFloat(parts[3]);
        const order = parseInt(parts[4], 10);
        solvedMessage = explainTaylorSeries(fn, variable, point, order);
        awardProgress(50, 'Taylor series unlocked!', 'calculus2');
        resultEl.textContent = solvedMessage;
        return;
      }
      resultEl.textContent = 'Use syntax: taylor(expression, variable, point, order)';
      setStatus('Syntax check', 'warning');
      return;
    }

    if (expr.startsWith("maclaurin(")) {
      const parts = expr.match(/^maclaurin\((.*),\s*(\w+),\s*(\d+)\)$/s);
      if (parts) {
        const fn = parts[1];
        const variable = parts[2];
        const order = parseInt(parts[3], 10);
        solvedMessage = explainMaclaurin(fn, variable, order);
        awardProgress(45, 'Maclaurin series unlocked!', 'calculus2');
        resultEl.textContent = solvedMessage;
        return;
      }
      resultEl.textContent = 'Use syntax: maclaurin(expression, variable, order)';
      setStatus('Syntax check', 'warning');
      return;
    }

    if (expr.startsWith("powerSeries(")) {
      // Syntax: powerSeries([coeffs], variable, center, order)
      const parts = expr.match(/^powerSeries\(\s*(\[[^\]]*\])\s*,\s*(\w+)\s*,\s*([-\d.]+)\s*,\s*(\d+)\s*\)$/s);
      if (parts) {
        const coeffs = mathInstance.evaluate(parts[1]);   // array of coefficients
        const variable = parts[2];
        const center = parseFloat(parts[3]);
        const order = parseInt(parts[4], 10);

        solvedMessage = explainPowerSeries(coeffs, variable, center, order);
        awardProgress(45, 'Power series expanded!', 'calculus2');
        resultEl.textContent = solvedMessage;
        return;
      }
      resultEl.textContent = 'Use syntax: powerSeries([coeffs], variable, center, order)';
      setStatus('Syntax check', 'warning');
      return;
    }

    if (expr === 'explain power series' || expr === 'powerSeriesConcept()' || expr === 'powerSeriesExplain()') {
      solvedMessage = explainPowerSeriesConcept();
      awardProgress(25, 'Concept unlocked!', 'education');
      resultEl.textContent = solvedMessage;
      return;
    }

    if (expr.startsWith("simplify(")) {
      const parts = expr.match(/^simplify\((.*)\)$/s);
      if (parts) {
        solvedMessage = explainSimplify(parts[1]);
        awardProgress(30, 'Simplified!', 'algebra');
        resultEl.textContent = solvedMessage;
        return;
      }
    }

    const sequenceMatch = expr.match(/^([a-zA-Z]\w*)\(/);
    if (sequenceMatch && window.SEQUENCE_MODE_NAMES?.has(sequenceMatch[1].toLowerCase())) {
      const call = mathInstance.parse(expr);
      if (call.type !== 'FunctionNode') throw new Error('Enter a valid sequence formula call.');
      const values = call.args.map((argument) => argument.compile().evaluate());
      solvedMessage = window.solveSequence(sequenceMatch[1], values);
      awardProgress(35, 'Sequence calculated!', 'sequences');
      resultEl.textContent = solvedMessage;
      return;
    }

    if (expr.startsWith("sum(")) {
      const parts = expr.match(/^sum\((.*),\s*(\w+),\s*(-?\d+),\s*(-?\d+)\)$/s);
      if (parts) {
        const fn = parts[1];
        const variable = parts[2];
        const lower = parseInt(parts[3], 10);
        const upper = parseInt(parts[4], 10);
        solvedMessage = explainSeries(fn, variable, lower, upper, 'sum');
        awardProgress(35, 'Summation solved!', 'sequences');
        resultEl.textContent = solvedMessage;
        return;
      }
    }

    if (expr.startsWith("product(")) {
      const parts = expr.match(/^product\((.*),\s*(\w+),\s*(-?\d+),\s*(-?\d+)\)$/s);
      if (parts) {
        const fn = parts[1];
        const variable = parts[2];
        const lower = parseInt(parts[3], 10);
        const upper = parseInt(parts[4], 10);
        solvedMessage = explainSeries(fn, variable, lower, upper, 'product');
        awardProgress(35, 'Product solved!', 'sequences');
        resultEl.textContent = solvedMessage;
        return;
      }
    }

    const machineLearningMatch = expr.match(/^([a-zA-Z]\w*)\(/);
    if (machineLearningMatch && window.DATA_MINING_MODE_NAMES?.has(machineLearningMatch[1].toLowerCase())) {
      const call = mathInstance.parse(expr);
      if (call.type !== 'FunctionNode') throw new Error('Enter a valid data-mining formula call.');
      const values = call.args.map((argument) => argument.compile().evaluate());
      solvedMessage = window.solveDataMining(machineLearningMatch[1], values);
      awardProgress(40, 'Data-mining formula solved!', 'datamining');
      resultEl.textContent = solvedMessage;
      return;
    }

    if (machineLearningMatch && window.MACHINE_LEARNING_MODE_NAMES?.has(machineLearningMatch[1].toLowerCase())) {
      const call = mathInstance.parse(expr);
      if (call.type !== 'FunctionNode') throw new Error('Enter a valid machine-learning formula call.');
      const values = call.args.map((argument) => argument.compile().evaluate());
      const isMatrixRegression = machineLearningMatch[1].toLowerCase() === 'linearregression' &&
        Array.isArray(values[0]) && values[0].length > 0 && Array.isArray(values[0][0]);
      if (machineLearningMatch[1].toLowerCase() !== 'linearregression' || isMatrixRegression) {
        solvedMessage = window.solveMachineLearning(machineLearningMatch[1], values, mathInstance);
        awardProgress(40, 'Machine-learning formula solved!', 'machinelearning');
        resultEl.textContent = solvedMessage;
        return;
      }
    }

    const statisticsMatch = expr.match(/^([a-zA-Z]\w*)\(/);
    if (statisticsMatch && window.STATISTICS_MODE_NAMES?.has(statisticsMatch[1].toLowerCase())) {
      const call = mathInstance.parse(expr);
      if (call.type !== 'FunctionNode') throw new Error('Enter a valid statistics formula call.');
      const values = call.args.map((argument) => argument.compile().evaluate());
      solvedMessage = window.solveStatistics(statisticsMatch[1], values);
      awardProgress(40, 'Statistics formula solved!', 'statistics');
      resultEl.textContent = solvedMessage;
      return;
    }

    if (expr.startsWith("distributionStats(")) {
      const parts = expr.match(/^distributionStats\((.*),\s*(\w+),\s*(-?[\d.]+),\s*(-?[\d.]+)\)$/s);
      if (parts) {
        const lower = Number(parts[3]);
        const upper = Number(parts[4]);
        solvedMessage = explainDistributionStats(parts[1], parts[2], lower, upper);
        awardProgress(45, 'Distribution analyzed!', 'statistics');
        resultEl.textContent = solvedMessage;
        return;
      }
      resultEl.textContent = 'Use syntax: distributionStats(density, variable, lower, upper)';
      setStatus('Syntax check', 'warning');
      return;
    }

    if (expr.startsWith("factorial(")) {
      const parts = expr.match(/^factorial\((\d+)\)$/);
      if (parts) {
        solvedMessage = explainFactorial(parseInt(parts[1], 10));
        awardProgress(20, 'Factorial found!', 'combinatorics');
        resultEl.textContent = solvedMessage;
        return;
      }
    }

    if (expr.startsWith("permutations(")) {
      const parts = expr.match(/^permutations\((\d+),\s*(\d+)\)$/);
      if (parts) {
        solvedMessage = explainPermutations(parseInt(parts[1], 10), parseInt(parts[2], 10));
        awardProgress(30, 'Permutations counted!', 'combinatorics');
        resultEl.textContent = solvedMessage;
        return;
      }
    }

    if (expr.startsWith("combinations(")) {
      const parts = expr.match(/^combinations\((\d+),\s*(\d+)\)$/);
      if (parts) {
        solvedMessage = explainCombinations(parseInt(parts[1], 10), parseInt(parts[2], 10));
        awardProgress(30, 'Combinations counted!', 'combinatorics');
        resultEl.textContent = solvedMessage;
        return;
      }
    }

    if (expr.startsWith("primeFactors(")) {
      const parts = expr.match(/^primeFactors\((\d+)\)$/);
      if (parts) {
        solvedMessage = explainPrimeFactors(parseInt(parts[1], 10));
        awardProgress(25, 'Factored into primes!', 'numbertheory');
        resultEl.textContent = solvedMessage;
        return;
      }
    }

    if (expr.startsWith("gcd(")) {
      const parts = expr.match(/^gcd\((-?\d+),\s*(-?\d+)\)$/);
      if (parts) {
        solvedMessage = explainGcdLcm(parseInt(parts[1], 10), parseInt(parts[2], 10), 'gcd');
        awardProgress(20, 'GCD found!', 'numbertheory');
        resultEl.textContent = solvedMessage;
        return;
      }
    }

    if (expr.startsWith("lcm(")) {
      const parts = expr.match(/^lcm\((-?\d+),\s*(-?\d+)\)$/);
      if (parts) {
        solvedMessage = explainGcdLcm(parseInt(parts[1], 10), parseInt(parts[2], 10), 'lcm');
        awardProgress(20, 'LCM found!', 'numbertheory');
        resultEl.textContent = solvedMessage;
        return;
      }
    }

    const discreteMatch = expr.match(/^(isPrime|modularPower|eulerPhi|divisorCount|multisetCombinations|starsAndBars|circularPermutations|derangements)\(([^()]*)\)$/i);
    if (discreteMatch) {
      const values = discreteMatch[2].split(',').map((value) => Number(value.trim()));
      if (values.some((value) => !Number.isSafeInteger(value))) throw new Error('Number theory and combinatorics formulas require safe integer arguments.');
      solvedMessage = solveDiscreteFormula(discreteMatch[1].toLowerCase(), values);
      const category = ['isprime', 'modularpower', 'eulerphi', 'divisorcount'].includes(discreteMatch[1].toLowerCase()) ? 'numbertheory' : 'combinatorics';
      awardProgress(30, 'Discrete math formula solved!', category);
      resultEl.textContent = solvedMessage;
      return;
    }

    if (expr.startsWith("dot(")) {
      const parts = expr.match(/^dot\((\[[^\]]*\]),\s*(\[[^\]]*\])\)$/);
      if (parts) {
        const v1 = mathInstance.evaluate(parts[1]);
        const v2 = mathInstance.evaluate(parts[2]);
        solvedMessage = explainVectorOp(v1, v2, 'dot');
        awardProgress(30, 'Dot product mastered!', 'vectors');
        resultEl.textContent = solvedMessage;
        return;
      }
    }

    if (expr.startsWith("cross(")) {
      const parts = expr.match(/^cross\((\[[^\]]*\]),\s*(\[[^\]]*\])\)$/);
      if (parts) {
        const v1 = mathInstance.evaluate(parts[1]);
        const v2 = mathInstance.evaluate(parts[2]);
        solvedMessage = explainVectorOp(v1, v2, 'cross');
        awardProgress(35, 'Cross product mastered!', 'vectors');
        resultEl.textContent = solvedMessage;
        return;
      }
    }

    if (expr.startsWith("magnitude(")) {
      const parts = expr.match(/^magnitude\((\[[^\]]*\])\)$/);
      if (parts) {
        const v = mathInstance.evaluate(parts[1]);
        solvedMessage = explainMagnitude(v);
        awardProgress(25, 'Magnitude measured!', 'vectors');
        resultEl.textContent = solvedMessage;
        return;
      }
    }

    if (expr.startsWith("convert(")) {
      const parts = expr.match(/^convert\((.*),\s*([a-zA-Z°]+)\)$/);
      if (parts) {
        solvedMessage = explainConversion(parts[1].trim(), parts[2].trim());
        awardProgress(20, 'Units converted!', 'units');
        resultEl.textContent = solvedMessage;
        return;
      }
    }

    const res = mathInstance.evaluate(expr);
    const explanation = buildExpressionExplanation(expr, res);
    solvedMessage = `Result: ${formatResult(res)}\nUnits: inferred from the expression; dimensionless when no units are supplied.\n\nStep-by-step explanation:\n${explanation}`;
    awardProgress(25, 'Nice work!', 'arithmetic');
    resultEl.textContent = solvedMessage;

  } catch (err) {
    resultEl.textContent = 'Error: ' + err.message;
    setStatus('Oops', 'warning');
  }
});

function splitFormulaArguments(statement) {
  if (!statement.trim()) return [];
  return statement.split(',').map((value) => Number(value.trim()));
}

function splitNamedFormulaArguments(statement) {
  if (!statement.trim()) return [];

  const argumentsList = [];
  let start = 0;
  let depth = 0;
  let quote = null;
  let escaped = false;

  for (let index = 0; index < statement.length; index++) {
    const character = statement[index];
    if (quote) {
      if (escaped) {
        escaped = false;
      } else if (character === '\\') {
        escaped = true;
      } else if (character === quote) {
        quote = null;
      }
      continue;
    }

    if (character === '"' || character === "'") {
      quote = character;
    } else if (character === '(' || character === '[') {
      depth++;
    } else if (character === ')' || character === ']') {
      depth--;
    } else if (character === ',' && depth === 0) {
      argumentsList.push(statement.slice(start, index));
      start = index + 1;
    }
  }

  argumentsList.push(statement.slice(start));
  return argumentsList;
}

function buildDisciplineStepExplanation(functionName, values, result) {
  const raw = functionName.toLowerCase();
  const aliasMatch = raw.match(/^(civil|mechanical|electrical|computer|chemical|aerospace|biomedical|industrial|environmental|materials)(.*)$/);
  const normalized = aliasMatch ? aliasMatch[2].toLowerCase() : raw;

  const library = {
    bendingstress: { symbol: 'σ', formula: 'σ = M·y / I', unit: 'Pa', overview: 'Bending stress' },
    shearstress: { symbol: 'τ', formula: 'τ = V·Q / (I·t)', unit: 'Pa', overview: 'Shear stress' },
    bearingcapacity: { symbol: 'q', formula: 'q = P / A', unit: 'Pa', overview: 'Bearing capacity' },
    manningvelocity: { symbol: 'v', formula: 'v = (1/n)·R^(2/3)·S^(1/2)', unit: 'm/s', overview: 'Manning velocity' },
    runoff: { symbol: 'Q', formula: 'Q = C·i·A', unit: 'm³/s', overview: 'Runoff flow' },
    culvertflow: { symbol: 'Q', formula: 'Q = A·V', unit: 'm³/s', overview: 'Culvert flow' },
    stress: { symbol: 'σ', formula: 'σ = F / A', unit: 'Pa', overview: 'Normal stress' },
    strain: { symbol: 'ε', formula: 'ε = ΔL / L', unit: 'dimensionless', overview: 'Mechanical strain' },
    youngsmodulus: { symbol: 'E', formula: 'E = σ / ε', unit: 'Pa', overview: 'Young\'s modulus' },
    torsionstress: { symbol: 'τ', formula: 'τ = T·r / J', unit: 'Pa', overview: 'Torsion stress' },
    beamdeflection: { symbol: 'δ', formula: 'δ = P·L^3 / (48·E·I)', unit: 'm', overview: 'Beam deflection' },
    bucklingload: { symbol: 'P_cr', formula: 'P_cr = π²·E·I / L²', unit: 'N', overview: 'Euler buckling load' },
    kineticenergy: { symbol: 'KE', formula: 'KE = 1/2·m·v²', unit: 'J', overview: 'Kinetic energy' },
    shafttorque: { symbol: 'T', formula: 'T = P / ω', unit: 'N·m', overview: 'Shaft torque' },
    ohmslaw: { symbol: 'I', formula: 'I = V / R', unit: 'A', overview: 'Ohm\'s law' },
    electricpower: { symbol: 'P', formula: 'P = V·I', unit: 'W', overview: 'Electrical power' },
    resistance: { symbol: 'R', formula: 'R = ρ·L / A', unit: 'Ω', overview: 'Electrical resistance' },
    capacitance: { symbol: 'C', formula: 'C = Q / V', unit: 'F', overview: 'Capacitance' },
    inductivereactance: { symbol: 'X_L', formula: 'X_L = 2·π·f·L', unit: 'Ω', overview: 'Inductive reactance' },
    impedance: { symbol: 'Z', formula: 'Z = √(R² + X²)', unit: 'Ω', overview: 'Impedance' },
    threephasepower: { symbol: 'P_3φ', formula: 'P_3φ = √3·V·I·PF', unit: 'W', overview: 'Three-phase power' },
    magneticflux: { symbol: 'Φ', formula: 'Φ = B·A', unit: 'Wb', overview: 'Magnetic flux' },
    cpuperformance: { symbol: 'Performance', formula: 'Performance = 1 / t', unit: 'relative units', overview: 'CPU performance' },
    amdahlspeedup: { symbol: 'S', formula: 'S = 1 / ((1-p) + p/s)', unit: 'times', overview: 'Amdahl speedup' },
    memorybandwidth: { symbol: 'BW', formula: 'BW = transfers/s · bytes/transfer', unit: 'B/s', overview: 'Memory bandwidth' },
    networkthroughput: { symbol: 'TP', formula: 'TP = data / time', unit: 'bps', overview: 'Network throughput' },
    shannoncapacity: { symbol: 'C', formula: 'C = B·log₂(1 + SNR)', unit: 'bps', overview: 'Shannon capacity' },
    pipelineefficiency: { symbol: 'η', formula: 'η = useful stages / total stages', unit: 'dimensionless', overview: 'Pipeline efficiency' },
    processorutilization: { symbol: 'U', formula: 'U = busy time / elapsed time', unit: '%', overview: 'Processor utilization' },
    molarity: { symbol: 'M', formula: 'M = mol / L', unit: 'mol/L', overview: 'Molarity' },
    idealgaspressure: { symbol: 'P', formula: 'P·V = n·R·T', unit: 'Pa', overview: 'Ideal gas pressure' },
    enthalpychange: { symbol: 'ΔH', formula: 'ΔH = ΣH_products - ΣH_reactants', unit: 'J/mol', overview: 'Enthalpy change' },
    gibbsfreeenergy: { symbol: 'ΔG', formula: 'ΔG = ΔH - T·ΔS', unit: 'J/mol', overview: 'Gibbs free energy' },
    reactionrate: { symbol: 'r', formula: 'r = k·C^n', unit: 'mol/L·s', overview: 'Reaction rate' },
    arrhenius: { symbol: 'k', formula: 'k = A·e^(-Ea / RT)', unit: 's^-1', overview: 'Arrhenius rate constant' },
    dilution: { symbol: 'C₂', formula: 'C₁V₁ = C₂V₂', unit: 'mol/L', overview: 'Dilution' },
    dynamicpressure: { symbol: 'q', formula: 'q = 1/2·ρ·v²', unit: 'Pa', overview: 'Dynamic pressure' },
    lift: { symbol: 'L', formula: 'L = 1/2·ρ·v²·A·C_L', unit: 'N', overview: 'Lift force' },
    drag: { symbol: 'D', formula: 'D = 1/2·ρ·v²·A·C_D', unit: 'N', overview: 'Drag force' },
    thrusttoweight: { symbol: 'T/W', formula: 'T/W = thrust / weight', unit: 'dimensionless', overview: 'Thrust-to-weight ratio' },
    rocketdeltav: { symbol: 'Δv', formula: 'Δv = I_sp·g₀·ln(m₀/m_f)', unit: 'm/s', overview: 'Rocket delta-v' },
    orbitalvelocity: { symbol: 'v_orbit', formula: 'v_orbit = √(μ / r)', unit: 'm/s', overview: 'Orbital velocity' },
    machnumber: { symbol: 'M', formula: 'M = v / a', unit: 'dimensionless', overview: 'Mach number' },
    bmi: { symbol: 'BMI', formula: 'BMI = m / h²', unit: 'kg/m²', overview: 'Body mass index' },
    bloodflow: { symbol: 'Q', formula: 'Q = ΔP / R', unit: 'mL/s', overview: 'Blood flow' },
    poiseuilleflow: { symbol: 'Q', formula: 'Q = π·ΔP·r⁴ / (8·η·L)', unit: 'm³/s', overview: 'Poiseuille flow' },
    diffusionflux: { symbol: 'J', formula: 'J = -D·dC/dx', unit: 'mol/m²·s', overview: 'Diffusion flux' },
    drugdose: { symbol: 'Dose', formula: 'Dose = C_target·m / F', unit: 'mg', overview: 'Drug dose' },
    oxygendelivery: { symbol: 'DO₂', formula: 'DO₂ = CO·CaO₂', unit: 'mL O₂/min', overview: 'Oxygen delivery' },
    biomedicalstress: { symbol: 'σ', formula: 'σ = F / A', unit: 'Pa', overview: 'Biomechanical stress' },
    takttime: { symbol: 'T_takt', formula: 'T_takt = available time / demand', unit: 'hours', overview: 'Takt time' },
    throughput: { symbol: 'TP', formula: 'TP = completed units / time', unit: 'units/time', overview: 'Throughput' },
    oee: { symbol: 'OEE', formula: 'OEE = availability × performance × quality', unit: '%', overview: 'Overall equipment effectiveness' },
    economicorderquantity: { symbol: 'Q*', formula: 'Q* = √(2·D·S / H)', unit: 'units', overview: 'Economic order quantity' },
    utilization: { symbol: 'U', formula: 'U = actual output / design capacity', unit: '%', overview: 'Utilization' },
    sixsigmazscore: { symbol: 'z', formula: 'z = (LSL - μ) / σ', unit: 'standard deviations', overview: 'Six Sigma z-score' },
    cycletime: { symbol: 'CT', formula: 'CT = work content / stations', unit: 'hours', overview: 'Cycle time' },
    firstorderdecay: { symbol: 'C', formula: 'C = C₀·e^(-k·t)', unit: 'mg/L', overview: 'First-order decay' },
    removalefficiency: { symbol: 'η', formula: 'η = (C_in - C_out) / C_in', unit: '%', overview: 'Removal efficiency' },
    settlingvelocity: { symbol: 'v_s', formula: 'v_s = g·(ρ_p - ρ_f)·d² / (18·μ)', unit: 'm/s', overview: 'Settling velocity' },
    detentiontime: { symbol: 't', formula: 't = V / Q', unit: 's', overview: 'Detention time' },
    massbalance: { symbol: 'M', formula: 'input - output + generation - consumption', unit: 'mass/time', overview: 'Mass balance' },
    airqualityindex: { symbol: 'AQI', formula: 'AQI = interpolation of concentration vs. breakpoint', unit: 'index', overview: 'Air quality index' },
    density: { symbol: 'ρ', formula: 'ρ = m / V', unit: 'kg/m³', overview: 'Density' },
    thermalexpansion: { symbol: 'ΔL', formula: 'ΔL = α·L₀·ΔT', unit: 'm', overview: 'Thermal expansion' },
    fracturestress: { symbol: 'σ_f', formula: 'σ_f = K_IC / (Y·√(π·a))', unit: 'Pa', overview: 'Fracture stress' },
    ruleofmixtures: { symbol: 'P_mix', formula: 'P_mix = f_f·P_f + f_m·P_m', unit: 'property units', overview: 'Rule of mixtures' },
    hardnessconversion: { symbol: 'HV', formula: 'converted hardness = scale conversion', unit: 'HV / MPa', overview: 'Hardness conversion' },
    diffusionlength: { symbol: 'L', formula: 'L = √(D·t)', unit: 'm', overview: 'Diffusion length' }
  };

  const detail = library[normalized] || { symbol: 'Result', formula: 'Use the governing equation', unit: 'units depend on inputs', overview: functionName };
  const unitsText = detail.unit ? ` ${detail.unit}` : '';
  return [
    detail.overview,
    'Step 1: Write the governing equation.',
    `Formula: ${detail.formula}`,
    `Step 2: Substitute the values: ${values.join(', ')}`,
    `Step 3: Calculate the final expression: ${detail.symbol} = ${result}${unitsText}`,
    `Final answer: ${detail.symbol} = ${result}${unitsText}`
  ].join('\n');
}

function awardProgress(points, statusMessage, category = 'general') {
  state.xp += points;
  state.streak += 1;
  state.completedQuests += 1;
  state.categoriesUsed[category] = true;

  if (state.completedQuests >= 3) {
    state.xp += 25;
    state.completedQuests = 0;
    state.streak += 1;
  }

  saveGameState();
  updateGameHud();
  setStatus(statusMessage, 'success');
}

function loadRandomChallenge() {
  const options = [
    'derivative(sin(x), x)',
    'integrate(x^2, x, 0, 1)',
    'limit(sin(x)/x, x, 0)',
    'det([[1,2],[3,4]])',
    'eigenvalues([[2,1],[1,2]])',
    'solveEquation(x^2 - 4 = 0, x)',
    'partial(x^2*y + y^3, x)',
    'gradient(x^2*y + y^3, [x, y])',
    'taylor(sin(x), x, 0, 4)',
    'simplify((x+1)^2 - (x^2+2x+1))',
    'sum(i^2, i, 1, 10)',
    'product(i, i, 1, 6)',
    'stats([4, 8, 15, 16, 23, 42])',
    'permutations(6, 3)',
    'combinations(6, 3)',
    'primeFactors(360)',
    'gcd(48, 18)',
    'lcm(4, 6)',
    'dot([1,2,3], [4,5,6])',
    'cross([1,0,0], [0,1,0])',
    'magnitude([3,4])',
    'convert(5 km, mi)',
    'volumeOfRevolution(x^2, x, 0, 2)',
    'surfaceOfRevolution(x^2, x, 0, 2)',
    'arcLength(x^2, x, 0, 2)',
    'proof((x + 1)^2 = x^2 + 2*x + 1)',
    'proofByInduction(2^n >= n + 1, n, 0)',
    'contrapositive(n^2 % 2 = 0 => n % 2 = 0)',
    'proofByContradiction(x + 1 = x)',
    'proveInequality(x^2 + 1 >= 2*x)',
    'proofByBiconditional(n % 2 = 0 <=> n^2 % 2 = 0)',
    'proofByCases(n^2 % 2 = 0, n, [2,4,6,8], [1,3,5,7])',
    'proofByExhaustion(n^2 >= n, n, [0,1,2,3,4])',
    'disprove(x^2 >= x)',
    'proofByDivisibility(n^3 - n, 6, n, 1)'
  ];
  const randomExpression = options[Math.floor(Math.random() * options.length)];
  exprInput.value = randomExpression;
  setStatus('New quest', 'ready');
}

function setStatus(label, tone) {
  statusBadgeEl.textContent = label;
  statusBadgeEl.className = `status-badge ${tone}`;
}

function updateGameHud() {
  const level = Math.floor(state.xp / 100) + 1;
  xpValueEl.textContent = String(state.xp);
  xpLabelEl.textContent = `${state.xp} XP`;
  levelValueEl.textContent = String(level);
  levelBadgeEl.textContent = `Lvl ${level}`;
  streakValueEl.textContent = String(state.streak);
  missionProgressEl.textContent = `${state.completedQuests}/3`;
  renderAchievements();
}

function renderAchievements() {
  const level = Math.floor(state.xp / 100) + 1;
  const categoryCount = Object.keys(state.categoriesUsed).length;
  const earned = {
    Starter: state.xp >= 25,
    'Graph Explorer': state.xp >= 50,
    'Derivative Pro': state.xp >= 100,
    'Math Master': state.xp >= 250 || level >= 3,
    'Renaissance Solver': categoryCount >= 6
  };

  achievementItems.forEach((item) => {
    const title = item.querySelector('strong')?.textContent || '';
    item.classList.toggle('earned', Boolean(earned[title]));
  });
}

function loadGameState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return {
      xp: Number(saved.xp) || 0,
      streak: Number(saved.streak) || 1,
      completedQuests: Number(saved.completedQuests) || 0,
      categoriesUsed: (saved.categoriesUsed && typeof saved.categoriesUsed === 'object')
        ? saved.categoriesUsed
        : {}
    };
  } catch (error) {
    return { xp: 0, streak: 1, completedQuests: 0, categoriesUsed: {} };
  }
}

function saveGameState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function updatePlotInputHint() {
  const hint = document.getElementById('plotInputHint');
  const inputHints = {
    function: 'Separate function expressions with semicolons.',
    scatter: 'Enter one numeric x, y coordinate pair per point, separated by semicolons (e.g. 1, 2; 3, 5).',
    histogram: 'Enter one or more functions separated by semicolons; the sampled values become the histogram.',
    bar: 'Enter category: value pairs separated by semicolons (e.g. Algebra: 4; Geometry: 6).'
  };
  const inputExamples = {
    function: 'Use ; between functions; parametric curves use x; y pairs',
    scatter: '1, 2; 3, 5; 4, 7',
    histogram: 'sin(x); cos(x)',
    bar: 'Algebra: 4; Geometry: 6; Statistics: 3'
  };
  hint.textContent = inputHints[plotTypeInput.value];
  plotExprInput.placeholder = inputExamples[plotTypeInput.value];
}

function buildReferenceShapes(referenceLineText) {
  const shapes = [];
  const tokens = (referenceLineText || '').split(';').map((item) => item.trim()).filter(Boolean);

  tokens.forEach((token) => {
    const axisMatch = token.match(/^([xy])\s*=\s*([-+]?\d*\.?\d+(?:e[-+]?\d+)?)$/i);
    if (axisMatch) {
      const axis = axisMatch[1].toLowerCase();
      const value = Number(axisMatch[2]);
      if (!Number.isFinite(value)) return;
      if (axis === 'x') {
        shapes.push({
          type: 'line',
          xref: 'x',
          x0: value,
          x1: value,
          yref: 'paper',
          y0: 0,
          y1: 1,
          line: { color: '#fbbf24', width: 1.25, dash: 'dash' }
        });
      } else {
        shapes.push({
          type: 'line',
          xref: 'paper',
          x0: 0,
          x1: 1,
          yref: 'y',
          y0: value,
          y1: value,
          line: { color: '#fbbf24', width: 1.25, dash: 'dash' }
        });
      }
      return;
    }

    const numericValue = Number(token);
    if (Number.isFinite(numericValue)) {
      shapes.push({
        type: 'line',
        xref: 'x',
        x0: numericValue,
        x1: numericValue,
        yref: 'paper',
        y0: 0,
        y1: 1,
        line: { color: '#fbbf24', width: 1.25, dash: 'dash' }
      });
    }
  });

  return shapes;
}

function fitCurrentPlotToData() {
  const chart = plotEl;
  if (!chart || !chart.data || !chart.data.length) {
    setPlotStatus('Plot a function first, then fit the view to the data.');
    return;
  }

  const allNumericX = [];
  const allNumericY = [];
  chart.data.forEach((trace) => {
    const xValues = Array.isArray(trace.x) ? trace.x : [];
    const yValues = Array.isArray(trace.y) ? trace.y : [];
    xValues.forEach((value) => {
      if (Number.isFinite(value)) allNumericX.push(value);
    });
    yValues.forEach((value) => {
      if (Number.isFinite(value)) allNumericY.push(value);
    });
  });

  if (!allNumericX.length && !allNumericY.length) {
    setPlotStatus('No numeric points were found to fit the current chart.');
    return;
  }

  const xMin = Math.min(...allNumericX);
  const xMax = Math.max(...allNumericX);
  const yMin = Math.min(...allNumericY);
  const yMax = Math.max(...allNumericY);

  const xPadding = (xMax - xMin) * 0.1 || 1;
  const yPadding = (yMax - yMin) * 0.1 || 1;

  Plotly.relayout(plotEl, {
    'xaxis.range': [xMin - xPadding, xMax + xPadding],
    'yaxis.range': [Math.min(yMin - yPadding, 0), Math.max(yMax + yPadding, 0)]
  });

  setPlotStatus(`View fit to data: x ∈ [${(xMin - xPadding).toFixed(3)}, ${(xMax + xPadding).toFixed(3)}], y ∈ [${(Math.min(yMin - yPadding, 0)).toFixed(3)}, ${(Math.max(yMax + yPadding, 0)).toFixed(3)}].`);
}

function downloadCurrentPlot() {
  if (!plotEl || !plotEl.data || !plotEl.data.length) {
    setPlotStatus('Plot a graph before downloading it.');
    return;
  }

  Plotly.downloadImage(plotEl, {
    format: 'png',
    filename: 'brain-boost-graph',
    width: 1200,
    height: 720,
    scale: 2
  });
}

function analyzeSampledCurve(xValues, yValues) {
  const maxima = [];
  const minima = [];
  let signedArea = 0;
  let absoluteArea = 0;
  let startSlope = null;
  let endSlope = null;
  let steepestSlope = null;

  for (let index = 0; index < yValues.length - 1; index += 1) {
    const left = yValues[index];
    const right = yValues[index + 1];
    if (left === null || right === null) continue;

    const width = xValues[index + 1] - xValues[index];
    const slope = (right - left) / width;
    if (index === 0) startSlope = slope;
    endSlope = slope;
    if (steepestSlope === null || Math.abs(slope) > Math.abs(steepestSlope.value)) {
      steepestSlope = { value: slope, x: (xValues[index] + xValues[index + 1]) / 2 };
    }
    signedArea += ((left + right) / 2) * width;
    absoluteArea += ((Math.abs(left) + Math.abs(right)) / 2) * width;
  }

  for (let index = 1; index < yValues.length - 1;) {
    if (yValues[index] === null) {
      index += 1;
      continue;
    }

    let end = index;
    while (end + 1 < yValues.length && yValues[end + 1] === yValues[index]) end += 1;
    const previous = yValues[index - 1];
    const next = yValues[end + 1];
    if (previous !== null && next !== null) {
      const point = { x: (xValues[index] + xValues[end]) / 2, y: yValues[index] };
      if (point.y >= previous && point.y >= next && (point.y > previous || point.y > next)) {
        maxima.push(point);
      } else if (point.y <= previous && point.y <= next && (point.y < previous || point.y < next)) {
        minima.push(point);
      }
    }
    index = end + 1;
  }

  return { maxima, minima, signedArea, absoluteArea, startSlope, endSlope, steepestSlope };
}

function formatGraphNumber(value) {
  return Number(value.toPrecision(5)).toString();
}

// Newton’s method solver
function newtonSolve(fnStr, variable, guess = 1) {
  const f = (x) => mathInstance.evaluate(fnStr, { [variable]: x });
  const df = (x) => mathInstance.derivative(fnStr, variable).evaluate({ [variable]: x });
  let x = guess;
  for (let i = 0; i < 20; i++) {
    x = x - f(x) / df(x);
  }
  return x;
}

// Plotting
function plotFunction() {
  if (plotInsightsEl) plotInsightsEl.textContent = '';
  const rawExpressions = plotExprInput.value.split(';').map((expression) => expression.trim());
  const variable = plotVariableInput.value.trim();
  const lower = Number(plotMinInput.value);
  const upper = Number(plotMaxInput.value);
  const mode = plotModeInput.value;
  const plotType = plotTypeInput.value;
  const pointCount = Number(plotPointsInput.value);
  const scale = plotScaleInput.value;
  const xScale = plotXScaleInput ? plotXScaleInput.value : 'linear';

  const expressions = rawExpressions.filter(Boolean);
  const dataChart = plotType === 'scatter' || plotType === 'bar';
  const showAxes = plotGridToggleInput ? plotGridToggleInput.checked : true;
  const referenceShapes = buildReferenceShapes(plotReferenceLinesInput ? plotReferenceLinesInput.value : '');

  if (dataChart && mode !== 'function') {
    clearPlot();
    setPlotStatus('Scatterplots and bar charts use their own data format; select Function for math mode.');
    return;
  }

  if (plotType === 'function' && !/^(?:\w+|\([\w,\s]+\))$/.test(variable) && variable !== 't') {
    clearPlot();
    setPlotStatus('Enter a valid variable name for the graph.');
    return;
  }

  if (!dataChart && (!Number.isFinite(lower) || !Number.isFinite(upper) || lower >= upper)) {
    clearPlot();
    setPlotStatus('The start of the range must be less than its end.');
    return;
  }
  if (!dataChart && (mode === 'area' || mode === 'parametric' || mode === 'polar') && (scale === 'log' || xScale === 'log')) {
    clearPlot();
    setPlotStatus('Area/parametric/polar modes require linear x and y scales.');
    return;
  }
  if (plotType === 'histogram' && (mode === 'parametric' || mode === 'polar')) {
    clearPlot();
    setPlotStatus('Histograms require a Cartesian function, derivative, or area mode.');
    return;
  }
  if (plotType === 'bar' && scale === 'log') {
    clearPlot();
    setPlotStatus('Bar charts require a linear y-scale so zero and negative values remain visible.');
    return;
  }
  if (plotType === 'bar' && xScale === 'log') {
    clearPlot();
    setPlotStatus('Bar charts require a linear x-scale because categories are not numeric logarithmic values.');
    return;
  }
  if (!dataChart && xScale === 'log' && (lower <= 0 || upper <= 0)) {
    clearPlot();
    setPlotStatus('Logarithmic x-scale requires positive values for the full graph range.');
    return;
  }

  try {
    if (plotType === 'scatter') {
      const points = expressions.map((entry, index) => {
        const coordinates = entry.split(',').map((coordinate) => coordinate.trim());
        if (coordinates.length !== 2) {
          throw new Error(`Scatter point ${index + 1} must be an x, y pair, like 1, 2.`);
        }
        const [x, y] = coordinates.map(Number);
        if (!Number.isFinite(x) || !Number.isFinite(y)) {
          throw new Error(`Scatter point ${index + 1} must contain two finite numbers.`);
        }
        return { x, y };
      });
      if (!points.length) throw new Error('Enter at least one x, y coordinate pair.');
      if (xScale === 'log' && points.some(({ x }) => x <= 0)) {
        throw new Error('Logarithmic x-scale requires every scatterplot x value to be positive.');
      }
      if (scale === 'log' && points.some(({ y }) => y <= 0)) {
        throw new Error('Logarithmic y-scale requires every scatterplot y value to be positive.');
      }
      Plotly.react(plotEl, [{
        x: points.map(({ x }) => x),
        y: points.map(({ y }) => y),
        type: 'scatter',
        mode: 'markers',
        name: 'Data points',
        marker: { color: '#38bdf8', size: 10, line: { color: '#e0f2fe', width: 1 } }
      }], {
        margin: { top: 24, right: 24, bottom: 48, left: 56 },
        paper_bgcolor: 'transparent',
        plot_bgcolor: '#020617',
        font: { color: '#cbd5e1' },
        hovermode: 'closest',
        showlegend: false,
        shapes: referenceShapes,
        xaxis: { title: 'x', type: xScale, gridcolor: '#334155', zerolinecolor: '#64748b', showgrid: showAxes, zeroline: showAxes, showline: showAxes, showspikes: true, spikemode: 'across' },
        yaxis: { title: 'y', type: scale, gridcolor: '#334155', zerolinecolor: '#64748b', showgrid: showAxes, zeroline: showAxes, showline: showAxes, showspikes: true, spikemode: 'across' },
        uirevision: `${plotExprInput.value}:${plotType}:${xScale}:${scale}`
      }, { responsive: true, displaylogo: false, scrollZoom: true, modeBarButtonsToRemove: ['lasso2d', 'select2d'] });
      setPlotStatus(`Scatterplot: ${points.length} data point(s), ${xScale} x-scale, ${scale} y-scale.`);
      state.xp += 15;
      saveGameState();
      updateGameHud();
      setStatus('Graph unlocked', 'success');
      return;
    }

    if (plotType === 'bar') {
      const entries = expressions.map((entry, index) => {
        const separatorIndex = entry.lastIndexOf(':');
        if (separatorIndex < 1) {
          throw new Error(`Bar chart entry ${index + 1} must be a category: value pair, like Algebra: 4.`);
        }
        const category = entry.slice(0, separatorIndex).trim();
        const value = Number(entry.slice(separatorIndex + 1).trim());
        if (!category || !Number.isFinite(value)) {
          throw new Error(`Bar chart entry ${index + 1} must have a category and a finite numeric value.`);
        }
        return { category, value };
      });
      if (!entries.length) throw new Error('Enter at least one category: value pair.');
      Plotly.react(plotEl, [{
        x: entries.map(({ category }) => category),
        y: entries.map(({ value }) => value),
        type: 'bar',
        name: 'Values',
        marker: { color: '#a78bfa', line: { color: '#ddd6fe', width: 1 } }
      }], {
        margin: { top: 24, right: 24, bottom: 64, left: 56 },
        paper_bgcolor: 'transparent',
        plot_bgcolor: '#020617',
        font: { color: '#cbd5e1' },
        showlegend: false,
        shapes: referenceShapes,
        xaxis: { title: 'Category', type: 'category', gridcolor: '#334155', zerolinecolor: '#64748b', showgrid: showAxes, zeroline: showAxes, showline: showAxes },
        yaxis: { title: 'Value', gridcolor: '#334155', zerolinecolor: '#64748b', showgrid: showAxes, zeroline: showAxes, showline: showAxes },
        uirevision: `${plotExprInput.value}:${plotType}`
      }, { responsive: true, displaylogo: false, scrollZoom: true, modeBarButtonsToRemove: ['lasso2d', 'select2d'] });
      setPlotStatus(`Bar chart: ${entries.length} category value(s).`);
      state.xp += 15;
      saveGameState();
      updateGameHud();
      setStatus('Graph unlocked', 'success');
      return;
    }

    const step = (upper - lower) / (pointCount - 1);
    const palette = ['#38bdf8', '#fb7185', '#a3e635', '#fbbf24', '#c084fc', '#2dd4bf'];
    const traces = [];
    let rootCount = 0;

    if (mode === 'parametric') {
      if (expressions.length < 2 || expressions.length > 6 || expressions.length % 2 !== 0) {
        clearPlot();
        setPlotStatus('Parametric mode expects 2, 4, or 6 functions (x(t); y(t) per curve), like cos(t); sin(t); 2*cos(t); 2*sin(t).');
        return;
      }

      for (let curveIndex = 0; curveIndex < expressions.length; curveIndex += 2) {
        const coordinateExpressions = expressions.slice(curveIndex, curveIndex + 2);
        const definitions = coordinateExpressions.map((expression) =>
          expression.match(/^([xy])\s*\(\s*([A-Za-z]\w*)\s*\)\s*=\s*(.+)$/i)
        );
        const hasDefinitions = definitions.some(Boolean);
        if (hasDefinitions && definitions.some((definition) => !definition)) {
          throw new Error('Define both coordinates for each curve, like x(t) = cos(t); y(t) = sin(t), or enter pairs like cos(t); sin(t).');
        }
        if (hasDefinitions && (
          definitions[0][1].toLowerCase() !== 'x' ||
          definitions[1][1].toLowerCase() !== 'y' ||
          definitions[0][2] !== definitions[1][2]
        )) {
          throw new Error('Each parametric curve must define x(parameter) followed by y(parameter), using the same parameter.');
        }

        const xExpr = hasDefinitions ? definitions[0][3].trim() : coordinateExpressions[0];
        const yExpr = hasDefinitions ? definitions[1][3].trim() : coordinateExpressions[1];
        const parameterVariable = hasDefinitions ? definitions[0][2] : variable;
        const xValues = [];
        const yValues = [];
        for (let index = 0; index < pointCount; index += 1) {
          const parameter = lower + index * step;
          const scope = { [parameterVariable]: parameter, t: parameter };
          const x = Number(mathInstance.evaluate(xExpr, scope));
          const y = Number(mathInstance.evaluate(yExpr, scope));
          if (Number.isFinite(x) && Number.isFinite(y)) {
            xValues.push(x);
            yValues.push(y);
          }
        }
        if (!xValues.length) throw new Error(`No valid parametric points were found for ${xExpr} and ${yExpr} in this range.`);
        traces.push({
          x: xValues,
          y: yValues,
          type: 'scatter',
          mode: 'lines',
          name: `${xExpr}, ${yExpr}`,
          line: { color: palette[(curveIndex / 2) % palette.length], width: 2 }
        });
      }
      Plotly.react(plotEl, traces, {
        margin: { top: 24, right: 24, bottom: 48, left: 56 },
        paper_bgcolor: 'transparent',
        plot_bgcolor: '#020617',
        font: { color: '#cbd5e1' },
        hovermode: 'closest',
        showlegend: true,
        legend: { orientation: 'h', y: 1.12, x: 0 },
        shapes: referenceShapes,
        xaxis: { title: 'x', type: xScale, gridcolor: '#334155', zerolinecolor: '#64748b', showgrid: showAxes, zeroline: showAxes, showline: showAxes, showspikes: true, spikemode: 'across' },
        yaxis: { title: 'y', type: scale, gridcolor: '#334155', zerolinecolor: '#64748b', showgrid: showAxes, zeroline: showAxes, showline: showAxes, showspikes: true, spikemode: 'across' },
        uirevision: `${expressions.join(';')}:${variable}:${lower}:${upper}:${mode}:${pointCount}:${scale}`
      }, { responsive: true, displaylogo: false, scrollZoom: true, modeBarButtonsToRemove: ['lasso2d', 'select2d'] });
      setPlotStatus(`Parametric: ${traces.length} curve(s) traced over [${lower}, ${upper}] with ${pointCount} samples each.`);
      state.xp += 15;
      saveGameState();
      updateGameHud();
      setStatus('Graph unlocked', 'success');
      return;
    }

    if (!expressions.length) expressions.push('x');

    if (mode === 'polar') {
      if (!expressions.length || expressions.length > 6) {
        clearPlot();
        setPlotStatus('Polar mode expects 1 to 6 semicolon-separated radius functions.');
        return;
      }
      expressions.forEach((expression, expressionIndex) => {
        const thetaValues = [];
        const rValues = [];
        for (let index = 0; index < pointCount; index += 1) {
          const theta = lower + index * step;
          const r = Number(mathInstance.evaluate(expression, { [variable]: theta }));
          if (Number.isFinite(r)) {
            const x = r * Math.cos(theta);
            const y = r * Math.sin(theta);
            thetaValues.push(x);
            rValues.push(y);
          }
        }
        if (!thetaValues.length) throw new Error(`No valid polar points were found for ${expression} in this range.`);
        traces.push({
          x: thetaValues,
          y: rValues,
          type: 'scatter',
          mode: 'lines',
          name: `r(${variable}) = ${expression}`,
          line: { color: palette[expressionIndex], width: 2 }
        });
      });
      Plotly.react(plotEl, traces, {
        margin: { top: 24, right: 24, bottom: 48, left: 56 },
        paper_bgcolor: 'transparent',
        plot_bgcolor: '#020617',
        font: { color: '#cbd5e1' },
        hovermode: 'closest',
        showlegend: true,
        legend: { orientation: 'h', y: 1.12, x: 0 },
        shapes: referenceShapes,
        xaxis: { title: 'x', type: xScale, gridcolor: '#334155', zerolinecolor: '#64748b', showgrid: showAxes, zeroline: showAxes, showline: showAxes, showspikes: true, spikemode: 'across' },
        yaxis: { title: 'y', type: scale, gridcolor: '#334155', zerolinecolor: '#64748b', showgrid: showAxes, zeroline: showAxes, showline: showAxes, showspikes: true, spikemode: 'across' },
        uirevision: `${expressions.join(';')}:${variable}:${lower}:${upper}:${mode}:${pointCount}:${scale}`
      }, { responsive: true, displaylogo: false, scrollZoom: true, modeBarButtonsToRemove: ['lasso2d', 'select2d'] });
      setPlotStatus(`Polar: ${traces.length} curve(s) traced over ${variable} ∈ [${lower}, ${upper}] with ${pointCount} samples each.`);
      state.xp += 15;
      saveGameState();
      updateGameHud();
      setStatus('Graph unlocked', 'success');
      return;
    }

    if (!expressions.length || expressions.length > 6 || !/^\w+$/.test(variable)) {
      clearPlot();
      setPlotStatus('Enter 1 to 6 semicolon-separated functions and a valid variable name.');
      return;
    }

    const stepData = (upper - lower) / (pointCount - 1);
    const traces2 = [];
    const curveSummaries = [];

    expressions.forEach((expression, expressionIndex) => {
      const compiled = mode === 'derivative'
        ? mathInstance.derivative(expression, variable).compile()
        : mathInstance.compile(expression);
      const xValues = [];
      const yValues = [];

      for (let index = 0; index < pointCount; index += 1) {
        const x = xScale === 'log'
          ? lower * Math.pow(upper / lower, index / (pointCount - 1))
          : lower + index * stepData;
        let y;
        try {
          y = compiled.evaluate({ [variable]: x });
        } catch (error) {
          y = NaN;
        }
        xValues.push(x);
        const finiteValue = typeof y === 'number' && Number.isFinite(y) ? y : null;
        yValues.push(scale === 'log' && finiteValue !== null && finiteValue <= 0 ? null : finiteValue);
      }

      if (!yValues.some((value) => value !== null)) {
        throw new Error(scale === 'log'
          ? `No positive real values were found for ${expression} in this range. Logarithmic y-scale requires positive outputs.`
          : `No real values were found for ${expression} in this range.`);
      }

      const traceName = mode === 'derivative' ? `d/d${variable} (${expression})` : expression;
      traces2.push({
        name: traceName,
        ...(plotType === 'histogram'
          ? {
            x: yValues.filter((value) => value !== null),
            type: 'histogram',
            marker: { color: palette[expressionIndex], line: { color: '#020617', width: 1 } },
            opacity: 0.8
          }
          : {
            x: xValues,
            y: yValues,
            type: 'scatter',
            mode: plotType === 'scatter' ? 'markers' : 'lines',
            ...(plotType === 'scatter'
              ? { marker: { color: mode === 'area' ? '#fbbf24' : palette[expressionIndex], size: 6 } }
              : { line: { color: mode === 'area' ? '#fbbf24' : palette[expressionIndex], width: 2 } }),
            ...(mode === 'area' && plotType === 'function'
              ? { fill: 'tozeroy', fillcolor: 'rgba(251, 191, 36, 0.18)' }
              : {})
          })
      });

      const roots = [];
      for (let index = 1; index < pointCount; index += 1) {
        const left = yValues[index - 1];
        const right = yValues[index];
        if (left === null || right === null) continue;
        if (left === 0) roots.push(xValues[index - 1]);
        else if (left * right < 0) roots.push(xValues[index - 1] - left * stepData / (right - left));
        if (index === pointCount - 1 && right === 0) roots.push(xValues[index]);
      }
      const uniqueRoots = roots.filter((root, index) => index === 0 || Math.abs(root - roots[index - 1]) > stepData / 2);
      rootCount += uniqueRoots.length;
      if (plotType === 'function') {
        const analysis = analyzeSampledCurve(xValues, yValues);
        curveSummaries.push({ expression, ...analysis });

        if (analysis.maxima.length) {
          traces2.push({
            x: analysis.maxima.map(({ x }) => x),
            y: analysis.maxima.map(({ y }) => y),
            type: 'scatter',
            mode: 'markers',
            name: `Local maxima (${expression})`,
            marker: { color: palette[expressionIndex], size: 10, symbol: 'triangle-up', line: { color: '#fff', width: 1 } },
            hovertemplate: `Local maximum<br>${variable} = %{x:.5g}<br>y = %{y:.5g}<extra>${expression}</extra>`
          });
        }
        if (analysis.minima.length) {
          traces2.push({
            x: analysis.minima.map(({ x }) => x),
            y: analysis.minima.map(({ y }) => y),
            type: 'scatter',
            mode: 'markers',
            name: `Local minima (${expression})`,
            marker: { color: palette[expressionIndex], size: 10, symbol: 'triangle-down', line: { color: '#fff', width: 1 } },
            hovertemplate: `Local minimum<br>${variable} = %{x:.5g}<br>y = %{y:.5g}<extra>${expression}</extra>`
          });
        }
      }
      if (plotType === 'function' && uniqueRoots.length && scale === 'linear') {
        traces2.push({
          x: uniqueRoots,
          y: uniqueRoots.map(() => 0),
          type: 'scatter',
          mode: 'markers',
          name: mode === 'derivative' ? 'Stationary points' : 'X-intercepts',
          legendgroup: `roots-${expressionIndex}`,
          marker: { color: palette[expressionIndex], size: 9, symbol: 'circle-open', line: { width: 2 } },
          hovertemplate: `${variable} = %{x:.5g}<br>y = 0<extra>${expression}</extra>`
        });
      }
    });

    const graphTitle = expressions.length === 1 ? expressions[0] : `${expressions.length} functions`;
    Plotly.react(plotEl, traces2, {
      margin: { top: 24, right: 24, bottom: 48, left: 56 },
      paper_bgcolor: 'transparent',
      plot_bgcolor: '#020617',
      font: { color: '#cbd5e1' },
      hovermode: 'x unified',
      showlegend: true,
      legend: { orientation: 'h', y: 1.12, x: 0 },
      shapes: referenceShapes,
      xaxis: { title: plotType === 'histogram' ? 'Function values' : variable, type: xScale, gridcolor: '#334155', zerolinecolor: '#64748b', showgrid: showAxes, zeroline: showAxes, showline: showAxes, showspikes: true, spikemode: 'across' },
      yaxis: { title: plotType === 'histogram' ? 'Frequency' : mode === 'derivative' ? `d/d${variable} (${graphTitle})` : graphTitle, type: scale, gridcolor: '#334155', zerolinecolor: '#64748b', showgrid: showAxes, zeroline: showAxes, showline: showAxes, showspikes: true, spikemode: 'across' },
      uirevision: `${expressions.join(';')}:${variable}:${lower}:${upper}:${mode}:${plotType}:${pointCount}:${xScale}:${scale}`
    }, { responsive: true, displaylogo: false, scrollZoom: true, modeBarButtonsToRemove: ['lasso2d', 'select2d'] });
    const modeLabel = mode === 'derivative' ? 'Derivative' : mode === 'area' ? 'Area' : mode === 'parametric' ? 'Parametric' : mode === 'polar' ? 'Polar' : 'Function';
    const interceptNote = scale === 'log' ? '; intercept markers require linear y-scale' : '';
    const plotTypeLabel = plotType === 'scatter' ? 'Scatterplot' : plotType === 'histogram' ? 'Histogram' : modeLabel;
    const graphSummary = plotType === 'histogram'
      ? `${expressions.length} function(s), up to ${pointCount} observations each`
      : `${expressions.length} function(s), ${pointCount} samples`;
    const rootSummary = plotType === 'function'
      ? `; ${rootCount} ${mode === 'derivative' ? 'stationary point(s)' : 'x-intercept(s)'} detected${interceptNote}`
      : '';
    setPlotStatus(`${plotTypeLabel}: ${graphSummary}, ${xScale} x-scale, ${scale} y-scale${rootSummary} over [${lower}, ${upper}].`);
    if (plotInsightsEl) {
      plotInsightsEl.textContent = curveSummaries.map((summary) => {
        const maxima = summary.maxima.length
          ? summary.maxima.map(({ x, y }) => `(${formatGraphNumber(x)}, ${formatGraphNumber(y)})`).join(', ')
          : 'none';
        const minima = summary.minima.length
          ? summary.minima.map(({ x, y }) => `(${formatGraphNumber(x)}, ${formatGraphNumber(y)})`).join(', ')
          : 'none';
        const slopeAtStart = summary.startSlope === null ? 'unavailable' : formatGraphNumber(summary.startSlope);
        const slopeAtEnd = summary.endSlope === null ? 'unavailable' : formatGraphNumber(summary.endSlope);
        const steepestSlope = summary.steepestSlope
          ? `${formatGraphNumber(summary.steepestSlope.value)} near ${variable}=${formatGraphNumber(summary.steepestSlope.x)}`
          : 'unavailable';
        return `${summary.expression}: local maxima ${maxima}; local minima ${minima}; slope near start ${slopeAtStart}, near end ${slopeAtEnd}; steepest sampled slope ${steepestSlope}; signed area ≈ ${formatGraphNumber(summary.signedArea)}, absolute area ≈ ${formatGraphNumber(summary.absoluteArea)} (trapezoidal estimate).`;
      }).join('\n');
    }
    state.xp += 15;
    saveGameState();
    updateGameHud();
    setStatus('Graph unlocked', 'success');
  } catch (error) {
    clearPlot();
    const chartLabel = plotType === 'scatter' ? 'scatterplot' : plotType === 'bar' ? 'bar chart' : 'function';
    setPlotStatus(`Unable to plot ${chartLabel}: ${error.message}`);
    setStatus('Plot error', 'warning');
  }
}

function clearPlot() {
  if (plotEl && plotEl.data) {
    Plotly.purge(plotEl);
  }
  if (plotInsightsEl) plotInsightsEl.textContent = '';
}

function setPlotStatus(message) {
  plotStatusEl.textContent = message;
}

function explainDerivative(expression, variable) {
  const derivative = mathInstance.derivative(expression, variable).toString();
  return `Function: f(${variable}) = ${expression}\nDerivative: f'(${variable}) = ${derivative}\nUnits: function-output units per ${variable}-unit.`;
}

function explainDeterminant(matrix) {
  const det = mathInstance.det(matrix);
  const matrixText = formatMatrix(matrix);
  const steps = [
    `Matrix A = ${matrixText}`,
    'Step 1: Compute det(A)',
    'Step 2: Use the determinant rule for the matrix size',
    'Step 3: Simplify the product terms'
  ];

  if (Array.isArray(matrix) && matrix.length === 2 && matrix[0].length === 2) {
    const [[a, b], [c, d]] = matrix;
    steps.push(`Formula: det(A) = ad - bc`);
    steps.push(`= (${a} × ${d}) - (${b} × ${c})`);
    steps.push(`= ${a * d} - ${b * c}`);
  }

  steps.push(`Result: det(A) = ${formatResult(det)}`);
  return steps.join('\n');
}

function explainEigenvalues(matrix) {
  const eigen = mathInstance.eigs(matrix);
  const eigenValues = Array.isArray(eigen.values) ? eigen.values : [eigen.values];
  const matrixText = formatMatrix(matrix);
  const stepList = [
    `Matrix A = ${matrixText}`,
    'Step 1: Solve det(A - λI) = 0',
    'Step 2: Find the characteristic equation',
    `Step 3: Solve for λ values`
  ];

  stepList.push(`Eigenvalues: ${formatResult(eigenValues)}`);
  return stepList.join('\n');
}

function explainInverse(matrix) {
  const det = mathInstance.det(matrix);
  const inverse = mathInstance.inv(matrix);
  const matrixText = formatMatrix(matrix);
  const steps = [
    `Matrix A = ${matrixText}`,
    `Step 1: Compute det(A) = ${formatResult(det)}`,
    'Step 2: Check whether det(A) ≠ 0',
    'Step 3: Form the inverse using the matrix inverse rule',
    `A⁻¹ = ${formatMatrix(inverse)}`
  ];

  if (Array.isArray(matrix) && matrix.length === 2 && matrix[0].length === 2) {
    const [[a, b], [c, d]] = matrix;
    steps.splice(2, 0, `For a 2×2 matrix: A⁻¹ = 1/(ad - bc) × [[d, -b], [-c, a]]`);
    steps.push(`= 1/(${a * d - b * c}) × [[${d}, ${-b}], [${-c}, ${a}]]`);
  }

  steps.push(`Result: A⁻¹ = ${formatMatrix(inverse)}`);
  return steps.join('\n');
}

function formatMatrix(matrix) {
  return JSON.stringify(matrix);
}

function numericIntegral(expression, variable, lower, upper, steps) {
  const width = (upper - lower) / steps;
  let total = 0;

  for (let index = 0; index <= steps; index += 1) {
    const x = lower + index * width;
    const value = mathInstance.evaluate(expression, { [variable]: x });
    const weight = index === 0 || index === steps ? 1 : index % 2 === 0 ? 2 : 4;
    total += weight * value;
  }

  return (total * width) / 3;
}

function tripleIntegral(fn, xRange, yRange, zRange, steps) {
  const xStep = (xRange[1] - xRange[0]) / steps;
  const yStep = (yRange[1] - yRange[0]) / steps;
  const zStep = (zRange[1] - zRange[0]) / steps;
  let total = 0;

  for (let xIndex = 0; xIndex < steps; xIndex += 1) {
    for (let yIndex = 0; yIndex < steps; yIndex += 1) {
      for (let zIndex = 0; zIndex < steps; zIndex += 1) {
        total += fn(
          xRange[0] + (xIndex + 0.5) * xStep,
          yRange[0] + (yIndex + 0.5) * yStep,
          zRange[0] + (zIndex + 0.5) * zStep
        );
      }
    }
  }

  return total * xStep * yStep * zStep;
}

function findRootsInInterval(fnStr, variable, lower, upper, samples = 200) {
  const f = (x) => mathInstance.evaluate(fnStr, { [variable]: x });
  const roots = [];
  const step = (upper - lower) / samples;
  let prevX = lower;
  let prevY = f(prevX);

  for (let i = 1; i <= samples; i++) {
    const x = lower + i * step;
    const y = f(x);

    if (prevY === 0) {
      roots.push(prevX);
    } else if (y === 0) {
      roots.push(x);
    } else if (prevY * y < 0) {
      const mid = (prevX + x) / 2;
      const root = newtonSolve(fnStr, variable, mid);
      if (!Number.isNaN(root)) {
        if (!roots.some((r) => Math.abs(r - root) < 1e-4)) {
          roots.push(root);
        }
      }
    }

    prevX = x;
    prevY = y;
  }

  return roots;
}

function explainGreensTheorem(P, Q, region) {
  const dQdx = mathInstance.derivative(Q, 'x').toString();
  const dPdy = mathInstance.derivative(P, 'y').toString();
  const curl2D = mathInstance.simplify(`(${dQdx}) - (${dPdy})`).toString();

  return [
    "Green’s Theorem:",
    `Vector field F = <${P}, ${Q}>`,
    `Region: ${region}`,
    "Statement: ∬_R (∂Q/∂x - ∂P/∂y) dA = ∮_∂R (P dx + Q dy)",
    `∂Q/∂x = ${dQdx}`,
    `∂P/∂y = ${dPdy}`,
    `Integrand: ${curl2D}`,
    "Conclusion: Green’s theorem relates the double integral of curl(F) over R to the line integral around ∂R."
  ].join("\n");
}

function explainStokesTheorem(F, surface) {
  return [
    "Stokes’ Theorem:",
    `Vector field F = ${F}`,
    `Surface: ${surface}`,
    "Statement: ∬_S (curl F) · dS = ∮_∂S F · dr",
    "Step 1: Compute curl(F) = ∇ × F",
    "Step 2: Integrate curl(F) over surface S",
    "Step 3: Relate to line integral of F around boundary ∂S",
    "Conclusion: Stokes’ theorem generalizes Green’s theorem to 3D surfaces."
  ].join("\n");
}

function explainIntegrationByParts(u, dv, variable) {
  // Differentiate u
  const du = mathInstance.derivative(u, variable).toString();

  // Approximate v = ∫ dv dx using numeric integration
  const vApprox = numericIntegral(dv, variable, 0, 1, 500); 
  // (You can adjust bounds or let user specify them)

  return [
    "Integration by Parts:",
    `u = ${u}, dv = ${dv}`,
    `du = ${du}, v ≈ ${vApprox}`,
    "Formula: ∫ u dv = u·v - ∫ v du",
    `Result: ${u} * (${vApprox}) - ∫(${vApprox}) * (${du}) d${variable}`
  ].join("\n");
}

function solveNonlinearSystem(equations, variables, initialGuess) {
  const maxIter = 20;
  const eps = 1e-6;
  let x = [...initialGuess];

  const F = (vec) => equations.map((eq) => {
    const [left, right] = eq.split('=');
    const fnStr = `(${left}) - (${right})`;
    const scope = {};
    variables.forEach((v, i) => { scope[v] = vec[i]; });
    return mathInstance.evaluate(fnStr, scope);
  });

  const jacobian = (vec) => {
    const n = variables.length;
    const m = equations.length;
    const J = Array.from({ length: m }, () => Array(n).fill(0));
    const f0 = F(vec);

    for (let j = 0; j < n; j++) {
      const vecPerturbed = [...vec];
      vecPerturbed[j] += eps;
      const fPerturbed = F(vecPerturbed);
      for (let i = 0; i < m; i++) {
        J[i][j] = (fPerturbed[i] - f0[i]) / eps;
      }
    }

    return J;
  };

  for (let iter = 0; iter < maxIter; iter++) {
    const fVal = F(x);
    const J = jacobian(x);
    const delta = mathInstance.multiply(
      mathInstance.inv(J),
      fVal.map((v) => -v)
    );
    x = x.map((xi, i) => xi + delta[i]);
    if (Math.max(...delta.map((d) => Math.abs(d))) < 1e-8) break;
  }

  return x;
}




function formatResult(value) {
  if (Array.isArray(value)) {
    return JSON.stringify(value);
  }
  if (value && typeof value.toString === 'function') {
    return value.toString();
  }
  return String(value);
}

function buildExpressionExplanation(expression, result) {
  return `Evaluate ${expression} using standard mathematical precedence.\nResult: ${formatResult(result)}`;
}

// ---------- Volume, surface area, and boundary (solids/curves of revolution) ----------

function explainVolumeOfRevolution(fn, variable, lower, upper) {
  const integrand = `(${fn})^2`;
  const integralValue = numericIntegral(integrand, variable, lower, upper, 1000);

  if (!Number.isFinite(integralValue)) {
    return singularityMessage(fn, variable, lower, upper);
  }

  const volume = Math.PI * integralValue;

  return [
    `Function: f(${variable}) = ${fn}, revolved around the ${variable}-axis from ${variable} = ${lower} to ${upper}`,
    `Formula (disk method): V = π ∫ [f(${variable})]² d${variable}`,
    `Step 1: Square the function → [f(${variable})]² = (${fn})²`,
    `Step 2: Integrate numerically from ${lower} to ${upper} → ∫ ≈ ${formatResult(integralValue)}`,
    `Step 3: Multiply by π`,
    `Result: V ≈ ${formatResult(volume)}`
  ].join('\n');
}

function explainSurfaceOfRevolution(fn, variable, lower, upper) {
  const derivative = mathInstance.derivative(fn, variable).toString();
  const integrand = `(${fn}) * sqrt(1 + (${derivative})^2)`;
  const integralValue = numericIntegral(integrand, variable, lower, upper, 1000);

  if (!Number.isFinite(integralValue)) {
    return singularityMessage(fn, variable, lower, upper);
  }

  const area = 2 * Math.PI * integralValue;

  return [
    `Function: f(${variable}) = ${fn}, revolved around the ${variable}-axis from ${variable} = ${lower} to ${upper}`,
    `Formula: SA = 2π ∫ f(${variable}) · √(1 + [f'(${variable})]²) d${variable}`,
    `Step 1: Differentiate → f'(${variable}) = ${derivative}`,
    `Step 2: Build the integrand f(${variable}) · √(1 + f'(${variable})²)`,
    `Step 3: Integrate numerically from ${lower} to ${upper} → ∫ ≈ ${formatResult(integralValue)}`,
    `Step 4: Multiply by 2π`,
    `Result: SA ≈ ${formatResult(area)}`
  ].join('\n');
}

function explainArcLength(fn, variable, lower, upper) {
  const derivative = mathInstance.derivative(fn, variable).toString();
  const integrand = `sqrt(1 + (${derivative})^2)`;
  const length = numericIntegral(integrand, variable, lower, upper, 1000);

  if (!Number.isFinite(length)) {
    return singularityMessage(fn, variable, lower, upper);
  }

  return [
    `Function: f(${variable}) = ${fn}, boundary traced from ${variable} = ${lower} to ${upper}`,
    `Formula: L = ∫ √(1 + [f'(${variable})]²) d${variable}`,
    `Step 1: Differentiate → f'(${variable}) = ${derivative}`,
    `Step 2: Build the integrand √(1 + f'(${variable})²)`,
    `Step 3: Integrate numerically from ${lower} to ${upper}`,
    `Result: L ≈ ${formatResult(length)}`
  ].join('\n');
}

function singularityMessage(fn, variable, lower, upper) {
  return [
    `Function: f(${variable}) = ${fn} on [${lower}, ${upper}]`,
    `This function or its derivative is undefined or unbounded somewhere in that interval`,
    '(e.g. a vertical tangent or division by zero at an endpoint).',
    'Try a slightly narrower interval, or a function that stays smooth across the whole range.'
  ].join('\n');
}

// ---------- Multivariable calculus ----------

function explainPartialDerivative(expression, variable) {
  const derivative = mathInstance.derivative(expression, variable).toString();
  return [
    `Function: f(...) = ${expression}`,
    `Step 1: Treat every variable except "${variable}" as a constant`,
    `Step 2: Differentiate with respect to ${variable}`,
    `Result: ∂f/∂${variable} = ${derivative}`,
    `Units: function-output units per ${variable}-unit.`
  ].join('\n');
}

function explainGradient(expression, variables) {
  const steps = [`Function: f(${variables.join(', ')}) = ${expression}`, 'Step 1: Differentiate with respect to each variable in turn'];
  const components = variables.map((variable) => {
    const derivative = mathInstance.derivative(expression, variable).toString();
    steps.push(`  ∂f/∂${variable} = ${derivative}`);
    return derivative;
  });
  steps.push(`Result: ∇f = [ ${components.join(', ')} ]`);
  steps.push('Units: each component uses function-output units per corresponding variable unit.');
  return steps.join('\n');
}

function explainTaylorSeries(expression, variable, point, order) {
  const terms = computeTaylorSeries(expression, variable, point, order);
  const steps = [`Function: f(${variable}) = ${expression}`, `Expansion point: ${variable} = ${point}`];

  terms.forEach((term) => {
    steps.push(`Step ${term.order + 1}: f${'′'.repeat(Math.min(term.order, 3))}${term.order > 3 ? `^(${term.order})` : ''}(${point}) = ${formatResult(term.derivativeAtPoint)}`);
  });

  const polynomial = buildTaylorPolynomialString(terms, variable, point);
  steps.push(`Step ${terms.length + 1}: Combine terms as Σ [ f⁽ⁿ⁾(${point}) / n! ] × (${variable} - ${point})ⁿ`);
  steps.push(`Result: T(${variable}) ≈ ${polynomial}`);
  return steps.join('\n');
}

function explainMaclaurin(fn, variable, order) {
  const terms = computeTaylorSeries(fn, variable, 0, order);
  const steps = [`Function: f(${variable}) = ${fn}`, `Expansion point: ${variable} = 0 (Maclaurin series)`];

  terms.forEach((term) => {
    steps.push(`Step ${term.order + 1}: f${'′'.repeat(Math.min(term.order, 3))}${term.order > 3 ? `^(${term.order})` : ''}(0) = ${formatResult(term.derivativeAtPoint)}`);
  });

  const polynomial = buildTaylorPolynomialString(terms, variable, 0);
  steps.push(`Step ${terms.length + 1}: Combine terms as Σ [ f⁽ⁿ⁾(0) / n! ] × ${variable}ⁿ`);
  steps.push(`Result: f(${variable}) ≈ ${polynomial}`);
  return steps.join('\n');
}


function computeTaylorSeries(expression, variable, point, order) {
  const terms = [];
  let derivativeNode = mathInstance.parse(expression);

  for (let k = 0; k <= order; k += 1) {
    if (k > 0) {
      derivativeNode = mathInstance.derivative(derivativeNode, variable);
    }
    const derivativeAtPoint = derivativeNode.evaluate({ [variable]: point });
    const coefficient = derivativeAtPoint / mathInstance.factorial(k);
    terms.push({ order: k, derivativeAtPoint, coefficient });
  }

  return terms;
}

function buildTaylorPolynomialString(terms, variable, point) {
  const pieces = terms
    .filter((term) => Math.abs(term.coefficient) > 1e-10)
    .map((term) => {
      const coeff = Number(term.coefficient.toFixed(6));
      if (term.order === 0) {
        return `${coeff}`;
      }
      const base = point === 0 ? `${variable}` : `(${variable} - ${point})`;
      const power = term.order === 1 ? base : `${base}^${term.order}`;
      return `${coeff}·${power}`;
    });

  return pieces.length ? pieces.join(' + ').replace(/\+ -/g, '- ') : '0';
}

function explainPowerSeries(coeffs, variable, center, order) {
  // Power series: f(x) = c₀ + c₁(x - a) + c₂(x - a)² + ... + cₙ(x - a)ⁿ
  const steps = [
    `Coefficients: c = [${coeffs.map(c => formatResult(c)).join(', ')}]`,
    `Center: ${variable} = ${center}`,
    `Maximum order: ${order}`,
    'Step 1: Build the power series expansion'
  ];

  const termCount = Math.min(coeffs.length, order + 1);
  const termStrings = [];

  for (let n = 0; n < termCount; n++) {
    if (Math.abs(coeffs[n]) > 1e-10) {
      const coeff = formatResult(coeffs[n]);
      if (n === 0) {
        termStrings.push(`${coeff}`);
      } else if (n === 1) {
        const base = center === 0 ? variable : `(${variable} - ${center})`;
        termStrings.push(`${coeff}·${base}`);
      } else {
        const base = center === 0 ? variable : `(${variable} - ${center})`;
        termStrings.push(`${coeff}·${base}^${n}`);
      }
    }
  }

  steps.push(`Step 2: List the terms up to order ${order}`);
  steps.push(`Terms: ${termStrings.join(' + ').replace(/\+ -/g, '- ')}`);
  steps.push(`Step 3: Construct the series formula`);
  steps.push(`Formula: f(${variable}) = Σ [n=0 to ${termCount - 1}] cₙ(${variable} - ${center})ⁿ`);
  steps.push(`Result: f(${variable}) ≈ ${termStrings.join(' + ').replace(/\+ -/g, '- ') || '0'}`);

  return steps.join('\n');
}

function explainPowerSeriesConcept() {
  return [
    '═══════════════════════════════════',
    '      What is a Power Series?',
    '═══════════════════════════════════',
    '',
    'A power series is an infinite polynomial-like function centered at a point a:',
    '',
    '    f(x) = c₀ + c₁(x - a) + c₂(x - a)² + c₃(x - a)³ + ...',
    '',
    'Where:',
    '  • cₙ are the coefficients',
    '  • a is the center of the series',
    '  • x is the variable',
    '  • n ranges from 0 to ∞',
    '',
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
    'Key Properties:',
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
    '',
    '1. Radius of Convergence (R):',
    '   The series converges for |x - a| < R and may converge at the endpoints',
    '',
    '2. Taylor Series Connection:',
    '   If f is differentiable, cₙ = f⁽ⁿ⁾(a) / n!',
    '   This creates a power series representation of the function',
    '',
    '3. Maclaurin Series:',
    '   Special case when a = 0',
    '',
    '4. Uses:',
    '   • Approximate functions for computation',
    '   • Solve differential equations',
    '   • Analyze function behavior near a point',
    '   • Perform integration/differentiation term-by-term',
    '',
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
    'Classic Examples:',
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
    '',
    '  Exponential: e^x = 1 + x + x²/2! + x³/3! + x⁴/4! + ...',
    '',
    '  Sine:        sin(x) = x - x³/3! + x⁵/5! - x⁷/7! + ...',
    '',
    '  Cosine:      cos(x) = 1 - x²/2! + x⁴/4! - x⁶/6! + ...',
    '',
    '  Geometric:   1/(1-x) = 1 + x + x² + x³ + ... (for |x| < 1)',
    '',
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
    'How to Use:',
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
    '',
    'Syntax: powerSeries([c0, c1, c2, ...], variable, center, maxOrder)',
    '',
    'Example: powerSeries([1, 2, 0.5], x, 0, 2)',
    'Result: 1 + 2x + 0.5x²'
  ].join('\n');
}

// ---------- Symbolic simplification ----------

function explainSimplify(expression) {
  const simplified = mathInstance.simplify(expression).toString();
  return [
    `Original expression: ${expression}`,
    'Step 1: Apply algebraic simplification rules (combine like terms, reduce powers, cancel factors)',
    `Result: ${simplified}`
  ].join('\n');
}

// ---------- Sequences and series ----------

function explainSeries(expression, variable, lower, upper, mode) {
  const isSum = mode === 'sum';
  const terms = [];
  let total = isSum ? 0 : 1;

  for (let i = lower; i <= upper; i += 1) {
    const value = mathInstance.evaluate(expression, { [variable]: i });
    terms.push(value);
    total = isSum ? total + value : total * value;
  }

  const symbol = isSum ? 'Σ' : '∏';
  const label = isSum ? 'Sum' : 'Product';
  const displayTerms = terms.length > 10
    ? [...terms.slice(0, 4).map(formatResult), '...', ...terms.slice(-2).map(formatResult)]
    : terms.map(formatResult);

  return [
    `${symbol} [${variable}=${lower} to ${upper}] (${expression})`,
    `Step 1: Evaluate the expression for each ${variable} from ${lower} to ${upper}`,
    `Terms: ${displayTerms.join(', ')}`,
    `Step 2: ${isSum ? 'Add' : 'Multiply'} all ${terms.length} term(s) together`,
    `Result: ${label} = ${formatResult(total)}`
  ].join('\n');
}

// ---------- Statistics ----------

function explainStats(data) {
  const n = data.length;
  const mean = mathInstance.mean(data);
  const median = mathInstance.median(data);
  const variance = mathInstance.variance(data);
  const stdDev = mathInstance.std(data);
  const min = mathInstance.min(data);
  const max = mathInstance.max(data);
  const mode = computeMode(data);

  return [
    `Dataset (n = ${n}): [${data.join(', ')}]`,
    `Step 1: Mean = (Σx) / n = ${formatResult(mean)}`,
    `Step 2: Sort and find the middle value(s) → Median = ${formatResult(median)}`,
    `Step 3: Variance = Σ(x - mean)² / n = ${formatResult(variance)}`,
    `Step 4: Standard deviation = √variance = ${formatResult(stdDev)}`,
    `Step 5: Range = max - min = ${formatResult(max)} - ${formatResult(min)} = ${formatResult(max - min)}`,
    `Mode: ${mode ? mode.join(', ') : 'No repeated values'}`,
    `Result: mean ≈ ${formatResult(mean)}, median = ${formatResult(median)}, std dev ≈ ${formatResult(stdDev)}`
  ].join('\n');
}

function computeMode(data) {
  const frequency = {};
  let maxFrequency = 0;

  data.forEach((value) => {
    frequency[value] = (frequency[value] || 0) + 1;
    maxFrequency = Math.max(maxFrequency, frequency[value]);
  });

  if (maxFrequency <= 1) return null;
  return Object.keys(frequency)
    .filter((key) => frequency[key] === maxFrequency)
    .map(Number);
}

// ---------- Combinatorics ----------

function explainFactorial(n) {
  const result = mathInstance.factorial(n);
  const chain = n <= 12
    ? Array.from({ length: n }, (_, i) => n - i).join(' × ') || '1'
    : `${n} × (${n - 1})! `;
  return [
    `Compute: ${n}!`,
    `Step 1: ${n}! = ${chain}`,
    `Result: ${n}! = ${formatResult(result)}`,
    'Units: count (dimensionless).'
  ].join('\n');
}

function explainPermutations(n, r) {
  const result = mathInstance.permutations(n, r);
  return [
    `Compute: P(${n}, ${r}) — number of ordered arrangements of ${r} items from ${n}`,
    `Formula: P(n, r) = n! / (n - r)!`,
    `Step 1: ${n}! / ${n - r}!`,
    `Result: P(${n}, ${r}) = ${formatResult(result)}`,
    'Units: number of ordered arrangements.'
  ].join('\n');
}

function explainCombinations(n, r) {
  const result = mathInstance.combinations(n, r);
  return [
    `Compute: C(${n}, ${r}) — number of unordered groups of ${r} items from ${n}`,
    `Formula: C(n, r) = n! / (r! × (n - r)!)`,
    `Step 1: ${n}! / (${r}! × ${n - r}!)`,
    `Result: C(${n}, ${r}) = ${formatResult(result)}`,
    'Units: number of unordered groups.'
  ].join('\n');
}

// ---------- Number theory ----------

function explainPrimeFactors(n) {
  const factors = primeFactorize(n);
  const grouped = groupFactors(factors);
  return [
    `Factor: ${n}`,
    'Step 1: Divide repeatedly by the smallest possible prime',
    `Step 2: Continue until the remaining factor is 1`,
    `Prime factors: ${factors.join(' × ')}`,
    `Result: ${n} = ${grouped}`,
    'Units: prime factors are dimensionless integers.'
  ].join('\n');
}

function primeFactorize(n) {
  const factors = [];
  let num = Math.abs(Math.trunc(n));
  let divisor = 2;

  while (num > 1) {
    while (num % divisor === 0) {
      factors.push(divisor);
      num /= divisor;
    }
    divisor += 1;
    if (divisor * divisor > num && num > 1) {
      factors.push(num);
      break;
    }
  }

  return factors.length ? factors : [n];
}

function groupFactors(factors) {
  const counts = {};
  factors.forEach((f) => { counts[f] = (counts[f] || 0) + 1; });
  return Object.entries(counts)
    .map(([base, exp]) => (exp > 1 ? `${base}^${exp}` : `${base}`))
    .join(' × ');
}

function explainGcdLcm(a, b, mode) {
  const isGcd = mode === 'gcd';
  const result = isGcd ? mathInstance.gcd(a, b) : mathInstance.lcm(a, b);
  const factorsA = primeFactorize(a);
  const factorsB = primeFactorize(b);
  return [
    `Compute: ${isGcd ? 'GCD' : 'LCM'}(${a}, ${b})`,
    `Step 1: Prime factorize ${a} → ${factorsA.join(' × ')}`,
    `Step 2: Prime factorize ${b} → ${factorsB.join(' × ')}`,
    `Step 3: ${isGcd ? 'Take the shared prime factors at their lowest powers' : 'Take all prime factors at their highest powers'}`,
    `Result: ${isGcd ? 'GCD' : 'LCM'}(${a}, ${b}) = ${formatResult(result)}`,
    'Units: same units as the inputs; dimensionless for plain integers.'
  ].join('\n');
}

// ---------- Vectors ----------

function explainVectorOp(v1, v2, mode) {
  if (mode === 'dot') {
    const result = mathInstance.dot(v1, v2);
    return [
      `Vectors: a = [${v1.join(', ')}], b = [${v2.join(', ')}]`,
      'Formula: a · b = Σ (aᵢ × bᵢ)',
      `Step 1: ${v1.map((val, i) => `(${val} × ${v2[i]})`).join(' + ')}`,
      `Result: a · b = ${formatResult(result)}`,
      'Units: product of the input vector component units.'
    ].join('\n');
  }

  const result = mathInstance.cross(v1, v2);
  return [
    `Vectors: a = [${v1.join(', ')}], b = [${v2.join(', ')}]`,
    'Formula: a × b uses the 3×3 determinant expansion of the standard basis vectors',
    'Step 1: Expand along the top row of the basis/vector matrix',
    `Result: a × b = ${formatResult(result)}`,
    'Units: product of the input vector component units.'
  ].join('\n');
}

function explainMagnitude(v) {
  const result = mathInstance.norm(v);
  const squares = v.map((val) => `${val}²`).join(' + ');
  return [
    `Vector: v = [${v.join(', ')}]`,
    'Formula: |v| = √(v₁² + v₂² + ... + vₙ²)',
    `Step 1: √(${squares})`,
    `Result: |v| = ${formatResult(result)}`,
    'Units: same as the vector components.'
  ].join('\n');
}

function explainChainRule(expr, variable) {
  try {
    const derivative = mathInstance.derivative(expr, variable).toString();
    return `Chain Rule:\nGiven f(${variable}) = ${expr}\nDerivative: f'(${variable}) = ${derivative}`;
  } catch (error) {
    // mathInstance.derivative only knows concrete functions (sin, cos, exp, ...).
    // For an abstract composition like f(g(x)), fall back to the general symbolic rule
    // instead of surfacing mathjs's "Function is not supported" error.
    const match = expr.match(/^([A-Za-z_]\w*)\(([\s\S]+)\)$/);
    if (match) {
      const outer = match[1];
      const inner = match[2];
      return [
        'Chain Rule (symbolic form):',
        `"${expr}" pairs an outer function "${outer}" with an inner function "${inner}", both left abstract rather than as concrete math.js functions.`,
        `d/d${variable} [${outer}(${inner})] = ${outer}'(${inner}) · d/d${variable}[${inner}]`,
        '',
        `In words: differentiate the outer function (leaving the inner function's argument untouched), then multiply by the derivative of the inner function.`,
        '',
        `For a fully computed derivative, try a concrete example instead, e.g. chain(sin(x^2), x).`
      ].join('\n');
    }
    throw error;
  }
}

function explainQuotientRule(f, g, variable) {
  const fPrime = mathInstance.derivative(f, variable).toString();
  const gPrime = mathInstance.derivative(g, variable).toString();
  const result = `(${g} * ${fPrime} - ${f} * ${gPrime}) / (${g})^2`;

  return `Quotient Rule:\n` +
         `f(x) = ${f}\n` +
         `g(x) = ${g}\n` +
         `f'(x) = ${fPrime}\n` +
         `g'(x) = ${gPrime}\n` +
         `Result: (${g})*f'(x) - (${f})*g'(x) all over (${g})^2\n` +
         `Simplified: ${result}`;
}

function explainLHopital(f, g, variable, point) {
  const steps = [
    "Method: L'Hôpital's Rule",
    `Limit as ${variable} → ${point} of [${f}] / [${g}]`
  ];

  let currentF = f;
  let currentG = g;
  const MAX_ITERATIONS = 6;

  for (let iteration = 1; iteration <= MAX_ITERATIONS; iteration += 1) {
    const fValue = safeEvaluateAt(currentF, variable, point);
    const gValue = safeEvaluateAt(currentG, variable, point);

    if (Number.isNaN(fValue) || Number.isNaN(gValue)) {
      steps.push(`Step ${iteration}: Could not evaluate f or g at ${variable} = ${point} (domain error).`);
      return steps.join('\n');
    }

    const isZeroOverZero = Math.abs(fValue) < 1e-9 && Math.abs(gValue) < 1e-9;
    const isInfOverInf = !Number.isFinite(fValue) && !Number.isFinite(gValue);

    if (!isZeroOverZero && !isInfOverInf) {
      if (Math.abs(gValue) < 1e-9) {
        steps.push(`Step ${iteration}: f(${point}) = ${formatResult(fValue)}, g(${point}) = ${formatResult(gValue)} — not an indeterminate form, and the denominator is zero, so the limit does not exist (or is ±∞).`);
        return steps.join('\n');
      }
      steps.push(`Step ${iteration}: f(${point}) = ${formatResult(fValue)}, g(${point}) = ${formatResult(gValue)} — no longer indeterminate.`);
      const limitValue = fValue / gValue;
      steps.push(`Result: The limit evaluates directly to ${formatResult(limitValue)}`);
      return steps.join('\n');
    }

    steps.push(`Step ${iteration}: At ${variable} = ${point}, f = ${formatResult(fValue)}, g = ${formatResult(gValue)} → indeterminate form (${isZeroOverZero ? '0/0' : '∞/∞'}).`);
    const fPrime = mathInstance.derivative(currentF, variable).toString();
    const gPrime = mathInstance.derivative(currentG, variable).toString();
    steps.push(`  Differentiate numerator and denominator: f' = ${fPrime}, g' = ${gPrime}`);

    currentF = fPrime;
    currentG = gPrime;
  }

  steps.push(`Result: Still indeterminate after ${MAX_ITERATIONS} applications of L'Hôpital's rule; the limit may need a different technique.`);
  return steps.join('\n');
}

function safeEvaluateAt(expression, variable, point) {
  try {
    const value = mathInstance.evaluate(expression, { [variable]: point });
    return typeof value === 'number' ? value : NaN;
  } catch (error) {
    return NaN;
  }
}




// ---------- Unit conversion ----------

function explainConversion(sourceExpression, targetUnit) {
  const sourceValue = mathInstance.evaluate(sourceExpression);
  const converted = mathInstance.evaluate(`${sourceExpression} to ${targetUnit}`);
  return [
    `Convert: ${sourceExpression} → ${targetUnit}`,
    `Step 1: Start with ${formatResult(sourceValue)}`,
    `Step 2: Apply the conversion factor to ${targetUnit}`,
    `Result: ${formatResult(converted)}`
  ].join('\n');
}

function explainDistributionStats(density, variable, lower, upper) {
  if (!Number.isFinite(lower) || !Number.isFinite(upper) || lower >= upper) {
    throw new Error('The distribution bounds must be finite and lower < upper.');
  }
  const area = numericIntegral(density, variable, lower, upper, 1200);
  if (!Number.isFinite(area) || area <= 0) throw new Error('The density must integrate to a positive finite area.');
  const firstMoment = numericIntegral(`(${variable}) * (${density})`, variable, lower, upper, 1200);
  const secondMoment = numericIntegral(`(${variable})^2 * (${density})`, variable, lower, upper, 1200);
  const mean = firstMoment / area;
  const variance = Math.max(0, secondMoment / area - mean ** 2);
  return [
    `Density: f(${variable}) = ${density}`,
    `Interval: ${lower} ≤ ${variable} ≤ ${upper}`,
    `Normalization Z = ∫ f(${variable}) d${variable} ≈ ${formatResult(area)}`,
    `Expected value E[X] = ∫ x f(x) dx / Z ≈ ${formatResult(mean)}`,
    `Second moment E[X²] ≈ ${formatResult(secondMoment / area)}`,
    `Variance = E[X²] - E[X]² ≈ ${formatResult(variance)}`,
    `Standard deviation = √variance ≈ ${formatResult(Math.sqrt(variance))}`
  ].join('\n');
}

function explainNormalDistribution(mode, value, mean, standardDeviation) {
  if (!Number.isFinite(value) || !Number.isFinite(mean) || !Number.isFinite(standardDeviation) || standardDeviation <= 0) {
    throw new Error('The normal distribution needs finite x and mean values plus a positive standard deviation.');
  }
  const z = (value - mean) / standardDeviation;
  const density = Math.exp(-0.5 * z ** 2) / (standardDeviation * Math.sqrt(2 * Math.PI));
  if (mode === 'normalPdf') {
    return [
      'Normal Probability Density',
      `z = (x - μ) / σ = ${formatResult(z)}`,
      `f(x) = exp(-z²/2) / (σ√(2π)) = ${formatResult(density)}`
    ].join('\n');
  }
  const cdf = 0.5 * (1 + erf(z / Math.sqrt(2)));
  return [
    'Normal Cumulative Distribution',
    `z = (x - μ) / σ = ${formatResult(z)}`,
    `F(x) = P(X ≤ x) = ${formatResult(cdf)}`
  ].join('\n');
}

function erf(value) {
  const sign = value < 0 ? -1 : 1;
  const absolute = Math.abs(value);
  const t = 1 / (1 + 0.3275911 * absolute);
  const polynomial = (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t;
  return sign * (1 - polynomial * Math.exp(-(absolute ** 2)));
}

function solveDiscreteFormulaLegacy(mode, values) {
  const requireArgs = (count, syntax) => {
    if (values.length !== count) throw new Error(`Use ${syntax}.`);
  };
  const requireNonnegative = (value, name) => {
    if (value < 0) throw new Error(`${name} must be a non-negative integer.`);
  };
  const factorialBigInt = (value) => {
    let result = 1n;
    for (let factor = 2n; factor <= BigInt(value); factor += 1n) result *= factor;
    return result;
  };
  const chooseBigInt = (n, r) => {
    if (r < 0 || r > n) return 0n;
    const count = Math.min(r, n - r);
    let result = 1n;
    for (let index = 1; index <= count; index += 1) result = result * BigInt(n - count + index) / BigInt(index);
    return result;
  };

  if (mode === 'isprime') {
    requireArgs(1, 'isPrime(n)');
    const [n] = values;
    if (n < 2) return `${n} is not prime.`;
    for (let divisor = 2; divisor * divisor <= n; divisor += 1) if (n % divisor === 0) return `${n} is composite; ${divisor} is a divisor.`;
    return `${n} is prime.`;
  }
  if (mode === 'modularpower') {
    requireArgs(3, 'modularPower(base, exponent, modulus)');
    const [base, exponent, modulus] = values;
    requireNonnegative(exponent, 'Exponent');
    if (modulus < 1) throw new Error('Modulus must be a positive integer.');
    let result = 1n;
    let factor = BigInt(((base % modulus) + modulus) % modulus);
    let power = BigInt(exponent);
    const mod = BigInt(modulus);
    while (power > 0n) {
      if (power % 2n === 1n) result = (result * factor) % mod;
      factor = (factor * factor) % mod;
      power /= 2n;
    }
    return `Repeated squaring gives ${base}^${exponent} mod ${modulus} = ${result}.`;
  }
  if (mode === 'eulerphi') {
    requireArgs(1, 'eulerPhi(n)');
    const [n] = values;
    if (n < 1) throw new Error('n must be a positive integer.');
    let remaining = n;
    let result = n;
    for (let prime = 2; prime * prime <= remaining; prime += 1) {
      if (remaining % prime !== 0) continue;
      while (remaining % prime === 0) remaining /= prime;
      result -= result / prime;
    }
    if (remaining > 1) result -= result / remaining;
    return `Euler's totient: φ(${n}) = ${result}, using φ(n) = n ∏(1 - 1/p) over prime divisors p of n.`;
  }
  if (mode === 'divisorcount') {
    requireArgs(1, 'divisorCount(n)');
    const [n] = values;
    if (n < 1) throw new Error('n must be a positive integer.');
    let remaining = n;
    let count = 1;
    for (let prime = 2; prime * prime <= remaining; prime += 1) {
      let exponent = 0;
      while (remaining % prime === 0) {
        remaining /= prime;
        exponent += 1;
      }
      count *= exponent + 1;
    }
    if (remaining > 1) count *= 2;
    return `If n = ∏pᵢ^aᵢ, then τ(n) = ∏(aᵢ + 1). Therefore τ(${n}) = ${count}.`;
  }
  if (mode === 'multisetcombinations') {
    requireArgs(2, 'multisetCombinations(n, r)');
    const [n, r] = values;
    requireNonnegative(n, 'n');
    requireNonnegative(r, 'r');
    const result = chooseBigInt(n + r - 1, r);
    return `Combinations with repetition: C(n + r - 1, r) = C(${n + r - 1}, ${r}) = ${result}.`;
  }
  if (mode === 'starsandbars') {
    requireArgs(2, 'starsAndBars(total, parts)');
    const [total, parts] = values;
    requireNonnegative(total, 'Total');
    if (parts < 1) throw new Error('Parts must be a positive integer.');
    const result = chooseBigInt(total + parts - 1, parts - 1);
    return `Non-negative integer solutions: C(total + parts - 1, parts - 1) = C(${total + parts - 1}, ${parts - 1}) = ${result}.`;
  }
  if (mode === 'circularpermutations') {
    requireArgs(1, 'circularPermutations(n)');
    const [n] = values;
    if (n < 1) throw new Error('n must be a positive integer.');
    return `Distinct circular arrangements: (n - 1)! = ${n - 1}! = ${factorialBigInt(n - 1)}.`;
  }
  if (mode === 'derangements') {
    requireArgs(1, 'derangements(n)');
    const [n] = values;
    requireNonnegative(n, 'n');
    let previous = 1n;
    if (n === 0) return 'Derangements: !0 = 1.';
    let current = 0n;
    for (let index = 2; index <= n; index += 1) {
      [previous, current] = [current, BigInt(index - 1) * (current + previous)];
    }
    return `Derangements satisfy !n = (n - 1)(!(n - 1) + !(n - 2)); !${n} = ${current}.`;
  }
  throw new Error('Unknown number theory or combinatorics formula.');
}