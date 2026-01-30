/**
 * Google Calendar Service
 * Handles Google Calendar API operations for daily challenges and achievements
 */

import { CALENDAR_CONFIG } from '../config.js';
import { logError, formatDate } from '../utils.js';

export class CalendarService {
    constructor(accessToken) {
        this.accessToken = accessToken;
        this.apiEndpoint = CALENDAR_CONFIG.apiEndpoint;
        this.calendarId = CALENDAR_CONFIG.calendarId;
    }

    /**
     * Updates the access token
     * @param {string} token - New access token
     */
    setAccessToken(token) {
        this.accessToken = token;
    }

    /**
     * Makes an API request to Google Calendar
     * @param {string} endpoint - API endpoint
     * @param {Object} options - Fetch options
     * @returns {Promise<Object>} - API response
     */
    async makeRequest(endpoint, options = {}) {
        try {
            const url = `${this.apiEndpoint}${endpoint}`;
            const response = await fetch(url, {
                ...options,
                headers: {
                    'Authorization': `Bearer ${this.accessToken}`,
                    'Content-Type': 'application/json',
                    ...options.headers,
                },
            });

            if (!response.ok) {
                throw new Error(`Calendar API error: ${response.status} ${response.statusText}`);
            }

            return await response.json();
        } catch (error) {
            logError('CalendarService.makeRequest', error);
            throw error;
        }
    }

    /**
     * Gets today's challenge from calendar
     * @returns {Promise<string>} - Challenge description
     */
    async getTodaysChallenge() {
        try {
            const today = new Date();
            const startOfDay = new Date(today.setHours(0, 0, 0, 0)).toISOString();
            const endOfDay = new Date(today.setHours(23, 59, 59, 999)).toISOString();

            const response = await this.makeRequest(
                `/calendars/${this.calendarId}/events?` +
                `timeMin=${encodeURIComponent(startOfDay)}&` +
                `timeMax=${encodeURIComponent(endOfDay)}&` +
                `q=${encodeURIComponent('Snake Challenge')}&` +
                `singleEvents=true`
            );

            if (response.items && response.items.length > 0) {
                return response.items[0].description || this.generateDefaultChallenge();
            }

            return this.generateDefaultChallenge();
        } catch (error) {
            logError('CalendarService.getTodaysChallenge', error);
            return this.generateDefaultChallenge();
        }
    }

    /**
     * Generates a default daily challenge
     * @returns {string} - Challenge description
     */
    generateDefaultChallenge() {
        const challenges = [
            'Reach 200 points today!',
            'Complete 3 games without losing a life',
            'Reach level 5 in a single game',
            'Score 500 points in one session',
            'Play 5 games today',
            'Beat your personal high score',
            'Survive for 2 minutes straight',
            'Collect 50 food items in one game',
        ];

        const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
        return challenges[dayOfYear % challenges.length];
    }

    /**
     * Creates a calendar event for high score
     * @param {number} score - Score achieved
     * @param {number} level - Level reached
     * @returns {Promise<Object>} - Created event
     */
    async recordHighScore(score, level) {
        try {
            const now = new Date();
            const endTime = new Date(now.getTime() + 3600000); // 1 hour later

            const event = {
                summary: `🏆 Snake High Score: ${score}`,
                description: `New personal best in AI-Powered Snake Game!\nScore: ${score}\nLevel: ${level}\nAchieved on: ${formatDate(now)}`,
                start: {
                    dateTime: now.toISOString(),
                    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                },
                end: {
                    dateTime: endTime.toISOString(),
                    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                },
                colorId: '11', // Red color for achievements
            };

            const response = await this.makeRequest(
                `/calendars/${this.calendarId}/events`,
                {
                    method: 'POST',
                    body: JSON.stringify(event),
                }
            );

            return response;
        } catch (error) {
            logError('CalendarService.recordHighScore', error);
            throw error;
        }
    }

    /**
     * Creates a calendar event for achievement
     * @param {Object} achievement - Achievement object
     * @returns {Promise<Object>} - Created event
     */
    async createAchievementEvent(achievement) {
        try {
            const now = new Date();
            const endTime = new Date(now.getTime() + 1800000); // 30 minutes later

            const event = {
                summary: `🎮 Achievement Unlocked: ${achievement.name}`,
                description: `${achievement.description}\n\nUnlocked in AI-Powered Snake Game on ${formatDate(now)}`,
                start: {
                    dateTime: now.toISOString(),
                    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                },
                end: {
                    dateTime: endTime.toISOString(),
                    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                },
                colorId: '9', // Blue color for achievements
            };

            const response = await this.makeRequest(
                `/calendars/${this.calendarId}/events`,
                {
                    method: 'POST',
                    body: JSON.stringify(event),
                }
            );

            return response;
        } catch (error) {
            logError('CalendarService.createAchievementEvent', error);
            throw error;
        }
    }

    /**
     * Schedules a weekly tournament event
     * @returns {Promise<Object>} - Created event
     */
    async scheduleWeeklyTournament() {
        try {
            const now = new Date();
            const nextSunday = new Date(now);
            nextSunday.setDate(now.getDate() + (7 - now.getDay()));
            nextSunday.setHours(18, 0, 0, 0); // 6 PM

            const endTime = new Date(nextSunday.getTime() + 7200000); // 2 hours

            const event = {
                summary: '🏆 Weekly Snake Tournament',
                description: 'Join the weekly Snake game tournament! Compete for the highest score and claim your spot on the leaderboard.\n\nGame: AI-Powered Snake\nPrizes: Bragging rights and leaderboard glory!',
                start: {
                    dateTime: nextSunday.toISOString(),
                    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                },
                end: {
                    dateTime: endTime.toISOString(),
                    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                },
                recurrence: ['RRULE:FREQ=WEEKLY;BYDAY=SU'],
                colorId: '10', // Green color for tournaments
                reminders: {
                    useDefault: false,
                    overrides: [
                        { method: 'popup', minutes: 60 },
                        { method: 'popup', minutes: 10 },
                    ],
                },
            };

            const response = await this.makeRequest(
                `/calendars/${this.calendarId}/events`,
                {
                    method: 'POST',
                    body: JSON.stringify(event),
                }
            );

            return response;
        } catch (error) {
            logError('CalendarService.scheduleWeeklyTournament', error);
            throw error;
        }
    }

    /**
     * Gets upcoming tournament events
     * @returns {Promise<Array>} - Array of tournament events
     */
    async getUpcomingTournaments() {
        try {
            const now = new Date().toISOString();
            const futureDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(); // 30 days ahead

            const response = await this.makeRequest(
                `/calendars/${this.calendarId}/events?` +
                `timeMin=${encodeURIComponent(now)}&` +
                `timeMax=${encodeURIComponent(futureDate)}&` +
                `q=${encodeURIComponent('Snake Tournament')}&` +
                `singleEvents=true&` +
                `orderBy=startTime`
            );

            return response.items || [];
        } catch (error) {
            logError('CalendarService.getUpcomingTournaments', error);
            return [];
        }
    }

    /**
     * Creates a daily challenge event
     * @param {string} challenge - Challenge description
     * @param {Date} date - Date for the challenge
     * @returns {Promise<Object>} - Created event
     */
    async createDailyChallenge(challenge, date = new Date()) {
        try {
            const startOfDay = new Date(date);
            startOfDay.setHours(0, 0, 0, 0);

            const endOfDay = new Date(date);
            endOfDay.setHours(23, 59, 59, 999);

            const event = {
                summary: '🎯 Snake Challenge',
                description: challenge,
                start: {
                    dateTime: startOfDay.toISOString(),
                    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                },
                end: {
                    dateTime: endOfDay.toISOString(),
                    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                },
                colorId: '5', // Yellow color for challenges
            };

            const response = await this.makeRequest(
                `/calendars/${this.calendarId}/events`,
                {
                    method: 'POST',
                    body: JSON.stringify(event),
                }
            );

            return response;
        } catch (error) {
            logError('CalendarService.createDailyChallenge', error);
            throw error;
        }
    }

    /**
     * Validates an event object
     * @param {Object} event - Event to validate
     * @returns {boolean} - True if valid
     */
    validateEvent(event) {
        return (
            event &&
            event.summary &&
            event.start &&
            event.end &&
            (event.start.dateTime || event.start.date) &&
            (event.end.dateTime || event.end.date)
        );
    }
}

export default CalendarService;
