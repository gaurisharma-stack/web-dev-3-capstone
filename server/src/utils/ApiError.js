// Error with an HTTP status. The central error handler turns it into a JSON response.
export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}
