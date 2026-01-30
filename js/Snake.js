/**
 * Snake Class
 * Manages the snake entity including movement, growth, and collision detection
 */

import { positionsEqual } from './utils.js';

export class Snake {
    /**
     * Creates a new Snake instance
     * @param {number} startX - Starting X position
     * @param {number} startY - Starting Y position
     */
    constructor(startX, startY) {
        this.body = [{ x: startX, y: startY }];
        this.direction = 'right';
        this.nextDirection = 'right';
        this.growing = false;
    }

    /**
     * Gets the head position of the snake
     * @returns {Object} - Head position {x, y}
     */
    getHead() {
        return this.body[0];
    }

    /**
     * Gets the full body of the snake
     * @returns {Array} - Array of body segments {x, y}
     */
    getBody() {
        return this.body;
    }

    /**
     * Gets the current length of the snake
     * @returns {number} - Snake length
     */
    getLength() {
        return this.body.length;
    }

    /**
     * Sets the next direction for the snake
     * Prevents 180-degree turns
     * @param {string} direction - Direction ('up', 'down', 'left', 'right')
     * @returns {boolean} - True if direction was set
     */
    setDirection(direction) {
        const opposites = {
            up: 'down',
            down: 'up',
            left: 'right',
            right: 'left',
        };

        // Prevent 180-degree turns
        if (opposites[direction] === this.direction) {
            return false;
        }

        this.nextDirection = direction;
        return true;
    }

    /**
     * Moves the snake in the current direction
     * @returns {Object} - New head position {x, y}
     */
    move() {
        // Update direction (allows buffering one input)
        this.direction = this.nextDirection;

        const head = this.getHead();
        const newHead = { ...head };

        // Calculate new head position based on direction
        switch (this.direction) {
            case 'up':
                newHead.y -= 1;
                break;
            case 'down':
                newHead.y += 1;
                break;
            case 'left':
                newHead.x -= 1;
                break;
            case 'right':
                newHead.x += 1;
                break;
        }

        // Add new head to the front
        this.body.unshift(newHead);

        // Remove tail if not growing
        if (!this.growing) {
            this.body.pop();
        } else {
            this.growing = false;
        }

        return newHead;
    }

    /**
     * Marks the snake to grow on the next move
     */
    grow() {
        this.growing = true;
    }

    /**
     * Checks if the snake collides with itself
     * @returns {boolean} - True if collision detected
     */
    checkSelfCollision() {
        const head = this.getHead();

        // Check if head collides with any body segment (excluding head itself)
        for (let i = 1; i < this.body.length; i++) {
            if (positionsEqual(head, this.body[i])) {
                return true;
            }
        }

        return false;
    }

    /**
     * Checks if the snake collides with walls
     * @param {number} gridWidth - Grid width
     * @param {number} gridHeight - Grid height
     * @returns {boolean} - True if collision detected
     */
    checkWallCollision(gridWidth, gridHeight) {
        const head = this.getHead();
        return (
            head.x < 0 ||
            head.x >= gridWidth ||
            head.y < 0 ||
            head.y >= gridHeight
        );
    }

    /**
     * Checks if the snake's head is at a specific position
     * @param {Object} position - Position to check {x, y}
     * @returns {boolean} - True if head is at position
     */
    isAtPosition(position) {
        return positionsEqual(this.getHead(), position);
    }

    /**
     * Checks if any part of the snake occupies a position
     * @param {Object} position - Position to check {x, y}
     * @returns {boolean} - True if position is occupied
     */
    occupiesPosition(position) {
        return this.body.some(segment => positionsEqual(segment, position));
    }

    /**
     * Resets the snake to initial state
     * @param {number} startX - Starting X position
     * @param {number} startY - Starting Y position
     */
    reset(startX, startY) {
        this.body = [{ x: startX, y: startY }];
        this.direction = 'right';
        this.nextDirection = 'right';
        this.growing = false;
    }

    /**
     * Gets the current direction
     * @returns {string} - Current direction
     */
    getDirection() {
        return this.direction;
    }

    /**
     * Serializes the snake state for saving
     * @returns {Object} - Serialized state
     */
    serialize() {
        return {
            body: this.body.map(segment => ({ ...segment })),
            direction: this.direction,
            nextDirection: this.nextDirection,
            growing: this.growing,
        };
    }

    /**
     * Deserializes and restores snake state
     * @param {Object} state - Serialized state
     */
    deserialize(state) {
        this.body = state.body.map(segment => ({ ...segment }));
        this.direction = state.direction;
        this.nextDirection = state.nextDirection;
        this.growing = state.growing;
    }
}

export default Snake;
