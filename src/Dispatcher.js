const PackageTree = require('./AvlPackageTree');
const VehicleList = require('./VehicleList');
const RoutineQueue = require('./RoutineQueue');
const EmergencyQueue = require('./EmergencyQueue');
const AuditLog = require('./AuditLog');
const graphModule = require('./Graph');
const { campusMap, graphAddRoad, graphShortestRoute, graphAddVertex } = graphModule;

class Dispatcher {
    constructor() {
        this.packages = new PackageTree();
        this.vehicles = new VehicleList();
        this.routineQueue = new RoutineQueue();
        this.emergencyQueue = new EmergencyQueue();
        this.auditLog = new AuditLog();
        this.requests = new Map();
        this.requestSequence = 1;
    }

    log(description) { this.auditLog.append(description); }

    addRoad(a, b, time) {
        const result = graphAddRoad(campusMap, a, b, time);
        if (result.ok) { this.log(`Added road ${a}-${b} (${time})`); return "OK"; }
        this.log(`ERROR: ${result.errorString}`);
        return result.errorString;
    }

    addVertex(id) {
        const result = graphAddVertex(campusMap, id);
        if (result.ok) { this.log(`Added vertex ${id}`); return "OK"; }
        this.log(`ERROR: ${result.errorString}`);
        return result.errorString;
    }

    addPackage(id, destination) {
        const result = this.packages.insert({ id, destination });
        if (result === "OK") { this.log(`Added package ${id} to ${destination}`); }
        else { this.log(`ERROR: ${result}`); }
        return result;
    }

    addVehicle(id, location, canRoutine, canEmergency) {
        const result = this.vehicles.add({ id, location, canRoutine, canEmergency });
        if (result === "OK") { this.log(`Added vehicle ${id} at ${location}`); }
        else { this.log(`ERROR: ${result}`); }
        return result;
    }

    addRoutineRequest(id, packageId) {
        if (this.requests.has(id)) return `Duplicate request id: ${id}`;
        const pkg = this.packages.find(packageId);
        if (pkg === null) return `Unknown package id: ${packageId}`;
        const request = { id, type: 'routine', packageId, destination: pkg.destination, arrivalSeq: this.requestSequence++, state: 'pending' };
        const result = this.routineQueue.enqueue(request);
        if (result === "OK") { this.requests.set(id, request); this.log(`Added routine request ${id}`); }
        else { this.log(`ERROR: ${result}`); }
        return result;
    }

    addEmergencyRequest(id, destination, urgency) {
        if (this.requests.has(id)) return `Duplicate request id: ${id}`;
        const request = { id, type: 'emergency', destination, urgency, arrivalSeq: this.requestSequence++, state: 'pending' };
        const result = this.emergencyQueue.enqueue(request);
        if (result === "OK") { this.requests.set(id, request); this.log(`Added emergency request ${id} (urgency ${urgency})`); }
        else { this.log(`ERROR: ${result}`); }
        return result;
    }

    dispatch() {
        const emergencies = this.emergencyQueue.toArray();
        for (let i = 0; i < emergencies.length; i++) {
            const req = emergencies[i];
            const assignment = this.findBestVehicle(req);
            if (assignment) {
                this.emergencyQueue.remove(req.id);
                this.assignTask(req, assignment.vehicle, assignment.route);
                return "OK";
            }
        }
        const routines = this.routineQueue.toArray();
        for (let i = 0; i < routines.length; i++) {
            const req = routines[i];
            const assignment = this.findBestVehicle(req);
            if (assignment) {
                this.routineQueue.remove(req.id);
                this.assignTask(req, assignment.vehicle, assignment.route);
                return "OK";
            }
        }
        this.log("DISPATCH: No assignment possible.");
        return "No assignment possible.";
    }

    findBestVehicle(request) {
        let bestVehicle = null, bestRoute = null, bestCost = Infinity;
        const allVehicles = this.vehicles.toArray();
        for (let i = 0; i < allVehicles.length; i++) {
            const v = allVehicles[i];
            if (v.state !== 'available') continue;
            if (request.type === 'routine' && !v.canRoutine) continue;
            if (request.type === 'emergency' && !v.canEmergency) continue;
            const routeResult = graphShortestRoute(campusMap, v.location, request.destination);
            if (routeResult.ok) {
                const cost = routeResult.data.cost;
                if (cost < bestCost) { bestCost = cost; bestVehicle = v; bestRoute = routeResult.data.path; }
                else if (cost === bestCost && v.id < bestVehicle.id) { bestVehicle = v; bestRoute = routeResult.data.path; }
            }
        }
        if (bestVehicle !== null) return { vehicle: bestVehicle, route: bestRoute, cost: bestCost };
        return null;
    }

    assignTask(request, vehicle, route) {
        request.state = 'assigned';
        this.vehicles.setState(vehicle.id, 'busy');
        this.log(`DISPATCH: Assigned ${request.id} to ${vehicle.id}. Route: ${route.join('->')}`);
    }

    complete(requestId) {
        const req = this.requests.get(requestId);
        if (!req) { const msg = `Unknown request id: ${requestId}`; this.log(`ERROR: ${msg}`); return msg; }
        if (req.state !== 'assigned') { const msg = `Cannot complete request '${requestId}': it is ${req.state}.`; this.log(`ERROR: ${msg}`); return msg; }
        const allVehicles = this.vehicles.toArray();
        let assignedVehicle = null;
        for (let i = 0; i < allVehicles.length; i++) {
            if (allVehicles[i].state === 'busy') { assignedVehicle = allVehicles[i]; break; }
        }
        if (!assignedVehicle) { const msg = `No vehicle found for request ${requestId}`; this.log(`ERROR: ${msg}`); return msg; }
        req.state = 'completed';
        this.vehicles.setState(assignedVehicle.id, 'available');
        this.vehicles.setLocation(assignedVehicle.id, req.destination);
        this.log(`COMPLETE: ${requestId} completed by ${assignedVehicle.id}. Vehicle is now at ${req.destination}.`);
        return "OK";
    }

    cancel(requestId) {
        const req = this.requests.get(requestId);
        if (!req) { const msg = `Unknown request id: ${requestId}`; this.log(`ERROR: ${msg}`); return msg; }
        if (req.state !== 'pending') { const msg = `Cannot cancel request '${requestId}': it is ${req.state}.`; this.log(`ERROR: ${msg}`); return msg; }
        if (req.type === 'routine') this.routineQueue.remove(requestId);
        else this.emergencyQueue.remove(requestId);
        req.state = 'cancelled';
        this.log(`CANCEL: ${requestId} cancelled.`);
        return "OK";
    }
}

module.exports = Dispatcher;
