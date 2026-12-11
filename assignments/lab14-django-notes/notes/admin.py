from django.contrib import admin

from .models import Note

admin.site.register(Note)  # one line gives a login-protected add / edit / delete page at /admin/
