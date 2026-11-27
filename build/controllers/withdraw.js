"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateWithdrawRequest = exports.getAllWithdrawRequest = exports.createWithdrawRequest = exports.getStripeAccountStatus = exports.createStripeOnboardingLink = void 0;
const stripe_1 = __importDefault(require("stripe"));
const shop_1 = __importDefault(require("../models/shop"));
const ErrorHandler_1 = __importDefault(require("../utils/ErrorHandler"));
const catchAsyncErrors_1 = __importDefault(require("../middleware/catchAsyncErrors"));
const withdraw_1 = __importDefault(require("../models/withdraw"));
const sendMail_1 = __importDefault(require("../utils/sendMail"));
const emailTemplates_1 = require("../utils/emailTemplates");
const stripe = new stripe_1.default(process.env.STRIPE_SECRET_KEY, {
    apiVersion: "2022-11-15",
});
const MINIMUM_WITHDRAWAL = 50;
const CURRENCY = "usd";
const sendEmailSafely = async (options) => {
    try {
        await (0, sendMail_1.default)(options);
    }
    catch (error) {
        // Email delivery should not undo a saved request or an already-sent payout.
        console.error("Withdrawal email could not be sent:", error);
    }
};
const frontendUrl = () => (process.env.FRONTEND_URL || process.env.APP_URL || "https://pshop-drab.vercel.app").replace(/\/$/, "");
// Create or resume Stripe Connect onboarding for the signed-in seller.
exports.createStripeOnboardingLink = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    const country = String(req.body.country || "").trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(country)) {
        return next(new ErrorHandler_1.default("Choose a valid two-letter country code.", 400));
    }
    const seller = await shop_1.default.findById(req.seller._id);
    if (!seller)
        return next(new ErrorHandler_1.default("Seller account not found.", 404));
    try {
        let accountId = seller.stripeAccount?.id;
        if (accountId && seller.stripeAccount.country !== country) {
            return next(new ErrorHandler_1.default("A Stripe account is already linked for a different country. Contact support to change it.", 400));
        }
        if (!accountId) {
            const account = await stripe.accounts.create({
                type: "express",
                country,
                email: seller.email,
                capabilities: { transfers: { requested: true } },
                metadata: { shopId: String(seller._id) },
            }, { idempotencyKey: `seller_connect_${seller._id}` });
            accountId = account.id;
            seller.stripeAccount = {
                id: account.id,
                country,
                detailsSubmitted: account.details_submitted,
                payoutsEnabled: account.payouts_enabled,
                transfersActive: account.capabilities?.transfers === "active",
            };
            await seller.save();
        }
        const appUrl = frontendUrl();
        const link = await stripe.accountLinks.create({
            account: accountId,
            refresh_url: `${appUrl}/dashboard-withdraw-money?stripe=refresh`,
            return_url: `${appUrl}/dashboard-withdraw-money?stripe=return`,
            type: "account_onboarding",
        });
        res.status(200).json({ success: true, url: link.url });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error?.message || "Unable to start Stripe onboarding for this country.", 400));
    }
});
// Refresh Stripe's current verification and payout eligibility for the seller.
exports.getStripeAccountStatus = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    const seller = await shop_1.default.findById(req.seller._id);
    const accountId = seller?.stripeAccount?.id;
    if (!seller || !accountId) {
        return next(new ErrorHandler_1.default("No Stripe account is connected.", 404));
    }
    try {
        const account = await stripe.accounts.retrieve(accountId);
        const stripeAccount = {
            id: account.id,
            country: account.country,
            detailsSubmitted: account.details_submitted,
            payoutsEnabled: account.payouts_enabled,
            transfersActive: account.capabilities?.transfers === "active",
            transfersStatus: account.capabilities?.transfers || "inactive",
            requirementsDue: account.requirements?.currently_due || [],
        };
        seller.stripeAccount = stripeAccount;
        await seller.save();
        res.status(200).json({ success: true, stripeAccount });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error?.message || "Unable to refresh Stripe account status.", 400));
    }
});
// Seller requests a withdrawal. Reserve the balance atomically and snapshot
// the selected destination so later account edits cannot redirect the request.
exports.createWithdrawRequest = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    const amount = Number(req.body.amount);
    const method = req.body.method === "stripe" ? "stripe" : "bank";
    if (!Number.isFinite(amount) || amount < MINIMUM_WITHDRAWAL) {
        return next(new ErrorHandler_1.default(`Withdrawal amount must be at least $${MINIMUM_WITHDRAWAL}.`, 400));
    }
    const seller = await shop_1.default.findById(req.seller._id);
    if (!seller)
        return next(new ErrorHandler_1.default("Seller account not found.", 404));
    let destination;
    if (method === "stripe") {
        if (!seller.stripeAccount?.id ||
            !seller.stripeAccount?.payoutsEnabled ||
            !seller.stripeAccount?.transfersActive) {
            return next(new ErrorHandler_1.default("Complete Stripe onboarding before withdrawing to Stripe.", 400));
        }
        destination = {
            type: "stripe",
            stripeAccountId: seller.stripeAccount.id,
            country: seller.stripeAccount.country,
        };
    }
    else {
        const bank = seller.withdrawMethod;
        if (!bank?.bankName || !bank?.bankAccountNumber) {
            return next(new ErrorHandler_1.default("Add a bank payout method before requesting a withdrawal.", 400));
        }
        destination = {
            type: "bank",
            bankName: bank.bankName,
            bankCountry: bank.bankCountry,
            bankSwiftCode: bank.bankSwiftCode,
            bankAccountNumber: bank.bankAccountNumber,
            bankHolderName: bank.bankHolderName,
            bankAddress: bank.bankAddress,
        };
    }
    const reservedSeller = await shop_1.default.findOneAndUpdate({ _id: seller._id, availableBalance: { $gte: amount } }, { $inc: { availableBalance: -amount } }, { new: true });
    if (!reservedSeller) {
        return next(new ErrorHandler_1.default("Your available balance is too low for this withdrawal.", 400));
    }
    let withdraw;
    try {
        withdraw = await withdraw_1.default.create({
            seller: {
                _id: seller._id,
                name: seller.name,
                email: seller.email,
            },
            amount,
            currency: CURRENCY,
            method,
            destination,
        });
    }
    catch (error) {
        await shop_1.default.updateOne({ _id: seller._id }, { $inc: { availableBalance: amount } });
        return next(new ErrorHandler_1.default("Unable to create the withdrawal request.", 500));
    }
    await sendEmailSafely({
        email: seller.email,
        subject: "Pshop received your withdrawal request",
        message: (0, emailTemplates_1.withdrawalRequestedEmail)(seller.name, amount, method),
    });
    res.status(201).json({ success: true, withdraw });
});
exports.getAllWithdrawRequest = (0, catchAsyncErrors_1.default)(async (_req, res, next) => {
    try {
        const withdraws = await withdraw_1.default.find().sort({ createdAt: -1 });
        res.status(200).json({ success: true, withdraws });
    }
    catch (error) {
        return next(new ErrorHandler_1.default(error.message, 500));
    }
});
// Admin marks bank transfers as paid or rejects a request. Stripe approvals
// create an idempotent Connect transfer before the request is marked complete.
exports.updateWithdrawRequest = (0, catchAsyncErrors_1.default)(async (req, res, next) => {
    const requestedStatus = String(req.body.status || "").toLowerCase();
    if (requestedStatus !== "succeed" && requestedStatus !== "failed") {
        return next(new ErrorHandler_1.default("Choose either paid or failed for this request.", 400));
    }
    const withdraw = await withdraw_1.default.findOneAndUpdate({
        _id: req.params.id,
        status: requestedStatus === "failed" ? { $in: ["Processing", "Refunding"] } : "Processing",
    }, { $set: { status: requestedStatus === "failed" ? "Refunding" : "Paying" } }, { new: true });
    if (!withdraw) {
        return next(new ErrorHandler_1.default("This request has already been processed or is currently being processed.", 409));
    }
    const seller = await shop_1.default.findById(withdraw.seller?._id);
    if (!seller) {
        await withdraw_1.default.updateOne({ _id: withdraw._id, status: { $in: ["Paying", "Refunding"] } }, { $set: { status: "Processing" } });
        return next(new ErrorHandler_1.default("The seller account for this request could not be found.", 404));
    }
    if (requestedStatus === "failed") {
        await shop_1.default.updateOne({ _id: seller._id, "transections._id": { $ne: withdraw._id } }, {
            $inc: { availableBalance: Number(withdraw.amount) },
            $push: {
                transections: {
                    _id: withdraw._id,
                    amount: withdraw.amount,
                    status: "Returned",
                    type: "withdrawal_return",
                    currency: withdraw.currency || CURRENCY,
                    createdAt: new Date(),
                },
            },
        });
        withdraw.status = "Failed";
        withdraw.updatedAt = new Date();
        await withdraw.save();
        await sendEmailSafely({
            email: seller.email,
            subject: "Your Pshop withdrawal request needs attention",
            message: `<p>Your withdrawal request for $${Number(withdraw.amount).toFixed(2)} could not be completed. The amount has been returned to your available balance. Please contact support if you need help.</p>`,
        });
        return res.status(200).json({ success: true, withdraw });
    }
    let transferId;
    try {
        if (withdraw.method === "stripe") {
            const connectedAccountId = withdraw.destination?.stripeAccountId;
            if (!connectedAccountId) {
                throw new Error("The Stripe destination is missing from this withdrawal request.");
            }
            const transfer = await stripe.transfers.create({
                amount: Math.round(Number(withdraw.amount) * 100),
                currency: String(withdraw.currency || CURRENCY).toLowerCase(),
                destination: connectedAccountId,
                description: `Pshop seller withdrawal ${withdraw._id}`,
                metadata: {
                    withdrawalId: String(withdraw._id),
                    sellerId: String(seller._id),
                },
            }, { idempotencyKey: `withdrawal_${withdraw._id}` });
            transferId = transfer.id;
        }
        withdraw.status = "succeed";
        withdraw.updatedAt = new Date();
        if (transferId)
            withdraw.stripeTransferId = transferId;
        await withdraw.save();
    }
    catch (error) {
        // Keep the balance reserved and request retryable if Stripe or a save fails.
        await withdraw_1.default.updateOne({ _id: withdraw._id, status: "Paying" }, { $set: { status: "Processing" } });
        return next(new ErrorHandler_1.default(error?.message || "Unable to process this payout.", 400));
    }
    // The payout is complete at this point. A ledger or email failure must not
    // make the admin think Stripe failed or encourage another transfer.
    try {
        await shop_1.default.updateOne({ _id: seller._id, "transections._id": { $ne: withdraw._id } }, {
            $push: {
                transections: {
                    _id: withdraw._id,
                    amount: withdraw.amount,
                    status: withdraw.status,
                    createdAt: withdraw.createdAt,
                    updatedAt: withdraw.updatedAt,
                    method: withdraw.method,
                    type: "withdrawal_paid",
                    currency: withdraw.currency || CURRENCY,
                    reference: withdraw.stripeTransferId,
                },
            },
        });
    }
    catch (error) {
        console.error("Withdrawal ledger entry could not be saved:", error);
    }
    await sendEmailSafely({
        email: seller.email,
        subject: "Your Pshop seller payout has been processed",
        message: (0, emailTemplates_1.withdrawalPaidEmail)(seller.name, withdraw.amount, withdraw.method),
    });
    return res.status(200).json({ success: true, withdraw });
});
