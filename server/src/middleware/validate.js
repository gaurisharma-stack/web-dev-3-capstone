// validate(schema): parses req.body with a zod schema; replaces it with the cleaned value.
export const validate = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) return next(result.error); // error handler formats ZodError -> 400
  req.body = result.data;
  next();
};
