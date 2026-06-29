'use strict';
const logger = require('./logger');

// Lazy-initialise Twilio client only when credentials are present
let twilioClient = null;

function getTwilioClient() {
  if (twilioClient) return twilioClient;
  const { TWILIO_SID, TWILIO_AUTH } = process.env;
  if (!TWILIO_SID || !TWILIO_AUTH) return null;
  const twilio = require('twilio');
  twilioClient = twilio(TWILIO_SID, TWILIO_AUTH);
  return twilioClient;
}

/**
 * Send an OTP to the given phone number.
 * In development (or when Twilio env vars are absent) the OTP is logged instead.
 *
 * @param {string} phone  E.164 format, e.g. "+919489012345"
 * @param {string} otp    6-digit numeric code
 */
async function sendOTP(phone, otp) {
  const isDev   = process.env.NODE_ENV !== 'production';
  const client  = getTwilioClient();

  if (isDev || !client) {
    logger.info(`[DEV] OTP for ${phone}: ${otp}`);
    return { sid: 'dev-stub', status: 'simulated' };
  }

  try {
    const message = await client.messages.create({
      body: `Your Meen Kudam OTP is ${otp}. Valid for 5 minutes. Do not share.`,
      from: process.env.TWILIO_PHONE,
      to:   phone,
    });
    logger.info(`OTP SMS sent to ${phone}`, { sid: message.sid });
    return { sid: message.sid, status: message.status };
  } catch (err) {
    logger.error(`Twilio SMS failed for ${phone}: ${err.message}`);
    throw err;
  }
}

module.exports = { sendOTP };
