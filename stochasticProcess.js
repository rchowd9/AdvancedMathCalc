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

// ---------------------------------------------------------------------------
// Calculator integration: argument checks and step-by-step explanations.
// Every mode below is reachable from the expression box as name(arg1, arg2, ...).
// ---------------------------------------------------------------------------

const RANDOM_NOTE =
    'This step uses a random draw — solve again for a different sample.';

const sumOf = (values) => values.reduce((a, b) => a + b, 0);
const meanOf = (values) => sumOf(values) / values.length;

function formatStochasticValue(value) {
    if (typeof value === 'number') {
        if (Number.isNaN(value)) return 'NaN';
        if (!Number.isFinite(value)) return value > 0 ? '∞' : '−∞';
        if (Math.abs(value) < 1e-12) return '0';
        return String(Number(value.toPrecision(6)));
    }
    if (typeof value === 'boolean') return value ? 'yes' : 'no';
    if (typeof value === 'string') return value;
    if (value === null || value === undefined) return '—';
    if (math.isComplex(value)) return math.format(value, { precision: 6 });
    if (Array.isArray(value)) return `[${value.map(formatStochasticValue).join(', ')}]`;
    if (typeof value === 'function') return 'f(·)';
    if (typeof value === 'object') {
        return `{ ${Object.entries(value).map(([key, item]) => `${key}: ${formatStochasticValue(item)}`).join(', ')} }`;
    }
    return String(value);
}

const fmt = formatStochasticValue;

function toPlain(value) {
    return math.isMatrix(value) ? value.toArray() : value;
}

function num(value, name) {
    value = toPlain(value);
    if (typeof value !== 'number' || !Number.isFinite(value)) {
        throw new Error(`${name} must be a finite number.`);
    }
    return value;
}

function positive(value, name) {
    if (num(value, name) <= 0) throw new Error(`${name} must be positive.`);
    return value;
}

function nonNegative(value, name) {
    if (num(value, name) < 0) throw new Error(`${name} must be zero or positive.`);
    return value;
}

function probability(value, name) {
    num(value, name);
    if (value < 0 || value > 1) throw new Error(`${name} must be between 0 and 1.`);
    return value;
}

function integer(value, name, minimum = 0, maximum = Infinity) {
    num(value, name);
    if (!Number.isInteger(value) || value < minimum || value > maximum) {
        throw new Error(Number.isFinite(maximum)
            ? `${name} must be a whole number from ${minimum} to ${maximum}.`
            : `${name} must be a whole number of at least ${minimum}.`);
    }
    return value;
}

function vector(value, name, minimum = 1) {
    value = toPlain(value);
    if (!Array.isArray(value) || value.length < minimum || value.some(Array.isArray)) {
        throw new Error(`${name} must be a list of at least ${minimum} number${minimum === 1 ? '' : 's'}, e.g. [1, 2, 3].`);
    }
    return value.map((item, index) => num(item, `${name}[${index}]`));
}

function list(value, name, minimum = 1) {
    value = toPlain(value);
    if (!Array.isArray(value) || value.length < minimum) {
        throw new Error(`${name} must be a list with at least ${minimum} entr${minimum === 1 ? 'y' : 'ies'}.`);
    }
    return value;
}

function squareMatrix(value, name) {
    value = toPlain(value);
    if (!Array.isArray(value) || value.length === 0 ||
        value.some((row) => !Array.isArray(row) || row.length !== value.length)) {
        throw new Error(`${name} must be a square matrix such as [[0.9, 0.1], [0.5, 0.5]].`);
    }
    return value.map((row, i) => row.map((item, j) => num(item, `${name}[${i}][${j}]`)));
}

function stochasticMatrix(value, name = 'P') {
    const P = squareMatrix(value, name);
    P.forEach((row, i) => {
        if (row.some((item) => item < 0)) throw new Error(`Row ${i} of ${name} has a negative probability.`);
        const total = sumOf(row);
        if (Math.abs(total - 1) > 1e-6) {
            throw new Error(`Row ${i} of ${name} sums to ${fmt(total)}; every row of a transition matrix must sum to 1.`);
        }
    });
    return P;
}

function generatorMatrix(value, name = 'Q') {
    const Q = squareMatrix(value, name);
    Q.forEach((row, i) => {
        if (row.some((item, j) => j !== i && item < 0)) {
            throw new Error(`Off-diagonal rates in row ${i} of ${name} must be zero or positive.`);
        }
        const total = sumOf(row);
        if (Math.abs(total) > 1e-6) {
            throw new Error(`Row ${i} of ${name} sums to ${fmt(total)}; every row of a generator matrix must sum to 0.`);
        }
    });
    return Q;
}

function probabilityVector(value, name, size) {
    const p = vector(value, name);
    if (size !== undefined && p.length !== size) throw new Error(`${name} must have ${size} entries.`);
    if (p.some((item) => item < 0)) throw new Error(`${name} cannot contain negative probabilities.`);
    if (Math.abs(sumOf(p) - 1) > 1e-6) throw new Error(`${name} must sum to 1 (it sums to ${fmt(sumOf(p))}).`);
    return p;
}

function stateLabels(states, size) {
    states = toPlain(states);
    if (Array.isArray(states)) {
        if (states.length !== size) {
            throw new Error(`The states list has ${states.length} labels but the matrix has ${size} states.`);
        }
        return states.map((label) => fmt(label));
    }
    return Array.from({ length: size }, (_, index) => String(index));
}

function resolveState(value, labels, name = 'Current state') {
    value = toPlain(value);
    if (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < labels.length) return value;
    const byLabel = labels.indexOf(fmt(value));
    if (byLabel !== -1 && typeof value === 'string') return byLabel;
    throw new Error(`${name} must be a state index from 0 to ${labels.length - 1}${labels.some((label, i) => label !== String(i)) ? ` or one of ${labels.join(', ')}` : ''}.`);
}

function describeStates(labels) {
    return labels.every((label, index) => label === String(index))
        ? `States are indexed 0 to ${labels.length - 1}.`
        : `States (0-indexed): ${labels.map((label, index) => `${index} = ${label}`).join(', ')}.`;
}

// Turn a typed expression (e.g. "0.5*x" or "exp(-t)") into a JavaScript function.
function toFunction(value, name, variables = ['x', 't']) {
    if (typeof value === 'function') return value;
    if (typeof value === 'number') return () => value;
    if (typeof value !== 'string' || !value.trim()) {
        throw new Error(`${name} must be an expression in ${variables.join(' or ')}, e.g. "0.5*${variables[0]}".`);
    }
    let compiled;
    try {
        compiled = math.compile(value);
    } catch (error) {
        throw new Error(`${name} "${value}" is not a valid expression: ${error.message}`);
    }
    const unary = variables.length === 2 && variables[0] === 'x' && variables[1] === 't';
    return (...args) => {
        const scope = {};
        if (unary) {
            scope.x = args[0];
            scope.t = args[0];
        } else {
            variables.forEach((variable, index) => { scope[variable] = args[index]; });
        }
        let result;
        try {
            result = toPlain(compiled.evaluate(scope));
        } catch (error) {
            throw new Error(`Could not evaluate ${name} "${value}": ${error.message}`);
        }
        if (typeof result !== 'number' && typeof result !== 'boolean') {
            throw new Error(`${name} "${value}" must evaluate to a number.`);
        }
        return result;
    };
}

function expressionLabel(value) {
    return typeof value === 'number' ? fmt(value) : String(value);
}

// Vector field whose entries may use x1, x2, ..., xd for the state components.
function stateFunction(spec, name, dimension) {
    spec = toPlain(spec);
    if (typeof spec === 'number') return () => spec;
    if (typeof spec !== 'string' || !spec.trim()) {
        throw new Error(`${name} must be a number or an expression in x1 … x${dimension}.`);
    }
    let compiled;
    try {
        compiled = math.compile(spec);
    } catch (error) {
        throw new Error(`${name} "${spec}" is not a valid expression: ${error.message}`);
    }
    return (state) => {
        const scope = {};
        state.forEach((component, index) => { scope[`x${index + 1}`] = component; });
        let result;
        try {
            result = toPlain(compiled.evaluate(scope));
        } catch (error) {
            throw new Error(`Could not evaluate ${name} "${spec}" (use x1 … x${dimension} for the state): ${error.message}`);
        }
        if (typeof result !== 'number' || !Number.isFinite(result)) {
            throw new Error(`${name} "${spec}" must evaluate to a number.`);
        }
        return result;
    };
}

function matrixPower(P, steps) {
    let result = math.identity(P.length);
    for (let i = 0; i < steps; i++) result = math.multiply(result, P);
    return result;
}

function entryExpansion(A, B, i, j) {
    const terms = A[i].map((_, k) => `${fmt(A[i][k])}·${fmt(B[k][j])}`);
    const value = sumOf(A[i].map((_, k) => A[i][k] * B[k][j]));
    return `${terms.join(' + ')} = ${fmt(value)}`;
}

function pathPreview(path, limit = 40) {
    return path.length <= limit
        ? fmt(path)
        : `${fmt(path.slice(0, limit / 2)).slice(0, -1)}, …, ${fmt(path.slice(-5)).slice(1)} (${path.length} values)`;
}

function factorial(n) {
    let result = 1;
    for (let i = 2; i <= n; i++) result *= i;
    return result;
}

function choose(n, k) {
    if (k < 0 || k > n) return 0;
    let result = 1;
    for (let i = 1; i <= k; i++) result *= (n - i + 1) / i;
    return result;
}

function parameterSet(value, name, keys) {
    value = toPlain(value);
    if (Array.isArray(value) && value.length === keys.length) {
        return Object.fromEntries(keys.map((key, index) => [key, num(value[index], `${name}.${key}`)]));
    }
    if (value && typeof value === 'object' && !Array.isArray(value)) {
        return Object.fromEntries(keys.map((key) => [key, num(value[key], `${name}.${key}`)]));
    }
    throw new Error(`${name} must be {${keys.map((key) => `${key}: …`).join(', ')}} or [${keys.join(', ')}].`);
}

function eulerMaruyamaExplanation(x, mu, sigma, dt, dW, next, muLabel, sigmaLabel) {
    return [
        `Evaluate the drift μ(x) = ${muLabel} at x = ${fmt(x)}: μ = ${fmt(mu)}.`,
        `Evaluate the diffusion σ(x) = ${sigmaLabel} at x = ${fmt(x)}: σ = ${fmt(sigma)}.`,
        `Draw a Brownian increment ΔW ~ N(0, Δt) with Δt = ${fmt(dt)}: ΔW = ${fmt(dW)}.`,
        `Euler–Maruyama update: x + μΔt + σΔW = ${fmt(x)} + (${fmt(mu)})(${fmt(dt)}) + (${fmt(sigma)})(${fmt(dW)}) = ${fmt(next)}.`
    ];
}

function queueMetrics(lambda, mu) {
    const rho = lambda / mu;
    if (rho >= 1) return { rho, stable: false };
    const L = rho / (1 - rho);
    const W = L / lambda;
    const Lq = rho * rho / (1 - rho);
    const Wq = Lq / lambda;
    return { rho, stable: true, L, W, Lq, Wq };
}

function stationaryExplanation(P0, iterations, measureName) {
    const P = stochasticMatrix(P0);
    const n = integer(iterations ?? 100, 'Iterations', 1, 100000);
    const start = Array(P.length).fill(1 / P.length);
    const first = math.multiply(start, P);
    const pi = stationaryDistribution(P, n);
    const residual = Math.max(...math.subtract(math.multiply(pi, P), pi).map(Math.abs));
    const notes = residual > 1e-6
        ? ['The iteration has not settled (the chain may be periodic or reducible) — try more iterations or check convergenceTheorem(P).']
        : [];
    return {
        steps: [
            `Start from the uniform distribution ${measureName}⁽⁰⁾ = ${fmt(start)}.`,
            `Apply one step of the chain: ${measureName}⁽¹⁾ = ${measureName}⁽⁰⁾P = ${fmt(first)}.`,
            `Repeat ${measureName}⁽ᵏ⁺¹⁾ = ${measureName}⁽ᵏ⁾P for ${n} iterations: ${measureName}⁽${n}⁾ = ${fmt(pi)}.`,
            `Check the balance equation ${measureName}P = ${measureName}: largest |(${measureName}P − ${measureName})ᵢ| = ${fmt(residual)}; Σ${measureName}ᵢ = ${fmt(sumOf(pi))}.`
        ],
        result: `${measureName} = ${fmt(pi)}`,
        notes
    };
}

function stationarityHeuristic(samples0, label) {
    const samples = vector(samples0, 'Samples', 2);
    const half = Math.floor(samples.length / 2);
    const firstHalf = samples.slice(0, half);
    const secondHalf = samples.slice(half);
    const overall = meanOf(samples);
    return {
        steps: [
            `Sample mean x̄ = Σxₜ / n = ${fmt(sumOf(samples))} / ${samples.length} = ${fmt(overall)}.`,
            `Split the path in half: mean of first half = ${fmt(meanOf(firstHalf))}, mean of second half = ${fmt(meanOf(secondHalf))}.`,
            `A ${label} process keeps the same distribution over time, so the two halves should look alike; the means differ by ${fmt(Math.abs(meanOf(firstHalf) - meanOf(secondHalf)))}.`
        ],
        result: `x̄ = ${fmt(overall)}`,
        notes: ['One finite sample path cannot prove stationarity; the half-sample comparison is a quick consistency check.']
    };
}

function martingaleFamily(process0, kind) {
    const process = vector(process0, 'Process', 2);
    const increments = pathIncrements(process);
    const drift = meanOf(increments);
    const result = kind === 'martingale'
        ? martingale(process)
        : kind === 'supermartingale' ? supermartingale(process) : submartingale(process);
    const rule = {
        martingale: ['E[Xₙ₊₁ | Fₙ] = Xₙ', 'average increment ≈ 0'],
        supermartingale: ['E[Xₙ₊₁ | Fₙ] ≤ Xₙ', 'average increment ≤ 0'],
        submartingale: ['E[Xₙ₊₁ | Fₙ] ≥ Xₙ', 'average increment ≥ 0']
    }[kind];
    return {
        steps: [
            `Definition: a ${kind} satisfies ${rule[0]} — the expected next increment is ${kind === 'martingale' ? 'zero' : kind === 'supermartingale' ? 'non-positive' : 'non-negative'}.`,
            `Increments ΔXₙ = Xₙ₊₁ − Xₙ: ${pathPreview(increments)}.`,
            `Average increment = ${fmt(sumOf(increments))} / ${increments.length} = ${fmt(drift)}.`,
            `Compare with the rule (${rule[1]}).`
        ],
        result: `${result[kind] ? 'Consistent' : 'Not consistent'} with a ${kind} (average increment ${fmt(drift)})`,
        notes: ['A single observed path can only be checked for consistency with the conditional-expectation rule, not proven to satisfy it.']
    };
}

function sdeStep(args, labels) {
    const [x0, driftSpec, diffusionSpec, dt0] = args;
    const x = num(x0, labels.x);
    const drift = toFunction(driftSpec, 'Drift μ(x)');
    const diffusion = toFunction(diffusionSpec, 'Diffusion σ(x)');
    const dt = positive(dt0 ?? 0.01, 'dt');
    const dW = brownianIncrement(dt);
    return { x, drift, diffusion, dt, dW };
}

const STOCHASTIC_MODES = {
    markovChain: {
        syntax: 'markovChain(states, P, currentState)',
        args: [3, 3],
        run([states, P0, current]) {
            const P = stochasticMatrix(P0);
            const labels = stateLabels(states, P.length);
            const i = resolveState(current, labels);
            const step = markovChain(labels, P, i);
            return {
                steps: [
                    `${describeStates(labels)} Current state X₀ = ${labels[i]}.`,
                    `Read row ${i} of P — the probabilities of leaving ${labels[i]}: ${fmt(P[i])}.`,
                    `Accumulate the row into a CDF: F = ${fmt(step.cumulativeProbabilities)}.`,
                    `Draw U ~ Uniform(0, 1): U = ${fmt(step.random)}.`,
                    `Pick the first state j with U ≤ F(j): j = ${step.nextState}.`
                ],
                result: `X₁ = ${labels[step.nextState]}`,
                notes: [RANDOM_NOTE]
            };
        }
    },
    ehrenfestChain: {
        syntax: 'ehrenfestChain(n, state)',
        args: [2, 2],
        run([n0, state0]) {
            const n = integer(n0, 'n', 1);
            const k = integer(state0, 'State', 0, n);
            const result = ehrenfestChain(n, k);
            const right = result.transitionProbabilities[k + 1];
            const left = result.transitionProbabilities[k - 1];
            return {
                steps: [
                    `Model: ${n} balls split between two urns; the state k = ${k} counts the balls in urn A. Each step one of the ${n} balls is chosen uniformly and moved.`,
                    `Move a ball into urn A (k → k + 1) when the chosen ball is in urn B: P = (n − k)/n = (${n} − ${k})/${n} = ${fmt(right)}.`,
                    `Move a ball out of urn A (k → k − 1) when the chosen ball is in urn A: P = k/n = ${k}/${n} = ${fmt(left)}.`
                ],
                result: `P(${k}→${k + 1}) = ${fmt(right)}, P(${k}→${k - 1}) = ${fmt(left)}`,
                notes: [`The stationary distribution is Binomial(${n}, 1/2).`]
            };
        }
    },
    wrightFisherModel: {
        syntax: 'wrightFisherModel(populationSize, alleleFrequency)',
        args: [2, 2],
        run([N0, p0]) {
            const N = integer(N0, 'Population size', 1);
            const p = probability(p0, 'Allele frequency');
            const result = wrightFisherModel(N, p);
            return {
                steps: [
                    `Each of the N = ${N} gene copies in the next generation picks a parent copy at random, so the allele count is Binomial(N, p) with p = ${fmt(p)}.`,
                    `Expected copies E[X] = Np = ${N} × ${fmt(p)} = ${fmt(result.expectedCopies)}.`,
                    `Variance Var[X] = Np(1 − p) = ${N} × ${fmt(p)} × ${fmt(1 - p)} = ${fmt(N * p * (1 - p))} — this sampling noise is genetic drift.`
                ],
                result: `Expected copies = ${fmt(result.expectedCopies)}`
            };
        }
    },
    twostageMarkov: {
        syntax: 'twostageMarkov(P1, P2)',
        args: [2, 2],
        run: ([A, B]) => twoStepExplanation(A, B, twostageMarkov)
    },
    chapmanKolmogorovEquation: {
        syntax: 'chapmanKolmogorovEquation(P1, P2)',
        args: [2, 2],
        run: ([A, B]) => twoStepExplanation(A, B, chapmanKolmogorovEquation)
    },
    transitionProbability: {
        syntax: 'transitionProbability(P, from, to, steps)',
        args: [4, 4],
        run([P0, from0, to0, steps0]) {
            const P = stochasticMatrix(P0);
            const labels = stateLabels(undefined, P.length);
            const from = resolveState(from0, labels, 'From state');
            const to = resolveState(to0, labels, 'To state');
            const n = integer(steps0, 'Steps', 0, 10000);
            const power = matrixPower(P, n);
            const value = transitionProbability(P, from, to, n);
            const steps = [`n-step probabilities are the entries of the matrix power Pⁿ (Chapman–Kolmogorov).`];
            if (n >= 2 && n <= 4) {
                for (let k = 2; k <= n; k++) steps.push(`P^${k} = ${fmt(matrixPower(P, k))}.`);
            } else {
                steps.push(`P^${n} = ${fmt(power)}.`);
            }
            steps.push(`Read row ${from}, column ${to}: P^${n}(${from}, ${to}) = ${fmt(value)}.`);
            return { steps, result: `P(X${n} = ${to} | X0 = ${from}) = ${fmt(value)}` };
        }
    },
    strongMarkovProperty: {
        syntax: 'strongMarkovProperty(chain, stoppingTime)',
        args: [2, 2],
        run([chain0, T0]) {
            const chain = list(chain0, 'Chain');
            const T = integer(T0, 'Stopping time', 0, chain.length - 1);
            const result = strongMarkovProperty(chain, T);
            return {
                steps: [
                    `Observed path: ${pathPreview(chain)}; stopping time T = ${T}.`,
                    `State at the stopping time: X_T = X_${T} = ${fmt(chain[T])}.`,
                    `Strong Markov property: given X_T = ${fmt(chain[T])}, the shifted process (X_{T+n})ₙ is a fresh copy of the chain started at ${fmt(chain[T])}, independent of what happened before T.`,
                    `Restarted path: ${pathPreview(chain.slice(T))}.`
                ],
                result: result.theorem
            };
        }
    },
    irreducibleSet: {
        syntax: 'irreducibleSet(P)',
        args: [1, 1],
        run([P0]) {
            const P = stochasticMatrix(P0);
            const reach = P.map((_, i) => reachableStates(P, i));
            const irreducible = irreducibleSet(P);
            return {
                steps: [
                    'A chain is irreducible when every state can reach every other state along transitions with P(i, j) > 0.',
                    ...reach.map((row, i) => `From state ${i} you can reach {${row.map((ok, j) => (ok ? j : null)).filter((j) => j !== null).join(', ')}}.`),
                    irreducible ? 'Every state reaches all states.' : `States that cannot reach everything: ${reach.map((row, i) => (row.every(Boolean) ? null : i)).filter((i) => i !== null).join(', ')}.`
                ],
                result: irreducible ? 'Irreducible (one communicating class)' : 'Not irreducible'
            };
        }
    },
    stationaryDistribution: {
        syntax: 'stationaryDistribution(P, iterations)',
        args: [1, 2],
        run: ([P, iterations]) => stationaryExplanation(P, iterations, 'π')
    },
    stationaryMeasure: {
        syntax: 'stationaryMeasure(P)',
        args: [1, 1],
        run: ([P]) => stationaryExplanation(P, 100, 'μ')
    },
    renewalChain: {
        syntax: 'renewalChain(returnProbabilities)',
        args: [1, 1],
        run([f0]) {
            const f = vector(f0, 'Return probabilities');
            f.forEach((item, i) => probability(item, `f${i + 1}`));
            const result = renewalChain(f);
            const total = result.renewal;
            if (total > 1 + 1e-9) throw new Error(`First-return probabilities sum to ${fmt(total)}, but they cannot exceed 1.`);
            const recurrent = Math.abs(total - 1) < 1e-9;
            const steps = [
                `fₙ = P(first return to the start at time n): ${fmt(f)}.`,
                `Total return probability f = Σfₙ = ${f.map(fmt).join(' + ')} = ${fmt(total)}.`,
                `The state is recurrent if f = 1 and transient if f < 1.`
            ];
            if (recurrent) steps.push(`Mean recurrence time Σ n·fₙ = ${fmt(sumOf(f.map((item, i) => (i + 1) * item)))}.`);
            return { steps, result: `f = ${fmt(total)} (${recurrent ? 'recurrent' : 'transient'})` };
        }
    },
    asymptoticFrequency: {
        syntax: 'asymptoticFrequency(chain)',
        args: [1, 1],
        run([chain0]) {
            const chain = list(chain0, 'Chain');
            const result = asymptoticFrequency(chain.map(fmt));
            return {
                steps: [
                    `Count visits to each state along the ${chain.length}-step path.`,
                    `Divide each count by ${chain.length}: ${Object.entries(result).map(([state, share]) => `${state}: ${fmt(share * chain.length)}/${chain.length}`).join(', ')}.`,
                    'For an irreducible positive-recurrent chain these long-run frequencies converge to the stationary distribution (ergodic theorem).'
                ],
                result: fmt(result)
            };
        }
    },
    doublyStochastic: {
        syntax: 'doublyStochastic(P)',
        args: [1, 1],
        run([P0]) {
            const P = squareMatrix(P0, 'P');
            const rows = P.map(sumOf);
            const columns = P.map((_, j) => sumOf(P.map((row) => row[j])));
            const doubly = doublyStochastic(P);
            return {
                steps: [
                    `Row sums: ${fmt(rows)} (each must be 1).`,
                    `Column sums: ${fmt(columns)} (each must be 1).`
                ],
                result: doubly ? 'Doubly stochastic' : 'Not doubly stochastic',
                notes: doubly ? ['For a doubly stochastic chain the uniform distribution is stationary.'] : []
            };
        }
    },
    period: {
        display: 'markovPeriod',
        syntax: 'markovPeriod(P, state, iterations)',
        args: [2, 3],
        run([P0, state0, iterations0]) {
            const P = stochasticMatrix(P0);
            const i = resolveState(state0, stateLabels(undefined, P.length), 'State');
            const N = integer(iterations0 ?? 20, 'Iterations', 1, 1000);
            const returns = [];
            let power = P;
            for (let n = 1; n <= N; n++) {
                if (power[i][i] > 0) returns.push(n);
                power = math.multiply(power, P);
            }
            const d = period(P, i, N);
            return {
                steps: [
                    `The period is d(i) = gcd{n ≥ 1 : Pⁿ(i, i) > 0}.`,
                    `Return times to state ${i} with positive probability (n ≤ ${N}): ${returns.length ? returns.join(', ') : 'none'}.`,
                    returns.length ? `gcd(${returns.join(', ')}) = ${d}.` : `No return within ${N} steps, so the period is undefined (reported as 0).`
                ],
                result: `d(${i}) = ${d}${d === 1 ? ' (aperiodic)' : ''}`
            };
        }
    },
    aperiodicChain: {
        syntax: 'aperiodicChain(P)',
        args: [1, 1],
        run([P0]) {
            const P = stochasticMatrix(P0);
            const periods = P.map((_, i) => period(P, i));
            const aperiodic = aperiodicChain(P);
            return {
                steps: [
                    'A chain is aperiodic when every state has period 1.',
                    `Periods d(i) = gcd{n : Pⁿ(i, i) > 0}: ${periods.map((d, i) => `d(${i}) = ${d}`).join(', ')}.`
                ],
                result: aperiodic ? 'Aperiodic' : 'Not aperiodic'
            };
        }
    },
    detailedBalance: {
        syntax: 'detailedBalance(P, pi)',
        args: [2, 2],
        run([P0, pi0]) {
            const P = stochasticMatrix(P0);
            const pi = probabilityVector(pi0, 'π', P.length);
            const checks = [];
            for (let i = 0; i < P.length; i++) {
                for (let j = i + 1; j < P.length; j++) {
                    const lhs = pi[i] * P[i][j];
                    const rhs = pi[j] * P[j][i];
                    checks.push(`π${i}P(${i},${j}) = ${fmt(lhs)} vs π${j}P(${j},${i}) = ${fmt(rhs)} ${Math.abs(lhs - rhs) <= 1e-10 ? '✓' : '✗'}`);
                }
            }
            const holds = detailedBalance(P, pi);
            return {
                steps: [
                    'Detailed balance requires πᵢP(i, j) = πⱼP(j, i) for every pair of states.',
                    ...(checks.length > 15 ? [...checks.slice(0, 15), `… ${checks.length - 15} more pairs checked.`] : checks)
                ],
                result: holds ? 'Detailed balance holds — the chain is reversible and π is stationary' : 'Detailed balance fails'
            };
        }
    },
    metropolisHastings: {
        syntax: 'metropolisHastings(currentState, proposal(x), targetDensity(x))',
        args: [3, 3],
        run([x0, proposalSpec, targetSpec]) {
            const x = num(x0, 'Current state');
            const proposalFn = toFunction(proposalSpec, 'Proposal');
            const target = toFunction(targetSpec, 'Target density');
            const y = num(proposalFn(x), 'Proposal');
            const px = target(x);
            const py = target(y);
            if (!(px > 0)) throw new Error(`The target density must be positive at the current state (π(${fmt(x)}) = ${fmt(px)}).`);
            const alpha = Math.min(1, py / px);
            const u = rng();
            const next = metropolisHastings(x, () => y, target, u);
            return {
                steps: [
                    `Propose y = ${expressionLabel(proposalSpec)} at x = ${fmt(x)}: y = ${fmt(y)}.`,
                    `Evaluate the target π(x) = ${expressionLabel(targetSpec)}: π(${fmt(x)}) = ${fmt(px)}, π(${fmt(y)}) = ${fmt(py)}.`,
                    `Acceptance probability α = min(1, π(y)/π(x)) = min(1, ${fmt(py / px)}) = ${fmt(alpha)}.`,
                    `Draw U ~ Uniform(0, 1): U = ${fmt(u)}. ${u < alpha ? 'U < α, so accept the proposal.' : 'U ≥ α, so reject and stay put.'}`
                ],
                result: `Next state = ${fmt(next)}`,
                notes: ['This acceptance ratio assumes a symmetric proposal q(x→y) = q(y→x).', RANDOM_NOTE]
            };
        }
    },
    isingModel: {
        syntax: 'isingModel(spins, J)',
        args: [1, 2],
        run([spins0, J0]) {
            const spins = vector(spins0, 'Spins', 2);
            if (spins.some((s) => s !== 1 && s !== -1)) throw new Error('Spins must each be +1 or -1.');
            const J = num(J0 ?? 1, 'Coupling J');
            const result = isingModel(spins, J);
            const products = spins.slice(0, -1).map((s, i) => s * spins[i + 1]);
            return {
                steps: [
                    `1-D Ising chain with free ends: E = −J Σ sᵢsᵢ₊₁, J = ${fmt(J)}.`,
                    `Neighbour products sᵢsᵢ₊₁: ${fmt(products)} (sum ${fmt(sumOf(products))}).`,
                    `E = −(${fmt(J)})(${fmt(sumOf(products))}) = ${fmt(result.energy)}.`,
                    `Magnetization M = Σsᵢ = ${fmt(sumOf(spins))}.`
                ],
                result: `E = ${fmt(result.energy)}`
            };
        }
    },
    convergenceTheorem: {
        syntax: 'convergenceTheorem(P)',
        args: [1, 1],
        run([P0]) {
            const P = stochasticMatrix(P0);
            const result = convergenceTheorem(P);
            const steps = [
                `Irreducible (every state reaches every other): ${fmt(result.irreducible)}.`,
                `Aperiodic (every state has period 1): ${fmt(result.aperiodic)}.`,
                `${result.theorem}`
            ];
            if (result.converges) steps.push(`Limit distribution π = ${fmt(stationaryDistribution(P, 500))}; Pⁿ(i, ·) → π for every start i.`);
            return { steps, result: result.converges ? 'Converges to a unique stationary distribution' : 'Convergence theorem does not apply' };
        }
    },
    infiniteStateSpace: {
        syntax: 'infiniteStateSpace(states)',
        args: [1, 1],
        run([generator0]) {
            const generator = list(generator0, 'States');
            const result = infiniteStateSpace(generator);
            return {
                steps: [
                    `First states listed: ${fmt(result.exampleStates)}.`,
                    'With a countably infinite state space, irreducible + aperiodic is no longer enough for convergence — the chain must also be positive recurrent.'
                ],
                result: result.theorem
            };
        }
    },
    mg1queue: {
        syntax: 'mg1queue(arrivalRate, serviceRate)',
        args: [2, 2],
        run: ([lambda, mu]) => utilizationExplanation(lambda, mu, 'M/G/1', mg1queue, ['Use pollaczekKhinchineFormula(λ, E[S], E[S²]) for waiting times.'])
    },
    queuingTheory: {
        syntax: 'queuingTheory(arrivalRate, serviceRate)',
        args: [2, 2],
        run: ([lambda, mu]) => utilizationExplanation(lambda, mu, 'single-server', queuingTheory)
    },
    recurrence: {
        display: 'markovRecurrence',
        syntax: 'markovRecurrence(returnProbability)',
        args: [1, 1],
        run: ([f]) => recurrenceExplanation(f)
    },
    transience: {
        syntax: 'transience(returnProbability)',
        args: [1, 1],
        run: ([f]) => recurrenceExplanation(f)
    },
    stochasticProcess: {
        syntax: 'stochasticProcess(states, times)',
        args: [2, 2],
        run([states0, times0]) {
            const states = list(states0, 'States');
            const times = list(times0, 'Times');
            if (states.length !== times.length) throw new Error('States and times must have the same length.');
            const result = stochasticProcess(states, times);
            return {
                steps: [
                    `${result.definition} Here the index set is {${times.map(fmt).join(', ')}}.`,
                    `Pair each time with its observed value: ${result.samplePaths.map((p) => `X(${fmt(p.time)}) = ${fmt(p.state)}`).join(', ')}.`
                ],
                result: `Sample path with ${times.length} observations`
            };
        }
    },
    finiteDimensionalDistribution: {
        syntax: 'finiteDimensionalDistribution(states, times, timePoints)',
        args: [3, 3],
        run([states0, times0, points0]) {
            const states = list(states0, 'States');
            const times = list(times0, 'Times');
            if (states.length !== times.length) throw new Error('States and times must have the same length.');
            const points = list(points0, 'Time points');
            const process = stochasticProcess(states, times);
            const result = finiteDimensionalDistribution(process, points);
            const missing = points.filter((_, i) => !result.distribution[i]);
            if (missing.length) throw new Error(`No observation at time ${missing.map(fmt).join(', ')}.`);
            const values = result.distribution.map((p) => p.state);
            return {
                steps: [
                    `A finite-dimensional distribution looks at the joint law of (X(t₁), …, X(tₖ)) for chosen times t = ${fmt(points)}.`,
                    `Read the observed values at those times: ${points.map((t, i) => `X(${fmt(t)}) = ${fmt(values[i])}`).join(', ')}.`
                ],
                result: `(X(t₁), …, X(tₖ)) = ${fmt(values)}`
            };
        }
    },
    gaussianStochasticProcess: {
        syntax: 'gaussianStochasticProcess(mean(t), covariance(s, t), timePoints)',
        args: [2, 3],
        run([meanSpec, covSpec, points0]) {
            const meanFn = toFunction(meanSpec, 'Mean function');
            const covFn = toFunction(covSpec, 'Covariance function', ['s', 't']);
            const points = points0 === undefined ? [0, 1, 2] : vector(points0, 'Time points');
            const result = gaussianStochasticProcess(meanFn, covFn);
            const m = points.map((t) => meanFn(t));
            const K = points.map((s) => points.map((t) => covFn(s, t)));
            return {
                steps: [
                    `Mean m(t) = ${expressionLabel(meanSpec)}; covariance k(s, t) = ${expressionLabel(covSpec)}.`,
                    `Evaluate the mean at t = ${fmt(points)}: m = ${fmt(m)}.`,
                    `Build the covariance matrix Kᵢⱼ = k(tᵢ, tⱼ): K = ${fmt(K)}.`,
                    `${result.theorem}`
                ],
                result: `(X(t₁), …, X(t${points.length === 1 ? '₁' : 'ₙ'})) ~ N(${fmt(m)}, ${fmt(K)})`
            };
        }
    },
    stationaryProcess: {
        syntax: 'stationaryProcess(samples)',
        args: [1, 1],
        run: ([samples]) => stationarityHeuristic(samples, 'stationary')
    },
    strictlyStationaryProcess: {
        syntax: 'strictlyStationaryProcess(samples)',
        args: [1, 1],
        run: ([samples]) => {
            const explanation = stationarityHeuristic(samples, 'strictly stationary');
            explanation.steps.unshift('Strict stationarity: every finite-dimensional distribution is unchanged by a time shift.');
            return explanation;
        }
    },
    secondOrderStationaryProcess: {
        syntax: 'secondOrderStationaryProcess(samples)',
        args: [1, 1],
        run([samples0]) {
            const samples = vector(samples0, 'Samples', 2);
            const result = secondOrderStationaryProcess(samples);
            const gamma1 = sumOf(samples.slice(0, -1).map((x, t) => (x - result.mean) * (samples[t + 1] - result.mean))) / samples.length;
            return {
                steps: [
                    'Weak (second-order) stationarity: constant mean and an autocovariance γ(h) that depends only on the lag h.',
                    `Mean x̄ = ${fmt(result.mean)}.`,
                    `Variance γ(0) = (1/n)Σ(xₜ − x̄)² = ${fmt(result.variance)}.`,
                    `Lag-1 autocovariance γ(1) = (1/n)Σ(xₜ − x̄)(xₜ₊₁ − x̄) = ${fmt(gamma1)}; autocorrelation ρ(1) = γ(1)/γ(0) = ${result.variance ? fmt(gamma1 / result.variance) : '—'}.`
                ],
                result: `x̄ = ${fmt(result.mean)}, γ(0) = ${fmt(result.variance)}, γ(1) = ${fmt(gamma1)}`
            };
        }
    },
    densityFunction: {
        syntax: 'densityFunction(x, lambda)',
        args: [2, 2],
        run([x0, lambda0]) {
            const x = num(x0, 'x');
            const lambda = positive(lambda0, 'λ');
            const value = densityFunction(x, lambda);
            return {
                steps: [
                    'Exponential density f(x) = λe^(−λx) for x ≥ 0, and 0 for x < 0.',
                    x < 0 ? `x = ${fmt(x)} < 0, so f(x) = 0.` : `f(${fmt(x)}) = ${fmt(lambda)} × e^(−${fmt(lambda)} × ${fmt(x)}) = ${fmt(value)}.`
                ],
                result: `f(${fmt(x)}) = ${fmt(value)}`
            };
        }
    },
    exponentialDistribution: {
        syntax: 'exponentialDistribution(x, lambda)',
        args: [2, 2],
        run([x0, lambda0]) {
            const x = num(x0, 'x');
            const lambda = positive(lambda0, 'λ');
            const result = exponentialDistribution(x, lambda);
            return {
                steps: [
                    `pdf f(x) = λe^(−λx) = ${fmt(result.pdf)}.`,
                    `cdf F(x) = 1 − e^(−λx) = ${fmt(result.cdf)}; survival P(X > x) = ${fmt(1 - result.cdf)}.`,
                    `Mean 1/λ = ${fmt(result.mean)}; variance 1/λ² = ${fmt(result.variance)}.`
                ],
                result: `f = ${fmt(result.pdf)}, F = ${fmt(result.cdf)}, E[X] = ${fmt(result.mean)}, Var[X] = ${fmt(result.variance)}`,
                notes: ['Memoryless: P(X > s + t | X > s) = P(X > t).']
            };
        }
    },
    poissonProcess: {
        syntax: 'poissonProcess(lambda, t, k)',
        args: [3, 3],
        run([lambda0, t0, k0]) {
            const lambda = positive(lambda0, 'λ');
            const t = nonNegative(t0, 't');
            const k = integer(k0, 'k', 0, 170);
            const value = poissonProcess(lambda, t, k);
            return {
                steps: [
                    `N(t) ~ Poisson(λt) with mean λt = ${fmt(lambda)} × ${fmt(t)} = ${fmt(lambda * t)}.`,
                    `P(N(t) = k) = (λt)^k e^(−λt) / k! = ${fmt(lambda * t)}^${k} × e^(−${fmt(lambda * t)}) / ${k}!.`,
                    `= ${fmt(Math.pow(lambda * t, k))} × ${fmt(Math.exp(-lambda * t))} / ${fmt(factorial(k))} = ${fmt(value)}.`
                ],
                result: `P(N(${fmt(t)}) = ${k}) = ${fmt(value)}`
            };
        }
    },
    independentIncrements: {
        syntax: 'independentIncrements([a, b], [c, d])',
        args: [2, 2],
        run([first0, second0]) {
            const interval = (value, name) => {
                value = toPlain(value);
                const pair = Array.isArray(value) ? value : [value?.start, value?.end];
                const [start, end] = pair.map((item, i) => num(item, `${name}[${i}]`));
                if (end < start) throw new Error(`${name} must have start ≤ end.`);
                return { start, end };
            };
            const I1 = interval(first0, 'Interval 1');
            const I2 = interval(second0, 'Interval 2');
            const result = independentIncrements(I1, I2);
            return {
                steps: [
                    `Intervals (${fmt(I1.start)}, ${fmt(I1.end)}] and (${fmt(I2.start)}, ${fmt(I2.end)}].`,
                    `They are disjoint when one ends before the other starts: ${fmt(result.disjoint)}.`,
                    result.disjoint
                        ? 'So N(b) − N(a) and N(d) − N(c) are independent Poisson counts.'
                        : 'They overlap, so the two counts share events and are not independent.'
                ],
                result: result.disjoint ? 'Increments are independent' : 'Increments overlap (not independent)'
            };
        }
    },
    totalVariationDistance: {
        syntax: 'totalVariationDistance(P, Q)',
        args: [2, 2],
        run([P0, Q0]) {
            const P = vector(P0, 'P');
            const Q = vector(Q0, 'Q');
            if (P.length !== Q.length) throw new Error('P and Q must have the same length.');
            const differences = P.map((p, i) => Math.abs(p - Q[i]));
            const value = totalVariationDistance(P, Q);
            return {
                steps: [
                    'd_TV(P, Q) = ½ Σ |P(i) − Q(i)|.',
                    `Absolute differences: ${fmt(differences)} (sum ${fmt(sumOf(differences))}).`,
                    `Halve the sum: ${fmt(sumOf(differences))} / 2 = ${fmt(value)}.`
                ],
                result: `d_TV = ${fmt(value)}`
            };
        }
    },
    nonHomogenousPoissonProcess: {
        syntax: 'nonHomogenousPoissonProcess(rate(t), t0, t1, steps)',
        args: [3, 4],
        run([rateSpec, t00, t10, steps0]) {
            const rate = toFunction(rateSpec, 'Rate λ(t)');
            const t0 = num(t00, 't0');
            const t1 = num(t10, 't1');
            if (t1 < t0) throw new Error('t1 must be at least t0.');
            const n = integer(steps0 ?? 1000, 'Steps', 1, 1000000);
            const { cumulativeIntensity: Lambda } = nonHomogenousPoissonProcess(rate, t0, t1, n);
            return {
                steps: [
                    `Rate function λ(t) = ${expressionLabel(rateSpec)}.`,
                    `Cumulative intensity Λ = ∫ λ(t) dt from ${fmt(t0)} to ${fmt(t1)}, approximated with a ${n}-step Riemann sum: Λ ≈ ${fmt(Lambda)}.`,
                    `The count on this interval is Poisson(Λ): E[N] = Var[N] = ${fmt(Lambda)}, and P(no events) = e^(−Λ) = ${fmt(Math.exp(-Lambda))}.`
                ],
                result: `Λ ≈ ${fmt(Lambda)}`
            };
        }
    },
    compoundPoissonProcess: {
        syntax: 'compoundPoissonProcess(lambda, jumpSizes)',
        args: [2, 2],
        run([lambda0, jumps0]) {
            const lambda = positive(lambda0, 'λ');
            const jumps = vector(jumps0, 'Jump sizes');
            const result = compoundPoissonProcess(lambda, jumps);
            const meanJump = meanOf(jumps);
            return {
                steps: [
                    'Compound Poisson: S(t) = Σᵢ Yᵢ over the N(t) events of a rate-λ Poisson process.',
                    `Observed ${jumps.length} jumps: S = ${jumps.map(fmt).join(' + ')} = ${fmt(result.value)}.`,
                    `Average jump size ${fmt(meanJump)}, so the long-run growth rate is λE[Y] ≈ ${fmt(lambda)} × ${fmt(meanJump)} = ${fmt(lambda * meanJump)} per unit time.`
                ],
                result: `S = ${fmt(result.value)}`
            };
        }
    },
    thinningPoissonProcess: {
        syntax: 'thinningPoissonProcess(lambda, p)',
        args: [2, 2],
        run([lambda0, p0]) {
            const lambda = positive(lambda0, 'λ');
            const p = probability(p0, 'p');
            const result = thinningPoissonProcess(lambda, p);
            return {
                steps: [
                    `Keep each event of a rate-${fmt(lambda)} Poisson process independently with probability p = ${fmt(p)}.`,
                    `Kept events form a Poisson process with rate λp = ${fmt(result.thinnedRate)}.`,
                    `Discarded events form an independent Poisson process with rate λ(1 − p) = ${fmt(lambda * (1 - p))}.`
                ],
                result: `Thinned rate = ${fmt(result.thinnedRate)}`
            };
        }
    },
    mginfinityqueue: {
        syntax: 'mginfinityqueue(lambda, mu)',
        args: [2, 2],
        run([lambda0, mu0]) {
            const lambda = positive(lambda0, 'λ');
            const mu = positive(mu0, 'μ');
            const result = mginfinityqueue(lambda, mu);
            return {
                steps: [
                    'M/G/∞: every customer gets their own server, so nobody waits.',
                    `In steady state the number in system is Poisson with mean λ/μ = ${fmt(lambda)} / ${fmt(mu)} = ${fmt(result.expectedCustomers)}.`,
                    `P(system empty) = e^(−λ/μ) = ${fmt(Math.exp(-result.expectedCustomers))}.`
                ],
                result: `E[N] = ${fmt(result.expectedCustomers)}`
            };
        }
    },
    superpositionPoissonProcesses: {
        syntax: 'superpositionPoissonProcesses(rates)',
        args: [1, 1],
        run([rates0]) {
            const rates = vector(rates0, 'Rates');
            rates.forEach((rate, i) => positive(rate, `Rate ${i + 1}`));
            const result = superpositionPoissonProcesses(rates);
            return {
                steps: [
                    'Merging independent Poisson processes gives a Poisson process whose rate is the sum of the rates.',
                    `λ = ${rates.map(fmt).join(' + ')} = ${fmt(result.combinedRate)}.`,
                    `Each event comes from stream i with probability λᵢ/λ: ${fmt(rates.map((rate) => rate / result.combinedRate))}.`
                ],
                result: `Combined rate = ${fmt(result.combinedRate)}`
            };
        }
    },
    poissonConditionalDistribution: {
        syntax: 'poissonConditionalDistribution(n, k, t, s)',
        args: [4, 4],
        run([n0, k0, t0, s0]) {
            const n = integer(n0, 'n', 0);
            const k = integer(k0, 'k', 0, n);
            const t = positive(t0, 't');
            const s = nonNegative(s0, 's');
            if (s > t) throw new Error('s must be between 0 and t.');
            const value = poissonConditionalDistribution(n, k, t, s);
            return {
                steps: [
                    `Given N(t) = ${n}, the event times are uniform on [0, t], so each lands in [0, s] with probability s/t = ${fmt(s)}/${fmt(t)} = ${fmt(s / t)}.`,
                    `Therefore N(s) | N(t) = n ~ Binomial(n, s/t).`,
                    `P(N(s) = ${k} | N(t) = ${n}) = C(${n}, ${k}) (${fmt(s / t)})^${k} (${fmt(1 - s / t)})^${n - k} = ${fmt(choose(n, k))} × ${fmt(Math.pow(s / t, k))} × ${fmt(Math.pow(1 - s / t, n - k))} = ${fmt(value)}.`
                ],
                result: `P = ${fmt(value)}`
            };
        }
    },
    diffusionProcess: {
        syntax: 'diffusionProcess(x0, drift(x), diffusion(x), dt)',
        args: [3, 4],
        run(args) {
            const { x, drift, diffusion, dt, dW } = sdeStep(args, { x: 'x0' });
            const result = diffusionProcess(x, drift, diffusion, dt, dW);
            return {
                steps: [
                    'Diffusion dXₜ = μ(Xₜ)dt + σ(Xₜ)dWₜ, advanced one Euler–Maruyama step.',
                    ...eulerMaruyamaExplanation(x, drift(x), diffusion(x), dt, dW, result.nextState, expressionLabel(args[1]), expressionLabel(args[2]))
                ],
                result: `X(t + Δt) = ${fmt(result.nextState)}`,
                notes: [RANDOM_NOTE]
            };
        }
    },
    stochasticDifferentialEquation: {
        syntax: 'stochasticDifferentialEquation(x, drift(x), diffusion(x), dt)',
        args: [3, 4],
        run(args) {
            const { x, drift, diffusion, dt, dW } = sdeStep(args, { x: 'x' });
            const next = stochasticDifferentialEquation(x, drift, diffusion, dt, dW);
            return {
                steps: [
                    'SDE dXₜ = μ(Xₜ)dt + σ(Xₜ)dWₜ, discretized with Euler–Maruyama.',
                    ...eulerMaruyamaExplanation(x, drift(x), diffusion(x), dt, dW, next, expressionLabel(args[1]), expressionLabel(args[2]))
                ],
                result: `X(t + Δt) = ${fmt(next)}`,
                notes: [RANDOM_NOTE]
            };
        }
    },
    ergodicProcess: {
        syntax: 'ergodicProcess(samples)',
        args: [1, 1],
        run([samples0]) {
            const samples = vector(samples0, 'Samples');
            const result = ergodicProcess(samples);
            return {
                steps: [
                    `Time average (1/n)Σxₜ = ${fmt(sumOf(samples))} / ${samples.length} = ${fmt(result.sampleMean)}.`,
                    `${result.definition} For an ergodic process this time average estimates E[X].`
                ],
                result: `Time average = ${fmt(result.sampleMean)}`,
                notes: ['Ergodicity is a property of the process; one path cannot prove it.']
            };
        }
    },
    adjointSemigroup: {
        syntax: 'adjointSemigroup(matrix)',
        args: [1, 1],
        run([A0]) {
            const A = squareMatrix(A0, 'Matrix');
            const result = adjointSemigroup(A);
            return {
                steps: [
                    'For a real matrix the adjoint is the transpose: ⟨Af, g⟩ = ⟨f, Aᵀg⟩.',
                    `Swap rows and columns: Aᵀ = ${fmt(result.adjoint)}.`,
                    'The semigroup e^(tA) acting on functions has adjoint e^(tAᵀ) acting on distributions (backward vs forward equation).'
                ],
                result: `A* = ${fmt(result.adjoint)}`
            };
        }
    },
    multidimensionalDiffusionProcess: {
        syntax: 'multidimensionalDiffusionProcess(state, [drift1, drift2, …], [[σ11, σ12], [σ21, σ22]], dt)',
        args: [3, 4],
        run([state0, driftSpec0, sigmaSpec0, dt0]) {
            const state = vector(state0, 'State');
            const d = state.length;
            const driftSpec = list(driftSpec0, 'Drift vector');
            const sigmaSpec = toPlain(sigmaSpec0);
            if (driftSpec.length !== d) throw new Error(`The drift vector needs ${d} entries (one per state component).`);
            if (!Array.isArray(sigmaSpec) || sigmaSpec.length !== d || sigmaSpec.some((row) => !Array.isArray(row) || row.length !== d)) {
                throw new Error(`The diffusion matrix must be ${d}×${d}.`);
            }
            const dt = positive(dt0 ?? 0.01, 'dt');
            const driftFns = driftSpec.map((spec, i) => stateFunction(spec, `Drift ${i + 1}`, d));
            const sigmaFns = sigmaSpec.map((row, i) => row.map((spec, j) => stateFunction(spec, `σ${i + 1}${j + 1}`, d)));
            const result = multidimensionalDiffusionProcess(
                state,
                (x) => driftFns.map((fn) => fn(x)),
                (x) => sigmaFns.map((row) => row.map((fn) => fn(x))),
                dt
            );
            const noise = math.multiply(result.diffusionMatrix, result.brownianIncrement);
            return {
                steps: [
                    `Vector SDE dXₜ = μ(Xₜ)dt + Σ(Xₜ)dWₜ in ${d} dimensions (use x1 … x${d} in the entries).`,
                    `Drift at X = ${fmt(state)}: μ = ${fmt(result.drift)}.`,
                    `Diffusion matrix: Σ = ${fmt(result.diffusionMatrix)}.`,
                    `Independent Brownian increments ΔW ~ N(0, Δt·I), Δt = ${fmt(dt)}: ΔW = ${fmt(result.brownianIncrement)}.`,
                    `Noise term ΣΔW = ${fmt(noise)}; update X + μΔt + ΣΔW = ${fmt(result.nextState)}.`
                ],
                result: `X(t + Δt) = ${fmt(result.nextState)}`,
                notes: [RANDOM_NOTE]
            };
        }
    },
    lawOfLargeNumbers: {
        syntax: 'lawOfLargeNumbers(samples, theoreticalMean)',
        args: [1, 2],
        run([samples0, mean0]) {
            const samples = vector(samples0, 'Samples');
            const theoretical = mean0 === undefined ? null : num(mean0, 'Theoretical mean');
            const result = lawOfLargeNumbers(samples, theoretical);
            const checkpoints = [...new Set([1, Math.ceil(samples.length / 4), Math.ceil(samples.length / 2), samples.length])];
            const steps = [
                `Running means X̄ₙ = (1/n)ΣXᵢ: ${checkpoints.map((n) => `X̄${n} = ${fmt(meanOf(samples.slice(0, n)))}`).join(', ')}.`,
                `Final sample mean X̄ = ${fmt(result.sampleMean)}.`
            ];
            if (theoretical !== null) steps.push(`|X̄ − μ| = |${fmt(result.sampleMean)} − ${fmt(theoretical)}| = ${fmt(result.difference)}.`);
            steps.push(result.theorem);
            return { steps, result: `X̄ = ${fmt(result.sampleMean)}${theoretical !== null ? ` (error ${fmt(result.difference)})` : ''}` };
        }
    },
    strongLawOfLargeNumbers: {
        syntax: 'strongLawOfLargeNumbers(samples)',
        args: [1, 1],
        run([samples0]) {
            const samples = vector(samples0, 'Samples');
            const result = strongLawOfLargeNumbers(samples);
            return {
                steps: [
                    `Sample mean X̄ = ${fmt(sumOf(samples))} / ${samples.length} = ${fmt(result.sampleMean)}.`,
                    `${result.theorem} (convergence ${result.convergence}, which is stronger than convergence in probability).`
                ],
                result: `X̄ = ${fmt(result.sampleMean)}`
            };
        }
    },
    renewalProcess: {
        syntax: 'renewalProcess(interArrivalTimes)',
        args: [1, 1],
        run([times0]) {
            const times = vector(times0, 'Inter-arrival times');
            times.forEach((t, i) => positive(t, `Inter-arrival time ${i + 1}`));
            const result = renewalProcess(times);
            const meanGap = meanOf(times);
            return {
                steps: [
                    `Renewal times are partial sums Sₙ = X₁ + … + Xₙ: ${fmt(result.renewalTimes)}.`,
                    `N(t) counts renewals with Sₙ ≤ t; here N(${fmt(result.renewalTimes.at(-1))}) = ${times.length}.`,
                    `Mean inter-arrival time ${fmt(meanGap)}, so by the elementary renewal theorem N(t)/t → 1/E[X] ≈ ${fmt(1 / meanGap)}.`
                ],
                result: `Renewal times ${fmt(result.renewalTimes)}`
            };
        }
    },
    g1g1queue: {
        syntax: 'g1g1queue(meanInterarrivalTime, meanServiceTime)',
        args: [2, 2],
        run([a0, s0]) {
            const a = positive(a0, 'Mean interarrival time');
            const s = positive(s0, 'Mean service time');
            const result = g1g1queue(a, s);
            return {
                steps: [
                    `Arrival rate λ = 1/E[A] = ${fmt(1 / a)}; service rate μ = 1/E[S] = ${fmt(1 / s)}.`,
                    `Utilization ρ = λ/μ = E[S]/E[A] = ${fmt(s)} / ${fmt(a)} = ${fmt(result.utilization)}.`,
                    `The G/G/1 queue is stable when ρ < 1: ${fmt(result.stable)}.`
                ],
                result: `ρ = ${fmt(result.utilization)} (${result.stable ? 'stable' : 'unstable'})`
            };
        }
    },
    littlesFormula: {
        syntax: 'littlesFormula(lambda, W)',
        args: [2, 2],
        run([lambda0, W0]) {
            const lambda = nonNegative(lambda0, 'λ');
            const W = nonNegative(W0, 'W');
            const result = littlesFormula(lambda, W);
            return {
                steps: [
                    "Little's law: L = λW (average number in system = arrival rate × average time in system).",
                    `L = ${fmt(lambda)} × ${fmt(W)} = ${fmt(result.averageCustomers)}.`
                ],
                result: `L = ${fmt(result.averageCustomers)}`
            };
        }
    },
    pollaczekKhinchineFormula: {
        syntax: 'pollaczekKhinchineFormula(lambda, E[S], E[S^2])',
        args: [3, 3],
        run([lambda0, ES0, ES20]) {
            const lambda = positive(lambda0, 'λ');
            const ES = positive(ES0, 'E[S]');
            const ES2 = positive(ES20, 'E[S²]');
            if (ES2 < ES * ES - 1e-12) throw new Error('E[S²] must be at least E[S]² (variance cannot be negative).');
            const result = pollaczekKhinchineFormula(lambda, ES, ES2);
            const rho = lambda * ES;
            if (!result.stable) {
                return {
                    steps: [`ρ = λE[S] = ${fmt(lambda)} × ${fmt(ES)} = ${fmt(rho)} ≥ 1, so the queue grows without bound.`],
                    result: 'Unstable — no steady-state waiting time'
                };
            }
            const W = result.waitingTimeQueue + ES;
            return {
                steps: [
                    `Utilization ρ = λE[S] = ${fmt(lambda)} × ${fmt(ES)} = ${fmt(rho)} < 1.`,
                    `Pollaczek–Khinchine: W_q = λE[S²] / (2(1 − ρ)) = ${fmt(lambda)} × ${fmt(ES2)} / (2 × ${fmt(1 - rho)}) = ${fmt(result.waitingTimeQueue)}.`,
                    `Time in system W = W_q + E[S] = ${fmt(W)}.`,
                    `Little's law: L_q = λW_q = ${fmt(lambda * result.waitingTimeQueue)}, L = λW = ${fmt(lambda * W)}.`
                ],
                result: `W_q = ${fmt(result.waitingTimeQueue)}`
            };
        }
    },
    landauStuart: {
        syntax: 'landauStuart(z, mu, omega, dt)',
        args: [3, 4],
        run([z0, mu0, omega0, dt0]) {
            const z = math.isComplex(z0) ? z0 : num(z0, 'z');
            const mu = num(mu0, 'μ');
            const omega = num(omega0, 'ω');
            const dt = positive(dt0 ?? 0.01, 'dt');
            const result = landauStuart(z, mu, omega, dt);
            return {
                steps: [
                    'Landau–Stuart amplitude equation: dz/dt = (μ + iω − |z|²) z.',
                    `|z| = ${fmt(result.magnitude)}, so μ + iω − |z|² = ${fmt(math.complex(mu - result.magnitude ** 2, omega))}.`,
                    `Euler step: Δz = (μ + iω − |z|²) z Δt = ${fmt(result.dz)}.`,
                    `z + Δz = ${fmt(result.next)}.`
                ],
                result: `z(t + Δt) = ${fmt(result.next)}`,
                notes: mu > 0 ? [`For μ > 0 the orbit settles on a limit cycle with |z| = √μ = ${fmt(Math.sqrt(mu))}.`] : []
            };
        }
    },
    riemannStieltjes: {
        syntax: 'riemannStieltjes(fValues, gValues)',
        args: [2, 2],
        run([f0, g0]) {
            const f = vector(f0, 'f values', 2);
            const g = vector(g0, 'g values', 2);
            if (f.length !== g.length) throw new Error('f and g must be sampled at the same points.');
            const terms = f.slice(0, -1).map((value, i) => value * (g[i + 1] - g[i]));
            return {
                steps: [
                    '∫ f dg ≈ Σ f(tᵢ)[g(tᵢ₊₁) − g(tᵢ)].',
                    `Terms: ${f.slice(0, -1).map((value, i) => `${fmt(value)}×(${fmt(g[i + 1])} − ${fmt(g[i])})`).join(' + ')}.`,
                    `= ${terms.map(fmt).join(' + ')} = ${fmt(riemannStieltjes(f, g))}.`
                ],
                result: `∫ f dg ≈ ${fmt(riemannStieltjes(f, g))}`
            };
        }
    },
    itoIntegral: {
        syntax: 'itoIntegral(processValues, brownianIncrements)',
        args: [2, 2],
        run([X0, dW0]) {
            const X = vector(X0, 'Process values');
            const dW = vector(dW0, 'Brownian increments');
            if (X.length < dW.length) throw new Error('Provide a process value at the left end of every increment.');
            const value = itoIntegral(X, dW);
            return {
                steps: [
                    'Itô integral: evaluate the integrand at the LEFT end of each interval, ∫X dW ≈ Σ X(tᵢ) ΔWᵢ.',
                    `Terms: ${dW.map((w, i) => `${fmt(X[i])}×${fmt(w)}`).join(' + ')}.`,
                    `Sum = ${fmt(value)}.`
                ],
                result: `∫ X dW ≈ ${fmt(value)}`,
                notes: ['Left-point evaluation makes the Itô integral a martingale with mean zero.']
            };
        }
    },
    stratonovichIntegral: {
        syntax: 'stratonovichIntegral(processValues, brownianIncrements)',
        args: [2, 2],
        run([X0, dW0]) {
            const X = vector(X0, 'Process values', 2);
            const dW = vector(dW0, 'Brownian increments');
            if (X.length < dW.length + 1) throw new Error(`Provide ${dW.length + 1} process values for ${dW.length} increments (both endpoints of each interval).`);
            const mids = dW.map((_, i) => (X[i] + X[i + 1]) / 2);
            const value = stratonovichIntegral(X, dW);
            return {
                steps: [
                    'Stratonovich integral: use the MIDPOINT average of each interval, ∫X ∘ dW ≈ Σ ½(X(tᵢ) + X(tᵢ₊₁)) ΔWᵢ.',
                    `Midpoint values: ${fmt(mids)}.`,
                    `Terms: ${mids.map((m, i) => `${fmt(m)}×${fmt(dW[i])}`).join(' + ')} = ${fmt(value)}.`
                ],
                result: `∫ X ∘ dW ≈ ${fmt(value)}`,
                notes: ['Stratonovich integrals obey the ordinary chain rule; they differ from Itô by ½ times the quadratic covariation.']
            };
        }
    },
    langevinEquation: {
        syntax: 'langevinEquation(x, gamma, force, noise, dt)',
        args: [4, 5],
        run([x0, gamma0, force0, noise0, dt0]) {
            const x = num(x0, 'x');
            const gamma = nonNegative(gamma0, 'γ');
            const force = num(force0, 'Force');
            const noise = nonNegative(noise0, 'Noise strength');
            const dt = positive(dt0 ?? 0.01, 'dt');
            const dW = brownianIncrement(dt);
            const next = langevinEquation(x, gamma, force, noise, dt, dW);
            return {
                steps: [
                    'Langevin equation dx = (−γx + F)dt + σ dW.',
                    `Friction −γxΔt = −${fmt(gamma)} × ${fmt(x)} × ${fmt(dt)} = ${fmt(-gamma * x * dt)}.`,
                    `Force FΔt = ${fmt(force)} × ${fmt(dt)} = ${fmt(force * dt)}.`,
                    `Noise σΔW with ΔW ~ N(0, Δt): ${fmt(noise)} × ${fmt(dW)} = ${fmt(noise * dW)}.`,
                    `x + friction + force + noise = ${fmt(next)}.`
                ],
                result: `x(t + Δt) = ${fmt(next)}`,
                notes: [RANDOM_NOTE]
            };
        }
    },
    frobeniusForm: {
        syntax: 'frobeniusForm(coefficients)',
        args: [1, 1],
        run([c0]) {
            const c = vector(c0, 'Coefficients', 2);
            if (c[0] === 0) throw new Error('The leading coefficient must be non-zero.');
            const C = frobeniusForm(c);
            const n = c.length - 1;
            return {
                steps: [
                    `Polynomial p(λ) = ${c.map((a, i) => `${fmt(a)}λ^${n - i}`).join(' + ')}.`,
                    `Divide by the leading coefficient and place −aᵢ/a₀ in the first row: ${fmt(C[0])}.`,
                    `Put 1s on the sub-diagonal to shift each coordinate down: C = ${fmt(C)}.`
                ],
                result: `C = ${fmt(C)}`,
                notes: ['The eigenvalues of the companion (Frobenius) matrix are the roots of p.']
            };
        }
    },
    feymanKacformula: {
        display: 'feynmanKac',
        syntax: 'feynmanKac(payoff(x), paths)',
        args: [2, 2],
        run([payoffSpec, paths0]) {
            const payoff = toFunction(payoffSpec, 'Payoff');
            const paths = list(paths0, 'Paths');
            const terminal = paths.map((path, i) => num(Array.isArray(path) ? path.at(-1) : path, `Path ${i + 1}`));
            const values = terminal.map((x) => payoff(x));
            const estimate = feymanKacformula(payoff, terminal);
            return {
                steps: [
                    'Feynman–Kac: the PDE solution u(x, t) equals E[g(X_T) | X_t = x], estimated by Monte Carlo.',
                    `Terminal values X_T: ${pathPreview(terminal)}.`,
                    `Payoff g(x) = ${expressionLabel(payoffSpec)} on each path: ${pathPreview(values)}.`,
                    `Average: ${fmt(sumOf(values))} / ${values.length} = ${fmt(estimate)}.`
                ],
                result: `u ≈ ${fmt(estimate)}`,
                notes: ['Multiply by e^(−r(T − t)) if the PDE includes discounting.']
            };
        }
    },
    fokkerPlanck: {
        syntax: 'fokkerPlanck(drift(x), diffusion(x), x)',
        args: [3, 3],
        run([driftSpec, sigmaSpec, x0]) {
            const drift = toFunction(driftSpec, 'Drift μ(x)');
            const sigma = toFunction(sigmaSpec, 'Diffusion σ(x)');
            const x = num(x0, 'x');
            const result = fokkerPlanck(drift, sigma, x);
            return {
                steps: [
                    `Fokker–Planck equation for dX = μ dt + σ dW: ${result.equation}.`,
                    `At x = ${fmt(x)}: μ(x) = ${fmt(result.drift)}, σ(x) = ${fmt(result.diffusion)}, so the diffusion coefficient ½σ² = ${fmt(0.5 * result.diffusion ** 2)}.`,
                    'The drift term transports probability; the σ² term spreads it out.'
                ],
                result: `μ(${fmt(x)}) = ${fmt(result.drift)}, ½σ²(${fmt(x)}) = ${fmt(0.5 * result.diffusion ** 2)}`
            };
        }
    },
    ornsteinUhlenbeck: {
        syntax: 'ornsteinUhlenbeck(x, theta, mu, sigma, dt)',
        args: [4, 5],
        run([x0, theta0, mu0, sigma0, dt0]) {
            const x = num(x0, 'x');
            const theta = nonNegative(theta0, 'θ');
            const mu = num(mu0, 'μ');
            const sigma = nonNegative(sigma0, 'σ');
            const dt = positive(dt0 ?? 0.01, 'dt');
            const dW = brownianIncrement(dt);
            const next = ornsteinUhlenbeck(x, theta, mu, sigma, dt, dW);
            return {
                steps: [
                    'Ornstein–Uhlenbeck: dX = θ(μ − X)dt + σ dW (mean-reverting).',
                    `Pull toward the mean θ(μ − x)Δt = ${fmt(theta)} × (${fmt(mu)} − ${fmt(x)}) × ${fmt(dt)} = ${fmt(theta * (mu - x) * dt)}.`,
                    `Noise σΔW with ΔW ~ N(0, Δt): ${fmt(sigma)} × ${fmt(dW)} = ${fmt(sigma * dW)}.`,
                    `x + pull + noise = ${fmt(next)}.`
                ],
                result: `X(t + Δt) = ${fmt(next)}`,
                notes: theta > 0 ? [`Long-run distribution: N(${fmt(mu)}, σ²/(2θ) = ${fmt(sigma ** 2 / (2 * theta))}).`, RANDOM_NOTE] : [RANDOM_NOTE]
            };
        }
    },
    coxIngersollRoss: {
        syntax: 'coxIngersollRoss(r, kappa, theta, sigma, dt)',
        args: [4, 5],
        run([r0, kappa0, theta0, sigma0, dt0]) {
            const r = num(r0, 'r');
            const kappa = nonNegative(kappa0, 'κ');
            const theta = nonNegative(theta0, 'θ');
            const sigma = nonNegative(sigma0, 'σ');
            const dt = positive(dt0 ?? 0.01, 'dt');
            const dW = brownianIncrement(dt);
            const next = coxIngersollRoss(r, kappa, theta, sigma, dt, dW);
            const feller = 2 * kappa * theta >= sigma * sigma;
            return {
                steps: [
                    'CIR short-rate model: dr = κ(θ − r)dt + σ√r dW.',
                    `Mean reversion κ(θ − r)Δt = ${fmt(kappa)} × (${fmt(theta)} − ${fmt(r)}) × ${fmt(dt)} = ${fmt(kappa * (theta - r) * dt)}.`,
                    `Noise σ√max(r, 0) ΔW = ${fmt(sigma)} × ${fmt(Math.sqrt(Math.max(r, 0)))} × ${fmt(dW)} = ${fmt(sigma * Math.sqrt(Math.max(r, 0)) * dW)}.`,
                    `r + reversion + noise = ${fmt(next)}.`,
                    `Feller condition 2κθ ≥ σ²: ${fmt(2 * kappa * theta)} ≥ ${fmt(sigma * sigma)} → ${feller ? 'satisfied (rate stays positive)' : 'violated (rate can hit 0)'}.`
                ],
                result: `r(t + Δt) = ${fmt(next)}`,
                notes: [RANDOM_NOTE]
            };
        }
    },
    coupledLotkaVolterra: {
        syntax: 'coupledLotkaVolterra(prey, predator, {alpha, beta, gamma, delta}, dt)',
        args: [3, 4],
        run([x0, y0, params0, dt0]) {
            const x = nonNegative(x0, 'Prey');
            const y = nonNegative(y0, 'Predator');
            const params = parameterSet(params0, 'Parameters', ['alpha', 'beta', 'gamma', 'delta']);
            const dt = positive(dt0 ?? 0.01, 'dt');
            const { alpha, beta, gamma, delta } = params;
            const result = coupledLotkaVolterra(x, y, params, dt);
            return {
                steps: [
                    'Lotka–Volterra: dx/dt = αx − βxy (prey), dy/dt = δxy − γy (predators).',
                    `Prey change (αx − βxy)Δt = (${fmt(alpha * x)} − ${fmt(beta * x * y)}) × ${fmt(dt)} = ${fmt((alpha * x - beta * x * y) * dt)}.`,
                    `Predator change (δxy − γy)Δt = (${fmt(delta * x * y)} − ${fmt(gamma * y)}) × ${fmt(dt)} = ${fmt((delta * x * y - gamma * y) * dt)}.`,
                    `Coexistence equilibrium (γ/δ, α/β) = (${fmt(gamma / delta)}, ${fmt(alpha / beta)}).`
                ],
                result: `prey = ${fmt(result.prey)}, predator = ${fmt(result.predator)}`
            };
        }
    },
    verhulstLogistic: {
        syntax: 'verhulstLogistic(x, r, K, dt)',
        args: [3, 4],
        run([x0, r0, K0, dt0]) {
            const x = num(x0, 'x');
            const r = num(r0, 'r');
            const K = positive(K0, 'K');
            const dt = positive(dt0 ?? 0.01, 'dt');
            const next = verhulstLogistic(x, r, K, dt);
            return {
                steps: [
                    'Logistic growth dx/dt = r x (1 − x/K).',
                    `Growth rate r x (1 − x/K) = ${fmt(r)} × ${fmt(x)} × ${fmt(1 - x / K)} = ${fmt(r * x * (1 - x / K))}.`,
                    `Euler step: x + rate × Δt = ${fmt(x)} + ${fmt(r * x * (1 - x / K))} × ${fmt(dt)} = ${fmt(next)}.`
                ],
                result: `x(t + Δt) = ${fmt(next)}`,
                notes: [`Carrying capacity K = ${fmt(K)} is the stable equilibrium for r > 0.`]
            };
        }
    },
    proteinKinetics: {
        syntax: 'proteinKinetics(protein, synthesisRate, degradationRate, dt)',
        args: [3, 4],
        run([p0, s0, d0, dt0]) {
            const p = nonNegative(p0, 'Protein level');
            const s = nonNegative(s0, 'Synthesis rate');
            const d = nonNegative(d0, 'Degradation rate');
            const dt = positive(dt0 ?? 0.01, 'dt');
            const next = proteinKinetics(p, s, d, dt);
            return {
                steps: [
                    'Production–degradation: dp/dt = k_syn − k_deg·p.',
                    `Net rate = ${fmt(s)} − ${fmt(d)} × ${fmt(p)} = ${fmt(s - d * p)}.`,
                    `Euler step: p + net × Δt = ${fmt(next)}.`
                ],
                result: `p(t + Δt) = ${fmt(next)}`,
                notes: d > 0 ? [`Steady state p* = k_syn / k_deg = ${fmt(s / d)}.`] : []
            };
        }
    },
    noisyDuffing: {
        syntax: 'noisyDuffing(x, v, {alpha, beta, delta}, noise, dt)',
        args: [4, 5],
        run([x0, v0, params0, noise0, dt0]) {
            const x = num(x0, 'x');
            const v = num(v0, 'v');
            const params = parameterSet(params0, 'Parameters', ['alpha', 'beta', 'delta']);
            const noise = num(noise0, 'Noise');
            const dt = positive(dt0 ?? 0.01, 'dt');
            const { alpha, beta, delta } = params;
            const acceleration = -delta * v - alpha * x - beta * x ** 3 + noise;
            const result = noisyDuffing(x, v, params, noise, dt);
            return {
                steps: [
                    'Duffing oscillator: x″ + δx′ + αx + βx³ = ξ (noise forcing).',
                    `Acceleration a = −δv − αx − βx³ + ξ = −${fmt(delta * v)} − ${fmt(alpha * x)} − ${fmt(beta * x ** 3)} + ${fmt(noise)} = ${fmt(acceleration)}.`,
                    `Position: x + vΔt = ${fmt(result.x)}; velocity: v + aΔt = ${fmt(result.v)}.`
                ],
                result: `x = ${fmt(result.x)}, v = ${fmt(result.v)}`
            };
        }
    },
    josephsonJunction: {
        syntax: 'josephsonJunction(phi, omega, current, dt)',
        args: [3, 4],
        run([phi0, omega0, current0, dt0]) {
            const phi = num(phi0, 'φ');
            const omega = num(omega0, 'ω');
            const current = num(current0, 'Current');
            const dt = positive(dt0 ?? 0.01, 'dt');
            const next = josephsonJunction(phi, omega, current, dt);
            return {
                steps: [
                    'Phase dynamics dφ/dt = ω + I sin φ.',
                    `Rate = ${fmt(omega)} + ${fmt(current)} × sin(${fmt(phi)}) = ${fmt(omega + current * Math.sin(phi))}.`,
                    `Euler step: φ + rate × Δt = ${fmt(next)}.`
                ],
                result: `φ(t + Δt) = ${fmt(next)}`,
                notes: [Math.abs(current) >= Math.abs(omega) ? 'Since |I| ≥ |ω| the phase locks at a fixed point.' : 'Since |I| < |ω| the phase keeps slipping (running state).']
            };
        }
    },
    lampertiTransformation: {
        syntax: 'lampertiTransformation(x, diffusion(x), lowerLimit)',
        args: [2, 3],
        run([x0, sigmaSpec, lower0]) {
            const x = num(x0, 'x');
            const sigma = toFunction(sigmaSpec, 'Diffusion σ(x)');
            const lower = num(lower0 ?? 0, 'Lower limit');
            const value = lampertiTransformation(x, sigma, lower);
            return {
                steps: [
                    'Lamperti transform Y = F(X) with F(x) = ∫ du/σ(u) turns dX = μdt + σ(X)dW into an SDE with unit diffusion.',
                    `σ(u) = ${expressionLabel(sigmaSpec)}; integrate 1/σ(u) from ${fmt(lower)} to ${fmt(x)} with Simpson's rule.`,
                    `F(${fmt(x)}) = ${fmt(value)}.`
                ],
                result: `Y = ${fmt(value)}`
            };
        }
    },
    girsanovTheorem: {
        syntax: 'girsanovTheorem(drift, newDrift, sigma)',
        args: [2, 3],
        run([mu0, nu0, sigma0]) {
            const mu = num(mu0, 'Drift');
            const nu = num(nu0, 'New drift');
            const sigma = positive(sigma0 ?? 1, 'σ');
            const result = girsanovTheorem(mu, nu, sigma);
            return {
                steps: [
                    `Original dynamics dX = ${fmt(mu)} dt + ${fmt(sigma)} dW under P; target drift ${fmt(nu)} under Q.`,
                    `Market price of risk θ = (μ − ν)/σ = (${fmt(mu)} − ${fmt(nu)}) / ${fmt(sigma)} = ${fmt(result.theta)}.`,
                    `Under Q, W̃ₜ = Wₜ + θt is a Brownian motion, so dX = ${fmt(nu)} dt + ${fmt(sigma)} dW̃.`,
                    `Density: dQ/dP on F_T = exp(−θW_T − ½θ²T) = exp(−${fmt(result.theta)}W_T − ${fmt(0.5 * result.theta ** 2)}T).`
                ],
                result: `θ = ${fmt(result.theta)}`
            };
        }
    },
    continuousTimeMarkovChain: {
        syntax: 'continuousTimeMarkovChain(states, Q, currentState, dt)',
        args: [3, 4],
        run([states, Q0, current, dt0]) {
            const Q = generatorMatrix(Q0);
            const labels = stateLabels(states, Q.length);
            const i = resolveState(current, labels);
            const dt = positive(dt0 ?? 0.01, 'dt');
            const result = continuousTimeMarkovChain(labels, Q, i, dt);
            const notes = dt * -Q[i][i] > 1 ? ['Δt is too large for the first-order approximation — the stay probability went negative; use a smaller dt.'] : [];
            return {
                steps: [
                    `${describeStates(labels)} Current state ${labels[i]}; generator row q = ${fmt(Q[i])}.`,
                    `Short-time transitions: P(i → j) ≈ q_ij Δt for j ≠ i, and P(i → i) ≈ 1 + q_ii Δt, with Δt = ${fmt(dt)}.`,
                    `Probabilities: ${result.transitionProbabilities.map((p, j) => `${labels[j]}: ${fmt(p)}`).join(', ')} (sum ${fmt(sumOf(result.transitionProbabilities))}).`
                ],
                result: `P(Δt) row = ${fmt(result.transitionProbabilities)}`,
                notes
            };
        }
    },
    discreteTimeMarkovChain: {
        syntax: 'discreteTimeMarkovChain(states, P, currentState)',
        args: [3, 3],
        run([states, P0, current]) {
            const P = stochasticMatrix(P0);
            const labels = stateLabels(states, P.length);
            const i = resolveState(current, labels);
            const result = discreteTimeMarkovChain(labels, P, i);
            return {
                steps: [
                    `${describeStates(labels)} Current state ${labels[i]}.`,
                    `Markov property: the next state depends only on the current one, via row ${i} of P.`,
                    `Next-step distribution: ${result.transitionRow.map((p, j) => `P(${labels[i]} → ${labels[j]}) = ${fmt(p)}`).join(', ')}.`
                ],
                result: `Row ${i} = ${fmt(result.transitionRow)}`
            };
        }
    },
    jumpRate: {
        syntax: 'jumpRate(Q, state)',
        args: [2, 2],
        run([Q0, state0]) {
            const Q = generatorMatrix(Q0);
            const i = resolveState(state0, stateLabels(undefined, Q.length), 'State');
            const q = jumpRate(Q, i);
            const steps = [
                `The total jump rate out of state ${i} is qᵢ = −q_ii = ${fmt(q)}.`,
                q > 0 ? `Holding time ~ Exponential(${fmt(q)}), mean 1/qᵢ = ${fmt(1 / q)}.` : 'qᵢ = 0, so the state is absorbing.'
            ];
            if (q > 0) steps.push(`On leaving, jump to j with probability q_ij/qᵢ: ${fmt(Q[i].map((rate, j) => (j === i ? 0 : rate / q)))}.`);
            return { steps, result: `qᵢ = ${fmt(q)}` };
        }
    },
    mmSqueue: {
        syntax: 'mmSqueue(lambda, mu, servers)',
        args: [3, 3],
        run([lambda0, mu0, c0]) {
            const lambda = positive(lambda0, 'λ');
            const mu = positive(mu0, 'μ');
            const c = integer(c0, 'Servers', 1, 170);
            const result = mmSqueue(lambda, mu, c);
            const rho = result.utilization;
            const steps = [`Utilization ρ = λ/(cμ) = ${fmt(lambda)} / (${c} × ${fmt(mu)}) = ${fmt(rho)}.`];
            if (!result.stable) {
                steps.push('ρ ≥ 1, so the queue grows without bound.');
                return { steps, result: `ρ = ${fmt(rho)} (unstable)` };
            }
            const a = lambda / mu;
            let partial = 0;
            for (let k = 0; k < c; k++) partial += a ** k / factorial(k);
            const tail = a ** c / (factorial(c) * (1 - rho));
            const P0 = 1 / (partial + tail);
            const erlangC = tail * P0;
            const Lq = erlangC * rho / (1 - rho);
            const Wq = Lq / lambda;
            steps.push(
                `Offered load a = λ/μ = ${fmt(a)}; P₀ = [Σₖ₌₀^{c−1} aᵏ/k! + aᶜ/(c!(1 − ρ))]⁻¹ = ${fmt(P0)}.`,
                `Erlang C (probability an arrival waits) = aᶜ/(c!(1 − ρ)) × P₀ = ${fmt(erlangC)}.`,
                `L_q = C·ρ/(1 − ρ) = ${fmt(Lq)}; W_q = L_q/λ = ${fmt(Wq)}; W = W_q + 1/μ = ${fmt(Wq + 1 / mu)}; L = λW = ${fmt(lambda * (Wq + 1 / mu))}.`
            );
            return { steps, result: `ρ = ${fmt(rho)}, P(wait) = ${fmt(erlangC)}, W_q = ${fmt(Wq)}` };
        }
    },
    yuleProcess: {
        syntax: 'yuleProcess(population, birthRate, t)',
        args: [3, 3],
        run([n0, lambda0, t0]) {
            const n = nonNegative(n0, 'Population');
            const lambda = nonNegative(lambda0, 'Birth rate');
            const t = nonNegative(t0, 't');
            const result = yuleProcess(n, lambda, t);
            return {
                steps: [
                    'Yule (pure birth) process: each individual splits at rate λ, so E[N(t)] solves dm/dt = λm.',
                    `E[N(t)] = N₀e^(λt) = ${fmt(n)} × e^(${fmt(lambda)} × ${fmt(t)}) = ${fmt(result.expectedPopulation)}.`
                ],
                result: `E[N(${fmt(t)})] = ${fmt(result.expectedPopulation)}`
            };
        }
    },
    birthDeathProcess: {
        syntax: 'birthDeathProcess(population, birthRate, deathRate, dt)',
        args: [3, 4],
        run([n0, lambda0, mu0, dt0]) {
            const n = nonNegative(n0, 'Population');
            const lambda = nonNegative(lambda0, 'Birth rate');
            const mu = nonNegative(mu0, 'Death rate');
            const dt = positive(dt0 ?? 0.01, 'dt');
            const result = birthDeathProcess(n, lambda, mu, dt);
            return {
                steps: [
                    `Expected births in Δt: λnΔt = ${fmt(lambda)} × ${fmt(n)} × ${fmt(dt)} = ${fmt(lambda * n * dt)}.`,
                    `Expected deaths in Δt: μnΔt = ${fmt(mu)} × ${fmt(n)} × ${fmt(dt)} = ${fmt(mu * n * dt)}.`,
                    `Expected population n + births − deaths = ${fmt(result.nextPopulation)}.`
                ],
                result: `E[N(t + Δt)] = ${fmt(result.nextPopulation)}`,
                notes: [lambda > mu ? 'λ > μ: the population grows on average.' : lambda < mu ? 'λ < μ: the population shrinks on average.' : 'λ = μ: the population is critical (constant mean).']
            };
        }
    },
    formalConstruction: {
        syntax: 'formalConstruction(Q)',
        args: [1, 1],
        run([Q0]) {
            const Q = squareMatrix(Q0, 'Q');
            const result = formalConstruction(Q);
            const offDiagonalOk = Q.every((row, i) => row.every((rate, j) => i === j || rate >= 0));
            const valid = offDiagonalOk && result.rowSums.every((s) => Math.abs(s) < 1e-9);
            return {
                steps: [
                    'A generator Q needs non-negative off-diagonal rates and rows summing to 0 (q_ii = −Σ_{j≠i} q_ij).',
                    `Off-diagonal rates non-negative: ${fmt(offDiagonalOk)}.`,
                    `Row sums: ${fmt(result.rowSums)}.`
                ],
                result: valid ? 'Valid generator matrix' : 'Not a valid generator matrix'
            };
        }
    },
    uniformization: {
        syntax: 'uniformization(Q)',
        args: [1, 1],
        run([Q0]) {
            const Q = generatorMatrix(Q0);
            const result = uniformization(Q);
            if (result.uniformizationRate === 0) throw new Error('Every state is absorbing (all rates are 0), so there is nothing to uniformize.');
            return {
                steps: [
                    `Uniformization rate Λ = maxᵢ(−q_ii) = ${fmt(result.uniformizationRate)}.`,
                    `Jump-chain matrix P = I + Q/Λ = ${fmt(result.transitionMatrix)}.`,
                    'Then P(t) = Σₙ e^(−Λt)(Λt)ⁿ/n! · Pⁿ: a Poisson(Λt) number of steps of P.'
                ],
                result: `Λ = ${fmt(result.uniformizationRate)}, P = ${fmt(result.transitionMatrix)}`
            };
        }
    },
    kolmogorovForwardEquation: {
        syntax: 'kolmogorovForwardEquation(p, Q)',
        args: [2, 2],
        run([p0, Q0]) {
            const Q = generatorMatrix(Q0);
            const p = probabilityVector(p0, 'p', Q.length);
            const dp = kolmogorovForwardEquation(p, Q);
            return {
                steps: [
                    'Forward (master) equation: dp/dt = pQ — probability flows into each state j from every i at rate p_i q_ij.',
                    ...Q.map((_, j) => `dp${j}/dt = ${p.map((pi, i) => `${fmt(pi)}×${fmt(Q[i][j])}`).join(' + ')} = ${fmt(dp[j])}`)
                ],
                result: `dp/dt = ${fmt(dp)}`
            };
        }
    },
    kolmogorovBackwardEquation: {
        syntax: 'kolmogorovBackwardEquation(Q, f)',
        args: [2, 2],
        run([Q0, f0]) {
            const Q = generatorMatrix(Q0);
            const f = vector(f0, 'f');
            if (f.length !== Q.length) throw new Error(`f must have ${Q.length} entries.`);
            const du = kolmogorovBackwardEquation(Q, f);
            return {
                steps: [
                    'Backward equation: du/dt = Qu for u(i, t) = E[f(X_t) | X_0 = i].',
                    ...Q.map((row, i) => `(Qf)${i} = ${row.map((q, j) => `${fmt(q)}×${fmt(f[j])}`).join(' + ')} = ${fmt(du[i])}`)
                ],
                result: `Qf = ${fmt(du)}`
            };
        }
    },
    markovianQueue: {
        syntax: 'markovianQueue(lambda, mu)',
        args: [2, 2],
        run([lambda0, mu0]) {
            const lambda = positive(lambda0, 'λ');
            const mu = positive(mu0, 'μ');
            const m = queueMetrics(lambda, mu);
            markovianQueue(lambda, mu);
            if (!m.stable) {
                return {
                    steps: [`ρ = λ/μ = ${fmt(m.rho)} ≥ 1, so the M/M/1 queue grows without bound.`],
                    result: `ρ = ${fmt(m.rho)} (unstable)`
                };
            }
            return {
                steps: [
                    `Utilization ρ = λ/μ = ${fmt(lambda)} / ${fmt(mu)} = ${fmt(m.rho)} < 1.`,
                    `Customers in system L = ρ/(1 − ρ) = ${fmt(m.L)}; waiting in line L_q = ρ²/(1 − ρ) = ${fmt(m.Lq)}.`,
                    `Little's law: W = L/λ = ${fmt(m.W)}, W_q = L_q/λ = ${fmt(m.Wq)}.`
                ],
                result: `L = ${fmt(m.L)}, W = ${fmt(m.W)}`
            };
        }
    },
    twoStationQueue: {
        syntax: 'twoStationQueue(lambda, mu1, mu2)',
        args: [3, 3],
        run([lambda0, mu10, mu20]) {
            const lambda = positive(lambda0, 'λ');
            const mu1 = positive(mu10, 'μ1');
            const mu2 = positive(mu20, 'μ2');
            const result = twoStationQueue(lambda, mu1, mu2);
            const steps = [
                `Tandem M/M/1 queues (Jackson network): both stations see arrival rate λ = ${fmt(lambda)}.`,
                `ρ₁ = λ/μ₁ = ${fmt(result.station1)}, ρ₂ = λ/μ₂ = ${fmt(result.station2)}.`
            ];
            if (!result.stable) return { steps: [...steps, 'At least one ρ ≥ 1, so the network is unstable.'], result: 'Unstable' };
            const L1 = result.station1 / (1 - result.station1);
            const L2 = result.station2 / (1 - result.station2);
            steps.push(
                `Product form: each station behaves like an independent M/M/1 queue, L₁ = ${fmt(L1)}, L₂ = ${fmt(L2)}.`,
                `Total L = ${fmt(L1 + L2)}; end-to-end time W = L/λ = ${fmt((L1 + L2) / lambda)}.`
            );
            return { steps, result: `L = ${fmt(L1 + L2)}, W = ${fmt((L1 + L2) / lambda)}` };
        }
    },
    queueingNetwork: {
        syntax: 'queueingNetwork(arrivalRates, serviceRates)',
        args: [2, 2],
        run([a0, s0]) {
            const arrivals = vector(a0, 'Arrival rates');
            const services = vector(s0, 'Service rates');
            if (arrivals.length !== services.length) throw new Error('Give one service rate per node.');
            services.forEach((s, i) => positive(s, `Service rate ${i + 1}`));
            const nodes = queueingNetwork(arrivals, services);
            const stable = nodes.every((node) => node.utilization < 1);
            return {
                steps: [
                    'Each node i has utilization ρᵢ = λᵢ/μᵢ and is stable when ρᵢ < 1.',
                    ...nodes.map((node) => `Node ${node.node}: ρ = ${fmt(node.arrivalRate)} / ${fmt(node.serviceRate)} = ${fmt(node.utilization)}${node.utilization < 1 ? '' : ' (overloaded)'}.`)
                ],
                result: `Utilizations ${fmt(nodes.map((node) => node.utilization))} — network ${stable ? 'stable' : 'unstable'}`
            };
        }
    },
    embeddedMarkovChain: {
        syntax: 'embeddedMarkovChain(Q)',
        args: [1, 1],
        run([Q0]) {
            const Q = generatorMatrix(Q0);
            const P = embeddedMarkovChain(Q);
            return {
                steps: [
                    'The jump (embedded) chain records only which state comes next: P(i, j) = q_ij / qᵢ for j ≠ i, with qᵢ = −q_ii.',
                    `Exit rates qᵢ: ${fmt(Q.map((row, i) => -row[i]))}.`,
                    `Divide each off-diagonal rate by its row's exit rate: P = ${fmt(P)}.`
                ],
                result: `P = ${fmt(P)}`,
                notes: Q.some((row, i) => row[i] === 0) ? ['Absorbing states (qᵢ = 0) are left as all-zero rows.'] : []
            };
        }
    },
    hermitePolynomial: {
        syntax: 'hermitePolynomial(n, x)',
        args: [2, 2],
        run([n0, x0]) {
            const n = integer(n0, 'n', 0, 500);
            const x = num(x0, 'x');
            const values = [];
            for (let k = 0; k <= Math.min(n, 8); k++) values.push(`H${k} = ${fmt(hermitePolynomial(k, x))}`);
            const value = hermitePolynomial(n, x);
            return {
                steps: [
                    "Physicists' Hermite polynomials: H₀ = 1, H₁ = 2x, Hₖ = 2xHₖ₋₁ − 2(k − 1)Hₖ₋₂.",
                    `At x = ${fmt(x)}: ${values.join(', ')}${n > 8 ? ', …' : ''}.`
                ],
                result: `H${n}(${fmt(x)}) = ${fmt(value)}`
            };
        }
    },
    hilbertSpace: {
        syntax: 'hilbertSpace(v1, v2)',
        args: [2, 2],
        run([a0, b0]) {
            const a = vector(a0, 'v1');
            const b = vector(b0, 'v2');
            if (a.length !== b.length) throw new Error('v1 and v2 must have the same length.');
            const result = hilbertSpace(a, b);
            const cosine = result.norm1 && result.norm2 ? result.innerProduct / (result.norm1 * result.norm2) : null;
            return {
                steps: [
                    `Inner product ⟨v1, v2⟩ = ${a.map((x, i) => `${fmt(x)}×${fmt(b[i])}`).join(' + ')} = ${fmt(result.innerProduct)}.`,
                    `Norms ‖v1‖ = ${fmt(result.norm1)}, ‖v2‖ = ${fmt(result.norm2)}.`,
                    `Cauchy–Schwarz |⟨v1, v2⟩| ≤ ‖v1‖‖v2‖: ${fmt(Math.abs(result.innerProduct))} ≤ ${fmt(result.norm1 * result.norm2)} ✓.`,
                    cosine === null ? 'A zero vector has no angle.' : `cos θ = ${fmt(cosine)}${Math.abs(result.innerProduct) < 1e-12 ? ' — the vectors are orthogonal.' : '.'}`
                ],
                result: `⟨v1, v2⟩ = ${fmt(result.innerProduct)}`
            };
        }
    },
    poincareInequality: {
        syntax: 'poincareInequality(variance, gradientNormSquared, constant)',
        args: [3, 3],
        run([v0, g0, c0]) {
            const variance = nonNegative(v0, 'Variance');
            const gradient = nonNegative(g0, 'E|∇f|²');
            const C = positive(c0, 'Constant');
            const result = poincareInequality(variance, gradient, C);
            return {
                steps: [
                    'Poincaré inequality: Var(f) ≤ C · E[|∇f|²].',
                    `Left side Var(f) = ${fmt(result.lhs)}; right side C · E|∇f|² = ${fmt(C)} × ${fmt(gradient)} = ${fmt(result.rhs)}.`
                ],
                result: result.satisfied ? 'Satisfied' : 'Violated'
            };
        }
    },
    smoluchowskiEquation: {
        syntax: 'smoluchowskiEquation(density, potentialGradient, diffusion)',
        args: [3, 3],
        run([rho0, grad0, D0]) {
            const rho = nonNegative(rho0, 'Density');
            const grad = num(grad0, '∇V');
            const D = nonNegative(D0, 'D');
            const result = smoluchowskiEquation(rho, grad, D);
            return {
                steps: [
                    `Smoluchowski (overdamped Fokker–Planck) equation: ${result.equation}.`,
                    `Drift velocity −∇V = ${fmt(result.drift)}: particles move downhill in the potential.`,
                    `Drift flux ρ(−∇V) = ${fmt(rho)} × ${fmt(result.drift)} = ${fmt(rho * result.drift)}; diffusion D = ${fmt(D)} spreads density against its gradient.`
                ],
                result: `drift = ${fmt(result.drift)}, drift flux = ${fmt(rho * result.drift)}`,
                notes: D > 0 ? ['The equilibrium density is ρ ∝ e^(−V/D) (Gibbs distribution).'] : []
            };
        }
    },
    gibbsDistribution: {
        syntax: 'gibbsDistribution(energy or [energies], temperature, k)',
        args: [2, 3],
        run([E0, T0, k0]) {
            const T = positive(T0, 'Temperature');
            const k = positive(k0 ?? 1, 'Boltzmann constant');
            const energies = Array.isArray(toPlain(E0)) ? vector(E0, 'Energies') : null;
            if (!energies) {
                const E = num(E0, 'Energy');
                const weight = gibbsDistribution(E, T, k);
                return {
                    steps: [
                        'Boltzmann weight w = e^(−E/(kT)).',
                        `−E/(kT) = −${fmt(E)} / (${fmt(k)} × ${fmt(T)}) = ${fmt(-E / (k * T))}; w = ${fmt(weight)}.`
                    ],
                    result: `w = ${fmt(weight)}`,
                    notes: ['Pass a list of energies to normalize into probabilities.']
                };
            }
            const weights = energies.map((E) => gibbsDistribution(E, T, k));
            const Z = sumOf(weights);
            return {
                steps: [
                    'Boltzmann weights wᵢ = e^(−Eᵢ/(kT)).',
                    `Weights: ${fmt(weights)}.`,
                    `Partition function Z = Σwᵢ = ${fmt(Z)}.`,
                    `Probabilities pᵢ = wᵢ/Z = ${fmt(weights.map((w) => w / Z))}.`
                ],
                result: `p = ${fmt(weights.map((w) => w / Z))}`
            };
        }
    },
    dirichletForm: {
        syntax: 'dirichletForm(f, Q)',
        args: [2, 2],
        run([f0, Q0]) {
            const Q = generatorMatrix(Q0);
            const f = vector(f0, 'f');
            if (f.length !== Q.length) throw new Error(`f must have ${Q.length} entries.`);
            const Qf = math.multiply(Q, f);
            const value = dirichletForm(f, Q);
            return {
                steps: [
                    'Dirichlet form E(f, f) = −⟨f, Qf⟩ measures how much f varies along the chain\'s jumps.',
                    `Qf = ${fmt(Qf)}.`,
                    `⟨f, Qf⟩ = ${fmt(math.dot(f, Qf))}, so E(f, f) = ${fmt(value)}.`
                ],
                result: `E(f, f) = ${fmt(value)}`
            };
        }
    },
    bakryEmeryCriterion: {
        syntax: 'bakryEmeryCriterion(curvature, threshold)',
        args: [1, 2],
        run([kappa0, threshold0]) {
            const kappa = num(kappa0, 'Curvature');
            const threshold = num(threshold0 ?? 0, 'Threshold');
            const result = bakryEmeryCriterion(kappa, threshold);
            return {
                steps: [
                    'Bakry–Émery criterion CD(κ, ∞): Γ₂(f) ≥ κΓ(f) with κ > 0.',
                    `κ = ${fmt(kappa)} compared with ${fmt(threshold)}: ${result.criterionSatisfied ? 'criterion holds' : 'criterion fails'}.`,
                    result.criterionSatisfied && kappa > 0
                        ? `Consequences: Poincaré constant ≤ 1/κ = ${fmt(1 / kappa)}, log-Sobolev inequality, and exponential convergence at rate κ.`
                        : 'No curvature-based functional inequality follows.'
                ],
                result: result.criterionSatisfied ? 'Satisfied' : 'Not satisfied'
            };
        }
    },
    spectralGap: {
        syntax: 'spectralGap(eigenvalues)',
        args: [1, 1],
        run([e0]) {
            const eigenvalues = vector(e0, 'Eigenvalues', 2);
            const result = spectralGap(eigenvalues);
            return {
                steps: [
                    `Sort the eigenvalues in decreasing order: ${fmt([...eigenvalues].sort((a, b) => b - a))}.`,
                    `Gap = λ₁ − λ₂ = ${fmt(result.largest)} − ${fmt(result.secondLargest)} = ${fmt(result.spectralGap)}.`,
                    result.spectralGap > 0 ? `Relaxation time ≈ 1/gap = ${fmt(1 / result.spectralGap)} — a bigger gap means faster mixing.` : 'A zero gap means the chain does not mix to a unique equilibrium.'
                ],
                result: `Spectral gap = ${fmt(result.spectralGap)}`
            };
        }
    },
    martingale: {
        syntax: 'martingale(process)',
        args: [1, 1],
        run: ([process]) => martingaleFamily(process, 'martingale')
    },
    supermartingale: {
        syntax: 'supermartingale(process)',
        args: [1, 1],
        run: ([process]) => martingaleFamily(process, 'supermartingale')
    },
    submartingale: {
        syntax: 'submartingale(process)',
        args: [1, 1],
        run: ([process]) => martingaleFamily(process, 'submartingale')
    },
    indicatorFunction: {
        syntax: 'indicatorFunction(values, condition(x))',
        args: [2, 2],
        run([set0, predicateSpec]) {
            const set = vector(set0, 'Values');
            const predicate = toFunction(predicateSpec, 'Condition');
            const result = indicatorFunction(set, (x) => Boolean(predicate(x)));
            return {
                steps: [
                    `𝟙_A(x) = 1 if x satisfies ${expressionLabel(predicateSpec)}, else 0.`,
                    `Evaluate each value: ${set.map((x, i) => `𝟙(${fmt(x)}) = ${result[i]}`).join(', ')}.`,
                    `Fraction in A (empirical P(A)) = ${sumOf(result)}/${set.length} = ${fmt(sumOf(result) / set.length)}.`
                ],
                result: fmt(result)
            };
        }
    },
    conditionalExpectation: {
        syntax: 'conditionalExpectation(samples)',
        args: [1, 1],
        run([samples0]) {
            const samples = vector(samples0, 'Samples');
            const value = conditionalExpectation(samples);
            return {
                steps: [
                    'Estimate E[X | event] by averaging the samples observed under that event.',
                    `${fmt(sumOf(samples))} / ${samples.length} = ${fmt(value)}.`
                ],
                result: `E[X | ·] ≈ ${fmt(value)}`
            };
        }
    },
    jensenInequality: {
        syntax: 'jensenInequality(samples, convexFunction(x))',
        args: [2, 2],
        run([samples0, phiSpec]) {
            const samples = vector(samples0, 'Samples');
            const phi = toFunction(phiSpec, 'Convex function');
            const result = jensenInequality(samples, phi);
            return {
                steps: [
                    `Jensen: for convex φ, φ(E[X]) ≤ E[φ(X)]. Here φ(x) = ${expressionLabel(phiSpec)}.`,
                    `E[X] = ${fmt(meanOf(samples))}, so φ(E[X]) = ${fmt(result.leftSide)}.`,
                    `φ applied to each sample: ${fmt(samples.map((x) => phi(x)))}; E[φ(X)] = ${fmt(result.rightSide)}.`
                ],
                result: `${fmt(result.leftSide)} ${result.satisfied ? '≤' : '>'} ${fmt(result.rightSide)} — ${result.satisfied ? 'inequality holds' : 'inequality fails (is φ convex?)'}`
            };
        }
    },
    randomWalk: {
        syntax: 'randomWalk(steps, p)',
        args: [1, 2],
        run([n0, p0]) {
            const n = integer(n0, 'Steps', 1, 10000);
            const p = probability(p0 ?? 0.5, 'p');
            return walkExplanation(randomWalk(n, p), p);
        }
    },
    symmetricRandomWalk: {
        syntax: 'symmetricRandomWalk(steps)',
        args: [1, 1],
        run([n0]) {
            const n = integer(n0, 'Steps', 1, 10000);
            return walkExplanation(symmetricRandomWalk(n), 0.5);
        }
    },
    leftContinuousRandomWalk: {
        syntax: 'leftContinuousRandomWalk(steps)',
        args: [1, 1],
        run([n0]) {
            const n = integer(n0, 'Steps', 1, 10000);
            const path = leftContinuousRandomWalk(n);
            const explanation = walkExplanation(path, 0.5);
            explanation.steps.push('The final position is dropped, so the path is read up to (but not including) the last step.');
            return explanation;
        }
    },
    gamblersRuin: {
        syntax: 'gamblersRuin(capital, target, p)',
        args: [2, 3],
        run([i0, N0, p0]) {
            const N = integer(N0, 'Target', 1);
            const i = integer(i0, 'Capital', 0, N);
            const p = probability(p0 ?? 0.5, 'p');
            if (p === 0 || p === 1) {
                const value = p === 1 ? (i > 0 ? 1 : 0) : (i === N ? 1 : 0);
                return { steps: [`With p = ${p} every bet ${p === 1 ? 'wins' : 'loses'}.`], result: `P(reach ${N}) = ${value}` };
            }
            const value = gamblersRuin(i, N, p);
            const q = 1 - p;
            const steps = p === 0.5
                ? ['Fair game (p = ½): the fortune is a martingale, so P(reach N) = i/N.', `${i}/${N} = ${fmt(value)}.`]
                : [
                    `q = 1 − p = ${fmt(q)}, ratio r = q/p = ${fmt(q / p)}.`,
                    `P(reach N before 0) = (1 − rⁱ)/(1 − rᴺ) = (1 − ${fmt(Math.pow(q / p, i))}) / (1 − ${fmt(Math.pow(q / p, N))}) = ${fmt(value)}.`
                ];
            steps.push(`Probability of ruin = 1 − ${fmt(value)} = ${fmt(1 - value)}.`);
            return { steps, result: `P(reach ${N}) = ${fmt(value)}` };
        }
    },
    exponentialMartingale: {
        syntax: 'exponentialMartingale(lambda, W, t)',
        args: [3, 3],
        run([lambda0, W0, t0]) {
            const lambda = num(lambda0, 'λ');
            const W = num(W0, 'W');
            const t = nonNegative(t0, 't');
            const value = exponentialMartingale(lambda, W, t);
            return {
                steps: [
                    'Exponential martingale Mₜ = exp(λWₜ − ½λ²t); the −½λ²t term cancels the Itô drift so E[Mₜ] = 1.',
                    `Exponent = ${fmt(lambda)} × ${fmt(W)} − ½ × ${fmt(lambda)}² × ${fmt(t)} = ${fmt(lambda * W - lambda * lambda * t / 2)}.`,
                    `Mₜ = e^(${fmt(lambda * W - lambda * lambda * t / 2)}) = ${fmt(value)}.`
                ],
                result: `M = ${fmt(value)}`
            };
        }
    },
    orthogonalMartingale: {
        syntax: 'orthogonalMartingale(M, N)',
        args: [2, 2],
        run([M0, N0]) {
            const M = vector(M0, 'M');
            const N = vector(N0, 'N');
            const n = Math.min(M.length, N.length);
            const products = M.slice(0, n).map((m, i) => m * N[i]);
            const result = orthogonalMartingale(M, N);
            return {
                steps: [
                    'Martingales are orthogonal when E[MN] = 0 (equivalently ⟨M, N⟩ = 0).',
                    `Products MᵢNᵢ: ${fmt(products)}.`,
                    `Sum = ${fmt(sumOf(products))}.`
                ],
                result: result.orthogonal ? 'Orthogonal' : 'Not orthogonal'
            };
        }
    },
    predictableProcess: {
        syntax: 'predictableProcess(values)',
        args: [1, 1],
        run([values0]) {
            const values = list(values0, 'Values', 2);
            const result = predictableProcess(values);
            return {
                steps: [
                    'A predictable process is known one step ahead: Hₙ is determined by information up to time n − 1.',
                    `Use the previous value as the next bet: H₁…H${result.length} = X₀…X${result.length - 1} = ${pathPreview(result)}.`
                ],
                result: pathPreview(result)
            };
        }
    },
    stoppingTime: {
        syntax: 'stoppingTime(path, condition(x))',
        args: [2, 2],
        run([path0, predicateSpec]) {
            const path = vector(path0, 'Path');
            const predicate = toFunction(predicateSpec, 'Condition');
            const result = stoppingTime(path, (x) => Boolean(predicate(x)));
            return {
                steps: [
                    `τ = min{n : Xₙ satisfies ${expressionLabel(predicateSpec)}} — whether τ = n is decided by X₀…Xₙ alone, so τ is a stopping time.`,
                    `Scan the path ${pathPreview(path)}.`,
                    result.stoppingTime === null ? 'No value meets the condition, so τ = ∞ on this path.' : `The first hit is at n = ${result.stoppingTime} (X = ${fmt(result.stoppedValue)}).`
                ],
                result: result.stoppingTime === null ? 'τ = ∞' : `τ = ${result.stoppingTime}, X_τ = ${fmt(result.stoppedValue)}`
            };
        }
    },
    waldEquation: {
        syntax: 'waldEquation(E[X], E[N])',
        args: [2, 2],
        run([ex0, en0]) {
            const ex = num(ex0, 'E[X]');
            const en = nonNegative(en0, 'E[N]');
            const value = waldEquation(ex, en);
            return {
                steps: [
                    "Wald's identity: for i.i.d. Xᵢ and a stopping time N with E[N] < ∞, E[X₁ + … + X_N] = E[N]·E[X].",
                    `${fmt(en)} × ${fmt(ex)} = ${fmt(value)}.`
                ],
                result: `E[S_N] = ${fmt(value)}`
            };
        }
    },
    cramerEstimateOfRuin: {
        syntax: 'cramerEstimateOfRuin(capital, adjustmentCoefficient)',
        args: [2, 2],
        run([u0, R0]) {
            const u = nonNegative(u0, 'Capital');
            const R = positive(R0, 'Adjustment coefficient');
            const value = cramerEstimateOfRuin(u, R);
            return {
                steps: [
                    'Cramér–Lundberg bound: ψ(u) ≤ e^(−Ru), where R solves the Lundberg equation.',
                    `e^(−${fmt(R)} × ${fmt(u)}) = ${fmt(value)}.`
                ],
                result: `ψ(${fmt(u)}) ≤ ${fmt(value)}`
            };
        }
    },
    polyaUrn: {
        syntax: 'polyaUrn(red, blue, draws)',
        args: [3, 3],
        run([r0, b0, n0]) {
            const red = integer(r0, 'Red', 0);
            const blue = integer(b0, 'Blue', 0);
            if (red + blue === 0) throw new Error('The urn needs at least one ball.');
            const draws = integer(n0, 'Draws', 0, 10000);
            const result = polyaUrn(red, blue, draws);
            return {
                steps: [
                    `Start with ${red} red and ${blue} blue. Each draw returns the ball plus one more of the same colour (rich get richer).`,
                    `Draws: ${pathPreview(result.history)}.`,
                    `Final urn: ${result.red} red, ${result.blue} blue; red fraction ${fmt(result.red / (result.red + result.blue))}.`
                ],
                result: `${result.red} red, ${result.blue} blue`,
                notes: [`The red fraction is a martingale and converges to a Beta(${red}, ${blue}) random limit.`, RANDOM_NOTE]
            };
        }
    },
    subcritical: {
        syntax: 'subcritical(meanOffspring)',
        args: [1, 1],
        run: ([m]) => branchingExplanation(m)
    },
    supercritical: {
        syntax: 'supercritical(meanOffspring)',
        args: [1, 1],
        run: ([m]) => branchingExplanation(m)
    },
    arbitrageOpportunity: {
        syntax: 'arbitrageOpportunity(buyPrice, sellPrice)',
        args: [2, 2],
        run([buy0, sell0]) {
            const buy = num(buy0, 'Buy price');
            const sell = num(sell0, 'Sell price');
            const result = arbitrageOpportunity(buy, sell);
            return {
                steps: [
                    'Arbitrage: a riskless profit with zero net investment — buy low and sell high simultaneously.',
                    `Profit = max(0, sell − buy) = max(0, ${fmt(sell)} − ${fmt(buy)}) = ${fmt(result.profit)}.`
                ],
                result: result.arbitrage ? `Arbitrage: profit ${fmt(result.profit)} per unit` : 'No arbitrage'
            };
        }
    },
    twoPeriodBinaryTree: {
        syntax: 'twoPeriodBinaryTree(S0, u, d)',
        args: [3, 3],
        run([S00, u0, d0]) {
            const S0 = positive(S00, 'S0');
            const u = positive(u0, 'u');
            const d = positive(d0, 'd');
            if (d >= u) throw new Error('The down factor d must be smaller than the up factor u.');
            const tree = twoPeriodBinaryTree(S0, u, d);
            return {
                steps: [
                    `t = 0: S₀ = ${fmt(S0)}.`,
                    `t = 1: S₀u = ${fmt(tree.t1[0])}, S₀d = ${fmt(tree.t1[1])}.`,
                    `t = 2: S₀u² = ${fmt(tree.t2[0])}, S₀ud = ${fmt(tree.t2[1])} (up-down and down-up recombine), S₀d² = ${fmt(tree.t2[2])}.`
                ],
                result: `Terminal prices ${fmt(tree.t2)}`
            };
        }
    },
    hedging: {
        syntax: 'hedging(delta, stockPrice, optionValue)',
        args: [3, 3],
        run([delta0, S0, V0]) {
            const delta = num(delta0, 'Δ');
            const S = num(S0, 'Stock price');
            const V = num(V0, 'Option value');
            const result = hedging(delta, S, V);
            return {
                steps: [
                    'Portfolio Π = Δ·S + V: Δ shares of stock plus the option position.',
                    `Π = ${fmt(delta)} × ${fmt(S)} + ${fmt(V)} = ${fmt(result.portfolioValue)}.`,
                    'Choosing Δ = −∂V/∂S makes Π insensitive to small moves in S (delta-neutral).'
                ],
                result: `Π = ${fmt(result.portfolioValue)}`
            };
        }
    },
    riskNeutralProbability: {
        syntax: 'riskNeutralProbability(u, d, r)',
        args: [3, 3],
        run([u0, d0, r0]) {
            const u = positive(u0, 'u');
            const d = positive(d0, 'd');
            const r = num(r0, 'r');
            if (u <= d) throw new Error('u must be larger than d.');
            const q = riskNeutralProbability(u, d, r);
            const noArbitrage = d < 1 + r && 1 + r < u;
            return {
                steps: [
                    'Choose q so the discounted stock is a martingale: S₀(1 + r) = q·S₀u + (1 − q)·S₀d.',
                    `q = (1 + r − d)/(u − d) = (${fmt(1 + r)} − ${fmt(d)}) / (${fmt(u)} − ${fmt(d)}) = ${fmt(q)}.`,
                    `No-arbitrage requires d < 1 + r < u: ${fmt(d)} < ${fmt(1 + r)} < ${fmt(u)} → ${noArbitrage ? 'holds' : 'fails (arbitrage exists)'}.`
                ],
                result: `q = ${fmt(q)}, 1 − q = ${fmt(1 - q)}`
            };
        }
    },
    putCallParity: {
        syntax: 'putCallParity(callPrice, putPrice, stockPrice, strike, rate, time)',
        args: [6, 6],
        run(args) {
            const [C, P, S, K, r, T] = args.map((value, i) => num(value, ['Call price', 'Put price', 'Stock price', 'Strike', 'Rate', 'Time'][i]));
            const result = putCallParity(C, P, S, K, r, T);
            return {
                steps: [
                    'Put–call parity (European options): C − P = S − Ke^(−rT).',
                    `Left: C − P = ${fmt(C)} − ${fmt(P)} = ${fmt(result.left)}.`,
                    `Right: S − Ke^(−rT) = ${fmt(S)} − ${fmt(K)} × ${fmt(Math.exp(-r * T))} = ${fmt(result.right)}.`,
                    `Difference = ${fmt(result.left - result.right)}.`
                ],
                result: result.parityHolds ? 'Parity holds' : `Parity violated by ${fmt(result.left - result.right)} — an arbitrage exists`
            };
        }
    },
    blackScholes: {
        syntax: 'blackScholes(S, K, r, sigma, T)',
        args: [5, 5],
        run([S0, K0, r0, sigma0, T0]) {
            const S = positive(S0, 'S');
            const K = positive(K0, 'K');
            const r = num(r0, 'r');
            const sigma = positive(sigma0, 'σ');
            const T = positive(T0, 'T');
            const result = blackScholes(S, K, r, sigma, T);
            const N = (x) => 0.5 * (1 + math.erf(x / Math.SQRT2));
            return {
                steps: [
                    `d₁ = [ln(S/K) + (r + σ²/2)T] / (σ√T) = [${fmt(Math.log(S / K))} + ${fmt((r + sigma * sigma / 2) * T)}] / ${fmt(sigma * Math.sqrt(T))} = ${fmt(result.d1)}.`,
                    `d₂ = d₁ − σ√T = ${fmt(result.d2)}.`,
                    `N(d₁) = ${fmt(N(result.d1))}, N(d₂) = ${fmt(N(result.d2))}; discount factor e^(−rT) = ${fmt(Math.exp(-r * T))}.`,
                    `Call = S·N(d₁) − Ke^(−rT)·N(d₂) = ${fmt(result.call)}.`,
                    `Put (from parity) = C − S + Ke^(−rT) = ${fmt(result.put)}.`
                ],
                result: `Call = ${fmt(result.call)}, Put = ${fmt(result.put)}`
            };
        }
    },
    independentIncrement: {
        syntax: 'independentIncrement(Xs, Xt, Xu)',
        args: [3, 3],
        run([s0, t0, u0]) {
            const [Xs, Xt, Xu] = [s0, t0, u0].map((value, i) => num(value, ['X(s)', 'X(t)', 'X(u)'][i]));
            const result = independentIncrement(Xs, Xt, Xu);
            return {
                steps: [
                    `For s < t < u the increments are X(t) − X(s) = ${fmt(result.increment1)} and X(u) − X(t) = ${fmt(result.increment2)}.`,
                    `${result.theorem} They cover non-overlapping intervals (Brownian motion and Poisson processes both have this property).`
                ],
                result: `Increments ${fmt(result.increment1)} and ${fmt(result.increment2)}`
            };
        }
    },
    stationaryIncrement: {
        syntax: 'stationaryIncrement(Xs, Xt, h)',
        args: [3, 3],
        run([s0, t0, h0]) {
            const Xs = num(s0, 'X(s)');
            const Xt = num(t0, 'X(s + h)');
            const h = nonNegative(h0, 'Lag h');
            const result = stationaryIncrement(Xs, Xt, h);
            return {
                steps: [
                    `Increment X(s + h) − X(s) = ${fmt(Xt)} − ${fmt(Xs)} = ${fmt(result.increment)} over lag h = ${fmt(h)}.`,
                    `${result.theorem} (e.g. for Brownian motion it is N(0, h); for a Poisson process, Poisson(λh)).`
                ],
                result: `Increment = ${fmt(result.increment)}`
            };
        }
    }
};

function twoStepExplanation(A0, B0, combine) {
    const A = stochasticMatrix(A0, 'P1');
    const B = stochasticMatrix(B0, 'P2');
    if (A.length !== B.length) throw new Error('P1 and P2 must be the same size.');
    const product = combine(A, B);
    return {
        steps: [
            'Chapman–Kolmogorov: P(i → j in two stages) = Σₖ P1(i, k)·P2(k, j), i.e. the matrix product P1·P2.',
            `Example entry (0, 0): ${entryExpansion(A, B, 0, 0)}.`,
            `Full product: ${fmt(product)}.`
        ],
        result: `P1·P2 = ${fmt(product)}`
    };
}

function utilizationExplanation(lambda0, mu0, label, calculate, notes = []) {
    const lambda = positive(lambda0, 'Arrival rate λ');
    const mu = positive(mu0, 'Service rate μ');
    const result = calculate(lambda, mu);
    return {
        steps: [
            `Utilization of the ${label} server ρ = λ/μ = ${fmt(lambda)} / ${fmt(mu)} = ${fmt(result.utilization)} (fraction of time the server is busy).`,
            `The queue is stable when ρ < 1: ${fmt(result.stable)}.`
        ],
        result: `ρ = ${fmt(result.utilization)} (${result.stable ? 'stable' : 'unstable'})`,
        notes
    };
}

function recurrenceExplanation(f0) {
    const f = probability(f0, 'Return probability');
    const result = recurrence(f);
    return {
        steps: [
            `f = P(ever return to the starting state) = ${fmt(f)}.`,
            'Recurrent if f = 1 (returns infinitely often); transient if f < 1.',
            result.recurrent
                ? 'f = 1, so the expected number of returns is infinite.'
                : `The number of returns is geometric: E[returns] = f/(1 − f) = ${fmt(f / (1 - f))}.`
        ],
        result: result.recurrent ? 'Recurrent' : 'Transient'
    };
}

function walkExplanation(path, p) {
    const moves = path.slice(1).map((x, i) => x - path[i]);
    const ups = moves.filter((m) => m > 0).length;
    const n = moves.length;
    return {
        steps: [
            `Each step is +1 with probability p = ${fmt(p)} and −1 with probability ${fmt(1 - p)}, starting at 0.`,
            `Steps taken: ${pathPreview(moves)} (${ups} up, ${n - ups} down).`,
            `Positions: ${pathPreview(path)}.`,
            `Expected final position n(2p − 1) = ${fmt(n * (2 * p - 1))}; standard deviation √(4np(1 − p)) = ${fmt(Math.sqrt(4 * n * p * (1 - p)))}.`
        ],
        result: `Final position ${fmt(path.at(-1))}`,
        notes: [RANDOM_NOTE]
    };
}

function branchingExplanation(m0) {
    const m = nonNegative(m0, 'Mean offspring');
    const sub = subcritical(m);
    const sup = supercritical(m);
    const regime = sub.subcritical ? 'subcritical' : sup.supercritical ? 'supercritical' : 'critical';
    return {
        steps: [
            `Galton–Watson branching process with mean offspring m = ${fmt(m)}; E[Zₙ] = mⁿ.`,
            `m < 1 is subcritical, m = 1 critical, m > 1 supercritical → ${regime}.`,
            sup.positiveSurvivalProbability
                ? 'Supercritical: the population survives forever with positive probability (extinction probability is the smallest root of G(s) = s).'
                : 'Extinction is certain (unless every individual has exactly one child).'
        ],
        result: `${regime[0].toUpperCase()}${regime.slice(1)} (m = ${fmt(m)})`
    };
}

const STOCHASTIC_MODE_ALIASES = {
    markovperiod: 'period',
    markovrecurrence: 'recurrence',
    feynmankac: 'feymanKacformula',
    feynmankacformula: 'feymanKacformula'
};

// `period` and `recurrence` are already used by the physics and proof solvers,
// so the calculator reaches them as markovPeriod / markovRecurrence instead.
const SHADOWED_MODE_NAMES = new Set(['period', 'recurrence']);

const STOCHASTIC_LOOKUP = new Map([
    ...Object.keys(STOCHASTIC_MODES)
        .filter((name) => !SHADOWED_MODE_NAMES.has(name))
        .map((name) => [name.toLowerCase(), name]),
    ...Object.entries(STOCHASTIC_MODE_ALIASES)
]);

const STOCHASTIC_MODE_NAMES = new Set(STOCHASTIC_LOOKUP.keys());

function solveStochasticProcess(mode, values = []) {
    const name = STOCHASTIC_LOOKUP.get(String(mode).toLowerCase());
    if (!name) throw new Error(`Unknown stochastic-process formula: ${mode}.`);
    const spec = STOCHASTIC_MODES[name];
    const args = values.map(toPlain);
    const [minimum, maximum] = spec.args;
    if (args.length < minimum || args.length > maximum) {
        throw new Error(`Use ${spec.syntax}.`);
    }
    const { steps, result, notes = [] } = spec.run(args);
    return [
        `Stochastic processes — ${spec.display ?? name}`,
        ...steps.map((step, index) => `Step ${index + 1}: ${step}`),
        `Result: ${result}`,
        ...notes.map((note) => `Note: ${note}`)
    ].join('\n');
}

// Parse a full call such as `diffusionProcess(1, 0.5*x, 0.2*x, 0.01)`.
// Arguments that evaluate are passed as values; arguments that mention free
// variables (x, t, s, x1, …) are passed through as expression text so they can
// be used as drift, rate, payoff or predicate functions.
function solveStochasticExpression(expression) {
    const text = String(expression).trim();
    const match = text.match(/^([a-zA-Z]\w*)\s*\(([\s\S]*)\)$/);
    if (!match) throw new Error('Enter a stochastic-process formula call such as poissonProcess(2, 3, 4).');
    let node;
    try {
        node = math.parse(text);
    } catch (error) {
        throw new Error(`Could not read ${match[1]}(…): ${error.message}`);
    }
    if (node.type !== 'FunctionNode') throw new Error('Enter a single stochastic-process formula call.');
    return solveStochasticProcess(match[1], node.args.map(evaluateArgument));
}

const FREE_VARIABLE = /^(x|t|s|x\d+)$/;

function mentionsFreeVariable(node) {
    return node.filter((child, path, parent) =>
        child.isSymbolNode &&
        !(parent && parent.isFunctionNode && path === 'fn') &&
        FREE_VARIABLE.test(child.name)
    ).length > 0;
}

function evaluateArgument(node) {
    if (node.isArrayNode) return node.items.map(evaluateArgument);
    // x, t and s would otherwise be read as mathjs units (t = tonne, s = second).
    if (mentionsFreeVariable(node)) return node.toString();
    let value;
    try {
        value = toPlain(node.compile().evaluate());
    } catch {
        return node.toString();
    }
    return math.isUnit(value) ? node.toString() : value;
}

export {
    STOCHASTIC_MODE_NAMES,
    solveStochasticProcess,
    solveStochasticExpression,
    setStochasticRandomSource,
    formatStochasticValue,
    markovChain,
    ehrenfestChain,
    wrightFisherModel,
    twostageMarkov,
    transitionProbability,
    strongMarkovProperty,
    irreducibleSet,
    stationaryDistribution,
    renewalChain,
    stationaryMeasure,
    asymptoticFrequency,
    doublyStochastic,
    period,
    aperiodicChain,
    detailedBalance,
    metropolisHastings,
    isingModel,
    convergenceTheorem,
    infiniteStateSpace,
    mg1queue,
    recurrence,
    transience,
    stochasticProcess,
    finiteDimensionalDistribution,
    gaussianStochasticProcess,
    stationaryProcess,
    secondOrderStationaryProcess,
    densityFunction,
    exponentialDistribution,
    poissonProcess,
    independentIncrements,
    totalVariationDistance,
    nonHomogenousPoissonProcess,
    compoundPoissonProcess,
    thinningPoissonProcess,
    mginfinityqueue,
    superpositionPoissonProcesses,
    poissonConditionalDistribution,
    strictlyStationaryProcess,
    diffusionProcess,
    ergodicProcess,
    adjointSemigroup,
    multidimensionalDiffusionProcess,
    lawOfLargeNumbers,
    renewalProcess,
    strongLawOfLargeNumbers,
    queuingTheory,
    g1g1queue,
    littlesFormula,
    pollaczekKhinchineFormula,
    stochasticDifferentialEquation,
    landauStuart,
    riemannStieltjes,
    itoIntegral,
    stratonovichIntegral,
    langevinEquation,
    frobeniusForm,
    feymanKacformula,
    fokkerPlanck,
    ornsteinUhlenbeck,
    coxIngersollRoss,
    coupledLotkaVolterra,
    verhulstLogistic,
    proteinKinetics,
    noisyDuffing,
    josephsonJunction,
    lampertiTransformation,
    girsanovTheorem,
    continuousTimeMarkovChain,
    discreteTimeMarkovChain,
    chapmanKolmogorovEquation,
    jumpRate,
    mmSqueue,
    yuleProcess,
    birthDeathProcess,
    formalConstruction,
    uniformization,
    kolmogorovForwardEquation,
    kolmogorovBackwardEquation,
    markovianQueue,
    twoStationQueue,
    queueingNetwork,
    embeddedMarkovChain,
    hermitePolynomial,
    hilbertSpace,
    poincareInequality,
    smoluchowskiEquation,
    gibbsDistribution,
    dirichletForm,
    bakryEmeryCriterion,
    spectralGap,
    martingale,
    indicatorFunction,
    conditionalExpectation,
    jensenInequality,
    randomWalk,
    supermartingale,
    submartingale,
    gamblersRuin,
    symmetricRandomWalk,
    exponentialMartingale,
    orthogonalMartingale,
    predictableProcess,
    stoppingTime,
    waldEquation,
    leftContinuousRandomWalk,
    cramerEstimateOfRuin,
    polyaUrn,
    subcritical,
    supercritical,
    arbitrageOpportunity,
    twoPeriodBinaryTree,
    hedging,
    riskNeutralProbability,
    putCallParity,
    blackScholes,
    independentIncrement,
    stationaryIncrement
};
