// An error that carries an HTTP status code.
// Route handlers throw it (for example `throw new HttpError(404, "Save 7 not found")`)
// and the central error handler turns it into a JSON response.
// `details` is an optional list of specific problems (used for 400 validation errors).
export class HttpError extends Error {
  status: number;
  details?: string[];

  constructor(status: number, message: string, details?: string[]) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.details = details;
  }
}
