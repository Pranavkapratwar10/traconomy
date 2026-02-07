import sqlite3
import smtplib
import sys
import io
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.utils import formataddr
from datetime import datetime, timedelta

# Set UTF-8 encoding for Windows console
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

# ===== EMAIL CONFIGURATION =====
SENDER_EMAIL = "pranav10062005@gmail.com"
APP_PASSWORD = "fblgfnsvzcmngyag"  # Removed spaces
PROJECT_NAME = "Trackonomy"

# ===== DATABASE CONFIGURATION =====
DB_PATH = "./storage.db"
USER_DB_PATH = "./user_info.db"

# ===== PRIORITY EMAIL FREQUENCY =====
# High priority: 5 emails per day
# Medium priority: 3 emails per day
# Low priority: 1 email per day
EMAIL_FREQUENCY = {
    'high': 5,      # Every ~3 hours (24/5 = 4.8 hours)
    'medium': 3,    # Every ~8 hours (24/3 = 8 hours)
    'low': 1        # Once per day
}

def get_user_info(user_id):
    """Get user email and name from database"""
    try:
        conn = sqlite3.connect(USER_DB_PATH)
        cursor = conn.cursor()
        cursor.execute("SELECT email, fullname FROM users WHERE id = ?", (user_id,))
        result = cursor.fetchone()
        conn.close()
        return result if result else (None, None)
    except Exception as e:
        print(f"ERROR: Getting user info: {e}")
        return (None, None)

def get_due_reminders():
    """Get reminders that are due today or overdue and not completed"""
    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        
        today = datetime.now().date()
        current_time = datetime.now().time()
        
        # Get reminders due today or overdue that haven't been completed
        cursor.execute("""
            SELECT id, user_id, title, note, reminder_date, reminder_time, priority, 
                   notified, created_at
            FROM reminders
            WHERE completed = 0 
            AND date(reminder_date) <= date(?)
            ORDER BY priority DESC, reminder_date, reminder_time
        """, (today,))
        
        reminders = cursor.fetchall()
        conn.close()
        return reminders
        
    except Exception as e:
        print(f"ERROR: Getting reminders: {e}")
        return []

def should_send_email(reminder):
    """Determine if email should be sent based on priority and time"""
    reminder_id, user_id, title, note, reminder_date, reminder_time, priority, notified, created_at = reminder
    
    # Get frequency for this priority
    frequency = EMAIL_FREQUENCY.get(priority, 1)
    
    # If never notified, send first email
    if notified == 0:
        return True
    
    # Calculate hours between emails
    hours_between = 24 / frequency
    
    # Get last notification time from database
    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        cursor.execute("""
            SELECT updated_at FROM reminders WHERE id = ?
        """, (reminder_id,))
        result = cursor.fetchone()
        conn.close()
        
        if result and result[0]:
            last_update = datetime.fromisoformat(result[0])
            hours_since = (datetime.now() - last_update).total_seconds() / 3600
            
            # Send if enough time has passed
            return hours_since >= hours_between
        
        return True
        
    except Exception as e:
        print(f"WARNING: Error checking last notification: {e}")
        return True

def mark_reminder_notified(reminder_id):
    """Update reminder notification count"""
    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        cursor.execute("""
            UPDATE reminders 
            SET notified = notified + 1, 
                updated_at = CURRENT_TIMESTAMP 
            WHERE id = ?
        """, (reminder_id,))
        conn.commit()
        conn.close()
        return True
    except Exception as e:
        print(f"ERROR: Marking reminder as notified: {e}")
        return False

def mark_reminder_completed(reminder_id):
    """Mark reminder as completed after sending all emails"""
    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        cursor.execute("""
            UPDATE reminders 
            SET completed = 1, 
                completed_at = CURRENT_TIMESTAMP,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        """, (reminder_id,))
        conn.commit()
        conn.close()
        return True
    except Exception as e:
        print(f"ERROR: Marking reminder as completed: {e}")
        return False

def get_notification_count(reminder_id):
    """Get how many times this reminder has been notified"""
    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        cursor.execute("SELECT notified FROM reminders WHERE id = ?", (reminder_id,))
        result = cursor.fetchone()
        conn.close()
        return result[0] if result else 0
    except Exception as e:
        print(f"ERROR: Getting notification count: {e}")
        return 0

def send_reminder_email(user_email, user_name, reminder, notification_number):
    """Send reminder notification email"""
    reminder_id, user_id, title, note, reminder_date, reminder_time, priority, notified, created_at = reminder
    
    # Priority icons and labels
    priority_info = {
        'low': {'icon': '🟢', 'label': 'Low Priority', 'color': '#4caf50'},
        'medium': {'icon': '🟡', 'label': 'Medium Priority', 'color': '#ff9800'},
        'high': {'icon': '🔴', 'label': 'High Priority', 'color': '#f44336'}
    }
    
    p_info = priority_info.get(priority, priority_info['medium'])
    
    # Format date
    date_obj = datetime.strptime(reminder_date, '%Y-%m-%d')
    formatted_date = date_obj.strftime('%B %d, %Y')
    
    # Time display
    time_display = ""
    if reminder_time:
        time_obj = datetime.strptime(reminder_time, '%H:%M:%S')
        time_display = f" at {time_obj.strftime('%I:%M %p')}"
    
    # Email subject with notification number
    max_emails = EMAIL_FREQUENCY.get(priority, 1)
    subject = f"🔔 Reminder #{notification_number}/{max_emails}: {title}"
    
    # Email body
    body = f"""Hello {user_name}!

This is reminder notification #{notification_number} of {max_emails} for today from Trackonomy.

{p_info['icon']} {title}
Priority: {p_info['label']}
Date: {formatted_date}{time_display}

{note if note else 'No additional notes.'}

Don't forget to complete this task!

This reminder will be automatically marked as complete after all {max_emails} notification(s) are sent.

Log in to Trackonomy to manage your reminders:
http://localhost:3000

Best regards,
Team Trackonomy"""
    
    # HTML version
    html_body = f"""
    <html>
        <body style="font-family: Arial, sans-serif; padding: 20px; background-color: #f5f7fa;">
            <div style="max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 15px; box-shadow: 0 5px 15px rgba(0,0,0,0.1);">
                <h2 style="color: #667eea; margin-bottom: 20px;">🔔 Reminder from Trackonomy</h2>
                
                <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 10px; margin-bottom: 20px;">
                    <h3 style="margin: 0 0 10px 0; font-size: 20px;">{p_info['icon']} {title}</h3>
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 15px;">
                        <span style="background: rgba(255,255,255,0.2); padding: 5px 15px; border-radius: 15px; font-size: 12px;">
                            {p_info['label']}
                        </span>
                        <span style="background: rgba(255,255,255,0.2); padding: 5px 15px; border-radius: 15px; font-size: 12px;">
                            Notification {notification_number}/{max_emails}
                        </span>
                    </div>
                    <p style="margin: 10px 0 0 0; opacity: 0.9;">📅 {formatted_date}{time_display}</p>
                </div>
                
                {f'<div style="background: #f8f9fa; padding: 15px; border-radius: 8px; margin-bottom: 20px;"><p style="margin: 0; color: #666;">{note}</p></div>' if note else ''}
                
                <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin-bottom: 20px; border-radius: 4px;">
                    <p style="margin: 0; color: #856404; font-size: 14px;">
                        <strong>Note:</strong> This reminder will be automatically marked as complete after all {max_emails} notification(s) are sent today.
                    </p>
                </div>
                
                <p style="color: #333; line-height: 1.6;">
                    Don't forget to complete this task!
                </p>
                
                <a href="http://localhost:3000" style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 25px; margin-top: 10px;">
                    Open Trackonomy
                </a>
                
                <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
                
                <p style="color: #999; font-size: 12px; margin: 0;">
                    This is an automated reminder from Trackonomy.<br>
                    You can manage your reminders in the app.
                </p>
            </div>
        </body>
    </html>
    """
    
    # Create message
    msg = MIMEMultipart('alternative')
    msg["Subject"] = subject
    msg["From"] = formataddr((PROJECT_NAME, SENDER_EMAIL))
    msg["To"] = formataddr((user_name, user_email))
    
    msg.attach(MIMEText(body, 'plain', 'utf-8'))
    msg.attach(MIMEText(html_body, 'html', 'utf-8'))
    
    # Send email
    try:
        server = smtplib.SMTP_SSL("smtp.gmail.com", 465)
        server.login(SENDER_EMAIL, APP_PASSWORD)
        server.send_message(msg)
        server.quit()
        return True
    except Exception as e:
        print(f"ERROR: Sending email: {e}")
        return False

def check_and_send_reminders():
    """Main function to check and send reminder notifications"""
    print("=" * 60)
    print("REMINDER NOTIFICATION SYSTEM - Trackonomy")
    print("=" * 60)
    print(f"Checking reminders at {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print()
    
    reminders = get_due_reminders()
    
    if not reminders:
        print("INFO: No reminders due at this time")
        return
    
    print(f"INFO: Found {len(reminders)} reminder(s) to process")
    print()
    
    sent_count = 0
    completed_count = 0
    skipped_count = 0
    
    for reminder in reminders:
        reminder_id = reminder[0]
        user_id = reminder[1]
        title = reminder[2]
        priority = reminder[6]
        
        # Get user info
        user_email, user_name = get_user_info(user_id)
        
        if not user_email:
            print(f"WARNING: Skipping reminder '{title}' - User not found")
            skipped_count += 1
            continue
        
        # Check if we should send email based on priority and time
        if not should_send_email(reminder):
            print(f"INFO: Skipping '{title}' - Not time yet for next notification")
            skipped_count += 1
            continue
        
        # Get current notification count
        current_count = get_notification_count(reminder_id)
        max_count = EMAIL_FREQUENCY.get(priority, 1)
        notification_number = current_count + 1
        
        print(f"SENDING: '{title}' to {user_email}")
        print(f"  Priority: {priority.upper()} | Notification: {notification_number}/{max_count}")
        
        if send_reminder_email(user_email, user_name, reminder, notification_number):
            if mark_reminder_notified(reminder_id):
                print(f"SUCCESS: Email sent")
                sent_count += 1
                
                # Check if this was the last notification
                if notification_number >= max_count:
                    if mark_reminder_completed(reminder_id):
                        print(f"COMPLETED: Reminder marked as complete (all {max_count} emails sent)")
                        completed_count += 1
                    else:
                        print(f"WARNING: Failed to mark as complete")
            else:
                print(f"WARNING: Email sent but failed to update database")
        else:
            print(f"ERROR: Failed to send email")
        
        print()
    
    print("=" * 60)
    print(f"SUMMARY: {sent_count} sent | {completed_count} completed | {skipped_count} skipped")
    print("=" * 60)

if __name__ == "__main__":
    check_and_send_reminders()
