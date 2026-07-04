const Gameboard = require('../modules/Gameboard');

describe('Gameboard', () => {
  let board;

  beforeEach(() => {
    board = new Gameboard();
  });

  describe('placeShip()', () => {
    test('places a ship horizontally and fills correct cells', () => {
      const ship = board.placeShip(3, 0, 0, 'horizontal');
      expect(board.grid[0][0]).toBe(ship);
      expect(board.grid[0][1]).toBe(ship);
      expect(board.grid[0][2]).toBe(ship);
      expect(board.grid[0][3]).toBeNull();
    });

    test('places a ship vertically and fills correct cells', () => {
      const ship = board.placeShip(3, 0, 0, 'vertical');
      expect(board.grid[0][0]).toBe(ship);
      expect(board.grid[1][0]).toBe(ship);
      expect(board.grid[2][0]).toBe(ship);
      expect(board.grid[3][0]).toBeNull();
    });

    test('throws when ship goes out of bounds horizontally', () => {
      expect(() => board.placeShip(3, 0, 8, 'horizontal')).toThrow(
        'out of bounds'
      );
    });

    test('throws when ship goes out of bounds vertically', () => {
      expect(() => board.placeShip(3, 8, 0, 'vertical')).toThrow(
        'out of bounds'
      );
    });

    test('throws when ship overlaps another ship', () => {
      board.placeShip(3, 0, 0, 'horizontal');
      expect(() => board.placeShip(3, 0, 2, 'horizontal')).toThrow('overlaps');
    });

    test('tracks ship entry in ships array', () => {
      board.placeShip(2, 5, 5, 'horizontal');
      expect(board.ships).toHaveLength(1);
      expect(board.ships[0].coordinates).toEqual([
        { row: 5, col: 5 },
        { row: 5, col: 6 },
      ]);
    });
  });

  describe('canPlaceShip()', () => {
    test('returns true for valid position', () => {
      expect(board.canPlaceShip(3, 0, 0, 'horizontal')).toBe(true);
    });

    test('returns false for out of bounds', () => {
      expect(board.canPlaceShip(3, 0, 9, 'horizontal')).toBe(false);
    });

    test('returns false for overlapping ship', () => {
      board.placeShip(3, 0, 0, 'horizontal');
      expect(board.canPlaceShip(3, 0, 1, 'horizontal')).toBe(false);
    });
  });

  describe('receiveAttack()', () => {
    test('returns "hit" when attacking a ship cell', () => {
      const ship = board.placeShip(3, 2, 2, 'horizontal');
      const result = board.receiveAttack(2, 3);
      expect(result).toBe('hit');
      expect(ship.hits).toBe(1);
    });

    test('returns "miss" when attacking an empty cell', () => {
      const result = board.receiveAttack(0, 0);
      expect(result).toBe('miss');
    });

    test('returns "invalid" for duplicate attack', () => {
      board.receiveAttack(0, 0);
      expect(board.receiveAttack(0, 0)).toBe('invalid');
    });

    test('returns "invalid" for out-of-bounds attack', () => {
      expect(board.receiveAttack(-1, 0)).toBe('invalid');
      expect(board.receiveAttack(0, 10)).toBe('invalid');
    });

    test('records missed shots', () => {
      board.receiveAttack(0, 0);
      board.receiveAttack(1, 1);
      expect(board.getMissedShots()).toEqual([
        { row: 0, col: 0 },
        { row: 1, col: 1 },
      ]);
    });

    test('records hit cells', () => {
      board.placeShip(2, 0, 0, 'horizontal');
      board.receiveAttack(0, 0);
      expect(board.hitCells).toEqual([{ row: 0, col: 0 }]);
    });
  });

  describe('allShipsSunk()', () => {
    test('returns false when no ships are placed', () => {
      expect(board.allShipsSunk()).toBe(false);
    });

    test('returns false when not all ships are sunk', () => {
      board.placeShip(2, 0, 0, 'horizontal');
      board.placeShip(3, 2, 0, 'horizontal');
      board.receiveAttack(0, 0);
      board.receiveAttack(0, 1); // sinks first ship
      expect(board.allShipsSunk()).toBe(false);
    });

    test('returns true when all ships are sunk', () => {
      board.placeShip(2, 0, 0, 'horizontal');
      board.placeShip(1, 5, 5, 'horizontal');
      board.receiveAttack(0, 0);
      board.receiveAttack(0, 1);
      board.receiveAttack(5, 5);
      expect(board.allShipsSunk()).toBe(true);
    });
  });

  describe('getShipAt()', () => {
    test('returns ship entry for occupied cell', () => {
      const ship = board.placeShip(2, 0, 0, 'horizontal');
      const entry = board.getShipAt(0, 0);
      expect(entry.ship).toBe(ship);
      expect(entry.coordinates).toHaveLength(2);
    });

    test('returns null for empty cell', () => {
      expect(board.getShipAt(0, 0)).toBeNull();
    });
  });

  describe('placeShipsRandomly()', () => {
    test('places all ships in the fleet', () => {
      board.placeShipsRandomly([5, 4, 3, 3, 2]);
      expect(board.ships).toHaveLength(5);
    });

    test('no ships overlap after random placement', () => {
      board.placeShipsRandomly([5, 4, 3, 3, 2]);
      const occupiedCells = new Set();
      board.ships.forEach(({ coordinates }) => {
        coordinates.forEach(({ row, col }) => {
          const key = `${row},${col}`;
          expect(occupiedCells.has(key)).toBe(false);
          occupiedCells.add(key);
        });
      });
    });
  });

  describe('reset()', () => {
    test('clears the board completely', () => {
      board.placeShip(3, 0, 0, 'horizontal');
      board.receiveAttack(0, 0);
      board.receiveAttack(5, 5);
      board.reset();
      expect(board.ships).toHaveLength(0);
      expect(board.misses).toHaveLength(0);
      expect(board.hitCells).toHaveLength(0);
      expect(board.attackedCells.size).toBe(0);
      expect(board.grid[0][0]).toBeNull();
    });
  });
});
