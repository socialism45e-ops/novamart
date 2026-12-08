
from datetime import datetime, timezone
from uuid import uuid4
from django.http import JsonResponse

from bson import ObjectId
from bson.errors import InvalidId

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import (
    AllowAny,
    IsAuthenticated,
    IsAdminUser,
)

from .db import (
    products_collection,
    categories_collection,
    orders_collection,
)


# --------------------------------------------------
# COMMON SERIALIZATION
# --------------------------------------------------

def serialize_document(document):
    if isinstance(document, ObjectId):
        return str(document)

    if isinstance(document, datetime):
        return document.isoformat()

    if isinstance(document, list):
        return [serialize_document(item) for item in document]

    if isinstance(document, dict):
        return {
            key: serialize_document(value)
            for key, value in document.items()
        }

    return document


def serialize_product(product):
    product = serialize_document(product)
    product["id"] = product["_id"]
    return product


def serialize_category(category):
    category = serialize_document(category)
    category["id"] = category["_id"]
    return category


def serialize_order(order):
    order = serialize_document(order)
    order["id"] = order["_id"]
    return order


# --------------------------------------------------
# ADMIN AUTHENTICATION TEST
# --------------------------------------------------

class AuthTestView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({
            "authenticated": True,
            "message": "Admin authentication is working",
            "username": request.user.username
        })


# --------------------------------------------------
# PRODUCT LIST AND CREATE
# --------------------------------------------------

class ProductListCreateView(APIView):

    def get_permissions(self):
        if self.request.method == "GET":
            return [AllowAny()]

        return [IsAdminUser()]

    def get(self, request):

        query = {}

        category = request.query_params.get("category")
        search = request.query_params.get("search")

        if category and category.lower() != "all":
            query["category"] = {
                "$regex": f"^{category}$",
                "$options": "i"
            }

        if search:
            query["$or"] = [
                {"name": {"$regex": search, "$options": "i"}},
                {"category": {"$regex": search, "$options": "i"}},
                {"description": {"$regex": search, "$options": "i"}}
            ]

        products = products_collection.find(query).sort(
            "created_at", -1
        )

        return Response([
            serialize_product(product)
            for product in products
        ])

    def post(self, request):

        data = request.data

        required_fields = [
            "name",
            "category",
            "description",
            "price",
            "stock",
        ]

        for field in required_fields:
            if data.get(field) is None or str(data.get(field)).strip() == "":
                return Response(
                    {"error": f"{field} is required."},
                    status=status.HTTP_400_BAD_REQUEST
                )

        try:
            price = float(data["price"])
            stock = int(data["stock"])

            if price < 0 or stock < 0:
                raise ValueError()

        except (ValueError, TypeError):
            return Response(
                {"error": "Price and stock must be valid non-negative numbers."},
                status=status.HTTP_400_BAD_REQUEST
            )

        product = {
            "name": str(data["name"]).strip(),
            "category": str(data["category"]).strip(),
            "description": str(data["description"]).strip(),
            "price": price,
            "stock": stock,
            "image": data.get("image", ""),
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc),
        }

        result = products_collection.insert_one(product)

        product["_id"] = result.inserted_id

        return Response(
            {
                "message": "Product created successfully.",
                "product": serialize_product(product)
            },
            status=status.HTTP_201_CREATED
        )


# --------------------------------------------------
# PRODUCT DETAIL, UPDATE AND DELETE
# --------------------------------------------------

class ProductDetailView(APIView):

    def get_permissions(self):
        if self.request.method == "GET":
            return [AllowAny()]

        return [IsAdminUser()]

    def get_product(self, product_id):
        try:
            return products_collection.find_one({
                "_id": ObjectId(product_id)
            })
        except (InvalidId, TypeError):
            return None

    def get(self, request, product_id):

        product = self.get_product(product_id)

        if not product:
            return Response(
                {"error": "Product not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        return Response(serialize_product(product))

    def put(self, request, product_id):
        return self.update_product(request, product_id)

    def patch(self, request, product_id):
        return self.update_product(request, product_id)

    def update_product(self, request, product_id):

        product = self.get_product(product_id)

        if not product:
            return Response(
                {"error": "Product not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        allowed_fields = [
            "name",
            "category",
            "description",
            "price",
            "stock",
            "image",
        ]

        updates = {}

        for field in allowed_fields:
            if field in request.data:
                updates[field] = request.data[field]

        if not updates:
            return Response(
                {"error": "No valid fields provided."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if "price" in updates:
            try:
                updates["price"] = float(updates["price"])
                if updates["price"] < 0:
                    raise ValueError()
            except (ValueError, TypeError):
                return Response(
                    {"error": "Invalid product price."},
                    status=status.HTTP_400_BAD_REQUEST
                )

        if "stock" in updates:
            try:
                updates["stock"] = int(updates["stock"])
                if updates["stock"] < 0:
                    raise ValueError()
            except (ValueError, TypeError):
                return Response(
                    {"error": "Invalid product stock."},
                    status=status.HTTP_400_BAD_REQUEST
                )

        updates["updated_at"] = datetime.now(timezone.utc)

        products_collection.update_one(
            {"_id": ObjectId(product_id)},
            {"$set": updates}
        )

        updated_product = self.get_product(product_id)

        return Response({
            "message": "Product updated successfully.",
            "product": serialize_product(updated_product)
        })

    def delete(self, request, product_id):

        product = self.get_product(product_id)

        if not product:
            return Response(
                {"error": "Product not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        products_collection.delete_one({
            "_id": ObjectId(product_id)
        })

        return Response({
            "message": "Product deleted successfully."
        })


# --------------------------------------------------
# CATEGORY LIST AND CREATE
# --------------------------------------------------

class CategoryListView(APIView):

    def get_permissions(self):
        if self.request.method == "GET":
            return [AllowAny()]

        return [IsAdminUser()]

    def get(self, request):

        categories = categories_collection.find().sort("name", 1)

        return Response([
            serialize_category(category)
            for category in categories
        ])

    def post(self, request):

        name = str(request.data.get("name", "")).strip()

        if not name:
            return Response(
                {"error": "Category name is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        existing = categories_collection.find_one({
            "name": {
                "$regex": f"^{name}$",
                "$options": "i"
            }
        })

        if existing:
            return Response(
                {"error": "Category already exists."},
                status=status.HTTP_409_CONFLICT
            )

        category = {
            "name": name,
            "created_at": datetime.now(timezone.utc)
        }

        result = categories_collection.insert_one(category)
        category["_id"] = result.inserted_id

        return Response(
            {
                "message": "Category created successfully.",
                "category": serialize_category(category)
            },
            status=status.HTTP_201_CREATED
        )


# --------------------------------------------------
# CATEGORY DETAIL, UPDATE AND DELETE
# --------------------------------------------------

class CategoryDetailView(APIView):

    def get_permissions(self):
        if self.request.method == "GET":
            return [AllowAny()]

        return [IsAdminUser()]

    def get_category(self, category_id):
        try:
            return categories_collection.find_one({
                "_id": ObjectId(category_id)
            })
        except (InvalidId, TypeError):
            return None

    def get(self, request, category_id):

        category = self.get_category(category_id)

        if not category:
            return Response(
                {"error": "Category not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        return Response(serialize_category(category))

    def put(self, request, category_id):
        return self.update_category(request, category_id)

    def patch(self, request, category_id):
        return self.update_category(request, category_id)

    def update_category(self, request, category_id):

        category = self.get_category(category_id)

        if not category:
            return Response(
                {"error": "Category not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        name = str(request.data.get("name", "")).strip()

        if not name:
            return Response(
                {"error": "Category name is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        duplicate = categories_collection.find_one({
            "name": {
                "$regex": f"^{name}$",
                "$options": "i"
            },
            "_id": {"$ne": ObjectId(category_id)}
        })

        if duplicate:
            return Response(
                {"error": "Category already exists."},
                status=status.HTTP_409_CONFLICT
            )

        categories_collection.update_one(
            {"_id": ObjectId(category_id)},
            {"$set": {"name": name}}
        )

        updated_category = self.get_category(category_id)

        return Response({
            "message": "Category updated successfully.",
            "category": serialize_category(updated_category)
        })

    def delete(self, request, category_id):

        category = self.get_category(category_id)

        if not category:
            return Response(
                {"error": "Category not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        categories_collection.delete_one({
            "_id": ObjectId(category_id)
        })

        return Response({
            "message": "Category deleted successfully."
        })


# --------------------------------------------------
# CUSTOMER CHECKOUT AND ADMIN ORDER LIST
# --------------------------------------------------

class OrderListCreateView(APIView):

    def get_permissions(self):
        if self.request.method == "GET":
            return [IsAdminUser()]

        return [AllowAny()]

    def get(self, request):

        orders = orders_collection.find().sort(
            "createdAt", -1
        )

        return Response([
            serialize_order(order)
            for order in orders
        ])

    def post(self, request):

        data = request.data
        customer_data = data.get("customer", {})
        cart_items = data.get("items", [])

        required_customer_fields = [
            "fullName",
            "email",
            "phone",
            "address",
            "city",
            "state",
            "pincode",
        ]

        for field in required_customer_fields:
            if not str(customer_data.get(field, "")).strip():
                return Response(
                    {"error": f"Customer {field} is required."},
                    status=status.HTTP_400_BAD_REQUEST
                )

        if not isinstance(cart_items, list) or not cart_items:
            return Response(
                {"error": "Your cart is empty."},
                status=status.HTTP_400_BAD_REQUEST
            )

        payment_method = data.get("paymentMethod", "Cash on Delivery")

        if payment_method != "Cash on Delivery":
            return Response(
                {"error": "Only Cash on Delivery is currently available."},
                status=status.HTTP_400_BAD_REQUEST
            )

        validated_items = []
        subtotal = 0

        for item in cart_items:

            product_id = item.get("id") or item.get("productId")

            try:
                product = products_collection.find_one({
                    "_id": ObjectId(product_id)
                })
            except (InvalidId, TypeError):
                product = None

            if not product:
                return Response(
                    {"error": f"Product not found: {product_id}"},
                    status=status.HTTP_400_BAD_REQUEST
                )

            try:
                quantity = int(item.get("quantity", 0))

                if quantity <= 0:
                    raise ValueError()

            except (ValueError, TypeError):
                return Response(
                    {"error": "Invalid product quantity."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            stock = int(product.get("stock", 0))

            if quantity > stock:
                return Response(
                    {
                        "error": (
                            f"Only {stock} units of "
                            f"{product.get('name', 'this product')} "
                            "are available."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            price = float(product.get("price", 0))

            if price < 0:
                return Response(
                    {"error": "Invalid product price."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            validated_item = {
                "productId": str(product["_id"]),
                "name": product.get("name", ""),
                "image": product.get("image", ""),
                "price": price,
                "quantity": quantity,
            }

            if item.get("size"):
                validated_item["size"] = item["size"]

            validated_items.append(validated_item)

            subtotal += price * quantity

        shipping = 0 if subtotal >= 999 else 99
        total = subtotal + shipping

        order = {
            "orderId": "NM" + uuid4().hex[:10].upper(),
            "customer": {
                "fullName": str(customer_data["fullName"]).strip(),
                "email": str(customer_data["email"]).strip().lower(),
                "phone": str(customer_data["phone"]).strip(),
                "address": str(customer_data["address"]).strip(),
                "city": str(customer_data["city"]).strip(),
                "state": str(customer_data["state"]).strip(),
                "pincode": str(customer_data["pincode"]).strip(),
            },
            "items": validated_items,
            "subtotal": round(subtotal, 2),
            "shipping": shipping,
            "total": round(total, 2),
            "status": "Pending",
            "paymentMethod": "Cash on Delivery",
            "createdAt": datetime.now(timezone.utc),
        }

        # Associate the order with the logged-in customer when possible.
        customer_id = request.session.get("customer_id")

        if customer_id:
            order["customerId"] = str(customer_id)

        result = orders_collection.insert_one(order)
        order["_id"] = result.inserted_id

        return Response(
            {
                "message": "Order placed successfully.",
                "order": serialize_order(order)
            },
            status=status.HTTP_201_CREATED
        )



# --------------------------------------------------
# NOVAMART HOME
# --------------------------------------------------

def home_view(request):
    return JsonResponse({
        "message": "Welcome to NovaMart API!",
        "status": "running",
        "endpoints": {
            "products": "/api/products/",
            "categories": "/api/categories/",
            "orders": "/api/orders/",
            "admin": "/admin/",
        }
    })