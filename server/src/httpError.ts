// An error that carries an HTTP status code.
// Route handlers throw it (for example `throw new HttpError(404, "Save 7 not found")`)
// and the central error handler turns it into a JSON response.
export class HttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}
