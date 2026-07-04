class Ship {
  constructor(length) {
    if (length < 1 || length > 5) {
      throw new Error('Ship length must be between 1 and 5');
    }
    this.length = length;
    this.hits = 0;
  }

  hit() {
    if (this.isSunk()) {
      throw new Error('Ship is already sunk');
    }
    this.hits += 1;
  }

  isSunk() {
    return this.hits >= this.length;
  }
}

module.exports = Ship;
