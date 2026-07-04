const Player = require('./Player');

const FLEET = [
  { name: 'Carrier', length: 5 },
  { name: 'Battleship', length: 4 },
  { name: 'Destroyer', length: 3 },
  { name: 'Submarine', length: 3 },
  { name: 'Patrol Boat', length: 2 },
];

class GameController {
  constructor() {
    this.humanPlayer = null;
    this.computerPlayer = null;
    this.currentPhase = 'placement'; // 'placement' | 'battle' | 'gameover'
    this.winner = null;
    this.onStateChange = null; // callback for DOM updates
  }

  /**
   * Get the fleet configuration.
   */
  static get FLEET() {
    return FLEET;
  }

  /**
   * Initialize a new game.
   */
  newGame() {
    this.humanPlayer = new Player('human');
    this.computerPlayer = new Player('computer');
    this.currentPhase = 'placement';
    this.winner = null;

    // Computer places ships randomly
    this.computerPlayer.gameboard.placeShipsRandomly(FLEET.map((f) => f.length));

    this._emitStateChange();
  }

  /**
   * Place a ship on the human player's board.
   * @returns {Ship|null} The placed ship, or null if placement failed
   */
  placeHumanShip(length, row, col, orientation) {
    if (this.currentPhase !== 'placement') return null;

    try {
      const ship = this.humanPlayer.gameboard.placeShip(
        length,
        row,
        col,
        orientation
      );
      this._emitStateChange();
      return ship;
    } catch {
      return null;
    }
  }

  /**
   * Check if human can place a ship at the given position.
   */
  canPlaceHumanShip(length, row, col, orientation) {
    return this.humanPlayer.gameboard.canPlaceShip(length, row, col, orientation);
  }

  /**
   * Randomize human ship placement.
   */
  randomizeHumanShips() {
    if (this.currentPhase !== 'placement') return;

    this.humanPlayer.gameboard.placeShipsRandomly(FLEET.map((f) => f.length));
    this._emitStateChange();
  }

  /**
   * Clear human ship placement to start over.
   */
  clearHumanShips() {
    if (this.currentPhase !== 'placement') return;

    this.humanPlayer.gameboard.reset();
    this._emitStateChange();
  }

  /**
   * Check if all ships have been placed by the human.
   */
  allHumanShipsPlaced() {
    return this.humanPlayer.gameboard.ships.length === FLEET.length;
  }

  /**
   * Transition from placement to battle phase.
   */
  startBattle() {
    if (!this.allHumanShipsPlaced()) return false;

    this.currentPhase = 'battle';
    this._emitStateChange();
    return true;
  }

  /**
   * Human attacks the computer's board.
   * @returns {{ humanResult: string, computerAttack: object|null, gameOver: boolean }}
   */
  handleHumanAttack(row, col) {
    if (this.currentPhase !== 'battle') return null;

    const humanResult = this.computerPlayer.gameboard.receiveAttack(row, col);

    if (humanResult === 'invalid') {
      return { humanResult, computerAttack: null, gameOver: false };
    }

    // Check if human won
    if (this.computerPlayer.gameboard.allShipsSunk()) {
      this.currentPhase = 'gameover';
      this.winner = 'human';
      this._emitStateChange();
      return { humanResult, computerAttack: null, gameOver: true };
    }

    // Computer's turn
    const computerAttack = this.computerPlayer.computerAttack(
      this.humanPlayer.gameboard
    );

    // Check if computer won
    if (this.humanPlayer.gameboard.allShipsSunk()) {
      this.currentPhase = 'gameover';
      this.winner = 'computer';
      this._emitStateChange();
      return { humanResult, computerAttack, gameOver: true };
    }

    this._emitStateChange();
    return { humanResult, computerAttack, gameOver: false };
  }

  /**
   * Get the human ship entry that was sunk by a given attack (if any).
   */
  getHumanSunkShip(row, col) {
    const entry = this.humanPlayer.gameboard.getShipAt(row, col);
    if (entry && entry.ship.isSunk()) return entry;
    return null;
  }

  /**
   * Get the computer ship entry that was sunk by a given attack (if any).
   */
  getComputerSunkShip(row, col) {
    const entry = this.computerPlayer.gameboard.getShipAt(row, col);
    if (entry && entry.ship.isSunk()) return entry;
    return null;
  }

  /**
   * Reset everything for a new game.
   */
  resetGame() {
    this.newGame();
  }

  _emitStateChange() {
    if (typeof this.onStateChange === 'function') {
      this.onStateChange(this);
    }
  }
}

module.exports = GameController;
