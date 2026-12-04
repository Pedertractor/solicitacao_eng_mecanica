import type { SolicitationClient, WeldingPriority } from '@/services/solicitation';
import type { Unit } from '@/types/auth';

export type ProcessInstructionDraft = {
  requester: string;
  process: string;
  type: string;
  deliveryDate: string;
  client: SolicitationClient | '';
  allocatedPartNumbers: string[];
  fileLink: string;
  comments: string;
  requiresTooling: boolean;
  executionUnit: Unit | '';
  directTooling: boolean;
  /** Usado apenas na cotação do Dep. Tec. Solda. */
  weldingPriority: WeldingPriority | '';
};

export function emptyProcessInstructionDraft(): ProcessInstructionDraft {
  return {
    requester: '',
    process: '',
    type: '',
    deliveryDate: '',
    client: '',
    allocatedPartNumbers: [],
    fileLink: '',
    comments: '',
    requiresTooling: false,
    executionUnit: '',
    directTooling: false,
    weldingPriority: '',
  };
}
