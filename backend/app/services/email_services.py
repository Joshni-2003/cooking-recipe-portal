
import smtplib
import logging
import ssl

from email.message import EmailMessage
from app.core.config import settings


logger = logging.getLogger(__name__)


def send_email(
    recipient: str,
    subject: str,
    message: str,
    html_message: str | None = None
):
    email = EmailMessage()

    email["From"] = settings.SMTP_EMAIL
    email["To"] = recipient
    email["Subject"] = subject

    email.set_content(message)

    if html_message:
        email.add_alternative(
            html_message,
            subtype="html"
        )

    try:
        context = ssl.create_default_context()

        with smtplib.SMTP_SSL(
            settings.SMTP_SERVER,
            settings.SMTP_PORT,
            context=context,
            timeout=30
        ) as server:

            server.login(
                settings.SMTP_EMAIL,
                settings.SMTP_PASSWORD
            )

            server.send_message(email)

        logger.info("Email sent successfully to %s", recipient)
        return True

    except Exception:
        logger.exception("Email sending failed")
        return False
