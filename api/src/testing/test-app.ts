import { serializerCompiler, validatorCompiler } from "@fastify/type-provider-zod";
import Fastify, { type FastifyInstance } from "fastify";
import { errors } from "../plugins/errors.ts";
import { shutdown } from "../plugins/shutdown.ts";

export async function testApp(register: (app: FastifyInstance) => unknown): Promise<FastifyInstance> {
  const app = Fastify();
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  await app.register(errors);
  await app.register(shutdown);
  await register(app);
  await app.ready();
  return app;
}
