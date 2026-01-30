/**
 * Game Class
 * Main game loop and state management
 */

import { Snake } from './Snake.js';
import { Grid } from './Grid.js';
import { GAME_CONFIG, DEATH_CAUSES } from './config.js';
import { debounce } from './utils.js';

export class Game {
    /**
     * Creates a new Game instance
     * @param {HTMLCanvasElement} canvas - Canvas element for rendering
     * @param {Object} callbacks - Callback functions for game events
     */
    constructor(canvas, callbacks = {}) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.callbacks = callbacks;

        // Game state
        this.state = 'idle'; // idle, playing, paused, gameover
        this.score = 0;
        this.level = 1;
        this.lives = GAME_CONFIG.INITIAL_LIVES;
        this.foodsCollected = 0;

        // Game objects
        this.snake = null;
        this.grid = null;

        // Timing
        this.lastMoveTime = 0;
        this.moveInterval = GAME_CONFIG.INITIAL_SPEED;
        this.lastFrameTime = 0;
        this.frameInterval = 1000 / GAME_CONFIG.FPS;
        this.animationId = null;

        // Statistics
        this.startTime = null;
        this.deaths = [];
        this.movements = { up: 0, down: 0, left: 0, right: 0 };

        // Input handling
        this.inputBuffer = [];
        this.maxBufferSize = 2;

        this.init();
    }

    /**
     * Initializes the game
     */
    init() {
        // Create game objects
        this.grid = new Grid(GAME_CONFIG.GRID_WIDTH, GAME_CONFIG.GRID_HEIGHT);
        this.snake = new Snake(
            Math.floor(GAME_CONFIG.GRID_WIDTH / 2),
            Math.floor(GAME_CONFIG.GRID_HEIGHT / 2)
        );

        // Set canvas size
        this.canvas.width = GAME_CONFIG.GRID_WIDTH * GAME_CONFIG.CELL_SIZE;
        this.canvas.height = GAME_CONFIG.GRID_HEIGHT * GAME_CONFIG.CELL_SIZE;

        // Spawn initial food
        this.grid.spawnFood(this.snake.getBody());

        // Setup input handlers
        this.setupInputHandlers();

        // Initial render
        this.render();

        this.triggerCallback('onInit');
    }

    /**
     * Sets up keyboard input handlers
     */
    setupInputHandlers() {
        // Debounced input handler to prevent double-press
        this.handleKeyPress = debounce((e) => {
            if (this.state !== 'playing') return;

            const keyMap = {
                ArrowUp: 'up',
                ArrowDown: 'down',
                ArrowLeft: 'left',
                ArrowRight: 'right',
                w: 'up',
                s: 'down',
                a: 'left',
                d: 'right',
            };

            const direction = keyMap[e.key];
            if (direction) {
                e.preventDefault();
                this.handleInput(direction);
            }

            // Pause/resume
            if (e.key === ' ' || e.key === 'Escape') {
                e.preventDefault();
                this.togglePause();
            }
        }, 50);

        document.addEventListener('keydown', this.handleKeyPress);
    }

    /**
     * Handles directional input with buffering
     * @param {string} direction - Direction to move
     */
    handleInput(direction) {
        // Add to input buffer (allows buffering one move ahead)
        if (this.inputBuffer.length < this.maxBufferSize) {
            this.inputBuffer.push(direction);
        }

        // Track movement statistics
        this.movements[direction]++;
    }

    /**
     * Processes buffered input
     */
    processInput() {
        if (this.inputBuffer.length > 0) {
            const direction = this.inputBuffer.shift();
            this.snake.setDirection(direction);
        }
    }

    /**
     * Starts a new game
     */
    start() {
        this.state = 'playing';
        this.score = 0;
        this.level = 1;
        this.lives = GAME_CONFIG.INITIAL_LIVES;
        this.foodsCollected = 0;
        this.moveInterval = GAME_CONFIG.INITIAL_SPEED;
        this.deaths = [];
        this.movements = { up: 0, down: 0, left: 0, right: 0 };
        this.inputBuffer = [];

        // Reset game objects
        this.snake.reset(
            Math.floor(GAME_CONFIG.GRID_WIDTH / 2),
            Math.floor(GAME_CONFIG.GRID_HEIGHT / 2)
        );
        this.grid.clear();
        this.grid.spawnFood(this.snake.getBody());

        this.startTime = Date.now();
        this.lastMoveTime = 0;

        this.triggerCallback('onStart');
        this.gameLoop(0);
    }

    /**
     * Pauses the game
     */
    pause() {
        if (this.state === 'playing') {
            this.state = 'paused';
            this.triggerCallback('onPause');
        }
    }

    /**
     * Resumes the game
     */
    resume() {
        if (this.state === 'paused') {
            this.state = 'playing';
            this.lastMoveTime = 0; // Reset to prevent immediate move
            this.triggerCallback('onResume');
            this.gameLoop(performance.now());
        }
    }

    /**
     * Toggles pause state
     */
    togglePause() {
        if (this.state === 'playing') {
            this.pause();
        } else if (this.state === 'paused') {
            this.resume();
        }
    }

    /**
     * Main game loop using requestAnimationFrame
     * @param {number} currentTime - Current timestamp
     */
    gameLoop(currentTime) {
        if (this.state !== 'playing') {
            return;
        }

        this.animationId = requestAnimationFrame(this.gameLoop.bind(this));

        // Frame rate limiting
        const deltaTime = currentTime - this.lastFrameTime;
        if (deltaTime < this.frameInterval) {
            return;
        }
        this.lastFrameTime = currentTime - (deltaTime % this.frameInterval);

        // Update game state at move interval
        const timeSinceLastMove = currentTime - this.lastMoveTime;
        if (timeSinceLastMove >= this.moveInterval) {
            this.lastMoveTime = currentTime;
            this.update();
        }

        // Render every frame for smooth animations
        this.render();
    }

    /**
     * Updates game state
     */
    update() {
        // Process input buffer
        this.processInput();

        // Move snake
        this.snake.move();

        // Check collisions
        if (this.checkCollisions()) {
            return; // Game over or life lost
        }

        // Check food collection
        if (this.grid.hasFood(this.snake.getHead())) {
            this.collectFood();
        }

        this.triggerCallback('onUpdate', this.getGameState());
    }

    /**
     * Checks for collisions
     * @returns {boolean} - True if collision occurred
     */
    checkCollisions() {
        // Wall collision
        if (this.snake.checkWallCollision(this.grid.getWidth(), this.grid.getHeight())) {
            this.handleDeath(DEATH_CAUSES.WALL);
            return true;
        }

        // Self collision
        if (this.snake.checkSelfCollision()) {
            this.handleDeath(DEATH_CAUSES.SELF);
            return true;
        }

        return false;
    }

    /**
     * Handles food collection
     */
    collectFood() {
        this.snake.grow();
        this.score += GAME_CONFIG.POINTS_PER_FOOD;
        this.foodsCollected++;

        // Check for level up
        if (this.foodsCollected % GAME_CONFIG.FOODS_PER_LEVEL === 0) {
            this.levelUp();
        }

        // Spawn new food
        this.grid.spawnFood(this.snake.getBody());

        this.triggerCallback('onFoodCollected', {
            score: this.score,
            foodsCollected: this.foodsCollected,
        });
    }

    /**
     * Handles level progression
     */
    levelUp() {
        this.level++;

        // Increase speed (decrease interval)
        this.moveInterval = Math.max(
            GAME_CONFIG.MIN_SPEED,
            this.moveInterval - GAME_CONFIG.SPEED_INCREMENT
        );

        this.triggerCallback('onLevelUp', { level: this.level });
    }

    /**
     * Handles player death
     * @param {string} cause - Cause of death
     */
    handleDeath(cause) {
        this.lives--;
        this.deaths.push({
            cause,
            score: this.score,
            level: this.level,
            time: Date.now() - this.startTime,
        });

        if (this.lives > 0) {
            // Reset snake position but keep score
            this.snake.reset(
                Math.floor(GAME_CONFIG.GRID_WIDTH / 2),
                Math.floor(GAME_CONFIG.GRID_HEIGHT / 2)
            );
            this.grid.spawnFood(this.snake.getBody());
            this.inputBuffer = [];

            this.triggerCallback('onLifeLost', {
                lives: this.lives,
                cause,
            });
        } else {
            this.gameOver(cause);
        }
    }

    /**
     * Handles game over
     * @param {string} cause - Final cause of death
     */
    gameOver(cause) {
        this.state = 'gameover';

        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }

        const sessionData = {
            score: this.score,
            level: this.level,
            deaths: this.deaths,
            deathCause: cause,
            duration: Date.now() - this.startTime,
            movements: this.movements,
            snakeLength: this.snake.getLength(),
            gridCoverage: this.grid.getCoveragePercentage(this.snake.getLength()),
        };

        this.triggerCallback('onGameOver', sessionData);
    }

    /**
     * Renders the game to canvas
     */
    render() {
        // Clear canvas
        this.ctx.fillStyle = '#0a0a0a';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw grid
        this.drawGrid();

        // Draw food
        if (this.grid.getFood()) {
            this.drawFood(this.grid.getFood());
        }

        // Draw snake
        this.drawSnake();
    }

    /**
     * Draws the grid background
     */
    drawGrid() {
        this.ctx.strokeStyle = '#1a1a2e';
        this.ctx.lineWidth = 0.5;

        // Vertical lines
        for (let x = 0; x <= GAME_CONFIG.GRID_WIDTH; x++) {
            this.ctx.beginPath();
            this.ctx.moveTo(x * GAME_CONFIG.CELL_SIZE, 0);
            this.ctx.lineTo(x * GAME_CONFIG.CELL_SIZE, this.canvas.height);
            this.ctx.stroke();
        }

        // Horizontal lines
        for (let y = 0; y <= GAME_CONFIG.GRID_HEIGHT; y++) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y * GAME_CONFIG.CELL_SIZE);
            this.ctx.lineTo(this.canvas.width, y * GAME_CONFIG.CELL_SIZE);
            this.ctx.stroke();
        }
    }

    /**
     * Draws the snake
     */
    drawSnake() {
        const body = this.snake.getBody();

        body.forEach((segment, index) => {
            const x = segment.x * GAME_CONFIG.CELL_SIZE;
            const y = segment.y * GAME_CONFIG.CELL_SIZE;

            // Head is brighter
            const alpha = index === 0 ? 1 : 0.8;

            this.ctx.fillStyle = `rgba(0, 255, 247, ${alpha})`;
            this.ctx.fillRect(
                x + 1,
                y + 1,
                GAME_CONFIG.CELL_SIZE - 2,
                GAME_CONFIG.CELL_SIZE - 2
            );

            // Glow effect for head
            if (index === 0) {
                this.ctx.shadowBlur = 10;
                this.ctx.shadowColor = '#00fff7';
                this.ctx.fillRect(
                    x + 1,
                    y + 1,
                    GAME_CONFIG.CELL_SIZE - 2,
                    GAME_CONFIG.CELL_SIZE - 2
                );
                this.ctx.shadowBlur = 0;
            }
        });
    }

    /**
     * Draws food
     * @param {Object} position - Food position {x, y}
     */
    drawFood(position) {
        const x = position.x * GAME_CONFIG.CELL_SIZE + GAME_CONFIG.CELL_SIZE / 2;
        const y = position.y * GAME_CONFIG.CELL_SIZE + GAME_CONFIG.CELL_SIZE / 2;
        const radius = GAME_CONFIG.CELL_SIZE / 2 - 2;

        // Glow effect
        this.ctx.shadowBlur = 15;
        this.ctx.shadowColor = '#ffff00';

        this.ctx.fillStyle = '#ffff00';
        this.ctx.beginPath();
        this.ctx.arc(x, y, radius, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.shadowBlur = 0;
    }

    /**
     * Gets the current game state
     * @returns {Object} - Current game state
     */
    getGameState() {
        return {
            state: this.state,
            score: this.score,
            level: this.level,
            lives: this.lives,
            foodsCollected: this.foodsCollected,
            snakeLength: this.snake.getLength(),
            gridCoverage: this.grid.getCoveragePercentage(this.snake.getLength()),
        };
    }

    /**
     * Serializes the game state for saving
     * @returns {Object} - Serialized state
     */
    serialize() {
        return {
            score: this.score,
            level: this.level,
            lives: this.lives,
            foodsCollected: this.foodsCollected,
            moveInterval: this.moveInterval,
            snake: this.snake.serialize(),
            grid: this.grid.serialize(),
            deaths: this.deaths,
            movements: this.movements,
            startTime: this.startTime,
        };
    }

    /**
     * Deserializes and restores game state
     * @param {Object} state - Serialized state
     */
    deserialize(state) {
        this.score = state.score;
        this.level = state.level;
        this.lives = state.lives;
        this.foodsCollected = state.foodsCollected;
        this.moveInterval = state.moveInterval;
        this.deaths = state.deaths;
        this.movements = state.movements;
        this.startTime = state.startTime;

        this.snake.deserialize(state.snake);
        this.grid.deserialize(state.grid);

        this.render();
    }

    /**
     * Triggers a callback if defined
     * @param {string} name - Callback name
     * @param {*} data - Data to pass to callback
     */
    triggerCallback(name, data) {
        if (this.callbacks[name] && typeof this.callbacks[name] === 'function') {
            this.callbacks[name](data);
        }
    }

    /**
     * Cleans up resources
     */
    destroy() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }

        document.removeEventListener('keydown', this.handleKeyPress);
    }
}

export default Game;
