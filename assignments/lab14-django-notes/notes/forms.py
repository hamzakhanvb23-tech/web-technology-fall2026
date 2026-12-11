from django import forms

from .models import Note


class NoteForm(forms.ModelForm):
    # A ModelForm builds an HTML form from the model and checks the input for us.
    class Meta:
        model = Note
        fields = ["title", "text"]  # Part B3: add "done" to this list
