// import nodemailer from "nodemailer";
// import { env } from "../config/env";

// export interface EmailMessage {
//   to: string;
//   subject: string;
//   text: string;
// }

// console.log(
//   "[EMAIL_SERVICE] Module loaded at",
//   new Date().toISOString(),
// );

// console.log("[EMAIL_SERVICE] SMTP Config check:", {
//   hostConfigured: Boolean(env.smtp?.host),
//   portConfigured: Boolean(env.smtp?.port),
//   userConfigured: Boolean(env.smtp?.user),
//   passConfigured: Boolean(env.smtp?.pass),
// });

// const hasSmtpConfig = (): boolean => {
//   const config = Boolean(
//     env.smtp?.host &&
//       env.smtp?.port &&
//       env.smtp?.user &&
//       env.smtp?.pass,
//   );

//   console.log(
//     "[EMAIL_SERVICE] hasSmtpConfig():",
//     config,
//   );

//   return config;
// };

// const normalizeEmail = (email: string): string => {
//   return email
//     .replace(/\\@/g, "@")
//     .trim()
//     .toLowerCase();
// };

// export const sendEmail = async (
//   message: EmailMessage,
// ) => {
//   console.log(
//     "[EMAIL_SERVICE] sendEmail() called:",
//     new Date().toISOString(),
//   );

//   const to = normalizeEmail(message.to);

//   console.log("[EMAIL_SERVICE] Message:", {
//     to,
//     subject: message.subject,
//     textLength: message.text?.length || 0,
//   });

//   if (!hasSmtpConfig()) {
//     console.error(
//       "[EMAIL_SERVICE] SMTP configuration missing",
//     );

//     throw new Error(
//       "SMTP configuration is missing.",
//     );
//   }

//   const host = String(env.smtp.host).trim();

//   const port = Number(env.smtp.port);

//   const user = String(env.smtp.user).trim();

//   const pass = String(env.smtp.pass);

//   if (!host) {
//     throw new Error(
//       "SMTP_HOST is missing.",
//     );
//   }

//   if (!port) {
//     throw new Error(
//       "SMTP_PORT is missing.",
//     );
//   }

//   if (!user) {
//     throw new Error(
//       "SMTP_USER is missing.",
//     );
//   }

//   if (!pass) {
//     throw new Error(
//       "SMTP_PASS is missing.",
//     );
//   }

//   /**
//    * Gmail SMTP:
//    *
//    * Port 587 = STARTTLS
//    * Port 465 = SSL
//    */
//   const secure = port === 465;

//   const transporterConfig = {
//     host,
//     port,
//     secure,

//     auth: {
//       user,
//       pass,
//     },

//     /**
//      * For port 587, require STARTTLS.
//      */
//     requireTLS: port === 587,

//     connectionTimeout: 30_000,
//     greetingTimeout: 30_000,
//     socketTimeout: 60_000,

//     debug: true,
//     logger: true,
//   };

//   console.log(
//     "[EMAIL_SERVICE] Creating SMTP transporter:",
//     {
//       host,
//       port,
//       secure,
//       requireTLS:
//         transporterConfig.requireTLS,

//       user,

//       passwordConfigured:
//         Boolean(pass),

//       passwordLength:
//         pass.length,
//     },
//   );

//   const transporter =
//     nodemailer.createTransport(
//       transporterConfig,
//     );

//   try {
//     /**
//      * STEP 1
//      * Verify SMTP connection.
//      */
//     console.log(
//       "[EMAIL_SERVICE] Verifying SMTP connection...",
//     );

//     await transporter.verify();

//     console.log(
//       "[EMAIL_SERVICE] SMTP connection verified",
//     );

//     /**
//      * STEP 2
//      * Prepare email.
//      */
//     const mailOptions = {
//       from: `"Transport Team" <${user}>`,

//       to,

//       subject: message.subject,

//       text: message.text,

//       html: `
//         <div style="font-family: Arial, sans-serif; line-height: 1.6;">
//           ${message.text.replace(
//             /\n/g,
//             "<br>",
//           )}
//         </div>
//       `,
//     };

//     console.log(
//       "[EMAIL_SERVICE] Sending email:",
//       {
//         from: mailOptions.from,
//         to: mailOptions.to,
//         subject: mailOptions.subject,
//       },
//     );

//     /**
//      * STEP 3
//      * Actually send email.
//      */
//     const info =
//       await transporter.sendMail(
//         mailOptions,
//       );

//     console.log(
//       "[EMAIL_SERVICE] EMAIL SENT",
//     );

//     console.log(
//       "[EMAIL_SERVICE] SMTP response:",
//       {
//         messageId:
//           info.messageId,

//         response:
//           info.response,

//         accepted:
//           info.accepted,

//         rejected:
//           info.rejected,

//         envelope:
//           info.envelope,
//       },
//     );

//     /**
//      * STEP 4
//      * Make sure recipient was accepted.
//      */
//     const accepted =
//       Array.isArray(info.accepted)
//         ? info.accepted
//         : [];

//     const rejected =
//       Array.isArray(info.rejected)
//         ? info.rejected
//         : [];

//     if (
//       accepted.length === 0 ||
//       rejected.length > 0
//     ) {
//       console.error(
//         "[EMAIL_SERVICE] Recipient was not accepted",
//         {
//           accepted,
//           rejected,
//         },
//       );

//       throw new Error(
//         `SMTP recipient rejected. accepted=${accepted.length}, rejected=${rejected.length}`,
//       );
//     }

//     console.log(
//       "[EMAIL_SERVICE] Recipient accepted by SMTP:",
//       accepted,
//     );

//     return info;
//   } catch (error) {
//     console.error(
//       "[EMAIL_SERVICE] EMAIL SEND FAILED",
//     );

//     if (error instanceof Error) {
//       console.error(
//         "[EMAIL_SERVICE] Error:",
//         {
//           name: error.name,
//           message: error.message,
//           stack: error.stack,
//           code: (error as any).code,
//           command: (error as any).command,
//           response:
//             (error as any).response,
//           responseCode:
//             (error as any).responseCode,
//         },
//       );
//     } else {
//       console.error(
//         "[EMAIL_SERVICE] Unknown error:",
//         error,
//       );
//     }

//     throw error;
//   } finally {
//     /**
//      * Close SMTP connection.
//      */
//     transporter.close();

//     console.log(
//       "[EMAIL_SERVICE] SMTP transporter closed",
//     );
//   }
// };




import nodemailer from "nodemailer";
import { env } from "../config/env";

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

console.log("[EMAIL_SERVICE] Module loaded at", new Date().toISOString());

console.log("[EMAIL_SERVICE] SMTP Config check:", {
  hostConfigured: Boolean(env.smtp?.host),
  portConfigured: Boolean(env.smtp?.port),
  userConfigured: Boolean(env.smtp?.user),
  passConfigured: Boolean(env.smtp?.pass),
});

const hasSmtpConfig = (): boolean => {
  const config = Boolean(
    env.smtp?.host &&
      env.smtp?.port &&
      env.smtp?.user &&
      env.smtp?.pass,
  );

  console.log("[EMAIL_SERVICE] hasSmtpConfig():", config);
  return config;
};

const normalizeEmail = (email: string): string => {
  return email
    .replace(/\\@/g, "@")
    .trim()
    .toLowerCase();
};

export const sendEmail = async (message: EmailMessage) => {
  console.log("[EMAIL_SERVICE] ========== SENDING EMAIL ==========");
  console.log("[EMAIL_SERVICE] sendEmail() called:", new Date().toISOString());

  const to = normalizeEmail(message.to);
  const text = message.text?.trim() || "";
  const subject = message.subject?.trim() || "Transport OTP";

  console.log("[EMAIL_SERVICE] Message:", {
    to,
    subject,
    textLength: text.length,
    hasHtml: Boolean(message.html),
  });

  if (!hasSmtpConfig()) {
    console.error("[EMAIL_SERVICE] SMTP configuration missing");
    throw new Error("SMTP configuration is missing.");
  }

  const host = String(env.smtp.host).trim();
  const port = Number(env.smtp.port);
  const user = String(env.smtp.user).trim();
  const pass = String(env.smtp.pass).trim();

  // Validate credentials
  if (!host) {
    throw new Error("SMTP_HOST is missing.");
  }
  if (!port) {
    throw new Error("SMTP_PORT is missing.");
  }
  if (!user) {
    throw new Error("SMTP_USER is missing.");
  }
  if (!pass || pass.length < 8) {
    throw new Error(`SMTP_PASS is invalid (length: ${pass.length}).`);
  }

  // For Gmail, use port 587 with STARTTLS
  const secure = port === 465;
  const requireTLS = port === 587;

  const transporterConfig = {
    host,
    port,
    secure,
    auth: {
      user,
      pass,
    },
    requireTLS,
    connectionTimeout: 30000,
    greetingTimeout: 30000,
    socketTimeout: 60000,
    debug: true,
    logger: true,
  };

  console.log("[EMAIL_SERVICE] Transporter Config:", {
    host,
    port,
    secure,
    requireTLS,
    user,
    passLength: pass.length,
    passFirstChar: pass.charAt(0),
    passLastChar: pass.charAt(pass.length - 1),
  });

  const transporter = nodemailer.createTransport(transporterConfig);

  try {
    // Step 1: Verify SMTP connection
    console.log("[EMAIL_SERVICE] Verifying SMTP connection...");
    await transporter.verify();
    console.log("[EMAIL_SERVICE] ✅ SMTP connection verified");

    // Step 2: Prepare email
    const htmlContent = message.html || `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px; background-color: #f9f9f9;">
        <h2 style="color: #333; margin-bottom: 20px;">🚌 Transport OTP</h2>
        <div style="background-color: #fff; padding: 20px; border-radius: 8px; border-left: 4px solid #4CAF50;">
          ${text.replace(/\n/g, "<br>")}
        </div>
        <p style="color: #666; font-size: 14px; margin-top: 20px;">
          This is an automated message. Please do not reply to this email.
        </p>
      </div>
    `;

    const mailOptions = {
      from: `"Transport Team" <${user}>`,
      to,
      subject,
      text: text,
      html: htmlContent,
      headers: {
        'X-Priority': '1',
        'X-MSMail-Priority': 'High',
        'Importance': 'high'
      }
    };

    console.log("[EMAIL_SERVICE] Sending email:", {
      from: mailOptions.from,
      to: mailOptions.to,
      subject: mailOptions.subject,
      textLength: mailOptions.text.length,
      htmlLength: mailOptions.html.length,
    });

    // Step 3: Send email
    const info = await transporter.sendMail(mailOptions);

    console.log("[EMAIL_SERVICE] ✅ EMAIL SENT SUCCESSFULLY!");
    console.log("[EMAIL_SERVICE] SMTP response:", {
      messageId: info.messageId,
      response: info.response,
      accepted: info.accepted,
      rejected: info.rejected,
      envelope: info.envelope,
    });

    // Step 4: Check if recipient was accepted
    const accepted = Array.isArray(info.accepted) ? info.accepted : [];
    const rejected = Array.isArray(info.rejected) ? info.rejected : [];

    if (accepted.length === 0 || rejected.length > 0) {
      console.error("[EMAIL_SERVICE] Recipient was not accepted", {
        accepted,
        rejected,
      });
      throw new Error(
        `SMTP recipient rejected. accepted=${accepted.length}, rejected=${rejected.length}`,
      );
    }

    console.log("[EMAIL_SERVICE] Recipient accepted by SMTP:", accepted);

    return info;
  } catch (error) {
    console.error("[EMAIL_SERVICE] ❌ EMAIL SEND FAILED");
    
    // 🔥 CRITICAL: Full error log
    if (error instanceof Error) {
      const errorDetails = {
        name: error.name,
        message: error.message,
        stack: error.stack,
        code: (error as any).code,
        command: (error as any).command,
        response: (error as any).response,
        responseCode: (error as any).responseCode,
      };
      console.error("[EMAIL_SERVICE] Error details:", errorDetails);
      
      // 🔥 Re-throw with more context
      throw new Error(`Email send failed: ${error.message} (Code: ${(error as any).code || 'unknown'})`);
    } else {
      console.error("[EMAIL_SERVICE] Unknown error:", error);
      throw new Error(`Email send failed: ${String(error)}`);
    }
  } finally {
    transporter.close();
    console.log("[EMAIL_SERVICE] SMTP transporter closed");
  }
}; 