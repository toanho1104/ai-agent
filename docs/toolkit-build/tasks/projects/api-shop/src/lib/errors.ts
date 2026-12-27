/** An error that carries the HTTP status it should be answered with. */
export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
/** 404 for a missing thing. */
export const notFound = (what: string) => new HttpError(404, `${what} not found`);
/** 400 for input the caller got wrong. */
export const badRequest = (why: string) => new HttpError(400, why);
