const RoutineQueue = require("../src/RoutineQueue");
const EmergencyQueue = require("../src/EmergencyQueue");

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


console.log("--- Routine queue ---");

let r = new RoutineQueue();
check("empty queue: isEmpty", r.isEmpty(), true);
check("empty queue: peek", r.peek(), null);
check("empty queue: dequeue", r.dequeue(), null);

r.enqueue({ id: "R1", arrivalSeq: 1 });
r.enqueue({ id: "R2", arrivalSeq: 2 });
r.enqueue({ id: "R3", arrivalSeq: 3 });
check("peek shows the oldest request", r.peek().id, "R1");
check("peek does not remove it", r.size(), 3);
check("duplicate id is rejected", r.enqueue({ id: "R2", arrivalSeq: 4 }), "Duplicate request id: R2");
check("dequeue gives the oldest (R1)", r.dequeue().id, "R1");

r.remove("R2"); 
check("cancelled request is gone", r.contains("R2"), false);
check("next in line is R3", r.dequeue().id, "R3");


console.log("--- Emergency queue ---");

let e = new EmergencyQueue();
check("empty heap: isEmpty", e.isEmpty(), true);
check("empty heap: peek", e.peek(), null);
check("empty heap: dequeue", e.dequeue(), null);


e.enqueue({ id: "E1", urgency: 2, arrivalSeq: 1 });
e.enqueue({ id: "E2", urgency: 5, arrivalSeq: 2 });
e.enqueue({ id: "E3", urgency: 3, arrivalSeq: 3 });
e.enqueue({ id: "E4", urgency: 5, arrivalSeq: 4 });
e.enqueue({ id: "E5", urgency: 1, arrivalSeq: 5 });
check("duplicate id is rejected", e.enqueue({ id: "E1", urgency: 2, arrivalSeq: 6 }), "Duplicate request id: E1");

e.remove("E3"); 
check("cancelled request is gone", e.contains("E3"), false);
check("1st out: E2 (urgency 5, arrived first)", e.dequeue().id, "E2");
check("2nd out: E4 (urgency 5, arrived later)", e.dequeue().id, "E4");
check("3rd out: E1 (urgency 2, E3 was cancelled)", e.dequeue().id, "E1");


let message = "Urgency must be a whole number from 1 to 5";
check("urgency 6 is rejected", e.enqueue({ id: "X", urgency: 6, arrivalSeq: 7 }), message);
check("urgency 2.5 is rejected", e.enqueue({ id: "X", urgency: 2.5, arrivalSeq: 7 }), message);
check("urgency as text is rejected", e.enqueue({ id: "X", urgency: "5", arrivalSeq: 7 }), message);

console.log(passed + " passed, " + failed + " failed");