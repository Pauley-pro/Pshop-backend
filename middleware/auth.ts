import { Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import User from "../models/user";
import Shop from "../models/shop";
import ErrorHandler from "../utils/ErrorHandler";
import catchAsyncErrors from "./catchAsyncErrors";
import { AuthRequest } from "../types/express";

export const isAuthenticated = catchAsyncErrors(
  async (req: AuthRequest, _res: Response, next: NextFunction) => {
    const { token } = req.cookies as { token?: string };

    if (!token) {
      return next(new ErrorHandler("Please login to continue", 401));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY as string) as {
      id: string;
    };

    req.user = await User.findById(decoded.id);

    next();
  }
);

export const isSeller = catchAsyncErrors(
  async (req: AuthRequest, _res: Response, next: NextFunction) => {
    const { seller_token } = req.cookies as { seller_token?: string };
    if (!seller_token) {
      return next(new ErrorHandler("Please login to continue", 401));
    }

    const decoded = jwt.verify(
      seller_token,
      process.env.JWT_SECRET_KEY as string
    ) as { id: string };

    req.seller = await Shop.findById(decoded.id);

    next();
  }
);

export const isAdmin =
  (...roles: string[]) =>
  (req: AuthRequest, _res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes((req.user as any).role)) {
      return next(
        new ErrorHandler(
          `${(req.user as any)?.role} can not access this resources!`,
          403
        )
      );
    }
    next();
  };
