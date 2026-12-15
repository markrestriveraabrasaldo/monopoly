// The rules engine's files import each other without an extension; Node needs one.
import { registerHooks } from "node:module";
registerHooks({
  resolve(name, context, next) {
    try {
      return next(name, context);
    } catch (err) {
      if (!name.startsWith(".")) throw err;
      return next(`${name}.ts`, context);
    }
  },
});
