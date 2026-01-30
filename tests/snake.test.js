/**
 * Snake Class Tests
 */

import { describe, test, expect, beforeEach } from '@jest/globals';
import { Snake } from '../js/Snake.js';

describe('Snake', () => {
    let snake;

    beforeEach(() => {
        snake = new Snake(10, 10);
    });

    describe('Initialization', () => {
        test('should initialize with correct starting position', () => {
            expect(snake.getHead()).toEqual({ x: 10, y: 10 });
        });

        test('should initialize with length 1', () => {
            expect(snake.getLength()).toBe(1);
        });

        test('should initialize with direction right', () => {
            expect(snake.getDirection()).toBe('right');
        });
    });

    describe('Movement', () => {
        test('should move right correctly', () => {
            snake.move();
            expect(snake.getHead()).toEqual({ x: 11, y: 10 });
        });

        test('should move up correctly', () => {
            snake.setDirection('up');
            snake.move();
            expect(snake.getHead()).toEqual({ x: 10, y: 9 });
        });

        test('should move down correctly', () => {
            snake.setDirection('down');
            snake.move();
            expect(snake.getHead()).toEqual({ x: 10, y: 11 });
        });

        test('should move left correctly', () => {
            snake.setDirection('up'); // First move up to allow left
            snake.move();
            snake.setDirection('left');
            snake.move();
            expect(snake.getHead()).toEqual({ x: 9, y: 9 });
        });

        test('should prevent 180-degree turns', () => {
            const initialDirection = snake.getDirection();
            snake.setDirection('left'); // Opposite of right
            expect(snake.getDirection()).toBe(initialDirection);
        });

        test('should buffer one direction change', () => {
            snake.setDirection('up');
            expect(snake.nextDirection).toBe('up');
        });
    });

    describe('Growth', () => {
        test('should grow when grow() is called', () => {
            const initialLength = snake.getLength();
            snake.grow();
            snake.move();
            expect(snake.getLength()).toBe(initialLength + 1);
        });

        test('should not grow on normal move', () => {
            const initialLength = snake.getLength();
            snake.move();
            expect(snake.getLength()).toBe(initialLength);
        });

        test('should grow multiple times', () => {
            snake.grow();
            snake.move();
            snake.grow();
            snake.move();
            expect(snake.getLength()).toBe(3);
        });
    });

    describe('Collision Detection', () => {
        test('should detect wall collision on left', () => {
            const testSnake = new Snake(0, 10);
            testSnake.setDirection('left');
            testSnake.move();
            expect(testSnake.checkWallCollision(30, 30)).toBe(true);
        });

        test('should detect wall collision on right', () => {
            const testSnake = new Snake(29, 10);
            testSnake.move(); // Moving right
            expect(testSnake.checkWallCollision(30, 30)).toBe(true);
        });

        test('should detect wall collision on top', () => {
            const testSnake = new Snake(10, 0);
            testSnake.setDirection('up');
            testSnake.move();
            expect(testSnake.checkWallCollision(30, 30)).toBe(true);
        });

        test('should detect wall collision on bottom', () => {
            const testSnake = new Snake(10, 29);
            testSnake.setDirection('down');
            testSnake.move();
            expect(testSnake.checkWallCollision(30, 30)).toBe(true);
        });

        test('should not detect collision in valid position', () => {
            snake.move();
            expect(snake.checkWallCollision(30, 30)).toBe(false);
        });

        test('should detect self collision', () => {
            // Create a snake that will collide with itself
            snake.grow();
            snake.move(); // right
            snake.grow();
            snake.setDirection('down');
            snake.move();
            snake.grow();
            snake.setDirection('left');
            snake.move();
            snake.grow();
            snake.setDirection('up');
            snake.move(); // Should collide with body

            expect(snake.checkSelfCollision()).toBe(true);
        });

        test('should not detect self collision with short snake', () => {
            snake.move();
            expect(snake.checkSelfCollision()).toBe(false);
        });
    });

    describe('Position Checks', () => {
        test('should correctly identify head position', () => {
            expect(snake.isAtPosition({ x: 10, y: 10 })).toBe(true);
            expect(snake.isAtPosition({ x: 11, y: 10 })).toBe(false);
        });

        test('should correctly identify occupied positions', () => {
            snake.grow();
            snake.move(); // Now at (11, 10) with body at (10, 10)

            expect(snake.occupiesPosition({ x: 11, y: 10 })).toBe(true);
            expect(snake.occupiesPosition({ x: 10, y: 10 })).toBe(true);
            expect(snake.occupiesPosition({ x: 9, y: 10 })).toBe(false);
        });
    });

    describe('Reset', () => {
        test('should reset to initial state', () => {
            snake.grow();
            snake.move();
            snake.setDirection('up');

            snake.reset(5, 5);

            expect(snake.getHead()).toEqual({ x: 5, y: 5 });
            expect(snake.getLength()).toBe(1);
            expect(snake.getDirection()).toBe('right');
        });
    });

    describe('Serialization', () => {
        test('should serialize state correctly', () => {
            snake.grow();
            snake.move();
            snake.setDirection('up');

            const state = snake.serialize();

            expect(state).toHaveProperty('body');
            expect(state).toHaveProperty('direction');
            expect(state).toHaveProperty('nextDirection');
            expect(state).toHaveProperty('growing');
            expect(state.body.length).toBe(2);
        });

        test('should deserialize state correctly', () => {
            const state = {
                body: [{ x: 15, y: 15 }, { x: 14, y: 15 }],
                direction: 'down',
                nextDirection: 'down',
                growing: false,
            };

            snake.deserialize(state);

            expect(snake.getHead()).toEqual({ x: 15, y: 15 });
            expect(snake.getLength()).toBe(2);
            expect(snake.getDirection()).toBe('down');
        });
    });
});
