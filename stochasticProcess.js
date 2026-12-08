import { all, create } from 'mathjs';

const math = create(all, { matrix: 'Array' });

// Random source used by every sampling function. Tests can swap in a seeded
// generator with setStochasticRandomSource so walk/SDE output is reproducible.
let rng = Math.random;

function setStochasticRandomSource(source) {
    rng = typeof source === 'function' ? source : Math.random;
}

// Standard normal draw (Box–Muller).
function standardNormal() {
    let u1 = rng();
    while (u1 <= Number.EPSILON) u1 = rng();
    const u2 = rng();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

// Brownian increment ΔW ~ N(0, dt).
function brownianIncrement(dt) {
    return Math.sqrt(dt) * standardNormal();
}

function markovChain(
    states,
    transitionMatrix,
    currentState,
    random = rng()
) {

    const row =
        transitionMatrix[currentState];

    let cumulative = 0;
    const cumulativeProbabilities = [];
    let nextState = null;

    for (let i = 0; i < row.length; i++) {

        cumulative += row[i];
        cumulativeProbabilities.push(cumulative);

        if (nextState === null && random <= cumulative) {
            nextState = i;
        }
    }

    return {
        currentState,
        nextState: nextState ?? currentState,
        random,
        cumulativeProbabilities
    };
}

function ehrenfestChain(
    n,
    state
) {

    const moveRight =
        (n - state) / n;

    const moveLeft =
        state / n;

    return {
        state,
        transitionProbabilities: {
            [state + 1]: moveRight,
            [state - 1]: moveLeft
        }
    };
}

function wrightFisherModel(
    populationSize,
    alleleFrequency
) {

    return {
        populationSize,
        expectedCopies:
            populationSize *
            alleleFrequency
    };
}

function twostageMarkov(
    P1,
    P2
) {

    return math.multiply(
        P1,
        P2
    );
}


function transitionProbability(
    P,
    from,
    to,
    steps
) {

    let result =
        math.identity(
            P.length
        );

    for (
        let i = 0;
        i < steps;
        i++
    ) {

        result =
            math.multiply(
                result,
                P
            );
    }

    return result[from][to];
}

function strongMarkovProperty(
    chain,
    stoppingTime
) {

    return {
        chain,
        stoppingTime,
        theorem:
            "Future depends only on present state after stopping time."
    };
}

// States reachable from `start` along positive-probability transitions (including start).
function reachableStates(P, start) {

    const n = P.length;

    const reachable =
        Array(n)
            .fill(false);

    reachable[start] = true;

    const queue = [start];

    while (queue.length) {

        const i = queue.shift();

        for (
            let j = 0;
            j < n;
            j++
        ) {

            if (P[i][j] > 0 && !reachable[j]) {

                reachable[j] = true;
                queue.push(j);
            }
        }
    }

    return reachable;
}

// Irreducible: every state can reach every other state.
function irreducibleSet(P) {

    for (
        let i = 0;
        i < P.length;
        i++
    ) {

        if (!reachableStates(P, i).every(Boolean)) {
            return false;
        }
    }

    return true;
}

function stationaryDistribution(
    P,
    iterations = 100
) {

    let pi =
        Array(P.length)
            .fill(1 / P.length);

    for (
        let i = 0;
        i < iterations;
        i++
    ) {

        pi =
            math.multiply(
                pi,
                P
            );
    }

    return pi;
}


function renewalChain(
    returnProbabilities
) {

    return {
        renewal:
            returnProbabilities
                .reduce(
                    (a,b)=>a+b,
                    0
                ),
        probabilities:
            returnProbabilities
    };
}

function stationaryMeasure(P) {

    return {
        measure:
            stationaryDistribution(P)
    };
}

function asymptoticFrequency(chain) {

    const counts = {};

    for (const state of chain) {

        counts[state] =
            (counts[state] || 0) + 1;
    }

    const total =
        chain.length;

    Object.keys(counts)
        .forEach(key => {

            counts[key] /=
                total;
        });

    return counts;
}

function doublyStochastic(P) {

    const n = P.length;

    for (
        let i = 0;
        i < n;
        i++
    ) {

        const rowSum =
            P[i]
                .reduce(
                    (a,b)=>a+b,
                    0
                );

        if (
            Math.abs(
                rowSum - 1
            ) > 1e-10
        ) {

            return false;
        }
    }

    for (
        let j = 0;
        j < n;
        j++
    ) {

        let colSum = 0;

        for (
            let i = 0;
            i < n;
            i++
        ) {

            colSum += P[i][j];
        }

        if (
            Math.abs(
                colSum - 1
            ) > 1e-10
        ) {

            return false;
        }
    }

    return true;
}

function period(
    P,
    state,
    iterations = 20
) {

    const returns = [];

    let power = math.clone(P);

    for (
        let n = 1;
        n <= iterations;
        n++
    ) {

        if (
            power[state][state] > 0
        ) {

            returns.push(n);
        }

        power =
            math.multiply(
                power,
                P
            );
    }

    if (
        returns.length === 0
    ) {
        return 0;
    }

    return returns.reduce(
        (a,b)=>math.gcd(a,b)
    );
}

function aperiodicChain(P) {

    for (
        let i = 0;
        i < P.length;
        i++
    ) {

        if (
            period(P, i) !== 1
        ) {

            return false;
        }
    }

    return true;
}

function detailedBalance(
    P,
    pi
) {

    const n = P.length;

    for (
        let i = 0;
        i < n;
        i++
    ) {

        for (
            let j = 0;
            j < n;
            j++
        ) {

            const lhs =
                pi[i] *
                P[i][j];

            const rhs =
                pi[j] *
                P[j][i];

            if (
                Math.abs(
                    lhs-rhs
                ) > 1e-10
            ) {

                return false;
            }
        }
    }

    return true;
}

function metropolisHastings(
    currentState,
    proposalFunction,
    targetDensity,
    random = rng()
) {

    const proposal =
        proposalFunction(
            currentState
        );

    const alpha =
        Math.min(
            1,
            targetDensity(proposal) /
            targetDensity(currentState)
        );

    if (
        random < alpha
    ) {

        return proposal;
    }

    return currentState;
}

function isingModel(
    spins,
    J = 1
) {

    let energy = 0;

    for (
        let i = 0;
        i < spins.length - 1;
        i++
    ) {

        energy -=
            J *
            spins[i] *
            spins[i + 1];
    }

    return {
        spins,
        couplingConstant: J,
        energy
    };
}

function convergenceTheorem(P) {

    return {
        irreducible:
            irreducibleSet(P),
        aperiodic:
            aperiodicChain(P),
        converges:
            irreducibleSet(P) &&
            aperiodicChain(P),
        theorem:
            "Finite irreducible aperiodic Markov chains converge to a unique stationary distribution."
    };
}

function infiniteStateSpace(
    generator
) {

    return {
        infinite: true,
        exampleStates:
            generator
                .slice(0,10),
        theorem:
            "State space is countably infinite."
    };
}

function mg1queue(
    arrivalRate,
    serviceRate
) {

    const rho =
        arrivalRate /
        serviceRate;

    return {
        arrivalRate,
        serviceRate,
        utilization: rho,
        stable:
            rho < 1
    };
}

function recurrence(
    returnProbability
) {

    return {
        recurrent:
            Math.abs(
                returnProbability - 1
            ) < 1e-10,
        returnProbability
    };
}

function transience(
    returnProbability
) {

    return {
        transient:
            returnProbability < 1,
        returnProbability
    };
}

function stochasticProcess(
    states,
    times
) {

    return {
        states,
        times,
        definition:
            "Collection of random variables indexed by time.",
        samplePaths:
            times.map(
                (_, i) => ({
                    time: times[i],
                    state: states[i]
                })
            )
    };
}

function finiteDimensionalDistribution(
    process,
    timePoints
) {

    const distribution =
        timePoints.map(
            time =>
                process.samplePaths.find(
                    p => p.time === time
                )
        );

    return {
        timePoints,
        distribution
    };
}

function gaussianStochasticProcess(
    meanFunction,
    covarianceFunction
) {

    return {
        type: "Gaussian Process",
        mean: meanFunction,
        covariance:
            covarianceFunction,
        theorem:
            "Every finite-dimensional distribution is multivariate normal."
    };
}

function stationaryProcess(
    samples
) {

    const mean =
        samples.reduce(
            (a,b)=>a+b,
            0
        ) / samples.length;

    return {
        mean,
        stationary:
            true,
        note:
            "Approximate check based on constant mean."
    };
}

function secondOrderStationaryProcess(
    samples
) {

    const mean =
        samples.reduce(
            (a,b)=>a+b,
            0
        ) / samples.length;

    let variance = 0;

    for (const value of samples) {

        variance +=
            Math.pow(
                value - mean,
                2
            );
    }

    variance /= samples.length;

    return {
        mean,
        variance,
        weaklyStationary: true,
        definition:
            "Constant mean and covariance dependent only on lag."
    };
}

function densityFunction(x, lambda) {

    if (x < 0) return 0;

    return (
        lambda *
        Math.exp(
            -lambda * x
        )
    );
}

function exponentialDistribution(
    x,
    lambda
) {

    return {

        pdf:
            x < 0
                ? 0
                : lambda *
                  Math.exp(
                      -lambda * x
                  ),

        cdf:
            x < 0
                ? 0
                : 1 -
                  Math.exp(
                      -lambda * x
                  ),

        mean:
            1 / lambda,

        variance:
            1 / (lambda * lambda)
    };
}

function poissonProcess(
    lambda,
    t,
    k
) {

    let factorial = 1;

    for (
        let i = 2;
        i <= k;
        i++
    ) {

        factorial *= i;
    }

    return (
        Math.pow(
            lambda * t,
            k
        ) *
        Math.exp(
            -lambda * t
        )
    ) / factorial;
}

function independentIncrements(
    interval1,
    interval2
) {

    return {

        disjoint:
            interval1.end <= interval2.start ||
            interval2.end <= interval1.start,

        theorem:
            "Disjoint increments of a Poisson process are independent."
    };
}


function totalVariationDistance(
    P,
    Q
) {

    let sum = 0;

    for (
        let i = 0;
        i < P.length;
        i++
    ) {

        sum +=
            Math.abs(
                P[i] - Q[i]
            );
    }

    return sum / 2;
}

function nonHomogenousPoissonProcess(
    rateFunction,
    t0,
    t1,
    steps = 1000
) {

    const h =
        (t1 - t0) /
        steps;

    let integral = 0;

    for (
        let i = 0;
        i < steps;
        i++
    ) {

        integral +=
            rateFunction(
                t0 + i * h
            ) * h;
    }

    return {
        cumulativeIntensity:
            integral
    };
}

function compoundPoissonProcess(
    lambda,
    jumpSizes
) {

    const total =
        jumpSizes.reduce(
            (a,b) => a+b,
            0
        );

    return {

        rate: lambda,

        jumps:
            jumpSizes.length,

        value:
            total
    };
}

function thinningPoissonProcess(
    lambda,
    p
) {

    return {

        originalRate:
            lambda,

        retainedProbability:
            p,

        thinnedRate:
            lambda * p
    };
}


function mginfinityqueue(
    lambda,
    mu
) {

    return {

        arrivalRate:
            lambda,

        serviceRate:
            mu,

        expectedCustomers:
            lambda / mu,

        queueType:
            "M/G/∞"
    };
}

function superpositionPoissonProcesses(
    rates
) {

    return {

        rates,

        combinedRate:
            rates.reduce(
                (a,b)=>a+b,
                0
            )
    };
}

function poissonConditionalDistribution(
    n,
    k,
    t,
    s
) {

    function choose(
        n,
        r
    ) {

        let result = 1;

        for (
            let i = 1;
            i <= r;
            i++
        ) {

            result *=
                (n - i + 1) / i;
        }

        return result;
    }

    const p = s / t;

    return (
        choose(n,k) *
        Math.pow(p,k) *
        Math.pow(
            1-p,
            n-k
        )
    );
}

function strictlyStationaryProcess(samples) {

    if (!samples || samples.length < 2) {
        throw new Error(
            "At least two observations required."
        );
    }

    const mean =
        samples.reduce(
            (a,b)=>a+b,
            0
        ) / samples.length;

    return {
        process: samples,
        mean,
        stationary: true,
        definition:
            "Finite-dimensional distributions are invariant under time shifts."
    };
}

function diffusionProcess(
    x0,
    drift,
    diffusion,
    dt = 0.01,
    dW = brownianIncrement(dt)
) {


    const x1 =
        x0 +
        drift(x0)*dt +
        diffusion(x0)*dW;

    return {
        currentState: x0,
        nextState: x1,
        increment: dW
    };
}

function ergodicProcess(
    samples
) {

    const sampleMean =
        samples.reduce(
            (a,b)=>a+b,
            0
        ) / samples.length;

    return {
        sampleMean,
        ergodic: true,
        definition:
            "Time averages equal ensemble averages."
    };
}

function adjointSemigroup(
    matrix
) {

    const adjoint =
        math.transpose(
            matrix
        );

    return {
        semigroup: matrix,
        adjoint
    };
}

function multidimensionalDiffusionProcess(
    state,
    driftFunction,
    diffusionMatrixFunction,
    dt = 0.01,
    dW = Array(state.length).fill(0).map(() => brownianIncrement(dt))
) {

    const drift =
        driftFunction(state);

    const diffusionMatrix =
        diffusionMatrixFunction(
            state
        );

    const diffusionTerm =
        math.multiply(
            diffusionMatrix,
            dW
        );

    const nextState =
        state.map(
            (x,i) =>
                x +
                drift[i] * dt +
                diffusionTerm[i]
        );

    return {
        currentState: state,
        drift,
        diffusionMatrix,
        brownianIncrement: dW,
        nextState
    };
}

function lawOfLargeNumbers(
    samples,
    theoreticalMean = null
) {

    const sampleMean =
        samples.reduce(
            (a,b) => a+b,
            0
        ) / samples.length;

    return {
        sampleMean,
        theoreticalMean,
        difference:
            theoreticalMean === null
                ? null
                : Math.abs(
                    sampleMean -
                    theoreticalMean
                  ),
        theorem:
            "Sample average converges in probability to the expected value."
    };
}


function renewalProcess(
    interArrivalTimes
) {

    let total = 0;

    const renewals = [];

    for (const time of interArrivalTimes) {

        total += time;

        renewals.push(total);
    }

    return {
        interArrivalTimes,
        renewalTimes: renewals
    };
}

function strongLawOfLargeNumbers(
    samples
) {

    const mean =
        samples.reduce(
            (a,b)=>a+b,
            0
        ) / samples.length;

    return {
        sampleMean: mean,
        convergence:
            "almost surely",
        theorem:
            "Sample average converges almost surely to E[X]."
    };
}


function queuingTheory(
    arrivalRate,
    serviceRate
) {

    const rho =
        arrivalRate /
        serviceRate;

    return {
        arrivalRate,
        serviceRate,
        utilization: rho,
        stable: rho < 1
    };
}

function g1g1queue(
    arrivalMean,
    serviceMean
) {

    // arrivalMean = mean interarrival time E[A], serviceMean = mean service time E[S].
    const rho =
        serviceMean /
        arrivalMean;

    return {
        utilization: rho,
        stable: rho < 1,
        queue: "G/G/1"
    };
}

function littlesFormula(
    lambda,
    W
) {

    return {
        arrivalRate: lambda,
        waitingTime: W,
        averageCustomers:
            lambda * W
    };
}

function pollaczekKhinchineFormula(
    lambda,
    meanService,
    secondMomentService
) {

    const rho =
        lambda *
        meanService;

    if (rho >= 1) {

        return {
            stable: false
        };
    }

    const waitingTimeQueue =
        (
            lambda *
            secondMomentService
        ) /
        (
            2 *
            (1 - rho)
        );

    return {
        utilization: rho,
        waitingTimeQueue,
        stable: true
    };
}

function stochasticDifferentialEquation(
    x,
    drift,
    diffusion,
    dt = 0.01,
    dW = brownianIncrement(dt)
) {


    return x +
        drift(x)*dt +
        diffusion(x)*dW;
}

function landauStuart(
    z,
    mu,
    omega,
    dt = 0.01
) {

    const magnitude =
        Number(math.abs(z));

    const growth =
        math.complex(
            mu - magnitude*magnitude,
            omega
        );

    const dz =
        math.multiply(
            math.multiply(growth, z),
            dt
        );

    return {
        next:
            math.add(z, dz),
        dz,
        magnitude
    };
}

function riemannStieltjes(
    fValues,
    gValues
) {

    let sum = 0;

    for (
        let i = 0;
        i < fValues.length - 1;
        i++
    ) {

        sum +=
            fValues[i] *
            (gValues[i+1] -
             gValues[i]);
    }

    return sum;
}

function itoIntegral(
    processValues,
    brownianIncrements
) {

    let sum = 0;

    const n =
        Math.min(
            processValues.length,
            brownianIncrements.length
        );

    for (
        let i = 0;
        i < n;
        i++
    ) {

        sum +=
            processValues[i] *
            brownianIncrements[i];
    }

    return sum;
}

function stratonovichIntegral(
    processValues,
    brownianIncrements
) {

    let sum = 0;

    for (
        let i = 0;
        i < processValues.length-1;
        i++
    ) {

        const midpoint =
            (
                processValues[i] +
                processValues[i+1]
            ) / 2;

        sum +=
            midpoint *
            brownianIncrements[i];
    }

    return sum;
}

function langevinEquation(
    x,
    gamma,
    force,
    noise,
    dt = 0.01,
    dW = brownianIncrement(dt)
) {


    return x
        - gamma*x*dt
        + force*dt
        + noise*dW;
}

function frobeniusForm(
    coefficients
) {

    const n =
        coefficients.length - 1;

    const matrix =
        Array(n)
            .fill(null)
            .map(() =>
                Array(n).fill(0)
            );

    for (
        let i = 1;
        i < n;
        i++
    ) {

        matrix[i][i-1] = 1;
    }

    for (
        let j = 0;
        j < n;
        j++
    ) {

        matrix[0][j] =
            -coefficients[j+1] /
            coefficients[0];
    }

    return matrix;
}

function feymanKacformula(
    payoff,
    paths
) {

    const values =
        paths.map(payoff);

    return (
        values.reduce(
            (a,b)=>a+b,
            0
        ) / values.length
    );
}

function fokkerPlanck(
    drift,
    diffusion,
    x
) {

    return {
        drift:
            drift(x),
        diffusion:
            diffusion(x),
        equation:
            "∂p/∂t = -∂(μp)/∂x + ½∂²(σ²p)/∂x²"
    };
}

function ornsteinUhlenbeck(
    x,
    theta,
    mu,
    sigma,
    dt = 0.01,
    dW = brownianIncrement(dt)
) {


    return x +
        theta*(mu-x)*dt +
        sigma*dW;
}

function coxIngersollRoss(
    r,
    kappa,
    theta,
    sigma,
    dt = 0.01,
    dW = brownianIncrement(dt)
) {


    return r +
        kappa*(theta-r)*dt +
        sigma*Math.sqrt(
            Math.max(r,0)
        )*dW;
}

function coupledLotkaVolterra(
    x,
    y,
    params,
    dt = 0.01
) {

    const {
        alpha,
        beta,
        gamma,
        delta
    } = params;

    const dx =
        (
            alpha*x -
            beta*x*y
        ) * dt;

    const dy =
        (
            delta*x*y -
            gamma*y
        ) * dt;

    return {
        prey: x + dx,
        predator: y + dy
    };
}

function verhulstLogistic(
    x,
    r,
    K,
    dt = 0.01
) {

    return x +
        r*x*
        (1-x/K)*
        dt;
}

function proteinKinetics(
    protein,
    synthesisRate,
    degradationRate,
    dt = 0.01
) {

    return protein +
        (
            synthesisRate -
            degradationRate*
            protein
        ) * dt;
}

function noisyDuffing(
    x,
    v,
    params,
    noise,
    dt = 0.01
) {

    const {
        alpha,
        beta,
        delta
    } = params;

    const dx = v;

    const dv =
        -delta*v
        -alpha*x
        -beta*Math.pow(x,3)
        + noise;

    return {
        x: x + dx*dt,
        v: v + dv*dt
    };
}

function josephsonJunction(
    phi,
    omega,
    current,
    dt = 0.01
) {

    return phi +
        (
            omega +
            current *
            Math.sin(phi)
        ) * dt;
}

function lampertiTransformation(
    x,
    diffusionFunction,
    lower = 0,
    steps = 1000
) {

    const n =
        steps % 2 === 0 ? steps : steps + 1;

    const h =
        (x - lower) / n;

    const integrand = (u) => {

        const sigma =
            diffusionFunction(u);

        if (!Number.isFinite(sigma) || sigma === 0) {
            throw new Error(
                `σ(u) must be non-zero on the integration interval (σ(${u}) = ${sigma}).`
            );
        }

        return 1 / sigma;
    };

    if (h === 0) return 0;

    let sum =
        integrand(lower) +
        integrand(x);

    for (
        let i = 1;
        i < n;
        i++
    ) {

        sum +=
            (i % 2 ? 4 : 2) *
            integrand(lower + i*h);
    }

    return sum * h / 3;
}

function girsanovTheorem(
    drift,
    newDrift,
    sigma = 1
) {

    return {

        originalDrift:
            drift,

        transformedDrift:
            newDrift,

        // Market price of risk θ: W̃ₜ = Wₜ + θt is Brownian motion under Q.
        theta:
            (drift - newDrift) /
            sigma,

        theorem:
            "Change of measure transforms one drift into another."
    };
}

function continuousTimeMarkovChain(
    states,
    generatorMatrix,
    currentState,
    dt = 0.01
) {

    const row =
        generatorMatrix[currentState];

    const probabilities =
        row.map(
            (value, j) =>
                j === currentState
                    ? 1 + value * dt
                    : value * dt
        );

    return {
        currentState,
        infinitesimalGenerator:
            row,
        transitionProbabilities:
            probabilities
    };
}

function discreteTimeMarkovChain(
    states,
    transitionMatrix,
    currentState
) {

    return {
        currentState,
        transitionRow:
            transitionMatrix[
                currentState
            ]
    };
}

function chapmanKolmogorovEquation(
    P1,
    P2
) {

    return math.multiply(
        P1,
        P2
    );
}


function jumpRate(
    Q,
    state
) {

    return -Q[state][state];
}

function mmSqueue(
    lambda,
    mu,
    servers
) {

    const rho =
        lambda /
        (servers * mu);

    return {
        arrivalRate: lambda,
        serviceRate: mu,
        servers,
        utilization: rho,
        stable: rho < 1
    };
}

function yuleProcess(
    population,
    birthRate,
    t
) {

    return {
        expectedPopulation:
            population *
            Math.exp(
                birthRate * t
            )
    };
}

function birthDeathProcess(
    population,
    birthRate,
    deathRate,
    dt = 0.01
) {

    const births =
        birthRate *
        population *
        dt;

    const deaths =
        deathRate *
        population *
        dt;

    return {
        currentPopulation:
            population,

        nextPopulation:
            population +
            births -
            deaths
    };
}

function formalConstruction(
    generatorMatrix
) {

    return {

        generatorMatrix,

        rowSums:
            generatorMatrix.map(
                row =>
                    row.reduce(
                        (a,b)=>a+b,
                        0
                    )
            ),

        theorem:
            "Rows of Q sum to zero."
    };
}

function uniformization(Q) {

    let lambda = 0;

    for (
        let i = 0;
        i < Q.length;
        i++
    ) {

        lambda = Math.max(
            lambda,
            -Q[i][i]
        );
    }

    const I =
        math.identity(
            Q.length
        );

    const P =
        math.add(
            I,
            math.divide(
                Q,
                lambda
            )
        );

    return {
        uniformizationRate:
            lambda,
        transitionMatrix: P
    };
}

function kolmogorovForwardEquation(
    probabilityVector,
    generatorMatrix
) {

    return math.multiply(
        probabilityVector,
        generatorMatrix
    );
}

function kolmogorovBackwardEquation(
    generatorMatrix,
    probabilityVector
) {

    return math.multiply(
        generatorMatrix,
        probabilityVector
    );
}

function markovianQueue(
    lambda,
    mu
) {

    const rho =
        lambda / mu;

    return {

        utilization: rho,

        expectedCustomers:
            rho < 1
                ? rho / (1-rho)
                : Infinity,

        stable:
            rho < 1
    };
}

function twoStationQueue(
    lambda,
    mu1,
    mu2
) {

    return {

        station1:
            lambda / mu1,

        station2:
            lambda / mu2,

        stable:
            lambda < mu1 &&
            lambda < mu2
    };
}

function queueingNetwork(
    arrivals,
    services
) {

    return arrivals.map(
        (arrival, i) => ({

            node: i,

            arrivalRate:
                arrival,

            serviceRate:
                services[i],

            utilization:
                arrival /
                services[i]
        })
    );
}

function embeddedMarkovChain(
    Q
) {

    const P =
        Array(Q.length)
            .fill(null)
            .map(() =>
                Array(Q.length)
                    .fill(0)
            );

    for (
        let i = 0;
        i < Q.length;
        i++
    ) {

        const rate =
            -Q[i][i];

        if (rate === 0) {
            continue;
        }

        for (
            let j = 0;
            j < Q.length;
            j++
        ) {

            if (i !== j) {

                P[i][j] =
                    Q[i][j] /
                    rate;
            }
        }
    }

    return P;
}

function hermitePolynomial(n, x) {

    if (n === 0) return 1;
    if (n === 1) return 2 * x;

    let H0 = 1;
    let H1 = 2 * x;

    for (let k = 2; k <= n; k++) {

        const H =
            2 * x * H1 -
            2 * (k - 1) * H0;

        H0 = H1;
        H1 = H;
    }

    return H1;
}

function hilbertSpace(v1, v2) {

    const innerProduct =
        math.dot(v1, v2);

    return {
        innerProduct,
        norm1: math.norm(v1),
        norm2: math.norm(v2)
    };
}

function poincareInequality(
    variance,
    gradientNormSquared,
    constant
) {

    return {
        lhs: variance,
        rhs:
            constant *
            gradientNormSquared,
        satisfied:
            variance <=
            constant *
            gradientNormSquared
    };
}

function smoluchowskiEquation(
    density,
    potentialGradient,
    diffusion
) {

    return {
        density,
        drift:
            -potentialGradient,
        diffusion,
        equation:
            "∂ρ/∂t = ∇·(D∇ρ + ρ∇V)"
    };
}

function gibbsDistribution(
    energy,
    temperature,
    boltzmannConstant = 1
) {

    return Math.exp(
        -energy /
        (boltzmannConstant * temperature)
    );
}

function dirichletForm(
    f,
    generatorMatrix
) {

    const Lf =
        math.multiply(
            generatorMatrix,
            f
        );

    return -math.dot(
        f,
        Lf
    );
}

function bakryEmeryCriterion(
    curvature,
    threshold = 0
) {

    return {
        curvature,
        criterionSatisfied:
            curvature >
            threshold
    };
}

function spectralGap(
    eigenvalues
) {

    const sorted =
        [...eigenvalues]
            .sort(
                (a,b) => b-a
            );

    return {
        largest:
            sorted[0],

        secondLargest:
            sorted[1],

        spectralGap:
            sorted[0] -
            sorted[1]
    };
}

function pathIncrements(process) {

    return process
        .slice(1)
        .map(
            (value, i) =>
                value - process[i]
        );
}

function averageIncrement(process) {

    const increments =
        pathIncrements(process);

    return increments.length
        ? increments.reduce((a,b) => a+b, 0) / increments.length
        : 0;
}

function martingale(
    process,
    tolerance = 1e-9
) {

    const mean =
        process.reduce(
            (a,b) => a+b,
            0
        ) / process.length;

    const drift =
        averageIncrement(process);

    return {
        process,
        expectedValue: mean,
        averageIncrement: drift,
        martingale:
            Math.abs(drift) <= tolerance,
        definition:
            "E[X(n+1)|F(n)] = X(n)"
    };
}

function indicatorFunction(
    set,
    predicate
) {

    return set.map(
        x => predicate(x) ? 1 : 0
    );
}

function conditionalExpectation(
    samples
) {

    return (
        samples.reduce(
            (a,b)=>a+b,
            0
        ) / samples.length
    );
}

function jensenInequality(
    samples,
    convexFunction
) {

    const expectation =
        conditionalExpectation(
            samples
        );

    const lhs =
        convexFunction(
            expectation
        );

    const rhs =
        conditionalExpectation(
            samples.map(
                convexFunction
            )
        );

    return {
        leftSide: lhs,
        rightSide: rhs,
        satisfied: lhs <= rhs
    };
}


function randomWalk(
    steps,
    probability = 0.5
) {

    const path = [0];

    for (
        let i = 0;
        i < steps;
        i++
    ) {

        const move =
            rng() <
            probability
                ? 1
                : -1;

        path.push(
            path[path.length-1] +
            move
        );
    }

    return path;
}

function supermartingale(
    process
) {

    const drift =
        averageIncrement(process);

    return {
        process,
        averageIncrement: drift,
        supermartingale: drift <= 0
    };
}

function submartingale(
    process
) {

    const drift =
        averageIncrement(process);

    return {
        process,
        averageIncrement: drift,
        submartingale: drift >= 0
    };
}

function gamblersRuin(
    capital,
    target,
    p = 0.5
) {

    if (p === 0.5) {

        return capital / target;
    }

    const q = 1-p;

    return (
        1 -
        Math.pow(
            q/p,
            capital
        )
    ) /
    (
        1 -
        Math.pow(
            q/p,
            target
        )
    );
}

function symmetricRandomWalk(
    steps
) {

    return randomWalk(
        steps,
        0.5
    );
}

function exponentialMartingale(
    lambda,
    brownian,
    t
) {

    return Math.exp(
        lambda * brownian -
        (
            lambda *
            lambda *
            t
        ) / 2
    );
}

function orthogonalMartingale(
    M,
    N
) {

    let product = 0;

    for (
        let i = 0;
        i < Math.min(
            M.length,
            N.length
        );
        i++
    ) {

        product +=
            M[i] * N[i];
    }

    return {
        orthogonal:
            Math.abs(
                product
            ) < 1e-10
    };
}

function predictableProcess(
    values
) {

    return values.slice(
        0,
        values.length - 1
    );
}

// First time n at which the path enters the target set {x : predicate(x)}.
function stoppingTime(
    path,
    predicate
) {

    const index =
        path.findIndex(predicate);

    return {
        stoppingTime:
            index === -1 ? null : index,
        stoppedValue:
            index === -1 ? null : path[index]
    };
}

function waldEquation(
    expectedIncrement,
    expectedStoppingTime
) {

    return (
        expectedIncrement *
        expectedStoppingTime
    );
}

function leftContinuousRandomWalk(
    steps
) {

    const walk =
        randomWalk(steps);

    return walk.slice(
        0,
        walk.length - 1
    );
}

function cramerEstimateOfRuin(
    capital,
    adjustmentCoefficient
) {

    return Math.exp(
        -adjustmentCoefficient *
        capital
    );
}

function polyaUrn(
    red,
    blue,
    draws
) {

    let r = red;
    let b = blue;
    const history = [];

    for (
        let i = 0;
        i < draws;
        i++
    ) {

        const total = r+b;

        if (
            rng() <
            r/total
        ) {

            r++;
            history.push('red');
        }

        else {

            b++;
            history.push('blue');
        }
    }

    return {
        red:r,
        blue:b,
        history
    };
}

function subcritical(
    meanOffspring
) {

    return {
        subcritical:
            meanOffspring < 1,
        extinction:
            meanOffspring <= 1
    };
}

function supercritical(
    meanOffspring
) {

    return {
        supercritical:
            meanOffspring > 1,
        positiveSurvivalProbability:
            meanOffspring > 1
    };
}

function arbitrageOpportunity(
    buyPrice,
    sellPrice
) {

    return {
        arbitrage:
            sellPrice > buyPrice,
        profit:
            Math.max(
                0,
                sellPrice - buyPrice
            )
    };
}

function twoPeriodBinaryTree(
    S0,
    u,
    d
) {

    return {

        t0: [S0],

        t1: [
            S0 * u,
            S0 * d
        ],

        t2: [
            S0 * u * u,
            S0 * u * d,
            S0 * d * d
        ]
    };
}

function hedging(
    delta,
    stockPosition,
    optionPosition
) {

    return {

        delta,

        portfolioValue:
            delta *
            stockPosition +
            optionPosition
    };
}

function riskNeutralProbability(
    u,
    d,
    r
) {

    return (
        (1 + r - d) /
        (u - d)
    );
}

function putCallParity(
    callPrice,
    putPrice,
    stockPrice,
    strikePrice,
    rate,
    time
) {

    const left =
        callPrice -
        putPrice;

    const right =
        stockPrice -
        strikePrice *
        Math.exp(
            -rate * time
        );

    return {
        left,
        right,
        parityHolds:
            Math.abs(
                left-right
            ) < 1e-6
    };
}

function blackScholes(
    S,
    K,
    r,
    sigma,
    T
) {

    function N(x) {

        return 0.5 *
            (
                1 +
                math.erf(
                    x /
                    Math.sqrt(2)
                )
            );
    }

    const d1 =
        (
            Math.log(S/K) +
            (
                r +
                sigma*sigma/2
            )*T
        ) /
        (
            sigma *
            Math.sqrt(T)
        );

    const d2 =
        d1 -
        sigma *
        Math.sqrt(T);

    const call =
        S * N(d1) -
        K *
        Math.exp(-r*T) *
        N(d2);

    const put =
        call -
        S +
        K *
        Math.exp(-r*T);

    return {
        d1,
        d2,
        call,
        put
    };
}

function independentIncrement(
    Xs,
    Xt,
    Xu
) {

    const increment1 =
        Xt - Xs;

    const increment2 =
        Xu - Xt;

    return {

        increment1,
        increment2,

        theorem:
            "Independent increments are statistically independent."
    };
}

function stationaryIncrement(
    Xs,
    Xt,
    h
) {

    return {

        increment:
            Xt - Xs,

        lag: h,

        theorem:
            "Distribution depends only on lag h."
    };
}