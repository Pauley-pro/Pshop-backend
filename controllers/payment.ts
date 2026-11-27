// Converted from Express JS — TypeScript. Mounted in src/app.ts.
import express, { Response, NextFunction } from "express";
import Stripe from "stripe";
import catchAsyncErrors from "../middleware/catchAsyncErrors";


const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string, {
  apiVersion: "2022-11-15",
});

export const processPayment = catchAsyncErrors(async (req: any, res: Response, _next: NextFunction) => {
    const myPayment = await stripe.paymentIntents.create({
      amount: req.body.amount,
      currency: "usd",
      metadata: {
        company: "Becodemy",
      },
    });
    res.status(200).json({
      success: true,
      client_secret: myPayment.client_secret,
    });
  });

export const stripeapikey = catchAsyncErrors(async (_req: any, res: Response, _next: NextFunction) => {
    res.status(200).json({ stripeApikey: process.env.STRIPE_API_KEY });
  });

