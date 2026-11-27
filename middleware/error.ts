import { Request, Response, NextFunction } from "express";
import ErrorHandler from "../utils/ErrorHandler";

interface AppError extends Error {
  statusCode?: number;
  status?: number;
  type?: string;
  code?: number;
  path?: string;
  keyValue?: Record<string, unknown>;
}

const errorMiddleware = (
  err: AppError,
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): void => {
  let error: AppError = err;
  error.statusCode = error.statusCode || error.status || 500;
  error.message = error.message || "Internal server Error";

  if (error.type === "entity.too.large") {
    res.status(413).json({
      success: false,
      message:
        "The upload is too large. Product images are optimized automatically; remove an image or choose smaller files and try again.",
    });
    return;
  }

  if (error.name === "CastError") {
    const message = `Resources not found with this id.. Invalid ${error.path}`;
    error = new ErrorHandler(message, 400);
  }

  if (error.code === 11000) {
    const message = `Duplicate key ${Object.keys(
      error.keyValue ?? {}
    )} Entered`;
    error = new ErrorHandler(message, 400);
  }

  if (error.name === "JsonWebTokenError") {
    error = new ErrorHandler(`Your url is invalid please try again letter`, 400);
  }

  if (error.name === "TokenExpiredError") {
    error = new ErrorHandler(`Your Url is expired please try again letter!`, 400);
  }

  res.status(error.statusCode ?? 500).json({
    success: false,
    message: error.message,
  });
};

export default errorMiddleware;
