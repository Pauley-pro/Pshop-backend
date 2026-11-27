import { Request, Response, NextFunction } from "express";

type AsyncFn = (req: any, res: Response, next: NextFunction) => Promise<any>;

const catchAsyncErrors =
  (theFunc: AsyncFn) => (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(theFunc(req, res, next)).catch(next);
  };

export default catchAsyncErrors;
