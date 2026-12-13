const PackageLoader = require("../src/PackageLoader");

let packages = [
  { id: "P1", weight: 1, value: 1 },
  { id: "P2", weight: 3, value: 4 },
  { id: "P3", weight: 4, value: 5 },
  { id: "P4", weight: 5, value: 7 }
];

let loader = new PackageLoader();
let capacities = [0, 4, 7, 8, 13];

for (let i = 0; i < capacities.length; i++) {
  let result = loader.load(packages, capacities[i]);
  console.log("capacity " + capacities[i] + ": value " + result.value + ", weight " + result.weight + ", packages " + result.ids.join(","));
}
