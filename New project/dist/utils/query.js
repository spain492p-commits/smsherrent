"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeQueryParams = normalizeQueryParams;
/**
 * Removes empty query params and normalizes scalar values to strings.
 */
function normalizeQueryParams(params) {
    return Object.entries(params).reduce((acc, [key, value]) => {
        if (value === undefined || value === null) {
            return acc;
        }
        if (typeof value === 'string') {
            const trimmedValue = value.trim();
            if (!trimmedValue) {
                return acc;
            }
            acc[key] = trimmedValue;
            return acc;
        }
        acc[key] = String(value);
        return acc;
    }, {});
}
