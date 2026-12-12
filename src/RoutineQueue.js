class RoutineQueue {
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
    let current = this.head;
    while (current !== null) {
      if (current.request.id === id) {
        return true;
      }
      current = current.next;
    }
    return false;
  }

  
  enqueue(request) {
    if (request.id === undefined || request.id === "") {
      return "Request needs an id";
    }
    if (this.contains(request.id)) {
      return "Duplicate request id: " + request.id;
    }
    let node = { request: request, next: null };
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

  
  peek() {
    if (this.head === null) {
      return null;
    }
    return this.head.request;
  }

  
  dequeue() {
    if (this.head === null) {
      return null;
    }
    return this.remove(this.head.request.id);
  }

  
  remove(id) {
    let previous = null;
    let current = this.head;
    while (current !== null) {
      if (current.request.id === id) {
        if (previous === null) {
          this.head = current.next;
        } else {
          previous.next = current.next;
        }
        if (current === this.tail) {
          this.tail = previous;
        }
        this.count = this.count - 1;
        return current.request;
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
      result.push(current.request);
      current = current.next;
    }
    return result;
  }
}

module.exports = RoutineQueue;