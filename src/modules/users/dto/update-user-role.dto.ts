
import { IsIn } from 'class-validator';

export class UpdateUserRoleDto {
  @IsIn(['viewer', 'editor', 'verifier', 'admin'])
  role: 'viewer' | 'editor' | 'verifier' | 'admin';
}
