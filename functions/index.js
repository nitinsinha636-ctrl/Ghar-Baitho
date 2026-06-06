require('dotenv').config();
const functions = require('firebase-functions/v1');
const admin = require('firebase-admin');
const { Resend } = require('resend');

admin.initializeApp();

// Initialize Resend with API Key from environment or hardcoded for now
const resendApiKey = process.env.RESEND_API_KEY || (functions.config().resend ? functions.config().resend.api_key : 're_dummy_key_replace_me');
const senderEmail = process.env.SENDER_EMAIL || (functions.config().resend ? functions.config().resend.sender_email : 'onboarding@resend.dev');

const resend = new Resend(resendApiKey);
const SENDER_EMAIL = senderEmail;

exports.sendPushNotification = functions.firestore
  .document('app_notifications/{notifId}')
  .onCreate(async (snap, context) => {
    const data = snap.data();
    
    try {
      // 1. Fetch all FCM tokens from the 'fcm_tokens' collection
      const tokensSnap = await admin.firestore().collection('fcm_tokens').get();
      
      if (tokensSnap.empty) {
        console.log("No devices found to send notifications to.");
        return null;
      }

      const tokens = [];
      tokensSnap.forEach(doc => {
        tokens.push(doc.id); // We saved the token as the document ID
      });

      console.log(`Sending notification to ${tokens.length} devices...`);

      // The payload that will be sent to the device (v12 compatible)
      const message = {
        notification: {
          title: data.title || "New Notification",
          body: data.message || "You have a new message",
        },
        data: {
          click_action: "FLUTTER_NOTIFICATION_CLICK",
          type: data.type || "admin_broadcast",
          productId: data.productId || "",
        },
        tokens: tokens // Send to multiple devices
      };

      // 2. Send the message to all tokens using sendEachForMulticast
      const response = await admin.messaging().sendEachForMulticast(message);
      
      // 3. Clean up invalid tokens
      const tokensToRemove = [];
      response.responses.forEach((result, index) => {
        const error = result.error;
        if (error) {
          console.error('Failure sending notification to', tokens[index], error);
          if (error.code === 'messaging/invalid-registration-token' ||
              error.code === 'messaging/registration-token-not-registered') {
            tokensToRemove.push(admin.firestore().collection('fcm_tokens').doc(tokens[index]).delete());
          }
        }
      });
      
      return Promise.all(tokensToRemove);
    } catch (error) {
      console.error('Error sending push notification:', error);
      return null;
    }
  });

// --- EMAIL OTP FUNCTIONS ---

// Generate a random 6-digit OTP
function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

exports.requestEmailOtp = functions.https.onCall(async (data, context) => {
  const email = data.email;

  if (!email || typeof email !== 'string') {
    throw new functions.https.HttpsError('invalid-argument', 'The function must be called with a valid email.');
  }

  const otp = generateOTP();
  const expiresAt = admin.firestore.Timestamp.fromDate(new Date(Date.now() + 10 * 60 * 1000)); // 10 minutes from now

  try {
    // 1. Store OTP in Firestore
    await admin.firestore().collection('otp_requests').doc(email).set({
      otp: otp,
      expiresAt: expiresAt,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });

    // 2. Send Email via Resend
    const { data: resendData, error } = await resend.emails.send({
      from: `Home Mall <${SENDER_EMAIL}>`,
      to: [email],
      subject: 'Your Login OTP for Home Mall',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Login to Home Mall</h2>
          <p>Your One-Time Password (OTP) for login is:</p>
          <h1 style="font-size: 32px; letter-spacing: 4px; color: #4F46E5; background: #F3F4F6; padding: 10px 20px; border-radius: 8px; display: inline-block;">${otp}</h1>
          <p>This OTP is valid for 10 minutes. Please do not share this with anyone.</p>
        </div>
      `
    });

    if (error) {
      console.error("Resend API Error:", error);
      throw new functions.https.HttpsError('internal', `Failed to send OTP: ${error.message}`);
    }

    return { success: true, message: 'OTP sent successfully.' };

  } catch (error) {
    console.error("Error requesting OTP:", error);
    throw new functions.https.HttpsError('internal', error.message || 'An error occurred while requesting OTP.');
  }
});

exports.verifyEmailOtp = functions.https.onCall(async (data, context) => {
  const { email, otp, name } = data;

  if (!email || !otp) {
    throw new functions.https.HttpsError('invalid-argument', 'The function must be called with an email and otp.');
  }

  try {
    // 1. Verify OTP in Firestore
    const otpDocRef = admin.firestore().collection('otp_requests').doc(email);
    const otpDoc = await otpDocRef.get();

    if (!otpDoc.exists) {
      throw new functions.https.HttpsError('not-found', 'No OTP request found for this email.');
    }

    const otpData = otpDoc.data();

    if (String(otpData.otp).trim() !== String(otp).trim()) {
      throw new functions.https.HttpsError('invalid-argument', 'Invalid OTP.');
    }

    if (otpData.expiresAt.toDate() < new Date()) {
      throw new functions.https.HttpsError('failed-precondition', 'OTP has expired.');
    }

    // 2. OTP is valid, delete it so it can't be reused
    await otpDocRef.delete();

    // 3. Create or Update Firebase Auth User
    let userRecord;
    try {
      userRecord = await admin.auth().getUserByEmail(email);
      // Update name if provided (during signup flow)
      if (name && !userRecord.displayName) {
          await admin.auth().updateUser(userRecord.uid, { displayName: name });
      }
    } catch (error) {
      if (error.code === 'auth/user-not-found') {
        // Create new user
        userRecord = await admin.auth().createUser({
          email: email,
          displayName: name || '',
          emailVerified: true
        });
      } else {
        throw error;
      }
    }

    // 4. Generate Custom Token
    const customToken = await admin.auth().createCustomToken(userRecord.uid);

    return { success: true, token: customToken };

  } catch (error) {
    console.error("Error verifying OTP:", error);
    throw new functions.https.HttpsError('internal', error.message || 'An error occurred while verifying OTP.');
  }
});

