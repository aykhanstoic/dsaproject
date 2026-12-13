# Campus Logistics and Emergency Dispatch Engine

**CSCI 2304 — Data Structures & Algorithms — Fall 2026**
Group Project (Version 1)

A deterministic, command-driven simulation that dispatches campus service vehicles to routine delivery requests and emergencies, built on custom data structures and Dijkstra's shortest-path algorithm.

---

## Team

| Name | Student ID | Contribution |
|---|---|---|
| Turan Sadigli | 17745 | Dispatcher, CLI / command parser, state transitions, end-to-end tests, README |
| Ayxan Nazaraliyev | 22771 | Package BST (`PackageTree.js`), vehicle roster (`VehicleList.js`), numbered audit log (`AuditLog.js`), and bonus B-1 (AVL tree) |
| Araz Nabizada | 23818 | Graph of roads and buildings, campus map, adjacency list, Dijkstra shortest path: `Graph.js`, `GraphTest.js` |
| Altay Ibra | 23256 | FIFO queue for routine requests, binary heap for emergency requests (ordered by urgency and arrival), removal by ID for cancellation, handling of empty queues, ties and duplicate IDs: `RoutineQueue.js`, `EmergencyQueue.js`, `QueuesTest.js` |

---

## Language and Version

- **Language:** JavaScript (ES2020+)
- **Runtime:** Node.js **v18 or newer** (tested on v20 and v25)
- **Dependencies:** none. Everything uses Node built-ins (`readline`, `fs`, `assert`)

Check your version:

```bash
node --version
```

---

## Build and Run

There is no build step. Clone the repository and run everything from the project root (the folder containing `src/`, `tests/`, `data/`).

### Interactive mode

```bash
node src/index.js
```

Type commands one per line. Type `EXIT` (or press `Ctrl+C`) to quit.

### Batch mode (feed a file)

```bash
node src/index.js < data/sample-input.txt
```

### Run a single standalone component

```bash
node src/Graph.js data/sample-map.txt A D
# -> A -> B -> C -> D (cost 7)
```

---

## Command Syntax

One command per line. Blank lines and `#` comments are ignored. Command names are case-insensitive; IDs are case-sensitive.

| Command | Syntax | Description |
|---|---|---|
| Add road | `ROAD <a> <b> <time>` or `ADD_ROAD <a> <b> <time>` | Two-way road with integer travel time ≥ 0. Creates endpoints if missing. |
| Add isolated vertex | `VERTEX <id>` | Adds a building/intersection with no roads. |
| Add vehicle | `ADD_VEHICLE <id> <vertex> <caps>` | `caps` is a comma-separated list from `routine`, `emergency` (e.g. `routine,emergency`). |
| Add package | `ADD_PACKAGE <id> <destination>` | Registers a package waiting at the given destination. |
| Add routine request | `ADD_ROUTINE <id> <packageId>` | FIFO routine request referring to an existing package. |
| Add emergency request | `ADD_EMERGENCY <id> <destination> <urgency>` | `urgency` is an integer 1 (lowest) to 5 (highest). |
| Dispatch | `DISPATCH` | Assigns one pending request to one eligible available vehicle, or reports that none is possible. |
| Complete | `COMPLETE <requestId>` | Finishes an assigned request, frees the vehicle, moves it to the destination. |
| Cancel | `CANCEL <requestId>` | Cancels a pending request only. |
| Show audit log | `LOG` | Prints the full chronological audit log with event numbers. |
| Exit | `EXIT` | Stops the program. |

### Selection rules implemented by `DISPATCH`

1. Try emergency requests first: urgency descending, then arrival order ascending.
2. Otherwise try routine requests in strict FIFO order.
3. A request is serviceable only if an available vehicle with the matching capability can reach its destination.
4. Unserviceable requests are skipped without changing their pending order.
5. For the chosen request, pick the vehicle with the shortest route cost; break ties by vehicle ID.
6. If nothing can be assigned, print `No assignment possible.` and change no state.

---

## Example Run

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

Output:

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

## Project Structure

```text
dsaproject-main/
├── README.md
├── data/
│   ├── sample-input.txt        # end-to-end scenario (map + commands)
│   └── sample-map.txt          # map-only file (used by GraphTest)
├── src/
│   ├── index.js                # entry point -> CLI
│   ├── CLI.js                  # command parser (Part D)
│   ├── Dispatcher.js           # selection + state transitions (Part D)
│   ├── Graph.js                # adjacency list + Dijkstra
│   ├── PackageTree.js          # custom BST for packages (FR-2.1)
│   ├── AvlPackageTree.js       # AVL variant (bonus B-1)
│   ├── VehicleList.js          # custom doubly linked list (FR-2.2)
│   ├── RoutineQueue.js         # custom FIFO queue (FR-3.1)
│   ├── EmergencyQueue.js       # custom binary heap (FR-3.2)
│   └── AuditLog.js             # custom doubly linked list (FR-5.1)
└── tests/
    ├── GraphTest.js            # Graph + Dijkstra
    ├── LookupLogTest.js        # PackageTree, VehicleList, AuditLog
    ├── QueuesTest.js           # RoutineQueue, EmergencyQueue
    ├── AvlTest.js              # AVL rotations + balance
    ├── AvlDemo.js              # step-by-step AVL rotation demonstration
    └── DispatcherTest.js       # end-to-end dispatch behaviour (FR-5.2)
```

---

## Tests

Every test uses Node's built-in `assert` (no installation required). Each prints PASS/FAIL per case and exits with code 1 on failure.

Run individually from the project root:

```bash
node tests/GraphTest.js
node tests/LookupLogTest.js
node tests/QueuesTest.js
node tests/AvlTest.js
node tests/DispatcherTest.js
```

Run everything at once:

```bash
for f in tests/*.js; do echo "== $f =="; node "$f" || exit 1; done
```

The grader should see `0 failed` at the bottom of each test file.

### What the tests cover (per FR-5.2)

- **Core structures:** BST insert/find/delete (leaf, one-child, two-child), AVL rotations, linked-list insert/remove, FIFO order, heap priority + tie-break, append-only audit log
- **Dispatch ordering and ties:** emergency urgency descending + arrival ascending; minimum vehicle cost + ID tie-break
- **Unreachable destinations:** isolated vertex, split network
- **Empty operations:** empty queue / heap / tree / map
- **Duplicate IDs:** package, vehicle, request
- **Illegal state transitions:** `COMPLETE` on pending, `CANCEL` on assigned, `DISPATCH` on already-assigned

---

## Claimed Bonus Extensions

At most two extensions may be submitted (see Section 5 of the brief). This submission claims one.

### B-1: AVL package index (up to +10)

`src/AvlPackageTree.js` keeps the package search tree balanced after every insert and delete. All four rotation cases are implemented and recorded in `tree.rotations`.

| Required by the brief | Where it is satisfied |
|---|---|
| Balanced after insert | `src/AvlPackageTree.js` → `insert` → `rebalance` |
| Balanced after delete | `src/AvlPackageTree.js` → `delete` → `rebalance` |
| Demonstrate rotations | `tests/AvlDemo.js` (prints every rotation step by step) |
| Automated checks | `tests/AvlTest.js` (right / left / left-right / right-left on insert and delete, plus 1000 sorted inserts) |

Demonstration command:

```bash
node tests/AvlDemo.js
```

Automated test command:

```bash
node tests/AvlTest.js
```

**Integration:** `src/Dispatcher.js` is set to use the AVL tree as the package index. To use the plain BST instead, change line 1 of `src/Dispatcher.js`:

```javascript
// AVL (default, claims B-1)
const PackageTree = require('./AvlPackageTree');

// Plain BST (base requirement only, no bonus)
// const PackageTree = require('./PackageTree');
```

The plain `PackageTree.js` remains in the submission because FR-2.1 requires a plain BST to exist and be demonstrated. The AVL tree is the bonus enhancement layered on top of the same rules.

No other bonus extension (B-2, B-3, B-4) is claimed.

---

## Known Rules and Assumptions

- Roads are undirected and weights are integers ≥ 0. Negative weights are rejected.
- IDs are non-empty strings without whitespace. Duplicate IDs are rejected, not replaced.
- `ADD_ROAD` creates any missing endpoints; `VERTEX` is only needed for isolated buildings.
- A request is completed only from the *assigned* state and cancelled only from *pending*.
- A package referenced by a pending or assigned request cannot be deleted from the BST.
- The map does not change after initialization (dynamic road closures are not claimed).
- All output is deterministic: same input → same output, and audit event numbers increase by exactly 1.

---

## External Code and Citations

- No external libraries, package managers, or generated code are used.
- JavaScript `Object.create(null)` is used for the vertex lookup table to avoid inherited keys (see [MDN: Object.create](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/create)).
- Dijkstra's algorithm follows the standard CLRS formulation, implemented with a custom binary min-heap.

## Academic Honesty

All source files, tests, and this README were written by the team members named above. External ideas are cited in the section above. The team is prepared to run and explain any part of this project during the oral verification.
