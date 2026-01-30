/**
 * Grid Class
 * Manages the game grid including food spawning and boundary management
 */

import { randomInt, positionsEqual } from './utils.js';

export class Grid {
    /**
     * Creates a new Grid instance
     * @param {number} width - Grid width in cells
     * @param {number} height - Grid height in cells
     */
    constructor(width, height) {
        this.width = width;
        this.height = height;
        this.food = null;
    }

    /**
     * Gets the grid width
     * @returns {number} - Grid width
     */
    getWidth() {
        return this.width;
    }

    /**
     * Gets the grid height
     * @returns {number} - Grid height
     */
    getHeight() {
        return this.height;
    }

    /**
     * Gets the current food position
     * @returns {Object|null} - Food position {x, y} or null
     */
    getFood() {
        return this.food;
    }

    /**
     * Spawns food at a random position not occupied by the snake
     * @param {Array} snakeBody - Array of snake body segments
     * @returns {Object} - Food position {x, y}
     */
    spawnFood(snakeBody) {
        const availablePositions = [];

        // Find all positions not occupied by the snake
        for (let x = 0; x < this.width; x++) {
            for (let y = 0; y < this.height; y++) {
                const position = { x, y };
                const occupied = snakeBody.some(segment =>
                    positionsEqual(segment, position)
                );

                if (!occupied) {
                    availablePositions.push(position);
                }
            }
        }

        // If no available positions (snake fills entire grid), return null
        if (availablePositions.length === 0) {
            this.food = null;
            return null;
        }

        // Select random position from available positions
        const randomIndex = randomInt(0, availablePositions.length - 1);
        this.food = availablePositions[randomIndex];

        return this.food;
    }

    /**
     * Checks if a position is within grid bounds
     * @param {Object} position - Position to check {x, y}
     * @returns {boolean} - True if position is within bounds
     */
    isInBounds(position) {
        return (
            position.x >= 0 &&
            position.x < this.width &&
            position.y >= 0 &&
            position.y < this.height
        );
    }

    /**
     * Checks if a position is at the food location
     * @param {Object} position - Position to check {x, y}
     * @returns {boolean} - True if position has food
     */
    hasFood(position) {
        return this.food && positionsEqual(position, this.food);
    }

    /**
     * Removes the current food
     */
    removeFood() {
        this.food = null;
    }

    /**
     * Clears the grid
     */
    clear() {
        this.food = null;
    }

    /**
     * Gets the total number of cells in the grid
     * @returns {number} - Total cells
     */
    getTotalCells() {
        return this.width * this.height;
    }

    /**
     * Calculates grid coverage percentage
     * @param {number} snakeLength - Length of the snake
     * @returns {number} - Coverage percentage (0-100)
     */
    getCoveragePercentage(snakeLength) {
        return Math.round((snakeLength / this.getTotalCells()) * 100);
    }

    /**
     * Serializes the grid state for saving
     * @returns {Object} - Serialized state
     */
    serialize() {
        return {
            width: this.width,
            height: this.height,
            food: this.food ? { ...this.food } : null,
        };
    }

    /**
     * Deserializes and restores grid state
     * @param {Object} state - Serialized state
     */
    deserialize(state) {
        this.width = state.width;
        this.height = state.height;
        this.food = state.food ? { ...state.food } : null;
    }
}

export default Grid;
