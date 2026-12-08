export const UNIT = ['PEDERTRACTOR', 'TRACTOR'] as const;
export type Unit = (typeof UNIT)[number];

export const USER_ROLES = [
  'SUPER_ADMIN',
  'ADMIN',
  'USER',
] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const USER_DEPARTMENTS = [
  'COMERCIAL',
  'PCP',
  'ENG_MECANICA',
  'DESENVOLVIMENTO_PROCESSOS',
  'FERRAMENTARIA',
  'QUALIDADE',
  'AMOSTRA',
  'DEP_TECNICO_SOLDA',
] as const;
export type UserDepartment = (typeof USER_DEPARTMENTS)[number];

export const USER_APPROVAL_STATUSES = [
  'PENDING',
  'APPROVED',
  'REJECTED',
] as const;
export type UserApprovalStatus = (typeof USER_APPROVAL_STATUSES)[number];

export interface AuthUser {
  id: string;
  cardNumber: string | null;
  unit: Unit;
  name: string | null;
  role: UserRole;
  department: UserDepartment | null;
  approvalStatus: UserApprovalStatus;
  /** Indica que o usuário deve trocar a senha (ex.: primeiro login) */
  mustChangePassword?: boolean;
  /** E-mail para avisos de novas solicitações da área (opcional) */
  notificationEmail?: string | null;
  /** Recebe e-mail de novo chamado do time (configurado pelo admin da equipe) */
  notifyNewSolicitation?: boolean;
  active?: boolean;
  createdAt?: string;
}

export interface TeamMember {
  id: string;
  name: string;
  cardNumber: string;
  unit: Unit;
  role: UserRole;
  department: UserDepartment | null;
  active: boolean;
  notificationEmail: string | null;
  notifyNewSolicitation: boolean;
}

export interface Team {
  department: UserDepartment;
  /** Interruptor geral do time para o e-mail de novo chamado */
  notifyNewSolicitation: boolean;
  members: TeamMember[];
}

export interface ListUser {
  id: string;
  name: string;
  cardNumber: string;
  unit: Unit;
  role: UserRole;
  department: UserDepartment | null;
  approvalStatus: UserApprovalStatus;
  active: boolean;
  createdAt: string;
}

export interface LoginCredentials {
  cardNumber: string;
  unit: Unit;
  password: string;
}

export interface LoginResponse {
  user: AuthUser;
  token: string;
}
