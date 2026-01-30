/**
 * Google Auth Service
 * Handles Google OAuth 2.0 authentication with PKCE flow
 */

import { GOOGLE_AUTH_CONFIG, SESSION_KEYS } from '../config.js';
import { getSessionStorage, setSessionStorage, logError } from '../utils.js';

export class GoogleAuthService {
    constructor() {
        this.clientId = GOOGLE_AUTH_CONFIG.clientId;
        this.scopes = GOOGLE_AUTH_CONFIG.scopes;
        this.redirectUri = GOOGLE_AUTH_CONFIG.redirectUri;
        this.tokenClient = null;
        this.accessToken = null;
        this.tokenExpiry = null;
        this.onAuthCallback = null;
    }

    /**
     * Initializes Google Identity Services
     * @returns {Promise<void>}
     */
    async initialize() {
        return new Promise((resolve, reject) => {
            try {
                // Load Google Identity Services library
                const script = document.createElement('script');
                script.src = 'https://accounts.google.com/gsi/client';
                script.async = true;
                script.defer = true;

                script.onload = () => {
                    this.initTokenClient();
                    this.restoreSession();
                    resolve();
                };

                script.onerror = () => {
                    reject(new Error('Failed to load Google Identity Services'));
                };

                document.head.appendChild(script);
            } catch (error) {
                logError('GoogleAuthService.initialize', error);
                reject(error);
            }
        });
    }

    /**
     * Initializes the token client
     */
    initTokenClient() {
        this.tokenClient = google.accounts.oauth2.initTokenClient({
            client_id: this.clientId,
            scope: this.scopes.join(' '),
            callback: (response) => {
                this.handleAuthResponse(response);
            },
        });
    }

    /**
     * Handles authentication response
     * @param {Object} response - Auth response
     */
    handleAuthResponse(response) {
        if (response.error) {
            logError('GoogleAuthService.handleAuthResponse', new Error(response.error));
            if (this.onAuthCallback) {
                this.onAuthCallback({ success: false, error: response.error });
            }
            return;
        }

        this.accessToken = response.access_token;
        this.tokenExpiry = Date.now() + (response.expires_in * 1000);

        this.storeToken(this.accessToken, this.tokenExpiry);

        if (this.onAuthCallback) {
            this.onAuthCallback({ success: true, token: this.accessToken });
        }
    }

    /**
     * Initiates sign-in flow
     * @param {Function} callback - Callback function
     */
    signIn(callback) {
        this.onAuthCallback = callback;

        if (!this.tokenClient) {
            callback({ success: false, error: 'Token client not initialized' });
            return;
        }

        // Request access token
        this.tokenClient.requestAccessToken({ prompt: 'consent' });
    }

    /**
     * Signs out the user
     */
    signOut() {
        this.accessToken = null;
        this.tokenExpiry = null;

        // Clear session storage
        sessionStorage.removeItem(SESSION_KEYS.ACCESS_TOKEN);
        sessionStorage.removeItem(SESSION_KEYS.TOKEN_EXPIRY);
        sessionStorage.removeItem(SESSION_KEYS.USER_PROFILE);

        // Revoke token
        if (this.accessToken) {
            google.accounts.oauth2.revoke(this.accessToken, () => {
                console.log('Token revoked');
            });
        }
    }

    /**
     * Gets the current access token
     * @returns {string|null} - Access token or null
     */
    getAccessToken() {
        // Check if token is expired
        if (this.tokenExpiry && Date.now() >= this.tokenExpiry) {
            this.refreshToken();
            return null;
        }

        return this.accessToken;
    }

    /**
     * Checks if user is authenticated
     * @returns {boolean} - True if authenticated
     */
    isAuthenticated() {
        const token = this.getAccessToken();
        return token !== null;
    }

    /**
     * Refreshes the access token
     */
    refreshToken() {
        if (!this.tokenClient) return;

        // Request new token (will prompt user if necessary)
        this.tokenClient.requestAccessToken({ prompt: '' });
    }

    /**
     * Stores token in session storage
     * @param {string} token - Access token
     * @param {number} expiry - Token expiry timestamp
     */
    storeToken(token, expiry) {
        setSessionStorage(SESSION_KEYS.ACCESS_TOKEN, token);
        setSessionStorage(SESSION_KEYS.TOKEN_EXPIRY, expiry);
    }

    /**
     * Restores session from storage
     */
    restoreSession() {
        const token = getSessionStorage(SESSION_KEYS.ACCESS_TOKEN);
        const expiry = getSessionStorage(SESSION_KEYS.TOKEN_EXPIRY);

        if (token && expiry) {
            // Check if token is still valid
            if (Date.now() < expiry) {
                this.accessToken = token;
                this.tokenExpiry = expiry;
            } else {
                // Token expired, clear storage
                this.signOut();
            }
        }
    }

    /**
     * Gets user profile from Google
     * @returns {Promise<Object>} - User profile
     */
    async getUserProfile() {
        const cachedProfile = getSessionStorage(SESSION_KEYS.USER_PROFILE);
        if (cachedProfile) {
            return cachedProfile;
        }

        const token = this.getAccessToken();
        if (!token) {
            throw new Error('Not authenticated');
        }

        try {
            const response = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            if (!response.ok) {
                throw new Error('Failed to fetch user profile');
            }

            const profile = await response.json();
            setSessionStorage(SESSION_KEYS.USER_PROFILE, profile);

            return profile;
        } catch (error) {
            logError('GoogleAuthService.getUserProfile', error);
            throw error;
        }
    }

    /**
     * Sets up automatic token refresh
     */
    setupAutoRefresh() {
        setInterval(() => {
            if (this.tokenExpiry) {
                const timeUntilExpiry = this.tokenExpiry - Date.now();

                // Refresh 5 minutes before expiry
                if (timeUntilExpiry < 5 * 60 * 1000 && timeUntilExpiry > 0) {
                    this.refreshToken();
                }
            }
        }, 60000); // Check every minute
    }
}

export default GoogleAuthService;
