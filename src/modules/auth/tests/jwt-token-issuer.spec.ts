import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { JwtTokenIssuer } from '../infrastructure/jwt-token-issuer';

describe('JwtTokenIssuer', () =>{

    it( 'should issue a valid access token', async () => {

        const testSecret ='test-only-secret-not-for-production';
        const jwtService = new JwtService();
        const configService = new ConfigService({
            JWT_SECRET: testSecret,
        });

        const tokenIssuer = new JwtTokenIssuer(
           jwtService,
           configService,
        );

        const token = await tokenIssuer.issueAccessToken(
            'user-1',
            'editor',
        );

        const payload = await jwtService.verifyAsync(token ,
            {secret: testSecret,}
        );

    expect(payload.sub).toBe('user-1');
    expect(payload.role).toBe('editor');



    });


    it('should issue an access token that expires in 15 minutes' , async ()=>{

        const testSecret ='test-only-secret-not-for-production';
        const jwtService = new JwtService();
        const configService= new ConfigService({
            JWT_SECRET: testSecret,

        });

        const tokenIssuer =new JwtTokenIssuer(
            jwtService,
            configService,
        );

        const token = await tokenIssuer.issueAccessToken(
    'user-1',
    'editor',);

     const payload = await jwtService.verifyAsync(token, {
    secret: testSecret,});

  expect(typeof payload.iat).toBe('number');

  expect(typeof payload.exp).toBe('number');
  expect(payload.exp - payload.iat).toBe(900);

    });



    it( 'should reject token creation when JWT_SECRET is missing', async ()=>{
        const jwtService = new JwtService();
        const configService= new ConfigService({});

        jest.spyOn(configService,'get').mockReturnValue(undefined);
        const tokenIssuer = new JwtTokenIssuer(
            jwtService, configService,
        );

        await expect(tokenIssuer.issueAccessToken('user-1', 'editor'),
         ).rejects.toThrow('JWT_SECRET');



    });


});
