import axios, { type AxiosInstance } from 'axios';
import { HeroSmsApiError, HeroSmsNoBalanceError, HeroSmsNoNumbersError } from './herosms.errors';
import type { HeroSmsClientConfig, NumberRental, RentalStatus } from './herosms.types';
import { normalizeQueryParams, type QueryValue } from '../../utils/query';

export class HeroSmsClient {
  private readonly http: AxiosInstance;
  private readonly apiKey: string;

  public constructor(config: HeroSmsClientConfig) {
    this.apiKey = config.apiKey;
    this.http = axios.create({
      baseURL: config.baseUrl,
      timeout: config.timeoutMs,
    });
  }

  private async request(params: Record<string, QueryValue>): Promise<string> {
    const normalized = normalizeQueryParams({ ...params, api_key: this.apiKey });
    const response = await this.http.get<unknown>('', {
      params: normalized,
      responseType: 'text',
    });
    return String(response.data).trim();
  }

  public async getBalance(): Promise<number> {
    const raw = await this.request({ action: 'getBalance' });

    if (raw === 'BAD_KEY') {
      throw new HeroSmsApiError('Invalid API key', raw);
    }

    const match = /^ACCESS_BALANCE:(.+)$/.exec(raw);
    const valueStr = match?.[1];
    if (!valueStr) {
      throw new HeroSmsApiError(`Unexpected getBalance response: ${raw}`, raw);
    }

    const balance = parseFloat(valueStr);
    if (!Number.isFinite(balance)) {
      throw new HeroSmsApiError(`Invalid balance value: ${valueStr}`, raw);
    }

    return balance;
  }

  public async rentNumber(service: string, country?: number): Promise<NumberRental> {
    const raw = await this.request({
      action: 'getNumber',
      service,
      ...(country !== undefined ? { country } : {}),
    });

    if (raw === 'NO_NUMBERS') throw new HeroSmsNoNumbersError(service);
    if (raw === 'NO_BALANCE') throw new HeroSmsNoBalanceError();
    if (raw === 'BAD_SERVICE') throw new HeroSmsApiError(`Unknown service: ${service}`, raw);
    if (raw === 'BAD_KEY') throw new HeroSmsApiError('Invalid API key', raw);

    const match = /^ACCESS_NUMBER:(\d+):(\d+)$/.exec(raw);
    const idStr = match?.[1];
    const phone = match?.[2];
    if (!idStr || !phone) {
      throw new HeroSmsApiError(`Failed to rent number for "${service}": ${raw}`, raw);
    }

    return { id: parseInt(idStr, 10), phoneNumber: phone };
  }

  public async getStatus(id: number): Promise<RentalStatus> {
    const raw = await this.request({ action: 'getStatus', id: String(id) });

    if (raw === 'STATUS_WAIT_CODE') return { type: 'WAIT_CODE' };
    if (raw === 'STATUS_CANCEL') return { type: 'CANCELLED' };
    if (raw === 'STATUS_TIMEOUT') return { type: 'TIMEOUT' };
    if (raw === 'NO_ACTIVATION') {
      throw new HeroSmsApiError(`Activation not found: ${id}`, raw);
    }

    const match = /^STATUS_OK:(.+)$/.exec(raw);
    const code = match?.[1];
    if (code) return { type: 'OK', code };

    throw new HeroSmsApiError(`Unexpected getStatus response: ${raw}`, raw);
  }

  public async cancelNumber(id: number): Promise<void> {
    const raw = await this.request({ action: 'setStatus', id: String(id), status: '8' });
    if (raw !== 'ACCESS_CANCEL') {
      throw new HeroSmsApiError(`Failed to cancel number ${id}: ${raw}`, raw);
    }
  }

  public async completeNumber(id: number): Promise<void> {
    await this.request({ action: 'setStatus', id: String(id), status: '6' });
  }

  public async requestAnotherCode(id: number): Promise<void> {
    const raw = await this.request({ action: 'setStatus', id: String(id), status: '3' });
    if (raw !== 'ACCESS_RETRY_GET') {
      throw new HeroSmsApiError(`Failed to request another code for ${id}: ${raw}`, raw);
    }
  }
}
