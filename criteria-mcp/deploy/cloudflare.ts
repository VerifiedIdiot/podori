import { createHandler, type Config } from '../src/handler.ts';

let handle: ReturnType<typeof createHandler> | undefined;
export default { fetch: (request: Request, env: Config) => (handle ??= createHandler(env))(request) };
