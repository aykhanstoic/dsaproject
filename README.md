# Campus Logistics and Emergency Dispatch Engine

CSCI 2304 — Data Structures & Algorithms — Fall 2026
Group Project (Version 1)

A deterministic, command-driven simulation that dispatches campus service vehicles to routine delivery requests and emergencies, built on custom data structures and Dijkstra's shortest-path algorithm.

---

## Team

| Name | Student ID | Contribution |
|---|---|---|
| `Turan Sadigli` | `17745` | Dispatcher, CLI / command parser, state transitions, end-to-end tests, README |
| `Ayxan Nazaraliyev` | `22771` | the package BST in PackageTree.js, the vehicle roster in VehicleList.js and the numbered audit log in AuditLog.js, plus bonus B-1 (the AVL tree) |
| `Araz Nabizada` | `23818` | Graphs for the roads and buildings, campus map, Dijkstra algorithm for finding the best path, the adjacency list for buildings: Graph.js and GraphTest.js |
| `Altay Ibra` | `23256` | FIFO queue for routine requests, binary heap for emergency requests ordered by urgency and arrival, removing requests by ID for cancellation, handling empty queues, ties and duplicate IDs: RoutineQueue.js, EmergencyQueue.js and QueuesTest.js|


> Replace the names, IDs, and contribution notes with the real values before submitting.

---

## Language and version

- **Language:** JavaScript (ES2020+)
- **Runtime:** Node.js **v18 or newer** (tested on v20 and v25)
- **Dependencies:** none — everything uses Node built-ins (`readline`, `fs`, `assert`)

Check your version:
```bash
node --version
