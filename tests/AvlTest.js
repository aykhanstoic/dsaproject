const AvlPackageTree = require("../src/AvlPackageTree");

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

function ids(items) {
  let result = [];
  for (let i = 0; i < items.length; i++) {
    result.push(items[i].id);
  }
  return result.join(",");
}

function build(order) {
  let t = new AvlPackageTree();
  for (let i = 0; i < order.length; i++) {
    t.insert({ id: order[i], destination: "A" });
  }
  return t;
}


console.log("--- Insert rotations ---");

let t = build(["C", "B", "A"]);
check("right rotation: root is B", t.root.pack.id, "B");
check("right rotation is recorded", t.rotations.join("|"), "right at C");

t = build(["A", "B", "C"]);
check("left rotation: root is B", t.root.pack.id, "B");
check("left rotation is recorded", t.rotations.join("|"), "left at A");

t = build(["C", "A", "B"]);
check("left-right rotation: root is B", t.root.pack.id, "B");
check("left-right rotation is recorded", t.rotations.join("|"), "left-right at C");

t = build(["A", "C", "B"]);
check("right-left rotation: root is B", t.root.pack.id, "B");
check("right-left rotation is recorded", t.rotations.join("|"), "right-left at A");

t = build(["A", "B", "C", "D", "E", "F", "G"]);
check("sorted inserts give a perfect tree: root is D", t.root.pack.id, "D");
check("sorted inserts: height is 3", t.root.height, 3);
check("sorted inserts: 4 left rotations", t.rotations.length, 4);
check("sorted inserts: in-order is sorted", ids(t.toArray()), "A,B,C,D,E,F,G");

t = build(["A", "B", "C"]);
check("no rotation needed for the 4th insert", t.insert({ id: "D", destination: "A" }), "OK");
check("rotations unchanged", t.rotations.length, 1);


console.log("--- Delete rotations ---");

t = build(["D", "B", "F", "A", "C", "E", "G"]);
check("perfect tree needs no rotations to build", t.rotations.length, 0);
t.delete("E");
t.delete("G");
check("still balanced after two leaf deletes", t.isBalanced(), true);
t.delete("F");
check("deleting F rotates right at D", t.rotations.join("|"), "right at D");
check("root is B after the rotation", t.root.pack.id, "B");
check("tree is balanced", t.isBalanced(), true);

t = build(["D", "B", "F", "C"]);
t.delete("F");
check("deleting F rotates left-right at D", t.rotations.join("|"), "left-right at D");
check("root is C after the rotation", t.root.pack.id, "C");

t = build(["B", "A", "D", "C"]);
t.delete("A");
check("deleting A rotates right-left at B", t.rotations.join("|"), "right-left at B");
check("root is C after the rotation", t.root.pack.id, "C");

t = build(["B", "A", "C", "D"]);
t.delete("A");
check("deleting A rotates left at B", t.rotations.join("|"), "left at B");
check("root is C after the rotation", t.root.pack.id, "C");

t = build(["D", "B", "F", "A", "C", "E", "G"]);
check("delete a node with two children (D)", t.delete("D").id, "D");
check("in-order after deleting D", ids(t.toArray()), "A,B,C,E,F,G");
check("balanced after deleting D", t.isBalanced(), true);


console.log("--- Same rules as the plain tree ---");

t = new AvlPackageTree();
check("empty tree: isEmpty", t.isEmpty(), true);
check("empty tree: find", t.find("A"), null);
check("empty tree: delete", t.delete("A"), null);

t = build(["B", "A", "C"]);
check("duplicate id is rejected", t.insert({ id: "A", destination: "B" }), "Duplicate package id: A");
check("empty id is rejected", t.insert({ id: "", destination: "B" }), "Package needs an id");
check("size unchanged", t.size(), 3);
check("find an existing package", t.find("C").id, "C");
check("find a missing package", t.find("Z"), null);

let busy = function (id) {
  return id === "A";
};
check("delete is blocked for a package in use", t.delete("A", busy), "Package A is used by a pending or assigned request");
check("blocked package is still there", t.contains("A"), true);
check("delete works for a free package", t.delete("C", busy).id, "C");
check("size after delete", t.size(), 2);


console.log("--- Many inserts and deletes ---");

t = new AvlPackageTree();
let seed = 12345;
let numbers = [];
for (let i = 0; i < 300; i++) {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  let n = seed % 1000;
  if (t.insert({ id: n, destination: "A" }) === "OK") {
    numbers.push(n);
  }
}
check("size matches the accepted inserts", t.size(), numbers.length);
check("balanced after many inserts", t.isBalanced(), true);
let sorted = true;
let all = t.toArray();
for (let i = 1; i < all.length; i++) {
  if (all[i - 1].id >= all[i].id) {
    sorted = false;
  }
}
check("in-order is strictly increasing", sorted, true);

for (let i = 0; i < numbers.length; i = i + 2) {
  t.delete(numbers[i]);
}
check("balanced after many deletes", t.isBalanced(), true);
check("size after deleting half", t.size(), numbers.length - Math.ceil(numbers.length / 2));
check("a deleted id is gone", t.contains(numbers[0]), false);
check("a kept id is still found", t.contains(numbers[1]), true);

let ascending = new AvlPackageTree();
for (let i = 1; i <= 1000; i++) {
  ascending.insert({ id: i, destination: "A" });
}
check("1000 ascending inserts stay balanced", ascending.isBalanced(), true);
check("height of 1000 sorted inserts is at most 10", ascending.root.height <= 10, true);

console.log(passed + " passed, " + failed + " failed");
