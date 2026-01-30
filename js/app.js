/**
 * Main Application File
 * Orchestrates all services and game logic
 */

import { Game } from './Game.js';
import FirebaseService from './services/FirebaseService.js';
import GeminiService from './services/GeminiService.js';
import CalendarService from './services/CalendarService.js';
import GoogleAuthService from './services/GoogleAuthService.js';
import AccessibilityManager from './accessibility.js';
import { STORAGE_KEYS, ACHIEVEMENTS } from './config.js';
import { getLocalStorage, setLocalStorage } from './utils.js';

class App {
    constructor() {
        // Services
        this.firebaseService = new FirebaseService();
        this.geminiService = new GeminiService();
        this.calendarService = null;
        this.googleAuthService = new GoogleAuthService();
        this.accessibilityManager = new AccessibilityManager();

        // Game instance
        this.game = null;

        // State
        this.currentUser = null;
        this.highScore = getLocalStorage(STORAGE_KEYS.HIGH_SCORE, 0);
        this.achievements = [];

        // DOM elements
        this.elements = {};

        this.init();
    }

    /**
     * Initializes the application
     */
    async init() {
        try {
            // Cache DOM elements
            this.cacheElements();

            // Setup event listeners
            this.setupEventListeners();

            // Initialize services
            await this.initializeServices();

            // Initialize game
            this.initializeGame();

            // Load high score
            this.updateHighScoreDisplay();

            console.log('Application initialized successfully');
        } catch (error) {
            console.error('Failed to initialize application:', error);
            this.showError('Failed to initialize application. Please refresh the page.');
        }
    }

    /**
     * Caches DOM elements
     */
    cacheElements() {
        this.elements = {
            // User section
            userSection: document.getElementById('userSection'),
            signInSection: document.getElementById('signInSection'),
            userAvatar: document.getElementById('userAvatar'),
            userName: document.getElementById('userName'),
            userEmail: document.getElementById('userEmail'),
            signInBtn: document.getElementById('signInBtn'),
            signOutBtn: document.getElementById('signOutBtn'),

            // Challenge
            challengeBanner: document.getElementById('challengeBanner'),
            challengeText: document.getElementById('challengeText'),

            // Stats
            scoreDisplay: document.getElementById('scoreDisplay'),
            levelDisplay: document.getElementById('levelDisplay'),
            livesDisplay: document.getElementById('livesDisplay'),
            highScoreDisplay: document.getElementById('highScoreDisplay'),

            // Controls
            startBtn: document.getElementById('startBtn'),
            pauseBtn: document.getElementById('pauseBtn'),
            hintBtn: document.getElementById('hintBtn'),
            settingsBtn: document.getElementById('settingsBtn'),

            // Canvas
            gameCanvas: document.getElementById('gameCanvas'),

            // Leaderboard
            leaderboardContainer: document.getElementById('leaderboardContainer'),
            activityLog: document.getElementById('activityLog'),

            // Modals
            gameOverModal: document.getElementById('gameOverModal'),
            settingsModal: document.getElementById('settingsModal'),
            finalScore: document.getElementById('finalScore'),
            finalLevel: document.getElementById('finalLevel'),
            aiMessage: document.getElementById('aiMessage'),
            analysisSection: document.getElementById('analysisSection'),
            analysisText: document.getElementById('analysisText'),
            playAgainBtn: document.getElementById('playAgainBtn'),
            viewAnalysisBtn: document.getElementById('viewAnalysisBtn'),

            // Settings
            highContrastToggle: document.getElementById('highContrastToggle'),
        };
    }

    /**
     * Sets up event listeners
     */
    setupEventListeners() {
        // Auth buttons
        this.elements.signInBtn.addEventListener('click', () => this.handleSignIn());
        this.elements.signOutBtn.addEventListener('click', () => this.handleSignOut());

        // Game controls
        this.elements.startBtn.addEventListener('click', () => this.startGame());
        this.elements.pauseBtn.addEventListener('click', () => this.togglePause());
        this.elements.hintBtn.addEventListener('click', () => this.getHint());
        this.elements.settingsBtn.addEventListener('click', () => this.openSettings());

        // Game over modal
        this.elements.playAgainBtn.addEventListener('click', () => {
            this.closeModal(this.elements.gameOverModal);
            this.startGame();
        });
        this.elements.viewAnalysisBtn.addEventListener('click', () => this.showAnalysis());

        // Settings
        this.elements.highContrastToggle.addEventListener('click', () => {
            this.accessibilityManager.toggleHighContrast();
        });

        // Color scheme buttons
        document.querySelectorAll('[data-scheme]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const scheme = e.target.dataset.scheme;
                this.accessibilityManager.setColorScheme(scheme);

                // Update active state
                document.querySelectorAll('[data-scheme]').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
            });
        });

        // Font size buttons
        document.querySelectorAll('[data-size]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const size = e.target.dataset.size;
                this.accessibilityManager.setFontSize(size);

                // Update active state
                document.querySelectorAll('[data-size]').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
            });
        });

        // Modal close buttons
        document.querySelectorAll('.modal-close').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const modal = e.target.closest('.modal');
                this.closeModal(modal);
            });
        });

        // Close modals on background click
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.closeModal(modal);
                }
            });
        });
    }

    /**
     * Initializes all services
     */
    async initializeServices() {
        try {
            // Initialize Firebase
            await this.firebaseService.initialize();

            // Set up auth state listener
            this.firebaseService.onAuthStateChange = (user) => {
                this.handleAuthStateChange(user);
            };

            // Initialize Google Auth
            await this.googleAuthService.initialize();
            this.googleAuthService.setupAutoRefresh();

            // Check if already authenticated
            if (this.googleAuthService.isAuthenticated()) {
                const token = this.googleAuthService.getAccessToken();
                if (token) {
                    this.calendarService = new CalendarService(token);
                    await this.loadDailyChallenge();
                }
            }
        } catch (error) {
            console.error('Failed to initialize services:', error);
        }
    }

    /**
     * Initializes the game
     */
    initializeGame() {
        this.game = new Game(this.elements.gameCanvas, {
            onInit: () => this.logActivity('Game initialized'),
            onStart: () => this.handleGameStart(),
            onUpdate: (state) => this.handleGameUpdate(state),
            onFoodCollected: (data) => this.handleFoodCollected(data),
            onLevelUp: (data) => this.handleLevelUp(data),
            onLifeLost: (data) => this.handleLifeLost(data),
            onGameOver: (data) => this.handleGameOver(data),
            onPause: () => this.handlePause(),
            onResume: () => this.handleResume(),
        });
    }

    /**
     * Handles sign in
     */
    handleSignIn() {
        this.googleAuthService.signIn(async (result) => {
            if (result.success) {
                // Sign in to Firebase with the same Google account
                try {
                    await this.firebaseService.signInWithGoogle();

                    // Initialize calendar service
                    this.calendarService = new CalendarService(result.token);
                    await this.loadDailyChallenge();

                    this.logActivity('Signed in successfully');
                } catch (error) {
                    console.error('Firebase sign in failed:', error);
                    this.showError('Failed to complete sign in');
                }
            } else {
                this.showError('Sign in failed: ' + result.error);
            }
        });
    }

    /**
     * Handles sign out
     */
    async handleSignOut() {
        try {
            await this.firebaseService.signOut();
            this.googleAuthService.signOut();
            this.currentUser = null;
            this.calendarService = null;

            this.elements.userSection.style.display = 'none';
            this.elements.signInSection.style.display = 'block';
            this.elements.challengeBanner.style.display = 'none';
            this.elements.leaderboardContainer.innerHTML = '<p style="text-align: center; color: rgba(255,255,255,0.5);">Sign in to view leaderboard</p>';

            this.logActivity('Signed out');
            this.accessibilityManager.announce('Signed out successfully');
        } catch (error) {
            console.error('Sign out failed:', error);
            this.showError('Failed to sign out');
        }
    }

    /**
     * Handles auth state changes
     */
    async handleAuthStateChange(user) {
        this.currentUser = user;

        if (user) {
            // Update UI with user info
            this.elements.userAvatar.src = user.photoURL || '';
            this.elements.userName.textContent = user.displayName || 'Player';
            this.elements.userEmail.textContent = user.email || '';

            this.elements.userSection.style.display = 'block';
            this.elements.signInSection.style.display = 'none';

            // Load user profile
            const profile = await this.firebaseService.getUserProfile(user.uid);
            if (profile && profile.highScore > this.highScore) {
                this.highScore = profile.highScore;
                this.updateHighScoreDisplay();
            }

            // Load leaderboard
            this.loadLeaderboard();

            this.accessibilityManager.announce(`Signed in as ${user.displayName}`);
        }
    }

    /**
     * Loads daily challenge from calendar
     */
    async loadDailyChallenge() {
        if (!this.calendarService) return;

        try {
            const challenge = await this.calendarService.getTodaysChallenge();
            this.elements.challengeText.textContent = challenge;
            this.elements.challengeBanner.style.display = 'block';
        } catch (error) {
            console.error('Failed to load daily challenge:', error);
        }
    }

    /**
     * Loads leaderboard
     */
    loadLeaderboard() {
        this.firebaseService.getLeaderboard(10, (leaderboard) => {
            this.renderLeaderboard(leaderboard);
        });
    }

    /**
     * Renders leaderboard
     */
    renderLeaderboard(leaderboard) {
        if (leaderboard.length === 0) {
            this.elements.leaderboardContainer.innerHTML = '<p style="text-align: center; color: rgba(255,255,255,0.5);">No scores yet. Be the first!</p>';
            return;
        }

        const html = `
      <ul class="leaderboard-list">
        ${leaderboard.map((entry, index) => `
          <li class="leaderboard-item">
            <span class="leaderboard-rank">#${index + 1}</span>
            ${entry.photoURL ? `<img src="${entry.photoURL}" alt="${entry.displayName}" class="leaderboard-avatar">` : ''}
            <div class="leaderboard-info">
              <div class="leaderboard-name">${entry.displayName}</div>
              <div class="leaderboard-score">${entry.score} pts • Level ${entry.level}</div>
            </div>
          </li>
        `).join('')}
      </ul>
    `;

        this.elements.leaderboardContainer.innerHTML = html;
    }

    /**
     * Starts the game
     */
    startGame() {
        this.game.start();
        this.elements.startBtn.disabled = true;
        this.elements.pauseBtn.disabled = false;
        this.elements.hintBtn.disabled = false;
        this.logActivity('Game started');
    }

    /**
     * Toggles pause
     */
    togglePause() {
        this.game.togglePause();
    }

    /**
     * Gets AI hint
     */
    async getHint() {
        if (this.game.state !== 'playing') return;

        try {
            const gameState = this.game.getGameState();
            const hint = await this.geminiService.getGameplayHint(gameState);

            this.logActivity(`💡 AI Hint: ${hint}`);
            this.accessibilityManager.announce(`Hint: ${hint}`);
        } catch (error) {
            console.error('Failed to get hint:', error);
            this.logActivity('💡 Hint: Focus on planning your path and avoiding tight spaces.');
        }
    }

    /**
     * Opens settings modal
     */
    openSettings() {
        this.accessibilityManager.openModal(this.elements.settingsModal);
    }

    /**
     * Closes a modal
     */
    closeModal(modal) {
        this.accessibilityManager.closeModal(modal);
    }

    /**
     * Handles game start
     */
    handleGameStart() {
        this.elements.pauseBtn.textContent = 'Pause';
        this.logActivity('🎮 New game started!');
    }

    /**
     * Handles game update
     */
    handleGameUpdate(state) {
        this.elements.scoreDisplay.textContent = state.score;
        this.elements.levelDisplay.textContent = state.level;
        this.elements.livesDisplay.textContent = state.lives;
    }

    /**
     * Handles food collected
     */
    handleFoodCollected(data) {
        this.accessibilityManager.announceScore(data.score);
        this.logActivity(`🍎 Food collected! Score: ${data.score}`);
    }

    /**
     * Handles level up
     */
    handleLevelUp(data) {
        this.accessibilityManager.announceLevelUp(data.level);
        this.logActivity(`⬆️ Level up! Now on level ${data.level}`);
    }

    /**
     * Handles life lost
     */
    handleLifeLost(data) {
        this.accessibilityManager.announceLifeLost(data.lives);
        this.logActivity(`💔 Life lost! ${data.lives} remaining`);
    }

    /**
     * Handles game over
     */
    async handleGameOver(sessionData) {
        this.elements.startBtn.disabled = false;
        this.elements.pauseBtn.disabled = true;
        this.elements.hintBtn.disabled = true;

        // Update high score
        if (sessionData.score > this.highScore) {
            this.highScore = sessionData.score;
            setLocalStorage(STORAGE_KEYS.HIGH_SCORE, this.highScore);
            this.updateHighScoreDisplay();

            // Save to Firebase and Calendar if authenticated
            if (this.currentUser) {
                await this.firebaseService.updateLeaderboard(
                    this.currentUser.uid,
                    sessionData.score,
                    sessionData.level
                );

                if (this.calendarService) {
                    try {
                        await this.calendarService.recordHighScore(sessionData.score, sessionData.level);
                    } catch (error) {
                        console.error('Failed to record high score to calendar:', error);
                    }
                }
            }

            this.logActivity(`🏆 New high score: ${sessionData.score}!`);
        }

        // Show game over modal
        this.elements.finalScore.textContent = sessionData.score;
        this.elements.finalLevel.textContent = sessionData.level;

        // Get AI game over message
        try {
            const message = await this.geminiService.getGameOverMessage({
                score: sessionData.score,
                level: sessionData.level,
                deathCause: sessionData.deathCause,
                highScore: this.highScore,
            });
            this.elements.aiMessage.innerHTML = `<p style="font-style: italic;">${message}</p>`;
        } catch (error) {
            this.elements.aiMessage.innerHTML = `<p style="font-style: italic;">Great effort! You scored ${sessionData.score} points. Try again!</p>`;
        }

        // Store session data for analysis
        this.lastSessionData = sessionData;

        this.accessibilityManager.openModal(this.elements.gameOverModal);
        this.accessibilityManager.announceGameOver(sessionData.deathCause, sessionData.score);

        this.logActivity(`💀 Game Over! Final score: ${sessionData.score}`);
    }

    /**
     * Shows gameplay analysis
     */
    async showAnalysis() {
        if (!this.lastSessionData) return;

        try {
            const analysis = await this.geminiService.analyzeGameplay(this.lastSessionData);
            this.elements.analysisText.textContent = analysis;
            this.elements.analysisSection.style.display = 'block';
        } catch (error) {
            this.elements.analysisText.textContent = 'Analysis unavailable. Keep practicing to improve your skills!';
            this.elements.analysisSection.style.display = 'block';
        }
    }

    /**
     * Handles pause
     */
    handlePause() {
        this.elements.pauseBtn.textContent = 'Resume';
        this.logActivity('⏸️ Game paused');
        this.accessibilityManager.announce('Game paused');
    }

    /**
     * Handles resume
     */
    handleResume() {
        this.elements.pauseBtn.textContent = 'Pause';
        this.logActivity('▶️ Game resumed');
        this.accessibilityManager.announce('Game resumed');
    }

    /**
     * Updates high score display
     */
    updateHighScoreDisplay() {
        this.elements.highScoreDisplay.textContent = this.highScore;
    }

    /**
     * Logs activity to the activity log
     */
    logActivity(message) {
        const log = this.elements.activityLog;
        const entry = document.createElement('p');
        entry.style.fontSize = '0.85rem';
        entry.style.marginBottom = '0.5rem';
        entry.style.color = 'rgba(255,255,255,0.8)';

        const time = new Date().toLocaleTimeString();
        entry.textContent = `[${time}] ${message}`;

        log.insertBefore(entry, log.firstChild);

        // Keep only last 10 entries
        while (log.children.length > 10) {
            log.removeChild(log.lastChild);
        }
    }

    /**
     * Shows an error message
     */
    showError(message) {
        this.logActivity(`❌ Error: ${message}`);
        console.error(message);
    }
}

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => new App());
} else {
    new App();
}
