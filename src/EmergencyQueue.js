class EmergencyQueue {
  constructor() {
    this.items = [];
  }

  isEmpty() {
    return this.items.length === 0;
  }

  size() {
    return this.items.length;
  }

  
  indexOf(id) {
    for (let i = 0; i < this.items.length; i++) {
      if (this.items[i].id === id) {
        return i;
      }
    }
    return -1;
  }

  contains(id) {
    return this.indexOf(id) !== -1;
  }

  
  isHigher(a, b) {
    if (a.urgency !== b.urgency) {
      return a.urgency > b.urgency;
    }
    return a.arrivalSeq < b.arrivalSeq;
  }

  swap(i, j) {
    let temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }

  
  siftUp(index) {
    while (index > 0) {
      let parent = Math.floor((index - 1) / 2);
      if (this.isHigher(this.items[index], this.items[parent])) {
        this.swap(index, parent);
        index = parent;
      } else {
        break;
      }
    }
  }

  
  siftDown(index) {
    let moving = true;
    while (moving) {
      let left = 2 * index + 1;
      let right = 2 * index + 2;
      let best = index;
      if (left < this.items.length && this.isHigher(this.items[left], this.items[best])) {
        best = left;
      }
      if (right < this.items.length && this.isHigher(this.items[right], this.items[best])) {
        best = right;
      }
      if (best === index) {
        moving = false;
      } else {
        this.swap(index, best);
        index = best;
      }
    }
  }

  
  enqueue(request) {
    if (request.id === undefined || request.id === "") {
      return "Request needs an id";
    }
    if (this.contains(request.id)) {
      return "Duplicate request id: " + request.id;
    }
    if (typeof request.urgency !== "number" || request.urgency < 1 ||
        request.urgency > 5 || request.urgency % 1 !== 0) {
      return "Urgency must be a whole number from 1 to 5";
    }
    if (typeof request.arrivalSeq !== "number") {
      return "Arrival sequence must be a number";
    }
    this.items.push(request);
    this.siftUp(this.items.length - 1);
    return "OK";
  }

  
  peek() {
    if (this.items.length === 0) {
      return null;
    }
    return this.items[0];
  }

  dequeue() {
    if (this.items.length === 0) {
      return null;
    }
    return this.remove(this.items[0].id);
  }

  
  remove(id) {
    let index = this.indexOf(id);
    if (index === -1) {
      return null;
    }
    let removed = this.items[index];
    let last = this.items.pop();
    if (index < this.items.length) {
      
      this.items[index] = last;
      this.siftUp(index);
      this.siftDown(index);
    }
    return removed;
  }

 
  toArray() {
    let copy = new EmergencyQueue();
    for (let i = 0; i < this.items.length; i++) {
      copy.items.push(this.items[i]);
    }
    let result = [];
    while (!copy.isEmpty()) {
      result.push(copy.dequeue());
    }
    return result;
  }
}

module.exports = EmergencyQueue;