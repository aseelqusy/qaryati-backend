
import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { UsersRepository } from './repositories/users.repository';
import { UserEntity } from './entities/user.entity';

export type UserResponse = Pick<
  UserEntity,
  'id' | 'email' | 'role' | 'isActive' | 'createdAt' | 'updatedAt'
>;

@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
  ) {}

  private toResponse(user: UserEntity): UserResponse {
    return {
      id: user.id,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  async findAll(): Promise<UserResponse[]> {
    const users = await this.usersRepository.findAll();

    return users.map((user) => this.toResponse(user));
  }

  async findById(id: string): Promise<UserResponse> {
    const user = await this.usersRepository.findById(id);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.toResponse(user);
  }

  async updateEmail(
    id: string,
    email: string,
  ): Promise<UserResponse> {
    const user = await this.usersRepository.findById(id);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const existingUser =
      await this.usersRepository.findByEmail(email);

    if (existingUser && existingUser.id !== id) {
      throw new ConflictException('Email already in use');
    }

    user.email = email;

    const updatedUser = await this.usersRepository.save(user);

    return this.toResponse(updatedUser);
  }

  async updateRole(
    id: string,
    role: UserEntity['role'],
  ): Promise<UserResponse> {
    const user = await this.usersRepository.findById(id);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    user.role = role;

    const updatedUser = await this.usersRepository.save(user);

    return this.toResponse(updatedUser);
  }

  async setActiveStatus(
    id: string,
    isActive: boolean,
  ): Promise<UserResponse> {
    const user = await this.usersRepository.findById(id);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    user.isActive = isActive;

    const updatedUser = await this.usersRepository.save(user);

    return this.toResponse(updatedUser);
  }

  async softDelete(id: string): Promise<void> {
    const user = await this.usersRepository.findById(id);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const deleted = await this.usersRepository.softDelete(id);

    if (!deleted) {
      throw new NotFoundException('User not found');
    }
  }
}
