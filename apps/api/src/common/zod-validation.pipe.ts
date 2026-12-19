import { type ArgumentMetadata, Injectable, type PipeTransform } from '@nestjs/common';
import { z, type ZodType } from 'zod';
import { ApiException } from './api.exception.js';

/** A class that carries a shared zod schema, so the global pipe knows how to validate it. */
export interface ZodDtoClass<TOutput = unknown> {
  new (): TOutput;
  readonly zodSchema: ZodType<TOutput>;
}

/**
 * Wraps a shared zod schema in a class that Nest can use as a parameter type.
 *
 *   export class CreateMemberBody extends createZodDto(createMemberSchema) {}
 *   create(@Body() body: CreateMemberBody) { ... }
 */
export function createZodDto<TSchema extends ZodType>(schema: TSchema) {
  class ZodDto {
    static readonly zodSchema = schema;
    /** JSON Schema used for the Swagger request body. */
    static readonly jsonSchema = z.toJSONSchema(schema, { io: 'input', unrepresentable: 'any' });
  }
  return ZodDto as unknown as ZodDtoClass<z.output<TSchema>> & { jsonSchema: object };
}

function hasZodSchema(metatype: unknown): metatype is ZodDtoClass {
  return typeof metatype === 'function' && 'zodSchema' in metatype;
}

/**
 * Registered globally in main.ts. Any body/query/param typed with a `createZodDto` class is
 * validated against its shared schema and replaced with the parsed (normalised) output.
 * Values with other types pass through untouched.
 */
@Injectable()
export class ZodValidationPipe implements PipeTransform {
  transform(value: unknown, metadata: ArgumentMetadata): unknown {
    if (!hasZodSchema(metadata.metatype)) return value;

    const result = metadata.metatype.zodSchema.safeParse(value);
    if (result.success) return result.data;

    throw new ApiException(400, 'VALIDATION_FAILED', 'Request validation failed.', {
      fieldErrors: result.error.issues.map((issue) => ({
        path: issue.path.map(String).join('.'),
        message: issue.message,
        code: issue.code,
      })),
    });
  }
}
