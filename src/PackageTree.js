class PackageTree {
  constructor() {
    this.root = null;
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

  insert(pack) {
    if (pack.id === undefined || pack.id === "") {
      return "Package needs an id";
    }
    let node = { pack: pack, left: null, right: null };
    if (this.root === null) {
      this.root = node;
      this.count = this.count + 1;
      return "OK";
    }
    let current = this.root;
    while (true) {
      if (pack.id === current.pack.id) {
        return "Duplicate package id: " + pack.id;
      }
      if (pack.id < current.pack.id) {
        if (current.left === null) {
          current.left = node;
          break;
        }
        current = current.left;
      } else {
        if (current.right === null) {
          current.right = node;
          break;
        }
        current = current.right;
      }
    }
    this.count = this.count + 1;
    return "OK";
  }

  find(id) {
    let current = this.root;
    while (current !== null) {
      if (id === current.pack.id) {
        return current.pack;
      }
      if (id < current.pack.id) {
        current = current.left;
      } else {
        current = current.right;
      }
    }
    return null;
  }

  delete(id, isInUse) {
    let pack = this.find(id);
    if (pack === null) {
      return null;
    }
    if (isInUse !== undefined && isInUse(id)) {
      return "Package " + id + " is used by a pending or assigned request";
    }
    this.root = this.deleteNode(this.root, id);
    this.count = this.count - 1;
    return pack;
  }

  deleteNode(node, id) {
    if (node === null) {
      return null;
    }
    if (id < node.pack.id) {
      node.left = this.deleteNode(node.left, id);
      return node;
    }
    if (id > node.pack.id) {
      node.right = this.deleteNode(node.right, id);
      return node;
    }
    if (node.left === null && node.right === null) {
      return null;
    }
    if (node.left === null) {
      return node.right;
    }
    if (node.right === null) {
      return node.left;
    }
    let successor = node.right;
    while (successor.left !== null) {
      successor = successor.left;
    }
    node.pack = successor.pack;
    node.right = this.deleteNode(node.right, successor.pack.id);
    return node;
  }

  toArray() {
    let result = [];
    this.walk(this.root, result);
    return result;
  }

  walk(node, result) {
    if (node === null) {
      return;
    }
    this.walk(node.left, result);
    result.push(node.pack);
    this.walk(node.right, result);
  }
}

module.exports = PackageTree;
