'use strict';
/*
 * Tests for Part A (src/Graph.js).   Run with:   node tests/GraphTest.js
 *
 * Uses only Node's built-in `assert`. Each test prints PASS or FAIL; the
 * process exits with code 1 if anything failed.
 *
 * Graph.js is loaded exactly the way teammates will use it: required once,
 * then called through the global functions, passing the shared `campusMap`.
 */

var assert = require('assert');
var path = require('path');
require('../src/Graph.js');

var passed = 0;
var failed = 0;

/** Runs one named test on a clean shared map. */
function test(name, body) {
  graphReset(campusMap);
  try {
    body();
    passed++;
    console.log('PASS  ' + name);
  } catch (err) {
    failed++;
    console.log('FAIL  ' + name + '\n      ' + err.message);
  }
}

/** Builds the reference-scenario map from Section 4 of the brief. */
function buildReferenceMap() {
  graphAddRoad(campusMap, 'A', 'B', 2);
  graphAddRoad(campusMap, 'B', 'C', 3);
  graphAddRoad(campusMap, 'A', 'C', 8);
  graphAddRoad(campusMap, 'C', 'D', 2);
  graphAddRoad(campusMap, 'B', 'D', 7);
}

// ---------------------------------------------------------------- routing ---

test('reference scenario: A to D is A-B-C-D with cost 7', function () {
  buildReferenceMap();
  var r = graphShortestRoute(campusMap, 'A', 'D');
  assert.ok(r instanceof Result);
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.errorCode, null);
  assert.strictEqual(r.errorString, null);
  assert.deepStrictEqual(r.data.path, ['A', 'B', 'C', 'D']);
  assert.strictEqual(r.data.cost, 7);
});

test('reference scenario: D to C (vehicle position after COMPLETE E1) costs 2', function () {
  buildReferenceMap();
  var r = graphShortestRoute(campusMap, 'D', 'C');
  assert.deepStrictEqual(r.data.path, ['D', 'C']);
  assert.strictEqual(r.data.cost, 2);
});

test('roads are two-way: D to A is the reverse route, same cost', function () {
  buildReferenceMap();
  var r = graphShortestRoute(campusMap, 'D', 'A');
  assert.deepStrictEqual(r.data.path, ['D', 'C', 'B', 'A']);
  assert.strictEqual(r.data.cost, 7);
});

test('indirect route beats a more expensive direct road', function () {
  buildReferenceMap();
  var r = graphShortestRoute(campusMap, 'A', 'C'); // direct road is 8, via B is 5
  assert.deepStrictEqual(r.data.path, ['A', 'B', 'C']);
  assert.strictEqual(r.data.cost, 5);
});

test('route from a vertex to itself is just that vertex, cost 0', function () {
  buildReferenceMap();
  var r = graphShortestRoute(campusMap, 'B', 'B');
  assert.deepStrictEqual(r.data.path, ['B']);
  assert.strictEqual(r.data.cost, 0);
});

test('zero travel time is allowed and used', function () {
  graphAddRoad(campusMap, 'A', 'B', 0);
  graphAddRoad(campusMap, 'B', 'C', 0);
  graphAddRoad(campusMap, 'A', 'C', 1);
  var r = graphShortestRoute(campusMap, 'A', 'C');
  assert.deepStrictEqual(r.data.path, ['A', 'B', 'C']);
  assert.strictEqual(r.data.cost, 0);
});

test('equal-cost routes: result is deterministic (first one found is kept)', function () {
  graphAddRoad(campusMap, 'S', 'X', 1);
  graphAddRoad(campusMap, 'S', 'Y', 1);
  graphAddRoad(campusMap, 'X', 'T', 1);
  graphAddRoad(campusMap, 'Y', 'T', 1);
  var first = graphShortestRoute(campusMap, 'S', 'T');
  assert.deepStrictEqual(first.data.path, ['S', 'X', 'T']);
  assert.strictEqual(first.data.cost, 2);
  for (var i = 0; i < 5; i++) {
    assert.deepStrictEqual(graphShortestRoute(campusMap, 'S', 'T'), first);
  }
});

test('formatRoute gives one printable line', function () {
  buildReferenceMap();
  assert.strictEqual(graphFormatRoute(campusMap, 'A', 'D'), 'A -> B -> C -> D (cost 7)');
});

// ------------------------------------------------------------ unreachable ---

test('unreachable: isolated vertex', function () {
  buildReferenceMap();
  graphAddVertex(campusMap, 'E');
  var r = graphShortestRoute(campusMap, 'A', 'E');
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.errorCode, GraphErrorCode.UNREACHABLE);
  assert.ok(/^unreachable/.test(graphFormatRoute(campusMap, 'A', 'E')));
});

test('unreachable: two separate road networks', function () {
  graphAddRoad(campusMap, 'A', 'B', 1);
  graphAddRoad(campusMap, 'X', 'Y', 1);
  assert.strictEqual(graphShortestRoute(campusMap, 'A', 'Y').errorCode, GraphErrorCode.UNREACHABLE);
  assert.strictEqual(graphShortestRoute(campusMap, 'Y', 'A').errorCode, GraphErrorCode.UNREACHABLE);
});

test('unknown vertex is reported differently from unreachable', function () {
  buildReferenceMap();
  assert.strictEqual(graphShortestRoute(campusMap, 'A', 'Q').errorCode, GraphErrorCode.UNKNOWN_VERTEX);
  assert.strictEqual(graphShortestRoute(campusMap, 'Q', 'A').errorCode, GraphErrorCode.UNKNOWN_VERTEX);
});

test('empty map: route and inspection do not crash', function () {
  assert.strictEqual(graphShortestRoute(campusMap, 'A', 'B').errorCode, GraphErrorCode.UNKNOWN_VERTEX);
  assert.deepStrictEqual(graphGetVertices(campusMap), []);
  assert.strictEqual(graphDescribe(campusMap), '(empty map)');
});

// ------------------------------------------------------- input validation ---

test('negative weight is rejected and changes nothing', function () {
  var r = graphAddRoad(campusMap, 'A', 'B', -1);
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.errorCode, GraphErrorCode.NEGATIVE_WEIGHT);
  assert.deepStrictEqual(graphGetVertices(campusMap), []); // A and B were NOT created
  assert.strictEqual(graphAddRoad(campusMap, 'A', 'B', '-5').errorCode, GraphErrorCode.NEGATIVE_WEIGHT);
});

test('non-integer weights are rejected', function () {
  var bad = [1.5, '2.5', 'abc', '', null, undefined, NaN, Infinity, {}];
  for (var i = 0; i < bad.length; i++) {
    assert.strictEqual(graphAddRoad(campusMap, 'A', 'B', bad[i]).errorCode, GraphErrorCode.INVALID_WEIGHT);
  }
  assert.deepStrictEqual(graphGetVertices(campusMap), []);
});

test('weight given as a numeric string is accepted', function () {
  assert.strictEqual(graphAddRoad(campusMap, 'A', 'B', '4').ok, true);
  assert.strictEqual(graphShortestRoute(campusMap, 'A', 'B').data.cost, 4);
});

test('duplicate vertex is rejected', function () {
  assert.strictEqual(graphAddVertex(campusMap, 'A').ok, true);
  assert.strictEqual(graphAddVertex(campusMap, 'A').errorCode, GraphErrorCode.DUPLICATE_VERTEX);
  assert.deepStrictEqual(graphGetVertices(campusMap), ['A']);
});

test('duplicate road is rejected in either direction, original is kept', function () {
  graphAddRoad(campusMap, 'A', 'B', 2);
  assert.strictEqual(graphAddRoad(campusMap, 'A', 'B', 9).errorCode, GraphErrorCode.DUPLICATE_ROAD);
  assert.strictEqual(graphAddRoad(campusMap, 'B', 'A', 9).errorCode, GraphErrorCode.DUPLICATE_ROAD);
  assert.strictEqual(graphShortestRoute(campusMap, 'A', 'B').data.cost, 2);
});

test('self-loop and invalid ids are rejected', function () {
  assert.strictEqual(graphAddRoad(campusMap, 'A', 'A', 1).errorCode, GraphErrorCode.SELF_LOOP);
  assert.strictEqual(graphAddVertex(campusMap, '').errorCode, GraphErrorCode.INVALID_ID);
  assert.strictEqual(graphAddVertex(campusMap, 'two words').errorCode, GraphErrorCode.INVALID_ID);
  assert.strictEqual(graphAddVertex(campusMap, 42).errorCode, GraphErrorCode.INVALID_ID);
  assert.strictEqual(graphAddRoad(campusMap, 'A', null, 1).errorCode, GraphErrorCode.INVALID_ID);
});

test('ids are case-sensitive, and odd ids like "__proto__" are safe', function () {
  graphAddVertex(campusMap, 'a');
  assert.strictEqual(graphHasVertex(campusMap, 'A'), false);
  assert.strictEqual(graphHasVertex(campusMap, '__proto__'), false);
  assert.strictEqual(graphHasVertex(campusMap, 'toString'), false);
  assert.strictEqual(graphAddRoad(campusMap, '__proto__', 'a', 3).ok, true);
  assert.strictEqual(graphShortestRoute(campusMap, 'a', '__proto__').data.cost, 3);
});

// -------------------------------------------------------------- adjacency ---

test('adjacency list keeps roads in insertion order, both directions', function () {
  buildReferenceMap();
  assert.deepStrictEqual(graphGetVertices(campusMap), ['A', 'B', 'C', 'D']);
  assert.deepStrictEqual(graphGetNeighbors(campusMap, 'B').data.neighbors, [
    { id: 'A', time: 2 }, { id: 'C', time: 3 }, { id: 'D', time: 7 }
  ]);
  assert.strictEqual(graphGetNeighbors(campusMap, 'Q').errorCode, GraphErrorCode.UNKNOWN_VERTEX);
  assert.strictEqual(graphDescribe(campusMap),
    'A: B(2), C(8)\nB: A(2), C(3), D(7)\nC: B(3), A(8), D(2)\nD: C(2), B(7)');
});

// ------------------------------------------------------------ map loading ---

test('load map from text: comments, blank lines, keyword case', function () {
  var r = graphLoadMapFromText(campusMap, 
    '# campus\n\nroad A B 2\nROAD B C 3   # inline comment\r\nVertex E\n');
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.data.roadsAdded, 2);
  assert.strictEqual(r.data.verticesAdded, 1);
  assert.deepStrictEqual(graphGetVertices(campusMap), ['A', 'B', 'C', 'E']);
  assert.strictEqual(graphShortestRoute(campusMap, 'A', 'C').data.cost, 5);
});

test('load map: bad lines are reported with line numbers, good lines still load', function () {
  var r = graphLoadMapFromText(campusMap, [
    'ROAD A B 2',      // 1 ok
    'ROAD B C -3',     // 2 negative
    'ROAD B C',        // 3 malformed
    'ROAD A B 5',      // 4 duplicate road
    'ROAD C D x',      // 5 not a number
    'VERTEX A',        // 6 duplicate vertex
    'VERTEX',          // 7 malformed
    'ROAD B D 4'       // 8 ok
  ].join('\n'));
  assert.strictEqual(r.ok, true); // the load itself ran; bad lines are in data.errors
  assert.strictEqual(r.data.roadsAdded, 2);
  assert.deepStrictEqual(
    r.data.errors.map(function (e) { return [e.line, e.errorCode]; }),
    [[2, GraphErrorCode.NEGATIVE_WEIGHT], [3, GraphErrorCode.MALFORMED_LINE],
     [4, GraphErrorCode.DUPLICATE_ROAD], [5, GraphErrorCode.INVALID_WEIGHT],
     [6, GraphErrorCode.DUPLICATE_VERTEX], [7, GraphErrorCode.MALFORMED_LINE]]);
  assert.ok(/^Line 2: /.test(r.data.errors[0].errorString));
  assert.strictEqual(graphShortestRoute(campusMap, 'A', 'D').data.cost, 6);
});

test('load map: lines for other parts (e.g. VEHICLE) are skipped, not errors', function () {
  var r = graphLoadMapFromText(campusMap, 'ROAD A B 2\nVEHICLE V1 A both\n');
  assert.strictEqual(r.ok, true);
  assert.deepStrictEqual(r.data.skipped, [{ line: 2, text: 'VEHICLE V1 A both' }]);
});

test('load map: non-string input and missing file fail without crashing', function () {
  assert.strictEqual(graphLoadMapFromText(campusMap, null).errorCode, GraphErrorCode.INVALID_INPUT);
  var r = graphLoadMapFromFile(campusMap, path.join(__dirname, 'no-such-file.txt'));
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.errorCode, GraphErrorCode.FILE_ERROR);
  assert.strictEqual(r.data, null);
});

test('load map from file: sample-map.txt gives the reference answer', function () {
  var r = graphLoadMapFromFile(campusMap, path.join(__dirname, '..', 'data', 'sample-map.txt'));
  assert.strictEqual(r.ok, true);
  assert.strictEqual(graphFormatRoute(campusMap, 'A', 'D'), 'A -> B -> C -> D (cost 7)');
  assert.strictEqual(graphShortestRoute(campusMap, 'A', 'E').errorCode, GraphErrorCode.UNREACHABLE);
});

// ------------------------------------------------------------ cross-check ---

test('Dijkstra agrees with brute force (Floyd-Warshall) on 200 random maps', function () {
  // Small fixed-seed generator so the "random" maps are the same every run.
  var seed = 12345;
  function rand(n) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed % n;
  }

  for (var round = 0; round < 200; round++) {
    var g = new CampusGraph(); // independent map, not the shared one
    var n = 2 + rand(7);
    var best = [];
    var i, j, k;
    for (i = 0; i < n; i++) {
      graphAddVertex(g, 'v' + i);
      best.push([]);
      for (j = 0; j < n; j++) best[i].push(i === j ? 0 : Infinity);
    }
    for (i = 0; i < n; i++) {
      for (j = i + 1; j < n; j++) {
        if (rand(3) === 0) {
          var w = rand(10);
          graphAddRoad(g, 'v' + i, 'v' + j, w);
          best[i][j] = w;
          best[j][i] = w;
        }
      }
    }
    for (k = 0; k < n; k++)
      for (i = 0; i < n; i++)
        for (j = 0; j < n; j++)
          if (best[i][k] + best[k][j] < best[i][j]) best[i][j] = best[i][k] + best[k][j];

    for (i = 0; i < n; i++) {
      for (j = 0; j < n; j++) {
        var r = graphShortestRoute(g, 'v' + i, 'v' + j);
        if (best[i][j] === Infinity) {
          assert.strictEqual(r.errorCode, GraphErrorCode.UNREACHABLE);
          continue;
        }
        assert.strictEqual(r.data.cost, best[i][j]);
        // The returned path must be real: right ends, and its roads add up to cost.
        assert.strictEqual(r.data.path[0], 'v' + i);
        assert.strictEqual(r.data.path[r.data.path.length - 1], 'v' + j);
        var total = 0;
        for (k = 0; k + 1 < r.data.path.length; k++) {
          var hop = graphGetNeighbors(g, r.data.path[k]).data.neighbors.filter(function (nb) {
            return nb.id === r.data.path[k + 1];
          });
          assert.strictEqual(hop.length, 1);
          total += hop[0].time;
        }
        assert.strictEqual(total, r.data.cost);
      }
    }
  }
});

// ---------------------------------------------------------------- summary ---

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed > 0) process.exit(1);
