const Ship = require('../modules/Ship');

describe('Ship', () => {
  test('creates a ship with the correct length', () => {
    const ship = new Ship(3);
    expect(ship.length).toBe(3);
    expect(ship.hits).toBe(0);
  });

  test('throws for invalid ship length', () => {
    expect(() => new Ship(0)).toThrow();
    expect(() => new Ship(6)).toThrow();
  });

  test('hit() increases hit count by 1', () => {
    const ship = new Ship(3);
    ship.hit();
    expect(ship.hits).toBe(1);
    ship.hit();
    expect(ship.hits).toBe(2);
  });

  test('isSunk() returns false when hits < length', () => {
    const ship = new Ship(3);
    ship.hit();
    ship.hit();
    expect(ship.isSunk()).toBe(false);
  });

  test('isSunk() returns true when hits === length', () => {
    const ship = new Ship(2);
    ship.hit();
    ship.hit();
    expect(ship.isSunk()).toBe(true);
  });

  test('hit() throws when ship is already sunk', () => {
    const ship = new Ship(1);
    ship.hit();
    expect(() => ship.hit()).toThrow('Ship is already sunk');
  });
});
