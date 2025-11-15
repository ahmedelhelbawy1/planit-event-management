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
// Send email with PDF attachment (for certificates)
export const sendEmailWithAttachment = async (to, subject, text, filePath) => {
  try {
    const transporter = createTransporter();

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to,
      subject,
      text,
      attachments: [
        {
          filename: 'certificate.pdf',
          path: filePath
        }
      ]
    };

    await transporter.sendMail(mailOptions);
    return true;

  } catch (error) {
    console.error('Error sending email with attachment:', error);
    throw error;
  }
};

export default {
  sendVerificationEmail,
  sendEmailWithAttachment
};

