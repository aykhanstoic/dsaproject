'use strict';
/*
 * Side note: Here there's data and functions that modify the data, so classes don't have their own methods but are passed to methods
 *
 * 
 * Global functions:
 *      campusMap                              the shared campus map (a CampusGraph)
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
 *      CampusGraph                            the struct of the campus graph
 *      Result                                 the struct for error/result handling (rust ish like)
 *      GraphErrorCode                         enum of error codes (see below)
 *
 *    Pass `campusMap` as the graph everywhere so the whole system shares one
 *    map. Everything not in this list is internal to this file.
 *
 *    Functions that can fail return a Result:
 *      Success:  ok = true,  data = the data that will be used, errorCode / errorString = null
 *      Failure:  ok = false, data = null, errorCode = a GraphErrorCode (enum), errorString = error message
 *
 *        
 *        The rule is like this, its like a bastardized version of rust enums 
 *        const r = graphShortestRoute(campusMap, 'A', 'D');
 *        if (r.ok) use(r.data.path, r.data.cost);
 *        else if (r.errorCode === GraphErrorCode.UNREACHABLE) ...
 *
 *  Documented rules:
 *    - Vertex ids are case-sensitive strings with no whitespace ("A", "Lib2").
 *    - Roads are two-way (undirected): A-B also means B-A, same travel time.
 *    - Travel time must be an integer >= 0. Zero is allowed.
 *    - graphAddRoad creates any endpoint that does not exist yet, so a map can
 *      be written as roads only. graphAddVertex is for isolated vertices.
 *    - A second road between the same two vertices is rejected, not replaced.
 *    - Same input always gives the same route: vertices and roads are kept in
 *      insertion order, and when two routes cost the same, the one Djikstra
 *      finds first is kept with the tie rule
 */



// Result & Error codes

// Every error this file can report.
const GraphErrorCode = {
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
};

// Error parsing is done using this class. if ok is true then data holds information, else error code and string have values
class Result {
  ok;
  errorCode;
  errorString;
  data;

  constructor(ok, errorCode, errorString, data) {
    this.ok = ok;                    // true or false
    this.errorCode = errorCode;      // a GraphErrorCode when ok is false, otherwise null
    this.errorString = errorString;  
    this.data = data;                
  }
}

function success(data) {
  return new Result(true, null, null, data);
}

function failure(code, message) {
  return new Result(false, code, message, null);
}


// Checking if string is valid 
function isValidId(id) {
  return typeof id === 'string' && id.length > 0 && !/\s/.test(id); // thank you computer graphics
}

/**
 * Turns a travel time into an integer, or explains why it cannot.
 * Returns a Result whose data is the integer.
 */
function parseWeight(raw) {
  let value;
  if (typeof raw === 'number') {
    value = raw;
  } else if (typeof raw === 'string' && raw.trim() !== '') {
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





// Min-Heap for Dijkstra  


/*
parent of i   = floor((i - 1) / 2)
children of i = 2i + 1 and 2i + 2 */


class HeapEntry {

  dist; // cost from the vertex
  vertex; // vertex index (position in graph.vertices)


  constructor(dist, vertex) {
    this.dist = dist;      
    this.vertex = vertex;  
  }
}


class MinHeap {
  items; // array of HeapEntries


  constructor() {
    this.items = [];
  }
}


// compares them by distance, if equal then choose the first
function heapComesBefore(a, b) {
  if (a.dist !== b.dist) return a.dist < b.dist;
  return a.vertex < b.vertex;
}

function heapIsEmpty(heap) {
  return heap.items.length === 0;
}


// swaps entries i and j (indeces)
function heapSwap(heap, i, j) {
  const tmp = heap.items[i];
  heap.items[i] = heap.items[j];
  heap.items[j] = tmp;
}


function heapPush(heap, dist, vertex) {
  heap.items.push(new HeapEntry(dist, vertex));
  let i = heap.items.length - 1;
  // Bubbling the new item to its proper place.
  while (i > 0) {
    const parent = Math.floor((i - 1) / 2);
    if (!heapComesBefore(heap.items[i], heap.items[parent])) break;
    heapSwap(heap, i, parent);
    i = parent;
  }
}


// Removes and returns the smallest entry (the root), or null if empty.
function heapPop(heap) {
  const items = heap.items;
  if (items.length === 0) return null;

  const top = items[0];
  const last = items.pop();
  if (items.length === 0) return top; // that was the only entry


  // The last entry is moved to the root and sinks down to its place.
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


// Graph Structs

//
// Storage layout:
//
//   graph.vertices- array of Vertex, in insertion order. A vertex's position is its index.
//   graph.indexById- dictionary [id,index] so finding a vertex by its id does not need a scan of the array.
//
//   Each Vertex owns a singly linked list of EdgeNodes, that linked list is the adjacency list for that vertex:
//
//       vertices[0] "A":  head -> [to B, 2] -> [to C, 8] -> null
//       vertices[1] "B":  head -> [to A, 2] -> [to C, 3] -> [to D, 7] -> null
//
//   A tail pointer is kept so new roads are appended in O(1).
//
//   Because roads are two-way, one road A-B is stored as two EdgeNodes: one in A's list pointing to B, and one in B's list pointing to A.

// Entry of Adjacency list
class EdgeNode {
  
  to; // index of the vertex at the other end
  weight; // travel time
  next; // next EdgeNode in this vertex's list


  constructor(to, weight) {
    this.to = to;          
    this.weight = weight;  
    this.next = null;      
  }
}


class Vertex {
  id;  // the name
  head;  // head of the linked list of EdgeNodes
  tail;  // tail of the linked list


  constructor(id) {
    this.id = id;      
    this.head = null;  
    this.tail = null;
  }
}

// The whole campus map
class CampusGraph {
  vertices;
  indexById; // [index,id] pairs
  roadCount;

  constructor() {
    this.vertices = [];                   
    this.indexById = Object.create(null); // okay so the reason for this is cuz null isnt an object but {} is an object WITH fields so there's an edge case where if the id is constructor, well constructor is also an object function so it gets screwed up. I hate javascript. Here: https://stackoverflow.com/questions/15518328/is-creating-js-object-with-object-createnull-the-same-as 
    this.roadCount = 0;
  }
}


// Graph Funcs

// index of a vertex id or -1 if doesnt exist
function graphIndexOf(graph, id) {
  const index = graph.indexById[id];
  return index === undefined ? -1 : index;
}

// if vertex exists true
function graphHasVertex(graph, id) {
  return graphIndexOf(graph, id) !== -1;
}

/**
  Adds a building
  Success: data = { id }
  Fails:   INVALID_ID, DUPLICATE_VERTEX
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

// Appends an EdgeNode to the end of a vertex's adjacency list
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

// graph has edge
function graphHasEdge(graph, fromIndex, toIndex) {
  for (let e = graph.vertices[fromIndex].head; e !== null; e = e.next) {
    if (e.to === toIndex) return true;
  }
  return false;
}

/**
  Adds a two-way road between a and b with the given travel time. Endpoints that do not exist yet are created.
  Success: data = { from, to, time }
  Fails:   INVALID_ID, SELF_LOOP, INVALID_WEIGHT, NEGATIVE_WEIGHT, DUPLICATE_ROAD
*/
function graphAddRoad(graph, a, b, time) {
  if (!isValidId(a) || !isValidId(b)) {
    return failure(GraphErrorCode.INVALID_ID, 'Road endpoints must be non-empty strings without spaces');
  }
  if (a === b) {
    return failure(GraphErrorCode.SELF_LOOP, 'A road cannot connect "' + a + '" to itself');
  }
  const weight = parseWeight(time);
  if (!weight.ok) return weight; // Fail

  let ai = graphIndexOf(graph, a);
  let bi = graphIndexOf(graph, b);
  if (ai !== -1 && bi !== -1 && graphHasEdge(graph, ai, bi)) {
    return failure(GraphErrorCode.DUPLICATE_ROAD, 'A road between "' + a + '" and "' + b + '" already exists');
  }

  // Checks passed
  if (ai === -1) { graphAddVertex(graph, a); ai = graphIndexOf(graph, a); }
  if (bi === -1) { graphAddVertex(graph, b); bi = graphIndexOf(graph, b); }
  graphAppendEdge(graph, ai, bi, weight.data);
  graphAppendEdge(graph, bi, ai, weight.data);
  graph.roadCount++;
  return success({ from: a, to: b, time: weight.data });
}



/**
  Roads leaving one vertex, in the order they were added.
  Success: data = { id, neighbors: [ <id, time> ] }
  Fails:   UNKNOWN_VERTEX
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

// all vertex ids (public command)
function graphGetVertices(graph) {
  const ids = [];
  for (let i = 0; i < graph.vertices.length; i++) ids.push(graph.vertices[i].id);
  return ids;
}




/**
 * Dijkstra
 * Success: data = { from, to, path, cost }. `path` includes both ends. If from === to: path [from], cost 0.
 * Fails:   UNKNOWN_VERTEX  a given id is not on the map
 *          UNREACHABLE     both exist, but no route connects them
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

    if (done[u]) continue;
    done[u] = true;

    // The goal's distance is final the moment it is taken out. Stop early.
    if (u === goal) break;

    for (let e = graph.vertices[u].head; e !== null; e = e.next) {
      const candidate = dist[u] + e.weight;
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

  
  const path = [];
  for (let v = goal; v !== -1; v = prev[v]){ 
    path.push(graph.vertices[v].id);

  }
  // cuz the first element is the to
  path.reverse();

  return success({ from: from, to: to, path: path, cost: dist[goal] });
}



// Print the route
function graphFormatRoute(graph, from, to) {
  const route = graphShortestRoute(graph, from, to);
  if (!route.ok) return route.errorString;
  return route.data.path.join(' -> ') + ' (cost ' + route.data.cost + ')';
}


// Map Loading

/**
 * Syntax:
 *     # anything after a hash is a comment
 *     VERTEX <id>
 *     ROAD <a> <b> <travelTime>
 *
 * Keywords are not case-sensitive; ids are. Blank lines are ignored.
 *
 * A bad line gets recorded in errors and doesnt stop the entire thing
 *
 * Lines starting with any other keyword (e.g. VEHICLE) are treated as skipped, means that it's not the job of the Graph to parse them
 *
 * Fails: when the load could not start: INVALID_INPUT.
 * Otherwise data is:
 *   { verticesAdded,       vertices created by VERTEX lines
 *     roadsAdded,          roads created by ROAD lines
 *     errors:  [ <line, text, errorCode, errorString> ],
 *     skipped: [ <line, text > ] }
 */
function graphLoadMapFromText(graph, text) {
  if (typeof text !== 'string') {
    return failure(GraphErrorCode.INVALID_INPUT, 'Map text must be a string');
  }

  let verticesAdded = 0;
  let roadsAdded = 0;
  const errors = [];
  const skipped = [];
  const lines = text.split(/\r?\n/); // thank you computer graphics x2

  for (let i = 0; i < lines.length; i++) {
    const lineNumber = i + 1;
    const line = lines[i].split('#')[0].trim(); // drop the comment part
    if (line === '') continue;

    const fields = line.split(/\s+/); // thank you computer graphics x3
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


//Builds the map from a file. 
function graphLoadMapFromFile(graph, filePath) {
  let text;
  try {
    text = require('fs').readFileSync(filePath, 'utf8');
  } catch (err) {
    return failure(GraphErrorCode.FILE_ERROR, 'Cannot read map file "' + filePath + '": ' + err.message);
  }
  return graphLoadMapFromText(graph, text);
}



/**  Globals
 In Node things declared in a file are private unless listed here, which makes it visible to every other file after `require('./Graph.js')`. 
*/

// campus map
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


// making publicNames global
Object.assign(globalThis, publicNames);
module.exports = publicNames;



/** Standalone Runner

  Only runs when this file is started directly
  Ex:
     node src/Graph.js data/sample-map.txt A D
     -> A -> B -> C -> D (cost 7)
 */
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
