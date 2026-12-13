const PackageLoader = require("../src/PackageLoader");

let passed = 0;
let failed = 0;


function check(name, actual, expected) {
  if (actual === expected) {
    passed = passed + 1;
    console.log("PASS: " + name);
  } else {
    failed = failed + 1;
    console.log("FAIL: " + name + " (expected " + expected + ", got " + actual + ")");
  }
}

function show(result) {
  if (typeof result === "string") {
    return result;
  }
  return result.value + "/" + result.weight + "/" + result.ids.join(",");
}

function bestByBruteForce(packages, capacity) {
  let best = 0;
  for (let mask = 0; mask < (1 << packages.length); mask++) {
    let weight = 0;
    let value = 0;
    for (let i = 0; i < packages.length; i++) {
      if (mask & (1 << i)) {
        weight = weight + packages[i].weight;
        value = value + packages[i].value;
      }
    }
    if (weight <= capacity && value > best) {
      best = value;
    }
  }
  return best;
}

let loader = new PackageLoader();


console.log("--- Loading a van ---");

let classic = [
  { id: "P1", weight: 1, value: 1 },
  { id: "P2", weight: 3, value: 4 },
  { id: "P3", weight: 4, value: 5 },
  { id: "P4", weight: 5, value: 7 }
];
check("classic example, capacity 7", show(loader.load(classic, 7)), "9/7/P2,P3");
check("capacity 8 takes P2 and P4", show(loader.load(classic, 8)), "11/8/P2,P4");
check("capacity 10 takes P1, P3, P4", show(loader.load(classic, 10)), "13/10/P1,P3,P4");
check("capacity that fits everything", show(loader.load(classic, 13)), "17/13/P1,P2,P3,P4");

let greedyTrap = [
  { id: "A", weight: 1, value: 6 },
  { id: "B", weight: 5, value: 25 },
  { id: "C", weight: 5, value: 25 }
];
check("best value per kg is not always best", show(loader.load(greedyTrap, 10)), "50/10/B,C");

check("empty package list", show(loader.load([], 10)), "0/0/");
check("capacity 0 loads nothing", show(loader.load(classic, 0)), "0/0/");
check("every package too heavy", show(loader.load([{ id: "H1", weight: 9, value: 5 }, { id: "H2", weight: 8, value: 4 }], 5)), "0/0/");
check("one package heavier than capacity is skipped", show(loader.load([{ id: "H", weight: 9, value: 50 }, { id: "L", weight: 2, value: 3 }], 5)), "3/2/L");
check("package with value 0 is not loaded", show(loader.load([{ id: "Z", weight: 1, value: 0 }], 5)), "0/0/");
check("exact fit", show(loader.load([{ id: "X", weight: 5, value: 8 }], 5)), "8/5/X");

check("tie: equal values, earlier package is kept", show(loader.load([{ id: "T1", weight: 3, value: 5 }, { id: "T2", weight: 3, value: 5 }], 3)), "5/3/T1");
check("same input gives same output", show(loader.load(classic, 7)), show(loader.load(classic, 7)));


console.log("--- Bad input ---");

check("negative capacity", show(loader.load(classic, -1)), "Capacity must be a whole number, 0 or more");
check("decimal capacity", show(loader.load(classic, 2.5)), "Capacity must be a whole number, 0 or more");
check("text capacity", show(loader.load(classic, "7")), "Capacity must be a whole number, 0 or more");
check("weight 0", show(loader.load([{ id: "W", weight: 0, value: 1 }], 5)), "Weight of W must be a whole number, 1 or more");
check("negative weight", show(loader.load([{ id: "W", weight: -2, value: 1 }], 5)), "Weight of W must be a whole number, 1 or more");
check("negative value", show(loader.load([{ id: "W", weight: 2, value: -1 }], 5)), "Value of W must be a whole number, 0 or more");
check("decimal value", show(loader.load([{ id: "W", weight: 2, value: 1.5 }], 5)), "Value of W must be a whole number, 0 or more");
check("missing id", show(loader.load([{ weight: 2, value: 1 }], 5)), "Package needs an id");
check("duplicate id", show(loader.load([{ id: "D", weight: 1, value: 1 }, { id: "D", weight: 2, value: 2 }], 5)), "Duplicate package id: D");


console.log("--- Compared with brute force ---");

let seed = 4242;
function next(limit) {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed % limit;
}

let same = 0;
let total = 200;
for (let round = 0; round < total; round++) {
  let packages = [];
  let count = next(9);
  for (let i = 0; i < count; i++) {
    packages.push({ id: "P" + i, weight: next(8) + 1, value: next(20) });
  }
  let capacity = next(25);
  let result = loader.load(packages, capacity);
  if (result.value === bestByBruteForce(packages, capacity) && result.weight <= capacity) {
    same = same + 1;
  }
}
check("DP matches brute force on 200 random cases", same, total);

console.log(passed + " passed, " + failed + " failed");
