import type { UserApprovalStatus, UserDepartment, UserRole } from '@/types/auth';

export const ROLE_BASE_LABELS: Record<UserRole, string> = {
  USER: 'Usuário',
  ADMIN: 'Administrador',
  SUPER_ADMIN: 'Super admin',
};

/** @deprecated Prefer roleLabel(role, department) */
export const formattedRoles: Record<UserRole, string> = ROLE_BASE_LABELS;

export const DEPARTMENT_LABELS: Record<UserDepartment, string> = {
  ENG_MECANICA: 'Engenharia Mecânica',
  DESENVOLVIMENTO_PROCESSOS: 'Desenvolvimento de Processos',
  FERRAMENTARIA: 'Ferramentaria',
  QUALIDADE: 'Qualidade',
  AMOSTRA: 'Amostra',
  COMERCIAL: 'Comercial',
  PCP: 'PCP',
  DEP_TECNICO_SOLDA: 'Dep. Tec. Solda',
};

export const APPROVAL_STATUS_LABELS: Record<UserApprovalStatus, string> = {
  PENDING: 'Aguardando aprovação',
  APPROVED: 'Aprovado',
  REJECTED: 'Recusado',
};

const ADMIN_DEPARTMENT_LABELS: Partial<Record<UserDepartment, string>> = {
  ENG_MECANICA: 'Adm. Engenharia',
  DESENVOLVIMENTO_PROCESSOS: 'Adm. Processos',
  FERRAMENTARIA: 'Adm. Ferramentaria',
  QUALIDADE: 'Adm. Qualidade',
  AMOSTRA: 'Adm. Amostra',
  COMERCIAL: 'Adm. Comercial',
  PCP: 'Adm. PCP',
  DEP_TECNICO_SOLDA: 'Adm. Tec. Solda',
};

export function roleLabel(
  role: string,
  department?: UserDepartment | null,
): string {
  if (role === 'ADMIN' && department) {
    return ADMIN_DEPARTMENT_LABELS[department] ?? 'Administrador';
  }
  return ROLE_BASE_LABELS[role as UserRole] ?? role;
}
