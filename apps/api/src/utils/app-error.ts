import type { ApiErrorDetail } from "@scamshield/shared";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly isOperational: boolean;
  public readonly details?: ApiErrorDetail[];

  constructor(options: {
    message: string;
    statusCode: number;
    code: string;
    isOperational?: boolean;
    details?: ApiErrorDetail[];
  }) {
    super(options.message);
    this.name = "AppError";
    this.statusCode = options.statusCode;
    this.code = options.code;
    this.isOperational = options.isOperational ?? true;
    this.details = options.details;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}
