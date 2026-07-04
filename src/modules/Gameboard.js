const Ship = require('./Ship');

class Gameboard {
  constructor() {
    this.size = 10;
    // grid[row][col] — null = empty, Ship ref = occupied
    this.grid = Array.from({ length: this.size }, () =>
      Array.from({ length: this.size }, () => null)
    );
    // Each entry: { ship, coordinates: [{row, col}, ...] }
    this.ships = [];
    // Track all attacked cells: Set of "row,col" strings
    this.attackedCells = new Set();
    // Separate miss tracking for easy retrieval
    this.misses = [];
    // Track hits for rendering
    this.hitCells = [];
  }

  /**
   * Place a ship on the board.
   * @param {number} length - Ship length
   * @param {number} row - Starting row (0-indexed)
   * @param {number} col - Starting column (0-indexed)
   * @param {'horizontal'|'vertical'} orientation
   * @returns {Ship} The placed ship
   */
  placeShip(length, row, col, orientation = 'horizontal') {
    const coordinates = [];

    for (let i = 0; i < length; i++) {
      const r = orientation === 'vertical' ? row + i : row;
      const c = orientation === 'horizontal' ? col + i : col;

      // Bounds check
      if (r < 0 || r >= this.size || c < 0 || c >= this.size) {
        throw new Error('Ship placement is out of bounds');
      }

      // Overlap check
      if (this.grid[r][c] !== null) {
        throw new Error('Ship overlaps with another ship');
      }

      coordinates.push({ row: r, col: c });
    }

    // All checks passed — create ship and place it
    const ship = new Ship(length);

    coordinates.forEach(({ row: r, col: c }) => {
      this.grid[r][c] = ship;
    });

    this.ships.push({ ship, coordinates });

    return ship;
  }

  /**
   * Check if a ship can be placed at the given position (without placing it).
   */
  canPlaceShip(length, row, col, orientation = 'horizontal') {
    for (let i = 0; i < length; i++) {
      const r = orientation === 'vertical' ? row + i : row;
      const c = orientation === 'horizontal' ? col + i : col;

      if (r < 0 || r >= this.size || c < 0 || c >= this.size) {
        return false;
      }
      if (this.grid[r][c] !== null) {
        return false;
      }
    }
    return true;
  }

  /**
   * Receive an attack at coordinates.
   * @returns {'hit'|'miss'|'invalid'}
   */
  receiveAttack(row, col) {
    const key = `${row},${col}`;

    // Already attacked
    if (this.attackedCells.has(key)) {
      return 'invalid';
    }

    // Out of bounds
    if (row < 0 || row >= this.size || col < 0 || col >= this.size) {
      return 'invalid';
    }

    this.attackedCells.add(key);

    const cell = this.grid[row][col];

    if (cell !== null && cell instanceof Ship) {
      cell.hit();
      this.hitCells.push({ row, col });
      return 'hit';
    }

    this.misses.push({ row, col });
    return 'miss';
  }

  /**
   * Check if all ships have been sunk.
   */
  allShipsSunk() {
    if (this.ships.length === 0) return false;
    return this.ships.every(({ ship }) => ship.isSunk());
  }

  /**
   * Get all missed shot coordinates.
   */
  getMissedShots() {
    return [...this.misses];
  }

  /**
   * Get the ship entry at a cell (returns the { ship, coordinates } object or null).
   */
  getShipAt(row, col) {
    const cell = this.grid[row][col];
    if (cell === null) return null;
    return this.ships.find(({ ship }) => ship === cell) || null;
  }

  /**
   * Remove all ships — used when resetting placement.
   */
  reset() {
    this.grid = Array.from({ length: this.size }, () =>
      Array.from({ length: this.size }, () => null)
    );
    this.ships = [];
    this.attackedCells.clear();
    this.misses = [];
    this.hitCells = [];
  }

  /**
   * Place ships randomly for a given fleet.
   * @param {number[]} fleet - Array of ship lengths, e.g. [5, 4, 3, 3, 2]
   */
  placeShipsRandomly(fleet) {
    this.reset();
    const orientations = ['horizontal', 'vertical'];

    for (const length of fleet) {
      let placed = false;
      let attempts = 0;

      while (!placed && attempts < 200) {
        const orientation =
          orientations[Math.floor(Math.random() * orientations.length)];
        const row = Math.floor(Math.random() * this.size);
        const col = Math.floor(Math.random() * this.size);

        if (this.canPlaceShip(length, row, col, orientation)) {
          this.placeShip(length, row, col, orientation);
          placed = true;
        }
        attempts++;
      }

      if (!placed) {
        throw new Error(`Could not place ship of length ${length}`);
      }
    }
  }
}

module.exports = Gameboard;
