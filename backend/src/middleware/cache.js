// Middleware to set appropriate cache headers
export function setCacheHeaders(maxAge = 3600) {
  return (req, res, next) => {
    const isPublicRead =
      (req.method === "GET" || req.method === "HEAD") && !req.headers.authorization;
    if (isPublicRead) {
      res.set("Cache-Control", `public, max-age=${maxAge}`);
    } else {
      res.set("Cache-Control", "private, no-cache, no-store, must-revalidate");
    }
    res.vary("Origin");
    next();
  };
}

export function setNoCacheHeaders() {
  return (_req, res, next) => {
    res.set("Cache-Control", "private, no-cache, no-store, must-revalidate");
    res.set("Pragma", "no-cache");
    res.set("Expires", "0");
    next();
  };
}
