
from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    KnowledgeArticleViewSet,
    ConversationViewSet,
    ChatView,
    TicketViewSet,
    DashboardView,
    AnalyticsView,
    PublicChatView,
    PublicConversationView,
    PublicWorkspaceConfigView,
)

router = DefaultRouter()

# Knowledge base APIs
router.register(
    r"articles",
    KnowledgeArticleViewSet,
    basename="articles",
)

# Conversation history and starting conversations
router.register(
    r"conversations",
    ConversationViewSet,
    basename="conversations",
)

# Support ticket management
router.register(
    r"tickets",
    TicketViewSet,
    basename="tickets",
)

urlpatterns = [
    # AI support chat (Authenticated)
    path("chat/", ChatView.as_view(), name="chat"),

    # Public AI support chat for standalone pages & embed widget
    path("public-chat/", PublicChatView.as_view(), name="public_chat"),
    path("public-chat/conversation/", PublicConversationView.as_view(), name="public_conversation"),
    path("public-chat/config/", PublicWorkspaceConfigView.as_view(), name="public_config"),

    # Aggregated Dashboard & Analytics metrics
    path("dashboard/", DashboardView.as_view(), name="dashboard"),
    path("analytics/", AnalyticsView.as_view(), name="analytics"),

    # All router-based endpoints
    path("", include(router.urls)),
]