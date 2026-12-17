function cardinality(set) {

    return {
        set,
        cardinality: new Set(set).size
    };
}

function emptySet() {

    return {
        set: [],
        cardinality: 0,
        empty: true
    };
}


function set(elements) {

    return [...new Set(elements)];
}

function russellParadox() {

    return {
        statement:
            "R = {x | x ∉ x}",
        paradox:
            "If R ∈ R then R ∉ R. If R ∉ R then R ∈ R."
    };
}

function complement(
    universalSet,
    subset
) {

    return universalSet.filter(
        x => !subset.includes(x)
    );
}


function subset(A, B) {

    return A.every(
        x => B.includes(x)
    );
}

function relation(pairs) {

    return {
        relation: pairs,
        size: pairs.length
    };
}

function transitivity(rel) {

    for (const [a,b] of rel) {

        for (const [c,d] of rel) {

            if (b === c) {

                const exists =
                    rel.some(
                        ([x,y]) =>
                            x === a &&
                            y === d
                    );

                if (!exists) {
                    return false;
                }
            }
        }
    }

    return true;
}

function equivalenceRelation(
    rel,
    universe
) {

    const reflexive =
        universe.every(
            x =>
                rel.some(
                    ([a,b]) =>
                        a===x &&
                        b===x
                )
        );

    const symmetric =
        rel.every(
            ([a,b]) =>
                rel.some(
                    ([c,d]) =>
                        c===b &&
                        d===a
                )
        );

    const transitive =
        transitivity(rel);

    return {
        reflexive,
        symmetric,
        transitive,
        equivalence:
            reflexive &&
            symmetric &&
            transitive
    };
}

function image(
    func,
    domain
) {

    return domain.map(
        x => func(x)
    );
}

function preimage(
    func,
    codomainValue,
    domain
) {

    return domain.filter(
        x => func(x) === codomainValue
    );
}

function injection(
    func,
    domain
) {

    const outputs =
        domain.map(func);

    return new Set(outputs).size
        === outputs.length;
}

function surjection(
    func,
    domain,
    codomain
) {

    const outputs =
        new Set(
            domain.map(func)
        );

    return codomain.every(
        y => outputs.has(y)
    );
}

function bijection(
    func,
    domain,
    codomain
) {

    return (
        injection(func, domain) &&
        surjection(
            func,
            domain,
            codomain
        )
    );
}

function invertible(
    func,
    domain,
    codomain
) {

    return bijection(
        func,
        domain,
        codomain
    );
}

function identityPermutation(n) {

    return Array
        .from(
            {length:n},
            (_,i)=>i+1
        );
}

function inversePermutation(
    permutation
) {

    const inverse =
        Array(permutation.length);

    for (
        let i = 0;
        i < permutation.length;
        i++
    ) {

        inverse[
            permutation[i]-1
        ] = i+1;
    }

    return inverse;
}

function permutationMultiplication(
    p1,
    p2
) {

    const result = [];

    for (
        let i = 0;
        i < p1.length;
        i++
    ) {

        result[i] =
            p1[
                p2[i]-1
            ];
    }

    return result;
}

function transposition(
    permutation,
    i,
    j
) {

    const result =
        [...permutation];

    [
        result[i],
        result[j]
    ] =
    [
        result[j],
        result[i]
    ];

    return result;
}

function disjointCycle(
    permutation
) {

    const visited =
        Array(
            permutation.length
        ).fill(false);

    const cycles = [];

    for (
        let i = 0;
        i < permutation.length;
        i++
    ) {

        if (!visited[i]) {

            let current = i;
            const cycle = [];

            while (
                !visited[current]
            ) {

                visited[current] = true;

                cycle.push(
                    current+1
                );

                current =
                    permutation[current]-1;
            }

            if (
                cycle.length > 1
            ) {
                cycles.push(cycle);
            }
        }
    }

    return cycles;
}

function permutationGroup(n) {

    function permute(arr) {

        if (
            arr.length <= 1
        ) return [arr];

        const result = [];

        for (
            let i = 0;
            i < arr.length;
            i++
        ) {

            const rest =
                [
                    ...arr.slice(0,i),
                    ...arr.slice(i+1)
                ];

            for (
                const p of permute(rest)
            ) {

                result.push(
                    [arr[i], ...p]
                );
            }
        }

        return result;
    }

    return permute(
        identityPermutation(n)
    );
}

function corollary(
    theorem,
    statement
) {

    return {
        theorem,
        corollary: statement,
        derived: true
    };
}

function symmetryGroup(n) {

    return {
        polygonSides: n,
        group: `D${n}`,
        rotations: n,
        reflections: n,
        order: 2 * n
    };
}

function rotationGroup(n) {

    const rotations = [];

    for (let i = 0; i < n; i++) {
        rotations.push(`r^${i}`);
    }

    return {
        group: `C${n}`,
        order: n,
        elements: rotations
    };
}

function improperSymmetry(n) {

    return {
        operation: `S${n}`,
        description:
            "Rotation followed by reflection.",
        order: n
    };
}

function isomorphism(G, H) {

    return {
        orderG: G.length,
        orderH: H.length,
        isomorphicPossible:
            G.length === H.length
    };
}

function icosahedralGroup() {

    return {
        name: "Icosahedral Group",
        notation: "Ih",
        rotationalOrder: 60,
        fullOrder: 120
    };
}

function residue(a, n) {

    return ((a % n) + n) % n;
}

function commutativeRing(
    set,
    multiply
) {

    for (const a of set) {

        for (const b of set) {

            if (
                multiply(a,b) !==
                multiply(b,a)
            ) {

                return {
                    commutative: false
                };
            }
        }
    }

    return {
        commutative: true
    };
}

function field(
    set,
    add,
    multiply
) {

    const hasZero =
        set.includes(0);

    let inverses = true;

    for (const a of set) {

        if (a === 0) {
            continue;
        }

        let found = false;

        for (const b of set) {

            if (
                multiply(a,b) === 1
            ) {
                found = true;
                break;
            }
        }

        if (!found) {

            inverses = false;
            break;
        }
    }

    return {
        hasZero,
        multiplicativeInverses:
            inverses,
        field:
            hasZero && inverses
    };
}

function congruenceClass(
    a,
    n,
    limit = 50
) {

    const values = [];

    for (
        let k = -limit;
        k <= limit;
        k++
    ) {

        values.push(
            a + k * n
        );
    }

    return values;
}

function galoisField(p) {

    const elements = [];

    for (let i = 0; i < p; i++) {
        elements.push(i);
    }

    return {
        field: `GF(${p})`,
        order: p,
        elements,
        addition:
            `(a+b) mod ${p}`,
        multiplication:
            `(a*b) mod ${p}`
    };
}

// =======================================
// Matrix Group
// Set of invertible matrices
// =======================================

function matrixGroup(matrices) {

    return {
        matrices,
        count: matrices.length,
        invertibleMatrices:
            matrices.filter(m =>
                Math.abs(math.det(m)) > 1e-10
            )
    };
}

// =======================================
// Special Linear Group SL(n)
// det(A) = 1
// =======================================

function specialLinearGroup(matrix) {

    const determinant =
        math.det(matrix);

    return {
        determinant,
        inSL:
            Math.abs(
                determinant - 1
            ) < 1e-10
    };
}

// =======================================
// Automorphism
// Structure-preserving bijection
// =======================================

function automorphism(
    domain,
    mapping
) {

    const image =
        domain.map(mapping);

    const bijection =
        new Set(image).size ===
        domain.length;

    return {
        automorphism: bijection,
        image
    };
}

// =======================================
// General Linear Group GL(n)
// det(A) ≠ 0
// =======================================

function generalLinearGroup(matrix) {

    const determinant =
        math.det(matrix);

    return {
        determinant,
        invertible:
            Math.abs(determinant) >
            1e-10,
        inGL:
            Math.abs(determinant) >
            1e-10
    };
}

// =======================================
// Unitary Group U(n)
// A*A = I
// =======================================

function unitaryGroup(matrix) {

    const conjugateTranspose =
        math.conj(
            math.transpose(matrix)
        );

    const product =
        math.multiply(
            conjugateTranspose,
            matrix
        );

    const identity =
        math.identity(
            matrix.length
        );

    const isUnitary =
        math.deepEqual(
            product,
            identity
        );

    return {
        unitary: isUnitary
    };
}

// =======================================
// Abstract Group
// =======================================

function abstractGroup(
    set,
    operation
) {

    let closed = true;

    for (const a of set) {

        for (const b of set) {

            if (
                !set.includes(
                    operation(a,b)
                )
            ) {

                closed = false;
            }
        }
    }

    return {
        elements: set,
        closed
    };
}

// =======================================
// Binary Operation
// =======================================

function binaryOperation(
    a,
    b,
    operation
) {

    return operation(a,b);
}

// =======================================
// Abstract Cyclic Group
// Generated by g
// =======================================

function abstractCyclicGroup(
    order
) {

    const elements = [];

    for (
        let i = 0;
        i < order;
        i++
    ) {

        elements.push(
            `g^${i}`
        );
    }

    return {
        order,
        generator: "g",
        elements
    };
}

// ===================*===================
// Ring
// =======================================

function ring(
    set,
    add,
    multiply
) {

    let additiveClosed =
        true;

    let multiplicativeClosed =
        true;

    for (const a of set) {

        for (const b of set) {

            if (
                !set.includes(
                    add(a,b)
                )
            ) {

                additiveClosed = false;
            }

            if (
                !set.includes(
                    multiply(a,b)
                )
            ) {

                multiplicativeClosed = false;
            }
        }
    }

    return {

        additiveClosed,

        multiplicativeClosed,

        ring:
            additiveClosed &&
            multiplicativeClosed
    };
}

// ===================*===================
// Ring
// =======================================

function ring(
    set,
    add,
    multiply
) {

    let additiveClosed =
        true;

    let multiplicativeClosed =
        true;

    for (const a of set) {

        for (const b of set) {

            if (
                !set.includes(
                    add(a,b)
                )
            ) {

                additiveClosed = false;
            }

            if (
                !set.includes(
                    multiply(a,b)
                )
            ) {

                multiplicativeClosed = false;
            }
        }
    }

    return {

        additiveClosed,

        multiplicativeClosed,

        ring:
            additiveClosed &&
            multiplicativeClosed
    };
}

// =======================================
// Cyclic Group
// Zn under addition mod n
// =======================================

function cyclicGroup(n) {

    const elements = [];

    for (
        let i = 0;
        i < n;
        i++
    ) {

        elements.push(i);
    }

    return {

        order: n,

        generator: 1,

        elements
    };
}

// ======================================
// Quotient Group G/N
// ======================================

function quotientGroup(group, normalSubgroup) {

    const cosets = [];

    for (const g of group) {

        const coset = normalSubgroup.map(
            n => g + n
        );

        const exists = cosets.some(
            c =>
                JSON.stringify(c.sort()) ===
                JSON.stringify(
                    [...coset].sort()
                )
        );

        if (!exists) {
            cosets.push(coset);
        }
    }

    return {
        group,
        normalSubgroup,
        quotientGroup: cosets,
        order: cosets.length
    };
}

// ======================================
// Generic Homomorphism Test
// f(a*b)=f(a)*f(b)
// ======================================

function homomorphism(
    domain,
    operationDomain,
    operationCodomain,
    mapping
) {

    for (const a of domain) {

        for (const b of domain) {

            const left =
                mapping(
                    operationDomain(a,b)
                );

            const right =
                operationCodomain(
                    mapping(a),
                    mapping(b)
                );

            if (left !== right) {

                return {
                    homomorphism: false
                };
            }
        }
    }

    return {
        homomorphism: true
    };
}

// ======================================
// Group Homomorphism
// Specialized version
// ======================================

function groupHomorphism(
    group,
    operation,
    mapping
) {

    return homomorphism(
        group,
        operation,
        operation,
        mapping
    );
}

// ======================================
// Canonical Homomorphism
// π:G→G/N
// ======================================

function canonicalHomomorphism(
    element,
    normalSubgroup
) {

    return {
        representative: element,
        coset:
            normalSubgroup.map(
                n => element + n
            )
    };
}

// ======================================
// First Isomorphism Theorem
// G/ker(f) ≅ Im(f)
// ======================================

function fundamentalTheoremOfHomorphism(
    kernel,
    image
) {

    return {
        theorem:
            "G/ker(f) ≅ Im(f)",
        kernel,
        image,
        applies:
            kernel.length > 0 &&
            image.length > 0
    };
}

// ======================================
// Simple Group
// No nontrivial normal subgroups
// ======================================

function simpleGroup(
    order,
    normalSubgroups = []
) {

    return {
        order,
        simple:
            normalSubgroups.length <= 2,
        normalSubgroups
    };
}

// ======================================
// Correspondence Theorem
// ======================================

function correspendenceTheorem(
    subgroup,
    normalSubgroup
) {

    return {
        theorem:
            "Subgroups containing N correspond to subgroups of G/N",
        subgroup,
        normalSubgroup,
        quotientImage:
            subgroup.filter(
                x =>
                    !normalSubgroup.includes(x)
            )
    };
}

function groupAction(
    group,
    set,
    action
) {

    return {
        group,
        set,
        actionDefined: true,
        example:
            action(
                group[0],
                set[0]
            )
    };
}

function orbitStablizer(
    group,
    set,
    action,
    element
) {

    const orbit =
        [...new Set(
            group.map(
                g =>
                    action(
                        g,
                        element
                    )
            )
        )];

    const stabilizer =
        group.filter(
            g =>
                action(
                    g,
                    element
                ) === element
        );

    return {
        orbit,
        orbitSize:
            orbit.length,
        stabilizer,
        stabilizerSize:
            stabilizer.length,
        theoremVerified:
            orbit.length *
            stabilizer.length ===
            group.length
    };
}

function cayleyTheorem(group) {

    return {
        theorem:
            "Every group is isomorphic to a subgroup of a symmetric group.",
        groupOrder:
            group.length,
        symmetricGroup:
            `S${group.length}`
    };
}

function burnsidesLemma(
    group,
    fixedPointCounts
) {

    const total =
        fixedPointCounts.reduce(
            (a,b)=>a+b,
            0
        );

    return {
        numberOfOrbits:
            total /
            group.length
    };
}

function sylowTheorem(
    groupOrder,
    prime
) {

    let power = 1;

    while (
        groupOrder %
        (power * prime) === 0
    ) {

        power *= prime;
    }

    return {
        prime,
        sylowOrder: power,
        theorem:
            "Sylow p-subgroups have order p^k."
    };
}

function cauchyTheorem(
    groupOrder,
    prime
) {

    return {
        applies:
            groupOrder %
            prime === 0,
        theorem:
            `${prime} divides |G|`
    };
}

function finiteAbelianGroup(
    order
) {

    return {
        order,
        theorem:
            "Every finite abelian group is a direct product of cyclic groups."
    };
}

function feitThompsonTheorem(
    groupOrder
) {

    return {
        oddOrder:
            groupOrder % 2 === 1,
        solvable:
            groupOrder % 2 === 1,
        theorem:
            "Every finite group of odd order is solvable."
    };
}

function freeGroup(
    generators
) {

    const inverses =
        generators.map(
            g => `${g}^-1`
        );

    return {
        generators,
        inverses,
        freeGroup: true
    };
}

function jordanHolderTheorem(
    compositionSeries
) {

    return {
        compositionSeries,
        length:
            compositionSeries.length,
        theorem:
            "Composition factors are unique up to order and isomorphism."
    };
}

// Calculator integration for abstract-algebra expressions.
const ABSTRACT_ALGEBRA_FUNCTIONS = {
    cardinality,
    emptySet,
    set,
    russellParadox,
    complement,
    subset,
    relation,
    transitivity,
    equivalenceRelation,
    image,
    preimage,
    injection,
    surjection,
    bijection,
    invertible,
    identityPermutation,
    inversePermutation,
    permutationMultiplication,
    transposition,
    disjointCycle,
    permutationGroup,
    corollary,
    symmetryGroup,
    rotationGroup,
    improperSymmetry,
    isomorphism,
    icosahedralGroup,
    residue,
    commutativeRing,
    field,
    congruenceClass,
    galoisField,
    matrixGroup,
    specialLinearGroup,
    automorphism,
    generalLinearGroup,
    unitaryGroup,
    abstractGroup,
    binaryOperation,
    abstractCyclicGroup,
    ring,
    cyclicGroup,
    quotientGroup,
    homomorphism,
    groupHomorphism,
    canonicalHomomorphism,
    fundamentalTheoremOfHomorphism,
    simpleGroup,
    correspendenceTheorem,
    groupAction,
    orbitStablizer,
    cayleyTheorem,
    burnsidesLemma,
    sylowTheorem,
    cauchyTheorem,
    finiteAbelianGroup,
    feitThompsonTheorem,
    freeGroup,
    jordanHolderTheorem
};

function normalizeAbstractAlgebraName(name) {
    return name.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
}

const ABSTRACT_ALGEBRA_MODE_NAMES = new Set(
    Object.keys(ABSTRACT_ALGEBRA_FUNCTIONS).map(normalizeAbstractAlgebraName)
);

function splitAbstractAlgebraArguments(statement) {
    if (!statement.trim()) return [];

    const args = [];
    let start = 0;
    let depth = 0;
    let quote = null;
    let escaped = false;

    for (let i = 0; i < statement.length; i++) {
        const char = statement[i];
        if (quote) {
            if (escaped) escaped = false;
            else if (char === "\\") escaped = true;
            else if (char === quote) quote = null;
            continue;
        }
        if (char === '"' || char === "'") {
            quote = char;
        } else if (char === "(" || char === "[" || char === "{") {
            depth++;
        } else if (char === ")" || char === "]" || char === "}") {
            depth--;
        } else if (char === "," && depth === 0) {
            args.push(statement.slice(start, i).trim());
            start = i + 1;
        }
    }
    args.push(statement.slice(start).trim());
    return args;
}

function parseAbstractAlgebraArgument(argument) {
    const value = argument.trim();
    if (!value) return "";

    if (/^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?$/.test(value)) {
        return Number(value);
    }
    if (value === "true") return true;
    if (value === "false") return false;
    if (value === "null") return null;

    if ((value.startsWith("[") && value.endsWith("]")) ||
        (value.startsWith("{") && value.endsWith("}"))) {
        try {
            return JSON.parse(value.replace(/'/g, '"'));
        } catch (_) {
            const inner = value.slice(1, -1).trim();
            if (!inner) return [];
            return splitAbstractAlgebraArguments(inner).map(parseAbstractAlgebraArgument);
        }
    }

    if ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))) {
        return value.slice(1, -1);
    }
    return value;
}

function formatAbstractAlgebraValue(value) {
    if (typeof value === "undefined") return "undefined";
    if (typeof value === "string") return value;
    if (typeof value === "object") return JSON.stringify(value, null, 2);
    return String(value);
}

function compileAbstractAlgebraFunction(expression) {
    if (typeof expression === "function") return expression;
    if (typeof expression !== "string") {
        throw new Error("A function expression is required for this operation.");
    }
    if (!window.math?.create) {
        throw new Error("The calculator math engine is unavailable.");
    }
    const mathInstance = window.math.create();
    const node = mathInstance.parse(expression);
    return (value) => node.compile().evaluate({ x: value });
}

function abstractAlgebraSteps(name, args, result) {
    const steps = [
        `Operation: ${name}`,
        `Input: ${args.map(formatAbstractAlgebraValue).join(", ")}`,
    ];

    switch (name) {
        case "cardinality":
            steps.push(`Distinct set: {${result.set.map(formatAbstractAlgebraValue).join(", ")}}`);
            steps.push(`Cardinality: |A| = ${result.cardinality}`);
            break;
        case "complement":
            steps.push("Remove every element that also appears in the subset.");
            break;
        case "subset":
            steps.push(result ? "Every element of A occurs in B." : "Some element of A does not occur in B.");
            break;
        case "equivalenceRelation":
            steps.push(`Reflexive: ${result.reflexive}`);
            steps.push(`Symmetric: ${result.symmetric}`);
            steps.push(`Transitive: ${result.transitive}`);
            steps.push(`Equivalence relation: ${result.equivalence}`);
            break;
        case "identityPermutation":
            steps.push("Create the permutation that sends each i to i.");
            break;
        case "inversePermutation":
            steps.push("For each position i, place i in position permutation[i].");
            break;
        case "permutationMultiplication":
            steps.push("Compose the permutations from right to left.");
            break;
        case "injection":
            steps.push("Apply the function to every domain element.");
            steps.push("Compare the number of distinct outputs with the domain size.");
            break;
        case "surjection":
            steps.push("Apply the function to every domain element.");
            steps.push("Check whether every codomain element occurs.");
            break;
        case "bijection":
            steps.push("Check injectivity and surjectivity.");
            break;
        case "modularArithmetic":
            steps.push("Add the modulus until the value is in [0, n).");
            break;
        case "chineseRemainderTheorem":
            steps.push("Compute the product of the moduli.");
            steps.push("Compute each partial product and modular inverse.");
            steps.push("Combine the terms and reduce modulo the product.");
            break;
        case "extendedEuclid":
            steps.push("Apply Euclid's algorithm to find the gcd.");
            steps.push("Back-substitute to obtain integer coefficients.");
            break;
        default:
            steps.push("Apply the abstract-algebra definition for this operation.");
            break;
    }

    steps.push(name === "cardinality"
        ? `Final result: |A| = ${result.cardinality}`
        : `Final result: ${formatAbstractAlgebraValue(result)}`);
    return `Abstract algebra result:\n${steps.join("\n")}`;
}

function solveAbstractAlgebra(expression) {
    const match = expression.match(/^([a-zA-Z]\w*)\(([\s\S]*)\)$/);
    if (!match) throw new Error("Enter a valid abstract-algebra function call.");

    const normalizedName = normalizeAbstractAlgebraName(match[1]);
    const canonicalName = Object.keys(ABSTRACT_ALGEBRA_FUNCTIONS).find(
        name => normalizeAbstractAlgebraName(name) === normalizedName
    );
    if (!canonicalName) {
        throw new Error(`Unknown abstract-algebra function: ${match[1]}`);
    }

    let args = splitAbstractAlgebraArguments(match[2]).map(parseAbstractAlgebraArgument);
    const functionModes = new Set([
        "image", "preimage", "injection", "surjection", "bijection",
        "invertible", "automorphism", "binaryOperation"
    ]);
    if (functionModes.has(canonicalName) && typeof args[0] === "string") {
        args[0] = compileAbstractAlgebraFunction(args[0]);
    }

    try {
        const result = ABSTRACT_ALGEBRA_FUNCTIONS[canonicalName](...args);
        return abstractAlgebraSteps(canonicalName, args, result);
    } catch (error) {
        throw new Error(error?.message ? error.message : `Could not solve ${canonicalName}.`);
    }
}

window.ABSTRACT_ALGEBRA_FUNCTIONS = ABSTRACT_ALGEBRA_FUNCTIONS;
window.ABSTRACT_ALGEBRA_MODE_NAMES = ABSTRACT_ALGEBRA_MODE_NAMES;
window.solveAbstractAlgebra = solveAbstractAlgebra;