import random
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.views import APIView
from .serializers import RegisterSerializer, UserSerializer
from django.contrib.auth import get_user_model
from core.email_service import send_password_reset_email

User = get_user_model()

class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    permission_classes = (AllowAny,)
    serializer_class = RegisterSerializer

class UserDetailView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data)

    def patch(self, request):
        user = request.user
        data = request.data

        if "first_name" in data:
            user.first_name = data["first_name"].strip()
        if "last_name" in data:
            user.last_name = data["last_name"].strip()
        if "username" in data and data["username"].strip():
            user.username = data["username"].strip()
        if "email" in data and data["email"].strip():
            new_email = data["email"].strip().lower()
            if User.objects.filter(email__iexact=new_email).exclude(pk=user.pk).exists():
                return Response(
                    {"detail": "This email is already in use by another account."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            user.email = new_email

        user.save()

        if user.workspace and "workspace_name" in data:
            w_name = data["workspace_name"].strip()
            if w_name:
                user.workspace.name = w_name
                user.workspace.save(update_fields=["name"])

        return Response(UserSerializer(user).data)


class ChangePasswordView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request):
        current_password = request.data.get("current_password", "")
        new_password = request.data.get("new_password", "")

        if not current_password or not new_password:
            return Response(
                {"detail": "Both current and new passwords are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if len(new_password) < 6:
            return Response(
                {"detail": "New password must be at least 6 characters."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not request.user.check_password(current_password):
            return Response(
                {"detail": "Current password is incorrect."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        request.user.set_password(new_password)
        request.user.save()

        return Response({"detail": "Password successfully changed."})


class WorkspaceSettingsView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        workspace = getattr(request.user, "workspace", None)
        if not workspace:
            return Response(
                {"detail": "No workspace found."},
                status=status.HTTP_404_NOT_FOUND,
            )
        from .serializers import WorkspaceSerializer
        return Response(WorkspaceSerializer(workspace).data)

    def patch(self, request):
        workspace = getattr(request.user, "workspace", None)
        if not workspace:
            return Response(
                {"detail": "No workspace found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        data = request.data
        if "name" in data and data["name"].strip():
            workspace.name = data["name"].strip()
        if "assistant_name" in data and data["assistant_name"].strip():
            workspace.assistant_name = data["assistant_name"].strip()
        if "greeting_message" in data:
            workspace.greeting_message = data["greeting_message"].strip()
        if "primary_color" in data and data["primary_color"].strip():
            workspace.primary_color = data["primary_color"].strip()
        if "tone" in data and data["tone"].strip():
            workspace.tone = data["tone"].strip()
        if "confidence_threshold" in data:
            try:
                workspace.confidence_threshold = int(data["confidence_threshold"])
            except (ValueError, TypeError):
                pass
        if "auto_ticket_on_unresolved" in data:
            workspace.auto_ticket_on_unresolved = bool(data["auto_ticket_on_unresolved"])

        workspace.save()
        from .serializers import WorkspaceSerializer
        return Response(WorkspaceSerializer(workspace).data)


class ForgotPasswordView(APIView):
    permission_classes = (AllowAny,)

    def post(self, request):
        email = request.data.get("email", "").strip().lower()
        if not email:
            return Response(
                {"detail": "Please provide a valid email address."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = User.objects.filter(email__iexact=email).first()
        # Generate 6-digit verification code
        reset_code = f"{random.randint(100000, 999999)}"

        if user:
            send_password_reset_email(user.email, reset_code)
        else:
            # Send even if user not found for testing / privacy
            send_password_reset_email(email, reset_code)

        return Response({
            "detail": "Password reset code sent to your email.",
            "email": email,
        })

