import smtplib
import sys
import io
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.utils import formataddr
from datetime import datetime

# Set UTF-8 encoding for Windows console
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

# Admin email credentials
SENDER_EMAIL = "pranav10062005@gmail.com"
APP_PASSWORD = "fblgfnsvzcmngyag"  # Removed spaces
ADMIN_EMAIL = "pranavkapratwar106@gmail.com"
PROJECT_NAME = "Traconomy Admin"

def send_admin_email(to_email, to_name, subject, body):
    """Send custom email from admin to user"""
    try:
        # Create message
        msg = MIMEMultipart('alternative')
        msg['Subject'] = subject
        msg['From'] = formataddr((PROJECT_NAME, SENDER_EMAIL))
        msg['To'] = formataddr((to_name, to_email))
        
        # Create HTML version
        html_body = f"""
        <html>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
                <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                    <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
                        <h1 style="color: white; margin: 0;">Traconomy</h1>
                        <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0;">Financial Management Platform</p>
                    </div>
                    
                    <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
                        <p style="margin-top: 0;">Hello {to_name},</p>
                        
                        <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
                            {body.replace(chr(10), '<br>')}
                        </div>
                        
                        <p style="margin-bottom: 0;">Best regards,<br>
                        <strong>Traconomy Admin Team</strong></p>
                    </div>
                    
                    <div style="text-align: center; padding: 20px; color: #666; font-size: 12px;">
                        <p>This email was sent from Traconomy Admin Panel</p>
                        <p>&copy; 2026 Traconomy. All rights reserved.</p>
                    </div>
                </div>
            </body>
        </html>
        """
        
        # Create plain text version
        text_body = f"""
Hello {to_name},

{body}

Best regards,
Traconomy Admin Team

---
This email was sent from Traconomy Admin Panel
(c) 2026 Traconomy. All rights reserved.
        """
        
        # Attach both versions
        part1 = MIMEText(text_body, 'plain', 'utf-8')
        part2 = MIMEText(html_body, 'html', 'utf-8')
        msg.attach(part1)
        msg.attach(part2)
        
        # Send email to user
        server = smtplib.SMTP_SSL("smtp.gmail.com", 465)
        server.login(SENDER_EMAIL, APP_PASSWORD)
        server.send_message(msg)
        server.quit()
        
        print("SUCCESS: Email sent to " + to_email)
        
        # Send acknowledgment to admin
        send_acknowledgment_to_admin(to_email, to_name, subject, body)
        
        return True
        
    except Exception as e:
        print("ERROR: " + str(e), file=sys.stderr)
        return False

def send_acknowledgment_to_admin(to_email, to_name, subject, body):
    """Send acknowledgment email to admin after successful email delivery"""
    try:
        timestamp = datetime.now().strftime("%B %d, %Y at %I:%M %p")
        
        # Create acknowledgment message
        ack_msg = MIMEMultipart('alternative')
        ack_msg['Subject'] = f"Email Delivery Confirmation - {subject}"
        ack_msg['From'] = formataddr(("Traconomy System", SENDER_EMAIL))
        ack_msg['To'] = formataddr(("Admin", ADMIN_EMAIL))
        
        # Create HTML acknowledgment
        ack_html = f"""
        <html>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
                <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                    <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
                        <h1 style="color: white; margin: 0; font-size: 24px;">Email Delivery Confirmation</h1>
                        <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0;">Traconomy Admin Panel</p>
                    </div>
                    
                    <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
                        <div style="background: #d1fae5; border-left: 4px solid #10b981; padding: 15px; margin-bottom: 20px; border-radius: 4px;">
                            <p style="margin: 0; color: #065f46; font-weight: bold;">Your email was successfully delivered!</p>
                        </div>
                        
                        <h3 style="color: #374151; margin-top: 0;">Delivery Details:</h3>
                        
                        <table style="width: 100%; border-collapse: collapse; background: white; border-radius: 8px; overflow: hidden;">
                            <tr style="background: #f3f4f6;">
                                <td style="padding: 12px; font-weight: bold; border-bottom: 1px solid #e5e7eb; width: 30%;">Recipient:</td>
                                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">{to_name} ({to_email})</td>
                            </tr>
                            <tr>
                                <td style="padding: 12px; font-weight: bold; border-bottom: 1px solid #e5e7eb; background: #f3f4f6;">Subject:</td>
                                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">{subject}</td>
                            </tr>
                            <tr style="background: #f3f4f6;">
                                <td style="padding: 12px; font-weight: bold; border-bottom: 1px solid #e5e7eb;">Sent At:</td>
                                <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">{timestamp}</td>
                            </tr>
                            <tr>
                                <td style="padding: 12px; font-weight: bold; background: #f3f4f6;">Status:</td>
                                <td style="padding: 12px;"><span style="background: #10b981; color: white; padding: 4px 12px; border-radius: 12px; font-size: 12px;">DELIVERED</span></td>
                            </tr>
                        </table>
                        
                        <div style="background: white; padding: 20px; border-radius: 8px; margin-top: 20px; border: 1px solid #e5e7eb;">
                            <h4 style="margin-top: 0; color: #374151;">Message Preview:</h4>
                            <p style="color: #6b7280; font-style: italic; margin: 0;">{body[:200]}{'...' if len(body) > 200 else ''}</p>
                        </div>
                        
                        <p style="margin-top: 20px; color: #6b7280; font-size: 14px;">This is an automated confirmation from Traconomy Admin Panel.</p>
                    </div>
                    
                    <div style="text-align: center; padding: 20px; color: #666; font-size: 12px;">
                        <p>&copy; 2026 Traconomy. All rights reserved.</p>
                    </div>
                </div>
            </body>
        </html>
        """
        
        # Create plain text acknowledgment
        ack_text = f"""
EMAIL DELIVERY CONFIRMATION
Traconomy Admin Panel

Your email was successfully delivered!

Delivery Details:
-----------------
Recipient: {to_name} ({to_email})
Subject: {subject}
Sent At: {timestamp}
Status: DELIVERED

Message Preview:
{body[:200]}{'...' if len(body) > 200 else ''}

---
This is an automated confirmation from Traconomy Admin Panel.
(c) 2026 Traconomy. All rights reserved.
        """
        
        # Attach both versions
        ack_part1 = MIMEText(ack_text, 'plain', 'utf-8')
        ack_part2 = MIMEText(ack_html, 'html', 'utf-8')
        ack_msg.attach(ack_part1)
        ack_msg.attach(ack_part2)
        
        # Send acknowledgment to admin
        server = smtplib.SMTP_SSL("smtp.gmail.com", 465)
        server.login(SENDER_EMAIL, APP_PASSWORD)
        server.send_message(ack_msg)
        server.quit()
        
        print("ACKNOWLEDGMENT: Sent to admin at " + ADMIN_EMAIL)
        
    except Exception as e:
        print("WARNING: Failed to send acknowledgment - " + str(e), file=sys.stderr)

if __name__ == "__main__":
    if len(sys.argv) != 5:
        print("ERROR: Usage: python send_admin_email.py <to_email> <to_name> <subject> <body>", file=sys.stderr)
        sys.exit(1)
    
    to_email = sys.argv[1]
    to_name = sys.argv[2]
    subject = sys.argv[3]
    body = sys.argv[4]
    
    success = send_admin_email(to_email, to_name, subject, body)
    sys.exit(0 if success else 1)
