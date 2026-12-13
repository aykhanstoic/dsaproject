const PackageTree = require("../src/PackageTree");
const VehicleList = require("../src/VehicleList");
const AuditLog = require("../src/AuditLog");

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

function makeTree() {
  let t = new PackageTree();
  let order = ["M", "F", "T", "B", "H", "P", "W", "G", "J"];
  for (let i = 0; i < order.length; i++) {
    t.insert({ id: order[i], destination: "A" });
  }
  return t;
}


console.log("--- Package tree ---");

let t = new PackageTree();
check("empty tree: isEmpty", t.isEmpty(), true);
check("empty tree: find", t.find("M"), null);
check("empty tree: delete", t.delete("M"), null);
check("empty tree: toArray", t.toArray().length, 0);

t = makeTree();
check("size after 9 inserts", t.size(), 9);
check("find an existing package", t.find("H").id, "H");
check("find a missing package", t.find("Z"), null);
check("duplicate id is rejected", t.insert({ id: "H", destination: "B" }), "Duplicate package id: H");
check("empty id is rejected", t.insert({ id: "", destination: "B" }), "Package needs an id");
check("missing id is rejected", t.insert({ destination: "B" }), "Package needs an id");
check("size unchanged after rejected inserts", t.size(), 9);
check("in-order is sorted", ids(t.toArray()), "B,F,G,H,J,M,P,T,W");

t = makeTree();
check("delete a leaf (B)", t.delete("B").id, "B");
check("leaf is gone", t.contains("B"), false);
check("tree sorted after leaf delete", ids(t.toArray()), "F,G,H,J,M,P,T,W");

t = makeTree();
t.delete("G");
check("delete node with only a right child (H)", t.delete("H").id, "H");
check("tree after deleting H", ids(t.toArray()), "B,F,J,M,P,T,W");
check("J is still found", t.find("J").id, "J");

t = makeTree();
t.delete("W");
check("delete node with only a left child (T)", t.delete("T").id, "T");
check("tree after deleting T", ids(t.toArray()), "B,F,G,H,J,M,P");
check("P is still found", t.find("P").id, "P");

t = makeTree();
check("delete node with two children (F)", t.delete("F").id, "F");
check("tree after deleting F", ids(t.toArray()), "B,G,H,J,M,P,T,W");
check("size after delete", t.size(), 8);

t = makeTree();
t.delete("M");
check("delete the root with two children", ids(t.toArray()), "B,F,G,H,J,P,T,W");
check("new root finds every package", t.find("P").id, "P");

t = new PackageTree();
t.insert({ id: "A", destination: "B" });
check("delete the only package", t.delete("A").id, "A");
check("tree is empty again", t.isEmpty(), true);
check("delete a missing package", t.delete("A"), null);

t = makeTree();
let busy = function (id) {
  return id === "H";
};
check("delete is blocked for a package in use", t.delete("H", busy), "Package H is used by a pending or assigned request");
check("blocked package is still in the tree", t.contains("H"), true);
check("blocked delete keeps the size", t.size(), 9);
check("delete works for a package not in use", t.delete("B", busy).id, "B");


console.log("--- Vehicle list ---");

let v = new VehicleList();
check("empty list: isEmpty", v.isEmpty(), true);
check("empty list: find", v.find("V1"), null);
check("empty list: remove", v.remove("V1"), null);

check("add V1", v.add({ id: "V1", location: "A", canRoutine: true, canEmergency: true }), "OK");
v.add({ id: "V2", location: "B", canRoutine: true, canEmergency: false });
v.add({ id: "V3", location: "C", canRoutine: false, canEmergency: true });
check("list keeps insertion order", ids(v.toArray()), "V1,V2,V3");
check("new vehicle is available by default", v.find("V1").state, "available");
check("duplicate id is rejected", v.add({ id: "V2" }), "Duplicate vehicle id: V2");
check("empty id is rejected", v.add({ id: "" }), "Vehicle needs an id");
check("bad state is rejected on add", v.add({ id: "V9", state: "flying" }), "Vehicle state must be available or busy");
check("find V2", v.find("V2").location, "B");

check("set V1 busy", v.setState("V1", "busy"), "OK");
check("state was updated", v.find("V1").state, "busy");
check("set V1 available", v.setState("V1", "available"), "OK");
check("bad state is rejected", v.setState("V1", "lost"), "Vehicle state must be available or busy");
check("state unchanged after bad update", v.find("V1").state, "available");
check("state update on unknown vehicle", v.setState("V8", "busy"), "Unknown vehicle id: V8");
check("set V1 location", v.setLocation("V1", "D"), "OK");
check("location was updated", v.find("V1").location, "D");
check("location update on unknown vehicle", v.setLocation("V8", "D"), "Unknown vehicle id: V8");

check("remove the middle (V2)", v.remove("V2").id, "V2");
check("remove the tail (V3)", v.remove("V3").id, "V3");
v.add({ id: "V4" });
check("tail still works after removal", ids(v.toArray()), "V1,V4");
check("remove the head (V1)", v.remove("V1").id, "V1");
check("remove an already removed vehicle", v.remove("V1"), null);
check("size is 1", v.size(), 1);


console.log("--- Audit log ---");

let a = new AuditLog();
check("empty log: isEmpty", a.isEmpty(), true);
check("empty log: last", a.last(), null);
check("empty description is rejected", a.append(""), "Description cannot be empty");
check("non-text description is rejected", a.append(5), "Description cannot be empty");
check("rejected entries are not counted", a.size(), 0);

a.append("DISPATCH E1 V1");
a.append("COMPLETE E1");
a.append("ERROR duplicate id R1");
check("size is 3", a.size(), 3);
check("first event number is 1", a.toArray()[0].number, 1);
check("last event number is 3", a.last().number, 3);
check("last description", a.last().description, "ERROR duplicate id R1");
check("forwards order", a.toLines().join("|"), "1: DISPATCH E1 V1|2: COMPLETE E1|3: ERROR duplicate id R1");
check("backwards order", a.toArrayBackward()[0].number + "," + a.toArrayBackward()[2].number, "3,1");
check("backwards has every entry", a.toArrayBackward().length, 3);

console.log(passed + " passed, " + failed + " failed");
