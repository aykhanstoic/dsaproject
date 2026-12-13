class VehicleList {
  constructor() {
    this.head = null;
    this.tail = null;
    this.count = 0;
  }

  isEmpty() {
    return this.count === 0;
  }

  size() {
    return this.count;
  }

  contains(id) {
    return this.find(id) !== null;
  }

  isValidState(state) {
    return state === "available" || state === "busy";
  }

  add(vehicle) {
    if (vehicle.id === undefined || vehicle.id === "") {
      return "Vehicle needs an id";
    }
    if (this.contains(vehicle.id)) {
      return "Duplicate vehicle id: " + vehicle.id;
    }
    if (vehicle.state === undefined) {
      vehicle.state = "available";
    }
    if (!this.isValidState(vehicle.state)) {
      return "Vehicle state must be available or busy";
    }
    let node = { vehicle: vehicle, next: null };
    if (this.head === null) {
      this.head = node;
      this.tail = node;
    } else {
      this.tail.next = node;
      this.tail = node;
    }
    this.count = this.count + 1;
    return "OK";
  }

  find(id) {
    let current = this.head;
    while (current !== null) {
      if (current.vehicle.id === id) {
        return current.vehicle;
      }
      current = current.next;
    }
    return null;
  }

  setState(id, state) {
    let vehicle = this.find(id);
    if (vehicle === null) {
      return "Unknown vehicle id: " + id;
    }
    if (!this.isValidState(state)) {
      return "Vehicle state must be available or busy";
    }
    vehicle.state = state;
    return "OK";
  }

  setLocation(id, vertex) {
    let vehicle = this.find(id);
    if (vehicle === null) {
      return "Unknown vehicle id: " + id;
    }
    vehicle.location = vertex;
    return "OK";
  }

  remove(id) {
    let previous = null;
    let current = this.head;
    while (current !== null) {
      if (current.vehicle.id === id) {
        if (previous === null) {
          this.head = current.next;
        } else {
          previous.next = current.next;
        }
        if (current === this.tail) {
          this.tail = previous;
        }
        this.count = this.count - 1;
        return current.vehicle;
      }
      previous = current;
      current = current.next;
    }
    return null;
  }

  toArray() {
    let result = [];
    let current = this.head;
    while (current !== null) {
      result.push(current.vehicle);
      current = current.next;
    }
    return result;
  }
}

module.exports = VehicleList;
