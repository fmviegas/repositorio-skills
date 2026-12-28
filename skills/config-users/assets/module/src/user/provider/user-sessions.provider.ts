/** As sessões abertas de um usuário, em todos os aparelhos. */
export interface UserSessions {
  endAll(userId: string): Promise<void>;
}
