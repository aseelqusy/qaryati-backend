import { AppDataSource } from '../data-source';
import { UserEntity } from '../../modules/users/entities/user.entity';
import { Argon2PasswordHasher } from '../../modules/auth/infrastructure/argon2-password-hasher';

const SEED_USERS: {
  email: string;
  role: UserEntity['role'];
}[] = [
  {
    email: 'admin@example.com',
    role: 'admin',
  },
  {
    email: 'editor@example.com',
    role: 'editor',
  },
  {
    email: 'verifier@example.com',
    role: 'verifier',
  },
  {
    email: 'viewer@example.com',
    role: 'viewer',
  },
];

async function seedUsers(): Promise<void> {
  const options = AppDataSource.options;

  if (
    process.env.NODE_ENV === 'production' ||
    options.type !== 'postgres' ||
    !['localhost', '127.0.0.1', '::1'].includes(
      options.host ?? '',
    ) ||
    !['qaryati_db', 'qaryati_test_db'].includes(
      options.database ?? '',
    )
  ) {
    throw new Error(
      'User seeding is allowed only in local development or test databases.',
    );
  }

  const password = process.env.SEED_USER_PASSWORD;

  if (!password || password.length < 12 || password.length > 128) {
    throw new Error(
      'SEED_USER_PASSWORD must contain between 12 and 128 characters.',
    );
  }

  await AppDataSource.initialize();

  try {
    const repository =
      AppDataSource.getRepository(UserEntity);

    const passwordHasher =
      new Argon2PasswordHasher();

    let created = 0;
    let skipped = 0;

    for (const seedUser of SEED_USERS) {
      const existing = await repository.findOne({
        where: {
          email: seedUser.email,
        },
        withDeleted: true,
      });

      if (existing) {
        console.log(`Skipped: ${seedUser.email}`);
        skipped++;
        continue;
      }

      const passwordHash =
        await passwordHasher.hash(password);

      const user = repository.create({
        email: seedUser.email,
        passwordHash,
        role: seedUser.role,
        isActive: true,
      });

      await repository.save(user);

      console.log(
        `Created: ${seedUser.email} (${seedUser.role})`,
      );

      created++;
    }

    console.log('\nUsers seed completed.');
    console.log(`Created: ${created}`);
    console.log(`Skipped: ${skipped}`);
  } finally {
    await AppDataSource.destroy();
  }
}

seedUsers().catch((error) => {
  console.error('Users seed failed:', error);
  process.exitCode = 1;
});