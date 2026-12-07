export interface TokenIssuerPort {
    issueAccessToken( // to generate token
        userId: string,
        role: 'viewer' | 'editor' | 'verifier' | 'admin',


    ): Promise<string>;
}
