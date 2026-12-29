export class UserError extends Error {
  readonly field: string | undefined;

  constructor(message: string, field?: string) {
    super(message);
    this.name = 'UserError';
    this.field = field;
  }
}

export function messageOf(error: unknown, fallback: string): string {
  if (error instanceof UserError) return error.message;
  console.error(error);
  return fallback;
}
