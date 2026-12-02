function markovChain(
    states,
    transitionMatrix,
    currentState
) {

    const row =
        transitionMatrix[currentState];

    const random =
        Math.random();

    let cumulative = 0;

    for (let i = 0; i < row.length; i++) {

        cumulative += row[i];

        if (random <= cumulative) {

            return {
                currentState,
                nextState: i
            };
        }
    }

    return {
        currentState,
        nextState: currentState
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

function irreducibleSet
{

}

function stationaryDistribution
{

}

function renewalChain
{

}

function stationaryMeasure
{

}

function asymptoticFrequency
{

}

function doublyStochastic
{

}

function renewalChain
{

}

function period
{

}

function aperiodicChain
{

}

function detailedBalance
{

}

function metropolisHastings
{

}