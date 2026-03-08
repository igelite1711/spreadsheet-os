import { describe, it, expect } from 'vitest';
import { transformData, filterRecords, toCRMData, toDashboardData } from './dataTransformer.js';

describe('dataTransformer', () => {
    describe('transformData', () => {
        it('creates schema and record array from headers and rows', () => {
            const headers = ['Name', 'Age'];
            const rows = [['Alice', '25'], ['Bob', '30']];

            const { schema, records } = transformData(headers, rows);

            expect(schema.length).toBe(2);
            expect(schema[0].header).toBe('Name');
            expect(records.length).toBe(2);
            expect(records[0].Name).toBe('Alice');
            expect(records[0]._id).toBeDefined();
        });
    });

    describe('filterRecords', () => {
        it('filters records by search query case-insensitively', () => {
            const records = [
                { Name: 'Alice Smith', Role: 'Admin' },
                { Name: 'Bob Jones', Role: 'User' }
            ];

            const result = filterRecords(records, 'alice');
            expect(result.length).toBe(1);
            expect(result[0].Name).toBe('Alice Smith');
        });

        it('returns all records if query is empty', () => {
            const records = [{ id: 1 }, { id: 2 }];
            expect(filterRecords(records, '').length).toBe(2);
        });
    });

    describe('toCRMData', () => {
        it('extracts contacts, total value, and status distributions', () => {
            const schema = [
                { header: 'Name', type: 'name' },
                { header: 'Status', type: 'status' },
                { header: 'Amount', type: 'money' }
            ];
            const records = [
                { _id: '1', Name: 'Alice', Status: 'Won', Amount: '$1000' },
                { _id: '2', Name: 'Bob', Status: 'New', Amount: '$500' }
            ];

            const result = toCRMData(records, schema);

            expect(result.contacts.length).toBe(2);
            expect(result.totalValue).toBe(1500); // 1000 + 500 parsed
            expect(result.byStatus['Won']).toBe(1);
        });
    });

    describe('toDashboardData', () => {
        it('aggregates metrics properly', () => {
            const schema = [
                { header: 'Revenue', type: 'money' },
                { header: 'Count', type: 'number' }
            ];
            const records = [
                { Revenue: '100', Count: '1' },
                { Revenue: '200', Count: '3' }
            ];

            const result = toDashboardData(records, schema);

            expect(result.metrics.length).toBe(2);

            const revMetric = result.metrics.find(m => m.label === 'Revenue');
            expect(revMetric.total).toBe(300);
            expect(revMetric.avg).toBe(150);
            expect(revMetric.max).toBe(200);

            const countMetric = result.metrics.find(m => m.label === 'Count');
            expect(countMetric.total).toBe(4);
        });
    });
});
