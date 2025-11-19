import nodemailer from 'nodemailer';

const createTransporter = () => {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER || 'redacted@example.com',
      pass: process.env.EMAIL_PASS || 'scix frxg wnqa znfc'
    }
  });
};

// Send verification email
export const sendVerificationEmail = async (user, verificationToken) => {
  try {
    const transporter = createTransporter();
    
    const verificationUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-email/${verificationToken}`;
    
    const mailOptions = {
      from: `"Planit System" <${process.env.EMAIL_USER || 'planit@no-reply.com'}>`,
      to: user.email,
      subject: 'Verify Your Planit Account - Action Required',
      text: `Hello ${user.firstName || user.companyName}!

Your Planit account has been approved by the administrator. To complete your registration and start using Planit, please verify your email address by clicking the link below:

${verificationUrl}

After verification, you will be redirected to the login page.

This verification link will expire in 24 hours. If you didn't create an account with Planit, please ignore this email.

Best regards,
The Planit Team`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 28px;">Welcome to Planit!</h1>
          </div>
          
          <div style="padding: 30px; background: #f8f9fa;">
            <h2 style="color: #333; margin-bottom: 20px;">Hello ${user.firstName || user.companyName}!</h2>
            
            <p style="color: #555; line-height: 1.6; margin-bottom: 20px;">
              Your account has been approved by the administrator. To complete your registration and start using Planit, 
              please verify your email address by clicking the button below. After verification, you will be redirected to the login page.
            </p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${verificationUrl}" 
                 style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                        color: white; 
                        padding: 15px 30px; 
                        text-decoration: none; 
                        border-radius: 8px; 
                        font-weight: 600; 
                        display: inline-block;">
                Verify Email Address
              </a>
            </div>
            
            <p style="color: #666; font-size: 14px; line-height: 1.6;">
              If the button doesn't work, you can copy and paste this link into your browser:<br>
              <a href="${verificationUrl}" style="color: #667eea; word-break: break-all;">${verificationUrl}</a>
            </p>
            
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6;">
              <p style="color: #888; font-size: 12px; margin: 0;">
                This verification link will expire in 24 hours. If you didn't create an account with Planit, 
                please ignore this email.
              </p>
            </div>
          </div>
        </div>
      `
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('Verification email sent:', result.messageId);
    return { success: true, messageId: result.messageId };
    
  } catch (error) {
    console.error('Error sending verification email:', error);
    return { success: false, error: error.message };
  }
};

export const sendCertificateEmail = async ({ recipientName, recipientEmail, workshopName, workshopDate, attachmentPath }) => {
  try {
    const transporter = createTransporter();

    const formattedDate = workshopDate ? new Date(workshopDate).toDateString() : '';

    const mailOptions = {
      from: `"Planit Workshops" <${process.env.EMAIL_USER || 'planit@no-reply.com'}>`,
      to: recipientEmail,
      subject: `Your Certificate of Attendance - ${workshopName}`,
      text: `Hello ${recipientName},\n\nThank you for attending "${workshopName}"${formattedDate ? ` on ${formattedDate}` : ''}.\nPlease find your certificate of attendance attached to this email.\n\nBest regards,\nPlanit Team`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: #0f62fe; padding: 24px; text-align: center; color: #fff; border-radius: 12px 12px 0 0;">
            <h2 style="margin: 0;">Certificate of Attendance</h2>
          </div>
          <div style="padding: 24px; background: #f7f9fc; border: 1px solid #e0e6f0; border-top: none;">
            <p style="color: #1f2a37;">Hello <strong>${recipientName}</strong>,</p>
            <p style="color: #1f2a37;">Thank you for attending <strong>${workshopName}</strong>${formattedDate ? ` on ${formattedDate}` : ''}. Please find your certificate of attendance attached.</p>
            <p style="color: #1f2a37;">Keep up the great learning!</p>
            <p style="color: #1f2a37; margin-top: 32px;">Regards,<br/>Planit Team</p>
          </div>
        </div>
      `,
      attachments: [
        {
          filename: `Certificate-${workshopName.replace(/[^a-z0-9]/gi, '_')}.pdf`,
          path: attachmentPath
        }
      ]
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('Certificate email sent:', result.messageId);
    return { success: true, messageId: result.messageId };
  } catch (error) {
    console.error('Error sending certificate email:', error);
    return { success: false, error: error.message };
  }
};

export default {
  sendVerificationEmail,
  sendCertificateEmail
};
