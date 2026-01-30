/**
 * Utility Functions Tests
 */

import { describe, test, expect, beforeEach, afterEach } from '@jest/globals';
import {
    sanitizeInput,
    debounce,
    throttle,
    randomInt,
    clamp,
    positionsEqual,
    distance,
    formatDate,
    formatDuration,
    isValidEmail,
} from '../js/utils.js';

describe('Utility Functions', () => {
    describe('sanitizeInput', () => {
        test('should remove HTML tags', () => {
            const input = '<script>alert("xss")</script>Hello';
            const result = sanitizeInput(input);
            expect(result).not.toContain('<script>');
            expect(result).toContain('Hello');
        });

        test('should handle non-string input', () => {
            expect(sanitizeInput(123)).toBe('');
            expect(sanitizeInput(null)).toBe('');
            expect(sanitizeInput(undefined)).toBe('');
        });

        test('should preserve safe text', () => {
            const input = 'Hello World!';
            expect(sanitizeInput(input)).toBe(input);
        });
    });

    describe('debounce', () => {
        jest.useFakeTimers();

        test('should debounce function calls', () => {
            const mockFn = jest.fn();
            const debouncedFn = debounce(mockFn, 100);

            debouncedFn();
            debouncedFn();
            debouncedFn();

            expect(mockFn).not.toHaveBeenCalled();

            jest.advanceTimersByTime(100);

            expect(mockFn).toHaveBeenCalledTimes(1);
        });

        test('should pass arguments correctly', () => {
            const mockFn = jest.fn();
            const debouncedFn = debounce(mockFn, 100);

            debouncedFn('arg1', 'arg2');

            jest.advanceTimersByTime(100);

            expect(mockFn).toHaveBeenCalledWith('arg1', 'arg2');
        });
    });

    describe('throttle', () => {
        jest.useFakeTimers();

        test('should throttle function calls', () => {
            const mockFn = jest.fn();
            const throttledFn = throttle(mockFn, 100);

            throttledFn();
            throttledFn();
            throttledFn();

            expect(mockFn).toHaveBeenCalledTimes(1);

            jest.advanceTimersByTime(100);

            throttledFn();

            expect(mockFn).toHaveBeenCalledTimes(2);
        });
    });

    describe('randomInt', () => {
        test('should return integer within range', () => {
            for (let i = 0; i < 100; i++) {
                const result = randomInt(1, 10);
                expect(result).toBeGreaterThanOrEqual(1);
                expect(result).toBeLessThanOrEqual(10);
                expect(Number.isInteger(result)).toBe(true);
            }
        });

        test('should handle min === max', () => {
            expect(randomInt(5, 5)).toBe(5);
        });
    });

    describe('clamp', () => {
        test('should clamp value to min', () => {
            expect(clamp(-5, 0, 10)).toBe(0);
        });

        test('should clamp value to max', () => {
            expect(clamp(15, 0, 10)).toBe(10);
        });

        test('should not clamp value within range', () => {
            expect(clamp(5, 0, 10)).toBe(5);
        });
    });

    describe('positionsEqual', () => {
        test('should return true for equal positions', () => {
            expect(positionsEqual({ x: 5, y: 10 }, { x: 5, y: 10 })).toBe(true);
        });

        test('should return false for different positions', () => {
            expect(positionsEqual({ x: 5, y: 10 }, { x: 5, y: 11 })).toBe(false);
            expect(positionsEqual({ x: 5, y: 10 }, { x: 6, y: 10 })).toBe(false);
        });
    });

    describe('distance', () => {
        test('should calculate distance correctly', () => {
            const result = distance({ x: 0, y: 0 }, { x: 3, y: 4 });
            expect(result).toBe(5);
        });

        test('should return 0 for same position', () => {
            const result = distance({ x: 5, y: 5 }, { x: 5, y: 5 });
            expect(result).toBe(0);
        });
    });

    describe('formatDate', () => {
        test('should format Date object', () => {
            const date = new Date('2024-01-15T12:00:00');
            const result = formatDate(date);
            expect(result).toContain('Jan');
            expect(result).toContain('15');
            expect(result).toContain('2024');
        });

        test('should format timestamp', () => {
            const timestamp = new Date('2024-01-15T12:00:00').getTime();
            const result = formatDate(timestamp);
            expect(result).toContain('Jan');
        });
    });

    describe('formatDuration', () => {
        test('should format seconds', () => {
            expect(formatDuration(5000)).toBe('5s');
        });

        test('should format minutes and seconds', () => {
            expect(formatDuration(125000)).toBe('2m 5s');
        });

        test('should format hours and minutes', () => {
            expect(formatDuration(3665000)).toBe('1h 1m');
        });
    });

    describe('isValidEmail', () => {
        test('should validate correct emails', () => {
            expect(isValidEmail('test@example.com')).toBe(true);
            expect(isValidEmail('user.name@domain.co.uk')).toBe(true);
        });

        test('should reject invalid emails', () => {
            expect(isValidEmail('invalid')).toBe(false);
            expect(isValidEmail('invalid@')).toBe(false);
            expect(isValidEmail('@domain.com')).toBe(false);
            expect(isValidEmail('test@.com')).toBe(false);
        });
    });
});
