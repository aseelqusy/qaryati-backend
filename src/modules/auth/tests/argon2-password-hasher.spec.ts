import {Argon2PasswordHasher} from '../infrastructure/argon2-password-hasher';

describe('Argon2PasswordHasher', () => {

    it( 'should hash a plain password' , async () =>{

        const passwordHasher = new Argon2PasswordHasher();
        const plainPassword = 'password123';
        const passwordHash = await passwordHasher.hash(plainPassword);
        expect(passwordHash).not.toBe(plainPassword);
        expect(passwordHash).toMatch(/^\$argon2id\$/);

});



it( 'should verify a correct password', async () =>{

  const passwordHasher = new  Argon2PasswordHasher();
  const plainPassword ='password123' ;
  const passwordHash = await passwordHasher.hash(plainPassword);
  const isValid = await passwordHasher.verify(
    passwordHash,
    plainPassword,
  );

  expect(isValid).toBe(true);


});

it( 'should reject a incorrect password', async () =>{

  const passwordHasher = new  Argon2PasswordHasher();

  const plainPassword ='password123' ;
  const passwordHash = await passwordHasher.hash(plainPassword);
  const isValid = await passwordHasher.verify(
    passwordHash,
    'wrongPassword',
  );
  expect(isValid).toBe(false);


});






});
