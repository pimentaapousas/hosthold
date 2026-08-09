/**
 * Erro de aplicação com código estável para o cliente.
 */
export class AppError extends Error {
  /**
   * @param {string} code
   * @param {number} [status=400]
   * @param {unknown} [details]
   */
  constructor(code, status = 400, details) {
    super(code)
    this.name = 'AppError'
    this.code = code
    this.status = status
    this.details = details
  }
}

/**
 * @param {unknown} err
 * @returns {{ status: number, body: { error: string, details?: unknown } }}
 */
export function toErrorResponse(err) {
  if (err instanceof AppError) {
    const body = { error: err.code }
    if (err.details !== undefined) {
      body.details = err.details
    }
    return { status: err.status, body }
  }

  console.error('hosthold-api: erro não tratado:', err)
  return { status: 500, body: { error: 'INTERNAL_ERROR' } }
}
