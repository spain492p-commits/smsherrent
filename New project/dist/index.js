"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const telegraf_1 = require("telegraf");
const filters_1 = require("telegraf/filters");
const env_1 = require("./config/env");
const logger_1 = require("./utils/logger");
const herosms_client_1 = require("./integrations/herosms/herosms.client");
const herosms_errors_1 = require("./integrations/herosms/herosms.errors");
const POLL_INTERVAL_MS = 5_000;
const MAX_RENTAL_DURATION_MS = 5 * 60 * 1_000;
const POPULAR_SERVICES = [
    { label: 'WhatsApp', code: 'wa' },
    { label: 'Telegram', code: 'tg' },
    { label: 'Google', code: 'go' },
    { label: 'Facebook', code: 'fb' },
    { label: 'Instagram', code: 'ig' },
    { label: 'TikTok', code: 'tk' },
];
async function main() {
    const config = (0, env_1.loadConfig)();
    const logger = (0, logger_1.createLogger)(config.logLevel);
    const smsClient = new herosms_client_1.HeroSmsClient({
        apiKey: config.heroSmsApiKey,
        baseUrl: config.heroSmsBaseUrl,
        timeoutMs: config.heroSmsTimeoutMs,
    });
    const bot = new telegraf_1.Telegraf(config.telegramBotToken);
    // userId -> active rental (kept until user clicks Done or rental expires)
    const activeRentals = new Map();
    // userId -> waiting for them to type a service code
    const waitingForService = new Set();
    function stopPolling(userId) {
        const rental = activeRentals.get(userId);
        if (rental?.pollTimer) {
            clearInterval(rental.pollTimer);
            rental.pollTimer = undefined;
        }
    }
    function startPolling(userId) {
        const rental = activeRentals.get(userId);
        if (!rental)
            return;
        if (rental.pollTimer) {
            clearInterval(rental.pollTimer);
        }
        rental.pollTimer = setInterval(async () => {
            try {
                const current = activeRentals.get(userId);
                if (!current) {
                    clearInterval(rental.pollTimer);
                    return;
                }
                if (Date.now() - current.startedAt > MAX_RENTAL_DURATION_MS) {
                    stopPolling(userId);
                    activeRentals.delete(userId);
                    await bot.telegram.sendMessage(current.chatId, '⏰ Rental expired after 5 minutes.');
                    return;
                }
                const status = await smsClient.getStatus(current.rentalId);
                if (status.type === 'OK') {
                    stopPolling(userId);
                    const text = `✅ *SMS Code Received!*\n\n` +
                        `Service: \`${current.service}\`\n` +
                        `Number: \`+${current.phoneNumber}\`\n` +
                        `Code: \`${status.code}\``;
                    const keyboard = telegraf_1.Markup.inlineKeyboard([
                        [
                            telegraf_1.Markup.button.callback('✅ Done', `rental:done:${current.rentalId}`),
                            telegraf_1.Markup.button.callback('🔄 Another Code', `rental:another:${current.rentalId}`),
                        ],
                    ]);
                    if (current.statusMessageId) {
                        await bot.telegram.editMessageText(current.chatId, current.statusMessageId, undefined, text, { parse_mode: 'Markdown', reply_markup: keyboard.reply_markup });
                    }
                    else {
                        await bot.telegram.sendMessage(current.chatId, text, {
                            parse_mode: 'Markdown',
                            reply_markup: keyboard.reply_markup,
                        });
                    }
                }
                else if (status.type === 'CANCELLED' || status.type === 'TIMEOUT') {
                    stopPolling(userId);
                    activeRentals.delete(userId);
                    const reason = status.type === 'CANCELLED' ? 'Rental was cancelled.' : 'Rental timed out.';
                    await bot.telegram.sendMessage(current.chatId, `❌ ${reason}`);
                }
            }
            catch (err) {
                logger.error('Polling error', { userId, err: err instanceof Error ? err.message : String(err) });
            }
        }, POLL_INTERVAL_MS);
    }
    async function rentNumber(userId, chatId, service) {
        const sentMsg = await bot.telegram.sendMessage(chatId, `⏳ Renting a number for *${service}*...`, { parse_mode: 'Markdown' });
        try {
            const rental = await smsClient.rentNumber(service);
            const keyboard = telegraf_1.Markup.inlineKeyboard([
                [telegraf_1.Markup.button.callback('❌ Cancel', `rental:cancel:${rental.id}`)],
            ]);
            await bot.telegram.editMessageText(chatId, sentMsg.message_id, undefined, `📱 *Your number:* \`+${rental.phoneNumber}\`\n\n` +
                `⏳ Waiting for SMS... (checking every 5 seconds)\n` +
                `_Rental expires in 5 minutes._`, { parse_mode: 'Markdown', reply_markup: keyboard.reply_markup });
            const activeRental = {
                rentalId: rental.id,
                phoneNumber: rental.phoneNumber,
                service,
                chatId,
                statusMessageId: sentMsg.message_id,
                pollTimer: undefined,
                startedAt: Date.now(),
            };
            activeRentals.set(userId, activeRental);
            startPolling(userId);
        }
        catch (err) {
            let errText = '❌ Failed to rent number. Please try again.';
            if (err instanceof herosms_errors_1.HeroSmsNoNumbersError) {
                errText = `❌ No numbers available for *${service}*. Try another service.`;
            }
            else if (err instanceof herosms_errors_1.HeroSmsNoBalanceError) {
                errText = '❌ Insufficient balance. Please top up your account.';
            }
            else {
                logger.error('rentNumber failed', { userId, service, err: err instanceof Error ? err.message : String(err) });
            }
            await bot.telegram.editMessageText(chatId, sentMsg.message_id, undefined, errText, {
                parse_mode: 'Markdown',
            });
        }
    }
    // ─── Commands ────────────────────────────────────────────────────────────────
    bot.start(async (ctx) => {
        await ctx.reply('👋 Welcome to HeroSMS Bot!\n\nRent virtual phone numbers to receive SMS verification codes.', telegraf_1.Markup.inlineKeyboard([
            [
                telegraf_1.Markup.button.callback('💰 Balance', 'action:balance'),
                telegraf_1.Markup.button.callback('📱 Rent Number', 'action:rent'),
            ],
        ]));
    });
    // ─── Actions ─────────────────────────────────────────────────────────────────
    bot.action('action:balance', async (ctx) => {
        await ctx.answerCbQuery();
        try {
            const balance = await smsClient.getBalance();
            await ctx.reply(`💰 Balance: *${balance.toFixed(2)}*`, { parse_mode: 'Markdown' });
        }
        catch (err) {
            logger.error('Balance check failed', { err: err instanceof Error ? err.message : String(err) });
            await ctx.reply('❌ Failed to retrieve balance. Please try again.');
        }
    });
    bot.action('action:rent', async (ctx) => {
        await ctx.answerCbQuery();
        const userId = ctx.from?.id;
        if (userId === undefined)
            return;
        if (activeRentals.has(userId)) {
            await ctx.reply('⚠️ You already have an active rental. Cancel it first.');
            return;
        }
        waitingForService.add(userId);
        const serviceButtons = POPULAR_SERVICES.map((s) => telegraf_1.Markup.button.callback(s.label, `service:${s.code}`));
        await ctx.reply('📱 Pick a service or type its code (e.g. `wa`, `tg`, `go`):', {
            parse_mode: 'Markdown',
            ...telegraf_1.Markup.inlineKeyboard([
                serviceButtons.slice(0, 3),
                serviceButtons.slice(3, 6),
                [telegraf_1.Markup.button.callback('❌ Cancel', 'action:cancel_service')],
            ]),
        });
    });
    bot.action('action:cancel_service', async (ctx) => {
        await ctx.answerCbQuery();
        const userId = ctx.from?.id;
        if (userId !== undefined)
            waitingForService.delete(userId);
        await ctx.reply('Cancelled.');
    });
    bot.action(/^service:(.+)$/, async (ctx) => {
        await ctx.answerCbQuery();
        const userId = ctx.from?.id;
        if (userId === undefined)
            return;
        waitingForService.delete(userId);
        const service = ctx.match[1];
        if (!service)
            return;
        await rentNumber(userId, ctx.chat?.id ?? userId, service);
    });
    bot.action(/^rental:cancel:(\d+)$/, async (ctx) => {
        await ctx.answerCbQuery();
        const userId = ctx.from?.id;
        if (userId === undefined)
            return;
        const rentalIdStr = ctx.match[1];
        const rentalId = parseInt(rentalIdStr ?? '0', 10);
        stopPolling(userId);
        activeRentals.delete(userId);
        try {
            await smsClient.cancelNumber(rentalId);
        }
        catch (err) {
            logger.warn('Cancel API call failed', { rentalId, err: err instanceof Error ? err.message : String(err) });
        }
        await ctx.editMessageText('❌ Rental cancelled.');
    });
    bot.action(/^rental:done:(\d+)$/, async (ctx) => {
        await ctx.answerCbQuery();
        const userId = ctx.from?.id;
        if (userId === undefined)
            return;
        const rentalIdStr = ctx.match[1];
        const rentalId = parseInt(rentalIdStr ?? '0', 10);
        stopPolling(userId);
        activeRentals.delete(userId);
        try {
            await smsClient.completeNumber(rentalId);
        }
        catch (err) {
            logger.warn('Complete API call failed', { rentalId, err: err instanceof Error ? err.message : String(err) });
        }
        await ctx.editMessageText('✅ Done! Thanks for using HeroSMS Bot.');
    });
    bot.action(/^rental:another:(\d+)$/, async (ctx) => {
        await ctx.answerCbQuery();
        const userId = ctx.from?.id;
        if (userId === undefined)
            return;
        const rentalIdStr = ctx.match[1];
        const rentalId = parseInt(rentalIdStr ?? '0', 10);
        const rental = activeRentals.get(userId);
        if (!rental || rental.rentalId !== rentalId) {
            await ctx.reply('❌ Rental not found. It may have expired.');
            return;
        }
        try {
            await smsClient.requestAnotherCode(rentalId);
            rental.startedAt = Date.now(); // reset expiry
            await ctx.editMessageText(`📱 *Your number:* \`+${rental.phoneNumber}\`\n\n` +
                `🔄 Requested another code. Waiting...\n` +
                `_Rental expires in 5 minutes._`, {
                parse_mode: 'Markdown',
                reply_markup: telegraf_1.Markup.inlineKeyboard([
                    [telegraf_1.Markup.button.callback('❌ Cancel', `rental:cancel:${rentalId}`)],
                ]).reply_markup,
            });
            startPolling(userId);
        }
        catch (err) {
            logger.error('requestAnotherCode failed', { rentalId, err: err instanceof Error ? err.message : String(err) });
            await ctx.reply('❌ Failed to request another code. The rental may have expired.');
        }
    });
    // ─── Text input handler ───────────────────────────────────────────────────────
    bot.on((0, filters_1.message)('text'), async (ctx) => {
        const userId = ctx.from.id;
        if (!waitingForService.has(userId)) {
            await ctx.reply('Use /start to begin.', {
                reply_markup: telegraf_1.Markup.inlineKeyboard([
                    [telegraf_1.Markup.button.callback('📱 Rent Number', 'action:rent')],
                ]).reply_markup,
            });
            return;
        }
        waitingForService.delete(userId);
        const service = ctx.message.text.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
        if (!service) {
            await ctx.reply('❌ Invalid service code. Please try again with /start.');
            return;
        }
        await rentNumber(userId, ctx.chat.id, service);
    });
    // ─── Error handling & launch ─────────────────────────────────────────────────
    bot.catch((err, ctx) => {
        logger.error('Unhandled bot error', {
            updateType: ctx.updateType,
            err: err instanceof Error ? err.message : String(err),
        });
    });
    process.once('SIGINT', () => bot.stop('SIGINT'));
    process.once('SIGTERM', () => bot.stop('SIGTERM'));
    logger.info('Starting bot...');
    await bot.launch();
    logger.info('Bot started successfully');
}
main().catch((err) => {
    console.error('Fatal error:', err instanceof Error ? err.message : err);
    process.exit(1);
});
