import { ConflictError, NotFoundError, type Page, type PageRequest } from '__NAMESPACE__/shared';
import type { User, UserAdminRepository, UserFilter } from '../src/user';

/** Para os testes, com os mesmos erros que a interface promete. */
export class InMemoryUserAdminRepository implements UserAdminRepository {
  readonly saved = new Map<string, User>();

  async create(user: User): Promise<void> {
    this.rejectDuplicate(user);
    this.saved.set(user.id, user);
  }

  async update(user: User): Promise<void> {
    if (!this.saved.has(user.id)) throw new NotFoundError('user.not.found');
    this.rejectDuplicate(user);
    this.saved.set(user.id, user);
  }

  async delete(id: string): Promise<void> {
    if (!this.saved.delete(id)) throw new NotFoundError('user.not.found');
  }

  async findById(id: string): Promise<User | null> {
    return this.saved.get(id) ?? null;
  }

  async findByEmail(email: string): Promise<User | null> {
    return [...this.saved.values()].find(user => user.email === email) ?? null;
  }

  async findPage({ page, size, filter }: PageRequest<User, UserFilter>): Promise<Page<User>> {
    const search = filter?.search?.toLowerCase() ?? '';
    const found = [...this.saved.values()]
      .filter(user => `${user.name} ${user.email}`.toLowerCase().includes(search))
      .sort((a, b) => a.name.localeCompare(b.name));
    const items = found.slice((page - 1) * size, page * size);
    return { items, page, size, total: found.length, totalPages: Math.ceil(found.length / size) };
  }

  private rejectDuplicate(user: User): void {
    const taken = [...this.saved.values()].some(other => other.email === user.email && other.id !== user.id);
    if (taken) throw new ConflictError('user.email.already.in.use');
  }
}
