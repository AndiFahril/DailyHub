export class AppError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
  ) {
    super(message)
  }
}
export function unauthorized() {
  return new AppError(401, 'SESSION', 'Sesi berakhir. Silakan masuk kembali.')
}
export const conflict = () =>
  new AppError(409, 'CONFLICT', 'Data sudah berubah. Muat ulang sebelum menyunting lagi.')
export const bad = (message: string) => new AppError(400, 'INVALID', message)
