import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.utils import formataddr

# ===== YOUR DETAILS =====
SENDER_EMAIL = "pranav10062005@gmail.com"
APP_PASSWORD = "fblg fnsv zcmn gyag"  # Your Gmail App Password
RECEIVER_EMAIL = "pranav10062005@gmail.com"  # Can be changed to any email
PROJECT_NAME = "Trackonomy"

# ===== EMAIL CONTENT =====
def send_notification_email(subject, body, receiver_email=None):
    """
    Send a notification email from Trackonomy
    
    Args:
        subject: Email subject line
        body: Email body content
        receiver_email: Optional receiver email (defaults to RECEIVER_EMAIL)
    """
    if receiver_email is None:
        receiver_email = RECEIVER_EMAIL
    
    # Create message
    msg = MIMEMultipart('alternative')
    msg["Subject"] = subject
    msg["From"] = formataddr((PROJECT_NAME, SENDER_EMAIL))
    msg["To"] = receiver_email
    
    # Create HTML and plain text versions
    text_part = MIMEText(body, 'plain')
    html_body = f"""
    <html>
        <body style="font-family: Arial, sans-serif; padding: 20px; background-color: #f5f7fa;">
            <div style="max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
                <h2 style="color: #667eea; margin-bottom: 20px;">📊 {PROJECT_NAME}</h2>
                <div style="color: #333; line-height: 1.6;">
                    {body.replace(chr(10), '<br>')}
                </div>
                <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
                <p style="color: #999; font-size: 12px;">
                    This is an automated message from {PROJECT_NAME}.<br>
                    Please do not reply to this email.
                </p>
            </div>
        </body>
    </html>
    """
    html_part = MIMEText(html_body, 'html')
    
    # Attach both versions
    msg.attach(text_part)
    msg.attach(html_part)
    
    # ===== SMTP SETUP =====
    try:
        print(f"📧 Connecting to Gmail SMTP server...")
        server = smtplib.SMTP_SSL("smtp.gmail.com", 465)
        
        print(f"🔐 Logging in as {SENDER_EMAIL}...")
        server.login(SENDER_EMAIL, APP_PASSWORD)
        
        print(f"📤 Sending email to {receiver_email}...")
        server.send_message(msg)
        
        server.quit()
        print("✅ Email sent successfully!")
        return True
        
    except smtplib.SMTPAuthenticationError:
        print("❌ Authentication Error: Invalid email or app password")
        print("💡 Make sure you're using an App Password, not your regular Gmail password")
        print("💡 Generate one at: https://myaccount.google.com/apppasswords")
        return False
        
    except smtplib.SMTPException as e:
        print(f"❌ SMTP Error: {e}")
        return False
        
    except Exception as e:
        print(f"❌ Error: {e}")
        return False


# ===== TEST EMAIL =====
if __name__ == "__main__":
    print("=" * 50)
    print("🚀 Trackonomy Email Notification System")
    print("=" * 50)
    
    # Test email
    test_subject = "🔔 Notification from Trackonomy"
    test_body = """Hello 👋

This is a test notification email from Trackonomy.

Your email notification system is working correctly!

Key Features:
✅ Reminder notifications
✅ Transaction alerts
✅ Goal achievement updates
✅ Monthly reports

Thanks for using Trackonomy!

Best regards,
Team Trackonomy"""
    
    success = send_notification_email(test_subject, test_body)
    
    if success:
        print("\n🎉 Email system is ready to use!")
        print(f"📬 Check your inbox at: {RECEIVER_EMAIL}")
    else:
        print("\n⚠️  Please check your credentials and try again")
        print("\nTroubleshooting:")
        print("1. Make sure 2-Step Verification is enabled on your Google Account")
        print("2. Generate an App Password at: https://myaccount.google.com/apppasswords")
        print("3. Use the 16-character App Password (remove spaces)")
        print("4. Update APP_PASSWORD in this file")
