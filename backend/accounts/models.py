from django.db import models
from django.contrib.auth.models import AbstractUser

class Workspace(models.Model):
    name = models.CharField(max_length=255)
    assistant_name = models.CharField(max_length=255, default='Supportroot Assistant')
    greeting_message = models.TextField(default="Hello! How can I help you today?")
    primary_color = models.CharField(max_length=20, default='#8b5cf6')
    tone = models.CharField(max_length=50, default='Professional')
    confidence_threshold = models.IntegerField(default=70)
    auto_ticket_on_unresolved = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return self.name

class User(AbstractUser):
    email = models.EmailField(unique=True)
    workspace = models.ForeignKey(Workspace, on_delete=models.SET_NULL, null=True, blank=True, related_name='users')
    
    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['username']
