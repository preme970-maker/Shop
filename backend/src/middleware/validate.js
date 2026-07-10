export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ error: "Validation failed", issues: result.error.issues });
    }
    req.body = result.data;
    return next();
  };
}

export function validateObjectIdParam(name = "id") {
  return (req, res, next) => {
    if (!/^[0-9a-fA-F]{24}$/.test(req.params[name] || "")) {
      return res.status(400).json({ error: `Invalid ${name}` });
    }
    return next();
  };
}
