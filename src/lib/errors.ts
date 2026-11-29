/** Erro de serviço com mensagem pronta para o usuário (em português). */
export class AppError extends Error {
  readonly code: string;
  constructor(message: string, code = 'unknown') {
    super(message);
    this.name = 'AppError';
    this.code = code;
  }
}

interface PostgrestLike {
  message?: string;
  code?: string;
  status?: number;
}

/** Converte erros do Supabase/Postgres em mensagens amigáveis. */
export function toAppError(error: unknown, fallback = 'Algo deu errado. Tente novamente.'): AppError {
  if (error instanceof AppError) return error;
  const e = (error ?? {}) as PostgrestLike;
  const msg = (e.message ?? '').toLowerCase();
  if (e.code === '23503' || msg.includes('violates foreign key')) {
    return new AppError('Este item está em uso e não pode ser excluído.', 'in_use');
  }
  if (e.code === '23505' || msg.includes('duplicate key')) {
    return new AppError('Já existe um registro com esse nome.', 'duplicate');
  }
  if (e.code === '23514' || msg.includes('violates check constraint')) {
    return new AppError('Algum campo está com valor inválido. Confira os dados e tente de novo.', 'invalid');
  }
  if (e.code === '42501' || msg.includes('row-level security') || msg.includes('permission denied')) {
    return new AppError('Você não tem permissão para fazer isso.', 'forbidden');
  }
  if (msg.includes('jwt expired') || e.status === 401) {
    return new AppError('Sua sessão expirou. Entre novamente.', 'session_expired');
  }
  if (msg.includes('failed to fetch') || msg.includes('networkerror') || msg.includes('load failed')) {
    return new AppError('Sem conexão com o servidor. Verifique sua internet e tente de novo.', 'network');
  }
  return new AppError(fallback, 'unknown');
}
