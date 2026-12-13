const Graph = require('./structures/graph');
const PackageBST = require('./structures/packageBST');
const VehicleList = require('./structures/vehicleList');
const RoutineQueue = require('./structures/routineQueue');
const EmergencyHeap = require('./structures/emergencyHeap');
const AuditLog = require('./structures/auditLog');

class Dispatcher {
    constructor() {
        this.graph = new Graph();
        this.packages = new PackageBST();
        this.vehicles = new VehicleList();
        this.routineQueue = new RoutineQueue();
        this.emergencyHeap = new EmergencyHeap();
        this.auditLog = new AuditLog();
        this.requestSequence = 1;
        // Track all requests to check statuses easily
        this.requests = new Map(); 
    }

    log(msg) {
        this.auditLog.log(msg);
    }

    // --- Setup commands ---
    addEdge(u, v, weight) {
        this.graph.addEdge(u, v, weight);
        this.log(`Added edge ${u}-${v} (weight ${weight})`);
    }

    addVehicle(id, startVertex, capabilities) {
        this.graph.addVertex(startVertex);
        this.vehicles.add({ id, currentVertex: startVertex, capabilities, state: 'available' });
        this.log(`Added vehicle ${id} at ${startVertex}`);
    }

    addPackage(id, destination) {
        this.packages.insert({ id, destination });
        this.log(`Added package ${id} dest ${destination}`);
    }

    addRoutineRequest(id, packageId) {
        if (this.requests.has(id)) throw new Error(`Request ID '${id}' already exists.`);
        const pkg = this.packages.find(packageId);
        if (!pkg) throw new Error(`Package '${packageId}' not found.`);

        const req = { id, type: 'routine', packageId, destination: pkg.destination, state: 'pending', sequence: this.requestSequence++ };
        this.routineQueue.enqueue(req);
        this.requests.set(id, req);
        this.log(`Added routine request ${id} (pkg ${packageId})`);
    }

    addEmergencyRequest(id, destination, urgency) {
        if (this.requests.has(id)) throw new Error(`Request ID '${id}' already exists.`);
        if (urgency < 1 || urgency > 5) throw new Error(`Urgency must be 1-5.`);

        const req = { id, type: 'emergency', destination, urgency, state: 'pending', sequence: this.requestSequence++ };
        this.emergencyHeap.insert(req);
        this.requests.set(id, req);
        this.log(`Added emergency request ${id} (dest ${destination}, urgency ${urgency})`);
    }

    // --- The Core Logic ---
    dispatch() {
        // 1. Try Emergency
        const emergency = this.emergencyHeap.peek();
        if (emergency) {
            const assignment = this.findBestVehicle(emergency);
            if (assignment) {
                this.emergencyHeap.pop();
                this.assignTask(emergency, assignment.vehicle, assignment.route);
                return;
            }
        }

        // 2. Try Routine
        const routine = this.routineQueue.peek();
        if (routine) {
            const assignment = this.findBestVehicle(routine);
            if (assignment) {
                this.routineQueue.dequeue();
                this.assignTask(routine, assignment.vehicle, assignment.route);
                return;
            }
        }

        this.log("DISPATCH: No assignment possible.");
        console.log("No assignment possible.");
    }

    findBestVehicle(request) {
        let bestVehicle = null;
        let bestRoute = null;
        let bestCost = Infinity;

        const available = this.vehicles.getAll().filter(v => 
            v.state === 'available' &&
            v.capabilities.includes(request.type)
        );

        for (const v of available) {
            const route = this.graph.shortestPath(v.currentVertex, request.destination);
            if (route) {
                if (route.cost < bestCost) {
                    bestCost = route.cost;
                    bestVehicle = v;
                    bestRoute = route;
                } else if (route.cost === bestCost && v.id < bestVehicle.id) {
                    bestVehicle = v;
                    bestRoute = route;
                }
            }
        }

        return bestVehicle ? { vehicle: bestVehicle, route: bestRoute } : null;
    }

    assignTask(request, vehicle, route) {
        request.state = 'assigned';
        vehicle.state = 'busy';
        vehicle.currentRequest = request.id;
        this.log(`DISPATCH: Assigned ${request.id} to ${vehicle.id}. Route: ${route.path.join('->')}, Cost: ${route.cost}`);
        console.log(`Assigned ${request.id} to ${vehicle.id}`);
    }

    complete(requestId) {
        const req = this.requests.get(requestId);
        if (!req) throw new Error(`Request '${requestId}' not found.`);
        if (req.state !== 'assigned') throw new Error(`Cannot complete request '${requestId}': it is ${req.state}.`);

        // Find vehicle
        const vehicle = this.vehicles.getAll().find(v => v.currentRequest === requestId);
        if (!vehicle) throw new Error(`No vehicle assigned to ${requestId}.`);

        req.state = 'completed';
        vehicle.state = 'available';
        vehicle.currentVertex = req.destination;
        vehicle.currentRequest = null;

        this.log(`COMPLETE: ${requestId} completed by ${vehicle.id}. Vehicle is now at ${vehicle.currentVertex}.`);
        console.log(`Completed ${requestId}`);
    }

    cancel(requestId) {
        const req = this.requests.get(requestId);
        if (!req) throw new Error(`Request '${requestId}' not found.`);
        if (req.state !== 'pending') throw new Error(`Cannot cancel request '${requestId}': it is ${req.state}.`);

        if (req.type === 'routine') {
            this.routineQueue.remove(requestId);
        } else {
            this.emergencyHeap.remove(requestId);
        }

        req.state = 'cancelled';
        this.log(`CANCEL: ${requestId} cancelled.`);
        console.log(`Cancelled ${requestId}`);
    }
}

module.exports = Dispatcher;