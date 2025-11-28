import nodemailer from 'nodemailer';
import QRCode from 'qrcode';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const createTransporter = () => {
  const emailUser = process.env.EMAIL_USER || '***REDACTED***';
  const emailPass = process.env.EMAIL_PASS || 'jvhv iwrc nskg lqpd';
  const emailHost = process.env.EMAIL_HOST;
  const emailPort = process.env.EMAIL_PORT ? parseInt(process.env.EMAIL_PORT) : null;
  const emailSecure = process.env.EMAIL_SECURE === 'true';

  // If custom SMTP settings are provided, use them
  if (emailHost && emailPort) {
    return nodemailer.createTransport({
      host: emailHost,
      port: emailPort,
      secure: emailSecure,
      auth: {
        user: emailUser,
        pass: emailPass
      },
      tls: {
        rejectUnauthorized: false // For self-signed certificates
      }
    });
  }

  // Default to Gmail
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: emailUser,
      pass: emailPass
    },
    // Add connection timeout
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 10000
  });
};

// Verify transporter connection
const verifyTransporter = async (transporter) => {
  try {
    await transporter.verify();
    console.log('✅ Email server connection verified');
    return true;
  } catch (error) {
    console.error('❌ Email server connection failed:', error.message);
    return false;
  }
};

// Send verification email
export const sendVerificationEmail = async (user, verificationToken, isApprovalEmail = false) => {
  try {
    console.log('📧 Creating email transporter...');
    const transporter = createTransporter();
    
    // Verify connection before sending
    const isVerified = await verifyTransporter(transporter);
    if (!isVerified) {
      return { 
        success: false, 
        error: 'Email server connection failed. Please check your email configuration.' 
      };
    }
    
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const verificationUrl = `${frontendUrl}/verify-email/${verificationToken}`;
    const emailUser = process.env.EMAIL_USER || '***REDACTED***';
    const userName = user.firstName || user.companyName || user.username || 'User';
    
    console.log('📧 Preparing email for:', user.email);
    console.log('📧 Verification URL:', verificationUrl);
    console.log('📧 Email type:', isApprovalEmail ? 'Approval' : 'Registration');
    
    // Different email content for registration vs approval
    const subject = isApprovalEmail 
      ? 'Verify Your Planit Account - Action Required'
      : 'Verify Your Planit Account Email';
    
    const introText = isApprovalEmail
      ? `Your Planit account has been approved by the administrator. To complete your registration and start using Planit, please verify your email address by clicking the link below:`
      : `Thank you for registering with Planit! To complete your registration and start using Planit, please verify your email address by clicking the link below:`;
    
    const htmlIntro = isApprovalEmail
      ? `Your account has been approved by the administrator. To complete your registration and start using Planit, 
                please verify your email address by clicking the button below. After verification, you will be redirected to the login page.`
      : `Thank you for registering with Planit! To complete your registration and start using Planit, 
                please verify your email address by clicking the button below. After verification, you will be able to log in to your account.`;
    
    const mailOptions = {
      from: `"Planit System"`,
      to: user.email,
      subject: subject,
      text: `Hello ${userName}!

${introText}

${verificationUrl}

After verification, you will be redirected to the login page.

This verification link will expire in 24 hours. If you didn't create an account with Planit, please ignore this email.

Best regards,
The Planit Team`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f4f4f4;">
          <div style="max-width: 600px; margin: 0 auto; background-color: white;">
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 600;">Welcome to Planit!</h1>
            </div>
            
            <div style="padding: 30px; background: #f8f9fa;">
              <h2 style="color: #333; margin-bottom: 20px; font-size: 24px;">Hello ${userName}!</h2>
              
              <p style="color: #555; line-height: 1.6; margin-bottom: 20px; font-size: 16px;">
                ${htmlIntro}
              </p>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${verificationUrl}" 
                   style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                          color: white; 
                          padding: 15px 30px; 
                          text-decoration: none; 
                          border-radius: 8px; 
                          font-weight: 600; 
                          display: inline-block;
                          font-size: 16px;">
                  Verify Email Address
                </a>
              </div>
              
              <p style="color: #666; font-size: 14px; line-height: 1.6; margin-top: 20px;">
                If the button doesn't work, you can copy and paste this link into your browser:<br>
                <a href="${verificationUrl}" style="color: #667eea; word-break: break-all; text-decoration: none;">${verificationUrl}</a>
              </p>
              
              <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6;">
                <p style="color: #888; font-size: 12px; margin: 0;">
                  This verification link will expire in 24 hours. If you didn't create an account with Planit, 
                  please ignore this email.
                </p>
              </div>
            </div>
            
            <div style="background: #2c3e50; padding: 20px; text-align: center;">
              <p style="color: #ecf0f1; margin: 0; font-size: 12px;">© ${new Date().getFullYear()} Planit. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `
    };

    console.log('📧 Sending email...');
    const result = await transporter.sendMail(mailOptions);
    console.log('✅ Verification email sent successfully!');
    console.log('   Message ID:', result.messageId);
    console.log('   To:', user.email);
    return { success: true, messageId: result.messageId };
    
  } catch (error) {
    console.error('❌ Error sending verification email:', error);
    console.error('   Error details:', {
      message: error.message,
      code: error.code,
      command: error.command,
      response: error.response
    });
    return { 
      success: false, 
      error: error.message,
      details: {
        code: error.code,
        command: error.command,
        response: error.response
      }
    };
  }
};

// Send comment warning email (when comment is deleted for being inappropriate)
export const sendCommentWarningEmail = async (user, eventName, eventType) => {
  try {
    console.log('📧 Creating email transporter for comment warning...');
    const transporter = createTransporter();
    
    const isVerified = await verifyTransporter(transporter);
    if (!isVerified) {
      return {
        success: false,
        error: 'Email server connection failed. Please check your email configuration.'
      };
    }
    
    const emailUser = process.env.EMAIL_USER || '***REDACTED***';
    const userName = user.firstName || user.username || 'User';
    
    console.log('📧 Preparing comment warning email for:', user.email);
    
    const mailOptions = {
      from: `"Planit System"`,
      to: user.email,
      subject: 'Warning: Inappropriate Comment Removed',
      text: `Hello ${userName},

We are writing to inform you that one of your comments on the event "${eventName}" (${eventType}) has been removed by an administrator for violating our community guidelines.

Please ensure that all future comments are respectful and appropriate. Repeated violations may result in account restrictions.

If you have any questions or concerns, please contact support.

Best regards,
The Planit Team`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f4f4f4;">
          <div style="max-width: 600px; margin: 0 auto; background-color: white;">
            <div style="background: linear-gradient(135deg, #dc3545 0%, #c82333 100%); padding: 30px; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 600;">⚠️ Comment Warning</h1>
            </div>
            
            <div style="padding: 30px; background: #f8f9fa;">
              <h2 style="color: #333; margin-bottom: 20px; font-size: 24px;">Hello ${userName},</h2>
              
              <p style="color: #555; line-height: 1.6; margin-bottom: 20px; font-size: 16px;">
                We are writing to inform you that one of your comments on the event <strong>"${eventName}"</strong> (${eventType}) has been removed by an administrator for violating our community guidelines.
              </p>
              
              <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0;">
                <p style="color: #856404; margin: 0; font-size: 14px;">
                  <strong>⚠️ Important:</strong> Please ensure that all future comments are respectful and appropriate. Repeated violations may result in account restrictions.
                </p>
              </div>
              
              <p style="color: #555; line-height: 1.6; margin-top: 20px; font-size: 16px;">
                If you have any questions or concerns, please contact support.
              </p>
            </div>
            
            <div style="background: #2c3e50; padding: 20px; text-align: center;">
              <p style="color: #ecf0f1; margin: 0; font-size: 12px;">© ${new Date().getFullYear()} Planit. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `
    };
    
    console.log('📧 Sending comment warning email...');
    const result = await transporter.sendMail(mailOptions);
    console.log('✅ Comment warning email sent successfully!');
    console.log('   Message ID:', result.messageId);
    console.log('   To:', user.email);
    return { success: true, messageId: result.messageId };
    
  } catch (error) {
    console.error('❌ Error sending comment warning email:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Send payment receipt email for Student/Staff/TA/Professor
export const sendPaymentReceiptEmail = async (user, eventName, eventType, amount, paymentMethod, transactionId = null) => {
  try {
    console.log('📧 Creating email transporter for payment receipt...');
    const transporter = createTransporter();
    
    const isVerified = await verifyTransporter(transporter);
    if (!isVerified) {
      return {
        success: false,
        error: 'Email server connection failed. Please check your email configuration.'
      };
    }
    
    const emailUser = process.env.EMAIL_USER || '***REDACTED***';
    const userName = user.firstName || user.username || 'User';
    
    console.log('📧 Preparing payment receipt email for:', user.email);
    
    const mailOptions = {
      from: `"Planit System"`,
      to: user.email,
      subject: `Payment Receipt - ${eventName}`,
      text: `Hello ${userName},

Thank you for your payment! Your registration for "${eventName}" has been confirmed.

Payment Details:
- Event: ${eventName} (${eventType})
- Amount: ${amount} EGP
- Payment Method: ${paymentMethod}
${transactionId ? `- Transaction ID: ${transactionId}` : ''}
- Date: ${new Date().toLocaleString('en-US', { dateStyle: 'long', timeStyle: 'short' })}

You are now registered for this event. We look forward to seeing you there!

Best regards,
The Planit Team`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f4f4f4;">
          <div style="max-width: 600px; margin: 0 auto; background-color: white;">
            <div style="background: linear-gradient(135deg, #28a745 0%, #218838 100%); padding: 30px; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 600;">✓ Payment Receipt</h1>
            </div>
            
            <div style="padding: 30px; background: #f8f9fa;">
              <h2 style="color: #333; margin-bottom: 20px; font-size: 24px;">Hello ${userName},</h2>
              
              <p style="color: #555; line-height: 1.6; margin-bottom: 20px; font-size: 16px;">
                Thank you for your payment! Your registration for <strong>"${eventName}"</strong> has been confirmed.
              </p>
              
              <div style="background: white; border: 1px solid #dee2e6; border-radius: 8px; padding: 20px; margin: 20px 0;">
                <h3 style="color: #333; margin-top: 0; margin-bottom: 15px; font-size: 18px;">Payment Details</h3>
                <table style="width: 100%; border-collapse: collapse;">
                  <tr>
                    <td style="padding: 8px 0; color: #666; font-size: 14px;"><strong>Event:</strong></td>
                    <td style="padding: 8px 0; color: #333; font-size: 14px; text-align: right;">${eventName} (${eventType})</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #666; font-size: 14px;"><strong>Amount:</strong></td>
                    <td style="padding: 8px 0; color: #333; font-size: 14px; text-align: right;">${amount} EGP</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #666; font-size: 14px;"><strong>Payment Method:</strong></td>
                    <td style="padding: 8px 0; color: #333; font-size: 14px; text-align: right;">${paymentMethod}</td>
                  </tr>
                  ${transactionId ? `
                  <tr>
                    <td style="padding: 8px 0; color: #666; font-size: 14px;"><strong>Transaction ID:</strong></td>
                    <td style="padding: 8px 0; color: #333; font-size: 14px; text-align: right;">${transactionId}</td>
                  </tr>
                  ` : ''}
                  <tr>
                    <td style="padding: 8px 0; color: #666; font-size: 14px;"><strong>Date:</strong></td>
                    <td style="padding: 8px 0; color: #333; font-size: 14px; text-align: right;">${new Date().toLocaleString('en-US', { dateStyle: 'long', timeStyle: 'short' })}</td>
                  </tr>
                </table>
              </div>
              
              <p style="color: #555; line-height: 1.6; margin-top: 20px; font-size: 16px;">
                You are now registered for this event. We look forward to seeing you there!
              </p>
            </div>
            
            <div style="background: #2c3e50; padding: 20px; text-align: center;">
              <p style="color: #ecf0f1; margin: 0; font-size: 12px;">© ${new Date().getFullYear()} Planit. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `
    };
    
    console.log('📧 Sending payment receipt email...');
    const result = await transporter.sendMail(mailOptions);
    console.log('✅ Payment receipt email sent successfully!');
    console.log('   Message ID:', result.messageId);
    console.log('   To:', user.email);
    return { success: true, messageId: result.messageId };
    
  } catch (error) {
    console.error('❌ Error sending payment receipt email:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Send payment receipt email for Vendor
export const sendVendorPaymentReceiptEmail = async (vendor, eventName, eventType, amount, transactionId = null) => {
  try {
    console.log('📧 Creating email transporter for vendor payment receipt...');
    const transporter = createTransporter();
    
    const isVerified = await verifyTransporter(transporter);
    if (!isVerified) {
      return {
        success: false,
        error: 'Email server connection failed. Please check your email configuration.'
      };
    }
    
    const emailUser = process.env.EMAIL_USER || '***REDACTED***';
    const vendorName = vendor.companyName || vendor.username || 'Vendor';
    
    console.log('📧 Preparing vendor payment receipt email for:', vendor.email);
    
    const mailOptions = {
      from: `"Planit System"`,
      to: vendor.email,
      subject: `Payment Receipt - ${eventName} Participation`,
      text: `Hello ${vendorName},

Thank you for your payment! Your participation fee for "${eventName}" (${eventType}) has been confirmed.

Payment Details:
- Event: ${eventName} (${eventType})
- Amount: ${amount} EGP
- Payment Method: Credit Card (Stripe)
${transactionId ? `- Transaction ID: ${transactionId}` : ''}
- Date: ${new Date().toLocaleString('en-US', { dateStyle: 'long', timeStyle: 'short' })}

Your participation is now confirmed. We look forward to your participation!

Best regards,
The Planit Team`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f4f4f4;">
          <div style="max-width: 600px; margin: 0 auto; background-color: white;">
            <div style="background: linear-gradient(135deg, #28a745 0%, #218838 100%); padding: 30px; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 600;">✓ Payment Receipt</h1>
            </div>
            
            <div style="padding: 30px; background: #f8f9fa;">
              <h2 style="color: #333; margin-bottom: 20px; font-size: 24px;">Hello ${vendorName},</h2>
              
              <p style="color: #555; line-height: 1.6; margin-bottom: 20px; font-size: 16px;">
                Thank you for your payment! Your participation fee for <strong>"${eventName}"</strong> (${eventType}) has been confirmed.
              </p>
              
              <div style="background: white; border: 1px solid #dee2e6; border-radius: 8px; padding: 20px; margin: 20px 0;">
                <h3 style="color: #333; margin-top: 0; margin-bottom: 15px; font-size: 18px;">Payment Details</h3>
                <table style="width: 100%; border-collapse: collapse;">
                  <tr>
                    <td style="padding: 8px 0; color: #666; font-size: 14px;"><strong>Event:</strong></td>
                    <td style="padding: 8px 0; color: #333; font-size: 14px; text-align: right;">${eventName} (${eventType})</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #666; font-size: 14px;"><strong>Amount:</strong></td>
                    <td style="padding: 8px 0; color: #333; font-size: 14px; text-align: right;">${amount} EGP</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #666; font-size: 14px;"><strong>Payment Method:</strong></td>
                    <td style="padding: 8px 0; color: #333; font-size: 14px; text-align: right;">Credit Card (Stripe)</td>
                  </tr>
                  ${transactionId ? `
                  <tr>
                    <td style="padding: 8px 0; color: #666; font-size: 14px;"><strong>Transaction ID:</strong></td>
                    <td style="padding: 8px 0; color: #333; font-size: 14px; text-align: right;">${transactionId}</td>
                  </tr>
                  ` : ''}
                  <tr>
                    <td style="padding: 8px 0; color: #666; font-size: 14px;"><strong>Date:</strong></td>
                    <td style="padding: 8px 0; color: #333; font-size: 14px; text-align: right;">${new Date().toLocaleString('en-US', { dateStyle: 'long', timeStyle: 'short' })}</td>
                  </tr>
                </table>
              </div>
              
              <p style="color: #555; line-height: 1.6; margin-top: 20px; font-size: 16px;">
                Your participation is now confirmed. We look forward to your participation!
              </p>
            </div>
            
            <div style="background: #2c3e50; padding: 20px; text-align: center;">
              <p style="color: #ecf0f1; margin: 0; font-size: 12px;">© ${new Date().getFullYear()} Planit. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `
    };
    
    console.log('📧 Sending vendor payment receipt email...');
    const result = await transporter.sendMail(mailOptions);
    console.log('✅ Vendor payment receipt email sent successfully!');
    console.log('   Message ID:', result.messageId);
    console.log('   To:', vendor.email);
    return { success: true, messageId: result.messageId };
    
  } catch (error) {
    console.error('❌ Error sending vendor payment receipt email:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Send QR codes for registered visitors to vendor
export const sendVendorQRCodeEmail = async (vendor, eventName, eventType, attendees) => {
  const tempFiles = []; // Track temp files for cleanup
  
  try {
    console.log('📧 Creating email transporter for vendor QR codes...');
    const transporter = createTransporter();
    
    const isVerified = await verifyTransporter(transporter);
    if (!isVerified) {
      return {
        success: false,
        error: 'Email server connection failed. Please check your email configuration.'
      };
    }
    
    const emailUser = process.env.EMAIL_USER || '***REDACTED***';
    const vendorName = vendor.companyName || vendor.username || 'Vendor';
    
    console.log('📧 Preparing QR code email for vendor:', vendor.email);
    console.log('📧 Generating QR codes for', attendees.length, 'attendees');
    
    // Create temp directory for QR codes
    const tempDir = path.join(__dirname, '../../temp-qrcodes');
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }
    
    // Generate QR codes for each attendee and save as files
    const qrCodeAttachments = [];
    const qrCodeLinks = [];
    
    for (let i = 0; i < attendees.length; i++) {
      const attendee = attendees[i];
      // Generate a unique QR code URL for each attendee
      const qrUrl = `https://google.com?event=${encodeURIComponent(eventName)}&attendee=${encodeURIComponent(attendee.name)}&email=${encodeURIComponent(attendee.email)}`;
      
      try {
        // Generate QR code as buffer
        const qrCodeBuffer = await QRCode.toBuffer(qrUrl, {
          width: 300,
          margin: 2,
          color: {
            dark: '#000000',
            light: '#FFFFFF'
          }
        });
        
        // Save to temp file
        const safeName = attendee.name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
        const filename = `qr_${safeName}_${Date.now()}_${i}.png`;
        const filepath = path.join(tempDir, filename);
        fs.writeFileSync(filepath, qrCodeBuffer);
        tempFiles.push(filepath);
        
        // Create attachment info
        qrCodeAttachments.push({
          filename: `QR_${attendee.name.replace(/[^a-z0-9]/gi, '_')}.png`,
          path: filepath,
          cid: `qrcode_${i}` // Content-ID for embedding in HTML
        });
        
        // Also generate data URL for fallback link
        const qrCodeDataUrl = await QRCode.toDataURL(qrUrl, {
          width: 300,
          margin: 2,
          color: {
            dark: '#000000',
            light: '#FFFFFF'
          }
        });
        
        qrCodeLinks.push({
          name: attendee.name,
          email: attendee.email,
          cid: `qrcode_${i}`,
          dataUrl: qrCodeDataUrl
        });
      } catch (qrError) {
        console.error(`Error generating QR code for ${attendee.name}:`, qrError);
      }
    }
    
    // Build HTML with embedded QR codes using CID
    const qrCodesHTML = qrCodeLinks.map((attendeeQR) => `
      <div style="background: white; border: 1px solid #dee2e6; border-radius: 8px; padding: 20px; margin: 15px 0; text-align: center;">
        <h4 style="color: #333; margin-top: 0; margin-bottom: 10px; font-size: 16px;">${attendeeQR.name}</h4>
        <p style="color: #666; font-size: 14px; margin-bottom: 15px;">${attendeeQR.email}</p>
        <div style="margin: 15px 0;">
          <img src="cid:${attendeeQR.cid}" alt="QR Code for ${attendeeQR.name}" style="max-width: 300px; height: auto; border: 1px solid #dee2e6; border-radius: 4px; display: block; margin: 0 auto;" />
        </div>
        <p style="color: #888; font-size: 12px; margin-top: 10px; margin-bottom: 5px;">Please head to the nearest GUC gate and use this QR code</p>
        <p style="color: #667eea; font-size: 12px; margin: 0;">
          <a href="${attendeeQR.dataUrl}" target="_blank" style="color: #667eea; text-decoration: none;">Click here to open QR code in new tab</a>
        </p>
      </div>
    `).join('');
    
    const mailOptions = {
      from: `"Planit System" <${emailUser}>`,
      to: vendor.email,
      subject: `QR Codes for ${eventName} - Registered Visitors`,
      text: `Hello ${vendorName},

Please find below the QR codes for all registered visitors attending "${eventName}" (${eventType}).

${attendees.map(a => `- ${a.name} (${a.email})`).join('\n')}

Each visitor should present their QR code at the nearest GUC gate for entry.

The QR code images are attached to this email. You can also view them by clicking the links in the email.

Best regards,
The Planit Team`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f4f4f4;">
          <div style="max-width: 600px; margin: 0 auto; background-color: white;">
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 600;">📱 Visitor QR Codes</h1>
            </div>
            
            <div style="padding: 30px; background: #f8f9fa;">
              <h2 style="color: #333; margin-bottom: 20px; font-size: 24px;">Hello ${vendorName},</h2>
              
              <p style="color: #555; line-height: 1.6; margin-bottom: 20px; font-size: 16px;">
                Please find below the QR codes for all registered visitors attending <strong>"${eventName}"</strong> (${eventType}).
              </p>
              
              <div style="background: #e7f3ff; border-left: 4px solid #2196F3; padding: 15px; margin: 20px 0;">
                <p style="color: #0c5460; margin: 0; font-size: 14px;">
                  <strong>ℹ️ Instructions:</strong> Each visitor should present their QR code at the nearest GUC gate for entry. If the QR codes don't display below, you can click the links to open them in a new tab, or check the email attachments.
                </p>
              </div>
              
              ${qrCodesHTML}
              
              <p style="color: #555; line-height: 1.6; margin-top: 20px; font-size: 16px;">
                Total registered visitors: <strong>${attendees.length}</strong>
              </p>
              
              <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0;">
                <p style="color: #856404; margin: 0; font-size: 14px;">
                  <strong>📎 Note:</strong> All QR codes are also attached to this email as PNG files for easy access.
                </p>
              </div>
            </div>
            
            <div style="background: #2c3e50; padding: 20px; text-align: center;">
              <p style="color: #ecf0f1; margin: 0; font-size: 12px;">© ${new Date().getFullYear()} Planit. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `,
      attachments: qrCodeAttachments
    };
    
    console.log('📧 Sending vendor QR code email...');
    const result = await transporter.sendMail(mailOptions);
    console.log('✅ Vendor QR code email sent successfully!');
    console.log('   Message ID:', result.messageId);
    console.log('   To:', vendor.email);
    console.log('   QR codes included:', qrCodeAttachments.length);
    
    // Clean up temp files
    tempFiles.forEach(file => {
      try {
        if (fs.existsSync(file)) {
          fs.unlinkSync(file);
        }
      } catch (cleanupError) {
        console.error('Error cleaning up temp file:', cleanupError);
      }
    });
    
    return { success: true, messageId: result.messageId };
    
  } catch (error) {
    console.error('❌ Error sending vendor QR code email:', error);
    
    // Clean up temp files on error
    tempFiles.forEach(file => {
      try {
        if (fs.existsSync(file)) {
          fs.unlinkSync(file);
        }
      } catch (cleanupError) {
        console.error('Error cleaning up temp file:', cleanupError);
      }
    });
    
    return {
      success: false,
      error: error.message
    };
  }
};

// Send application acceptance email to vendor
export const sendApplicationAcceptanceEmail = async (vendor, eventName, eventType, participationFee, paymentDeadline) => {
  try {
    console.log('📧 Creating email transporter for application acceptance...');
    const transporter = createTransporter();
    
    const isVerified = await verifyTransporter(transporter);
    if (!isVerified) {
      return {
        success: false,
        error: 'Email server connection failed. Please check your email configuration.'
      };
    }
    
    const emailUser = process.env.EMAIL_USER || '***REDACTED***';
    const vendorName = vendor.companyName || vendor.username || 'Vendor';
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    
    console.log('📧 Preparing application acceptance email for:', vendor.email);
    
    const mailOptions = {
      from: `"Planit System" <${emailUser}>`,
      to: vendor.email,
      subject: `Application Accepted - ${eventName}`,
      text: `Hello ${vendorName},

Great news! Your application to participate in "${eventName}" (${eventType}) has been accepted.

Next Steps:
- Participation Fee: ${participationFee} EGP
- Payment Deadline: ${paymentDeadline.toLocaleString('en-US', { dateStyle: 'long', timeStyle: 'short' })}
- Please complete payment within 3 days to secure your participation

You can view your application and make payment by logging into your Planit account.

Best regards,
The Planit Team`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f4f4f4;">
          <div style="max-width: 600px; margin: 0 auto; background-color: white;">
            <div style="background: linear-gradient(135deg, #28a745 0%, #218838 100%); padding: 30px; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 600;">✓ Application Accepted!</h1>
            </div>
            
            <div style="padding: 30px; background: #f8f9fa;">
              <h2 style="color: #333; margin-bottom: 20px; font-size: 24px;">Hello ${vendorName},</h2>
              
              <p style="color: #555; line-height: 1.6; margin-bottom: 20px; font-size: 16px;">
                Great news! Your application to participate in <strong>"${eventName}"</strong> (${eventType}) has been accepted.
              </p>
              
              <div style="background: #e7f3ff; border-left: 4px solid #2196F3; padding: 15px; margin: 20px 0;">
                <p style="color: #0c5460; margin: 0; font-size: 14px; font-weight: 600;">
                  ⚠️ Action Required: Please complete payment within 3 days to secure your participation.
                </p>
              </div>
              
              <div style="background: white; border: 1px solid #dee2e6; border-radius: 8px; padding: 20px; margin: 20px 0;">
                <h3 style="color: #333; margin-top: 0; margin-bottom: 15px; font-size: 18px;">Payment Details</h3>
                <table style="width: 100%; border-collapse: collapse;">
                  <tr>
                    <td style="padding: 8px 0; color: #666; font-size: 14px;"><strong>Participation Fee:</strong></td>
                    <td style="padding: 8px 0; color: #333; font-size: 14px; text-align: right;">${participationFee} EGP</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #666; font-size: 14px;"><strong>Payment Deadline:</strong></td>
                    <td style="padding: 8px 0; color: #333; font-size: 14px; text-align: right;">${paymentDeadline.toLocaleString('en-US', { dateStyle: 'long', timeStyle: 'short' })}</td>
                  </tr>
                </table>
              </div>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${frontendUrl}/vendor-dashboard" 
                   style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                          color: white; 
                          padding: 15px 30px; 
                          text-decoration: none; 
                          border-radius: 8px; 
                          font-weight: 600; 
                          display: inline-block;
                          font-size: 16px;">
                  View Application & Pay
                </a>
              </div>
              
              <p style="color: #555; line-height: 1.6; margin-top: 20px; font-size: 16px;">
                You can view your application and make payment by logging into your Planit account.
              </p>
            </div>
            
            <div style="background: #2c3e50; padding: 20px; text-align: center;">
              <p style="color: #ecf0f1; margin: 0; font-size: 12px;">© ${new Date().getFullYear()} Planit. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `
    };
    
    console.log('📧 Sending application acceptance email...');
    const result = await transporter.sendMail(mailOptions);
    console.log('✅ Application acceptance email sent successfully!');
    console.log('   Message ID:', result.messageId);
    console.log('   To:', vendor.email);
    return { success: true, messageId: result.messageId };
    
  } catch (error) {
    console.error('❌ Error sending application acceptance email:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Send application rejection email to vendor
export const sendApplicationRejectionEmail = async (vendor, eventName, eventType, rejectionReason = null) => {
  try {
    console.log('📧 Creating email transporter for application rejection...');
    const transporter = createTransporter();
    
    const isVerified = await verifyTransporter(transporter);
    if (!isVerified) {
      return {
        success: false,
        error: 'Email server connection failed. Please check your email configuration.'
      };
    }
    
    const emailUser = process.env.EMAIL_USER || '***REDACTED***';
    const vendorName = vendor.companyName || vendor.username || 'Vendor';
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    
    console.log('📧 Preparing application rejection email for:', vendor.email);
    
    const mailOptions = {
      from: `"Planit System" <${emailUser}>`,
      to: vendor.email,
      subject: `Application Update - ${eventName}`,
      text: `Hello ${vendorName},

We regret to inform you that your application to participate in "${eventName}" (${eventType}) has been rejected.

${rejectionReason ? `Reason: ${rejectionReason}` : 'Unfortunately, we are unable to accommodate your application at this time.'}

If you have any questions or would like to discuss this decision, please contact the Events Office.

Best regards,
The Planit Team`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f4f4f4;">
          <div style="max-width: 600px; margin: 0 auto; background-color: white;">
            <div style="background: linear-gradient(135deg, #dc3545 0%, #c82333 100%); padding: 30px; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 600;">Application Update</h1>
            </div>
            
            <div style="padding: 30px; background: #f8f9fa;">
              <h2 style="color: #333; margin-bottom: 20px; font-size: 24px;">Hello ${vendorName},</h2>
              
              <p style="color: #555; line-height: 1.6; margin-bottom: 20px; font-size: 16px;">
                We regret to inform you that your application to participate in <strong>"${eventName}"</strong> (${eventType}) has been rejected.
              </p>
              
              ${rejectionReason ? `
              <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0;">
                <p style="color: #856404; margin: 0; font-size: 14px;">
                  <strong>Reason:</strong> ${rejectionReason}
                </p>
              </div>
              ` : `
              <div style="background: #f8d7da; border-left: 4px solid #dc3545; padding: 15px; margin: 20px 0;">
                <p style="color: #721c24; margin: 0; font-size: 14px;">
                  Unfortunately, we are unable to accommodate your application at this time.
                </p>
              </div>
              `}
              
              <p style="color: #555; line-height: 1.6; margin-top: 20px; font-size: 16px;">
                If you have any questions or would like to discuss this decision, please contact the Events Office.
              </p>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${frontendUrl}/vendor-dashboard" 
                   style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                          color: white; 
                          padding: 15px 30px; 
                          text-decoration: none; 
                          border-radius: 8px; 
                          font-weight: 600; 
                          display: inline-block;
                          font-size: 16px;">
                  View Dashboard
                </a>
              </div>
            </div>
            
            <div style="background: #2c3e50; padding: 20px; text-align: center;">
              <p style="color: #ecf0f1; margin: 0; font-size: 12px;">© ${new Date().getFullYear()} Planit. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `
    };
    
    console.log('📧 Sending application rejection email...');
    const result = await transporter.sendMail(mailOptions);
    console.log('✅ Application rejection email sent successfully!');
    console.log('   Message ID:', result.messageId);
    console.log('   To:', vendor.email);
    return { success: true, messageId: result.messageId };
    
  } catch (error) {
    console.error('❌ Error sending application rejection email:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Send gym session cancellation email to registered users
export const sendGymSessionCancellationEmail = async (user, gymSession) => {
  try {
    console.log('📧 Creating email transporter for gym session cancellation...');
    const transporter = createTransporter();
    
    const isVerified = await verifyTransporter(transporter);
    if (!isVerified) {
      return {
        success: false,
        error: 'Email server connection failed. Please check your email configuration.'
      };
    }
    
    const emailUser = process.env.EMAIL_USER || '***REDACTED***';
    const userName = user.firstName || user.username || 'User';
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    
    console.log('📧 Preparing gym session cancellation email for:', user.email);
    
    const sessionDate = new Date(gymSession.date).toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
    const sessionTime = gymSession.time;
    const sessionType = gymSession.type.charAt(0).toUpperCase() + gymSession.type.slice(1);
    
    const mailOptions = {
      from: `"Planit System" <${emailUser}>`,
      to: user.email,
      subject: `Gym Session Cancelled - ${sessionType}`,
      text: `Hello ${userName},

We regret to inform you that the gym session you registered for has been cancelled.

Session Details:
- Type: ${sessionType}
- Date: ${sessionDate}
- Time: ${sessionTime}
- Duration: ${gymSession.duration} minutes

We apologize for any inconvenience this may cause. Please check the Planit platform for other available gym sessions.

Best regards,
The Planit Team`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f4f4f4;">
          <div style="max-width: 600px; margin: 0 auto; background-color: white;">
            <div style="background: linear-gradient(135deg, #dc3545 0%, #c82333 100%); padding: 30px; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 600;">⚠️ Gym Session Cancelled</h1>
            </div>
            
            <div style="padding: 30px; background: #f8f9fa;">
              <h2 style="color: #333; margin-bottom: 20px; font-size: 24px;">Hello ${userName},</h2>
              
              <p style="color: #555; line-height: 1.6; margin-bottom: 20px; font-size: 16px;">
                We regret to inform you that the gym session you registered for has been cancelled.
              </p>
              
              <div style="background: white; border: 1px solid #dee2e6; border-radius: 8px; padding: 20px; margin: 20px 0;">
                <h3 style="color: #333; margin-top: 0; margin-bottom: 15px; font-size: 18px;">Session Details</h3>
                <table style="width: 100%; border-collapse: collapse;">
                  <tr>
                    <td style="padding: 8px 0; color: #666; font-size: 14px;"><strong>Type:</strong></td>
                    <td style="padding: 8px 0; color: #333; font-size: 14px; text-align: right;">${sessionType}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #666; font-size: 14px;"><strong>Date:</strong></td>
                    <td style="padding: 8px 0; color: #333; font-size: 14px; text-align: right;">${sessionDate}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #666; font-size: 14px;"><strong>Time:</strong></td>
                    <td style="padding: 8px 0; color: #333; font-size: 14px; text-align: right;">${sessionTime}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #666; font-size: 14px;"><strong>Duration:</strong></td>
                    <td style="padding: 8px 0; color: #333; font-size: 14px; text-align: right;">${gymSession.duration} minutes</td>
                  </tr>
                </table>
              </div>
              
              <div style="background: #f8d7da; border-left: 4px solid #dc3545; padding: 15px; margin: 20px 0;">
                <p style="color: #721c24; margin: 0; font-size: 14px;">
                  We apologize for any inconvenience this may cause. Please check the Planit platform for other available gym sessions.
                </p>
              </div>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${frontendUrl}/dashboard" 
                   style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                          color: white; 
                          padding: 15px 30px; 
                          text-decoration: none; 
                          border-radius: 8px; 
                          font-weight: 600; 
                          display: inline-block;
                          font-size: 16px;">
                  View Available Sessions
                </a>
              </div>
            </div>
            
            <div style="background: #2c3e50; padding: 20px; text-align: center;">
              <p style="color: #ecf0f1; margin: 0; font-size: 12px;">© ${new Date().getFullYear()} Planit. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `
    };
    
    console.log('📧 Sending gym session cancellation email...');
    const result = await transporter.sendMail(mailOptions);
    console.log('✅ Gym session cancellation email sent successfully!');
    console.log('   Message ID:', result.messageId);
    console.log('   To:', user.email);
    return { success: true, messageId: result.messageId };
    
  } catch (error) {
    console.error('❌ Error sending gym session cancellation email:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Send gym session edit email to registered users
export const sendGymSessionEditEmail = async (user, gymSession, oldDate, oldTime, oldDuration) => {
  try {
    console.log('📧 Creating email transporter for gym session edit...');
    const transporter = createTransporter();
    
    const isVerified = await verifyTransporter(transporter);
    if (!isVerified) {
      return {
        success: false,
        error: 'Email server connection failed. Please check your email configuration.'
      };
    }
    
    const emailUser = process.env.EMAIL_USER || '***REDACTED***';
    const userName = user.firstName || user.username || 'User';
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    
    console.log('📧 Preparing gym session edit email for:', user.email);
    
    const sessionType = gymSession.type.charAt(0).toUpperCase() + gymSession.type.slice(1);
    const oldDateStr = new Date(oldDate).toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
    const newDateStr = new Date(gymSession.date).toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
    
    // Check what changed
    const dateChanged = oldDate.getTime() !== new Date(gymSession.date).getTime();
    const timeChanged = oldTime !== gymSession.time;
    const durationChanged = oldDuration !== gymSession.duration;
    
    const mailOptions = {
      from: `"Planit System" <${emailUser}>`,
      to: user.email,
      subject: `Gym Session Updated - ${sessionType}`,
      text: `Hello ${userName},

The gym session you registered for has been updated. Please review the changes below.

Session Type: ${sessionType}

${dateChanged ? `Date Changed: ${oldDateStr} → ${newDateStr}` : `Date: ${newDateStr}`}
${timeChanged ? `Time Changed: ${oldTime} → ${gymSession.time}` : `Time: ${gymSession.time}`}
${durationChanged ? `Duration Changed: ${oldDuration} minutes → ${gymSession.duration} minutes` : `Duration: ${gymSession.duration} minutes`}

Please make note of these changes. We apologize for any inconvenience.

Best regards,
The Planit Team`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f4f4f4;">
          <div style="max-width: 600px; margin: 0 auto; background-color: white;">
            <div style="background: linear-gradient(135deg, #ffc107 0%, #ff9800 100%); padding: 30px; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 600;">📝 Gym Session Updated</h1>
            </div>
            
            <div style="padding: 30px; background: #f8f9fa;">
              <h2 style="color: #333; margin-bottom: 20px; font-size: 24px;">Hello ${userName},</h2>
              
              <p style="color: #555; line-height: 1.6; margin-bottom: 20px; font-size: 16px;">
                The gym session you registered for has been updated. Please review the changes below.
              </p>
              
              <div style="background: white; border: 1px solid #dee2e6; border-radius: 8px; padding: 20px; margin: 20px 0;">
                <h3 style="color: #333; margin-top: 0; margin-bottom: 15px; font-size: 18px;">Session Details</h3>
                <table style="width: 100%; border-collapse: collapse;">
                  <tr>
                    <td style="padding: 8px 0; color: #666; font-size: 14px;"><strong>Type:</strong></td>
                    <td style="padding: 8px 0; color: #333; font-size: 14px; text-align: right;">${sessionType}</td>
                  </tr>
                  ${dateChanged ? `
                  <tr>
                    <td style="padding: 8px 0; color: #666; font-size: 14px;"><strong>Date:</strong></td>
                    <td style="padding: 8px 0; color: #333; font-size: 14px; text-align: right;">
                      <span style="text-decoration: line-through; color: #999;">${oldDateStr}</span>
                      <span style="margin-left: 10px; color: #28a745; font-weight: 600;">→ ${newDateStr}</span>
                    </td>
                  </tr>
                  ` : `
                  <tr>
                    <td style="padding: 8px 0; color: #666; font-size: 14px;"><strong>Date:</strong></td>
                    <td style="padding: 8px 0; color: #333; font-size: 14px; text-align: right;">${newDateStr}</td>
                  </tr>
                  `}
                  ${timeChanged ? `
                  <tr>
                    <td style="padding: 8px 0; color: #666; font-size: 14px;"><strong>Time:</strong></td>
                    <td style="padding: 8px 0; color: #333; font-size: 14px; text-align: right;">
                      <span style="text-decoration: line-through; color: #999;">${oldTime}</span>
                      <span style="margin-left: 10px; color: #28a745; font-weight: 600;">→ ${gymSession.time}</span>
                    </td>
                  </tr>
                  ` : `
                  <tr>
                    <td style="padding: 8px 0; color: #666; font-size: 14px;"><strong>Time:</strong></td>
                    <td style="padding: 8px 0; color: #333; font-size: 14px; text-align: right;">${gymSession.time}</td>
                  </tr>
                  `}
                  ${durationChanged ? `
                  <tr>
                    <td style="padding: 8px 0; color: #666; font-size: 14px;"><strong>Duration:</strong></td>
                    <td style="padding: 8px 0; color: #333; font-size: 14px; text-align: right;">
                      <span style="text-decoration: line-through; color: #999;">${oldDuration} min</span>
                      <span style="margin-left: 10px; color: #28a745; font-weight: 600;">→ ${gymSession.duration} min</span>
                    </td>
                  </tr>
                  ` : `
                  <tr>
                    <td style="padding: 8px 0; color: #666; font-size: 14px;"><strong>Duration:</strong></td>
                    <td style="padding: 8px 0; color: #333; font-size: 14px; text-align: right;">${gymSession.duration} minutes</td>
                  </tr>
                  `}
                </table>
              </div>
              
              <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0;">
                <p style="color: #856404; margin: 0; font-size: 14px;">
                  Please make note of these changes. We apologize for any inconvenience.
                </p>
              </div>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${frontendUrl}/dashboard" 
                   style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                          color: white; 
                          padding: 15px 30px; 
                          text-decoration: none; 
                          border-radius: 8px; 
                          font-weight: 600; 
                          display: inline-block;
                          font-size: 16px;">
                  View My Registrations
                </a>
              </div>
            </div>
            
            <div style="background: #2c3e50; padding: 20px; text-align: center;">
              <p style="color: #ecf0f1; margin: 0; font-size: 12px;">© ${new Date().getFullYear()} Planit. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `
    };
    
    console.log('📧 Sending gym session edit email...');
    const result = await transporter.sendMail(mailOptions);
    console.log('✅ Gym session edit email sent successfully!');
    console.log('   Message ID:', result.messageId);
    console.log('   To:', user.email);
    return { success: true, messageId: result.messageId };
    
  } catch (error) {
    console.error('❌ Error sending gym session edit email:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Send workshop certificate of attendance email to student
export const sendWorkshopCertificateEmail = async (user, workshop) => {
  try {
    console.log('📧 Creating email transporter for workshop certificate...');
    const transporter = createTransporter();
    
    const isVerified = await verifyTransporter(transporter);
    if (!isVerified) {
      return {
        success: false,
        error: 'Email server connection failed. Please check your email configuration.'
      };
    }
    
    const emailUser = process.env.EMAIL_USER || '***REDACTED***';
    const userName = user.firstName && user.lastName 
      ? `${user.firstName} ${user.lastName}` 
      : user.firstName || user.username || 'Student';
    
    console.log('📧 Preparing workshop certificate email for:', user.email);
    
    const workshopDate = new Date(workshop.startDateTime).toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
    const workshopEndDate = new Date(workshop.endDateTime).toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
    const certificateDate = new Date().toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
    
    // Get professors names
    let professorsNames = 'N/A';
    if (workshop.professorsParticipating && workshop.professorsParticipating.length > 0) {
      const professorNames = workshop.professorsParticipating
        .map(p => p.firstName && p.lastName ? `${p.firstName} ${p.lastName}` : p.username || 'Professor')
        .join(', ');
      professorsNames = professorNames;
    }
    
    const mailOptions = {
      from: `"Planit System" <${emailUser}>`,
      to: user.email,
      subject: `Certificate of Attendance - ${workshop.name}`,
      text: `Dear ${userName},

This is to certify that you have successfully completed and attended the workshop:

"${workshop.name}"

Workshop Details:
- Location: ${workshop.location}
- Date: ${workshopDate} to ${workshopEndDate}
- Faculty: ${workshop.facultyResponsible}
- Professors: ${professorsNames}

This certificate is issued on ${certificateDate}.

Congratulations on completing the workshop!

Best regards,
The Planit Team`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="margin: 0; padding: 0; font-family: 'Times New Roman', serif; background-color: #f4f4f4;">
          <div style="max-width: 800px; margin: 20px auto; background-color: white; padding: 0;">
            <!-- Certificate Border -->
            <div style="border: 8px solid #d4af37; padding: 40px; background: linear-gradient(135deg, #fff9e6 0%, #ffffff 100%);">
              <!-- Header with decorative elements -->
              <div style="text-align: center; margin-bottom: 30px;">
                <div style="font-size: 48px; color: #d4af37; margin-bottom: 10px;">🎓</div>
                <h1 style="color: #2c3e50; margin: 0; font-size: 36px; font-weight: bold; letter-spacing: 2px; text-transform: uppercase;">
                  Certificate of Attendance
                </h1>
                <div style="width: 200px; height: 3px; background: linear-gradient(to right, transparent, #d4af37, transparent); margin: 15px auto;"></div>
              </div>
              
              <!-- Main Certificate Content -->
              <div style="text-align: center; padding: 30px 0;">
                <p style="font-size: 18px; color: #555; line-height: 1.8; margin-bottom: 25px;">
                  This is to certify that
                </p>
                
                <div style="border: 2px solid #d4af37; padding: 20px; margin: 20px 0; background: rgba(212, 175, 55, 0.1);">
                  <h2 style="color: #2c3e50; margin: 0; font-size: 32px; font-weight: bold; text-transform: uppercase; letter-spacing: 1px;">
                    ${userName}
                  </h2>
                </div>
                
                <p style="font-size: 18px; color: #555; line-height: 1.8; margin: 25px 0;">
                  has successfully completed and attended the workshop
                </p>
                
                <div style="border-left: 4px solid #d4af37; padding-left: 20px; margin: 25px 0; text-align: left; background: #f8f9fa;">
                  <h3 style="color: #2c3e50; margin: 0 0 15px 0; font-size: 24px; font-weight: bold; font-style: italic;">
                    "${workshop.name}"
                  </h3>
                </div>
                
                <div style="margin: 30px 0; padding: 20px; background: white; border: 1px solid #dee2e6; border-radius: 8px;">
                  <table style="width: 100%; border-collapse: collapse; text-align: left;">
                    <tr>
                      <td style="padding: 8px 0; color: #666; font-size: 16px; font-weight: 600;"><strong>Location:</strong></td>
                      <td style="padding: 8px 0; color: #333; font-size: 16px;">${workshop.location}</td>
                    </tr>
                    <tr>
                      <td style="padding: 8px 0; color: #666; font-size: 16px; font-weight: 600;"><strong>Date:</strong></td>
                      <td style="padding: 8px 0; color: #333; font-size: 16px;">${workshopDate}</td>
                    </tr>
                    ${workshopDate !== workshopEndDate ? `
                    <tr>
                      <td style="padding: 8px 0; color: #666; font-size: 16px; font-weight: 600;"><strong>End Date:</strong></td>
                      <td style="padding: 8px 0; color: #333; font-size: 16px;">${workshopEndDate}</td>
                    </tr>
                    ` : ''}
                    <tr>
                      <td style="padding: 8px 0; color: #666; font-size: 16px; font-weight: 600;"><strong>Faculty:</strong></td>
                      <td style="padding: 8px 0; color: #333; font-size: 16px;">${workshop.facultyResponsible}</td>
                    </tr>
                    <tr>
                      <td style="padding: 8px 0; color: #666; font-size: 16px; font-weight: 600;"><strong>Instructors:</strong></td>
                      <td style="padding: 8px 0; color: #333; font-size: 16px;">${professorsNames}</td>
                    </tr>
                  </table>
                </div>
                
                <p style="font-size: 16px; color: #666; line-height: 1.8; margin-top: 30px; font-style: italic;">
                  This certificate is issued on ${certificateDate}
                </p>
              </div>
              
              <!-- Footer with signature area -->
              <div style="margin-top: 50px; padding-top: 30px; border-top: 2px solid #d4af37;">
                <div style="display: flex; justify-content: space-around; margin-top: 20px;">
                  <div style="text-align: center; width: 45%;">
                    <div style="border-top: 2px solid #2c3e50; width: 200px; margin: 0 auto; padding-top: 10px;">
                      <p style="margin: 0; color: #2c3e50; font-size: 14px; font-weight: 600;">Planit System</p>
                      <p style="margin: 5px 0 0 0; color: #666; font-size: 12px;">Official Seal</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <!-- Additional Info Section -->
            <div style="background: #f8f9fa; padding: 20px; text-align: center; border-top: 1px solid #dee2e6;">
              <p style="color: #666; font-size: 14px; margin: 0;">
                This is an official certificate of attendance issued by the Planit Event Management System.
              </p>
              <p style="color: #999; font-size: 12px; margin: 10px 0 0 0;">
                Certificate ID: WS-${workshop._id.toString().substring(0, 8).toUpperCase()}-${user._id.toString().substring(0, 8).toUpperCase()}
              </p>
            </div>
          </div>
        </body>
        </html>
      `
    };
    
    console.log('📧 Sending workshop certificate email...');
    const result = await transporter.sendMail(mailOptions);
    console.log('✅ Workshop certificate email sent successfully!');
    console.log('   Message ID:', result.messageId);
    console.log('   To:', user.email);
    return { success: true, messageId: result.messageId };
    
  } catch (error) {
    console.error('❌ Error sending workshop certificate email:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Test email configuration
export const testEmailConnection = async () => {
  try {
    const transporter = createTransporter();
    const isVerified = await verifyTransporter(transporter);
    return { success: isVerified };
  } catch (error) {
    console.error('Email connection test failed:', error);
    return { success: false, error: error.message };
  }
};

export default {
  sendVerificationEmail,
  sendCommentWarningEmail,
  sendPaymentReceiptEmail,
  sendVendorPaymentReceiptEmail,
  sendVendorQRCodeEmail,
  sendApplicationAcceptanceEmail,
  sendApplicationRejectionEmail,
  sendGymSessionCancellationEmail,
  sendGymSessionEditEmail,
  sendWorkshopCertificateEmail,
  testEmailConnection,
  verifyTransporter
};
