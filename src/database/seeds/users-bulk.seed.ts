import { AppDataSource } from '../data-source';
import { UserEntity } from '../../modules/users/entities/user.entity';
import { Argon2PasswordHasher } from '../../modules/auth/infrastructure/argon2-password-hasher';

const ROLES: UserEntity['role'][] = [
  'viewer',
  'editor',
  'verifier',
  'admin',
];

async function generateUsers(): Promise<void> {
  const options = AppDataSource.options;

  // Safety: use only the local test database.
  if (
    process.env.NODE_ENV === 'production' ||
    options.type !== 'postgres' ||
    !['localhost', '127.0.0.1', '::1'].includes(
      options.host ?? '',
    ) ||
    options.database !== 'qaryati_test_db'
  ) {
    throw new Error(
      'Users generator must use the local qaryati_test_db.',
    );
  }

  const count = Number(
    process.env.SEED_USER_COUNT ?? '100',
  );

  if (
    !Number.isInteger(count) ||
    count < 1 ||
    count > 10000
  ) {
    throw new Error(
      'SEED_USER_COUNT must be between 1 and 10000.',
    );
  }

  const password = process.env.SEED_USER_PASSWORD;

  if (
    !password ||
    password.length < 12 ||
    password.length > 128
  ) {
    throw new Error(
      'SEED_USER_PASSWORD must contain between 12 and 128 characters.',
    );
  }

  await AppDataSource.initialize();

  try {
    const repository =
      AppDataSource.getRepository(UserEntity);

    const passwordHasher = new Argon2PasswordHasher();

    let created = 0;
    let skipped = 0;

    for (let i = 1; i <= count; i++) {
      const email = `bulk-user-${i}@example.com`;

      const existing = await repository.findOne({
        where: { email },
        withDeleted: true,
      });

      if (existing) {
        skipped++;
        continue;
      }

      const role = ROLES[(i - 1) % ROLES.length];

      const passwordHash =
        await passwordHasher.hash(password);

      const user = repository.create({
        email,
        passwordHash,
        role,
        isActive: true,
      });

      await repository.save(user);

      created++;

      if (created % 100 === 0) {
        console.log(`Created ${created} users...`);
      }
    }

    console.log('\nUsers generator completed.');
    console.log(`Requested: ${count}`);
    console.log(`Created: ${created}`);
    console.log(`Skipped: ${skipped}`);
  } finally {
    await AppDataSource.destroy();
  }
}

generateUsers().catch((error) => {
  console.error('Users generator failed:', error);
  process.exitCode = 1;
});