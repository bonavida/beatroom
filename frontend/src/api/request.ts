/** An answer of the API that is not the one that was asked for. */
export class ApiError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`The API answered ${status}`);
    this.name = "ApiError";
    this.status = status;
  }
}

/** `openapi-fetch` returns errors, but TanStack Query expects them to be thrown. */
export const getData = <Data>({ data, response }: { data?: Data; response: Response }): Data => {
  if (data === undefined) throw new ApiError(response.status);
  return data;
};

export const checkDone = ({ response }: { response: Response }): void => {
  if (!response.ok) throw new ApiError(response.status);
};

export const hasStatus = (error: unknown, ...statuses: number[]): boolean =>
  error instanceof ApiError && statuses.includes(error.status);
