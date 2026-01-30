/**
 * Gemini AI Service
 * Handles all Gemini API operations with rate limiting and caching
 */

import { GEMINI_CONFIG, STORAGE_KEYS } from '../config.js';
import { sanitizeInput, getLocalStorage, setLocalStorage, logError } from '../utils.js';

export class GeminiService {
    constructor() {
        this.apiKey = GEMINI_CONFIG.apiKey;
        this.apiEndpoint = GEMINI_CONFIG.apiEndpoint;
        this.callCount = this.getCallCount();
        this.cache = this.loadCache();
    }

    /**
     * Gets the current call count for this session
     * @returns {number} - Call count
     */
    getCallCount() {
        const count = sessionStorage.getItem(STORAGE_KEYS.GEMINI_CALL_COUNT);
        return count ? parseInt(count, 10) : 0;
    }

    /**
     * Increments the call count
     */
    incrementCallCount() {
        this.callCount++;
        sessionStorage.setItem(STORAGE_KEYS.GEMINI_CALL_COUNT, this.callCount.toString());
    }

    /**
     * Checks if rate limit has been reached
     * @returns {boolean} - True if limit reached
     */
    isRateLimited() {
        return this.callCount >= GEMINI_CONFIG.maxCallsPerSession;
    }

    /**
     * Loads cache from localStorage
     * @returns {Object} - Cache object
     */
    loadCache() {
        return getLocalStorage(STORAGE_KEYS.GEMINI_CACHE, {});
    }

    /**
     * Saves cache to localStorage
     */
    saveCache() {
        setLocalStorage(STORAGE_KEYS.GEMINI_CACHE, this.cache);
    }

    /**
     * Gets cached response if available and not expired
     * @param {string} key - Cache key
     * @returns {string|null} - Cached response or null
     */
    getCachedResponse(key) {
        const cached = this.cache[key];

        if (!cached) return null;

        const now = Date.now();
        if (now - cached.timestamp > GEMINI_CONFIG.cacheExpiry) {
            delete this.cache[key];
            this.saveCache();
            return null;
        }

        return cached.response;
    }

    /**
     * Caches a response
     * @param {string} key - Cache key
     * @param {string} response - Response to cache
     */
    cacheResponse(key, response) {
        this.cache[key] = {
            response,
            timestamp: Date.now(),
        };
        this.saveCache();
    }

    /**
     * Calls the Gemini API
     * @param {string} prompt - Prompt to send
     * @returns {Promise<string>} - AI response
     */
    async callAPI(prompt) {
        try {
            const response = await fetch(`${this.apiEndpoint}?key=${this.apiKey}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    contents: [{
                        parts: [{
                            text: sanitizeInput(prompt),
                        }],
                    }],
                    generationConfig: {
                        temperature: 0.9,
                        topK: 1,
                        topP: 1,
                        maxOutputTokens: 200,
                    },
                }),
            });

            if (!response.ok) {
                throw new Error(`API request failed: ${response.status} ${response.statusText}`);
            }

            const data = await response.json();

            if (!data.candidates || data.candidates.length === 0) {
                throw new Error('No response from API');
            }

            const text = data.candidates[0].content.parts[0].text;
            return this.sanitizeResponse(text);
        } catch (error) {
            logError('GeminiService.callAPI', error);
            throw error;
        }
    }

    /**
     * Sanitizes AI response to prevent XSS
     * @param {string} text - Text to sanitize
     * @returns {string} - Sanitized text
     */
    sanitizeResponse(text) {
        // Remove any HTML tags
        const div = document.createElement('div');
        div.textContent = text;
        return div.textContent.trim();
    }

    /**
     * Gets a game over message based on game data
     * @param {Object} gameData - Game data
     * @returns {Promise<string>} - Game over message
     */
    async getGameOverMessage(gameData) {
        const cacheKey = `gameover_${gameData.deathCause}_${Math.floor(gameData.score / 100)}`;

        // Check cache first
        const cached = this.getCachedResponse(cacheKey);
        if (cached) {
            return cached;
        }

        // Check rate limit
        if (this.isRateLimited()) {
            return this.getFallbackMessage('gameover', gameData);
        }

        try {
            const prompt = `Generate a witty, encouraging game-over message for a Snake game player.
Score: ${gameData.score}
Level: ${gameData.level}
Death cause: ${gameData.deathCause === 'wall_collision' ? 'hit a wall' : 'collided with themselves'}
Previous high score: ${gameData.highScore || 0}
Keep it under 50 words, friendly and motivating tone. Don't use emojis.`;

            this.incrementCallCount();
            const response = await this.callAPI(prompt);

            // Cache the response
            this.cacheResponse(cacheKey, response);

            return response;
        } catch (error) {
            logError('GeminiService.getGameOverMessage', error);
            return this.getFallbackMessage('gameover', gameData);
        }
    }

    /**
     * Gets a gameplay hint based on game state
     * @param {Object} gameState - Current game state
     * @returns {Promise<string>} - Hint message
     */
    async getGameplayHint(gameState) {
        const cacheKey = `hint_${gameState.snakeLength}_${gameState.gridCoverage}`;

        // Check cache first
        const cached = this.getCachedResponse(cacheKey);
        if (cached) {
            return cached;
        }

        // Check rate limit
        if (this.isRateLimited()) {
            return this.getFallbackMessage('hint', gameState);
        }

        try {
            const prompt = `Provide a strategic tip for Snake game based on:
Current snake length: ${gameState.snakeLength}
Grid coverage: ${gameState.gridCoverage}%
Level: ${gameState.level}
Give ONE specific, actionable tip in 30 words or less. Be concise and helpful.`;

            this.incrementCallCount();
            const response = await this.callAPI(prompt);

            // Cache the response
            this.cacheResponse(cacheKey, response);

            return response;
        } catch (error) {
            logError('GeminiService.getGameplayHint', error);
            return this.getFallbackMessage('hint', gameState);
        }
    }

    /**
     * Analyzes gameplay session
     * @param {Object} sessionData - Session data
     * @returns {Promise<string>} - Analysis
     */
    async analyzeGameplay(sessionData) {
        // Check rate limit
        if (this.isRateLimited()) {
            return this.getFallbackMessage('analysis', sessionData);
        }

        try {
            const deathReasons = sessionData.deaths.map(d => d.cause).join(', ');
            const avgTime = sessionData.deaths.length > 0
                ? Math.round(sessionData.deaths.reduce((sum, d) => sum + d.time, 0) / sessionData.deaths.length / 1000)
                : 0;

            const prompt = `Analyze this Snake game session:
- Deaths: ${sessionData.deaths.length} (${deathReasons})
- Average survival: ${avgTime}s
- Final score: ${sessionData.score}
- Movement pattern: up=${sessionData.movements.up}, down=${sessionData.movements.down}, left=${sessionData.movements.left}, right=${sessionData.movements.right}
Provide 2-3 improvement suggestions in 60 words or less.`;

            this.incrementCallCount();
            const response = await this.callAPI(prompt);

            return response;
        } catch (error) {
            logError('GeminiService.analyzeGameplay', error);
            return this.getFallbackMessage('analysis', sessionData);
        }
    }

    /**
     * Suggests difficulty based on player stats
     * @param {Object} playerStats - Player statistics
     * @returns {Promise<Object>} - Difficulty suggestion
     */
    async suggestDifficulty(playerStats) {
        // Check rate limit
        if (this.isRateLimited()) {
            return {
                difficulty: 'normal',
                reason: 'Standard difficulty recommended.',
            };
        }

        try {
            const winRate = playerStats.gamesPlayed > 0
                ? Math.round((playerStats.wins / playerStats.gamesPlayed) * 100)
                : 0;

            const prompt = `Based on player stats:
Win rate: ${winRate}%
Average score: ${playerStats.avgScore || 0}
Games played: ${playerStats.gamesPlayed}
Suggest: easy, normal, hard, or expert difficulty with brief reason (20 words max).
Format: "DIFFICULTY: reason"`;

            this.incrementCallCount();
            const response = await this.callAPI(prompt);

            return this.parseDifficultyResponse(response);
        } catch (error) {
            logError('GeminiService.suggestDifficulty', error);
            return {
                difficulty: 'normal',
                reason: 'Standard difficulty recommended.',
            };
        }
    }

    /**
     * Parses difficulty response
     * @param {string} response - AI response
     * @returns {Object} - Parsed difficulty
     */
    parseDifficultyResponse(response) {
        const match = response.match(/(easy|normal|hard|expert):\s*(.+)/i);

        if (match) {
            return {
                difficulty: match[1].toLowerCase(),
                reason: match[2].trim(),
            };
        }

        return {
            difficulty: 'normal',
            reason: response,
        };
    }

    /**
     * Gets fallback message when API is unavailable
     * @param {string} type - Message type
     * @param {Object} data - Context data
     * @returns {string} - Fallback message
     */
    getFallbackMessage(type, data) {
        const fallbacks = {
            gameover: [
                `Game Over! You scored ${data.score} points. Keep practicing!`,
                `Nice try! ${data.score} points is a solid effort. Try again!`,
                `You reached level ${data.level}! Can you beat your score?`,
                `${data.score} points! Every game makes you better. Go again!`,
            ],
            hint: [
                'Try to plan your path ahead and avoid trapping yourself in corners.',
                'Keep the snake moving in wide circles to maintain control.',
                'Focus on the outer edges first, then work your way inward.',
                'Don\'t rush! Take your time to plan each move carefully.',
            ],
            analysis: [
                'Great effort! Focus on planning your moves ahead and avoiding tight spaces.',
                'You\'re improving! Try to maintain more space around your snake\'s head.',
                'Good game! Practice makes perfect. Keep playing to improve your skills.',
            ],
        };

        const messages = fallbacks[type] || ['Keep playing!'];
        return messages[Math.floor(Math.random() * messages.length)];
    }

    /**
     * Resets call count (for new session)
     */
    resetCallCount() {
        this.callCount = 0;
        sessionStorage.setItem(STORAGE_KEYS.GEMINI_CALL_COUNT, '0');
    }

    /**
     * Clears cache
     */
    clearCache() {
        this.cache = {};
        this.saveCache();
    }
}

export default GeminiService;
