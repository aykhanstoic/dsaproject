class PackageLoader {
  isWholeNumber(value) {
    return typeof value === "number" && Number.isInteger(value);
  }

  check(packages, capacity) {
    if (!this.isWholeNumber(capacity) || capacity < 0) {
      return "Capacity must be a whole number, 0 or more";
    }
    let seen = [];
    for (let i = 0; i < packages.length; i++) {
      let p = packages[i];
      if (p.id === undefined || p.id === "") {
        return "Package needs an id";
      }
      if (seen.indexOf(p.id) !== -1) {
        return "Duplicate package id: " + p.id;
      }
      seen.push(p.id);
      if (!this.isWholeNumber(p.weight) || p.weight < 1) {
        return "Weight of " + p.id + " must be a whole number, 1 or more";
      }
      if (!this.isWholeNumber(p.value) || p.value < 0) {
        return "Value of " + p.id + " must be a whole number, 0 or more";
      }
    }
    return "OK";
  }

  load(packages, capacity) {
    let message = this.check(packages, capacity);
    if (message !== "OK") {
      return message;
    }

    let n = packages.length;
    let table = [];
    for (let i = 0; i <= n; i++) {
      let row = [];
      for (let w = 0; w <= capacity; w++) {
        row.push(0);
      }
      table.push(row);
    }

    for (let i = 1; i <= n; i++) {
      let weight = packages[i - 1].weight;
      let value = packages[i - 1].value;
      for (let w = 0; w <= capacity; w++) {
        table[i][w] = table[i - 1][w];
        if (weight <= w && table[i - 1][w - weight] + value > table[i][w]) {
          table[i][w] = table[i - 1][w - weight] + value;
        }
      }
    }

    let chosen = [];
    let totalWeight = 0;
    let w = capacity;
    for (let i = n; i >= 1; i--) {
      if (table[i][w] !== table[i - 1][w]) {
        chosen.unshift(packages[i - 1].id);
        w = w - packages[i - 1].weight;
        totalWeight = totalWeight + packages[i - 1].weight;
      }
    }

    return { value: table[n][capacity], weight: totalWeight, ids: chosen };
  }
}

module.exports = PackageLoader;
