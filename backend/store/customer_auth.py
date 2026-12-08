
import json
import re
from datetime import datetime, timezone

from bson import ObjectId
from bson.errors import InvalidId

from django.contrib.auth.hashers import make_password, check_password
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST

from .db import users_collection


# =========================================================
# HELPER FUNCTIONS
# =========================================================

def get_request_data(request):
    try:
        data = json.loads(request.body or "{}")

        if not isinstance(data, dict):
            return None

        return data

    except (json.JSONDecodeError, UnicodeDecodeError):
        return None


def valid_email(email):
    return bool(
        re.match(r"^[^\s@]+@[^\s@]+\.[^\s@]+$", email)
    )


def valid_mobile(mobile):
    return bool(
        re.match(r"^[6-9]\d{9}$", mobile)
    )


def get_customer_response(customer):
    return {
        "id": str(customer["_id"]),
        "fullName": customer.get("fullName", ""),
        "email": customer.get("email", ""),
        "mobile": customer.get("mobile", ""),
        "address": customer.get("address", ""),
        "city": customer.get("city", ""),
        "state": customer.get("state", ""),
        "pincode": customer.get("pincode", "")
    }


# =========================================================
# CSRF TOKEN
# =========================================================

@require_GET
@ensure_csrf_cookie
def csrf_token_view(request):
    token = get_token(request)

    return JsonResponse({
        "success": True,
        "csrfToken": token
    })


# =========================================================
# CUSTOMER REGISTRATION
# =========================================================

@require_POST
@csrf_protect
def customer_register_view(request):

    data = get_request_data(request)

    if data is None:
        return JsonResponse({
            "error": "Invalid request data."
        }, status=400)

    full_name = str(data.get("fullName", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    mobile = str(data.get("mobile", "")).strip()
    password = str(data.get("password", ""))

    if not all([full_name, email, mobile, password]):
        return JsonResponse({
            "error": "Please fill in all fields."
        }, status=400)

    if not valid_email(email):
        return JsonResponse({
            "error": "Invalid email address."
        }, status=400)

    if not valid_mobile(mobile):
        return JsonResponse({
            "error": "Invalid Indian mobile number."
        }, status=400)

    if len(password) < 8:
        return JsonResponse({
            "error": "Password must contain at least 8 characters."
        }, status=400)

    existing_customer = users_collection.find_one({
        "email": email,
        "accountType": "customer"
    })

    if existing_customer:
        return JsonResponse({
            "error": "An account with this email already exists."
        }, status=409)

    customer = {
        "fullName": full_name,
        "email": email,
        "mobile": mobile,
        "password": make_password(password),
        "accountType": "customer",
        "createdAt": datetime.now(timezone.utc)
    }

    result = users_collection.insert_one(customer)

    request.session.cycle_key()
    request.session["customer_id"] = str(result.inserted_id)
    request.session.set_expiry(0)

    return JsonResponse({
        "message": "Account created successfully.",
        "customer": {
            "id": str(result.inserted_id),
            "fullName": full_name,
            "email": email,
            "mobile": mobile
        }
    }, status=201)


# =========================================================
# CUSTOMER LOGIN
# =========================================================

@require_POST
@csrf_protect
def customer_login_view(request):

    data = get_request_data(request)

    if data is None:
        return JsonResponse({
            "error": "Invalid request data."
        }, status=400)

    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))
    remember_me = data.get("rememberMe", False)

    if not email or not password:
        return JsonResponse({
            "error": "Email and password are required."
        }, status=400)

    if not valid_email(email):
        return JsonResponse({
            "error": "Invalid email address."
        }, status=400)

    customer = users_collection.find_one({
        "email": email,
        "accountType": "customer"
    })

    if not customer:
        return JsonResponse({
            "error": "Invalid email or password."
        }, status=401)

    stored_password = customer.get("password", "")

    if not isinstance(stored_password, str) or not stored_password:
        return JsonResponse({
            "error": "Invalid email or password."
        }, status=401)

    if not check_password(password, stored_password):
        return JsonResponse({
            "error": "Invalid email or password."
        }, status=401)

    request.session.cycle_key()
    request.session["customer_id"] = str(customer["_id"])

    if remember_me is True:
        request.session.set_expiry(60 * 60 * 24 * 14)
    else:
        request.session.set_expiry(0)

    return JsonResponse({
        "message": "Login successful.",
        "customer": get_customer_response(customer)
    }, status=200)


# =========================================================
# CUSTOMER LOGOUT
# =========================================================

@require_POST
@csrf_protect
def customer_logout_view(request):

    request.session.flush()

    return JsonResponse({
        "message": "Customer logged out successfully."
    }, status=200)


# =========================================================
# CUSTOMER AUTHENTICATION STATUS
# =========================================================

@require_GET
def customer_status_view(request):

    customer_id = request.session.get("customer_id")

    if not customer_id:
        return JsonResponse({
            "authenticated": False
        })

    try:
        customer = users_collection.find_one({
            "_id": ObjectId(customer_id),
            "accountType": "customer"
        })

    except (InvalidId, TypeError):
        customer = None

    if not customer:
        request.session.flush()

        return JsonResponse({
            "authenticated": False
        })

    return JsonResponse({
        "authenticated": True,
        "customer": get_customer_response(customer)
    })


# =========================================================
# CUSTOMER PROFILE UPDATE
# =========================================================

@require_POST
@csrf_protect
def customer_profile_update_view(request):

    customer_id = request.session.get("customer_id")

    if not customer_id:
        return JsonResponse({
            "error": "Please log in to update your profile."
        }, status=401)

    try:
        customer_object_id = ObjectId(customer_id)

    except (InvalidId, TypeError):
        return JsonResponse({
            "error": "Invalid customer session. Please log in again."
        }, status=401)

    customer = users_collection.find_one({
        "_id": customer_object_id,
        "accountType": "customer"
    })

    if not customer:
        request.session.flush()

        return JsonResponse({
            "error": "Customer account not found. Please log in again."
        }, status=401)

    data = get_request_data(request)

    if data is None:
        return JsonResponse({
            "error": "Invalid request data."
        }, status=400)

    full_name = str(data.get("fullName", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    mobile = str(data.get("mobile", "")).strip()

    if not all([full_name, email, mobile]):
        return JsonResponse({
            "error": "Name, email and mobile are required."
        }, status=400)

    if not valid_email(email):
        return JsonResponse({
            "error": "Invalid email address."
        }, status=400)

    if not valid_mobile(mobile):
        return JsonResponse({
            "error": "Invalid Indian mobile number."
        }, status=400)

    existing_customer = users_collection.find_one({
        "email": email,
        "accountType": "customer",
        "_id": {"$ne": customer_object_id}
    })

    if existing_customer:
        return JsonResponse({
            "error": "This email is already used by another account."
        }, status=409)

    update_fields = {
        "fullName": full_name,
        "email": email,
        "mobile": mobile,
        "address": str(data.get("address", "")).strip(),
        "city": str(data.get("city", "")).strip(),
        "state": str(data.get("state", "")).strip(),
        "pincode": str(data.get("pincode", "")).strip(),
        "updatedAt": datetime.now(timezone.utc)
    }

    users_collection.update_one(
        {"_id": customer_object_id},
        {"$set": update_fields}
    )

    updated_customer = users_collection.find_one({
        "_id": customer_object_id
    })

    return JsonResponse({
        "message": "Profile updated successfully.",
        "customer": get_customer_response(updated_customer)
    }, status=200)
