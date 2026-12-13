class AvlPackageTree {
  constructor() {
    this.root = null;
    this.count = 0;
    this.rotations = [];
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

  heightOf(node) {
    if (node === null) {
      return 0;
    }
    return node.height;
  }

  updateHeight(node) {
    let left = this.heightOf(node.left);
    let right = this.heightOf(node.right);
    if (left > right) {
      node.height = left + 1;
    } else {
      node.height = right + 1;
    }
  }

  balanceOf(node) {
    if (node === null) {
      return 0;
    }
    return this.heightOf(node.left) - this.heightOf(node.right);
  }

  rotateRight(node) {
    let child = node.left;
    node.left = child.right;
    child.right = node;
    this.updateHeight(node);
    this.updateHeight(child);
    return child;
  }

  rotateLeft(node) {
    let child = node.right;
    node.right = child.left;
    child.left = node;
    this.updateHeight(node);
    this.updateHeight(child);
    return child;
  }

  rebalance(node) {
    this.updateHeight(node);
    let balance = this.balanceOf(node);
    if (balance > 1) {
      if (this.balanceOf(node.left) < 0) {
        this.rotations.push("left-right at " + node.pack.id);
        node.left = this.rotateLeft(node.left);
      } else {
        this.rotations.push("right at " + node.pack.id);
      }
      return this.rotateRight(node);
    }
    if (balance < -1) {
      if (this.balanceOf(node.right) > 0) {
        this.rotations.push("right-left at " + node.pack.id);
        node.right = this.rotateRight(node.right);
      } else {
        this.rotations.push("left at " + node.pack.id);
      }
      return this.rotateLeft(node);
    }
    return node;
  }

  insert(pack) {
    if (pack.id === undefined || pack.id === "") {
      return "Package needs an id";
    }
    if (this.contains(pack.id)) {
      return "Duplicate package id: " + pack.id;
    }
    this.root = this.insertNode(this.root, pack);
    this.count = this.count + 1;
    return "OK";
  }

  insertNode(node, pack) {
    if (node === null) {
      return { pack: pack, left: null, right: null, height: 1 };
    }
    if (pack.id < node.pack.id) {
      node.left = this.insertNode(node.left, pack);
    } else {
      node.right = this.insertNode(node.right, pack);
    }
    return this.rebalance(node);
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
    } else if (id > node.pack.id) {
      node.right = this.deleteNode(node.right, id);
    } else {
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
    }
    return this.rebalance(node);
  }

  isBalanced() {
    return this.checkNode(this.root);
  }

  checkNode(node) {
    if (node === null) {
      return true;
    }
    let balance = this.balanceOf(node);
    if (balance > 1 || balance < -1) {
      return false;
    }
    return this.checkNode(node.left) && this.checkNode(node.right);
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

module.exports = AvlPackageTree;
