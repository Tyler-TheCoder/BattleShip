const Gameboard = require('./Gameboard');

class Player {
  constructor(type = 'human') {
    if (type !== 'human' && type !== 'computer') {
      throw new Error('Player type must be "human" or "computer"');
    }
    this.type = type;
    this.gameboard = new Gameboard();

    // Computer AI state
    this.attackHistory = new Set(); // "row,col" strings
    this.hitStack = []; // Cells to explore (adjacent to unresolved hits)
    this.unresolvedHits = []; // Hits on ships not yet sunk
  }

  /**
   * Computer chooses an attack coordinate against the enemy board.
   * Uses smart targeting: after a hit on an unsunk ship, try adjacent cells.
   * @param {Gameboard} enemyBoard
   * @returns {{ row: number, col: number }}
   */
  computerAttack(enemyBoard) {
    if (this.type !== 'computer') {
      throw new Error('Only computer players can use computerAttack');
    }

    let target = null;

    // Try cells from the hit stack first (adjacent to previous hits)
    while (this.hitStack.length > 0) {
      const candidate = this.hitStack.pop();
      const key = `${candidate.row},${candidate.col}`;

      if (
        !this.attackHistory.has(key) &&
        candidate.row >= 0 &&
        candidate.row < enemyBoard.size &&
        candidate.col >= 0 &&
        candidate.col < enemyBoard.size
      ) {
        target = candidate;
        break;
      }
    }

    // Fallback: random legal move
    if (!target) {
      const available = [];
      for (let r = 0; r < enemyBoard.size; r++) {
        for (let c = 0; c < enemyBoard.size; c++) {
          if (!this.attackHistory.has(`${r},${c}`)) {
            available.push({ row: r, col: c });
          }
        }
      }

      if (available.length === 0) {
        throw new Error('No available moves');
      }

      target = available[Math.floor(Math.random() * available.length)];
    }

    // Record and execute attack
    this.attackHistory.add(`${target.row},${target.col}`);
    const result = enemyBoard.receiveAttack(target.row, target.col);

    if (result === 'hit') {
      this.unresolvedHits.push(target);

      // Add adjacent cells to the hit stack
      const adjacent = [
        { row: target.row - 1, col: target.col },
        { row: target.row + 1, col: target.col },
        { row: target.row, col: target.col - 1 },
        { row: target.row, col: target.col + 1 },
      ];

      adjacent.forEach((cell) => {
        const key = `${cell.row},${cell.col}`;
        if (!this.attackHistory.has(key)) {
          this.hitStack.push(cell);
        }
      });

      // Check if any ship was just sunk — clear resolved hits from stack
      const shipEntry = enemyBoard.getShipAt(target.row, target.col);
      if (shipEntry && shipEntry.ship.isSunk()) {
        // Remove all coordinates of the sunk ship from unresolved hits
        const sunkCoords = new Set(
          shipEntry.coordinates.map((c) => `${c.row},${c.col}`)
        );
        this.unresolvedHits = this.unresolvedHits.filter(
          (h) => !sunkCoords.has(`${h.row},${h.col}`)
        );

        // Rebuild hit stack from remaining unresolved hits
        this.hitStack = [];
        this.unresolvedHits.forEach((h) => {
          const adj = [
            { row: h.row - 1, col: h.col },
            { row: h.row + 1, col: h.col },
            { row: h.row, col: h.col - 1 },
            { row: h.row, col: h.col + 1 },
          ];
          adj.forEach((cell) => {
            const k = `${cell.row},${cell.col}`;
            if (
              !this.attackHistory.has(k) &&
              cell.row >= 0 &&
              cell.row < enemyBoard.size &&
              cell.col >= 0 &&
              cell.col < enemyBoard.size
            ) {
              this.hitStack.push(cell);
            }
          });
        });
      }
    }

    return { row: target.row, col: target.col, result };
  }

  /**
   * Reset computer AI state for a new game.
   */
  resetAI() {
    this.attackHistory.clear();
    this.hitStack = [];
    this.unresolvedHits = [];
  }
}

module.exports = Player;
