import { describe, it, expect } from 'vitest';
import { suggestApps, detectColumnType } from './columnDetector.js';

describe('columnDetector', () => {
    describe('detectColumnType', () => {
        it('detects email column correctly', () => {
            const vals = ['test@example.com', 'user@domain.co', 'bob@test.net'];
            expect(detectColumnType('Contact', vals)).toBe('email');

            const headerOnly = [''];
            expect(detectColumnType('Email Address', headerOnly)).toBe('email');
        });

        it('detects money column correctly', () => {
            const vals = ['$1000', '250.50', '€500'];
            expect(detectColumnType('Revenue', vals)).toBe('money');
        });

        it('detects status column correctly', () => {
            const vals = ['New', 'In Progress', 'Done', 'New', 'Done'];
            expect(detectColumnType('Phase', vals)).toBe('status');
        });

        it('defaults to string for unknown data', () => {
            const vals = ['Apple', 'Banana', 'Cherry'];
            expect(detectColumnType('Fruit', vals)).toBe('text');
        });
    });

    describe('suggestApps', () => {
        it('suggests CRM when email, money, and name are present', () => {
            const schema = [
                { header: 'Full Name', type: 'name' },
                { header: 'Work Email', type: 'email' },
                { header: 'Deal Value', type: 'money' }
            ];

            const suggestions = suggestApps(schema);
            expect(suggestions[0].type).toBe('crm');
            expect(suggestions[0].score).toBeGreaterThan(1);
        });

        it('suggests Kanban when status is present', () => {
            const schema = [
                { header: 'Task', type: 'string' },
                { header: 'Status', type: 'status' }
            ];

            const suggestions = suggestApps(schema);
            const kanban = suggestions.find(s => s.type === 'kanban');
            expect(kanban.score).toBeGreaterThan(2);
        });

        it('suggests Dashboard when multiple numbers/money exist', () => {
            const schema = [
                { header: 'Q1', type: 'money' },
                { header: 'Q2', type: 'number' },
                { header: 'Q3', type: 'money' }
            ];

            const suggestions = suggestApps(schema);
            const dash = suggestions.find(s => s.type === 'dashboard');
            expect(dash.score).toBeGreaterThan(1);
        });
    });
});
