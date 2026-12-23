export function notFoundHandler(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.path}` });
}

export function errorHandler(error, _req, res, _next) {
  if (error.type === "entity.too.large") {
    return res.status(413).json({ message: "Request body is too large." });
  }

  const status = Number.isInteger(error.status) ? error.status : 500;
  if (status >= 500 && status !== 503) {
    console.error(error);
  }
  return res.status(status).json({
    message: status === 500 ? "An unexpected server error occurred." : error.message
  });
}
