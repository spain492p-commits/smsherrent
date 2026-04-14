"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ensureNonEmptyString = ensureNonEmptyString;
exports.ensurePositiveInteger = ensurePositiveInteger;
exports.ensureOptionalPositiveInteger = ensureOptionalPositiveInteger;
const herosms_errors_1 = require("../integrations/herosms/herosms.errors");
function ensureNonEmptyString(name, value) {
    const normalizedValue = value?.trim();
    if (!normalizedValue) {
        throw new herosms_errors_1.HeroSmsValidationError(`${name} is required`, { field: name });
    }
    return normalizedValue;
}
function ensurePositiveInteger(name, value) {
    if (value === undefined || value === null || !Number.isInteger(value) || value <= 0) {
        throw new herosms_errors_1.HeroSmsValidationError(`${name} must be a positive integer`, { field: name });
    }
    return value;
}
function ensureOptionalPositiveInteger(name, value) {
    if (value === undefined || value === null) {
        return undefined;
    }
    return ensurePositiveInteger(name, value);
}
