const AvlPackageTree = require("../src/AvlPackageTree");

function show(t) {
  let list = t.toArray();
  let ids = [];
  for (let i = 0; i < list.length; i++) {
    ids.push(list[i].id);
  }
  console.log("  root: " + t.root.pack.id + ", height: " + t.root.height + ", in-order: " + ids.join(","));
}

let t = new AvlPackageTree();
let ids = ["A", "B", "C", "D", "E", "F", "G"];

console.log("Inserting in sorted order (a plain BST would become a line):");
for (let i = 0; i < ids.length; i++) {
  let before = t.rotations.length;
  t.insert({ id: ids[i], destination: "A" });
  console.log("insert " + ids[i] + ": " + (t.rotations.length > before ? t.rotations[t.rotations.length - 1] : "no rotation"));
}
show(t);

console.log("Deleting E, G, then F:");
let order = ["E", "G", "F"];
for (let i = 0; i < order.length; i++) {
  let before = t.rotations.length;
  t.delete(order[i]);
  console.log("delete " + order[i] + ": " + (t.rotations.length > before ? t.rotations[t.rotations.length - 1] : "no rotation"));
}
show(t);
console.log("balanced: " + t.isBalanced());
