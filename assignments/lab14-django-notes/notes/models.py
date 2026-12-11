# author: your-github-username
from django.db import models


class Note(models.Model):
    # A model is a Python class. Each class becomes a table; each attribute becomes a column.
    title = models.CharField(max_length=100)
    text = models.TextField(max_length=2000)
    created = models.DateTimeField(auto_now_add=True)  # filled in automatically when the note is created
    # Part B1: add the "done" field on the next line.

    def __str__(self):
        return self.title  # how a note is shown in the admin page and in the shell
