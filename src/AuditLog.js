class AuditLog {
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

  append(description) {
    if (typeof description !== "string" || description === "") {
      return "Description cannot be empty";
    }
    this.count = this.count + 1;
    let entry = { number: this.count, description: description };
    let node = { entry: entry, prev: this.tail, next: null };
    if (this.head === null) {
      this.head = node;
    } else {
      this.tail.next = node;
    }
    this.tail = node;
    return "OK";
  }

  last() {
    if (this.tail === null) {
      return null;
    }
    return this.tail.entry;
  }

  toArray() {
    let result = [];
    let current = this.head;
    while (current !== null) {
      result.push(current.entry);
      current = current.next;
    }
    return result;
  }

  toArrayBackward() {
    let result = [];
    let current = this.tail;
    while (current !== null) {
      result.push(current.entry);
      current = current.prev;
    }
    return result;
  }

  toLines() {
    let result = [];
    let current = this.head;
    while (current !== null) {
      result.push(current.entry.number + ": " + current.entry.description);
      current = current.next;
    }
    return result;
  }
}

module.exports = AuditLog;
