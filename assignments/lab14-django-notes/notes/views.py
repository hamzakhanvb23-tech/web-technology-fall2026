from django.shortcuts import get_object_or_404, redirect, render
from django.views.decorators.http import require_POST

from .forms import NoteForm
from .models import Note


def notes_page(request):
    if request.method == "POST":
        form = NoteForm(request.POST)  # the submitted data
        if form.is_valid():  # title and text present and not too long?
            form.save()  # like Note.objects.create(...)
            return redirect("notes")
    else:
        form = NoteForm()  # an empty form
    notes = Note.objects.all()  # like Note.find() in Mongoose
    return render(request, "notes/notes.html", {"notes": notes, "form": form})


@require_POST  # only POST may delete; a plain link (GET) is refused
def delete_note(request, pk):
    note = get_object_or_404(Note, pk=pk)  # like Note.objects.get(pk=pk), but answers 404 if missing
    note.delete()
    return redirect("notes")


# Part C7: write the note_detail view below this line.
