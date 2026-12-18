import type { Instrumentation } from "next";

/**
 * Server error logging. Hosting platforms collect stdout/stderr, so every
 * unhandled request error is written as one JSON line without cookies or
 * authorization headers.
 */
export const onRequestError: Instrumentation.onRequestError = async (
  err,
  request,
  context,
) => {
  const error = err as { message?: unknown; digest?: unknown; stack?: unknown };
  const entry = {
    level: "error",
    event: "request_error",
    message: typeof error?.message === "string" ? error.message : String(err),
    digest: typeof error?.digest === "string" ? error.digest : undefined,
    stack:
      typeof error?.stack === "string"
        ? error.stack.split("\n").slice(0, 8).join("\n")
        : undefined,
    path: request.path,
    method: request.method,
    routePath: context.routePath,
    routeType: context.routeType,
    routerKind: context.routerKind,
  };
  console.error(JSON.stringify(entry));
};
