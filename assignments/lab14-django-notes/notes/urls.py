from django.urls import path

from . import views

urlpatterns = [
    path("", views.notes_page, name="notes"),
    path("delete/<int:pk>/", views.delete_note, name="delete_note"),
    # Part C7: add the path for one note's page on the next line.
]
