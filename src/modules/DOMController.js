const GameController = require('./GameController');

/**
 * DOMController — Manages all DOM rendering and event wiring for the Battleship game.
 */
class DOMController {
  constructor() {
    this.game = new GameController();
    this.currentOrientation = 'horizontal';
    this.selectedShipIndex = null; // index into FLEET for drag-and-drop
    this.placedShipIndices = new Set();
    this.statusTimeout = null;

    this._init();
  }

  _init() {
    this.game.newGame();
    this._cacheElements();
    this._renderPlacementPhase();
    this._bindPlacementEvents();
  }

  _cacheElements() {
    this.statusBar = document.getElementById('status-bar');
    this.gameContainer = document.getElementById('game-container');
    this.placementContainer = document.getElementById('placement-container');
    this.battleContainer = document.getElementById('battle-container');
    this.playerBoardEl = document.getElementById('player-board');
    this.enemyBoardEl = document.getElementById('enemy-board');
    this.placementBoardEl = document.getElementById('placement-board');
    this.shipTray = document.getElementById('ship-tray');
    this.rotateBtn = document.getElementById('rotate-btn');
    this.randomizeBtn = document.getElementById('randomize-btn');
    this.clearBtn = document.getElementById('clear-btn');
    this.startBattleBtn = document.getElementById('start-battle-btn');
    this.gameOverDialog = document.getElementById('game-over-dialog');
    this.dialogResult = document.getElementById('dialog-result');
    this.dialogMessage = document.getElementById('dialog-message');
    this.playAgainBtn = document.getElementById('play-again-btn');
    this.playerFleetStatus = document.getElementById('player-fleet-status');
    this.enemyFleetStatus = document.getElementById('enemy-fleet-status');
  }

  // ─── STATUS BAR ─────────────────────────────────────────

  _setStatus(message, type = '') {
    clearTimeout(this.statusTimeout);
    this.statusBar.textContent = message;
    this.statusBar.className = '';
    if (type) {
      this.statusBar.classList.add(`status-bar--${type}`);
    }
  }

  _flashStatus(message, type = '', duration = 1500) {
    this._setStatus(message, type);
    this.statusTimeout = setTimeout(() => {
      if (this.game.currentPhase === 'battle') {
        this._setStatus('Your turn — click an enemy cell to fire!');
      }
    }, duration);
  }

  // ─── BOARD RENDERING ───────────────────────────────────

  _createBoardGrid(boardEl, boardData, options = {}) {
    boardEl.innerHTML = '';

    const { isEnemy = false, showShips = true, onClick = null } = options;

    // Column labels
    const colLabels = document.createElement('div');
    colLabels.className = 'col-labels';
    for (let c = 0; c < 10; c++) {
      const label = document.createElement('span');
      label.textContent = String.fromCharCode(65 + c); // A-J
      colLabels.appendChild(label);
    }
    boardEl.appendChild(colLabels);

    const boardBody = document.createElement('div');
    boardBody.className = 'board-body';

    for (let r = 0; r < 10; r++) {
      // Row label
      const rowLabel = document.createElement('span');
      rowLabel.className = 'row-label';
      rowLabel.textContent = r + 1;
      boardBody.appendChild(rowLabel);

      for (let c = 0; c < 10; c++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.dataset.row = r;
        cell.dataset.col = c;

        const gridCell = boardData.grid[r][c];
        const isAttacked = boardData.attackedCells.has(`${r},${c}`);

        if (isAttacked && gridCell !== null) {
          cell.classList.add('cell--hit');
          // Check if the ship at this cell is sunk
          const entry = boardData.getShipAt(r, c);
          if (entry && entry.ship.isSunk()) {
            cell.classList.add('cell--sunk');
          }
        } else if (isAttacked && gridCell === null) {
          cell.classList.add('cell--miss');
        } else if (!isEnemy && showShips && gridCell !== null) {
          cell.classList.add('cell--ship');
        }

        if (onClick && isEnemy) {
          cell.addEventListener('click', () => onClick(r, c));
        }

        boardBody.appendChild(cell);
      }
    }

    boardEl.appendChild(boardBody);
  }

  // ─── FLEET STATUS ──────────────────────────────────────

  _renderFleetStatus(containerEl, board) {
    containerEl.innerHTML = '';
    const fleet = GameController.FLEET;

    fleet.forEach((fleetEntry, i) => {
      const shipDiv = document.createElement('div');
      shipDiv.className = 'fleet-ship';

      const shipInfo = board.ships[i];
      const isSunk = shipInfo ? shipInfo.ship.isSunk() : false;

      if (isSunk) {
        shipDiv.classList.add('fleet-ship--sunk');
      }

      const nameSpan = document.createElement('span');
      nameSpan.className = 'fleet-name';
      nameSpan.textContent = fleetEntry.name;
      shipDiv.appendChild(nameSpan);

      const dotsContainer = document.createElement('span');
      dotsContainer.className = 'fleet-dots';

      for (let s = 0; s < fleetEntry.length; s++) {
        const dot = document.createElement('span');
        dot.className = 'fleet-dot';

        if (shipInfo) {
          if (isSunk || (shipInfo.ship.hits > s)) {
            dot.classList.add('fleet-dot--hit');
          }
        }

        dotsContainer.appendChild(dot);
      }

      shipDiv.appendChild(dotsContainer);
      containerEl.appendChild(shipDiv);
    });
  }

  // ─── PLACEMENT PHASE ──────────────────────────────────

  _renderPlacementPhase() {
    this.placementContainer.classList.remove('hidden');
    this.battleContainer.classList.add('hidden');
    this._setStatus('Deploy your fleet! Drag ships onto the board.');

    this._renderPlacementBoard();
    this._renderShipTray();
    this._updateStartBattleBtn();
  }

  _renderPlacementBoard() {
    this._createBoardGrid(this.placementBoardEl, this.game.humanPlayer.gameboard, {
      isEnemy: false,
      showShips: true,
    });
  }

  _renderShipTray() {
    this.shipTray.innerHTML = '';
    const fleet = GameController.FLEET;

    fleet.forEach((ship, index) => {
      const piece = document.createElement('div');
      piece.className = 'ship-piece';
      piece.draggable = true;
      piece.dataset.index = index;
      piece.dataset.length = ship.length;
      piece.title = `${ship.name} (${ship.length})`;

      if (this.placedShipIndices.has(index)) {
        piece.classList.add('placed');
        piece.draggable = false;
      }

      // Ship name label
      const label = document.createElement('span');
      label.className = 'ship-piece-label';
      label.textContent = ship.name;
      piece.appendChild(label);

      // Visual segments
      const segmentsContainer = document.createElement('div');
      segmentsContainer.className = 'ship-segments';

      for (let s = 0; s < ship.length; s++) {
        const segment = document.createElement('div');
        segment.className = 'ship-segment';
        segmentsContainer.appendChild(segment);
      }

      piece.appendChild(segmentsContainer);

      // Drag events
      piece.addEventListener('dragstart', (e) => {
        this.selectedShipIndex = index;
        e.dataTransfer.setData('text/plain', index);
        e.dataTransfer.effectAllowed = 'move';
        piece.classList.add('dragging');
      });

      piece.addEventListener('dragend', () => {
        piece.classList.remove('dragging');
        this._clearPreview();
      });

      this.shipTray.appendChild(piece);
    });
  }

  _bindPlacementEvents() {
    // Rotate button
    this.rotateBtn.addEventListener('click', () => {
      this.currentOrientation =
        this.currentOrientation === 'horizontal' ? 'vertical' : 'horizontal';
      this.rotateBtn.textContent =
        this.currentOrientation === 'horizontal' ? '↔ Horizontal' : '↕ Vertical';
    });

    // Randomize button
    this.randomizeBtn.addEventListener('click', () => {
      this.game.randomizeHumanShips();
      this.placedShipIndices.clear();
      GameController.FLEET.forEach((_, i) => this.placedShipIndices.add(i));
      this._renderPlacementBoard();
      this._renderShipTray();
      this._updateStartBattleBtn();
    });

    // Clear button
    this.clearBtn.addEventListener('click', () => {
      this.game.clearHumanShips();
      this.placedShipIndices.clear();
      this._renderPlacementBoard();
      this._renderShipTray();
      this._updateStartBattleBtn();
    });

    // Start battle button
    this.startBattleBtn.addEventListener('click', () => {
      if (this.game.startBattle()) {
        this._renderBattlePhase();
      }
    });

    // Play again button
    this.playAgainBtn.addEventListener('click', () => {
      this.gameOverDialog.close();
      this.placedShipIndices.clear();
      this.currentOrientation = 'horizontal';
      this.rotateBtn.textContent = '↔ Horizontal';
      this.game.resetGame();
      this._renderPlacementPhase();
      this._bindBoardDropEvents();
    });

    // Board drag-and-drop events
    this._bindBoardDropEvents();
  }

  _bindBoardDropEvents() {
    // We need to re-bind after board re-render
    const boardEl = this.placementBoardEl;

    boardEl.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';

      const cell = e.target.closest('.cell');
      if (!cell || this.selectedShipIndex === null) return;

      const row = parseInt(cell.dataset.row);
      const col = parseInt(cell.dataset.col);
      const length = GameController.FLEET[this.selectedShipIndex].length;

      this._showPreview(row, col, length, this.currentOrientation);
    });

    boardEl.addEventListener('dragleave', (e) => {
      // Only clear if we've left the board entirely
      if (!boardEl.contains(e.relatedTarget)) {
        this._clearPreview();
      }
    });

    boardEl.addEventListener('drop', (e) => {
      e.preventDefault();
      const cell = e.target.closest('.cell');
      if (!cell || this.selectedShipIndex === null) return;

      const row = parseInt(cell.dataset.row);
      const col = parseInt(cell.dataset.col);
      const shipIndex = this.selectedShipIndex;
      const length = GameController.FLEET[shipIndex].length;

      const ship = this.game.placeHumanShip(
        length,
        row,
        col,
        this.currentOrientation
      );

      if (ship) {
        this.placedShipIndices.add(shipIndex);
        this._renderPlacementBoard();
        this._renderShipTray();
        this._updateStartBattleBtn();
        this._bindBoardDropEvents(); // re-bind after re-render
      } else {
        this._flashStatus('Invalid placement! Try another position.', 'miss', 1200);
      }

      this.selectedShipIndex = null;
      this._clearPreview();
    });
  }

  _showPreview(row, col, length, orientation) {
    this._clearPreview();

    const canPlace = this.game.canPlaceHumanShip(length, row, col, orientation);
    const className = canPlace ? 'cell--preview' : 'cell--preview-invalid';

    for (let i = 0; i < length; i++) {
      const r = orientation === 'vertical' ? row + i : row;
      const c = orientation === 'horizontal' ? col + i : col;

      if (r >= 0 && r < 10 && c >= 0 && c < 10) {
        const cellEl = this.placementBoardEl.querySelector(
          `.cell[data-row="${r}"][data-col="${c}"]`
        );
        if (cellEl) {
          cellEl.classList.add(className);
        }
      }
    }
  }

  _clearPreview() {
    const previews = this.placementBoardEl.querySelectorAll(
      '.cell--preview, .cell--preview-invalid'
    );
    previews.forEach((cell) => {
      cell.classList.remove('cell--preview', 'cell--preview-invalid');
    });
  }

  _updateStartBattleBtn() {
    this.startBattleBtn.disabled = !this.game.allHumanShipsPlaced();
  }

  // ─── BATTLE PHASE ─────────────────────────────────────

  _renderBattlePhase() {
    this.placementContainer.classList.add('hidden');
    this.battleContainer.classList.remove('hidden');
    this._setStatus('Your turn — click an enemy cell to fire!');

    this._renderPlayerBoard();
    this._renderEnemyBoard();
    this._renderFleetStatus(this.playerFleetStatus, this.game.humanPlayer.gameboard);
    this._renderFleetStatus(this.enemyFleetStatus, this.game.computerPlayer.gameboard);
  }

  _renderPlayerBoard() {
    this._createBoardGrid(this.playerBoardEl, this.game.humanPlayer.gameboard, {
      isEnemy: false,
      showShips: true,
    });
  }

  _renderEnemyBoard() {
    this._createBoardGrid(this.enemyBoardEl, this.game.computerPlayer.gameboard, {
      isEnemy: true,
      showShips: false,
      onClick: (row, col) => this._handleAttackClick(row, col),
    });
  }

  _handleAttackClick(row, col) {
    if (this.game.currentPhase !== 'battle') return;

    const result = this.game.handleHumanAttack(row, col);
    if (!result) return;

    const { humanResult, computerAttack, gameOver } = result;

    if (humanResult === 'invalid') {
      this._flashStatus('Already attacked! Choose another cell.', 'miss', 1000);
      return;
    }

    // Render after human attack
    this._renderEnemyBoard();
    this._renderFleetStatus(this.enemyFleetStatus, this.game.computerPlayer.gameboard);

    // Status for human attack
    if (humanResult === 'hit') {
      const sunkEntry = this.game.getComputerSunkShip(row, col);
      if (sunkEntry) {
        const shipName = this._getShipName(sunkEntry.ship.length, 'enemy');
        this._flashStatus(`Direct hit! You sank their ${shipName}!`, 'sunk', 2000);
      } else {
        this._flashStatus('Hit!', 'hit', 1200);
      }
    } else {
      this._flashStatus('Miss...', 'miss', 1000);
    }

    if (gameOver) {
      this._showGameOver();
      return;
    }

    // Render after computer attack
    if (computerAttack) {
      this._renderPlayerBoard();
      this._renderFleetStatus(this.playerFleetStatus, this.game.humanPlayer.gameboard);

      // Brief delay for computer attack feedback
      setTimeout(() => {
        if (computerAttack.result === 'hit') {
          const sunkEntry = this.game.getHumanSunkShip(
            computerAttack.row,
            computerAttack.col
          );
          if (sunkEntry) {
            const shipName = this._getShipName(sunkEntry.ship.length, 'player');
            this._flashStatus(
              `Enemy hit! They sank your ${shipName}!`,
              'sunk',
              2000
            );
          } else {
            this._flashStatus(
              `Enemy fires at ${this._coordName(computerAttack.row, computerAttack.col)} — Hit!`,
              'hit',
              1500
            );
          }
        } else {
          this._flashStatus(
            `Enemy fires at ${this._coordName(computerAttack.row, computerAttack.col)} — Miss!`,
            'miss',
            1200
          );
        }

        if (gameOver) {
          this._showGameOver();
        }
      }, 300);
    }
  }

  _getShipName(length, side) {
    // Find the ship name by checking which fleet entry matches
    const board =
      side === 'player'
        ? this.game.humanPlayer.gameboard
        : this.game.computerPlayer.gameboard;
    const fleet = GameController.FLEET;

    // Match by the ship reference in the board's ships array
    for (let i = 0; i < board.ships.length; i++) {
      if (board.ships[i].ship.length === length && board.ships[i].ship.isSunk()) {
        // Find the matching fleet entry
        if (i < fleet.length) return fleet[i].name;
      }
    }

    // Fallback: match by length
    const match = fleet.find((f) => f.length === length);
    return match ? match.name : 'ship';
  }

  _coordName(row, col) {
    return `${String.fromCharCode(65 + col)}${row + 1}`;
  }

  // ─── GAME OVER ────────────────────────────────────────

  _showGameOver() {
    const isWin = this.game.winner === 'human';

    this.statusBar.className = 'status-bar--gameover';
    this._setStatus(isWin ? '🎉 Victory!' : '💀 Defeat!', 'gameover');

    this.dialogResult.textContent = isWin ? 'Victory!' : 'Defeat!';
    this.dialogResult.className = isWin ? 'result--win' : 'result--lose';
    this.dialogMessage.textContent = isWin
      ? 'You sank all enemy ships! Admiral, your strategy was flawless.'
      : 'The enemy has sunk your entire fleet. Better luck next time, Captain.';

    this.gameOverDialog.showModal();
  }
}

module.exports = DOMController;
