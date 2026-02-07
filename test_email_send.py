import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.utils import formataddr

# ===== EMAIL CONFIGURATION =====
SENDER_EMAIL = "pranav10062005@gmail.com"
APP_PASSWORD = "fblgfnsvzcmngyag"  # Removed spaces
RECEIVER_EMAIL = "pranavkapratwar106@gmail.com"
PROJECT_NAME = "Trackonomy"

print("=" * 60)
print("📧 Sending Test Email from Trackonomy")
print("=" * 60)
print(f"From: {SENDER_EMAIL}")
print(f"To: {RECEIVER_EMAIL}")
print()

# Email subject
subject = "🎉 Test Email from Trackonomy"

# Plain text version
text_body = """Hello!

This is a test email from Trackonomy.

Your email notification system is working perfectly! ✅

Features:
• Reminder notifications
• Transaction alerts
• Goal updates
• Monthly reports

Thank you for using Trackonomy!

Best regards,
Team Trackonomy
"""

# HTML version
html_body = """
<html>
    <body style="font-family: Arial, sans-serif; padding: 20px; background-color: #f5f7fa;">
        <div style="max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 15px; box-shadow: 0 5px 15px rgba(0,0,0,0.1);">
            <div style="text-align: center; margin-bottom: 30px;">
                <h1 style="color: #667eea; margin: 0;">📊 Trackonomy</h1>
                <p style="color: #666; margin: 10px 0 0 0;">Track Your Economy</p>
            </div>
            
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 10px; text-align: center; margin-bottom: 30px;">
                <h2 style="margin: 0 0 10px 0;">🎉 Test Email Success!</h2>
                <p style="margin: 0; opacity: 0.9;">Your email system is working perfectly</p>
            </div>
            
            <div style="margin-bottom: 30px;">
                <h3 style="color: #333; margin-bottom: 15px;">✅ Email Features Ready:</h3>
                <ul style="color: #666; line-height: 2;">
                    <li>🔔 Reminder notifications</li>
                    <li>💰 Transaction alerts</li>
                    <li>🎯 Goal achievement updates</li>
                    <li>📊 Monthly financial reports</li>
                </ul>
            </div>
            
            <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 30px;">
                <p style="margin: 0; color: #666; text-align: center;">
                    <strong>Your Trackonomy app is ready to send notifications!</strong>
                </p>
            </div>
            
            <div style="text-align: center;">
                <a href="http://localhost:3000" style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 15px 40px; text-decoration: none; border-radius: 25px; font-weight: bold;">
                    Open Trackonomy
                </a>
            </div>
            
            <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
            
            <p style="color: #999; font-size: 12px; text-align: center; margin: 0;">
                This is a test email from Trackonomy<br>
                Sent from: pranav10062005@gmail.com<br>
                © 2026 Trackonomy - Track Your Economy
            </p>
        </div>
    </body>
</html>
"""

# Create message
msg = MIMEMultipart('alternative')
msg["Subject"] = subject
msg["From"] = formataddr((PROJECT_NAME, SENDER_EMAIL))
msg["To"] = RECEIVER_EMAIL

# Attach both versions
msg.attach(MIMEText(text_body, 'plain'))
msg.attach(MIMEText(html_body, 'html'))

# Send email
try:
    print("🔌 Connecting to Gmail SMTP server...")
    server = smtplib.SMTP_SSL("smtp.gmail.com", 465)
    
    print("🔐 Authenticating...")
    server.login(SENDER_EMAIL, APP_PASSWORD)
    
    print("📤 Sending email...")
    server.send_message(msg)
    
    server.quit()
    
    print()
    print("=" * 60)
    print("✅ EMAIL SENT SUCCESSFULLY!")
    print("=" * 60)
    print(f"📬 Check your inbox at: {RECEIVER_EMAIL}")
    print("📧 Subject: {subject}")
    print()
    print("💡 If you don't see it:")
    print("   1. Check your Spam/Junk folder")
    print("   2. Wait a few seconds and refresh")
    print("   3. Check Promotions tab (if using Gmail)")
    print()
    
except smtplib.SMTPAuthenticationError as e:
    print()
    print("=" * 60)
    print("❌ AUTHENTICATION ERROR")
    print("=" * 60)
    print("The email or app password is incorrect.")
    print()
    print("📝 To fix this:")
    print("1. Go to: https://myaccount.google.com/apppasswords")
    print("2. Make sure 2-Step Verification is enabled")
    print("3. Generate a new App Password")
    print("4. Update APP_PASSWORD in this file")
    print()
    print(f"Error details: {e}")
    print()
    
except smtplib.SMTPException as e:
    print()
    print("=" * 60)
    print("❌ SMTP ERROR")
    print("=" * 60)
    print(f"Error: {e}")
    print()
    
except Exception as e:
    print()
    print("=" * 60)
    print("❌ UNEXPECTED ERROR")
    print("=" * 60)
    print(f"Error: {e}")
    print()
