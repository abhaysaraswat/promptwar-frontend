/**
 * Accessibility Manager
 * Handles accessibility features including color schemes, screen reader support, and keyboard navigation
 */

import { COLOR_SCHEMES, STORAGE_KEYS } from './config.js';
import { getLocalStorage, setLocalStorage } from './utils.js';

export class AccessibilityManager {
    constructor() {
        this.currentColorScheme = getLocalStorage(STORAGE_KEYS.COLOR_SCHEME, 'normal');
        this.announcer = null;
        this.focusTrap = null;
        this.init();
    }

    /**
     * Initializes accessibility features
     */
    init() {
        this.createAnnouncer();
        this.applyColorScheme(this.currentColorScheme);
        this.setupKeyboardNavigation();
    }

    /**
     * Creates screen reader announcer element
     */
    createAnnouncer() {
        this.announcer = document.createElement('div');
        this.announcer.id = 'sr-announcer';
        this.announcer.setAttribute('role', 'status');
        this.announcer.setAttribute('aria-live', 'polite');
        this.announcer.setAttribute('aria-atomic', 'true');
        this.announcer.className = 'sr-only';
        document.body.appendChild(this.announcer);
    }

    /**
     * Announces a message to screen readers
     * @param {string} message - Message to announce
     */
    announce(message) {
        if (!this.announcer) return;

        // Clear previous message
        this.announcer.textContent = '';

        // Set new message after a brief delay to ensure it's announced
        setTimeout(() => {
            this.announcer.textContent = message;
        }, 100);
    }

    /**
     * Announces score update
     * @param {number} score - Current score
     */
    announceScore(score) {
        this.announce(`Score: ${score} points`);
    }

    /**
     * Announces game over
     * @param {string} cause - Cause of death
     * @param {number} score - Final score
     */
    announceGameOver(cause, score) {
        const causeText = cause === 'wall_collision' ? 'hit a wall' : 'collided with yourself';
        this.announce(`Game Over! You ${causeText}. Final score: ${score} points.`);
    }

    /**
     * Announces level up
     * @param {number} level - New level
     */
    announceLevelUp(level) {
        this.announce(`Level up! Now on level ${level}`);
    }

    /**
     * Announces life lost
     * @param {number} livesRemaining - Lives remaining
     */
    announceLifeLost(livesRemaining) {
        this.announce(`Life lost! ${livesRemaining} ${livesRemaining === 1 ? 'life' : 'lives'} remaining`);
    }

    /**
     * Announces food collected
     */
    announceFoodCollected() {
        this.announce('Food collected!');
    }

    /**
     * Sets the color scheme
     * @param {string} scheme - Color scheme name
     */
    setColorScheme(scheme) {
        if (!COLOR_SCHEMES[scheme]) {
            console.warn(`Unknown color scheme: ${scheme}`);
            return;
        }

        this.currentColorScheme = scheme;
        this.applyColorScheme(scheme);
        setLocalStorage(STORAGE_KEYS.COLOR_SCHEME, scheme);

        this.announce(`Color scheme changed to ${scheme}`);
    }

    /**
     * Applies color scheme to CSS variables
     * @param {string} scheme - Color scheme name
     */
    applyColorScheme(scheme) {
        const colors = COLOR_SCHEMES[scheme];
        const root = document.documentElement;

        Object.keys(colors).forEach(key => {
            root.style.setProperty(`--color-${key}`, colors[key]);
        });
    }

    /**
     * Gets the current color scheme
     * @returns {string} - Current color scheme name
     */
    getCurrentColorScheme() {
        return this.currentColorScheme;
    }

    /**
     * Toggles high contrast mode
     */
    toggleHighContrast() {
        document.body.classList.toggle('high-contrast');
        const enabled = document.body.classList.contains('high-contrast');
        this.announce(`High contrast mode ${enabled ? 'enabled' : 'disabled'}`);
    }

    /**
     * Sets font size
     * @param {string} size - Font size ('small', 'medium', 'large')
     */
    setFontSize(size) {
        const sizes = {
            small: '14px',
            medium: '16px',
            large: '18px',
        };

        if (sizes[size]) {
            document.documentElement.style.setProperty('--base-font-size', sizes[size]);
            this.announce(`Font size changed to ${size}`);
        }
    }

    /**
     * Sets up keyboard navigation
     */
    setupKeyboardNavigation() {
        // Add visible focus indicators
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Tab') {
                document.body.classList.add('keyboard-nav');
            }
        });

        document.addEventListener('mousedown', () => {
            document.body.classList.remove('keyboard-nav');
        });

        // Handle Escape key to close modals
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeAllModals();
            }
        });
    }

    /**
     * Sets focus trap for modal
     * @param {HTMLElement} element - Element to trap focus within
     */
    setFocusTrap(element) {
        if (!element) return;

        const focusableElements = element.querySelectorAll(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );

        if (focusableElements.length === 0) return;

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        const handleTabKey = (e) => {
            if (e.key !== 'Tab') return;

            if (e.shiftKey) {
                if (document.activeElement === firstElement) {
                    e.preventDefault();
                    lastElement.focus();
                }
            } else {
                if (document.activeElement === lastElement) {
                    e.preventDefault();
                    firstElement.focus();
                }
            }
        };

        element.addEventListener('keydown', handleTabKey);
        this.focusTrap = { element, handler: handleTabKey };

        // Focus first element
        firstElement.focus();
    }

    /**
     * Removes focus trap
     */
    removeFocusTrap() {
        if (this.focusTrap) {
            this.focusTrap.element.removeEventListener('keydown', this.focusTrap.handler);
            this.focusTrap = null;
        }
    }

    /**
     * Closes all modals
     */
    closeAllModals() {
        const modals = document.querySelectorAll('.modal.active');
        modals.forEach(modal => {
            modal.classList.remove('active');
            modal.setAttribute('aria-hidden', 'true');
        });
        this.removeFocusTrap();
    }

    /**
     * Opens a modal with accessibility support
     * @param {HTMLElement} modal - Modal element
     */
    openModal(modal) {
        if (!modal) return;

        modal.classList.add('active');
        modal.setAttribute('aria-hidden', 'false');
        this.setFocusTrap(modal);
    }

    /**
     * Closes a modal
     * @param {HTMLElement} modal - Modal element
     */
    closeModal(modal) {
        if (!modal) return;

        modal.classList.remove('active');
        modal.setAttribute('aria-hidden', 'true');
        this.removeFocusTrap();
    }

    /**
     * Adds skip to main content link
     */
    addSkipLink() {
        const skipLink = document.createElement('a');
        skipLink.href = '#main-content';
        skipLink.className = 'skip-link';
        skipLink.textContent = 'Skip to main content';
        document.body.insertBefore(skipLink, document.body.firstChild);
    }

    /**
     * Ensures all images have alt text
     */
    ensureAltText() {
        const images = document.querySelectorAll('img:not([alt])');
        images.forEach(img => {
            img.setAttribute('alt', '');
            console.warn('Image without alt text:', img);
        });
    }

    /**
     * Validates ARIA labels
     */
    validateAriaLabels() {
        const interactiveElements = document.querySelectorAll(
            'button:not([aria-label]):not([aria-labelledby]), ' +
            'a:not([aria-label]):not([aria-labelledby])'
        );

        interactiveElements.forEach(element => {
            if (!element.textContent.trim()) {
                console.warn('Interactive element without accessible label:', element);
            }
        });
    }

    /**
     * Gets accessibility status
     * @returns {Object} - Accessibility settings
     */
    getStatus() {
        return {
            colorScheme: this.currentColorScheme,
            highContrast: document.body.classList.contains('high-contrast'),
            keyboardNav: document.body.classList.contains('keyboard-nav'),
        };
    }
}

export default AccessibilityManager;
