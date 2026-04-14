"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.HeroSmsClient = void 0;
const axios_1 = __importDefault(require("axios"));
const herosms_errors_1 = require("./herosms.errors");
const query_1 = require("../../utils/query");
class HeroSmsClient {
    http;
    apiKey;
    constructor(config) {
        this.apiKey = config.apiKey;
        this.http = axios_1.default.create({
            baseURL: config.baseUrl,
            timeout: config.timeoutMs,
        });
    }
    async request(params) {
        const normalized = (0, query_1.normalizeQueryParams)({ ...params, api_key: this.apiKey });
        const response = await this.http.get('', {
            params: normalized,
            responseType: 'text',
        });
        return String(response.data).trim();
    }
    async getBalance() {
        const raw = await this.request({ action: 'getBalance' });
        if (raw === 'BAD_KEY') {
            throw new herosms_errors_1.HeroSmsApiError('Invalid API key', raw);
        }
        const match = /^ACCESS_BALANCE:(.+)$/.exec(raw);
        const valueStr = match?.[1];
        if (!valueStr) {
            throw new herosms_errors_1.HeroSmsApiError(`Unexpected getBalance response: ${raw}`, raw);
        }
        const balance = parseFloat(valueStr);
        if (!Number.isFinite(balance)) {
            throw new herosms_errors_1.HeroSmsApiError(`Invalid balance value: ${valueStr}`, raw);
        }
        return balance;
    }
    async rentNumber(service, country) {
        const raw = await this.request({
            action: 'getNumber',
            service,
            ...(country !== undefined ? { country } : {}),
        });
        if (raw === 'NO_NUMBERS')
            throw new herosms_errors_1.HeroSmsNoNumbersError(service);
        if (raw === 'NO_BALANCE')
            throw new herosms_errors_1.HeroSmsNoBalanceError();
        if (raw === 'BAD_SERVICE')
            throw new herosms_errors_1.HeroSmsApiError(`Unknown service: ${service}`, raw);
        if (raw === 'BAD_KEY')
            throw new herosms_errors_1.HeroSmsApiError('Invalid API key', raw);
        const match = /^ACCESS_NUMBER:(\d+):(\d+)$/.exec(raw);
        const idStr = match?.[1];
        const phone = match?.[2];
        if (!idStr || !phone) {
            throw new herosms_errors_1.HeroSmsApiError(`Failed to rent number for "${service}": ${raw}`, raw);
        }
        return { id: parseInt(idStr, 10), phoneNumber: phone };
    }
    async getStatus(id) {
        const raw = await this.request({ action: 'getStatus', id: String(id) });
        if (raw === 'STATUS_WAIT_CODE')
            return { type: 'WAIT_CODE' };
        if (raw === 'STATUS_CANCEL')
            return { type: 'CANCELLED' };
        if (raw === 'STATUS_TIMEOUT')
            return { type: 'TIMEOUT' };
        if (raw === 'NO_ACTIVATION') {
            throw new herosms_errors_1.HeroSmsApiError(`Activation not found: ${id}`, raw);
        }
        const match = /^STATUS_OK:(.+)$/.exec(raw);
        const code = match?.[1];
        if (code)
            return { type: 'OK', code };
        throw new herosms_errors_1.HeroSmsApiError(`Unexpected getStatus response: ${raw}`, raw);
    }
    async cancelNumber(id) {
        const raw = await this.request({ action: 'setStatus', id: String(id), status: '8' });
        if (raw !== 'ACCESS_CANCEL') {
            throw new herosms_errors_1.HeroSmsApiError(`Failed to cancel number ${id}: ${raw}`, raw);
        }
    }
    async completeNumber(id) {
        await this.request({ action: 'setStatus', id: String(id), status: '6' });
    }
    async requestAnotherCode(id) {
        const raw = await this.request({ action: 'setStatus', id: String(id), status: '3' });
        if (raw !== 'ACCESS_RETRY_GET') {
            throw new herosms_errors_1.HeroSmsApiError(`Failed to request another code for ${id}: ${raw}`, raw);
        }
    }
}
exports.HeroSmsClient = HeroSmsClient;
