# Campus Logistics and Emergency Dispatch Engine

**CSCI 2304, Data Structures & Algorithms, Fall 2026**
Group project (Version 1)

This is our campus dispatch simulator. You type commands, and it sends service vehicles to deliveries and emergencies. We built the data structures ourselves and use Dijkstra's algorithm to find the shortest routes. Same input always gives the same output.

Why no 3D campus map?

We thought about showing the campus with Gaussian Splatting. But then our vehicle would arrive at building D, and building D would be 200,000 fuzzy blobs that only look like a building from one angle. So we stuck with letters.

---

## Who did what

| Name | Student ID | What they did |
|---|---|---|
| Turan Sadigli | 17745 | Dispatcher, command parser, state changes, end-to-end tests, README |
| Ayxan Nazaraliyev | 22771 | Package BST (`PackageTree.js`), vehicle list (`VehicleList.js`), audit log (`AuditLog.js`) and the AVL tree bonus |
| Araz Nabizada | 23818 | The graph of roads and buildings, campus map and Dijkstra: `Graph.js`, `GraphTest.js` |
| Altay Ibra | 23256 | Routine queue and emergency heap, cancelling by ID, empty queues, ties and duplicate IDs: `RoutineQueue.js`, `EmergencyQueue.js`, `QueuesTest.js` |

---

## What you need

- JavaScript (ES2020+)
- Node.js **v18 or newer** (we tested on v20 and v25)
- Nothing to install. We only use built-in Node stuff (`readline`, `fs`, `assert`)

To check your version:

```bash
node --version
```

---

## How to run it

No build step. Clone the repo and run everything from the main folder (the one with `src/`, `tests/` and `data/`).

**Type commands yourself:**

```bash
node src/index.js
```

One command per line. Type `EXIT` or press `Ctrl+C` to quit.

**Or feed it a file:**

```bash
node src/index.js < data/sample-input.txt
```

**Just want to try the pathfinding?**

```bash
node src/Graph.js data/sample-map.txt A D
# -> A -> B -> C -> D (cost 7)
```

---

## Commands

Blank lines and lines starting with `#` are skipped. Command names aren't case-sensitive, but IDs are.

| What it does | How to type it | Notes |
|---|---|---|
| Add a road | `ROAD <a> <b> <time>` or `ADD_ROAD <a> <b> <time>` | Goes both ways. Time is a whole number, 0 or more. Missing endpoints get created. |
| Add a lonely building | `VERTEX <id>` | A building or intersection with no roads. |
| Add a vehicle | `ADD_VEHICLE <id> <vertex> <caps>` | `caps` is `routine`, `emergency` or both, separated by a comma. |
| Add a package | `ADD_PACKAGE <id> <destination>` | A package waiting at that destination. |
| Add a routine request | `ADD_ROUTINE <id> <packageId>` | The package has to exist already. First come, first served. |
| Add an emergency | `ADD_EMERGENCY <id> <destination> <urgency>` | Urgency goes from 1 (lowest) to 5 (highest). |
| Dispatch | `DISPATCH` | Gives one waiting request to one free vehicle, or says it can't. |
| Complete | `COMPLETE <requestId>` | Finishes the job. The vehicle is free again and now at the destination. |
| Cancel | `CANCEL <requestId>` | Only works on requests that are still waiting. |
| Show the log | `LOG` | Prints everything that happened, numbered. |
| Quit | `EXIT` | Stops the program. |

### How `DISPATCH` decides

1. Emergencies go first. Higher urgency wins, and if it's a tie, whoever came first.
2. If no emergency can be served, it takes routine requests in the order they arrived.
3. A request only works if a free vehicle of the right type can actually get there.
4. Requests that can't be served are skipped and keep their place in line.
5. The closest vehicle gets the job. If two are equally close, the vehicle ID decides.
6. If nothing works, it prints `No assignment possible.` and changes nothing.

---

## Example

`data/sample-input.txt`:

```text
ROAD A B 2
ROAD B C 3
ROAD A C 8
ROAD C D 2
ROAD B D 7
VERTEX E
ADD_VEHICLE V1 A routine,emergency
ADD_PACKAGE P1 C
ADD_ROUTINE R1 P1
ADD_EMERGENCY E1 D 5
DISPATCH
COMPLETE E1
DISPATCH
LOG
EXIT
```

What you get:

```text
Campus Logistics and Emergency Dispatch Engine
Type commands or 'EXIT' to quit.
--- Audit Log ---
1: Added road A-B (2)
2: Added road B-C (3)
3: Added road A-C (8)
4: Added road C-D (2)
5: Added road B-D (7)
6: Added vehicle V1 at A
7: Added package P1 to C
8: Added routine request R1
9: Added emergency request E1 (urgency 5)
10: DISPATCH: Assigned E1 to V1. Route: A->B->C->D
11: COMPLETE: E1 completed by V1. Vehicle is now at D.
12: DISPATCH: Assigned R1 to V1. Route: D->C
```

This matches Section 4 of the project brief exactly.

---

## What's in the folder

```text
dsaproject-main/
├── README.md
├── data/
│   ├── sample-input.txt        # full example (map + commands)
│   └── sample-map.txt          # just the map (used by GraphTest)
├── src/
│   ├── index.js                # starts the CLI
│   ├── CLI.js                  # reads commands (Part D)
│   ├── Dispatcher.js           # picks requests, updates states (Part D)
│   ├── Graph.js                # adjacency list + Dijkstra
│   ├── PackageTree.js          # our BST for packages (FR-2.1)
│   ├── AvlPackageTree.js       # AVL version (bonus B-1)
│   ├── VehicleList.js          # our doubly linked list (FR-2.2)
│   ├── RoutineQueue.js         # our FIFO queue (FR-3.1)
│   ├── EmergencyQueue.js       # our binary heap (FR-3.2)
│   └── AuditLog.js             # another doubly linked list (FR-5.1)
└── tests/
    ├── GraphTest.js            # graph + Dijkstra
    ├── LookupLogTest.js        # package tree, vehicle list, audit log
    ├── QueuesTest.js           # both queues
    ├── AvlTest.js              # AVL rotations + balance
    ├── AvlDemo.js              # shows the rotations step by step
    └── DispatcherTest.js       # full dispatch behaviour (FR-5.2)
```

---

## Tests

We just use Node's `assert`, so there's nothing to install. Each test prints PASS or FAIL, and the script exits with code 1 if something fails.

One at a time:

```bash
node tests/GraphTest.js
node tests/LookupLogTest.js
node tests/QueuesTest.js
node tests/AvlTest.js
node tests/DispatcherTest.js
```

All at once:

```bash
for f in tests/*.js; do echo "== $f =="; node "$f" || exit 1; done
```

You should see `0 failed` at the bottom of each test file.

**What we test (FR-5.2):**

- BST insert, find and delete (leaf, one child, two children), AVL rotations, linked list insert and remove, queue order, heap priority and ties, and that the audit log only gets added to
- Dispatch order and ties (urgency, then arrival; closest vehicle, then ID)
- Places you can't reach (a lonely building or a split map)
- Doing things on an empty queue, heap, tree or map
- Duplicate package, vehicle and request IDs
- Moves that aren't allowed, like completing a waiting request, cancelling an assigned one or dispatching one twice

---

## Bonus: AVL tree (B-1, up to +10)

We're only claiming this one bonus (not B-2, B-3 or B-4).

`src/AvlPackageTree.js` keeps the package tree balanced after every insert and delete. It handles all four rotation cases and records them in `tree.rotations`.

| What the brief asks for | Where to find it |
|---|---|
| Balanced after insert | `src/AvlPackageTree.js` → `insert` → `rebalance` |
| Balanced after delete | `src/AvlPackageTree.js` → `delete` → `rebalance` |
| Show the rotations | `tests/AvlDemo.js` |
| Automated checks | `tests/AvlTest.js` (all four cases on insert and delete, plus 1000 sorted inserts) |

See the rotations happen:

```bash
node tests/AvlDemo.js
```

Run the AVL tests:

```bash
node tests/AvlTest.js
```

The dispatcher uses the AVL tree by default. If you want the plain BST instead, change line 1 of `src/Dispatcher.js`:

```javascript
// AVL (default, claims B-1)
const PackageTree = require('./AvlPackageTree');

// Plain BST (base requirement only, no bonus)
// const PackageTree = require('./PackageTree');
```

We kept `PackageTree.js` because FR-2.1 asks for a plain BST. The AVL tree is the extra on top, with the same rules.

---

## Things we assumed

- Roads go both ways and travel times are whole numbers, 0 or more. Negative times are rejected.
- IDs can't be empty or have spaces. Duplicates are rejected, not replaced.
- `ADD_ROAD` creates missing endpoints, so you only need `VERTEX` for buildings with no roads.
- You can only complete an assigned request and only cancel a waiting one.
- You can't delete a package while a waiting or assigned request is using it.
- The map doesn't change after setup (we didn't do the road closures bonus).
- Output is always the same for the same input, and log numbers go up by exactly 1.

---

## Why no 3D campus map?

We thought about showing the campus with Gaussian Splatting. But then our vehicle would arrive at building D, and building D would be 200,000 fuzzy blobs that only look like a building from one angle. So we stuck with letters.

---

## Sources

- No external libraries, package managers or generated code.
- We use `Object.create(null)` for the vertex lookup table to avoid inherited keys ([MDN: Object.create](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/create)).
- Dijkstra follows the standard CLRS version, with our own binary min-heap.

## Academic honesty

The team members listed above wrote all the source files, tests and this README. Outside ideas are listed under Sources. We're ready to run and explain any part of the project in the oral check.
