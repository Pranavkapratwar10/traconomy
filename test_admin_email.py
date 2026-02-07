"""
Test script for admin email sending
Run this to test if email sending works before using admin panel
"""

import subprocess
import sys

def test_email():
    print("Testing admin email sending...")
    print("-" * 60)
    
    # Test parameters
    to_email = "pranavkapratwar106@gmail.com"
    to_name = "Test User"
    subject = "Test Email from Traconomy Admin"
    body = "This is a test email to verify the admin email system is working correctly."
    
    print(f"To: {to_email}")
    print(f"Name: {to_name}")
    print(f"Subject: {subject}")
    print(f"Body: {body}")
    print("-" * 60)
    
    try:
        # Run the email script
        result = subprocess.run(
            ['python', 'send_admin_email.py', to_email, to_name, subject, body],
            capture_output=True,
            text=True,
            encoding='utf-8'
        )
        
        print("\nOutput:")
        print(result.stdout)
        
        if result.returncode == 0:
            print("\n✓ SUCCESS: Email sent successfully!")
            print("Check your inbox at:", to_email)
            return True
        else:
            print("\n✗ FAILED: Email sending failed")
            print("Error:", result.stderr)
            return False
            
    except Exception as e:
        print(f"\n✗ ERROR: {e}")
        return False

if __name__ == "__main__":
    success = test_email()
    sys.exit(0 if success else 1)
