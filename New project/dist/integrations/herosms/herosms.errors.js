"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HeroSmsNoBalanceError = exports.HeroSmsNoNumbersError = exports.HeroSmsValidationError = exports.HeroSmsApiError = exports.HeroSmsError = void 0;
class HeroSmsError extends Error {
    context;
    constructor(message, context) {
        super(message);
        this.context = context;
        this.name = 'HeroSmsError';
        Object.setPrototypeOf(this, new.target.prototype);
    }
}
exports.HeroSmsError = HeroSmsError;
class HeroSmsApiError extends HeroSmsError {
    rawResponse;
    constructor(message, rawResponse, context) {
        super(message, context);
        this.rawResponse = rawResponse;
        this.name = 'HeroSmsApiError';
        Object.setPrototypeOf(this, new.target.prototype);
    }
}
exports.HeroSmsApiError = HeroSmsApiError;
class HeroSmsValidationError extends HeroSmsError {
    constructor(message, context) {
        super(message, context);
        this.name = 'HeroSmsValidationError';
        Object.setPrototypeOf(this, new.target.prototype);
    }
}
exports.HeroSmsValidationError = HeroSmsValidationError;
class HeroSmsNoNumbersError extends HeroSmsError {
    constructor(service) {
        super(`No numbers available for service: ${service}`, { service });
        this.name = 'HeroSmsNoNumbersError';
        Object.setPrototypeOf(this, new.target.prototype);
    }
}
exports.HeroSmsNoNumbersError = HeroSmsNoNumbersError;
class HeroSmsNoBalanceError extends HeroSmsError {
    constructor() {
        super('Insufficient balance');
        this.name = 'HeroSmsNoBalanceError';
        Object.setPrototypeOf(this, new.target.prototype);
    }
}
exports.HeroSmsNoBalanceError = HeroSmsNoBalanceError;
