/**
 * Configuration Module
 * Centralizes all configuration and constants for the game
 * Loads environment variables and exports configuration objects
 */

// Game Constants
export const GAME_CONFIG = {
    GRID_WIDTH: 30,
    GRID_HEIGHT: 30,
    CELL_SIZE: 20,
    INITIAL_SPEED: 150, // milliseconds per move
    SPEED_INCREMENT: 10, // speed increase per level
    MIN_SPEED: 50, // fastest possible speed
    INITIAL_LIVES: 3,
    POINTS_PER_FOOD: 10,
    FOODS_PER_LEVEL: 10,
    FPS: 60,
};

// Color Schemes for Accessibility
export const COLOR_SCHEMES = {
    normal: {
        snake: '#00fff7',
        snakeGlow: 'rgba(0, 255, 247, 0.5)',
        food: '#ffff00',
        foodGlow: 'rgba(255, 255, 0, 0.5)',
        obstacle: '#ff0055',
        obstacleGlow: 'rgba(255, 0, 85, 0.5)',
        background: '#0a0a0a',
        grid: '#1a1a2e',
        text: '#ffffff',
    },
    deuteranopia: {
        snake: '#0088ff',
        snakeGlow: 'rgba(0, 136, 255, 0.5)',
        food: '#ffaa00',
        foodGlow: 'rgba(255, 170, 0, 0.5)',
        obstacle: '#cc0000',
        obstacleGlow: 'rgba(204, 0, 0, 0.5)',
        background: '#0a0a0a',
        grid: '#1a1a2e',
        text: '#ffffff',
    },
    protanopia: {
        snake: '#0099ff',
        snakeGlow: 'rgba(0, 153, 255, 0.5)',
        food: '#ff9900',
        foodGlow: 'rgba(255, 153, 0, 0.5)',
        obstacle: '#990000',
        obstacleGlow: 'rgba(153, 0, 0, 0.5)',
        background: '#0a0a0a',
        grid: '#1a1a2e',
        text: '#ffffff',
    },
    tritanopia: {
        snake: '#ff0066',
        snakeGlow: 'rgba(255, 0, 102, 0.5)',
        food: '#00ffcc',
        foodGlow: 'rgba(0, 255, 204, 0.5)',
        obstacle: '#cc0066',
        obstacleGlow: 'rgba(204, 0, 102, 0.5)',
        background: '#0a0a0a',
        grid: '#1a1a2e',
        text: '#ffffff',
    },
};

// Firebase Configuration
// SECURITY: All values must be set in .env file - no fallback values for security
export const FIREBASE_CONFIG = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Gemini AI Configuration
// SECURITY: API key must be set in .env file - no fallback value for security
export const GEMINI_CONFIG = {
    apiKey: import.meta.env.VITE_GEMINI_API_KEY,
    apiEndpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent',
    maxCallsPerSession: 10,
    cacheExpiry: 3600000, // 1 hour in milliseconds
};

// Google OAuth Configuration
// SECURITY: Client ID must be set in .env file - no fallback value for security
export const GOOGLE_AUTH_CONFIG = {
    clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID,
    scopes: [
        'email',
        'profile',
        'https://www.googleapis.com/auth/calendar.events',
    ],
    redirectUri: import.meta.env.VITE_GOOGLE_REDIRECT_URI || window.location.origin,
};

// Google Calendar Configuration
export const CALENDAR_CONFIG = {
    calendarId: import.meta.env.VITE_GOOGLE_CALENDAR_ID || 'primary',
    apiEndpoint: 'https://www.googleapis.com/calendar/v3',
};

// Death Causes (for AI message generation)
export const DEATH_CAUSES = {
    WALL: 'wall_collision',
    SELF: 'self_collision',
};

// Local Storage Keys
export const STORAGE_KEYS = {
    COLOR_SCHEME: 'snake_color_scheme',
    HIGH_SCORE: 'snake_high_score',
    GAME_SPEED: 'snake_game_speed',
    GEMINI_CACHE: 'snake_gemini_cache',
    GEMINI_CALL_COUNT: 'snake_gemini_calls',
    SOUND_ENABLED: 'snake_sound_enabled',
};

// Session Storage Keys
export const SESSION_KEYS = {
    ACCESS_TOKEN: 'google_access_token',
    TOKEN_EXPIRY: 'token_expiry',
    USER_PROFILE: 'user_profile',
};

// Achievement Types
export const ACHIEVEMENTS = {
    FIRST_GAME: { id: 'first_game', name: 'First Steps', description: 'Play your first game' },
    SCORE_100: { id: 'score_100', name: 'Century', description: 'Reach 100 points' },
    SCORE_500: { id: 'score_500', name: 'High Roller', description: 'Reach 500 points' },
    SCORE_1000: { id: 'score_1000', name: 'Master', description: 'Reach 1000 points' },
    LEVEL_5: { id: 'level_5', name: 'Rising Star', description: 'Reach level 5' },
    LEVEL_10: { id: 'level_10', name: 'Expert', description: 'Reach level 10' },
    NO_DEATH_3: { id: 'no_death_3', name: 'Survivor', description: 'Play 3 games without dying' },
    PERFECT_GAME: { id: 'perfect_game', name: 'Perfectionist', description: 'Complete a level without losing a life' },
};

// API Rate Limiting
export const RATE_LIMITS = {
    GEMINI_CALLS_PER_SESSION: 10,
    FIRESTORE_BATCH_SIZE: 500,
    LEADERBOARD_LIMIT: 10,
};

export default {
    GAME_CONFIG,
    COLOR_SCHEMES,
    FIREBASE_CONFIG,
    GEMINI_CONFIG,
    GOOGLE_AUTH_CONFIG,
    CALENDAR_CONFIG,
    DEATH_CAUSES,
    STORAGE_KEYS,
    SESSION_KEYS,
    ACHIEVEMENTS,
    RATE_LIMITS,
};
