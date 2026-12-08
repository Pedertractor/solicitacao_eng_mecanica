import type { Team, TeamMember, UserDepartment } from '@/types/auth';
import api from '@/utils/axiosConfig';

const BASE = '/teams';

export interface UpdateTeamMemberPayload {
  notificationEmail?: string | null;
  notifyNewSolicitation?: boolean;
}

export const teamApi = {
  async list(): Promise<Team[]> {
    const { data } = await api.get<{ teams: Team[] }>(BASE);
    return data.teams;
  },

  async updateSetting(
    department: UserDepartment,
    notifyNewSolicitation: boolean,
  ): Promise<void> {
    await api.patch(`${BASE}/${encodeURIComponent(department)}`, {
      notifyNewSolicitation,
    });
  },

  async updateMember(
    userId: string,
    payload: UpdateTeamMemberPayload,
  ): Promise<TeamMember> {
    const { data } = await api.patch<{ member: TeamMember }>(
      `${BASE}/members/${encodeURIComponent(userId)}`,
      payload,
    );
    return data.member;
  },
};
