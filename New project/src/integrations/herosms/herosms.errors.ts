export class HeroSmsError extends Error {
  public constructor(message: string, public readonly context?: Record<string, unknown>) {
    super(message);
    this.name = 'HeroSmsError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class HeroSmsApiError extends HeroSmsError {
  public constructor(
    message: string,
    public readonly rawResponse?: string,
    context?: Record<string, unknown>,
  ) {
    super(message, context);
    this.name = 'HeroSmsApiError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class HeroSmsValidationError extends HeroSmsError {
  public constructor(message: string, context?: Record<string, unknown>) {
    super(message, context);
    this.name = 'HeroSmsValidationError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class HeroSmsNoNumbersError extends HeroSmsError {
  public constructor(service: string) {
    super(`No numbers available for service: ${service}`, { service });
    this.name = 'HeroSmsNoNumbersError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class HeroSmsNoBalanceError extends HeroSmsError {
  public constructor() {
    super('Insufficient balance');
    this.name = 'HeroSmsNoBalanceError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
