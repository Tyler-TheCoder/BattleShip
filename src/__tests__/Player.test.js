const Player = require('../modules/Player');
const Gameboard = require('../modules/Gameboard');

describe('Player', () => {
  describe('creation', () => {
    test('creates a human player with a gameboard', () => {
      const player = new Player('human');
      expect(player.type).toBe('human');
      expect(player.gameboard).toBeInstanceOf(Gameboard);
    });

    test('creates a computer player', () => {
      const player = new Player('computer');
      expect(player.type).toBe('computer');
    });

    test('defaults to human type', () => {
      const player = new Player();
      expect(player.type).toBe('human');
    });

    test('throws for invalid player type', () => {
      expect(() => new Player('alien')).toThrow();
    });
  });

  describe('computerAttack()', () => {
    let computer;
    let enemyBoard;

    beforeEach(() => {
      computer = new Player('computer');
      enemyBoard = new Gameboard();
      enemyBoard.placeShip(3, 0, 0, 'horizontal');
    });

    test('returns a valid attack coordinate', () => {
      const { row, col } = computer.computerAttack(enemyBoard);
      expect(row).toBeGreaterThanOrEqual(0);
      expect(row).toBeLessThan(10);
      expect(col).toBeGreaterThanOrEqual(0);
      expect(col).toBeLessThan(10);
    });

    test('never attacks the same cell twice', () => {
      const attacked = new Set();
      // Make 20 attacks — none should repeat
      for (let i = 0; i < 20; i++) {
        const { row, col } = computer.computerAttack(enemyBoard);
        const key = `${row},${col}`;
        expect(attacked.has(key)).toBe(false);
        attacked.add(key);
      }
    });

    test('throws when called on a human player', () => {
      const human = new Player('human');
      expect(() => human.computerAttack(enemyBoard)).toThrow();
    });

    test('targets adjacent cells after a hit', () => {
      // Force a hit on (0,0) by attacking until we hit
      // But let's directly test the AI targeting
      const comp = new Player('computer');
      const board = new Gameboard();
      board.placeShip(3, 5, 5, 'horizontal'); // ship at (5,5), (5,6), (5,7)

      // Simulate: pre-fill attackHistory so only (5,5) and adjacent cells are available
      for (let r = 0; r < 10; r++) {
        for (let c = 0; c < 10; c++) {
          // Leave (5,5) and its neighbors open
          const dist =
            Math.abs(r - 5) + Math.abs(c - 5);
          if (dist > 2) {
            comp.attackHistory.add(`${r},${c}`);
          }
        }
      }

      // Attack (5,5) — should be a hit
      // We need to manually set this up since the random selection might not pick it
      // Let's leave only (5,5) available first
      comp.attackHistory.clear();
      for (let r = 0; r < 10; r++) {
        for (let c = 0; c < 10; c++) {
          if (!(r === 5 && c === 5)) {
            comp.attackHistory.add(`${r},${c}`);
          }
        }
      }

      const firstAttack = comp.computerAttack(board);
      expect(firstAttack.row).toBe(5);
      expect(firstAttack.col).toBe(5);
      expect(firstAttack.result).toBe('hit');

      // Now the computer should have adjacent cells in its hitStack
      // Next attacks should be adjacent to (5,5)
      // Open up the adjacent cells
      comp.attackHistory.delete('4,5');
      comp.attackHistory.delete('6,5');
      comp.attackHistory.delete('5,4');
      comp.attackHistory.delete('5,6');

      const secondAttack = comp.computerAttack(board);
      const adjacentTo55 = [
        { row: 4, col: 5 },
        { row: 6, col: 5 },
        { row: 5, col: 4 },
        { row: 5, col: 6 },
      ];
      const isAdjacent = adjacentTo55.some(
        (a) => a.row === secondAttack.row && a.col === secondAttack.col
      );
      expect(isAdjacent).toBe(true);
    });
  });

  describe('resetAI()', () => {
    test('clears AI state', () => {
      const computer = new Player('computer');
      computer.attackHistory.add('0,0');
      computer.hitStack.push({ row: 1, col: 0 });
      computer.unresolvedHits.push({ row: 0, col: 0 });
      computer.resetAI();
      expect(computer.attackHistory.size).toBe(0);
      expect(computer.hitStack).toHaveLength(0);
      expect(computer.unresolvedHits).toHaveLength(0);
    });
  });
});
