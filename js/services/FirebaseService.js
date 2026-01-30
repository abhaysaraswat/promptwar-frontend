/**
 * Firebase Service
 * Handles all Firebase operations including authentication and Firestore
 */

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js';
import {
    getAuth,
    signInWithPopup,
    GoogleAuthProvider,
    signOut as firebaseSignOut,
    onAuthStateChanged,
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import {
    getFirestore,
    collection,
    doc,
    getDoc,
    setDoc,
    updateDoc,
    deleteDoc,
    query,
    orderBy,
    limit,
    onSnapshot,
    serverTimestamp,
    writeBatch,
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

import { FIREBASE_CONFIG } from '../config.js';
import { logError, retryWithBackoff } from '../utils.js';

export class FirebaseService {
    constructor() {
        this.app = null;
        this.auth = null;
        this.db = null;
        this.currentUser = null;
        this.unsubscribeAuth = null;
        this.unsubscribeLeaderboard = null;
    }

    /**
     * Initializes Firebase
     * @returns {Promise<void>}
     */
    async initialize() {
        try {
            this.app = initializeApp(FIREBASE_CONFIG);
            this.auth = getAuth(this.app);
            this.db = getFirestore(this.app);

            // Listen for auth state changes
            this.unsubscribeAuth = onAuthStateChanged(this.auth, (user) => {
                this.currentUser = user;
                if (this.onAuthStateChange) {
                    this.onAuthStateChange(user);
                }
            });

            console.log('Firebase initialized successfully');
        } catch (error) {
            logError('FirebaseService.initialize', error);
            throw error;
        }
    }

    /**
     * Signs in with Google
     * @returns {Promise<Object>} - User object
     */
    async signInWithGoogle() {
        try {
            const provider = new GoogleAuthProvider();
            provider.addScope('email');
            provider.addScope('profile');
            provider.addScope('https://www.googleapis.com/auth/calendar.events');

            const result = await signInWithPopup(this.auth, provider);
            this.currentUser = result.user;

            // Create or update user profile
            await this.createUserProfile(result.user.uid, {
                displayName: result.user.displayName,
                email: result.user.email,
                photoURL: result.user.photoURL,
            });

            return result.user;
        } catch (error) {
            logError('FirebaseService.signInWithGoogle', error);
            throw error;
        }
    }

    /**
     * Signs out the current user
     * @returns {Promise<void>}
     */
    async signOut() {
        try {
            await firebaseSignOut(this.auth);
            this.currentUser = null;
        } catch (error) {
            logError('FirebaseService.signOut', error);
            throw error;
        }
    }

    /**
     * Gets the current user
     * @returns {Object|null} - Current user or null
     */
    getCurrentUser() {
        return this.currentUser;
    }

    /**
     * Checks if user is authenticated
     * @returns {boolean} - True if authenticated
     */
    isAuthenticated() {
        return this.currentUser !== null;
    }

    /**
     * Creates or updates user profile
     * @param {string} userId - User ID
     * @param {Object} data - Profile data
     * @returns {Promise<void>}
     */
    async createUserProfile(userId, data) {
        try {
            const userRef = doc(this.db, 'users', userId);
            const userDoc = await getDoc(userRef);

            if (userDoc.exists()) {
                // Update existing profile
                await updateDoc(userRef, {
                    ...data,
                    lastPlayed: serverTimestamp(),
                });
            } else {
                // Create new profile
                await setDoc(userRef, {
                    ...data,
                    highScore: 0,
                    gamesPlayed: 0,
                    achievements: [],
                    createdAt: serverTimestamp(),
                    lastPlayed: serverTimestamp(),
                });
            }
        } catch (error) {
            logError('FirebaseService.createUserProfile', error);
            throw error;
        }
    }

    /**
     * Gets user profile
     * @param {string} userId - User ID
     * @returns {Promise<Object|null>} - User profile or null
     */
    async getUserProfile(userId) {
        try {
            const userRef = doc(this.db, 'users', userId);
            const userDoc = await getDoc(userRef);

            if (userDoc.exists()) {
                return { id: userDoc.id, ...userDoc.data() };
            }
            return null;
        } catch (error) {
            logError('FirebaseService.getUserProfile', error);
            throw error;
        }
    }

    /**
     * Updates user profile
     * @param {string} userId - User ID
     * @param {Object} data - Data to update
     * @returns {Promise<void>}
     */
    async updateUserProfile(userId, data) {
        try {
            const userRef = doc(this.db, 'users', userId);
            await updateDoc(userRef, {
                ...data,
                lastPlayed: serverTimestamp(),
            });
        } catch (error) {
            logError('FirebaseService.updateUserProfile', error);
            throw error;
        }
    }

    /**
     * Updates leaderboard with new score
     * @param {string} userId - User ID
     * @param {number} score - Score
     * @param {number} level - Level reached
     * @returns {Promise<void>}
     */
    async updateLeaderboard(userId, score, level) {
        try {
            const leaderboardRef = doc(this.db, 'leaderboard', userId);
            const userProfile = await this.getUserProfile(userId);

            await setDoc(leaderboardRef, {
                displayName: userProfile?.displayName || 'Anonymous',
                photoURL: userProfile?.photoURL || '',
                score,
                level,
                timestamp: serverTimestamp(),
            });

            // Update user's high score if this is better
            if (userProfile && score > (userProfile.highScore || 0)) {
                await this.updateUserProfile(userId, {
                    highScore: score,
                    gamesPlayed: (userProfile.gamesPlayed || 0) + 1,
                });
            }
        } catch (error) {
            logError('FirebaseService.updateLeaderboard', error);
            throw error;
        }
    }

    /**
     * Gets leaderboard with real-time updates
     * @param {number} limitCount - Number of entries to fetch
     * @param {Function} callback - Callback for updates
     * @returns {Function} - Unsubscribe function
     */
    getLeaderboard(limitCount = 10, callback) {
        try {
            const leaderboardRef = collection(this.db, 'leaderboard');
            const q = query(
                leaderboardRef,
                orderBy('score', 'desc'),
                limit(limitCount)
            );

            this.unsubscribeLeaderboard = onSnapshot(
                q,
                (snapshot) => {
                    const leaderboard = [];
                    snapshot.forEach((doc) => {
                        leaderboard.push({ id: doc.id, ...doc.data() });
                    });
                    callback(leaderboard);
                },
                (error) => {
                    logError('FirebaseService.getLeaderboard', error);
                }
            );

            return this.unsubscribeLeaderboard;
        } catch (error) {
            logError('FirebaseService.getLeaderboard', error);
            throw error;
        }
    }

    /**
     * Saves game state
     * @param {string} userId - User ID
     * @param {Object} gameState - Game state to save
     * @returns {Promise<void>}
     */
    async saveGame(userId, gameState) {
        try {
            const saveRef = doc(this.db, 'gameSaves', userId);
            await setDoc(saveRef, {
                ...gameState,
                savedAt: serverTimestamp(),
            });
        } catch (error) {
            logError('FirebaseService.saveGame', error);
            throw error;
        }
    }

    /**
     * Loads game state
     * @param {string} userId - User ID
     * @returns {Promise<Object|null>} - Game state or null
     */
    async loadGame(userId) {
        try {
            const saveRef = doc(this.db, 'gameSaves', userId);
            const saveDoc = await getDoc(saveRef);

            if (saveDoc.exists()) {
                return saveDoc.data();
            }
            return null;
        } catch (error) {
            logError('FirebaseService.loadGame', error);
            throw error;
        }
    }

    /**
     * Deletes game save
     * @param {string} userId - User ID
     * @returns {Promise<void>}
     */
    async deleteGameSave(userId) {
        try {
            const saveRef = doc(this.db, 'gameSaves', userId);
            await deleteDoc(saveRef);
        } catch (error) {
            logError('FirebaseService.deleteGameSave', error);
            throw error;
        }
    }

    /**
     * Performs batch write operations
     * @param {Array} operations - Array of operations
     * @returns {Promise<void>}
     */
    async batchWrite(operations) {
        try {
            const batch = writeBatch(this.db);

            operations.forEach((op) => {
                const docRef = doc(this.db, op.collection, op.id);

                switch (op.type) {
                    case 'set':
                        batch.set(docRef, op.data);
                        break;
                    case 'update':
                        batch.update(docRef, op.data);
                        break;
                    case 'delete':
                        batch.delete(docRef);
                        break;
                }
            });

            await batch.commit();
        } catch (error) {
            logError('FirebaseService.batchWrite', error);
            throw error;
        }
    }

    /**
     * Adds achievement to user profile
     * @param {string} userId - User ID
     * @param {string} achievementId - Achievement ID
     * @returns {Promise<void>}
     */
    async addAchievement(userId, achievementId) {
        try {
            const userProfile = await this.getUserProfile(userId);

            if (userProfile && !userProfile.achievements.includes(achievementId)) {
                const achievements = [...userProfile.achievements, achievementId];
                await this.updateUserProfile(userId, { achievements });
            }
        } catch (error) {
            logError('FirebaseService.addAchievement', error);
            throw error;
        }
    }

    /**
     * Cleans up resources
     */
    destroy() {
        if (this.unsubscribeAuth) {
            this.unsubscribeAuth();
        }
        if (this.unsubscribeLeaderboard) {
            this.unsubscribeLeaderboard();
        }
    }
}

export default FirebaseService;
