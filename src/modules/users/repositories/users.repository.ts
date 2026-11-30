
import { UserEntity } from '../entities/user.entity';

export abstract class UsersRepository {
  abstract findAll(): Promise<UserEntity[]>;

  abstract findById(id: string): Promise<UserEntity | null>;

  abstract findByEmail(email: string): Promise<UserEntity | null>;

  abstract save(user: UserEntity): Promise<UserEntity>;

  abstract softDelete(id: string): Promise<boolean>;
}
