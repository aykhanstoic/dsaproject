'use strict';
/*
 * =============================================================================
 *  Graph.js  --  Part A: campus map + routing            (FR-4.1, 17 marks)
 * =============================================================================
 *
 *  WHAT THIS FILE OWNS
 *    - A custom adjacency list for the campus road map
 *    - Dijkstra's shortest-route algorithm (path AND total cost)
 *    - Map loading from text / from a file
 *    - Rejection of negative weights, reporting of unreachable destinations
 *
 *  STYLE
 *    Classes only HOLD data (they are structs: a constructor and nothing else).
 *    All behaviour lives in plain functions that take the struct as their
 *    first argument:
 *
 *        graphAddRoad(campusMap, 'A', 'B', 2);
 *        graphShortestRoute(campusMap, 'A', 'D');
 *
 *  HOW THE FILE IS ORGANISED (top to bottom)
 *    1. Result helpers      - GraphErrorCode enum, Result struct, success/failure
 *    2. MinHeap             - helper struct + functions, only used by Dijkstra
 *    3. Graph structs       - EdgeNode, Vertex, CampusGraph
 *    4. Graph functions     - build the map, inspect it
 *    5. Dijkstra            - graphShortestRoute, graphFormatRoute
 *    6. Map loading         - from text, from a file
 *    7. Globals             - what the rest of the team can call
 *    8. Standalone runner   - `node src/Graph.js <mapFile> <from> <to>`
 *
 *  HOW TEAMMATES USE IT
 *    Load the file once:  require('./Graph.js');
 *    After that these exist globally:
 *
 *      campusMap                              THE shared campus map (a CampusGraph)
 *
 *      graphAddVertex(graph, id)              add a building / intersection
 *      graphAddRoad(graph, a, b, time)        add a two-way road
 *      graphHasVertex(graph, id)              true / false
 *      graphShortestRoute(graph, from, to)    Dijkstra -> path + cost  (main one)
 *      graphFormatRoute(graph, from, to)      same, as one printable line
 *      graphLoadMapFromText(graph, text)      build the map from text lines
 *      graphLoadMapFromFile(graph, filePath)  same, reading a file
 *      graphGetVertices(graph)                array of vertex ids
 *      graphGetNeighbors(graph, id)           roads leaving one vertex
 *      graphDescribe(graph)                   whole map as printable text
 *      graphReset(graph)                      wipe the map (used by tests)
 *
 *      CampusGraph                            the struct, for `new CampusGraph()`
 *                                             if a separate map is ever needed
 *      Result                                 the struct every fallible call returns
 *      GraphErrorCode                         enum of error codes (see below)
 *
 *    Pass `campusMap` as the graph everywhere so the whole system shares one
 *    map. Everything not in this list is internal to this file.
 *
 *  RETURN CONVENTION  (nothing in this file throws on bad input)
 *    Functions that can fail return a Result:
 *      Success:  ok true,  data = the payload,  errorCode / errorString null
 *      Failure:  ok false, data null, errorCode = a GraphErrorCode,
 *                errorString = readable message
 *
 *        const r = graphShortestRoute(campusMap, 'A', 'D');
 *        if (r.ok) use(r.data.path, r.data.cost);
 *        else if (r.errorCode === GraphErrorCode.UNREACHABLE) ...
 *
 *    `errorString` is ready to print or to put in the audit log.
 *    `errorCode` is for program logic. The GraphErrorCode enum holds:
 *      INVALID_ID        id is not a non-empty string without spaces
 *      DUPLICATE_VERTEX  vertex id already exists
 *      UNKNOWN_VERTEX    vertex id does not exist
 *      DUPLICATE_ROAD    a road between these two vertices already exists
 *      SELF_LOOP         road from a vertex to itself
 *      INVALID_WEIGHT    travel time is not an integer
 *      NEGATIVE_WEIGHT   travel time is below zero
 *      UNREACHABLE       both vertices exist but no route connects them
 *      MALFORMED_LINE    (map loading) wrong number of fields on a line
 *      INVALID_INPUT     (map loading) the text itself is not a string
 *      FILE_ERROR        (map loading) file missing / unreadable
 *
 *  DOCUMENTED RULES (the spec asks us to document these)
 *    - Vertex ids are case-sensitive strings with no whitespace ("A", "Lib2").
 *    - Roads are two-way (undirected): A-B also means B-A, same travel time.
 *    - Travel time must be an integer >= 0. Zero is allowed.
 *    - graphAddRoad creates any endpoint that does not exist yet, so a map can
 *      be written as roads only. graphAddVertex is for isolated vertices.
 *    - A second road between the same two vertices is rejected, not replaced.
 *    - Same input always gives the same route: vertices and roads are kept in
 *      insertion order, and when two routes cost the same, the one Dijkstra
 *      finds first is kept (see the tie rule in heapComesBefore).
 * =============================================================================
 */

// =============================================================================
// 1. RESULT HELPERS
// =============================================================================

/**
 * Every error this file can report. Compare against these, never against
 * raw strings:   if (r.errorCode === GraphErrorCode.UNREACHABLE) ...
 * Frozen, so the set cannot be changed by accident at run time.
 */
const GraphErrorCode = Object.freeze({
  INVALID_ID: 'INVALID_ID',             // id is not a non-empty string without spaces
  DUPLICATE_VERTEX: 'DUPLICATE_VERTEX', // vertex id already exists
  UNKNOWN_VERTEX: 'UNKNOWN_VERTEX',     // vertex id does not exist
  DUPLICATE_ROAD: 'DUPLICATE_ROAD',     // a road between these two vertices already exists
  SELF_LOOP: 'SELF_LOOP',               // road from a vertex to itself
  INVALID_WEIGHT: 'INVALID_WEIGHT',     // travel time is not an integer
  NEGATIVE_WEIGHT: 'NEGATIVE_WEIGHT',   // travel time is below zero
  UNREACHABLE: 'UNREACHABLE',           // both vertices exist but no route connects them
  MALFORMED_LINE: 'MALFORMED_LINE',     // (map loading) wrong number of fields on a line
  INVALID_INPUT: 'INVALID_INPUT',       // (map loading) the text itself is not a string
  FILE_ERROR: 'FILE_ERROR'              // (map loading) file missing / unreadable
});

/** What every public function in this file returns. */
class Result {
  ok;
  errorCode;
  errorString;
  data;

  constructor(ok, errorCode, errorString, data) {
    this.ok = ok;                    // true or false
    this.errorCode = errorCode;      // a GraphErrorCode when ok is false, otherwise null
    this.errorString = errorString;  // message when ok is false, otherwise null
    this.data = data;                // payload when ok is true, otherwise null
  }
}

function success(data) {
  return new Result(true, null, null, data);
}

function failure(code, message) {
  return new Result(false, code, message, null);
}

/** A valid id is a non-empty string containing no whitespace. */
function isValidId(id) {
  return typeof id === 'string' && id.length > 0 && !/\s/.test(id);
}

/**
 * Turns a travel time into an integer, or explains why it cannot.
 * Accepts a number (2) or a numeric string ("2"), because values that come
 * from typed commands or a map file arrive as strings.
 * Returns a Result whose data is the integer.
 */
function parseWeight(raw) {
  let value;
  if (typeof raw === 'number') {
    value = raw;
    // XX might need to remove
  } else if (typeof raw === 'string' && /^[+-]?\d+$/.test(raw.trim())) {
    value = Number(raw.trim());
  } else {
    return failure(GraphErrorCode.INVALID_WEIGHT, 'Travel time must be an integer, got "' + raw + '"');
  }
  if (!Number.isSafeInteger(value)) {
    return failure(GraphErrorCode.INVALID_WEIGHT, 'Travel time must be an integer, got "' + raw + '"');
  }
  if (value < 0) {
    return failure(GraphErrorCode.NEGATIVE_WEIGHT, 'Travel time cannot be negative, got ' + value);
  }
  return success(value);
}

// =============================================================================
// 2. MIN-HEAP  (internal; used only by Dijkstra)
// =============================================================================
//
// Dijkstra repeatedly needs "the unfinished vertex with the smallest known
// distance". A binary min-heap gives that in O(log n) instead of scanning
// every vertex each time.
//
// The heap is a complete binary tree stored in a plain array:
//     parent of i   = floor((i - 1) / 2)
//     children of i = 2i + 1 and 2i + 2
//
// NOTE: this is separate from the emergency-request heap (FR-3.2). That one
// is a max-heap on urgency and belongs to another part of the project.

/** One heap entry: "vertex number `vertex` is reachable with cost `dist`". */
class HeapEntry {

  dist;
  vertex;


  constructor(dist, vertex) {
    this.dist = dist;      // cost from the start vertex
    this.vertex = vertex;  // vertex index (position in graph.vertices)
  }
}

/** The heap itself: just the array of entries. */
class MinHeap {
  items;


  constructor() {
    this.items = [];
  }
}

/**
 * True when entry a must come out of the heap before entry b.
 * Smaller dist first; on equal dist, smaller vertex index first.
 * The second rule is what makes the output deterministic.
 */
function heapComesBefore(a, b) {
  if (a.dist !== b.dist) return a.dist < b.dist;
  return a.vertex < b.vertex;
}

function heapIsEmpty(heap) {
  return heap.items.length === 0;
}

/** Swaps the entries at positions i and j. */
function heapSwap(heap, i, j) {
  const tmp = heap.items[i];
  heap.items[i] = heap.items[j];
  heap.items[j] = tmp;
}

/** Adds an entry at the bottom, then lets it "bubble up" to its place. */
function heapPush(heap, dist, vertex) {
  heap.items.push(new HeapEntry(dist, vertex));
  let i = heap.items.length - 1;
  while (i > 0) {
    const parent = Math.floor((i - 1) / 2);
    if (!heapComesBefore(heap.items[i], heap.items[parent])) break;
    heapSwap(heap, i, parent);
    i = parent;
  }
}

/**
 * Removes and returns the smallest entry (the root), or null if empty.
 * The last entry is moved to the root and "sinks down" to its place.
 */
function heapPop(heap) {
  const items = heap.items;
  if (items.length === 0) return null;

  const top = items[0];
  const last = items.pop();
  if (items.length === 0) return top; // that was the only entry

  items[0] = last;
  let i = 0;
  while (true) {
    const left = 2 * i + 1;
    const right = 2 * i + 2;
    let smallest = i;
    if (left < items.length && heapComesBefore(items[left], items[smallest])) smallest = left;
    if (right < items.length && heapComesBefore(items[right], items[smallest])) smallest = right;
    if (smallest === i) break;
    heapSwap(heap, i, smallest);
    i = smallest;
  }
  return top;
}

// =============================================================================
// 3. GRAPH STRUCTS  (custom adjacency list)
// =============================================================================
//
// Storage layout:
//
//   graph.vertices   array of Vertex, in insertion order. A vertex's position
//                    in this array is its "index", used internally because
//                    numbers are faster and simpler than string ids.
//
//   graph.indexById  dictionary  id -> index, so finding a vertex by its id
//                    does not need a scan of the array.
//
//   Each Vertex owns a singly linked list of EdgeNodes -- that linked list IS
//   the adjacency list for that vertex:
//
//       vertices[0] "A":  head -> [to B, 2] -> [to C, 8] -> null
//       vertices[1] "B":  head -> [to A, 2] -> [to C, 3] -> [to D, 7] -> null
//
//   A `tail` pointer is kept so new roads are appended in O(1) and the list
//   stays in insertion order.
//
//   Because roads are two-way, one road A-B is stored as two EdgeNodes:
//   one in A's list pointing to B, and one in B's list pointing to A.

/** One entry of an adjacency list: "there is a road to `to` costing `weight`". */
class EdgeNode {
  
  to;
  weight;
  next;


  constructor(to, weight) {
    this.to = to;          // index of the vertex at the other end
    this.weight = weight;  // travel time, integer >= 0
    this.next = null;      // next EdgeNode in this vertex's list
  }
}

/** One building / intersection, with its adjacency list. */
class Vertex {
  id;
  head;
  tail;


  constructor(id) {
    this.id = id;      // the name, e.g. "A"
    this.head = null;  // first EdgeNode of the adjacency list
    this.tail = null;  // last EdgeNode (for O(1) append)
  }
}

/** The whole map. */
class CampusGraph {
  vertices;
  indexById;
  roadCount;

  constructor() {
    this.vertices = [];                   // Vertex[]
    this.indexById = Object.create(null); // id -> index; no prototype, so any id is a safe key
    this.roadCount = 0;
  }
}

// =============================================================================
// 4. GRAPH FUNCTIONS  (build + inspect)
// =============================================================================

/** Internal: index of a vertex id, or -1 if there is no such vertex. */
function graphIndexOf(graph, id) {
  const index = graph.indexById[id];
  return index === undefined ? -1 : index;
}

/** True if a vertex with this id exists. */
function graphHasVertex(graph, id) {
  return graphIndexOf(graph, id) !== -1;
}

/**
 * Adds a building / intersection.
 * Success: data = { id }
 * Fails:   INVALID_ID, DUPLICATE_VERTEX
 */
function graphAddVertex(graph, id) {
  if (!isValidId(id)) {
    return failure(GraphErrorCode.INVALID_ID, 'Vertex id must be a non-empty string without spaces');
  }
  if (graphHasVertex(graph, id)) {
    return failure(GraphErrorCode.DUPLICATE_VERTEX, 'Vertex "' + id + '" already exists');
  }
  graph.indexById[id] = graph.vertices.length;
  graph.vertices.push(new Vertex(id));
  return success({ id: id });
}

/** Internal: appends one EdgeNode to the end of a vertex's adjacency list. */
function graphAppendEdge(graph, fromIndex, toIndex, weight) {
  const vertex = graph.vertices[fromIndex];
  const node = new EdgeNode(toIndex, weight);
  if (vertex.tail === null) {
    vertex.head = node;
  } else {
    vertex.tail.next = node;
  }
  vertex.tail = node;
}

/** Internal: true if `fromIndex`'s adjacency list already points at `toIndex`. */
function graphHasEdge(graph, fromIndex, toIndex) {
  for (let e = graph.vertices[fromIndex].head; e !== null; e = e.next) {
    if (e.to === toIndex) return true;
  }
  return false;
}

/**
 * Adds a two-way road between a and b with the given travel time.
 * Endpoints that do not exist yet are created.
 * Everything is validated BEFORE anything is changed, so a rejected road
 * leaves the graph exactly as it was.
 *
 * Success: data = { from, to, time }
 * Fails:   INVALID_ID, SELF_LOOP, INVALID_WEIGHT, NEGATIVE_WEIGHT, DUPLICATE_ROAD
 */
function graphAddRoad(graph, a, b, time) {
  if (!isValidId(a) || !isValidId(b)) {
    return failure(GraphErrorCode.INVALID_ID, 'Road endpoints must be non-empty strings without spaces');
  }
  if (a === b) {
    return failure(GraphErrorCode.SELF_LOOP, 'A road cannot connect "' + a + '" to itself');
  }
  const weight = parseWeight(time);
  if (!weight.ok) return weight;

  let ai = graphIndexOf(graph, a);
  let bi = graphIndexOf(graph, b);
  if (ai !== -1 && bi !== -1 && graphHasEdge(graph, ai, bi)) {
    return failure(GraphErrorCode.DUPLICATE_ROAD, 'A road between "' + a + '" and "' + b + '" already exists');
  }

  // All checks passed -- now it is safe to modify the graph.
  if (ai === -1) { graphAddVertex(graph, a); ai = graphIndexOf(graph, a); }
  if (bi === -1) { graphAddVertex(graph, b); bi = graphIndexOf(graph, b); }
  graphAppendEdge(graph, ai, bi, weight.data);
  graphAppendEdge(graph, bi, ai, weight.data);
  graph.roadCount++;
  return success({ from: a, to: b, time: weight.data });
}

/** All vertex ids, in the order they were added. */
function graphGetVertices(graph) {
  const ids = [];
  for (let i = 0; i < graph.vertices.length; i++) ids.push(graph.vertices[i].id);
  return ids;
}

/**
 * Roads leaving one vertex, in the order they were added.
 * Success: data = { id, neighbors: [ { id, time }, ... ] }
 * Fails:   UNKNOWN_VERTEX
 */
function graphGetNeighbors(graph, id) {
  const index = graphIndexOf(graph, id);
  if (index === -1) {
    return failure(GraphErrorCode.UNKNOWN_VERTEX, 'Unknown vertex "' + id + '"');
  }
  const neighbors = [];
  for (let e = graph.vertices[index].head; e !== null; e = e.next) {
    neighbors.push({ id: graph.vertices[e.to].id, time: e.weight });
  }
  return success({ id: id, neighbors: neighbors });
}

/**
 * The whole map as text, one vertex per line -- for an inspect command.
 *   A: B(2), C(8)
 *   E: (no roads)
 */
function graphDescribe(graph) {
  if (graph.vertices.length === 0) return '(empty map)';
  const lines = [];
  for (let i = 0; i < graph.vertices.length; i++) {
    const parts = [];
    for (let e = graph.vertices[i].head; e !== null; e = e.next) {
      parts.push(graph.vertices[e.to].id + '(' + e.weight + ')');
    }
    lines.push(graph.vertices[i].id + ': ' + (parts.length > 0 ? parts.join(', ') : '(no roads)'));
  }
  return lines.join('\n');
}

/** Removes every vertex and road. Mainly for tests. */
function graphReset(graph) {
  graph.vertices = [];
  graph.indexById = Object.create(null);
  graph.roadCount = 0;
}

// =============================================================================
// 5. DIJKSTRA
// =============================================================================

/**
 * Cheapest route between two vertices.
 *
 * Success: data = { from, to, path: ['A','B','C','D'], cost: 7 }
 *          `path` includes both ends. If from === to: path [from], cost 0.
 * Fails:   UNKNOWN_VERTEX  a given id is not on the map
 *          UNREACHABLE     both exist, but no route connects them
 *
 * How it works:
 *   dist[v]  cheapest cost found SO FAR from the start to v (Infinity = none)
 *   prev[v]  the vertex we came from on that cheapest route (-1 = none)
 *   done[v]  true once dist[v] is final and can never get better
 *
 *   Start with dist[start] = 0. Then repeat: take the not-done vertex with
 *   the smallest dist, mark it done, and "relax" each road leaving it --
 *   i.e. check whether going through this vertex gives its neighbour a
 *   cheaper route than the one it already has.
 *
 *   This is only correct because no weight is negative: once a vertex is
 *   the closest one left, no later detour can make it cheaper. That is why
 *   graphAddRoad rejects negative weights.
 *
 * Cost: O((V + E) log V) with the heap.
 */
function graphShortestRoute(graph, from, to) {
  const start = graphIndexOf(graph, from);
  const goal = graphIndexOf(graph, to);
  if (start === -1) return failure(GraphErrorCode.UNKNOWN_VERTEX, 'Unknown vertex "' + from + '"');
  if (goal === -1) return failure(GraphErrorCode.UNKNOWN_VERTEX, 'Unknown vertex "' + to + '"');

  const dist = [];
  const prev = [];
  const done = [];
  for (let i = 0; i < graph.vertices.length; i++) {
    dist.push(Infinity);
    prev.push(-1);
    done.push(false);
  }

  const heap = new MinHeap();
  dist[start] = 0;
  heapPush(heap, 0, start);

  while (!heapIsEmpty(heap)) {
    const u = heapPop(heap).vertex;

    // The heap has no "decrease key", so when a vertex gets a better
    // distance we just push it again. Older, worse copies are still in the
    // heap; they show up here after the vertex is already done -- skip them.
    if (done[u]) continue;
    done[u] = true;

    // The goal's distance is final the moment it is taken out. Stop early.
    if (u === goal) break;

    // Relax every road leaving u.
    for (let e = graph.vertices[u].head; e !== null; e = e.next) {
      const candidate = dist[u] + e.weight;
      // Strictly smaller only: on an equal-cost tie the earlier route stays.
      if (candidate < dist[e.to]) {
        dist[e.to] = candidate;
        prev[e.to] = u;
        heapPush(heap, candidate, e.to);
      }
    }
  }

  if (dist[goal] === Infinity) {
    return failure(GraphErrorCode.UNREACHABLE, 'unreachable: no route from "' + from + '" to "' + to + '"');
  }

  // Walk the prev[] links backwards from the goal to the start, then flip.
  const path = [];
  for (let v = goal; v !== -1; v = prev[v]) path.push(graph.vertices[v].id);
  path.reverse();

  return success({ from: from, to: to, path: path, cost: dist[goal] });
}

/**
 * The route as one printable line -- handy for a ROUTE command.
 *   A -> B -> C -> D (cost 7)
 *   unreachable: no route from "A" to "Z"
 *   Unknown vertex "Q"
 */
function graphFormatRoute(graph, from, to) {
  const route = graphShortestRoute(graph, from, to);
  if (!route.ok) return route.errorString;
  return route.data.path.join(' -> ') + ' (cost ' + route.data.cost + ')';
}

// =============================================================================
// 6. MAP LOADING
// =============================================================================

/**
 * Builds the map from text. One instruction per line:
 *
 *     # anything after a hash is a comment
 *     VERTEX <id>
 *     ROAD <a> <b> <travelTime>
 *
 * Keywords are not case-sensitive; ids are. Blank lines are ignored.
 *
 * A bad line never stops the load and never crashes: it is recorded in
 * `errors` and the remaining lines are still processed.
 *
 * Lines starting with any OTHER keyword (for example VEHICLE) are not
 * treated as errors. They are handed back untouched in `skipped`, so one
 * input file can also carry lines that belong to other parts of the
 * project. Whoever calls this decides what to do with them.
 *
 * Fails (ok false) only when the load could not start: INVALID_INPUT.
 * Otherwise ok is true -- EVEN IF some lines were bad -- and data is:
 *   { verticesAdded,       vertices created by VERTEX lines
 *     roadsAdded,          roads created by ROAD lines
 *     errors:  [ { line, text, errorCode, errorString } ],
 *     skipped: [ { line, text } ] }
 * So check data.errors.length to know whether every line was accepted.
 */
function graphLoadMapFromText(graph, text) {
  if (typeof text !== 'string') {
    return failure(GraphErrorCode.INVALID_INPUT, 'Map text must be a string');
  }

  let verticesAdded = 0;
  let roadsAdded = 0;
  const errors = [];
  const skipped = [];
  const lines = text.split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    const lineNumber = i + 1;
    const line = lines[i].split('#')[0].trim(); // drop the comment part
    if (line === '') continue;

    const fields = line.split(/\s+/);
    const keyword = fields[0].toUpperCase();
    let result;

    if (keyword === 'VERTEX') {
      if (fields.length !== 2) {
        result = failure(GraphErrorCode.MALFORMED_LINE, 'Expected: VERTEX <id>');
      } else {
        result = graphAddVertex(graph, fields[1]);
        if (result.ok) verticesAdded++;
      }
    } else if (keyword === 'ROAD') {
      if (fields.length !== 4) {
        result = failure(GraphErrorCode.MALFORMED_LINE, 'Expected: ROAD <a> <b> <travelTime>');
      } else {
        result = graphAddRoad(graph, fields[1], fields[2], fields[3]);
        if (result.ok) roadsAdded++;
      }
    } else {
      skipped.push({ line: lineNumber, text: line });
      continue;
    }

    if (!result.ok) {
      errors.push({
        line: lineNumber,
        text: line,
        errorCode: result.errorCode,
        errorString: 'Line ' + lineNumber + ': ' + result.errorString
      });
    }
  }

  return success({
    verticesAdded: verticesAdded,
    roadsAdded: roadsAdded,
    errors: errors,
    skipped: skipped
  });
}

/**
 * Builds the map from a file. Reads the file, then does exactly what
 * graphLoadMapFromText does and returns the same shape.
 * A missing / unreadable file fails with FILE_ERROR.
 */
function graphLoadMapFromFile(graph, filePath) {
  let text;
  try {
    text = require('fs').readFileSync(filePath, 'utf8');
  } catch (err) {
    return failure(GraphErrorCode.FILE_ERROR, 'Cannot read map file "' + filePath + '": ' + err.message);
  }
  return graphLoadMapFromText(graph, text);
}

// =============================================================================
// 7. GLOBALS  (what the rest of the project can call)
// =============================================================================
//
// In Node, things declared in a file are private to that file. Listing a name
// here is what makes it visible to every other file after
// `require('./Graph.js')`. Anything NOT listed stays internal.

/** The one campus map shared by the whole system. */
const campusMap = new CampusGraph();

const publicNames = {
  GraphErrorCode,
  Result,
  campusMap,
  CampusGraph,
  graphAddVertex,
  graphAddRoad,
  graphHasVertex,
  graphShortestRoute,
  graphFormatRoute,
  graphLoadMapFromText,
  graphLoadMapFromFile,
  graphGetVertices,
  graphGetNeighbors,
  graphDescribe,
  graphReset
};

Object.assign(globalThis, publicNames);

// Also exported, for anyone who prefers
//     const { campusMap, graphShortestRoute } = require('./Graph.js');
module.exports = publicNames;

// =============================================================================
// 8. STANDALONE RUNNER
// =============================================================================
//
// Lets Part A be shown on its own, without the rest of the system:
//
//     node src/Graph.js data/sample-map.txt A D
//     -> A -> B -> C -> D (cost 7)
//
// Only runs when this file is started directly, never when it is loaded by
// another file.

function runStandalone(args) {
  if (args.length !== 3) {
    console.log('Usage: node src/Graph.js <mapFile> <from> <to>');
    return;
  }
  const loaded = graphLoadMapFromFile(campusMap, args[0]);
  if (!loaded.ok) {
    console.log(loaded.errorString);
    return;
  }
  for (let i = 0; i < loaded.data.errors.length; i++) {
    console.log(loaded.data.errors[i].errorString);
  }
  console.log(graphFormatRoute(campusMap, args[1], args[2]));
}

if (require.main === module) {
  runStandalone(process.argv.slice(2));
}
