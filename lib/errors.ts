export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export const notFound = (msg = "Data tidak ditemukan") => new AppError(404, "NOT_FOUND", msg);
export const unauthorized = (msg = "Silakan masuk dulu") => new AppError(401, "UNAUTHORIZED", msg);
export const forbidden = (msg = "Tidak punya akses") => new AppError(403, "FORBIDDEN", msg);
export const badRequest = (msg: string, code = "BAD_REQUEST") => new AppError(400, code, msg);
export const conflict = (code: string, msg: string) => new AppError(409, code, msg);
