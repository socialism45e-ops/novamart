
import json
import secrets
import hashlib
import hmac
import time

from django.contrib.auth import authenticate, login, logout, get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.cache import cache
from django.core.mail import send_mail
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.http import JsonResponse
from django.views.decorators.http import require_http_methods
from django.views.decorators.csrf import ensure_csrf_cookie
from django.conf import settings


# --------------------------------------------------
# Helper Functions
# --------------------------------------------------

OTP_EXPIRY_SECONDS = 300
OTP_SEND_LIMIT = 3
OTP_SEND_WINDOW = 3600
OTP_MAX_ATTEMPTS = 5


def get_json_data(request):
    try:
        data = json.loads(request.body or "{}")
        return data if isinstance(data, dict) else None
    except (json.JSONDecodeError, UnicodeDecodeError):
        return None


def email_key(email):
    return hashlib.sha256(
        email.lower().strip().encode()
    ).hexdigest()


def otp_cache_key(email):
    return f"novamart_admin_otp_{email_key(email)}"


def otp_send_limit_key(email):
    return f"novamart_admin_otp_send_limit_{email_key(email)}"


def find_staff_user_by_email(email):
    User = get_user_model()

    return User.objects.filter(
        email__iexact=email.strip(),
        is_staff=True,
        is_active=True,
    ).first()


def validate_recovery_email(email):
    try:
        validate_email(email)
        return True
    except ValidationError:
        return False


def verify_otp(saved_data, entered_otp):
    if not saved_data or not entered_otp:
        return False

    stored_hash = saved_data.get("otp_hash", "")
    entered_hash = hashlib.sha256(
        entered_otp.encode()
    ).hexdigest()

    return hmac.compare_digest(stored_hash, entered_hash)


def remaining_otp_time(saved_data):
    return max(
        1,
        int(saved_data.get("expires_at", 0) - time.time())
    )


def get_active_otp(email, recovery_type):
    saved_data = cache.get(otp_cache_key(email))

    if not saved_data:
        return None

    if saved_data.get("type") != recovery_type:
        return None

    if saved_data.get("expires_at", 0) <= time.time():
        cache.delete(otp_cache_key(email))
        return None

    return saved_data


# --------------------------------------------------
# CSRF
# --------------------------------------------------

@require_http_methods(["GET"])
@ensure_csrf_cookie
def csrf_token_view(request):
    return JsonResponse({
        "detail": "CSRF cookie set"
    })


# --------------------------------------------------
# Admin Login
# --------------------------------------------------

@require_http_methods(["POST"])
def login_view(request):

    data = get_json_data(request)

    if data is None:
        return JsonResponse({
            "error": "Invalid JSON"
        }, status=400)

    username = str(data.get("username", "")).strip()
    password = data.get("password", "")

    if not username or not isinstance(password, str) or not password:
        return JsonResponse({
            "error": "Username and password are required"
        }, status=400)

    user = authenticate(
        request,
        username=username,
        password=password
    )

    if user is None:
        return JsonResponse({
            "error": "Invalid username or password"
        }, status=401)

    if not user.is_staff or not user.is_active:
        return JsonResponse({
            "error": "Admin access denied"
        }, status=403)

    login(request, user)

    return JsonResponse({
        "success": True,
        "username": user.username,
    })


# --------------------------------------------------
# Admin Logout
# --------------------------------------------------

@require_http_methods(["POST"])
def logout_view(request):

    logout(request)

    return JsonResponse({
        "success": True,
        "message": "Logged out successfully",
    })


# --------------------------------------------------
# Authentication Status
# --------------------------------------------------

@require_http_methods(["GET"])
def auth_status_view(request):

    if request.user.is_authenticated and request.user.is_staff and request.user.is_active:
        return JsonResponse({
            "authenticated": True,
            "username": request.user.username,
        })

    return JsonResponse({
        "authenticated": False,
    })


# --------------------------------------------------
# Send Recovery OTP
# type = username or password
# --------------------------------------------------

@require_http_methods(["POST"])
def send_recovery_otp(request):

    data = get_json_data(request)

    if data is None:
        return JsonResponse({
            "error": "Invalid JSON"
        }, status=400)

    email = str(data.get("email", "")).strip().lower()
    recovery_type = str(data.get("type", "")).strip().lower()

    if not email or recovery_type not in ("username", "password"):
        return JsonResponse({
            "error": "Valid email and recovery type are required"
        }, status=400)

    if not validate_recovery_email(email):
        return JsonResponse({
            "error": "Enter a valid email address"
        }, status=400)

    send_limit_key = otp_send_limit_key(email)
    send_count = cache.get(send_limit_key, 0)

    if send_count >= OTP_SEND_LIMIT:
        return JsonResponse({
            "error": "OTP request limit reached. Try again later."
        }, status=429)

    # Count every request, including failed email deliveries
    cache.set(
        send_limit_key,
        send_count + 1,
        OTP_SEND_WINDOW
    )

    user = find_staff_user_by_email(email)

    generic_response = {
        "success": True,
        "message": "If an eligible admin account exists, an OTP will be sent."
    }

    # Do not reveal whether an admin email exists
    if user is None:
        return JsonResponse(generic_response)

    otp = f"{secrets.randbelow(1000000):06d}"

    otp_data = {
        "otp_hash": hashlib.sha256(
            otp.encode()
        ).hexdigest(),
        "type": recovery_type,
        "user_id": user.pk,
        "attempts": 0,
        "expires_at": time.time() + OTP_EXPIRY_SECONDS,
    }

    cache.set(
        otp_cache_key(email),
        otp_data,
        OTP_EXPIRY_SECONDS
    )

    subject = "NovaMart Admin Recovery OTP"

    message = (
        f"Your NovaMart admin recovery OTP is: {otp}\n\n"
        "This OTP expires in 5 minutes.\n"
        "Do not share this code with anyone.\n\n"
        "If you did not request this OTP, ignore this email."
    )

    try:
        send_mail(
            subject,
            message,
            settings.DEFAULT_FROM_EMAIL,
            [user.email],
            fail_silently=False,
        )

    except Exception:
        cache.delete(otp_cache_key(email))

        return JsonResponse({
            "error": "Unable to send OTP. Check email configuration."
        }, status=500)

    return JsonResponse(generic_response)


# --------------------------------------------------
# Verify OTP - Forgot Username
# --------------------------------------------------

@require_http_methods(["POST"])
def verify_recovery_otp(request):

    data = get_json_data(request)

    if data is None:
        return JsonResponse({
            "error": "Invalid JSON"
        }, status=400)

    email = str(data.get("email", "")).strip().lower()
    otp = str(data.get("otp", "")).strip()

    if not email or not otp:
        return JsonResponse({
            "error": "Email and OTP are required"
        }, status=400)

    key = otp_cache_key(email)
    saved_data = get_active_otp(email, "username")

    if not saved_data:
        return JsonResponse({
            "error": "OTP expired or invalid. Request a new OTP."
        }, status=400)

    if saved_data.get("attempts", 0) >= OTP_MAX_ATTEMPTS:
        cache.delete(key)

        return JsonResponse({
            "error": "Too many incorrect attempts. Request a new OTP."
        }, status=429)

    if not verify_otp(saved_data, otp):

        saved_data["attempts"] += 1

        cache.set(
            key,
            saved_data,
            remaining_otp_time(saved_data)
        )

        return JsonResponse({
            "error": "Incorrect OTP"
        }, status=400)

    User = get_user_model()

    user = User.objects.filter(
        pk=saved_data["user_id"],
        is_staff=True,
        is_active=True,
    ).first()

    cache.delete(key)

    if user is None:
        return JsonResponse({
            "error": "Admin account not found"
        }, status=400)

    return JsonResponse({
        "success": True,
        "username": user.username,
    })


# --------------------------------------------------
# Reset Admin Password
# --------------------------------------------------

@require_http_methods(["POST"])
def reset_admin_password(request):

    data = get_json_data(request)

    if data is None:
        return JsonResponse({
            "error": "Invalid JSON"
        }, status=400)

    email = str(data.get("email", "")).strip().lower()
    otp = str(data.get("otp", "")).strip()
    new_password = data.get("new_password", "")

    if not email or not otp or not new_password:
        return JsonResponse({
            "error": "Email, OTP and new password are required"
        }, status=400)

    if not isinstance(new_password, str):
        return JsonResponse({
            "error": "Invalid password"
        }, status=400)

    key = otp_cache_key(email)
    saved_data = get_active_otp(email, "password")

    if not saved_data:
        return JsonResponse({
            "error": "OTP expired or invalid. Request a new OTP."
        }, status=400)

    if saved_data.get("attempts", 0) >= OTP_MAX_ATTEMPTS:
        cache.delete(key)

        return JsonResponse({
            "error": "Too many incorrect attempts. Request a new OTP."
        }, status=429)

    if not verify_otp(saved_data, otp):

        saved_data["attempts"] += 1

        cache.set(
            key,
            saved_data,
            remaining_otp_time(saved_data)
        )

        return JsonResponse({
            "error": "Incorrect OTP"
        }, status=400)

    User = get_user_model()

    user = User.objects.filter(
        pk=saved_data["user_id"],
        is_staff=True,
        is_active=True,
    ).first()

    if user is None:
        cache.delete(key)

        return JsonResponse({
            "error": "Admin account not found"
        }, status=400)

    try:
        validate_password(
            new_password,
            user=user
        )

    except ValidationError as error:
        return JsonResponse({
            "error": list(error.messages)
        }, status=400)

    user.set_password(new_password)
    user.save()

    # OTP can no longer be reused
    cache.delete(key)

    return JsonResponse({
        "success": True,
        "message": "Password reset successfully. You can now log in."
    })
