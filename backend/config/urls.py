
from django.contrib import admin
from django.urls import path, include

# NovaMart home page
from store.views import home_view


urlpatterns = [

    # =====================================================
    # NOVAMART HOME
    # =====================================================
    path("", home_view, name="home"),

    # =====================================================
    # DJANGO ADMIN
    # =====================================================
    path("admin/", admin.site.urls),

    # =====================================================
    # ALL API ROUTES
    # =====================================================
    path("api/", include("store.urls")),

]
