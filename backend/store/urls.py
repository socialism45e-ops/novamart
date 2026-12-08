
from django.urls import path

# =========================================================
# DASHBOARD
# =========================================================
from .dashboard import DashboardStatsView

# =========================================================
# CUSTOMERS
# =========================================================
from .customers import CustomerListView

# =========================================================
# CUSTOMER AUTHENTICATION
# =========================================================
from .customer_auth import (
    csrf_token_view,
    customer_register_view,
    customer_login_view,
    customer_logout_view,
    customer_status_view,
    customer_profile_update_view,
)

# =========================================================
# CUSTOMER ORDERS
# =========================================================
from .customer_orders import CustomerOrderHistoryView

# =========================================================
# MAIN VIEWS
# =========================================================
from .views import (
    AuthTestView,
    ProductListCreateView,
    ProductDetailView,
    CategoryListView,
    CategoryDetailView,
    OrderListCreateView,
)

# =========================================================
# ORDER STATUS
# =========================================================
from .order_status import OrderStatusUpdateView

# =========================================================
# ADMIN AUTHENTICATION AND RECOVERY
# =========================================================
from .auth import (
    login_view,
    logout_view,
    auth_status_view,
    send_recovery_otp,
    verify_recovery_otp,
    reset_admin_password,
)


urlpatterns = [

    # =====================================================
    # SHARED CSRF TOKEN
    # =====================================================
    path(
        "auth/csrf/",
        csrf_token_view,
        name="csrf-token",
    ),

    # =====================================================
    # ADMIN AUTHENTICATION
    # =====================================================
    path("auth/login/", login_view, name="admin-login"),
    path("auth/logout/", logout_view, name="admin-logout"),
    path("auth/status/", auth_status_view, name="auth-status"),
    path("auth/test/", AuthTestView.as_view(), name="auth-test"),

    # =====================================================
    # ADMIN ACCOUNT RECOVERY
    # =====================================================
    path(
        "auth/recovery/send-otp/",
        send_recovery_otp,
        name="send-recovery-otp",
    ),
    path(
        "auth/recovery/verify-otp/",
        verify_recovery_otp,
        name="verify-recovery-otp",
    ),
    path(
        "auth/recovery/reset-password/",
        reset_admin_password,
        name="reset-admin-password",
    ),

    # =====================================================
    # CUSTOMER AUTHENTICATION
    # =====================================================
    path("auth/register/", customer_register_view, name="customer-register"),
    path("auth/customer-login/", customer_login_view, name="customer-login"),
    path("auth/customer-logout/", customer_logout_view, name="customer-logout"),
    path("auth/customer-status/", customer_status_view, name="customer-status"),

    # =====================================================
    # CUSTOMER PROFILE
    # =====================================================
    path(
        "auth/customer-profile-update/",
        customer_profile_update_view,
        name="customer-profile-update",
    ),

    # =====================================================
    # PRODUCTS
    # =====================================================
    path("products/", ProductListCreateView.as_view(), name="product-list"),
    path(
        "products/<str:product_id>/",
        ProductDetailView.as_view(),
        name="product-detail",
    ),

    # =====================================================
    # CATEGORIES
    # =====================================================
    path("categories/", CategoryListView.as_view(), name="category-list"),
    path(
        "categories/<str:category_id>/",
        CategoryDetailView.as_view(),
        name="category-detail",
    ),

    # =====================================================
    # ADMIN CUSTOMERS
    # =====================================================
    path("customers/", CustomerListView.as_view(), name="customer-list"),

    # =====================================================
    # DASHBOARD STATISTICS
    # =====================================================
    path(
        "dashboard/stats/",
        DashboardStatsView.as_view(),
        name="dashboard-stats",
    ),

    # =====================================================
    # ADMIN ORDERS
    # =====================================================
    path("orders/", OrderListCreateView.as_view(), name="order-list-create"),
    path(
        "orders/<str:order_id>/status/",
        OrderStatusUpdateView.as_view(),
        name="order-status-update",
    ),

    # =====================================================
    # CUSTOMER ORDER HISTORY
    # =====================================================
    path(
        "customer/orders/",
        CustomerOrderHistoryView.as_view(),
        name="customer-order-history",
    ),

    # =====================================================
    # CUSTOMER ORDER CANCELLATION
    # =====================================================
    path(
        "customer/orders/<str:order_id>/cancel/",
        CustomerOrderHistoryView.as_view(),
        name="customer-order-cancel",
    ),
]
