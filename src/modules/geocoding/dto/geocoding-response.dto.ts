
import { ApiProperty } from '@nestjs/swagger';

export class GeocodingResponseDto {
  @ApiProperty({ example: 'Abu Dis, Palestine' })
  query!: string;

  @ApiProperty({ example: 31.7642353 })
  latitude!: number;

  @ApiProperty({ example: 35.2584499 })
  longitude!: number;

  @ApiProperty({
    example: 'Abu Dis, Jerusalem Governorate, Palestine',
  })
  displayName!: string;

  @ApiProperty({
    example: 'town',
    nullable: true,
  })
  type!: string | null;

  @ApiProperty({
    example: 'place',
    nullable: true,
  })
  category!: string | null;

  @ApiProperty({
    example: '© OpenStreetMap contributors',
  })
  attribution!: string;
}
