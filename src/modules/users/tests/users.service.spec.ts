
import { NotFoundException, ConflictException } from '@nestjs/common';
import { UsersService } from '../users.service';
import { UsersRepository } from '../repositories/users.repository';
import { UserEntity } from '../entities/user.entity';

describe('UsersService', () => {
  let service: UsersService;
  let repository: jest.Mocked<UsersRepository>;

  const mockUser = {
    id: 'user-1',
    email: 'sara@example.com',
    passwordHash: 'stored-hash',
    role: 'viewer',
    isActive: true,
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
  } as UserEntity;

  beforeEach(() => {
    repository = {
      findAll: jest.fn(),
      findById: jest.fn(),
      findByEmail: jest.fn(),
      save: jest.fn(),
      softDelete: jest.fn(),
    };

    service = new UsersService(repository);
  });

  it('should return all users without password hashes', async () => {
    repository.findAll.mockResolvedValue([mockUser]);

    const result = await service.findAll();

    expect(result).toHaveLength(1);
    expect(result[0].email).toBe('sara@example.com');
    expect(result[0]).not.toHaveProperty('passwordHash');
  });

  it('should return user by ID without password hash', async () => {
    repository.findById.mockResolvedValue(mockUser);

    const result = await service.findById('user-1');

    expect(result.id).toBe('user-1');
    expect(result).not.toHaveProperty('passwordHash');
  });

  it('should throw 404 when user does not exist', async () => {
    repository.findById.mockResolvedValue(null);

    await expect(
      service.findById('missing-user'),
    ).rejects.toThrow(NotFoundException);
  });


  it('should update user email successfully', async () => {
    repository.findById.mockResolvedValue({ ...mockUser });
    repository.findByEmail.mockResolvedValue(null);
    repository.save.mockImplementation(async (user) => user);

    const result = await service.updateEmail(
      'user-1',
      'new@example.com',
    );

    expect(result.email).toBe('new@example.com');
    expect(repository.save).toHaveBeenCalled();
    expect(result).not.toHaveProperty('passwordHash');
  });

  it('should reject an email already used by another user', async () => {
    repository.findById.mockResolvedValue({ ...mockUser });

    repository.findByEmail.mockResolvedValue({
      ...mockUser,
      id: 'user-2',
      email: 'taken@example.com',
    });

    await expect(
      service.updateEmail('user-1', 'taken@example.com'),
    ).rejects.toThrow(ConflictException);

    expect(repository.save).not.toHaveBeenCalled();
  });


  it('should update user role successfully', async () => {
    repository.findById.mockResolvedValue({ ...mockUser });
    repository.save.mockImplementation(async (user) => user);

    const result = await service.updateRole('user-1', 'admin');

    expect(result.role).toBe('admin');
    expect(repository.save).toHaveBeenCalled();
    expect(result).not.toHaveProperty('passwordHash');
  });

  it('should deactivate a user successfully', async () => {
    repository.findById.mockResolvedValue({ ...mockUser });
    repository.save.mockImplementation(async (user) => user);

    const result = await service.setActiveStatus('user-1', false);

    expect(result.isActive).toBe(false);
    expect(repository.save).toHaveBeenCalled();
  });

  it('should activate a user successfully', async () => {
    repository.findById.mockResolvedValue({
      ...mockUser,
      isActive: false,
    });

    repository.save.mockImplementation(async (user) => user);

    const result = await service.setActiveStatus('user-1', true);

    expect(result.isActive).toBe(true);
    expect(repository.save).toHaveBeenCalled();
  });


  it('should soft delete an existing user', async () => {
    repository.findById.mockResolvedValue({ ...mockUser });
    repository.softDelete.mockResolvedValue(true);

    await expect(
      service.softDelete('user-1'),
    ).resolves.toBeUndefined();

    expect(repository.softDelete).toHaveBeenCalledWith('user-1');
  });

  it('should throw 404 when deleting a non-existing user', async () => {
    repository.findById.mockResolvedValue(null);

    await expect(
      service.softDelete('missing-user'),
    ).rejects.toThrow(NotFoundException);

    expect(repository.softDelete).not.toHaveBeenCalled();
  });


});
