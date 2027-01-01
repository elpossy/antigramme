/** Équivalent minimal des exceptions NestJS utilisées par apps/api. */
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export const BadRequest = (m: string) => new HttpError(400, m);
export const Unauthorized = (m = 'Non authentifié') => new HttpError(401, m);
export const Forbidden = (m: string) => new HttpError(403, m);
export const NotFound = (m: string) => new HttpError(404, m);
export const Conflict = (m: string) => new HttpError(409, m);
