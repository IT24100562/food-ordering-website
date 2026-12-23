export function notFoundHandler(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.path}` });
}

export function errorHandler(error, _req, res, _next) {
  if (error.type === "entity.too.large") {
    return res.status(413).json({ message: "Request body is too large." });
  }

  if (error.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ message: "The image must be 5 MB or smaller." });
  }
  if (error.name === "MulterError") {
    return res.status(400).json({ message: "The image upload request is invalid." });
  }
  if (error.code === 11000) {
    return res.status(409).json({ message: "A record with that value already exists." });
  }
  if (error.name === "ValidationError" || error.name === "CastError") {
    return res.status(400).json({ message: "The submitted data is invalid." });
  }

  const status = Number.isInteger(error.status) ? error.status : 500;
  if (status >= 500 && status !== 503) {
    console.error("Unhandled API error:", error.name);
  }
  return res.status(status).json({
    message: status === 500 ? "An unexpected server error occurred." : error.message
  });
}
