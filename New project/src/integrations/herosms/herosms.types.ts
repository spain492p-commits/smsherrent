export interface HeroSmsClientConfig {
  apiKey: string;
  baseUrl: string;
  timeoutMs: number;
}

export interface NumberRental {
  id: number;
  phoneNumber: string;
}

export type RentalStatus =
  | { type: 'WAIT_CODE' }
  | { type: 'OK'; code: string }
  | { type: 'CANCELLED' }
  | { type: 'TIMEOUT' };
